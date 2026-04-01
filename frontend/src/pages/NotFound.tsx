import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, Truck } from 'lucide-react';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <Truck size={56} className="text-blue-200 mb-6" />
      <h1 className="text-8xl font-extrabold text-blue-600 mb-2">404</h1>
      <h2 className="text-2xl font-bold text-gray-800 mb-3">Page introuvable</h2>
      <p className="text-gray-500 max-w-sm mb-8">
        Cette page n'existe pas ou a été déplacée. Vérifiez l'URL ou retournez à l'accueil.
      </p>
      <div className="flex gap-3">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
        >
          <ArrowLeft size={16} /> Retour
        </button>
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium"
        >
          <Home size={16} /> Accueil
        </button>
      </div>
    </div>
  );
}
