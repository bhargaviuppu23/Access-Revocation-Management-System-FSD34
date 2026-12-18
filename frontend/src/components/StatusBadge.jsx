import { CheckCircle2, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';

export function AccessStatusBadge({ status }) {
  const isGranted = status === 'GRANTED';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        isGranted
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
          : 'bg-rose-50 text-rose-700 ring-rose-600/20'
      }`}
    >
      {isGranted ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
      {status}
    </span>
  );
}

export function RoleBadge({ role }) {
  const isAdmin = role === 'ADMIN';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        isAdmin
          ? 'bg-indigo-50 text-indigo-700 ring-indigo-600/20'
          : 'bg-slate-100 text-slate-700 ring-slate-500/20'
      }`}
    >
      {isAdmin ? <ShieldCheck className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
      {role}
    </span>
  );
}

export function ActionBadge({ action }) {
  const styles = {
    GRANT: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    RESTORE: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    REVOKE: 'bg-rose-50 text-rose-700 ring-rose-600/20'
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        styles[action] || 'bg-slate-100 text-slate-700 ring-slate-500/20'
      }`}
    >
      {action}
    </span>
  );
}
