import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  History,
  RefreshCw,
  ShieldAlert,
  Users
} from 'lucide-react';
import { adminApi } from '../api/services';
import AppShell from '../components/AppShell';
import { ActionBadge } from '../components/StatusBadge';
import { formatDateTime } from '../utils/formatters';

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const data = await adminApi.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err?.normalized?.message || 'Failed to load administrator dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  const statCards = dashboard
    ? [
        {
          label: 'Total Users',
          value: dashboard.totalUsers,
          subtext: `${dashboard.standardUsers} USER · ${dashboard.adminUsers} ADMIN`,
          icon: Users,
          accent: 'bg-indigo-50 text-indigo-600'
        },
        {
          label: 'Active Users',
          value: dashboard.activeUsers,
          subtext: 'Access status: GRANTED',
          icon: CheckCircle2,
          accent: 'bg-emerald-50 text-emerald-600'
        },
        {
          label: 'Revoked Users',
          value: dashboard.revokedUsers,
          subtext: 'Blocked from restricted ops',
          icon: ShieldAlert,
          accent: 'bg-rose-50 text-rose-600'
        },
        {
          label: 'Recent Access Changes',
          value: dashboard.recentChanges?.length || 0,
          subtext: 'Latest 20 audit events',
          icon: Activity,
          accent: 'bg-slate-100 text-navy-900'
        }
      ]
    : [];

  return (
    <AppShell
      title="Administrator Dashboard"
      subtitle="Organization-wide access statistics and recent governance activity"
    >
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
            <p className="text-sm text-slate-500">Loading dashboard metrics...</p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
          <p className="font-semibold">Unable to load dashboard</p>
          <p className="mt-1 text-sm">{error}</p>
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3">
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Users className="h-4 w-4" />
                Manage Users
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/admin/history"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <History className="h-4 w-4" />
                Full Audit Log
              </Link>
            </div>

            <button
              type="button"
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Stats Grid */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-200"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">{card.label}</span>
                    <div className={`rounded-xl p-2.5 ${card.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{card.subtext}</p>
                </div>
              );
            })}
          </div>

          {/* Recent Access Changes */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Recent Access Changes</h2>
                <p className="text-xs text-slate-500">
                  Real-time audit events persisted in MongoDB `access_history`
                </p>
              </div>
              <Link
                to="/admin/history"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                View all →
              </Link>
            </div>

            {dashboard.recentChanges?.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">Target User</th>
                      <th className="px-6 py-3.5">Action</th>
                      <th className="px-6 py-3.5">Transition</th>
                      <th className="px-6 py-3.5">Performed By</th>
                      <th className="px-6 py-3.5">Remarks</th>
                      <th className="px-6 py-3.5">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dashboard.recentChanges.map((entry) => (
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
                        <td className="px-6 py-4 text-xs font-medium text-slate-600">
                          {entry.previousStatus} → {entry.newStatus}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-700">{entry.performedBy}</td>
                        <td className="max-w-xs truncate px-6 py-4 text-xs text-slate-600" title={entry.remarks}>
                          {entry.remarks}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                          {formatDateTime(entry.timestamp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-6 py-12 text-center text-sm text-slate-500">
                No access control events recorded yet. Manage users to grant, revoke, or restore access.
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
