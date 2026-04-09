// ============================================================
// Types centraux – DMT
// ============================================================

// ---------- Auth ----------
export type UserRole = 'client' | 'transporter' | 'admin';

export interface User {
  id:         number;
  name:       string;
  email:      string;
  phone?:     string;
  role:       UserRole;
  active?:    boolean;
  createdAt?: string;
}

export interface AuthResult {
  success: boolean;
  user?:   User;
  error?:  string;
}

export interface UpdateProfilePayload {
  name?:  string;
  phone?: string | null;
}

// ---------- Transporter ----------
export interface Transporter {
  id:            number;
  name:          string;
  logo:          string;
  description:   string;
  rating:        number;
  review_count:  number;
  price_per_kg:  number;
  base_price:    number;
  delivery_time: string;
  phone:         string;
  email:         string;
  available:     boolean;
  max_weight:    number;
  vehicle_types: string[];
  destinations:  string[];
}

export interface TransporterFilters {
  destination?:    string;
  max_price?:      string;
  available_only?: string;
  sort_by?:        'rating' | 'price_asc' | 'price_desc' | 'delivery';
}

// ---------- Order ----------
export type OrderStatus =
  | 'pending' | 'confirmed' | 'picked_up'
  | 'in_transit' | 'out_for_delivery' | 'delivered' | 'cancelled';

export interface TrackingEvent {
  status: OrderStatus;
  note:   string;
  date:   string;
}

export interface Order {
  id:               string;
  client_id:        number;
  transporter_id:   number;
  transporter_name: string;
  origin:           string;
  destination:      string;
  description:      string;
  weight:           number;
  total_price:      number;
  status:           OrderStatus;
  created_at:       string;
  updated_at:       string;
  tracking_history: TrackingEvent[];
}

export interface CreateOrderPayload {
  transporter_id: number;
  origin:         string;
  destination:    string;
  description:    string;
  weight:         number;
}

// ---------- Appointment ----------
export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled';
export type AppointmentType   = 'pickup' | 'delivery';

export interface Appointment {
  id:               string;
  order_id:         string;
  client_id:        number;
  type:             AppointmentType;
  date:             string;
  time:             string;
  address:          string;
  note?:            string;
  status:           AppointmentStatus;
  created_at:       string;
  origin?:          string;
  destination?:     string;
  transporter_name?: string;
}

export interface CreateAppointmentPayload {
  order_id: string;
  type:     AppointmentType;
  date:     string;
  time:     string;
  address:  string;
  note?:    string;
}

// ---------- Destination ----------
export interface Destination {
  id:     number;
  name:   string;
  region: string | null;
  active: boolean;
}

// ---------- Order Location ----------
export interface OrderLocation {
  latitude:   number | null;
  longitude:  number | null;
  locationAt: string | null;
}

// ---------- Pagination ----------
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total:      number;
    page:       number;
    limit:      number;
    totalPages: number;
  };
}

// ---------- API responses ----------
export interface LoginResponse {
  token: string;
  user:  User;
}

export interface ApiError {
  error:    string;
  code?:    string;
  details?: { field: string; message: string }[];
}

// ---------- Transporter dashboard ----------
export interface TransporterOrder {
  id:               string;
  client_name:      string;
  client_email:     string;
  client_phone:     string;
  origin:           string;
  destination:      string;
  description:      string | null;
  weight:           number;
  total_price:      number;
  status:           OrderStatus;
  created_at:       string;
  tracking_history: TrackingEvent[];
}

// ---------- Admin ----------
export interface Monthlystat {
  month:   string;
  label:   string;
  orders:  number;
  revenue: number;
}

export interface TopTransporter {
  id:      number | null;
  name:    string;
  logo:    string;
  orders:  number;
  revenue: number;
}

export interface RecentOrder {
  id:               string;
  client_name:      string;
  transporter_name: string;
  origin:           string;
  destination:      string;
  total_price:      number;
  status:           OrderStatus;
  created_at:       string;
}

export interface AdminStats {
  totalUsers:         number;
  totalClients:       number;
  totalOrders:        number;
  totalTransporters:  number;
  totalDestinations:  number;
  totalRevenue:       number;
  newUsersThisMonth:  number;
  ordersToday:          number;
  ordersYesterday:      number;
  totalAppointments:    number;
  appointmentsToday:    number;
  ordersByStatus:       Record<string, number>;
  monthlyStats:       Monthlystat[];
  topTransporters:    TopTransporter[];
  recentOrders:       RecentOrder[];
}

export interface AdminOrder {
  id:               string;
  client_name:      string;
  client_email:     string;
  transporter_name: string;
  origin:           string;
  destination:      string;
  weight:           number;
  total_price:      number;
  status:           OrderStatus;
  created_at:       string;
}

export interface AdminAppointment {
  id:               string;
  order_id:         string;
  client_name:      string;
  client_phone:     string;
  type:             'pickup' | 'delivery';
  date:             string;
  time:             string;
  address:          string;
  note:             string | null;
  status:           AppointmentStatus;
  origin:           string;
  destination:      string;
  transporter_name: string;
  created_at:       string;
}

export interface AdminTransporter {
  id:           number;
  name:         string;
  logo:         string;
  description:  string | null;
  rating:       number | string;
  reviewCount:  number;
  pricePerKg:   number;
  basePrice:    number;
  deliveryTime: string;
  phone:        string | null;
  email:        string | null;
  available:    boolean;
  maxWeight:    number;
  vehicleTypes: string[];
  destinations: { transporterId: number; destination: string }[];
}
