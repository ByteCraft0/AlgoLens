import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { DataStructuresExplorerPage } from '../pages/DataStructuresExplorerPage.jsx';
import { DataStructureWorkspacePage } from '../pages/DataStructureWorkspacePage.jsx';
import { DataStructureLaboratoryPage } from '../pages/DataStructureLaboratoryPage.jsx';
import { DataStructureVisualizer } from '../components/visualizers/DataStructureVisualizer.jsx';
import { MemoryInspectorPanel } from '../components/visualizers/MemoryInspectorPanel.jsx';
import { getSourceRegistrySummary, loadNativeSource, SUPPORTED_SOURCE_LANGUAGE_IDS } from '../algorithms/sourceRegistry.js';
import { DS_INDEX } from '../algorithms/dataStructures/dsIndex.js';
import { loadDataStructureAdapter } from '../algorithms/dataStructures/adapter.js';

function renderWithProviders(ui, initialEntries = ['/']) {
  localStorage.setItem('algolens_inspector_prefs_v1', JSON.stringify({ width: 380, collapsed: false }));
  return render(
    <ThemeProvider>
      <SettingsProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </SettingsProvider>
    </ThemeProvider>
  );
}

describe('Phase 03 Inventory & Source Registry', () => {
  it('registers 184 algorithms and 920 native source files', () => {
    const summary = getSourceRegistrySummary();
    expect(summary.algorithmCount).toBe(184);
    expect(summary.totalFiles).toBe(920);
    expect(summary.byCategory['data-structures']).toBe(25);
  });

  it('lazy-loads all 5 language sources for a data structure entry', async () => {
    const adapter = await loadDataStructureAdapter('singly-linked-list-traversal');
    expect(adapter).not.toBeNull();
    expect(adapter.code.c.length).toBeGreaterThan(20);
    expect(adapter.code.cpp.length).toBeGreaterThan(20);
    expect(adapter.code.python.length).toBeGreaterThan(20);
    expect(adapter.code.javascript.length).toBeGreaterThan(20);
    expect(adapter.code.java.length).toBeGreaterThan(20);
  });

  it('resolves all 125 Phase 03 educational source loaders across 5 languages', async () => {
    for (const entry of DS_INDEX) {
      for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
        const loaded = await loadNativeSource(entry.id, lang);
        expect(loaded.entry.algorithmId).toBe(entry.id);
        expect(loaded.entry.language).toBe(lang);
        expect(loaded.code.trim().length).toBeGreaterThan(20);
      }
    }
  });
});

describe('DataStructuresExplorerPage', () => {
  it('renders all 25 entries and filters by search and category', () => {
    renderWithProviders(<DataStructuresExplorerPage />);
    expect(screen.getByText(/Data Structures Explorer \(25\)/i)).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search data structures');
    fireEvent.change(searchInput, { target: { value: 'Floyd' } });
    expect(screen.getByText("Floyd's Cycle Detection")).toBeInTheDocument();
    expect(screen.queryByText('Array-Based Stack')).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Stacks' }));
    expect(screen.getByText('Array-Based Stack')).toBeInTheDocument();
    expect(screen.getByText('Postfix Expression Evaluation')).toBeInTheDocument();
  });
});

describe('DataStructureWorkspacePage & Lifecycle', () => {
  it('executes operation, updates state once, supports playback scrubbing and rejects invalid input', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/workspace/data-structures/:algorithmId" element={<DataStructureWorkspacePage />} />
      </Routes>,
      ['/workspace/data-structures/singly-linked-list-insert-position']
    );

    expect(screen.getByText('Singly Linked List Insertion at Position')).toBeInTheDocument();

    const valInput = screen.getByLabelText('Operation Value');
    const posInput = screen.getByLabelText('Operation Position');
    fireEvent.change(valInput, { target: { value: '99' } });
    fireEvent.change(posInput, { target: { value: '1' } });

    fireEvent.click(screen.getByRole('button', { name: /Execute/i }));

    await waitFor(() => {
      expect(screen.getByText(/Result:/)).toBeInTheDocument();
    });

    const prevBtn = screen.getByRole('button', { name: 'Previous step' });
    const nextBtn = screen.getByRole('button', { name: 'Next step' });
    fireEvent.click(prevBtn);
    fireEvent.click(nextBtn);
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));

    fireEvent.change(posInput, { target: { value: '999' } });
    fireEvent.click(screen.getByRole('button', { name: /Execute/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Invalid position/i).length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Single Node' }));
    fireEvent.click(screen.getByRole('button', { name: /Reset \/ Init/i }));
  });

  it('renders Postfix Evaluation workspace and evaluates expressions safely', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/workspace/data-structures/:algorithmId" element={<DataStructureWorkspacePage />} />
      </Routes>,
      ['/workspace/data-structures/postfix-evaluation']
    );
    expect(screen.getByText('Postfix Expression Evaluation')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Execute/i }));
    await waitFor(() => {
      expect(screen.getByText(/Result:.*"result":14/)).toBeInTheDocument();
    });
  });

  it('renders unknown data structure fallback cleanly', () => {
    renderWithProviders(
      <Routes>
        <Route path="/workspace/data-structures/:algorithmId" element={<DataStructureWorkspacePage />} />
      </Routes>,
      ['/workspace/data-structures/does-not-exist']
    );
    expect(screen.getByText('Unknown Data Structure')).toBeInTheDocument();
  });

  it('handles empty visualizer state and collapsible MemoryInspectorPanel', () => {
    renderWithProviders(<DataStructureVisualizer frame={null} />);
    expect(screen.getByText(/No visualization snapshot available/i)).toBeInTheDocument();

    const mockFrame = {
      snapshot: {
        nodes: [{ id: 'node-1', address: '0x1010', value: 42, nextAddress: 'NULL', prevAddress: 'NULL', state: 'normal' }],
        size: 1,
        headAddress: '0x1010',
        tailAddress: '0x1010',
        memoryChanges: [{ nodeId: 'node-1' }],
      },
    };
    renderWithProviders(<MemoryInspectorPanel frame={mockFrame} />);
    expect(screen.getAllByText(/0x1010/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Simulated Memory Inspector/i }));
    expect(screen.queryByText(/Sim Addr/i)).not.toBeInTheDocument();
  });
});

describe('DataStructureLaboratoryPage', () => {
  it('compares compatible structures on equivalent operation sequences', () => {
    renderWithProviders(<DataStructureLaboratoryPage />);
    fireEvent.click(screen.getByRole('button', { name: /Queue Storage/i }));
    fireEvent.click(screen.getByRole('button', { name: /Run Sequence/i }));
    expect(screen.getByRole('heading', { name: 'Array-Based Linear Queue' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Circular Queue' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Linked List-Based Queue' })).toBeInTheDocument();
  });
});
