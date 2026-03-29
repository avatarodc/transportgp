# TransportGP — Agrégateur de Transporteurs

Plateforme web de mise en relation entre clients et transporteurs au Sénégal.
Projet ISI M1 GL 2025-2026.

---

## Stack technique

| Couche | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router v6 |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM |
| **Base de données** | PostgreSQL 16 |
| **Auth** | JWT (jsonwebtoken + bcryptjs) |
| **Validation** | Zod |
| **Sécurité** | Helmet, express-rate-limit |
| **Logs** | Winston, Morgan |
| **Tests** | Jest, ts-jest |
| **Docker** | Docker Compose (postgres + backend + frontend/nginx) |

---

## Architecture

```
examen/
├── frontend/          React + Vite
│   ├── src/
│   │   ├── contexts/  AuthContext, DataContext
│   │   ├── pages/     Home, Transporters, Orders, Appointments, Tracking, Profile…
│   │   ├── services/  api.ts (fetch wrapper)
│   │   ├── schemas/   Zod
│   │   └── types/     index.ts
│   └── nginx.conf
│
├── backend/           Express + Prisma
│   ├── prisma/        schema.prisma, seed.ts, migrations/
│   └── src/
│       ├── config/    env.ts (validation), prisma.ts
│       ├── errors/    AppError (hiérarchie)
│       ├── middleware/ auth, validate, errorHandler
│       ├── schemas/   Zod (auth, order, appointment, destination)
│       ├── services/  AuthService, OrderService, TransporterService…
│       ├── routes/    thin controllers
│       └── __tests__/ Jest unit tests
│
└── docker-compose.yml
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
# Configurer .env (voir .env.example)
npx prisma migrate dev --name init   # crée les tables
npx prisma db seed                   # insère les données de base
npm run dev                          # http://localhost:5000
```

### 2 — Frontend

```bash
cd frontend
npm install
npm run dev                          # http://localhost:5173
```

---

## Démarrage avec Docker

```bash
# À la racine du projet
cp backend/.env.example backend/.env   # ajuster les variables

docker compose up --build
```

| Service   | URL                   |
|-----------|-----------------------|
| Frontend  | http://localhost      |
| API       | http://localhost:5000 |
| Postgres  | localhost:5432        |

---

## Variables d'environnement backend

| Variable | Description | Défaut |
|---|---|---|
| `NODE_ENV` | Environnement (`development`/`production`) | `development` |
| `PORT` | Port du serveur | `5000` |
| `DATABASE_URL` | URL PostgreSQL | — |
| `JWT_SECRET` | Clé secrète JWT (≥ 16 chars) | — |
| `JWT_EXPIRES_IN` | Durée du token (ex: `7d`) | `7d` |
| `CLIENT_URL` | URL CORS autorisée | `http://localhost:5173` |

---

## API — Endpoints principaux

### Auth
| Méthode | Route | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Créer un compte | Non |
| POST | `/api/auth/login` | Connexion | Non |
| GET  | `/api/auth/me` | Profil connecté | Oui |
| PATCH | `/api/auth/profile` | Modifier profil | Oui |

### Transporteurs
| Méthode | Route | Description |
|---|---|---|
| GET | `/api/transporters` | Liste (filtres: destination, max_price, available_only, sort_by) |
| GET | `/api/transporters/:id` | Détail |

### Commandes
| Méthode | Route | Description | Auth |
|---|---|---|---|
| GET  | `/api/orders?page=1&limit=10` | Mes commandes (paginé) | Oui |
| GET  | `/api/orders/:id` | Détail + suivi | Non |
| POST | `/api/orders` | Créer une commande | Oui |
| PATCH | `/api/orders/:id/status` | Changer statut | Oui |

### Rendez-vous
| Méthode | Route | Description | Auth |
|---|---|---|---|
| GET  | `/api/appointments?page=1&limit=10` | Mes rendez-vous | Oui |
| POST | `/api/appointments` | Créer un rendez-vous | Oui |
| PATCH | `/api/appointments/:id/status` | Changer statut | Oui |

### Destinations
| Méthode | Route | Description | Auth |
|---|---|---|---|
| GET    | `/api/destinations` | Liste actives | Non |
| POST   | `/api/destinations` | Ajouter | Oui |
| PATCH  | `/api/destinations/:id` | Modifier | Oui |
| DELETE | `/api/destinations/:id` | Désactiver (soft delete) | Oui |

---

## Tests

```bash
cd backend
npm install
npm test              # lance tous les tests
npm run test:coverage # avec rapport de couverture
```

Tests disponibles :
- `auth.service.test.ts` — register, login, me
- `order.service.test.ts` — findById, create, updateStatus
- `transporter.service.test.ts` — findAll (avec filtres), findById

---

## Statuts de commande

```
pending → confirmed → picked_up → in_transit → out_for_delivery → delivered
                                                                 ↘ cancelled
```

---

## Auteur

Projet réalisé dans le cadre du cours React — ISI M1 GL 2025-2026.
