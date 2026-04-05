import crypto from 'crypto';
import type { PrismaClient, Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError';
import type { CreateOrderInput, UpdateStatusInput } from '../schemas/order.schema';

const ORDER_INCLUDE = {
  transporter: { select: { name: true } },
  tracking:    { orderBy: { createdAt: 'asc' as const } },
} satisfies Prisma.OrderInclude;

type OrderFull = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

function mapOrder(o: OrderFull) {
  return {
    id:               o.id,
    client_id:        o.clientId,
    transporter_id:   o.transporterId,
    transporter_name: o.transporter?.name ?? '',
    origin:           o.origin,
    destination:      o.destination,
    description:      o.description,
    weight:           Number(o.weight),
    total_price:      o.totalPrice,
    status:           o.status,
    created_at:       o.createdAt,
    updated_at:       o.updatedAt,
    tracking_history: o.tracking.map(t => ({ status: t.status, note: t.note, date: t.createdAt })),
  };
}

export interface PaginatedResult<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

// Machine à états : définit les transitions autorisées
const VALID_TRANSITIONS: Record<string, string[]> = {
  pending:          ['confirmed', 'cancelled'],
  confirmed:        ['picked_up', 'cancelled'],
  picked_up:        ['in_transit'],
  in_transit:       ['out_for_delivery'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered:        [],
  cancelled:        [],
};

export class OrderService {
  constructor(private readonly db: PrismaClient = prisma) {}

  private generateId(): string {
    const year = new Date().getFullYear();
    const uid  = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `CMD-${year}-${uid}`;
  }

  async findFull(id: string): Promise<OrderFull | null> {
    return this.db.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
  }

  async findAll(clientId: number, page = 1, limit = 10): Promise<PaginatedResult<ReturnType<typeof mapOrder>>> {
    const skip  = (page - 1) * limit;
    const [orders, total] = await this.db.$transaction([
      this.db.order.findMany({
        where:   { clientId },
        include: ORDER_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.db.order.count({ where: { clientId } }),
    ]);
    return {
      data: orders.map(mapOrder),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    const order = await this.findFull(id);
    if (!order) throw new NotFoundError('Commande');
    return mapOrder(order);
  }

  async create(clientId: number, data: CreateOrderInput) {
    const transporter = await this.db.transporter.findUnique({ where: { id: data.transporter_id } });
    if (!transporter) throw new NotFoundError('Transporteur');
    if (!transporter.available) throw new ValidationError("Ce transporteur n'est pas disponible.");

    const totalPrice = transporter.basePrice + Math.round(data.weight * transporter.pricePerKg);
    const orderId    = this.generateId();

    await this.db.$transaction([
      this.db.order.create({
        data: {
          id: orderId, clientId, transporterId: data.transporter_id,
          origin: data.origin, destination: data.destination,
          description: data.description ?? null, weight: data.weight, totalPrice,
        },
      }),
      this.db.orderTracking.create({ data: { orderId, status: 'pending', note: 'Commande créée' } }),
    ]);

    return mapOrder((await this.findFull(orderId))!);
  }

  async updateStatus(id: string, userId: number, data: UpdateStatusInput, userRole = 'client') {
    const existing = await this.db.order.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Commande');

    // Validation de la transition
    const allowed = VALID_TRANSITIONS[existing.status] ?? [];
    if (!allowed.includes(data.status)) {
      throw new ValidationError(
        `Transition invalide : "${existing.status}" → "${data.status}". Transitions autorisées : ${allowed.join(', ') || 'aucune'}.`,
      );
    }

    if (userRole === 'admin') {
      // L'admin peut tout faire
    } else if (userRole === 'transporter') {
      // Le transporteur gère les transitions opérationnelles (pas d'annulation)
      if (data.status === 'cancelled') throw new ForbiddenError('Le transporteur ne peut pas annuler une commande.');
    } else {
      // Le client ne peut qu'annuler sa propre commande
      if (data.status !== 'cancelled') throw new ForbiddenError("Action réservée à l'administrateur ou au transporteur.");
      if (existing.clientId !== userId) throw new ForbiddenError('Seul le client peut annuler sa commande.');
    }

    await this.db.$transaction([
      this.db.order.update({ where: { id }, data: { status: data.status } }),
      this.db.orderTracking.create({ data: { orderId: id, status: data.status, note: data.note ?? null } }),
    ]);

    return mapOrder((await this.findFull(id))!);
  }
}

export const orderService = new OrderService();
