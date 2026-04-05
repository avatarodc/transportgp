import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { APPOINTMENT_STATUS_LABELS, APPOINTMENT_STATUS_COLORS } from '../data/mockData';
import type { Appointment, Order, AppointmentType, CreateAppointmentPayload } from '../types';
import { Calendar, Clock, MapPin, CheckCircle, Plus, Package, Loader } from 'lucide-react';

interface AppointmentFormData {
  orderId:  string;
  type:     AppointmentType;
  date:     string;
  time:     string;
  address:  string;
  note:     string;
}

interface AppointmentFormProps {
  onSubmit:   (data: AppointmentFormData) => Promise<Appointment>;
  userOrders: Order[];
}

function AppointmentForm({ onSubmit, userOrders }: AppointmentFormProps) {
  const location = useLocation();
  const preselectedOrderId = (location.state as { orderId?: string })?.orderId ?? '';

  const [form,       setForm]      = useState<AppointmentFormData>({ orderId: preselectedOrderId, type: 'pickup', date: '', time: '', address: '', note: '' });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [created,    setCreated]   = useState<Appointment | null>(null);
  const [error,      setError]     = useState<string>('');

  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().split('T')[0];

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>): void =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const appt = await onSubmit(form);
      setCreated(appt);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <div className="text-center py-8">
        <CheckCircle size={48} className="text-green-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">Rendez-vous confirmé !</h3>
        <p className="text-gray-500 mb-1">Réf. : <strong>{created.id}</strong></p>
        <div className="bg-gray-50 rounded-lg p-4 text-sm text-left mt-4 mb-6 space-y-2 max-w-sm mx-auto">
          <div className="flex justify-between"><span className="text-gray-500">Type</span><span className="font-medium">{form.type === 'pickup' ? 'Enlèvement' : 'Livraison'}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Date</span><span className="font-medium">{form.date}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Heure</span><span className="font-medium">{form.time}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Adresse</span><span className="font-medium text-right max-w-[180px]">{form.address}</span></div>
        </div>
        <button onClick={() => setCreated(null)} className="btn-secondary">Prendre un autre rendez-vous</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm whitespace-pre-line">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Commande associée *</label>
        <select name="orderId" required className="input-field" value={form.orderId} onChange={handleChange}>
          <option value="">Sélectionner une commande</option>
          {userOrders.map(o => (
            <option key={o.id} value={o.id}>{o.id} – {o.origin} → {o.destination}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Type *</label>
        <div className="grid grid-cols-2 gap-3">
          {([
            { value: 'pickup',   label: 'Enlèvement', desc: 'Le transporteur vient chercher votre colis' },
            { value: 'delivery', label: 'Livraison',  desc: 'Réception de votre colis à destination' },
          ] as { value: AppointmentType; label: string; desc: string }[]).map(opt => (
            <label key={opt.value} className={`cursor-pointer border-2 rounded-lg p-3 transition-colors ${form.type === opt.value ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
              <input type="radio" name="type" value={opt.value} checked={form.type === opt.value}
                onChange={() => setForm(prev => ({ ...prev, type: opt.value }))} className="sr-only" />
              <p className="font-medium text-sm">{opt.label}</p>
              <p className="text-xs text-gray-500">{opt.desc}</p>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
          <input type="date" name="date" required min={minDateStr} className="input-field" value={form.date} onChange={handleChange} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Heure *</label>
          <input type="time" name="time" required className="input-field" value={form.time} onChange={handleChange} />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Adresse *</label>
        <input type="text" name="address" required placeholder="Ex: 45 Avenue Cheikh Anta Diop, Dakar" className="input-field" value={form.address} onChange={handleChange} />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Note (optionnel)</label>
        <textarea name="note" rows={2} placeholder="Instructions particulières..." className="input-field resize-none" value={form.note} onChange={handleChange} />
      </div>

      <button type="submit" disabled={submitting}
        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-60">
        <Calendar size={18} /> {submitting ? 'Enregistrement...' : 'Confirmer le rendez-vous'}
      </button>
    </form>
  );
}

export default function Appointments() {
  const { fetchAppointments, fetchOrders, createAppointment } = useData();
  const navigate = useNavigate();
  const location = useLocation();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [orders,       setOrders]       = useState<Order[]>([]);
  const [loading,      setLoading]      = useState<boolean>(true);
  const [showForm,     setShowForm]     = useState<boolean>(!!(location.state as { orderId?: string })?.orderId);

  useEffect(() => {
    Promise.all([fetchAppointments(), fetchOrders()])
      .then(([a, o]) => { setAppointments(a); setOrders(o); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (formData: AppointmentFormData): Promise<Appointment> => {
    const payload: CreateAppointmentPayload = {
      order_id: formData.orderId,
      type:     formData.type,
      date:     formData.date,
      time:     formData.time,
      address:  formData.address,
      note:     formData.note || undefined,
    };
    const appt = await createAppointment(payload);
    setAppointments(prev => [appt, ...prev]);
    return appt;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes rendez-vous</h1>
          <p className="text-gray-500 mt-1">{appointments.length} rendez-vous au total</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 btn-primary">
          <Plus size={18} /> Nouveau rendez-vous
        </button>
      </div>

      {showForm && (
        <div className="card p-6 mb-6">
          <h2 className="font-semibold text-lg mb-4 flex items-center gap-2"><Calendar size={20} className="text-blue-600" /> Planifier un rendez-vous</h2>
          {orders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Package size={40} className="mx-auto mb-3 opacity-30" />
              <p>Vous n'avez aucune commande.</p>
              <button onClick={() => navigate('/transporteurs')} className="btn-primary mt-3 text-sm">Créer une commande</button>
            </div>
          ) : (
            <AppointmentForm onSubmit={handleCreate} userOrders={orders} />
          )}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Loader size={36} className="animate-spin text-blue-600" /></div>
      ) : appointments.length === 0 ? (
        <div className="card text-center py-16 text-gray-500">
          <Calendar size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">Aucun rendez-vous planifié</p>
          <button onClick={() => setShowForm(true)} className="btn-primary mt-4">Prendre un rendez-vous</button>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt: Appointment) => {
            const s = { label: APPOINTMENT_STATUS_LABELS[appt.status], cls: APPOINTMENT_STATUS_COLORS[appt.status] };
            const order = orders.find(o => o.id === appt.order_id);
            return (
              <div key={appt.id} className="card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Calendar size={20} className="text-blue-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-900">{appt.id}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{appt.type === 'pickup' ? 'Enlèvement' : 'Livraison'}</span>
                      </div>
                      {order && <p className="text-sm text-gray-500 mt-0.5">Commande {order.id} · {order.origin} → {order.destination}</p>}
                      <div className="mt-2 flex flex-wrap gap-3 text-sm text-gray-600">
                        <span className="flex items-center gap-1"><Clock size={14} className="text-blue-500" /> {appt.date} à {appt.time}</span>
                        <span className="flex items-center gap-1"><MapPin size={14} className="text-blue-500" /> {appt.address}</span>
                      </div>
                      {appt.note && <p className="mt-1 text-xs text-gray-400 italic">Note : {appt.note}</p>}
                    </div>
                  </div>
                  {order && (
                    <button onClick={() => navigate(`/suivi/${order.id}`)} className="text-xs text-blue-600 hover:underline flex-shrink-0">Voir commande</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
