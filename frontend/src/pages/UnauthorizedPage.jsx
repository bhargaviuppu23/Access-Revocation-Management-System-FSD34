import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const homePath = isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/';

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="mt-5 text-xs font-bold uppercase tracking-widest text-rose-600">HTTP 403</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Unauthorized Access</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          You do not have the required administrator privileges to access this resource. All administrative actions are strictly enforced on the backend.
        </p>
        <Link
          to={homePath}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Return to Safe Workspace
        </Link>
      </div>
    </div>
  );
}
