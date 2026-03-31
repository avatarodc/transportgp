import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { type ZodSchema, ZodError } from 'zod';

/**
 * Middleware de validation Zod.
 * Valide req.body contre le schéma fourni.
 * En cas d'erreur, répond 400 avec le détail des champs invalides.
 * En cas de succès, remplace req.body par les données parsées (strip + coerce).
 */
export function validate(schema: ZodSchema): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = (result.error as ZodError).errors.map(e => ({
        field:   e.path.join('.') || 'body',
        message: e.message,
      }));
      res.status(400).json({ error: 'Données invalides.', details });
      return;
    }
    req.body = result.data;
    next();
  };
}
