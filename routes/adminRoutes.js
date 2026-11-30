// routes/adminRoutes.js - Routes d'Administration et Télémétrie NoSQL
// --------------------------------------------------------------------------
const express = require('express');
const router = express.Router();
const { redis, isRedisConnected, getRedisStatus } = require('../config/redis');
const metricsService = require('../services/metricsService');

/**
 * GET /admin/health : Vérification de la disponibilité de Redis (PING)
 */
router.get('/health', async (req, res) => {
  const status = getRedisStatus();
  let pingResponse = null;

  if (isRedisConnected()) {
    try {
      pingResponse = await redis.ping();
    } catch (err) {
      pingResponse = `Erreur: ${err.message}`;
    }
  }

  res.status(200).json({
    service: 'RedisShield Security Gateway',
    uptimeSeconds: Math.floor(process.uptime()),
    redis: {
      ...status,
      ping: pingResponse,
    },
    failOpenModeActive: !status.connected,
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /admin/stats : Statistiques globales NoSQL pour le Dashboard
 */
router.get('/stats', async (req, res) => {
  const metrics = await metricsService.getStats();
  const redisInfo = getRedisStatus();

  res.status(200).json({
    metrics,
    redis: redisInfo,
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /admin/clients : Liste des clients actifs, leurs compteurs et leur TTL
 */
router.get('/clients', async (req, res) => {
  if (!isRedisConnected()) {
    return res.status(200).json({
      message: 'Redis non connecté. Impossible de lister les clés en mémoire.',
      clients: [],
    });
  }

  try {
    const keys = await redis.keys('ratelimit:ip:*');
    const clients = [];

    for (const key of keys) {
      const ip = key.replace('ratelimit:ip:', '');
      const count = await redis.get(key);
      const ttl = await redis.ttl(key);

      clients.push({
        ip,
        requestsCount: parseInt(count, 10) || 0,
        limit: 30,
        remainingTtlSeconds: ttl,
        status: parseInt(count, 10) > 30 ? 'BLOCKED_429' : 'ALLOWED_200',
      });
    }

    res.status(200).json({
      totalActiveClients: clients.length,
      clients,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /admin/reset : Purge des compteurs de test et réinitialisation
 */
router.delete('/reset', async (req, res) => {
  try {
    let deletedKeysCount = 0;

    if (isRedisConnected()) {
      const rateKeys = await redis.keys('ratelimit:*');
      if (rateKeys.length > 0) {
        deletedKeysCount = await redis.del(...rateKeys);
      }
    }

    await metricsService.resetStats();

    res.status(200).json({
      success: true,
      message: 'Compteurs et clés de limitation réinitialisés avec succès.',
      deletedKeysCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
