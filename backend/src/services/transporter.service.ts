import type { PrismaClient, Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { NotFoundError } from '../errors/AppError';

const TRANSPORTER_INCLUDE = {
  destinations: true,
} satisfies Prisma.TransporterInclude;

type TransporterFull = Prisma.TransporterGetPayload<{ include: typeof TRANSPORTER_INCLUDE }>;

function mapTransporter(t: TransporterFull) {
  return {
    id:            t.id,
    name:          t.name,
    logo:          t.logo,
    description:   t.description ?? '',
    rating:        Number(t.rating),
    review_count:  t.reviewCount,
    price_per_kg:  t.pricePerKg,
    base_price:    t.basePrice,
    delivery_time: t.deliveryTime,
    phone:         t.phone ?? '',
    email:         t.email ?? '',
    available:     t.available,
    max_weight:    t.maxWeight,
    vehicle_types: t.vehicleTypes,
    destinations:  t.destinations.map(d => d.destination),
  };
}

export interface TransporterFilters {
  destination?:    string;
  max_price?:      string;
  available_only?: string;
  sort_by?:        'price_asc' | 'price_desc' | 'delivery' | 'rating';
}

export class TransporterService {
  constructor(private readonly db: PrismaClient = prisma) {}

  async findAll(filters: TransporterFilters) {
    const orderBy: Prisma.TransporterOrderByWithRelationInput =
      filters.sort_by === 'price_asc'  ? { basePrice: 'asc' }    :
      filters.sort_by === 'price_desc' ? { basePrice: 'desc' }   :
      filters.sort_by === 'delivery'   ? { deliveryTime: 'asc' } :
                                         { rating: 'desc' };

    const rows = await this.db.transporter.findMany({
      where: {
        ...(filters.available_only === 'true' ? { available: true } : {}),
        ...(filters.max_price ? { basePrice: { lte: Number(filters.max_price) } } : {}),
      },
      include: TRANSPORTER_INCLUDE,
      orderBy,
    });

    const result = filters.destination
      ? rows.filter(t => t.destinations.some(d => d.destination === filters.destination))
      : rows;

    return result.map(mapTransporter);
  }

  async findById(id: number) {
    const t = await this.db.transporter.findUnique({
      where:   { id },
      include: TRANSPORTER_INCLUDE,
    });
    if (!t) throw new NotFoundError('Transporteur');
    return mapTransporter(t);
  }
}

export const transporterService = new TransporterService();
