import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { GraphStudioProvider } from '../context/GraphStudioContext.jsx';
import GraphExplorerPage from '../pages/GraphExplorerPage.jsx';
import GraphWorkspacePage from '../pages/GraphWorkspacePage.jsx';
import GraphLaboratoryPage from '../pages/GraphLaboratoryPage.jsx';

describe('Phase 05 Graph UI Components & Pages', () => {
  beforeEach(() => {
    localStorage.setItem('algolens_inspector_prefs_v1', JSON.stringify({ width: 380, collapsed: false }));
  });
  afterEach(() => {
    localStorage.clear();
  });
  it('renders GraphExplorerPage with all 20 algorithms and filters by search', () => {
    render(
      <MemoryRouter>
        <GraphExplorerPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Graph Algorithms Explorer (20)')).toBeTruthy();
    expect(screen.getByText('Breadth-First Search (BFS)')).toBeTruthy();
    expect(screen.getByText("Dijkstra's Shortest Path")).toBeTruthy();

    const input = screen.getByPlaceholderText(/Search graph algorithms/i);
    fireEvent.change(input, { target: { value: 'Tarjan' } });
    expect(screen.getByText("Tarjan's Strongly Connected Components")).toBeTruthy();
    expect(screen.queryByText('Breadth-First Search (BFS)')).toBeNull();
  });

  it('renders GraphWorkspacePage and steps through BFS visualization', () => {
    render(
      <GraphStudioProvider>
        <MemoryRouter initialEntries={['/workspace/graphs/graph-bfs']}>
          <Routes>
            <Route path="/workspace/graphs/:algorithmId" element={<GraphWorkspacePage />} />
          </Routes>
        </MemoryRouter>
      </GraphStudioProvider>
    );

    expect(screen.getByRole('heading', { name: 'Breadth-First Search (BFS)' })).toBeTruthy();
    expect(screen.getByText(/Initialize BFS at source vertex A/i)).toBeTruthy();

    const nextBtn = screen.getByTitle('Next step');
    fireEvent.click(nextBtn);
    expect(screen.getByText(/Dequeue A/i)).toBeTruthy();
  });

  it('renders GraphLaboratoryPage and compares algorithms side-by-side', () => {
    render(
      <MemoryRouter>
        <GraphLaboratoryPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Graph Comparison Laboratory')).toBeTruthy();
    expect(screen.getByText('Algorithm A')).toBeTruthy();
    expect(screen.getByText('Algorithm B')).toBeTruthy();
  });

  it('preserves graph topology across BFS -> DFS switch and guards incompatible algorithms cleanly', () => {
    render(
      <GraphStudioProvider>
        <MemoryRouter initialEntries={['/workspace/graphs/graph-bfs']}>
          <Routes>
            <Route path="/workspace/graphs/:algorithmId" element={<GraphWorkspacePage />} />
          </Routes>
        </MemoryRouter>
      </GraphStudioProvider>
    );

    // Add vertex H to current undirected graph
    const vInput = screen.getByPlaceholderText(/Label \(e\.g\. H\)/i);
    fireEvent.change(vInput, { target: { value: 'H' } });
    fireEvent.click(screen.getByRole('button', { name: /Add$/i }));
    expect(screen.getByText(/Vertices \(8\)/i)).toBeTruthy();

    // Switch to DFS: same 8 vertices preserved and step playback advances cleanly
    const switcher = screen.getByLabelText('Select graph algorithm');
    fireEvent.change(switcher, { target: { value: 'graph-dfs' } });
    expect(screen.getByRole('heading', { name: 'Depth-First Search (DFS)' })).toBeTruthy();
    expect(screen.getByText(/Vertices \(8\)/i)).toBeTruthy();
    expect(screen.getByText(/Step 1 \//i)).toBeTruthy();
    fireEvent.click(screen.getByTitle('Next step'));
    expect(screen.getByText(/Step 2 \//i)).toBeTruthy();

    // Switch to Kahn's Topological Sort (incompatible with undirected graph) -> shows guard + preset button
    fireEvent.change(switcher, { target: { value: 'topological-sort-kahn' } });
    expect(screen.getByText(/requires a directed graph/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Load Compatible Preset/i }));
    expect(screen.getByText(/Initialize Kahn's queue/i)).toBeTruthy();
  });
});
