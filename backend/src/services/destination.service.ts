import type { PrismaClient } from '@prisma/client';
import prisma from '../config/prisma';
import { ConflictError, NotFoundError } from '../errors/AppError';
import type { CreateDestinationInput, UpdateDestinationInput } from '../schemas/destination.schema';

export class DestinationService {
  constructor(private readonly db: PrismaClient = prisma) {}

  async findAll() {
    return this.db.destination.findMany({
      where:   { active: true },
      orderBy: { name: 'asc' },
      select:  { id: true, name: true, region: true, active: true },
    });
  }

  async create(data: CreateDestinationInput) {
    const exists = await this.db.destination.findUnique({ where: { name: data.name } });
    if (exists) throw new ConflictError('Cette destination existe déjà.');
    return this.db.destination.create({ data });
  }

  async update(id: number, data: UpdateDestinationInput) {
    try {
      return await this.db.destination.update({
        where: { id },
        data: {
          ...(data.name   !== undefined ? { name: data.name }     : {}),
          ...(data.region !== undefined ? { region: data.region } : {}),
          ...(data.active !== undefined ? { active: data.active } : {}),
        },
      });
    } catch {
      throw new NotFoundError('Destination');
    }
  }

  async softDelete(id: number) {
    try {
      const dest = await this.db.destination.update({
        where: { id },
        data:  { active: false },
      });
      return { message: 'Destination désactivée.', destination: dest };
    } catch {
      throw new NotFoundError('Destination');
    }
  }
}

export const destinationService = new DestinationService();
