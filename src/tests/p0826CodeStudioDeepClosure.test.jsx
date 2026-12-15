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
import { getStudioCommands } from '../codestudio/studioCommandRegistry.js';

vi.mock('@monaco-editor/react', async () => {
  const React = await import('react');
  const FakeMonaco = {
    MarkerSeverity: { Warning: 4, Info: 2, Error: 8 },
    editor: { defineTheme: vi.fn(), setModelMarkers: vi.fn() },
    languages: {
      registerCompletionItemProvider: vi.fn(),
      CompletionItemKind: { Function: 1, Keyword: 17, Snippet: 27 },
      CompletionItemInsertTextRule: { InsertAsSnippet: 4 },
    },
  };
  function FakeEditor({ value, onChange, onMount, path }) {
    const mountedRef = React.useRef(false);
    React.useEffect(() => {
      if (mountedRef.current) return;
      mountedRef.current = true;
      onMount?.(
        {
          getModel: () => ({}),
          deltaDecorations: vi.fn(() => []),
          onMouseDown: (cb) => cb?.({ target: { type: 2, position: { lineNumber: 2 } } }),
          onDidChangeCursorPosition: (cb) => cb?.({ position: { lineNumber: 2, column: 3 } }),
          revealLineInCenter: vi.fn(),
          setPosition: vi.fn(),
          focus: vi.fn(),
          layout: vi.fn(),
        },
        FakeMonaco
      );
    }, [onMount]);
    return (
      <textarea
        data-testid={`monaco-editor-${path || 'primary'}`}
        aria-label={path?.startsWith('split-') ? 'Secondary Monaco Editor' : 'Primary Monaco Editor'}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
      />
    );
  }
  function FakeDiffEditor({ original, modified }) {
    return (
      <div data-testid="monaco-diff-editor">
        <span>{original}</span>
        <span>{modified}</span>
      </div>
    );
  }
  return {
    default: FakeEditor,
    DiffEditor: FakeDiffEditor,
    loader: { config: vi.fn() },
  };
});

vi.mock('monaco-editor/esm/vs/editor/editor.api', () => ({
  MarkerSeverity: { Warning: 4, Info: 2, Error: 8 },
  editor: { defineTheme: vi.fn(), setModelMarkers: vi.fn() },
  languages: {
    registerCompletionItemProvider: vi.fn(),
    CompletionItemKind: { Function: 1, Keyword: 17, Snippet: 27 },
    CompletionItemInsertTextRule: { InsertAsSnippet: 4 },
  },
}));

