import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, Loader2, LogOut, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useOptionalAuth } from '../../hooks/useAuth.js';
import { AuthFeedback } from './AuthFeedback.jsx';
import { AnimatedLogo } from '../ui/MotionPrimitives.jsx';
import {
  REGISTRATION_ELIGIBILITY_ATTESTATION_LABEL,
  REGISTRATION_ELIGIBILITY_STATEMENT,
  validatePolicyAcknowledgment,
} from '../../auth/policyConfig.js';

/**
 * Accessible policy & eligibility acknowledgment gate for authenticated accounts
 * that do not yet have current server-side policy acceptance records.
 * - Pre-launch existing accounts (`policyEligibilityRequired === false`) are NOT forced
 *   to attest 18+ adult status and are NOT automatically classified as adults; they are
 *   only asked to review and confirm the current Terms of Use and Privacy Notice.
 * - Never fabricates historical acceptance or auto-enables cloud synchronization.
 * - Preserves direct access to JSON data export (/account/settings),
 *   permanent account deletion (/account/security), privacy/terms/support pages, and sign out.
 */
export function PolicyAcceptanceGate() {
  const {
    policyAcceptanceStatus,
    policyAcceptanceError,
    policyEligibilityRequired,
    refreshPolicyAcceptanceStatus,
    completePolicyAcceptance,
    signOut,
  } = useOptionalAuth();

  const [eligibilityConfirmed, setEligibilityConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const submittingRef = useRef(false);

  const isErrorState = policyAcceptanceStatus === 'error';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || submittingRef.current) return;
    setError(null);

    const check = validatePolicyAcknowledgment({
      eligibilityRequired: policyEligibilityRequired,
      eligibilityConfirmed,
      termsAccepted,
      privacyAcknowledged,
    });
    if (!check.valid) {
      setError(check.error);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await completePolicyAcceptance({
        eligibilityConfirmed: policyEligibilityRequired ? eligibilityConfirmed : false,
        termsAccepted,
        privacyAcknowledged,
      });
    } catch (err) {
      setError(err?.message || 'Unable to record policy acknowledgment.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      data-testid="policy-acceptance-gate"
      className="min-h-dvh min-h-screen w-full bg-[#0D1117] light:bg-[#F3F5F8] text-[#E6EDF3] light:text-slate-900 flex items-center justify-center px-4 py-8"
    >
      <main className="max-w-lg w-full rounded-2xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-6 space-y-5 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AnimatedLogo size="sm" animate={false} />
            <span className="font-bold text-sm">
              Algo<span className="text-cyan-400 light:text-cyan-700">Lens</span>
            </span>
          </div>
          <span className="text-[11px] font-mono text-cyan-400 light:text-cyan-700">
            Policy Acknowledgment
          </span>
        </div>

        <header className="space-y-1.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-cyan-400 light:text-cyan-700 shrink-0" aria-hidden="true" />
            <h1 className="text-lg font-bold tracking-tight">
              {policyEligibilityRequired
                ? 'Review & Confirm Registration Policies'
                : 'Review & Confirm Updated Policies'}
            </h1>
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            {isErrorState
              ? 'We could not verify your policy acceptance records with the backend right now. Retry verification or manage your account below.'
              : policyEligibilityRequired
                ? 'Before accessing learning workspaces and cloud synchronization, please review and confirm the current eligibility requirement, Terms of Use, and Privacy Notice.'
                : 'Before continuing to learning workspaces and cloud synchronization, please review and confirm the current Terms of Use and Privacy Notice.'}
          </p>
        </header>

        {isErrorState ? (
          <div className="space-y-4">
            <AuthFeedback
              type="error"
              message={policyAcceptanceError || 'Unable to verify policy acceptance status.'}
            />
            <button
              type="button"
              onClick={() => refreshPolicyAcceptanceStatus()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-bold transition-colors algolens-press"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry verification</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs text-[#E6EDF3] light:text-slate-800 leading-relaxed">
              {policyEligibilityRequired
                ? REGISTRATION_ELIGIBILITY_STATEMENT
                : `${REGISTRATION_ELIGIBILITY_STATEMENT} Existing-account eligibility transition rules remain under owner and advisor review; you are not asked to attest adult status here.`}
            </div>

            <fieldset className="space-y-3 rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3.5">
              <legend className="px-1 text-[11px] font-semibold text-[#E6EDF3] light:text-slate-800">
                Required Confirmations
              </legend>

              {policyEligibilityRequired && (
                <label
                  htmlFor="gate-eligibility-confirmed"
                  className="flex items-start gap-2.5 text-xs text-[#E6EDF3] light:text-slate-800 cursor-pointer leading-relaxed"
                >
                  <input
                    id="gate-eligibility-confirmed"
                    type="checkbox"
                    checked={eligibilityConfirmed}
                    onChange={(e) => setEligibilityConfirmed(e.target.checked)}
                    disabled={submitting}
                    aria-required="true"
                    className="mt-0.5 w-4 h-4 rounded border-[#30363D] light:border-slate-300 text-cyan-500 accent-cyan-500 shrink-0"
                  />
                  <span>
                    {REGISTRATION_ELIGIBILITY_ATTESTATION_LABEL}{' '}
                    <span className="text-[#8B949E] light:text-slate-600">(Required)</span>
                  </span>
                </label>
              )}

              <label
                htmlFor="gate-terms-accepted"
                className={`flex items-start gap-2.5 text-xs text-[#E6EDF3] light:text-slate-800 cursor-pointer leading-relaxed ${
                  policyEligibilityRequired
                    ? 'pt-2 border-t border-[#2B313A]/70 light:border-slate-200'
                    : ''
                }`}
              >
                <input
                  id="gate-terms-accepted"
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  disabled={submitting}
                  aria-required="true"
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
                htmlFor="gate-privacy-acknowledged"
                className="flex items-start gap-2.5 text-xs text-[#E6EDF3] light:text-slate-800 cursor-pointer leading-relaxed pt-2 border-t border-[#2B313A]/70 light:border-slate-200"
              >
                <input
                  id="gate-privacy-acknowledged"
                  type="checkbox"
                  checked={privacyAcknowledged}
                  onChange={(e) => setPrivacyAcknowledged(e.target.checked)}
                  disabled={submitting}
                  aria-required="true"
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

              <p className="text-[11px] text-[#8B949E] light:text-slate-600 leading-relaxed pt-1">
                This confirmation records your current policy version acceptance with a server-generated timestamp. It does not alter your cloud synchronization preference or overwrite local learning progress.
              </p>
            </fieldset>

            <AuthFeedback type="error" message={error} />

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-[#0D1117] text-xs font-bold transition-colors algolens-press"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
              <span>{submitting ? 'Recording confirmation...' : 'Confirm & continue'}</span>
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-[#2B313A] light:border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/account/settings"
              className="inline-flex items-center gap-1 text-cyan-400 light:text-cyan-700 hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export data (JSON)</span>
            </Link>
            <Link
              to="/account/security"
              className="inline-flex items-center gap-1 text-red-400 light:text-red-700 hover:underline"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete account</span>
            </Link>
            <Link
              to="/support"
              className="text-[#8B949E] light:text-slate-600 hover:underline"
            >
              Support
            </Link>
          </div>
          <button
            type="button"
            onClick={() => signOut({ scope: 'local' })}
            className="inline-flex items-center gap-1 text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </main>
    </div>
  );
}
