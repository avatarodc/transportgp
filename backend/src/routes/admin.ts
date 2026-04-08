import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { adminMiddleware } from '../middleware/admin';
import { validate } from '../middleware/validate';
import { adminService } from '../services/admin.service';

const router = Router();

// Toutes les routes admin nécessitent auth + rôle admin
router.use(authMiddleware, adminMiddleware);

const guard = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try { await fn(req, res); } catch (err) { next(err); }
  };

// ── Stats ─────────────────────────────────────────────────────────────────────
router.get('/stats', guard(async (_req, res) => {
  res.json(await adminService.getStats());
}));

// ── Utilisateurs ──────────────────────────────────────────────────────────────
router.get('/users', guard(async (req, res) => {
  const page  = Math.max(1, parseInt(req.query['page']  as string) || 1);
  const limit = Math.min(100, parseInt(req.query['limit'] as string) || 20);
  const role  = ['client', 'transporter', 'admin'].includes(req.query['role'] as string)
    ? (req.query['role'] as string) : undefined;
  res.json(await adminService.getUsers(page, limit, role));
}));

const RoleSchema   = z.object({ role: z.enum(['client', 'transporter', 'admin']) });
const ActiveSchema = z.object({ active: z.boolean() });

router.patch('/users/:id/role', validate(RoleSchema), guard(async (req, res) => {
  const id = parseInt(req.params['id'] as string);
  res.json(await adminService.setUserRole(id, req.body.role as string));
}));

router.patch('/users/:id/active', validate(ActiveSchema), guard(async (req, res) => {
  const id = parseInt(req.params['id'] as string);
  res.json(await adminService.setUserActive(id, req.body.active as boolean));
}));

// ── Rendez-vous ───────────────────────────────────────────────────────────────
router.get('/appointments', guard(async (req, res) => {
  const page  = Math.max(1, parseInt(req.query['page']  as string) || 1);
  const limit = Math.min(100, parseInt(req.query['limit'] as string) || 20);
  res.json(await adminService.getAllAppointments(page, limit));
}));

router.patch('/appointments/:id/status', guard(async (req, res) => {
  const { status } = req.body as { status: string };
  res.json(await adminService.updateAppointmentStatus(req.params['id'] as string, status));
}));

// ── Commandes ─────────────────────────────────────────────────────────────────
router.get('/orders', guard(async (req, res) => {
  const page  = Math.max(1, parseInt(req.query['page']  as string) || 1);
  const limit = Math.min(100, parseInt(req.query['limit'] as string) || 20);
  res.json(await adminService.getAllOrders(page, limit));
}));

// ── Transporteurs ─────────────────────────────────────────────────────────────
const TransporterSchema = z.object({
  name:         z.string().min(2).max(100),
  logo:         z.string().max(10).optional(),
  description:  z.string().optional(),
  pricePerKg:   z.number().int().min(0),
  basePrice:    z.number().int().min(0),
  deliveryTime: z.string().min(1).max(20),
  phone:        z.string().max(20).optional(),
  email:        z.string().email().optional(),
  maxWeight:    z.number().int().min(1),
  vehicleTypes: z.array(z.string()).min(1),
  destinations: z.array(z.string()).min(1),
});

const TransporterUpdateSchema = TransporterSchema.partial().extend({
  available: z.boolean().optional(),
});

router.get('/transporters', guard(async (_req, res) => {
  res.json(await adminService.getAllTransporters());
}));

router.post('/transporters', validate(TransporterSchema), guard(async (req, res) => {
  res.status(201).json(await adminService.createTransporter(req.body));
}));

router.patch('/transporters/:id', validate(TransporterUpdateSchema), guard(async (req, res) => {
  const id = parseInt(req.params['id'] as string);
  res.json(await adminService.updateTransporter(id, req.body));
}));

router.delete('/transporters/:id', guard(async (req, res) => {
  const id = parseInt(req.params['id'] as string);
  await adminService.deleteTransporter(id);
  res.json({ message: 'Transporteur supprimé.' });
}));

export default router;
