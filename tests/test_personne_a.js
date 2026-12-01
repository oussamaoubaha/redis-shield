// tests/test_personne_a.js - Banc d'essai automatisé pour valider Personne A
// --------------------------------------------------------------------------
const assert = require('assert');
const http = require('http');
const app = require('../server');
const { redis, isRedisConnected } = require('../config/redis');

const PORT = 3001; // Port dédié aux tests
let server;

function makeRequest(path, method = 'GET', ip = '192.168.1.50') {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'x-forwarded-for': ip,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (e) { json = data; }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: json,
        });
      });
    });

    req.on('error', reject);
    req.end();
  });
}

function waitForRedisInitialState(timeoutMs = 1500) {
  return new Promise((resolve) => {
    if (isRedisConnected()) return resolve(true);
    let settled = false;
    const done = (connected) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(connected);
    };
    const timer = setTimeout(() => done(isRedisConnected()), timeoutMs);
    redis.once('ready', () => done(true));
    redis.once('error', () => done(false));
  });
}

async function runTests() {
  console.log('\n========================================================');
  console.log('🧪 LANCEMENT DU BANC D ESSAI DE VALIDATION (PERSONNE A)');
  console.log('========================================================\n');

  let exitCode = 0;

  await new Promise((resolve) => {
    server = app.listen(PORT, resolve);
  });

  try {
    const hasLiveRedis = await waitForRedisInitialState();
    console.log(`[Info] Mode de test : ${hasLiveRedis ? 'REDIS ACTIF (Intégration complète)' : 'REDIS INACTIF (Validation Fail-Open)'}\n`);

    if (hasLiveRedis) {
      // Remise à zéro préalable
      const resetInit = await makeRequest('/admin/reset', 'DELETE');
      assert.strictEqual(resetInit.statusCode, 200);

      // TEST 1 : Santé et PING Redis
      console.log('Test 1 : Vérification de /admin/health avec Redis actif...');
      const health = await makeRequest('/admin/health');
      assert.strictEqual(health.statusCode, 200);
      assert.strictEqual(health.body.redis.connected, true);
      assert.strictEqual(health.body.redis.ping, 'PONG');
      assert.strictEqual(health.body.failOpenModeActive, false);
      console.log(' ✅ TEST 1 RÉUSSI : Redis connecté (PING -> PONG).\n');

      // TEST 2 : Scénario officiel 100 requêtes (30 x 200 OK, 70 x 429)
      console.log('Test 2 : Rafale réelle de 100 requêtes sur /api/data (INCR/EXPIRE/TTL)...');
      let count200 = 0;
      let count429 = 0;
      let last429Headers = null;
      for (let i = 1; i <= 100; i++) {
        const res = await makeRequest('/api/data', 'GET', '192.168.1.50');
        if (res.statusCode === 200) count200 += 1;
        else if (res.statusCode === 429) {
          count429 += 1;
          last429Headers = res.headers;
        }
      }
      console.log(` -> Résultat rafale : ${count200} x 200 OK | ${count429} x 429 Bloquées`);
      assert.strictEqual(count200, 30, 'Exactement 30 requêtes doivent passer');
      assert.strictEqual(count429, 70, 'Exactement 70 requêtes doivent être bloquées (429)');
      assert.strictEqual(last429Headers['x-ratelimit-limit'], '30');
      assert.strictEqual(last429Headers['x-ratelimit-remaining'], '0');
      assert.ok(parseInt(last429Headers['retry-after'], 10) > 0, 'Retry-After doit être > 0');
      console.log(' ✅ TEST 2 RÉUSSI : Seuil exact 30 OK / 70 HTTP 429 validé sur Redis.\n');

      // TEST 3 : Statistiques NoSQL Hash (HINCRBY / HGETALL)
      console.log('Test 3 : Consultation des statistiques NoSQL sur /admin/stats...');
      const stats = await makeRequest('/admin/stats');
      assert.strictEqual(stats.statusCode, 200);
      assert.strictEqual(stats.body.metrics.source, 'redis_hash');
      assert.strictEqual(stats.body.metrics.total, 100);
      assert.strictEqual(stats.body.metrics.allowed, 30);
      assert.strictEqual(stats.body.metrics.blocked, 70);
      console.log(' ✅ TEST 3 RÉUSSI : Hash Redis stats:global cohérent (100 total).\n');

      // TEST 4 : Clients actifs (/admin/clients)
      console.log('Test 4 : Liste des clients actifs sur /admin/clients...');
      const clients = await makeRequest('/admin/clients');
      assert.strictEqual(clients.statusCode, 200);
      const client50 = clients.body.clients.find((c) => c.ip === '192.168.1.50');
      assert.ok(client50, 'Le client 192.168.1.50 doit apparaître dans Redis');
      assert.strictEqual(client50.requestsCount, 100);
      assert.strictEqual(client50.status, 'BLOCKED_429');
      assert.ok(client50.remainingTtlSeconds > 0);
      console.log(' ✅ TEST 4 RÉUSSI : Client bloqué détecté avec TTL actif.\n');

      // TEST 5 : Bonus Fenêtre Glissante (ZSET)
      console.log('Test 5 : Bonus Fenêtre Glissante ZSET sur /api/sliding-test (35 requêtes)...');
      let sliding200 = 0;
      let sliding429 = 0;
      for (let i = 1; i <= 35; i++) {
        const res = await makeRequest('/api/sliding-test', 'GET', '192.168.1.60');
        assert.strictEqual(res.headers['x-ratelimit-algorithm'], 'sliding-window-zset');
        if (res.statusCode === 200) sliding200 += 1;
        else if (res.statusCode === 429) sliding429 += 1;
      }
      assert.strictEqual(sliding200, 30);
      assert.strictEqual(sliding429, 5);
      console.log(' ✅ TEST 5 RÉUSSI : Fenêtre glissante ZSET validée (30 OK / 5 bloquées).\n');

      // TEST 6 : Reset & Route /api/products
      console.log('Test 6 : Réinitialisation DELETE /admin/reset puis GET /api/products...');
      const resetAfter = await makeRequest('/admin/reset', 'DELETE');
      assert.strictEqual(resetAfter.statusCode, 200);
      assert.strictEqual(resetAfter.body.success, true);
      const products = await makeRequest('/api/products', 'GET', '192.168.1.50');
      assert.strictEqual(products.statusCode, 200);
      assert.strictEqual(products.body.count, 5);
      console.log(' ✅ TEST 6 RÉUSSI : Reset Redis effectif et catalogue /api/products accessible.\n');

      // TEST 7 : Simulation coupure Redis (Chaos Test Fail-Open)
      console.log('Test 7 : Chaos Test Fail-Open (déconnexion forcée de Redis)...');
      redis.disconnect(false);
      const failOpenRes = await makeRequest('/api/data', 'GET', '192.168.1.50');
      assert.strictEqual(failOpenRes.statusCode, 200);
      assert.strictEqual(failOpenRes.headers['x-ratelimit-bypass'], 'fail-open');
      console.log(' ✅ TEST 7 RÉUSSI : API maintenue en ligne malgré la coupure Redis (Fail-Open).\n');
    } else {
      // Mode hors-ligne local sans Redis : validation du mode dégradé Fail-Open
      console.log('Test 1 : Vérification de /admin/health ...');
      const health = await makeRequest('/admin/health');
      assert.strictEqual(health.statusCode, 200);
      assert.strictEqual(health.body.failOpenModeActive, true);
      console.log(' ✅ TEST 1 RÉUSSI : Endpoint d administration opérationnel.\n');

      console.log('Test 2 : Vérification de la tolérance aux pannes (Fail-Open) sur /api/data ...');
      const apiRes = await makeRequest('/api/data');
      assert.strictEqual(apiRes.statusCode, 200);
      assert.strictEqual(apiRes.headers['x-ratelimit-bypass'], 'fail-open');
      console.log(' ✅ TEST 2 RÉUSSI : Aucune interruption de service (Fail-Open validé).\n');

      console.log('Test 3 : Consultation des statistiques sur /admin/stats ...');
      const stats = await makeRequest('/admin/stats');
      assert.strictEqual(stats.statusCode, 200);
      assert.ok(stats.body.metrics.total >= 1);
      console.log(' ✅ TEST 3 RÉUSSI : Métriques de secours incrémentées avec succès.\n');

      console.log('Test 4 : Consultation du catalogue métier /api/products ...');
      const products = await makeRequest('/api/products');
      assert.strictEqual(products.statusCode, 200);
      assert.strictEqual(products.body.count, 5);
      console.log(' ✅ TEST 4 RÉUSSI : API métier protégée et fonctionnelle.\n');

      console.log('Test 5 : Vérification du bonus Fenêtre Glissante /api/sliding-test ...');
      const sliding = await makeRequest('/api/sliding-test');
      assert.strictEqual(sliding.statusCode, 200);
      console.log(' ✅ TEST 5 RÉUSSI : Endpoint ZSET prêt pour la démonstration.\n');
    }

    console.log('========================================================');
    console.log('🎉 TOUS LES TESTS DE PERSONNE A SONT VALIDES AVEC SUCCES !');
    console.log('========================================================\n');
  } catch (err) {
    console.error('❌ Échec du test :', err);
    exitCode = 1;
  } finally {
    try { redis.disconnect(); } catch (e) { /* ignore */ }
    server.close(() => {
      process.exit(exitCode);
    });
  }
}

runTests();
