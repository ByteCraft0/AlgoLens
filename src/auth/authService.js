/**
 * AlgoLens Authentication Service
 * Facade over Supabase Auth v2 APIs.
 * - Uses official Supabase client only (no custom password hashing, no fake OTPs).
 * - Sanitizes errors to prevent stack-trace or secret exposure.
 * - Handles PKCE code exchange & recovery/verification callbacks safely with HashRouter.
 */

import { getSupabaseClient } from './supabaseClient.js';
import {
  buildHashAuthRedirect,
  getAuthMethodConfig,
  isSupabaseConfigured,
  parseAuthCallbackFromUrl,
} from './authConfig.js';
import { getCaptchaConfig } from './captchaConfig.js';
import {
  POLICY_TYPES,
  POLICY_VERSIONS,
  buildRegistrationAttestationMetadata,
  validatePolicyAcknowledgment,
  validateRegistrationRequirements,
} from './policyConfig.js';
import { clearAllAuthStorage, setPersistenceMode } from './sessionStorageAdapter.js';
import { normalizeEmail, sanitizeDisplayName } from './authValidation.js';

export { parseAuthCallbackFromUrl };

export function normalizeAuthError(err) {
  if (!err) return 'An authentication error occurred. Please try again.';
  const rawMessage = typeof err === 'string'
    ? err
    : typeof err.message === 'string'
      ? err.message
      : '';

  const msg = rawMessage.trim().toLowerCase();

  const status = typeof err === 'object'
    ? err.status
    : undefined;

  const code = typeof err.code === 'string'
    ? err.code.trim().toLowerCase()
    : '';

  if (status === 429 || msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Too many verification attempts. Please wait a moment before trying again.';
  }
  if (
    code === 'captcha_failed' ||
    msg.includes('captcha') ||
    msg.includes('turnstile')
  ) {
    return 'Security verification failed or expired. Complete the security check and try again.';
  }
  if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
    return 'Incorrect email address or password. Please check your details and try again.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Your email address is not verified yet. Enter the verification code sent to your inbox.';
  }
  if (msg.includes('phone not confirmed')) {
    return 'This authentication method is not supported. Please sign in using email.';
  }
  if (msg.includes('token has expired') || msg.includes('expired')) {
    return 'This verification code or link has expired. Request a new one to continue.';
  }
  if (msg.includes('invalid token') || msg.includes('otp') && msg.includes('invalid')) {
    return 'The verification code is incorrect. Check the code and try again.';
  }
  if (
    msg.includes('signups not allowed') ||
    msg.includes('signup is disabled') ||
    msg.includes('signups are disabled')
  ) {
      return 'New account registration is currently closed.';
  }

  if (msg.includes('user not found')) {
    return 'Sign-in failed. Check your details and try again.';
  }
  if (msg.includes('already registered') || msg.includes('already exists')) {
    return 'An account with this email address already exists. Try signing in or resetting your password.';
  }
  if (
    code === 'weak_password' ||
    (msg.includes('password') && msg.includes('weak')) ||
    /^password (?:should|must) be at least \d+ characters?\.?$/.test(msg) ||
    /^password is too short\.?$/.test(msg)
  ) {
    return 'Please choose a stronger password (at least 8 characters; avoid common passwords).';
  }
  if (msg.includes('same password') || msg.includes('different from the old')) {
    return 'Your new password must be different from your current password.';
  }
  if (msg.includes('reauthentication') || msg.includes('reauth')) {
    return 'Please confirm your identity again before completing this sensitive security change.';
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'Unable to reach the authentication service. Check your connection — local learning remains available.';
  }
  if (msg.includes('sms') || msg.includes('twilio') || msg.includes('phone provider')) {
    return 'This authentication method is unavailable. Please use email authentication.';
  }
  if (
    msg.includes('18+ eligibility') ||
    msg.includes('eligibility confirmation') ||
    msg.includes('terms of use acceptance') ||
    msg.includes('privacy notice acknowledgment')
  ) {
    return 'Registration requires 18+ eligibility confirmation, current Terms of Use acceptance, and Privacy Notice acknowledgment.';
  }
  if (msg.includes('policy version')) {
    return 'Policy version is outdated or unsupported. Reload the page and review the current policies.';
  }

  // Never expose unrecognized backend diagnostics to the UI.
  return 'Authentication request failed. Please try again.';
}

