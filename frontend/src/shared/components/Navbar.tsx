import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import {
  Menu, X, LogOut, User, Package, Calendar,
  LayoutDashboard, ShieldCheck, Truck, Home,
} from 'lucide-react';
import type { ReactNode } from 'react';

interface NavLinkDef { to: string; label: string; icon: ReactNode; }

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();
  const location         = useLocation();
  const [open, setOpen]  = useState(false);

  const handleLogout = () => { logout(); navigate('/'); setOpen(false); };

  const links: NavLinkDef[] = user ? (
    user.role === 'transporter' ? [
      { to: '/transporteur/dashboard', label: 'Mon espace',  icon: <Truck size={16} /> },
    ] : [
      { to: '/dashboard',    label: 'Tableau de bord', icon: <LayoutDashboard size={16} /> },
      { to: '/transporteurs', label: 'Transporteurs',   icon: <Truck size={16} /> },
      { to: '/commandes',    label: 'Mes commandes',    icon: <Package size={16} /> },
      { to: '/rendez-vous',  label: 'Rendez-vous',      icon: <Calendar size={16} /> },
    ]
  ) : [
    { to: '/transporteurs', label: 'Transporteurs', icon: <Truck size={16} /> },
  ];

  // Admin : lien vers l'espace DMT
  const adminLink: NavLinkDef = { to: '/dmt/dashboard', label: 'Espace admin', icon: <ShieldCheck size={16} /> };

  const isActive = (p: string) => location.pathname.startsWith(p);

  return (
    <nav className="bg-dmt-800 shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">

          {/* Logo DMT */}
          <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
            <img src="/logofmt.png" alt="DMT" className="h-9 object-contain brightness-0 invert" />
          </Link>

          {/* Liens desktop */}
          <div className="hidden md:flex items-center gap-1">
            <Link
              to="/"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === '/' ? 'bg-white/20 text-white' : 'text-dmt-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Home size={16} /> Accueil
            </Link>

            {links.map(l => (
              <Link key={l.to} to={l.to}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(l.to) ? 'bg-white/20 text-white' : 'text-dmt-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                {l.icon}{l.label}
              </Link>
            ))}

            {user?.role === 'admin' && (
              <Link to={adminLink.to}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive('/dmt') || isActive('/admin') ? 'bg-white/20 text-white' : 'text-dmt-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                {adminLink.icon}{adminLink.label}
              </Link>
            )}
          </div>

          {/* Actions desktop */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <Link to="/profil" className="flex items-center gap-2 text-sm text-dmt-100 hover:text-white transition-colors">
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                    <User size={15} className="text-white" />
                  </div>
                  <span className="font-medium">{user.name.split(' ')[0]}</span>
                </Link>
                <button onClick={handleLogout}
                  className="flex items-center gap-1.5 text-sm text-dmt-200 hover:text-red-300 transition-colors">
                  <LogOut size={15} /> Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link to="/connexion"   className="text-sm font-medium text-dmt-100 hover:text-white transition-colors">
                  Connexion
                </Link>
                <Link to="/inscription" className="bg-white text-dmt-800 hover:bg-dmt-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors">
                  S'inscrire
                </Link>
              </>
            )}
          </div>

          {/* Burger mobile */}
          <button className="md:hidden p-2 rounded-lg text-dmt-100 hover:bg-white/10"
            onClick={() => setOpen(!open)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {open && (
        <div className="md:hidden border-t border-white/10 bg-dmt-800 px-4 py-3 space-y-1">
          <Link to="/" onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-dmt-100 hover:bg-white/10 hover:text-white">
            <Home size={16} /> Accueil
          </Link>

          {links.map(l => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive(l.to) ? 'bg-white/20 text-white' : 'text-dmt-100 hover:bg-white/10 hover:text-white'
              }`}>
              {l.icon}{l.label}
            </Link>
          ))}

          {user?.role === 'admin' && (
            <Link to={adminLink.to} onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-dmt-100 hover:bg-white/10 hover:text-white">
              {adminLink.icon}{adminLink.label}
            </Link>
          )}

          <div className="pt-2 border-t border-white/10 mt-2">
            {user ? (
              <>
                <Link to="/profil" onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-dmt-100 hover:bg-white/10 rounded-lg">
                  <User size={14} /> Mon profil
                </Link>
                <button onClick={handleLogout}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-300 hover:bg-red-500/20 rounded-lg">
                  <LogOut size={15} /> Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link to="/connexion" onClick={() => setOpen(false)}
                  className="block px-3 py-2 text-sm text-dmt-100 hover:bg-white/10 rounded-lg">
                  Connexion
                </Link>
                <Link to="/inscription" onClick={() => setOpen(false)}
                  className="block px-3 py-2 text-sm font-semibold text-dmt-800 bg-white rounded-lg mt-1 text-center hover:bg-dmt-50">
                  S'inscrire
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
