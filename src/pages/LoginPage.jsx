import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Smartphone, KeyRound, ShieldCheck, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { AuthMethodSelector } from '../components/auth/AuthMethodSelector.jsx';
import { PhoneInputField } from '../components/auth/PhoneInputField.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { StaySignedInCheckbox } from '../components/auth/StaySignedInCheckbox.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { OTPInput } from '../components/auth/OTPInput.jsx';
import { useOptionalAuth } from '../hooks/useAuth.js';
import {
  requestEmailOtp,
  requestSmsOtp,
  resendVerificationCode,
  signInWithEmailPassword,
  signInWithPhonePassword,
  verifyOtpCode,
} from '../auth/authService.js';
import { sanitizeReturnTo, validateEmail } from '../auth/authValidation.js';
import { normalizeToE164 } from '../auth/phoneUtils.js';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = useMemo(() => sanitizeReturnTo(searchParams.get('returnTo')), [searchParams]);

  const {
    configured,
    methodConfig,
    isAuthenticated,
    staySignedIn,
    updateStaySignedIn,
    ensureClientAndListener,
    hydrateAuthenticatedUser,
  } = useOptionalAuth();

  const [channel, setChannel] = useState('email'); // 'email' | 'phone'
  const [authMode, setAuthMode] = useState('password'); // 'password' | 'otp'
  const [email, setEmail] = useState('');
  const [countryIso, setCountryIso] = useState('IN');
  const [phoneInput, setPhoneInput] = useState('');
  const [password, setPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(staySignedIn);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);
  const [pendingOtp, setPendingOtp] = useState(null);
  const [loginSuccess, setLoginSuccess] = useState(false);

  // Clear sensitive password on unmount
  useEffect(() => () => setPassword(''), []);

  const isChannelAvailable =
    channel === 'email' ? methodConfig.emailEnabled : methodConfig.phoneEnabled;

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
    if (loading || !configured || !isChannelAvailable) return;

    setError(null);
    setStatusMsg(null);
    updateStaySignedIn(keepSignedIn);

    let normalizedContact = '';
    if (channel === 'email') {
      const check = validateEmail(email);
      if (!check.valid) {
        setError(check.error);
        return;
      }
      normalizedContact = check.email;
    } else {
      const phoneCheck = normalizeToE164(countryIso, phoneInput);
      if (!phoneCheck.valid) {
        setError(phoneCheck.error);
        return;
      }
      normalizedContact = phoneCheck.e164;
    }

    if (authMode === 'password' && !password) {
      setError('Enter your password to sign in.');
      return;
    }

    setLoading(true);
    try {
      await ensureClientAndListener();

      if (authMode === 'password') {
        const res =
          channel === 'email'
            ? await signInWithEmailPassword({
                email: normalizedContact,
                password,
                staySignedIn: keepSignedIn,
              })
            : await signInWithPhonePassword({
                phone: normalizedContact,
                password,
                staySignedIn: keepSignedIn,
              });

        if (res.needsVerification) {
          setPendingOtp({
            channel: res.channel,
            contact: res.contact,
            type: res.verifyType,
          });
          setStatusMsg(res.notice || 'Complete verification to finish signing in.');
          return;
        }
        await completeSignIn(res.session);
      } else {
        // Explicit login OTP never silently creates an unregistered account (shouldCreateUser: false)
        const res =
          channel === 'email'
            ? await requestEmailOtp({
                email: normalizedContact,
                shouldCreateUser: false,
                staySignedIn: keepSignedIn,
              })
            : await requestSmsOtp({
                phone: normalizedContact,
                shouldCreateUser: false,
                staySignedIn: keepSignedIn,
              });

        setPendingOtp({
          channel: res.channel,
          contact: res.contact,
          type: res.verifyType,
        });
        setStatusMsg('Verification code sent. Enter the 6-digit code below.');
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (token) => {
    if (!pendingOtp || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await verifyOtpCode({
        channel: pendingOtp.channel,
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

  const handleResendOtp = async () => {
    if (!pendingOtp) return;
    await resendVerificationCode({
      channel: pendingOtp.channel,
      contact: pendingOtp.contact,
      type: pendingOtp.type,
    });
    setStatusMsg('A fresh verification code has been requested.');
  };

  if (isAuthenticated && !loginSuccess) {
    return (
      <AuthLayout
        title="You are signed in"
        subtitle="Your AlgoLens workspace is active."
        returnTo={returnTo}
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
      returnTo={returnTo}
      footerLinks={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            New to AlgoLens?{' '}
            <Link
              to={`/signup${returnTo !== '/' ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}
              className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline"
            >
              Create an account
            </Link>
          </span>
          <Link
            to="/forgot-password"
            className="text-cyan-400 light:text-cyan-700 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      }
    >
      {pendingOtp ? (
        <OTPInput
          channel={pendingOtp.channel}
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
            label="Contact method"
            value={channel}
            onChange={(next) => {
              setChannel(next);
              setError(null);
            }}
            options={[
              { id: 'email', label: 'Email address', icon: Mail },
              { id: 'phone', label: 'Mobile number', icon: Smartphone },
            ]}
          />

          {channel === 'phone' && !methodConfig.phoneEnabled ? (
            <AuthFeedback
              type="info"
              message="SMS sign-in is currently unavailable because no SMS delivery provider is configured on this project. Sign in with your email address or continue as a guest."
              action={
                <button
                  type="button"
                  onClick={() => setChannel('email')}
                  className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline"
                >
                  Switch to Email sign-in →
                </button>
              }
            />
          ) : (
            <>
              <AuthMethodSelector
                label="Sign-in method"
                value={authMode}
                onChange={(next) => {
                  setAuthMode(next);
                  setError(null);
                }}
                options={[
                  { id: 'password', label: 'Password', icon: KeyRound },
                  { id: 'otp', label: 'One-time code (OTP)', icon: ShieldCheck },
                ]}
              />

              {channel === 'email' ? (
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
              ) : (
                <PhoneInputField
                  id="login-phone"
                  countryIso={countryIso}
                  onCountryChange={setCountryIso}
                  value={phoneInput}
                  onChange={setPhoneInput}
                  disabled={!configured || loading}
                />
              )}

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

              <AuthFeedback type="error" message={error} />

              <button
                type="submit"
                disabled={!configured || !isChannelAvailable || loading}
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
            </>
          )}
        </form>
      )}
    </AuthLayout>
  );
}
