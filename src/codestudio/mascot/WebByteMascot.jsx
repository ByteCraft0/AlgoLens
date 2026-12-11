import { forwardRef, useId } from 'react';
import { MASCOT_STATES } from './mascotStateMachine.js';

/**
 * WebByte — Cohesive 2D illustrated spider-inspired superhero mascot (400 x 475 viewBox).
 * Original AlgoLens character artwork (MIT-licensed), authored in an authentic inverted hanging pose
 * with smooth curved Bézier contours, anatomical limb connections, gradients, and layered <g> groups.
 *
 * Palette:
 * - Primary Red: #C8102E (highlight #E02442, shadow #8C0A1E)
 * - Deep Blue: #123A70 (highlight #1E549E, shadow #0A1C35)
 * - Black Detailing: #080B10
 * - White Eye Lenses: #F1F5F9
 * - Silver-White Web Strands: #DCE5ED
 */
export const WebByteMascot = forwardRef(function WebByteMascot(
  { state, reducedMotion = false, isTabHidden = false },
  wristRef
) {
  const uid = useId().replace(/:/g, '');
  const redGradId = `wb-red-${uid}`;
  const blueGradId = `wb-blue-${uid}`;
  const navyGradId = `wb-navy-${uid}`;
  const eyeGradId = `wb-eye-${uid}`;

  const isHidden = state === MASCOT_STATES.HIDDEN;
  const isDescending = state === MASCOT_STATES.DESCENDING;
  const isWinking = state === MASCOT_STATES.WINKING;
  const isPreparing = state === MASCOT_STATES.PREPARING_SHOT;
  const isShooting =
    state === MASCOT_STATES.SHOOTING ||
    state === MASCOT_STATES.WEB_EXPANDING ||
    state === MASCOT_STATES.AWAITING_RESULT;
  const isError = state === MASCOT_STATES.ERROR;
  const isCancelled = state === MASCOT_STATES.CANCELLED;

  const rootTransform = isHidden
    ? 'translate3d(0, -260px, 0)'
    : isDescending
      ? 'translate3d(0, -22px, 0)'
      : 'translate3d(0, 0, 0)';

  const headTransform = isWinking
    ? 'rotate(-7deg) translate3d(-3px, 0, 0)'
    : isPreparing || isShooting
      ? 'rotate(11deg) translate3d(-5px, -2px, 0)'
      : isError
        ? 'rotate(-10deg)'
        : 'rotate(0deg)';

  // Right arm (viewer-left) releases web and extends outward into web-shooting pose
  const rightUpperArmTransform = isPreparing
    ? 'rotate(48deg)'
    : isShooting
      ? 'rotate(88deg)'
      : 'rotate(0deg)';

  const rightForearmTransform = isPreparing
    ? 'rotate(16deg)'
    : isShooting
      ? 'rotate(24deg)'
      : 'rotate(0deg)';

  // Single-eye wink compresses right eye into a curved lens shape while left eye stays open
  const rightEyeTransform = isWinking
    ? 'translate(226px, 376px) scaleY(0.14) scaleX(1.06) translate(-226px, -376px)'
    : 'none';

  return (
    <div
      data-testid="webbyte-mascot"
      data-mascot-state={state}
      aria-hidden="true"
      className={[
        'pointer-events-none select-none',
        `webbyte-state-${state}`,
        reducedMotion ? 'webbyte-reduced' : '',
        isTabHidden ? 'webbyte-paused' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        transform: rootTransform,
        opacity: isHidden ? 0 : 1,
        transition: reducedMotion
          ? 'opacity 160ms ease-out'
          : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out',
      }}
    >
      <svg
        viewBox="0 0 400 475"
        width="112"
        height="133"
        className="w-[84px] h-[100px] sm:w-[100px] sm:h-[119px] lg:w-[116px] lg:h-[138px] overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={redGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E02442" />
            <stop offset="55%" stopColor="#C8102E" />
            <stop offset="100%" stopColor="#8C0A1E" />
          </linearGradient>
          <linearGradient id={blueGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E549E" />
            <stop offset="60%" stopColor="#123A70" />
            <stop offset="100%" stopColor="#0A1C35" />
          </linearGradient>
          <linearGradient id={navyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0A1C35" />
            <stop offset="100%" stopColor="#080B10" />
          </linearGradient>
          <linearGradient id={eyeGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#DCE5ED" />
          </linearGradient>
        </defs>

        <g id="character-root" className="webbyte-body-swing">
          {/* SUPPORTING WEB STRAND */}
          <g id="web-strand" data-testid="webbyte-supporting-web">
            <path
              d="M200 -220 L200 245"
              stroke="#DCE5ED"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.92"
            />
            <path
              d="M200 -220 L200 245"
              stroke="#F1F5F9"
              strokeWidth="1.2"
              strokeDasharray="6 8"
              opacity="0.6"
            />
          </g>

          {/* LEFT LEG & BOOT (viewer-left, folded diamond contour) */}
          <g id="left-leg-boot" style={{ transformOrigin: '180px 218px' }}>
            {/* Thigh (hip to outward knee) */}
            <path
              d="M174 214 C154 200, 120 176, 112 146 C106 128, 116 116, 130 124 C152 138, 174 172, 194 202 Z"
              fill={`url(#${blueGradId})`}
              stroke="#080B10"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Shin & Curved Boot (knee inward & up to web) */}
            <path
              d="M112 146 C108 124, 136 92, 176 62 C184 56, 194 60, 192 72 C186 96, 158 130, 134 150 C122 158, 114 156, 112 146 Z"
              fill={`url(#${redGradId})`}
              stroke="#080B10"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Boot cuff & web-line accent */}
            <path
              d="M148 92 C160 100, 168 108, 174 114"
              stroke="#080B10"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M176 62 C182 48, 194 46, 196 58 C197 68, 192 74, 184 74 Z"
              fill={`url(#${redGradId})`}
              stroke="#080B10"
              strokeWidth="2.4"
            />
          </g>

          {/* RIGHT LEG & BOOT (viewer-right, folded diamond contour) */}
          <g id="right-leg-boot" style={{ transformOrigin: '220px 218px' }}>
            {/* Thigh */}
            <path
              d="M226 214 C246 200, 280 176, 288 146 C294 128, 284 116, 270 124 C248 138, 226 172, 206 202 Z"
              fill={`url(#${blueGradId})`}
              stroke="#080B10"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Shin & Curved Boot */}
            <path
              d="M288 146 C292 124, 264 92, 224 62 C216 56, 206 60, 208 72 C214 96, 242 130, 266 150 C278 158, 286 156, 288 146 Z"
              fill={`url(#${redGradId})`}
              stroke="#080B10"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Boot cuff & web-line accent */}
            <path
              d="M252 92 C240 100, 232 108, 226 114"
              stroke="#080B10"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M224 62 C218 48, 206 46, 204 58 C203 68, 208 74, 216 74 Z"
              fill={`url(#${redGradId})`}
              stroke="#080B10"
              strokeWidth="2.4"
            />
          </g>

          {/* INVERTED TORSO */}
          <g id="torso-group" style={{ transformOrigin: '200px 260px' }}>
            {/* Deep-blue athletic torso base (waist at top y=204, shoulders at bottom y=316) */}
            <path
              d="M172 204 C186 198, 214 198, 228 204 C236 238, 250 278, 248 312 C246 326, 224 334, 200 334 C176 334, 154 326, 152 312 C150 278, 164 238, 172 204 Z"
              fill={`url(#${blueGradId})`}
              stroke="#080B10"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Dark navy side contour shading */}
            <path
              d="M172 204 C164 238, 154 278, 154 312 C158 320, 166 324, 174 326 C168 286, 172 240, 180 204 Z"
              fill={`url(#${navyGradId})`}
              opacity="0.55"
            />
            <path
              d="M228 204 C236 238, 246 278, 246 312 C242 320, 234 324, 226 326 C232 286, 228 240, 220 204 Z"
              fill={`url(#${navyGradId})`}
              opacity="0.55"
            />
            {/* Primary red central chest & shoulder harness */}
            <path
              d="M184 214 C194 212, 206 212, 216 214 C222 248, 234 282, 232 316 C222 328, 178 328, 168 316 C166 282, 178 248, 184 214 Z"
              fill={`url(#${redGradId})`}
              stroke="#080B10"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Subtle costume web-mesh texture */}
            <path
              d="M200 214 L200 324 M178 246 C192 252, 208 252, 222 246 M172 282 C190 288, 210 288, 228 282"
              stroke="#080B10"
              strokeWidth="1.2"
              opacity="0.32"
              fill="none"
            />
            {/* Belt seam */}
            <path
              d="M172 212 C190 218, 210 218, 228 212"
              stroke="#080B10"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Original WebByte Geometric Cyber-Arachnid Chest Emblem */}
            <g id="webbyte-emblem" transform="translate(200, 272)">
              <path
                d="M0 -18 L9 -4 L6 12 L0 20 L-6 12 L-9 -4 Z"
                fill="#080B10"
              />
              <path
                d="M-8 -8 L-22 -18 M-9 0 L-24 4 M-7 8 L-20 20 M8 -8 L22 -18 M9 0 L24 4 M7 8 L20 20"
                stroke="#080B10"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <circle cx="0" cy="-1" r="3" fill="#DCE5ED" />
            </g>
          </g>

          {/* LEFT ARM (viewer-right, stays holding supporting web strand) */}
          <g id="left-upper-arm" style={{ transformOrigin: '240px 304px' }}>
            <path
              d="M238 314 C256 308, 268 288, 264 264 C260 250, 246 246, 238 258 C234 274, 232 292, 228 308 Z"
              fill={`url(#${blueGradId})`}
              stroke="#080B10"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <g id="left-forearm" style={{ transformOrigin: '252px 258px' }}>
              <path
                d="M262 260 C258 238, 234 214, 212 196 C204 190, 196 198, 202 208 C218 228, 236 248, 244 264 Z"
                fill={`url(#${redGradId})`}
                stroke="#080B10"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <g id="left-hand" style={{ transformOrigin: '205px 198px' }}>
                <path
                  d="M214 196 C206 184, 192 186, 192 198 C192 208, 202 214, 212 210 Z"
                  fill={`url(#${redGradId})`}
                  stroke="#080B10"
                  strokeWidth="2.4"
                />
                {/* Articulated fingers gripping web */}
                <path
                  d="M194 194 L204 194 M194 200 L204 200 M195 206 L205 206"
                  stroke="#080B10"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            </g>
          </g>

          {/* RIGHT ARM (viewer-left, releases web & extends into shooting pose) */}
          <g
            id="right-upper-arm"
            style={{
              transformOrigin: '160px 304px',
              transform: rightUpperArmTransform,
              transition: reducedMotion
                ? 'none'
                : 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <path
              d="M162 314 C144 308, 132 288, 136 264 C140 250, 154 246, 162 258 C166 274, 168 292, 172 308 Z"
              fill={`url(#${blueGradId})`}
              stroke="#080B10"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <g
              id="right-forearm"
              style={{
                transformOrigin: '148px 258px',
                transform: rightForearmTransform,
                transition: reducedMotion
                  ? 'none'
                  : 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <path
                d="M138 260 C142 238, 166 214, 188 198 C196 192, 204 200, 198 210 C182 230, 164 248, 156 264 Z"
                fill={`url(#${redGradId})`}
                stroke="#080B10"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              {/* RIGHT HAND & SHOOTING WRIST ANCHOR */}
              <g
                ref={wristRef}
                id="right-hand"
                data-testid="webbyte-shooting-hand"
                style={{ transformOrigin: '192px 202px' }}
              >
                <path
                  d="M186 198 C194 186, 208 188, 208 200 C208 210, 198 216, 188 212 Z"
                  fill={`url(#${redGradId})`}
                  stroke="#080B10"
                  strokeWidth="2.4"
                />
                {/* Recognizable web-shooting fingers when extended */}
                {(isPreparing || isShooting) && (
                  <path
                    d="M192 190 L186 174 M204 190 L210 174"
                    stroke="#C8102E"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                )}
                <circle
                  cx="198"
                  cy="192"
                  r={isShooting ? 6 : 0}
                  fill="#F1F5F9"
                  opacity={isShooting ? 0.95 : 0}
                />
              </g>
            </g>
          </g>

          {/* INVERTED HEAD & EXPRESSIVE MASK (jaw/chin at top y=326, crown at bottom y=418) */}
          <g
            id="head-group"
            style={{
              transformOrigin: '200px 334px',
              transform: headTransform,
              transition: reducedMotion
                ? 'none'
                : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Neck */}
            <path
              d="M186 322 C194 320, 206 320, 214 322 L212 340 L188 340 Z"
              fill={`url(#${redGradId})`}
              stroke="#080B10"
              strokeWidth="2.4"
            />
            {/* Curved anatomical inverted mask */}
            <path
              d="M174 336 C188 330, 212 330, 226 336 C244 348, 248 384, 234 406 C220 422, 180 422, 166 406 C152 384, 156 348, 174 336 Z"
              fill={`url(#${redGradId})`}
              stroke="#080B10"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Subtle temple shadow */}
            <path
              d="M164 358 C158 378, 162 396, 174 408 C166 404, 154 382, 162 356 Z"
              fill="#0A1C35"
              opacity="0.38"
            />
            {/* Mask webbing lines */}
            <path
              d="M200 333 L200 417 M170 348 L230 400 M230 348 L170 400 M158 376 L242 376"
              stroke="#080B10"
              strokeWidth="1.2"
              opacity="0.4"
              fill="none"
            />

            {/* LEFT EYE LENS (stays open during wink) */}
            <g id="left-eye" data-testid="webbyte-left-eye">
              <path
                d="M166 364 C176 359, 190 368, 194 382 C185 389, 170 385, 166 364 Z"
                fill="#080B10"
                stroke="#080B10"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M170 367 C177 363.5, 187 370, 190 380 C183 384, 173 381, 170 367 Z"
                fill={`url(#${eyeGradId})`}
              />
            </g>

            {/* RIGHT EYE LENS (winks independently by compressing into curved lens) */}
            <g
              id="right-eye"
              data-testid="webbyte-right-eye"
              data-winking={isWinking ? 'true' : 'false'}
              style={{
                transform: rightEyeTransform,
                transition: reducedMotion
                  ? 'none'
                  : 'transform 130ms cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              <path
                d="M234 364 C224 359, 210 368, 206 382 C215 389, 230 385, 234 364 Z"
                fill="#080B10"
                stroke="#080B10"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M230 367 C223 363.5, 213 370, 210 380 C217 384, 227 381, 230 367 Z"
                fill={`url(#${eyeGradId})`}
              />
            </g>
          </g>
        </g>

        {(isError || isCancelled) && (
          <circle
            cx="200"
            cy="444"
            r="7"
            fill={isError ? '#EF4444' : '#F59E0B'}
            opacity="0.92"
          />
        )}
      </svg>
    </div>
  );
});
