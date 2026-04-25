# TransportGP — Plateforme de Transport au Sénégal

> Agrégateur de transporteurs : mise en relation entre clients et transporteurs, gestion de commandes, suivi GPS en temps réel et tableau de bord admin.

Projet ISI M1 GL — 2025-2026

---

## Aperçu

TransportGP est une application web fullstack permettant à des clients de réserver des services de transport, de suivre leurs livraisons en temps réel et de gérer leurs commandes. Les transporteurs disposent d'un tableau de bord dédié et les administrateurs d'un panel complet de gestion.

---

## Stack technique

| Couche | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, TanStack Query |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM |
| **Base de données** | PostgreSQL 16 |
| **Auth** | JWT access token (15 min) + Refresh token (30 j, rotation, stockage haché) |
| **Validation** | Zod (backend + frontend) |
| **Sécurité** | Helmet, express-rate-limit, CORS |
| **Logs** | Winston, Morgan |
| **Tests** | Jest, ts-jest (21 tests) |
| **Docs API** | Swagger UI (`/api/docs`) |
| **Cartographie** | React Leaflet (suivi GPS) |
| **Graphiques** | Recharts (dashboards) |
| **Docker** | Docker Compose (postgres + backend + frontend/nginx) |
| **CI/CD** | GitLab CI (lint → test → build → deploy) |

---

## Architecture du projet

```
examen/
├── frontend/                   React + Vite
│   └── src/
│       ├── features/           Modules fonctionnels
│       │   ├── admin/          Panel administrateur
│       │   ├── auth/           Connexion / inscription
│       │   ├── client/         Espace client (commandes, suivi)
│       │   ├── transporter/    Tableau de bord transporteur
│       │   ├── dmt/            DMT (destinations, mobilité, tarifs)
│       │   └── public/         Pages publiques
│       ├── shared/             Composants, hooks et services réutilisables
│       ├── contexts/           AuthContext (gestion session)
│       └── types/              Types TypeScript partagés
│
├── backend/                    Express + Prisma
│   ├── prisma/
│   │   ├── schema.prisma       Modèles de données
│   │   ├── seed.ts             Données initiales
│   │   └── migrations/         Historique des migrations
│   └── src/
│       ├── config/             Connexion DB, variables d'env
│       ├── errors/             Hiérarchie AppError
│       ├── middleware/         Auth JWT, validation Zod, gestion erreurs
│       ├── schemas/            Schémas Zod
│       ├── services/           Logique métier
│       ├── routes/             Contrôleurs (thin controllers)
│       ├── swagger.ts          Définition OpenAPI
│       └── __tests__/          Tests Jest
│
├── docker-compose.yml
└── .gitlab-ci.yml
```

---

## Démarrage rapide (développement)

### Prérequis

- Node.js ≥ 20
- PostgreSQL 16
- npm

### 1 — Backend

```bash
cd backend
npm install

# Copier et configurer les variables d'environnement
cp .env.example .env

# Créer les tables et appliquer les migrations
npx prisma migrate dev

# Insérer les données de départ (admin, transporteurs, destinations)
npm run db:seed

# Lancer le serveur de développement
npm run dev        # http://localhost:5000
                   # Swagger UI : http://localhost:5000/api/docs
```

### 2 — Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

---

## Démarrage avec Docker

```bash
# Copier et ajuster les variables
cp backend/.env.example backend/.env

# Lancer tous les services
docker compose up --build
```

| Service   | URL                        |
|-----------|----------------------------|
| Frontend  | http://localhost           |
| API       | http://localhost:5000      |
| Swagger   | http://localhost:5000/api/docs |
| PostgreSQL | localhost:5432            |

---

## Variables d'environnement

Créer `backend/.env` à partir de `backend/.env.example` :

| Variable | Description | Valeur par défaut |
|---|---|---|
| `NODE_ENV` | Environnement (`development` / `production`) | `development` |
| `PORT` | Port du serveur Express | `5000` |
| `DATABASE_URL` | URL de connexion PostgreSQL | — |
| `JWT_SECRET` | Clé secrète access token (≥ 32 chars) | — |
| `JWT_EXPIRES_IN` | Durée de l'access token | `15m` |
| `REFRESH_TOKEN_SECRET` | Clé secrète refresh token (≥ 32 chars) | — |
| `REFRESH_TOKEN_EXPIRES_IN` | Durée du refresh token | `30d` |
| `CLIENT_URL` | URL CORS autorisée | `http://localhost:5173` |

---

## Compte administrateur par défaut

