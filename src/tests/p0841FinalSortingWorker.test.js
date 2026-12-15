import { describe, it, expect, vi, beforeEach } from 'vitest';
import { processWorkerMessage } from '../engine/worker/executionWorker.js';
import { WorkerTaskType as Task, WorkerResponseType as Response } from '../engine/worker/workerContract.js';
const control=vi.hoisted(()=>({overrides:new Map()}));
vi.mock('../algorithms/sorting/lazySortingLoader.js',async importOriginal=>{
  const actual=await importOriginal();
  return {...actual,loadSortingAdapterById: id => control.overrides.has(id) ? control.overrides.get(id)() : actual.loadSortingAdapterById(id)};
});
let sequence=0;
function message(type,payload,requestId=`final-worker-${++sequence}`) {return {type,requestId,payload};}
const sort=(algorithmId,input,options)=>processWorkerMessage(message(Task.EXECUTE_SORTING,{algorithmId,input,options}));
const compare=(adapterIds,input,options)=>processWorkerMessage(message(Task.COMPARE_SORTING,{adapterIds,input,options}));
beforeEach(()=>control.overrides.clear());
describe('Final sorting worker dispatch and correctness',()=>{
  it.each(['bubble-sort','insertion-sort','merge-sort','selection-sort','quick-sort-lomuto','quick-sort-hoare','heap-sort'])('%s returns actual correct trace and leaves input intact',async id=>{
    const input=[5,-1,3,0,3,2];
    const res=await sort(id,input,{});
    expect(res.type).toBe(Response.RESULT);
    expect(res.payload.algorithmId).toBe(id);
    expect(res.payload.frames.at(-1).state).toEqual([-1,0,2,3,3,5]);
    expect(res.payload.durationMs).toBeGreaterThanOrEqual(0);
    expect(input).toEqual([5,-1,3,0,3,2]);
  });
  it('compares unique algorithm IDs and includes actual trace when requested',async()=>{
    const input=[4,1,4,2];
    const res=await compare(['bubble-sort','merge-sort','bubble-sort','heap-sort'],input,{includeFrames:true});
    expect(res.type).toBe(Response.RESULT); expect(res.payload.skipped).toEqual([]);
    expect(res.payload.results.map(r=>r.id)).toEqual(['bubble-sort','merge-sort','heap-sort']);
    for(const row of res.payload.results) {
      expect(row.finalState).toEqual([1,2,4,4]); expect(row.frames.at(-1).state).toEqual(row.finalState);
      expect(row.steps).toBe(row.frames.length); expect(row.genDurationMs).toBeGreaterThanOrEqual(0);
    }
    expect(input).toEqual([4,1,4,2]);
  });
  it('does not include frames when comparison did not request them',async()=>{
    const res=await compare(['insertion-sort','quick-sort-hoare'],[5,4,3,2,1],{});
    expect(res.type).toBe(Response.RESULT); expect(res.payload.results).toHaveLength(2);
    for(const row of res.payload.results) {expect(row.finalState).toEqual([1,2,3,4,5]); expect(row).not.toHaveProperty('frames');}
  });
  it('reports an adapter that cannot be loaded',async()=>{
    control.overrides.set('bubble-sort',()=>Promise.resolve(null));
    const result=await sort('bubble-sort',[2,1],{});
    expect(result.type).toBe(Response.ERROR); expect(result.error).toMatch(/not found/i);
    const res=await compare(['bubble-sort','merge-sort'],[2,1],{});
    expect(res.type).toBe(Response.RESULT); expect(res.payload.results.map(r=>r.id)).toEqual(['merge-sort']);
    expect(res.payload.skipped[0]).toMatchObject({id:'bubble-sort'});
  });
  it('returns error for rejected loading rather than unhandled rejection',async()=>{
    control.overrides.set('bubble-sort',()=>Promise.reject(new Error('loading failed')));
    const res=await sort('bubble-sort',[2,1],{});
    expect(res.type).toBe(Response.ERROR); expect(res.error).toContain('loading failed');
  });
  it('handles a non-Error adapter rejection',async()=>{
    control.overrides.set('bubble-sort',()=>Promise.reject('loading failed'));
    const res=await sort('bubble-sort',[2,1],{});
    expect(res.type).toBe(Response.ERROR); expect(res.error).toBe('Worker execution failed.');
  });
  it.each([Task.EXECUTE_SORTING,Task.COMPARE_SORTING])('rejects obsolete %s after pending loading is cancelled',async type=>{
    let resolve;
    const gate=new Promise(r=>{resolve=r;}); control.overrides.set('bubble-sort',()=>gate);
    const id=`final-cancel-${++sequence}`;
    const payload=type===Task.EXECUTE_SORTING?{algorithmId:'bubble-sort',input:[2,1],options:{}}:{adapterIds:['bubble-sort','merge-sort'],input:[2,1],options:{}};
    const pending=processWorkerMessage(message(type,payload,id));
    expect(await processWorkerMessage(message(Task.CANCEL,undefined,id))).toBeNull();
    resolve(null); const res=await pending;
    expect(res).toMatchObject({type:Response.CANCELLED,requestId:id});
  });
  it('rejects malformed messages without generating trace',async()=>{
    expect(await processWorkerMessage(null)).toBeNull();
    const res=await processWorkerMessage(message('unknown-task',{}));
    expect(res.type).toBe(Response.ERROR); expect(typeof res.error).toBe('string');
  });
});
