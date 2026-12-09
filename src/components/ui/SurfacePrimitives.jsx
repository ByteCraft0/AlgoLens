import { Link } from 'react-router-dom';

/**
 * Shared neutral elevated surface card used across dashboard, labs, and workspace panels.
 */
export function BentoCard({ children, className = '', interactive = false }) {
  return (
    <div
      className={`rounded-xl bg-[#141920] dark:bg-[#141920] light:bg-white border border-[#2B313A] dark:border-[#2B313A] light:border-slate-200 shadow-sm ${
        interactive
          ? 'transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#3D4654] light:hover:border-slate-300 hover:shadow-md'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Shared section header with icon, title, optional subtitle/meta, and optional action link.
 */
export function SectionHeader({ icon: Icon, iconClassName = 'text-cyan-400 light:text-cyan-700', title, subtitle, actionTo, actionLabel }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#2B313A] dark:border-[#2B313A] light:border-slate-200">
      <div className="flex items-center gap-2.5">
        {Icon && (
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#1B222C] dark:bg-[#1B222C] light:bg-slate-100 border border-[#2B313A] dark:border-[#2B313A] light:border-slate-200">
            <Icon className={`w-4 h-4 ${iconClassName}`} />
          </span>
        )}
        <div>
          <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-slate-900">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[#8B949E] dark:text-[#8B949E] light:text-slate-600">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {actionTo && actionLabel && (
        <Link
          to={actionTo}
          className="text-xs font-medium text-cyan-400 light:text-cyan-700 hover:underline underline-offset-4 transition-colors"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

/**
 * Shared compact pill badge.
 */
export function AccentBadge({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono border ${className}`}
    >
      {children}
    </span>
  );
}
