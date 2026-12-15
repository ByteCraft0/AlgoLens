import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { AdaptiveLoadingProvider } from '../loading/AdaptiveLoadingContext.jsx';
import { RouteTransitionLayer } from '../components/loading/RouteTransitionLayer.jsx';
import {
  CompanionHost,
  isCompanionRouteSupported,
} from '../components/companions/CompanionHost.jsx';
import {
  COMPANION_STATES,
  createCompanionController,
  isBehaviourPermitted,
} from '../components/companions/companionStateMachine.js';
import { getCompanionById } from '../components/companions/companionRegistry.js';
import { CompanionSettingsSection } from '../components/settings/CompanionSettingsSection.jsx';
import { MascotStage } from '../codestudio/mascot/MascotStage.jsx';
import { MascotExitHost } from '../codestudio/mascot/MascotExitHost.jsx';
import {
  createMascotController,
  MASCOT_STATES,
  MASCOT_TIMINGS,
} from '../codestudio/mascot/mascotStateMachine.js';
import { RunSuccessCelebration } from '../components/codestudio/RunSuccessCelebration.jsx';
import { normalizeExperiencePreferences } from '../hooks/useCompanionPreferences.js';
import {
  resetStoredSettings,
  saveStoredSettings,
  setActiveAccountScope,
} from '../services/storageService.js';

