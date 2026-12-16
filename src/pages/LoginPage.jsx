import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, ShieldCheck, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { AuthMethodSelector } from '../components/auth/AuthMethodSelector.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { StaySignedInCheckbox } from '../components/auth/StaySignedInCheckbox.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { OTPInput } from '../components/auth/OTPInput.jsx';
import { TurnstileWidget } from '../components/auth/TurnstileWidget.jsx';
import { useOptionalAuth } from '../hooks/useAuth.js';
import { getCaptchaConfig } from '../auth/captchaConfig.js';
import {
  requestEmailOtp,
  resendVerificationCode,
  signInWithEmailPassword,
  verifyOtpCode,
} from '../auth/authService.js';
import { sanitizeReturnTo, validateEmail } from '../auth/authValidation.js';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = useMemo(() => {
    const clean = sanitizeReturnTo(searchParams.get('returnTo'));
    return !clean || clean === '/' ? '/dashboard' : clean;
  }, [searchParams]);

  const {
    configured,
    methodConfig,
    isAuthenticated,
    staySignedIn,
    updateStaySignedIn,
    ensureClientAndListener,
    hydrateAuthenticatedUser,
  } = useOptionalAuth();

  const captchaConfig = useMemo(() => getCaptchaConfig(), []);
  const [authMode, setAuthMode] = useState('password'); // 'password' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(staySignedIn);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);
  const [pendingOtp, setPendingOtp] = useState(null);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const submittingRef = useRef(false);

  // Clear sensitive password on unmount
  useEffect(() => () => setPassword(''), []);

  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaResetKey((k) => k + 1);
  };

  const isEmailAvailable = methodConfig.emailEnabled;

  const markFreshLogin = () => {
    try {
      sessionStorage.setItem('algolens_just_signed_in', '1');
    } catch {
      // Ignore
    }
  };

  const completeSignIn = async (session) => {
    setPassword('');
    markFreshLogin();
    if (session) {
      await hydrateAuthenticatedUser(session);
    }
    setLoginSuccess(true);
    navigate(returnTo, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || submittingRef.current || !configured || !isEmailAvailable) return;

    setError(null);
    setStatusMsg(null);
    updateStaySignedIn(keepSignedIn);

    if (captchaConfig.enabled && captchaConfig.misconfigured) {
      setError(captchaConfig.error);
      return;
    }

    const check = validateEmail(email);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    if (authMode === 'password' && !password) {
      setError('Enter your password to sign in.');
      return;
    }

    if (captchaConfig.enabled && !captchaToken) {
      setError('Complete the security verification check before signing in.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      await ensureClientAndListener();

      if (authMode === 'password') {
        const res = await signInWithEmailPassword({
          email: check.email,
          password,
          staySignedIn: keepSignedIn,
          captchaToken,
        });

        if (res.needsVerification) {
          setPendingOtp({
            contact: res.contact,
            type: res.verifyType,
          });
          setStatusMsg(res.notice || 'Complete email verification to finish signing in.');
          return;
        }
        await completeSignIn(res.session);
      } else {
        // Explicit login OTP never silently creates an unregistered account (shouldCreateUser: false)
        const res = await requestEmailOtp({
          email: check.email,
          shouldCreateUser: false,
          staySignedIn: keepSignedIn,
          captchaToken,
        });

        setPendingOtp({
          contact: res.contact,
          type: res.verifyType,
        });
        setStatusMsg('Verification code sent. Enter the 6-digit code below (check inbox and spam folder).');
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in.');
    } finally {
      submittingRef.current = false;
      setLoading(false);
      if (captchaConfig.enabled) {
        resetCaptcha();
      }
    }
  };

  const handleVerifyOtp = async (token) => {
    if (!pendingOtp || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await verifyOtpCode({
        contact: pendingOtp.contact,
        token,
        type: pendingOtp.type,
      });
      await completeSignIn(res.session);
    } catch (err) {
      setError(err?.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async (resendCaptchaToken) => {
    if (!pendingOtp || loading) return;
    setError(null);
    await resendVerificationCode({
      contact: pendingOtp.contact,
      type: pendingOtp.type,
      captchaToken: resendCaptchaToken,
    });
    setStatusMsg('A fresh verification code has been requested. Check your inbox and spam folder.');
  };

  if (isAuthenticated && !loginSuccess) {
    return (
      <AuthLayout
        title="You are signed in"
        subtitle="Your AlgoLens workspace is active."
      >
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-emerald-300 light:text-emerald-800">
            <CheckCircle2 className="w-4 h-4" />
            <span>Active authenticated session</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to={returnTo}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 text-[#0D1117] font-semibold"
            >
              Return to workspace
            </Link>
            <Link
              to="/profile"
              className="px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800 font-medium"
            >
              Open profile
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Sign in to AlgoLens"
      subtitle="Access your personalized dashboard, saved algorithms, and synchronized learning progress."
      footerLinks={
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {methodConfig.signupEnabled ? (
              <span>
                New to AlgoLens?{' '}
                <Link
                  to={`/signup${returnTo !== '/dashboard' ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}
                  className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline"
                >
                  Create New Account
                </Link>
              </span>
            ) : (
              <span data-testid="signup-unavailable-notice" className="text-[#8B949E] light:text-slate-600">
                Registration is currently closed.{' '}
                <Link
                  to={`/signup${returnTo !== '/dashboard' ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}
                  className="text-cyan-400 light:text-cyan-700 hover:underline"
                >
                  Registration details
                </Link>
              </span>
            )}
            <Link
              to="/forgot-password"
              className="text-cyan-400 light:text-cyan-700 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        </div>
      }
    >
      {pendingOtp ? (
        <OTPInput
          contact={pendingOtp.contact}
          onVerify={handleVerifyOtp}
          onResend={handleResendOtp}
          onChangeContact={() => {
            setPendingOtp(null);
            setError(null);
            setStatusMsg(null);
          }}
          isVerifying={loading}
          error={error}
          statusMessage={statusMsg}
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <AuthMethodSelector
            label="Verification mode"
            value={authMode}
            onChange={(next) => {
              setAuthMode(next);
              setError(null);
              if (captchaConfig.enabled) resetCaptcha();
            }}
            options={[
              { id: 'password', label: 'Password', icon: KeyRound },
              { id: 'otp', label: 'Email OTP (passwordless)', icon: ShieldCheck },
            ]}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800"
            >
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              inputMode="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!configured || loading}
              placeholder="you@example.com"
              className="w-full px-3 py-2 rounded-lg text-xs bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 placeholder-[#8B949E] light:placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {authMode === 'password' && (
            <PasswordField
              id="login-password"
              label="Password"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              disabled={!configured || loading}
            />
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <StaySignedInCheckbox
              checked={keepSignedIn}
              onChange={(checked) => {
                setKeepSignedIn(checked);
                updateStaySignedIn(checked);
              }}
              disabled={loading}
            />
          </div>

          {captchaConfig.enabled &&
            (captchaConfig.misconfigured ? (
              <AuthFeedback type="error" message={captchaConfig.error} />
            ) : (
              <TurnstileWidget
                siteKey={captchaConfig.siteKey}
                action={authMode === 'otp' ? 'login_otp' : 'login_password'}
                onTokenChange={setCaptchaToken}
                resetSignal={captchaResetKey}
                disabled={loading}
              />
            ))}

          <AuthFeedback type="error" message={error} />

          <button
            type="submit"
            disabled={
              !configured ||
              !isEmailAvailable ||
              loading ||
              (captchaConfig.enabled && (captchaConfig.misconfigured || !captchaToken))
            }
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-[#0D1117] text-xs font-bold transition-colors algolens-press"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
            <span>
              {loading
                ? 'Signing in...'
                : authMode === 'otp'
                  ? 'Send verification code'
                  : 'Sign in'}
            </span>
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