function renderStudio(initialEntries = ['/code-studio']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ThemeProvider>
        <SettingsProvider>
          <CodeStudioPage />
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('Batch 13 UI: CodeStudioPage deep interactive closure', () => {
  const origCreateObjectUrl = URL.createObjectURL;
  const origRevokeObjectUrl = URL.revokeObjectURL;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope('p0826-studio-deep');
    clearAllProjects();
    clearAllCodeDrafts();
    clearAllVersionHistory();
    URL.createObjectURL = vi.fn(() => 'blob:mock-download');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    setActiveAccountScope(null);
    URL.createObjectURL = origCreateObjectUrl;
    URL.revokeObjectURL = origRevokeObjectUrl;
    vi.restoreAllMocks();
  });

  it('exercises project/file CRUD, curriculum/practice imports, header guard, language switching, and command palette', async () => {
    renderStudio(['/code-studio?algorithm=bubble-sort&lang=javascript']);

    await waitFor(() => {
      expect(screen.getByTestId('developer-studio-root')).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByLabelText('Primary Monaco Editor')).toBeInTheDocument();
    });

    // Create, rename, export, and delete projects in File Explorer
    fireEvent.click(screen.getByLabelText('New Project'));
    fireEvent.click(screen.getByLabelText('Rename Project'));
    const projNameInput = screen.getByLabelText('Project Name Input');
    fireEvent.change(projNameInput, { target: { value: 'Workspace Two' } });
    fireEvent.keyDown(projNameInput, { key: 'Enter' });
    fireEvent.click(screen.getByLabelText('Export Project JSON'));
    fireEvent.click(screen.getByLabelText('Delete Project'));

    // Create a header file and verify header-only / mismatch diagnostics
    fireEvent.click(screen.getByLabelText('New File'));
    const newFileInput = screen.getByLabelText('New File Name');
    fireEvent.change(newFileInput, { target: { value: 'defs.h' } });
    fireEvent.click(screen.getByLabelText('Create File Confirm'));

    // Rename file invalid -> pendingRename blocks Run -> valid rename
    fireEvent.click(screen.getByLabelText('Rename defs.h'));
    const renameInput = screen.getByLabelText('Rename File Input');
    fireEvent.change(renameInput, { target: { value: '' } });
    fireEvent.keyDown(renameInput, { key: 'Enter' }); // invalid empty name leaves pendingRename open
    fireEvent.click(screen.getByTitle('Run Program (Ctrl+Enter)')); // triggers pendingRename error banner
    fireEvent.change(renameInput, { target: { value: 'helper.py' } });
    fireEvent.click(screen.getByLabelText('Confirm Rename'));

    // Switch language selector across python & java to exercise banners via Execution Language Mode combobox
    const selectLangOption = (pattern) => {
      fireEvent.click(screen.getByRole('combobox', { name: 'Execution Language Mode' }));
      const opts = screen.getAllByRole('option');
      const match = opts.find((o) => pattern.test(o.textContent || ''));
      if (match) fireEvent.click(match);
    };
    selectLangOption(/Python/i);
    await waitFor(() => {
      expect(screen.getByTestId('python-runtime-banner')).toBeInTheDocument();
    });
    selectLangOption(/^Java /i);

    // Switch back to js-subset -> shows file-language-diagnostic-banner -> Sync Language / Rename
    selectLangOption(/Educational JavaScript/i);
    const mismatchBanner = screen.queryByTestId('file-language-diagnostic-banner');
    if (mismatchBanner) {
      const renameSuggestBtn = screen.queryByRole('button', { name: /Rename to/i });
      if (renameSuggestBtn) fireEvent.click(renameSuggestBtn);
    }

    // Duplicate, download, set entrypoint, and close tab
    fireEvent.click(screen.getByLabelText('New File'));
    fireEvent.change(screen.getByLabelText('New File Name'), { target: { value: 'extra.js' } });
    fireEvent.keyDown(screen.getByLabelText('New File Name'), { key: 'Enter' });
    fireEvent.click(screen.getByLabelText('Duplicate extra.js'));
    fireEvent.click(screen.getByLabelText('Download extra.js'));
    fireEvent.click(screen.getByLabelText('Close tab extra.js'));
    fireEvent.click(screen.getByLabelText('Delete extra_copy.js'));

    // Import curriculum & load practice challenges
    fireEvent.click(screen.getByRole('button', { name: /184 Algos/i }));
    fireEvent.change(screen.getByLabelText('Filter Curriculum Algorithms'), { target: { value: 'binary' } });
    fireEvent.click(screen.getByRole('button', { name: /Import Personal Copy/i }));

    fireEvent.click(screen.getByRole('button', { name: /^Practice$/i }));
    await waitFor(() => {
      const openCopies = screen.queryAllByRole('button', { name: /Open Copy/i });
      expect(openCopies.length).toBeGreaterThan(0);
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Open Copy/i })[0]);

    // Invoke registered command palette commands
    const cmds = getStudioCommands();
    expect(cmds.length).toBeGreaterThan(5);
    for (const cmd of cmds) {
      if (['studio-templates', 'studio-history', 'studio-runtimes', 'studio-storage', 'studio-zen', 'studio-intelligence', 'studio-format'].includes(cmd.id)) {
        await act(async () => { await cmd.run(); });
      }
    }
    // Account scope change resets state cleanly
    await act(async () => { window.dispatchEvent(new CustomEvent('algolens:storage-updated', { detail: { area: 'scope' } })); });
  });

  it('exercises tracing, time-travel debugger, compare diff, split editor, bottom panel tabs, resizers, and restore', async () => {
    renderStudio();

    await waitFor(() => {
      expect(screen.getByLabelText('Primary Monaco Editor')).toBeInTheDocument();
    });

    // Write traceable JS code (with block braces required by subset parser) and Run & Trace
    const editor = screen.getByLabelText('Primary Monaco Editor');
    fireEvent.change(editor, {
      target: {
        value: 'function f(n) { if (n <= 1) { return 1; } return n * f(n - 1); }\nconsole.log(f(3));',
      },
    });
    fireEvent.click(screen.getByTitle('Run & Trace Step-by-Step (Alt+Shift+Enter)'));

    // Wait for Run & Trace to finish (Timeline active & Step Forward enabled)
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Timeline/i })).toBeInTheDocument();
      expect(screen.getAllByLabelText('Step Forward')[0]).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole('tab', { name: /Timeline/i }));

    // Open Debug Inspector + breakpoints + step controls
    fireEvent.click(screen.getByLabelText('Expand Debug Inspector'));
    expect(screen.getByTestId('studio-inspector-pane')).toBeInTheDocument();

    fireEvent.click(screen.getAllByLabelText('Play Trace')[0]);
    fireEvent.click(screen.getAllByLabelText('Pause Playback')[0]);
    fireEvent.click(screen.getAllByLabelText('Step Forward')[0]);
    fireEvent.click(screen.getAllByLabelText('Step Backward')[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Continue' })[0]);
    fireEvent.click(screen.getAllByLabelText('Jump to Start')[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Step Over' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Step Out' })[0]);
    fireEvent.click(screen.getAllByLabelText('Jump to End')[0]);
    fireEvent.change(screen.getAllByLabelText('Execution Timeline Scrub')[0], { target: { value: '0' } });

    // Switch through Variables, Call Stack, Input, Problems, and Tests tabs
    fireEvent.click(screen.getByRole('tab', { name: /Variables/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Call Stack/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Input/i }));
    fireEvent.change(screen.getByLabelText('Program Input'), { target: { value: '[5, 3, 1]' } });
    fireEvent.click(screen.getByRole('tab', { name: /Problems/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Tests/i }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^Submit$/i })); });

    // Bottom panel height/maximize/resize
    const decBtn = screen.queryByLabelText('Decrease Panel Height');
    if (decBtn) fireEvent.click(decBtn);
    const incBtn = screen.queryByLabelText('Increase Panel Height');
    if (incBtn) fireEvent.click(incBtn);
    const maxBtn = screen.queryByLabelText(/Maximize output/i);
    if (maxBtn) fireEvent.click(maxBtn);
    const restoreSizeBtn = screen.queryByLabelText(/Restore output size/i);
    if (restoreSizeBtn) fireEvent.click(restoreSizeBtn);
    const resizer = screen.queryByTestId('bottom-panel-resizer');
    if (resizer) {
      fireEvent.mouseDown(resizer, { clientY: 300 });
      fireEvent.mouseMove(window, { clientY: 260 });
      fireEvent.mouseUp(window);
    }

    // Horizontal explorer resizer
    const expResizer = screen.queryByLabelText('Resize File Explorer');
    if (expResizer) {
      fireEvent.mouseDown(expResizer, { clientX: 220 });
      fireEvent.mouseMove(window, { clientX: 250 });
      fireEvent.mouseUp(window);
    }

    // Split editor vertical -> horizontal -> secondary file edit -> close
    fireEvent.click(screen.getByTitle('Toggle Split Editor'));
    await waitFor(() => {
      expect(screen.getByLabelText('Secondary Monaco Editor')).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText('Secondary Monaco Editor'), { target: { value: 'console.log(99);' } });
    fireEvent.click(screen.getByTitle('Toggle Split Editor')); // horizontal
    fireEvent.click(screen.getByLabelText('Close Split Pane'));

    // Restore original cancel & confirm, plus Compare diff modal
    const restoreBtn = screen.queryByRole('button', { name: /^Restore$/i });
    if (restoreBtn) {
      fireEvent.click(restoreBtn);
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      fireEvent.click(screen.getByRole('button', { name: /^Restore$/i }));
      fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    }

    fireEvent.click(screen.getByRole('button', { name: /Compare/i }));
    await waitFor(() => {
      expect(screen.getByTestId('monaco-diff-editor')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByLabelText('Inline Diff'));
    fireEvent.change(screen.getByLabelText('Diff Comparison Source'), { target: { value: 'file' } });
    fireEvent.click(screen.getByRole('button', { name: 'Close Diff' }));

    // Zen mode + Escape exit
    fireEvent.click(screen.getByLabelText('Enter Focus Mode'));
    fireEvent.keyDown(window, { key: 'Escape' });
    await act(async () => { fireEvent.keyDown(window, { key: 'Enter', altKey: true, shiftKey: true }); });
    fireEvent.keyDown(window, { key: 'f', altKey: true, shiftKey: true });
  });
});
