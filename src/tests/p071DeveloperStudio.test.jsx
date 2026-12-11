import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { CodeStudioPage } from '../pages/CodeStudioPage.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { setActiveAccountScope } from '../services/storageService.js';
import { saveCodeDraft, clearAllCodeDrafts } from '../codestudio/draftStorage.js';
import {
  listProjects,
  createProject,
  renameProject,
  deleteProject,
  createFileInProject,
  renameFileInProject,
  duplicateFileInProject,
  deleteFileInProject,
  exportProjectBundle,
  importProjectBundle,
  clearAllProjects,
  PROJECT_LIMITS,
} from '../codestudio/projectStorage.js';
import {
  getCurriculumCatalog,
  loadCurriculumImplementationForStudio,
  evaluateTestSuite,
  EXAMPLE_TEST_SUITES,
} from '../codestudio/curriculumIntegration.js';
import { analyzeSourceDiagnostics } from '../codestudio/languageSupport.js';
import {
  createMascotController,
  MASCOT_STATES,
  MASCOT_TIMINGS,
} from '../codestudio/mascot/mascotStateMachine.js';
import { WebByteMascot } from '../codestudio/mascot/WebByteMascot.jsx';
import { WebTransitionOverlay } from '../codestudio/mascot/WebTransitionOverlay.jsx';
import { CODE_STUDIO_EXAMPLES } from '../codestudio/examples.js';
import { createCodeStudioWorkerClient } from '../codestudio/codeStudioWorkerClient.js';

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>{ui}</SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P07.1 Developer Studio & WebByte Mascot', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveAccountScope('p071-user-a');
    clearAllCodeDrafts();
    clearAllProjects();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('migrates legacy v1 drafts safely into account-scoped multi-file projects', () => {
    saveCodeDraft({ title: 'Legacy Binary Search', source: 'let x = 42;', rawInput: '[1,2,3]' });
    const projects = listProjects();
    expect(projects.some((p) => p.name.includes('Legacy Binary Search') && p.migratedFromDraft)).toBe(true);

    // Account isolation
    setActiveAccountScope('p071-user-b');
    const userBProjects = listProjects();
    expect(userBProjects.some((p) => p.name.includes('Legacy Binary Search'))).toBe(false);
  });

  it('supports project & file CRUD, bounded storage, and JSON export/import', () => {
    const { project } = createProject({ name: 'Graph Lab' });
    expect(project.name).toBe('Graph Lab');

    let updated = createFileInProject(project, { name: 'bfs.js', content: 'console.log(1);' }).project;
    expect(updated.files.length).toBe(2);

    const dupRes = duplicateFileInProject(updated, updated.files[1].id);
    updated = dupRes.project;
    expect(updated.files.length).toBe(3);

    updated = renameFileInProject(updated, updated.files[2].id, 'bfs_v2.py');
    expect(updated.files[2].language).toBe('python');

    updated = deleteFileInProject(updated, updated.files[2].id);
    expect(updated.files.length).toBe(2);

    const bundle = exportProjectBundle(updated);
    const { project: imported } = importProjectBundle(bundle);
    expect(imported.files.length).toBe(2);

    const renamed = renameProject(imported.id, 'Graph Lab Renamed');
    expect(renamed.some((p) => p.name === 'Graph Lab Renamed')).toBe(true);

    const afterDelete = deleteProject(imported.id);
    expect(afterDelete.some((p) => p.id === imported.id)).toBe(false);
    expect(PROJECT_LIMITS.MAX_PROJECTS).toBe(15);
  });

  it('loads any of the 184 curriculum algorithms as a personal copy without mutating canonical source', async () => {
    const catalog = getCurriculumCatalog();
    expect(catalog.length).toBe(184);

    const copy = await loadCurriculumImplementationForStudio('bubble-sort', 'python');
    expect(copy.language).toBe('python');
    expect(copy.reference.algorithmId).toBe('bubble-sort');
    expect(copy.reference.originalSource.length).toBeGreaterThan(20);
  });

  it('computes real AST diagnostics and evaluates Submit test suites', async () => {
    const errs = analyzeSourceDiagnostics('let a = ;', 'js-subset');
    expect(errs.length).toBeGreaterThan(0);
    expect(analyzeSourceDiagnostics('int main() { return 0; }', 'c')).toEqual([]);

    const client = createCodeStudioWorkerClient({ workerFactory: () => null });
    const ex = CODE_STUDIO_EXAMPLES[0];
    const report = await evaluateTestSuite(client, ex.source, EXAMPLE_TEST_SUITES[ex.id]);
    expect(report.supported).toBe(true);
    expect(report.allPassed).toBe(true);
    expect(report.passedCount).toBe(3);
    client.dispose();
  });

  it('drives WebByte entrance, single-eye wink, web-shooting, fast/slow execution, error, cancellation, and cleanup', () => {
    vi.useFakeTimers();
    const states = [];
    const ctrl = createMascotController({
      onStateChange: (s) => states.push(s),
      reducedMotion: false,
      enabled: true,
    });

    ctrl.startEntrance();
    expect(ctrl.getState()).toBe(MASCOT_STATES.DESCENDING);

    act(() => vi.advanceTimersByTime(MASCOT_TIMINGS.DESCENDING_MS));
    expect(ctrl.getState()).toBe(MASCOT_STATES.SETTLING);

    act(() => vi.advanceTimersByTime(MASCOT_TIMINGS.SETTLING_MS));
    expect(ctrl.getState()).toBe(MASCOT_STATES.WINKING);

    act(() => vi.advanceTimersByTime(MASCOT_TIMINGS.WINKING_MS));
    expect(ctrl.getState()).toBe(MASCOT_STATES.HANGING_IDLE);

    // Slow execution -> AwaitingResult -> RevealingResult -> ReturningToIdle -> HangingIdle
    ctrl.startExecution('run-1');
    expect(ctrl.getState()).toBe(MASCOT_STATES.PREPARING_SHOT);

    act(() => vi.advanceTimersByTime(MASCOT_TIMINGS.PREPARING_SHOT_MS));
    expect(ctrl.getState()).toBe(MASCOT_STATES.SHOOTING);

    act(() => vi.advanceTimersByTime(MASCOT_TIMINGS.SHOOTING_MS));
    expect(ctrl.getState()).toBe(MASCOT_STATES.WEB_EXPANDING);

    act(() => vi.advanceTimersByTime(MASCOT_TIMINGS.WEB_EXPANDING_MS));
    expect(ctrl.getState()).toBe(MASCOT_STATES.AWAITING_RESULT);

    ctrl.completeExecution('run-1', { ok: true });
    expect(ctrl.getState()).toBe(MASCOT_STATES.REVEALING_RESULT);

    act(() => vi.advanceTimersByTime(MASCOT_TIMINGS.REVEALING_RESULT_MS + MASCOT_TIMINGS.RETURNING_TO_IDLE_MS));
    expect(ctrl.getState()).toBe(MASCOT_STATES.HANGING_IDLE);

    // Error transition
    ctrl.startExecution('run-2');
    act(() =>
      vi.advanceTimersByTime(
        MASCOT_TIMINGS.PREPARING_SHOT_MS + MASCOT_TIMINGS.SHOOTING_MS + MASCOT_TIMINGS.WEB_EXPANDING_MS
      )
    );
    ctrl.completeExecution('run-2', { ok: false });
    expect(ctrl.getState()).toBe(MASCOT_STATES.ERROR);

    // Cancellation
    ctrl.startExecution('run-3');
    ctrl.cancelExecution('run-3');
    expect(ctrl.getState()).toBe(MASCOT_STATES.CANCELLED);

    // Dispose stops further callbacks
    ctrl.dispose();
    act(() => vi.advanceTimersByTime(1000));
    expect(ctrl.getState()).toBe(MASCOT_STATES.CANCELLED);
  });

  it('respects reducedMotion and disabled mascot animations', () => {
    const ctrlReduced = createMascotController({ reducedMotion: true, enabled: true });
    ctrlReduced.startEntrance();
    expect(ctrlReduced.getState()).toBe(MASCOT_STATES.HANGING_IDLE);
    ctrlReduced.dispose();

    const ctrlDisabled = createMascotController({ reducedMotion: false, enabled: false });
    ctrlDisabled.startEntrance();
    expect(ctrlDisabled.getState()).toBe(MASCOT_STATES.HIDDEN);
    ctrlDisabled.startExecution('r1');
    expect(ctrlDisabled.getState()).toBe(MASCOT_STATES.HIDDEN);
    ctrlDisabled.dispose();
  });

  it('renders WebByte inverted pose with single-eye wink and non-blocking web overlay', () => {
    render(<WebByteMascot state={MASCOT_STATES.WINKING} />);
    const rightEye = screen.getByTestId('webbyte-right-eye');
    expect(rightEye).toHaveAttribute('data-winking', 'true');

    render(<WebTransitionOverlay state={MASCOT_STATES.WEB_EXPANDING} />);
    const overlay = screen.getByTestId('webbyte-web-overlay');
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(overlay.className).toContain('pointer-events-none');
  });

  it('renders CodeStudioPage with Submit test evaluation and SourceCodePanel Open in Developer Studio link', async () => {
    renderWithProviders(<CodeStudioPage />);
    fireEvent.click(screen.getByRole('button', { name: /Submit/i }));
    await waitFor(() => {
      expect(screen.getByText(/Passed 3 \/ 3 test cases/i)).toBeInTheDocument();
    });

    renderWithProviders(<SourceCodePanel algorithmId="bubble-sort" codeMap={{ javascript: 'function f(){}' }} />);
    const link = screen.getByRole('link', { name: /Open in Developer Studio/i });
    expect(link.getAttribute('href')).toContain('/code-studio?algorithm=bubble-sort');
  });
});
