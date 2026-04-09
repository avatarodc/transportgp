import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Calendar, Search, CalendarCheck, CheckCircle, XCircle } from 'lucide-react';
import { adminService }       from '../../shared/services';
import { PageHeader }         from '../../shared/components/ui/PageHeader';
import { LoadingSpinner }     from '../../shared/components/ui/LoadingSpinner';
import { ErrorAlert }         from '../../shared/components/ui/ErrorAlert';
import { PaginationControls } from '../../shared/components/ui/PaginationControls';
import { ConfirmModal }       from '../../shared/components/ui/ConfirmModal';
import { useDebounce }        from '../../shared/hooks/useDebounce';
import { usePagination }      from '../../shared/hooks/usePagination';
import type { AdminAppointment, AppointmentStatus, PaginatedResponse } from '../../shared/types';

const TYPE_LABEL: Record<string, string> = {
  pickup:   'Enlèvement',
  delivery: 'Livraison',
};
const TYPE_BADGE: Record<string, string> = {
  pickup:   'bg-blue-100 text-blue-700',
  delivery: 'bg-purple-100 text-purple-700',
};
const STATUS_BADGE: Record<string, string> = {
  scheduled: 'bg-yellow-100 text-yellow-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-600',
};
const STATUS_LABEL: Record<string, string> = {
  scheduled: 'Planifié',
  completed: 'Effectué',
  cancelled: 'Annulé',
};

type PendingAction =
  | { appt: AdminAppointment; newStatus: AppointmentStatus }
  | null;

export default function RendezVousList() {
  const qc = useQueryClient();
  const { page, limit, setPage, setLimit } = usePagination(0, 15);
  const [search,        setSearch]        = useState('');
  const [statusFilter,  setStatusFilter]  = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const dSearch = useDebounce(search, 300);

  const { data, isLoading, isError, error, refetch } = useQuery<PaginatedResponse<AdminAppointment>>({
    queryKey: ['admin-appointments', page, limit],
    queryFn:  () => adminService.getAppointments(page, limit),
    placeholderData: prev => prev,
    retry: 1,
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminService.updateAppointmentStatus(id, status),
    onSuccess: () => {
      toast.success('Statut mis à jour');
      qc.invalidateQueries({ queryKey: ['admin-appointments'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function confirmAction() {
    if (!pendingAction) return;
    updateStatus.mutate({ id: pendingAction.appt.id, status: pendingAction.newStatus });
    setPendingAction(null);
  }

  const appointments = data?.data ?? [];
  const total        = data?.meta?.total ?? 0;
  const totalPages   = Math.max(1, Math.ceil(total / limit));

  const filtered = useMemo(() => {
    return appointments.filter(a => {
      const q = dSearch.toLowerCase();
      const matchSearch = !dSearch ||
        a.client_name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.address.toLowerCase().includes(q);
      const matchStatus = !statusFilter || a.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [appointments, dSearch, statusFilter]);

  const scheduled = appointments.filter(a => a.status === 'scheduled').length;
  const completed = appointments.filter(a => a.status === 'completed').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Rendez-vous"
        breadcrumb={['DMT', 'Rendez-vous']}
        actions={
          <button onClick={() => refetch()}
            className="border border-gray-300 text-gray-600 text-sm px-3 py-2 rounded-lg hover:bg-gray-50">
            Actualiser
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-dmt-800 text-white rounded-xl p-4">
          <p className="text-2xl font-bold">{total}</p>
          <p className="text-sm opacity-80 mt-0.5">Total</p>
        </div>
        <div className="bg-yellow-500 text-white rounded-xl p-4">
          <p className="text-2xl font-bold">{scheduled}</p>
          <p className="text-sm opacity-80 mt-0.5">Planifiés</p>
        </div>
        <div className="bg-green-600 text-white rounded-xl p-4">
          <p className="text-2xl font-bold">{completed}</p>
          <p className="text-sm opacity-80 mt-0.5">Effectués</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" placeholder="Client, N° RDV, adresse…"
            value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm w-60 focus:outline-none focus:ring-2 focus:ring-dmt-700"
          />
        </div>
        <select
          value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-dmt-700"
        >
          <option value="">Tous les statuts</option>
          <option value="scheduled">Planifiés</option>
          <option value="completed">Effectués</option>
          <option value="cancelled">Annulés</option>
        </select>
      </div>

      {isError && <ErrorAlert message={(error as Error).message} onDismiss={() => refetch()} />}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {isLoading ? <LoadingSpinner /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1e3a6e] text-white">
                {['N° RDV', 'Client', 'Type', 'Date / Heure', 'Adresse', 'Trajet', 'Statut', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    <CalendarCheck size={32} className="mx-auto mb-2 opacity-30" />
                    {appointments.length === 0 ? 'Aucun rendez-vous enregistré' : 'Aucun résultat pour ce filtre'}
                  </td>
                </tr>
              ) : filtered.map(a => (
                <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{a.id}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{a.client_name}</p>
                    <p className="text-xs text-gray-400">{a.client_phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_BADGE[a.type] ?? 'bg-gray-100 text-gray-600'}`}>
                      {TYPE_LABEL[a.type] ?? a.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1 text-gray-700">
                      <Calendar size={13} className="text-gray-400" />
                      <span>{new Date(a.date).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{a.time}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs max-w-[140px] truncate">{a.address}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    <span className="font-medium">{a.origin}</span>
                    <span className="mx-1 text-gray-400">→</span>
                    <span className="font-medium">{a.destination}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_BADGE[a.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {STATUS_LABEL[a.status] ?? a.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {a.status === 'scheduled' && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setPendingAction({ appt: a, newStatus: 'completed' })}
                          disabled={updateStatus.isPending}
                          title="Marquer effectué"
                          className="p-1.5 text-gray-400 hover:text-green-600 disabled:opacity-30 transition-colors"
                        >
                          <CheckCircle size={15} />
                        </button>
                        <button
                          onClick={() => setPendingAction({ appt: a, newStatus: 'cancelled' })}
                          disabled={updateStatus.isPending}
                          title="Annuler"
                          className="p-1.5 text-gray-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                        >
                          <XCircle size={15} />
                        </button>
                      </div>
                    )}
                    {a.status !== 'scheduled' && (
                      <span className="text-xs text-gray-400">—</span>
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

      <ConfirmModal
        open={pendingAction !== null}
        title={pendingAction?.newStatus === 'completed' ? 'Marquer comme effectué' : 'Annuler le rendez-vous'}
        message={
          pendingAction?.newStatus === 'completed'
            ? `Confirmer que le rendez-vous ${pendingAction?.appt.id} (${pendingAction?.appt.client_name}) a bien été effectué ?`
            : `Voulez-vous annuler le rendez-vous ${pendingAction?.appt.id} de ${pendingAction?.appt.client_name} ?`
        }
        danger={pendingAction?.newStatus === 'cancelled'}
        confirmLabel={pendingAction?.newStatus === 'completed' ? 'Effectué' : 'Annuler le RDV'}
        onConfirm={confirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
