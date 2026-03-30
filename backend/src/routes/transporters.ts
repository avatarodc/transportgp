import { Router, type Request, type Response, type NextFunction } from 'express';
import { transporterService, type TransporterFilters } from '../services/transporter.service';

const router = Router();

// GET /api/transporters
router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const filters = req.query as TransporterFilters;
    res.json(await transporterService.findAll(filters));
  } catch (err) { next(err); }
});

// GET /api/transporters/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await transporterService.findById(Number(req.params['id'])));
  } catch (err) { next(err); }
});

export default router;
