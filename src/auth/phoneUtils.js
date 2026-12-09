import { maskEmail, maskPhoneNumber } from './authValidation.js';

export { maskEmail, maskPhoneNumber };

/**
 * International Phone Number & E.164 Utilities
 * - Supports international country codes with India (+91) as optional default.
 * - Never enforces a simplistic 10-digit-only global rule.
 * - Normalizes to ITU-T E.164 (+[country][subscriber], 7–15 digits total).
 */

export const COUNTRY_DIAL_CODES = [
  { iso: 'IN', name: 'India', dialCode: '+91', minDigits: 10, maxDigits: 10 },
  { iso: 'US', name: 'United States', dialCode: '+1', minDigits: 10, maxDigits: 10 },
  { iso: 'CA', name: 'Canada', dialCode: '+1', minDigits: 10, maxDigits: 10 },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44', minDigits: 10, maxDigits: 10 },
  { iso: 'DE', name: 'Germany', dialCode: '+49', minDigits: 7, maxDigits: 12 },
  { iso: 'FR', name: 'France', dialCode: '+33', minDigits: 9, maxDigits: 9 },
  { iso: 'SG', name: 'Singapore', dialCode: '+65', minDigits: 8, maxDigits: 8 },
  { iso: 'AU', name: 'Australia', dialCode: '+61', minDigits: 9, maxDigits: 9 },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', minDigits: 8, maxDigits: 9 },
  { iso: 'JP', name: 'Japan', dialCode: '+81', minDigits: 9, maxDigits: 10 },
  { iso: 'KR', name: 'South Korea', dialCode: '+82', minDigits: 8, maxDigits: 11 },
  { iso: 'BR', name: 'Brazil', dialCode: '+55', minDigits: 10, maxDigits: 11 },
  { iso: 'NL', name: 'Netherlands', dialCode: '+31', minDigits: 9, maxDigits: 9 },
  { iso: 'SE', name: 'Sweden', dialCode: '+46', minDigits: 7, maxDigits: 10 },
  { iso: 'CH', name: 'Switzerland', dialCode: '+41', minDigits: 9, maxDigits: 9 },
  { iso: 'ES', name: 'Spain', dialCode: '+34', minDigits: 9, maxDigits: 9 },
  { iso: 'IT', name: 'Italy', dialCode: '+39', minDigits: 8, maxDigits: 11 },
  { iso: 'ID', name: 'Indonesia', dialCode: '+62', minDigits: 8, maxDigits: 12 },
  { iso: 'MY', name: 'Malaysia', dialCode: '+60', minDigits: 8, maxDigits: 10 },
  { iso: 'PH', name: 'Philippines', dialCode: '+63', minDigits: 10, maxDigits: 10 },
  { iso: 'PK', name: 'Pakistan', dialCode: '+92', minDigits: 10, maxDigits: 10 },
  { iso: 'BD', name: 'Bangladesh', dialCode: '+880', minDigits: 10, maxDigits: 10 },
  { iso: 'LK', name: 'Sri Lanka', dialCode: '+94', minDigits: 9, maxDigits: 9 },
  { iso: 'NP', name: 'Nepal', dialCode: '+977', minDigits: 10, maxDigits: 10 },
  { iso: 'ZA', name: 'South Africa', dialCode: '+27', minDigits: 9, maxDigits: 9 },
  { iso: 'NG', name: 'Nigeria', dialCode: '+234', minDigits: 10, maxDigits: 10 },
  { iso: 'KE', name: 'Kenya', dialCode: '+254', minDigits: 9, maxDigits: 9 },
  { iso: 'MX', name: 'Mexico', dialCode: '+52', minDigits: 10, maxDigits: 10 },
  { iso: 'NZ', name: 'New Zealand', dialCode: '+64', minDigits: 8, maxDigits: 10 },
  { iso: 'IE', name: 'Ireland', dialCode: '+353', minDigits: 7, maxDigits: 9 },
  { iso: 'IL', name: 'Israel', dialCode: '+972', minDigits: 8, maxDigits: 9 },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966', minDigits: 9, maxDigits: 9 },
  { iso: 'OTHER', name: 'Other (Full +CountryCode)', dialCode: '+', minDigits: 7, maxDigits: 15 },
];

const E164_REGEX = /^\+[1-9]\d{6,14}$/;

/**
 * Normalize a country dial code + local input into strict E.164 format.
 * Supports pasting a full E.164 number directly even if a country code is selected.
 */
export function normalizeToE164(countryIsoOrDial, rawInput) {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    return { valid: false, e164: '', error: 'Enter a mobile number.' };
  }

  // If user pasted a full +number (e.g. "+44 7700 900077"), parse directly as E.164
  if (trimmed.startsWith('+')) {
    const digitsOnly = `+${trimmed.slice(1).replace(/\D/g, '')}`;
    if (!E164_REGEX.test(digitsOnly)) {
      return {
        valid: false,
        e164: '',
        error: 'Enter a valid international number in +CountryCode format (7–15 digits).',
      };
    }
    return { valid: true, e164: digitsOnly, error: null };
  }

  const country =
    COUNTRY_DIAL_CODES.find((c) => c.iso === countryIsoOrDial || c.dialCode === countryIsoOrDial) ||
    COUNTRY_DIAL_CODES[0];

  if (country.iso === 'OTHER') {
    const digits = trimmed.replace(/\D/g, '');
    const candidate = `+${digits}`;
    if (!E164_REGEX.test(candidate)) {
      return {
        valid: false,
        e164: '',
        error: 'Include country code and subscriber digits (7–15 digits total).',
      };
    }
    return { valid: true, e164: candidate, error: null };
  }

  // Strip punctuation and leading trunk '0' commonly typed in local formats (UK/DE/IN/JP)
  let nationalDigits = trimmed.replace(/\D/g, '').replace(/^0+/, '');
  const dialDigits = country.dialCode.replace(/\D/g, '');

  // If user typed country dial digits without '+' (e.g. 919876543210), avoid doubling
  if (
    nationalDigits.startsWith(dialDigits) &&
    nationalDigits.length - dialDigits.length >= country.minDigits
  ) {
    nationalDigits = nationalDigits.slice(dialDigits.length);
  }

  if (nationalDigits.length < country.minDigits || nationalDigits.length > country.maxDigits) {
    const rangeLabel =
      country.minDigits === country.maxDigits
        ? `${country.minDigits}`
        : `${country.minDigits}–${country.maxDigits}`;
    return {
      valid: false,
      e164: '',
      error: `Enter ${rangeLabel} digits for ${country.name} (${country.dialCode}).`,
    };
  }

  const e164 = `+${dialDigits}${nationalDigits}`;
  if (!E164_REGEX.test(e164)) {
    return { valid: false, e164: '', error: 'Invalid mobile number format.' };
  }

  return { valid: true, e164, error: null };
}
