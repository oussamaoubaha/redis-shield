// server.js - Point d'entrée de l'API REST RedisShield
// --------------------------------------------------------------------------
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const { redis, getRedisStatus } = require('./config/redis');
const apiRoutes = require('./routes/apiRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globaux
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir l'interface web Dashboard (statique)
app.use(express.static(path.join(__dirname, 'public')));

// Montage des routes modulaires
app.use('/api', apiRoutes);
app.use('/admin', adminRoutes);

// Route d'accueil API
app.get('/api', (req, res) => {
  res.json({
    name: 'RedisShield Security Gateway',
    version: '1.0.0',
    description: 'Système de sécurisation des API et de limitation des requêtes avec Redis NoSQL',
    endpoints: {
      protectedData: 'GET /api/data',
      protectedProducts: 'GET /api/products',
      slidingWindowTest: 'GET /api/sliding-test',
      adminHealth: 'GET /admin/health',
      adminStats: 'GET /admin/stats',
      adminClients: 'GET /admin/clients',
      adminReset: 'DELETE /admin/reset',
    },
  });
});

// Gestionnaire 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable.' });
});

// Démarrage du serveur (uniquement si exécuté directement)
if (require.main === module) {
  const server = app.listen(PORT, () => {
    const status = getRedisStatus();
    console.log('====================================================');
    console.log(`🛡️  RedisShield démarré sur http://localhost:${PORT}`);
    console.log(`📡 Cible Redis Linux : ${status.host}:${status.port}`);
    console.log('====================================================');
  });

  // Arrêt propre
  process.on('SIGINT', async () => {
    console.log('\n[Shutdown] Fermeture propre du serveur...');
    try {
      await redis.quit();
    } catch (e) {
      // ignore
    }
    server.close(() => {
      console.log('[Shutdown] Serveur arrêté.');
      process.exit(0);
    });
  });
}

module.exports = app;
