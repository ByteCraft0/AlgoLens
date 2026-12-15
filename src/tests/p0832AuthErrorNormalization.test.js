import {
  describe,
  it,
  expect,
} from 'vitest';

import {
  normalizeAuthError,
} from '../auth/authService.js';

const GENERIC =
  'Authentication request failed. Please try again.';

const PASSWORD =
  'Please choose a stronger password (at least 8 characters; avoid common passwords).';

describe('Batch 16.4.3E1 - Password error normalization', () => {
  it.each([
    'Password should be at least 8 characters',
    'Password must be at least 8 characters.',
    'Password should be at least 12 characters',
    'PASSWORD MUST BE AT LEAST 8 CHARACTERS',
    '  Password should be at least 8 characters  ',
    'Password is too short',
    'Password is too short.',
    'Weak password',
  ])('recognizes password validation error: %s', message => {
    expect(normalizeAuthError({ message }))
      .toBe(PASSWORD);
  });

  it('recognizes a structured weak-password error code', () => {
    expect(normalizeAuthError({
      code: 'weak_password',
      message: '',
    })).toBe(PASSWORD);
  });

  it('does not expose diagnostics attached to weak-password codes', () => {
    const result = normalizeAuthError({
      code: 'weak_password',
      message: 'Synthetic internal diagnostic SECRET_SENTINEL',
    });

    expect(result).toBe(PASSWORD);

    expect(result)
      .not.toContain('SECRET_SENTINEL');
  });

  it('preserves rate-limit priority', () => {
    expect(normalizeAuthError({
      status: 429,
      code: 'weak_password',
      message: 'Password should be at least 8 characters',
    })).toMatch(/Too many verification attempts/);
  });

  it('preserves existing same-password feedback', () => {
    expect(normalizeAuthError({
      message: 'New password must be different from the old password',
    })).toMatch(/must be different/);
  });

  it('preserves invalid-credential feedback', () => {
    expect(normalizeAuthError({
      message: 'Invalid login credentials',
    })).toMatch(/Incorrect email address or password/);
  });
});

describe('Batch 16.4.3E1 - Authentication diagnostic protection', () => {
  it.each([
    42,
    true,
    [],
    {},
    null,
    undefined,
  ])('handles malformed message values safely', message => {
    expect(normalizeAuthError({ message }))
      .toBe(GENERIC);
  });

  it('does not expose arbitrary backend password diagnostics', () => {
    expect(normalizeAuthError({
      message: 'Internal password database diagnostic SECRET_SENTINEL',
    })).toBe(GENERIC);
  });

  it('does not treat arbitrary length diagnostics as password validation', () => {
    expect(normalizeAuthError({
      message: 'Internal field should be at least 8 characters SECRET_SENTINEL',
    })).toBe(GENERIC);
  });

  it('does not expose unrecognized error codes', () => {
    expect(normalizeAuthError({
      code: 'SECRET_INTERNAL_CODE',
      message: '',
    })).toBe(GENERIC);
  });

  it('handles malformed structured error codes', () => {
    expect(normalizeAuthError({
      code: { internal: true },
      message: '',
    })).toBe(GENERIC);
  });

  it('preserves the absent-error fallback', () => {
    expect(normalizeAuthError(null))
      .toBe(
        'An authentication error occurred. Please try again.'
      );
  });
});