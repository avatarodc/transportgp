import { OrderService } from '../services/order.service';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError';
import type { PrismaClient } from '@prisma/client';

const mockTracking   = [{ status: 'pending', note: 'Commande créée', createdAt: new Date() }];
const mockTransporter = { id: 1, name: 'DakarExpress' };

const mockOrderFull = {
  id: 'CMD-2026-001', clientId: 1, transporterId: 1,
  origin: 'Dakar', destination: 'Thiès', description: null,
  weight: 50, totalPrice: 9500, status: 'pending',
  createdAt: new Date(), updatedAt: new Date(),
  transporter: mockTransporter,
  tracking:    mockTracking,
};

const mockDb = {
  order: {
    findUnique: jest.fn(),
    findMany:   jest.fn(),
    count:      jest.fn(),
    create:     jest.fn(),
    update:     jest.fn(),
  },
  transporter:   { findUnique: jest.fn() },
  orderTracking: { create: jest.fn() },
  $transaction:  jest.fn(),
} as unknown as PrismaClient;

describe('OrderService', () => {
  let service: OrderService;

  beforeEach(() => {
    service = new OrderService(mockDb);
    jest.clearAllMocks();
  });

  // ── findById ──────────────────────────────────────────────────
  describe('findById()', () => {
    it('retourne la commande avec ses relations mappées', async () => {
      (mockDb.order.findUnique as jest.Mock).mockResolvedValue(mockOrderFull);

      const result = await service.findById('CMD-2026-001');

      expect(result.id).toBe('CMD-2026-001');
      expect(result.transporter_name).toBe('DakarExpress');
      expect(result.weight).toBe(50);
      expect(result.total_price).toBe(9500);
      expect(result.tracking_history).toHaveLength(1);
    });

    it('lève NotFoundError si commande inexistante', async () => {
      (mockDb.order.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findById('CMD-XXXX')).rejects.toThrow(NotFoundError);
    });
  });

  // ── create ────────────────────────────────────────────────────
  describe('create()', () => {
    it('crée une commande et calcule le prix correctement', async () => {
      (mockDb.transporter.findUnique as jest.Mock).mockResolvedValue({
        id: 1, available: true, basePrice: 2000, pricePerKg: 150,
      });
      (mockDb.order.count as jest.Mock).mockResolvedValue(0);
      (mockDb.$transaction as jest.Mock).mockResolvedValue([{}, {}]);
      (mockDb.order.findUnique as jest.Mock).mockResolvedValue(mockOrderFull);

      const result = await service.create(1, {
        transporter_id: 1, origin: 'Dakar', destination: 'Thiès', weight: 50,
      });

      expect(result.id).toBe('CMD-2026-001');
      // Prix = base (2000) + poids (50) * tarif (150) = 9500
      expect(result.total_price).toBe(9500);
    });

    it('lève NotFoundError si transporteur inexistant', async () => {
      (mockDb.transporter.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.create(1, { transporter_id: 99, origin: 'Dakar', destination: 'Thiès', weight: 10 }),
      ).rejects.toThrow(NotFoundError);
    });

    it('lève ValidationError si transporteur indisponible', async () => {
      (mockDb.transporter.findUnique as jest.Mock).mockResolvedValue({
        id: 1, available: false, basePrice: 2000, pricePerKg: 150,
      });

      await expect(
        service.create(1, { transporter_id: 1, origin: 'Dakar', destination: 'Thiès', weight: 10 }),
      ).rejects.toThrow(ValidationError);
    });
  });

  // ── updateStatus ──────────────────────────────────────────────
  describe('updateStatus()', () => {
    it('lève NotFoundError si commande inexistante', async () => {
      (mockDb.order.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.updateStatus('CMD-XXXX', 1, { status: 'confirmed' }),
      ).rejects.toThrow(NotFoundError);
    });

    it('lève ValidationError si la transition est invalide', async () => {
      (mockDb.order.findUnique as jest.Mock).mockResolvedValue({ id: 'CMD-2026-001', clientId: 1, status: 'delivered' });

      await expect(
        service.updateStatus('CMD-2026-001', 1, { status: 'pending' }),
      ).rejects.toThrow(ValidationError);
    });

    it('lève ForbiddenError si le client annule une commande qui ne lui appartient pas', async () => {
      // status pending → cancelled est une transition valide
      (mockDb.order.findUnique as jest.Mock).mockResolvedValue({ id: 'CMD-2026-001', clientId: 99, status: 'pending' });

      await expect(
        service.updateStatus('CMD-2026-001', 1, { status: 'cancelled' }),
      ).rejects.toThrow(ForbiddenError);
    });

    it('autorise l\'annulation par le propriétaire', async () => {
      (mockDb.order.findUnique as jest.Mock)
        .mockResolvedValueOnce({ id: 'CMD-2026-001', clientId: 1, status: 'pending' }) // check existence
        .mockResolvedValueOnce(mockOrderFull);                                           // refetch after update
      (mockDb.$transaction as jest.Mock).mockResolvedValue([{}, {}]);

      const result = await service.updateStatus('CMD-2026-001', 1, { status: 'cancelled' });
      expect(result.id).toBe('CMD-2026-001');
    });
  });
});
