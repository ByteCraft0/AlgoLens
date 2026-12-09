import { useMotionPreference } from '../../hooks/useMotionPreference.js';

/**
 * Four original technical SVG illustrations for Morning, Afternoon, Evening, and Night.
 * Compatible with Developer Dark and Clean Light; never alters user theme preferences.
 */
export function TimeOfDayIllustration({ period = 'morning', animate = false, className = 'w-28 h-16' }) {
  const { shouldAnimate } = useMotionPreference();
  const drawClass = animate && shouldAnimate ? 'algolens-path-draw-active' : '';

  if (period === 'afternoon') {
    return (
      <svg viewBox="0 0 120 68" className={className} fill="none" aria-hidden="true" data-period="afternoon">
        {/* Technical grid lines */}
        <line x1="10" y1="56" x2="110" y2="56" className="stroke-[#2B313A] light:stroke-slate-300" strokeWidth="1" />
        <line x1="60" y1="10" x2="60" y2="56" className="stroke-[#2B313A] light:stroke-slate-300" strokeWidth="1" strokeDasharray="2 3" />
        {/* Computational geometry arcs */}
        <path
          d="M28 56 A32 32 0 0 1 92 56"
          pathLength="1"
          className={`stroke-amber-400/50 light:stroke-amber-600/50 ${drawClass}`}
          strokeWidth="1.3"
        />
        <path
          d="M42 56 A18 18 0 0 1 78 56"
          pathLength="1"
          className={`stroke-cyan-400/60 light:stroke-cyan-700/60 ${drawClass}`}
          strokeWidth="1.3"
        />
        {/* Crisp solar node */}
        <circle cx="60" cy="24" r="9" className="fill-amber-400/20 stroke-amber-400 light:fill-amber-200/60 light:stroke-amber-600" strokeWidth="1.6" />
        <line x1="60" y1="8" x2="60" y2="12" className="stroke-amber-400 light:stroke-amber-600" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="44" y1="24" x2="48" y2="24" className="stroke-amber-400 light:stroke-amber-600" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="72" y1="24" x2="76" y2="24" className="stroke-amber-400 light:stroke-amber-600" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="42" cy="56" r="2.2" className="fill-cyan-400 light:fill-cyan-700" />
        <circle cx="78" cy="56" r="2.2" className="fill-cyan-400 light:fill-cyan-700" />
      </svg>
    );
  }

  if (period === 'evening') {
    return (
      <svg viewBox="0 0 120 68" className={className} fill="none" aria-hidden="true" data-period="evening">
        {/* Horizon & graph connections */}
        <line x1="10" y1="50" x2="110" y2="50" className="stroke-[#2B313A] light:stroke-slate-300" strokeWidth="1.2" />
        {/* Setting sun disc */}
        <path
          d="M44 50 A16 16 0 0 1 76 50"
          pathLength="1"
          className={`fill-orange-400/20 stroke-orange-400 light:fill-orange-200/70 light:stroke-orange-600 ${drawClass}`}
          strokeWidth="1.6"
        />
        {/* Connected graph trace */}
        <path
          d="M18 38 L42 26 L74 34 L102 20"
          pathLength="1"
          className={`stroke-rose-400/80 light:stroke-rose-600/80 ${drawClass}`}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="38" r="2.5" className="fill-[#141920] light:fill-white stroke-orange-400 light:stroke-orange-600" strokeWidth="1.5" />
        <circle cx="42" cy="26" r="2.5" className="fill-[#141920] light:fill-white stroke-rose-400 light:stroke-rose-600" strokeWidth="1.5" />
        <circle cx="74" cy="34" r="2.5" className="fill-[#141920] light:fill-white stroke-orange-400 light:stroke-orange-600" strokeWidth="1.5" />
        <circle cx="102" cy="20" r="2.5" className="fill-[#141920] light:fill-white stroke-cyan-400 light:stroke-cyan-700" strokeWidth="1.5" />
      </svg>
    );
  }

  if (period === 'night') {
    return (
      <svg viewBox="0 0 120 68" className={className} fill="none" aria-hidden="true" data-period="night">
        <line x1="12" y1="56" x2="108" y2="56" className="stroke-[#2B313A] light:stroke-slate-300" strokeWidth="1" />
        {/* Crescent moon */}
        <path
          d="M66 15 A14 14 0 1 0 80 35 A11 11 0 1 1 66 15 Z"
          pathLength="1"
          className={`fill-indigo-400/20 stroke-indigo-400 light:fill-indigo-100 light:stroke-indigo-700 ${drawClass}`}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Minimal constellation / technical nodes */}
        <path
          d="M22 40 L38 24 L50 38"
          pathLength="1"
          className={`stroke-indigo-400/50 light:stroke-indigo-500/60 ${drawClass}`}
          strokeWidth="1.2"
          strokeDasharray="3 2"
        />
        <circle cx="22" cy="40" r="2" className="fill-indigo-400 light:fill-indigo-700" />
        <circle cx="38" cy="24" r="2.2" className="fill-cyan-400 light:fill-cyan-700" />
        <circle cx="50" cy="38" r="1.8" className="fill-indigo-400 light:fill-indigo-700" />
        <circle cx="96" cy="22" r="1.6" className="fill-indigo-300 light:fill-indigo-600" />
        <circle cx="92" cy="44" r="1.5" className="fill-cyan-400/80 light:fill-cyan-700" />
      </svg>
    );
  }

  // Morning (default)
  return (
    <svg viewBox="0 0 120 68" className={className} fill="none" aria-hidden="true" data-period="morning">
      {/* Technical grid horizon */}
      <line x1="10" y1="50" x2="110" y2="50" className="stroke-[#2B313A] light:stroke-slate-300" strokeWidth="1.2" />
      <line x1="26" y1="58" x2="94" y2="58" className="stroke-[#2B313A]/70 light:stroke-slate-300" strokeWidth="1" strokeDasharray="3 3" />
      {/* Sunrise arc */}
      <path
        d="M42 50 A18 18 0 0 1 78 50"
        pathLength="1"
        className={`fill-amber-400/20 stroke-amber-400 light:fill-amber-200/70 light:stroke-amber-600 ${drawClass}`}
        strokeWidth="1.7"
      />
      {/* Horizon rays */}
      <path
        d="M60 20 L60 26 M36 32 L41 36 M84 32 L79 36"
        pathLength="1"
        className={`stroke-amber-400/80 light:stroke-amber-600 ${drawClass}`}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="24" cy="50" r="2" className="fill-cyan-400 light:fill-cyan-700" />
      <circle cx="96" cy="50" r="2" className="fill-cyan-400 light:fill-cyan-700" />
    </svg>
  );
}