async function requireClient() {
  if (!isSupabaseConfigured()) {
    throw new Error('Authentication backend is not configured in this environment.');
  }
  const client = await getSupabaseClient();
  if (!client) {
    throw new Error('Authentication client could not be initialized.');
  }
  return client;
}

function requireRegistration() {
  if (!getAuthMethodConfig().signupEnabled) throw new Error('New account registration is currently closed.');
}

function requireCaptchaToken(captchaToken) {
  const captcha = getCaptchaConfig();
  if (!captcha.enabled) return undefined;
  if (!captcha.configured || captcha.misconfigured) {
    throw new Error(
      captcha.error || 'Security verification (Turnstile) is enabled but not properly configured.'
    );
  }
  const cleanToken = typeof captchaToken === 'string' ? captchaToken.trim() : '';
  if (!cleanToken) {
    throw new Error('Complete the security verification check before continuing.');
  }
  return cleanToken;
}

function normalizeOtpLoginError(error, allowCreate) {
  if (!allowCreate && error) {
    const rawMsg = typeof error === 'string'
      ? error
      : typeof error.message === 'string'
        ? error.message
        : '';
    const msg = rawMsg.trim().toLowerCase();
    if (msg.includes('signups not allowed') || msg.includes('user not found')) {
      return 'Sign-in failed. Check your details and try again.';
    }
  }
  return normalizeAuthError(error);
}

export async function signUpWithEmailPassword({
  email,
  password,
  displayName = '',
  staySignedIn = false,
  captchaToken,
  eligibilityConfirmed = false,
  termsAccepted = false,
  privacyAcknowledged = false,
}) {
  requireRegistration();
  const reqCheck = validateRegistrationRequirements({
    eligibilityConfirmed,
    termsAccepted,
    privacyAcknowledged,
  });
  if (!reqCheck.valid) {
    throw new Error(reqCheck.error);
  }
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const token = requireCaptchaToken(captchaToken);
  const cleanEmail = normalizeEmail(email);
  const cleanName = sanitizeDisplayName(displayName);
  const attestationMeta = buildRegistrationAttestationMetadata({
    eligibilityConfirmed,
    termsAccepted,
    privacyAcknowledged,
  });

  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      emailRedirectTo: buildHashAuthRedirect('/auth/callback'),
      data: {
        ...(cleanName ? { display_name: cleanName } : {}),
        ...attestationMeta,
      },
      ...(token ? { captchaToken: token } : {}),
    },
  });

  if (error) throw new Error(normalizeAuthError(error));

  // When email confirmation is enabled, session is null until verified via code/link
  const needsVerification = !data.session;
  return {
    user: data.user || null,
    session: data.session || null,
    needsVerification,
    channel: 'email',
    contact: cleanEmail,
    verifyType: 'signup',
  };
}

export async function signUpWithEmailOtp({
  email,
  displayName = '',
  staySignedIn = false,
  captchaToken,
  eligibilityConfirmed = false,
  termsAccepted = false,
  privacyAcknowledged = false,
}) {
  requireRegistration();
  const reqCheck = validateRegistrationRequirements({
    eligibilityConfirmed,
    termsAccepted,
    privacyAcknowledged,
  });
  if (!reqCheck.valid) {
    throw new Error(reqCheck.error);
  }
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const token = requireCaptchaToken(captchaToken);
  const cleanEmail = normalizeEmail(email);
  const cleanName = sanitizeDisplayName(displayName);
  const attestationMeta = buildRegistrationAttestationMetadata({
    eligibilityConfirmed,
    termsAccepted,
    privacyAcknowledged,
  });

  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: buildHashAuthRedirect('/auth/callback'),
      data: {
        ...(cleanName ? { display_name: cleanName } : {}),
        ...attestationMeta,
      },
      ...(token ? { captchaToken: token } : {}),
    },
  });

  if (error) throw new Error(normalizeAuthError(error));

  return {
    needsVerification: true,
    channel: 'email',
    contact: cleanEmail,
    verifyType: 'email',
  };
}

