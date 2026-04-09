import { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Eraser, Loader } from 'lucide-react';
import { ordersService } from '../../shared/services';
import { PageHeader }    from '../../shared/components/ui/PageHeader';
import type { AdminOrder } from '../../shared/types';

export default function SignaturePage() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const order    = (location.state as { order?: AdminOrder })?.order;

  const [nom,           setNom]           = useState('');
  const [typeSignature, setTypeSignature] = useState('signature_client');
  const [sigText,       setSigText]       = useState('');
  const [loading,       setLoading]       = useState(false);
  const [error,         setError]         = useState('');
  const [success,       setSuccess]       = useState(false);

  const TYPE_OPTIONS = [
    { value: 'signature_client',       label: 'Client' },
    { value: 'signature_transporteur', label: 'Transporteur' },
    { value: 'signature_admin',        label: 'Administrateur' },
  ];

  async function handleValider() {
    if (!id) return;
    if (!nom.trim()) { setError('Veuillez entrer votre nom.'); return; }
    setLoading(true); setError('');
    try {
      await ordersService.updateStatus(id, 'delivered', `Signé par ${nom} (${typeSignature})`);
      setSuccess(true);
      setTimeout(() => navigate('/dmt/sorties'), 1800);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (success) return (
    <div className="flex items-center justify-center py-20">
      <div className="text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-800">Signature validée !</h2>
        <p className="text-gray-500 mt-1 text-sm">Redirection en cours…</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Signature — Commande N° ${id}`}
        breadcrumb={['DMT', 'Sorties de colis', 'Signature']}
        actions={
          <button
            onClick={() => navigate(-1)}
            className="border border-red-200 text-red-600 text-sm font-medium px-4 py-2 rounded-lg hover:bg-red-50 transition-colors"
          >
            Annuler
          </button>
        }
      />

      <div className="flex flex-col lg:flex-row gap-6">
        {/* ── Formulaire signature ──────────────────────────────── */}
        <div className="w-full lg:w-72 flex-shrink-0 space-y-4 bg-white rounded-xl shadow-sm p-5">
          <div>
            <label className="block text-sm font-semibold text-red-500 mb-1">Signataire *</label>
            <input
              type="text" value={nom} onChange={e => setNom(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-dmt-700"
              placeholder="Votre nom complet"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">Type de signature</label>
            <select
              value={typeSignature} onChange={e => setTypeSignature(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-dmt-700"
            >
              {TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">Zone de signature</label>
            <textarea
              value={sigText} onChange={e => setSigText(e.target.value)}
              rows={6} placeholder="Signez ici…"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-dmt-700 resize-none"
              style={{ fontFamily: 'cursive', fontSize: '1.1rem' }}
            />
          </div>

          <button onClick={() => setSigText('')}
            className="flex items-center gap-2 text-sm text-gray-500 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
            <Eraser size={14} /> Effacer
          </button>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg">{error}</div>
          )}

          <p className="text-xs text-gray-400 leading-relaxed">
            En cliquant sur « Valider », vous consentez à être légalement lié par cette signature électronique.
          </p>

          <button onClick={handleValider} disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold py-2.5 rounded-xl transition-colors text-sm flex items-center justify-center gap-2">
            {loading && <Loader size={14} className="animate-spin" />}
            {loading ? 'Validation…' : 'Valider la signature'}
          </button>
        </div>

        {/* ── Récapitulatif commande ────────────────────────────── */}
        <div className="flex-1">
          {order ? (
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="bg-[#1e3a6e] text-white px-5 py-3">
                <h3 className="font-semibold text-sm">Récapitulatif de la commande</h3>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {[
                    ['Client',       order.client_name],
                    ['Transporteur', order.transporter_name ?? '—'],
                    ['N° Dossier',   order.id],
                    ['Date',         new Date(order.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })],
                    ['Origine',      order.origin],
                    ['Destination',  order.destination],
                    ['Poids',        `${order.weight} kg`],
                  ].map(([label, val]) => (
                    <div key={label}>
                      <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                      <p className={`font-medium text-gray-800 ${label === 'N° Dossier' ? 'font-mono text-xs text-gray-600' : ''}`}>{val}</p>
                    </div>
                  ))}
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Montant total</p>
                    <p className="font-bold text-dmt-800 text-lg">{(order.total_price / 100).toLocaleString()} FCFA</p>
                  </div>
                </div>
                <div className="border-t border-gray-100 pt-4">
                  <span className="bg-yellow-100 text-yellow-800 text-xs font-semibold px-3 py-1 rounded">
                    Colis / Dossier : {order.destination}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl border border-gray-200 p-10 text-center text-gray-400">
              <p className="text-sm">Informations de la commande N° {id}</p>
              <p className="text-xs mt-1">Revenez depuis la liste des sorties pour voir les détails.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
