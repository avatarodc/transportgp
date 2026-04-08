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
    const [totalUsers, totalClients, totalOrders, totalTransporters, totalDestinations, revenueAgg] =
      await this.db.$transaction([
        this.db.user.count(),
        this.db.user.count({ where: { role: 'client' } }),
        this.db.order.count(),
        this.db.transporter.count(),
        this.db.destination.count({ where: { active: true } }),
        this.db.order.aggregate({ where: { status: 'delivered' }, _sum: { totalPrice: true } }),
      ]);

    // groupBy n'est pas supporté dans $transaction — appels séparés
    const ordersByStatusRaw = await this.db.order.groupBy({
      by: ['status'],
      _count: { id: true },
      orderBy: { status: 'asc' },
    });

    // Évolution sur les 6 derniers mois (commandes + revenus)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const ordersLast6Months = await this.db.order.findMany({
      where:  { createdAt: { gte: sixMonthsAgo } },
      select: { createdAt: true, totalPrice: true, status: true },
    });

    // Regrouper par mois
    const monthMap: Record<string, { orders: number; revenue: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap[key] = { orders: 0, revenue: 0 };
    }
    for (const o of ordersLast6Months) {
      const key = `${o.createdAt.getFullYear()}-${String(o.createdAt.getMonth() + 1).padStart(2, '0')}`;
      if (monthMap[key]) {
        monthMap[key].orders++;
        if (o.status === 'delivered') monthMap[key].revenue += o.totalPrice;
      }
    }
    const monthlyStats = Object.entries(monthMap).map(([month, v]) => ({
      month,
      label: new Date(month + '-01').toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
      orders:  v.orders,
      revenue: v.revenue,
    }));

    // Top 5 transporteurs par nombre de commandes
    const topTransportersRaw = await this.db.order.groupBy({
      by: ['transporterId'],
      _count: { id: true },
      _sum:   { totalPrice: true },
      orderBy: { _count: { id: 'desc' } },
      take: 5,
    });
    const transporterIds = topTransportersRaw.map(t => t.transporterId).filter(Boolean) as number[];
    const transporterNames = await this.db.transporter.findMany({
      where:  { id: { in: transporterIds } },
      select: { id: true, name: true, logo: true },
    });
    const topTransporters = topTransportersRaw.map(t => {
      const info = transporterNames.find(n => n.id === t.transporterId);
      return {
        id:       t.transporterId,
        name:     info?.name ?? '—',
        logo:     info?.logo ?? '🚚',
        orders:   t._count.id,
        revenue:  t._sum.totalPrice ?? 0,
      };
    });

    // 5 dernières commandes
    const recentOrders = await this.db.order.findMany({
      take:    5,
      orderBy: { createdAt: 'desc' },
      include: {
        client:      { select: { name: true } },
        transporter: { select: { name: true } },
      },
    });

    // Nouveaux utilisateurs ce mois-ci
    const startOfMonth = new Date();
    startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);
    const newUsersThisMonth = await this.db.user.count({ where: { createdAt: { gte: startOfMonth } } });

    // Commandes du jour et d'hier
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    const [ordersToday, ordersYesterday, totalAppointments, appointmentsToday] = await this.db.$transaction([
      this.db.order.count({ where: { createdAt: { gte: startOfToday } } }),
      this.db.order.count({ where: { createdAt: { gte: startOfYesterday, lt: startOfToday } } }),
      this.db.appointment.count({ where: { status: 'scheduled' } }),
      this.db.appointment.count({ where: { status: 'scheduled', date: { gte: startOfToday.toISOString().split('T')[0] } } }),
    ]);

    return {
      totalUsers,
      totalClients,
      totalOrders,
      totalTransporters,
      totalDestinations,
      totalRevenue: revenueAgg._sum.totalPrice ?? 0,
      newUsersThisMonth,
      ordersToday,
      ordersYesterday,
      totalAppointments,
      appointmentsToday,
      ordersByStatus: Object.fromEntries(ordersByStatusRaw.map(s => [s.status, s._count.id])),
      monthlyStats,
      topTransporters,
      recentOrders: recentOrders.map(o => ({
        id:               o.id,
        client_name:      o.client?.name ?? '—',
        transporter_name: o.transporter?.name ?? '—',
        origin:           o.origin,
        destination:      o.destination,
        total_price:      o.totalPrice,
        status:           o.status,
        created_at:       o.createdAt.toISOString(),
      })),
    };
  }

  // ── Gestion des utilisateurs ───────────────────────────────────────────────
  async getUsers(page = 1, limit = 20, role?: string) {
    const skip  = (page - 1) * limit;
    const where = role ? { role } : undefined;
    const [total, users] = await this.db.$transaction([
      this.db.user.count({ where }),
      this.db.user.findMany({ where, skip, take: limit, select: USER_SELECT, orderBy: { createdAt: 'desc' } }),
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

  // ── Gestion des rendez-vous (vue admin) ───────────────────────────────────
  async getAllAppointments(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [total, appointments] = await this.db.$transaction([
      this.db.appointment.count(),
      this.db.appointment.findMany({
        skip, take: limit,
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        include: {
          order: {
            select: {
              origin: true, destination: true,
              transporter: { select: { name: true } },
            },
          },
          client: { select: { id: true, name: true, email: true, phone: true } },
        },
      }),
    ]);
    return {
      data: appointments.map(a => ({
        id:               a.id,
        order_id:         a.orderId,
        client_name:      a.client?.name ?? '—',
        client_phone:     a.client?.phone ?? '—',
        type:             a.type,
        date:             a.date,
        time:             a.time,
        address:          a.address,
        note:             a.note,
        status:           a.status,
        origin:           a.order.origin,
        destination:      a.order.destination,
        transporter_name: a.order.transporter?.name ?? '—',
        created_at:       a.createdAt.toISOString(),
      })),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async updateAppointmentStatus(id: string, status: string) {
    const valid = ['scheduled', 'completed', 'cancelled'];
    if (!valid.includes(status)) throw new Error('Statut invalide.');
    try {
      return await this.db.appointment.update({ where: { id }, data: { status: status as 'scheduled' | 'completed' | 'cancelled' } });
    } catch {
      throw new NotFoundError('Rendez-vous');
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
