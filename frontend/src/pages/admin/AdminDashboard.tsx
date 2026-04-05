import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { AdminStats } from '../../types';
import { STATUS_LABELS, STATUS_COLORS } from '../../data/mockData';
import {
  Users, Truck, Package, MapPin, TrendingUp, Loader,
  UserPlus, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

// ── Couleurs pour le pie chart ────────────────────────────────────────────────
const PIE_COLORS: Record<string, string> = {
  pending:          '#f59e0b',
  confirmed:        '#3b82f6',
  picked_up:        '#8b5cf6',
  in_transit:       '#06b6d4',
  out_for_delivery: '#f97316',
  delivered:        '#10b981',
  cancelled:        '#ef4444',
};

// ── Composant KPI card ────────────────────────────────────────────────────────
function KpiCard({ label, value, icon, color, sub }: {
  label: string; value: string | number; icon: React.ReactNode;
  color: string; sub?: string;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
      <div className={`${color} text-white rounded-xl p-3 flex-shrink-0`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-gray-900 truncate">{value}</p>
        <p className="text-xs text-gray-500 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-green-600 font-medium mt-0.5 flex items-center gap-0.5"><ArrowUpRight size={11} />{sub}</p>}
      </div>
    </div>
  );
}

// ── Tooltip personnalisé ──────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label }: {
  active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name} : {typeof p.value === 'number' && p.name.toLowerCase().includes('revenu')
            ? p.value.toLocaleString() + ' FCFA'
            : p.value}
        </p>
      ))}
    </div>
  );
}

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

  const s = stats!;

  // Données pie chart statuts
  const pieData = Object.entries(s.ordersByStatus)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({
      name:  STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status,
      value: count,
      color: PIE_COLORS[status] ?? '#94a3b8',
      status,
    }));

  const deliveredCount  = s.ordersByStatus['delivered']  ?? 0;
  const cancelledCount  = s.ordersByStatus['cancelled']  ?? 0;
  const pendingCount    = s.ordersByStatus['pending']    ?? 0;
  const activeCount     = s.totalOrders - deliveredCount - cancelledCount;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="text-gray-500 text-sm mt-1">Vue d'ensemble de la plateforme TransportGP</p>
      </div>

      {/* ── KPI Cards ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <KpiCard label="Utilisateurs"    value={s.totalUsers}        icon={<Users size={22} />}    color="bg-blue-500"    sub={`+${s.newUsersThisMonth} ce mois`} />
        <KpiCard label="Commandes"       value={s.totalOrders}       icon={<Package size={22} />}  color="bg-orange-500"  sub={`${activeCount} en cours`} />
        <KpiCard label="Transporteurs"   value={s.totalTransporters} icon={<Truck size={22} />}    color="bg-green-500" />
        <KpiCard label="Destinations"    value={s.totalDestinations} icon={<MapPin size={22} />}   color="bg-purple-500" />
        <KpiCard label="Chiffre d'affaires" value={`${s.totalRevenue.toLocaleString()} FCFA`} icon={<TrendingUp size={22} />} color="bg-emerald-600" />
      </div>

      {/* ── Métriques rapides ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'En attente',  value: pendingCount,   bg: 'bg-amber-50',  text: 'text-amber-700',  border: 'border-amber-200' },
          { label: 'En cours',    value: activeCount,    bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-200' },
          { label: 'Livrées',     value: deliveredCount, bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-200' },
          { label: 'Annulées',    value: cancelledCount, bg: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-200' },
        ].map(m => (
          <div key={m.label} className={`${m.bg} border ${m.border} rounded-xl p-4 text-center`}>
            <p className={`text-3xl font-bold ${m.text}`}>{m.value}</p>
            <p className={`text-xs font-medium ${m.text} mt-1`}>{m.label}</p>
          </div>
        ))}
      </div>

      {/* ── Graphiques principaux ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Courbe commandes sur 6 mois */}
        <div className="xl:col-span-2 bg-white rounded-xl shadow-sm p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Évolution des commandes — 6 derniers mois</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={s.monthlyStats}>
              <defs>
                <linearGradient id="gradOrders" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="orders" name="Commandes"
                stroke="#3b82f6" strokeWidth={2.5}
                fill="url(#gradOrders)" dot={{ r: 4, fill: '#3b82f6' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart statuts */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Répartition par statut</h2>
          {pieData.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">Aucune commande</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70}
                    dataKey="value" paddingAngle={2}>
                    {pieData.map((entry) => (
                      <Cell key={entry.status} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number, name: string) => [value, name]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {pieData.map(d => (
                  <div key={d.status} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                      <span className="text-gray-600">{d.name}</span>
                    </span>
                    <span className="font-semibold text-gray-800">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Revenus mensuels ─────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Revenus mensuels (commandes livrées)</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={s.monthlyStats} barSize={32}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="revenue" name="Revenus" fill="#10b981" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ── Top transporteurs + Dernières commandes ───────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Top transporteurs */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Top transporteurs</h2>
          {s.topTransporters.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">Aucune donnée</p>
          ) : (
            <div className="space-y-3">
              {s.topTransporters.map((t, i) => (
                <div key={t.id ?? i} className="flex items-center gap-3">
                  <span className="text-lg w-8 text-center">{t.logo}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-800 truncate">{t.name}</span>
                      <span className="text-xs text-gray-500 ml-2 flex-shrink-0">{t.orders} cmd</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className="bg-blue-500 h-1.5 rounded-full transition-all"
                        style={{ width: `${Math.round((t.orders / (s.topTransporters[0]?.orders || 1)) * 100)}%` }} />
                    </div>
                    <p className="text-xs text-emerald-600 mt-0.5">{t.revenue.toLocaleString()} FCFA</p>
                  </div>
                  <span className="text-xs font-bold text-gray-400 w-5 text-right">#{i + 1}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dernières commandes */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">Dernières commandes</h2>
            <a href="/admin/commandes" className="text-xs text-blue-600 hover:underline flex items-center gap-0.5">
              Voir tout <ArrowUpRight size={11} />
            </a>
          </div>
          {s.recentOrders.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">Aucune commande</p>
          ) : (
            <div className="space-y-3">
              {s.recentOrders.map(o => (
                <div key={o.id} className="flex items-start justify-between gap-3 py-2 border-b border-gray-50 last:border-0">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-gray-500">{o.id}</p>
                    <p className="text-sm font-medium text-gray-800 truncate">{o.client_name}</p>
                    <p className="text-xs text-gray-400">{o.origin} → {o.destination}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[o.status as keyof typeof STATUS_COLORS] ?? 'bg-gray-100 text-gray-600'}`}>
                      {STATUS_LABELS[o.status as keyof typeof STATUS_LABELS] ?? o.status}
                    </span>
                    <p className="text-xs font-semibold text-blue-700 mt-1">{o.total_price.toLocaleString()} FCFA</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Nouveaux inscrits ce mois ─────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-white/20 rounded-xl p-3">
            <UserPlus size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold">{s.newUsersThisMonth}</p>
            <p className="text-blue-200 text-sm">Nouveaux utilisateurs ce mois-ci</p>
          </div>
        </div>
        <div className="text-right hidden sm:block">
          <p className="text-3xl font-bold">{s.totalUsers}</p>
          <p className="text-blue-200 text-sm">Total utilisateurs</p>
        </div>
      </div>
    </div>
  );
}
