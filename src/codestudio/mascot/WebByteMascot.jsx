import { forwardRef, memo, useId } from 'react';
import { MASCOT_STATES, MASCOT_TIMINGS, getScaledMascotDuration } from './mascotStateMachine.js';

/**
 * WebByte — Original articulated mechanical spider mascot (400 x 475 viewBox).
 * Original geometric robot artwork, authored in an inverted hanging pose
 * with mechanical joints, layered armor, gradients, and existing animation targets.
 */
export const WebByteMascot = memo(forwardRef(function WebByteMascot(
  {
    state,
    reducedMotion = false,
    intensity = 'standard',
    speed = 'balanced',
    idleEnabled = true,
    isTabHidden = false,
    interactive = true,
    swingSeq = 0,
    onMascotClick,
  },
  wristRef
) {
  const uid = useId().replace(/:/g, '');
  const armorGradId = `wb-armor-${uid}`;
  const blueGradId = `wb-blue-${uid}`;
  const navyGradId = `wb-navy-${uid}`;
  const eyeGradId = `wb-eye-${uid}`;

  const isHidden = state === MASCOT_STATES.HIDDEN;
  const isWinking = state === MASCOT_STATES.WINKING;
  const isClickSwing = state === MASCOT_STATES.CLICK_SWING;
  const isPreparing = state === MASCOT_STATES.PREPARING_SHOT;
  const isShooting =
    state === MASCOT_STATES.SHOOTING ||
    state === MASCOT_STATES.WEB_EXPANDING ||
    state === MASCOT_STATES.AWAITING_RESULT;
  const isError = state === MASCOT_STATES.ERROR;
  const isCancelled = state === MASCOT_STATES.CANCELLED;

  const descendMs = getScaledMascotDuration(MASCOT_TIMINGS.DESCENDING_MS, speed);
  const exitMs = getScaledMascotDuration(MASCOT_TIMINGS.EXITING_MS, speed);
  const swingMs = getScaledMascotDuration(MASCOT_TIMINGS.CLICK_SWING_MS, speed);

  const headTransform = isWinking
    ? 'rotate(-7deg) translate3d(-3px, 0, 0)'
    : isClickSwing
      ? 'rotate(6deg) translate3d(2px, 0, 0)'
      : isPreparing || isShooting
        ? 'rotate(11deg) translate3d(-5px, -2px, 0)'
        : isError
          ? 'rotate(-10deg)'
          : 'rotate(0deg)';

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

  const rightEyeTransform = isWinking
    ? 'translate(226px, 376px) scaleY(0.14) scaleX(1.06) translate(-226px, -376px)'
    : 'none';

  const canInteract = Boolean(
    interactive && onMascotClick && !isHidden && state !== MASCOT_STATES.EXITING
  );

  return (
    <div
      data-testid="webbyte-mascot"
      data-mascot-state={state}
      aria-hidden={!canInteract ? 'true' : undefined}
      className={[
        'pointer-events-none select-none webbyte-root',
        `webbyte-state-${state}`,
        `webbyte-intensity-${intensity}`,
        !idleEnabled ? 'webbyte-idle-off' : '',
        reducedMotion ? 'webbyte-reduced' : '',
        isTabHidden ? 'webbyte-paused' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        opacity: isHidden ? 0 : 1,
        '--webbyte-descend-ms': `${descendMs}ms`,
        '--webbyte-exit-ms': `${exitMs}ms`,
        '--webbyte-swing-ms': `${swingMs}ms`,
      }}
    >
      <svg
        viewBox="0 0 400 475"
        width="112"
        height="133"
        className="w-[84px] h-[100px] sm:w-[100px] sm:h-[119px] lg:w-[116px] lg:h-[138px] overflow-visible pointer-events-none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={armorGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#344B66" />
            <stop offset="55%" stopColor="#182739" />
            <stop offset="100%" stopColor="#080F1B" />
          </linearGradient>
          <linearGradient id={blueGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1674C9" />
            <stop offset="60%" stopColor="#163D68" />
            <stop offset="100%" stopColor="#0A1C35" />
          </linearGradient>
          <linearGradient id={navyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0A1C35" />
            <stop offset="100%" stopColor="#080B10" />
          </linearGradient>
          <linearGradient id={eyeGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#A5F3FC" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>

        <g
          key={isClickSwing ? `swing-${swingSeq}` : 'steady'}
          id="character-root"
          className="webbyte-body-swing"
        >
          {/* SUPPORTING WEB STRAND */}
          <g id="web-strand" data-testid="webbyte-supporting-web">
            <path
              d="M200 -220 L200 245"
              stroke="#22D3EE"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.92"
            />
            <path
              d="M200 -220 L200 245"
              stroke="#67E8F9"
              strokeWidth="1.2"
              strokeDasharray="6 8"
              opacity="0.6"
            />
          </g>

          {/* Eight mechanical limbs: four articulated pairs, with existing animation IDs. */}
          <g id="left-leg-boot" style={{ transformOrigin: '180px 218px' }}>
            <path d="M174 215 L98 156 L144 76 L196 58" stroke="#080B12" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M174 215 L98 156 L144 76 L196 58" stroke={`url(#${blueGradId})`} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M174 215 L98 156 L144 76 L196 58" stroke="#67C7FF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
            <path d="M166 247 L64 219 L70 131" stroke="#080B12" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M166 247 L64 219 L70 131" stroke={`url(#${blueGradId})`} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M166 247 L64 219 L70 131" stroke="#67C7FF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
          </g>
          <g id="right-leg-boot" style={{ transformOrigin: '220px 218px' }}>
            <path d="M226 215 L302 156 L256 76 L204 58" stroke="#080B12" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M226 215 L302 156 L256 76 L204 58" stroke={`url(#${blueGradId})`} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M226 215 L302 156 L256 76 L204 58" stroke="#67C7FF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
            <path d="M234 247 L336 219 L330 131" stroke="#080B12" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M234 247 L336 219 L330 131" stroke={`url(#${blueGradId})`} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M234 247 L336 219 L330 131" stroke="#67C7FF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
          </g>
          <g id="torso-group">
            <path d="M153 174 Q200 147 247 174 L269 232 L249 302 Q200 330 151 302 L131 232 Z" fill={`url(#${armorGradId})`} stroke="#5A7DA0" strokeWidth="4" />
            <path d="M170 185 L230 185 L247 233 L226 280 L174 280 L153 233 Z" fill={`url(#${navyGradId})`} stroke="#1674C9" strokeWidth="3" />
            <path d="M183 205 H217 L231 231 L217 257 H183 L169 231 Z" fill="#122A46" stroke="#22D3EE" strokeWidth="3" />
            <path d="M191 220 L182 231 L191 242 M209 220 L218 231 L209 242" stroke="#67E8F9" strokeWidth="4" strokeLinecap="round" />
            <path d="M159 194 L147 232 L162 276 M241 194 L253 232 L238 276" stroke="#1674C9" strokeWidth="4" />
          </g>
          <g id="left-upper-arm" style={{ transformOrigin: '240px 304px' }}>
            <path d="M242 286 L322 300 L354 254" stroke="#080B12" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M242 286 L322 300 L354 254" stroke={`url(#${blueGradId})`} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M242 286 L322 300 L354 254" stroke="#67C7FF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
            <g id="left-forearm" style={{ transformOrigin: '252px 258px' }}>
              <path d="M242 304 L276 262 L205 198" stroke="#080B12" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M242 304 L276 262 L205 198" stroke="#3676AE" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="276" cy="262" r="9" fill="#142238" stroke="#67C7FF" strokeWidth="3" />
              <g id="left-hand" style={{ transformOrigin: '205px 198px' }}>
                <rect x="192" y="185" width="26" height="26" rx="7" fill="#142238" stroke="#22D3EE" strokeWidth="3" />
              </g>
            </g>
          </g>
          <g id="right-upper-arm" style={{ transformOrigin: '160px 304px', transform: rightUpperArmTransform, transition: reducedMotion ? 'none' : 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
            <path d="M158 286 L78 300 L46 254" stroke="#080B12" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M158 286 L78 300 L46 254" stroke="#3676AE" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M160 304 L148 258" stroke="#080B12" strokeWidth="25" strokeLinecap="round" />
            <path d="M160 304 L148 258" stroke="#3676AE" strokeWidth="17" strokeLinecap="round" />
            <g id="right-forearm" style={{ transformOrigin: '148px 258px', transform: rightForearmTransform, transition: reducedMotion ? 'none' : 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
              <path d="M148 258 L198 202" stroke="#080B12" strokeWidth="24" strokeLinecap="round" />
              <path d="M148 258 L198 202" stroke="#3676AE" strokeWidth="15" strokeLinecap="round" />
              <circle cx="148" cy="258" r="9" fill="#142238" stroke="#67C7FF" strokeWidth="3" />
              <g ref={wristRef} id="right-hand" data-testid="webbyte-shooting-hand" style={{ transformOrigin: '192px 202px' }}>
                <rect x="184" y="188" width="28" height="28" rx="7" fill="#142238" stroke="#22D3EE" strokeWidth="3" />
                <circle cx="198" cy="202" r={isPreparing || isShooting ? 9 : 5} fill={isShooting ? '#A5F3FC' : '#007BFF'} />
              </g>
            </g>
          </g>
          <g id="head-group" style={{ transformOrigin: '200px 334px', transform: headTransform, transition: reducedMotion ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
            <path d="M177 303 H223 L232 338 H168 Z" fill="#142238" stroke="#3676AE" strokeWidth="4" />
            <rect x="137" y="327" width="126" height="92" rx="34" fill={`url(#${armorGradId})`} stroke="#5A7DA0" strokeWidth="4" />
            <rect x="148" y="344" width="104" height="58" rx="20" fill={`url(#${navyGradId})`} stroke="#1674C9" strokeWidth="3" />
            <g id="left-eye" data-testid="webbyte-left-eye">
              <rect x="160" y="361" width="27" height="30" rx="9" fill={`url(#${eyeGradId})`} />
              <rect x="165" y="365" width="7" height="8" rx="2" fill="#ECFEFF" />
            </g>
            <g id="right-eye" data-testid="webbyte-right-eye" data-winking={isWinking ? 'true' : 'false'} style={{ transform: rightEyeTransform, transition: reducedMotion ? 'none' : 'transform 130ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
              <rect x="213" y="361" width="27" height="30" rx="9" fill={`url(#${eyeGradId})`} />
              <rect x="218" y="365" width="7" height="8" rx="2" fill="#ECFEFF" />
            </g>
            <path d="M193 398 H207" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* Explicit interactive hitbox covering visible character silhouette (web strand & surrounding area remain pointer-events: none) */}
          <path
            id="webbyte-interactive-hitbox"
            data-testid="webbyte-hitbox"
            d="M153 174 Q200 147 247 174 L269 232 L249 302 L263 350 L263 389 Q263 419 229 419 H171 Q137 419 137 389 V350 L151 302 L131 232 Z"
            fill="transparent"
            pointerEvents={canInteract ? 'all' : 'none'}
            role={canInteract ? 'button' : undefined}
            tabIndex={canInteract ? 0 : undefined}
            aria-label={canInteract ? 'WebByte coding mascot — click to swing' : undefined}
            style={{ cursor: canInteract ? 'pointer' : 'default' }}
            onPointerDown={(e) => {
              if (!canInteract) return;
              e.stopPropagation();
            }}
            onMouseDown={(e) => {
              if (!canInteract) return;
              e.stopPropagation();
            }}
            onClick={(e) => {
              if (!canInteract) return;
              e.stopPropagation();
              onMascotClick?.();
            }}
            onKeyDown={(e) => {
              if (!canInteract) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onMascotClick?.();
              }
            }}
          />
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
}));
