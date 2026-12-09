import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck, Cloud, CloudOff, AlertCircle, RefreshCw } from 'lucide-react';
import { useOptionalAuth } from '../../hooks/useAuth.js';
import { useTimeBasedGreeting } from '../../hooks/useTimeBasedGreeting.js';
import { useMotionPreference } from '../../hooks/useMotionPreference.js';
import { TimeOfDayIllustration } from './TimeOfDayIllustration.jsx';

/**
 * Compact personalized greeting header block integrated into OverviewPage.
 * - Preserves the compact Instrument Bench dashboard layout.
 * - Replays its entrance reveal only on fresh sign-in, first authenticated visit, or period transition.
 */
export function PersonalizedGreeting({ children }) {
  const {
    configured,
    isAuthenticated,
    displayName,
    syncStatus,
    migrationPromptNeeded,
    resolveGuestMigration,
  } = useOptionalAuth();
  const { shouldAnimate } = useMotionPreference();

  const greeting = useTimeBasedGreeting({ displayName, isAuthenticated });
  const [animateReveal, setAnimateReveal] = useState(false);
  const prevPeriodRef = useRef(greeting.period);
  const prevAuthRef = useRef(isAuthenticated);
  const [migrating, setMigrating] = useState(false);

  useEffect(() => {
    let shouldTrigger = false;
    try {
      if (sessionStorage.getItem('algolens_just_signed_in') === '1') {
        sessionStorage.removeItem('algolens_just_signed_in');
        shouldTrigger = true;
      } else if (isAuthenticated && sessionStorage.getItem('algolens_auth_greeted') !== '1') {
        sessionStorage.setItem('algolens_auth_greeted', '1');
        shouldTrigger = true;
      }
    } catch {
      // Ignore storage failures
    }

    if (prevPeriodRef.current !== greeting.period || (!prevAuthRef.current && isAuthenticated)) {
      shouldTrigger = true;
    }

    prevPeriodRef.current = greeting.period;
    prevAuthRef.current = isAuthenticated;

    if (shouldTrigger && shouldAnimate) {
      setAnimateReveal(true);
      const id = setTimeout(() => setAnimateReveal(false), 650);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [greeting.period, isAuthenticated, shouldAnimate]);

  const handleMigration = async (choice) => {
    setMigrating(true);
    try {
      await resolveGuestMigration(choice);
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="space-y-3 pb-4 border-b border-[#2B313A] light:border-slate-200">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="hidden sm:flex shrink-0 rounded-xl bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 px-2.5 py-1.5 shadow-xs">
            <TimeOfDayIllustration
              period={greeting.period}
              animate={animateReveal}
              className="w-24 h-14"
            />
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#8B949E] light:text-slate-600">
              <span className="uppercase tracking-wider text-cyan-400 light:text-cyan-700 font-semibold">
                Your Instrument Bench
              </span>
              {isAuthenticated && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 text-[10px]">
                  {syncStatus === 'syncing' ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin text-cyan-400" />
                      <span>Syncing</span>
                    </>
                  ) : syncStatus === 'offline' ? (
                    <>
                      <CloudOff className="w-3 h-3 text-amber-400 light:text-amber-700" />
                      <span>Offline (local)</span>
                    </>
                  ) : syncStatus === 'error' ? (
                    <>
                      <AlertCircle className="w-3 h-3 text-red-400 light:text-red-700" />
                      <span>Sync paused</span>
                    </>
                  ) : syncStatus === 'up_to_date' ? (
                    <>
                      <Cloud className="w-3 h-3 text-emerald-400 light:text-emerald-700" />
                      <span>Synced</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3 h-3 text-cyan-400 light:text-cyan-700" />
                      <span>Signed in</span>
                    </>
                  )}
                </span>
              )}
            </div>

            <div className="overflow-hidden">
              <h1
                className={`text-xl sm:text-2xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900 truncate ${
                  animateReveal && shouldAnimate ? 'algolens-fade-up' : ''
                }`}
              >
                {greeting.headline}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#8B949E] light:text-slate-600">
              <p>{greeting.subtitle}</p>
              {greeting.needsDisplayName && (
                <Link
                  to="/profile"
                  className="text-xs font-medium text-cyan-400 light:text-cyan-700 hover:underline"
                >
                  Set preferred name →
                </Link>
              )}
              {!isAuthenticated && configured && (
                <Link
                  to="/login"
                  className="text-xs font-medium text-cyan-400 light:text-cyan-700 hover:underline"
                >
                  Sign in to sync →
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Preserved Inventory Strip & Browse CTA passed from OverviewPage */}
        {children}
      </header>

      {/* Explicit Consent Migration Banner when signing in on a device with guest data */}
      {isAuthenticated && migrationPromptNeeded && (
        <div
          role="region"
          aria-label="Local progress synchronization consent"
          className="rounded-xl bg-[#141920] light:bg-white border border-cyan-500/40 light:border-cyan-300 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5 text-xs">
            <div className="font-semibold text-[#E6EDF3] light:text-slate-900">
              Would you like to synchronize learning progress from this device with your account?
            </div>
            <p className="text-[11px] text-[#8B949E] light:text-slate-600">
              Existing guest progress, bookmarks, and recent activity were found on this browser. Choose whether to merge them into your account or keep them separate for guest mode.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={migrating}
              onClick={() => handleMigration('merge')}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold transition-colors algolens-press"
            >
              Merge and synchronize
            </button>
            <button
              type="button"
              disabled={migrating}
              onClick={() => handleMigration('separate')}
              className="px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800 hover:bg-[#1C2128] light:hover:bg-slate-100 text-xs font-medium transition-colors"
            >
              Keep guest data separate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
