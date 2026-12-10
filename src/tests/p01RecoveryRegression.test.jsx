import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { TreeStudioProvider } from '../context/TreeStudioContext.jsx';
import { AdvancedStudioProvider } from '../context/AdvancedStudioContext.jsx';
import {
  getAllSourceEntries,
  loadNativeSource,
} from '../algorithms/sourceRegistry.js';
import { ADVANCED_INDEX } from '../algorithms/advanced/advancedIndex.js';
import { getCurriculumSummary } from '../data/curriculumMeta.js';
import { TreeHashWorkspacePage } from '../pages/TreeHashWorkspacePage.jsx';
import AdvancedWorkspacePage from '../pages/AdvancedWorkspacePage.jsx';
import { AlgorithmLibraryPage } from '../pages/AlgorithmLibraryPage.jsx';
import { LaboratoriesPage } from '../pages/LaboratoriesPage.jsx';
import { ComplexityPage } from '../pages/ComplexityPage.jsx';
import { WorkspaceShell } from '../components/workspace/WorkspaceShell.jsx';

describe('P01 Instrument Bench Recovery & Completion Regressions', () => {
  it('resolves all 920 (184 x 5) loadNativeSource calls with non-empty disk-verified content', async () => {
    const entries = getAllSourceEntries();
    expect(entries).toHaveLength(920);

    const results = await Promise.all(
      entries.map(async (entry) => {
        const res = await loadNativeSource(entry.algorithmId, entry.language);
        const absPath = path.resolve(process.cwd(), entry.relativePath);
        const disk = fs.readFileSync(absPath, 'utf8');
        return {
          id: entry.algorithmId,
          lang: entry.language,
          matches: res.code === disk && res.code.trim().length > 20,
        };
      })
    );

    const failures = results.filter((r) => !r.matches);
    expect(failures).toEqual([]);
  }, 20000);

  it('loads C99 source cleanly in TreeHashWorkspacePage for AVL Tree Insertion and Linear Probing', async () => {
    localStorage.setItem(
      'algolens_settings_v1',
      JSON.stringify({ preferredLanguage: 'c', reducedMotion: false })
    );

    const { unmount } = render(
      <ThemeProvider>
        <SettingsProvider>
          <TreeStudioProvider>
            <MemoryRouter initialEntries={['/workspace/trees/avl-tree-insertion']}>
              <Routes>
                <Route path="/workspace/trees/:algorithmId" element={<TreeHashWorkspacePage />} />
              </Routes>
            </MemoryRouter>
          </TreeStudioProvider>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: 'AVL Tree Insertion' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Source' }));
    await waitFor(() => {
      expect(screen.getByTestId('source-filename')).toHaveTextContent('avl_tree_insertion.c');
    });
    expect(screen.queryByTestId('source-load-error')).not.toBeInTheDocument();
    unmount();

    render(
      <ThemeProvider>
        <SettingsProvider>
          <TreeStudioProvider>
            <MemoryRouter initialEntries={['/workspace/hashing/hash-linear-probing']}>
              <Routes>
                <Route
                  path="/workspace/hashing/:algorithmId"
                  element={<TreeHashWorkspacePage defaultGroup="hashing" />}
                />
              </Routes>
            </MemoryRouter>
          </TreeStudioProvider>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: /Hash Table — Linear Probing/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Source' }));
    await waitFor(() => {
      expect(screen.getByTestId('source-filename')).toHaveTextContent('hash_linear_probing.c');
    });
    expect(screen.queryByTestId('source-load-error')).not.toBeInTheDocument();
    localStorage.clear();
  });

  it('renders structured graphical inputs for all 25 Advanced Algorithms and optional JSON toggle', () => {
    localStorage.setItem('algolens_inspector_prefs_v1', JSON.stringify({ width: 380, collapsed: false }));
    const { rerender } = render(
      <ThemeProvider>
        <SettingsProvider>
          <AdvancedStudioProvider>
            <MemoryRouter initialEntries={['/workspace/advanced/fibonacci-recursion']}>
              <Routes>
                <Route
                  path="/workspace/advanced/:algorithmId"
                  element={<AdvancedWorkspacePage />}
                />
              </Routes>
            </MemoryRouter>
          </AdvancedStudioProvider>
        </SettingsProvider>
      </ThemeProvider>
    );

    for (const entry of ADVANCED_INDEX) {
      rerender(
        <ThemeProvider>
          <SettingsProvider>
            <AdvancedStudioProvider>
              <MemoryRouter initialEntries={[`/workspace/advanced/${entry.id}`]}>
                <AdvancedWorkspacePage algorithmId={entry.id} />
              </MemoryRouter>
            </AdvancedStudioProvider>
          </SettingsProvider>
        </ThemeProvider>
      );

      expect(screen.getByRole('heading', { name: entry.name })).toBeInTheDocument();
      expect(screen.getByText('Structured Input')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Apply Input & Re-run/i })).toBeInTheDocument();
    }

    // Verify optional Advanced JSON editor toggle works
    fireEvent.click(screen.getByRole('button', { name: /Edit Raw JSON \(Optional\)/i }));
    expect(screen.getByLabelText('Algorithm input JSON')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Apply JSON Input/i }));
    localStorage.clear();
  }, 20000);

  it('enforces single inspector mount and supports keyboard resize and collapse in WorkspaceShell', () => {
    render(
      <MemoryRouter>
        <WorkspaceShell
          categoryKey="sorting"
          categoryLabel="Sorting"
          title="Test Bench"
          canvasContent={<div data-testid="canvas-body">Canvas</div>}
          inspectorPanels={[
            {
              id: 'controls',
              label: 'Controls',
              content: <button type="button">Unique Control</button>,
            },
          ]}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByLabelText('Expand inspector panel'));
    expect(screen.getAllByRole('button', { name: 'Unique Control' })).toHaveLength(1);
    const separator = screen.getByRole('separator', { name: /Resize inspector panel/i });
    const initialWidth = Number(separator.getAttribute('aria-valuenow'));
    fireEvent.keyDown(separator, { key: 'ArrowLeft' });
    expect(Number(separator.getAttribute('aria-valuenow'))).toBeGreaterThan(initialWidth);

    fireEvent.click(screen.getByLabelText('Collapse inspector panel'));
    expect(screen.getByLabelText('Expand inspector panel')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Expand inspector panel'));
    expect(screen.getByLabelText('Collapse inspector panel')).toBeInTheDocument();
  });

  it('verifies curriculum quickLinks, AlgorithmLibraryPage, LaboratoriesPage, and ComplexityPage', () => {
    const summary = getCurriculumSummary();
    expect(summary.totalCurriculumEntries).toBe(184);
    expect(summary.totalActiveWorkspaces).toBe(185);
    expect(summary.totalNativeSources).toBe(920);
    expect(summary.laboratories).toHaveLength(9);

    const swQuick = summary.families.find((f) => f.key === 'slidingWindow').quickLinks;
    expect(swQuick.some((q) => q.to.endsWith('longest-substring-without-repeating'))).toBe(true);
    const strQuick = summary.families.find((f) => f.key === 'strings').quickLinks;
    expect(strQuick.some((q) => q.to.endsWith('manachers-algorithm'))).toBe(true);
    const treeQuick = summary.families.find((f) => f.key === 'trees').quickLinks;
    expect(treeQuick.some((q) => q.to.endsWith('avl-tree-insertion'))).toBe(true);

    render(
      <ThemeProvider>
        <MemoryRouter>
          <AlgorithmLibraryPage />
          <LaboratoriesPage />
          <ComplexityPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: 'Algorithm Library' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Comparison Laboratory' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Asymptotic Complexity & Notation/i })).toBeInTheDocument();
  });
});
