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
  isSupabaseConfigured,
  parseAuthCallbackFromUrl,
} from './authConfig.js';
import { clearAllAuthStorage, setPersistenceMode } from './sessionStorageAdapter.js';
import { normalizeEmail, sanitizeDisplayName } from './authValidation.js';

export { parseAuthCallbackFromUrl };

export function normalizeAuthError(err) {
  if (!err) return 'An authentication error occurred. Please try again.';
  const rawMessage = typeof err === 'string' ? err : err.message || '';
  const msg = rawMessage.toLowerCase();
  const status = typeof err === 'object' ? err.status : undefined;

  if (status === 429 || msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Too many verification attempts. Please wait a moment before trying again.';
  }
  if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
    return 'Incorrect email/mobile number or password. Please check your details and try again.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Your email address is not verified yet. Enter the verification code sent to your inbox.';
  }
  if (msg.includes('phone not confirmed')) {
    return 'Your mobile number is not verified yet. Enter the SMS verification code to continue.';
  }
  if (msg.includes('token has expired') || msg.includes('expired')) {
    return 'This verification code or link has expired. Request a new one to continue.';
  }
  if (msg.includes('invalid token') || msg.includes('otp') && msg.includes('invalid')) {
    return 'The verification code is incorrect. Check the code and try again.';
  }
  if (msg.includes('signups not allowed') || msg.includes('user not found')) {
    return 'No account matches those details, or sign-in via this method is unavailable.';
  }
  if (msg.includes('already registered') || msg.includes('already exists')) {
    return 'An account with this contact already exists. Try signing in or resetting your password.';
  }
  if (msg.includes('password') && msg.includes('weak')) {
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
    return 'SMS delivery is currently unavailable or not configured on this project.';
  }

  // Return safe single-line message capped in length
  return rawMessage.replace(/\s+/g, ' ').trim().slice(0, 220) || 'Authentication request failed.';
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

