import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { RegisterSchema, LoginSchema, UpdateProfileSchema } from '../schemas/auth.schema';
import { authService } from '../services/auth.service';
import type { AuthRequest } from '../types';

const router = Router();

const RefreshSchema = z.object({ refreshToken: z.string().min(1) });

// POST /api/auth/register
router.post('/register', validate(RegisterSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.status(201).json(await authService.register(req.body));
  } catch (err) { next(err); }
});

// POST /api/auth/login
router.post('/login', validate(LoginSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await authService.login(req.body));
  } catch (err) { next(err); }
});

// POST /api/auth/refresh  — renouvelle l'access token sans ré-authentification
router.post('/refresh', validate(RefreshSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await authService.refresh(req.body.refreshToken as string));
  } catch (err) { next(err); }
});

// POST /api/auth/logout  — révoque le refresh token
router.post('/logout', validate(RefreshSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await authService.logout(req.body.refreshToken as string);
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
