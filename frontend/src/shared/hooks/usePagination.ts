import { useState, useCallback } from 'react';

export interface PaginationState {
  page:       number;
  limit:      number;
  totalPages: number;
  setPage:    (p: number) => void;
  setLimit:   (l: number) => void;
  reset:      () => void;
}

/**
 * Gère l'état de pagination (page courante, taille de page, nombre total de pages).
 * Remet automatiquement la page à 1 quand la taille change.
 */
export function usePagination(total: number, initialLimit = 10): PaginationState {
  const [page,  setPageRaw]  = useState(1);
  const [limit, setLimitRaw] = useState(initialLimit);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const setPage  = useCallback((p: number)  => setPageRaw(p), []);
  const setLimit = useCallback((l: number)  => { setLimitRaw(l); setPageRaw(1); }, []);
  const reset    = useCallback(() => setPageRaw(1), []);

  return { page, limit, totalPages, setPage, setLimit, reset };
}
