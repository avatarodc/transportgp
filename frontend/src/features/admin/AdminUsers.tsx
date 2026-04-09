import { useEffect, useState, useCallback } from 'react';
import { api } from '../../shared/services';
import type { User, PaginatedResponse } from '../../shared/types';
import { Loader, ChevronLeft, ChevronRight, Shield, UserX, UserCheck } from 'lucide-react';

const ROLE_COLORS: Record<string, string> = {
  admin:       'bg-red-100 text-red-700',
  transporter: 'bg-dmt-100 text-dmt-800',
  client:      'bg-gray-100 text-gray-600',
};

const LIMIT = 20;

export default function AdminUsers() {
  const [result,  setResult]  = useState<PaginatedResponse<User> | null>(null);
  const [page,    setPage]    = useState(1);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [working, setWorking] = useState<number | null>(null);

  const load = useCallback((p: number) => {
    setLoading(true); setError('');
    api.admin.getUsers(p, LIMIT)
      .then(data => { setResult(data); setPage(p); })
      .catch((e: unknown) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(1); }, [load]);

  const changeRole = async (id: number, role: string) => {
    setWorking(id);
    try {
      const updated = await api.admin.setUserRole(id, role);
      setResult(prev => prev ? { ...prev, data: prev.data.map(u => u.id === id ? updated : u) } : prev);
    } catch (e: unknown) { alert((e as Error).message); }
    finally { setWorking(null); }
  };

  const toggleActive = async (id: number, active: boolean) => {
    setWorking(id);
    try {
      const updated = await api.admin.setUserActive(id, !active);
      setResult(prev => prev ? { ...prev, data: prev.data.map(u => u.id === id ? updated : u) } : prev);
    } catch (e: unknown) { alert((e as Error).message); }
    finally { setWorking(null); }
  };

  const users      = result?.data ?? [];
  const totalPages = result?.meta.totalPages ?? 1;
  const total      = result?.meta.total ?? 0;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Utilisateurs</h1>
          <p className="text-gray-500 mt-1">{total} compte(s)</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader size={36} className="animate-spin text-dmt-700" /></div>
      ) : error ? (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl">{error}</div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Nom</th>
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-left">Téléphone</th>
                  <th className="px-4 py-3 text-left">Rôle</th>
                  <th className="px-4 py-3 text-left">Statut</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map(u => (
                  <tr key={u.id} className={`hover:bg-gray-50 ${!u.active ? 'opacity-50' : ''}`}>
                    <td className="px-4 py-3 font-medium text-gray-900">{u.name}</td>
                    <td className="px-4 py-3 text-gray-500">{u.email}</td>
                    <td className="px-4 py-3 text-gray-500">{u.phone ?? '—'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        disabled={working === u.id}
                        onChange={e => changeRole(u.id, e.target.value)}
                        className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer ${ROLE_COLORS[u.role] ?? 'bg-gray-100'}`}
                      >
                        <option value="client">client</option>
                        <option value="transporter">transporter</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                        {u.active ? 'Actif' : 'Désactivé'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => changeRole(u.id, 'admin')}
                          disabled={working === u.id || u.role === 'admin'}
                          title="Promouvoir admin"
                          className="p-1.5 text-gray-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                        >
                          <Shield size={15} />
                        </button>
                        <button
                          onClick={() => toggleActive(u.id, u.active ?? true)}
                          disabled={working === u.id}
                          title={u.active ? 'Désactiver' : 'Activer'}
                          className="p-1.5 text-gray-400 hover:text-orange-600 disabled:opacity-30 transition-colors"
                        >
                          {u.active ? <UserX size={15} /> : <UserCheck size={15} />}
                        </button>
                      </div>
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
