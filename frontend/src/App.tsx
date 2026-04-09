import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Toaster } from 'react-hot-toast';

// ── Contexts ──────────────────────────────────────────────────────────────
import { AuthProvider }  from './features/auth/AuthContext';
import { DataProvider }  from './shared/contexts/DataContext';

// ── Guards ────────────────────────────────────────────────────────────────
import ProtectedRoute from './shared/components/ProtectedRoute';

// ── Layout partagé (Navbar publique) ──────────────────────────────────────
import Navbar from './shared/components/Navbar';

// ── Spinner de chargement lazy ────────────────────────────────────────────
import { LoadingSpinner } from './shared/components/ui/LoadingSpinner';

// ── Pages publiques — lazy loaded ─────────────────────────────────────────
const Home               = lazy(() => import('./features/public/HomePage'));
const Transporters       = lazy(() => import('./features/public/TransportersPage'));
const Tracking           = lazy(() => import('./features/public/TrackingPage'));
const NotFound           = lazy(() => import('./features/public/NotFoundPage'));

// ── Auth — feature/auth ───────────────────────────────────────────────────
const Login              = lazy(() => import('./features/auth/LoginPage'));
const Register           = lazy(() => import('./features/auth/RegisterPage'));

// ── Client — feature/client ───────────────────────────────────────────────
const Dashboard          = lazy(() => import('./features/client/DashboardPage'));
const Orders             = lazy(() => import('./features/client/OrdersPage'));
const CreateOrder        = lazy(() => import('./features/client/CreateOrderPage'));
const Appointments       = lazy(() => import('./features/client/AppointmentsPage'));
const Profile            = lazy(() => import('./features/client/ProfilePage'));

// ── Transporteur — feature/transporter ───────────────────────────────────
const TransporterDashboard = lazy(() => import('./features/transporter/TransporterDashboardPage'));

// ── Admin — feature/admin ─────────────────────────────────────────────────
const AdminLayout        = lazy(() => import('./features/admin/AdminLayout'));
const AdminDashboard     = lazy(() => import('./features/admin/AdminDashboard'));
const AdminUsers         = lazy(() => import('./features/admin/AdminUsers'));
const AdminOrders        = lazy(() => import('./features/admin/AdminOrders'));
const AdminTransporters  = lazy(() => import('./features/admin/AdminTransporters'));

// ── DMT — feature/dmt ─────────────────────────────────────────────────────
const DMTLayout          = lazy(() => import('./features/dmt/DMTLayout'));
const DMTDashboard       = lazy(() => import('./features/dmt/DMTDashboard'));
const JournalActivites   = lazy(() => import('./features/dmt/JournalActivites'));
const SortiesColis       = lazy(() => import('./features/dmt/SortiesColis'));
const SignaturePage      = lazy(() => import('./features/dmt/SignaturePage'));
const ClientsList        = lazy(() => import('./features/dmt/ClientsList'));
const TransporteursList  = lazy(() => import('./features/dmt/TransporteursList'));
const CommandesList      = lazy(() => import('./features/dmt/CommandesList'));
const RendezVousList     = lazy(() => import('./features/dmt/RendezVousList'));

// ─────────────────────────────────────────────────────────────────────────
// Layout avec Navbar (flow DMT client/transporter)
// ─────────────────────────────────────────────────────────────────────────
function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Application
// ─────────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DataProvider>
          {/* Toast notifications globales */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: { fontSize: '0.875rem', maxWidth: '360px' },
              success: { iconTheme: { primary: '#1e3a6e', secondary: '#fff' } },
              error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
            }}
          />

          <Suspense fallback={<PageFallback />}>
            <Routes>

              {/* ── Accueil : landing page (publique) ───────────────── */}
              <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />

              {/* ── Authentification (sans Navbar) ──────────────────── */}
              <Route path="/connexion"   element={<Login />} />
              <Route path="/inscription" element={<PublicLayout><Register /></PublicLayout>} />

              {/* ── Pages publiques (avec Navbar) ────────────────────── */}
              <Route path="/accueil"       element={<PublicLayout><Home /></PublicLayout>} />
              <Route path="/transporteurs" element={<PublicLayout><Transporters /></PublicLayout>} />
              <Route path="/suivi/:id"     element={<PublicLayout><Tracking /></PublicLayout>} />
              <Route path="/suivi"         element={<PublicLayout><Tracking /></PublicLayout>} />

              {/* ── Client (protégé, avec Navbar) ────────────────────── */}
              <Route path="/dashboard" element={
                <PublicLayout><ProtectedRoute><Dashboard /></ProtectedRoute></PublicLayout>
              } />
              <Route path="/commandes" element={
                <PublicLayout><ProtectedRoute><Orders /></ProtectedRoute></PublicLayout>
              } />
              <Route path="/commandes/nouvelle" element={
                <PublicLayout><ProtectedRoute><CreateOrder /></ProtectedRoute></PublicLayout>
              } />
              <Route path="/rendez-vous" element={
                <PublicLayout><ProtectedRoute><Appointments /></ProtectedRoute></PublicLayout>
              } />
              <Route path="/rendez-vous/nouveau" element={
                <PublicLayout><ProtectedRoute><Appointments /></ProtectedRoute></PublicLayout>
              } />
              <Route path="/profil" element={
                <PublicLayout><ProtectedRoute><Profile /></ProtectedRoute></PublicLayout>
              } />

              {/* ── Transporteur (protégé, avec Navbar) ──────────────── */}
              <Route path="/transporteur/dashboard" element={
                <PublicLayout><ProtectedRoute><TransporterDashboard /></ProtectedRoute></PublicLayout>
              } />

              {/* ── Admin — ancien layout complet (adminOnly) ────────── */}
              <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
                <Route index                element={<AdminDashboard />} />
                <Route path="utilisateurs"  element={<AdminUsers />} />
                <Route path="commandes"     element={<AdminOrders />} />
                <Route path="transporteurs" element={<AdminTransporters />} />
              </Route>

              {/* ── DMT — nouveau layout (admin, sidebar DMT) ────────── */}
              <Route path="/dmt" element={<ProtectedRoute adminOnly><DMTLayout /></ProtectedRoute>}>
                <Route index              element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard"   element={<DMTDashboard />} />
                <Route path="commandes"     element={<CommandesList />} />
                <Route path="rendez-vous"  element={<RendezVousList />} />
                <Route path="sorties"     element={<SortiesColis />} />
                <Route path="journal"     element={<JournalActivites />} />
                <Route path="clients"       element={<ClientsList />} />
                <Route path="transporteurs" element={<TransporteursList />} />
                <Route path="signature/:id" element={<SignaturePage />} />
              </Route>

              {/* ── 404 ──────────────────────────────────────────────── */}
              <Route path="*" element={<NotFound />} />

            </Routes>
          </Suspense>
        </DataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

