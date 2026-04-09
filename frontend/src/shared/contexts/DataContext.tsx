import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  transportersService,
  ordersService,
  appointmentsService,
  destinationsService,
} from '../services';
import type {
  Order, Appointment, Transporter, Destination,
  CreateOrderPayload, CreateAppointmentPayload,
  OrderStatus, AppointmentStatus, TransporterFilters,
} from '../types';

interface DataContextValue {
  destinations:     Destination[];
  destinationNames: string[];
  fetchTransporters:  (params?: TransporterFilters) => Promise<Transporter[]>;
  fetchOrders:        () => Promise<Order[]>;
  fetchOrder:         (id: string) => Promise<Order>;
  createOrder:        (data: CreateOrderPayload) => Promise<Order>;
  updateOrderStatus:  (id: string, status: OrderStatus, note?: string) => Promise<Order>;
  fetchAppointments:  () => Promise<Appointment[]>;
  createAppointment:  (data: CreateAppointmentPayload) => Promise<Appointment>;
  updateApptStatus:   (id: string, status: AppointmentStatus) => Promise<Appointment>;
  addDestination:     (name: string, region?: string) => Promise<Destination>;
  removeDestination:  (id: number) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();

  // Destinations chargées une seule fois, mises en cache par React Query
  const { data: destinations = [] } = useQuery<Destination[]>({
    queryKey: ['destinations'],
    queryFn:  destinationsService.getAll,
    staleTime: 5 * 60_000, // 5 min
  });

  const destinationNames = useMemo(() => destinations.map(d => d.name), [destinations]);

  // ── Transporteurs ────────────────────────────────────────────────────
  const fetchTransporters = async (params: TransporterFilters = {}): Promise<Transporter[]> => {
    const data = await transportersService.getAll(params);
    qc.setQueryData(['transporters', params], data);
    return data;
  };

  // ── Commandes ────────────────────────────────────────────────────────
  const fetchOrders = async (): Promise<Order[]> => {
    const result = await ordersService.getAll(1, 100);
    return result.data;
  };

  const fetchOrder = (id: string): Promise<Order> => ordersService.getById(id);

  const createOrder = async (payload: CreateOrderPayload): Promise<Order> => {
    const order = await ordersService.create(payload);
    qc.invalidateQueries({ queryKey: ['orders'] });
    qc.invalidateQueries({ queryKey: ['admin-stats'] });
    return order;
  };

  const updateOrderStatus = async (
    id: string, status: OrderStatus, note?: string,
  ): Promise<Order> => {
    const updated = await ordersService.updateStatus(id, status, note);
    qc.invalidateQueries({ queryKey: ['orders'] });
    qc.invalidateQueries({ queryKey: ['admin-orders'] });
    qc.invalidateQueries({ queryKey: ['admin-stats'] });
    return updated;
  };

  // ── Rendez-vous ──────────────────────────────────────────────────────
  const fetchAppointments = async (): Promise<Appointment[]> => {
    const result = await appointmentsService.getAll(1, 100);
    return result.data;
  };

  const createAppointment = async (
    payload: CreateAppointmentPayload,
  ): Promise<Appointment> => {
    const appt = await appointmentsService.create(payload);
    qc.invalidateQueries({ queryKey: ['appointments'] });
    return appt;
  };

  const updateApptStatus = async (
    id: string, status: AppointmentStatus,
  ): Promise<Appointment> => {
    const updated = await appointmentsService.updateStatus(id, status);
    qc.invalidateQueries({ queryKey: ['appointments'] });
    return updated;
  };

  // ── Destinations ─────────────────────────────────────────────────────
  const addDestination = async (name: string, region?: string): Promise<Destination> => {
    const dest = await destinationsService.create(name, region);
    qc.invalidateQueries({ queryKey: ['destinations'] });
    qc.invalidateQueries({ queryKey: ['admin-stats'] });
    return dest;
  };

  const removeDestination = async (id: number): Promise<void> => {
    await destinationsService.delete(id);
    qc.invalidateQueries({ queryKey: ['destinations'] });
    qc.invalidateQueries({ queryKey: ['admin-stats'] });
  };

  return (
    <DataContext.Provider value={{
      destinations, destinationNames,
      fetchTransporters, fetchOrders, fetchOrder,
      createOrder, updateOrderStatus,
      fetchAppointments, createAppointment, updateApptStatus,
      addDestination, removeDestination,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
