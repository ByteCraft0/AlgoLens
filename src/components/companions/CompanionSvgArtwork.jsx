import { useId } from 'react';

/**
 * Bespoke, soft-premium SVG illustrations for the companion collection.
 * Designed for crisp legibility on both Developer Dark and Clean Light surfaces.
 */
export function CompanionSvgArtwork({
  type = 'cat',
  behaviourState = 'Idle',
  lookOffset = { x: 0, y: 0 },
  size = 52,
}) {
  const uid = useId().replace(/:/g, '');
  const px = Number.isFinite(lookOffset?.x) ? lookOffset.x : 0;
  const py = Number.isFinite(lookOffset?.y) ? lookOffset.y : 0;
  const pupilTransform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px)`;
  const isSleeping = behaviourState === 'Sleeping';
  const isCelebrating = behaviourState === 'Celebrating' || behaviourState === 'ErrorRecovery';

  const statusOverlay = isSleeping ? (
    <g className="companion-zzz" aria-hidden="true">
      <text x="58" y="18" fontSize="9" fontWeight="700" fill="#94A3B8">z</text>
      <text x="65" y="12" fontSize="7" fontWeight="700" fill="#CBD5E1">z</text>
    </g>
  ) : isCelebrating ? (
    <g aria-hidden="true">
      <circle cx="14" cy="14" r="2" fill="#34D399" />
      <circle cx="66" cy="16" r="2.2" fill="#FBBF24" />
      <circle cx="62" cy="64" r="1.6" fill="#22D3EE" />
    </g>
  ) : null;

  switch (type) {
    case 'pixel':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`pixel-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#67E8F9" />
              <stop offset="55%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <g className="companion-body" data-testid="pixel-artwork">
            <ellipse cx="40" cy="70" rx="18" ry="3" fill="#818CF8" opacity="0.28" />
            <g className="companion-head">
              <path d="M20 23 H25 V16 H55 V23 H62 V56 H54 V64 H46 V58 H34 V64 H26 V56 H18 V30 H20 Z" fill={`url(#pixel-${uid})`} stroke="#4338CA" strokeWidth="1.5" />
              <rect x="24" y="26" width="32" height="23" rx="8" fill="#151025" />
              <g className="companion-eyes" style={{ transform: pupilTransform }}>
                <rect x="29" y="32" width="7" height="10" rx="3" fill="#A5F3FC" />
                <rect x="44" y="32" width="7" height="10" rx="3" fill="#A5F3FC" />
              </g>
              <path d="M36 53 Q40 56 44 53" stroke="#E0E7FF" strokeWidth="2" strokeLinecap="round" />
            </g>
            <g className="companion-tail" opacity="0.8">
              <rect x="9" y="43" width="4" height="4" rx="1" fill="#22D3EE" />
              <rect x="67" y="50" width="4" height="4" rx="1" fill="#A78BFA" />
              <rect x="13" y="60" width="3" height="3" fill="#818CF8" />
            </g>
          </g>
          {statusOverlay}
        </svg>
      );

    case 'dog':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`dog-fur-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <g className="companion-body">
            {/* Tail */}
            <path
              className="companion-tail"
              d="M56 54 C66 49, 70 40, 65 36"
              stroke="#D97706"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Body */}
            <ellipse cx="40" cy="56" rx="17" ry="14" fill={`url(#dog-fur-${uid})`} />
            {/* Cream belly & bandana */}
            <ellipse cx="40" cy="58" rx="10" ry="9" fill="#FEF3C7" />
            <path d="M27 46 Q40 53 53 46 L49 52 Q40 56 31 52 Z" fill="#6366F1" />
            {/* Floppy Ears */}
            <path className="companion-ear" d="M22 25 C14 28, 13 42, 20 45 C24 46, 26 38, 26 31 Z" fill="#B45309" />
            <path className="companion-ear" d="M58 25 C66 28, 67 42, 60 45 C56 46, 54 38, 54 31 Z" fill="#B45309" />
            {/* Head */}
            <circle cx="40" cy="34" r="17" fill={`url(#dog-fur-${uid})`} />
            {/* Muzzle */}
            <ellipse cx="40" cy="39" rx="9" ry="6.5" fill="#FEF3C7" />
            <ellipse cx="40" cy="36.5" rx="3.2" ry="2.2" fill="#1E293B" />
            <path d="M36.5 41 Q40 44 43.5 41" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
            {/* Eyes */}
            <g className="companion-eyes companion-head">
              <circle cx="33" cy="31" r="2.7" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="47" cy="31" r="2.7" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="33.8" cy="30.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
              <circle cx="47.8" cy="30.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
            </g>
          </g>
          {statusOverlay}
        </svg>
      );

    case 'elephant':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`ele-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          <g className="companion-body">
            {/* Big Gentle Ears */}
            <ellipse className="companion-ear" cx="19" cy="36" rx="11" ry="14" fill="#64748B" />
            <ellipse className="companion-ear" cx="19" cy="36" rx="7" ry="10" fill="#CBD5E1" opacity="0.55" />
            <ellipse className="companion-ear" cx="61" cy="36" rx="11" ry="14" fill="#64748B" />
            <ellipse className="companion-ear" cx="61" cy="36" rx="7" ry="10" fill="#CBD5E1" opacity="0.55" />
            {/* Body */}
            <ellipse cx="40" cy="57" rx="17" ry="13" fill={`url(#ele-${uid})`} />
            {/* Head */}
            <circle cx="40" cy="35" r="17" fill={`url(#ele-${uid})`} />
            {/* Trunk */}
            <g className="companion-trunk">
              <path
                d="M37 38 C36 47, 41 53, 47 49 C49 47, 48 44, 45 45"
                stroke="#64748B"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M37 38 C36 47, 41 53, 47 49"
                stroke="#93C5FD"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>
            {/* Eyes */}
            <g className="companion-eyes companion-head">
              <circle cx="32.5" cy="32" r="2.6" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="47.5" cy="32" r="2.6" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="33.3" cy="31.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
              <circle cx="48.3" cy="31.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
            </g>
          </g>
          {statusOverlay}
        </svg>
      );

    case 'tiger':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`tig-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#C2410C" />
            </linearGradient>
          </defs>
          <g className="companion-body">
            <path className="companion-tail" d="M55 56 C66 54, 70 43, 64 38" stroke="#EA580C" strokeWidth="4.5" strokeLinecap="round" />
            <ellipse cx="40" cy="56" rx="16" ry="13" fill={`url(#tig-${uid})`} />
            <ellipse cx="40" cy="58" rx="9" ry="8" fill="#FFEDD5" />
            {/* Ears */}
            <circle className="companion-ear" cx="25" cy="22" r="5.5" fill="#EA580C" />
            <circle className="companion-ear" cx="25" cy="22" r="2.8" fill="#FFEDD5" />
            <circle className="companion-ear" cx="55" cy="22" r="5.5" fill="#EA580C" />
            <circle className="companion-ear" cx="55" cy="22" r="2.8" fill="#FFEDD5" />
            {/* Head */}
            <circle cx="40" cy="35" r="17" fill={`url(#tig-${uid})`} />
            {/* Stripes */}
            <path d="M40 19 L40 24 M34 21 L35.5 25 M46 21 L44.5 25" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M24 34 L28 35 M56 34 L52 35" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
            {/* Muzzle */}
            <ellipse cx="40" cy="40" rx="8.5" ry="6" fill="#FFEDD5" />
            <polygon points="37,37.5 43,37.5 40,40.5" fill="#1E293B" />
            <g className="companion-eyes companion-head">
              <circle cx="33" cy="32" r="2.7" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="47" cy="32" r="2.7" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="33.8" cy="31.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
              <circle cx="47.8" cy="31.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
            </g>
          </g>
          {statusOverlay}
        </svg>
      );

    case 'owl':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`owl-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#312E81" />
            </linearGradient>
          </defs>
          <g className="companion-body">
            {/* Ear Tufts */}
            <path className="companion-ear" d="M25 22 L21 15 L31 20 Z" fill="#4338CA" />
            <path className="companion-ear" d="M55 22 L59 15 L49 20 Z" fill="#4338CA" />
            {/* Body & Wings */}
            <ellipse cx="40" cy="44" rx="19" ry="23" fill={`url(#owl-${uid})`} />
            <path className="companion-wings" d="M21 38 C16 45, 17 55, 24 58 C23 50, 23 44, 21 38 Z" fill="#312E81" />
            <path className="companion-wings" d="M59 38 C64 45, 63 55, 56 58 C57 50, 57 44, 59 38 Z" fill="#312E81" />
            <ellipse cx="40" cy="52" rx="12" ry="12" fill="#E0E7FF" opacity="0.9" />
            {/* Facial Disc */}
            <circle cx="33" cy="34" r="7.5" fill="#EEF2FF" />
            <circle cx="47" cy="34" r="7.5" fill="#EEF2FF" />
            {/* Beak */}
            <polygon points="37.5,38 42.5,38 40,43" fill="#F59E0B" />
            <g className="companion-eyes companion-head">
              <circle cx="33" cy="34" r="3.2" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="47" cy="34" r="3.2" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="34" cy="33" r="1.1" fill="#FFFFFF" style={{ transform: pupilTransform }} />
              <circle cx="48" cy="33" r="1.1" fill="#FFFFFF" style={{ transform: pupilTransform }} />
            </g>
          </g>
          {statusOverlay}
        </svg>
      );

    case 'panda':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
          <g className="companion-body">
            {/* Ears */}
            <circle className="companion-ear" cx="24" cy="22" r="6" fill="#1E293B" />
            <circle className="companion-ear" cx="56" cy="22" r="6" fill="#1E293B" />
            {/* Body */}
            <ellipse cx="40" cy="56" rx="17" ry="13" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
            <path d="M25 49 Q40 55 55 49" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
            {/* Head */}
            <circle cx="40" cy="35" r="17" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
            {/* Eye Patches */}
            <ellipse cx="32.5" cy="34" rx="5.2" ry="6" transform="rotate(-14 32.5 34)" fill="#1E293B" />
            <ellipse cx="47.5" cy="34" rx="5.2" ry="6" transform="rotate(14 47.5 34)" fill="#1E293B" />
            {/* Nose & Smile */}
            <ellipse cx="40" cy="40" rx="2.6" ry="1.8" fill="#1E293B" />
            <path d="M37 43 Q40 45.5 43 43" stroke="#1E293B" strokeWidth="1.4" strokeLinecap="round" />
            <g className="companion-eyes companion-head">
              <circle cx="32.8" cy="33.5" r="2.1" fill="#FFFFFF" style={{ transform: pupilTransform }} />
              <circle cx="47.2" cy="33.5" r="2.1" fill="#FFFFFF" style={{ transform: pupilTransform }} />
              <circle cx="33" cy="33.5" r="1.1" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="47.4" cy="33.5" r="1.1" fill="#0F172A" style={{ transform: pupilTransform }} />
            </g>
          </g>
          {statusOverlay}
        </svg>
      );

    case 'fox':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`fox-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <g className="companion-body">
            {/* Fluffy Tail */}
            <path className="companion-tail" d="M54 57 C67 55, 72 41, 63 36 C59 42, 56 49, 54 57 Z" fill="#EA580C" />
            <ellipse cx="40" cy="56" rx="15" ry="13" fill={`url(#fox-${uid})`} />
            <ellipse cx="40" cy="57" rx="8.5" ry="9" fill="#FFF7ED" />
            {/* Pointed Ears */}
            <path className="companion-ear" d="M23 28 L20 13 L33 22 Z" fill="#EA580C" />
            <path className="companion-ear" d="M24 25 L22 17 L30 22 Z" fill="#1E293B" />
            <path className="companion-ear" d="M57 28 L60 13 L47 22 Z" fill="#EA580C" />
            <path className="companion-ear" d="M56 25 L58 17 L50 22 Z" fill="#1E293B" />
            {/* Head */}
            <path d="M22 34 C22 23, 58 23, 58 34 C58 44, 46 49, 40 49 C34 49, 22 44, 22 34 Z" fill={`url(#fox-${uid})`} />
            {/* White Cheeks */}
            <path d="M23 36 Q32 41 40 49 Q30 48 23 36 Z" fill="#FFF7ED" />
            <path d="M57 36 Q48 41 40 49 Q50 48 57 36 Z" fill="#FFF7ED" />
            <circle cx="40" cy="45.5" r="2.2" fill="#0F172A" />
            <g className="companion-eyes companion-head">
              <circle cx="32.5" cy="33" r="2.6" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="47.5" cy="33" r="2.6" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="33.3" cy="32.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
              <circle cx="48.3" cy="32.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
            </g>
          </g>
          {statusOverlay}
        </svg>
      );

    case 'rabbit':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
          <g className="companion-body">
            {/* Long Ears */}
            <ellipse className="companion-ear" cx="31" cy="17" rx="5" ry="13" transform="rotate(-8 31 17)" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
            <ellipse className="companion-ear" cx="31" cy="18" rx="2.5" ry="8.5" transform="rotate(-8 31 18)" fill="#FBCFE8" />
            <ellipse className="companion-ear" cx="49" cy="17" rx="5" ry="13" transform="rotate(8 49 17)" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
            <ellipse className="companion-ear" cx="49" cy="18" rx="2.5" ry="8.5" transform="rotate(8 49 18)" fill="#FBCFE8" />
            {/* Body & Head */}
            <ellipse cx="40" cy="57" rx="15" ry="12" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
            <circle cx="40" cy="38" r="15.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
            {/* Blush & Nose */}
            <circle cx="29" cy="40" r="2.6" fill="#F9A8D4" opacity="0.55" />
            <circle cx="51" cy="40" r="2.6" fill="#F9A8D4" opacity="0.55" />
            <ellipse cx="40" cy="40" rx="2.2" ry="1.6" fill="#F472B6" />
            <g className="companion-eyes companion-head">
              <circle cx="33.5" cy="35" r="2.6" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="46.5" cy="35" r="2.6" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="34.3" cy="34.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
              <circle cx="47.3" cy="34.2" r="0.9" fill="#FFFFFF" style={{ transform: pupilTransform }} />
            </g>
          </g>
          {statusOverlay}
        </svg>
      );

    case 'cat':
    default:
      return (
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`cat-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          <g className="companion-body">
            {/* Tail */}
            <path className="companion-tail" d="M55 56 C66 53, 69 41, 63 36" stroke="#64748B" strokeWidth="4.5" strokeLinecap="round" />
            {/* Body */}
            <ellipse cx="40" cy="56" rx="15.5" ry="13" fill={`url(#cat-${uid})`} />
            <ellipse cx="40" cy="58" rx="8.5" ry="8.5" fill="#E2E8F0" />
            {/* Cyan Collar */}
            <path d="M28 47 Q40 52 52 47" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" />
            <circle cx="40" cy="51" r="2.2" fill="#FBBF24" />
            {/* Pointed Ears */}
            <path className="companion-ear" d="M23 30 L21 15 L34 23 Z" fill="#64748B" />
            <path className="companion-ear" d="M24.5 27 L23.5 18.5 L31.5 23.5 Z" fill="#FDA4AF" opacity="0.7" />
            <path className="companion-ear" d="M57 30 L59 15 L46 23 Z" fill="#64748B" />
            <path className="companion-ear" d="M55.5 27 L56.5 18.5 L48.5 23.5 Z" fill="#FDA4AF" opacity="0.7" />
            {/* Head */}
            <circle cx="40" cy="35" r="16.5" fill={`url(#cat-${uid})`} />
            {/* Nose & Whiskers */}
            <polygon points="38,38 42,38 40,40.5" fill="#FDA4AF" />
            <path d="M20 36 L28 37 M20 40 L28 39.5 M60 36 L52 37 M60 40 L52 39.5" stroke="#CBD5E1" strokeWidth="1.1" strokeLinecap="round" opacity="0.75" />
            <g className="companion-eyes companion-head">
              <circle cx="33" cy="32.5" r="2.8" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="47" cy="32.5" r="2.8" fill="#0F172A" style={{ transform: pupilTransform }} />
              <circle cx="33.8" cy="31.7" r="1" fill="#22D3EE" style={{ transform: pupilTransform }} />
              <circle cx="47.8" cy="31.7" r="1" fill="#22D3EE" style={{ transform: pupilTransform }} />
            </g>
          </g>
          {statusOverlay}
        </svg>
      );
  }
}
