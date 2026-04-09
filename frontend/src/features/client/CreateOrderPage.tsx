import { useState, useEffect, useMemo, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useData } from '../../shared/contexts/DataContext';
import type { Transporter, Order } from '../../shared/types';
import { CheckCircle, Package, MapPin, Truck, CreditCard, ArrowLeft, ArrowRight, Loader } from 'lucide-react';
import { CitySelect } from '../../shared/components/ui/CitySelect';

interface OrderForm {
  origin:                string;
  destination:           string;
  description:           string;
  weight:                string;
  selectedTransporterId: number | null;
}

const STEPS = ['Expédition', 'Transporteur', 'Récapitulatif'] as const;

export default function CreateOrder() {
  const [searchParams] = useSearchParams();
  const { fetchTransporters, createOrder } = useData();
  const navigate = useNavigate();

  const preselectedId = searchParams.get('transporteur') ? Number(searchParams.get('transporteur')) : null;

  const [step,       setStep]       = useState<number>(preselectedId ? 1 : 0);
  const [allTransporters, setAllTransporters] = useState<Transporter[]>([]);
  const [loadingT,   setLoadingT]   = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [created,    setCreated]    = useState<Order | null>(null);
  const [error,      setError]      = useState<string>('');
  const [step0Errors, setStep0Errors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<OrderForm>({
    origin:                searchParams.get('origine')     ?? '',
    destination:           searchParams.get('destination') ?? '',
    description:           '',
    weight:                searchParams.get('poids')       ?? '',
    selectedTransporterId: preselectedId,
  });

  // Charger TOUS les transporteurs disponibles au démarrage
  useEffect(() => {
    fetchTransporters({ available_only: 'true' })
      .then(setAllTransporters)
      .catch(console.error)
      .finally(() => setLoadingT(false));
  }, []);

  // Villes d'origine = toutes les villes desservies par au moins un transporteur
  const originOptions = useMemo(() => {
    const cities = new Set<string>();
    allTransporters.forEach(t => t.destinations.forEach(d => cities.add(d)));
    return Array.from(cities).sort();
  }, [allTransporters]);

  // Destinations disponibles = villes accessibles depuis l'origine choisie
  const destinationOptions = useMemo(() => {
    if (!form.origin) return [];
    const cities = new Set<string>();
    allTransporters
      .filter(t => t.destinations.includes(form.origin))
      .forEach(t => t.destinations.forEach(d => { if (d !== form.origin) cities.add(d); }));
    return Array.from(cities).sort();
  }, [allTransporters, form.origin]);

  const requestedWeight = Number(form.weight) || 0;

  const routeTransporters = useMemo(() => {
    if (!form.origin || !form.destination) return allTransporters;
    return allTransporters.filter(t =>
      t.destinations.includes(form.origin) && t.destinations.includes(form.destination)
    );
  }, [allTransporters, form.origin, form.destination]);

  const eligibleTransporters = useMemo(() =>
    routeTransporters.filter(t => !requestedWeight || t.max_weight >= requestedWeight),
    [routeTransporters, requestedWeight],
  );

  const overCapacityTransporters = useMemo(() =>
    routeTransporters.filter(t => requestedWeight > 0 && t.max_weight < requestedWeight),
    [routeTransporters, requestedWeight],
  );

  const selectedTransporter = eligibleTransporters.find(t => t.id === form.selectedTransporterId) ?? null;
  const totalPrice = selectedTransporter
    ? selectedTransporter.base_price + Number(form.weight || 0) * selectedTransporter.price_per_kg
    : 0;

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>): void => {
    const { name, value } = e.target;
    if (name === 'origin') {
      setForm(prev => ({ ...prev, origin: value, destination: '', selectedTransporterId: null }));
    } else {
      setForm(prev => ({ ...prev, [name]: value }));
    }
    if (step0Errors[name]) setStep0Errors(prev => ({ ...prev, [name]: '' }));
  };

  const handleStep0Submit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.origin)                          errs.origin      = 'Ville de départ requise.';
    if (!form.destination)                     errs.destination = 'Destination requise.';
    if (!form.description.trim())              errs.description = 'Description du colis requise.';
    if (!form.weight)                          errs.weight = 'Poids requis.';
    else if (Number(form.weight) <= 0)         errs.weight = 'Le poids doit être supérieur à 0.';
    else if (Number(form.weight) > 50000)      errs.weight = 'Le poids ne peut pas dépasser 50 000 kg.';
    else if (form.origin && form.destination) {
      const maxAvailable = Math.max(0, ...routeTransporters.map(t => t.max_weight));
      if (maxAvailable > 0 && Number(form.weight) > maxAvailable) {
        errs.weight = `Aucun transporteur ne peut transporter ${form.weight} kg sur ce trajet. Capacité maximale disponible : ${maxAvailable.toLocaleString()} kg.`;
      }
    }
    if (Object.keys(errs).length > 0) { setStep0Errors(errs); return; }
    setStep0Errors({});
    setStep(1);
  };

  const handleSelectTransporter = (t: Transporter): void => {
    setForm(prev => ({ ...prev, selectedTransporterId: t.id }));
    setStep(2);
  };

  const handleSubmit = async (): Promise<void> => {
    if (!form.selectedTransporterId) return;
    setSubmitting(true);
    setError('');
    try {
      const order = await createOrder({
        transporter_id: form.selectedTransporterId,
        origin:         form.origin,
        destination:    form.destination,
        description:    form.description,
        weight:         Number(form.weight),
      });
      setCreated(order);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (created && selectedTransporter) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="card p-10">
          <CheckCircle size={60} className="text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Commande créée !</h2>
          <p className="text-gray-500 mb-6">Référence : <strong>{created.id}</strong></p>
          <div className="bg-gray-50 rounded-lg p-4 text-sm text-left mb-6 space-y-2">
            <div className="flex justify-between"><span className="text-gray-500">Transporteur</span><span className="font-medium">{selectedTransporter.name}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Trajet</span><span className="font-medium">{created.origin} → {created.destination}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Poids</span><span className="font-medium">{created.weight} kg</span></div>
            <div className="flex justify-between border-t pt-2"><span className="font-semibold">Total</span><span className="text-dmt-800 font-bold text-lg">{created.total_price.toLocaleString()} FCFA</span></div>
          </div>
          <div className="flex flex-col gap-3">
            <button onClick={() => navigate(`/suivi/${created.id}`)} className="btn-primary py-3">Suivre ma commande</button>
            <button onClick={() => navigate('/rendez-vous/nouveau', { state: { orderId: created.id } })} className="btn-secondary py-3">Prendre un rendez-vous</button>
            <button onClick={() => navigate('/commandes')} className="text-sm text-gray-500 hover:underline">Voir mes commandes</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft size={16} /> Retour
      </button>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Nouvelle commande</h1>

      {/* Stepper */}
      <div className="flex items-center mb-8">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center flex-1">
            <div className={`flex items-center gap-2 ${i <= step ? 'text-dmt-700' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
                i < step ? 'bg-dmt-800 border-dmt-800 text-white'
                : i === step ? 'border-dmt-800 text-dmt-700'
                : 'border-gray-300 text-gray-400'}`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className="hidden sm:block text-sm font-medium">{s}</span>
            </div>
            {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 mx-3 ${i < step ? 'bg-dmt-800' : 'bg-gray-200'}`} />}
          </div>
        ))}
      </div>

      {/* Step 0 — Détails de l'expédition */}
      {step === 0 && (
        loadingT ? (
          <div className="flex justify-center py-16"><Loader size={36} className="animate-spin text-dmt-700" /></div>
        ) : (
          <form onSubmit={handleStep0Submit} className="card p-6 space-y-5" noValidate>
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <Package size={20} className="text-dmt-700" /> Détails de l'expédition
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ville de départ *</label>
                <CitySelect
                  value={form.origin}
                  onChange={v => {
                    setForm(prev => ({ ...prev, origin: v, destination: '', selectedTransporterId: null }));
                    if (step0Errors.origin) setStep0Errors(prev => ({ ...prev, origin: '' }));
                  }}
                  options={originOptions}
                  placeholder="Sélectionner"
                  error={!!step0Errors.origin}
                />
                {step0Errors.origin && <p className="text-red-500 text-xs mt-1">{step0Errors.origin}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Destination *</label>
                <CitySelect
                  value={form.destination}
                  onChange={v => {
                    setForm(prev => ({ ...prev, destination: v, selectedTransporterId: null }));
                    if (step0Errors.destination) setStep0Errors(prev => ({ ...prev, destination: '' }));
                  }}
                  options={destinationOptions}
                  placeholder={form.origin ? 'Sélectionner' : '— Choisir d\'abord le départ —'}
                  disabled={!form.origin}
                  error={!!step0Errors.destination}
                />
                {step0Errors.destination && <p className="text-red-500 text-xs mt-1">{step0Errors.destination}</p>}
                {form.origin && destinationOptions.length === 0 && (
                  <p className="text-orange-500 text-xs mt-1">Aucune destination disponible depuis {form.origin}.</p>
                )}
                {form.origin && form.destination && (
                  <p className="text-green-600 text-xs mt-1">
                    {eligibleTransporters.length} transporteur{eligibleTransporters.length > 1 ? 's' : ''} disponible{eligibleTransporters.length > 1 ? 's' : ''} pour ce trajet
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
              <textarea name="description" rows={3} placeholder="Ex: Matériel informatique, vêtements..."
                className={step0Errors.description ? 'input-field resize-none border-red-400' : 'input-field resize-none'}
                value={form.description} onChange={handleChange} />
              {step0Errors.description && <p className="text-red-500 text-xs mt-1">{step0Errors.description}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Poids (kg) *</label>
              <input type="number" name="weight" min="0.1" step="0.1" placeholder="Ex: 50"
                className={step0Errors.weight ? 'input-field border-red-400' : 'input-field'}
                value={form.weight} onChange={handleChange} />
              {step0Errors.weight && <p className="text-red-500 text-xs mt-1">{step0Errors.weight}</p>}
            </div>

            <button type="submit" className="w-full flex items-center justify-center gap-2 btn-primary py-3">
              Continuer <ArrowRight size={18} />
            </button>
          </form>
        )
      )}

      {/* Step 1 — Choisir un transporteur */}
      {step === 1 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <Truck size={20} className="text-dmt-700" /> Choisir un transporteur
            </h2>
            <button onClick={() => setStep(0)} className="text-sm text-gray-500 hover:underline">Modifier</button>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            Trajet : <strong>{form.origin} → {form.destination}</strong> · {eligibleTransporters.length} transporteur{eligibleTransporters.length > 1 ? 's' : ''} disponible{eligibleTransporters.length > 1 ? 's' : ''}
          </p>

          {eligibleTransporters.length === 0 ? (
            <div className="card p-8 text-center text-gray-500">
              <Truck size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium">Aucun transporteur disponible pour ce trajet.</p>
              {overCapacityTransporters.length > 0 && (
                <p className="text-sm text-orange-600 mt-2">
                  {overCapacityTransporters.length} transporteur(s) exclu(s) car le poids ({form.weight} kg) dépasse leur capacité maximale.
                </p>
              )}
              <button onClick={() => setStep(0)} className="btn-secondary mt-4 text-sm">Modifier le trajet / le poids</button>
            </div>
          ) : (
            <div className="space-y-3">
              {eligibleTransporters.map(t => {
                const price = t.base_price + Number(form.weight) * t.price_per_kg;
                const pct   = Math.min(100, Math.round((requestedWeight / t.max_weight) * 100));
                const barColor = pct >= 75 ? 'bg-orange-400' : 'bg-green-500';
                return (
                  <div key={t.id} onClick={() => handleSelectTransporter(t)}
                    className={`card p-4 cursor-pointer transition-all border-2 ${form.selectedTransporterId === t.id ? 'border-dmt-800' : 'border-transparent hover:border-dmt-200'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{t.logo}</span>
                        <div>
                          <p className="font-semibold">{t.name}</p>
                          <p className="text-xs text-gray-500">Délai : {t.delivery_time}</p>
                          <div className="mt-1 w-40">
                            <div className="flex justify-between text-xs text-gray-400 mb-0.5">
                              <span>{form.weight} kg</span>
                              <span>max {t.max_weight.toLocaleString()} kg</span>
                            </div>
                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-dmt-800">{price.toLocaleString()} FCFA</p>
                        <p className="text-xs text-gray-400">pour {form.weight} kg</p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {overCapacityTransporters.length > 0 && (
                <details className="text-xs text-gray-400 mt-1">
                  <summary className="cursor-pointer hover:text-gray-600">
                    {overCapacityTransporters.length} transporteur(s) non affiché(s) — capacité insuffisante
                  </summary>
                  <ul className="mt-1 space-y-0.5 pl-3">
                    {overCapacityTransporters.map(t => (
                      <li key={t.id}>{t.logo} {t.name} — max {t.max_weight.toLocaleString()} kg</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 2 — Récapitulatif */}
      {step === 2 && selectedTransporter && (
        <div className="card p-6">
          <h2 className="font-semibold text-lg flex items-center gap-2 mb-5">
            <CreditCard size={20} className="text-dmt-700" /> Récapitulatif
          </h2>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm whitespace-pre-line">
              {error}
            </div>
          )}
          <div className="space-y-3 text-sm">
            {([
              ['Départ', form.origin, <MapPin size={14} />],
              ['Destination', form.destination, <MapPin size={14} />],
              ['Description', form.description, null],
              ['Poids', `${form.weight} kg`, null],
              ['Transporteur', selectedTransporter.name, null],
              ['Délai estimé', selectedTransporter.delivery_time, null],
            ] as [string, string, React.ReactNode][]).map(([label, value, icon]) => (
              <div key={label} className="flex justify-between py-2 border-b">
                <span className="text-gray-500 flex items-center gap-1">{icon}{label}</span>
                <strong className="text-right max-w-xs">{value}</strong>
              </div>
            ))}
            <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Prix de base</span><span>{selectedTransporter.base_price.toLocaleString()} FCFA</span></div>
            <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Frais poids</span><span>{(Number(form.weight) * selectedTransporter.price_per_kg).toLocaleString()} FCFA</span></div>
            <div className="flex justify-between py-3 bg-dmt-50 rounded-lg px-3">
              <span className="font-bold text-gray-800">Total</span>
              <span className="text-xl font-bold text-dmt-800">{totalPrice.toLocaleString()} FCFA</span>
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(1)} className="btn-secondary flex-1 py-3">Modifier</button>
            <button onClick={() => void handleSubmit()} disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-60">
              {submitting ? <><Loader size={16} className="animate-spin" /> Traitement...</> : 'Confirmer'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