export async function signInWithEmailPassword({
  email,
  password,
  staySignedIn = false,
  captchaToken,
}) {
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const token = requireCaptchaToken(captchaToken);
  const cleanEmail = normalizeEmail(email);

  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password,
    ...(token ? { options: { captchaToken: token } } : {}),
  });

  if (error) {
    const raw = (error.message || '').toLowerCase();
    if (raw.includes('email not confirmed')) {
      return {
        user: null,
        session: null,
        needsVerification: true,
        channel: 'email',
        contact: cleanEmail,
        verifyType: 'signup',
        notice: normalizeAuthError(error),
      };
    }
    throw new Error(normalizeAuthError(error));
  }

  return {
    user: data.user,
    session: data.session,
    needsVerification: false,
  };
}

export async function requestEmailOtp({
  email,
  shouldCreateUser = false,
  staySignedIn = false,
  captchaToken,
}) {
  const allowCreate = shouldCreateUser === true;
  if (allowCreate) requireRegistration();
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const token = requireCaptchaToken(captchaToken);
  const cleanEmail = normalizeEmail(email);

  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: allowCreate,
      emailRedirectTo: buildHashAuthRedirect('/auth/callback'),
      ...(token ? { captchaToken: token } : {}),
    },
  });

  if (error) throw new Error(normalizeOtpLoginError(error, allowCreate));

  return {
    needsVerification: true,
    channel: 'email',
    contact: cleanEmail,
    verifyType: 'email',
  };
}

export async function verifyOtpCode({ contact, token, type }) {
  const client = await requireClient();
  const cleanToken = String(token || '').replace(/\D/g, '').trim();
  if (!cleanToken) {
    throw new Error('Enter the verification code.');
  }

  const result = await client.auth.verifyOtp({
    email: normalizeEmail(contact),
    token: cleanToken,
    type: type || 'email',
  });

  if (result.error) throw new Error(normalizeAuthError(result.error));

  return {
    user: result.data?.user || null,
    session: result.data?.session || null,
  };
}

export async function resendVerificationCode({ contact, type, captchaToken }) {
  const client = await requireClient();
  const token = requireCaptchaToken(captchaToken);
  const cleanEmail = normalizeEmail(contact);
  if (type === 'signup' || type === 'email_change') {
    const { error } = await client.auth.resend({
      type,
      email: cleanEmail,
      options: {
        emailRedirectTo: buildHashAuthRedirect('/auth/callback'),
        ...(token ? { captchaToken: token } : {}),
      },
    });
    if (error) throw new Error(normalizeAuthError(error));
  } else {
    const { error } = await client.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: buildHashAuthRedirect('/auth/callback'),
        ...(token ? { captchaToken: token } : {}),
      },
    });
    if (error) throw new Error(normalizeOtpLoginError(error, false));
  }
  return true;
}

export async function requestPasswordResetEmail({ email, captchaToken }) {
  const client = await requireClient();
  const token = requireCaptchaToken(captchaToken);
  const cleanEmail = normalizeEmail(email);

  const { error } = await client.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: buildHashAuthRedirect('/reset-password'),
    ...(token ? { captchaToken: token } : {}),
  });

  if (error) throw new Error(normalizeAuthError(error));
  return true;
}

export async function updateAccountPassword({ newPassword, nonce }) {
  const client = await requireClient();
  const attrs = { password: newPassword };
  if (nonce) attrs.nonce = nonce;
  const { data, error } = await client.auth.updateUser(attrs);
  if (error) throw new Error(normalizeAuthError(error));
  return data?.user || null;
}

