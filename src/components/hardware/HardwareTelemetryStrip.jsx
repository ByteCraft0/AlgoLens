/**
 * @file HardwareTelemetryStrip.jsx
 * Compact hardware telemetry strip displaying simulated memory, stack, and cache metrics.
 * Explicitly displays "Unavailable" for unsupported capabilities rather than fabricating 0.
 */

function TelemetryItem({ label, value, tooltip, accent = 'text-[#E6EDF3] light:text-slate-900' }) {
  const isUnavailable = value === null || value === undefined;
  return (
    <div
      title={tooltip}
      className="h-full rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 px-3 py-2.5 flex flex-col justify-between gap-1 min-w-0"
    >
      <span className="text-[10px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-600 truncate">
        {label}
      </span>
      <span
        className={`text-xs font-mono font-semibold tabular-nums truncate ${
          isUnavailable ? 'text-[#8B949E] light:text-slate-500 italic' : accent
        }`}
      >
        {isUnavailable ? 'Unavailable' : value}
      </span>
    </div>
  );
}

export function HardwareTelemetryStrip({ telemetry, wallClockMs = null }) {
  if (!telemetry) return null;

  return (
    <section aria-label="Simulated hardware telemetry" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-600">
          Simulated Hardware Telemetry (Deterministic Educational Model)
        </span>
        {wallClockMs !== null && (
          <span
            className="text-[11px] font-mono text-[#8B949E] light:text-slate-600"
            title="Measured browser wall-clock time for frame generation, kept separate from simulated hardware counters."
          >
            Browser trace time: <strong className="text-[#E6EDF3] light:text-slate-900">{wallClockMs} ms</strong>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 min-[400px]:grid-cols-2 md:grid-cols-4 2xl:grid-cols-8 gap-2.5 items-stretch">
        <TelemetryItem
          label="Mem Reads"
          value={telemetry.reads}
          accent="text-cyan-400 light:text-cyan-700"
          tooltip="Simulated memory read accesses recorded up to the current playback step."
        />
        <TelemetryItem
          label="Mem Writes"
          value={telemetry.writes}
          accent="text-amber-400 light:text-amber-700"
          tooltip="Simulated memory write operations recorded up to the current playback step."
        />
        <TelemetryItem
          label="Allocated"
          value={telemetry.allocatedBytes !== null ? `${telemetry.allocatedBytes} B` : null}
          tooltip="Currently active simulated bytes across DATA, HEAP, and STACK."
        />
        <TelemetryItem
          label="Peak Bytes"
          value={telemetry.peakAllocatedBytes !== null ? `${telemetry.peakAllocatedBytes} B` : null}
          tooltip="Maximum simultaneous simulated bytes allocated during execution."
        />
        <TelemetryItem
          label="Allocs / Frees"
          value={
            telemetry.allocationCount !== null
              ? `${telemetry.allocationCount} / ${telemetry.deallocationCount ?? 0}`
              : null
          }
          tooltip="Simulated block allocations vs explicit deallocations."
        />
        <TelemetryItem
          label="Stack Depth"
          value={
            telemetry.currentStackDepth !== null
              ? `${telemetry.currentStackDepth} (max ${telemetry.maxStackDepth})`
              : null
          }
          accent="text-indigo-400 light:text-indigo-700"
          tooltip="Current and maximum active call-stack depth (Unavailable for iterative-only traces)."
        />
        <TelemetryItem
          label="Cache Hits / Misses"
          value={
            telemetry.cacheHits !== null
              ? `${telemetry.cacheHits} / ${telemetry.cacheMisses}`
              : null
          }
          accent="text-emerald-400 light:text-emerald-700"
          tooltip="Simulated CPU cache hits vs misses under the selected cache configuration."
        />
        <TelemetryItem
          label="Cache Hit Rate"
          value={
            telemetry.cacheHitRate === null || telemetry.cacheHitRate === undefined
              ? null
              : telemetry.cacheHits === 0 && telemetry.cacheMisses === 0
                ? 'N/A'
                : `${telemetry.cacheHitRate}%`
          }
          accent="text-emerald-400 light:text-emerald-700"
          tooltip="Percentage of simulated memory accesses resolved in the simulated cache (N/A before any cache access)."
        />
      </div>
    </section>
  );
}
