import type { OrderStatus, AppointmentStatus } from '../types';

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending:          'En attente',
  confirmed:        'Confirmée',
  picked_up:        'Enlevée',
  in_transit:       'En transit',
  out_for_delivery: 'En cours de livraison',
  delivered:        'Livrée',
  cancelled:        'Annulée',
};

export const STATUS_COLORS: Record<OrderStatus, string> = {
  pending:          'bg-yellow-100 text-yellow-800',
  confirmed:        'bg-blue-100 text-blue-800',
  picked_up:        'bg-purple-100 text-purple-800',
  in_transit:       'bg-indigo-100 text-indigo-800',
  out_for_delivery: 'bg-orange-100 text-orange-800',
  delivered:        'bg-green-100 text-green-800',
  cancelled:        'bg-red-100 text-red-800',
};

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: 'Planifié',
  completed:  'Effectué',
  cancelled:  'Annulé',
};

export const APPOINTMENT_STATUS_COLORS: Record<AppointmentStatus, string> = {
  scheduled: 'bg-blue-100 text-blue-800',
  completed:  'bg-green-100 text-green-800',
  cancelled:  'bg-red-100 text-red-800',
};
