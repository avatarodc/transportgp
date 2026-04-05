import { Router, type Request, type Response, type NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { CreateOrderSchema, UpdateStatusSchema } from '../schemas/order.schema';
import { orderService } from '../services/order.service';
import prisma from '../config/prisma';
import type { AuthRequest } from '../types';

const router = Router();

// GET /api/orders?page=1&limit=10
router.get('/', authMiddleware, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page  = Math.max(1, parseInt(req.query['page']  as string) || 1);
    const limit = Math.min(50, parseInt(req.query['limit'] as string) || 10);
    res.json(await orderService.findAll((req as AuthRequest).user.id, page, limit));
  } catch (err) { next(err); }
});

// GET /api/orders/:id  (public – suivi de commande)
router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await orderService.findById(req.params['id'] as string));
  } catch (err) { next(err); }
});

// POST /api/orders
router.post('/', authMiddleware, validate(CreateOrderSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.status(201).json(await orderService.create((req as AuthRequest).user.id, req.body));
  } catch (err) { next(err); }
});

// GET /api/orders/:id/location — position GPS actuelle (public pour le suivi)
router.get('/:id/location', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await prisma.$queryRaw<
      { current_lat: number | null; current_lng: number | null; location_at: Date | null }[]
    >`SELECT current_lat, current_lng, location_at FROM orders WHERE id = ${req.params['id']}`;

    const row = result[0];
    if (!row) { res.status(404).json({ error: 'Commande introuvable.' }); return; }

    res.json({
      latitude:   row.current_lat,
      longitude:  row.current_lng,
      locationAt: row.location_at,
    });
  } catch (err) { next(err); }
});

// PATCH /api/orders/:id/status
router.patch('/:id/status', authMiddleware, validate(UpdateStatusSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await orderService.updateStatus(
      req.params['id'] as string,
      (req as AuthRequest).user.id,
      req.body,
      (req as AuthRequest).user.role,
    ));
  } catch (err) { next(err); }
});

export default router;
