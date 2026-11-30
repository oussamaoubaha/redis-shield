// config/redis.js - Connexion Redis NoSQL native (Linux / WSL) avec Fail-Open
// --------------------------------------------------------------------------
require('dotenv').config();
const Redis = require('ioredis');

const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = parseInt(process.env.REDIS_PORT, 10) || 6379;

let isConnected = false;

// Configuration client ioredis avec reconnexion automatique et non-blocage
const redis = new Redis({
  host: REDIS_HOST,
  port: REDIS_PORT,
  maxRetriesPerRequest: 1, // Évite de bloquer les requêtes Express si Redis est éteint
  enableOfflineQueue: false, // Ne pas empiler les requêtes si déconnecté (indispensable pour Fail-Open)
  retryStrategy(times) {
    // Tentative de reconnexion progressive toutes les 2 à 5 secondes
    const delay = Math.min(times * 1000, 5000);
    return delay;
  },
  connectTimeout: 2000,
  lazyConnect: false,
});

redis.on('connect', () => {
  isConnected = true;
  console.log(`[Redis] Connecté avec succès au serveur Linux sur ${REDIS_HOST}:${REDIS_PORT}`);
});

redis.on('ready', () => {
  isConnected = true;
  console.log('[Redis] Prêt pour les commandes NoSQL atomiques.');
});

redis.on('error', (err) => {
  isConnected = false;
  console.warn(`[Redis Fail-Open Warning] Redis inaccessible (${err.message}). L'API continue de fonctionner en mode dégradé.`);
});

redis.on('close', () => {
  isConnected = false;
  console.warn('[Redis] Connexion fermée.');
});

// Helper pour interroger l'état sans exception
const getRedisStatus = () => ({
  connected: isConnected && redis.status === 'ready',
  host: REDIS_HOST,
  port: REDIS_PORT,
  status: redis.status,
});

module.exports = {
  redis,
  getRedisStatus,
  isRedisConnected: () => isConnected && redis.status === 'ready',
};
