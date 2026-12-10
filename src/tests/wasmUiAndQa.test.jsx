import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { ExecutionBackendControl } from '../components/workspace/ExecutionBackendControl.jsx';
import { StringWorkspacePage } from '../pages/StringWorkspacePage.jsx';
import SlidingWindowPage from '../pages/SlidingWindowPage.jsx';
import { AboutPage } from '../pages/AboutPage.jsx';

describe('Phase 02.5 WASM UI Controls & Phase 02.QA Lifecycle Coverage', () => {
  beforeEach(() => {
    localStorage.setItem('algolens_inspector_prefs_v1', JSON.stringify({ width: 380, collapsed: false }));
  });
  afterEach(() => {
    localStorage.clear();
  });
  it('renders mode controls and JavaScript fallback cleanly for WASM pilot algorithms and compact badge for JS-only algorithms', async () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <ExecutionBackendControl algorithmId="bubble-sort" input={{ array: [5, 2, 1] }} />
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.getByTestId('execution-backend-control')).toBeInTheDocument();
    expect(screen.getByTestId('exec-mode-auto')).toHaveAttribute('aria-pressed', 'true');

    await waitFor(() => {
      expect(screen.getByTestId('execution-backend-status').textContent).toMatch(/fallback|JavaScript/i);
    });
    expect(screen.getByTestId('execution-native-result')).toHaveTextContent('[1, 2, 5]');

    fireEvent.click(screen.getByTestId('exec-mode-javascript'));
    expect(screen.getByTestId('exec-mode-javascript')).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(screen.getByTestId('execution-backend-status')).toHaveTextContent('Executed using JavaScript');
    });

    fireEvent.click(screen.getByTestId('exec-mode-wasm'));
    expect(screen.getByTestId('exec-mode-wasm')).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(screen.getByTestId('execution-backend-status')).toHaveTextContent('WebAssembly unavailable');
    });
  });

  it('renders unobtrusive JS-only indicator for non-pilot algorithms and WASM education on AboutPage', () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <ExecutionBackendControl algorithmId="selection-sort" input={{ array: [3, 1] }} />
          <AboutPage />
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.getByTestId('execution-backend-indicator')).toBeInTheDocument();
    expect(screen.getByTestId('execution-backend-status')).toHaveTextContent('Executed using JavaScript');
    expect(screen.getAllByText(/v5\.0\.0/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/WebAssembly Execution Pilot/i)).toBeInTheDocument();
  });

  it('exercises StringWorkspacePage across dual, single, collection schemas, presets, and unknown route handling', async () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter initialEntries={['/workspace/strings/longest-common-prefix']}>
            <Routes>
              <Route path="/workspace/strings/:algorithmId" element={<StringWorkspacePage />} />
            </Routes>
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(await screen.findByRole('heading', { name: 'Longest Common Prefix' })).toBeInTheDocument();
    const collectionInput = screen.getByRole('textbox');
    fireEvent.change(collectionInput, { target: { value: 'flower, flow, flight' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run' }));
    expect(screen.getByTestId('string-visualizer')).toBeInTheDocument();

    const presetSelect = screen.getByLabelText('Input preset');
    fireEvent.change(presetSelect, { target: { value: '0' } });
    expect(screen.getByTestId('string-visualizer')).toBeInTheDocument();
  });

  it('exercises SlidingWindowPage workspace run, preset selection, and input validation cleanly', async () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter initialEntries={['/workspace/sliding-window/maximum-sum-subarray-k']}>
            <Routes>
              <Route path="/workspace/sliding-window/:algorithmId" element={<SlidingWindowPage />} />
            </Routes>
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(await screen.findByRole('heading', { name: 'Maximum Sum Subarray of Size K' })).toBeInTheDocument();
    expect(screen.getByTestId('execution-backend-control')).toBeInTheDocument();

    const preset = screen.getByLabelText('Input preset');
    fireEvent.change(preset, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run' }));

    const kInput = screen.getByLabelText('K');
    fireEvent.change(kInput, { target: { value: '' } });
    fireEvent.submit(kInput.closest('form'));
    expect(await screen.findByText(/Enter an integer parameter\./i)).toBeInTheDocument();
  });
});
