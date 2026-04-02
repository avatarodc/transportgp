import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { api } from '../services/api';
import type {
  Order, Appointment, Transporter, Destination,
  CreateOrderPayload, CreateAppointmentPayload,
  OrderStatus, AppointmentStatus, TransporterFilters,
} from '../types';

interface DataContextValue {
  orders:       Order[];
  appointments: Appointment[];
  transporters: Transporter[];
  destinations: Destination[];
  destinationNames: string[];   // noms seuls pour les selects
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
  const [orders,       setOrders]       = useState<Order[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [transporters, setTransporters] = useState<Transporter[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);

  // Chargement des destinations au démarrage (publiques, pas besoin d'auth)
  useEffect(() => {
    api.getDestinations()
      .then(setDestinations)
      .catch(() => { /* destinations non bloquantes */ });
  }, []);

  const destinationNames = destinations.map(d => d.name);

  // ---------- Transporters ----------
  const fetchTransporters = useCallback(async (params: TransporterFilters = {}): Promise<Transporter[]> => {
    const data = await api.getTransporters(params);
    setTransporters(data);
    return data;
  }, []);

  // ---------- Orders ----------
  const fetchOrders = useCallback(async (): Promise<Order[]> => {
    const result = await api.getOrders(1, 100); // première page — pour le dashboard
    setOrders(result.data);
    return result.data;
  }, []);

  const fetchOrder = useCallback(async (id: string): Promise<Order> => {
    return await api.getOrder(id);
  }, []);

  const createOrder = useCallback(async (payload: CreateOrderPayload): Promise<Order> => {
    const newOrder = await api.createOrder(payload);
    setOrders(prev => [newOrder, ...prev]);
    return newOrder;
  }, []);

  const updateOrderStatus = useCallback(async (
    id: string, status: OrderStatus, note?: string,
  ): Promise<Order> => {
    const updated = await api.updateStatus(id, status, note);
    setOrders(prev => prev.map(o => o.id === id ? updated : o));
    return updated;
  }, []);

  // ---------- Appointments ----------
  const fetchAppointments = useCallback(async (): Promise<Appointment[]> => {
    const result = await api.getAppointments(1, 100);
    setAppointments(result.data);
    return result.data;
  }, []);

  const createAppointment = useCallback(async (
    payload: CreateAppointmentPayload,
  ): Promise<Appointment> => {
    const newAppt = await api.createAppointment(payload);
    setAppointments(prev => [newAppt, ...prev]);
    return newAppt;
  }, []);

  const updateApptStatus = useCallback(async (
    id: string, status: AppointmentStatus,
  ): Promise<Appointment> => {
    const updated = await api.updateApptStatus(id, status);
    setAppointments(prev => prev.map(a => a.id === id ? updated : a));
    return updated;
  }, []);

  // ---------- Destinations ----------
  const addDestination = useCallback(async (name: string, region?: string): Promise<Destination> => {
    const dest = await api.addDestination(name, region);
    setDestinations(prev => [...prev, dest].sort((a, b) => a.name.localeCompare(b.name)));
    return dest;
  }, []);

  const removeDestination = useCallback(async (id: number): Promise<void> => {
    await api.deleteDestination(id);
    setDestinations(prev => prev.filter(d => d.id !== id));
  }, []);

  return (
    <DataContext.Provider value={{
      orders, appointments, transporters, destinations, destinationNames,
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
