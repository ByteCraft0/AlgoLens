import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { OTPInput } from '../components/auth/OTPInput.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { resendVerificationCode, verifyOtpCode } from '../auth/authService.js';
import { sanitizeReturnTo } from '../auth/authValidation.js';
import { useOptionalAuth } from '../hooks/useAuth.js';

export function VerifyPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { hydrateAuthenticatedUser } = useOptionalAuth();
  const state = location.state || {};

  const channel = state.channel || 'email';
  const contact = state.contact || '';
  const type = state.type || (channel === 'sms' ? 'sms' : 'signup');
  const returnTo = sanitizeReturnTo(state.returnTo || '/');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);

  const handleVerify = async (token) => {
    if (!contact) return;
    setLoading(true);
    setError(null);
    try {
      const res = await verifyOtpCode({ channel, contact, token, type });
      try {
        sessionStorage.setItem('algolens_just_signed_in', '1');
      } catch {
        // Ignore
      }
      if (res.session) {
        await hydrateAuthenticatedUser(res.session);
      }
      if (type === 'recovery') {
        navigate('/reset-password', { replace: true });
      } else {
        navigate(returnTo, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!contact) return;
    await resendVerificationCode({ channel, contact, type });
    setStatusMsg('A new verification code has been requested.');
  };

  return (
    <AuthLayout
      title="Verify your contact"
      subtitle="Complete verification to activate or access your account."
      returnTo={returnTo}
    >
      {!contact ? (
        <div className="space-y-4">
          <AuthFeedback
            type="info"
            message="No pending verification request was found in this browser tab. Start from Sign in or Create account to request a fresh verification code."
          />
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              to="/login"
              className="px-3.5 py-2 rounded-lg bg-cyan-500 text-[#0D1117] font-bold"
            >
              Go to Sign in
            </Link>
            <Link
              to="/signup"
              className="px-3.5 py-2 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800 font-medium"
            >
              Create account
            </Link>
          </div>
        </div>
      ) : (
        <OTPInput
          channel={channel}
          contact={contact}
          onVerify={handleVerify}
          onResend={handleResend}
          onChangeContact={() => navigate('/login')}
          isVerifying={loading}
          error={error}
          statusMessage={statusMsg}
        />
      )}
    </AuthLayout>
  );
}
