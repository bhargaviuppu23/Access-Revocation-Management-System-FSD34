import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, ShieldOff, X } from 'lucide-react';

const ACTION_CONFIG = {
  REVOKE: {
    title: 'Revoke User Access',
    description:
      'Revoking access immediately blocks this user from restricted operations. Only an administrator can restore access later.',
    confirmLabel: 'Confirm Revocation',
    buttonClass: 'bg-rose-600 hover:bg-rose-700 focus:ring-rose-500',
    iconWrap: 'bg-rose-100 text-rose-600',
    Icon: ShieldOff,
    defaultPlaceholder: 'Reason for revoking access (e.g., Policy review, Offboarding)...'
  },
  RESTORE: {
    title: 'Restore Revoked Access',
    description:
      'Restoring access will reinstate this account to GRANTED status and record the restoration event in the audit log.',
    confirmLabel: 'Restore Access',
    buttonClass: 'bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500',
    iconWrap: 'bg-indigo-100 text-indigo-600',
    Icon: RotateCcw,
    defaultPlaceholder: 'Reason for restoring access (e.g., Verification completed)...'
  },
  GRANT: {
    title: 'Grant User Access',
    description:
      'Granting access transitions this user to active GRANTED status and records an audit event.',
    confirmLabel: 'Grant Access',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500',
    iconWrap: 'bg-emerald-100 text-emerald-600',
    Icon: CheckCircle2,
    defaultPlaceholder: 'Optional administrative remarks...'
  }
};

export default function ActionConfirmModal({
  open,
  action,
  targetUser,
  submitting,
  onClose,
  onConfirm
}) {
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (open) setRemarks('');
  }, [open, action, targetUser]);

  if (!open || !targetUser || !action) return null;

  const config = ACTION_CONFIG[action] || ACTION_CONFIG.REVOKE;
  const Icon = config.Icon || AlertTriangle;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(remarks.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="animate-fade-in w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-6">
          <div className="flex items-center gap-3">
            <div className={`rounded-xl p-2.5 ${config.iconWrap}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">{config.title}</h3>
              <p className="text-xs text-slate-500">{targetUser.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
            <p className="font-medium text-slate-900">{targetUser.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{config.description}</p>
          </div>

          <div>
            <label htmlFor="action-remarks" className="block text-sm font-medium text-slate-700">
              Audit Remarks <span className="text-slate-400">(optional)</span>
            </label>
            <textarea
              id="action-remarks"
              rows={3}
              maxLength={500}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={config.defaultPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 ${config.buttonClass}`}
            >
              {submitting ? 'Processing...' : config.confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
