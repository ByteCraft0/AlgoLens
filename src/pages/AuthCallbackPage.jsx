import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { useOptionalAuth } from '../hooks/useAuth.js';

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { isInitializing, isAuthenticated, authError, callbackOutcome, clearCallbackOutcome } =
    useOptionalAuth();

  useEffect(() => {
    if (isInitializing) return;
    if (callbackOutcome?.nextRoute) {
      const target = callbackOutcome.nextRoute;
      clearCallbackOutcome();
      navigate(target, { replace: true });
      return;
    }
    if (isAuthenticated) {
      try {
        sessionStorage.setItem('algolens_just_signed_in', '1');
      } catch {
        // Ignore
      }
      navigate('/', { replace: true });
    }
  }, [isInitializing, isAuthenticated, callbackOutcome, clearCallbackOutcome, navigate]);

  return (
    <AuthLayout
      title="Completing authentication"
      subtitle="Processing your verification or recovery link securely."
    >
      {isInitializing ? (
        <div className="flex items-center gap-2.5 py-6 text-xs text-[#8B949E] light:text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
          <span>Verifying callback credentials...</span>
        </div>
      ) : authError ? (
        <div className="space-y-4">
          <AuthFeedback type="error" message={authError} />
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg bg-cyan-500 text-[#0D1117] font-bold"
            >
              Return to Sign in
            </Link>
            <Link
              to="/forgot-password"
              className="px-4 py-2 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800"
            >
              Request new link
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-xs text-[#8B949E] light:text-slate-600">
          <p>Authentication callback processed.</p>
          <Link to="/" className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline">
            Continue to Overview →
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
