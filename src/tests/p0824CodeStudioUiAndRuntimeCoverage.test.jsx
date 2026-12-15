import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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

describe('P08.24 Code Studio UI & Modals Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope('p0824-studio-user');
    clearAllProjects();
    clearAllCodeDrafts();
    clearAllVersionHistory();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mounts CodeStudioPage and exercises toolbar, bottom tabs, and modal workflows', async () => {
    renderStudio();

    await waitFor(() => {
      expect(screen.getByText(/Code Studio/i)).toBeInTheDocument();
    });

    // Click bottom panel tabs when present
    for (const label of [/Tests/i, /Console/i, /Output/i, /Problems/i, /Intelligence/i]) {
      const tab = screen.queryByRole('button', { name: label });
      if (tab) fireEvent.click(tab);
    }

    // Open and close Templates modal if available
    const templatesBtn = screen.queryByRole('button', { name: /Templates/i });
    if (templatesBtn) {
      fireEvent.click(templatesBtn);
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Close Templates Gallery/i })).toBeInTheDocument();
      });
      fireEvent.click(screen.getByRole('button', { name: /Close Templates Gallery/i }));
    }

    // Open and close Runtime Manager modal if available
    const runtimeBtn = screen.queryByRole('button', { name: /Runtimes/i });
    if (runtimeBtn) {
      fireEvent.click(runtimeBtn);
      const closeBtns = screen.queryAllByRole('button', { name: /^Close/i });
      if (closeBtns.length) fireEvent.click(closeBtns.at(-1));
    }

    // Open Version History modal if available
    const historyBtn = screen.queryByRole('button', { name: /History/i });
    if (historyBtn) {
      fireEvent.click(historyBtn);
      const closeBtns = screen.queryAllByRole('button', { name: /^Close/i });
      if (closeBtns.length) fireEvent.click(closeBtns.at(-1));
    }

    // Switch language mode via combobox
    const langCombo = screen.queryByRole('combobox', { name: /Execution Language Mode/i });
    if (langCombo) {
      fireEvent.click(langCombo);
      const cOption = screen.queryByRole('option', { name: /C99/i });
      if (cOption) fireEvent.click(cOption);
    }

    // Trigger Format button if available
    const formatBtn = screen.queryByRole('button', { name: /Format/i });
    if (formatBtn) fireEvent.click(formatBtn);
  });
});
