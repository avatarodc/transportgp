import { ChevronLeft, ChevronRight } from 'lucide-react';

const PAGE_SIZE_OPTIONS = [10, 20, 50];

interface PaginationControlsProps {
  page:       number;
  limit:      number;
  total:      number;
  totalPages: number;
  onPageChange:  (p: number) => void;
  onLimitChange: (l: number) => void;
  className?: string;
}

export function PaginationControls({
  page, limit, total, totalPages,
  onPageChange, onLimitChange,
  className = '',
}: PaginationControlsProps) {
  const from = Math.min((page - 1) * limit + 1, total);
  const to   = Math.min(page * limit, total);

  // Pages visibles : max 5, centrées sur la page courante
  const window = 2;
  const start  = Math.max(1, page - window);
  const end    = Math.min(totalPages, page + window);
  const pages  = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <div className={`flex items-center justify-between px-4 py-3 border-t border-gray-100 ${className}`}>
      {/* Lignes par page */}
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <span className="hidden sm:inline">Lignes/page</span>
        <select
          value={limit}
          onChange={e => onLimitChange(Number(e.target.value))}
          className="border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-dmt-700"
        >
          {PAGE_SIZE_OPTIONS.map(n => <option key={n}>{n}</option>)}
        </select>
      </div>

      {/* Range */}
      <span className="text-xs text-gray-500">
        {total === 0 ? '0' : `${from}–${to}`} sur {total}
      </span>

      {/* Boutons de page */}
      <div className="flex items-center gap-1">
        <PageBtn
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          aria-label="Page précédente"
        >
          <ChevronLeft size={14} />
        </PageBtn>

        {start > 1 && (
          <>
            <PageBtn onClick={() => onPageChange(1)} active={page === 1}>1</PageBtn>
            {start > 2 && <span className="text-gray-400 text-xs px-1">…</span>}
          </>
        )}

        {pages.map(p => (
          <PageBtn key={p} onClick={() => onPageChange(p)} active={page === p}>
            {p}
          </PageBtn>
        ))}

        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="text-gray-400 text-xs px-1">…</span>}
            <PageBtn onClick={() => onPageChange(totalPages)} active={page === totalPages}>
              {totalPages}
            </PageBtn>
          </>
        )}

        <PageBtn
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Page suivante"
        >
          <ChevronRight size={14} />
        </PageBtn>
      </div>
    </div>
  );
}

function PageBtn({
  onClick, disabled, active, children, 'aria-label': ariaLabel,
}: {
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
  'aria-label'?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`w-8 h-8 flex items-center justify-center rounded border text-xs transition-colors
        ${active
          ? 'bg-[#1e3a6e] text-white border-[#1e3a6e]'
          : 'border-gray-300 hover:bg-gray-50 text-gray-600'}
        ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      {children}
    </button>
  );
}
