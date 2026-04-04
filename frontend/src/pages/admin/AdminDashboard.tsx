import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { AdminStats } from '../../types';
import { Users, Truck, Package, MapPin, TrendingUp, Loader } from 'lucide-react';
import { STATUS_LABELS, STATUS_COLORS } from '../../data/mockData';

export default function AdminDashboard() {
  const [stats,   setStats]   = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    api.admin.getStats()
      .then(setStats)
      .catch((e: unknown) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <Loader size={36} className="animate-spin text-blue-600" />
    </div>
  );

  if (error) return (
    <div className="p-8 text-red-500 font-medium">Erreur : {error}</div>
  );

  const cards = [
    { label: 'Utilisateurs',    value: stats!.totalUsers,        icon: <Users  size={24} />, color: 'bg-blue-500' },
    { label: 'Commandes',       value: stats!.totalOrders,       icon: <Package size={24} />, color: 'bg-orange-500' },
    { label: 'Transporteurs',   value: stats!.totalTransporters, icon: <Truck  size={24} />, color: 'bg-green-500' },
    { label: 'Destinations',    value: stats!.totalDestinations, icon: <MapPin size={24} />, color: 'bg-purple-500' },
    {
      label: 'Chiffre d\'affaires',
      value: `${stats!.totalRevenue.toLocaleString()} FCFA`,
      icon:  <TrendingUp size={24} />,
      color: 'bg-emerald-600',
    },
  ];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Tableau de bord</h1>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
        {cards.map(c => (
          <div key={c.label} className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
            <div className={`${c.color} text-white rounded-xl p-3 flex-shrink-0`}>{c.icon}</div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{c.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Répartition des commandes */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Commandes par statut</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {Object.entries(stats!.ordersByStatus).map(([status, count]) => (
            <div key={status} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[status as keyof typeof STATUS_COLORS] ?? 'bg-gray-100 text-gray-600'}`}>
                {STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status}
              </span>
              <span className="font-bold text-gray-900 ml-2">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
