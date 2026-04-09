import { useState, useMemo } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Eye, RefreshCw, Search, ClipboardList } from 'lucide-react';
import { ordersService } from '../../shared/services';
import { useAdminOrders }      from './useAdminOrders';
import { usePagination }       from '../../shared/hooks/usePagination';
import { useDebounce }         from '../../shared/hooks/useDebounce';
import { PageHeader }          from '../../shared/components/ui/PageHeader';
import { LoadingSpinner }      from '../../shared/components/ui/LoadingSpinner';
import { ErrorAlert }          from '../../shared/components/ui/ErrorAlert';
import { PaginationControls }  from '../../shared/components/ui/PaginationControls';
import { StatusBadge }         from '../../shared/components/ui/StatusBadge';
import type { AdminOrder, OrderStatus } from '../../shared/types';

const STATUS_OPTIONS: { value: OrderStatus | ''; label: string }[] = [
  { value: '',                label: 'Tous les statuts' },
  { value: 'pending',         label: 'En attente' },
  { value: 'confirmed',       label: 'Confirmée' },
  { value: 'picked_up',       label: 'Enlevée' },
  { value: 'in_transit',      label: 'En transit' },
  { value: 'out_for_delivery',label: 'En livraison' },
  { value: 'delivered',       label: 'Livrée' },
  { value: 'cancelled',       label: 'Annulée' },
];

function fmt(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function CommandesList() {
  const qc = useQueryClient();
  const { page, limit, setPage, setLimit } = usePagination(0, 15);
  const [search,        setSearch]        = useState('');
  const [statusFilter,  setStatusFilter]  = useState<OrderStatus | ''>('');
  const [updatingId,    setUpdatingId]    = useState<string | null>(null);
  const dSearch = useDebounce(search, 300);

  const { orders, total, loading, error, refetch } = useAdminOrders(page, limit);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const filtered = useMemo(() => {
    return orders.filter(o => {
      const matchSearch = !dSearch ||
        o.client_name.toLowerCase().includes(dSearch.toLowerCase()) ||
        o.id.toLowerCase().includes(dSearch.toLowerCase()) ||
        o.transporter_name?.toLowerCase().includes(dSearch.toLowerCase());
      const matchStatus = !statusFilter || o.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, dSearch, statusFilter]);

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      ordersService.updateStatus(id, status),
    onMutate: ({ id }) => setUpdatingId(id),
    onSuccess: () => {
      toast.success('Statut mis à jour');
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => setUpdatingId(null),
  });

  // Statuts accessibles depuis chaque statut actuel
  const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
    pending:          ['confirmed', 'cancelled'],
    confirmed:        ['picked_up', 'cancelled'],
    picked_up:        ['in_transit'],
    in_transit:       ['out_for_delivery'],
    out_for_delivery: ['delivered'],
    delivered:        [],
    cancelled:        [],
  };

  // Libellé du bouton = action vers le statut cible
  const actionLabel: Record<OrderStatus, string> = {
    pending:          '→ Confirmer',
    confirmed:        '→ Colis enlevé',
    picked_up:        '→ En transit',
    in_transit:       '→ En livraison',
    out_for_delivery: '→ Livré',
    delivered:        'Livré',
    cancelled:        'Annulée',
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Commandes"
        breadcrumb={['DMT', 'Commandes']}
        actions={
          <button onClick={() => refetch()}
            className="flex items-center gap-2 border border-gray-300 text-gray-600 text-sm px-4 py-2 rounded-lg hover:bg-gray-50">
            <RefreshCw size={15} /> Actualiser
          </button>
        }
      />

      {/* Filtres */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" placeholder="Client, N° commande, transporteur…"
            value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm w-64 focus:outline-none focus:ring-2 focus:ring-dmt-700"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value as OrderStatus | '')}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-dmt-700 bg-white"
        >
          {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? <LoadingSpinner /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1e3a6e] text-white">
                {['Date', 'Client', 'Transporteur', 'Trajet', 'Poids', 'Montant', 'Statut', 'Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    <ClipboardList size={32} className="mx-auto mb-2 opacity-30" />
                    Aucune commande trouvée
                  </td>
                </tr>
              ) : filtered.map((o: AdminOrder) => (
                <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{fmt(o.created_at)}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{o.client_name}</td>
                  <td className="px-4 py-3 text-gray-600">{o.transporter_name ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600 text-xs">
                    <span className="font-medium">{o.origin}</span>
                    <span className="mx-1 text-gray-400">→</span>
                    <span className="font-medium">{o.destination}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{o.weight} kg</td>
                  <td className="px-4 py-3 text-gray-700 font-medium whitespace-nowrap">
                    {(o.total_price / 100).toLocaleString()} FCFA
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3">
                    {nextStatuses[o.status]?.length > 0 && (
                      <div className="flex gap-1">
                        {nextStatuses[o.status].map(next => (
                          <button
                            key={next}
                            onClick={() => updateStatus.mutate({ id: o.id, status: next })}
                            disabled={updatingId === o.id}
                            className={`text-xs px-2 py-1 rounded font-medium transition-colors disabled:opacity-50
                              ${next === 'cancelled'
                                ? 'bg-red-50 text-red-600 hover:bg-red-100'
                                : 'bg-dmt-50 text-dmt-700 hover:bg-dmt-100'}`}
                          >
                            {actionLabel[next]}
                          </button>
                        ))}
                      </div>
                    )}
                    {nextStatuses[o.status]?.length === 0 && (
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Eye size={12} /> Final
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <PaginationControls
          page={page} limit={limit} total={total}
          totalPages={totalPages}
          onPageChange={setPage} onLimitChange={setLimit}
        />
      </div>
    </div>
  );
}
