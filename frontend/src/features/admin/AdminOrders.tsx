import { useEffect, useState, useCallback } from 'react';
import { api } from '../../shared/services';
import type { AdminOrder, PaginatedResponse } from '../../shared/types';
import type { OrderStatus } from '../../shared/types';
import { Loader, ChevronLeft, ChevronRight } from 'lucide-react';
import { STATUS_LABELS, STATUS_COLORS } from '../../shared/constants/statuses';

const LIMIT = 20;

// Transitions autorisées par statut (miroir du backend)
const NEXT_STATUSES: Record<string, { value: OrderStatus; label: string }[]> = {
  pending:          [{ value: 'confirmed',        label: 'Confirmer' },       { value: 'cancelled', label: 'Annuler' }],
  confirmed:        [{ value: 'picked_up',         label: 'Colis enlevé' },   { value: 'cancelled', label: 'Annuler' }],
  picked_up:        [{ value: 'in_transit',        label: 'En transit' }],
  in_transit:       [{ value: 'out_for_delivery',  label: 'En livraison' }],
  out_for_delivery: [{ value: 'delivered',         label: 'Livré' },          { value: 'cancelled', label: 'Annuler' }],
  delivered:        [],
  cancelled:        [],
};

function StatusActions({ order, onUpdated }: { order: AdminOrder; onUpdated: (o: AdminOrder) => void }) {
  const actions = NEXT_STATUSES[order.status] ?? [];
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  if (actions.length === 0) return null;

  const handleChange = async (status: OrderStatus) => {
    setLoading(true); setError('');
    try {
      const updated = await api.updateStatus(order.id, status);
      onUpdated({ ...order, status: updated.status });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-1 flex-wrap justify-end">
        {actions.map(a => (
          <button key={a.value} disabled={loading}
            onClick={() => void handleChange(a.value)}
            className={`text-xs px-2 py-1 rounded font-medium transition-colors disabled:opacity-50 ${
              a.value === 'cancelled'
                ? 'bg-red-50 text-red-600 hover:bg-red-100'
                : 'bg-dmt-50 text-dmt-800 hover:bg-dmt-100'
            }`}>
            {loading ? <Loader size={10} className="animate-spin inline" /> : a.label}
          </button>
        ))}
      </div>
      {error && <p className="text-red-500 text-xs text-right">{error}</p>}
    </div>
  );
}

export default function AdminOrders() {
  const [result,  setResult]  = useState<PaginatedResponse<AdminOrder> | null>(null);
  const [page,    setPage]    = useState(1);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const load = useCallback((p: number) => {
    setLoading(true); setError('');
    api.admin.getOrders(p, LIMIT)
      .then(data => { setResult(data); setPage(p); })
      .catch((e: unknown) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(1); }, [load]);

  const handleUpdated = (updated: AdminOrder) => {
    setResult(prev => prev ? {
      ...prev,
      data: prev.data.map(o => o.id === updated.id ? updated : o),
    } : prev);
  };

  const orders     = result?.data ?? [];
  const totalPages = result?.meta.totalPages ?? 1;
  const total      = result?.meta.total ?? 0;

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Toutes les commandes</h1>
        <p className="text-gray-500 mt-1">{total} commande(s)</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader size={36} className="animate-spin text-dmt-700" /></div>
      ) : error ? (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl">{error}</div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-sm overflow-hidden overflow-x-auto">
            <table className="w-full text-sm whitespace-nowrap">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">ID</th>
                  <th className="px-4 py-3 text-left">Client</th>
                  <th className="px-4 py-3 text-left">Transporteur</th>
                  <th className="px-4 py-3 text-left">Trajet</th>
                  <th className="px-4 py-3 text-left">Poids</th>
                  <th className="px-4 py-3 text-left">Prix</th>
                  <th className="px-4 py-3 text-left">Statut</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{o.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{o.client_name}</p>
                      <p className="text-xs text-gray-400">{o.client_email}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{o.transporter_name}</td>
                    <td className="px-4 py-3 text-gray-500">{o.origin} → {o.destination}</td>
                    <td className="px-4 py-3 text-gray-700">{o.weight} kg</td>
                    <td className="px-4 py-3 font-semibold text-dmt-800">{o.total_price.toLocaleString()} FCFA</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[o.status as keyof typeof STATUS_COLORS] ?? 'bg-gray-100 text-gray-600'}`}>
                        {STATUS_LABELS[o.status as keyof typeof STATUS_LABELS] ?? o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{new Date(o.created_at).toLocaleDateString('fr-FR')}</td>
                    <td className="px-4 py-3">
                      <StatusActions order={o} onUpdated={handleUpdated} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <button onClick={() => load(page - 1)} disabled={page === 1}
                className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40">
                <ChevronLeft size={16} /> Précédent
              </button>
              <span className="text-sm text-gray-500">Page {page} / {totalPages}</span>
              <button onClick={() => load(page + 1)} disabled={page === totalPages}
                className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40">
                Suivant <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
