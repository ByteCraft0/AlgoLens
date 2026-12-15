import { maskSource } from './sourceLexicalMask.js';

/**
 * @file complexityAnalyzer.js
 * Deterministic local static complexity analyzer for AlgoLens (P07.8).
 * Distinguishes verified structural facts, estimated complexity, and explicit assumptions.
 * Returns 'Unknown' when a source pattern cannot be classified reliably.
 */

const COMPLEXITY_CLASSES = Object.freeze({
  CONSTANT: 'O(1)',
  LOGARITHMIC: 'O(log n)',
  LINEAR: 'O(n)',
  LINEARITHMIC: 'O(n log n)',
  QUADRATIC: 'O(n²)',
  CUBIC: 'O(n³)',
  EXPONENTIAL: 'O(2^n)',
  UNKNOWN: 'Unknown',
});

function stripStringsAndComments(source, languageId) {
  return maskSource(source, languageId)
    .split(/\r\n|\r|\n/);
}

function readLoopBody(lines, index, languageId) {
  const line = lines[index];

  if (languageId === 'python') {
    const indentation =
      line.match(/^[ \t]*/)[0].length;

    const body = [];

    for (
      let cursor = index + 1;
      cursor < lines.length;
      cursor += 1
    ) {
      const current = lines[cursor];

      if (!current.trim()) continue;

      const currentIndentation =
        current.match(/^[ \t]*/)[0].length;

      if (currentIndentation <= indentation) {
        break;
      }

      body.push(current);
    }

    return body.join('\n');
  }

  const opening = line.indexOf('{');

  // Do not inspect unrelated subsequent statements
  // when a braced loop body cannot be established.
  if (opening < 0) return '';

  let depth = 0;
  let body = '';

  for (
    let row = index;
    row < lines.length;
    row += 1
  ) {
    const current = lines[row];

    const begin = row === index
      ? opening
      : 0;

    for (
      let cursor = begin;
      cursor < current.length;
      cursor += 1
    ) {
      const ch = current[cursor];

      if (ch === '{') {
        depth += 1;
      }

      if (ch === '}') {
        depth -= 1;

        if (depth === 0) return body;
      }

      body += ch;
    }

    body += '\n';
  }

  return body;
}

