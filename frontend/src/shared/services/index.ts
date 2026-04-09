/**
 * Point d'entrée des services partagés + ré-exports des services features.
 *
 * Import recommandé (nommé par domaine) :
 *   import { ordersService }  from '../../shared/services';
 *   import { adminService }   from '../../shared/services';
 *
 * Import rétro-compatible (objet api) :
 *   import { api } from '../../shared/services';
 */
export { transportersService } from './transporters.service';
export { destinationsService } from './destinations.service';

// Re-exports from feature services
export { authService }        from '../../features/auth/auth.service';
export { ordersService }      from '../../features/client/orders.service';
export { appointmentsService } from '../../features/client/appointments.service';
export { adminService }        from '../../features/dmt/admin.service';
export { transporterService }  from '../../features/transporter/transporter.service';

// ── Rétro-compatibilité : `api` existant ─────────────────────────────────
import { authService }         from '../../features/auth/auth.service';
import { ordersService }       from '../../features/client/orders.service';
import { transportersService } from './transporters.service';
import { appointmentsService } from '../../features/client/appointments.service';
import { destinationsService } from './destinations.service';
import { adminService }        from '../../features/dmt/admin.service';
import { transporterService }  from '../../features/transporter/transporter.service';

export const api = {
  // Auth
  login:         authService.login,
  register:      authService.register,
  logout:        authService.logout,
  me:            authService.me,
  updateProfile: authService.updateProfile,

  // Transporteurs (publics)
  getTransporters: transportersService.getAll,
  getTransporter:  transportersService.getById,

  // Commandes client
  getOrders:       ordersService.getAll,
  getOrder:        ordersService.getById,
  createOrder:     ordersService.create,
  updateStatus:    ordersService.updateStatus,
  getOrderLocation: ordersService.getLocation,

  // Rendez-vous
  getAppointments:  appointmentsService.getAll,
  createAppointment: appointmentsService.create,
  updateApptStatus:  appointmentsService.updateStatus,

  // Destinations
  getDestinations:   destinationsService.getAll,
  addDestination:    destinationsService.create,
  updateDestination: destinationsService.update,
  deleteDestination: destinationsService.delete,

  // Dashboard transporteur
  transporter: transporterService,

  // Admin
  admin: adminService,
} as const;
