import { COUNTRY_DIAL_CODES } from '../../auth/phoneUtils.js';

export function PhoneInputField({
  id = 'auth-phone',
  label = 'Mobile number',
  countryIso,
  onCountryChange,
  value,
  onChange,
  disabled = false,
  error = null,
}) {
  const selected = COUNTRY_DIAL_CODES.find((c) => c.iso === countryIso) || COUNTRY_DIAL_CODES[0];

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800"
      >
        {label}
      </label>
      <div className="flex gap-2">
        <select
          aria-label="Country calling code"
          value={selected.iso}
          onChange={(e) => onCountryChange(e.target.value)}
          disabled={disabled}
          className="w-36 sm:w-44 shrink-0 px-2.5 py-2 rounded-lg text-xs bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 focus:outline-none focus:border-cyan-500"
        >
          {COUNTRY_DIAL_CODES.map((c) => (
            <option key={c.iso} value={c.iso}>
              {c.iso === 'OTHER' ? c.name : `${c.name} (${c.dialCode})`}
            </option>
          ))}
        </select>

        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder={selected.iso === 'OTHER' ? '+447700900077' : '98765 43210'}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
          className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs font-mono bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 placeholder-[#8B949E] light:placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[11px] text-red-400 light:text-red-700">
          {error}
        </p>
      ) : (
        <p id={`${id}-hint`} className="text-[11px] text-[#8B949E] light:text-slate-600">
          International numbers supported (E.164 format). Selected prefix: {selected.dialCode}.
        </p>
      )}
    </div>
  );
}
