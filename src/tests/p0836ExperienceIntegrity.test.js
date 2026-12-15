import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';

import {
  createMascotController,
  getScaledMascotDuration,
  MASCOT_STATES,
} from '../codestudio/mascot/mascotStateMachine.js';

import {
  formatCodeLocally,
  canFormatLanguage,
} from '../codestudio/formatter.js';

import {
  createEditorLifecycle,
} from '../codestudio/editorLifecycle.js';

import {
  extractLocalSymbols,
  registerEnhancedIntellisense,
} from '../codestudio/intellisenseProvider.js';

const S = MASCOT_STATES;

describe('Batch 3 - Mascot lifecycle integrity', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  function controller(options = {}) {
    return createMascotController({
      enabled: true,
      ...options,
    });
  }

  it.each([
    'constructor',
    'toString',
    '__proto__',
    'unknown',
  ])('uses safe default speed for %s', speed => {
    expect(getScaledMascotDuration(1000, speed))
      .toBe(1000);
  });

  it.each([
    NaN,
    Infinity,
    -Infinity,
    -100,
    '100',
    null,
  ])('rejects invalid animation durations', value => {
    expect(getScaledMascotDuration(value))
      .toBe(0);
  });

  it('preserves configured speed multipliers', () => {
    expect(getScaledMascotDuration(1000, 'fast'))
      .toBe(650);

    expect(getScaledMascotDuration(1000, 'balanced'))
      .toBe(1000);

    expect(getScaledMascotDuration(1000, 'cinematic'))
      .toBe(1280);
  });

  it('ignores cancellation without an execution', () => {
    const c = controller();

    c.startEntrance();
    c.cancelExecution('unknown');

    expect(c.getState()).toBe(S.DESCENDING);

    c.dispose();
  });

  it('ignores null execution identifiers', () => {
    const c = controller();

    c.startExecution(null);

    expect(c.getState()).toBe(S.HIDDEN);

    c.dispose();
  });

  it('ignores obsolete execution completion', () => {
    const c = controller();

    c.startExecution('old');
    c.startExecution('new');

    c.completeExecution('old');

    vi.advanceTimersByTime(1000);

    expect(c.getState()).toBe(S.AWAITING_RESULT);

    c.dispose();
  });

  it('ignores obsolete cancellation', () => {
    const c = controller();

    c.startExecution('old');
    c.startExecution('new');
    c.cancelExecution('old');

    vi.advanceTimersByTime(1000);

    expect(c.getState()).toBe(S.AWAITING_RESULT);

    c.dispose();
  });

  it('does not cancel an already settled execution', () => {
    const c = controller();

    c.startExecution('a');
    c.completeExecution('a');
    c.cancelExecution('a');

    vi.advanceTimersByTime(600);

    expect(c.getState()).toBe(S.REVEALING_RESULT);

    vi.advanceTimersByTime(400);

    expect(c.getState()).toBe(S.RETURNING_TO_IDLE);

    vi.advanceTimersByTime(100);

    expect(c.getState()).toBe(S.HANGING_IDLE);

    c.dispose();
  });

  it('does not restart duplicate run animations', () => {
    const c = controller();

    c.startExecution('a');

    vi.advanceTimersByTime(200);

    expect(c.getState()).toBe(S.SHOOTING);

    c.startExecution('a');

    expect(c.getState()).toBe(S.SHOOTING);

    c.dispose();
  });

  it('does not interrupt exit with stale execution events', () => {
    const c = controller();

    c.startExecution('a');
    c.startExit();

    c.completeExecution('a');
    c.cancelExecution('a');
    c.startExecution('b');

    expect(c.getState()).toBe(S.EXITING);

    vi.advanceTimersByTime(3000);

    expect(c.getState()).toBe(S.HIDDEN);

    c.dispose();
  });

  it('immediately stops entrance for reduced motion', () => {
    const c = controller();

    c.startEntrance();

    c.updatePreferences({
      reducedMotion: true,
    });

    expect(c.getState()).toBe(S.HANGING_IDLE);

    vi.advanceTimersByTime(10000);

    expect(c.getState()).toBe(S.HANGING_IDLE);

    c.dispose();
  });

  it('stops entrance when its preference is disabled', () => {
    const c = controller();

    c.startEntrance();

    c.updatePreferences({
      entranceEnabled: false,
    });

    expect(c.getState()).toBe(S.HANGING_IDLE);

    c.dispose();
  });

  it('stops an active click swing when disabled', () => {
    const c = controller({
      entranceEnabled: false,
    });

    c.startEntrance();
    c.triggerClickSwing();

    c.updatePreferences({
      clickSwingEnabled: false,
    });

    expect(c.getState()).toBe(S.HANGING_IDLE);

    c.dispose();
  });

  it('stops an active swing at minimal intensity', () => {
    const c = controller({
      entranceEnabled: false,
    });

    c.startEntrance();
    c.triggerClickSwing();

    c.updatePreferences({
      intensity: 'minimal',
    });

    expect(c.getState()).toBe(S.HANGING_IDLE);

    c.dispose();
  });

  it('preserves active execution under reduced motion', () => {
    const c = controller();

    c.startExecution('a');

    c.updatePreferences({
      reducedMotion: true,
    });

    expect(c.getState()).toBe(S.AWAITING_RESULT);

    c.completeExecution('a');

    expect(c.getState()).toBe(S.HANGING_IDLE);

    c.dispose();
  });

  it('clears animation when execution effects are disabled', () => {
    const c = controller();

    c.startExecution('a');

    c.updatePreferences({
      executionWebEnabled: false,
    });

    expect(c.getState()).toBe(S.HANGING_IDLE);

    vi.advanceTimersByTime(10000);

    expect(c.getState()).toBe(S.HANGING_IDLE);

    c.dispose();
  });

  it('clears exit when reduced motion is enabled', () => {
    const c = controller();

    c.startEntrance();
    c.startExit();

    c.updatePreferences({
      reducedMotion: true,
    });

    expect(c.getState()).toBe(S.HIDDEN);

    c.dispose();
  });

  it('clears timers when the mascot is disabled', () => {
    const c = controller();

    c.startExecution('a');

    c.updatePreferences({
      enabled: false,
    });

    vi.advanceTimersByTime(10000);

    expect(c.getState()).toBe(S.HIDDEN);
    expect(vi.getTimerCount()).toBe(0);

    c.dispose();
  });

  it('does not schedule work after reentrant disposal', () => {
    let c;

    c = controller({
      onStateChange: state => {
        if (state === S.DESCENDING) {
          c.dispose();
        }
      },
    });

    c.startEntrance();

    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Batch 3 - Local formatter integrity', () => {
  const unsafeCases = [
    [
      'javascript',
      'const x = `first\n    second`;',
    ],
    [
      'javascript',
      'const r = /[{}]/;',
    ],
    [
      'cpp',
      'auto s = R"(first\n   second)";',
    ],
    [
      'java',
      'String s = """\n    text\n    """;',
    ],
    [
      'c',
      '#define X(a) \\' +
        '\n ((a) + 1)',
    ],
    [
      'cpp',
      'void f() <% int x = 0; %>',
    ],
    [
      'java',
      'class A { // \\u000a }',
    ],
  ];

  it.each(unsafeCases)(
    'preserves unsupported %s constructs',
    (language, source) => {
      const result =
        formatCodeLocally(source, language);

      expect(result.supported).toBe(false);
      expect(result.changed).toBe(false);
      expect(result.formatted).toBe(source);
    }
  );

  it('preserves CRLF line endings', () => {
    const source =
      'int main() {\r\nreturn 0;\r\n}';

    const result =
      formatCodeLocally(source, 'c');

    expect(result.formatted)
      .toBe('int main() {\r\n  return 0;\r\n}');
  });

  it('preserves mixed line endings without modification', () => {
    const source =
      'int main() {\r\nreturn 0;\n}';

    expect(
      formatCodeLocally(source, 'c')
    ).toMatchObject({
      supported: false,
      changed: false,
      formatted: source,
    });
  });

  it('preserves indentation and whitespace within block comments', () => {
    const comment =
      '/* start  \n    significant spacing   \n*/';

    const result = formatCodeLocally(
      'int main() {\n' +
        comment +
        '\nreturn 0;\n}',
      'c'
    );

    expect(result.formatted).toContain(comment);
  });

  it('preserves directive text and whitespace', () => {
    const directive = '  #include <stdio.h>  ';

    const result =
      formatCodeLocally(
        directive + '\nint main() {\nreturn 0;\n}',
        'c'
      );

    expect(result.formatted.startsWith(directive))
      .toBe(true);
  });

  it('preserves complete comment lines', () => {
    const comment = '    // exact comment  ';

    const result = formatCodeLocally(
      'function f() {\n' +
        comment +
        '\nreturn 1;\n}',
      'javascript'
    );

    expect(result.formatted).toContain(comment);
  });

  it('does not modify an incomplete block comment', () => {
    const source = 'int main() {\n/* incomplete';

    expect(
      formatCodeLocally(source, 'c')
    ).toMatchObject({
      supported: false,
      formatted: source,
    });
  });

  it('rejects excessive brace nesting', () => {
    const source =
      '{'.repeat(129) + '}'.repeat(129);

    expect(
      formatCodeLocally(source, 'javascript')
    ).toMatchObject({
      supported: false,
      changed: false,
      formatted: source,
    });
  });

  it('preserves braces inside ordinary string literals', () => {
    const result = formatCodeLocally(
      'function f() {\n' +
        'console.log("}");\nreturn 1;\n}',
      'javascript'
    );

    expect(result.formatted).toBe(
      'function f() {\n' +
        '  console.log("}");\n  return 1;\n}'
    );
  });

  it('preserves Python code unchanged', () => {
    const source = 'if True:\n    print(1)';

    expect(canFormatLanguage('python'))
      .toBe(false);

    expect(
      formatCodeLocally(source, 'python')
    ).toMatchObject({
      supported: false,
      changed: false,
      formatted: source,
    });
  });

  it('is idempotent on ordinary brace-delimited code', () => {
    const first = formatCodeLocally(
      'int main() {\nreturn 0;\n}',
      'c'
    );

    const second = formatCodeLocally(
      first.formatted,
      'c'
    );

    expect(second.changed).toBe(false);
    expect(second.formatted)
      .toBe(first.formatted);
  });

  it.each([NaN, Infinity, -Infinity])(
    'handles invalid indentation options',
    indentSize => {
      expect(
        formatCodeLocally(
          'int main() {\nreturn 0;\n}',
          'c',
          { indentSize }
        ).formatted
      ).toBe('int main() {\n  return 0;\n}');
    }
  );
});

describe('Batch 3 - Editor lifecycle integrity', () => {
  it('does not retain a completed synchronous frame', () => {
    const cancelFrame = vi.fn();

    const manager = createEditorLifecycle({
      scheduleFrame: callback => {
        callback();
        return 42;
      },
      cancelFrame,
    });

    const editor = {
      layout: vi.fn(),
    };

    expect(manager.attach(editor)).toBe(true);

    manager.detach();

    expect(editor.layout)
      .toHaveBeenCalledTimes(1);

    expect(cancelFrame).not.toHaveBeenCalled();
  });

  it('returns false when layout detaches the editor', () => {
    const manager = createEditorLifecycle({
      scheduleFrame: callback => {
        callback();
        return 42;
      },
      cancelFrame: vi.fn(),
    });

    const editor = {
      layout: () => manager.detach(),
    };

    expect(manager.attach(editor)).toBe(false);
    expect(manager.getEditor()).toBeNull();
  });

  it('cancels a frame returned after ownership is lost', () => {
    const cancelFrame = vi.fn();

    const manager = createEditorLifecycle({
      scheduleFrame: () => {
        manager.detach();
        return 42;
      },
      cancelFrame,
    });

    expect(manager.attach({})).toBe(false);
    expect(cancelFrame).toHaveBeenCalledWith(42);
  });
});

describe('Batch 3 - IntelliSense lifecycle', () => {
  function createMonaco() {
    return {
      languages: {
        registerCompletionItemProvider: vi.fn(),
        registerSignatureHelpProvider: vi.fn(),
      },
    };
  }

  it('registers each Monaco instance independently', () => {
    const first = createMonaco();
    const second = createMonaco();

    registerEnhancedIntellisense(first);
    registerEnhancedIntellisense(second);

    expect(
      first.languages.registerCompletionItemProvider
    ).toHaveBeenCalledTimes(5);

    expect(
      second.languages.registerCompletionItemProvider
    ).toHaveBeenCalledTimes(5);
  });

  it('does not duplicate provider registration', () => {
    const monaco = createMonaco();

    registerEnhancedIntellisense(monaco);
    registerEnhancedIntellisense(monaco);

    expect(
      monaco.languages.registerCompletionItemProvider
    ).toHaveBeenCalledTimes(5);
  });

  it('ignores inherited signature names', () => {
    const monaco = createMonaco();

    registerEnhancedIntellisense(monaco);

    const provider =
      monaco.languages.registerSignatureHelpProvider
        .mock.calls[0][1];

    const model = {
      getLineContent: () => 'constructor(',
    };

    expect(
      provider.provideSignatureHelp(
        model,
        { lineNumber: 1, column: 13 }
      )
    ).toBeNull();
  });

  it('bounds local symbol scanning', () => {
    const source =
      ' '.repeat(64000) + '\nlet hiddenName = 1;';

    expect(
      extractLocalSymbols(source, 'javascript')
    ).not.toContain('hiddenName');
  });

  it('supports CR-only symbol line endings', () => {
    expect(
      extractLocalSymbols(
        'first = 1\rsecond = 2',
        'python'
      )
    ).toEqual(['first', 'second']);
  });
});