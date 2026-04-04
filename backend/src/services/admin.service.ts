import type { PrismaClient } from '@prisma/client';
import prisma from '../config/prisma';
import { NotFoundError } from '../errors/AppError';

const USER_SELECT = {
  id: true, name: true, email: true, phone: true,
  role: true, active: true, createdAt: true,
} as const;

export class AdminService {
  constructor(private readonly db: PrismaClient = prisma) {}

  // ── Dashboard stats ────────────────────────────────────────────────────────
  async getStats() {
    const [totalUsers, totalOrders, totalTransporters, totalDestinations, revenueAgg] =
      await this.db.$transaction([
        this.db.user.count(),
        this.db.order.count(),
        this.db.transporter.count(),
        this.db.destination.count({ where: { active: true } }),
        this.db.order.aggregate({ where: { status: 'delivered' }, _sum: { totalPrice: true } }),
      ]);

    // groupBy n'est pas supporté dans $transaction — appel séparé
    const ordersByStatusRaw = await this.db.order.groupBy({
      by: ['status'],
      _count: { id: true },
      orderBy: { status: 'asc' },
    });

    return {
      totalUsers,
      totalOrders,
      totalTransporters,
      totalDestinations,
      totalRevenue: revenueAgg._sum.totalPrice ?? 0,
      ordersByStatus: Object.fromEntries(ordersByStatusRaw.map(s => [s.status, s._count.id])),
    };
  }

  // ── Gestion des utilisateurs ───────────────────────────────────────────────
  async getUsers(page = 1, limit = 20) {
    const skip  = (page - 1) * limit;
    const [total, users] = await this.db.$transaction([
      this.db.user.count(),
      this.db.user.findMany({ skip, take: limit, select: USER_SELECT, orderBy: { createdAt: 'desc' } }),
    ]);
    return { data: users, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async setUserRole(id: number, role: string) {
    try {
      return await this.db.user.update({ where: { id }, data: { role }, select: USER_SELECT });
    } catch {
      throw new NotFoundError('Utilisateur');
    }
  }

  async setUserActive(id: number, active: boolean) {
    try {
      return await this.db.user.update({ where: { id }, data: { active }, select: USER_SELECT });
    } catch {
      throw new NotFoundError('Utilisateur');
    }
  }

  // ── Gestion des commandes ──────────────────────────────────────────────────
  async getAllOrders(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [total, orders] = await this.db.$transaction([
      this.db.order.count(),
      this.db.order.findMany({
        skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          client:      { select: { id: true, name: true, email: true } },
          transporter: { select: { id: true, name: true } },
        },
      }),
    ]);
    return {
      data: orders.map(o => ({
        id:               o.id,
        client_name:      o.client?.name ?? '—',
        client_email:     o.client?.email ?? '—',
        transporter_name: o.transporter?.name ?? '—',
        origin:           o.origin,
        destination:      o.destination,
        weight:           Number(o.weight),
        total_price:      o.totalPrice,
        status:           o.status,
        created_at:       o.createdAt.toISOString(),
      })),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ── Gestion des transporteurs ──────────────────────────────────────────────
  async getAllTransporters() {
    return this.db.transporter.findMany({
      orderBy: { createdAt: 'desc' },
      include: { destinations: true },
    });
  }

  async createTransporter(data: {
    name: string; logo?: string; description?: string;
    pricePerKg: number; basePrice: number; deliveryTime: string;
    phone?: string; email?: string; maxWeight: number;
    vehicleTypes: string[]; destinations: string[];
  }) {
    const { destinations: dests, ...rest } = data;
    return this.db.transporter.create({
      data: { ...rest, destinations: { create: dests.map(d => ({ destination: d })) } },
      include: { destinations: true },
    });
  }

  async updateTransporter(id: number, data: {
    name?: string; logo?: string; description?: string;
    pricePerKg?: number; basePrice?: number; deliveryTime?: string;
    phone?: string; email?: string; maxWeight?: number;
    vehicleTypes?: string[]; available?: boolean; destinations?: string[];
  }) {
    const { destinations: dests, ...rest } = data;
    try {
      return await this.db.$transaction(async tx => {
        if (dests !== undefined) {
          await tx.transporterDestination.deleteMany({ where: { transporterId: id } });
        }
        return tx.transporter.update({
          where: { id },
          data:  {
            ...rest,
            ...(dests !== undefined
              ? { destinations: { create: dests.map(d => ({ destination: d })) } }
              : {}),
          },
          include: { destinations: true },
        });
      });
    } catch {
      throw new NotFoundError('Transporteur');
    }
  }

  async deleteTransporter(id: number) {
    try {
      return await this.db.transporter.delete({ where: { id } });
    } catch {
      throw new NotFoundError('Transporteur');
    }
  }
}

export const adminService = new AdminService();
