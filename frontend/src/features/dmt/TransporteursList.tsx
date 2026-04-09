import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, X, Check, Truck, MapPin, Clock, Package } from 'lucide-react';
import { api } from '../../shared/services';
import { PageHeader }     from '../../shared/components/ui/PageHeader';
import { LoadingSpinner } from '../../shared/components/ui/LoadingSpinner';
import { ErrorAlert }     from '../../shared/components/ui/ErrorAlert';
import { ConfirmModal }   from '../../shared/components/ui/ConfirmModal';
import type { AdminTransporter } from '../../shared/types';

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

function buildPayload(form: FormData) {
  return {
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
  };
}

export default function TransporteursList() {
  const qc = useQueryClient();
  const [editing,        setEditing]        = useState<number | 'new' | null>(null);
  const [form,           setForm]           = useState<FormData>(EMPTY);
  const [deleteTarget,   setDeleteTarget]   = useState<AdminTransporter | null>(null);

  const { data: transporters = [], isLoading, error } = useQuery<AdminTransporter[]>({
    queryKey: ['admin-transporters'],
    queryFn:  () => api.admin.getTransporters(),
  });

  const createMut = useMutation({
    mutationFn: (payload: object) => api.admin.createTransporter(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-transporters'] });
      qc.invalidateQueries({ queryKey: ['transporters'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
      toast.success('Transporteur créé');
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: object }) =>
      api.admin.updateTransporter(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-transporters'] });
      qc.invalidateQueries({ queryKey: ['transporters'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
      toast.success('Transporteur mis à jour');
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => api.admin.deleteTransporter(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-transporters'] });
      qc.invalidateQueries({ queryKey: ['transporters'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
      toast.success('Transporteur supprimé');
    },
    onError: (e: Error) => toast.error(e.message),
  });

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

  const save = () => {
    const payload = buildPayload(form);
    if (editing === 'new') createMut.mutate(payload);
    else if (typeof editing === 'number') updateMut.mutate({ id: editing, payload });
  };

  const saving = createMut.isPending || updateMut.isPending;

  const F = ({ k, label, type = 'text' }: { k: keyof FormData; label: string; type?: string }) => (
    <div>
      <label className="block text-xs text-gray-500 mb-1">{label}</label>
      {k === 'available' ? (
        <label className="flex items-center gap-2 cursor-pointer mt-2">
          <input type="checkbox" checked={form.available}
            onChange={e => setForm(p => ({ ...p, available: e.target.checked }))}
            className="rounded border-gray-300 text-dmt-700" />
          <span className="text-sm text-gray-700">Disponible</span>
        </label>
      ) : (
        <input type={type} value={form[k] as string}
          onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))}
          className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-dmt-700"
        />
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transporteurs"
        breadcrumb={['DMT', 'Transporteurs']}
        actions={
          <button
            onClick={() => { setForm(EMPTY); setEditing('new'); }}
            className="flex items-center gap-2 bg-dmt-800 hover:bg-dmt-900 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={15} /> Ajouter un transporteur
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-dmt-800 text-white rounded-xl p-4">
          <p className="text-2xl font-bold">{transporters.length}</p>
          <p className="text-sm opacity-80 mt-0.5">Total</p>
        </div>
        <div className="bg-green-600 text-white rounded-xl p-4">
          <p className="text-2xl font-bold">{transporters.filter(t => t.available).length}</p>
          <p className="text-sm opacity-80 mt-0.5">Disponibles</p>
        </div>
        <div className="bg-gray-500 text-white rounded-xl p-4">
          <p className="text-2xl font-bold">{transporters.filter(t => !t.available).length}</p>
          <p className="text-sm opacity-80 mt-0.5">Indisponibles</p>
        </div>
      </div>

      {error && <ErrorAlert message={(error as Error).message} />}

      {/* Formulaire inline */}
      {editing !== null && (
        <div className="bg-white rounded-xl shadow-sm p-6 border-2 border-dmt-200">
          <h2 className="font-semibold text-gray-900 mb-4">
            {editing === 'new' ? '➕ Nouveau transporteur' : '✏️ Modifier le transporteur'}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <F k="name"         label="Nom *" />
            <F k="logo"         label="Logo (emoji)" />
            <F k="deliveryTime" label="Délai de livraison" />
            <F k="pricePerKg"   label="Prix/kg (FCFA)" type="number" />
            <F k="basePrice"    label="Prix de base (FCFA)" type="number" />
            <F k="maxWeight"    label="Capacité max (kg)" type="number" />
            <F k="phone"        label="Téléphone" />
            <F k="email"        label="Email" type="email" />
            <F k="available"    label="Disponibilité" />
            <div className="col-span-2 md:col-span-3"><F k="description"  label="Description" /></div>
            <div className="col-span-2 md:col-span-3"><F k="vehicleTypes" label="Types de véhicules (séparés par virgule)" /></div>
            <div className="col-span-2 md:col-span-3"><F k="destinations" label="Villes desservies (séparées par virgule)" /></div>
          </div>
          <div className="flex gap-3 mt-5">
            <button onClick={save} disabled={saving || !form.name}
              className="flex items-center gap-2 bg-dmt-800 hover:bg-dmt-900 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
              <Check size={15} /> {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
            <button onClick={() => setEditing(null)}
              className="flex items-center gap-2 border border-gray-200 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50 transition-colors">
              <X size={15} /> Annuler
            </button>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        title="Supprimer le transporteur"
        message={`Voulez-vous vraiment supprimer ${deleteTarget?.name} ? Cette action est irréversible.`}
        danger
        confirmLabel="Supprimer"
        onConfirm={() => { if (deleteTarget) { deleteMut.mutate(deleteTarget.id); } setDeleteTarget(null); }}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Liste */}
      {isLoading ? <LoadingSpinner /> : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1e3a6e] text-white">
                {['Transporteur', 'Tarifs', 'Délai / Capacité', 'Destinations', 'Dispo', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {transporters.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                    <Truck size={32} className="mx-auto mb-2 opacity-30" />
                    Aucun transporteur enregistré
                  </td>
                </tr>
              ) : transporters.map(t => (
                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{t.logo}</span>
                      <div>
                        <p className="font-semibold text-gray-900">{t.name}</p>
                        <p className="text-xs text-gray-400">{t.vehicleTypes.join(' · ')}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    <p className="font-medium">{t.basePrice.toLocaleString()} FCFA</p>
                    <p className="text-xs text-gray-400">{t.pricePerKg} FCFA/kg</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    <p className="flex items-center gap-1 text-xs"><Clock size={11} /> {t.deliveryTime}</p>
                    <p className="flex items-center gap-1 text-xs mt-0.5"><Package size={11} /> {t.maxWeight.toLocaleString()} kg max</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1 max-w-[180px]">
                      {t.destinations.slice(0, 3).map(d => (
                        <span key={d.destination} className="flex items-center gap-0.5 text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                          <MapPin size={9} /> {d.destination}
                        </span>
                      ))}
                      {t.destinations.length > 3 && (
                        <span className="text-xs text-gray-400">+{t.destinations.length - 3}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {t.available ? 'Disponible' : 'Indisponible'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(t)}
                        className="p-1.5 text-gray-400 hover:text-dmt-700 transition-colors" title="Modifier">
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(t)}
                        disabled={deleteMut.isPending}
                        className="p-1.5 text-gray-400 hover:text-red-600 disabled:opacity-30 transition-colors" title="Supprimer">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
