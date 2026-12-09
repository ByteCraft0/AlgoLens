import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Copy,
  Check,
  RotateCcw,
  Maximize2,
  Minimize2,
  ChevronDown,
  Sun,
  Moon,
  Menu,
  X,
} from 'lucide-react';
import { useMotionPreference } from '../../hooks/useMotionPreference.js';

/**
 * Shared animated icon switcher for core workbench controls.
 * Preserves immediate state transitions and falls back cleanly under reduced motion.
 */
export function AnimatedIcon({
  variant,
  active = false,
  className = 'w-4 h-4',
  triggerKey = 0,
}) {
  const { shouldAnimate } = useMotionPreference();
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    if (variant !== 'restart' || !triggerKey || !shouldAnimate) return undefined;
    setSpinning(true);
    const id = setTimeout(() => setSpinning(false), 320);
    return () => clearTimeout(id);
  }, [variant, triggerKey, shouldAnimate]);

  switch (variant) {
    case 'play-pause':
      return active ? (
        <Pause className={`${className} fill-current transition-transform duration-150`} />
      ) : (
        <Play className={`${className} fill-current transition-transform duration-150`} />
      );
    case 'copy':
      return active ? (
        <Check className={`${className} text-emerald-400 light:text-emerald-600 transition-transform duration-150 scale-105`} />
      ) : (
        <Copy className={`${className} transition-transform duration-150`} />
      );
    case 'restart':
      return (
        <RotateCcw
          className={`${className} transition-transform duration-300 ${
            spinning ? '-rotate-180' : ''
          }`}
        />
      );
    case 'expand':
      return active ? (
        <Minimize2 className={`${className} transition-transform duration-150`} />
      ) : (
        <Maximize2 className={`${className} transition-transform duration-150`} />
      );
    case 'chevron':
      return (
        <ChevronDown
          className={`${className} transition-transform duration-200 ${
            active ? 'rotate-180' : ''
          }`}
        />
      );
    case 'theme':
      return active ? (
        <Sun className={`${className} text-amber-400 transition-transform duration-200`} />
      ) : (
        <Moon className={`${className} text-slate-700 transition-transform duration-200`} />
      );
    case 'menu':
      return active ? (
        <X className={`${className} transition-transform duration-150`} />
      ) : (
        <Menu className={`${className} transition-transform duration-150`} />
      );
    default:
      return null;
  }
}

/**
 * Short rolling counter for summary cards & analytics (never used to lag live engine counters).
 */
export function AnimatedCounter({ value, duration = 420, instant = false, className = '' }) {
  const numericTarget = Number.isFinite(Number(value)) ? Number(value) : 0;
  const { shouldAnimate } = useMotionPreference();
  const [display, setDisplay] = useState(numericTarget);
  const prevRef = useRef(numericTarget);

  useEffect(() => {
    if (instant || !shouldAnimate || typeof requestAnimationFrame !== 'function') {
      prevRef.current = numericTarget;
      setDisplay(numericTarget);
      return undefined;
    }

    const from = prevRef.current;
    if (from === numericTarget) return undefined;

    let rafId = null;
    const start = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // Decelerating cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(from + (numericTarget - from) * eased);
      setDisplay(current);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = numericTarget;
        setDisplay(numericTarget);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      prevRef.current = numericTarget;
    };
  }, [numericTarget, duration, instant, shouldAnimate]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
}

/**
 * Screen-reader-safe heading reveal that keeps full semantic text intact.
 */
export function RevealText({ text, as: Tag = 'span', className = '' }) {
  const { shouldAnimate } = useMotionPreference();
  return (
    <Tag className={`${shouldAnimate ? 'algolens-fade-up' : ''} ${className}`.trim()}>
      {text}
    </Tag>
  );
}

/**
 * Capped non-uniform stagger container for small groups (max 8 items staggered, <=240ms total).
 */
export function StaggerGroup({ children, className = '', stepMs = 36, maxItems = 8 }) {
  const { shouldAnimate } = useMotionPreference();
  const items = Array.isArray(children) ? children : [children];

  return (
    <div className={className}>
      {items.map((child, idx) => {
        if (!child) return null;
        if (!shouldAnimate || idx >= maxItems) {
          return child;
        }
        // Slightly shrinking step interval for organic non-uniform wave
        const delay = Math.round(idx * stepMs * Math.max(0.65, 1 - idx * 0.04));
        return (
          <div
            key={child.key ?? idx}
            className="algolens-stagger-item"
            style={{ '--stagger-delay': `${delay}ms` }}
          >
            {child}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Geometry-matched loading skeleton (static surface under reduced motion).
 */
export function WorkspaceSkeleton({ variant = 'workspace' }) {
  const { shouldAnimate } = useMotionPreference();
  const pulseClass = shouldAnimate ? 'animate-pulse' : '';

  if (variant === 'editor') {
    return (
      <div
        data-testid="workspace-skeleton-editor"
        className="h-[420px] rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-4 space-y-3"
      >
        <div className={`h-7 w-64 rounded bg-[#1C2128] light:bg-slate-200 ${pulseClass}`} />
        <div className="space-y-2 pt-2">
          {[78, 62, 85, 50, 72, 66, 40].map((w, i) => (
            <div
              key={i}
              style={{ width: `${w}%` }}
              className={`h-3.5 rounded bg-[#1C2128] light:bg-slate-100 ${pulseClass}`}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="workspace-skeleton"
      className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5"
    >
      <div className="space-y-2 border-b border-[#2B313A] light:border-slate-200 pb-4">
        <div className={`h-4 w-40 rounded bg-[#1C2128] light:bg-slate-200 ${pulseClass}`} />
        <div className={`h-7 w-72 rounded bg-[#1C2128] light:bg-slate-200 ${pulseClass}`} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-8 h-[380px] rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white ${pulseClass}`} />
        <div className={`lg:col-span-4 h-[380px] rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white ${pulseClass}`} />
      </div>
    </div>
  );
}

/**
 * Original AlgoLens SVG mark combining optical lens, graph nodes, and connection path.
 * Draws smoothly when animate={true} and reduced motion is off; static fallback otherwise.
 */
export function AnimatedLogo({ size = 'sm', animate = false }) {
  const { shouldAnimate } = useMotionPreference();
  const draw = animate && shouldAnimate;
  const dims = size === 'lg' ? 'w-12 h-12' : 'w-8 h-8';

  return (
    <div
      className={`${dims} rounded-lg bg-cyan-500/12 border border-cyan-500/30 light:bg-cyan-50 light:border-cyan-200 flex items-center justify-center text-cyan-400 light:text-cyan-700 shrink-0`}
    >
      <svg
        className={size === 'lg' ? 'w-7 h-7' : 'w-4 h-4'}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle
          cx="11"
          cy="11"
          r="7"
          pathLength="1"
          className={draw ? 'algolens-path-draw-active' : ''}
        />
        <path
          d="m21 21-4.3-4.3"
          pathLength="1"
          className={draw ? 'algolens-path-draw-active' : ''}
        />
        <path
          d="M8.5 13.2 11 9.2l2.5 3.2"
          pathLength="1"
          strokeWidth="1.6"
          className={draw ? 'algolens-path-draw-active' : ''}
        />
        <circle cx="8.5" cy="13.2" r="1" fill="currentColor" stroke="none" />
        <circle cx="11" cy="9.2" r="1" fill="currentColor" stroke="none" />
        <circle cx="13.5" cy="12.4" r="1" fill="currentColor" stroke="none" />
      </svg>
    </div>
  );
}
