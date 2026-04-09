import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../shared/services';
import { STATUS_LABELS, STATUS_COLORS } from '../../shared/constants/statuses';
import type { Order, PaginatedResponse } from '../../shared/types';
import { Package, Truck, Plus, ChevronRight, ChevronLeft, MapPin, Clock, Loader, X } from 'lucide-react';

const LIMIT = 8;

export default function Orders() {
  const navigate = useNavigate();
  const [result,  setResult]  = useState<PaginatedResponse<Order> | null>(null);
  const [page,    setPage]    = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error,   setError]   = useState<string>('');

  const [cancelling, setCancelling] = useState<string | null>(null);

  const load = useCallback((p: number) => {
    setLoading(true);
    setError('');
    api.getOrders(p, LIMIT)
      .then(data => { setResult(data); setPage(p); })
      .catch((err: unknown) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  const handleCancel = async (orderId: string) => {
    if (!confirm('Annuler cette commande ? Cette action est irréversible.')) return;
    setCancelling(orderId);
    try {
      await api.updateStatus(orderId, 'cancelled');
      setResult(prev => prev ? {
        ...prev,
        data: prev.data.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o),
      } : prev);
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setCancelling(null);
    }
  };

  useEffect(() => { load(1); }, [load]);

  const orders     = result?.data ?? [];
  const totalPages = result?.meta.totalPages ?? 1;
  const total      = result?.meta.total ?? 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes commandes</h1>
          <p className="text-gray-500 mt-1">{total} commande(s) au total</p>
        </div>
        <button onClick={() => navigate('/transporteurs')} className="flex items-center gap-2 btn-primary">
          <Plus size={18} /> Nouvelle commande
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader size={36} className="animate-spin text-dmt-700" /></div>
      ) : error ? (
        <div className="card text-center py-12 text-red-500">
          <p className="font-medium">Erreur : {error}</p>
          <button onClick={() => load(page)} className="btn-primary mt-4">Réessayer</button>
        </div>
      ) : orders.length === 0 ? (
        <div className="card text-center py-16 text-gray-500">
          <Package size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">Aucune commande</p>
          <p className="text-sm mt-1 mb-4">Commencez par rechercher un transporteur</p>
          <button onClick={() => navigate('/transporteurs')} className="btn-primary">Rechercher un transporteur</button>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {orders.map((order: Order) => (
              <div key={order.id} className="card p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-dmt-50 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Truck size={22} className="text-dmt-700" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-gray-900">{order.id}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[order.status]}`}>
                          {STATUS_LABELS[order.status]}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">{order.transporter_name}</p>
                      <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-600">
                        <span className="flex items-center gap-1"><MapPin size={13} className="text-dmt-500" /> {order.origin} → {order.destination}</span>
                        <span className="flex items-center gap-1"><Package size={13} className="text-dmt-500" /> {order.weight} kg</span>
                        <span className="flex items-center gap-1"><Clock size={13} className="text-dmt-500" />{new Date(order.created_at).toLocaleDateString('fr-FR')}</span>
                      </div>
                      {order.description && <p className="text-xs text-gray-400 mt-1 italic">{order.description}</p>}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 flex flex-col items-end gap-2">
                    <p className="text-lg font-bold text-dmt-800">{order.total_price.toLocaleString()} <span className="text-sm font-normal">FCFA</span></p>
                    <button onClick={() => navigate(`/suivi/${order.id}`)} className="flex items-center gap-1 text-sm text-dmt-700 hover:underline">
                      Suivre <ChevronRight size={14} />
                    </button>
                    {(order.status === 'pending' || order.status === 'confirmed') && (
                      <button
                        onClick={() => void handleCancel(order.id)}
                        disabled={cancelling === order.id}
                        className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 disabled:opacity-50"
                      >
                        {cancelling === order.id ? <Loader size={12} className="animate-spin" /> : <X size={12} />}
                        Annuler
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <button
                onClick={() => load(page - 1)} disabled={page === 1}
                className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={16} /> Précédent
              </button>
              <span className="text-sm text-gray-500">Page {page} / {totalPages}</span>
              <button
                onClick={() => load(page + 1)} disabled={page === totalPages}
                className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Suivant <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
