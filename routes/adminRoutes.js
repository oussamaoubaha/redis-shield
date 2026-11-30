// routes/adminRoutes.js - Routes d'Administration et Télémétrie NoSQL
// --------------------------------------------------------------------------
// TODO :
// 1. GET  /admin/stats   : Exposer les compteurs de métriques globales (HGETALL stats:global)
// 2. GET  /admin/clients : Lister les clients actifs, compteurs et TTL restants
// 3. GET  /admin/health  : Vérifier la disponibilité de Redis (PING)
// 4. DEL  /admin/reset   : Purger les clés de test sans toucher aux autres données
// --------------------------------------------------------------------------
const express = require('express');
const router = express.Router();

module.exports = router;
