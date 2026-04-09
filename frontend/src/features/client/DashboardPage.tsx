import { useState, useEffect, type ReactNode } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth }           from '../auth/AuthContext';
import { useData }           from '../../shared/contexts/DataContext';
import { StatusBadge }       from '../../shared/components/ui/StatusBadge';
import { LoadingSpinner }    from '../../shared/components/ui/LoadingSpinner';
import type { Order, Appointment } from '../../shared/types';
import {
  Package, Truck, Calendar, Plus,
  ChevronRight, TrendingUp, CheckCircle, AlertCircle, Clock,
} from 'lucide-react';

function StatCard({ icon, label, value, color }: {
  icon: ReactNode; label: string; value: number; color: string;
}) {
  return (
    <div className={`card p-5 border-l-4 ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className="opacity-20">{icon}</div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user }                        = useAuth();
  const { fetchOrders, fetchAppointments } = useData();
  const navigate                        = useNavigate();

  const [orders,       setOrders]       = useState<Order[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading,      setLoading]      = useState(true);

  useEffect(() => {
    Promise.all([fetchOrders(), fetchAppointments()])
      .then(([o, a]) => { setOrders(o); setAppointments(a); })
      .finally(() => setLoading(false));
  }, [fetchOrders, fetchAppointments]);

  // Redirection après les hooks
  if (user?.role === 'transporter') return <Navigate to="/transporteur/dashboard" replace />;
  if (user?.role === 'admin')       return <Navigate to="/dmt/dashboard" replace />;

  if (loading) return <LoadingSpinner />;

  const stats = {
    total:      orders.length,
    inProgress: orders.filter(o => ['confirmed','picked_up','in_transit','out_for_delivery'].includes(o.status)).length,
    delivered:  orders.filter(o => o.status === 'delivered').length,
    pending:    orders.filter(o => o.status === 'pending').length,
  };

  const quickActions = [
    { icon: <Truck size={22} className="text-dmt-700" />,      label: 'Trouver un transporteur', desc: 'Comparez et choisissez',  bg: 'bg-dmt-50',   to: '/transporteurs' },
    { icon: <Plus size={22} className="text-green-600" />,      label: 'Nouvelle commande',       desc: 'Expédiez un colis',       bg: 'bg-green-50',  to: '/commandes/nouvelle' },
    { icon: <Calendar size={22} className="text-orange-500" />, label: 'Prendre un rendez-vous',  desc: 'Planifiez un enlèvement', bg: 'bg-orange-50', to: '/rendez-vous' },
  ];

  const upcomingAppts = appointments.filter(a => a.status === 'scheduled');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* En-tête */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Bonjour, {user?.name.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-500 mt-1">Voici un aperçu de votre activité</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<Package size={40} />}     label="Total commandes" value={stats.total}      color="border-dmt-700" />
        <StatCard icon={<TrendingUp size={40} />}  label="En cours"        value={stats.inProgress} color="border-orange-500" />
        <StatCard icon={<CheckCircle size={40} />} label="Livrées"         value={stats.delivered}  color="border-green-500" />
        <StatCard icon={<AlertCircle size={40} />} label="En attente"      value={stats.pending}    color="border-yellow-500" />
      </div>

      {/* Actions rapides */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {quickActions.map(a => (
          <button
            key={a.to}
            onClick={() => navigate(a.to)}
            className={`${a.bg} rounded-xl p-5 text-left hover:shadow-md transition-shadow flex items-center gap-4`}
          >
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
              {a.icon}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{a.label}</p>
              <p className="text-sm text-gray-500">{a.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Commandes + Rendez-vous */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Commandes récentes */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Commandes récentes</h2>
            <button onClick={() => navigate('/commandes')} className="text-sm text-dmt-700 hover:underline flex items-center gap-1">
              Tout voir <ChevronRight size={14} />
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="card p-8 text-center text-gray-500">
              <Package size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium">Aucune commande</p>
              <button onClick={() => navigate('/transporteurs')} className="btn-primary mt-3 text-sm">
                Créer ma première commande
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 4).map((order: Order) => (
                <button
                  key={order.id}
                  onClick={() => navigate(`/suivi/${order.id}`)}
                  className="w-full card p-4 text-left hover:border-dmt-200 border-2 border-transparent transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-dmt-50 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Truck size={16} className="text-dmt-700" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-sm text-gray-900">{order.id}</p>
                        <p className="text-xs text-gray-500">
                          {order.origin} → {order.destination} · {order.weight} kg
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={order.status} />
                      <ChevronRight size={14} className="text-gray-400" />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Rendez-vous */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Prochains rendez-vous</h2>
            <button onClick={() => navigate('/rendez-vous')} className="text-sm text-dmt-700 hover:underline">
              Voir tout
            </button>
          </div>

          {upcomingAppts.length === 0 ? (
            <div className="card p-6 text-center text-gray-500">
              <Calendar size={36} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">Aucun rendez-vous</p>
              <button onClick={() => navigate('/rendez-vous')} className="mt-3 text-xs text-dmt-700 hover:underline">
                Planifier
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingAppts.slice(0, 3).map((appt: Appointment) => (
                <div key={appt.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 bg-orange-50 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Calendar size={16} className="text-orange-500" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-gray-900">
                        {appt.type === 'pickup' ? 'Enlèvement' : 'Livraison'}
                      </p>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                        <Clock size={12} /> {appt.date} à {appt.time}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{appt.address}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
