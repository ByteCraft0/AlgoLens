import { maskSource } from './sourceLexicalMask.js';

const SUPPORTED_LANGUAGES = new Set([
  'js-subset',
  'c',
  'cpp',
  'python',
  'java',
]);

function lineAt(source, position) {
  return source
    .slice(0, position)
    .split(/\r\n|\r|\n/).length;
}

function finding(
  id,
  line,
  message,
  suggestion,
  options = {}
) {
  return {
    id,
    category: 'Potential Bug',
    severity: 'warning',
    certainty: 'Medium',
    line,
    message,
    suggestion,
    ...options,
  };
}

function matchingParenthesis(text, start) {
  let depth = 0;

  for (
    let index = start;
    index < text.length;
    index += 1
  ) {
    if (text[index] === '(') {
      depth += 1;
    } else if (text[index] === ')') {
      depth -= 1;

      if (depth === 0) return index;
    }
  }

  return -1;
}

function detectAssignments(
  clean,
  languageId
) {
  if (languageId === 'python') return [];

  const findings = [];

  const condition =
    /\b(?:if|while)\s*\(/g;

  for (const match of clean.matchAll(condition)) {
    const open =
      match.index + match[0].lastIndexOf('(');

    const close =
      matchingParenthesis(clean, open);

    if (close < 0) continue;

    const body = clean.slice(open + 1, close);

    const assignment =
      /(^|[^=!<>+\-*/%&|^])=(?!=|>)/.exec(body);

    if (!assignment) continue;

    const position =
      open + 1 +
      assignment.index +
      assignment[1].length;

    const line = lineAt(clean, position);

    const comparison =
      languageId === 'js-subset'
        ? '== or ==='
        : '==';

    findings.push(
      finding(
        `assign-in-cond-${line}`,
        line,
        'Assignment (=) inside condition; check whether the assignment is intentional.',
        `Use ${comparison} if a comparison was intended.`
      )
    );
  }

  return findings;
}

function detectZeroDivision(
  clean,
  languageId
) {
  const findings = [];

  // Restrict detection to standalone zero literals.
  const zeroLiteral =
    /\/\s*(?:0+(?:\.0*)?|\.0+)(?![\w.])(?=\s*(?:[;,)\]}\r\n]|$))/g;

  const reportedLines = new Set();

  for (const match of clean.matchAll(zeroLiteral)) {
    const previous = clean[match.index - 1];

    if (previous === '/') continue;

    const line = lineAt(clean, match.index);

    if (reportedLines.has(line)) continue;

    reportedLines.add(line);

    const message =
      languageId === 'js-subset'
        ? 'Division by numeric zero can produce Infinity or NaN in JavaScript.'
        : languageId === 'python'
          ? 'Division by literal zero raises ZeroDivisionError in Python when evaluated.'
          : languageId === 'java'
            ? 'Division by zero is invalid for integer division; floating-point division has different semantics.'
            : 'Division by zero can be undefined for integer operands; floating-point behavior depends on the type and environment.';

    findings.push(
      finding(
        `div-zero-${line}`,
        line,
        message,
        'Validate the denominator and consider the operand types before dividing.',
        {
          severity:
            languageId === 'python'
              ? 'error'
              : 'warning',
          certainty: 'High',
        }
      )
    );
  }

  return findings;
}

function detectUnboundedLoops(
  clean,
  languageId
) {
  const findings = [];

  const pattern =
    languageId === 'python'
      ? /^\s*while\s+True\s*:/gm
      : /\b(?:while\s*\(\s*(?:true|1)\s*\)|for\s*\(\s*;\s*;\s*\))/g;

  for (const match of clean.matchAll(pattern)) {
    const line = lineAt(
      clean,
      match.index +
        match[0].search(/\S/)
    );

    findings.push(
      finding(
        `infinite-loop-${line}`,
        line,
        'Loop has no explicit finite condition; termination depends on its body.',
        'Verify that a reachable exit condition exists, or confirm that continuous execution is intentional.',
        {
          certainty: 'Low',
        }
      )
    );
  }

  return findings;
}

