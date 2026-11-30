// middleware/rateLimiter.js - Cœur du Rate Limiting NoSQL avec Fenêtre Fixe & Fail-Open
// --------------------------------------------------------------------------------------
const { redis, isRedisConnected } = require('../config/redis');
const metricsService = require('../services/metricsService');

const DEFAULT_LIMIT = parseInt(process.env.RATE_LIMIT, 10) || 30;
const WINDOW_SECONDS = parseInt(process.env.WINDOW_SECONDS, 10) || 60;

/**
 * Nettoie et extrait l'adresse IP cliente
 */
function extractClientIp(req) {
  let ip = req.headers['x-forwarded-for'] || req.ip || req.socket.remoteAddress || '127.0.0.1';
  if (ip.includes(',')) {
    ip = ip.split(',')[0].trim();
  }
  // Normaliser IPv6 localhost
  if (ip === '::1' || ip === '::ffff:127.0.0.1') {
    ip = '127.0.0.1';
  }
  return ip;
}

/**
 * Middleware Express Rate Limiter NoSQL
 */
const rateLimiter = async (req, res, next) => {
  const clientIp = extractClientIp(req);
  const key = `ratelimit:ip:${clientIp}`;

  // 1. TOLÉRANCE AUX PANNES (Fail-Open)
  // Si le serveur Redis Linux est arrêté, l'API ne crashe JAMAIS
  if (!isRedisConnected()) {
    console.warn(`[Fail-Open] Requête autorisée sans restriction (Redis indisponible) pour IP: ${clientIp}`);
    res.setHeader('X-RateLimit-Bypass', 'fail-open');
    await metricsService.recordRequest('allowed');
    return next();
  }

  try {
    // 2. EXÉCUTION DES PRIMITIVES NoSQL ATOMIQUES
    // INCR : Incrémentation atomique en RAM
    const current = await redis.incr(key);

    // EXPIRE : Initialiser le TTL de 60s dès la première requête
    if (current === 1) {
      await redis.expire(key, WINDOW_SECONDS);
    }

    // TTL : Consulter le temps restant avant la remise à zéro
    let ttl = await redis.ttl(key);
    if (ttl === -1) {
      // Sécurité si EXPIRE n'avait pas été pris en compte
      await redis.expire(key, WINDOW_SECONDS);
      ttl = WINDOW_SECONDS;
    }

    const remaining = Math.max(0, DEFAULT_LIMIT - current);

    // 3. INJECTION DES EN-TÊTES STANDARDS HTTP (RFC 6585)
    res.setHeader('X-RateLimit-Limit', DEFAULT_LIMIT);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', ttl > 0 ? ttl : WINDOW_SECONDS);

    // 4. VÉRIFICATION DU QUOTA (Seuil de 30 requêtes/minute)
    if (current > DEFAULT_LIMIT) {
      res.setHeader('Retry-After', ttl > 0 ? ttl : WINDOW_SECONDS);
      await metricsService.recordRequest('blocked');

      return res.status(429).json({
        error: 'Too Many Requests',
        message: `Limite de ${DEFAULT_LIMIT} requêtes par minute dépassée pour votre IP.`,
        clientIp,
        limit: DEFAULT_LIMIT,
        remaining: 0,
        retryAfter: `${ttl} secondes`,
      });
    }

    // Requête acceptée
    await metricsService.recordRequest('allowed');
    return next();
  } catch (error) {
    // Si une commande Redis échoue en cours de traitement, appliquer le Fail-Open
    console.warn(`[Fail-Open Catch] Erreur Redis (${error.message}), requête autorisée en secours.`);
    res.setHeader('X-RateLimit-Bypass', 'fail-open');
    await metricsService.recordRequest('allowed');
    return next();
  }
};

module.exports = rateLimiter;
