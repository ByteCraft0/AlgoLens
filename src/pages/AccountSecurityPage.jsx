import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, KeyRound, LogOut, Trash2, Loader2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useOptionalAuth } from '../hooks/useAuth.js';
import { getCaptchaConfig } from '../auth/captchaConfig.js';
import { BentoCard } from '../components/ui/SurfacePrimitives.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { StaySignedInCheckbox } from '../components/auth/StaySignedInCheckbox.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { OTPInput } from '../components/auth/OTPInput.jsx';
import { TurnstileWidget } from '../components/auth/TurnstileWidget.jsx';
import {
  reauthenticateSessionWithPassword,
  requestSessionReauthOtp,
  updateAccountPassword,
  verifyOtpCode,
} from '../auth/authService.js';
import { deleteUserAccount } from '../services/cloudSyncService.js';
import { evaluatePasswordStrength } from '../auth/authValidation.js';

export function AccountSecurityPage() {
  const navigate = useNavigate();
  const {
    configured,
    isAuthenticated,
    user,
    staySignedIn,
    updateStaySignedIn,
    hydrateAuthenticatedUser,
    signOut,
  } = useOptionalAuth();

  const captchaConfig = useMemo(() => getCaptchaConfig(), []);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [showReauthPanel, setShowReauthPanel] = useState(false);
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthPendingOtp, setReauthPendingOtp] = useState(null);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [reauthCaptchaToken, setReauthCaptchaToken] = useState(null);
  const [reauthCaptchaResetKey, setReauthCaptchaResetKey] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const resetReauthCaptcha = () => {
    setReauthCaptchaToken(null);
    setReauthCaptchaResetKey((k) => k + 1);
  };

  useEffect(() => {
    return () => {
      setNewPassword('');
      setConfirmPassword('');
      setReauthPassword('');
    };
  }, []);

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-4">
        <BentoCard className="p-6 space-y-3">
          <h1 className="text-xl font-bold text-[#E6EDF3] light:text-slate-900">
            Security &amp; Sessions
          </h1>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            Sign in to manage passwords, session persistence, and account deletion.
          </p>
          {configured && (
            <Link
              to="/login?returnTo=/account/security"
              className="inline-flex px-4 py-2 rounded-lg bg-cyan-500 text-[#0D1117] text-xs font-bold"
            >
              Sign in
            </Link>
          )}
        </BentoCard>
      </div>
    );
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwdLoading) return;
    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.valid) {
      setFeedback({ type: 'error', message: strength.feedback });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'Passwords do not match.' });
      return;
    }
    setPwdLoading(true);
    setFeedback(null);
    try {
      await updateAccountPassword({ newPassword });
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({
        type: 'success',
        message: 'Password updated. Passwords are stored exclusively as salted one-way hashes by Supabase Auth.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to update password.' });
    } finally {
      setPwdLoading(false);
    }
  };

  const handleSignOutScope = async (scope) => {
    setFeedback(null);
    const res = await signOut({ scope });
    if (res?.error) {
      setFeedback({ type: 'error', message: res.error });
      return;
    }
    if (scope === 'others') {
      setFeedback({
        type: 'success',
        message: 'Signed out of other active sessions. Note: already-issued short-lived access tokens remain valid until their configured expiration window.',
      });
    } else {
      navigate('/', { replace: true });
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deleting || deleteConfirmText !== 'DELETE_MY_ACCOUNT') return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteUserAccount({
        userId: user.id,
        confirmPhrase: deleteConfirmText,
      });
      await signOut({ scope: 'local' });
      navigate('/', { replace: true });
    } catch (err) {
      if (err?.code === 'reauth_required') {
        setShowReauthPanel(true);
      }
      setFeedback({
        type: 'error',
        message:
          err?.message ||
          'Account deletion failed. Ensure the `delete-account` Edge Function is deployed and your sign-in is recent.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleReauthWithPassword = async (e) => {
    e.preventDefault();
    if (reauthBusy || !reauthPassword) return;
    if (captchaConfig.enabled && captchaConfig.misconfigured) {
      setFeedback({ type: 'error', message: captchaConfig.error });
      return;
    }
    if (captchaConfig.enabled && !reauthCaptchaToken) {
      setFeedback({
        type: 'error',
        message: 'Complete the security verification check before verifying your password.',
      });
      return;
    }
    setReauthBusy(true);
    setFeedback(null);
    try {
      const nextSession = await reauthenticateSessionWithPassword({
        user,
        password: reauthPassword,
        captchaToken: reauthCaptchaToken,
      });
      setReauthPassword('');
      if (nextSession) {
        await hydrateAuthenticatedUser(nextSession);
      }
      setShowReauthPanel(false);
      setFeedback({
        type: 'success',
        message: 'Identity re-verified for this session. You may now confirm permanent account deletion.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to verify password.' });
    } finally {
      setReauthBusy(false);
      if (captchaConfig.enabled) resetReauthCaptcha();
    }
  };

  const handleRequestReauthOtp = async (overrideCaptchaToken) => {
    if (reauthBusy) return;
    const isOtpResend = typeof overrideCaptchaToken === 'string';
    const tokenToUse = isOtpResend ? overrideCaptchaToken : reauthCaptchaToken;
    if (captchaConfig.enabled && captchaConfig.misconfigured) {
      if (isOtpResend) throw new Error(captchaConfig.error);
      setFeedback({ type: 'error', message: captchaConfig.error });
      return;
    }
    if (captchaConfig.enabled && !tokenToUse) {
      const msg = 'Complete the security verification check before requesting a verification code.';
      if (isOtpResend) throw new Error(msg);
      setFeedback({ type: 'error', message: msg });
      return;
    }
    setReauthBusy(true);
    setFeedback(null);
    try {
      const res = await requestSessionReauthOtp({
        user,
        captchaToken: tokenToUse,
      });
      setReauthPendingOtp({
        channel: res.channel,
        contact: res.contact,
        type: res.verifyType,
      });
    } catch (err) {
      if (isOtpResend) throw err;
      setFeedback({ type: 'error', message: err?.message || 'Unable to send verification code.' });
    } finally {
      setReauthBusy(false);
      if (captchaConfig.enabled) resetReauthCaptcha();
    }
  };

  const handleVerifyReauthOtp = async (token) => {
    if (!reauthPendingOtp || reauthBusy) return;
    setReauthBusy(true);
    setFeedback(null);
    try {
      const res = await verifyOtpCode({
        channel: reauthPendingOtp.channel,
        contact: reauthPendingOtp.contact,
        token,
        type: reauthPendingOtp.type,
      });
      if (res.session) {
        await hydrateAuthenticatedUser(res.session);
      }
      setReauthPendingOtp(null);
      setShowReauthPanel(false);
      setFeedback({
        type: 'success',
        message: 'Identity re-verified via one-time code. You may now confirm permanent account deletion.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'OTP verification failed.' });
    } finally {
      setReauthBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2B313A] light:border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 light:text-cyan-700 mb-1">
            <Shield className="w-4 h-4" />
            <span>Authentication &amp; Session Controls</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Security &amp; Sessions
          </h1>
        </div>
        <Link
          to="/account/settings"
          className="px-3 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-300 text-xs text-[#E6EDF3] light:text-slate-800 self-start sm:self-auto"
        >
          ← Back to Account Settings
        </Link>
      </div>

      {feedback && <AuthFeedback type={feedback.type} message={feedback.message} />}

      {/* 1. Password management */}
      <BentoCard className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-cyan-400 light:text-cyan-700" />
          <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
            Password Management
          </h2>
        </div>
        <p className="text-xs text-[#8B949E] light:text-slate-600">
          Set or change your password. AlgoLens cannot view or retrieve existing passwords.
        </p>

        <form onSubmit={handlePasswordSubmit} className="space-y-3 max-w-md">
          <PasswordField
            id="security-new-password"
            label="New password"
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            showStrength
            disabled={pwdLoading}
          />
          <PasswordField
            id="security-confirm-password"
            label="Confirm new password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            placeholder="Re-enter new password"
            disabled={pwdLoading}
            error={
              confirmPassword && newPassword !== confirmPassword
                ? 'Passwords do not match.'
                : null
            }
          />
          <button
            type="submit"
            disabled={pwdLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-bold disabled:opacity-50"
          >
            {pwdLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{pwdLoading ? 'Updating...' : 'Update password'}</span>
          </button>
        </form>
      </BentoCard>

      {/* 2. Session Persistence & Revocation */}
      <BentoCard className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
          Current Session &amp; Persistence
        </h2>

        <StaySignedInCheckbox
          checked={staySignedIn}
          onChange={(checked) => updateStaySignedIn(checked)}
        />

        <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 p-3 text-[11px] text-[#8B949E] light:text-slate-600 space-y-1">
          <div>
            Storage scope:{' '}
            <strong className="font-mono text-[#E6EDF3] light:text-slate-900">
              {staySignedIn ? 'Persistent (localStorage)' : 'Session-only (sessionStorage)'}
            </strong>
          </div>
          <p>
            Note: Revoking sessions invalidates refresh tokens immediately, though already-issued JWT access tokens may remain valid until their short expiration window elapses.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => handleSignOutScope('local')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800 hover:bg-[#1C2128] light:hover:bg-slate-100"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out this browser</span>
          </button>
          <button
            type="button"
            onClick={() => handleSignOutScope('others')}
            className="px-3.5 py-2 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800 hover:bg-[#1C2128] light:hover:bg-slate-100"
          >
            Sign out other sessions
          </button>
          <button
            type="button"
            onClick={() => handleSignOutScope('global')}
            className="px-3.5 py-2 rounded-lg border border-amber-500/40 text-amber-300 light:text-amber-800 hover:bg-amber-500/10"
          >
            Sign out everywhere
          </button>
        </div>
      </BentoCard>

      {/* 3. Server-Side Permanent Account Deletion */}
      <BentoCard className="p-5 space-y-4 border-red-500/30">
        <div className="flex items-center gap-2 text-red-400 light:text-red-700">
          <AlertTriangle className="w-4 h-4" />
          <h2 className="text-sm font-semibold">Delete Account Permanently</h2>
        </div>

        <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
          Deleting your account executes a protected server-side Edge Function (<code className="font-mono">delete-account</code>) that requires an active session, session-bound recent authentication (within 15 minutes), typing <code className="font-mono">DELETE_MY_ACCOUNT</code>, and a short-lived single-use server authorization token. It removes your profile, synchronized preferences, algorithm progress, saved bookmarks, learning activity, avatar files, and authentication record, and clears this browser&apos;s session and account-scoped cache. Because the current Supabase Free plan does not include user-accessible scheduled database backups or Point-in-Time Recovery, permanent deletion is irreversible with no managed recovery guarantees; provider-internal retention and SMTP logs remain governed by third-party provider policies, and local storage on other devices is not remotely erased.
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setReauthCaptchaToken(null);
              setShowReauthPanel((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800 hover:bg-[#1C2128] light:hover:bg-slate-100"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
            <span>{showReauthPanel ? 'Hide identity re-verification' : 'Re-verify identity before deletion'}</span>
          </button>
        </div>

        {showReauthPanel && (
          <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 p-4 space-y-3 max-w-md text-xs">
            <div className="font-semibold text-[#E6EDF3] light:text-slate-900">
              Confirm recent authentication for this session
            </div>
            <p className="text-[11px] text-[#8B949E] light:text-slate-600">
              Both password and passwordless accounts can re-verify using a one-time code sent to your verified contact, or by entering your current password.
            </p>

            {reauthPendingOtp ? (
              <OTPInput
                channel={reauthPendingOtp.channel}
                contact={reauthPendingOtp.contact}
                onVerify={handleVerifyReauthOtp}
                onResend={(token) => handleRequestReauthOtp(token)}
                onChangeContact={() => setReauthPendingOtp(null)}
                isVerifying={reauthBusy}
              />
            ) : (
              <div className="space-y-3">
                {captchaConfig.enabled &&
                  (captchaConfig.misconfigured ? (
                    <AuthFeedback type="error" message={captchaConfig.error} />
                  ) : (
                    <TurnstileWidget
                      siteKey={captchaConfig.siteKey}
                      action="reauth"
                      onTokenChange={setReauthCaptchaToken}
                      resetSignal={reauthCaptchaResetKey}
                      disabled={reauthBusy}
                      compact
                    />
                  ))}

                <button
                  type="button"
                  disabled={
                    reauthBusy ||
                    !user?.email ||
                    (captchaConfig.enabled && (captchaConfig.misconfigured || !reauthCaptchaToken))
                  }
                  onClick={() => handleRequestReauthOtp()}
                  className="w-full px-3.5 py-2 rounded-lg border border-cyan-500/40 text-cyan-300 light:text-cyan-800 hover:bg-cyan-500/10 font-semibold disabled:opacity-50"
                >
                  {reauthBusy ? 'Sending code...' : 'Send 6-digit verification code (passwordless / OTP)'}
                </button>

                <form onSubmit={handleReauthWithPassword} className="space-y-2 pt-2 border-t border-[#2B313A] light:border-slate-200">
                  <PasswordField
                    id="reauth-current-password"
                    label="Or verify with current password"
                    value={reauthPassword}
                    onChange={setReauthPassword}
                    autoComplete="current-password"
                    placeholder="Enter current password"
                    disabled={reauthBusy}
                  />
                  <button
                    type="submit"
                    disabled={
                      reauthBusy ||
                      !reauthPassword ||
                      (captchaConfig.enabled && (captchaConfig.misconfigured || !reauthCaptchaToken))
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] font-bold disabled:opacity-50"
                  >
                    {reauthBusy ? 'Verifying...' : 'Verify current password'}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleDeleteAccount} className="space-y-3 max-w-md text-xs">
          <div className="space-y-1.5">
            <label
              htmlFor="delete-confirm-phrase"
              className="block font-medium text-[#E6EDF3] light:text-slate-800"
            >
              Type <code className="font-mono text-red-400 light:text-red-700">DELETE_MY_ACCOUNT</code> to confirm
            </label>
            <input
              id="delete-confirm-phrase"
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE_MY_ACCOUNT"
              className="w-full px-3 py-2 rounded-lg font-mono bg-[#0D1117] light:bg-slate-50 border border-red-500/40 text-[#E6EDF3] light:text-slate-900 focus:outline-none focus:border-red-500"
            />
          </div>
          <button
            type="submit"
            disabled={deleting || deleteConfirmText !== 'DELETE_MY_ACCOUNT'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold"
          >
            {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            <span>{deleting ? 'Deleting account...' : 'Permanently delete my account'}</span>
          </button>
        </form>
      </BentoCard>
    </div>
  );
}
