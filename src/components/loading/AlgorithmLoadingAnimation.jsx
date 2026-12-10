import { useMotionPreference } from '../../hooks/useMotionPreference.js';
import { AnimatedLogo } from '../ui/MotionPrimitives.jsx';
import { LOADING_META } from './loadingRegistry.js';

function PulseBarsSvg({ animate }) {
  const bars = [
    { x: 16, h: 28, cls: 'fill-cyan-500/45 stroke-cyan-400', delay: '0ms' },
    { x: 34, h: 46, cls: 'fill-indigo-500/50 stroke-indigo-400', delay: '120ms' },
    { x: 52, h: 36, cls: 'fill-amber-400/50 stroke-amber-400', delay: '240ms' },
    { x: 70, h: 54, cls: 'fill-emerald-500/45 stroke-emerald-400', delay: '360ms' },
    { x: 88, h: 42, cls: 'fill-cyan-500/45 stroke-cyan-400', delay: '480ms' },
  ];
  return (
    <svg viewBox="0 0 120 72" className="w-28 h-16" fill="none" aria-hidden="true" focusable="false">
      {bars.map((b) => (
        <rect
          key={b.x}
          x={b.x}
          y={64 - b.h}
          width="12"
          height={b.h}
          rx="2.5"
          strokeWidth="1.2"
          className={`${b.cls} ${animate ? 'algolens-loader-bar' : ''}`}
          style={animate ? { animationDelay: b.delay } : undefined}
        />
      ))}
    </svg>
  );
}

function SearchCellsSvg({ animate }) {
  const cells = [2, 5, 8, 12, 16, 21];
  return (
    <svg viewBox="0 0 144 56" className="w-32 h-14" fill="none" aria-hidden="true" focusable="false">
      {cells.map((val, idx) => {
        const isMid = idx === 2 || idx === 3;
        const inRange = idx >= 1 && idx <= 4;
        return (
          <g key={val}>
            <rect
              x={8 + idx * 22}
              y="16"
              width="18"
              height="22"
              rx="3"
              className={`${
                isMid
                  ? 'fill-cyan-500/30 stroke-cyan-400'
                  : inRange
                    ? 'fill-[#212830] light:fill-slate-100 stroke-[#3D444D]'
                    : 'fill-[#161B22] light:fill-slate-50 stroke-[#30363D] opacity-45'
              } ${isMid && animate ? 'algolens-skeleton-pulse' : ''}`}
              strokeWidth="1.2"
            />
          </g>
        );
      })}
      <path d="M30 46 L114 46" className="stroke-cyan-400/60" strokeWidth="1.5" strokeDasharray="3 2" />
    </svg>
  );
}

function ConvergingPointersSvg({ animate }) {
  return (
    <svg viewBox="0 0 132 56" className="w-32 h-14" fill="none" aria-hidden="true" focusable="false">
      {[0, 1, 2, 3, 4].map((idx) => (
        <rect
          key={idx}
          x={14 + idx * 22}
          y="20"
          width="16"
          height="18"
          rx="3"
          className="fill-[#212830] light:fill-slate-100 stroke-[#30363D] light:stroke-slate-300"
          strokeWidth="1.2"
        />
      ))}
      <circle
        cx="22"
        cy="11"
        r="4"
        className={`fill-cyan-400 ${animate ? 'algolens-skeleton-pulse' : ''}`}
      />
      <circle
        cx="110"
        cy="11"
        r="4"
        className={`fill-indigo-400 ${animate ? 'algolens-skeleton-pulse' : ''}`}
      />
    </svg>
  );
}

function MovingWindowSvg({ animate }) {
  return (
    <svg viewBox="0 0 136 56" className="w-32 h-14" fill="none" aria-hidden="true" focusable="false">
      {[0, 1, 2, 3, 4, 5].map((idx) => (
        <rect
          key={idx}
          x={10 + idx * 20}
          y="20"
          width="15"
          height="18"
          rx="2.5"
          className="fill-[#212830] light:fill-slate-100 stroke-[#30363D] light:stroke-slate-300"
          strokeWidth="1"
        />
      ))}
      <rect
        x="8"
        y="16"
        width="59"
        height="26"
        rx="4"
        className={`fill-cyan-500/15 stroke-cyan-400 ${animate ? 'algolens-loader-window' : ''}`}
        strokeWidth="1.5"
      />
    </svg>
  );
}

