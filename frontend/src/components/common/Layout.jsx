import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, Users, CalendarCheck, Stethoscope,
  BarChart3, UserCog, LogOut, Menu, X, Globe,
  ShieldCheck, User, Lock, ChevronDown, ShieldAlert,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import { NAV_PERMISSIONS, can } from '../../config/permissions';
import NotificationBell from './NotificationBell';

const NAV_ITEMS = [
  { to: '/dashboard',      icon: LayoutDashboard, labelKey: 'dashboard',    permKey: 'dashboard' },
  { to: '/inmates',        icon: Users,           labelKey: 'inmates',      permKey: 'inmates' },
  { to: '/visitations',    icon: CalendarCheck,   labelKey: 'visitation',   permKey: 'visitations' },
  { to: '/medical',        icon: Stethoscope,     labelKey: 'medical',      permKey: 'medical' },
  { to: '/reports',        icon: BarChart3,       labelKey: 'reports',      permKey: 'reports' },
  { to: '/users',          icon: UserCog,         labelKey: 'userMgmt',     permKey: 'users' },
  { to: '/admin/visitors', icon: ShieldAlert,     labelKey: 'visitorMgmt',  permKey: 'visitorMgmt' },
];

const ROLE_BADGE = {
  administrator:  { label: 'Administrator', color: 'bg-red-100 text-red-700' },
  registrar:      { label: 'Registrar',     color: 'bg-blue-100 text-blue-700' },
  prison_officer: { label: 'Prison Officer',color: 'bg-yellow-100 text-yellow-700' },
  medical_staff:  { label: 'Medical Staff', color: 'bg-green-100 text-green-700' },
};

const ROLE_DESCRIPTION = {
  administrator:  'Full system access',
  registrar:      'Inmate intake & sentences',
  prison_officer: 'Cell management & visits',
  medical_staff:  'Medical records only',
};

// ─── Profile dropdown ─────────────────────────────────────────────────────────

const ProfileDropdown = ({ user, onLogout }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const badge = ROLE_BADGE[user?.role] ?? { label: user?.role, color: 'bg-gray-100 text-gray-600' };
  const initial = user?.fullName?.[0]?.toUpperCase() ?? '?';

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 border border-gray-200 rounded-lg px-2.5 py-1.5 hover:bg-gray-50 transition"
      >
        {/* Avatar */}
        <div className="w-7 h-7 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
          {user?.avatarUrl
            ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
            : initial}
        </div>
        <div className="hidden sm:block text-left">
          <p className="text-xs font-semibold text-gray-800 leading-tight max-w-[120px] truncate">
            {user?.fullName}
          </p>
          <p className="text-xs text-gray-400 leading-tight">{badge.label}</p>
        </div>
        <ChevronDown size={13} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-56 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden">
          {/* User info header */}
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
            <p className="text-sm font-semibold text-gray-800 truncate">{user?.fullName}</p>
            <p className="text-xs text-gray-500 font-mono truncate">{user?.username}</p>
            <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium ${badge.color}`}>
              {badge.label}
            </span>
          </div>

          {/* Menu items */}
          <div className="py-1">
            <Link
              to="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
            >
              <User size={15} className="text-gray-400" />
              My Profile
            </Link>
            <Link
              to="/profile?tab=password"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
            >
              <Lock size={15} className="text-gray-400" />
              Change Password
            </Link>
          </div>

          <div className="border-t border-gray-100 py-1">
            <button
              onClick={() => { setOpen(false); onLogout(); }}
              className="flex items-center gap-2.5 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition"
            >
              <LogOut size={15} />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Layout ───────────────────────────────────────────────────────────────────

const Layout = ({ children }) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleLanguage = () => {
    const next = i18n.language === 'en' ? 'am' : 'en';
    i18n.changeLanguage(next);
    localStorage.setItem('opims_lang', next);
  };

  const visibleNav = NAV_ITEMS.filter(({ permKey }) => {
    const allowed = NAV_PERMISSIONS[permKey] ?? [];
    return allowed.length === 0 || can(user?.role, allowed);
  });

  const roleBadge = ROLE_BADGE[user?.role] ?? { label: user?.role, color: 'bg-gray-100 text-gray-600' };
  const roleDesc  = ROLE_DESCRIPTION[user?.role] ?? '';

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* ── Sidebar ── */}
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-16'
        } bg-slate-900 text-white flex flex-col transition-all duration-200 shrink-0`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-700 min-h-[60px]">
          <ShieldCheck className="text-blue-400 shrink-0" size={22} />
          {sidebarOpen && (
            <div>
              <p className="font-bold text-sm leading-tight tracking-wide">OPIMS</p>
              <p className="text-xs text-slate-400 leading-tight">Federal Prison Commission</p>
            </div>
          )}
        </div>

        {/* Nav links */}
        <nav className="flex-1 py-4 space-y-0.5 px-2 overflow-y-auto">
          {visibleNav.map(({ to, icon: Icon, labelKey }) => (
            <NavLink
              key={to}
              to={to}
              title={!sidebarOpen ? t(labelKey) : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                }`
              }
            >
              <Icon size={17} className="shrink-0" />
              {sidebarOpen && <span>{t(labelKey)}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User card at bottom of sidebar */}
        <div
          className={`border-t border-slate-700 cursor-pointer hover:bg-slate-800 transition ${
            sidebarOpen ? 'px-4 py-3' : 'px-2 py-3 flex justify-center'
          }`}
          onClick={() => navigate('/profile')}
          title="My Profile"
        >
          {sidebarOpen ? (
            <>
              <p className="text-sm font-semibold text-white truncate">{user?.fullName}</p>
              <p className="text-xs text-slate-400 truncate mb-1.5">{user?.facilityId ?? 'No facility'}</p>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleBadge.color}`}>
                {roleBadge.label}
              </span>
              {roleDesc && <p className="text-xs text-slate-500 mt-1">{roleDesc}</p>}
            </>
          ) : (
            <div
              className={`w-8 h-8 rounded-full overflow-hidden flex items-center justify-center text-xs font-bold ${roleBadge.color}`}
              title={roleBadge.label}
            >
              {user?.avatarUrl
                ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
                : user?.fullName?.[0] ?? '?'}
            </div>
          )}
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="text-gray-500 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100"
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Language toggle */}
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg px-2.5 py-1.5 hover:bg-gray-50 transition"
              title="Switch language / ቋንቋ ቀይር"
            >
              <Globe size={13} />
              <span className="font-medium">{i18n.language === 'en' ? 'አማርኛ' : 'English'}</span>
            </button>

            {/* Notification bell */}
            <NotificationBell />

            {/* Profile dropdown */}
            <ProfileDropdown user={user} onLogout={handleLogout} />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
