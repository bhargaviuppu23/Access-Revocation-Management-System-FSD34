import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  ShieldAlert,
  UserCircle,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AccessStatusBadge, RoleBadge } from './StatusBadge';

export default function AppShell({ title, subtitle, children }) {
  const { user, isAdmin, isRevoked, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = isAdmin
    ? [
        { to: '/admin', label: 'Admin Overview', icon: LayoutDashboard, end: true },
        { to: '/admin/users', label: 'User Management', icon: Users },
        { to: '/admin/history', label: 'Access History', icon: History },
        { to: '/profile', label: 'My Profile', icon: UserCircle }
      ]
    : [
        { to: '/dashboard', label: 'My Access Status', icon: LayoutDashboard, end: true },
        { to: '/profile', label: 'My Profile', icon: UserCircle }
      ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = ({ onNavigate }) => (
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link to="/" className="flex items-center gap-3" onClick={onNavigate}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight text-white">AccessGuard</span>
            <span className="block text-[11px] font-medium text-indigo-300">FSD-34 Governance</span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 px-3 py-5">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {isAdmin ? 'Administrator Console' : 'User Portal'}
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl bg-white/5 p-3.5">
          <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
          <p className="truncate text-xs text-slate-400">{user?.email}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <RoleBadge role={user?.role} />
            <AccessStatusBadge status={user?.accessStatus} />
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-rose-600/20 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-full">
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex items-center justify-between px-4 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-slate-900 sm:text-xl">{title}</h1>
                {subtitle && <p className="text-xs text-slate-500 sm:text-sm">{subtitle}</p>}
              </div>
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              <RoleBadge role={user?.role} />
              <AccessStatusBadge status={user?.accessStatus} />
            </div>
          </div>

          {isRevoked && (
            <div className="border-t border-rose-200 bg-rose-50 px-4 py-2.5 sm:px-8">
              <div className="flex items-center gap-2 text-xs font-medium text-rose-800 sm:text-sm">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  Your access is currently <strong>REVOKED</strong>. Restricted operations are blocked and only an administrator can restore access.
                </span>
              </div>
            </div>
          )}
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
