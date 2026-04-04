import type { RequestHandler } from 'express';
import type { AuthRequest } from '../types';

/**
 * Middleware admin — à utiliser APRÈS authMiddleware.
 * Bloque les requêtes dont le rôle n'est pas "admin".
 */
export const adminMiddleware: RequestHandler = (req, res, next): void => {
  const role = (req as AuthRequest).user?.role;
  if (role !== 'admin') {
    res.status(403).json({ error: 'Accès réservé aux administrateurs.', code: 'FORBIDDEN' });
    return;
  }
  next();
};
