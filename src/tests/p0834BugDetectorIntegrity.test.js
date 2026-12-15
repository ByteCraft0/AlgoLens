import { describe, it, expect } from 'vitest';

import {
  maskSource,
} from '../intelligence/sourceLexicalMask.js';

import {
  detectEducationalBugs,
} from '../intelligence/bugDetector.js';

function detect(
  source,
  language = 'js-subset',
  filename = 'main.js'
) {
  return detectEducationalBugs(
    source,
    language,
    filename
  );
}

function has(
  source,
  id,
  language = 'js-subset',
  filename = 'main.js'
) {
  return detect(
    source,
    language,
    filename
  ).some(item => item.id.startsWith(id));
}

describe('C63A - Lexical masking', () => {
  it('preserves the original source length', () => {
    const source =
      'let x = "hello"; // comment\nlet y = 2;';

    expect(maskSource(source)).toHaveLength(
      source.length
    );
  });

  it('preserves line endings and source coordinates', () => {
    const source =
      '/* comment\r\ncomment */\r\nlet x = 1;';

    const masked = maskSource(source);

    expect(masked.indexOf('let x'))
      .toBe(source.indexOf('let x'));

    expect(masked.match(/\r\n/g))
      .toHaveLength(2);
  });

  it('masks line comments', () => {
    expect(
      maskSource('// if (x = 1)')
    ).not.toContain('if');
  });

  it('masks multiline block comments', () => {
    expect(
      maskSource('/* x\n10 / 0\n*/')
    ).not.toContain('10 / 0');
  });

  it('masks double-quoted strings', () => {
    expect(
      maskSource('let x = "10 / 0";')
    ).not.toContain('10 / 0');
  });

  it('masks single-quoted strings', () => {
    expect(
      maskSource("let x = '10 / 0';")
    ).not.toContain('10 / 0');
  });

  it('handles escaped quotes', () => {
    const source =
      String.raw`let x = "a\"10 / 0"; let y = 1;`;

    const masked = maskSource(source);

    expect(masked).not.toContain('10 / 0');
    expect(masked).toContain('let y = 1;');
  });

  it('masks JavaScript template literals', () => {
    const source =
      'const x = `if (n = 1)\n10 / 0`;';

    expect(maskSource(source))
      .not.toContain('10 / 0');
  });

  it('masks Python hash comments', () => {
    expect(
      maskSource('x = 1 # 10 / 0', 'python')
    ).not.toContain('10 / 0');
  });

  it('preserves Python floor division', () => {
    expect(
      maskSource('x = 10 // 2', 'python')
    ).toContain('// 2');
  });

  it('masks Python triple-quoted strings', () => {
    const source =
      '"""Example\n10 / 0\n"""\nx = 1';

    const masked =
      maskSource(source, 'python');

    expect(masked).not.toContain('10 / 0');
    expect(masked).toContain('x = 1');
  });

  it('masks Java text blocks', () => {
    const source =
      'String x = """\n10 / 0\n""";';

    expect(maskSource(source, 'java'))
      .not.toContain('10 / 0');
  });

  it('does not concatenate separated tokens', () => {
    expect(
      maskSource('a/* comment */b')
    ).not.toBe('ab');
  });

  it('handles unterminated comments conservatively', () => {
    expect(
      maskSource('/* 10 / 0')
    ).not.toContain('10 / 0');
  });

  it('handles absent source', () => {
    expect(maskSource(null)).toBe('');
  });
});

describe('C63A - Assignment diagnostics', () => {
  it.each([
    'if (x = 5) {}',
    'while (x = 1) {}',
    'if ((x = 5)) {}',
    'if (\n  x = 5\n) {}',
    'function f() { if (x = 5) {} }',
  ])('detects assignment in %s', source => {
    expect(
      has(source, 'assign-in-cond')
    ).toBe(true);
  });

  it.each([
    'if (x == 5) {}',
    'if (x === 5) {}',
    'if (x != 5) {}',
    'if (x >= 5) {}',
    'if (x <= 5) {}',
    'if (x => x) {}',
    '// if (x = 5) {}',
    '/* if (x = 5) {} */',
    'let x = "if (x = 5)";',
  ])('does not misclassify %s', source => {
    expect(
      has(source, 'assign-in-cond')
    ).toBe(false);
  });

  it('does not apply C-family assignment rules to Python', () => {
    expect(
      has(
        'if (x := 5):\n    print(x)',
        'assign-in-cond',
        'python'
      )
    ).toBe(false);
  });

  it('handles incomplete conditions', () => {
    expect(
      has('if (x = 5', 'assign-in-cond')
    ).toBe(false);
  });

  it('reports the actual assignment line', () => {
    const result = detect(
      'if (\n  x = 5\n) {}'
    );

    expect(result[0].line).toBe(2);
  });
});

