import { TransporterService } from '../services/transporter.service';
import { NotFoundError } from '../errors/AppError';
import type { PrismaClient } from '@prisma/client';

const makeTransporter = (id: number, dests: string[], available = true) => ({
  id, name: `Transporteur ${id}`, logo: '🚚',
  description: 'Description test', rating: '4.5',
  reviewCount: 100, pricePerKg: 150, basePrice: 2000,
  deliveryTime: '24h', phone: '+221 77 000 00 00',
  email: `t${id}@test.sn`, available, maxWeight: 5000,
  vehicleTypes: ['Camion'],
  destinations: dests.map(d => ({ destination: d })),
  createdAt: new Date(),
});

const mockDb = {
  transporter: {
    findMany:   jest.fn(),
    findUnique: jest.fn(),
  },
} as unknown as PrismaClient;

describe('TransporterService', () => {
  let service: TransporterService;

  beforeEach(() => {
    service = new TransporterService(mockDb);
    jest.clearAllMocks();
  });

  // ── findAll ───────────────────────────────────────────────────
  describe('findAll()', () => {
    it('retourne tous les transporteurs avec mapping camelCase → snake_case', async () => {
      (mockDb.transporter.findMany as jest.Mock).mockResolvedValue([
        makeTransporter(1, ['Dakar', 'Thiès']),
      ]);

      const result = await service.findAll({});

      expect(result).toHaveLength(1);
      expect(result[0].rating).toBe(4.5);          // Decimal → number
      expect(result[0].review_count).toBe(100);     // camelCase → snake_case
      expect(result[0].price_per_kg).toBe(150);
      expect(result[0].destinations).toEqual(['Dakar', 'Thiès']);
    });

    it('filtre par destination côté application', async () => {
      (mockDb.transporter.findMany as jest.Mock).mockResolvedValue([
        makeTransporter(1, ['Dakar', 'Thiès']),
        makeTransporter(2, ['Ziguinchor', 'Kolda']),
      ]);

      const result = await service.findAll({ destination: 'Dakar' });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(1);
    });

    it('retourne liste vide si aucun transporteur ne dessert la destination', async () => {
      (mockDb.transporter.findMany as jest.Mock).mockResolvedValue([
        makeTransporter(1, ['Dakar']),
      ]);

      const result = await service.findAll({ destination: 'Kédougou' });
      expect(result).toHaveLength(0);
    });
  });

  // ── findById ──────────────────────────────────────────────────
  describe('findById()', () => {
    it('retourne le transporteur avec ses destinations', async () => {
      (mockDb.transporter.findUnique as jest.Mock).mockResolvedValue(
        makeTransporter(1, ['Dakar', 'Thiès']),
      );

      const result = await service.findById(1);

      expect(result.id).toBe(1);
      expect(result.destinations).toEqual(['Dakar', 'Thiès']);
    });

    it('lève NotFoundError si transporteur inexistant', async () => {
      (mockDb.transporter.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findById(999)).rejects.toThrow(NotFoundError);
    });
  });
});
