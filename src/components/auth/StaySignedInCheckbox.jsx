export function StaySignedInCheckbox({ checked, onChange, disabled = false }) {
  return (
    <label className="flex items-start gap-2.5 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="mt-0.5 w-4 h-4 rounded border-[#30363D] light:border-slate-300 text-cyan-500 accent-cyan-500"
      />
      <span className="text-xs leading-snug">
        <span className="font-medium text-[#E6EDF3] light:text-slate-900 block">
          Stay signed in
        </span>
        <span className="text-[11px] text-[#8B949E] light:text-slate-600">
          Keep this session across browser restarts. Leave unchecked on shared computers.
        </span>
      </span>
    </label>
  );
}
