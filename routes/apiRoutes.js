// routes/apiRoutes.js - Routes Métier Protégées par le Rate Limiter NoSQL
// --------------------------------------------------------------------------
const express = require('express');
const router = express.Router();
const rateLimiter = require('../middleware/rateLimiter');
const slidingWindowLimiter = require('../middleware/slidingWindowLimiter');

// Données fictives pour simuler une API d'entreprise réelle
const mockProducts = [
  { id: 101, name: 'Clavier Mécanique RGB', category: 'Périphériques', price: 89.99, stock: 45 },
  { id: 102, name: 'Écran 27 pouces 165Hz', category: 'Affichage', price: 249.50, stock: 18 },
  { id: 103, name: 'Souris Gamer Sans Fil', category: 'Périphériques', price: 59.00, stock: 62 },
  { id: 104, name: 'Casque Audio Spatial', category: 'Audio', price: 129.90, stock: 30 },
  { id: 105, name: 'Tapis de Souris XXL', category: 'Accessoires', price: 24.99, stock: 100 },
];

/**
 * Endpoint de test principal utilisé par les scripts Python de charge
 */
router.get('/data', rateLimiter, (req, res) => {
  res.status(200).json({
    status: 'success',
    endpoint: '/api/data',
    message: 'Requête autorisée par le Rate Limiter Redis.',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Catalogue de produits protégé
 */
router.get('/products', rateLimiter, (req, res) => {
  res.status(200).json({
    status: 'success',
    count: mockProducts.length,
    products: mockProducts,
    timestamp: new Date().toISOString(),
  });
});

/**
 * [BONUS] Endpoint protégé par l'algorithme à Fenêtre Glissante (ZSET)
 */
router.get('/sliding-test', slidingWindowLimiter, (req, res) => {
  res.status(200).json({
    status: 'success',
    algorithm: 'Sliding Window (Sorted Set)',
    message: 'Requête autorisée via fenêtre glissante NoSQL.',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