describe('C63A - Division diagnostics', () => {
  it.each([
    'let x = 10 / 0;',
    'let x = 10 / 0.0;',
    'let x = 10 / .0;',
    'console.log(10 / 0);',
  ])('detects genuine zero literal in %s', source => {
    expect(
      has(source, 'div-zero')
    ).toBe(true);
  });

  it.each([
    'let x = 10 / 0.5;',
    'let x = 10 / 0.01;',
    'let x = 10 / 0x10;',
    'let x = 10 / 0b10;',
    'let x = 10 / 0.0e2;',
    'let x = 10 / 0.1e2;',
    '// let x = 10 / 0;',
    '/* let x = 10 / 0; */',
    'let text = "10 / 0";',
    'let text = `10 / 0`;',
    'let x = 10 / count;',
  ])('avoids false zero-literal claims for %s', source => {
    expect(
      has(source, 'div-zero')
    ).toBe(false);
  });

  it('describes JavaScript numeric semantics accurately', () => {
    const result = detect('let x = 10 / 0;');

    expect(result[0].message)
      .toMatch(/Infinity or NaN/);

    expect(result[0].severity)
      .toBe('warning');
  });

  it('describes Python zero division accurately', () => {
    const result = detect(
      'x = 10 / 0',
      'python'
    );

    expect(result[0].message)
      .toContain('ZeroDivisionError');

    expect(result[0].severity)
      .toBe('error');
  });

  it('distinguishes Java integer and floating-point behavior', () => {
    const result = detect(
      'double x = 10 / 0;',
      'java'
    );

    expect(result[0].message)
      .toMatch(/integer division/);

    expect(result[0].message)
      .toMatch(/floating-point/);
  });

  it('uses qualified C division diagnostics', () => {
    const result = detect(
      'int x = 10 / 0;',
      'c'
    );

    expect(result[0].message)
      .toMatch(/integer operands/);
  });
});

describe('C63A - Conservative control-flow diagnostics', () => {
  it('identifies an explicit unbounded while condition', () => {
    expect(
      has('while (true) {}', 'infinite-loop')
    ).toBe(true);
  });

  it('identifies an unbounded for condition', () => {
    expect(
      has('for (;;) {}', 'infinite-loop')
    ).toBe(true);
  });

  it('recognizes Python unbounded conditions', () => {
    expect(
      has(
        'while True:\n    pass',
        'infinite-loop',
        'python'
      )
    ).toBe(true);
  });

  it('does not claim an unbounded condition proves nontermination', () => {
    const result = detect(
      'while (true) { break; }'
    );

    expect(result[0].certainty)
      .toBe('Low');

    expect(result[0].message)
      .toMatch(/depends on its body/);
  });

  it('ignores commented unbounded loops', () => {
    expect(
      has(
        '// while (true) {}',
        'infinite-loop'
      )
    ).toBe(false);
  });

  it('does not classify ordinary bounded loops as unbounded', () => {
    expect(
      has(
        'while (x < n) { x++; }',
        'infinite-loop'
      )
    ).toBe(false);
  });

  it('identifies potentially unreachable Python statements', () => {
    expect(
      has(
        'def f():\n    return 1\n    print(2)',
        'unreachable',
        'python'
      )
    ).toBe(true);
  });

  it('does not flag Python statements after dedenting', () => {
    expect(
      has(
        'def f():\n    return 1\nprint(2)',
        'unreachable',
        'python'
      )
    ).toBe(false);
  });

  it('does not assume C indentation represents control flow', () => {
    expect(
      has(
        'return 1;\nint x = 2;',
        'unreachable',
        'c'
      )
    ).toBe(false);
  });
});

