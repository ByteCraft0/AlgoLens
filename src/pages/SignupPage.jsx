import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Smartphone, KeyRound, ShieldCheck, Loader2, ArrowRight } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { AuthMethodSelector } from '../components/auth/AuthMethodSelector.jsx';
import { PhoneInputField } from '../components/auth/PhoneInputField.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { StaySignedInCheckbox } from '../components/auth/StaySignedInCheckbox.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { OTPInput } from '../components/auth/OTPInput.jsx';
import { useOptionalAuth } from '../hooks/useAuth.js';
import {
  resendVerificationCode,
  signUpWithEmailOtp,
  signUpWithEmailPassword,
  signUpWithPhoneOtp,
  signUpWithPhonePassword,
  verifyOtpCode,
} from '../auth/authService.js';
import {
  evaluatePasswordStrength,
  MAX_DISPLAY_NAME_LENGTH,
  sanitizeReturnTo,
  validateDisplayName,
  validateEmail,
} from '../auth/authValidation.js';
import { normalizeToE164 } from '../auth/phoneUtils.js';

export function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = useMemo(() => sanitizeReturnTo(searchParams.get('returnTo')), [searchParams]);

  const {
    configured,
    methodConfig,
    staySignedIn,
    updateStaySignedIn,
    ensureClientAndListener,
    hydrateAuthenticatedUser,
  } = useOptionalAuth();

  const [channel, setChannel] = useState('email'); // 'email' | 'phone'
  const [authPreference, setAuthPreference] = useState('password'); // 'password' | 'otp'
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [countryIso, setCountryIso] = useState('IN');
  const [phoneInput, setPhoneInput] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(staySignedIn);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);
  const [pendingOtp, setPendingOtp] = useState(null);

  useEffect(() => {
    return () => {
      setPassword('');
      setConfirmPassword('');
    };
  }, []);

  const isChannelAvailable =
    channel === 'email' ? methodConfig.emailEnabled : methodConfig.phoneEnabled;

  const markFreshLogin = () => {
    try {
      sessionStorage.setItem('algolens_just_signed_in', '1');
    } catch {
      // Ignore
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !configured || !isChannelAvailable) return;

    setError(null);
    setStatusMsg(null);
    updateStaySignedIn(keepSignedIn);

    const nameCheck = validateDisplayName(displayName, { required: false });
    if (!nameCheck.valid) {
      setError(nameCheck.error);
      return;
    }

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

    if (authPreference === 'password') {
      const pwdCheck = evaluatePasswordStrength(password);
      if (!pwdCheck.valid) {
        setError(pwdCheck.feedback);
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      await ensureClientAndListener();
      let res;
      if (channel === 'email' && authPreference === 'password') {
        res = await signUpWithEmailPassword({
          email: normalizedContact,
          password,
          displayName: nameCheck.name,
          staySignedIn: keepSignedIn,
        });
      } else if (channel === 'email' && authPreference === 'otp') {
        res = await signUpWithEmailOtp({
          email: normalizedContact,
          displayName: nameCheck.name,
          staySignedIn: keepSignedIn,
        });
      } else if (channel === 'phone' && authPreference === 'password') {
        res = await signUpWithPhonePassword({
          phone: normalizedContact,
          password,
          displayName: nameCheck.name,
          staySignedIn: keepSignedIn,
        });
      } else {
        res = await signUpWithPhoneOtp({
          phone: normalizedContact,
          displayName: nameCheck.name,
          staySignedIn: keepSignedIn,
        });
      }

      setPassword('');
      setConfirmPassword('');

      if (res.session && !res.needsVerification) {
        markFreshLogin();
        await hydrateAuthenticatedUser(res.session);
        navigate(returnTo, { replace: true });
        return;
      }

      setPendingOtp({
        channel: res.channel,
        contact: res.contact,
        type: res.verifyType,
      });
      setStatusMsg('Account pending verification. Enter the 6-digit verification code sent to you.');
    } catch (err) {
      setError(err?.message || 'Unable to create account.');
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
      markFreshLogin();
      if (res.session) {
        await hydrateAuthenticatedUser(res.session);
      }
      navigate(returnTo, { replace: true });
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

  return (
    <AuthLayout
      title="Create your AlgoLens account"
      subtitle="Choose one verified contact method and an optional preferred display name."
      returnTo={returnTo}
      footerLinks={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            Already have an account?{' '}
            <Link
              to={`/login${returnTo !== '/' ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}
              className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline"
            >
              Sign in
            </Link>
          </span>
          <Link to={returnTo} className="text-[#8B949E] light:text-slate-600 hover:underline">
            Cancel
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
            label="Step 1 — Preferred contact method"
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
              message="Mobile signup is unavailable because no SMS delivery provider is configured on this project. Register with an email address or continue learning as a guest."
              action={
                <button
                  type="button"
                  onClick={() => setChannel('email')}
                  className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline"
                >
                  Use Email registration →
                </button>
              }
            />
          ) : (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="signup-display-name"
                  className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800"
                >
                  Preferred display name <span className="text-[#8B949E] font-normal">(optional)</span>
                </label>
                <input
                  id="signup-display-name"
                  type="text"
                  autoComplete="nickname"
                  maxLength={MAX_DISPLAY_NAME_LENGTH}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={!configured || loading}
                  placeholder="How AlgoLens should greet you (e.g. Aditya)"
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 placeholder-[#8B949E] light:placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <p className="text-[11px] text-[#8B949E] light:text-slate-600">
                  No legal name required. Used for your private greeting and initials avatar.
                </p>
              </div>

              {channel === 'email' ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="signup-email"
                    className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800"
                  >
                    Email address
                  </label>
                  <input
                    id="signup-email"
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
              ) : (
                <PhoneInputField
                  id="signup-phone"
                  countryIso={countryIso}
                  onCountryChange={setCountryIso}
                  value={phoneInput}
                  onChange={setPhoneInput}
                  disabled={!configured || loading}
                />
              )}

              <AuthMethodSelector
                label="Authentication preference"
                value={authPreference}
                onChange={(next) => {
                  setAuthPreference(next);
                  setError(null);
                }}
                options={[
                  { id: 'password', label: 'Create a password', icon: KeyRound },
                  { id: 'otp', label: 'OTP without password', icon: ShieldCheck },
                ]}
              />

              {authPreference === 'password' && (
                <div className="space-y-3">
                  <PasswordField
                    id="signup-password"
                    label="Create password"
                    value={password}
                    onChange={setPassword}
                    autoComplete="new-password"
                    placeholder="At least 8 characters (passphrases welcome)"
                    showStrength
                    disabled={!configured || loading}
                  />
                  <PasswordField
                    id="signup-confirm-password"
                    label="Confirm password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    disabled={!configured || loading}
                    error={
                      confirmPassword && password !== confirmPassword
                        ? 'Passwords do not match.'
                        : null
                    }
                  />
                </div>
              )}

              <StaySignedInCheckbox
                checked={keepSignedIn}
                onChange={(checked) => {
                  setKeepSignedIn(checked);
                  updateStaySignedIn(checked);
                }}
                disabled={loading}
              />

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
                  {loading ? 'Sending verification...' : 'Create account & verify'}
                </span>
              </button>
            </>
          )}
        </form>
      )}
    </AuthLayout>
  );
}
