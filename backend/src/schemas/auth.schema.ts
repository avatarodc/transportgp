import { z } from 'zod';

export const RegisterSchema = z.object({
  name:     z.string().min(2, 'Minimum 2 caractères.').max(100).trim(),
  email:    z.string().email('Email invalide.').toLowerCase(),
  password: z.string().min(6, 'Minimum 6 caractères.').max(100),
  phone:    z.string().max(20).trim().optional(),
  role:     z.enum(['client', 'transporter']).default('client'),
});

export const LoginSchema = z.object({
  email:    z.string().email('Email invalide.'),
  password: z.string().min(1, 'Mot de passe requis.'),
});

export const UpdateProfileSchema = z.object({
  name:  z.string().min(2, 'Minimum 2 caractères.').max(100).trim().optional(),
  phone: z.string().max(20).trim().nullable().optional(),
}).refine(d => d.name !== undefined || d.phone !== undefined, {
  message: 'Au moins un champ à modifier est requis.',
});

export type RegisterInput       = z.infer<typeof RegisterSchema>;
export type LoginInput          = z.infer<typeof LoginSchema>;
export type UpdateProfileInput  = z.infer<typeof UpdateProfileSchema>;
