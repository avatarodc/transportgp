import type { PrismaClient } from '@prisma/client';
import prisma from '../config/prisma';
import { ForbiddenError, NotFoundError } from '../errors/AppError';
import type { CreateAppointmentInput, UpdateApptStatusInput } from '../schemas/appointment.schema';
import type { PaginatedResult } from './order.service';

export class AppointmentService {
  constructor(private readonly db: PrismaClient = prisma) {}

  private async generateId(): Promise<string> {
    const year  = new Date().getFullYear();
    const count = await this.db.appointment.count({ where: { id: { startsWith: `RDV-${year}-` } } });
    return `RDV-${year}-${String(count + 1).padStart(3, '0')}`;
  }

  async findAll(clientId: number, page = 1, limit = 10): Promise<PaginatedResult<object>> {
    const skip = (page - 1) * limit;

    const [appointments, total] = await this.db.$transaction([
      this.db.appointment.findMany({
        where:   { clientId },
        include: {
          order: {
            select: {
              origin: true, destination: true,
              transporter: { select: { name: true } },
            },
          },
        },
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        skip,
        take: limit,
      }),
      this.db.appointment.count({ where: { clientId } }),
    ]);

    return {
      data: appointments.map(a => ({
        id:               a.id,
        order_id:         a.orderId,
        client_id:        a.clientId,
        type:             a.type,
        date:             a.date,
        time:             a.time,
        address:          a.address,
        note:             a.note,
        status:           a.status,
        created_at:       a.createdAt,
        origin:           a.order.origin,
        destination:      a.order.destination,
        transporter_name: a.order.transporter?.name ?? '',
      })),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async create(clientId: number, data: CreateAppointmentInput) {
    const order = await this.db.order.findFirst({ where: { id: data.order_id, clientId } });
    if (!order) throw new ForbiddenError('Commande introuvable ou accès refusé.');

    const apptId = await this.generateId();
    const appt   = await this.db.appointment.create({
      data: { id: apptId, orderId: data.order_id, clientId, type: data.type, date: data.date, time: data.time, address: data.address, note: data.note ?? null },
    });
    return {
      id: appt.id, order_id: appt.orderId, client_id: appt.clientId,
      type: appt.type, date: appt.date, time: appt.time,
      address: appt.address, note: appt.note, status: appt.status, created_at: appt.createdAt,
    };
  }

  async updateStatus(id: string, clientId: number, data: UpdateApptStatusInput) {
    const result = await this.db.appointment.updateMany({ where: { id, clientId }, data: { status: data.status } });
    if (result.count === 0) throw new NotFoundError('Rendez-vous');
    return this.db.appointment.findUnique({ where: { id } });
  }
}

export const appointmentService = new AppointmentService();
