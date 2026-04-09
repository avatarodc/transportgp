import { useState, type FormEvent, type ChangeEvent } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { Eye, EyeOff } from 'lucide-react';

interface LoginForm {
  email:    string;
  password: string;
}

function roleHome(role?: string) {
  if (role === 'admin')       return '/dmt/dashboard';
  if (role === 'transporter') return '/transporteur/dashboard';
  return '/dashboard';
}

export default function Login() {
  const { login, user } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  // Déjà connecté → redirige directement vers le bon tableau de bord
  if (user) return <Navigate to={roleHome(user.role)} replace />;

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname
    ?? '/dashboard';

  const [form,         setForm]         = useState<LoginForm>({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error,        setError]        = useState<string>('');
  const [loading,      setLoading]      = useState<boolean>(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(form.email, form.password);
    setLoading(false);
    if (result.success) {
      const dest = from !== '/dashboard' ? from : roleHome(result.user?.role);
      navigate(dest, { replace: true });
    }
    else setError(result.error ?? 'Erreur inconnue.');
  };

  return (
    <div
      className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden"
      style={{ background: '#071525' }}
    >
      {/* Port background illustration */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: 'url(/login-bg.svg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center bottom',
        }}
      />
      {/* Dark vignette to make the card readable */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/50" />

      {/* Login card */}
      <div className="relative z-10 bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8 w-full max-w-sm border border-white/20">
        {/* Logo */}
        <div className="flex justify-center mb-4">
          <a href="/" onClick={e => { e.preventDefault(); navigate('/'); }}>
            <img src="/logofmt.png" alt="DMT" className="h-16 object-contain hover:opacity-80 transition-opacity cursor-pointer" />
          </a>
        </div>

        <p className="text-center text-gray-500 text-sm mb-1">Bienvenue sur DMT</p>
        <h1 className="text-center text-2xl font-bold text-gray-900 mb-6">Se connecter</h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">
              Entrez votre numéro de téléphone ou votre email
            </label>
            <input
              type="text"
              name="email"
              required
              placeholder="Téléphone ou email"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-dmt-700 focus:border-transparent"
              value={form.email}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">
              Entrez votre mot de passe
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                required
                placeholder="Mot de passe"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-dmt-700 focus:border-transparent"
                value={form.password}
                onChange={handleChange}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="text-right mt-1">
              <button type="button" className="text-xs text-dmt-700 hover:underline">
                Mot de passe oublié ?
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-dmt-800 hover:bg-dmt-900 disabled:bg-dmt-300 text-white font-semibold py-3 rounded-lg transition-colors text-sm mt-2"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
}
