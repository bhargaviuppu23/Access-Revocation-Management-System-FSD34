import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { userApi } from '../api/services';
import AppShell from '../components/AppShell';
import { AccessStatusBadge, ActionBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export default function UserDashboardPage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [protectedCheckResult, setProtectedCheckResult] = useState(null);
  const [checkingProtected, setCheckingProtected] = useState(false);

  const loadAccessStatus = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const data = await userApi.getMyAccessStatus();
      setStatusData(data);
      await refreshUser();
    } catch (err) {
      setError(err?.normalized?.message || 'Failed to retrieve your access status.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshUser]);

  useEffect(() => {
    loadAccessStatus(false);
  }, [loadAccessStatus]);

  const handleTestProtectedOperation = async () => {
    setCheckingProtected(true);
    try {
      const res = await userApi.verifyProtectedAccess();
      setProtectedCheckResult({ ok: true, message: res.message, timestamp: res.verifiedAt });
      showToast({
        variant: 'success',
        title: 'Operation Permitted',
        message: res.message
      });
    } catch (err) {
      const message = err?.normalized?.message || 'Protected operation blocked.';
      setProtectedCheckResult({ ok: false, message, timestamp: new Date().toISOString() });
      showToast({
        variant: 'error',
        title: 'Operation Blocked (403)',
        message
      });
    } finally {
      setCheckingProtected(false);
    }
  };

  const isRevoked = statusData?.accessStatus === 'REVOKED';

  return (
    <AppShell
      title="User Access Dashboard"
      subtitle="Live access status and revocation audit information retrieved from MongoDB"
    >
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
            <p className="text-sm text-slate-500">Fetching live access status...</p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
          <p className="font-semibold">Unable to load access status</p>
          <p className="mt-1 text-sm">{error}</p>
          <button
            type="button"
            onClick={() => loadAccessStatus(true)}
            className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* Welcome Banner */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Authenticated Session
              </p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                Welcome, {statusData.name}
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">{statusData.email}</p>
            </div>

            <div className="flex items-center gap-3">
              <AccessStatusBadge status={statusData.accessStatus} />
              <button
                type="button"
                onClick={() => loadAccessStatus(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh Status
              </button>
            </div>
          </div>

          {/* Critical Access Status Card */}
          <div
            className={`rounded-2xl border p-6 shadow-sm ${
              isRevoked
                ? 'border-rose-300 bg-gradient-to-br from-rose-50 to-white'
                : 'border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-white'
            }`}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-4">
                <div
                  className={`rounded-2xl p-3.5 ${
                    isRevoked ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'
                  }`}
                >
                  {isRevoked ? (
                    <ShieldAlert className="h-7 w-7" />
                  ) : (
                    <ShieldCheck className="h-7 w-7" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-lg font-bold text-slate-900">
                      Current Access Status: {statusData.accessStatus}
                    </h3>
                    <AccessStatusBadge status={statusData.accessStatus} />
                  </div>
                  <p
                    className={`mt-2 max-w-2xl text-sm leading-relaxed ${
                      isRevoked ? 'font-medium text-rose-900' : 'text-slate-600'
                    }`}
                  >
                    {statusData.statusMessage}
                  </p>
                  {isRevoked && (
                    <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-800">
                      <Lock className="h-3.5 w-3.5 text-rose-600" />
                      Self-restoration is disabled by policy. Contact an administrator to request restoration.
                    </div>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={handleTestProtectedOperation}
                  disabled={checkingProtected}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:opacity-60 ${
                    isRevoked
                      ? 'bg-slate-800 hover:bg-slate-900'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {checkingProtected ? 'Verifying...' : 'Test Protected Operation'}
                </button>
              </div>
            </div>

            {protectedCheckResult && (
              <div
                className={`mt-4 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
                  protectedCheckResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {protectedCheckResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{protectedCheckResult.message}</span>
              </div>
            )}
          </div>

          {/* Account Metadata Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <UserCheck className="h-4 w-4 text-indigo-600" />
                Assigned Role
              </div>
              <p className="mt-2 text-lg font-bold text-slate-900">{statusData.role}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Calendar className="h-4 w-4 text-indigo-600" />
                Account Created
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {formatDateTime(statusData.createdAt)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Clock className="h-4 w-4 text-indigo-600" />
                Last Updated
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {formatDateTime(statusData.updatedAt)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <ShieldAlert className="h-4 w-4 text-indigo-600" />
                Last Action By
              </div>
              <p className="mt-2 truncate text-sm font-semibold text-slate-900">
                {statusData.lastChangedBy || 'No admin changes yet'}
              </p>
              {statusData.lastRemarks && (
                <p className="mt-1 truncate text-xs text-slate-500" title={statusData.lastRemarks}>
                  {statusData.lastRemarks}
                </p>
              )}
            </div>
          </div>

          {/* Personal Access History */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">Access Revocation & Change History</h3>
              <p className="text-xs text-slate-500">
                Chronological record of administrative changes applied to your account
              </p>
            </div>

            {statusData.history?.length ? (
              <div className="divide-y divide-slate-100">
                {statusData.history.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <ActionBadge action={item.action} />
                        <span className="text-xs font-medium text-slate-600">
                          {item.previousStatus} → {item.newStatus}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900">{item.remarks}</p>
                      <p className="text-xs text-slate-500">
                        Performed by <span className="font-medium text-slate-700">{item.performedBy}</span>
                      </p>
                    </div>
                    <div className="text-xs font-medium text-slate-500 sm:text-right">
                      {formatDateTime(item.timestamp)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                No access revocations or administrative status changes have been recorded on your account.
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
