import { useState } from 'react';
import { sanitizeDisplayName } from '../../auth/authValidation.js';

const AVATAR_COLOR_PALETTES = [
  { bg: 'bg-cyan-500/20 light:bg-cyan-100', text: 'text-cyan-300 light:text-cyan-800', border: 'border-cyan-500/40 light:border-cyan-300' },
  { bg: 'bg-indigo-500/20 light:bg-indigo-100', text: 'text-indigo-300 light:text-indigo-800', border: 'border-indigo-500/40 light:border-indigo-300' },
  { bg: 'bg-emerald-500/20 light:bg-emerald-100', text: 'text-emerald-300 light:text-emerald-800', border: 'border-emerald-500/40 light:border-emerald-300' },
  { bg: 'bg-amber-500/20 light:bg-amber-100', text: 'text-amber-300 light:text-amber-800', border: 'border-amber-500/40 light:border-amber-300' },
  { bg: 'bg-rose-500/20 light:bg-rose-100', text: 'text-rose-300 light:text-rose-800', border: 'border-rose-500/40 light:border-rose-300' },
  { bg: 'bg-teal-500/20 light:bg-teal-100', text: 'text-teal-300 light:text-teal-800', border: 'border-teal-500/40 light:border-teal-300' },
];

export function generateInitials(displayName) {
  const cleaned = sanitizeDisplayName(displayName);
  if (!cleaned) return 'AL';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join('').toUpperCase();
  }
  const first = Array.from(parts[0])[0] || '';
  const last = Array.from(parts[parts.length - 1])[0] || '';
  return `${first}${last}`.toUpperCase();
}

export function getDeterministicAvatarColor(seed) {
  const s = String(seed || 'algolens');
  let hash = 0;
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLOR_PALETTES[hash % AVATAR_COLOR_PALETTES.length];
}

const SIZE_CLASSES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-16 h-16 text-lg',
};

export function UserAvatar({
  displayName = '',
  avatarUrl = null,
  seed = '',
  size = 'sm',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = generateInitials(displayName);
  const palette = getDeterministicAvatarColor(seed || displayName || 'algolens');
  const dims = SIZE_CLASSES[size] || SIZE_CLASSES.sm;

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={displayName ? `${displayName} avatar` : 'User avatar'}
        onError={() => setImgFailed(true)}
        className={`${dims} rounded-full object-cover border border-[#30363D] light:border-slate-300 shrink-0 ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${dims} rounded-full border inline-flex items-center justify-center font-mono font-bold select-none shrink-0 ${palette.bg} ${palette.text} ${palette.border} ${className}`}
    >
      {initials}
    </span>
  );
}
