// middleware/slidingWindowLimiter.js - [BONUS] Fenêtre Glissante avec Sorted Sets (ZSET)
// --------------------------------------------------------------------------------------
// Résout le problème des pics aux frontières (30 requêtes à 0:59 + 30 requêtes à 1:01).
// Primitives NoSQL utilisées : ZREMRANGEBYSCORE, ZCARD, ZADD, EXPIRE
// --------------------------------------------------------------------------------------
const { redis, isRedisConnected } = require('../config/redis');
const metricsService = require('../services/metricsService');

const DEFAULT_LIMIT = parseInt(process.env.RATE_LIMIT, 10) || 30;
const WINDOW_SECONDS = parseInt(process.env.WINDOW_SECONDS, 10) || 60;

function extractClientIp(req) {
  let ip = req.headers['x-forwarded-for'] || req.ip || req.socket.remoteAddress || '127.0.0.1';
  if (ip.includes(',')) ip = ip.split(',')[0].trim();
  if (ip === '::1' || ip === '::ffff:127.0.0.1') ip = '127.0.0.1';
  return ip;
}

const slidingWindowLimiter = async (req, res, next) => {
  const clientIp = extractClientIp(req);
  const key = `ratelimit:sliding:${clientIp}`;

  if (!isRedisConnected()) {
    res.setHeader('X-RateLimit-Bypass', 'fail-open');
    await metricsService.recordRequest('allowed');
    return next();
  }

  try {
    const now = Date.now();
    const windowStart = now - (WINDOW_SECONDS * 1000);

    // 1. ZREMRANGEBYSCORE : Supprimer les requêtes hors de la fenêtre glissante (plus vieilles que 60s)
    await redis.zremrangebyscore(key, 0, windowStart);

    // 2. ZCARD : Compter le nombre de requêtes enregistrées dans la fenêtre courante
    const requestCount = await redis.zcard(key);
    const remaining = Math.max(0, DEFAULT_LIMIT - requestCount);

    res.setHeader('X-RateLimit-Algorithm', 'sliding-window-zset');
    res.setHeader('X-RateLimit-Limit', DEFAULT_LIMIT);
    res.setHeader('X-RateLimit-Remaining', remaining);

    // 3. Vérification du quota
    if (requestCount >= DEFAULT_LIMIT) {
      await metricsService.recordRequest('blocked');
      res.setHeader('Retry-After', WINDOW_SECONDS);

      return res.status(429).json({
        error: 'Too Many Requests',
        algorithm: 'Sliding Window (ZSET)',
        message: `Quota de ${DEFAULT_LIMIT} requêtes par minute glissante atteint.`,
        clientIp,
        limit: DEFAULT_LIMIT,
        remaining: 0,
      });
    }

    // 4. ZADD : Ajouter la nouvelle requête avec son timestamp comme score
    const member = `${now}:${Math.random().toString(36).substring(2, 8)}`;
    await redis.zadd(key, now, member);
    await redis.expire(key, WINDOW_SECONDS);

    await metricsService.recordRequest('allowed');
    return next();
  } catch (error) {
    console.warn(`[Sliding Window Fail-Open] ${error.message}`);
    res.setHeader('X-RateLimit-Bypass', 'fail-open');
    await metricsService.recordRequest('allowed');
    return next();
  }
};

module.exports = slidingWindowLimiter;
