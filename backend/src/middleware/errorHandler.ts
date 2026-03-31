import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import logger from '../logger';

/**
 * Middleware d'erreur central — doit être enregistré en DERNIER dans server.ts.
 * - AppError  → réponse JSON structurée avec le bon status code
 * - Autre     → log + 500 générique (pas de détails internes exposés)
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message, code: err.code });
    return;
  }

  logger.error('Erreur non gérée', { message: err.message, stack: err.stack });
  res.status(500).json({ error: 'Erreur interne du serveur.', code: 'INTERNAL_ERROR' });
}
