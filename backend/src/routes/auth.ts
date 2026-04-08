import { Router, type Request, type Response, type NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors/AppError';
import { RegisterSchema, LoginSchema, UpdateProfileSchema } from '../schemas/auth.schema';
import { authService } from '../services/auth.service';
import type { AuthRequest } from '../types';

const router = Router();

const REFRESH_COOKIE = 'gp_refresh_token';

function parseDuration(s: string): number {
  const n = parseInt(s, 10);
  if (s.endsWith('d')) return n * 24 * 60 * 60 * 1000;
  if (s.endsWith('h')) return n * 60 * 60 * 1000;
  if (s.endsWith('m')) return n * 60 * 1000;
  return n * 1000;
}

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: parseDuration(env.REFRESH_TOKEN_EXPIRES_IN),
  };
}

function setRefreshTokenCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, getRefreshCookieOptions());
}

function clearRefreshTokenCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
  });
}

function getRefreshTokenFromRequest(req: Request): string | null {
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookie = cookieHeader
      .split(';')
      .map(part => part.trim())
      .find(part => part.startsWith(`${REFRESH_COOKIE}=`));
    if (cookie) return decodeURIComponent(cookie.slice(REFRESH_COOKIE.length + 1));
  }

  const body = req.body as { refreshToken?: string } | undefined;
  return body?.refreshToken ?? null;
}

// POST /api/auth/register
router.post('/register', validate(RegisterSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { refreshToken, ...payload } = await authService.register(req.body);
    setRefreshTokenCookie(res, refreshToken);
    res.status(201).json(payload);
  } catch (err) { next(err); }
});

// POST /api/auth/login
router.post('/login', validate(LoginSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { refreshToken, ...payload } = await authService.login(req.body);
    setRefreshTokenCookie(res, refreshToken);
    res.json(payload);
  } catch (err) { next(err); }
});

// POST /api/auth/refresh  — renouvelle l'access token sans ré-authentification
router.post('/refresh', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const refreshToken = getRefreshTokenFromRequest(req);
    if (!refreshToken) throw new UnauthorizedError('Session expirée. Veuillez vous reconnecter.');

    const { refreshToken: newRefreshToken, ...payload } = await authService.refresh(refreshToken);
    setRefreshTokenCookie(res, newRefreshToken);
    res.json(payload);
  } catch (err) { next(err); }
});

// POST /api/auth/logout  — révoque le refresh token
router.post('/logout', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const refreshToken = getRefreshTokenFromRequest(req);
    if (refreshToken) await authService.logout(refreshToken);
    clearRefreshTokenCookie(res);
    res.json({ message: 'Déconnexion réussie.' });
  } catch (err) { next(err); }
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await authService.me((req as AuthRequest).user.id));
  } catch (err) { next(err); }
});

// PATCH /api/auth/profile
router.patch('/profile', authMiddleware, validate(UpdateProfileSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await authService.updateProfile((req as AuthRequest).user.id, req.body));
  } catch (err) { next(err); }
});

export default router;
