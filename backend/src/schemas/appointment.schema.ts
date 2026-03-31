import { z } from 'zod';

export const CreateAppointmentSchema = z.object({
  order_id: z.string().min(1, 'Commande requise.'),
  type:     z.enum(['pickup', 'delivery'], { errorMap: () => ({ message: 'Type invalide (pickup | delivery).' }) }),
  date:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format de date invalide (YYYY-MM-DD).'),
  time:     z.string().regex(/^\d{2}:\d{2}$/, 'Format d\'heure invalide (HH:MM).'),
  address:  z.string().min(5, 'Adresse trop courte.').max(255).trim(),
  note:     z.string().max(300).trim().optional(),
});

export const UpdateApptStatusSchema = z.object({
  status: z.enum(['scheduled', 'completed', 'cancelled'], {
    errorMap: () => ({ message: 'Statut invalide.' }),
  }),
});

export type CreateAppointmentInput  = z.infer<typeof CreateAppointmentSchema>;
export type UpdateApptStatusInput   = z.infer<typeof UpdateApptStatusSchema>;
