import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, ShieldCheck, Loader2, ArrowRight } from 'lucide-react';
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
  REGISTRATION_ELIGIBILITY_ATTESTATION_LABEL,
  REGISTRATION_ELIGIBILITY_STATEMENT,
  validateRegistrationRequirements,
} from '../auth/policyConfig.js';
import {
  resendVerificationCode,
  signUpWithEmailOtp,
  signUpWithEmailPassword,
  verifyOtpCode,
} from '../auth/authService.js';
import {
  evaluatePasswordStrength,
  MAX_DISPLAY_NAME_LENGTH,
  sanitizeReturnTo,
  validateDisplayName,
  validateEmail,
} from '../auth/authValidation.js';
import { setSyncConsentState } from '../services/cloudSyncService.js';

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

  const captchaConfig = useMemo(() => getCaptchaConfig(), []);
  const [authPreference, setAuthPreference] = useState('password'); // 'password' | 'otp'
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(staySignedIn);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);
  const [pendingOtp, setPendingOtp] = useState(null);
  const [eligibilityConfirmed, setEligibilityConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [optionalCloudSync, setOptionalCloudSync] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const submittingRef = useRef(false);

  useEffect(() => {
    return () => {
      setPassword('');
      setConfirmPassword('');
    };
  }, []);

  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaResetKey((k) => k + 1);
  };

  const isChannelAvailable = methodConfig.emailEnabled;

  const markFreshLogin = () => {
    try {
      sessionStorage.setItem('algolens_just_signed_in', '1');
    } catch {
      // Ignore
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      loading ||
      submittingRef.current ||
      !configured ||
      !isChannelAvailable ||
      !methodConfig.signupEnabled
    ) return;
    setError(null);
    setStatusMsg(null);
    updateStaySignedIn(keepSignedIn);

    if (captchaConfig.enabled && captchaConfig.misconfigured) {
      setError(captchaConfig.error);
      return;
    }

    const nameCheck = validateDisplayName(displayName, { required: false });
    if (!nameCheck.valid) {
      setError(nameCheck.error);
      return;
    }

    const check = validateEmail(email);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    const normalizedContact = check.email;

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

    const registrationCheck = validateRegistrationRequirements({
      eligibilityConfirmed,
      termsAccepted,
      privacyAcknowledged,
    });
    if (!registrationCheck.valid) {
      setError(registrationCheck.error);
      return;
    }

    if (captchaConfig.enabled && !captchaToken) {
      setError('Complete the security verification check before creating your account.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      await ensureClientAndListener();
      const res =
        authPreference === 'password'
          ? await signUpWithEmailPassword({
              email: normalizedContact,
              password,
              displayName: nameCheck.name,
              staySignedIn: keepSignedIn,
              captchaToken,
              eligibilityConfirmed,
              termsAccepted,
              privacyAcknowledged,
            })
          : await signUpWithEmailOtp({
              email: normalizedContact,
              displayName: nameCheck.name,
              staySignedIn: keepSignedIn,
              captchaToken,
              eligibilityConfirmed,
              termsAccepted,
              privacyAcknowledged,
            });

      setPassword('');
      setConfirmPassword('');

      if (res.user?.id) {
        setSyncConsentState(res.user.id, optionalCloudSync ? 'enabled' : 'disabled');
      }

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
      setStatusMsg(
        'Account pending verification. Enter the 6-digit code sent to your email (check inbox and spam folder) or open the confirmation link.'
      );
    } catch (err) {
      setError(err?.message || 'Unable to create account.');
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

  const handleResendOtp = async (resendCaptchaToken) => {
    if (!pendingOtp || loading) return;
    setError(null);
    await resendVerificationCode({
      channel: pendingOtp.channel,
      contact: pendingOtp.contact,
      type: pendingOtp.type,
      captchaToken: resendCaptchaToken,
    });
    setStatusMsg('A fresh verification code has been requested. Check your inbox and spam folder.');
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
      {!methodConfig.signupEnabled ? (
        <div className="space-y-4">
          <AuthFeedback
            type="info"
            message="New account registration is currently closed. Existing authorized accounts can sign in directly."
          />
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={`/login${returnTo !== '/' ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-bold transition-colors algolens-press"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Go to Sign in</span>
            </Link>
            <Link
              to="/terms"
              className="text-xs text-cyan-400 light:text-cyan-700 hover:underline"
            >
              Terms of Use
            </Link>
            <Link
              to="/privacy"
              className="text-xs text-cyan-400 light:text-cyan-700 hover:underline"
            >
              Privacy Notice
            </Link>
          </div>
        </div>
      ) : pendingOtp ? (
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

          <AuthMethodSelector
            label="Authentication preference"
            value={authPreference}
            onChange={(next) => {
              setAuthPreference(next);
              setError(null);
              if (captchaConfig.enabled) resetCaptcha();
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
                hint="Minimum 8 characters (12+ recommended). Avoid common passwords."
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

          {captchaConfig.enabled &&
            (captchaConfig.misconfigured ? (
              <AuthFeedback type="error" message={captchaConfig.error} />
            ) : (
              <TurnstileWidget
                siteKey={captchaConfig.siteKey}
                action={authPreference === 'otp' ? 'signup_otp' : 'signup_password'}
                onTokenChange={setCaptchaToken}
                resetSignal={captchaResetKey}
                disabled={loading}
              />
            ))}

          <fieldset className="space-y-2.5 rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3">
            <legend className="px-1 text-[11px] font-semibold text-[#E6EDF3] light:text-slate-800">
              Registration Eligibility, Policy Acceptance &amp; Optional Sync
            </legend>

            <p
              id="signup-eligibility-statement"
              className="rounded-md border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-2 text-[11px] text-[#E6EDF3] light:text-slate-800 leading-relaxed"
            >
              {REGISTRATION_ELIGIBILITY_STATEMENT}
            </p>

            <label
              htmlFor="signup-eligibility-confirmed"
              className="flex items-start gap-2.5 text-[11px] text-[#E6EDF3] light:text-slate-800 cursor-pointer leading-relaxed"
            >
              <input
                id="signup-eligibility-confirmed"
                type="checkbox"
                checked={eligibilityConfirmed}
                onChange={(e) => setEligibilityConfirmed(e.target.checked)}
                disabled={!configured || loading}
                aria-required="true"
                aria-describedby="signup-eligibility-statement signup-policy-note"
                className="mt-0.5 w-4 h-4 rounded border-[#30363D] light:border-slate-300 text-cyan-500 accent-cyan-500 shrink-0"
              />
              <span>
                {REGISTRATION_ELIGIBILITY_ATTESTATION_LABEL}{' '}
                <span className="text-[#8B949E] light:text-slate-600">(Required)</span>
              </span>
            </label>

            <label
              htmlFor="signup-terms-accepted"
              className="flex items-start gap-2.5 text-[11px] text-[#E6EDF3] light:text-slate-800 cursor-pointer leading-relaxed pt-1 border-t border-[#2B313A]/70 light:border-slate-200"
            >
              <input
                id="signup-terms-accepted"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                disabled={!configured || loading}
                aria-required="true"
                aria-describedby="signup-policy-note"
                className="mt-0.5 w-4 h-4 rounded border-[#30363D] light:border-slate-300 text-cyan-500 accent-cyan-500 shrink-0"
              />
              <span>
                I have read and accept the{' '}
                <Link to="/terms" className="text-cyan-400 light:text-cyan-700 hover:underline font-medium">
                  Terms of Use (Draft)
                </Link>
                . <span className="text-[#8B949E] light:text-slate-600">(Required)</span>
              </span>
            </label>

            <label
              htmlFor="signup-privacy-acknowledged"
              className="flex items-start gap-2.5 text-[11px] text-[#E6EDF3] light:text-slate-800 cursor-pointer leading-relaxed pt-1 border-t border-[#2B313A]/70 light:border-slate-200"
            >
              <input
                id="signup-privacy-acknowledged"
                type="checkbox"
                checked={privacyAcknowledged}
                onChange={(e) => setPrivacyAcknowledged(e.target.checked)}
                disabled={!configured || loading}
                aria-required="true"
                aria-describedby="signup-policy-note"
                className="mt-0.5 w-4 h-4 rounded border-[#30363D] light:border-slate-300 text-cyan-500 accent-cyan-500 shrink-0"
              />
              <span>
                I acknowledge the{' '}
                <Link to="/privacy" className="text-cyan-400 light:text-cyan-700 hover:underline font-medium">
                  Privacy Notice
                </Link>
                . <span className="text-[#8B949E] light:text-slate-600">(Required)</span>
              </span>
            </label>

            <label
              htmlFor="signup-optional-cloud-sync"
              className="flex items-start gap-2.5 text-[11px] text-[#8B949E] light:text-slate-600 cursor-pointer leading-relaxed pt-1 border-t border-[#2B313A]/70 light:border-slate-200"
            >
              <input
                id="signup-optional-cloud-sync"
                type="checkbox"
                checked={optionalCloudSync}
                onChange={(e) => setOptionalCloudSync(e.target.checked)}
                disabled={!configured || loading}
                aria-describedby="signup-policy-note"
                className="mt-0.5 w-4 h-4 rounded border-[#30363D] light:border-slate-300 text-cyan-500 accent-cyan-500 shrink-0"
              />
              <span>
                <strong className="font-medium text-[#E6EDF3] light:text-slate-800">Optional:</strong>{' '}
                Enable cross-device cloud synchronization for learning progress, bookmarks, and workspace preferences.
              </span>
            </label>

            <p id="signup-policy-note" className="text-[11px] text-[#8B949E] light:text-slate-600 leading-relaxed">
              Creating an account requires confirming 18+ eligibility (self-attestation, not verified age identification), email verification, accepting the Terms of Use, and acknowledging the Privacy Notice. Optional profile details and cloud sync are not required and can be changed anytime in Account Settings.
            </p>
          </fieldset>

          <AuthFeedback type="error" message={error} />

          <button
            type="submit"
            disabled={
              !configured ||
              !isChannelAvailable ||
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
              {loading ? 'Sending verification...' : 'Create account & verify'}
            </span>
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
