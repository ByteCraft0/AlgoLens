/**
 * AlgoLens Authentication Input Validation & Security Helpers
 * - Local-only password strength evaluation (never transmits passwords externally).
 * - Open-redirect protection for internal HashRouter return destinations.
 * - Unicode-safe plain-text display name sanitization.
 */

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_DISPLAY_NAME_LENGTH = 80;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'letmein1',
  'admin123',
  'welcome1',
  'algolens',
  'iloveyou',
]);

export function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

export function validateEmail(raw) {
  const email = normalizeEmail(raw);
  if (!email) return { valid: false, email: '', error: 'Enter your email address.' };
  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    return { valid: false, email, error: 'Enter a valid email address.' };
  }
  return { valid: true, email, error: null };
}

/**
 * Sanitize preferred display name as plain text.
 * Supports Unicode scripts, spaces, accents, and single-word names.
 */
export function sanitizeDisplayName(raw) {
  const cleaned = String(raw || '')
    // Strip ASCII control characters and zero-width / bidirectional override controls
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, MAX_DISPLAY_NAME_LENGTH);
}

export function validateDisplayName(raw, { required = false } = {}) {
  const name = sanitizeDisplayName(raw);
  if (required && !name) {
    return { valid: false, name: '', error: 'Enter a preferred display name.' };
  }
  if (name.length > MAX_DISPLAY_NAME_LENGTH) {
    return {
      valid: false,
      name,
      error: `Display name must be ${MAX_DISPLAY_NAME_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true, name, error: null };
}

/**
 * Local-only password strength assessment.
 * Encourages length and passphrases without arbitrary symbol rules.
 */
export function evaluatePasswordStrength(password) {
  const pwd = String(password || '');
  if (!pwd) {
    return { valid: false, score: 0, label: 'Empty', feedback: 'Enter a password.' };
  }
  if (pwd.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      score: 1,
      label: 'Too short',
      feedback: `Use at least ${MIN_PASSWORD_LENGTH} characters (12+ recommended for passphrases).`,
    };
  }
  if (pwd.length > MAX_PASSWORD_LENGTH) {
    return {
      valid: false,
      score: 1,
      label: 'Too long',
      feedback: `Use ${MAX_PASSWORD_LENGTH} characters or fewer.`,
    };
  }
  if (COMMON_WEAK_PASSWORDS.has(pwd.toLowerCase())) {
    return {
      valid: false,
      score: 1,
      label: 'Common password',
      feedback: 'Choose a less predictable password or multi-word passphrase.',
    };
  }

  let score = 2; // Baseline for >= 8 chars
  const hasLower = /[a-z]/.test(pwd);
  const hasUpper = /[A-Z]/.test(pwd);
  const hasDigit = /\d/.test(pwd);
  const hasSymbol = /[^a-zA-Z0-9\s]/.test(pwd);
  const hasSpace = /\s/.test(pwd.trim());
  const variety = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  if (pwd.length >= 12 && (variety >= 2 || hasSpace)) score = 3;
  if (pwd.length >= 16 || (pwd.length >= 12 && variety >= 3)) score = 4;

  const labels = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return {
    valid: true,
    score,
    label: labels[score],
    feedback:
      score >= 3
        ? 'Good length for account protection.'
        : 'Tip: longer passphrases (12+ characters) are easier to remember and stronger.',
  };
}

export function normalizeOtpToken(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 6);
}

export function maskPhoneNumber(phone) {
  const s = String(phone || '').trim();
  if (!s) return '';
  if (s.length <= 6) return '••••';
  const prefix = s.startsWith('+') ? s.slice(0, Math.min(4, s.length - 4)) : s.slice(0, 2);
  const suffix = s.slice(-4);
  return `${prefix} ••••••${suffix}`;
}

export function maskEmail(email) {
  const s = String(email || '').trim();
  const atIndex = s.indexOf('@');
  if (atIndex <= 0) return s ? '••••' : '';
  const local = s.slice(0, atIndex);
  const domain = s.slice(atIndex + 1);
  const visibleStart = local.slice(0, 1);
  const visibleEnd = local.length > 2 ? local.slice(-1) : '';
  return `${visibleStart}•••${visibleEnd}@${domain}`;
}

/**
 * Prevent open-redirect vulnerabilities by allowing ONLY validated internal routes.
 */
export function sanitizeReturnTo(raw) {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) return '/';
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return '/';
  // Disallow scheme prefixes or embedded control characters
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F]/.test(trimmed)) return '/';
  const lower = trimmed.toLowerCase();
  if (lower.includes('javascript:') || lower.includes('data:') || lower.includes('vbscript:')) {
    return '/';
  }
  // Do not loop back into auth routes after completing auth
  const pathname = lower.split(/[?#]/)[0];
  if (
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/verify' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password' ||
    pathname.startsWith('/auth/')
  ) {
    return '/';
  }
  return trimmed;
}
