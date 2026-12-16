/**
 * AlgoLens Authentication Configuration
 * Reads ONLY public Vite environment variables.
 * Never place secret/service_role keys or provider credentials in VITE_* variables.
 */

export {
  TURNSTILE_TEST_SITE_KEYS,
  getCaptchaConfig,
  getTurnstileSiteKey,
  isTurnstileTestSiteKey,
  isValidTurnstileSiteKey,
} from './captchaConfig.js';

export function getSupabaseUrl() {
  const raw = import.meta.env?.VITE_SUPABASE_URL;
  return typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : '';
}

export function getSupabasePublishableKey() {
  const raw =
    import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env?.VITE_SUPABASE_ANON_KEY ||
    '';
  return typeof raw === 'string' ? raw.trim() : '';
}

export function isSupabaseConfigured() {
  const url = getSupabaseUrl();
  const key = getSupabasePublishableKey();
  if (!url || !key) return false;
  try {
    const parsed = new URL(url);
    return !parsed.username && !parsed.password && !parsed.search && !parsed.hash &&
      parsed.pathname === '/' && (parsed.protocol === 'https:' ||
        (import.meta.env?.DEV && parsed.protocol === 'http:' && parsed.hostname === 'localhost'));
  } catch {
    return false;
  }
}

export function getAuthMethodConfig() {
  const configured = isSupabaseConfigured();
  const emailFlag = import.meta.env?.VITE_AUTH_EMAIL_ENABLED;
  const signupFlag = import.meta.env?.VITE_AUTH_SIGNUP_ENABLED;

  const emailEnabled = configured && (emailFlag === undefined || emailFlag === 'true');
  return {
    configured,
    emailEnabled,
    // Public registration remains restricted until owner security & privacy acceptance.
    signupEnabled: emailEnabled && signupFlag === 'true' && Boolean(getPrivacyContact()),
  };
}

export function getPrivacyContact() {
  const email = import.meta.env?.VITE_PRIVACY_CONTACT?.trim() || '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
      /(?:\.invalid|@example\.(?:com|org|net))$/i.test(email)) return '';
  return email;
}

export function getRedirectBaseUrl() {
  const override = import.meta.env?.VITE_AUTH_REDIRECT_URL;
  if (typeof override === 'string' && override.trim()) {
    try {
      const u = new URL(override.trim());
      if (u.protocol === 'https:' || (u.protocol === 'http:' && u.hostname === 'localhost')) {
        return u.toString().replace(/\/+$/, '');
      }
    } catch {
      // Fall back to window.location
    }
  }
  if (typeof window !== 'undefined' && window.location) {
    const cleanPath = (window.location.pathname || '/')
      .replace(/\/index\.html$/i, '')
      .replace(/\/+$/, '');
    return `${window.location.origin}${cleanPath}`;
  }
  return '';
}

export function buildHashAuthRedirect(hashRoute = '/auth/callback') {
  const base = getRedirectBaseUrl();
  const normalizedRoute = hashRoute.startsWith('/') ? hashRoute : `/${hashRoute}`;
  if (!base) return `#${normalizedRoute}`;
  return `${base}/#${normalizedRoute}`;
}

/**
 * Inspects URL for Supabase auth callback parameters without confusing HashRouter routes.
 */
export function parseAuthCallbackFromUrl(
  href = typeof window !== 'undefined' ? window.location.href : ''
) {
  if (!href) return { hasCallback: false };
  try {
    const url = new URL(href);
    const searchParams = url.searchParams;

    const rawHash = url.hash ? url.hash.replace(/^#/, '') : '';
    const isAuthHashFragment =
      rawHash.includes('access_token=') ||
      rawHash.includes('refresh_token=') ||
      rawHash.includes('error_description=') ||
      (rawHash.includes('error=') && !rawHash.startsWith('/'));

    // Also inspect query parameters attached after a HashRouter path (e.g. #/auth/callback?error=...)
    let hashRoutePart = rawHash.startsWith('/') ? rawHash : null;
    let hashQueryParams = null;
    if (rawHash.startsWith('/') && rawHash.includes('?')) {
      const qIdx = rawHash.indexOf('?');
      hashRoutePart = rawHash.slice(0, qIdx) || '/';
      hashQueryParams = new URLSearchParams(rawHash.slice(qIdx + 1));
    }

    const code = searchParams.get('code') || hashQueryParams?.get('code') || null;
    const tokenHash = searchParams.get('token_hash') || hashQueryParams?.get('token_hash') || null;
    const searchType = searchParams.get('type') || hashQueryParams?.get('type') || null;
    const searchError =
      searchParams.get('error_description') ||
      searchParams.get('error') ||
      hashQueryParams?.get('error_description') ||
      hashQueryParams?.get('error') ||
      null;

    const hashParams = isAuthHashFragment ? new URLSearchParams(rawHash) : null;
    const accessToken = hashParams?.get('access_token') || null;
    const refreshToken = hashParams?.get('refresh_token') || null;
    const hashType = hashParams?.get('type') || null;
    const hashError = hashParams?.get('error_description') || hashParams?.get('error') || null;

    const hasCallback = Boolean(code || tokenHash || searchError || isAuthHashFragment);
    return {
      hasCallback,
      code,
      tokenHash,
      type: searchType || hashType || null,
      accessToken,
      refreshToken,
      error: searchError || hashError || null,
      hashRoute: hashRoutePart,
    };
  } catch {
    return { hasCallback: false };
  }
}
