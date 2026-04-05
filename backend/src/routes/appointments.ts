import { Router, type Request, type Response, type NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { CreateAppointmentSchema, UpdateApptStatusSchema } from '../schemas/appointment.schema';
import { appointmentService } from '../services/appointment.service';
import type { AuthRequest } from '../types';

const router = Router();

// GET /api/appointments?page=1&limit=10
router.get('/', authMiddleware, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page  = Math.max(1, parseInt(req.query['page']  as string) || 1);
    const limit = Math.min(50, parseInt(req.query['limit'] as string) || 10);
    res.json(await appointmentService.findAll((req as AuthRequest).user.id, page, limit));
  } catch (err) { next(err); }
});

// POST /api/appointments
router.post('/', authMiddleware, validate(CreateAppointmentSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.status(201).json(await appointmentService.create((req as AuthRequest).user.id, req.body));
  } catch (err) { next(err); }
});

// PATCH /api/appointments/:id/status
router.patch('/:id/status', authMiddleware, validate(UpdateApptStatusSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await appointmentService.updateStatus(
      req.params['id'] as string,
      (req as AuthRequest).user.id,
      req.body,
    ));
  } catch (err) { next(err); }
});

export default router;
