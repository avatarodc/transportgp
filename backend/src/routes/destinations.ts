import { Router, type Request, type Response, type NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { CreateDestinationSchema, UpdateDestinationSchema } from '../schemas/destination.schema';
import { destinationService } from '../services/destination.service';

const router = Router();

// GET /api/destinations  – public
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await destinationService.findAll());
  } catch (err) { next(err); }
});

// POST /api/destinations  – authentifié
router.post('/', authMiddleware, validate(CreateDestinationSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.status(201).json(await destinationService.create(req.body));
  } catch (err) { next(err); }
});

// PATCH /api/destinations/:id
router.patch('/:id', authMiddleware, validate(UpdateDestinationSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await destinationService.update(Number(req.params['id']), req.body));
  } catch (err) { next(err); }
});

// DELETE /api/destinations/:id  – désactivation douce
router.delete('/:id', authMiddleware, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await destinationService.softDelete(Number(req.params['id'])));
  } catch (err) { next(err); }
});

export default router;
