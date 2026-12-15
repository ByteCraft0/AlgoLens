import { useEffect, useRef, useState } from 'react';
import { FlaskConical, Play, Sparkles, Volume2 } from 'lucide-react';
import {
  CELEBRATION_INTENSITIES,
  COMPANION_INTENSITIES,
  ROUTE_TRANSITION_SPEEDS,
  ROUTE_TRANSITION_STYLES,
  SPIDY_INTENSITIES,
  SPIDY_SPEEDS,
  useCompanionPreferences,
} from '../../hooks/useCompanionPreferences.js';
import { COMPANION_REGISTRY, getCompanionById } from '../companions/companionRegistry.js';
import { CompanionSvgArtwork } from '../companions/CompanionSvgArtwork.jsx';
import { COMPANION_STATES } from '../companions/companionStateMachine.js';
import { RunSuccessCelebration } from '../codestudio/RunSuccessCelebration.jsx';
import '../companions/companionAnimations.css';

const TRANSITION_STYLE_LABELS = {
  fade: 'Fade',
  'fade-slide': 'Fade & Slide',
  'soft-reveal': 'Soft Reveal',
};

const SPEED_LABELS = {
  fast: 'Fast (~250ms)',
  balanced: 'Balanced (~550ms)',
  cinematic: 'Cinematic (~750ms)',
};

const SPIDY_SPEED_LABELS = {
  fast: 'Fast',
  balanced: 'Balanced',
  cinematic: 'Cinematic',
};

const INTENSITY_DISPLAY_LABELS = {
  off: 'Off',
  minimal: 'Minimal',
  normal: 'Balanced',
  expressive: 'Expressive',
};

const BEHAVIOUR_LABELS = {
  Idle: 'Idle',
  Walking: 'Walk',
  Sitting: 'Sit',
  Sleeping: 'Sleep',
  Curious: 'Curious',
  Thinking: 'Thinking',
  Celebrating: 'Celebrate',
  ClickReaction: 'Click reaction',
};

/**
 * Experience & Personalization Settings Section.
 * Covers Page Transitions, Companion Selection & Behaviour Controls,
 * Companion Behaviour Lab, WebByte/Spidy, and Code Victory Celebrations.
 */
