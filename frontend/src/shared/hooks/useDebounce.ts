import { useState, useEffect } from 'react';

/**
 * Retarde la mise à jour d'une valeur — utile pour éviter des appels API à chaque frappe.
 * @example const q = useDebounce(search, 400);
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
