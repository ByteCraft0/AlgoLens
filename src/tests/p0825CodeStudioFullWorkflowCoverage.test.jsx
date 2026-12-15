import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { CodeStudioPage } from '../pages/CodeStudioPage.jsx';
import { setActiveAccountScope } from '../services/storageService.js';
import { clearAllProjects } from '../codestudio/projectStorage.js';
import { clearAllCodeDrafts } from '../codestudio/draftStorage.js';
import { clearAllVersionHistory } from '../codestudio/versionHistory.js';

function renderStudio() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>
          <CodeStudioPage />
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P08.25 CodeStudioPage Full Interactive Workflow Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope('p0825-studio-user');
    clearAllProjects();
    clearAllCodeDrafts();
    clearAllVersionHistory();
  });

  afterEach(() => {
    cleanup();
    setActiveAccountScope(null);
    vi.restoreAllMocks();
  });

  it('drives editor fallback, save, format, snippets, split view, intelligence, settings, run, trace, and zen mode', async () => {
    renderStudio();

    await waitFor(() => {
      expect(screen.getByTitle('Run Program (Ctrl+Enter)')).toBeInTheDocument();
    });

    // Edit source in fallback editor if rendered
    const editor = screen.queryByLabelText('Code Editor Fallback');
    if (editor) {
      fireEvent.change(editor, { target: { value: 'const x = 2;\nconsole.log(x * 3);' } });
    }

    // Save, Format, Run, and Run & Trace
    fireEvent.click(screen.getByTitle('Save Project (Ctrl+S)'));
    fireEvent.click(screen.getByTitle('Format Document (Alt+Shift+F)'));
    await act(async () => { fireEvent.click(screen.getByTitle('Run Program (Ctrl+Enter)')); });
    const traceBtn = screen.queryByTitle('Run & Trace Step-by-Step (Alt+Shift+Enter)');
    if (traceBtn) await act(async () => { fireEvent.click(traceBtn); });

    // Split editor open + close
    const splitBtn = screen.queryByTitle('Toggle Split Editor');
    if (splitBtn) {
      fireEvent.click(splitBtn);
      const closeSplit = screen.queryByLabelText('Close Split Pane');
      if (closeSplit) fireEvent.click(closeSplit);
    }

    // Snippets menu
    const snippetBtn = screen.queryByTitle('Insert Educational Snippet');
    if (snippetBtn) fireEvent.click(snippetBtn);

    // Version History modal
    fireEvent.click(screen.getByTitle('Local Version History'));
    const saveCheckpoint = screen.queryByRole('button', { name: /Save Snapshot|Create Snapshot|Save Checkpoint/i });
    if (saveCheckpoint) fireEvent.click(saveCheckpoint);

    // Intelligence Center
    fireEvent.click(screen.getByTitle('Algorithm Intelligence Center'));

    // Studio Settings popover
    const settingsBtn = screen.queryByLabelText('Studio Settings');
    if (settingsBtn) {
      fireEvent.click(settingsBtn);
      const mascotToggle = screen.queryByLabelText('Mascot Animations');
      if (mascotToggle) fireEvent.click(mascotToggle);
    }

    // Explorer & Inspector collapse/expand + Zen Mode
    fireEvent.click(screen.getByLabelText('Collapse Explorer'));
    fireEvent.click(screen.getByLabelText('Expand Explorer'));
    const inspectorBtn = screen.queryByLabelText(/Debug Inspector/i);
    if (inspectorBtn) fireEvent.click(inspectorBtn);

    fireEvent.click(screen.getByLabelText('Enter Focus Mode'));
    fireEvent.click(screen.getByLabelText('Exit Focus Mode'));

    // Runtime Manager
    await act(async () => { fireEvent.click(screen.getByLabelText('Open Runtime Manager')); });

    // Keyboard shortcuts Ctrl+S, Ctrl+Enter
    fireEvent.keyDown(window, { key: 's', ctrlKey: true });
    await act(async () => { fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true }); });
  });
});
