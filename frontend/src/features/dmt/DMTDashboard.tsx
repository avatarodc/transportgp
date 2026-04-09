import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Users, Warehouse, Truck, Package, CalendarDays } from 'lucide-react';
import { useAdminStats }  from './useAdminStats';
import { StatusBadge, STATUS_MAP } from '../../shared/components/ui/StatusBadge';
import { LoadingSpinner } from '../../shared/components/ui/LoadingSpinner';
import { ErrorAlert }     from '../../shared/components/ui/ErrorAlert';
import { PageHeader }     from '../../shared/components/ui/PageHeader';

// Palette DMT cohérente avec les statuts
const PIE_COLORS = ['#f59e0b','#1e3a6e','#8b5cf6','#10b981','#f97316','#ef4444','#06b6d4'];

export default function DMTDashboard() {
  const { stats, loading, error } = useAdminStats();

  if (loading) return <LoadingSpinner />;
  if (error)   return <ErrorAlert message={error} />;
  if (!stats)  return null;

  const activeOrders = Object.entries(stats.ordersByStatus)
    .filter(([s]) => s !== 'delivered' && s !== 'cancelled')
    .reduce((sum, [, v]) => sum + v, 0);

  const statCards = [
    { label: 'Clients',       value: stats.totalClients,       icon: Users        },
    { label: 'Dépôts',        value: stats.totalDestinations,  icon: Warehouse    },
    { label: 'Transporteurs', value: stats.totalTransporters,  icon: Truck        },
    { label: 'Contingents',   value: activeOrders,             icon: Package      },
    { label: 'Rendez-vous',   value: stats.totalAppointments,  icon: CalendarDays },
  ];

  const barData = stats.monthlyStats.map(m => ({
    mois:    m.label,
    entrées: m.orders,
    chiffre: Math.round(m.revenue / 100),
  }));

  const pieData = Object.entries(stats.ordersByStatus)
    .filter(([, v]) => v > 0)
    .map(([s, v]) => ({
      name:   STATUS_MAP[s]?.label ?? s,
      value:  v,
      status: s,
    }));

  return (
    <div className="space-y-6">
      <PageHeader title="Tableau de bord" breadcrumb={['DMT', 'Tableau de bord']} />

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map(s => (
          <div key={s.label} className="bg-white rounded-xl p-4 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-dmt-100 text-dmt-700">
              <s.icon size={22} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{s.value}</p>
              <p className="text-sm text-gray-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Bar chart */}
        <div className="lg:col-span-3 bg-white rounded-xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">
            Diagramme d'évolution — entrées de colis
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} barSize={14}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="mois"  tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis                 tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="entrées" name="Commandes"      fill="#1e3a6e" radius={[3,3,0,0]} />
              <Bar dataKey="chiffre" name="Chiffre (FCFA)" fill="#f97316" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        <div className="lg:col-span-2 bg-white rounded-xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Répartition par statut</h3>
          {pieData.length === 0
            ? <p className="text-sm text-gray-400 text-center py-10">Aucune donnée</p>
            : (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={65} dataKey="value">
                      {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, n]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
                  {pieData.map((d, i) => (
                    <div key={d.status} className="flex items-center gap-2 text-xs text-gray-600">
                      <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      {d.name} ({d.value})
                    </div>
                  ))}
                </div>
              </>
            )
          }
        </div>
      </div>

      {/* Commandes récentes */}
      {stats.recentOrders.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Commandes récentes</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs">
                <th className="px-4 py-2 text-left">Dossier</th>
                <th className="px-4 py-2 text-left">Client</th>
                <th className="px-4 py-2 text-left">Transporteur</th>
                <th className="px-4 py-2 text-left">Destination</th>
                <th className="px-4 py-2 text-left">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {stats.recentOrders.map(o => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 font-mono text-xs text-gray-500">{o.id}</td>
                  <td className="px-4 py-2 font-medium text-gray-800">{o.client_name}</td>
                  <td className="px-4 py-2 text-gray-600">{o.transporter_name}</td>
                  <td className="px-4 py-2 text-gray-600">{o.destination}</td>
                  <td className="px-4 py-2"><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Banner */}
      <div className="bg-[#1e3a6e] rounded-xl p-6 flex items-center justify-between text-white">
        <div className="max-w-xl">
          <h2 className="text-2xl font-bold mb-2">Dakar Multipurpose Terminal</h2>
          <p className="text-sm text-dmt-200 leading-relaxed">
            Pilotage central des commandes, rendez-vous, destinations et transporteurs pour un traitement fluide des expéditions, un meilleur suivi terrain et une coordination fiable des opérations DMT.
          </p>
        </div>
        <img src="/logofmt.png" alt="DMT" className="h-20 object-contain opacity-90" />
      </div>
    </div>
  );
}
