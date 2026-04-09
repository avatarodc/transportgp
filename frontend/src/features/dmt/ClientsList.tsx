import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { UserX, UserCheck, Shield, Search, Users } from 'lucide-react';
import { adminService } from '../../shared/services';
import { PageHeader }         from '../../shared/components/ui/PageHeader';
import { LoadingSpinner }     from '../../shared/components/ui/LoadingSpinner';
import { ErrorAlert }         from '../../shared/components/ui/ErrorAlert';
import { PaginationControls } from '../../shared/components/ui/PaginationControls';
import { ConfirmModal }       from '../../shared/components/ui/ConfirmModal';
import { useDebounce }        from '../../shared/hooks/useDebounce';
import { usePagination }      from '../../shared/hooks/usePagination';
import type { User, PaginatedResponse } from '../../shared/types';

const ROLE_BADGE: Record<string, string> = {
  admin:       'bg-red-100 text-red-700',
  transporter: 'bg-dmt-100 text-dmt-800',
  client:      'bg-green-100 text-green-700',
};
const ROLE_LABEL: Record<string, string> = {
  admin: 'Admin', transporter: 'Transporteur', client: 'Client',
};

type PendingAction =
  | { type: 'role';    user: User; newRole: string }
  | { type: 'toggle';  user: User }
  | null;

export default function ClientsList() {
  const qc = useQueryClient();
  const { page, limit, setPage, setLimit } = usePagination(0, 15);
  const [search,        setSearch]        = useState('');
  const [roleFilter,    setRoleFilter]    = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const dSearch = useDebounce(search, 300);

  // Réinitialiser la page quand le filtre ou la recherche change
  const handleRoleFilter = (role: string) => { setRoleFilter(role); setPage(1); };
  const handleSearch     = (v: string)    => { setSearch(v);        setPage(1); };

  const { data, isLoading, isError, error, refetch } = useQuery<PaginatedResponse<User>>({
    queryKey: ['admin-users', page, limit, roleFilter],
    queryFn:  () => adminService.getUsers(page, limit, roleFilter || undefined),
    placeholderData: prev => prev,
    retry: 1,
  });

  const users      = data?.data ?? [];
  const total      = data?.meta?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  // Recherche locale uniquement (filtre rôle géré par le backend)
  const filtered = useMemo(() => {
    if (!dSearch) return users;
    const q = dSearch.toLowerCase();
    return users.filter(u =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.phone ?? '').includes(dSearch),
    );
  }, [users, dSearch]);

  const toggleActive = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      adminService.setUserActive(id, !active),
    onSuccess: (updated) => {
      qc.setQueryData<PaginatedResponse<User>>(
        ['admin-users', page, limit],
        prev => prev ? { ...prev, data: prev.data.map(u => u.id === updated.id ? updated : u) } : prev,
      );
      toast.success(updated.active ? 'Compte activé' : 'Compte désactivé');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: number; role: string }) =>
      adminService.setUserRole(id, role),
    onSuccess: (updated) => {
      qc.setQueryData<PaginatedResponse<User>>(
        ['admin-users', page, limit],
        prev => prev ? { ...prev, data: prev.data.map(u => u.id === updated.id ? updated : u) } : prev,
      );
      toast.success(`Rôle changé → ${ROLE_LABEL[updated.role] ?? updated.role}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const working = toggleActive.isPending || changeRole.isPending;

  function confirmAction() {
    if (!pendingAction) return;
    if (pendingAction.type === 'toggle') {
      toggleActive.mutate({ id: pendingAction.user.id, active: pendingAction.user.active ?? true });
    } else {
      changeRole.mutate({ id: pendingAction.user.id, role: pendingAction.newRole });
    }
    setPendingAction(null);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clients & Utilisateurs"
        breadcrumb={['DMT', 'Clients']}
        actions={
          <button onClick={() => refetch()}
            className="border border-gray-300 text-gray-600 text-sm px-3 py-2 rounded-lg hover:bg-gray-50">
            Actualiser
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total',         value: total,                                               color: 'bg-dmt-800' },
          { label: 'Clients',       value: users.filter(u => u.role === 'client').length,       color: 'bg-green-600' },
          { label: 'Transporteurs', value: users.filter(u => u.role === 'transporter').length,  color: 'bg-orange-500' },
        ].map(s => (
          <div key={s.label} className={`${s.color} text-white rounded-xl p-4`}>
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-sm opacity-80 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" placeholder="Rechercher nom, email, tél…"
            value={search} onChange={e => handleSearch(e.target.value)}
            className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm w-60 focus:outline-none focus:ring-2 focus:ring-dmt-700"
          />
        </div>
        <select
          value={roleFilter} onChange={e => handleRoleFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-dmt-700"
        >
          <option value="">Tous les rôles</option>
          <option value="client">Clients</option>
          <option value="transporter">Transporteurs</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {isError && <ErrorAlert message={(error as Error).message} onDismiss={() => refetch()} />}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {isLoading ? <LoadingSpinner /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1e3a6e] text-white">
                {['Utilisateur', 'Email', 'Téléphone', 'Rôle', 'Statut', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                    <Users size={32} className="mx-auto mb-2 opacity-30" />
                    {users.length === 0 ? 'Aucun utilisateur chargé' : 'Aucun résultat pour ce filtre'}
                  </td>
                </tr>
              ) : filtered.map(u => (
                <tr key={u.id} className={`hover:bg-gray-50 transition-colors ${!u.active ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-dmt-800 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                        {u.name[0]?.toUpperCase()}
                      </div>
                      <span className="font-medium text-gray-900">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{u.email}</td>
                  <td className="px-4 py-3 text-gray-500">{u.phone ?? '—'}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role} disabled={working}
                      onChange={e => setPendingAction({ type: 'role', user: u, newRole: e.target.value })}
                      className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer ${ROLE_BADGE[u.role] ?? 'bg-gray-100 text-gray-600'}`}
                    >
                      <option value="client">Client</option>
                      <option value="transporter">Transporteur</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                      {u.active ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => setPendingAction({ type: 'role', user: u, newRole: 'admin' })}
                          disabled={working}
                          title="Promouvoir admin"
                          className="p-1.5 text-gray-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                        >
                          <Shield size={14} />
                        </button>
                      )}
                      <button
                        onClick={() => setPendingAction({ type: 'toggle', user: u })}
                        disabled={working}
                        title={u.active ? 'Désactiver' : 'Activer'}
                        className="p-1.5 text-gray-400 hover:text-orange-600 disabled:opacity-30 transition-colors"
                      >
                        {u.active ? <UserX size={14} /> : <UserCheck size={14} />}
                      </button>
                    </div>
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

      {/* Modal de confirmation */}
      <ConfirmModal
        open={pendingAction !== null}
        title={
          pendingAction?.type === 'toggle'
            ? (pendingAction.user.active ? 'Désactiver le compte' : 'Activer le compte')
            : `Changer le rôle`
        }
        message={
          pendingAction?.type === 'toggle'
            ? `Voulez-vous ${pendingAction.user.active ? 'désactiver' : 'activer'} le compte de ${pendingAction.user.name} ?`
            : `Attribuer le rôle "${ROLE_LABEL[pendingAction?.newRole ?? ''] ?? ''}" à ${pendingAction?.user.name} ?`
        }
        danger={pendingAction?.type === 'toggle' && (pendingAction.user.active ?? false)}
        confirmLabel="Confirmer"
        onConfirm={confirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
