import { describe, expect, it } from 'vitest';
import { computePilotJsReference as compute } from '../components/workspace/ExecutionBackendControl.jsx';

// Independent exhaustive small-input oracles, not calls into the implementation under test.
const arrays = [[], [0], [3, -2, 0, 3, 1], [-8, -4, -9, -2], [5, 5, 5], [0, 0, 2, 0, -3]];
const strings = ['', 'a', 'abba', 'banana', 'aaaaa', 'aabaa', 'abacaba', 'abcde', 'a#b#a', 'a a', '#', '##a##'];
function palindromeOracle(text) {
  let start = 0;
  let length = 0;
  for (let i = 0; i < text.length; i++) {
    for (let end = i + 1; end <= text.length; end++) {
      const word = text.slice(i, end);
      if (word.length > length && word === word.split('').reverse().join('')) {
        start = i;
        length = word.length;
      }
    }
  }
  return { found: length > 0, start, end: start + length, length };
}
function matchOracle(text, pattern) {
  return Array.from({ length: text.length + 1 }, (_, i) => i)
    .filter(i => text.slice(i, i + pattern.length) === pattern);
}
function windowOracle(array, k) {
  const sums = Array.from({ length: array.length - k + 1 }, (_, i) => array.slice(i, i + k).reduce((a,b) => a+b, 0));
  const sum = Math.max(...sums);
  const start = sums.indexOf(sum);
  return { found: true, start, end: start + k, sum };
}
describe('Final independent WASM pilot JavaScript reference oracles', () => {
  it.each(['bubble-sort', 'merge-sort'])('%s sorts without mutating either accepted input form', id => {
    for (const values of arrays) {
      const array = Object.freeze([...values]);
      const expected = [...values].sort((a,b) => a-b);
      expect(compute(id, array)).toEqual({ array: expected });
      expect(compute(id, { array })).toEqual({ array: expected });
      expect(array).toEqual(values);
    }
    expect(compute(id, null)).toEqual({array: []});
  });
  it.each(arrays.map((a,i) => [i,a]))('move-zeroes preserves stable nonzero order %i', (_, values) => {
    const array = Object.freeze([...values]);
    const kept = values.filter(n => n !== 0);
    expect(compute('move-zeroes', array)).toEqual({array: [...kept, ...Array(values.length-kept.length).fill(0)]});
    expect(compute('move-zeroes', {array})).toEqual(compute('move-zeroes', array));
    expect(array).toEqual(values);
  });
  it.each(['linear-search', 'binary-search-iterative'])('%s returns a correct index or absence', id => {
    for (const values of arrays) {
      const array = Object.freeze([...values].sort((a,b) => a-b));
      for (const target of [-99,-8,-2,0,1,3,5,99]) {
        const {index} = compute(id,{array,target});
        if (!array.includes(target)) expect(index).toBe(-1);
        else {
          expect(index).toBeGreaterThanOrEqual(0);
          expect(array[index]).toBe(target);
          if (id === 'linear-search') expect(index).toBe(array.indexOf(target));
        }
      }
    }
    expect(compute(id, null)).toEqual({index:-1});
  });
  it.each(arrays.map((a,i)=>[i,a]))('two-pointer pair existence matches exhaustive pairs %i', (_, values) => {
    const array = Object.freeze([...values].sort((a,b)=>a-b));
    for(let target=-15; target<=15; target++) {
      const exists = array.some((x,i)=>array.slice(i+1).some(y=>x+y===target));
      const res=compute('pair-with-target-sum',{array,target});
      expect(res.found).toBe(exists);
      if(exists) {
        expect(res.left).toBeLessThan(res.right);
        expect(array[res.left]+array[res.right]).toBe(target);
      } else expect(res).toEqual({found:false,left:-1,right:-1});
    }
  });
  it.each(arrays.filter(a=>a.length).map((a,i)=>[i,a]))('window calculations match independent slice oracles %i', (_, values) => {
    const array = Object.freeze([...values]);
    for(let k=1;k<=array.length;k++) {
      expect(compute('maximum-sum-subarray-k',{array,k})).toEqual(windowOracle(array,k));
      expect(compute('sliding-window-maximum',{array,k})).toEqual({found:true,items:Array.from({length:array.length-k+1},(_,i)=>Math.max(...array.slice(i,i+k)))});
    }
  });
  it.each(strings)('KMP returns overlapping matches for %j', text => {
    for (const pattern of ['', 'a','aa','aba','abac','xyz','a#','#',' ']) {
      expect(compute('knuth-morris-pratt',{text,pattern})).toEqual({matches:matchOracle(text,pattern)});
    }
  });
  it.each(strings)('Manacher span agrees with brute force for %j', text => {
    expect(compute('manachers-algorithm',{text})).toEqual(palindromeOracle(text));
  });
  it('handles absent strings and nonpilot algorithm IDs',()=>{
    expect(compute('knuth-morris-pratt',null)).toEqual({matches:[0]});
    expect(compute('manachers-algorithm',null)).toEqual({found:false,start:0,end:0,length:0});
    expect(compute('not-a-pilot',{})).toBeNull();
  });
});
