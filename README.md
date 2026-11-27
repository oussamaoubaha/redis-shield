# 🛡️ RedisShield - High-Performance API Rate Limiter (NoSQL)

> **Projet P03 :** Système de Rate Limiting API REST & Protection Layer 7 DoS avec Redis NoSQL.  
> **Établissement :** Faculté Polydisciplinaire de Khouribga (FPK) – Université Sultan Moulay Slimane (USMS).  
> **Équipe de Réalisation :** **Oussama** (Lead Architecte / QA) & **Hiba** (Backend Developer / Redis Specialist).

---

## 📌 Présentation du Projet
**RedisShield** est une solution de sécurité conçue pour réguler le trafic d'une API REST et bloquer les abus (Layer 7 DoS, scraping agressif) grâce à la rapidité de la mémoire vive de **Redis NoSQL**.

La règle métier impose un plafond strict de **30 requêtes par minute par adresse IP** avec des réponses normalisées selon les standards IETF & RFC 6585.

---

## 🏗️ Architecture du Répertoire
```text
redis-shield/
├── config/
│   └── redis.js          # Module de connexion NoSQL (TODO: Hiba)
├── middleware/
│   └── rateLimiter.js    # Cœur de l'interception et algorithme NoSQL (TODO: Hiba & Oussama)
├── public/               # Interface Web de démonstration
│   ├── index.html        # Structure du Dashboard (TODO: Oussama)
│   └── app.js            # Télémétrie et graphiques temps réel (TODO: Oussama)
├── tests/
│   └── locustfile.py     # Banc d'essai de charge 100 utilisateurs (TODO: Oussama)
├── .env.example          # Gabarit des variables d'environnement
├── .gitignore            # Fichiers ignorés par Git
├── package.json          # Dépendances Node.js
└── server.js             # Serveur Express et points d'accès
```

---

## 👥 Répartition du Travail & Collaboration (RACI)

- **Oussama (Lead Architecte & QA) :**
  - Mise en place de l'architecture logicielle.
  - Conception et développement du Dashboard Web interactif (`public/`).
  - Élaboration du banc de test de charge massif avec Locust (`tests/`).
  - Revue de code et intégration continue.

- **Hiba (Backend Developer & Redis Specialist) :**
  - Déploiement et configuration de Redis sous Linux Ubuntu (Port 6379).
  - Implémentation du module de connexion Redis et tolérance aux pannes (`config/redis.js`).
  - Développement des requêtes NoSQL atomiques (`INCR`, `EXPIRE`, `TTL`, `SISMEMBER`) dans `middleware/rateLimiter.js`.

---

## 🚀 Démarrage pour les Collaborateurs
```bash
# 1. Cloner le projet
git clone <URL_DU_REPO>
cd redis-shield

# 2. Installer les paquets
npm install

# 3. Créer son fichier .env local
cp .env.example .env

# 4. Lancer en mode développement
npm run dev
```
