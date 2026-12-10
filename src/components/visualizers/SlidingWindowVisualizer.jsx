import { memo } from 'react';

const surface =
  'rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white';

const muted = 'text-[#8B949E] light:text-[#656D76]';

const labels = {
  K: 'Target K',
  length: 'Window length',
  entering: 'Last entering value',
  outgoing: 'Last outgoing value',
  zeros: 'Zero count',
  replacements: 'Replacements required',
  missing: 'Missing characters',
  best: 'Best window',
  result: 'Final result',
  matches: 'Match positions',
  required: 'Required frequencies',
  current: 'Current frequencies',
};

function formatLabel(key) {
  return labels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_]/g, ' ')
    .replace(/^./, char => char.toUpperCase());
}

function formatValue(value) {
  if (value === null || value === undefined) return 'None';
  if (value === ' ') return 'Space';
  if (value === '') return 'Empty string';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function ValueDisplay({ value }) {
  if (Array.isArray(value)) {
    return value.length ? (
      <div className="flex flex-wrap gap-1.5">
        {value.map((item, index) => (
          <span key={index}
            className="rounded border border-indigo-500/25 bg-indigo-500/10 px-2 py-1 font-mono text-xs break-all">
            {formatValue(item)}
          </span>
        ))}
      </div>
    ) : <span className={muted}>Empty</span>;
  }

  if (value !== null && typeof value === 'object') {
    return (
      <dl className="space-y-1.5">
        {Object.entries(value).map(([key, item]) => (
          <div key={key} className="flex flex-wrap justify-between gap-2 text-xs">
            <dt className={muted}>{formatLabel(key)}</dt>
            <dd className="font-mono break-all">{formatValue(item)}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return <span className="font-mono break-all">{formatValue(value)}</span>;
}

function FrequencyPanel({ title, frequencies }) {
  return (
    <section className={`${surface} p-3 min-w-0`}>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide">
        {title}
      </h3>
      <div className="flex flex-wrap gap-2">
        {Object.entries(frequencies).map(([key, count]) => (
          <div key={key}
            className="min-w-12 overflow-hidden rounded-lg border border-[#30363D] light:border-[#D0D7DE] text-center">
            <div className="bg-indigo-500/10 px-2 py-1 font-mono text-sm">
              {formatValue(key)}
            </div>
            <div className="px-2 py-1 font-mono text-xs">{count}</div>
          </div>
        ))}
        {!Object.keys(frequencies).length && (
          <p className={`text-xs ${muted}`}>No entries</p>
        )}
      </div>
    </section>
  );
}

function CandidateQueue({ indices, sequence }) {
  return (
    <section className={`${surface} p-4`} aria-label="Candidate queue">
      <h3 className="mb-3 text-sm font-semibold">Candidate queue</h3>

      {indices.length === 0 ? (
        <p className={`text-xs ${muted}`}>Queue is empty</p>
      ) : (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {indices.map((index, position) => (
            <div key={index}
              className="min-w-16 shrink-0 rounded-lg border border-cyan-500/40 bg-cyan-500/10 p-2 text-center">
              <div className="text-[9px] font-mono text-cyan-400 light:text-cyan-700">
                {indices.length === 1 ? 'FRONT / BACK'
                  : position === 0 ? 'FRONT'
                  : position === indices.length - 1 ? 'BACK' : '\u00A0'}
              </div>
              <div className="my-1 font-mono text-lg font-bold">
                {formatValue(sequence[index])}
              </div>
              <div className={`text-[10px] ${muted}`}>Index {index}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

const windowStatuses = {
  building: {
    label: 'Building window',
    style: 'border-blue-500/30 bg-blue-500/10 text-blue-400 light:text-blue-700'
  },
  ready: {
    label: 'Window ready',
    style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 light:text-emerald-700'
  },
  valid: {
    label: 'Valid window',
    style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 light:text-emerald-700'
  },
  invalid: {
    label: 'Constraint not satisfied',
    style: 'border-amber-500/30 bg-amber-500/10 text-amber-400 light:text-amber-700'
  },
  matched: {
    label: 'Pattern matched',
    style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 light:text-emerald-700'
  },
  'not-matched': {
    label: 'Pattern not matched',
    style: 'border-slate-500/30 bg-slate-500/10 text-slate-400 light:text-slate-700'
  },
  completed: {
    label: 'Completed',
    style: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-400 light:text-indigo-700'
  }
};

export const SlidingWindowVisualizer = memo(function SlidingWindowVisualizer({ frame }) {
  if (!frame) return null;

  const { start, end, panel = {} } = frame.metadata;
  const sequence = Array.from(frame.state);
  const status = windowStatuses[panel.status] ||
    (typeof panel.valid === 'boolean'
      ? windowStatuses[panel.valid ? 'valid' : 'invalid']
      : null);

  const specialized = new Set([
    'valid', 'status', 'indices', 'candidates', 'required', 'current', 'result'
  ]);

  const details = Object.entries(panel)
    .filter(([key]) => !specialized.has(key));

  const operation = frame.explanation || 'Window state';

  return (
    <section className="min-w-0 space-y-3" aria-label="Window state">
      <div className={`${surface} p-4 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className={`text-[10px] uppercase tracking-wider ${muted}`}>
              Window visualizer
            </p>
            <h2 className="text-base font-semibold capitalize">{operation}</h2>
          </div>

          {status && (
            <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${status.style}`}>
              {status.label}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-xs">
          <span className={muted}>Bounds: [{start}, {end})</span>
          <span className={muted}>Length: {end - start}</span>
        </div>

        {/* Visual Sliding Window Span Indicator */}
        {sequence.length > 0 && (
          <div className="relative h-2 rounded-full bg-[#0D1117] light:bg-slate-200 overflow-hidden border border-[#2B313A] light:border-slate-300">
            <div
              className="absolute top-0 bottom-0 rounded-full bg-cyan-400/75 light:bg-cyan-600/80 transition-all duration-200 ease-[var(--ease-instrument)]"
              style={{
                left: `${(Math.max(0, start) / sequence.length) * 100}%`,
                width: `${(Math.max(0, Math.min(sequence.length, end) - Math.max(0, start)) / sequence.length) * 100}%`,
              }}
            />
          </div>
        )}

        <div className="flex gap-1.5 overflow-x-auto pb-2">
          {sequence.map((value, index) => {
            const active = index >= start && index < end;
            const best = panel.best &&
              index >= panel.best.start && index < panel.best.end;
            const left = active && index === start;
            const right = active && index === end - 1;

            return (
              <div key={index} className="min-w-12 shrink-0 text-center">
                <div className="h-5 text-[10px] font-mono text-cyan-400 light:text-cyan-700 font-semibold">
                  {left && right ? 'L / R' : left ? 'L' : right ? 'R' : ''}
                </div>

                <div className={`relative flex min-h-14 items-center justify-center rounded-lg border px-2 py-3 font-mono tabular-nums text-sm font-bold transition-all duration-200 ${
                  active
                    ? 'border-cyan-500 bg-cyan-500/15 text-[#E6EDF3] light:text-slate-900 scale-[1.03]'
                    : 'border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-[#8B949E] light:text-slate-600'
                } ${best ? 'ring-1 ring-emerald-500' : ''}`}>
                  {value === ' ' ? '\u2423' : value}
                </div>

                <div className={`mt-1 font-mono text-[10px] ${muted}`}>
                  {index}
                </div>
              </div>
            );
          })}
        </div>

        <div className={`flex flex-wrap gap-4 text-[11px] ${muted}`}>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-cyan-500" />
            Active window
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm border border-emerald-500" />
            Best window
          </span>
          <span>L / R: included boundary elements</span>
        </div>
      </div>

      {details.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {details.map(([key, value]) => (
            <div key={key} className={`${surface} min-w-0 p-3`}>
              <p className={`mb-1 text-[10px] uppercase tracking-wide ${muted}`}>
                {formatLabel(key)}
              </p>
              <ValueDisplay value={value} />
            </div>
          ))}
        </div>
      )}

      {Array.isArray(panel.indices) && (
        <CandidateQueue indices={panel.indices} sequence={sequence} />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {panel.required && (
          <FrequencyPanel title="Required frequencies" frequencies={panel.required} />
        )}
        {panel.current && (
          <FrequencyPanel title="Current frequencies" frequencies={panel.current} />
        )}
      </div>

      {Object.prototype.hasOwnProperty.call(panel, 'result') && (
        <section className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <h3 className="mb-2 text-sm font-semibold text-emerald-400 light:text-emerald-700">
            Final result
          </h3>
          <ValueDisplay value={panel.result} />
        </section>
      )}

      <details className={`${surface} p-3`}>
        <summary className="cursor-pointer text-xs font-semibold">
          Execution statistics
        </summary>
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Object.entries(frame.stats.custom || {}).map(([key, value]) => (
            <div key={key} className="rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] p-2">
              <dt className={`text-[10px] ${muted}`}>{formatLabel(key)}</dt>
              <dd className="font-mono text-sm font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
});