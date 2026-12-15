import { useId, useState } from 'react';
import { ChevronDown, ChevronRight, Cpu, Info, Play, ShieldAlert } from 'lucide-react';
import { JAVA_EDUCATIONAL_CAPABILITIES } from '../../execution/languageCapabilities.js';

const RECOMMENDED_JAVA_EXAMPLES = [
  {
    id: 'binary-search',
    label: 'Binary Search',
    code: `public class Main {
  static int binarySearch(int[] arr, int target) {
    int lo = 0, hi = arr.length - 1;
    while (lo <= hi) {
      int mid = lo + (hi - lo) / 2;
      if (arr[mid] == target) return mid;
      if (arr[mid] < target) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  }

  public static void main(String[] args) {
    int[] arr = {2, 5, 8, 12, 16, 23, 38};
    System.out.println("Index of 16: " + binarySearch(arr, 16));
  }
}
`,
  },
  {
    id: 'bfs-queue',
    label: 'BFS (ArrayDeque)',
    code: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    int[][] adj = {{1, 2}, {0, 3}, {0, 3}, {1, 2}};
    boolean[] vis = new boolean[4];
    Queue<Integer> q = new ArrayDeque<>();
    q.add(0);
    vis[0] = true;
    while (!q.isEmpty()) {
      int u = q.poll();
      System.out.print(u + " ");
      for (int v : adj[u]) {
        if (!vis[v]) {
          vis[v] = true;
          q.add(v);
        }
      }
    }
    System.out.println();
  }
}
`,
  },
  {
    id: 'hashmap-freq',
    label: 'HashMap Frequency',
    code: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    String[] words = {"algo", "lens", "algo", "java", "lens", "algo"};
    HashMap<String, Integer> freq = new HashMap<>();
    for (String w : words) {
      freq.put(w, freq.getOrDefault(w, 0) + 1);
    }
    System.out.println("algo -> " + freq.get("algo"));
    System.out.println("unique -> " + freq.size());
  }
}
`,
  },
];

export function JavaRuntimeInfoPanel({
  runtimeStatus = 'ready',
  onLoadExample,
}) {
  const [expanded, setExpanded] = useState(false);
  const [showFeatures, setShowFeatures] = useState(true);
  const [showLimitations, setShowLimitations] = useState(false);
  const panelId = useId();
  const featuresId = useId();
  const limitationsId = useId();

  const { runtimeName, description, supportedFeatures, limitations, resourceLimits } =
    JAVA_EDUCATIONAL_CAPABILITIES;
  const isReady = runtimeStatus === 'ready';

  return (
    <section
      aria-label="Java Runtime Information"
      className="border-b border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-slate-50 px-3 py-2 text-xs text-slate-200 light:text-slate-800"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Info className="w-4 h-4 text-sky-400 light:text-sky-600 shrink-0" aria-hidden="true" />
          <span className="font-semibold truncate">{runtimeName}</span>
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium ${
              isReady
                ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-700/50 light:bg-emerald-50 light:text-emerald-700 light:border-emerald-300'
                : 'bg-amber-950/70 text-amber-300 border border-amber-700/50 light:bg-amber-50 light:text-amber-700 light:border-amber-300'
            }`}
          >
            <Cpu className="w-3 h-3" aria-hidden="true" />
            {isReady ? 'Ready (Isolated Worker)' : 'Worker Unavailable'}
          </span>
        </div>

        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-white hover:bg-[#212830] light:hover:bg-slate-100 text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          <span>{expanded ? 'Hide details' : 'Features & limits'}</span>
        </button>
      </div>

      <p className="mt-1 text-[11px] text-slate-400 light:text-slate-600">
        {description}
      </p>

      {expanded && (
        <div id={panelId} className="mt-2 pt-2 border-t border-[#30363D] light:border-slate-200 space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div className="rounded border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-white p-2">
              <button
                type="button"
                aria-expanded={showFeatures}
                aria-controls={featuresId}
                onClick={() => setShowFeatures((v) => !v)}
                className="w-full flex items-center justify-between font-semibold text-slate-100 light:text-slate-900"
              >
                <span>Supported Subset</span>
                {showFeatures ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
              {showFeatures && (
                <ul id={featuresId} className="mt-1.5 space-y-1 list-disc list-inside text-[11px] text-slate-300 light:text-slate-700">
                  {supportedFeatures.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-white p-2">
              <button
                type="button"
                aria-expanded={showLimitations}
                aria-controls={limitationsId}
                onClick={() => setShowLimitations((v) => !v)}
                className="w-full flex items-center justify-between font-semibold text-amber-300 light:text-amber-700"
              >
                <span className="inline-flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  Limitations &amp; Diagnostics
                </span>
                {showLimitations ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
              {showLimitations && (
                <ul id={limitationsId} className="mt-1.5 space-y-1 list-disc list-inside text-[11px] text-slate-300 light:text-slate-700">
                  {limitations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-white p-2">
            <div className="font-semibold text-[11px] text-slate-100 light:text-slate-900 mb-1">
              Execution Resource Limits
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400 light:text-slate-600">
              <span>Source: {resourceLimits.maxSourceBytes.toLocaleString()} B/file ({resourceLimits.maxProjectBytes.toLocaleString()} B project)</span>
              <span>Operations: {resourceLimits.maxOperations.toLocaleString()}</span>
              <span>Logical memory: {Math.round(resourceLimits.maxAllocationBytes / (1024 * 1024))} MiB</span>
              <span>Array max: {resourceLimits.maxArrayElements.toLocaleString()} elements</span>
              <span>String/Output max: {resourceLimits.maxOutputChars.toLocaleString()} chars</span>
              <span>Stdin max: {resourceLimits.maxStdinChars.toLocaleString()} chars</span>
              <span>Recursion depth: {resourceLimits.maxRecursionDepth}</span>
              <span>Timeout: {Math.round(resourceLimits.timeoutMs / 1000)} s</span>
            </div>
          </div>

          {typeof onLoadExample === 'function' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 light:text-slate-600 font-medium">
                Recommended examples:
              </span>
              {RECOMMENDED_JAVA_EXAMPLES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onLoadExample(ex.code)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-white hover:bg-[#212830] light:hover:bg-slate-100 text-[11px]"
                >
                  <Play className="w-2.5 h-2.5 text-emerald-400" aria-hidden="true" />
                  {ex.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
