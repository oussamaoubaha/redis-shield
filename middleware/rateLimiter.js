// middleware/rateLimiter.js - Cœur du Rate Limiting NoSQL
// --------------------------------------------------------------------------
// TODO (Hiba & Oussama) :
// 1. Récupérer l'adresse IP cliente (req.ip).
// 2. Vérifier si l'IP est dans la Blacklist (commande NoSQL SISMEMBER).
// 3. Incrémenter le compteur atomique en RAM (commande NoSQL INCR).
// 4. Fixer la fenêtre d'expiration à 60 secondes (commande NoSQL EXPIRE).
// 5. Injecter les en-têtes RFC 6585 (RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset).
// 6. Bloquer à la 31ème requête avec HTTP 429 Too Many Requests et Retry-After.
// --------------------------------------------------------------------------

const rateLimiter = async (req, res, next) => {
  // TODO: Implémenter la logique du middleware
  next();
};

module.exports = rateLimiter;
