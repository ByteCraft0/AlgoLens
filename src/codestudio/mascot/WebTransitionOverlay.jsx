import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { MASCOT_STATES, isWebOverlayVisible } from './mascotStateMachine.js';

/**
 * Computes full-viewport web geometry:
 * - Wrist shot: primary strand from animated wrist (origin.x, origin.y) to central impact point.
 * - Impact web & full-screen expansion: 16 radial strands + 6 scalloped concentric rings
 *   expanding from (impactX, impactY) using max distance to all 4 viewport corners.
 */
export function computeFullScreenWebGeometry(origin, viewportW, viewportH) {
  const ox = origin.x;
  const oy = origin.y;
  const ix = Math.round(viewportW * 0.5);
  const iy = Math.round(viewportH * 0.46);

  const streamLen = Math.ceil(Math.hypot(ix - ox, iy - oy));
  const midX = (ox + ix) / 2;
  const midY = (oy + iy) / 2 - 26;
  const primaryStream = {
    d: `M ${ox.toFixed(1)} ${oy.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${ix.toFixed(1)} ${iy.toFixed(1)}`,
    len: streamLen,
  };

  // Maximum distance from central impact point to all 4 viewport corners
  const dTL = Math.hypot(ix, iy);
  const dTR = Math.hypot(viewportW - ix, iy);
  const dBL = Math.hypot(ix, viewportH - iy);
  const dBR = Math.hypot(viewportW - ix, viewportH - iy);
  const maxR = Math.ceil(Math.max(dTL, dTR, dBL, dBR) * 1.15);

  const spokeCount = 16;
  const radials = [];
  for (let i = 0; i < spokeCount; i += 1) {
    const angle = (i * 2 * Math.PI) / spokeCount;
    const tx = ix + Math.cos(angle) * maxR;
    const ty = iy + Math.sin(angle) * maxR;
    radials.push({
      id: `radial-${i}`,
      angle,
      d: `M ${ix.toFixed(1)} ${iy.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}`,
      len: maxR,
    });
  }

  const ringFractions = [0.12, 0.26, 0.42, 0.59, 0.77, 0.96];
  const rings = ringFractions.map((frac, rIdx) => {
    const r = maxR * frac;
    const pts = radials.map((sp) => ({
      x: ix + Math.cos(sp.angle) * r,
      y: iy + Math.sin(sp.angle) * r,
    }));

    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length; i += 1) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      // Scalloped inward catenary pull toward impact center
      const cx = mx + (ix - mx) * 0.14;
      const cy = my + (iy - my) * 0.14;
      d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return {
      id: `ring-${rIdx}`,
      d,
      len: Math.ceil(2 * Math.PI * r * 1.05),
    };
  });

  return {
    primaryStream,
    impactCenter: { x: ix, y: iy },
    maxR,
    radials,
    rings,
  };
}

export function WebTransitionOverlay({
  state,
  origin = { x: 1180, y: 120 },
  reducedMotion = false,
}) {
  const uid = useId().replace(/:/g, '');
  const streamGradId = `wb-stream-${uid}`;

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const visible = isWebOverlayVisible(state);
  const isRevealing = state === MASCOT_STATES.REVEALING_RESULT;
  const isAwaiting = state === MASCOT_STATES.AWAITING_RESULT;

  const geometry = useMemo(
    () => computeFullScreenWebGeometry(origin, viewport.w, viewport.h),
    [origin, viewport.w, viewport.h]
  );

  if (!visible || reducedMotion) {
    return null;
  }

  const overlayNode = (
    <div
      data-testid="webbyte-web-overlay"
      data-overlay-state={state}
      data-origin-x={Math.round(origin.x)}
      data-origin-y={Math.round(origin.y)}
      data-impact-x={geometry.impactCenter.x}
      data-impact-y={geometry.impactCenter.y}
      data-max-radius={geometry.maxR}
      aria-hidden="true"
      className="fixed inset-0 z-[60] pointer-events-none select-none overflow-hidden"
      style={{
        opacity: isRevealing ? 0 : 1,
        transition: 'opacity 260ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Subtle translucent dark backdrop covering the full viewport */}
      <div
        className="absolute inset-0 bg-[#0A1C35]/50"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 46%, rgba(200, 16, 46, 0.14), rgba(10, 28, 53, 0.58) 65%)',
          opacity: isRevealing ? 0 : 1,
          transition: 'opacity 260ms ease-out',
        }}
      />

      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        fill="none"
      >
        <defs>
          <linearGradient id={streamGradId} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#A5F3FC" />
            <stop offset="55%" stopColor="#67E8F9" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>

        {/* Stage 1: Primary web strand shooting from WebByte's animated wrist to central impact */}
        <path
          data-testid="webbyte-primary-stream"
          d={geometry.primaryStream.d}
          stroke={`url(#${streamGradId})`}
          strokeWidth="3.4"
          strokeLinecap="round"
          className="webbyte-primary-stream"
          style={{ '--stream-len': geometry.primaryStream.len }}
        />

        {/* Stage 2 & 3: 16 radial strands expanding from central impact to all 4 corners */}
        {geometry.radials.map((strand, idx) => (
          <path
            key={strand.id}
            d={strand.d}
            stroke="#38BDF8"
            strokeWidth={idx % 2 === 0 ? 1.75 : 1.15}
            strokeLinecap="round"
            className="webbyte-radial-strand"
            style={{
              '--web-len': strand.len,
              animationDelay: `${70 + idx * 9}ms`,
            }}
          />
        ))}

        {/* Stage 3: 6 scalloped concentric web rings centered on the impact point */}
        {geometry.rings.map((ring, idx) => (
          <path
            key={ring.id}
            d={ring.d}
            stroke="#67E8F9"
            strokeWidth={idx < 2 ? 1.5 : 1.15}
            strokeLinecap="round"
            className="webbyte-spiral-ring"
            style={{
              '--ring-len': ring.len,
              animationDelay: `${110 + idx * 28}ms`,
            }}
          />
        ))}

        {/* Wrist launch & central impact web anchor */}
        <circle cx={origin.x} cy={origin.y} r="5.5" fill="#67E8F9" opacity="0.9" />
        <circle
          cx={geometry.impactCenter.x}
          cy={geometry.impactCenter.y}
          r={isAwaiting ? 14 : 9}
          stroke="#A5F3FC"
          strokeWidth="2"
          fill="#67E8F9"
          fillOpacity="0.28"
        />
      </svg>

      {isAwaiting && (
        <div className="absolute bottom-14 right-6 rounded-full border border-[#38BDF8]/40 bg-[#0A1C35]/90 px-3 py-1 text-[11px] font-mono text-[#67E8F9]">
          Executing in isolated sandbox...
        </div>
      )}
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(overlayNode, document.body);
  }
  return overlayNode;
}
