import { useState }               from 'react';
import { Users, Download, CalendarDays } from 'lucide-react';
import { useAdminOrders }         from './useAdminOrders';
import { useAdminStats }          from './useAdminStats';
import { usePagination }          from '../../shared/hooks/usePagination';
import { useDebounce }            from '../../shared/hooks/useDebounce';
import { StatusBadge }            from '../../shared/components/ui/StatusBadge';
import { LoadingSpinner }         from '../../shared/components/ui/LoadingSpinner';
import { ErrorAlert }             from '../../shared/components/ui/ErrorAlert';
import { PaginationControls }     from '../../shared/components/ui/PaginationControls';
import { PageHeader }             from '../../shared/components/ui/PageHeader';

function fmt(d: string) { return new Date(d).toLocaleDateString('fr-FR'); }

function dateLabel(d: Date) {
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function JournalActivites() {
  const [search, setSearch] = useState('');
  const debouncedSearch     = useDebounce(search, 300);

  const { page, limit, setPage, setLimit } = usePagination(0, 10);
  const { orders, total, loading, error }  = useAdminOrders(page, limit);
  const { stats }                          = useAdminStats();
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const today     = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const filtered = orders.filter(o =>
    !debouncedSearch ||
    o.client_name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
    o.id.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
    (o.transporter_name ?? '').toLowerCase().includes(debouncedSearch.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Journal d'activités"
        breadcrumb={['DMT', "Journal d'activités"]}
        actions={
          <button className="flex items-center gap-2 border border-gray-300 text-gray-600 text-sm px-4 py-2 rounded-lg hover:bg-gray-50">
            <Download size={16} />
            Exporter PDF
          </button>
        }
      />

      {/* Compteurs journaliers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          {
            label:  "Commandes du jour",
            date:   dateLabel(today),
            value:  stats?.ordersToday ?? 0,
          },
          {
            label:  "Commandes d'hier",
            date:   dateLabel(yesterday),
            value:  stats?.ordersYesterday ?? 0,
          },
        ].map(c => (
          <div key={c.label} className="bg-[#1e3a6e] rounded-xl p-4 text-white">
            <div className="flex items-center gap-2 mb-3">
              <CalendarDays size={16} className="opacity-70" />
              <p className="text-sm font-medium">
                {c.label} — <span className="font-bold">{c.date}</span>
              </p>
            </div>
            <div className="flex items-center gap-3 bg-white/10 rounded-lg p-3">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                <Users size={18} />
              </div>
              <div>
                <p className="text-2xl font-bold">{c.value}</p>
                <p className="text-xs text-dmt-200">commande{c.value > 1 ? 's' : ''} enregistrée{c.value > 1 ? 's' : ''}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Barre de recherche */}
      <div className="relative max-w-xs">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="Rechercher client, dossier…"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-dmt-700"
        />
      </div>

      {error && <ErrorAlert message={error} />}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? <LoadingSpinner /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1e3a6e] text-white">
                {['Date', 'Client', 'Reference', 'Transporteur', 'Trajet', 'Statut'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                    Aucune commande trouvée
                  </td>
                </tr>
              ) : filtered.map(row => (
                <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{fmt(row.created_at)}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{row.client_name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{row.id}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{row.transporter_name ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    <span className="font-medium">{row.origin}</span>
                    <span className="mx-1 text-gray-400">→</span>
                    <span className="font-medium">{row.destination}</span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <PaginationControls
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />
      </div>
    </div>
  );
}
