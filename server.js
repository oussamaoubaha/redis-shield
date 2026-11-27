// server.js - Point d'entrée de l'API REST
// --------------------------------------------------------------------------
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// TODO: Définir la route de test de santé (/api/health)
// TODO: Définir la route métier protégée (/api/products) avec le middleware rateLimiter
// TODO: Définir la route de télémétrie pour le Dashboard (/api/admin/stats)

app.listen(PORT, () => {
  console.log(`Serveur RedisShield démarré sur http://localhost:${PORT}`);
});
