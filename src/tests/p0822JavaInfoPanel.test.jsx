import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { JavaRuntimeInfoPanel } from '../components/codestudio/JavaRuntimeInfoPanel.jsx';
import { JAVA_EDUCATIONAL_CAPABILITIES } from '../execution/languageCapabilities.js';

describe('P08.22 Java Runtime Information Panel', () => {
  it('displays the required runtime name, description, and status indicator', () => {
    render(<JavaRuntimeInfoPanel runtimeStatus="ready" />);
    expect(screen.getByText('AlgoLens Educational Java Runtime')).toBeInTheDocument();
    expect(screen.getByText(JAVA_EDUCATIONAL_CAPABILITIES.description)).toBeInTheDocument();
    expect(screen.getByText(/Ready \(Isolated Worker\)/)).toBeInTheDocument();
  });

  it('expands supported features, limitations, resource limits, and loads recommended examples', () => {
    const onLoadExample = vi.fn();
    render(<JavaRuntimeInfoPanel runtimeStatus="ready" onLoadExample={onLoadExample} />);

    const toggle = screen.getByRole('button', { name: /Features & limits/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    expect(screen.getByText(/Supported Subset/i)).toBeInTheDocument();
    expect(screen.getByText(/Execution Resource Limits/i)).toBeInTheDocument();
    expect(screen.getByText(/32 MiB/)).toBeInTheDocument();
    expect(screen.getByText(/500,000/)).toBeInTheDocument();

    const limBtn = screen.getByRole('button', { name: /Limitations & Diagnostics/i });
    fireEvent.click(limBtn);
    expect(screen.getByText(/not a complete JVM or OpenJDK environment/i)).toBeInTheDocument();
    expect(screen.getByText(/physical browser-process RAM guarantee/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Binary Search/i }));
    expect(onLoadExample).toHaveBeenCalledTimes(1);
    expect(onLoadExample.mock.calls[0][0]).toContain('binarySearch');
  });
});