export async function signUpWithEmailPassword({
  email,
  password,
  displayName = '',
  staySignedIn = false,
}) {
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const cleanEmail = normalizeEmail(email);
  const cleanName = sanitizeDisplayName(displayName);

  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      emailRedirectTo: buildHashAuthRedirect('/auth/callback'),
      data: cleanName ? { display_name: cleanName } : {},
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

export async function signUpWithEmailOtp({ email, displayName = '', staySignedIn = false }) {
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const cleanEmail = normalizeEmail(email);
  const cleanName = sanitizeDisplayName(displayName);

  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: buildHashAuthRedirect('/auth/callback'),
      data: cleanName ? { display_name: cleanName } : {},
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

export async function signUpWithPhonePassword({
  phone,
  password,
  displayName = '',
  staySignedIn = false,
}) {
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const cleanName = sanitizeDisplayName(displayName);

  const { data, error } = await client.auth.signUp({
    phone,
    password,
    options: {
      data: cleanName ? { display_name: cleanName } : {},
    },
  });

  if (error) throw new Error(normalizeAuthError(error));

  return {
    user: data.user || null,
    session: data.session || null,
    needsVerification: !data.session,
    channel: 'sms',
    contact: phone,
    verifyType: 'sms',
  };
}

export async function signUpWithPhoneOtp({ phone, displayName = '', staySignedIn = false }) {
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const cleanName = sanitizeDisplayName(displayName);

  const { error } = await client.auth.signInWithOtp({
    phone,
    options: {
      shouldCreateUser: true,
      data: cleanName ? { display_name: cleanName } : {},
    },
  });

  if (error) throw new Error(normalizeAuthError(error));

  return {
    needsVerification: true,
    channel: 'sms',
    contact: phone,
    verifyType: 'sms',
  };
}

export async function signInWithEmailPassword({ email, password, staySignedIn = false }) {
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const cleanEmail = normalizeEmail(email);

  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password,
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

export async function signInWithPhonePassword({ phone, password, staySignedIn = false }) {
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();

  const { data, error } = await client.auth.signInWithPassword({
    phone,
    password,
  });

  if (error) {
    const raw = (error.message || '').toLowerCase();
    if (raw.includes('phone not confirmed')) {
      return {
        user: null,
        session: null,
        needsVerification: true,
        channel: 'sms',
        contact: phone,
        verifyType: 'sms',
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

export async function requestEmailOtp({ email, shouldCreateUser = false, staySignedIn = false }) {
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();
  const cleanEmail = normalizeEmail(email);

  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser,
      emailRedirectTo: buildHashAuthRedirect('/auth/callback'),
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

export async function requestSmsOtp({ phone, shouldCreateUser = false, staySignedIn = false }) {
  setPersistenceMode(staySignedIn ? 'local' : 'session');
  const client = await requireClient();

  const { error } = await client.auth.signInWithOtp({
    phone,
    options: {
      shouldCreateUser,
    },
  });

  if (error) throw new Error(normalizeAuthError(error));

  return {
    needsVerification: true,
    channel: 'sms',
    contact: phone,
    verifyType: 'sms',
  };
}

export async function verifyOtpCode({ channel, contact, token, type }) {
  const client = await requireClient();
  const cleanToken = String(token || '').replace(/\D/g, '').trim();
  if (!cleanToken) {
    throw new Error('Enter the verification code.');
  }

  let result;
  if (channel === 'sms') {
    result = await client.auth.verifyOtp({
      phone: contact,
      token: cleanToken,
      type: type || 'sms',
    });
  } else {
    result = await client.auth.verifyOtp({
      email: normalizeEmail(contact),
      token: cleanToken,
      type: type || 'email',
    });
  }

  if (result.error) throw new Error(normalizeAuthError(result.error));

  return {
    user: result.data?.user || null,
    session: result.data?.session || null,
  };
}

export async function resendVerificationCode({ channel, contact, type }) {
  const client = await requireClient();

  if (channel === 'sms') {
    if (type === 'phone_change') {
      const { error } = await client.auth.resend({ type: 'phone_change', phone: contact });
      if (error) throw new Error(normalizeAuthError(error));
    } else {
      const { error } = await client.auth.signInWithOtp({
        phone: contact,
        options: { shouldCreateUser: type === 'signup' },
      });
      if (error) throw new Error(normalizeAuthError(error));
    }
    return true;
  }

  const cleanEmail = normalizeEmail(contact);
  if (type === 'signup' || type === 'email_change') {
    const { error } = await client.auth.resend({
      type,
      email: cleanEmail,
      options: { emailRedirectTo: buildHashAuthRedirect('/auth/callback') },
    });
    if (error) throw new Error(normalizeAuthError(error));
  } else {
    const { error } = await client.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: buildHashAuthRedirect('/auth/callback'),
      },
    });
    if (error) throw new Error(normalizeAuthError(error));
  }
  return true;
}

export async function requestPasswordResetEmail({ email }) {
  const client = await requireClient();
  const cleanEmail = normalizeEmail(email);

  const { error } = await client.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: buildHashAuthRedirect('/reset-password'),
  });

  if (error) throw new Error(normalizeAuthError(error));
  return true;
}

export async function requestPhonePasswordResetOtp({ phone }) {
  const client = await requireClient();
  // Uses documented Supabase SMS OTP sign-in with shouldCreateUser=false so password
  // update is only permitted after Supabase issues a verified authenticated session.
  const { error } = await client.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: false },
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

export async function updateAccountPhone({ newPhone }) {
  const client = await requireClient();
  const { data, error } = await client.auth.updateUser({ phone: newPhone });
  if (error) throw new Error(normalizeAuthError(error));
  return data?.user || null;
}

export async function reauthenticateUser() {
  const client = await requireClient();
  const { error } = await client.auth.reauthenticate();
  if (error) throw new Error(normalizeAuthError(error));
  return true;
}

/**
 * Establish a fresh session-bound `amr` timestamp for the currently signed-in account
 * using either password verification or passwordless OTP verification.
 */
export async function reauthenticateSessionWithPassword({ user, password }) {
  const client = await requireClient();
  if (!user?.id) throw new Error('You must be signed in to verify your identity.');
  if (!password) throw new Error('Enter your current password to continue.');

  let result;
  if (user.email) {
    result = await client.auth.signInWithPassword({ email: user.email, password });
  } else if (user.phone) {
    result = await client.auth.signInWithPassword({ phone: user.phone, password });
  } else {
    throw new Error('No verified contact method is associated with this account.');
  }

  if (result.error) throw new Error(normalizeAuthError(result.error));
  if (result.data?.user?.id && result.data.user.id !== user.id) {
    throw new Error('Reauthentication account mismatch.');
  }
  return result.data?.session || null;
}

export async function requestSessionReauthOtp({ user, phoneEnabled = false }) {
  if (!user?.id) throw new Error('You must be signed in to verify your identity.');
  if (user.email) {
    return requestEmailOtp({
      email: user.email,
      shouldCreateUser: false,
      staySignedIn: false,
    });
  }
  if (user.phone && phoneEnabled) {
    return requestSmsOtp({
      phone: user.phone,
      shouldCreateUser: false,
      staySignedIn: false,
    });
  }
  throw new Error('No enabled verification channel is available for this account.');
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