describe('C63A - Quick-fix integrity', () => {
  it('offers the standard I/O include for C', () => {
    const source =
      'int main() { printf("Hello"); }';

    const item = detect(source, 'c')
      .find(item => item.id === 'c-missing-stdio');

    expect(item.quickFix.apply(source))
      .toBe('#include <stdio.h>\n' + source);
  });

  it('does not add a duplicate standard I/O include', () => {
    expect(
      has(
        '#include <stdio.h>\nint main() { printf("x"); }',
        'c-missing-stdio',
        'c'
      )
    ).toBe(false);
  });

  it('supports whitespace in preprocessor directives', () => {
    expect(
      has(
        '# include <stdio.h>\nprintf("x");',
        'c-missing-stdio',
        'c'
      )
    ).toBe(false);
  });

  it('does not treat a commented include as active', () => {
    expect(
      has(
        '// #include <stdio.h>\nprintf("x");',
        'c-missing-stdio',
        'c'
      )
    ).toBe(true);
  });

  it('does not mistake string contents for C I/O calls', () => {
    expect(
      has(
        'char *s = "printf(1)";',
        'c-missing-stdio',
        'c'
      )
    ).toBe(false);
  });

  it('preserves CRLF when applying a C include', () => {
    const source =
      'int main() {\r\nprintf("x");\r\n}';

    const item = detect(source, 'c')
      .find(item => item.id === 'c-missing-stdio');

    expect(item.quickFix.apply(source))
      .toBe('#include <stdio.h>\r\n' + source);
  });

  it('rejects obsolete quick-fix source', () => {
    const source = 'printf("x");';

    const item = detect(source, 'c')
      .find(item => item.id === 'c-missing-stdio');

    const changed = 'printf("changed");';

    expect(item.quickFix.apply(changed))
      .toBe(changed);
  });

  it('offers starter-header replacement for minimal C++', () => {
    const source =
      '#include <bits/stdc++.h>\nint main() { return 0; }';

    const item = detect(source, 'cpp')
      .find(item => item.id === 'cpp-bits-stdcpp');

    expect(item.quickFix.apply(source))
      .toContain('#include <vector>');

    expect(item.quickFix.apply(source))
      .not.toContain('<bits/stdc++.h>');
  });

  it('does not offer an incomplete header replacement for arbitrary C++', () => {
    const source =
      '#include <bits/stdc++.h>\nstd::unordered_map<int, int> data;';

    const item = detect(source, 'cpp')
      .find(item => item.id === 'cpp-bits-stdcpp');

    expect(item).toBeDefined();
    expect(item.quickFix).toBeUndefined();
  });

  it('ignores commented C++ headers', () => {
    expect(
      has(
        '// #include <bits/stdc++.h>',
        'cpp-bits-stdcpp',
        'cpp'
      )
    ).toBe(false);
  });

  it('does not create duplicate Java classes', () => {
    const result = detect(
      'public class Main {}',
      'java',
      'Main.java'
    );

    const item = result.find(
      item => item.id === 'java-missing-main'
    );

    expect(item).toBeDefined();
    expect(item.quickFix).toBeUndefined();
  });

  it('recognizes a conventional Java main method', () => {
    expect(
      has(
        'public class Main { public static void main(String[] args) {} }',
        'java-missing-main',
        'java',
        'Main.java'
      )
    ).toBe(false);
  });

  it('does not require an entrypoint in arbitrary Java class files', () => {
    expect(
      has(
        'public class Helper {}',
        'java-missing-main',
        'java',
        'Helper.java'
      )
    ).toBe(false);
  });
});

describe('C63A - Public detector contract', () => {
  it.each([
    null,
    undefined,
    '',
    '   ',
    42,
    {},
  ])('handles invalid or empty source safely', source => {
    expect(detect(source)).toEqual([]);
  });

  it('does not apply unrelated rules to unsupported languages', () => {
    expect(
      detect(
        'while (true) { x = 10 / 0; }',
        'unknown-language'
      )
    ).toEqual([]);
  });

  it('returns unique finding identifiers', () => {
    const findings = detect(
      'if (a = 1) {} if (b = 2) {}'
    );

    expect(findings.length).toBeGreaterThan(0);

    expect(
      new Set(findings.map(item => item.id)).size
    ).toBe(findings.length);
  });

  it('returns findings in source-line order', () => {
    const findings = detect(
      'let x = 10 / 0;\nif (x = 1) {}'
    );

    expect(findings.map(item => item.line))
      .toEqual([1, 2]);
  });

  it('produces deterministic findings', () => {
    const source =
      'if (x = 1) {}\nwhile (true) {}';

    expect(detect(source))
      .toEqual(detect(source));
  });

  it('preserves the existing presentation contract', () => {
    const item = detect(
      'if (x = 1) {}'
    )[0];

    expect(item).toMatchObject({
      id: expect.any(String),
      line: expect.any(Number),
      category: expect.any(String),
      severity: expect.any(String),
      certainty: expect.any(String),
      message: expect.any(String),
      suggestion: expect.any(String),
    });
  });
});