export function CompanionSettingsSection() {
  const prefs = useCompanionPreferences();
  const {
    routeTransitionsEnabled,
    routeTransitionStyle,
    routeTransitionSpeed,
    companionEnabled,
    companionType,
    rawCompanionIntensity,
    companionPlacement,
    companionIdleEnabled,
    companionWalkingEnabled,
    companionSleepingEnabled,
    companionCursorTrackingEnabled,
    companionHoverReactionsEnabled,
    companionClickReactionsEnabled,
    companionNavigationReactionsEnabled,
    companionExecutionReactionsEnabled,
    companionAchievementReactionsEnabled,
    spidyEnabled,
    rawSpidyIntensity,
    spidySpeed,
    spidyEntranceEnabled,
    spidyExitEnabled,
    spidyClickSwingEnabled,
    spidyIdleEnabled,
    spidyExecutionWebEnabled,
    successCelebrationEnabled,
    celebrationRunEnabled,
    celebrationTestsPassedEnabled,
    celebrationErrorRecoveryEnabled,
    celebrationCompanionReactionsEnabled,
    celebrationWebByteReactionsEnabled,
    celebrationSoundEnabled,
    rawCelebrationIntensity,
    reducedMotion,
    updateCompanionSettings,
  } = prefs;

  const activeCompanion = getCompanionById(companionType);

  // Companion Behaviour Lab preview state (isolated from analytics/achievements)
  const [labState, setLabState] = useState(COMPANION_STATES.IDLE);
  const labTimerRef = useRef(null);

  // Code Victory demo preview state (isolated from analytics/achievements)
  const [demoCelebration, setDemoCelebration] = useState(null);
  const demoTimerRef = useRef(null);

  useEffect(() => {
    setLabState(COMPANION_STATES.IDLE);
  }, [companionType]);

  useEffect(() => {
    return () => {
      if (labTimerRef.current) clearTimeout(labTimerRef.current);
      if (demoTimerRef.current) clearTimeout(demoTimerRef.current);
    };
  }, []);

  const triggerLabBehaviour = (state) => {
    if (labTimerRef.current) clearTimeout(labTimerRef.current);
    setLabState(state);
    if (state !== COMPANION_STATES.IDLE) {
      labTimerRef.current = setTimeout(() => {
        setLabState(COMPANION_STATES.IDLE);
      }, 2600);
    }
  };

  const triggerDemoCelebration = () => {
    if (demoTimerRef.current) clearTimeout(demoTimerRef.current);
    setDemoCelebration({
      level: 'tests_passed',
      detail: '4/4',
      isDemo: true,
      id: Date.now(),
    });
    demoTimerRef.current = setTimeout(() => {
      setDemoCelebration(null);
    }, 2400);
  };

  return (
    <div className="space-y-5 text-xs" data-testid="companion-settings-section">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-500">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
          <span>Experience &amp; Personalization</span>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono border border-amber-500/35 bg-amber-500/10 text-amber-300 light:text-amber-800">
          <FlaskConical className="w-3 h-3" />
          <span>Testing / Experimental</span>
        </span>
      </div>

      {/* Accessibility Notice */}
      {reducedMotion && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200 light:text-amber-900">
          Reduced Motion is active (OS or in-app): crawling, swinging, and excessive motion are replaced with static or minimal transitions while preserving feedback.
        </div>
      )}

      {/* 1. Page Transitions */}
      <section className="space-y-2.5 border-t border-[#30363D] light:border-slate-200 pt-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-[#E6EDF3] light:text-slate-800">
              1. Page Transitions
            </div>
            <div className="text-[11px] text-[#8B949E] light:text-slate-600">
              Smooth content reveal on route navigation without blocking interaction
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={routeTransitionsEnabled}
            aria-label="Page Transitions"
            onClick={() => updateCompanionSettings({ routeTransitionsEnabled: !routeTransitionsEnabled })}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
              routeTransitionsEnabled
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
                : 'border-[#30363D] light:border-slate-300 text-[#8B949E]'
            }`}
          >
            {routeTransitionsEnabled ? 'On' : 'Off'}
          </button>
        </div>

        {routeTransitionsEnabled && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-1">
            <div>
              <div className="text-[11px] font-medium text-[#E6EDF3] light:text-slate-800 mb-1">
                Animation Style
              </div>
              <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label="Page Transition Style">
                {ROUTE_TRANSITION_STYLES.map((style) => {
                  const selected = routeTransitionStyle === style;
                  return (
                    <button
                      key={style}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => updateCompanionSettings({ routeTransitionStyle: style })}
                      className={`py-1 px-1.5 rounded-md border text-[10px] font-medium transition-colors ${
                        selected
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 font-semibold'
                          : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
                      }`}
                    >
                      {TRANSITION_STYLE_LABELS[style]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-[#E6EDF3] light:text-slate-800 mb-1">
                Animation Speed
              </div>
              <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label="Page Transition Speed">
                {ROUTE_TRANSITION_SPEEDS.map((spd) => {
                  const selected = routeTransitionSpeed === spd;
                  return (
                    <button
                      key={spd}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => updateCompanionSettings({ routeTransitionSpeed: spd })}
                      className={`py-1 px-1.5 rounded-md border text-[10px] font-medium transition-colors ${
                        selected
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 font-semibold'
                          : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
                      }`}
                    >
                      {SPEED_LABELS[spd]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Companion Selection */}
      <section className="space-y-3 border-t border-[#30363D] light:border-slate-200 pt-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-[#E6EDF3] light:text-slate-800">
              2. Interactive Companion
            </div>
            <div className="text-[11px] text-[#8B949E] light:text-slate-600">
              Optional animal companion (disabled by default for new users)
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={companionEnabled}
            aria-label="Interactive Companion"
            onClick={() => updateCompanionSettings({ companionEnabled: !companionEnabled })}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
              companionEnabled
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
                : 'border-[#30363D] light:border-slate-300 text-[#8B949E]'
            }`}
          >
            {companionEnabled ? 'On' : 'Off'}
          </button>
        </div>

        {companionEnabled && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-medium text-[#E6EDF3] light:text-slate-800 mb-1.5">
                Choose Companion
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {COMPANION_REGISTRY.map((item) => {
                  const selected = companionType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => updateCompanionSettings({ companionType: item.id })}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors ${
                        selected
                          ? 'border-cyan-500 bg-cyan-500/12 text-[#E6EDF3] light:text-slate-900'
                          : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      <CompanionSvgArtwork type={item.id} size={28} />
                      <div className="min-w-0">
                        <div className="font-semibold text-[11px] truncate">{item.name}</div>
                        <div className="text-[10px] opacity-80 truncate">{item.species}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-[#E6EDF3] light:text-slate-800 mb-1.5">
                Show Companion On
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'dashboard', label: 'Dashboard Only' },
                  { id: 'learning', label: 'Dashboard + Learning' },
                  { id: 'all', label: 'All Supported Sections' },
                ].map((opt) => {
                  const selected = companionPlacement === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => updateCompanionSettings({ companionPlacement: opt.id })}
                      className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition-colors ${
                        selected
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 font-semibold'
                          : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-[#E6EDF3] light:text-slate-800 mb-1.5">
                Companion Behavior Intensity
              </div>
              <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Companion Behavior Intensity">
                {COMPANION_INTENSITIES.map((level) => {
                  const selected = rawCompanionIntensity === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => updateCompanionSettings({ companionIntensity: level })}
                      className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition-colors ${
                        selected
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 font-semibold'
                          : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
                      }`}
                    >
                      {INTENSITY_DISPLAY_LABELS[level]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Companion Behaviour Controls */}
            <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117]/60 light:bg-slate-50 p-2.5 space-y-2">
              <div className="font-semibold text-[11px] text-[#E6EDF3] light:text-slate-800">
                3. Companion Behaviour Controls
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
                {[
                  ['companionIdleEnabled', 'Idle movement', companionIdleEnabled],
                  ['companionWalkingEnabled', 'Walking & roaming', companionWalkingEnabled],
                  ['companionSleepingEnabled', 'Sleeping', companionSleepingEnabled],
                  ['companionCursorTrackingEnabled', 'Cursor tracking', companionCursorTrackingEnabled],
                  ['companionHoverReactionsEnabled', 'Hover reactions', companionHoverReactionsEnabled],
                  ['companionClickReactionsEnabled', 'Click reactions', companionClickReactionsEnabled],
                  ['companionNavigationReactionsEnabled', 'Navigation reactions', companionNavigationReactionsEnabled],
                  ['companionExecutionReactionsEnabled', 'Execution reactions', companionExecutionReactionsEnabled],
                  ['companionAchievementReactionsEnabled', 'Achievement reactions', companionAchievementReactionsEnabled],
                ].map(([key, label, checked]) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer text-[#8B949E] light:text-slate-700">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => updateCompanionSettings({ [key]: e.target.checked })}
                      className="w-3.5 h-3.5 rounded border-[#30363D] accent-cyan-500"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 4. Companion Behaviour Lab — Testing */}
            <div
              data-testid="companion-behaviour-lab"
              className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-[#E6EDF3] light:text-slate-900">
                    4. Companion Behaviour Lab — Testing
                  </div>
                  <div className="text-[11px] text-[#8B949E] light:text-slate-600">
                    Experimental preview: behaviours vary by species ({activeCompanion.behaviourNotes}). Previews do not record analytics or achievements.
                  </div>
                </div>
                <span
                  data-testid="companion-lab-state"
                  className="px-2 py-0.5 rounded-md font-mono text-[10px] border border-cyan-500/40 bg-cyan-500/15 text-cyan-300 light:text-cyan-800"
                >
                  State: {labState}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div
                  className={[
                    'shrink-0 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-white p-2 flex items-center justify-center',
                    `companion-species-${activeCompanion.id}`,
                    `companion-state-${labState}`,
                    `companion-intensity-${rawCompanionIntensity === 'off' ? 'normal' : rawCompanionIntensity}`,
                    reducedMotion ? 'companion-reduced' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <CompanionSvgArtwork
                    type={activeCompanion.id}
                    behaviourState={labState}
                    size={56}
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeCompanion.supportedBehaviours.map((beh) => {
                    const active = labState === beh;
                    return (
                      <button
                        key={beh}
                        type="button"
                        onClick={() => triggerLabBehaviour(beh)}
                        className={`px-2 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 light:text-cyan-900 font-semibold'
                            : 'border-[#30363D] light:border-slate-300 text-[#8B949E] light:text-slate-700 hover:border-cyan-500/50'
                        }`}
                      >
                        {BEHAVIOUR_LABELS[beh] || beh}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 5. WebByte / Spidy */}
      <section className="border-t border-[#30363D] light:border-slate-200 pt-3 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-[#E6EDF3] light:text-slate-800">
              5. WebByte / Cyber Spider (Developer Studio)
            </div>
            <div className="text-[11px] text-[#8B949E] light:text-slate-600">
              Articulated web-crawling mascot (disabled by default for new users)
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={spidyEnabled}
            aria-label="WebByte / Spidy Mascot"
            onClick={() => updateCompanionSettings({ spidyEnabled: !spidyEnabled })}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
              spidyEnabled
                ? 'border-[#1674C9] bg-[#1674C9]/20 text-[#F1F5F9] light:text-[#1674C9]'
                : 'border-[#30363D] light:border-slate-300 text-[#8B949E]'
            }`}
          >
            {spidyEnabled ? 'On' : 'Off'}
          </button>
        </div>

        {spidyEnabled && (
          <div className="space-y-2.5 pl-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <div className="text-[11px] font-medium text-[#E6EDF3] light:text-slate-800 mb-1">
                  Animation Intensity
                </div>
                <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label="WebByte Animation Intensity">
                  {SPIDY_INTENSITIES.map((tier) => {
                    const selected = rawSpidyIntensity === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => updateCompanionSettings({ spidyIntensity: tier })}
                        className={`py-1 px-1.5 rounded-md border text-[10px] font-medium capitalize transition-colors ${
                          selected
                            ? 'border-[#1674C9] bg-[#1674C9]/20 text-[#F1F5F9] light:text-[#1674C9] font-semibold'
                            : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
                        }`}
                      >
                        {tier}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-[#E6EDF3] light:text-slate-800 mb-1">
                  Animation Speed
                </div>
                <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label="WebByte Animation Speed">
                  {SPIDY_SPEEDS.map((spd) => {
                    const selected = spidySpeed === spd;
                    return (
                      <button
                        key={spd}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => updateCompanionSettings({ spidySpeed: spd })}
                        className={`py-1 px-1.5 rounded-md border text-[10px] font-medium transition-colors ${
                          selected
                            ? 'border-[#1674C9] bg-[#1674C9]/20 text-[#F1F5F9] light:text-[#1674C9] font-semibold'
                            : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
                        }`}
                      >
                        {SPIDY_SPEED_LABELS[spd]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
              {[
                ['spidyEntranceEnabled', 'Crawling entrance', spidyEntranceEnabled],
                ['spidyExitEnabled', 'Crawling exit', spidyExitEnabled],
                ['spidyClickSwingEnabled', 'Click-to-swing', spidyClickSwingEnabled],
                ['spidyIdleEnabled', 'Idle animations', spidyIdleEnabled],
                ['spidyExecutionWebEnabled', 'Execution web effects', spidyExecutionWebEnabled],
              ].map(([key, label, checked]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer text-[#8B949E] light:text-slate-700">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => updateCompanionSettings({ [key]: e.target.checked })}
                    className="w-3.5 h-3.5 rounded border-[#30363D] accent-[#1674C9]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 6. Code Victory */}
      <section className="border-t border-[#30363D] light:border-slate-200 pt-3 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-[#E6EDF3] light:text-slate-800">
              6. Code Victory Celebrations
            </div>
            <div className="text-[11px] text-[#8B949E] light:text-slate-600">
              Output glow, success checkmarks, test-pass sparkles &amp; error recovery feedback
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={successCelebrationEnabled}
            aria-label="Successful Code Run Celebration"
            onClick={() => updateCompanionSettings({ successCelebrationEnabled: !successCelebrationEnabled })}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
              successCelebrationEnabled
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300 light:text-emerald-800'
                : 'border-[#30363D] light:border-slate-300 text-[#8B949E]'
            }`}
          >
            {successCelebrationEnabled ? 'On' : 'Off'}
          </button>
        </div>

        {successCelebrationEnabled && (
          <div className="space-y-2.5 pl-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
              {[
                ['celebrationRunEnabled', 'Normal execution celebrations', celebrationRunEnabled],
                ['celebrationTestsPassedEnabled', 'All-tests-passed celebrations', celebrationTestsPassedEnabled],
                ['celebrationErrorRecoveryEnabled', 'Error recovery celebrations', celebrationErrorRecoveryEnabled],
                ['celebrationCompanionReactionsEnabled', 'Companion reactions', celebrationCompanionReactionsEnabled],
                ['celebrationWebByteReactionsEnabled', 'WebByte reactions', celebrationWebByteReactionsEnabled],
              ].map(([key, label, checked]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer text-[#8B949E] light:text-slate-700">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => updateCompanionSettings({ [key]: e.target.checked })}
                    className="w-3.5 h-3.5 rounded border-[#30363D] accent-emerald-500"
                  />
                  <span>{label}</span>
                </label>
              ))}
              <label className="flex items-center gap-2 cursor-pointer text-[#8B949E] light:text-slate-700">
                <input
                  type="checkbox"
                  checked={celebrationSoundEnabled}
                  onChange={(e) => updateCompanionSettings({ celebrationSoundEnabled: e.target.checked })}
                  className="w-3.5 h-3.5 rounded border-[#30363D] accent-emerald-500"
                />
                <Volume2 className="w-3 h-3 opacity-75" />
                <span>Optional chime sound</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Celebration Intensity">
                {CELEBRATION_INTENSITIES.map((tier) => {
                  const selected = rawCelebrationIntensity === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => updateCompanionSettings({ celebrationIntensity: tier })}
                      className={`py-1 px-2 rounded-md border text-[10px] font-medium capitalize transition-colors ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300 light:text-emerald-800 font-semibold'
                          : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
                      }`}
                    >
                      {tier}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={triggerDemoCelebration}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 light:text-emerald-800 font-semibold text-[11px] hover:bg-emerald-500/25 transition-colors"
                >
                  <Play className="w-3 h-3" />
                  <span>Test Celebration</span>
                </button>
                {demoCelebration && (
                  <RunSuccessCelebration
                    celebration={demoCelebration}
                    enabled
                    reducedMotion={reducedMotion}
                    intensity={rawCelebrationIntensity}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
