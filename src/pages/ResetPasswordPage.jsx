import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { useOptionalAuth } from '../hooks/useAuth.js';
import { signOutUser, updateAccountPassword } from '../auth/authService.js';
import { evaluatePasswordStrength } from '../auth/authValidation.js';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isInitializing, authError } = useOptionalAuth();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    return () => {
      setNewPassword('');
      setConfirmPassword('');
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !isAuthenticated) return;

    const pwdCheck = evaluatePasswordStrength(newPassword);
    if (!pwdCheck.valid) {
      setError(pwdCheck.feedback);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await updateAccountPassword({ newPassword });
      setNewPassword('');
      setConfirmPassword('');
      if (revokeOtherSessions) {
        await signOutUser({ scope: 'others' }).catch(() => {});
      }
      setCompleted(true);
    } catch (err) {
      setError(err?.message || 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Set a strong password for your AlgoLens account."
    >
      {isInitializing ? (
        <div className="flex items-center gap-2 text-xs text-[#8B949E] light:text-slate-600 py-4">
          <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
          <span>Verifying your recovery session...</span>
        </div>
      ) : completed ? (
        <div className="space-y-4">
          <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-300 light:text-emerald-800">
              <CheckCircle2 className="w-4 h-4" />
              <span>Password updated successfully</span>
            </div>
            <p className="text-[#8B949E] light:text-slate-700">
              Your new password is active. Continue to your workspace or review your security settings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => navigate('/', { replace: true })}
              className="px-4 py-2 rounded-lg bg-cyan-500 text-[#0D1117] font-bold"
            >
              Go to Overview
            </button>
            <Link
              to="/account/security"
              className="px-4 py-2 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800 font-medium"
            >
              Account Security
            </Link>
          </div>
        </div>
      ) : !isAuthenticated ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 light:text-amber-900">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400 light:text-amber-700" />
            <div className="space-y-1">
              <div className="font-semibold">Verified recovery session required</div>
              <p className="leading-relaxed">
                {authError ||
                  'Open the password recovery link sent to your email, or request a new recovery email on the Forgot Password page before setting a new password.'}
              </p>
            </div>
          </div>
          <Link
            to="/forgot-password"
            className="inline-flex items-center px-4 py-2 rounded-lg bg-cyan-500 text-[#0D1117] text-xs font-bold"
          >
            Request password recovery
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <PasswordField
            id="reset-new-password"
            label="New password"
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            placeholder="At least 8 characters (12+ recommended)"
            hint="Minimum 8 characters (12+ recommended). Avoid common passwords."
            showStrength
            disabled={loading}
          />
          <PasswordField
            id="reset-confirm-password"
            label="Confirm new password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            disabled={loading}
            error={
              confirmPassword && newPassword !== confirmPassword
                ? 'Passwords do not match.'
                : null
            }
          />

          <label className="flex items-center gap-2 text-xs text-[#8B949E] light:text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={revokeOtherSessions}
              onChange={(e) => setRevokeOtherSessions(e.target.checked)}
              className="w-4 h-4 rounded border-[#30363D] text-cyan-500 accent-cyan-500"
            />
            <span>Sign out other active sessions after changing password</span>
          </label>

          <AuthFeedback type="error" message={error} />

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-[#0D1117] text-xs font-bold transition-colors algolens-press"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Updating password...' : 'Save new password'}</span>
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
