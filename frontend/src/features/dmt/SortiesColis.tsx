import { useState, useMemo }      from 'react';
import { Download, Eye }           from 'lucide-react';
import { useNavigate }             from 'react-router-dom';
import { useAdminOrders }          from './useAdminOrders';
import { usePagination }           from '../../shared/hooks/usePagination';
import { useDebounce }             from '../../shared/hooks/useDebounce';
import { LoadingSpinner }          from '../../shared/components/ui/LoadingSpinner';
import { ErrorAlert }              from '../../shared/components/ui/ErrorAlert';
import { PaginationControls }      from '../../shared/components/ui/PaginationControls';
import { PageHeader }              from '../../shared/components/ui/PageHeader';
import type { AdminOrder }         from '../../shared/types';

/** Transforme la destination en liste de tags de colis (3 max). */
function parseColis(order: AdminOrder): string[] {
  const raw = [order.destination, order.origin].filter(Boolean).join(', ');
  return raw.split(/[,;]/).map(s => s.trim()).filter(Boolean).slice(0, 3);
}

const TAG_CLS = ['bg-yellow-100 text-yellow-800', 'bg-orange-100 text-orange-800', 'bg-amber-100 text-amber-800'];

function fmt(d: string) { return new Date(d).toLocaleDateString('fr-FR'); }

const DELIVERY_STATUSES = new Set(['out_for_delivery', 'delivered']);

export default function SortiesColis() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debouncedSearch     = useDebounce(search, 300);

  const { page, limit, setPage, setLimit } = usePagination(0, 10);
  const { orders, total, loading, error } = useAdminOrders(page, limit);
  const realTotalPages = Math.max(1, Math.ceil(total / limit));

  // Filtrage : uniquement les commandes en phase de livraison
  const deliveries = useMemo(
    () => orders.filter(o => DELIVERY_STATUSES.has(o.status)),
    [orders],
  );

  const filtered = useMemo(
    () => deliveries.filter(o =>
      !debouncedSearch ||
      o.client_name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      o.id.toLowerCase().includes(debouncedSearch.toLowerCase())
    ),
    [deliveries, debouncedSearch],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sorties de colis"
        breadcrumb={['DMT', 'Sorties de colis']}
        actions={
          <button className="flex items-center gap-2 border border-gray-300 text-gray-600 text-sm px-4 py-2 rounded-lg hover:bg-gray-50">
            <Download size={16} />
            Exporter PDF
          </button>
        }
      />

      {/* Barre de recherche */}
      <div className="relative max-w-xs">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="Rechercher client, dossier…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-dmt-700"
        />
      </div>

      {error && <ErrorAlert message={error} />}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading
          ? <LoadingSpinner />
          : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#1e3a6e] text-white">
                  {['Date', 'Client', 'Reference', 'Liste de colis', 'Signature', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                      Aucune sortie de colis trouvée
                    </td>
                  </tr>
                ) : filtered.map(row => (
                  <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{fmt(row.created_at)}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{row.client_name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{row.id}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {parseColis(row).map((c, i) => (
                          <span key={i} className={`text-xs px-2 py-0.5 rounded font-medium ${TAG_CLS[i % TAG_CLS.length]}`}>
                            {c}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {row.status === 'delivered'
                        ? <span className="bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-1 rounded-full">Livré</span>
                        : <span className="bg-red-100   text-red-600   text-xs font-semibold px-2.5 py-1 rounded-full">Non livré</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      {row.status !== 'delivered' && (
                        <button
                          onClick={() => navigate(`/dmt/signature/${row.id}`, { state: { order: row } })}
                          className="flex items-center gap-1 text-dmt-700 hover:text-dmt-900 text-xs font-medium"
                        >
                          <Eye size={14} /> Signer
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        }

        <PaginationControls
          page={page}
          limit={limit}
          total={total}
          totalPages={realTotalPages}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />
      </div>
    </div>
  );
}