export async function updateAccountEmail({ newEmail }) {
  const client = await requireClient();
  const cleanEmail = normalizeEmail(newEmail);
  const { data, error } = await client.auth.updateUser(
    { email: cleanEmail },
    { emailRedirectTo: buildHashAuthRedirect('/auth/callback') }
  );
  if (error) throw new Error(normalizeAuthError(error));
  return data?.user || null;
}

export async function reauthenticateSessionWithPassword({ user, password, captchaToken }) {
  const client = await requireClient();
  if (!user?.id) throw new Error('You must be signed in to verify your identity.');
  if (!password) throw new Error('Enter your current password to continue.');
  if (!user.email) {
    throw new Error('No verified email address is associated with this account.');
  }
  const token = requireCaptchaToken(captchaToken);

  const result = await client.auth.signInWithPassword({
    email: user.email,
    password,
    ...(token ? { options: { captchaToken: token } } : {}),
  });

  if (result.error) throw new Error(normalizeAuthError(result.error));
  if (result.data?.user?.id && result.data.user.id !== user.id) {
    throw new Error('Reauthentication account mismatch.');
  }
  return result.data?.session || null;
}

export async function requestSessionReauthOtp({ user, captchaToken }) {
  if (!user?.id) throw new Error('You must be signed in to verify your identity.');
  if (!user.email) {
    throw new Error('No verified email address is associated with this account.');
  }
  return requestEmailOtp({
    email: user.email,
    shouldCreateUser: false,
    staySignedIn: false,
    captchaToken,
  });
}

export async function signOutUser({ scope = 'local' } = {}) {
  const client = isSupabaseConfigured() ? await getSupabaseClient().catch(() => null) : null;
  let errorMessage = null;
  if (client) {
    try {
      const { error } = await client.auth.signOut({ scope });
      if (error) {
        errorMessage = normalizeAuthError(error);
      }
    } catch (err) {
      errorMessage = normalizeAuthError(err);
    }
  }
  // Always clear local/session storage copies on local/global sign-out
  if (scope !== 'others') {
    clearAllAuthStorage();
  }
  return { error: errorMessage };
}

export async function processAuthCallback() {
  const parsed = parseAuthCallbackFromUrl();
  if (!parsed.hasCallback) {
    return { handled: false };
  }

  if (parsed.error) {
    stripCallbackParamsFromUrl(parsed.hashRoute || '/login');
    return {
      handled: true,
      error: normalizeAuthError(parsed.error),
    };
  }

  const client = await requireClient();

  try {
    if (parsed.code) {
      const { data, error } = await client.auth.exchangeCodeForSession(parsed.code);
      if (error) throw error;
      const targetRoute = parsed.type === 'recovery' ? '/reset-password' : parsed.hashRoute || '/';
      stripCallbackParamsFromUrl(targetRoute);
      return {
        handled: true,
        session: data?.session || null,
        type: parsed.type || 'pkce',
        nextRoute: targetRoute,
      };
    }

    if (parsed.tokenHash && parsed.type) {
      const { data, error } = await client.auth.verifyOtp({
        token_hash: parsed.tokenHash,
        type: parsed.type,
      });
      if (error) throw error;
      const targetRoute = parsed.type === 'recovery' ? '/reset-password' : parsed.hashRoute || '/';
      stripCallbackParamsFromUrl(targetRoute);
      return {
        handled: true,
        session: data?.session || null,
        type: parsed.type,
        nextRoute: targetRoute,
      };
    }

    if (parsed.accessToken && parsed.refreshToken) {
      const { data, error } = await client.auth.setSession({
        access_token: parsed.accessToken,
        refresh_token: parsed.refreshToken,
      });
      if (error) throw error;
      const targetRoute = parsed.type === 'recovery' ? '/reset-password' : '/';
      stripCallbackParamsFromUrl(targetRoute);
      return {
        handled: true,
        session: data?.session || null,
        type: parsed.type || 'implicit',
        nextRoute: targetRoute,
      };
    }

    return { handled: false };
  } catch (err) {
    stripCallbackParamsFromUrl('/login');
    return {
      handled: true,
      error: normalizeAuthError(err),
    };
  }
}

