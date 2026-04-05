import { useState, type FormEvent, type ChangeEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { User, Phone, Mail, Shield, Save, Loader, CheckCircle } from 'lucide-react';

export default function Profile() {
  const { user, updateProfile } = useAuth();

  const [form,    setForm]    = useState({ name: user?.name ?? '', phone: user?.phone ?? '' });
  const [saving,  setSaving]  = useState(false);
  const [success, setSuccess] = useState(false);
  const [error,   setError]   = useState('');

  const handleChange = (e: ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess(false);
    const result = await updateProfile(form.name.trim(), form.phone.trim());
    setSaving(false);
    if (result.success) {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } else {
      setError(result.error ?? 'Erreur lors de la mise à jour.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Mon profil</h1>

      {/* Carte info */}
      <div className="card p-6 mb-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <User size={28} className="text-blue-600" />
          </div>
          <div>
            <p className="text-lg font-bold text-gray-900">{user?.name}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              user?.role === 'transporter' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'
            }`}>
              {user?.role === 'transporter' ? 'Transporteur' : 'Client'}
            </span>
          </div>
        </div>
        <div className="space-y-2 text-sm text-gray-600">
          <div className="flex items-center gap-2"><Mail size={14} className="text-blue-500" /> {user?.email}</div>
          {user?.phone && <div className="flex items-center gap-2"><Phone size={14} className="text-blue-500" /> {user.phone}</div>}
          <div className="flex items-center gap-2"><Shield size={14} className="text-green-500" /> Compte vérifié</div>
        </div>
      </div>

      {/* Formulaire modification */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-5">Modifier mes informations</h2>

        {error   && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm whitespace-pre-line">{error}</div>}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-3 mb-4 text-sm flex items-center gap-2">
            <CheckCircle size={16} /> Profil mis à jour avec succès !
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet</label>
            <input
              type="text" name="name" required minLength={2} maxLength={100}
              className="input-field" value={form.name} onChange={handleChange}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email" value={user?.email ?? ''} disabled
              className="input-field bg-gray-50 text-gray-400 cursor-not-allowed"
            />
            <p className="text-xs text-gray-400 mt-1">L'email ne peut pas être modifié.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
            <input
              type="tel" name="phone" maxLength={20} placeholder="+221 77 000 00 00"
              className="input-field" value={form.phone} onChange={handleChange}
            />
          </div>
          <button
            type="submit" disabled={saving}
            className="flex items-center gap-2 btn-primary py-2.5 w-full justify-center disabled:opacity-60"
          >
            {saving ? <><Loader size={16} className="animate-spin" /> Enregistrement...</> : <><Save size={16} /> Enregistrer</>}
          </button>
        </form>
      </div>
    </div>
  );
}
