import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { Sidebar } from '../components/layout/Sidebar.jsx';
import { CodeStudioPage } from '../pages/CodeStudioPage.jsx';
import { WebByteMascot } from '../codestudio/mascot/WebByteMascot.jsx';
import { WebTransitionOverlay } from '../codestudio/mascot/WebTransitionOverlay.jsx';
import { MASCOT_STATES } from '../codestudio/mascot/mascotStateMachine.js';
import { registerStudioMonacoThemes } from '../codestudio/languageSupport.js';
import { saveSidebarCollapsed, getSidebarCollapsed, setActiveAccountScope } from '../services/storageService.js';
import { getStudioPrefs, clearAllProjects } from '../codestudio/projectStorage.js';

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>{ui}</SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P07.2 Developer Studio Refinement & WebByte Artwork', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveAccountScope('p072-user');
    clearAllProjects();
  });

  it('auto-collapses Sidebar when forceCollapsed is true without mutating persisted preference', () => {
    saveSidebarCollapsed(false);
    const { rerender } = renderWithProviders(<Sidebar isOpen={false} onClose={() => {}} forceCollapsed={true} />);
    const aside = screen.getByLabelText('Primary Navigation');
    expect(aside).toHaveAttribute('data-collapsed', 'true');
    expect(getSidebarCollapsed()).toBe(false);

    rerender(
      <MemoryRouter>
        <ThemeProvider>
          <SettingsProvider>
            <Sidebar isOpen={false} onClose={() => {}} forceCollapsed={false} />
          </SettingsProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
    expect(screen.getByLabelText('Primary Navigation')).toHaveAttribute('data-collapsed', 'false');
  });

  it('supports Zen / Focus Mode toggle, Escape exit, and panel resizing persistence', () => {
    const zenEvents = [];
    const onZen = (e) => zenEvents.push(e.detail.zenMode);
    window.addEventListener('algolens:studio-zen', onZen);

    renderWithProviders(<CodeStudioPage />);

    // Explorer open by default on desktop, Inspector collapsed by default
    expect(screen.getByTestId('studio-explorer-pane')).toBeInTheDocument();
    expect(screen.queryByTestId('studio-inspector-pane')).not.toBeInTheDocument();

    // Enter Focus Mode -> hides explorer and dispatches zenMode: true
    fireEvent.click(screen.getByRole('button', { name: /Enter Focus Mode/i }));
    expect(screen.queryByTestId('studio-explorer-pane')).not.toBeInTheDocument();
    expect(zenEvents[zenEvents.length - 1]).toBe(true);

    // Escape exits Focus Mode and restores explorer
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByTestId('studio-explorer-pane')).toBeInTheDocument();
    expect(zenEvents[zenEvents.length - 1]).toBe(false);

    // Resize bottom panel and verify persisted preference
    const initialBottomH = getStudioPrefs().bottomHeight;
    fireEvent.click(screen.getByRole('button', { name: /Increase Panel Height/i }));
    expect(getStudioPrefs().bottomHeight).toBe(initialBottomH + 40);

    // Space key does not trigger any studio shortcut or prevent typing
    const spaceEvent = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
    window.dispatchEvent(spaceEvent);
    expect(spaceEvent.defaultPrevented).toBe(false);

    window.removeEventListener('algolens:studio-zen', onZen);
  });

  it('registers custom AlgoLens dark (#0D1117) and light Monaco themes', () => {
    const defined = {};
    const mockMonaco = {
      editor: {
        defineTheme: (name, config) => {
          defined[name] = config;
        },
      },
    };
    registerStudioMonacoThemes(mockMonaco);
    expect(defined['algolens-dark'].colors['editor.background']).toBe('#0D1117');
    expect(defined['algolens-dark'].colors['editorGutter.background']).toBe('#0D1117');
    expect(defined['algolens-dark'].colors['editor.lineHighlightBackground']).toBe('#161B22');
    expect(defined['algolens-light'].colors['editor.background']).toBe('#FFFFFF');
  });

  it('renders replacement 400x475 WebByte artwork with independent eye wink and wrist-origin web overlay', async () => {
    render(<WebByteMascot state={MASCOT_STATES.WINKING} />);
    const mascot = screen.getByTestId('webbyte-mascot');
    expect(mascot).toHaveAttribute('aria-hidden', 'true');
    const svg = mascot.querySelector('svg');
    expect(svg.getAttribute('viewBox')).toBe('0 0 400 475');

    const leftEye = screen.getByTestId('webbyte-left-eye');
    const rightEye = screen.getByTestId('webbyte-right-eye');
    expect(rightEye).toHaveAttribute('data-winking', 'true');
    expect(leftEye).not.toHaveAttribute('data-winking');

    render(<WebTransitionOverlay state={MASCOT_STATES.WEB_EXPANDING} origin={{ x: 1120, y: 140 }} />);
    const overlay = screen.getByTestId('webbyte-web-overlay');
    expect(overlay).toHaveAttribute('data-origin-x', '1120');
    expect(overlay).toHaveAttribute('data-origin-y', '140');
    expect(screen.getByTestId('webbyte-primary-stream')).toBeInTheDocument();
  });

  it('cleans up Focus Mode and worker client on route unmount', async () => {
    const zenEvents = [];
    const onZen = (e) => zenEvents.push(e.detail.zenMode);
    window.addEventListener('algolens:studio-zen', onZen);

    const { unmount } = renderWithProviders(<CodeStudioPage />);
    fireEvent.click(screen.getByRole('button', { name: /Enter Focus Mode/i }));
    unmount();

    await waitFor(() => {
      expect(zenEvents[zenEvents.length - 1]).toBe(false);
    });
    window.removeEventListener('algolens:studio-zen', onZen);
  });
});
