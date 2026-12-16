/**
 * Cloudflare Turnstile Public Configuration Helpers
 * - Reads ONLY public `VITE_TURNSTILE_SITE_KEY` and `VITE_AUTH_CAPTCHA_ENABLED`.
 * - Never stores or reads Turnstile secret keys in frontend code.
 * - Fails closed when CAPTCHA is enabled/configured with an invalid or missing site key.
 */

export const TURNSTILE_TEST_SITE_KEYS = Object.freeze({
  ALWAYS_PASSES: '1x00000000000000000000AA',
  ALWAYS_BLOCKS: '2x00000000000000000000AB',
  ALWAYS_PASSES_INVISIBLE: '1x00000000000000000000BB',
  ALWAYS_BLOCKS_INVISIBLE: '2x00000000000000000000BB',
  FORCE_INTERACTIVE: '3x00000000000000000000FF',
});

const TEST_SITE_KEY_SET = new Set(Object.values(TURNSTILE_TEST_SITE_KEYS));
const SITE_KEY_PATTERN = /^[0-9A-Za-z_-]{10,128}$/;

export function getTurnstileSiteKey() {
  const raw = import.meta.env?.VITE_TURNSTILE_SITE_KEY;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function isTurnstileTestSiteKey(siteKey) {
  return TEST_SITE_KEY_SET.has(String(siteKey || '').trim());
}

export function isValidTurnstileSiteKey(siteKey) {
  const cleaned = String(siteKey || '').trim();
  if (!SITE_KEY_PATTERN.test(cleaned)) return false;
  if (cleaned.startsWith('sb_secret_') || cleaned.startsWith('eyJ')) return false;
  return true;
}

function isNonLocalProductionHost() {
  if (!import.meta.env?.PROD || import.meta.env?.MODE === 'test') return false;
  if (typeof window === 'undefined' || !window.location?.hostname) return false;
  return !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
}

/**
 * Evaluates public Turnstile configuration state.
 * - If `VITE_AUTH_CAPTCHA_ENABLED === 'false'`: disabled (rollout/rollback gate).
 * - If `VITE_AUTH_CAPTCHA_ENABLED === 'true'` OR `VITE_TURNSTILE_SITE_KEY` is non-empty:
 *   enabled, and fails closed (`misconfigured: true`) if the site key is missing,
 *   malformed, or a Cloudflare dummy test key on a non-local production host.
 */
export function getCaptchaConfig() {
  const rawFlag = import.meta.env?.VITE_AUTH_CAPTCHA_ENABLED;
  const flag = typeof rawFlag === 'string' ? rawFlag.trim() : '';
  const siteKey = getTurnstileSiteKey();

  if (flag === 'false') {
    return {
      enabled: false,
      configured: false,
      misconfigured: false,
      siteKey: '',
      isTestKey: false,
      error: null,
    };
  }

  if (flag && flag !== 'true') {
    return {
      enabled: true,
      configured: false,
      misconfigured: true,
      siteKey: '',
      isTestKey: false,
      error: 'Security verification configuration is invalid for this environment.',
    };
  }

  const enabled = flag === 'true' || Boolean(siteKey);
  if (!enabled) {
    return {
      enabled: false,
      configured: false,
      misconfigured: false,
      siteKey: '',
      isTestKey: false,
      error: null,
    };
  }

  if (!siteKey || !isValidTurnstileSiteKey(siteKey)) {
    return {
      enabled: true,
      configured: false,
      misconfigured: true,
      siteKey: '',
      isTestKey: false,
      error: 'Security verification (Turnstile) is enabled but not properly configured for this environment.',
    };
  }

  const isTestKey = isTurnstileTestSiteKey(siteKey);
  if (isTestKey && isNonLocalProductionHost()) {
    return {
      enabled: true,
      configured: false,
      misconfigured: true,
      siteKey: '',
      isTestKey: true,
      error: 'Security verification is using a development test key on a production host.',
    };
  }

  return {
    enabled: true,
    configured: true,
    misconfigured: false,
    siteKey,
    isTestKey,
    error: null,
  };
}
