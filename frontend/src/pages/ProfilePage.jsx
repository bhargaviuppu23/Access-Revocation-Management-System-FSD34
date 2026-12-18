import { useEffect, useState } from 'react';
import { Calendar, Lock, Mail, Save, ShieldAlert, User } from 'lucide-react';
import { userApi } from '../api/services';
import AppShell from '../components/AppShell';
import { AccessStatusBadge, RoleBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(user);
  const [name, setName] = useState(user?.name || '');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    userApi
      .getMe()
      .then((data) => {
        if (active) {
          setProfile(data);
          setName(data.name || '');
        }
      })
      .catch((err) => {
        if (active) setErrorMessage(err?.normalized?.message || 'Unable to load profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSaving(true);

    try {
      const updated = await userApi.updateProfile({ name: name.trim() });
      setProfile(updated);
      await refreshUser();
      showToast({
        variant: 'success',
        title: 'Profile Updated',
        message: 'Your display name has been persisted to MongoDB.'
      });
    } catch (err) {
      const msg = err?.normalized?.message || 'Unable to update profile.';
      setErrorMessage(msg);
      showToast({
        variant: 'error',
        title: err?.normalized?.status === 403 ? 'Blocked by Revocation Policy' : 'Update Failed',
        message: msg
      });
    } finally {
      setSaving(false);
    }
  };

  const isRevoked = profile?.accessStatus === 'REVOKED';

  return (
    <AppShell
      title="My Profile"
      subtitle="Account identity details and access status fetched directly from MongoDB"
    >
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 animate-fade-in">
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-lg font-bold text-white">
                  {(profile?.name || 'U').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{profile?.name}</h2>
                  <p className="text-sm text-slate-500">{profile?.email}</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <RoleBadge role={profile?.role} />
                <AccessStatusBadge status={profile?.accessStatus} />
              </div>

              <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-slate-500">
                    <Mail className="h-4 w-4" /> Email
                  </span>
                  <span className="font-medium text-slate-900">{profile?.email}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-slate-500">
                    <Calendar className="h-4 w-4" /> Created
                  </span>
                  <span className="font-medium text-slate-900">{formatDateTime(profile?.createdAt)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-slate-500">
                    <Calendar className="h-4 w-4" /> Updated
                  </span>
                  <span className="font-medium text-slate-900">{formatDateTime(profile?.updatedAt)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Profile Settings</h3>
              <p className="mt-1 text-xs text-slate-500">
                Updating profile settings requires active GRANTED access enforced on the backend.
              </p>

              {isRevoked && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    Your account is currently REVOKED. Any attempt to save profile modifications is rejected by the backend with HTTP 403 Forbidden.
                  </span>
                </div>
              )}

              {errorMessage && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">
                    Display Name
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="profile-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Email Address</label>
                  <input
                    type="email"
                    disabled
                    value={profile?.email || ''}
                    className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
