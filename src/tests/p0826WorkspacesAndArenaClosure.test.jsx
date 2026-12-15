import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { TreeStudioProvider } from '../context/TreeStudioContext.jsx';
import { TreeHashWorkspacePage } from '../pages/TreeHashWorkspacePage.jsx';
import PracticeArenaPage from '../pages/PracticeArenaPage.jsx';

function renderWorkspace(path = '/workspace/trees/bst') {
  return render(
    <ThemeProvider>
      <SettingsProvider>
        <AuthProvider>
          <TreeStudioProvider>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route path="/workspace/trees/:algorithmId" element={<TreeHashWorkspacePage defaultGroup="trees" />} />
                <Route path="/workspace/hashing/:algorithmId" element={<TreeHashWorkspacePage defaultGroup="hashing" />} />
              </Routes>
            </MemoryRouter>
          </TreeStudioProvider>
        </AuthProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

describe('Batch 14B: TreeHashWorkspacePage and PracticeArenaPage closure', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('TreeHashWorkspacePage: exercises Binary Tree presets/mutations, BST ops, Trie, Segment Tree, Hashing, and unknown route', async () => {
    const openControls = async () => {
      const expBtn = screen.queryByRole('button', { name: /Expand inspector panel/i });
      if (expBtn) fireEvent.click(expBtn);
      const openBtn = screen.queryByLabelText('Open Controls panel');
      if (openBtn) fireEvent.click(openBtn);
      const mobBtn = screen.queryByRole('button', { name: /^Controls$/i });
      if (mobBtn) fireEvent.click(mobBtn);
    };

    // 1. Binary tree level-order & manual mutations (+ Root, + Left, + Right, Edit, Remove)
    const rBin = renderWorkspace('/workspace/trees/binary-tree-preorder');
    await openControls();
    const levelInput = await screen.findByLabelText('Level-order tree input');
    fireEvent.change(levelInput, { target: { value: '10, 5, 15, 2, 7' } });
    fireEvent.click(screen.getByRole('button', { name: /Build Tree/i }));
    const nodeInput = screen.getByLabelText('Node value');
    fireEvent.change(nodeInput, { target: { value: '99' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Root' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit Selected' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Left Child' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Right Child' }));
    fireEvent.click(screen.getByRole('button', { name: /Remove/i }));
    rBin.unmount();

    // 2. BST insert / search / delete + Execute & Reset
    const rBst = renderWorkspace('/workspace/trees/bst-insertion');
    await openControls();
    const keyInput = await screen.findByLabelText('Operation key');
    fireEvent.change(keyInput, { target: { value: '42' } });
    fireEvent.click(screen.getByRole('button', { name: /Execute/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Reset$/i }));
    rBst.unmount();

    // 3. Trie word operation
    const rTrie = renderWorkspace('/workspace/trees/trie-insertion');
    await openControls();
    const wordInput = await screen.findByLabelText('Trie word');
    fireEvent.change(wordInput, { target: { value: 'code' } });
    fireEvent.click(screen.getByRole('button', { name: /Execute/i }));
    rTrie.unmount();

    // 4. Segment Tree rebuild array & query
    const rSeg = renderWorkspace('/workspace/trees/segment-tree');
    await openControls();
    const opSel = await screen.findByLabelText('Select operation');
    expect(opSel).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Execute/i }));
    fireEvent.click(screen.getByRole('button', { name: /Rebuild Array/i }));
    rSeg.unmount();

    // 5. Hashing separate chaining & Unknown tree fallback
    const rHash = renderWorkspace('/workspace/hashing/hash-separate-chaining');
    await openControls();
    await screen.findByRole('button', { name: /Execute/i });
    fireEvent.click(screen.getByRole('button', { name: /Execute/i }));
    rHash.unmount();

    const rUnk = renderWorkspace('/workspace/trees/unknown-tree-xyz');
    expect(screen.getByText(/No tree or hashing entry found/i)).toBeInTheDocument();
    rUnk.unmount();
  });

  it('PracticeArenaPage: exercises filters, challenge browser, guided session, and mistake notebook', async () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/practice']}>
              <PracticeArenaPage />
            </MemoryRouter>
          </AuthProvider>
        </SettingsProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/\d+ Challenges/i)).toBeInTheDocument();
    });

    // Apply all filters
    fireEvent.change(screen.getByLabelText('Search challenges'), { target: { value: 'sort' } });
    fireEvent.change(screen.getByLabelText('Difficulty filter'), { target: { value: 'beginner' } });
    fireEvent.change(screen.getByLabelText('Completion filter'), { target: { value: 'unsolved' } });
    fireEvent.change(screen.getByLabelText('Search challenges'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Difficulty filter'), { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Completion filter'), { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Challenge type filter'), { target: { value: 'concept' } });
    fireEvent.change(screen.getByLabelText('Category filter'), { target: { value: 'sorting' } });

    // Switch across Practice Arena mode tabs
    const tabs = screen.getAllByRole('tab');
    for (const t of tabs) {
      await act(async () => { fireEvent.click(t); });
    }

    // Start guided session if button present
    const startBtn = screen.queryByRole('button', { name: /Start Guided Session|Start Practice/i });
    if (startBtn) {
      await act(async () => { fireEvent.click(startBtn); });
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Exit Session|End Session/i })).toBeInTheDocument();
      });
    }
  });
});
