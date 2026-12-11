/**
 * @file experimentExport.js
 * Safe JSON and CSV export builders for P06 Race & Stress-Test Arena.
 * Excludes sensitive user/account fields and neutralizes spreadsheet formula injection.
 */

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Neutralize spreadsheet formula injection in CSV cells.
 */
export function sanitizeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  const safe = FORMULA_PREFIX_RE.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Build a sanitized JSON export object for a race or stress-test report.
 */
export function buildExperimentJsonExport({
  kind,
  algolensVersion = '5.0.0',
  algorithmIds = [],
  distribution,
  seed,
  inputSizes = [],
  repetitions = 1,
  methodology,
  results,
  environment,
}) {
  return JSON.stringify(
    {
      algolensVersion,
      exportedAt: new Date().toISOString(),
      kind,
      algorithmIds,
      distribution,
      seed,
      inputSizes,
      repetitions,
      methodology,
      results,
      timingLimitations:
        'Browser performance.now() resolution is coarsened for security; JS JIT warm-up and GC can introduce variance.',
      environment: {
        runtime: environment?.runtime || 'JavaScript',
        cores: environment?.cores ?? null,
      },
    },
    null,
    2
  );
}

/**
 * Build a sanitized CSV export string from race or stress-test rows.
 */
export function buildExperimentCsvExport({ headers, rows }) {
  const headerLine = headers.map(sanitizeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(sanitizeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\n');
}
