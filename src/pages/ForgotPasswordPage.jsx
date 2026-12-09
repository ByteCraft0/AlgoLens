import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Smartphone, Loader2, ArrowRight } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { AuthMethodSelector } from '../components/auth/AuthMethodSelector.jsx';
import { PhoneInputField } from '../components/auth/PhoneInputField.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { OTPInput } from '../components/auth/OTPInput.jsx';
import { useOptionalAuth } from '../hooks/useAuth.js';
import {
  requestPasswordResetEmail,
  requestPhonePasswordResetOtp,
  verifyOtpCode,
} from '../auth/authService.js';
import { validateEmail } from '../auth/authValidation.js';
import { normalizeToE164 } from '../auth/phoneUtils.js';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { configured, methodConfig, ensureClientAndListener, hydrateAuthenticatedUser } =
    useOptionalAuth();

  const [channel, setChannel] = useState('email');
  const [email, setEmail] = useState('');
  const [countryIso, setCountryIso] = useState('IN');
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [submittedNotice, setSubmittedNotice] = useState(null);
  const [pendingPhoneOtp, setPendingPhoneOtp] = useState(null);

  const isChannelAvailable =
    channel === 'email' ? methodConfig.emailEnabled : methodConfig.phoneEnabled;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !configured || !isChannelAvailable) return;

    setError(null);
    setSubmittedNotice(null);

    if (channel === 'email') {
      const check = validateEmail(email);
      if (!check.valid) {
        setError(check.error);
        return;
      }
      setLoading(true);
      try {
        await ensureClientAndListener();
        await requestPasswordResetEmail({ email: check.email });
        // Neutral response prevents unnecessary account enumeration
        setSubmittedNotice(
          'If an account exists for that email address, password recovery instructions have been sent. Check your inbox and spam folder.'
        );
      } catch (err) {
        setError(err?.message || 'Unable to process recovery request.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!methodConfig.phoneEnabled) return;
    const phoneCheck = normalizeToE164(countryIso, phoneInput);
    if (!phoneCheck.valid) {
      setError(phoneCheck.error);
      return;
    }

    setLoading(true);
    try {
      await ensureClientAndListener();
      await requestPhonePasswordResetOtp({ phone: phoneCheck.e164 });
      setPendingPhoneOtp({ channel: 'sms', contact: phoneCheck.e164, type: 'sms' });
    } catch (err) {
      setError(err?.message || 'Unable to send SMS recovery verification.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPhoneRecovery = async (token) => {
    if (!pendingPhoneOtp || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await verifyOtpCode({
        channel: 'sms',
        contact: pendingPhoneOtp.contact,
        token,
        type: 'sms',
      });
      if (res.session) {
        await hydrateAuthenticatedUser(res.session);
        navigate('/reset-password', { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Verify ownership of your registered contact before setting a new password."
      footerLinks={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/login" className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline">
            Back to Sign in
          </Link>
          <Link to="/signup" className="text-[#8B949E] light:text-slate-600 hover:underline">
            Create an account
          </Link>
        </div>
      }
    >
      {pendingPhoneOtp ? (
        <OTPInput
          channel="sms"
          contact={pendingPhoneOtp.contact}
          onVerify={handleVerifyPhoneRecovery}
          onResend={() => requestPhonePasswordResetOtp({ phone: pendingPhoneOtp.contact })}
          onChangeContact={() => setPendingPhoneOtp(null)}
          isVerifying={loading}
          error={error}
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <AuthMethodSelector
            label="Registered contact method"
            value={channel}
            onChange={(next) => {
              setChannel(next);
              setError(null);
              setSubmittedNotice(null);
            }}
            options={[
              { id: 'email', label: 'Email address', icon: Mail },
              { id: 'phone', label: 'Mobile number', icon: Smartphone },
            ]}
          />

          {(channel === 'phone' && !methodConfig.phoneEnabled) ||
          (channel === 'email' && !methodConfig.emailEnabled) ? (
            <AuthFeedback
              type="info"
              message={
                channel === 'phone'
                  ? 'SMS password recovery is unavailable because no SMS delivery provider is configured on this project.'
                  : 'Email password recovery is disabled in this environment configuration.'
              }
            />
          ) : (
            <>
              {channel === 'email' ? (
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
              ) : (
                <PhoneInputField
                  id="forgot-phone"
                  countryIso={countryIso}
                  onCountryChange={setCountryIso}
                  value={phoneInput}
                  onChange={setPhoneInput}
                  disabled={!configured || loading}
                />
              )}

              <AuthFeedback type="error" message={error} />
              <AuthFeedback type="success" message={submittedNotice} />

              <button
                type="submit"
                disabled={!configured || loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-[#0D1117] text-xs font-bold transition-colors algolens-press"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
                <span>
                  {loading
                    ? 'Sending recovery instructions...'
                    : channel === 'email'
                      ? 'Send recovery email'
                      : 'Send SMS verification code'}
                </span>
              </button>
            </>
          )}
        </form>
      )}
    </AuthLayout>
  );
}
