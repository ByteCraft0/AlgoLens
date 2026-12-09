import { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw, ArrowLeft, ShieldCheck } from 'lucide-react';
import { maskEmail, maskPhoneNumber } from '../../auth/phoneUtils.js';
import { normalizeOtpToken } from '../../auth/authValidation.js';

/**
 * Accessible OTP verification component using a single logical numeric input
 * visually rendered across six segmented digit slots (supports paste, mobile autofill,
 * screen readers, and caret stability without 6-input focus jumping).
 */
export function OTPInput({
  channel = 'email',
  contact = '',
  onVerify,
  onResend,
  onChangeContact,
  isVerifying = false,
  error = null,
  statusMessage = null,
  resendCooldownSeconds = 30,
}) {
  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(resendCooldownSeconds);
  const [resending, setResending] = useState(false);
  const [localError, setLocalError] = useState(null);
  const inputRef = useRef(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const id = setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  const maskedContact =
    channel === 'sms' ? maskPhoneNumber(contact) : maskEmail(contact);

  const handleCodeChange = (raw) => {
    const cleaned = normalizeOtpToken(raw);
    setCode(cleaned);
    if (localError) setLocalError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isVerifying || submittingRef.current) return;
    if (code.length < 6) {
      setLocalError('Enter the full 6-digit verification code.');
      inputRef.current?.focus();
      return;
    }
    setLocalError(null);
    submittingRef.current = true;
    try {
      await onVerify?.(code);
    } finally {
      submittingRef.current = false;
    }
  };

  const handleResendClick = async () => {
    if (secondsLeft > 0 || resending || !onResend) return;
    setResending(true);
    setLocalError(null);
    try {
      await onResend();
      setSecondsLeft(resendCooldownSeconds);
      setCode('');
      inputRef.current?.focus();
    } catch (err) {
      setLocalError(err?.message || 'Unable to resend verification code.');
    } finally {
      setResending(false);
    }
  };

  const displayError = localError || error;
  const digits = Array.from({ length: 6 }, (_, i) => code[i] || '');

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 p-3.5 space-y-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#E6EDF3] light:text-slate-900">
          <ShieldCheck className="w-4 h-4 text-cyan-400 light:text-cyan-700" />
          <span>
            {channel === 'sms' ? 'Verify your mobile number' : 'Verify your email address'}
          </span>
        </div>
        <p className="text-xs text-[#8B949E] light:text-slate-600">
          Enter the 6-digit verification code sent to{' '}
          <strong className="font-mono text-[#E6EDF3] light:text-slate-900">
            {maskedContact || 'your contact'}
          </strong>
          . Never share this code with anyone.
        </p>
      </div>

      {/* Single logical input overlaid cleanly across 6 visual digit cells */}
      <div className="space-y-1.5">
        <label
          htmlFor="algolens-otp-code"
          className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800"
        >
          6-digit verification code
        </label>

        <div className="relative">
          <div
            aria-hidden="true"
            className="grid grid-cols-6 gap-2 pointer-events-none"
          >
            {digits.map((digit, idx) => {
              const isActive = idx === Math.min(code.length, 5);
              return (
                <div
                  key={idx}
                  className={`h-12 rounded-lg border flex items-center justify-center font-mono text-lg font-bold tabular-nums transition-colors ${
                    displayError
                      ? 'border-red-500/70 bg-red-500/5 text-red-300 light:text-red-700'
                      : digit
                        ? 'border-cyan-500/70 bg-[#0D1117] light:bg-white text-[#E6EDF3] light:text-slate-900'
                        : isActive
                          ? 'border-cyan-400 bg-[#0D1117] light:bg-white text-[#E6EDF3] light:text-slate-900'
                          : 'border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-[#8B949E]'
                  }`}
                >
                  {digit || '·'}
                </div>
              );
            })}
          </div>

          <input
            ref={inputRef}
            id="algolens-otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            disabled={isVerifying}
            aria-invalid={Boolean(displayError)}
            aria-label="6-digit verification code"
            className="absolute inset-0 w-full h-full opacity-0 cursor-text"
          />
        </div>

        <p className="text-[11px] text-[#8B949E] light:text-slate-600">
          You can paste the full 6-digit code directly.
        </p>
      </div>

      {statusMessage && !displayError && (
        <div
          role="status"
          aria-live="polite"
          className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 light:text-emerald-800"
        >
          {statusMessage}
        </div>
      )}

      {displayError && (
        <div
          role="alert"
          className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300 light:text-red-800"
        >
          {displayError}
        </div>
      )}

      <button
        type="submit"
        disabled={isVerifying || code.length < 6}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-[#0D1117] text-xs font-bold transition-colors algolens-press"
      >
        {isVerifying && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>{isVerifying ? 'Verifying code...' : 'Verify and continue'}</span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
        <button
          type="button"
          onClick={handleResendClick}
          disabled={secondsLeft > 0 || resending}
          className="inline-flex items-center gap-1.5 text-cyan-400 light:text-cyan-700 disabled:text-[#8B949E] light:disabled:text-slate-500 hover:underline disabled:no-underline"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
          <span>
            {secondsLeft > 0
              ? `Resend code in ${secondsLeft}s`
              : resending
                ? 'Sending...'
                : 'Resend code'}
          </span>
        </button>

        {onChangeContact && (
          <button
            type="button"
            onClick={() => {
              setCode('');
              onChangeContact();
            }}
            className="inline-flex items-center gap-1 text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Change {channel === 'sms' ? 'number' : 'email'}</span>
          </button>
        )}
      </div>
    </form>
  );
}
