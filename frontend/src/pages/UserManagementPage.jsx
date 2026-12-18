import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Filter,
  History,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldOff
} from 'lucide-react';
import { adminApi } from '../api/services';
import ActionConfirmModal from '../components/ActionConfirmModal';
import AppShell from '../components/AppShell';
import { AccessStatusBadge, RoleBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateOnly } from '../utils/formatters';

export default function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [modalState, setModalState] = useState({ open: false, action: null, targetUser: null });
  const [submittingAction, setSubmittingAction] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (roleFilter) params.role = roleFilter;
      const data = await adminApi.getUsers(params);
      setUsers(data);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Failed to Load Users',
        message: err?.normalized?.message || 'Could not load user directory.'
      });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, roleFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const openModal = (action, targetUser) => {
    setModalState({ open: true, action, targetUser });
  };

  const closeModal = () => {
    if (!submittingAction) {
      setModalState({ open: false, action: null, targetUser: null });
    }
  };

  const handleConfirmAction = async (remarks) => {
    const { action, targetUser } = modalState;
    if (!action || !targetUser) return;

    setSubmittingAction(true);
    try {
      let updatedUser;
      if (action === 'REVOKE') {
        updatedUser = await adminApi.revokeAccess(targetUser.id, remarks);
      } else if (action === 'RESTORE') {
        updatedUser = await adminApi.restoreAccess(targetUser.id, remarks);
      } else {
        updatedUser = await adminApi.grantAccess(targetUser.id, remarks);
      }

      setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
      showToast({
        variant: 'success',
        title: `Access ${action === 'REVOKE' ? 'Revoked' : action === 'RESTORE' ? 'Restored' : 'Granted'}`,
        message: `${updatedUser.name}'s access status is now ${updatedUser.accessStatus}.`
      });
      setModalState({ open: false, action: null, targetUser: null });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Action Failed',
        message: err?.normalized?.message || 'Unable to update user access.'
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  return (
    <AppShell
      title="User Management"
      subtitle="Search registered users, inspect access state, and enforce grant/revocation/restoration policies"
    >
      <div className="space-y-6 animate-fade-in">
        {/* Search & Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by user name or email..."
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="relative md:col-span-2">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Statuses</option>
                <option value="GRANTED">GRANTED</option>
                <option value="REVOKED">REVOKED</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Roles</option>
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="button"
                onClick={fetchUsers}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">
              Registered Accounts ({users.length})
            </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
            </div>
          ) : users.length === 0 ? (
            <div className="px-6 py-14 text-center text-sm text-slate-500">
              No users matched your current search or filter criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">User</th>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5">Access Status</th>
                    <th className="px-6 py-3.5">Registered</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    const isRevoked = u.accessStatus === 'REVOKED';
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{u.name}</span>
                            {isSelf && (
                              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                                You
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-6 py-4">
                          <RoleBadge role={u.role} />
                        </td>
                        <td className="px-6 py-4">
                          <AccessStatusBadge status={u.accessStatus} />
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                          {formatDateOnly(u.createdAt)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {!isSelf && !isRevoked && (
                              <button
                                type="button"
                                onClick={() => openModal('REVOKE', u)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                              >
                                <ShieldOff className="h-3.5 w-3.5" />
                                Revoke
                              </button>
                            )}

                            {!isSelf && isRevoked && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openModal('RESTORE', u)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  Restore
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openModal('GRANT', u)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Grant
                                </button>
                              </>
                            )}

                            <Link
                              to={`/admin/users/${u.id}/history`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              <History className="h-3.5 w-3.5" />
                              History
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ActionConfirmModal
        open={modalState.open}
        action={modalState.action}
        targetUser={modalState.targetUser}
        submitting={submittingAction}
        onClose={closeModal}
        onConfirm={handleConfirmAction}
      />
    </AppShell>
  );
}
