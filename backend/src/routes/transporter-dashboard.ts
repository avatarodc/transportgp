import { Router, type Request, type Response, type NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { UpdateStatusSchema } from '../schemas/order.schema';
import { orderService } from '../services/order.service';
import prisma from '../config/prisma';
import type { AuthRequest } from '../types';
import { ForbiddenError, NotFoundError } from '../errors/AppError';

const router = Router();

// Tous les endpoints exigent d'être authentifié en tant que transporteur
router.use(authMiddleware);

async function getTransporterProfile(userId: number) {
  const transporter = await prisma.transporter.findUnique({
    where: { userId },
    include: { destinations: true },
  });
  if (!transporter) throw new NotFoundError('Profil transporteur');
  return transporter;
}

// GET /api/transporter/profile — profil du transporteur connecté
router.get('/profile', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = (req as AuthRequest).user;
    if (user.role !== 'transporter') { res.status(403).json({ error: 'Accès réservé aux transporteurs.', code: 'FORBIDDEN' }); return; }
    res.json(await getTransporterProfile(user.id));
  } catch (err) { next(err); }
});

// GET /api/transporter/orders?page=1&limit=10 — commandes assignées à ce transporteur
router.get('/orders', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = (req as AuthRequest).user;
    if (user.role !== 'transporter') { res.status(403).json({ error: 'Accès réservé aux transporteurs.', code: 'FORBIDDEN' }); return; }

    const transporter = await getTransporterProfile(user.id);
    const page  = Math.max(1, parseInt(req.query['page']  as string) || 1);
    const limit = Math.min(50, parseInt(req.query['limit'] as string) || 10);
    const skip  = (page - 1) * limit;

    const [total, orders] = await prisma.$transaction([
      prisma.order.count({ where: { transporterId: transporter.id } }),
      prisma.order.findMany({
        where:   { transporterId: transporter.id },
        orderBy: { createdAt: 'desc' },
        skip, take: limit,
        include: {
          client:  { select: { id: true, name: true, email: true, phone: true } },
          tracking: { orderBy: { createdAt: 'asc' } },
        },
      }),
    ]);

    res.json({
      data: orders.map(o => ({
        id:               o.id,
        client_name:      o.client?.name  ?? '—',
        client_email:     o.client?.email ?? '—',
        client_phone:     o.client?.phone ?? '—',
        origin:           o.origin,
        destination:      o.destination,
        description:      o.description,
        weight:           Number(o.weight),
        total_price:      o.totalPrice,
        status:           o.status,
        created_at:       o.createdAt.toISOString(),
        tracking_history: o.tracking.map(t => ({ status: t.status, note: t.note, date: t.createdAt })),
      })),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
});

// PATCH /api/transporter/orders/:id/status — le transporteur fait avancer le statut
router.patch('/orders/:id/status', validate(UpdateStatusSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = (req as AuthRequest).user;
    if (user.role !== 'transporter') { res.status(403).json({ error: 'Accès réservé aux transporteurs.', code: 'FORBIDDEN' }); return; }

    // Vérifier que la commande appartient bien à ce transporteur
    const transporter = await getTransporterProfile(user.id);
    const order = await prisma.order.findUnique({ where: { id: req.params['id'] as string } });
    if (!order) throw new NotFoundError('Commande');
    if (order.transporterId !== transporter.id) throw new ForbiddenError("Cette commande n'est pas assignée à votre compte.");

    // Le transporteur ne peut pas annuler (seul le client ou l'admin peut)
    if (req.body.status === 'cancelled') {
      res.status(403).json({ error: 'Vous ne pouvez pas annuler une commande. Contactez le client ou un administrateur.', code: 'FORBIDDEN' });
      return;
    }

    res.json(await orderService.updateStatus(req.params['id'] as string, user.id, req.body, 'transporter'));
  } catch (err) { next(err); }
});

// PATCH /api/transporter/orders/:id/location — mise à jour position GPS
router.patch('/orders/:id/location', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = (req as AuthRequest).user;
    if (user.role !== 'transporter') {
      res.status(403).json({ error: 'Accès réservé aux transporteurs.', code: 'FORBIDDEN' });
      return;
    }

    const { latitude, longitude } = req.body as { latitude: number; longitude: number };
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      res.status(400).json({ error: 'latitude et longitude sont requis.', code: 'VALIDATION_ERROR' });
      return;
    }

    const transporter = await getTransporterProfile(user.id);
    const order = await prisma.order.findUnique({ where: { id: req.params['id'] as string } });
    if (!order) throw new NotFoundError('Commande');
    if (order.transporterId !== transporter.id) throw new ForbiddenError("Cette commande n'est pas la vôtre.");

    // Mise à jour position courante + historique
    await prisma.$transaction([
      prisma.$executeRaw`UPDATE orders SET current_lat = ${latitude}, current_lng = ${longitude}, location_at = NOW() WHERE id = ${req.params['id']}`,
      prisma.orderTracking.create({
        data: {
          orderId:   req.params['id'] as string,
          status:    order.status,
          note:      'Position mise à jour',
          latitude,
          longitude,
        },
      }),
    ]);

    res.json({ message: 'Position mise à jour.', latitude, longitude });
  } catch (err) { next(err); }
});

export default router;
