// env doit être importé en premier — valide les variables et appelle dotenv.config()
import { env } from './config/env';

import express    from 'express';
import cors       from 'cors';
import helmet     from 'helmet';
import morgan     from 'morgan';
import rateLimit  from 'express-rate-limit';
import swaggerUi  from 'swagger-ui-express';
import prisma     from './config/prisma';
import logger     from './logger';
import { swaggerSpec }    from './swagger';
import { errorHandler }   from './middleware/errorHandler';
import authRoutes         from './routes/auth';
import transporterRoutes  from './routes/transporters';
import orderRoutes        from './routes/orders';
import appointmentRoutes  from './routes/appointments';
import destinationRoutes  from './routes/destinations';
import adminRoutes        from './routes/admin';
import transporterDashboardRoutes from './routes/transporter-dashboard';

const app  = express();
const PORT = parseInt(env.PORT);

// ── Sécurité ──────────────────────────────────────────────────────────────
// Swagger UI nécessite que Content-Security-Policy autorise les scripts inline
app.use(helmet({ contentSecurityPolicy: env.NODE_ENV === 'production' }));
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));

// Rate limiting global
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      env.NODE_ENV === 'production' ? 100 : 1000,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Trop de requêtes. Réessayez dans 15 minutes.', code: 'RATE_LIMIT' },
}));

// Rate limiting sur l'auth
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      env.NODE_ENV === 'production' ? 10 : 100,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.', code: 'RATE_LIMIT' },
});

// ── Parsing & Logging ─────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// ── Swagger UI ────────────────────────────────────────────────────────────
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'TransportGP API Docs',
  swaggerOptions: { persistAuthorization: true },
}));

// ── Routes ────────────────────────────────────────────────────────────────
app.use('/api/auth',         authLimiter, authRoutes);
app.use('/api/transporters', transporterRoutes);
app.use('/api/orders',       orderRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/admin',        adminRoutes);
app.use('/api/transporter',  transporterDashboardRoutes);

// ── Health check ──────────────────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'connected', env: env.NODE_ENV, time: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'disconnected', error: (err as Error).message });
  }
});

// ── 404 ───────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} introuvable.`, code: 'NOT_FOUND' });
});

// ── Erreur centrale (doit être en dernier) ────────────────────────────────
app.use(errorHandler);

// ── Démarrage ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`🚀  TransportGP API démarrée sur http://localhost:${PORT} [${env.NODE_ENV}]`);
  logger.info(`📖  Swagger UI : http://localhost:${PORT}/api/docs`);
});

export default app;
