# 🛡️ RedisShield - High-Performance API Rate Limiter (NoSQL)

> **Projet P03 :** Système de Rate Limiting API REST & Protection Layer 7 DoS avec Redis NoSQL.  
> **Établissement :** Faculté Polydisciplinaire de Khouribga (FPK) – Université Sultan Moulay Slimane (USMS).  
> **Équipe de Réalisation (Binôme) :** Oussama & Hiba.

---

## 📌 Présentation du Projet
**RedisShield** est une solution de sécurité et de régulation de flux conçue pour protéger les points d'entrée d'API REST contre les attaques par déni de service applicatif (Layer 7 DoS) et le scraping abusif, en s'appuyant sur la rapidité de la mémoire vive de **Redis NoSQL**.

La règle métier impose un plafond strict de **30 requêtes par minute par adresse IP** avec des réponses HTTP normalisées selon les standards IETF & RFC 6585.

---

## 🏗️ Architecture du Répertoire
```text
redis-shield/
├── config/
│   └── redis.js          # Module de connexion NoSQL (client ioredis & Fail-Open)
├── middleware/
│   └── rateLimiter.js    # Cœur de l'interception et algorithme NoSQL (INCR, TTL, Blacklist)
├── public/               # Interface Web de démonstration
│   ├── index.html        # Structure du Dashboard de supervision
│   └── app.js            # Télémétrie et requêtes en temps réel
├── tests/
│   └── locustfile.py     # Banc d'essai de charge 100 requêtes (Locust)
├── .env.example          # Gabarit des variables d'environnement
├── .gitignore            # Fichiers ignorés par Git (node_modules, .env)
├── package.json          # Dépendances Node.js (express, ioredis, dotenv, cors)
└── server.js             # Serveur Express et points d'accès de l'API
```

---

## 👥 Équipe de Réalisation (Binôme)
Projet académique réalisé conjointement dans le cadre du module **Bases de Données NoSQL** :
- **Oussama**
- **Hiba**

---

## 🚀 Démarrage Rapide
```bash
# 1. Cloner le projet
git clone https://github.com/oussamaoubaha/redis-shield.git
cd redis-shield

# 2. Installer les dépendances
npm install

# 3. Créer son fichier .env local
cp .env.example .env

# 4. Lancer en mode développement
npm run dev
```
