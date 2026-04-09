import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../../shared/contexts/DataContext';
import type { Transporter, TransporterFilters } from '../../shared/types';
import {
  Star, Truck, MapPin, Clock, Package, Phone, Filter,
  ChevronDown, ChevronUp, ArrowRight, Search, Loader,
} from 'lucide-react';
import { CitySelect } from '../../shared/components/ui/CitySelect';

interface SearchState {
  origin:        string;
  destination:   string;
  weight:        string;
  maxPrice:      string;
  availableOnly: boolean;
  sortBy:        NonNullable<TransporterFilters['sort_by']> | 'rating';
}

// ----- StarRating -----
function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={14} className={i <= Math.round(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 fill-gray-200'} />
      ))}
      <span className="text-sm font-medium text-gray-700 ml-1">{rating}</span>
    </div>
  );
}

// ----- CapacityBar -----
function CapacityBar({ weight, maxWeight }: { weight: number; maxWeight: number }) {
  const pct     = Math.min(100, Math.round((weight / maxWeight) * 100));
  const barColor = pct >= 100 ? 'bg-red-500' : pct >= 75 ? 'bg-orange-400' : 'bg-green-500';
  return (
    <div className="mt-1">
      <div className="flex justify-between text-xs text-gray-500 mb-0.5">
        <span>{weight} kg demandés</span>
        <span>Max {maxWeight.toLocaleString()} kg</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ----- TransporterCard -----
interface TransporterCardProps {
  transporter:    Transporter;
  onSelect:       (t: Transporter) => void;
  requestedWeight?: number | null;
}

function TransporterCard({ transporter: t, onSelect, requestedWeight }: TransporterCardProps) {
  const [expanded, setExpanded] = useState<boolean>(false);
  const overCapacity = requestedWeight != null && requestedWeight > t.max_weight;
  const disabled     = !t.available || overCapacity;

  return (
    <div className={`card p-6 ${disabled ? 'opacity-60' : ''}`}>
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="w-14 h-14 bg-dmt-50 rounded-xl flex items-center justify-center text-3xl flex-shrink-0">{t.logo}</div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold text-gray-900">{t.name}</h3>
              {overCapacity ? (
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-600 font-semibold">
                  Capacité dépassée
                </span>
              ) : (
                <span className={`text-xs px-2 py-0.5 rounded-full ${t.available ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                  {t.available ? 'Disponible' : 'Indisponible'}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-0.5">{t.description}</p>
            <div className="mt-1.5">
              <StarRating rating={t.rating} />
              <span className="text-xs text-gray-400 ml-1">({t.review_count} avis)</span>
            </div>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xs text-gray-500">À partir de</p>
          <p className="text-2xl font-bold text-dmt-800">{t.base_price.toLocaleString()} <span className="text-sm font-normal">FCFA</span></p>
          <p className="text-xs text-gray-500">{t.price_per_kg} FCFA/kg</p>
          <button
            onClick={() => onSelect(t)}
            disabled={disabled}
            title={overCapacity ? `Ce transporteur ne peut pas dépasser ${t.max_weight} kg` : ''}
            className="mt-3 flex items-center gap-1 bg-dmt-800 hover:bg-dmt-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors"
          >
            Commander <ArrowRight size={14} />
          </button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
        <span className="flex items-center gap-1.5"><Clock size={14} className="text-dmt-500" /> Délai : <strong>{t.delivery_time}</strong></span>
        <span className="flex items-center gap-1.5"><Package size={14} className="text-dmt-500" /> Max : <strong>{t.max_weight.toLocaleString()} kg</strong></span>
        <span className="flex items-center gap-1.5"><Phone size={14} className="text-dmt-500" /> {t.phone}</span>
      </div>
      {requestedWeight != null && requestedWeight > 0 && (
        <CapacityBar weight={requestedWeight} maxWeight={t.max_weight} />
      )}
      <div className="mt-3">
        <button onClick={() => setExpanded(!expanded)} className="text-xs text-dmt-700 hover:underline flex items-center gap-1">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {expanded ? 'Masquer' : 'Voir'} les destinations ({t.destinations.filter(Boolean).length})
        </button>
        {expanded && (
          <div className="mt-2 flex flex-wrap gap-2">
            {t.destinations.filter(Boolean).map(d => (
              <span key={d} className="flex items-center gap-1 text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                <MapPin size={10} /> {d}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ----- Page -----
export default function Transporters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { fetchTransporters, destinationNames } = useData();

  const [transporters, setTransporters] = useState<Transporter[]>([]);
  const [loading,      setLoading]      = useState<boolean>(true);
  const [error,        setError]        = useState<string>('');
  const [showFilters,  setShowFilters]  = useState<boolean>(false);

  const [filters, setFilters] = useState<SearchState>({
    origin:        searchParams.get('origine')     ?? '',
    destination:   searchParams.get('destination') ?? '',
    weight:        searchParams.get('poids')       ?? '',
    maxPrice:      '',
    availableOnly: true,
    sortBy:        'rating',
  });

  const loadTransporters = async (f: SearchState = filters): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const params: TransporterFilters = {};
      if (f.destination)   params.destination   = f.destination;
      if (f.maxPrice)      params.max_price      = f.maxPrice;
      if (f.availableOnly) params.available_only = 'true';
      if (f.sortBy)        params.sort_by        = f.sortBy as TransporterFilters['sort_by'];
      setTransporters(await fetchTransporters(params));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadTransporters(); }, []);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>): void => {
    const target = e.target as HTMLInputElement;
    setFilters(prev => ({
      ...prev,
      [target.name]: target.type === 'checkbox' ? target.checked : target.value,
    }));
  };

  const handleSearch = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const params: Record<string, string> = {};
    if (filters.origin)      params['origine']     = filters.origin;
    if (filters.destination) params['destination'] = filters.destination;
    if (filters.weight)      params['poids']       = filters.weight;
    setSearchParams(params);
    void loadTransporters(filters);
  };

  const estimatePrice = (t: Transporter): number | null => {
    if (!filters.weight) return null;
    return t.base_price + Number(filters.weight) * t.price_per_kg;
  };

  const handleSelect = (t: Transporter): void => {
    if (!user) { navigate('/connexion', { state: { from: { pathname: '/commandes/nouvelle' } } }); return; }
    const params = new URLSearchParams();
    params.set('transporteur', String(t.id));
    if (filters.origin)      params.set('origine',      filters.origin);
    if (filters.destination) params.set('destination',  filters.destination);
    if (filters.weight)      params.set('poids',        filters.weight);
    navigate(`/commandes/nouvelle?${params.toString()}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Transporteurs disponibles</h1>
        <p className="text-gray-500 mt-1">{transporters.length} transporteur(s) trouvé(s)</p>
      </div>

      <form onSubmit={handleSearch} className="card p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <CitySelect
            value={filters.origin}
            onChange={v => setFilters(prev => ({ ...prev, origin: v }))}
            options={destinationNames}
            placeholder="Départ (tous)"
          />
          <CitySelect
            value={filters.destination}
            onChange={v => setFilters(prev => ({ ...prev, destination: v }))}
            options={destinationNames}
            placeholder="Destination (tous)"
          />
          <div className="relative">
            <Package size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="number" name="weight" min="0.1" placeholder="Poids (kg)" className="input-field pl-8 text-sm" value={filters.weight} onChange={handleFilterChange} />
          </div>
          <button type="submit" className="flex items-center justify-center gap-2 bg-dmt-800 hover:bg-dmt-900 text-white font-medium py-2 px-4 rounded-lg text-sm transition-colors">
            <Search size={15} /> Rechercher
          </button>
        </div>
        <button type="button" onClick={() => setShowFilters(!showFilters)} className="mt-3 text-xs text-dmt-700 hover:underline flex items-center gap-1">
          <Filter size={13} /> {showFilters ? 'Masquer' : 'Afficher'} les filtres avancés
        </button>
        {showFilters && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-gray-100">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Prix max (FCFA)</label>
              <input type="number" name="maxPrice" placeholder="Ex: 10000" className="input-field text-sm" value={filters.maxPrice} onChange={handleFilterChange} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Trier par</label>
              <select name="sortBy" className="input-field text-sm" value={filters.sortBy} onChange={handleFilterChange}>
                <option value="rating">Meilleures notes</option>
                <option value="price_asc">Prix croissant</option>
                <option value="price_desc">Prix décroissant</option>
                <option value="delivery">Délai de livraison</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" name="availableOnly" checked={filters.availableOnly} onChange={handleFilterChange} className="rounded border-gray-300 text-dmt-700" />
                Disponibles uniquement
              </label>
            </div>
          </div>
        )}
      </form>

      {filters.weight && transporters.length > 0 && (
        <div className="bg-dmt-50 border border-dmt-200 rounded-lg p-3 mb-4 text-sm text-dmt-800">
          Prix estimés pour <strong>{filters.weight} kg</strong> :
          {transporters.slice(0, 3).map(t => {
            const price = estimatePrice(t);
            return price !== null
              ? <span key={t.id} className="ml-2 font-medium">{t.name}: {price.toLocaleString()} FCFA</span>
              : null;
          })}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Loader size={36} className="animate-spin text-dmt-700" /></div>
      ) : error ? (
        <div className="card text-center py-12 text-red-500">
          <p className="font-medium">Erreur : {error}</p>
          <button onClick={() => void loadTransporters()} className="btn-primary mt-4">Réessayer</button>
        </div>
      ) : transporters.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <Truck size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">Aucun transporteur trouvé</p>
        </div>
      ) : (
        <div className="space-y-4">
          {transporters.map(t => (
            <TransporterCard
              key={t.id}
              transporter={t}
              onSelect={handleSelect}
              requestedWeight={filters.weight ? Number(filters.weight) : null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
