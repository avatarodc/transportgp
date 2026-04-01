import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types';
import { Truck, Eye, EyeOff, UserPlus } from 'lucide-react';

interface RegisterForm {
  name:     string;
  email:    string;
  phone:    string;
  password: string;
  confirm:  string;
  role:     UserRole;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState<RegisterForm>({
    name: '', email: '', phone: '', password: '', confirm: '', role: 'client',
  });
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error,        setError]        = useState<string>('');
  const [loading,      setLoading]      = useState<boolean>(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) { setError('Les mots de passe ne correspondent pas.'); return; }
    if (form.password.length < 6)       { setError('Le mot de passe doit contenir au moins 6 caractères.'); return; }
    setLoading(true);
    const result = await register(form.name, form.email, form.password, form.phone, form.role);
    setLoading(false);
    if (result.success) navigate('/dashboard');
    else setError(result.error ?? 'Erreur inconnue.');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-blue-700 font-bold text-2xl mb-4">
            <Truck className="text-orange-500" size={32} />
            Transport<span className="text-orange-500">GP</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Créer un compte</h1>
          <p className="text-gray-500 mt-1">Rejoignez notre plateforme gratuitement</p>
        </div>

        <div className="card p-8">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Je suis...</label>
              <div className="grid grid-cols-2 gap-3">
                {([
                  { value: 'client',      label: 'Client',       desc: "J'expédie des colis" },
                  { value: 'transporter', label: 'Transporteur', desc: 'Je livre des colis'  },
                ] as { value: UserRole; label: string; desc: string }[]).map(opt => (
                  <label key={opt.value}
                    className={`cursor-pointer border-2 rounded-lg p-3 text-center transition-colors ${
                      form.role === opt.value ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                    }`}>
                    <input type="radio" name="role" value={opt.value}
                      checked={form.role === opt.value}
                      onChange={() => setForm(prev => ({ ...prev, role: opt.value }))}
                      className="sr-only" />
                    <p className="font-medium text-sm">{opt.label}</p>
                    <p className="text-xs text-gray-500">{opt.desc}</p>
                  </label>
                ))}
              </div>
            </div>

            {(
              [
                { name: 'name',  label: 'Nom complet',    type: 'text',  placeholder: 'Prénom Nom' },
                { name: 'email', label: 'Adresse email',  type: 'email', placeholder: 'votre@email.com' },
                { name: 'phone', label: 'Téléphone',      type: 'tel',   placeholder: '+221 77 000 00 00' },
              ] as { name: keyof RegisterForm; label: string; type: string; placeholder: string }[]
            ).map(field => (
              <div key={field.name}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                <input type={field.type} name={field.name} required placeholder={field.placeholder}
                  className="input-field"
                  value={form[field.name] as string}
                  onChange={handleChange} />
              </div>
            ))}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} name="password" required
                  placeholder="Minimum 6 caractères" className="input-field pr-10"
                  value={form.password} onChange={handleChange} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirmer le mot de passe</label>
              <input type="password" name="confirm" required placeholder="••••••••"
                className="input-field" value={form.confirm} onChange={handleChange} />
            </div>

            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition-colors mt-2">
              <UserPlus size={18} />
              {loading ? 'Création...' : 'Créer mon compte'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Déjà inscrit ?{' '}
            <Link to="/connexion" className="text-blue-600 hover:underline font-medium">Se connecter</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
