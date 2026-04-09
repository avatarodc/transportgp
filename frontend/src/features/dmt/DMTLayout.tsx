import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList, PackageOpen,
  Users, Truck, Menu, LogOut, ChevronDown,
  PlusCircle, CheckCircle, BookOpen, CalendarDays,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const navItems = [
  { to: '/dmt/dashboard',      icon: LayoutDashboard, label: 'Tableau de bord' },
  { to: '/dmt/commandes',      icon: ClipboardList,   label: 'Commandes' },
  { to: '/dmt/sorties',        icon: PackageOpen,     label: 'Sorties de colis' },
  { to: '/dmt/journal',        icon: BookOpen,        label: "Journal d'activités" },
  { to: '/dmt/rendez-vous',    icon: CalendarDays,    label: 'Rendez-vous' },
  { to: '/dmt/clients',        icon: Users,           label: 'Clients' },
  { to: '/dmt/transporteurs',  icon: Truck,           label: 'Transporteurs' },
];

export default function DMTLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/connexion'); };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-60' : 'w-0 overflow-hidden'} flex-shrink-0 bg-white border-r border-gray-200 flex flex-col transition-all duration-300`}>
        {/* Logo */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-center">
          <img src="/logofmt.png" alt="DMT" className="h-10 object-contain cursor-pointer" onClick={() => navigate('/')} />
        </div>

        {/* Sélecteur de site */}
        <div className="px-3 py-2 border-b border-gray-100">
          <button className="w-full flex items-center justify-between text-sm font-semibold text-gray-700 bg-gray-50 rounded px-3 py-2">
            <span>DMT — Dakar</span>
            <ChevronDown size={14} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-2 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                  isActive
                    ? 'text-dmt-700 font-semibold border-l-4 border-dmt-800 bg-dmt-50'
                    : 'text-gray-600 hover:bg-gray-50 border-l-4 border-transparent'
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Déconnexion */}
        <div className="p-3 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded transition-colors"
          >
            <LogOut size={16} />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 flex-shrink-0">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-500 hover:text-gray-700">
            <Menu size={22} />
          </button>

          <div className="flex-1" />

          {/* Bouton : Enregistrer une commande */}
          <button
            onClick={() => navigate('/commandes/nouvelle')}
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <PlusCircle size={16} />
            Nouvelle commande
          </button>

          {/* Bouton : Valider une sortie / livraison */}
          <button
            onClick={() => navigate('/dmt/sorties')}
            className="flex items-center gap-2 bg-dmt-800 hover:bg-dmt-900 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <CheckCircle size={16} />
            Valider livraison
          </button>

          {/* Avatar utilisateur */}
          <div className="flex items-center gap-2 ml-1">
            <div className="w-9 h-9 rounded-full bg-dmt-800 flex items-center justify-center text-white text-sm font-bold">
              {user?.name?.[0]?.toUpperCase() ?? 'A'}
            </div>
            <span className="text-sm text-gray-700 hidden lg:block">{user?.name}</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
