/**
 * AlgoLens Registration Eligibility & Policy Version Configuration
 * - Versions here must match `public.policy_versions` in Supabase migrations.
 * - Eligibility confirmation is a user self-attestation (18+ years), not verified proof of age.
 * - Cloud synchronization consent remains strictly separate from policy acceptance.
 */

export const MINIMUM_REGISTRATION_AGE = 18;

export const REGISTRATION_ELIGIBILITY_STATEMENT =
  'AlgoLens registration is currently available to individuals aged 18 years or older.';

export const REGISTRATION_ELIGIBILITY_ATTESTATION_LABEL =
  'I confirm that I am 18 years of age or older.';

export const POLICY_TYPES = Object.freeze({
  TERMS: 'terms',
  PRIVACY: 'privacy',
  ELIGIBILITY_18_PLUS: 'eligibility_18_plus',
});

export const POLICY_VERSIONS = Object.freeze({
  [POLICY_TYPES.TERMS]: 'v5.0.1-2026-12-16',
  [POLICY_TYPES.PRIVACY]: 'v5.0.1-2026-12-16',
  [POLICY_TYPES.ELIGIBILITY_18_PLUS]: 'v5.0.1-18plus-2026-12-16',
});

export const POLICY_ACCEPTANCE_SOURCES = Object.freeze({
  SIGNUP: 'signup',
  POLICY_UPDATE: 'policy_update',
  EXISTING_ACCOUNT_ACKNOWLEDGMENT: 'existing_account_acknowledgment',
});

/**
 * Build explicit registration attestation metadata sent to Supabase Auth on signup.
 * Server-side Before User Created hook and auth trigger validate these fields
 * against `public.policy_versions`.
 */
export function buildRegistrationAttestationMetadata({
  eligibilityConfirmed,
  termsAccepted,
  privacyAcknowledged,
}) {
  return {
    eligibility_confirmed: eligibilityConfirmed === true,
    eligibility_version: POLICY_VERSIONS[POLICY_TYPES.ELIGIBILITY_18_PLUS],
    terms_accepted: termsAccepted === true,
    terms_version: POLICY_VERSIONS[POLICY_TYPES.TERMS],
    privacy_acknowledged: privacyAcknowledged === true,
    privacy_version: POLICY_VERSIONS[POLICY_TYPES.PRIVACY],
  };
}

/**
 * Validate required client-side policy acknowledgment confirmations.
 * Only requires 18+ eligibility self-attestation when `eligibilityRequired` is true
 * (so pre-launch existing accounts are never forced to attest adult status).
 */
export function validatePolicyAcknowledgment(input = {}) {
  const {
    eligibilityRequired = false,
    eligibilityConfirmed = false,
    termsAccepted = false,
    privacyAcknowledged = false,
  } = input && typeof input === 'object' ? input : {};
  if (eligibilityRequired === true && eligibilityConfirmed !== true) {
    return {
      valid: false,
      error:
        'Please confirm that you are 18 years of age or older before continuing.',
    };
  }
  if (termsAccepted !== true) {
    return {
      valid: false,
      error: 'Please read and accept the Terms of Use before continuing.',
    };
  }
  if (privacyAcknowledged !== true) {
    return {
      valid: false,
      error: 'Please acknowledge the Privacy Notice before continuing.',
    };
  }
  return { valid: true, error: null };
}

/**
 * Validate required client-side registration confirmations before calling Supabase Auth.
 */
export function validateRegistrationRequirements(input = {}) {
  const {
    eligibilityConfirmed,
    termsAccepted,
    privacyAcknowledged,
  } = input && typeof input === 'object' ? input : {};
  if (eligibilityConfirmed !== true) {
    return {
      valid: false,
      error:
        'Please confirm that you are 18 years of age or older before creating an account.',
    };
  }
  if (termsAccepted !== true) {
    return {
      valid: false,
      error: 'Please read and accept the Terms of Use before creating an account.',
    };
  }
  if (privacyAcknowledged !== true) {
    return {
      valid: false,
      error: 'Please acknowledge the Privacy Notice before creating an account.',
    };
  }
  return { valid: true, error: null };
}
