import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, AlertTriangle } from 'lucide-react';
import { AnimatedLogo } from '../ui/MotionPrimitives.jsx';
import { getCurriculumSummary } from '../../data/curriculumMeta.js';
import { useOptionalAuth } from '../../hooks/useAuth.js';
import { useMotionPreference } from '../../hooks/useMotionPreference.js';

function AuthBenchIllustration() {
  const { shouldAnimate } = useMotionPreference();
  return (
    <div className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-4 algolens-dot-grid">
      <svg
        viewBox="0 0 360 156"
        className="w-full h-32 sm:h-36"
        fill="none"
        aria-hidden="true"
      >
        {/* Coordinate grid baseline */}
        <line x1="20" y1="126" x2="340" y2="126" stroke="currentColor" className="text-[#2B313A] light:text-slate-300" strokeWidth="1" />
        <line x1="20" y1="26" x2="20" y2="126" stroke="currentColor" className="text-[#2B313A] light:text-slate-300" strokeWidth="1" />

        {/* Sorted bars / trace signal */}
        <rect x="38" y="88" width="16" height="38" rx="3" className="fill-cyan-500/25 stroke-cyan-400 light:stroke-cyan-700" strokeWidth="1.2" />
        <rect x="64" y="70" width="16" height="56" rx="3" className="fill-cyan-500/35 stroke-cyan-400 light:stroke-cyan-700" strokeWidth="1.2" />
        <rect x="90" y="54" width="16" height="72" rx="3" className="fill-indigo-500/30 stroke-indigo-400 light:stroke-indigo-700" strokeWidth="1.2" />
        <rect x="116" y="38" width="16" height="88" rx="3" className="fill-emerald-500/30 stroke-emerald-400 light:stroke-emerald-700" strokeWidth="1.2" />

        {/* Graph / tree state path */}
        <path
          d="M178 96 L224 52 L274 78 L320 38"
          pathLength="1"
          className={`stroke-cyan-400 light:stroke-cyan-700 ${shouldAnimate ? 'algolens-path-draw-active' : ''}`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M224 52 L262 106 L320 96"
          pathLength="1"
          className={`stroke-[#8B949E] light:stroke-slate-400 ${shouldAnimate ? 'algolens-path-draw-active' : ''}`}
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {/* Nodes */}
        <circle cx="178" cy="96" r="6" className="fill-[#141920] light:fill-white stroke-cyan-400 light:stroke-cyan-700" strokeWidth="2" />
        <circle cx="224" cy="52" r="7" className="fill-[#141920] light:fill-white stroke-indigo-400 light:stroke-indigo-700" strokeWidth="2" />
        <circle cx="274" cy="78" r="6" className="fill-[#141920] light:fill-white stroke-cyan-400 light:stroke-cyan-700" strokeWidth="2" />
        <circle cx="320" cy="38" r="7" className="fill-[#141920] light:fill-white stroke-emerald-400 light:stroke-emerald-700" strokeWidth="2" />
        <circle cx="262" cy="106" r="5" className="fill-[#141920] light:fill-white stroke-[#8B949E] light:stroke-slate-500" strokeWidth="1.5" />
        <circle cx="320" cy="96" r="5" className="fill-[#141920] light:fill-white stroke-[#8B949E] light:stroke-slate-500" strokeWidth="1.5" />

        {/* Optical lens reticle */}
        <circle cx="224" cy="52" r="16" className="stroke-cyan-400/40 light:stroke-cyan-600/35" strokeWidth="1.2" strokeDasharray="3 3" />
      </svg>
      <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[#8B949E] light:text-slate-600">
        <span>Deterministic Step Engine</span>
        <span className="text-cyan-400 light:text-cyan-700">Local-first + Optional Sync</span>
      </div>
    </div>
  );
}

/**
 * Shared two-column Instrument Bench layout for Authentication, Verification, and Recovery pages.
 */
export function AuthLayout({
  title,
  subtitle,
  children,
  returnTo = '/',
  footerLinks = null,
}) {
  const { configured } = useOptionalAuth();
  const summary = useMemo(() => getCurriculumSummary(), []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link
          to={returnTo || '/'}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Continue as guest</span>
        </Link>

        <span className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
          Open educational access • No login required to study
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Instrument Bench identity & genuine inventory */}
        <section
          aria-label="AlgoLens platform overview"
          className="hidden lg:flex lg:col-span-5 flex-col gap-4 rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <AnimatedLogo size="lg" animate />
            <div>
              <div className="font-bold text-lg tracking-tight text-[#E6EDF3] light:text-slate-900">
                Algo<span className="text-cyan-400 light:text-cyan-700">Lens</span>
              </div>
              <div className="text-xs text-[#8B949E] light:text-slate-600">
                Visualize. Understand. Implement.
              </div>
            </div>
          </div>

          <AuthBenchIllustration />

          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Sign in optionally to personalize your dashboard, bookmark algorithms, and synchronize learning progress across devices. All visualizations and reference implementations remain freely accessible in guest mode.
          </p>

          <dl className="grid grid-cols-2 gap-2 pt-2 border-t border-[#2B313A] light:border-slate-200 text-xs">
            <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 p-2.5">
              <dt className="text-[11px] text-[#8B949E] light:text-slate-600">Curriculum</dt>
              <dd className="font-mono font-bold tabular-nums text-[#E6EDF3] light:text-slate-900">
                {summary.totalCurriculumEntries} Algorithms
              </dd>
            </div>
            <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 p-2.5">
              <dt className="text-[11px] text-[#8B949E] light:text-slate-600">Source Library</dt>
              <dd className="font-mono font-bold tabular-nums text-[#E6EDF3] light:text-slate-900">
                {summary.totalNativeSources} Files · 5 Langs
              </dd>
            </div>
            <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 p-2.5">
              <dt className="text-[11px] text-[#8B949E] light:text-slate-600">Learning Hubs</dt>
              <dd className="font-mono font-bold tabular-nums text-[#E6EDF3] light:text-slate-900">
                {summary.families.length} Categories
              </dd>
            </div>
            <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 p-2.5">
              <dt className="text-[11px] text-[#8B949E] light:text-slate-600">Comparison Labs</dt>
              <dd className="font-mono font-bold tabular-nums text-[#E6EDF3] light:text-slate-900">
                {summary.laboratories.length} Labs
              </dd>
            </div>
          </dl>

          <div className="flex items-start gap-2 pt-2 border-t border-[#2B313A] light:border-slate-200 text-[11px] text-[#8B949E] light:text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-400 light:text-emerald-700 shrink-0 mt-0.5" />
            <span>
              Passwords are handled exclusively by Supabase Auth with salted one-way hashing and are never readable or stored in AlgoLens application tables.
            </span>
          </div>
        </section>

        {/* Right column: Compact Auth Card */}
        <section className="lg:col-span-7 rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-5 sm:p-6 shadow-sm space-y-5">
          {/* Compact mobile brand header */}
          <div className="flex lg:hidden items-center gap-2.5 pb-3 border-b border-[#2B313A] light:border-slate-200">
            <AnimatedLogo size="sm" animate={false} />
            <div>
              <div className="font-bold text-sm text-[#E6EDF3] light:text-slate-900">
                Algo<span className="text-cyan-400 light:text-cyan-700">Lens</span>
              </div>
              <div className="text-[11px] text-[#8B949E] light:text-slate-600">
                The Instrument Bench
              </div>
            </div>
          </div>

          <header className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600">
                {subtitle}
              </p>
            )}
          </header>

          {!configured && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 light:text-amber-900"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400 light:text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold">Cloud authentication is not configured</div>
                <p className="text-[11px] opacity-90 leading-relaxed">
                  Public Supabase credentials (<code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code>) are not set for this build. All 184 algorithm workspaces, source code references, and local progress remain fully usable in Guest mode.
                </p>
              </div>
            </div>
          )}

          {children}

          {footerLinks && (
            <div className="pt-4 border-t border-[#2B313A] light:border-slate-200 text-xs text-[#8B949E] light:text-slate-600">
              {footerLinks}
            </div>
          )}

          <div className="pt-2 text-[11px] text-[#8B949E] light:text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <span>
              AlgoLens collects only essential account data.{' '}
              <Link to="/about" className="text-cyan-400 light:text-cyan-700 hover:underline">
                Privacy &amp; Data Notice
              </Link>
            </span>
            <Link
              to={returnTo || '/'}
              className="text-cyan-400 light:text-cyan-700 hover:underline font-medium"
            >
              Use without account →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
