import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home         from './pages/Home';
import Login        from './pages/Login';
import Register     from './pages/Register';
import Transporters from './pages/Transporters';
import CreateOrder  from './pages/CreateOrder';
import Orders       from './pages/Orders';
import Appointments from './pages/Appointments';
import Tracking     from './pages/Tracking';
import Dashboard    from './pages/Dashboard';
import Profile      from './pages/Profile';
import NotFound     from './pages/NotFound';
import AdminLayout          from './pages/admin/AdminLayout';
import AdminDashboard       from './pages/admin/AdminDashboard';
import AdminUsers           from './pages/admin/AdminUsers';
import AdminOrders          from './pages/admin/AdminOrders';
import AdminTransporters    from './pages/admin/AdminTransporters';
import TransporterDashboard from './pages/TransporterDashboard';
import type { ReactNode } from 'react';

function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DataProvider>
          <Routes>
            {/* ── Routes principales (avec Navbar) ────────────────── */}
            <Route path="/" element={<Layout><Home /></Layout>} />
            <Route path="/connexion"     element={<Layout><Login /></Layout>} />
            <Route path="/inscription"   element={<Layout><Register /></Layout>} />
            <Route path="/transporteurs" element={<Layout><Transporters /></Layout>} />
            <Route path="/suivi/:id"     element={<Layout><Tracking /></Layout>} />
            <Route path="/suivi"         element={<Layout><Tracking /></Layout>} />

            {/* ── Protected ──────────────────────────────────────── */}
            <Route path="/dashboard" element={<Layout><ProtectedRoute><Dashboard /></ProtectedRoute></Layout>} />
            <Route path="/commandes" element={<Layout><ProtectedRoute><Orders /></ProtectedRoute></Layout>} />
            <Route path="/commandes/nouvelle" element={<Layout><ProtectedRoute><CreateOrder /></ProtectedRoute></Layout>} />
            <Route path="/rendez-vous" element={<Layout><ProtectedRoute><Appointments /></ProtectedRoute></Layout>} />
            <Route path="/rendez-vous/nouveau" element={<Layout><ProtectedRoute><Appointments /></ProtectedRoute></Layout>} />
            <Route path="/profil" element={<Layout><ProtectedRoute><Profile /></ProtectedRoute></Layout>} />
            <Route path="/transporteur/dashboard" element={<Layout><ProtectedRoute><TransporterDashboard /></ProtectedRoute></Layout>} />

            {/* ── Admin (layout propre sans Navbar publique) ───────── */}
            <Route
              path="/admin"
              element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}
            >
              <Route index element={<AdminDashboard />} />
              <Route path="utilisateurs"  element={<AdminUsers />} />
              <Route path="commandes"     element={<AdminOrders />} />
              <Route path="transporteurs" element={<AdminTransporters />} />
            </Route>

            {/* ── 404 ────────────────────────────────────────────── */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </DataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
