-- ============================================================
-- TransportGP – Schéma PostgreSQL
-- ISI M1 GL 2025-2026
-- ============================================================

-- Nettoyage (ordre inverse des dépendances)
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS order_tracking CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS transporter_destinations CASCADE;
DROP TABLE IF EXISTS transporters CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS destinations CASCADE;

-- ============================================================
-- DESTINATIONS
-- ============================================================
CREATE TABLE destinations (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(100) UNIQUE NOT NULL,
    region     VARCHAR(100),
    active     BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- UTILISATEURS
-- ============================================================
CREATE TABLE users (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(150) UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,
    phone       VARCHAR(20),
    role        VARCHAR(20) NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'transporter')),
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- TRANSPORTEURS
-- ============================================================
CREATE TABLE transporters (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    logo            VARCHAR(10) DEFAULT '🚚',
    description     TEXT,
    rating          NUMERIC(2,1) DEFAULT 4.0,
    review_count    INTEGER DEFAULT 0,
    price_per_kg    INTEGER NOT NULL DEFAULT 100,
    base_price      INTEGER NOT NULL DEFAULT 2000,
    delivery_time   VARCHAR(20) DEFAULT '48h',
    phone           VARCHAR(20),
    email           VARCHAR(150),
    available       BOOLEAN DEFAULT TRUE,
    max_weight      INTEGER DEFAULT 5000,
    vehicle_types   TEXT[],
    created_at      TIMESTAMP DEFAULT NOW()
);

CREATE TABLE transporter_destinations (
    transporter_id  INTEGER REFERENCES transporters(id) ON DELETE CASCADE,
    destination     VARCHAR(100) NOT NULL,
    PRIMARY KEY (transporter_id, destination)
);

-- ============================================================
-- COMMANDES
-- ============================================================
CREATE TABLE orders (
    id              VARCHAR(30) PRIMARY KEY,
    client_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
    transporter_id  INTEGER REFERENCES transporters(id) ON DELETE SET NULL,
    origin          VARCHAR(100) NOT NULL,
    destination     VARCHAR(100) NOT NULL,
    description     TEXT,
    weight          NUMERIC(10,2) NOT NULL,
    total_price     INTEGER NOT NULL,
    status          VARCHAR(30) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','confirmed','picked_up','in_transit','out_for_delivery','delivered','cancelled')),
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);

CREATE TABLE order_tracking (
    id          SERIAL PRIMARY KEY,
    order_id    VARCHAR(30) REFERENCES orders(id) ON DELETE CASCADE,
    status      VARCHAR(30) NOT NULL,
    note        TEXT,
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- RENDEZ-VOUS
-- ============================================================
CREATE TABLE appointments (
    id          VARCHAR(30) PRIMARY KEY,
    order_id    VARCHAR(30) REFERENCES orders(id) ON DELETE CASCADE,
    client_id   INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(20) NOT NULL CHECK (type IN ('pickup', 'delivery')),
    date        DATE NOT NULL,
    time        TIME NOT NULL,
    address     TEXT NOT NULL,
    note        TEXT,
    status      VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled')),
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- DONNÉES DE BASE – destinations
-- ============================================================
INSERT INTO destinations (name, region) VALUES
  ('Dakar',        'Dakar'),
  ('Pikine',       'Dakar'),
  ('Guédiawaye',   'Dakar'),
  ('Rufisque',     'Dakar'),
  ('Thiès',        'Thiès'),
  ('Mbour',        'Thiès'),
  ('Tivaouane',    'Thiès'),
  ('Saint-Louis',  'Saint-Louis'),
  ('Louga',        'Louga'),
  ('Matam',        'Matam'),
  ('Kaolack',      'Kaolack'),
  ('Fatick',       'Fatick'),
  ('Kaffrine',     'Kaffrine'),
  ('Diourbel',     'Diourbel'),
  ('Touba',        'Diourbel'),
  ('Ziguinchor',   'Ziguinchor'),
  ('Kolda',        'Kolda'),
  ('Sédhiou',      'Sédhiou'),
  ('Tambacounda',  'Tambacounda'),
  ('Kédougou',     'Kédougou');

-- ============================================================
-- DONNÉES DE BASE – transporteurs
-- ============================================================
INSERT INTO transporters (name, logo, description, rating, review_count, price_per_kg, base_price, delivery_time, phone, email, available, max_weight, vehicle_types)
VALUES
  ('DakarExpress',   '🚚', 'Transport rapide et fiable dans tout le Sénégal',          4.8, 324, 150, 2000, '24h',  '+221 77 123 45 67', 'contact@dakarexpress.sn',  TRUE,  5000, ARRAY['Camionnette','Camion']),
  ('SenégalFret',    '🏭', 'Spécialiste du fret lourd et des marchandises en vrac',     4.5, 210, 120, 3500, '48h',  '+221 76 234 56 78', 'info@senegafret.sn',        TRUE,  20000, ARRAY['Camion','Semi-remorque']),
  ('ZiguTransport',  '🚐', 'Connexion Casamance – Dakar avec soin et ponctualité',      4.6, 156, 200, 5000, '72h',  '+221 78 345 67 89', 'contact@zigutransport.sn',  TRUE,  8000, ARRAY['Camionnette','Camion']),
  ('NordLogistique', '📦', 'Transport professionnel dans le nord du Sénégal',           4.3, 98,  130, 2800, '36h',  '+221 70 456 78 90', 'nord@nlogistique.sn',       TRUE,  3000, ARRAY['Fourgon','Camionnette']),
  ('TambaFret',      '🛻', 'Votre partenaire fiable pour la région Est',                4.4, 134, 175, 4000, '48h',  '+221 77 567 89 01', 'info@tambafret.sn',          FALSE, 10000, ARRAY['Camion','Pick-up']),
  ('RapidoColis',    '⚡', 'Livraison express de colis et documents',                   4.9, 512, 300, 1500, '6h',   '+221 76 678 90 12', 'express@rapidocolis.sn',    TRUE,  50,   ARRAY['Moto','Voiture']);

INSERT INTO transporter_destinations (transporter_id, destination) VALUES
  (1,'Dakar'),(1,'Thiès'),(1,'Mbour'),(1,'Rufisque'),(1,'Pikine'),
  (2,'Dakar'),(2,'Saint-Louis'),(2,'Louga'),(2,'Kaolack'),(2,'Touba'),
  (3,'Ziguinchor'),(3,'Kolda'),(3,'Sédhiou'),(3,'Dakar'),(3,'Kaolack'),
  (4,'Saint-Louis'),(4,'Louga'),(4,'Matam'),(4,'Thiès'),(4,'Dakar'),
  (5,'Tambacounda'),(5,'Kédougou'),(5,'Kaffrine'),(5,'Dakar'),(5,'Kaolack'),
  (6,'Dakar'),(6,'Thiès'),(6,'Mbour'),(6,'Rufisque'),(6,'Pikine'),(6,'Guédiawaye');
