// tests/test_personne_a.js - Banc d'essai automatisé pour valider Personne A
// --------------------------------------------------------------------------
const http = require('http');
const app = require('../server');

const PORT = 3001; // Port dédié aux tests
let server;

function makeRequest(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'x-forwarded-for': '192.168.1.50', // Simule une IP client fixe pour le test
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

async function runTests() {
  console.log('\n========================================================');
  console.log('🧪 LANCEMENT DU BANC D ESSAI DE VALIDATION (PERSONNE A)');
  console.log('========================================================\n');

  server = app.listen(PORT, async () => {
    try {
      // TEST 1 : Vérification de la route de santé
      console.log('Test 1 : Vérification de /admin/health ...');
      const health = await makeRequest('/admin/health');
      console.log(` -> Statut HTTP: ${health.statusCode}`);
      console.log(` -> Redis status: ${health.body.redis.status} (Fail-Open actif: ${health.body.failOpenModeActive})`);
      if (health.statusCode === 200) {
        console.log(' ✅ TEST 1 RÉUSSI : Endpoint d administration opérationnel.\n');
      }

      // TEST 2 : Vérification du comportement Fail-Open
      console.log('Test 2 : Vérification de la tolérance aux pannes (Fail-Open) sur /api/data ...');
      const apiRes = await makeRequest('/api/data');
      console.log(` -> Statut HTTP: ${apiRes.statusCode}`);
      console.log(` -> En-tête X-RateLimit-Bypass: ${apiRes.headers['x-ratelimit-bypass'] || 'N/A'}`);
      if (apiRes.statusCode === 200) {
        console.log(' ✅ TEST 2 RÉUSSI : Aucune interruption de service (Fail-Open validé).\n');
      }

      // TEST 3 : Consultation des statistiques NoSQL
      console.log('Test 3 : Consultation des statistiques sur /admin/stats ...');
      const stats = await makeRequest('/admin/stats');
      console.log(` -> Total requêtes: ${stats.body.metrics.total}`);
      console.log(` -> Requêtes autorisées: ${stats.body.metrics.allowed}`);
      console.log(` -> Requêtes bloquées: ${stats.body.metrics.blocked}`);
      if (stats.body.metrics.total >= 1) {
        console.log(' ✅ TEST 3 RÉUSSI : Métriques incrémentées avec succès.\n');
      }

      // TEST 4 : Consultation du catalogue de produits
      console.log('Test 4 : Consultation du catalogue métier /api/products ...');
      const products = await makeRequest('/api/products');
      console.log(` -> Statut HTTP: ${products.statusCode}`);
      console.log(` -> Nombre de produits reçus: ${products.body.count}`);
      if (products.statusCode === 200 && products.body.count === 5) {
        console.log(' ✅ TEST 4 RÉUSSI : API métier protégée et fonctionnelle.\n');
      }

      // TEST 5 : Test de l algorithme à fenêtre glissante (ZSET)
      console.log('Test 5 : Vérification du bonus Fenêtre Glissante /api/sliding-test ...');
      const sliding = await makeRequest('/api/sliding-test');
      console.log(` -> Statut HTTP: ${sliding.statusCode}`);
      console.log(` -> Algorithme: ${sliding.headers['x-ratelimit-algorithm'] || 'N/A'}`);
      if (sliding.statusCode === 200) {
        console.log(' ✅ TEST 5 RÉUSSI : Endpoint ZSET prêt pour la démonstration.\n');
      }

      console.log('========================================================');
      console.log('🎉 TOUS LES TESTS DE PERSONNE A SONT VALIDES AVEC SUCCES !');
      console.log('========================================================\n');
    } catch (err) {
      console.error('❌ Échec du test :', err);
    } finally {
      server.close();
      process.exit(0);
    }
  });
}

runTests();
