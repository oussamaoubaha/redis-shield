// services/metricsService.js - Métriques NoSQL temps réel avec Hashes Redis
// --------------------------------------------------------------------------
const { redis, isRedisConnected } = require('../config/redis');

const STATS_KEY = 'stats:global';

// Compteurs de secours en mémoire si Redis est momentanément éteint (Fail-Open)
const memoryFallback = {
  total: 0,
  allowed: 0,
  blocked: 0,
};

/**
 * Incrémente atomiquement les statistiques globales
 * @param {'allowed' | 'blocked'} outcome
 */
async function recordRequest(outcome) {
  memoryFallback.total += 1;
  if (outcome === 'allowed') memoryFallback.allowed += 1;
  if (outcome === 'blocked') memoryFallback.blocked += 1;

  if (isRedisConnected()) {
    try {
      const pipeline = redis.pipeline();
      pipeline.hincrby(STATS_KEY, 'total', 1);
      pipeline.hincrby(STATS_KEY, outcome, 1);
      pipeline.hset(STATS_KEY, 'last_update', new Date().toISOString());
      await pipeline.exec();
    } catch (err) {
      console.warn('[Metrics] Erreur écriture Redis:', err.message);
    }
  }
}

/**
 * Récupère les métriques globales depuis le Hash NoSQL
 */
async function getStats() {
  if (isRedisConnected()) {
    try {
      const data = await redis.hgetall(STATS_KEY);
      return {
        source: 'redis_hash',
        total: parseInt(data.total, 10) || 0,
        allowed: parseInt(data.allowed, 10) || 0,
        blocked: parseInt(data.blocked, 10) || 0,
        lastUpdate: data.last_update || null,
      };
    } catch (err) {
      console.warn('[Metrics] Erreur lecture Redis:', err.message);
    }
  }

  return {
    source: 'memory_fallback',
    ...memoryFallback,
    lastUpdate: new Date().toISOString(),
  };
}

/**
 * Réinitialise les statistiques
 */
async function resetStats() {
  memoryFallback.total = 0;
  memoryFallback.allowed = 0;
  memoryFallback.blocked = 0;

  if (isRedisConnected()) {
    try {
      await redis.del(STATS_KEY);
      await redis.hset(STATS_KEY, 'total', 0, 'allowed', 0, 'blocked', 0);
    } catch (err) {
      console.warn('[Metrics] Erreur reset stats Redis:', err.message);
    }
  }
}

module.exports = {
  recordRequest,
  getStats,
  resetStats,
};
