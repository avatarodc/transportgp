import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import type { Transporter, Order } from '../types';
import { CheckCircle, Package, MapPin, Truck, CreditCard, ArrowLeft, ArrowRight, Loader } from 'lucide-react';

interface OrderForm {
  origin:               string;
  destination:          string;
  description:          string;
  weight:               string;
  selectedTransporterId: number | null;
}

const STEPS = ['Expédition', 'Transporteur', 'Récapitulatif'] as const;

export default function CreateOrder() {
  const [searchParams] = useSearchParams();
  const { fetchTransporters, createOrder, destinationNames } = useData();
  const navigate = useNavigate();

  const preselectedId = searchParams.get('transporteur') ? Number(searchParams.get('transporteur')) : null;

  const [step,         setStep]         = useState<number>(preselectedId ? 1 : 0);
  const [transporters, setTransporters] = useState<Transporter[]>([]);
  const [loadingT,     setLoadingT]     = useState<boolean>(false);
  const [submitting,   setSubmitting]   = useState<boolean>(false);
  const [created,      setCreated]      = useState<Order | null>(null);
  const [error,        setError]        = useState<string>('');

  const [form, setForm] = useState<OrderForm>({
    origin:               searchParams.get('origine')     ?? '',
    destination:          searchParams.get('destination') ?? '',
    description:          '',
    weight:               searchParams.get('poids')       ?? '',
    selectedTransporterId: preselectedId,
  });

  const selectedTransporter = transporters.find(t => t.id === form.selectedTransporterId) ?? null;
  const totalPrice = selectedTransporter
    ? selectedTransporter.base_price + Number(form.weight || 0) * selectedTransporter.price_per_kg
    : 0;

  useEffect(() => {
    setLoadingT(true);
    fetchTransporters({ available_only: 'true' })
      .then(setTransporters)
      .catch(console.error)
      .finally(() => setLoadingT(false));
  }, []);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>): void =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleStep0Submit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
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
            <div className="flex justify-between border-t pt-2"><span className="font-semibold">Total</span><span className="text-blue-700 font-bold text-lg">{created.total_price.toLocaleString()} FCFA</span></div>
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
            <div className={`flex items-center gap-2 ${i <= step ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
                i < step ? 'bg-blue-600 border-blue-600 text-white'
                : i === step ? 'border-blue-600 text-blue-600'
                : 'border-gray-300 text-gray-400'}`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className="hidden sm:block text-sm font-medium">{s}</span>
            </div>
            {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 mx-3 ${i < step ? 'bg-blue-600' : 'bg-gray-200'}`} />}
          </div>
        ))}
      </div>

      {/* Step 0 */}
      {step === 0 && (
        <form onSubmit={handleStep0Submit} className="card p-6 space-y-5">
          <h2 className="font-semibold text-lg flex items-center gap-2"><Package size={20} className="text-blue-600" /> Détails de l'expédition</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ville de départ *</label>
              <select name="origin" required className="input-field" value={form.origin} onChange={handleChange}>
                <option value="">Sélectionner</option>
                {destinationNames.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Destination *</label>
              <select name="destination" required className="input-field" value={form.destination} onChange={handleChange}>
                <option value="">Sélectionner</option>
                {destinationNames.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <textarea name="description" required rows={3} placeholder="Ex: Matériel informatique..." className="input-field resize-none" value={form.description} onChange={handleChange} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Poids (kg) *</label>
            <input type="number" name="weight" required min="0.1" step="0.1" placeholder="Ex: 50" className="input-field" value={form.weight} onChange={handleChange} />
          </div>
          <button type="submit" className="w-full flex items-center justify-center gap-2 btn-primary py-3">Continuer <ArrowRight size={18} /></button>
        </form>
      )}

      {/* Step 1 */}
      {step === 1 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg flex items-center gap-2"><Truck size={20} className="text-blue-600" /> Choisir un transporteur</h2>
            <button onClick={() => setStep(0)} className="text-sm text-gray-500 hover:underline">Modifier</button>
          </div>
          {loadingT ? (
            <div className="flex justify-center py-12"><Loader size={32} className="animate-spin text-blue-600" /></div>
          ) : (
            <div className="space-y-3">
              {transporters.map(t => {
                const price = t.base_price + Number(form.weight) * t.price_per_kg;
                return (
                  <div key={t.id} onClick={() => handleSelectTransporter(t)}
                    className={`card p-4 cursor-pointer transition-all border-2 ${form.selectedTransporterId === t.id ? 'border-blue-600' : 'border-transparent hover:border-blue-200'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{t.logo}</span>
                        <div>
                          <p className="font-semibold">{t.name}</p>
                          <p className="text-xs text-gray-500">Délai: {t.delivery_time} · Max: {t.max_weight.toLocaleString()} kg</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-blue-700">{price.toLocaleString()} FCFA</p>
                        <p className="text-xs text-gray-400">pour {form.weight} kg</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && selectedTransporter && (
        <div className="card p-6">
          <h2 className="font-semibold text-lg flex items-center gap-2 mb-5"><CreditCard size={20} className="text-blue-600" /> Récapitulatif</h2>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">{error}</div>}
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
            <div className="flex justify-between py-3 bg-blue-50 rounded-lg px-3">
              <span className="font-bold text-gray-800">Total</span>
              <span className="text-xl font-bold text-blue-700">{totalPrice.toLocaleString()} FCFA</span>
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
