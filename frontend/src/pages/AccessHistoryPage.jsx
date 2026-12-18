import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Filter, History, RefreshCw } from 'lucide-react';
import { adminApi } from '../api/services';
import AppShell from '../components/AppShell';
import { AccessStatusBadge, ActionBadge, RoleBadge } from '../components/StatusBadge';
import { formatDateTime } from '../utils/formatters';

export default function AccessHistoryPage() {
  const { id } = useParams();
  const isUserSpecific = Boolean(id);

  const [targetUser, setTargetUser] = useState(null);
  const [entries, setEntries] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (isUserSpecific) {
        const res = await adminApi.getUserHistory(id);
        setTargetUser(res.user);
        setEntries(res.history || []);
      } else {
        setTargetUser(null);
        const params = actionFilter ? { action: actionFilter } : {};
        const res = await adminApi.getAllHistory(params);
        setEntries(res || []);
      }
    } catch (err) {
      setError(err?.normalized?.message || 'Unable to load access history.');
    } finally {
      setLoading(false);
    }
  }, [id, isUserSpecific, actionFilter]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <AppShell
      title={isUserSpecific ? 'User Access History' : 'System Access History'}
      subtitle={
        isUserSpecific
          ? 'Complete audit trail for a specific user account'
          : 'Immutable administrative audit log across all accounts'
      }
    >
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Users
            </Link>
            {isUserSpecific && (
              <Link
                to="/admin/history"
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <History className="h-3.5 w-3.5" />
                View Global Audit Log
              </Link>
            )}
          </div>

          <div className="flex items-center gap-3">
            {!isUserSpecific && (
              <div className="relative">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <select
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">All Actions</option>
                  <option value="REVOKE">REVOKE</option>
                  <option value="RESTORE">RESTORE</option>
                  <option value="GRANT">GRANT</option>
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={loadHistory}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {targetUser && (
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Audited Account
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">{targetUser.name}</h2>
              <p className="text-sm text-slate-500">{targetUser.email}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <RoleBadge role={targetUser.role} />
              <AccessStatusBadge status={targetUser.accessStatus} />
            </div>
          </div>
        )}

        {error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
            <p className="font-semibold">Error loading audit records</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">
                Audit Events ({entries.length})
              </h3>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
              </div>
            ) : entries.length === 0 ? (
              <div className="px-6 py-14 text-center text-sm text-slate-500">
                No access history entries found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">Target User</th>
                      <th className="px-6 py-3.5">Action</th>
                      <th className="px-6 py-3.5">Status Change</th>
                      <th className="px-6 py-3.5">Performed By</th>
                      <th className="px-6 py-3.5">Remarks</th>
                      <th className="px-6 py-3.5">Date & Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {entries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-4">
                          <Link
                            to={`/admin/users/${entry.targetUserId}/history`}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {entry.targetUserName}
                          </Link>
                          <p className="text-xs text-slate-500">{entry.targetUserEmail}</p>
                        </td>
                        <td className="px-6 py-4">
                          <ActionBadge action={entry.action} />
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-xs font-medium text-slate-600">
                          {entry.previousStatus} → {entry.newStatus}
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-xs font-semibold text-slate-800">{entry.performedByName}</p>
                          <p className="text-xs text-slate-500">{entry.performedBy}</p>
                        </td>
                        <td className="max-w-xs px-6 py-4 text-xs text-slate-600">{entry.remarks}</td>
                        <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                          {formatDateTime(entry.timestamp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