function stripCallbackParamsFromUrl(targetHashRoute) {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const cleanHash = targetHashRoute?.startsWith('#')
      ? targetHashRoute
      : `#${targetHashRoute?.startsWith('/') ? targetHashRoute : `/${targetHashRoute || ''}`}`;
    window.history.replaceState(null, '', `${window.location.pathname}${cleanHash}`);
  } catch {
    // Ignore history restrictions
  }
}

export async function fetchPolicyAcceptanceStatus(clientOverride = null) {
  if (!isSupabaseConfigured()) {
    return {
      supported: false,
      satisfied: true,
      eligibilityRequired: false,
      existingAccountEligibilityPending: false,
      currentVersions: POLICY_VERSIONS,
      acceptances: [],
    };
  }

  const client = clientOverride || (await getSupabaseClient());
  if (!client || typeof client.rpc !== 'function') {
    return {
      supported: false,
      satisfied: true,
      eligibilityRequired: false,
      existingAccountEligibilityPending: false,
      currentVersions: POLICY_VERSIONS,
      acceptances: [],
    };
  }

  const { data, error } = await client.rpc('algolens_get_policy_acceptance_status');
  if (error) {
    throw new Error('Unable to verify policy acceptance status.');
  }

  if (!data || typeof data !== 'object') {
    return {
      supported: false,
      satisfied: true,
      eligibilityRequired: false,
      existingAccountEligibilityPending: false,
      currentVersions: POLICY_VERSIONS,
      acceptances: [],
    };
  }

  return {
    supported: true,
    satisfied: data.satisfied === true,
    eligibilityRequired: data.eligibilityRequired === true,
    existingAccountEligibilityPending: data.existingAccountEligibilityPending === true,
    currentVersions: data.currentVersions || POLICY_VERSIONS,
    acceptances: Array.isArray(data.acceptances) ? data.acceptances : [],
  };
}

export async function recordPolicyAcceptances({
  eligibilityRequired = false,
  eligibilityConfirmed = false,
  termsAccepted = false,
  privacyAcknowledged = false,
  eligibilityVersion = POLICY_VERSIONS[POLICY_TYPES.ELIGIBILITY_18_PLUS],
  termsVersion = POLICY_VERSIONS[POLICY_TYPES.TERMS],
  privacyVersion = POLICY_VERSIONS[POLICY_TYPES.PRIVACY],
}) {
  const reqCheck = validatePolicyAcknowledgment({
    eligibilityRequired,
    eligibilityConfirmed,
    termsAccepted,
    privacyAcknowledged,
  });
  if (!reqCheck.valid) {
    throw new Error(reqCheck.error);
  }

  const client = await requireClient();
  if (typeof client.rpc !== 'function') {
    throw new Error('Policy acceptance service is unavailable.');
  }

  const { data, error } = await client.rpc('algolens_record_policy_acceptances', {
    p_terms_accepted: true,
    p_terms_version: termsVersion,
    p_privacy_acknowledged: true,
    p_privacy_version: privacyVersion,
    p_eligibility_confirmed: eligibilityRequired ? true : null,
    p_eligibility_version: eligibilityRequired ? eligibilityVersion : null,
  });

  if (error) {
    const msg = String(error.message || '').toLowerCase();
    if (msg.includes('outdated') || msg.includes('unsupported')) {
      throw new Error('Policy version is outdated or unsupported. Reload and review the current policies.');
    }
    throw new Error('Unable to record policy acceptance. Please try again.');
  }

  return {
    supported: true,
    satisfied: data?.satisfied === true,
    eligibilityRequired: data?.eligibilityRequired === true,
    existingAccountEligibilityPending: data?.existingAccountEligibilityPending === true,
    currentVersions: data?.currentVersions || POLICY_VERSIONS,
    acceptances: Array.isArray(data?.acceptances) ? data.acceptances : [],
  };
}
