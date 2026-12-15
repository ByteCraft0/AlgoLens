import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEducationalJavaAdapter } from '../execution/adapters/educationalJavaAdapter.js';
import { EXECUTION_STATUS } from '../execution/executionContract.js';

function workerTransport() {
  const listeners = new Map();
  return {
    addEventListener: vi.fn((name, fn) => listeners.set(name, fn)),
    removeEventListener: vi.fn((name, fn) => {
      if (listeners.get(name) === fn) listeners.delete(name);
    }),
    postMessage: vi.fn(),
    terminate: vi.fn(),
    emit(name, event) { listeners.get(name)?.(event); },
    listenerCount() { return listeners.size; },
  };
}
const request = (requestId, extras = {}) => ({
  requestId, languageId: 'java', entryFile: 'Main.java',
  sourceFiles: [{name:'Main.java', content:'class Main { public static void main(String[] args) {} }'}],
  stdin:'', ...extras,
});
const response = (requestId, extras = {}) => ({data:{type:'java-result',requestId,ok:true,stdout:'42\n',...extras}});
const create = (worker, options = {}) => createEducationalJavaAdapter({createWorker:()=>worker,timeoutMs:100,...options});
afterEach(()=>{vi.useRealTimers(); vi.unstubAllGlobals();});

describe('Final educational Java worker lifecycle contract',()=>{
  it('fails closed without a browser worker',async()=>{
    vi.stubGlobal('Worker',undefined);
    const adapter=createEducationalJavaAdapter();
    const result=await adapter.execute(request('no-worker'));
    expect(result.ok).toBe(false);
    expect(result.status).toBe(EXECUTION_STATUS.UNAVAILABLE);
    adapter.dispose();
  });
  it.each([new Error('creation failed'),'creation failed'])('reports worker factory failure %j',async error=>{
    const adapter=createEducationalJavaAdapter({createWorker:()=>{throw error;}});
    const result=await adapter.execute(request('factory'));
    expect(result.ok).toBe(false);
    expect(result.status).toBe(EXECUTION_STATUS.UNAVAILABLE);
    adapter.dispose();
  });
  it('selects the named entry file and carries bounded execution settings',async()=>{
    const worker=workerTransport(); const adapter=create(worker);
    const req=request('entry',{sourceFiles:[{name:'Other.java',content:'class Other {}'},{name:'Main.java',content:'class Main {}'}],stdin:'4',args:['x']});
    const pending=adapter.execute(req);
    expect(worker.postMessage).toHaveBeenCalledWith(expect.objectContaining({type:'run',requestId:'entry',source:'class Main {}',entryFile:'Main.java',stdin:'4',args:['x'],timeoutMs:100}));
    worker.emit('message',response('other',{stdout:'obsolete'}));
    worker.emit('message',{data:{type:'noise',requestId:'entry'}});
    worker.emit('message',response('entry'));
    const result=await pending;
    expect(result.ok).toBe(true); expect(result.stdout).toBe('42\n');
    expect(worker.terminate).toHaveBeenCalledTimes(1); expect(worker.listenerCount()).toBe(0);
    adapter.dispose();
  });
  it('selects the first file only when the requested entry does not exist',async()=>{
    const worker=workerTransport(); const adapter=create(worker);
    const pending=adapter.execute(request('fallback',{entryFile:'Missing.java'}));
    expect(worker.postMessage).toHaveBeenCalledWith(expect.objectContaining({entryFile:'Main.java'}));
    worker.emit('message',response('fallback'));
    expect((await pending).ok).toBe(true);
    adapter.dispose();
  });
  it.each(['error','messageerror'])('cleans up after %s transport failure',async event=>{
    const worker=workerTransport(); const adapter=create(worker);
    const pending=adapter.execute(request(event));
    worker.emit(event,{});
    const result=await pending;
    expect(result.ok).toBe(false); expect(result.status).toBe(EXECUTION_STATUS.FAILED);
    expect(worker.listenerCount()).toBe(0); expect(worker.terminate).toHaveBeenCalledTimes(1);
    adapter.dispose();
  });
  it('cleans up when message dispatch throws',async()=>{
    const worker=workerTransport(); worker.postMessage.mockImplementation(()=>{throw new Error('dispatch failed');});
    const adapter=create(worker); const result=await adapter.execute(request('dispatch'));
    expect(result.ok).toBe(false); expect(result.status).toBe(EXECUTION_STATUS.FAILED);
    expect(worker.listenerCount()).toBe(0); expect(worker.terminate).toHaveBeenCalledTimes(1);
    adapter.dispose();
  });
  it('reports interpreter error and timeout separately',async()=>{
    for(const timedOut of [false,true]) {
      const worker=workerTransport(); const adapter=create(worker);
      const pending=adapter.execute(request('reported'));
      worker.emit('message',response('reported',{ok:false,timedOut,stdout:'',error:'Execution stopped',line:7,column:2,exitCode:1}));
      const result=await pending;
      expect(result.ok).toBe(false);
      expect(result.status).toBe(timedOut?EXECUTION_STATUS.TIMEOUT:EXECUTION_STATUS.FAILED);
      expect(worker.terminate).toHaveBeenCalledTimes(1); expect(worker.listenerCount()).toBe(0);
      adapter.dispose();
    }
  });
  it('enforces an independent host deadline',async()=>{
    vi.useFakeTimers(); const worker=workerTransport(); const adapter=create(worker);
    const pending=adapter.execute(request('deadline'));
    await vi.advanceTimersByTimeAsync(100);
    const result=await pending;
    expect(result.status).toBe(EXECUTION_STATUS.TIMEOUT); expect(result.ok).toBe(false);
    expect(worker.terminate).toHaveBeenCalledTimes(1); expect(worker.listenerCount()).toBe(0);
    adapter.dispose();
  });
  it('cancels and replaces a live worker only after confirmed termination',async()=>{
    const a=workerTransport(); const b=workerTransport(); const factory=vi.fn().mockReturnValueOnce(a).mockReturnValueOnce(b);
    const adapter=createEducationalJavaAdapter({createWorker:factory,timeoutMs:100});
    const first=adapter.execute(request('old')); const second=adapter.execute(request('new'));
    expect(a.terminate).toHaveBeenCalledTimes(1); expect(a.listenerCount()).toBe(0);
    expect((await first).status).toBe(EXECUTION_STATUS.CANCELLED);
    a.emit('message',response('old',{stdout:'stale'})); b.emit('message',response('new'));
    expect((await second).stdout).toBe('42\n'); expect(b.terminate).toHaveBeenCalledTimes(1);
    expect(factory).toHaveBeenCalledTimes(2); adapter.dispose();
  });
  it('does not launch a replacement when the preceding worker cannot be terminated',async()=>{
    const worker=workerTransport(); worker.terminate.mockImplementation(()=>{throw new Error('termination failed');});
    const factory=vi.fn(()=>worker); const adapter=createEducationalJavaAdapter({createWorker:factory,timeoutMs:100});
    const first=adapter.execute(request('old'));
    const replacement=await adapter.execute(request('blocked'));
    expect((await first).status).toBe(EXECUTION_STATUS.CANCELLED);
    expect(replacement.ok).toBe(false); expect(replacement.status).toBe(EXECUTION_STATUS.CANCELLED);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(adapter.cancel().confirmed).toBe(false); adapter.dispose();
  });
  it.each(['true',1,{},null])('does not accept malformed success flag %j',async ok=>{
    const worker=workerTransport(); const adapter=create(worker);
    const pending=adapter.execute(request('malformed'));
    worker.emit('message',response('malformed',{ok}));
    const result=await pending;
    expect(result.ok).toBe(false); expect(result.status).toBe(EXECUTION_STATUS.FAILED);
    expect(worker.listenerCount()).toBe(0); adapter.dispose();
  });
  it('disposes an active worker and rejects future execution',async()=>{
    const worker=workerTransport(); const factory=vi.fn(()=>worker); const adapter=createEducationalJavaAdapter({createWorker:factory});
    const pending=adapter.execute(request('dispose')); adapter.dispose();
    expect((await pending).status).toBe(EXECUTION_STATUS.CANCELLED);
    expect((await adapter.execute(request('later'))).ok).toBe(false);
    expect(factory).toHaveBeenCalledTimes(1); expect(worker.terminate).toHaveBeenCalledTimes(1);
  });
});
