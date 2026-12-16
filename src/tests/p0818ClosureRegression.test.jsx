import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { StudioBottomPanel } from '../components/codestudio/StudioBottomPanel.jsx';
import { RUNTIME_MANIFEST } from '../execution/runtimes/runtimeManifest.js';
import { buildJavaSandboxSrcdoc } from '../execution/runtimes/javaSandboxHost.js';

describe('P08.18 Final Targeted Security Closure Regressions', () => {
  it('enforces C99 -std=c99 -pedantic -Wall -Wextra without -pedantic-errors in interactive compiler worker', () => {
    const workerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/execution/workers/clangCompiler.worker.js'),
      'utf8'
    );
    expect(workerSrc).toContain("'-std=c99', '-pedantic', '-Wall', '-Wextra'");
    expect(workerSrc).not.toContain('-pedantic-errors');
  });

  it('displays C99 compiler warnings separately from errors in StudioBottomPanel', () => {
    render(
      <StudioBottomPanel
        activeTab="output"
        onSelectTab={vi.fn()}
        collapsed={false}
        onToggleCollapse={vi.fn()}
        height={240}
        onChangeHeight={vi.fn()}
        problems={[]}
        events={[]}
        stepIndex={0}
        onStepChange={vi.fn()}
        supportsTimeTravel={false}
        execError={null}
        pythonOutput={{
          ok: true,
          languageId: 'c',
          runtimeName: 'YoWASP LLVM/Clang + WASI Toolchain',
          languageStandard: 'ISO C99',
          stdout: 'hello\n',
          stderr: '',
          compileDurationMs: 12,
          executionDurationMs: 3,
          compilerDiagnostics: [
            {
              file: 'main.c',
              line: 3,
              column: 5,
              severity: 'warning',
              message: "unused variable 'x' [-Wunused-variable]",
            },
          ],
        }}
      />
    );

    const warnPanel = screen.getByTestId('compiler-warnings-panel');
    expect(warnPanel).toHaveTextContent('Compiler Warnings (1)');
    expect(warnPanel).toHaveTextContent("main.c:3:5: unused variable 'x'");
    expect(screen.queryByText(/Diagnostic:/i)).toBeNull();
  });

  it('pins the transformed TeaVM runtime SHA-256 digest and verifies it in the Java sandbox', () => {
    const javaRuntimeAsset = RUNTIME_MANIFEST['java-teavm'].assets.find(
      (a) => a.key === 'java/compiler.wasm-runtime.js'
    );
    expect(javaRuntimeAsset.transformedSha256).toBe(
      '69b7d52c5949a6cd7f77536c9f88023c561a902d613a5dba7a7a8692801464df'
    );

    const srcdoc = buildJavaSandboxSrcdoc('chan-p0818-test');
    expect(srcdoc).toContain(javaRuntimeAsset.transformedSha256);
    expect(srcdoc).toContain('crypto.subtle.digest');
    expect(srcdoc).toContain("data.type === 'terminate'");
  });

  it('isolates production CSP without unsafe-eval or unsafe-inline script-src on the main app', () => {
    const headersFile = fs.readFileSync(path.resolve(process.cwd(), 'public/_headers'), 'utf8');
    const mainCspLine = headersFile
      .split(/\r?\n/)
      .find((l) => l.includes("script-src 'self' 'wasm-unsafe-eval' blob:"));
    expect(mainCspLine).toBeTruthy();
    const scriptSrcDirective = mainCspLine
      .split(';')
      .map((s) => s.trim())
      .find((s) => s.startsWith('script-src'));
    expect(scriptSrcDirective).toBe(
      "script-src 'self' 'wasm-unsafe-eval' blob: https://challenges.cloudflare.com"
    );
    expect(scriptSrcDirective).not.toContain("'unsafe-inline'");
    expect(mainCspLine).not.toContain("'unsafe-eval'");

    const pySandboxHtml = fs.readFileSync(
      path.resolve(process.cwd(), 'public/sandboxes/python-sandbox.html'),
      'utf8'
    );
    expect(pySandboxHtml).not.toContain("'unsafe-eval'");
    expect(pySandboxHtml).not.toContain("'unsafe-inline'");

    const javaSandboxHtml = fs.readFileSync(
      path.resolve(process.cwd(), 'public/sandboxes/java-sandbox.html'),
      'utf8'
    );
    expect(javaSandboxHtml).toContain("connect-src 'none'");
    expect(javaSandboxHtml).not.toContain("'unsafe-inline'");
  });
});
