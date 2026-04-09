import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Shield, Clock, ArrowRight, Package } from 'lucide-react';
import { useData } from '../../shared/contexts/DataContext';
import { useAuth } from '../auth/AuthContext';
import { CitySelect } from '../../shared/components/ui/CitySelect';

interface SearchForm { origin: string; destination: string; weight: string; }
interface StatItem   { value: string; label: string; }
interface FeatureItem { icon: ReactNode; title: string; desc: string; }
interface StepItem   { step: string; title: string; desc: string; }

function getDashboardRoute(role?: string) {
  if (role === 'admin')       return '/dmt/dashboard';
  if (role === 'transporter') return '/transporteur/dashboard';
  return '/dashboard';
}

export default function Home() {
  const navigate = useNavigate();
  const { destinationNames } = useData();
  const { user } = useAuth();
  const [form, setForm] = useState<SearchForm>({ origin: '', destination: '', weight: '' });

  /** Si non connecté, redirige vers login avec la destination prévue en state. */
  function requireAuth(to: string) {
    if (user) navigate(to);
    else navigate('/connexion', { state: { from: { pathname: to } } });
  }

  const handleSearch = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (form.origin)      params.set('origine',      form.origin);
    if (form.destination) params.set('destination',  form.destination);
    if (form.weight)      params.set('poids',        form.weight);
    navigate(`/transporteurs?${params.toString()}`);
  };

  const stats: StatItem[] = [
    { value: '50+',     label: 'Transporteurs partenaires' },
    { value: '20+',     label: 'Destinations couvertes' },
    { value: '10 000+', label: 'Livraisons réussies' },
    { value: '4.7/5',   label: 'Note moyenne' },
  ];

  const features: FeatureItem[] = [
    { icon: <Search size={28} className="text-dmt-700" />,   title: 'Comparez facilement', desc: 'Trouvez le meilleur transporteur selon votre destination et votre budget.' },
    { icon: <Shield size={28} className="text-green-600" />,  title: 'Transporteurs vérifiés', desc: 'Tous nos partenaires sont certifiés et évalués par notre communauté.' },
    { icon: <Clock size={28} className="text-orange-500" />,  title: 'Suivi en temps réel', desc: 'Suivez vos livraisons étape par étape depuis votre espace client.' },
  ];

  const steps: StepItem[] = [
    { step: '1', title: 'Recherchez',  desc: 'Entrez votre destination et le poids de votre colis.' },
    { step: '2', title: 'Comparez',    desc: 'Consultez les offres des transporteurs disponibles.' },
    { step: '3', title: 'Commandez',   desc: "Créez votre commande et planifiez l'enlèvement." },
    { step: '4', title: 'Suivez',      desc: 'Suivez votre livraison en temps réel jusqu\'à destination.' },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-dmt-800 to-dmt-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center mb-10">
            <div className="flex justify-center mb-6">
              <img src="/logofmt.png" alt="DMT" className="h-16 object-contain brightness-0 invert" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Dakar Multipurpose <span className="text-teal-400">Terminal</span>
            </h1>
            <p className="text-xl text-dmt-100 max-w-2xl mx-auto">
              Plateforme de mise en relation clients et transporteurs. Comparez les prix, réservez en ligne et suivez vos livraisons en temps réel.
            </p>
          </div>
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-4xl mx-auto">
            <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">DÉPART</label>
                <CitySelect
                  value={form.origin}
                  onChange={v => setForm(prev => ({ ...prev, origin: v }))}
                  options={destinationNames}
                  placeholder="Ville de départ"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">DESTINATION</label>
                <CitySelect
                  value={form.destination}
                  onChange={v => setForm(prev => ({ ...prev, destination: v }))}
                  options={destinationNames}
                  placeholder="Ville d'arrivée"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">POIDS (KG)</label>
                <div className="relative">
                  <Package size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input type="number" name="weight" min="0.1" placeholder="ex: 50" className="input-field pl-8 text-gray-800" value={form.weight} onChange={e => setForm(prev => ({ ...prev, weight: e.target.value }))} />
                </div>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Search size={18} /> Rechercher
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {stats.map((s, i) => (
              <div key={i}>
                <p className="text-3xl font-bold text-dmt-800">{s.value}</p>
                <p className="text-sm text-gray-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-3">Pourquoi choisir DMT ?</h2>
        <p className="text-center text-gray-500 mb-12">La plateforme de référence pour vos expéditions au Sénégal</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((f, i) => (
            <div key={i} className="card p-6 text-center">
              <div className="flex justify-center mb-4">{f.icon}</div>
              <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
              <p className="text-gray-500 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Comment ça marche ?</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {steps.map((item, i) => (
              <div key={i} className="text-center relative">
                <div className="w-12 h-12 bg-dmt-800 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">{item.step}</div>
                {i < 3 && <div className="hidden md:block absolute top-6 left-[60%] w-full"><ArrowRight size={20} className="text-gray-300" /></div>}
                <h3 className="font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-dmt-800 text-white py-16">
        <div className="max-w-3xl mx-auto text-center px-4">
          {user ? (
            <>
              <h2 className="text-3xl font-bold mb-4">Bon retour, {user.name} 👋</h2>
              <p className="text-dmt-100 mb-8">Accédez à votre espace pour gérer vos commandes et livraisons.</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={() => navigate(getDashboardRoute(user.role))}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
                >
                  Mon tableau de bord
                </button>
                <button
                  onClick={() => requireAuth('/commandes/nouvelle')}
                  className="bg-white text-dmt-800 font-semibold py-3 px-8 rounded-lg hover:bg-dmt-50 transition-colors"
                >
                  Passer une commande
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold mb-4">Prêt à expédier votre colis ?</h2>
              <p className="text-dmt-100 mb-8">Rejoignez des milliers de clients qui font confiance à DMT.</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={() => requireAuth('/commandes/nouvelle')}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
                >
                  Commander maintenant
                </button>
                <button
                  onClick={() => navigate('/inscription')}
                  className="bg-white text-dmt-800 font-semibold py-3 px-8 rounded-lg hover:bg-dmt-50 transition-colors"
                >
                  Créer un compte
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      <footer className="bg-dmt-900 text-gray-400 py-10">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center mb-4">
            <img src="/logofmt.png" alt="DMT" className="h-10 object-contain brightness-0 invert opacity-80" />
          </div>
          <p className="text-sm">© {new Date().getFullYear()} Dakar Multipurpose Terminal – ISI M1 GL · Projet React</p>
        </div>
      </footer>
    </div>
  );
}
