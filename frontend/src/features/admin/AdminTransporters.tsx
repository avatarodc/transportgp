import { useEffect, useState, useCallback } from 'react';
import { api } from '../../shared/services';
import type { AdminTransporter } from '../../shared/types';
import { Loader, Plus, Pencil, Trash2, X, Check } from 'lucide-react';

type FormData = {
  name: string; logo: string; description: string;
  pricePerKg: string; basePrice: string; deliveryTime: string;
  phone: string; email: string; maxWeight: string;
  vehicleTypes: string; destinations: string; available: boolean;
};

const EMPTY: FormData = {
  name: '', logo: '🚚', description: '', pricePerKg: '100', basePrice: '2000',
  deliveryTime: '48h', phone: '', email: '', maxWeight: '5000',
  vehicleTypes: '', destinations: '', available: true,
};

export default function AdminTransporters() {
  const [transporters, setTransporters] = useState<AdminTransporter[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');
  const [editing,      setEditing]      = useState<number | 'new' | null>(null);
  const [form,         setForm]         = useState<FormData>(EMPTY);
  const [saving,       setSaving]       = useState(false);

  const load = useCallback(() => {
    setLoading(true); setError('');
    api.admin.getTransporters()
      .then(setTransporters)
      .catch((e: unknown) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(EMPTY); setEditing('new'); };

  const openEdit = (t: AdminTransporter) => {
    setForm({
      name: t.name, logo: t.logo, description: t.description ?? '',
      pricePerKg: String(t.pricePerKg), basePrice: String(t.basePrice),
      deliveryTime: t.deliveryTime, phone: t.phone ?? '', email: t.email ?? '',
      maxWeight: String(t.maxWeight),
      vehicleTypes: t.vehicleTypes.join(', '),
      destinations: t.destinations.map(d => d.destination).join(', '),
      available: t.available,
    });
    setEditing(t.id);
  };

  const buildPayload = () => ({
    name:         form.name,
    logo:         form.logo || '🚚',
    description:  form.description || undefined,
    pricePerKg:   parseInt(form.pricePerKg),
    basePrice:    parseInt(form.basePrice),
    deliveryTime: form.deliveryTime,
    phone:        form.phone || undefined,
    email:        form.email || undefined,
    maxWeight:    parseInt(form.maxWeight),
    vehicleTypes: form.vehicleTypes.split(',').map(s => s.trim()).filter(Boolean),
    destinations: form.destinations.split(',').map(s => s.trim()).filter(Boolean),
    available:    form.available,
  });

  const save = async () => {
    setSaving(true);
    try {
      if (editing === 'new') {
        await api.admin.createTransporter(buildPayload());
      } else if (typeof editing === 'number') {
        await api.admin.updateTransporter(editing, buildPayload());
      }
      setEditing(null);
      load();
    } catch (e: unknown) { alert((e as Error).message); }
    finally { setSaving(false); }
  };

  const remove = async (id: number, name: string) => {
    if (!confirm(`Supprimer ${name} ?`)) return;
    try {
      await api.admin.deleteTransporter(id);
      setTransporters(prev => prev.filter(t => t.id !== id));
    } catch (e: unknown) { alert((e as Error).message); }
  };

  const field = (key: keyof FormData, label: string, type = 'text') => (
    <div>
      <label className="block text-xs text-gray-500 mb-1">{label}</label>
      {key === 'available' ? (
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.available}
            onChange={e => setForm(p => ({ ...p, available: e.target.checked }))}
            className="rounded" />
          <span className="text-sm text-gray-700">Disponible</span>
        </label>
      ) : (
        <input
          type={type} value={form[key] as string}
          onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
          className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-dmt-700"
        />
      )}
    </div>
  );

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transporteurs</h1>
          <p className="text-gray-500 mt-1">{transporters.length} transporteur(s)</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 bg-dmt-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-dmt-800 transition-colors">
          <Plus size={16} /> Ajouter
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader size={36} className="animate-spin text-dmt-700" /></div>
      ) : error ? (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl">{error}</div>
      ) : (
        <div className="space-y-4">
          {/* Formulaire inline */}
          {editing !== null && (
            <div className="bg-white rounded-xl shadow-sm p-6 border-2 border-dmt-200">
              <h2 className="font-semibold text-gray-900 mb-4">{editing === 'new' ? 'Nouveau transporteur' : 'Modifier le transporteur'}</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {field('name',         'Nom *')}
                {field('logo',         'Logo (emoji)')}
                {field('deliveryTime', 'Délai livraison')}
                {field('pricePerKg',   'Prix/kg (FCFA)', 'number')}
                {field('basePrice',    'Prix de base (FCFA)', 'number')}
                {field('maxWeight',    'Poids max (kg)', 'number')}
                {field('phone',        'Téléphone')}
                {field('email',        'Email', 'email')}
                <div className="col-span-2 md:col-span-3">{field('description', 'Description')}</div>
                <div className="col-span-2 md:col-span-3">{field('vehicleTypes', 'Types de véhicules (séparés par virgule)')}</div>
                <div className="col-span-2 md:col-span-3">{field('destinations', 'Destinations (séparées par virgule)')}</div>
                <div>{field('available', 'Disponibilité')}</div>
              </div>
              <div className="flex gap-3 mt-5">
                <button onClick={save} disabled={saving || !form.name}
                  className="flex items-center gap-2 bg-dmt-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-dmt-800 disabled:opacity-50 transition-colors">
                  <Check size={15} /> {saving ? 'Enregistrement…' : 'Enregistrer'}
                </button>
                <button onClick={() => setEditing(null)}
                  className="flex items-center gap-2 border border-gray-200 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50 transition-colors">
                  <X size={15} /> Annuler
                </button>
              </div>
            </div>
          )}

          {/* Liste */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Transporteur</th>
                  <th className="px-4 py-3 text-left">Tarif</th>
                  <th className="px-4 py-3 text-left">Délai</th>
                  <th className="px-4 py-3 text-left">Destinations</th>
                  <th className="px-4 py-3 text-left">Dispo</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transporters.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{t.logo}</span>
                        <div>
                          <p className="font-medium text-gray-900">{t.name}</p>
                          <p className="text-xs text-gray-400">{t.vehicleTypes.join(', ')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{t.pricePerKg} FCFA/kg</td>
                    <td className="px-4 py-3 text-gray-700">{t.deliveryTime}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{t.destinations.map(d => d.destination).join(', ')}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {t.available ? 'Oui' : 'Non'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(t)} className="p-1.5 text-gray-400 hover:text-dmt-700 transition-colors">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(t.id, t.name)} className="p-1.5 text-gray-400 hover:text-red-600 transition-colors">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