function PatternMatchingSvg({ animate }) {
  return (
    <svg viewBox="0 0 136 56" className="w-32 h-14" fill="none" aria-hidden="true" focusable="false">
      {[0, 1, 2, 3, 4, 5].map((idx) => (
        <rect
          key={idx}
          x={10 + idx * 20}
          y="12"
          width="15"
          height="14"
          rx="2"
          className="fill-[#212830] light:fill-slate-100 stroke-[#30363D]"
          strokeWidth="1"
        />
      ))}
      <g className={animate ? 'algolens-loader-window' : ''}>
        {[0, 1, 2].map((idx) => (
          <rect
            key={idx}
            x={10 + idx * 20}
            y="32"
            width="15"
            height="14"
            rx="2"
            className="fill-emerald-500/25 stroke-emerald-400"
            strokeWidth="1.2"
          />
        ))}
      </g>
    </svg>
  );
}

function NodeConnectionSvg({ animate }) {
  return (
    <svg viewBox="0 0 140 52" className="w-32 h-14" fill="none" aria-hidden="true" focusable="false">
      {[16, 62, 108].map((x, idx) => (
        <g key={x} className={animate ? 'algolens-skeleton-pulse' : ''} style={animate ? { animationDelay: `${idx * 150}ms` } : undefined}>
          <rect x={x} y="16" width="24" height="20" rx="4" className="fill-[#212830] light:fill-white stroke-cyan-400/70" strokeWidth="1.3" />
          {idx < 2 && <line x1={x + 24} y1="26" x2={x + 46} y2="26" className="stroke-indigo-400" strokeWidth="1.5" />}
        </g>
      ))}
    </svg>
  );
}

function BranchExpansionSvg({ animate }) {
  return (
    <svg viewBox="0 0 120 68" className="w-28 h-16" fill="none" aria-hidden="true" focusable="false">
      <line x1="60" y1="16" x2="34" y2="42" className="stroke-[#3D444D] light:stroke-slate-400" strokeWidth="1.5" />
      <line x1="60" y1="16" x2="86" y2="42" className="stroke-[#3D444D] light:stroke-slate-400" strokeWidth="1.5" />
      <circle cx="60" cy="14" r="7" className="fill-cyan-500/25 stroke-cyan-400" strokeWidth="1.5" />
      <circle cx="34" cy="44" r="6" className={`fill-indigo-500/25 stroke-indigo-400 ${animate ? 'algolens-skeleton-pulse' : ''}`} strokeWidth="1.5" />
      <circle cx="86" cy="44" r="6" className={`fill-emerald-500/25 stroke-emerald-400 ${animate ? 'algolens-skeleton-pulse' : ''}`} strokeWidth="1.5" />
    </svg>
  );
}

function HashBucketSvg({ animate }) {
  return (
    <svg viewBox="0 0 120 64" className="w-28 h-16" fill="none" aria-hidden="true" focusable="false">
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={14 + i * 24}
          y="36"
          width="18"
          height="18"
          rx="3"
          className="fill-[#212830] light:fill-slate-100 stroke-[#3D444D]"
          strokeWidth="1.2"
        />
      ))}
      <circle
        cx="47"
        cy="20"
        r="5.5"
        className={`fill-cyan-400 ${animate ? 'algolens-loader-drop' : ''}`}
      />
    </svg>
  );
}

function GraphNetworkSvg({ animate }) {
  return (
    <svg viewBox="0 0 120 68" className="w-28 h-16" fill="none" aria-hidden="true" focusable="false">
      <line x1="26" y1="42" x2="58" y2="18" className="stroke-cyan-400/50" strokeWidth="1.5" />
      <line x1="58" y1="18" x2="94" y2="42" className="stroke-indigo-400/50" strokeWidth="1.5" />
      <line x1="26" y1="42" x2="94" y2="42" className="stroke-[#3D444D]" strokeWidth="1.2" />
      <circle cx="26" cy="42" r="6" className={`fill-cyan-500/25 stroke-cyan-400 ${animate ? 'algolens-skeleton-pulse' : ''}`} strokeWidth="1.5" />
      <circle cx="58" cy="18" r="6" className="fill-indigo-500/25 stroke-indigo-400" strokeWidth="1.5" />
      <circle cx="94" cy="42" r="6" className="fill-emerald-500/25 stroke-emerald-400" strokeWidth="1.5" />
    </svg>
  );
}

