import { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import type { TransporterOrder, PaginatedResponse, OrderStatus } from '../types';
import type { AdminTransporter } from '../types';
import { Truck, Package, MapPin, Phone, Mail, ChevronLeft, ChevronRight, Loader, CheckCircle, Navigation } from 'lucide-react';
import { STATUS_LABELS, STATUS_COLORS } from '../data/mockData';

const LIMIT = 10;

// Transitions autorisées pour le transporteur (pas d'annulation)
const NEXT_STATUSES: Record<string, { value: OrderStatus; label: string; color: string }[]> = {
  pending:          [{ value: 'confirmed',       label: 'Accepter la commande', color: 'bg-green-600 hover:bg-green-700 text-white' }],
  confirmed:        [{ value: 'picked_up',        label: 'Colis enlevé',         color: 'bg-blue-600 hover:bg-blue-700 text-white' }],
  picked_up:        [{ value: 'in_transit',       label: 'En transit',           color: 'bg-blue-600 hover:bg-blue-700 text-white' }],
  in_transit:       [{ value: 'out_for_delivery', label: 'En cours de livraison', color: 'bg-orange-500 hover:bg-orange-600 text-white' }],
  out_for_delivery: [{ value: 'delivered',        label: 'Marquer comme livré',  color: 'bg-green-600 hover:bg-green-700 text-white' }],
  delivered:        [],
  cancelled:        [],
};

// Statuts où le transporteur peut partager sa position
const GPS_STATUSES = new Set(['picked_up', 'in_transit', 'out_for_delivery']);

function OrderCard({ order, onUpdated }: { order: TransporterOrder; onUpdated: (o: TransporterOrder) => void }) {
  const [loading,    setLoading]    = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsMsg,     setGpsMsg]     = useState('');
  const [error,      setError]      = useState('');
  const actions = NEXT_STATUSES[order.status] ?? [];

  const handleAction = async (status: OrderStatus) => {
    setLoading(true); setError('');
    try {
      const updated = await api.transporter.updateOrderStatus(order.id, status);
      onUpdated({ ...order, status: updated.status });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleGps = () => {
    if (!navigator.geolocation) { setGpsMsg('Géolocalisation non supportée.'); return; }
    setGpsLoading(true); setGpsMsg('');
    navigator.geolocation.getCurrentPosition(
      async pos => {
        try {
          await api.transporter.updateLocation(order.id, pos.coords.latitude, pos.coords.longitude);
          setGpsMsg('Position mise à jour !');
          setTimeout(() => setGpsMsg(''), 3000);
        } catch (e) {
          setGpsMsg((e as Error).message);
        } finally {
          setGpsLoading(false);
        }
      },
      () => { setGpsMsg('Impossible d\'obtenir la position GPS.'); setGpsLoading(false); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-mono text-sm font-bold text-gray-700">{order.id}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[order.status as keyof typeof STATUS_COLORS] ?? 'bg-gray-100 text-gray-600'}`}>
              {STATUS_LABELS[order.status as keyof typeof STATUS_LABELS] ?? order.status}
            </span>
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-gray-600 mt-2">
            <span className="flex items-center gap-1"><MapPin size={13} className="text-blue-500" />{order.origin} → {order.destination}</span>
            <span className="flex items-center gap-1"><Package size={13} className="text-blue-500" />{order.weight} kg</span>
          </div>

          {order.description && (
            <p className="text-xs text-gray-400 mt-1 italic">{order.description}</p>
          )}

          <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm space-y-1">
            <p className="font-medium text-gray-700">{order.client_name}</p>
            <p className="flex items-center gap-1 text-gray-500"><Mail size={12} /> {order.client_email}</p>
            {order.client_phone && <p className="flex items-center gap-1 text-gray-500"><Phone size={12} /> {order.client_phone}</p>}
          </div>
        </div>

        <div className="text-right flex-shrink-0">
          <p className="text-lg font-bold text-blue-700">{order.total_price.toLocaleString()} <span className="text-xs font-normal">FCFA</span></p>
          <p className="text-xs text-gray-400 mt-1">{new Date(order.created_at).toLocaleDateString('fr-FR')}</p>
        </div>
      </div>

      {(actions.length > 0 || GPS_STATUSES.has(order.status)) && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          {error   && <p className="text-red-500 text-xs mb-2">{error}</p>}
          {gpsMsg  && <p className={`text-xs mb-2 ${gpsMsg.includes('!') ? 'text-green-600' : 'text-red-500'}`}>{gpsMsg}</p>}
          <div className="flex gap-2 flex-wrap">
            {actions.map(a => (
              <button key={a.value} disabled={loading} onClick={() => void handleAction(a.value)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${a.color}`}>
                {loading ? <Loader size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                {a.label}
              </button>
            ))}
            {GPS_STATUSES.has(order.status) && (
              <button disabled={gpsLoading} onClick={handleGps}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 bg-indigo-600 hover:bg-indigo-700 text-white">
                {gpsLoading ? <Loader size={14} className="animate-spin" /> : <Navigation size={14} />}
                Mettre à jour ma position
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TransporterDashboard() {
  const [profile, setProfile]   = useState<AdminTransporter | null>(null);
  const [result,  setResult]    = useState<PaginatedResponse<TransporterOrder> | null>(null);
  const [page,    setPage]      = useState(1);
  const [loading, setLoading]   = useState(true);
  const [error,   setError]     = useState('');

  const loadOrders = useCallback((p: number) => {
    api.transporter.getOrders(p, LIMIT)
      .then(data => { setResult(data); setPage(p); })
      .catch((e: unknown) => setError((e as Error).message));
  }, []);

  useEffect(() => {
    Promise.all([
      api.transporter.getProfile(),
      api.transporter.getOrders(1, LIMIT),
    ]).then(([prof, orders]) => {
      setProfile(prof);
      setResult(orders);
    }).catch((e: unknown) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  const handleUpdated = (updated: TransporterOrder) => {
    setResult(prev => prev ? {
      ...prev,
      data: prev.data.map(o => o.id === updated.id ? updated : o),
    } : prev);
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <Loader size={36} className="animate-spin text-blue-600" />
    </div>
  );

  if (error) return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">{error}</div>
    </div>
  );

  const orders     = result?.data ?? [];
  const totalPages = result?.meta.totalPages ?? 1;
  const total      = result?.meta.total ?? 0;

  const pending   = orders.filter(o => o.status === 'pending').length;
  const active    = orders.filter(o => !['delivered', 'cancelled', 'pending'].includes(o.status)).length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Profil transporteur */}
      {profile && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6 flex items-center gap-5">
          <div className="text-5xl">{profile.logo}</div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
            {profile.description && <p className="text-gray-500 text-sm mt-0.5">{profile.description}</p>}
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-600">
              {profile.phone && <span className="flex items-center gap-1"><Phone size={13} /> {profile.phone}</span>}
              {profile.email && <span className="flex items-center gap-1"><Mail size={13} /> {profile.email}</span>}
              <span className="flex items-center gap-1"><Truck size={13} /> Max {profile.maxWeight.toLocaleString()} kg</span>
            </div>
            <div className="flex flex-wrap gap-1 mt-2">
              {profile.destinations.map(d => (
                <span key={d.destination} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{d.destination}</span>
              ))}
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${profile.available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
              <div className={`w-2 h-2 rounded-full ${profile.available ? 'bg-green-500' : 'bg-gray-400'}`} />
              {profile.available ? 'Disponible' : 'Indisponible'}
            </div>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total commandes', value: total,   color: 'bg-blue-500' },
          { label: 'En attente',      value: pending,  color: 'bg-orange-500' },
          { label: 'En cours',        value: active,   color: 'bg-green-500' },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-3">
            <div className={`${k.color} text-white rounded-lg w-10 h-10 flex items-center justify-center text-lg font-bold flex-shrink-0`}>
              {k.value}
            </div>
            <p className="text-sm text-gray-600">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Liste des commandes */}
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Mes commandes</h2>

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm text-center py-16 text-gray-500">
          <Package size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">Aucune commande assignée</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(o => (
            <OrderCard key={o.id} order={o} onUpdated={handleUpdated} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <button onClick={() => loadOrders(page - 1)} disabled={page === 1}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40">
            <ChevronLeft size={16} /> Précédent
          </button>
          <span className="text-sm text-gray-500">Page {page} / {totalPages}</span>
          <button onClick={() => loadOrders(page + 1)} disabled={page === totalPages}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40">
            Suivant <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
