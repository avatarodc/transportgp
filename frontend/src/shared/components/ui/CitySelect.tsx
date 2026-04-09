import { useState, useRef, useEffect, useId, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, ChevronDown, X } from 'lucide-react';

interface CitySelectProps {
  value:        string;
  onChange:     (value: string) => void;
  options:      string[];
  placeholder?: string;
  disabled?:    boolean;
  error?:       boolean;
  className?:   string;
}

export function CitySelect({
  value,
  onChange,
  options,
  placeholder = 'Rechercher une ville…',
  disabled = false,
  error = false,
  className = '',
}: CitySelectProps) {
  const id            = useId();
  const [open, setOpen]   = useState(false);
  const [query, setQuery] = useState('');
  const [dropStyle, setDropStyle] = useState<React.CSSProperties>({});

  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef   = useRef<HTMLInputElement>(null);

  // Recalcule la position du dropdown en fixed par rapport au trigger
  const reposition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const above = spaceBelow < 240 && rect.top > 240;
    setDropStyle({
      position: 'fixed',
      left:     rect.left,
      width:    rect.width,
      ...(above
        ? { bottom: window.innerHeight - rect.top + 4, top: 'auto' }
        : { top: rect.bottom + 4 }),
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    reposition();
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    return () => {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
    };
  }, [open, reposition]);

  // Ferme sur clic extérieur
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const target = e.target as Node;
      const portal = document.getElementById(`city-drop-${id}`);
      if (
        triggerRef.current?.contains(target) ||
        portal?.contains(target)
      ) return;
      setOpen(false);
      setQuery('');
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, id]);

  const filtered = query.trim()
    ? options.filter(o => o.toLowerCase().includes(query.toLowerCase()))
    : options;

  function handleSelect(city: string) {
    onChange(city);
    setOpen(false);
    setQuery('');
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation();
    onChange('');
    setQuery('');
  }

  function handleOpen() {
    if (disabled) return;
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 30);
  }

  const borderCls = error
    ? 'border-red-400 focus-within:ring-1 focus-within:ring-red-400'
    : open
      ? 'border-dmt-700 ring-2 ring-dmt-700/20'
      : 'border-gray-300 hover:border-dmt-400';

  const triggerCls = [
    'flex items-center gap-2 w-full border rounded-lg px-3 py-2.5 text-sm bg-white transition-all cursor-pointer select-none',
    borderCls,
    disabled ? 'opacity-50 cursor-not-allowed bg-gray-50' : '',
    className,
  ].join(' ');

  const dropdown = open ? createPortal(
    <ul
      id={`city-drop-${id}`}
      style={dropStyle}
      className="bg-white border border-gray-200 rounded-lg shadow-xl max-h-56 overflow-y-auto py-1"
    >
      {filtered.length === 0 ? (
        <li className="px-4 py-3 text-sm text-gray-400 text-center">
          Aucune ville trouvée
        </li>
      ) : filtered.map(city => (
        <li
          key={city}
          onMouseDown={e => { e.preventDefault(); handleSelect(city); }}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm cursor-pointer transition-colors
            ${city === value
              ? 'bg-dmt-800 text-white'
              : 'text-gray-700 hover:bg-dmt-50 hover:text-dmt-900'}`}
        >
          <MapPin size={12} className={city === value ? 'text-white/70' : 'text-gray-400'} />
          {city}
        </li>
      ))}
    </ul>,
    document.body,
  ) : null;

  return (
    <>
      <div ref={triggerRef} className={triggerCls} onClick={handleOpen} role="combobox" aria-expanded={open}>
        <MapPin size={15} className="text-gray-400 flex-shrink-0" />

        {open ? (
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={placeholder}
            className="flex-1 outline-none bg-transparent text-gray-800 placeholder-gray-400 min-w-0 cursor-text"
            onKeyDown={e => {
              if (e.key === 'Escape') { setOpen(false); setQuery(''); }
              if (e.key === 'Enter' && filtered.length > 0) { e.preventDefault(); handleSelect(filtered[0]); }
            }}
          />
        ) : (
          <span className={`flex-1 truncate ${value ? 'text-gray-800' : 'text-gray-400'}`}>
            {value || placeholder}
          </span>
        )}

        <div className="flex items-center gap-1 flex-shrink-0">
          {value && !open && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
            >
              <X size={13} />
            </button>
          )}
          <ChevronDown
            size={15}
            className={`text-gray-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {dropdown}
    </>
  );
}