function ParallelTracksSvg({ animate }) {
  return (
    <div className="w-40 space-y-2 py-2" aria-hidden="true">
      <div className="h-2.5 rounded-full bg-[#212830] light:bg-slate-200 overflow-hidden">
        <div className={`h-full w-2/3 rounded-full bg-cyan-400 ${animate ? 'algolens-skeleton-pulse' : ''}`} />
      </div>
      <div className="h-2.5 rounded-full bg-[#212830] light:bg-slate-200 overflow-hidden">
        <div
          className={`h-full w-1/2 rounded-full bg-indigo-400 ${animate ? 'algolens-skeleton-pulse' : ''}`}
          style={animate ? { animationDelay: '220ms' } : undefined}
        />
      </div>
    </div>
  );
}

function TerminalSkeletonSvg({ animate }) {
  return (
    <div className="w-44 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 p-2.5 space-y-1.5" aria-hidden="true">
      <div className={`h-2 w-24 rounded bg-cyan-400/35 ${animate ? 'algolens-skeleton-pulse' : ''}`} />
      <div className="h-2 w-36 rounded bg-[#212830] light:bg-slate-200" />
      <div className="h-2 w-28 rounded bg-[#212830] light:bg-slate-200" />
    </div>
  );
}

/**
 * Startup & session initialization loader featuring AlgoLens Logo Assembly.
 */
export function AppInitializationLoader({
  status = 'Initializing AlgoLens',
  detail = 'Restoring your authenticated session...',
}) {
  const { shouldAnimate } = useMotionPreference();
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="app-init-loader"
      className="min-h-dvh min-h-screen w-full bg-[#0D1117] light:bg-[#F3F5F8] text-[#E6EDF3] light:text-slate-900 flex flex-col items-center justify-center px-4 text-center"
    >
      <div className="rounded-2xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-7 shadow-lg max-w-sm w-full flex flex-col items-center gap-4">
        <AnimatedLogo size="lg" animate={shouldAnimate} />
        <div className="space-y-1">
          <div className="text-sm font-semibold tracking-tight">{status}</div>
          <p className="text-xs text-[#8B949E] light:text-slate-600 font-mono">{detail}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Domain-adapted contextual loader for workspaces, labs, and editor states.
 */
export function AlgorithmLoadingAnimation({ variant = 'sorting', statusMessage = null }) {
  const { shouldAnimate } = useMotionPreference();
  const meta = LOADING_META[variant] || LOADING_META.content;

  const renderGraphic = () => {
    switch (variant) {
      case 'app-init':
        return <AnimatedLogo size="lg" animate={shouldAnimate} />;
      case 'sorting':
        return <PulseBarsSvg animate={shouldAnimate} />;
      case 'searching':
        return <SearchCellsSvg animate={shouldAnimate} />;
      case 'two-pointers':
        return <ConvergingPointersSvg animate={shouldAnimate} />;
      case 'sliding-window':
        return <MovingWindowSvg animate={shouldAnimate} />;
      case 'strings':
        return <PatternMatchingSvg animate={shouldAnimate} />;
      case 'data-structures':
        return <NodeConnectionSvg animate={shouldAnimate} />;
      case 'trees':
      case 'advanced':
        return <BranchExpansionSvg animate={shouldAnimate} />;
      case 'hashing':
        return <HashBucketSvg animate={shouldAnimate} />;
      case 'graphs':
        return <GraphNetworkSvg animate={shouldAnimate} />;
      case 'editor':
        return <TerminalSkeletonSvg animate={shouldAnimate} />;
      case 'labs':
        return <ParallelTracksSvg animate={shouldAnimate} />;
      case 'hardware-lab':
        return <SearchCellsSvg animate={shouldAnimate} />;
      default:
        return <PulseBarsSvg animate={shouldAnimate} />;
    }
  };

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid={`contextual-loader-${variant}`}
      className="min-h-[280px] w-full flex flex-col items-center justify-center p-6 text-center"
    >
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-7 py-6 flex flex-col items-center gap-3 shadow-sm max-w-sm w-full">
        {renderGraphic()}
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900">
            {meta.label}
          </div>
          <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
            {statusMessage || meta.detail}
          </div>
        </div>
      </div>
    </div>
  );
}
