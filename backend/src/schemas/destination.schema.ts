import { z } from 'zod';

export const CreateDestinationSchema = z.object({
  name:   z.string().min(2, 'Minimum 2 caractères.').max(100).trim(),
  region: z.string().max(100).trim().optional(),
});

export const UpdateDestinationSchema = z.object({
  name:   z.string().min(2).max(100).trim().optional(),
  region: z.string().max(100).trim().optional(),
  active: z.boolean().optional(),
}).refine(d => Object.values(d).some(v => v !== undefined), {
  message: 'Au moins un champ à modifier est requis.',
});

export type CreateDestinationInput = z.infer<typeof CreateDestinationSchema>;
export type UpdateDestinationInput = z.infer<typeof UpdateDestinationSchema>;
