/**
 * Accessible segmented mode/channel selector for authentication forms.
 */
export function AuthMethodSelector({ label, options, value, onChange }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="text-[11px] font-medium text-[#8B949E] light:text-slate-600">
          {label}
        </div>
      )}
      <div
        role="tablist"
        aria-label={label || 'Select option'}
        className="grid gap-1 p-1 rounded-lg bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const isSelected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              disabled={opt.disabled}
              onClick={() => onChange(opt.id)}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-colors algolens-press ${
                isSelected
                  ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-800 border border-[#30363D] light:border-slate-300 shadow-xs font-semibold'
                  : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 border border-transparent'
              } ${opt.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