Après `npm run db:seed` :

| Champ | Valeur |
|---|---|
| Email | `admin@transportgp.sn` |
| Mot de passe | `Admin2024!` |

---

## API — Endpoints principaux

La documentation complète est disponible sur Swagger UI : `GET /api/docs`

### Authentification

| Méthode | Route | Description | Auth |
|---|---|---|---|
| `POST` | `/api/auth/register` | Créer un compte | Non |
| `POST` | `/api/auth/login` | Connexion (access + refresh token) | Non |
| `POST` | `/api/auth/refresh` | Renouveler l'access token | Non |
| `POST` | `/api/auth/logout` | Révoquer le refresh token | Oui |
| `GET` | `/api/auth/me` | Profil connecté | Oui |
| `PATCH` | `/api/auth/profile` | Modifier son profil | Oui |

### Transporteurs

| Méthode | Route | Description | Auth |
|---|---|---|---|
| `GET` | `/api/transporters` | Liste (filtres : destination, max_price, available_only, sort_by) | Non |
| `GET` | `/api/transporters/:id` | Détail d'un transporteur | Non |
| `GET` | `/api/transporters/dashboard` | Tableau de bord transporteur | Oui |

### Commandes

| Méthode | Route | Description | Auth |
|---|---|---|---|
| `GET` | `/api/orders` | Mes commandes (paginé) | Oui |
| `GET` | `/api/orders/:id` | Détail + position GPS | Non |
| `POST` | `/api/orders` | Créer une commande | Oui |
| `PATCH` | `/api/orders/:id/status` | Mettre à jour le statut | Oui |
| `PATCH` | `/api/orders/:id/cancel` | Annuler une commande | Oui |

### Rendez-vous

| Méthode | Route | Description | Auth |
|---|---|---|---|
| `GET` | `/api/appointments` | Mes rendez-vous (paginé) | Oui |
| `POST` | `/api/appointments` | Créer un rendez-vous | Oui |
| `PATCH` | `/api/appointments/:id/status` | Changer le statut | Oui |

### Destinations

| Méthode | Route | Description | Auth |
|---|---|---|---|
| `GET` | `/api/destinations` | Liste des destinations actives | Non |
| `POST` | `/api/destinations` | Ajouter une destination | Oui |
| `PATCH` | `/api/destinations/:id` | Modifier une destination | Oui |
| `DELETE` | `/api/destinations/:id` | Désactiver (soft delete) | Oui |

### Administration

| Méthode | Route | Description | Auth (Admin) |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | Statistiques globales | Oui |
| `GET` | `/api/admin/users` | Liste des utilisateurs | Oui |
| `PATCH` | `/api/admin/users/:id/toggle` | Activer / désactiver un compte | Oui |
| `GET` | `/api/admin/orders` | Toutes les commandes | Oui |
| `GET` | `/api/admin/transporters` | Tous les transporteurs | Oui |

---

## Cycle de vie d'une commande

```
pending → confirmed → picked_up → in_transit → out_for_delivery → delivered
                                                                 ↘ cancelled
```

---

## Tests

```bash
cd backend
npm test              # Lance les 21 tests
npm run test:coverage # Avec rapport de couverture
```

Suites de tests :
- `auth.service.test.ts` — register, login, refresh token, me
- `order.service.test.ts` — findById, create, updateStatus, cancel
- `transporter.service.test.ts` — findAll (filtres), findById, dashboard

---

## CI/CD GitLab

Le pipeline `.gitlab-ci.yml` comprend 4 étapes :

| Étape | Commande | Déclencheur |
|---|---|---|
| `lint` | `tsc --noEmit` (typecheck) | Tous les pushs |
| `test` | `jest --passWithNoTests` | Tous les pushs |
| `build` | `docker build` | Branche `main` |
| `deploy` | SSH vers staging / prod | Tag `v*` |

---

## Fonctionnalités principales

- **Espace client** : recherche de transporteurs avec filtres, réservation, suivi GPS en temps réel sur carte Leaflet, annulation de commande
- **Espace transporteur** : tableau de bord avec statistiques (commandes, revenus, avis), liste des courses
- **Panel admin** : graphiques (Recharts), gestion des utilisateurs / commandes / transporteurs, activation/désactivation de comptes
- **Authentification sécurisée** : access token courte durée (15 min) + refresh token rotatif (30 j) stocké haché en base
- **Documentation interactive** : Swagger UI intégré

---

## Auteur

Projet réalisé dans le cadre du cours React — ISI M1 GL 2025-2026.