function detectPythonUnreachable(clean) {
  const lines = clean.split(/\r\n|\r|\n/);
  const findings = [];

  for (
    let index = 0;
    index < lines.length - 1;
    index += 1
  ) {
    const current = lines[index];

    if (
      !/^[ \t]+return(?:\s+[^;]+)?\s*$/.test(
        current
      )
    ) continue;

    const next = lines[index + 1];

    if (
      !next.trim() ||
      /^\s*(?:else|elif|except|finally|case)\b/.test(
        next
      )
    ) continue;

    const indent =
      current.match(/^[ \t]*/)[0];

    const nextIndent =
      next.match(/^[ \t]*/)[0];

    if (indent !== nextIndent) continue;

    findings.push(
      finding(
        `unreachable-${index + 2}`,
        index + 2,
        'Statement following return at the same indentation may be unreachable.',
        'Review the surrounding control flow before moving or removing this statement.',
        {
          category: 'Educational Suggestion',
          severity: 'info',
          certainty: 'Medium',
        }
      )
    );
  }

  return findings;
}

function guardedFix(
  original,
  title,
  transform
) {
  return {
    title,

    apply(current) {
      if (
        typeof current !== 'string' ||
        current !== original
      ) return current;

      return transform(current);
    },
  };
}

export function detectEducationalBugs(
  source,
  languageId = 'js-subset',
  filename = ''
) {
  if (
    typeof source !== 'string' ||
    !source.trim() ||
    !SUPPORTED_LANGUAGES.has(languageId)
  ) return [];

  const clean =
    maskSource(source, languageId);

  const findings = [
    ...detectAssignments(clean, languageId),
    ...detectZeroDivision(clean, languageId),
    ...detectUnboundedLoops(clean, languageId),
  ];

  if (languageId === 'python') {
    findings.push(
      ...detectPythonUnreachable(clean)
    );
  }

  if (languageId === 'c') {
    const call =
      /\b(?:printf|scanf)\s*\(/.exec(clean);

    const include =
      /^\s*#\s*include\s*<stdio\.h>/m.test(
        clean
      );

    // Quoted headers may legitimately supply declarations.
    const hasQuotedInclude =
      /^[ \t]*#[ \t]*include[ \t]*"/m.test(
        source
      );

    if (call && !include && !hasQuotedInclude) {
      findings.push(
        finding(
          'c-missing-stdio',
          lineAt(clean, call.index),
          'Standard I/O call detected without a visible <stdio.h> include.',
          'Check whether the required declaration is supplied by this file or another header.',
          {
            category: 'Static Analysis',

            quickFix: guardedFix(
              source,
              'Add #include <stdio.h>',
              current => {
                const newline =
                  current.includes('\r\n')
                    ? '\r\n'
                    : '\n';

                return (
                  '#include <stdio.h>' +
                  newline +
                  current
                );
              }
            ),
          }
        )
      );
    }
  }

  if (languageId === 'cpp') {
    const include =
      /^[ \t]*#[ \t]*include[ \t]*<bits\/stdc\+\+\.h>/m.exec(
        clean
      );

    if (include) {
      const item = finding(
        'cpp-bits-stdcpp',
        lineAt(clean, include.index),
        '<bits/stdc++.h> is a non-standard GCC-specific header and may be unavailable in Clang-based environments.',
        'Replace it with the standard headers actually required by your program.',
        {
          category: 'Static Analysis',
          certainty: 'High',
        }
      );

      // Only offer the starter-header replacement for
      // a recognized minimal program. Arbitrary C++
      // sources require dependency-aware analysis.
      const remaining =
        clean.slice(0, include.index) +
        clean.slice(
          include.index + include[0].length
        );

      if (
        /^\s*int\s+main\s*\(\s*(?:void)?\s*\)\s*\{\s*return\s+0\s*;\s*\}\s*$/.test(
          remaining
        )
      ) {
        item.quickFix = guardedFix(
          source,
          'Replace with standard starter headers',
          current => {
            const newline =
              current.includes('\r\n')
                ? '\r\n'
                : '\n';

            return (
              current.slice(0, include.index) +
              [
                '#include <algorithm>',
                '#include <iostream>',
                '#include <vector>',
              ].join(newline) +
              current.slice(
                include.index + include[0].length
              )
            );
          }
        );
      }

      findings.push(item);
    }
  }

  if (
    languageId === 'java' &&
    filename === 'Main.java' &&
    !/\bpublic\s+static\s+void\s+main\s*\(/.test(
      clean
    )
  ) {
    findings.push(
      finding(
        'java-missing-main',
        1,
        'No conventional public static void main entrypoint was detected in Main.java.',
        'If this file is the application entrypoint, add a main method inside the appropriate class.',
        {
          category: 'Static Analysis',
          severity: 'info',
        }
      )
    );
  }

  // Different patterns may detect the same source
  // location. Preserve stable, unique finding IDs.
  return Array.from(
    new Map(
      findings.map(item => [item.id, item])
    ).values()
  ).sort((a, b) => a.line - b.line);
}