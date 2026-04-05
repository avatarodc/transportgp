import type { Request } from 'express';

export interface AuthRequest extends Request {
  user: JwtPayload;
}

export interface JwtPayload {
  id:    number;
  email: string;
  role:  'client' | 'transporter' | 'admin';
  name:  string;
}

export type OrderStatus =
  | 'pending' | 'confirmed' | 'picked_up'
  | 'in_transit' | 'out_for_delivery' | 'delivered' | 'cancelled';

export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled';
export type AppointmentType   = 'pickup' | 'delivery';
