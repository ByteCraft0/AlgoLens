import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, ArrowRight } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { TurnstileWidget } from '../components/auth/TurnstileWidget.jsx';
import { useOptionalAuth } from '../hooks/useAuth.js';
import { getCaptchaConfig } from '../auth/captchaConfig.js';
import { requestPasswordResetEmail } from '../auth/authService.js';
import { validateEmail } from '../auth/authValidation.js';

export function ForgotPasswordPage() {
  const { configured, methodConfig, ensureClientAndListener } = useOptionalAuth();
  const captchaConfig = useMemo(() => getCaptchaConfig(), []);

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [submittedNotice, setSubmittedNotice] = useState(null);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const submittingRef = useRef(false);

  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaResetKey((k) => k + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || submittingRef.current || !configured || !methodConfig.emailEnabled) return;

    setError(null);
    setSubmittedNotice(null);

    if (captchaConfig.enabled && captchaConfig.misconfigured) {
      setError(captchaConfig.error);
      return;
    }

    const check = validateEmail(email);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    if (captchaConfig.enabled && !captchaToken) {
      setError('Complete the security verification check before requesting password recovery.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      await ensureClientAndListener();
      await requestPasswordResetEmail({
        email: check.email,
        captchaToken,
      });
      // Neutral response prevents unnecessary account enumeration
      setSubmittedNotice(
        'If an account exists for that email address, password recovery instructions have been sent. Check your inbox and spam folder.'
      );
    } catch (err) {
      setError(err?.message || 'Unable to process recovery request.');
    } finally {
      submittingRef.current = false;
      setLoading(false);
      if (captchaConfig.enabled) {
        resetCaptcha();
      }
    }
  };

  const submitDisabled =
    !configured ||
    loading ||
    (captchaConfig.enabled && (captchaConfig.misconfigured || !captchaToken));

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Verify ownership of your registered email address before setting a new password."
      footerLinks={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/login" className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline">
            Back to Sign in
          </Link>
          {methodConfig.signupEnabled && (
            <Link to="/signup" className="text-[#8B949E] light:text-slate-600 hover:underline">
              Create an account
            </Link>
          )}
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {!methodConfig.emailEnabled ? (
          <AuthFeedback
            type="info"
            message="Email password recovery is unavailable in this environment configuration."
          />
        ) : (
          <>
            <div className="space-y-1.5">
              <label
                htmlFor="forgot-email"
                className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800"
              >
                Verified email address
              </label>
              <input
                id="forgot-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!configured || loading}
                placeholder="you@example.com"
                className="w-full px-3 py-2 rounded-lg text-xs bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 placeholder-[#8B949E] light:placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {captchaConfig.enabled &&
              (captchaConfig.misconfigured ? (
                <AuthFeedback type="error" message={captchaConfig.error} />
              ) : (
                <TurnstileWidget
                  siteKey={captchaConfig.siteKey}
                  action="password_recovery"
                  onTokenChange={setCaptchaToken}
                  resetSignal={captchaResetKey}
                  disabled={loading}
                />
              ))}

            <AuthFeedback type="error" message={error} />
            <AuthFeedback type="success" message={submittedNotice} />

            <button
              type="submit"
              disabled={submitDisabled}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-[#0D1117] text-xs font-bold transition-colors algolens-press"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
              <span>{loading ? 'Sending recovery link...' : 'Send recovery email'}</span>
            </button>
          </>
        )}
      </form>
    </AuthLayout>
  );
}
