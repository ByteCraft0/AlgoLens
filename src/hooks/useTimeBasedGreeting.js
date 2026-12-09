import { useEffect, useMemo, useState } from 'react';
import { sanitizeDisplayName } from '../auth/authValidation.js';

export const GREETING_PERIODS = {
  morning: {
    id: 'morning',
    prefix: 'Good morning',
    subtitle: 'A new day, a new concept to explore.',
  },
  afternoon: {
    id: 'afternoon',
    prefix: 'Good afternoon',
    subtitle: 'Build your understanding, one algorithm at a time.',
  },
  evening: {
    id: 'evening',
    prefix: 'Good evening',
    subtitle: 'Continue where you left off.',
  },
  night: {
    id: 'night',
    prefix: 'Welcome back',
    subtitle: 'Your learning workspace is ready whenever you are.',
  },
};

/**
 * Pure time-of-day boundary resolver using the user's local device clock.
 * - 05:00–11:59 -> morning ("Good morning")
 * - 12:00–16:59 -> afternoon ("Good afternoon")
 * - 17:00–20:59 -> evening ("Good evening")
 * - 21:00–04:59 -> night ("Welcome back")
 */
export function getGreetingPeriodForDate(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function getMsUntilNextGreetingBoundary(date = new Date()) {
  const hour = date.getHours();
  const next = new Date(date.getTime());
  next.setMinutes(0, 0, 0);

  if (hour < 5) {
    next.setHours(5);
  } else if (hour < 12) {
    next.setHours(12);
  } else if (hour < 17) {
    next.setHours(17);
  } else if (hour < 21) {
    next.setHours(21);
  } else {
    next.setDate(next.getDate() + 1);
    next.setHours(5);
  }

  return Math.max(1000, next.getTime() - date.getTime() + 100);
}

export function formatTimeBasedGreeting({ period, displayName, isAuthenticated }) {
  const meta = GREETING_PERIODS[period] || GREETING_PERIODS.morning;
  const cleanName = isAuthenticated ? sanitizeDisplayName(displayName) : '';
  const headline = cleanName ? `${meta.prefix}, ${cleanName}.` : `${meta.prefix}.`;

  return {
    period: meta.id,
    prefix: meta.prefix,
    headline,
    subtitle: meta.subtitle,
    displayName: cleanName,
    needsDisplayName: Boolean(isAuthenticated && !cleanName),
  };
}

/**
 * Reactive local-time greeting hook.
 * Updates cleanly at exact period boundaries, tab visibility/focus resume, and auth/name changes.
 */
export function useTimeBasedGreeting({ displayName = '', isAuthenticated = false } = {}) {
  const [period, setPeriod] = useState(() => getGreetingPeriodForDate(new Date()));

  useEffect(() => {
    let timerId = null;

    const scheduleNext = () => {
      const now = new Date();
      setPeriod(getGreetingPeriodForDate(now));
      const delay = getMsUntilNextGreetingBoundary(now);
      timerId = setTimeout(scheduleNext, delay);
    };

    scheduleNext();

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (timerId) clearTimeout(timerId);
      scheduleNext();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleVisibilityOrFocus);
    }

    return () => {
      if (timerId) clearTimeout(timerId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleVisibilityOrFocus);
      }
    };
  }, []);

  return useMemo(
    () => formatTimeBasedGreeting({ period, displayName, isAuthenticated }),
    [period, displayName, isAuthenticated]
  );
}
