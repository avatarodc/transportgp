import dotenv from 'dotenv';
dotenv.config();

import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV:                 z.enum(['development', 'production', 'test']).default('development'),
  PORT:                     z.string().default('5000'),
  DATABASE_URL:             z.string().min(1, 'DATABASE_URL est requis.'),
  JWT_SECRET:               z.string().min(16, 'JWT_SECRET doit faire au moins 16 caractères.'),
  JWT_EXPIRES_IN:           z.string().default('15m'),
  REFRESH_TOKEN_SECRET:     z.string().min(16, 'REFRESH_TOKEN_SECRET doit faire au moins 16 caractères.'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('30d'),
  CLIENT_URL:               z.string().url().default('http://localhost:5173'),
});

function validateEnv() {
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    console.error('❌  Variables d\'environnement invalides :');
    result.error.errors.forEach(e => {
      console.error(`   • ${e.path.join('.')} — ${e.message}`);
    });
    process.exit(1);
  }
  return result.data;
}

export const env = validateEnv();
export type Env  = typeof env;
