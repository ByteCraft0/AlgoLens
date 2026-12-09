import { useState, useEffect } from 'react';
import { useMotionPreference } from '../../hooks/useMotionPreference.js';

/**
 * Ten distinct domain-specific SVG technical illustrations and short preview sequences.
 * Previews trigger on initial reveal, hover, keyboard focus, or deliberate tap—never as permanent idle loops.
 */
export function CategoryIllustration({
  category,
  className = 'w-20 h-14',
  activePreview = false,
  autoReveal = false,
}) {
  const { shouldAnimate } = useMotionPreference();
  const [revealed, setRevealed] = useState(false);
  const [tapActive, setTapActive] = useState(false);

  useEffect(() => {
    if (!autoReveal || !shouldAnimate) return undefined;
    setRevealed(true);
    const id = setTimeout(() => setRevealed(false), 950);
    return () => clearTimeout(id);
  }, [autoReveal, shouldAnimate]);

  useEffect(() => {
    if (!tapActive) return undefined;
    const id = setTimeout(() => setTapActive(false), 950);
    return () => clearTimeout(id);
  }, [tapActive]);

  const handlePointerDown = (e) => {
    if (!shouldAnimate || e.pointerType === 'mouse') return;
    setTapActive(false);
    setTimeout(() => setTapActive(true), 0);
  };

  const previewClass = shouldAnimate && (activePreview || revealed || tapActive) ? 'is-previewing' : '';
  const svgClass = `${className} ${previewClass}`.trim();

  switch (category) {
    case 'sorting':
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} aria-hidden="true">
          <rect x="6" y="34" width="10" height="16" rx="2" className="fill-cyan-500/35 light:fill-cyan-500/40" />
          <g className="preview-sort-a">
            <rect x="20" y="16" width="10" height="34" rx="2" className="fill-cyan-400 light:fill-cyan-600" />
          </g>
          <g className="preview-sort-b">
            <rect x="34" y="28" width="10" height="22" rx="2" className="fill-amber-400/80 light:fill-amber-500" />
          </g>
          <rect x="48" y="14" width="10" height="36" rx="2" className="fill-cyan-400/65 light:fill-cyan-600/70" />
          <rect x="62" y="18" width="10" height="32" rx="2" className="fill-cyan-500/45 light:fill-cyan-500/50" />
          <rect x="76" y="8" width="10" height="42" rx="2" className="fill-emerald-400/80 light:fill-emerald-600" />
          <path
            d="M25 11 Q32 5 39 11"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="2 2"
            className="text-cyan-300 light:text-cyan-700"
          />
        </svg>
      );

    case 'searching':
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} aria-hidden="true">
          {[6, 21, 36, 51, 66, 81].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y="22"
              width="12"
              height="16"
              rx="2.5"
              className={
                idx === 3
                  ? 'fill-sky-400/35 stroke-sky-400 light:fill-sky-200 light:stroke-sky-600'
                  : idx < 2 || idx > 4
                    ? 'fill-sky-500/5 stroke-sky-500/20 light:fill-slate-100 light:stroke-slate-200 opacity-55'
                    : 'fill-sky-500/15 stroke-sky-500/45 light:fill-sky-50 light:stroke-sky-400'
              }
              strokeWidth="1.4"
            />
          ))}
          <g className="preview-search-lens">
            <circle cx="57" cy="14" r="5" className="stroke-sky-400 light:stroke-sky-600" strokeWidth="1.6" />
            <path d="M61 18 L66 22" className="stroke-sky-400 light:stroke-sky-600" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M51 44 H63" className="stroke-sky-400 light:stroke-sky-600" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'twoPointers':
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} aria-hidden="true">
          {[8, 22, 36, 50, 64, 78].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y="20"
              width="11"
              height="14"
              rx="2"
              className={
                idx === 1 || idx === 4
                  ? 'fill-teal-400/30 stroke-teal-400 light:fill-teal-100 light:stroke-teal-600'
                  : 'fill-teal-500/10 stroke-teal-500/30 light:fill-slate-100 light:stroke-slate-300'
              }
              strokeWidth="1.3"
            />
          ))}
          <g className="preview-tp-left">
            <path d="M18 44 L27 38 M27 38 L21 38 M27 38 L27 43" className="stroke-teal-400 light:stroke-teal-600" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g className="preview-tp-right">
            <path d="M78 44 L69 38 M69 38 L75 38 M69 38 L69 43" className="stroke-teal-400 light:stroke-teal-600" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <path d="M27 12 H69" className="stroke-teal-400/60 light:stroke-teal-600/70" strokeWidth="1.4" strokeDasharray="3 2" />
        </svg>
      );

    case 'slidingWindow':
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} aria-hidden="true">
          {[6, 21, 36, 51, 66, 81].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y="21"
              width="11"
              height="15"
              rx="2"
              className={
                idx >= 2 && idx <= 4
                  ? 'fill-emerald-400/30 stroke-emerald-400 light:fill-emerald-100 light:stroke-emerald-600'
                  : 'fill-emerald-500/10 stroke-emerald-500/25 light:fill-slate-100 light:stroke-slate-300'
              }
              strokeWidth="1.3"
            />
          ))}
          <g className="preview-window-frame">
            <rect x="33" y="15" width="47" height="27" rx="4" className="stroke-emerald-400 light:stroke-emerald-600" strokeWidth="1.7" strokeDasharray="3 2" />
            <path d="M82 28 H91 M87 24 L91 28 L87 32" className="stroke-emerald-400 light:stroke-emerald-600" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'strings':
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} aria-hidden="true">
          {[8, 22, 36, 50, 64, 78].map((x, idx) => (
            <rect
              key={`t-${x}`}
              x={x}
              y="10"
              width="11"
              height="13"
              rx="2"
              className={
                idx >= 2 && idx <= 4
                  ? 'fill-violet-400/30 stroke-violet-400 light:fill-violet-100 light:stroke-violet-600'
                  : 'fill-violet-500/10 stroke-violet-500/30 light:fill-slate-100 light:stroke-slate-300'
              }
              strokeWidth="1.2"
            />
          ))}
          <g className="preview-string-pattern">
            {[36, 50, 64].map((x) => (
              <g key={`p-${x}`}>
                <line x1={x + 5.5} y1="23" x2={x + 5.5} y2="33" className="stroke-violet-400 light:stroke-violet-600" strokeWidth="1.3" strokeDasharray="2 2" />
                <rect
                  x={x}
                  y="33"
                  width="11"
                  height="13"
                  rx="2"
                  className="fill-violet-400/35 stroke-violet-400 light:fill-violet-200 light:stroke-violet-600"
                  strokeWidth="1.3"
                />
              </g>
            ))}
          </g>
        </svg>
      );

    case 'dataStructures':
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} aria-hidden="true">
          {[8, 38].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="19"
                width="20"
                height="18"
                rx="3"
                className="fill-amber-400/20 stroke-amber-400 light:fill-amber-100 light:stroke-amber-600"
                strokeWidth="1.5"
              />
              <line x1={x + 13} y1="19" x2={x + 13} y2="37" className="stroke-amber-400/60 light:stroke-amber-600/60" strokeWidth="1.2" />
              <path
                d={`M${x + 20} 28 H${x + 29} M${x + 26} 25 L${x + 29} 28 L${x + 26} 31`}
                className="stroke-amber-400 light:stroke-amber-600"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}
          <g className="preview-linked-node">
            <rect
              x="68"
              y="19"
              width="20"
              height="18"
              rx="3"
              className="fill-amber-400/35 stroke-amber-400 light:fill-amber-200 light:stroke-amber-600"
              strokeWidth="1.6"
            />
            <line x1="81" y1="19" x2="81" y2="37" className="stroke-amber-400/70 light:stroke-amber-600/70" strokeWidth="1.2" />
          </g>
        </svg>
      );

    case 'trees':
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} onPointerDown={handlePointerDown} aria-hidden="true">
          <line x1="48" y1="14" x2="28" y2="28" pathLength="1" className="preview-tree-edge stroke-green-400/70 light:stroke-green-600/70" strokeWidth="1.6" />
          <line x1="48" y1="14" x2="68" y2="28" pathLength="1" className="preview-tree-edge stroke-green-400/70 light:stroke-green-600/70" strokeWidth="1.6" />
          <line x1="28" y1="28" x2="18" y2="44" pathLength="1" className="preview-tree-edge stroke-green-400/60 light:stroke-green-600/60" strokeWidth="1.4" />
          <line x1="28" y1="28" x2="38" y2="44" pathLength="1" className="preview-tree-edge stroke-green-400/60 light:stroke-green-600/60" strokeWidth="1.4" />
          <line x1="68" y1="28" x2="78" y2="44" pathLength="1" className="preview-tree-edge stroke-green-400/80 light:stroke-green-600/80" strokeWidth="1.5" />
          <path d="M56 10 A9 9 0 0 1 59 19" className="preview-tree-edge stroke-emerald-400/75 light:stroke-emerald-600/75" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="48" cy="14" r="5.5" className="fill-green-400/35 stroke-green-400 light:fill-green-200 light:stroke-green-600" strokeWidth="1.6" />
          <circle cx="28" cy="28" r="5" className="fill-green-400/25 stroke-green-400 light:fill-green-100 light:stroke-green-600" strokeWidth="1.5" />
          <circle cx="68" cy="28" r="5" className="fill-green-400/25 stroke-green-400 light:fill-green-100 light:stroke-green-600" strokeWidth="1.5" />
          <circle cx="18" cy="44" r="4" className="fill-green-400/20 stroke-green-400 light:fill-green-100 light:stroke-green-600" strokeWidth="1.4" />
          <circle cx="38" cy="44" r="4" className="fill-green-400/20 stroke-green-400 light:fill-green-100 light:stroke-green-600" strokeWidth="1.4" />
          <circle cx="78" cy="44" r="4.5" className="preview-tree-insert fill-emerald-400/45 stroke-emerald-300 light:fill-emerald-200 light:stroke-emerald-700" strokeWidth="1.6" />
        </svg>
      );

    case 'hashing':
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} onPointerDown={handlePointerDown} aria-hidden="true">
          <g className="preview-hash-probe">
            <rect x="8" y="18" width="16" height="18" rx="3" className="fill-orange-400/25 stroke-orange-400 light:fill-orange-100 light:stroke-orange-600" strokeWidth="1.4" />
            <path d="M24 27 H44 M40 23 L44 27 L40 31" className="stroke-orange-400 light:stroke-orange-600" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {[9, 22, 35].map((y, idx) => (
            <g key={y}>
              <rect
                x="48"
                y={y}
                width="18"
                height="10"
                rx="2"
                className={
                  idx === 1
                    ? 'preview-hash-collision fill-orange-400/35 stroke-orange-400 light:fill-orange-200 light:stroke-orange-600'
                    : 'fill-orange-500/10 stroke-orange-500/35 light:fill-slate-100 light:stroke-slate-300'
                }
                strokeWidth="1.3"
              />
              <rect
                x="70"
                y={y}
                width="16"
                height="10"
                rx="2"
                className={
                  idx === 2
                    ? 'preview-dp-cell-2 fill-emerald-400/25 stroke-emerald-400 light:fill-emerald-100 light:stroke-emerald-600'
                    : idx === 1
                    ? 'fill-amber-400/25 stroke-amber-400 light:fill-amber-100 light:stroke-amber-600'
                    : 'fill-orange-500/10 stroke-orange-500/25 light:fill-slate-100 light:stroke-slate-300'
                }
                strokeWidth="1.3"
              />
            </g>
          ))}
        </svg>
      );

    case 'graphs':
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} aria-hidden="true">
          <line x1="20" y1="16" x2="48" y2="12" pathLength="1" className="preview-graph-edge stroke-rose-400/85 light:stroke-rose-600/85" strokeWidth="1.8" />
          <line x1="20" y1="16" x2="32" y2="42" pathLength="1" className="preview-graph-edge stroke-rose-400/45 light:stroke-rose-600/45" strokeWidth="1.4" />
          <line x1="48" y1="12" x2="74" y2="24" pathLength="1" className="preview-graph-edge stroke-rose-400/85 light:stroke-rose-600/85" strokeWidth="1.8" />
          <line x1="48" y1="12" x2="32" y2="42" className="stroke-rose-400/35 light:stroke-rose-600/35" strokeWidth="1.3" strokeDasharray="3 2" />
          <line x1="32" y1="42" x2="64" y2="44" pathLength="1" className="preview-graph-edge stroke-rose-400/75 light:stroke-rose-600/75" strokeWidth="1.6" />
          <line x1="74" y1="24" x2="64" y2="44" pathLength="1" className="preview-graph-edge stroke-rose-400/85 light:stroke-rose-600/85" strokeWidth="1.8" />
          <circle cx="20" cy="16" r="5" className="fill-rose-400/35 stroke-rose-400 light:fill-rose-200 light:stroke-rose-600" strokeWidth="1.6" />
          <circle cx="48" cy="12" r="5" className="fill-rose-400/35 stroke-rose-400 light:fill-rose-200 light:stroke-rose-600" strokeWidth="1.6" />
          <circle cx="74" cy="24" r="5" className="fill-rose-400/30 stroke-rose-400 light:fill-rose-100 light:stroke-rose-600" strokeWidth="1.5" />
          <circle cx="32" cy="42" r="5" className="fill-rose-400/20 stroke-rose-400/70 light:fill-rose-100 light:stroke-rose-500" strokeWidth="1.4" />
          <circle cx="64" cy="44" r="5" className="fill-rose-400/40 stroke-rose-400 light:fill-rose-200 light:stroke-rose-600" strokeWidth="1.6" />
        </svg>
      );

    case 'advanced':
    default:
      return (
        <svg viewBox="0 0 96 56" fill="none" className={svgClass} aria-hidden="true">
          {[14, 34, 54].map((x, col) =>
            [10, 23, 36].map((y, row) => {
              const diag =
                row === 0 && col === 0
                  ? 'preview-dp-cell-1'
                  : row === 1 && col === 1
                    ? 'preview-dp-cell-2'
                    : row === 2 && col === 2
                      ? 'preview-dp-cell-3'
                      : '';
              return (
                <rect
                  key={`${row}-${col}`}
                  x={x}
                  y={y}
                  width="16"
                  height="10"
                  rx="2"
                  className={`${diag} ${
                    diag
                      ? 'fill-fuchsia-400/35 stroke-fuchsia-400 light:fill-fuchsia-200 light:stroke-fuchsia-600'
                      : 'fill-indigo-500/12 stroke-indigo-400/35 light:fill-slate-100 light:stroke-slate-300'
                  }`}
                  strokeWidth="1.3"
                />
              );
            })
          )}
          <path d="M22 15 L42 28 L62 41" pathLength="1" className="preview-graph-edge stroke-fuchsia-400 light:stroke-fuchsia-600" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}
