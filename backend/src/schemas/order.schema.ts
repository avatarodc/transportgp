import { z } from 'zod';

export const CreateOrderSchema = z.object({
  transporter_id: z.number({ required_error: 'Transporteur requis.' }).int().positive(),
  origin:         z.string().min(1, 'Ville de départ requise.').max(100).trim(),
  destination:    z.string().min(1, 'Destination requise.').max(100).trim(),
  description:    z.string().max(500).trim().optional(),
  weight:         z.number({ required_error: 'Poids requis.' }).positive('Poids doit être positif.').max(50000),
});

export const UpdateStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'], {
    errorMap: () => ({ message: 'Statut invalide.' }),
  }),
  note: z.string().max(300).trim().optional(),
});

export const UpdateLocationSchema = z.object({
  latitude: z.number({ required_error: 'Latitude requise.' }).finite('Latitude invalide.').min(-90, 'Latitude hors limites.').max(90, 'Latitude hors limites.'),
  longitude: z.number({ required_error: 'Longitude requise.' }).finite('Longitude invalide.').min(-180, 'Longitude hors limites.').max(180, 'Longitude hors limites.'),
});

export type CreateOrderInput  = z.infer<typeof CreateOrderSchema>;
export type UpdateStatusInput = z.infer<typeof UpdateStatusSchema>;
export type UpdateLocationInput = z.infer<typeof UpdateLocationSchema>;
