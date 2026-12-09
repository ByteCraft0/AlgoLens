import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { evaluatePasswordStrength, MIN_PASSWORD_LENGTH } from '../../auth/authValidation.js';

export function PasswordField({
  id = 'auth-password',
  label = 'Password',
  value,
  onChange,
  autoComplete = 'current-password',
  placeholder = 'Enter your password',
  showStrength = false,
  disabled = false,
  error = null,
  hint = null,
}) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? evaluatePasswordStrength(value) : null;

  const strengthColors = {
    0: 'bg-[#2B313A] light:bg-slate-200',
    1: 'bg-red-500 light:bg-red-600',
    2: 'bg-amber-400 light:bg-amber-600',
    3: 'bg-cyan-400 light:bg-cyan-600',
    4: 'bg-emerald-400 light:bg-emerald-600',
  };

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          minLength={autoComplete === 'new-password' ? MIN_PASSWORD_LENGTH : undefined}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : showStrength ? `${id}-strength` : undefined}
          className="w-full pl-3 pr-10 py-2 rounded-lg text-xs bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 placeholder-[#8B949E] light:placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          disabled={disabled}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {showStrength && value.length > 0 && strength && (
        <div id={`${id}-strength`} className="space-y-1 pt-0.5">
          <div className="grid grid-cols-4 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-1 rounded-full transition-colors ${
                  strength.score >= step
                    ? strengthColors[strength.score]
                    : 'bg-[#2B313A] light:bg-slate-200'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-[#E6EDF3] light:text-slate-800">
              Strength: {strength.label}
            </span>
            <span className="text-[#8B949E] light:text-slate-600 text-right">
              {strength.feedback}
            </span>
          </div>
        </div>
      )}

      {hint && !error && (
        <p className="text-[11px] text-[#8B949E] light:text-slate-600">{hint}</p>
      )}

      {error && (
        <p id={`${id}-error`} role="alert" className="text-[11px] text-red-400 light:text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
