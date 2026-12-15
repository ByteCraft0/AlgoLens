import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { COMPANION_REGISTRY } from '../components/companions/companionRegistry.js';
import { CompanionHost } from '../components/companions/CompanionHost.jsx';
import { CompanionSettingsSection } from '../components/settings/CompanionSettingsSection.jsx';
import {
  SaveStatusIndicator,
  SaveConfirmationToast,
} from '../components/codestudio/SaveStatusIndicator.jsx';
import { RunSuccessCelebration } from '../components/codestudio/RunSuccessCelebration.jsx';
import { StudioBottomPanel } from '../components/codestudio/StudioBottomPanel.jsx';
import {
  createMascotController,
  MASCOT_STATES,
  MASCOT_TIMINGS,
} from '../codestudio/mascot/mascotStateMachine.js';
import { computeFullScreenWebGeometry } from '../codestudio/mascot/WebTransitionOverlay.jsx';
import { saveStoredSettings, resetStoredSettings } from '../services/storageService.js';

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>{ui}</SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P07.12 Option B Companion Experience & Developer Studio Polish', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStoredSettings();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('provides at least 8 companion options including Dog, Cat, Elephant, and Tiger', () => {
    const ids = COMPANION_REGISTRY.map((c) => c.id);
    expect(ids).toEqual(
      expect.arrayContaining(['dog', 'cat', 'elephant', 'tiger', 'owl', 'panda', 'fox', 'rabbit'])
    );
    expect(COMPANION_REGISTRY.length).toBeGreaterThanOrEqual(8);
  });

  it('renders CompanionHost on dashboard when enabled, supports click interaction, and respects placement & enable toggles', () => {
    // Disabled by default for new users
    renderWithProviders(<CompanionHost surface="dashboard" />);
    expect(screen.queryByTestId('companion-host')).toBeNull();

    saveStoredSettings({ companionEnabled: true });
    const { rerender } = renderWithProviders(<CompanionHost surface="dashboard" />);
    const host = screen.getByTestId('companion-host');
    expect(host).toHaveAttribute('data-companion-type', 'cat');

    const btn = screen.getByRole('button', { name: /Miso/i });
    fireEvent.click(btn);
    expect(host.className).toContain('companion-celebrating');

    // Default placement is dashboard-only, so progress surface should not render
    rerender(
      <MemoryRouter>
        <ThemeProvider>
          <SettingsProvider>
            <CompanionHost surface="progress" />
          </SettingsProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
    expect(screen.queryByTestId('companion-host')).toBeNull();

    // Switching placement to learning enables progress surface
    saveStoredSettings({ companionEnabled: true, companionPlacement: 'learning', companionType: 'fox' });
    renderWithProviders(<CompanionHost surface="progress" />);
    expect(screen.getByTestId('companion-host')).toHaveAttribute('data-companion-type', 'fox');
  });

  it('renders CompanionSettingsSection with Testing tag and persists toggles', () => {
    renderWithProviders(<CompanionSettingsSection />);
    expect(screen.getByText(/Testing \/ Experimental/i)).toBeInTheDocument();

    const toggleBtn = screen.getByRole('switch', { name: /Interactive Companion/i });
    expect(toggleBtn).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-checked', 'true');

    const dogBtn = screen.getByRole('button', { name: /Byte.*Dog/i });
    fireEvent.click(dogBtn);
    expect(dogBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-checked', 'false');
  });

  it('renders SaveStatusIndicator states and non-blocking SaveConfirmationToast', () => {
    const { rerender } = render(
      <SaveStatusIndicator state="saved" lastSavedAt={Date.now()} />
    );
    expect(screen.getByTestId('studio-save-chip')).toHaveAttribute('data-save-state', 'saved');
    expect(screen.getByText('Saved')).toBeInTheDocument();

    rerender(<SaveStatusIndicator state="autosaved" lastSavedAt={Date.now()} />);
    expect(screen.getByText('Autosaved')).toBeInTheDocument();

    rerender(<SaveStatusIndicator state="unsaved" />);
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();

    rerender(<SaveStatusIndicator state="error" errorMessage="Quota exceeded" />);
    expect(screen.getByText('Save failed')).toBeInTheDocument();

    const onDismiss = vi.fn();
    render(
      <SaveConfirmationToast
        toast={{ kind: 'success', title: 'Project saved', subtitle: 'Starter · just now' }}
        onDismiss={onDismiss}
      />
    );
    expect(screen.getByTestId('studio-save-toast')).toHaveTextContent('Project saved');
    fireEvent.click(screen.getByRole('button', { name: /Dismiss save notification/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('supports StudioBottomPanel maximize, restore, collapse, and reset layout controls', () => {
    const onToggleMaximize = vi.fn();
    const onResetLayout = vi.fn();
    const onToggleCollapse = vi.fn();
    const onChangeHeight = vi.fn();

    render(
      <StudioBottomPanel
        activeTab="output"
        onSelectTab={vi.fn()}
        collapsed={false}
        onToggleCollapse={onToggleCollapse}
        height={220}
        onChangeHeight={onChangeHeight}
        rawInput=""
        onInputChange={vi.fn()}
        problems={[]}
        events={[]}
        stepIndex={0}
        onStepChange={vi.fn()}
        isPlaying={false}
        onTogglePlay={vi.fn()}
        maximized={false}
        onToggleMaximize={onToggleMaximize}
        onResetLayout={onResetLayout}
      />
    );

    expect(screen.getByTestId('bottom-panel-resizer')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Maximize output/i }));
    expect(onToggleMaximize).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Reset layout/i }));
    expect(onResetLayout).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Collapse Bottom Panel/i }));
    expect(onToggleCollapse).toHaveBeenCalledTimes(1);
  });

  it('differentiates RunSuccessCelebration levels and respects enabled flag', () => {
    const { rerender } = render(
      <RunSuccessCelebration celebration={{ level: 'execution', detail: '12ms' }} enabled />
    );
    expect(screen.getByTestId('run-success-celebration')).toHaveTextContent('Run successful');

    rerender(
      <RunSuccessCelebration celebration={{ level: 'tests_passed', detail: '4/4' }} enabled />
    );
    expect(screen.getByTestId('run-success-celebration')).toHaveTextContent('All tests passed');

    rerender(
      <RunSuccessCelebration celebration={{ level: 'tests_passed' }} enabled={false} />
    );
    expect(screen.queryByTestId('run-success-celebration')).toBeNull();
  });

  it('drives WebByte slow crawl entry and click swing in mascotStateMachine', () => {
    vi.useFakeTimers();
    const states = [];
    const ctrl = createMascotController({
      onStateChange: (s) => states.push(s),
      enabled: true,
      reducedMotion: false,
      entranceEnabled: true,
      intensity: 'standard',
    });

    ctrl.startEntrance();
    expect(ctrl.getState()).toBe(MASCOT_STATES.DESCENDING);

    act(() => {
      vi.advanceTimersByTime(MASCOT_TIMINGS.DESCENDING_MS);
    });
    expect(ctrl.getState()).toBe(MASCOT_STATES.SETTLING);

    act(() => {
      vi.advanceTimersByTime(MASCOT_TIMINGS.SETTLING_MS + MASCOT_TIMINGS.WINKING_MS);
    });
    expect(ctrl.getState()).toBe(MASCOT_STATES.HANGING_IDLE);

    ctrl.triggerClickSwing();
    expect(ctrl.getState()).toBe(MASCOT_STATES.CLICK_SWING);

    act(() => {
      vi.advanceTimersByTime(MASCOT_TIMINGS.CLICK_SWING_MS);
    });
    expect(ctrl.getState()).toBe(MASCOT_STATES.HANGING_IDLE);
    ctrl.dispose();
  });

  it('computes full-viewport web geometry covering all 4 corners', () => {
    const geom = computeFullScreenWebGeometry({ x: 1200, y: 112 }, 1440, 900);
    expect(geom.radials).toHaveLength(16);
    expect(geom.rings).toHaveLength(6);
    expect(geom.maxR).toBeGreaterThanOrEqual(Math.hypot(720, 486));
  });
});
