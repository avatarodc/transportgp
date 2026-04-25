import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host:     process.env['DB_HOST']     ?? 'localhost',
  port:     parseInt(process.env['DB_PORT'] ?? '5432'),
  database: process.env['DB_NAME']     ?? 'transportgp',
  user:     process.env['DB_USER']     ?? 'postgres',
  password: process.env['DB_PASSWORD'] ?? 'postgres',
});

pool.on('connect', () => console.log('PostgreSQL connecté'));
pool.on('error',   (err: Error) => console.error('Erreur PostgreSQL :', err.message));

export default pool;
