import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Truck, Menu, X, LogOut, User, Package, Calendar, LayoutDashboard, ShieldCheck, TruckIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface NavLink { to: string; label: string; icon: ReactNode; }

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  const handleLogout = (): void => { logout(); navigate('/'); setMenuOpen(false); };

  const navLinks: NavLink[] = user ? [
    ...(user.role === 'transporter' ? [
      { to: '/transporteur/dashboard', label: 'Mon espace',    icon: <TruckIcon size={16} /> },
    ] : [
      { to: '/dashboard',    label: 'Tableau de bord', icon: <LayoutDashboard size={16} /> },
      { to: '/transporteurs', label: 'Transporteurs',  icon: <Truck size={16} /> },
      { to: '/commandes',    label: 'Mes commandes',   icon: <Package size={16} /> },
      { to: '/rendez-vous',  label: 'Rendez-vous',     icon: <Calendar size={16} /> },
    ]),
    ...(user.role === 'admin'
      ? [{ to: '/admin', label: 'Admin', icon: <ShieldCheck size={16} /> }]
      : []),
  ] : [];

  const isActive = (path: string): boolean => location.pathname === path;

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center gap-2 text-blue-700 font-bold text-xl">
            <Truck className="text-orange-500" size={28} />
            <span>Transport<span className="text-orange-500">GP</span></span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(link => (
              <Link key={link.to} to={link.to}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(link.to) ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}>
                {link.icon}{link.label}
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <Link to="/profil" className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-700 transition-colors">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <User size={16} className="text-blue-600" />
                  </div>
                  <span className="font-medium">{user.name}</span>
                </Link>
                <button onClick={handleLogout} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 transition-colors">
                  <LogOut size={16} /> Déconnexion
                </button>
              </div>
            ) : (
              <>
                <Link to="/connexion" className="text-sm font-medium text-gray-600 hover:text-gray-900">Connexion</Link>
                <Link to="/inscription" className="btn-primary text-sm">S'inscrire</Link>
              </>
            )}
          </div>

          <button className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white px-4 py-3 space-y-1">
          {navLinks.map(link => (
            <Link key={link.to} to={link.to} onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${
                isActive(link.to) ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
              }`}>
              {link.icon}{link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-gray-100 mt-2">
            {user ? (
              <>
                <Link to="/profil" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">
                  <User size={14} /> Mon profil
                </Link>
                <button onClick={handleLogout} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg">
                  <LogOut size={16} /> Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link to="/connexion" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">Connexion</Link>
                <Link to="/inscription" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm text-white bg-blue-600 rounded-lg mt-1 text-center">S'inscrire</Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
