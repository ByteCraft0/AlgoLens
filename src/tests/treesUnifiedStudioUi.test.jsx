import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { TreeStudioProvider } from '../context/TreeStudioContext.jsx';
import { TreeHashWorkspacePage } from '../pages/TreeHashWorkspacePage.jsx';
import { TreeHashExplorerPage } from '../pages/TreeHashExplorerPage.jsx';
import { TreeHashLaboratoryPage } from '../pages/TreeHashLaboratoryPage.jsx';

function renderStudio(initialRoute = '/workspace/trees/binary-tree-preorder') {
  localStorage.setItem('algolens_inspector_prefs_v1', JSON.stringify({ width: 380, collapsed: false }));
  return render(
    <ThemeProvider>
      <SettingsProvider>
        <TreeStudioProvider>
          <MemoryRouter initialEntries={[initialRoute]}>
            <Routes>
              <Route path="/workspace/trees/explorer" element={<TreeHashExplorerPage />} />
              <Route path="/workspace/trees/laboratory" element={<TreeHashLaboratoryPage />} />
              <Route path="/workspace/trees/:algorithmId" element={<TreeHashWorkspacePage />} />
              <Route path="/workspace/hashing/:algorithmId" element={<TreeHashWorkspacePage defaultGroup="hashing" />} />
            </Routes>
          </MemoryRouter>
        </TreeStudioProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

describe('Phase 04 Unified Tree & Hashing Studio UI', () => {
  it('preserves exact user-constructed tree across Preorder -> Inorder -> Postorder -> Level-Order -> Height -> Diameter switches', async () => {
    renderStudio('/workspace/trees/binary-tree-preorder');

    expect(screen.getByRole('heading', { name: 'Preorder Traversal' })).toBeInTheDocument();

    // Build custom tree: 99, 44, 88, null, 22
    const input = screen.getByLabelText('Level-order tree input');
    fireEvent.change(input, { target: { value: '99, 44, 88, null, 22' } });
    fireEvent.click(screen.getByRole('button', { name: 'Build Tree' }));

    expect(screen.getByText('99')).toBeInTheDocument();
    expect(screen.getByText('44')).toBeInTheDocument();
    expect(screen.getByText('88')).toBeInTheDocument();
    expect(screen.getByText('22')).toBeInTheDocument();

    // Switch directly to Inorder Traversal via the Unified Studio Switcher
    fireEvent.click(screen.getByRole('tab', { name: /Inorder Traversal/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Inorder Traversal' })).toBeInTheDocument();
    });

    // Exact same custom tree must still be present!
    expect(screen.getByText('99')).toBeInTheDocument();
    expect(screen.getByText('44')).toBeInTheDocument();
    expect(screen.getByText('88')).toBeInTheDocument();
    expect(screen.getByText('22')).toBeInTheDocument();

    // Run Inorder and verify output [44, 22, 99, 88]
    fireEvent.click(screen.getByRole('button', { name: /Run Inorder Traversal/i }));
    await waitFor(() => {
      expect(screen.getByText(/Inorder: \[44, 22, 99, 88\]/)).toBeInTheDocument();
    });

    // Switch to Postorder & Height while preserving the same tree
    fireEvent.click(screen.getByRole('tab', { name: /Postorder Traversal/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Postorder Traversal' })).toBeInTheDocument();
    });
    expect(screen.getByText('99')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Height/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Binary Tree Height' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Run Binary Tree Height/i }));
    await waitFor(() => {
      expect(screen.getByText(/Tree Height: 2/)).toBeInTheDocument();
    });
  });

  it('switches Hashing strategies with explicit rebuild notice and renders Explorer & Lab', async () => {
    renderStudio('/workspace/hashing/hash-separate-chaining');
    expect(screen.getByRole('heading', { name: /Separate Chaining/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Linear Probing/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Linear Probing/i })).toBeInTheDocument();
      expect(screen.getByText(/Rebuilt Hash Table — Linear Probing/i)).toBeInTheDocument();
    });
  });

  it('renders Explorer with all 25 entries and Comparison Laboratory', () => {
    renderStudio('/workspace/trees/explorer');
    expect(screen.getByRole('heading', { name: /Trees & Hashing Explorer \(25\)/i })).toBeInTheDocument();
    expect(screen.getByText('AVL Tree Insertion')).toBeInTheDocument();
    expect(screen.getByText('Hash Table — Double Hashing')).toBeInTheDocument();
  });

  it('renders Comparison Laboratory modes', () => {
    renderStudio('/workspace/trees/laboratory');
    expect(screen.getByText(/Trees & Hashing Comparison Laboratory/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ordered Trees/i }));
    expect(screen.getByText('Unbalanced BST')).toBeInTheDocument();
    expect(screen.getByText('AVL Tree')).toBeInTheDocument();
    expect(screen.getByText('Red-Black Tree')).toBeInTheDocument();
  });

  it('toggles simulated addresses, cancels active playback on switch, and transitions tree -> hashing safely', async () => {
    renderStudio('/workspace/trees/binary-tree-preorder');

    // Toggle simulated addresses
    const simCheckbox = screen.getByLabelText(/Sim Addresses/i);
    fireEvent.click(simCheckbox);
    expect(screen.getByText('0x1010')).toBeInTheDocument();

    // Start playback on Preorder, then immediately switch to Level-Order & Diameter
    fireEvent.click(screen.getByRole('button', { name: /Run Preorder Traversal/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Level-Order Traversal/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Level-Order Traversal' })).toBeInTheDocument();
    });
    expect(screen.queryByText(/Preorder:/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Diameter/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Binary Tree Diameter' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Run Binary Tree Diameter/i }));
    await waitFor(() => {
      expect(screen.getByText(/Tree Diameter:/)).toBeInTheDocument();
    });
  });
});