function classifyLoopHeader(
  headerText,
  bodyWindow = '',
  languageId = 'js-subset'
) {
  const unknown = {
    kind: 'unknown',
    reason:
      'Loop progression or termination could not be established.',
  };

  // Recognize bounded Python range expressions.
  if (languageId === 'python') {
    const range =
      /^\s*for\s+\w+\s+in\s+range\s*\(\s*([^(),]+)\s*\)\s*:/.exec(
        headerText
      );

    if (range) {
      const bound = range[1].trim();

      if (/^\d+$/.test(bound)) {
        return {
          kind: 'constant',
          reason: 'Fixed numeric range bound.',
        };
      }

      if (/^[A-Za-z_]\w*$/.test(bound)) {
        return {
          kind: 'linear',
          reason:
            'Assumes range bound scales linearly with input.',
        };
      }

      return unknown;
    }

    const iterable =
      /^\s*for\s+\w+\s+in\s+([A-Za-z_]\w*)\s*:/.exec(
        headerText
      );

    if (iterable) {
      return {
        kind: 'linear',
        reason:
          'Assumes one iteration per collection element.',
      };
    }
  }

  // Recognize canonical C-family and JS for-loops.
  const cFor =
    /^\s*for\s*\(([^;]*);([^;]*);([^)]*)\)/.exec(
      headerText
    );

  if (cFor) {
    const condition = cFor[2].trim();
    const update = cFor[3].trim();

    const comparison =
      /^([A-Za-z_]\w*)\s*(?:<=|>=|<|>)\s*(.+)$/.exec(
        condition
      );

    if (!comparison) return unknown;

    const variable = comparison[1];
    const bound = comparison[2].trim();

    const multiplicative =
      new RegExp(
        `^${variable}\\s*(?:\\*=|/=)\\s*[2-9]\\d*$`
      );

    if (multiplicative.test(update)) {
      return {
        kind: /^\d+$/.test(bound)
          ? 'constant'
          : 'logarithmic',
        reason:
          'Recognized multiplicative loop progression; assumes valid initial value and terminating direction.',
      };
    }

    const additive =
      new RegExp(
        `^(?:${variable}(?:\\+\\+|--)|(?:\\+\\+|--)${variable}|${variable}\\s*(?:\\+=|-=)\\s*[1-9]\\d*)$`
      );

    if (!additive.test(update)) {
      return unknown;
    }

    if (/^\d+$/.test(bound)) {
      const initializer =
        cFor[1].trim();

      if (
        new RegExp(
          `\\b${variable}\\s*=\\s*-?\\d+$`
        ).test(initializer)
      ) {
        return {
          kind: 'constant',
          reason:
            'Recognized fixed initial value and numeric bound; assumes terminating direction.',
        };
      }

      return unknown;
    }

    if (
      /^[A-Za-z_]\w*(?:\.length)?(?:\s*-\s*\d+)?$/.test(
        bound
      )
    ) {
      return {
        kind: 'linear',
        reason:
          'Recognized additive progression toward an input-dependent bound.',
      };
    }

    return unknown;
  }

  if (/^\s*while\b/.test(headerText)) {
    // Require both a midpoint computation and actual
    // search-bound updates for a binary-search estimate.
    const hasMidpoint =
      /\bmid\s*=\s*(?:Math\.floor\s*\()?\s*\(?\s*lo\s*\+\s*hi\s*\)?\s*\/\s*2\b/.test(
        bodyWindow
      );

    const updatesLower =
      /\blo\s*=\s*mid\s*\+\s*1\b/.test(
        bodyWindow
      );

    const updatesUpper =
      /\bhi\s*=\s*mid\s*-\s*1\b/.test(
        bodyWindow
      );

    if (
      /\blo\s*<=?\s*hi\b/.test(headerText) &&
      hasMidpoint &&
      updatesLower &&
      updatesUpper
    ) {
      return {
        kind: 'logarithmic',
        reason:
          'Recognized midpoint calculation and shrinking search bounds.',
      };
    }

    const comparison =
      /\bwhile\s*\(?\s*([A-Za-z_]\w*)\s*(?:<=|>=|<|>|!=)\s*(?:[A-Za-z_]\w*|\d+)/.exec(
        headerText
      );

    if (!comparison) return unknown;

    const variable = comparison[1];

    const logarithmicUpdate =
      new RegExp(
        `\\b${variable}\\s*(?:\\*=|/=|//=)\\s*[2-9]\\d*\\b`
      );

    if (logarithmicUpdate.test(bodyWindow)) {
      return {
        kind: 'logarithmic',
        reason:
          'Recognized multiplicative update of the condition variable.',
      };
    }

    const linearUpdate =
      new RegExp(
        `(?:\\b${variable}\\s*(?:\\+\\+|--|\\+=\\s*[1-9]\\d*|-=\\s*[1-9]\\d*)|(?:\\+\\+|--)\\s*${variable}\\b)`
      );

    if (linearUpdate.test(bodyWindow)) {
      return {
        kind: 'linear',
        reason:
          'Recognized additive update of the condition variable.',
      };
    }
  }

  return unknown;
}

function formatLoopComplexity(
  linear,
  logarithmic
) {
  if (linear === 0 && logarithmic === 0) {
    return 'O(1)';
  }

  const superscript = number =>
    String(number)
      .split('')
      .map(digit => '0123456789'.includes(digit)
        ? '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]
        : digit)
      .join('');

  const polynomial =
    linear === 0
      ? ''
      : linear === 1
        ? 'n'
        : `n${superscript(linear)}`;

  const logFactor =
    logarithmic === 0
      ? ''
      : logarithmic === 1
        ? 'log n'
        : `log${superscript(logarithmic)} n`;

  return `O(${[polynomial, logFactor]
    .filter(Boolean)
    .join(' ')})`;
}

function detectKnownSortCalls(cleanLines) {
  const matches = [];
  cleanLines.forEach((line, idx) => {
    if (/\b(std::sort|Arrays\.sort|Collections\.sort|sorted\s*\(|\.sort\s*\(|qsort\s*\()/.test(line)) {
      matches.push({ line: idx + 1, text: line.trim() });
    }
  });
  return matches;
}

function extractFunctionBodies(lines, languageId) {
  const functions = [];

  for (
    let index = 0;
    index < lines.length;
    index += 1
  ) {
    const line = lines[index];

    const pattern =
      languageId === 'python'
        ? /^\s*def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:/
        : /\b(?:function|int|long|void|double|float|bool|boolean|auto|String)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/;

    const match = pattern.exec(line);

    if (!match) continue;

    const name = match[1];

    const parameters = match[2]
      .split(',')
      .map(parameter => {
        const identifiers =
          parameter.trim().match(/[A-Za-z_]\w*/g);

        return identifiers?.at(-1) ?? null;
      })
      .filter(Boolean);

    let body = '';

    if (languageId === 'python') {
      const indent =
        line.match(/^[ \t]*/)[0].length;

      for (
        let cursor = index + 1;
        cursor < lines.length;
        cursor += 1
      ) {
        const next = lines[cursor];

        if (!next.trim()) continue;

        const nextIndent =
          next.match(/^[ \t]*/)[0].length;

        if (nextIndent <= indent) break;

        body += next + '\n';
      }
    } else {
      const opening =
        line.indexOf('{', match.index);

      let depth = 0;
      let completed = false;

      for (
        let row = index;
        row < lines.length && !completed;
        row += 1
      ) {
        const current = lines[row];

        for (
          let cursor = row === index ? opening : 0;
          cursor < current.length;
          cursor += 1
        ) {
          const character = current[cursor];

          if (character === '{') depth += 1;

          if (character === '}') {
            depth -= 1;

            if (depth === 0) {
              completed = true;
              break;
            }
          }

          if (depth > 0) body += character;
        }

        body += '\n';
      }

      if (!completed) continue;
    }

    functions.push({
      name,
      parameters,
      line: index + 1,
      body,
    });
  }

  return functions;
}

function detectFunctionsAndRecursion(
  cleanLines,
  languageId
) {
  const functions = extractFunctionBodies(
    cleanLines,
    languageId
  );

  const recursive = [];

  for (const fn of functions) {
    const pattern = new RegExp(
      `\\b${fn.name}\\s*\\(`,
      'g'
    );

    const calls = [];

    for (const match of fn.body.matchAll(pattern)) {
      const opening =
        match.index +
        match[0].lastIndexOf('(');

      let depth = 0;
      let closing = -1;

      for (
        let cursor = opening;
        cursor < fn.body.length;
        cursor += 1
      ) {
        const character = fn.body[cursor];

        if (character === '(') {
          depth += 1;
        } else if (character === ')') {
          depth -= 1;

          if (depth === 0) {
            closing = cursor;
            break;
          }
        }
      }

      if (closing < 0) {
        calls.push('[Unresolved recursive arguments]');
        continue;
      }

      calls.push(
        fn.body.slice(
          opening + 1,
          closing
        ).trim()
      );
    }

    if (calls.length === 0) continue;

    const parameter =
      fn.parameters.length === 1
        ? fn.parameters[0]
        : null;

    let progression = 'unknown';

    if (parameter) {
      const subtract = new RegExp(
        `^${parameter}\\s*-\\s*[1-9]\\d*$`
      );

      const halve = new RegExp(
        `^${parameter}\\s*(?:(?:/|//)\\s*2|>>\\s*1)$`
      );

      if (
        calls.every(argument =>
          subtract.test(argument)
        )
      ) {
        progression = 'decrement';
      } else if (
        calls.every(argument =>
          halve.test(argument)
        )
      ) {
        progression = 'halving';
      }
    }

    recursive.push({
      ...fn,
      callCount: calls.length,
      progression,

      hasBaseCase:
        /\bif\b/.test(fn.body) &&
        /\breturn\b/.test(fn.body),

      hasAdditionalWork:
        /\b(?:for|while)\b/.test(fn.body) ||
        /\b(?:sort|sorted|malloc|calloc)\s*\(/.test(
          fn.body
        ),

      hasCachePattern:
        /\b(?:memo|cache|dp|visited)\b/i.test(
          fn.body
        ),
    });
  }

  return recursive;
}

function estimateAuxiliarySpace(cleanLines) {
  const source = cleanLines.join('\n');

  const dynamicAllocation =
    /\b(?:malloc|calloc|realloc|new|ArrayList|HashMap|HashSet|std::vector|std::unordered_map|std::set|dict|list|set)\b/;

  const arrayDeclaration =
    /\b(?:int|long|double|float|char|bool)\s+\w+\s*\[\s*[A-Za-z_]\w*\s*\]/;

  const growingCollection =
    /\.(?:push|append|insert|add|extend)\s*\(/;

  if (
    dynamicAllocation.test(source) ||
    arrayDeclaration.test(source) ||
    growingCollection.test(source)
  ) {
    return {
      complexity: 'Unknown',
      reason:
        'Allocation size, collection growth, and object lifetimes require further analysis.',
    };
  }

  return {
    complexity: 'O(1)',
    reason:
      'Assumes no unrecognized input-dependent allocations or growing collections.',
  };
}

export function analyzeComplexity(source, languageId = 'js-subset') {
  const raw =
    typeof source === 'string'
      ? source
      : '';

  const supportedLanguage = [
    'js-subset',
    'c',
    'cpp',
    'python',
    'java',
  ].includes(languageId);

  if (!raw.trim() || !supportedLanguage) {
    return {
      supported: false,
      timeComplexity: {
        best: COMPLEXITY_CLASSES.UNKNOWN,
        average: COMPLEXITY_CLASSES.UNKNOWN,
        worst: COMPLEXITY_CLASSES.UNKNOWN,
      },
      auxiliarySpace: COMPLEXITY_CLASSES.UNKNOWN,
      recursionDepth: 'None',
      confidence: 'Unknown',
      facts: [],
      assumptions: [],
      warnings: [supportedLanguage ? 'No source code provided to analyze.' : 'Unsupported language for static complexity analysis.'],
      evidenceLines: [],
      rules: [],
    };
  }

  const cleanLines = stripStringsAndComments(raw, languageId);
  const sortCalls = detectKnownSortCalls(cleanLines);
  const recursiveFns = detectFunctionsAndRecursion(cleanLines, languageId);

  // Track loop nesting depth using indentation (Python) or brace depth (C-family/JS)
  const loopStack = [];
  let dominantLoop = {
    linear: 0,
    logarithmic: 0,
  };

  let hasUnknownLoop = false;
  const evidenceLines = [];
  const rules = [];
  const facts = [];
  const assumptions = [];
  const warnings = [];

  let braceDepth = 0;
  for (let i = 0; i < cleanLines.length; i += 1) {
    const line = cleanLines[i];
    const trimmed = line.trim();
    if (!trimmed) continue;

    const indent = line.match(/^(\s*)/)[1].length;
    if (languageId === 'python') {
      while (loopStack.length > 0 && indent <= loopStack[loopStack.length - 1].indent) {
        loopStack.pop();
      }
    } else {
      while (loopStack.length > 0 && braceDepth < loopStack[loopStack.length - 1].depth) {
        loopStack.pop();
      }
    }

    const isLoop = /^\s*(for|while)\b/.test(line);
    if (isLoop) {
      const bodyWindow = readLoopBody(
        cleanLines,
        i,
        languageId
      );

      const info = classifyLoopHeader(
        trimmed,
        bodyWindow,
        languageId
      );

      if (info.kind === 'unknown') {
        hasUnknownLoop = true;
      }

      evidenceLines.push({ line: i + 1, snippet: trimmed, role: `${info.kind} loop` });
      rules.push(`Line ${i + 1}: ${info.reason}`);
      loopStack.push({
        line: i + 1,
        kind: info.kind,
        indent,
        depth: braceDepth + 1,
      });
      const linearCount = loopStack.filter(
        loop => loop.kind === 'linear'
      ).length;

      const logarithmicCount = loopStack.filter(
        loop => loop.kind === 'logarithmic'
      ).length;


      if (
        linearCount > dominantLoop.linear ||
        (
          linearCount === dominantLoop.linear &&
          logarithmicCount > dominantLoop.logarithmic
        )
      ) {
        dominantLoop = {
          linear: linearCount,
          logarithmic: logarithmicCount,
        };
      }
    }

    if (languageId !== 'python') {
      for (const ch of trimmed) {
        if (ch === '{') braceDepth += 1;
        else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
      }
    }
  }

  const allocation = estimateAuxiliarySpace(cleanLines);

  let worst = COMPLEXITY_CLASSES.CONSTANT;
  let best = COMPLEXITY_CLASSES.CONSTANT;
  let average = COMPLEXITY_CLASSES.CONSTANT;
  let auxSpace = allocation.complexity;
  assumptions.push(allocation.reason);
  let recursionDepth = 'None';
  let confidence = 'High';

  if (recursiveFns.length > 0) {
    best = COMPLEXITY_CLASSES.UNKNOWN;
    average = COMPLEXITY_CLASSES.UNKNOWN;
    worst = COMPLEXITY_CLASSES.UNKNOWN;

    recursionDepth = 'Unknown';
    auxSpace = COMPLEXITY_CLASSES.UNKNOWN;
    confidence = 'Unknown';

    for (const rec of recursiveFns) {
      evidenceLines.push({
        line: rec.line,
        snippet: `recursive ${rec.name}()`,
        role: 'recursion',
      });

      facts.push(
        `Detected ${rec.callCount} syntactic self-call site(s) in "${rec.name}".`
      );
    }

    const rec = recursiveFns[0];

    if (
      recursiveFns.length !== 1 ||
      !rec.hasBaseCase ||
      rec.hasAdditionalWork ||
      rec.hasCachePattern ||
      hasUnknownLoop ||
      rec.progression === 'unknown'
    ) {
      warnings.push(
        'The recurrence, base case, per-call work, or caching behavior could not be established reliably.'
      );
    } else if (
      rec.callCount === 1 &&
      rec.progression === 'decrement'
    ) {
      worst = COMPLEXITY_CLASSES.LINEAR;
      recursionDepth = 'O(n)';
      confidence = 'Medium';
    } else if (
      rec.callCount === 1 &&
      rec.progression === 'halving'
    ) {
      worst = COMPLEXITY_CLASSES.LOGARITHMIC;
      recursionDepth = 'O(log n)';
      confidence = 'Medium';
    } else if (
      rec.callCount === 2 &&
      rec.progression === 'halving'
    ) {
      worst = COMPLEXITY_CLASSES.LINEAR;
      recursionDepth = 'O(log n)';
      confidence = 'Medium';

      assumptions.push(
        'Models the recurrence as T(n) = 2T(n/2) + O(1).'
      );
    } else if (
      rec.callCount === 2 &&
      rec.progression === 'decrement'
    ) {
      worst = COMPLEXITY_CLASSES.EXPONENTIAL;
      recursionDepth = 'O(n)';
      confidence = 'Medium';

      assumptions.push(
        'O(2^n) is a conservative upper bound on the recognized binary recursion tree.'
      );
    }

    if (worst !== COMPLEXITY_CLASSES.UNKNOWN) {
      assumptions.push(
        'Assumes a reachable base case, decreasing problem size, constant-time local work, and the recognized self-call structure.'
      );

      if (allocation.complexity === 'O(1)') {
        auxSpace = recursionDepth;
      }
    }

    if (worst === COMPLEXITY_CLASSES.UNKNOWN) {
      warnings.push(
        'A reliable complexity class could not be inferred for this recursive source.'
      );
    }
  } else if (hasUnknownLoop) {
    worst = COMPLEXITY_CLASSES.UNKNOWN;
    best = COMPLEXITY_CLASSES.UNKNOWN;
    average = COMPLEXITY_CLASSES.UNKNOWN;
    confidence = 'Unknown';

    warnings.push(
      'At least one loop has unrecognized progression or termination.'
    );
  } else if (
    sortCalls.length > 0 &&
    (
      dominantLoop.linear > 0 ||
      dominantLoop.logarithmic > 0
    )
  ) {
    worst = COMPLEXITY_CLASSES.UNKNOWN;
    best = COMPLEXITY_CLASSES.UNKNOWN;
    average = COMPLEXITY_CLASSES.UNKNOWN;
    confidence = 'Unknown';

    warnings.push(
      'Combined loop and library sort complexity requires call-site analysis.'
    );
  } else if (sortCalls.length > 0) {
    worst = COMPLEXITY_CLASSES.LINEARITHMIC;
    best = COMPLEXITY_CLASSES.UNKNOWN;
    average = COMPLEXITY_CLASSES.UNKNOWN;
    confidence = 'Medium';

    sortCalls.forEach(call =>
      evidenceLines.push({
        line: call.line,
        snippet: call.text,
        role: 'library sort',
      })
    );

    assumptions.push(
      'Assumes conventional comparison-based sorting of n elements.'
    );
  } else if (
    dominantLoop.linear > 0 ||
    dominantLoop.logarithmic > 0
  ) {
    worst = formatLoopComplexity(
      dominantLoop.linear,
      dominantLoop.logarithmic
    );

    best = COMPLEXITY_CLASSES.UNKNOWN;
    average = COMPLEXITY_CLASSES.UNKNOWN;

    confidence = 'Medium';

    facts.push(
      `Dominant recognized loop nesting: ${dominantLoop.linear} linear and ${dominantLoop.logarithmic} logarithmic factors.`
    );

    assumptions.push(
      'Assumes terminating loops, input-dependent bounds of comparable size, and constant-time body operations.'
    );

    warnings.push(
      'Best and average case require additional control-flow and input-distribution analysis.'
    );
  } else {
    facts.push(
      'No input-dependent loop cost was recognized.'
    );

    assumptions.push(
      'Assumes other executed operations have constant cost.'
    );

    confidence = 'Medium';
  }

  return {
    supported: true,
    timeComplexity: { best, average, worst },
    auxiliarySpace: auxSpace,
    recursionDepth,
    confidence,
    facts,
    assumptions,
    warnings,
    evidenceLines,
    rules,
    disclaimer: 'Static heuristic estimate based on recognized syntactic patterns; not a formal proof.',
  };
}
