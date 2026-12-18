import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Database,
  Lock,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users
} from 'lucide-react';
import { healthApi } from '../api/services';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [health, setHealth] = useState({ loading: true, status: null, database: null });

  useEffect(() => {
    let active = true;
    healthApi
      .check()
      .then((res) => {
        if (active) setHealth({ loading: false, status: res.status, database: res.database });
      })
      .catch(() => {
        if (active) setHealth({ loading: false, status: 'DOWN', database: 'DISCONNECTED' });
      });
    return () => {
      active = false;
    };
  }, []);

  const dashboardPath = isAdmin ? '/admin' : '/dashboard';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm">
              <Shield className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-navy-900">AccessGuard</span>
              <span className="block text-xs font-medium text-slate-500">Access Revocation Management</span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  Create Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-indigo-950 py-20 text-white sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
              <Lock className="h-3.5 w-3.5" />
              FSD-34 Full Stack Enterprise Security Platform
            </div>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Zero-Bypass Access Revocation & Governance
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Enforce strict server-side access control backed by MongoDB Atlas, Spring Security, and stateless JWT authentication. Once an administrator revokes access, only an administrator can restore it.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={isAuthenticated ? dashboardPath : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500"
              >
                {isAuthenticated ? 'Open Workspace' : 'Register Standard Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Administrator / User Sign In
              </Link>
            </div>

            {/* Live Health Status Pill */}
            <div className="mt-8 inline-flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs">
              <Activity className="h-4 w-4 text-indigo-300" />
              <span className="text-slate-300">API Status:</span>
              {health.loading ? (
                <span className="font-medium text-slate-200">Checking backend...</span>
              ) : health.status === 'UP' ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Online · MongoDB {health.database}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  Backend Offline / Connecting
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
                Enforced Security Guarantees
              </h2>
              <div className="mt-5 space-y-4">
                {[
                  {
                    icon: ShieldAlert,
                    title: 'Irreversible by Standard Users',
                    desc: 'Revoked users cannot self-restore via UI, API calls, or JWT manipulation.'
                  },
                  {
                    icon: Database,
                    title: 'Live MongoDB Verification',
                    desc: 'Every request re-verifies role and accessStatus directly against MongoDB.'
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Complete Audit Trail',
                    desc: 'Every grant, revocation, and restoration logs admin identity, timestamp, and remarks.'
                  }
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-3.5 rounded-xl bg-navy-950/60 p-4">
                      <div className="rounded-lg bg-indigo-500/20 p-2 text-indigo-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Capabilities Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-20">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Role-Based Access Governance
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
            Strict separation of duties enforced at both Spring Security filter chains and backend service layers.
          </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-slate-100 p-3 text-navy-900">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">USER Role</h3>
                <p className="text-xs font-medium text-slate-500">Provisioned via public registration</p>
              </div>
            </div>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                'Register an account (strictly locked to USER role)',
                'Log in with BCrypt-verified credentials',
                'View real-time GRANTED / REVOKED access status from MongoDB',
                'Inspect revocation administrator details, date, and remarks',
                'Restricted operations automatically blocked when REVOKED'
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-8 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-600 p-3 text-white">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">ADMIN Role</h3>
                <p className="text-xs font-medium text-indigo-700">Provisioned via secure environment config</p>
              </div>
            </div>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                'View real-time user and revocation statistics dashboard',
                'Search and filter all registered users by name, email, role, or status',
                'Grant, revoke, or restore user access with audit remarks',
                'Inspect full chronological access history per user and globally',
                'Protected against unauthorized elevation or self-revocation'
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
        AccessGuard · Access Revocation Management System (FSD-34) · Spring Boot + MongoDB Atlas + React
      </footer>
    </div>
  );
}
