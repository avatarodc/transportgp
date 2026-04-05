import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { STATUS_LABELS, STATUS_COLORS } from '../data/mockData';
import type { Order, OrderStatus } from '../types';
import { Search, Package, Truck, CheckCircle2, ChevronRight, ArrowLeft, Calendar, Loader, type LucideIcon } from 'lucide-react';

interface TrackingStep {
  status: OrderStatus;
  label:  string;
  icon:   LucideIcon;
}

const TRACKING_STEPS: TrackingStep[] = [
  { status: 'pending',          label: 'Commande reçue', icon: Package },
  { status: 'confirmed',        label: 'Confirmée',       icon: CheckCircle2 },
  { status: 'picked_up',        label: 'Colis enlevé',    icon: Truck },
  { status: 'in_transit',       label: 'En transit',      icon: Truck },
  { status: 'out_for_delivery', label: 'En livraison',    icon: Truck },
  { status: 'delivered',        label: 'Livré',           icon: CheckCircle2 },
];
const STATUS_ORDER: OrderStatus[] = TRACKING_STEPS.map(s => s.status);

function ProgressBar({ currentStatus }: { currentStatus: OrderStatus }) {
  const currentIdx = STATUS_ORDER.indexOf(currentStatus);
  if (currentStatus === 'cancelled') {
    return <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center text-red-700 font-medium">Commande annulée</div>;
  }
  return (
    <div className="relative">
      <div className="flex items-center justify-between relative">
        <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200 z-0">
          <div className="h-full bg-blue-600 transition-all duration-500"
            style={{ width: currentIdx >= 0 ? `${(currentIdx / (STATUS_ORDER.length - 1)) * 100}%` : '0%' }} />
        </div>
        {TRACKING_STEPS.map((step, idx) => {
          const done   = idx < currentIdx;
          const active = idx === currentIdx;
          const Icon   = step.icon;
          return (
            <div key={step.status} className="flex flex-col items-center z-10">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                done ? 'bg-blue-600 border-blue-600 text-white'
                : active ? 'bg-white border-blue-600 text-blue-600'
                : 'bg-white border-gray-300 text-gray-300'}`}>
                {done ? <CheckCircle2 size={16} /> : <Icon size={15} />}
              </div>
              <p className={`text-xs mt-2 text-center max-w-[60px] hidden sm:block ${done || active ? 'text-gray-700 font-medium' : 'text-gray-400'}`}>
                {step.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderDetails({ order }: { order: Order }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm text-gray-500">Référence commande</p>
            <h2 className="text-xl font-bold text-gray-900">{order.id}</h2>
          </div>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${STATUS_COLORS[order.status]}`}>{STATUS_LABELS[order.status]}</span>
        </div>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div><p className="text-xs text-gray-500">Transporteur</p><p className="font-medium">{order.transporter_name}</p></div>
          <div><p className="text-xs text-gray-500">Trajet</p><p className="font-medium">{order.origin} → {order.destination}</p></div>
          <div><p className="text-xs text-gray-500">Poids</p><p className="font-medium">{order.weight} kg</p></div>
          <div><p className="text-xs text-gray-500">Montant</p><p className="font-medium text-blue-700">{order.total_price.toLocaleString()} FCFA</p></div>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="font-semibold mb-6">Suivi de livraison</h3>
        <ProgressBar currentStatus={order.status} />
      </div>

      <div className="card p-5">
        <h3 className="font-semibold mb-4">Historique des événements</h3>
        <div className="space-y-3">
          {[...(order.tracking_history ?? [])].reverse().map((event, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-3 h-3 rounded-full mt-1 flex-shrink-0 ${i === 0 ? 'bg-blue-600' : 'bg-gray-300'}`} />
                {i < (order.tracking_history?.length ?? 0) - 1 && <div className="w-0.5 bg-gray-200 flex-1 my-1" />}
              </div>
              <div className="pb-3">
                <p className="text-sm font-medium text-gray-900">{STATUS_LABELS[event.status]}</p>
                {event.note && <p className="text-sm text-gray-500">{event.note}</p>}
                <p className="text-xs text-gray-400 mt-0.5">{new Date(event.date).toLocaleString('fr-FR')}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {order.status !== 'delivered' && order.status !== 'cancelled' && (
        <button onClick={() => navigate('/rendez-vous/nouveau', { state: { orderId: order.id } })}
          className="w-full flex items-center justify-center gap-2 btn-secondary py-3">
          <Calendar size={18} /> Prendre un rendez-vous
        </button>
      )}
    </div>
  );
}

export default function Tracking() {
  const { id }     = useParams<{ id: string }>();
  const { user }   = useAuth();
  const { fetchOrder, fetchOrders } = useData();
  const navigate   = useNavigate();

  const [searchId,  setSearchId]  = useState<string>(id ?? '');
  const [order,     setOrder]     = useState<Order | null>(null);
  const [orders,    setOrders]    = useState<Order[]>([]);
  const [loading,   setLoading]   = useState<boolean>(!!id);
  const [notFound,  setNotFound]  = useState<boolean>(false);

  useEffect(() => {
    if (id) {
      setLoading(true);
      setNotFound(false);
      fetchOrder(id)
        .then(setOrder)
        .catch(() => setNotFound(true))
        .finally(() => setLoading(false));
    } else if (user) {
      fetchOrders().then(setOrders).catch(console.error);
    }
  }, [id]);

  const handleSearch = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (searchId.trim()) navigate(`/suivi/${searchId.trim().toUpperCase()}`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {id && (
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeft size={16} /> Retour
        </button>
      )}
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Suivi de livraison</h1>

      <form onSubmit={handleSearch} className="card p-4 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Numéro de commande</label>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Package size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Ex: CMD-2024-001" className="input-field pl-9"
              value={searchId} onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchId(e.target.value)} />
          </div>
          <button type="submit" className="flex items-center gap-2 btn-primary px-5"><Search size={16} /> Rechercher</button>
        </div>
      </form>

      {id && (
        loading ? (
          <div className="flex justify-center py-16"><Loader size={36} className="animate-spin text-blue-600" /></div>
        ) : notFound ? (
          <div className="card text-center py-12 text-gray-500">
            <Package size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">Commande introuvable</p>
          </div>
        ) : order ? (
          <OrderDetails order={order} />
        ) : null
      )}

      {!id && user && orders.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Mes commandes récentes</h2>
          <div className="space-y-3">
            {orders.slice(0, 5).map((o: Order) => (
              <button key={o.id} onClick={() => navigate(`/suivi/${o.id}`)}
                className="w-full card p-4 text-left hover:border-blue-200 border-2 border-transparent flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0"><Truck size={18} className="text-blue-600" /></div>
                  <div>
                    <p className="font-semibold text-sm">{o.id}</p>
                    <p className="text-xs text-gray-500">{o.origin} → {o.destination} · {o.weight} kg</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[o.status]}`}>{STATUS_LABELS[o.status]}</span>
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