function renderWithProviders(ui, { initialEntries = ['/dashboard'] } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ThemeProvider>
        <SettingsProvider>
          <AdaptiveLoadingProvider>{ui}</AdaptiveLoadingProvider>
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P07.12.1 Interactive Experience, Transitions, Spidy & Companions', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveAccountScope(null);
    resetStoredSettings();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    setActiveAccountScope(null);
  });

  it('normalizes preferences with companions and Spidy disabled by default and migrates older records', () => {
    const defaults = normalizeExperiencePreferences({}, false);
    expect(defaults.companionEnabled).toBe(false);
    expect(defaults.spidyEnabled).toBe(false);
    expect(defaults.routeTransitionsEnabled).toBe(true);
    expect(defaults.routeTransitionStyle).toBe('fade-slide');
    expect(defaults.routeTransitionSpeed).toBe('balanced');
    expect(defaults.routeTransitionDurationMs).toBe(340);
    expect(defaults.celebrationSoundEnabled).toBe(false);

    // Older preference record without new granular keys remains compatible
    const migrated = normalizeExperiencePreferences(
      { companionEnabled: true, spidyEnabled: true, companionPlacement: 'invalid' },
      false
    );
    expect(migrated.companionEnabled).toBe(true);
    expect(migrated.spidyEnabled).toBe(true);
    expect(migrated.companionPlacement).toBe('dashboard');
    expect(migrated.companionIdleEnabled).toBe(true);
    expect(migrated.spidyExitEnabled).toBe(true);

    // Reduced motion clamps speeds and disables crawling/walking
    const reduced = normalizeExperiencePreferences(
      { companionEnabled: true, spidyEnabled: true, routeTransitionSpeed: 'cinematic' },
      true
    );
    expect(reduced.routeTransitionDurationMs).toBe(0);
    expect(reduced.companionWalkingEnabled).toBe(false);
    expect(reduced.spidyEntranceEnabled).toBe(false);
    expect(reduced.spidyExitEnabled).toBe(false);
    expect(reduced.spidyClickSwingEnabled).toBe(false);
  });

  it('evaluates global companion route placement and excludes auth screens', () => {
    expect(isCompanionRouteSupported('/login', 'all')).toBe(false);
    expect(isCompanionRouteSupported('/signup', 'all')).toBe(false);
    expect(isCompanionRouteSupported('/privacy', 'all')).toBe(false);

    expect(isCompanionRouteSupported('/dashboard', 'dashboard')).toBe(true);
    expect(isCompanionRouteSupported('/algorithms/sorting', 'dashboard')).toBe(false);

    expect(isCompanionRouteSupported('/algorithms/sorting', 'learning')).toBe(true);
    expect(isCompanionRouteSupported('/practice', 'learning')).toBe(true);
    expect(isCompanionRouteSupported('/code-studio', 'learning')).toBe(false);

    expect(isCompanionRouteSupported('/code-studio', 'all')).toBe(true);
    expect(isCompanionRouteSupported('/labs', 'all')).toBe(true);
    expect(isCompanionRouteSupported('/analytics', 'all')).toBe(true);
  });

  it('prevents duplicate companion hosts and respects safe non-overlapping placement on Code Studio', () => {
    const origW = window.innerWidth;
    const origH = window.innerHeight;
    try {
      // Narrower than 1440px on Code Studio auto-hides so File Explorer & Editor are never overlapped
      window.innerWidth = 1024;
      window.innerHeight = 768;
      saveStoredSettings({ companionEnabled: true, companionPlacement: 'all', companionType: 'owl' });
      const { unmount } = renderWithProviders(<CompanionHost global />, { initialEntries: ['/code-studio'] });
      expect(screen.queryByTestId('companion-host')).toBeNull();
      unmount();

      // Wide screen renders compact SVG-only companion in safe bottom-right gutter
      window.innerWidth = 1440;
      window.innerHeight = 900;
      renderWithProviders(<CompanionHost global />, { initialEntries: ['/code-studio'] });
      const hosts = screen.getAllByTestId('companion-host');
      expect(hosts).toHaveLength(1);
      expect(hosts[0]).toHaveAttribute('data-companion-type', 'owl');
      expect(hosts[0].className).toContain('bottom-8');
      expect(hosts[0].className).toContain('right-6');
    } finally {
      window.innerWidth = origW;
      window.innerHeight = origH;
    }
  });

  it('enforces companion state machine priority rules, independent toggles, and clean timer disposal', () => {
    vi.useFakeTimers();
    const states = [];
    const ctrl = createCompanionController({
      onStateChange: (s) => states.push(s),
      preferences: {
        companionEnabled: true,
        companionIntensity: 'normal',
        companionWalkingEnabled: false,
        companionClickReactionsEnabled: true,
        companionExecutionReactionsEnabled: true,
      },
      supportedBehaviours: getCompanionById('dog').supportedBehaviours,
    });

    // Disabled walking cannot be triggered
    expect(ctrl.trigger(COMPANION_STATES.WALKING)).toBe(false);
    expect(ctrl.getState()).toBe(COMPANION_STATES.IDLE);

    // Click reaction triggers and cannot be overridden by lower-priority Curious
    expect(ctrl.trigger(COMPANION_STATES.CLICK_REACTION)).toBe(true);
    expect(ctrl.getState()).toBe(COMPANION_STATES.CLICK_REACTION);
    expect(ctrl.trigger(COMPANION_STATES.CURIOUS)).toBe(false);

    // Higher-priority Celebrating overrides ClickReaction
    expect(ctrl.trigger(COMPANION_STATES.CELEBRATING)).toBe(true);
    expect(ctrl.getState()).toBe(COMPANION_STATES.CELEBRATING);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(ctrl.getState()).toBe(COMPANION_STATES.IDLE);

    expect(
      isBehaviourPermitted(
        COMPANION_STATES.SLEEPING,
        { companionEnabled: true, companionSleepingEnabled: false },
        ['Sleeping']
      )
    ).toBe(false);

    ctrl.dispose();
  });

  it('runs ~4.7s WebByte entrance, ~2.1s pendulum swing, and ~2.1s upward crawling exit', () => {
    vi.useFakeTimers();
    expect(MASCOT_TIMINGS.DESCENDING_MS).toBeGreaterThanOrEqual(4500);
    expect(MASCOT_TIMINGS.DESCENDING_MS).toBeLessThanOrEqual(5000);
    expect(MASCOT_TIMINGS.EXITING_MS).toBeGreaterThanOrEqual(1800);
    expect(MASCOT_TIMINGS.EXITING_MS).toBeLessThanOrEqual(2500);
    expect(MASCOT_TIMINGS.CLICK_SWING_MS).toBeGreaterThanOrEqual(1800);
    expect(MASCOT_TIMINGS.CLICK_SWING_MS).toBeLessThanOrEqual(2500);

    const ctrl = createMascotController({
      enabled: true,
      entranceEnabled: true,
      exitEnabled: true,
      clickSwingEnabled: true,
      speed: 'balanced',
    });

    ctrl.startEntrance();
    expect(ctrl.getState()).toBe(MASCOT_STATES.DESCENDING);

    act(() => {
      vi.advanceTimersByTime(MASCOT_TIMINGS.DESCENDING_MS + MASCOT_TIMINGS.SETTLING_MS + MASCOT_TIMINGS.WINKING_MS);
    });
    expect(ctrl.getState()).toBe(MASCOT_STATES.HANGING_IDLE);

    expect(ctrl.triggerClickSwing()).toBe(true);
    expect(ctrl.getState()).toBe(MASCOT_STATES.CLICK_SWING);

    act(() => {
      vi.advanceTimersByTime(MASCOT_TIMINGS.CLICK_SWING_MS);
    });
    expect(ctrl.getState()).toBe(MASCOT_STATES.HANGING_IDLE);

    const exitDuration = ctrl.startExit();
    expect(exitDuration).toBe(MASCOT_TIMINGS.EXITING_MS);
    expect(ctrl.getState()).toBe(MASCOT_STATES.EXITING);

    act(() => {
      vi.advanceTimersByTime(exitDuration);
    });
    expect(ctrl.getState()).toBe(MASCOT_STATES.HIDDEN);
    ctrl.dispose();
  });

  it('uses an explicit interactive hitbox on WebByte while keeping anchor pointer-events: none', () => {
    const onClick = vi.fn();
    render(
      <MascotStage
        state={MASCOT_STATES.HANGING_IDLE}
        enabled
        onMascotClick={onClick}
      />
    );

    const anchor = screen.getByTestId('webbyte-anchor');
    expect(anchor.className).toContain('pointer-events-none');

    const hitbox = screen.getByTestId('webbyte-hitbox');
    expect(hitbox).toHaveAttribute('pointer-events', 'all');
    expect(hitbox).toHaveAttribute('role', 'button');

    fireEvent.click(hitbox);
    expect(onClick).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(hitbox, { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('cancels outgoing MascotExitHost immediately when re-entering Studio', async () => {
    vi.useFakeTimers();
    render(<MascotExitHost />);

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent('algolens:mascot-exit', { detail: { intensity: 'standard', speed: 'balanced' } })
      );
    });
    expect(screen.getByTestId('webbyte-exit-host')).toBeInTheDocument();

    await act(async () => {
      window.dispatchEvent(new CustomEvent('algolens:mascot-enter'));
    });
    expect(screen.queryByTestId('webbyte-exit-host')).toBeNull();
  });

  it('renders RouteTransitionLayer with configured style, speed, and reduced-motion fallback', () => {
    vi.useFakeTimers();
    saveStoredSettings({
      routeTransitionsEnabled: true,
      routeTransitionStyle: 'soft-reveal',
      routeTransitionSpeed: 'cinematic',
    });

    renderWithProviders(
      <RouteTransitionLayer>
        <div>Page Content</div>
      </RouteTransitionLayer>
    );

    const layer = screen.getByTestId('route-transition-layer');
    expect(layer).toHaveAttribute('data-transition-style', 'soft-reveal');
    expect(layer).toHaveAttribute('data-transition-speed', 'cinematic');
    expect(layer.className).toContain('algolens-route-soft-reveal');

    act(() => {
      vi.advanceTimersByTime(440);
    });
    expect(layer).toHaveAttribute('data-transitioning', 'false');
    expect(layer.className).not.toContain('algolens-route-soft-reveal');
  });

  it('supports Companion Behaviour Lab previews and Code Victory Test Celebration in Settings', () => {
    saveStoredSettings({ companionEnabled: true, companionType: 'owl' });
    renderWithProviders(<CompanionSettingsSection />);

    expect(screen.getByText(/Companion Behaviour Lab — Testing/i)).toBeInTheDocument();
    expect(screen.getByTestId('companion-lab-state')).toHaveTextContent('State: Idle');

    // Owl supports Curious & Sleeping, does not list Walking
    expect(screen.queryByRole('button', { name: /^Walk$/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Curious$/i }));
    expect(screen.getByTestId('companion-lab-state')).toHaveTextContent('State: Curious');

    // Test Celebration renders demo preview badge
    fireEvent.click(screen.getByRole('button', { name: /Test Celebration/i }));
    const badge = screen.getByTestId('run-success-celebration');
    expect(badge).toHaveTextContent('All tests passed');
    expect(badge).toHaveTextContent('Demo');
  });

  it('renders error_recovery celebration level cleanly', () => {
    render(
      <RunSuccessCelebration
        celebration={{ level: 'error_recovery', detail: 'Error resolved · 14ms' }}
        enabled
      />
    );
    expect(screen.getByTestId('run-success-celebration')).toHaveTextContent('Back on track');
  });
});
