import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { executeEducationalJava } from '../execution/java/javaInterpreter.js';
import { createRuntimeManager, RUNTIME_LIFECYCLE } from '../execution/runtimes/runtimeManager.js';
import { createMemoryCacheBackend, createRuntimeCache } from '../execution/runtimes/runtimeCache.js';

describe('P08.24 Java StdLib, RuntimeManager & Compiler Worker Coverage', () => {
  const origSelf = globalThis.self;

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    globalThis.self = origSelf;
    vi.restoreAllMocks();
  });

  it('exercises clangCompiler.worker.js missing-asset and message validation paths', async () => {
    const posted = [];
    globalThis.self = { postMessage: (msg) => posted.push(msg), onmessage: null };
    await import('../execution/workers/clangCompiler.worker.js');

    await globalThis.self.onmessage({ data: { type: 'noop' } });
    await globalThis.self.onmessage({ data: { type: 'compile', requestId: 'bad id!' } });
    expect(posted.length).toBe(0);

    await globalThis.self.onmessage({
      data: {
        type: 'compile',
        requestId: 'req-missing-bundle',
        languageId: 'c',
        sourceFiles: [{ name: 'main.c', content: 'int main(void){return 0;}' }],
        entryFile: 'main.c',
        assets: {},
      },
    });
    expect(posted[0]).toMatchObject({ requestId: 'req-missing-bundle', ok: false });
    expect(posted[0].diagnostics?.[0]?.message || posted[0].stderr || '').toMatch(/Invalid compiler worker request|bundle\.js/i);
  });

  it('exercises javaRuntime.worker.js missing-asset and message validation paths', async () => {
    const posted = [];
    globalThis.self = { postMessage: (msg) => posted.push(msg), onmessage: null };
    await import('../execution/workers/javaRuntime.worker.js');

    await globalThis.self.onmessage({ data: { type: 'noop' } });
    await globalThis.self.onmessage({ data: { type: 'run', requestId: 'bad id!' } });
    expect(posted.length).toBe(0);

    await globalThis.self.onmessage({
      data: {
        type: 'run',
        requestId: 'req-missing-runtime',
        sourceFiles: [{ name: 'Main.java', content: 'public class Main { public static void main(String[] a){} }' }],
        entryFile: 'Main.java',
        assets: {},
      },
    });
    expect(posted[0]).toMatchObject({ requestId: 'req-missing-runtime', ok: false });
  });

  it('exercises RuntimeManager checkRuntime, cancelInstall, and dispose lifecycle', async () => {
    const cache = createRuntimeCache({ backend: createMemoryCacheBackend() });
    const manager = createRuntimeManager({
      cache,
      featureOverrides: { webAssembly: true, webWorkers: true, indexedDb: true },
      fetchImpl: async () => new Response(new Uint8Array([1, 2, 3]), { status: 200 }),
    });

    const states = [];
    const unsub = manager.subscribe((s) => states.push(s));

    const jsState = await manager.checkRuntime('js-ast');
    expect([RUNTIME_LIFECYCLE.READY, RUNTIME_LIFECYCLE.UNAVAILABLE]).toContain(jsState.status);

    const clangState = await manager.checkRuntime('clang-wasi');
    expect([RUNTIME_LIFECYCLE.NOT_INSTALLED, RUNTIME_LIFECYCLE.UNAVAILABLE]).toContain(clangState.status);

    manager.cancelInstall('clang-wasi');
    unsub();
    manager.dispose();
    expect(manager.getState('js-ast')?.status).toBe(RUNTIME_LIFECYCLE.DISPOSED);
  });

  it('exercises Java stdlib Character, Objects, Collections, PriorityQueue, and TreeMap edge cases', () => {
    const res = executeEducationalJava({
      source: `
        import java.util.*;
        public class Main {
          public static void main(String[] args) {
            System.out.println(Character.isLetterOrDigit('a') + " " + Character.isWhitespace(' ') + " " + Character.toUpperCase('b') + " " + Character.toLowerCase('Z'));
            System.out.println(Objects.equals(null, null) + " " + Objects.isNull(null) + " " + Objects.nonNull("x"));
            TreeMap<String, Integer> tm = new TreeMap<>();
            tm.put("b", 2); tm.put("a", 1); tm.put("c", 3);
            System.out.println(tm.firstKey() + ":" + tm.lastKey() + ":" + tm.containsValue(2));
            PriorityQueue<Integer> pq = new PriorityQueue<>(Collections.reverseOrder());
            pq.offer(1); pq.offer(5); pq.offer(3);
            System.out.println(pq.peek() + ":" + pq.poll() + ":" + pq.poll());
            ArrayDeque<Integer> dq = new ArrayDeque<>();
            dq.addFirst(10); dq.addLast(20);
            System.out.println(dq.peekFirst() + ":" + dq.peekLast() + ":" + dq.pollFirst() + ":" + dq.pollLast());
          }
        }
      `,
    });
    expect(res.ok).toBe(true);
    expect(res.stdout).toBe('true true B z\ntrue true true\na:c:true\n5:5:3\n10:20:10:20\n');
  });
});
