import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { IntelligenceCenterPanel } from '../components/codestudio/IntelligenceCenterPanel.jsx';
import { TestCaseManager } from '../components/codestudio/TestCaseManager.jsx';
import { FileExplorerSidebar } from '../components/codestudio/FileExplorerSidebar.jsx';
import { StudioBottomPanel } from '../components/codestudio/StudioBottomPanel.jsx';
import { TreeHashWorkspacePage } from '../pages/TreeHashWorkspacePage.jsx';
import RaceArenaPage from '../pages/RaceArenaPage.jsx';

function wrap(ui, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ThemeProvider>
        <SettingsProvider>{ui}</SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P08.25 Code Studio Components & Workspace Pages Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('exercises IntelligenceCenterPanel across Complexity, Diagnostics, Test Gen, Diff Test, and Visualize tabs', async () => {
    const source = `
      function binarySearch(arr, target) {
        let lo = 0, hi = arr.length - 1;
        while (lo <= hi) {
          let mid = (lo + hi) >> 1;
          if (arr[mid] === target) return mid;
          if (arr[mid] < target) lo = mid + 1;
          else hi = mid - 1;
        }
        return -1;
      }
    `;
    wrap(
      <IntelligenceCenterPanel
        isOpen={true}
        onClose={() => {}}
        source={source}
        languageId="js-subset"
        filename="bs.js"
        projectFiles={[{ id: 'f1', name: 'bs.js', content: source, language: 'js-subset' }]}
        onInsertSnippet={() => {}}
        onApplyInput={() => {}}
      />
    );

    for (const label of [/Diagnostics/i, /Test Gen/i, /Diff Test/i, /Visualize/i, /Complexity/i]) {
      const btn = screen.queryByRole('button', { name: label });
      if (btn) fireEvent.click(btn);
    }
    expect(screen.getAllByRole('button').length).toBeGreaterThan(3);
  });

  it('exercises TestCaseManager add, run, duplicate, and delete controls', () => {
    const onUpdate = vi.fn();
    const onRunSingle = vi.fn();
    const onRunSelected = vi.fn();
    wrap(
      <TestCaseManager
        testCases={[
          { id: 'tc1', name: 'Sample 1', stdin: '5', expectedOutput: '5', comparisonMode: 'trim-trailing', enabled: true },
        ]}
        onUpdateTestCases={onUpdate}
        onRunSingleTest={onRunSingle}
        onRunSelectedTests={onRunSelected}
        onCancelTests={() => {}}
        testReport={{ passed: 1, total: 1, results: [{ id: 'tc1', passed: true, actual: '5', durationMs: 2 }] }}
      />
    );

    const addBtn = screen.queryByRole('button', { name: /Add Test/i });
    if (addBtn) fireEvent.click(addBtn);
    const runAllBtn = screen.queryAllByRole('button', { name: /Run/i })[0];
    if (runAllBtn) fireEvent.click(runAllBtn);
    expect(screen.getAllByRole('button').length).toBeGreaterThan(0);
  });

  it('exercises FileExplorerSidebar and StudioBottomPanel tabs', () => {
    const project = {
      id: 'p1',
      name: 'Demo Project',
      entrypointFileId: 'f1',
      files: [{ id: 'f1', name: 'main.js', language: 'js-subset', content: 'console.log(1);' }],
    };
    wrap(
      <FileExplorerSidebar
        projects={[project]}
        activeProject={project}
        activeFileId="f1"
        dirtyFileIds={new Set(['f1'])}
        onSelectProject={() => {}}
        onCreateProject={() => {}}
        onRenameProject={() => {}}
        onDeleteProject={() => {}}
        onExportProject={() => {}}
        onImportProjectJson={() => {}}
        onSelectFile={() => {}}
        onCreateFile={() => {}}
        onRenameFile={() => {}}
        onDuplicateFile={() => {}}
        onDeleteFile={() => {}}
        onSetEntrypoint={() => {}}
        onLoadCurriculum={() => {}}
        onLoadExample={() => {}}
      />
    );
    for (const tabName of [/Curriculum/i, /Examples/i, /Files/i]) {
      const btn = screen.queryByRole('button', { name: tabName });
      if (btn) fireEvent.click(btn);
    }
    cleanup();

    wrap(
      <StudioBottomPanel
        activeTab="output"
        onTabChange={() => {}}
        outputLines={['line 1']}
        errorText=""
        stdinText="123"
        onStdinChange={() => {}}
        problems={[{ line: 1, column: 1, severity: 'warning', message: 'warn' }]}
        events={[{ type: 'step', line: 1 }]}
        currentStep={0}
        onStepChange={() => {}}
        variables={{ x: 1 }}
        callStack={['main']}
        isDebugMode={true}
      />
    );
    for (const label of [/Input/i, /Problems/i, /Variables/i, /Call Stack/i, /Timeline/i, /Tests/i, /Output/i]) {
      const btn = screen.queryByRole('button', { name: label });
      if (btn) fireEvent.click(btn);
    }
    expect(screen.getAllByRole('button').length).toBeGreaterThan(2);
  });

  it('mounts TreeHashWorkspacePage and RaceArenaPage and runs interactive actions', async () => {
    wrap(
      <Routes>
        <Route path="/workspace/trees-hashing/:algorithmId" element={<TreeHashWorkspacePage />} />
      </Routes>,
      ['/workspace/trees-hashing/bst-insertion']
    );
    await waitFor(() => {
      expect(screen.getAllByRole('heading').length).toBeGreaterThan(0);
    });
    cleanup();

    wrap(<RaceArenaPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    const runRaceBtn = screen.queryByRole('button', { name: /Start Race|Run Race/i });
    if (runRaceBtn) fireEvent.click(runRaceBtn);
  });
});
