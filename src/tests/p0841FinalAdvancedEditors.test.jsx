import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AdvancedInputConfigPanel } from '../components/workspace/AdvancedInputConfigPanel.jsx';
import { AdvancedAlgorithmId as Id } from '../algorithms/advanced/contracts.js';

afterEach(cleanup);
function mount(algorithmId,value,extra={}) {
  const onApply=vi.fn(),onReset=vi.fn();
  const view=render(<AdvancedInputConfigPanel algorithmId={algorithmId} value={value} onApply={onApply} onReset={onReset} {...extra}/>);
  return {...view,onApply,onReset};
}
const click=name=>fireEvent.click(screen.getByRole('button',{name}));
const change=(label,value)=>fireEvent.change(screen.getByLabelText(label),{target:{value:String(value)}});
const submit=()=>click('Apply Input & Re-run');
const listCases=[
  [Id.RECURSIVE_SUBSETS,'items',/Elements \(comma-separated/,'Items must be valid numbers.'],
  [Id.PERMUTATIONS,'items',/^Items \(max/,'Items must be valid numbers.'],
  [Id.SUBSET_SUM,'items',/Items \(non-negative integers\)/,'Items must be valid numbers.'],
  [Id.COMBINATION_SUM,'candidates',/Positive Candidates/,'Candidates must be valid numbers.'],
  [Id.JUMP_GAME,'nums',/Max Jump Lengths/,'Sequence must contain valid numbers.'],
  [Id.LIS,'nums',/Integer Sequence/,'Sequence must contain valid numbers.'],
  [Id.COIN_CHANGE_MIN,'coins',/Coin Denominations/,'Coin denominations must be valid numbers.'],
  [Id.COIN_CHANGE_COUNT,'coins',/Coin Denominations/,'Coin denominations must be valid numbers.'],
  [Id.MATRIX_CHAIN,'dims',/Matrix Dimensions Chain/,'Dimensions must be valid numbers.'],
  [Id.ROD_CUTTING,'prices',/Prices for Lengths/,'Prices must be valid numbers.'],
];
describe('Final advanced structured editor interactions',()=>{
  it.each(listCases)('%s rejects malformed list input and accepts a corrected draft',(id,key,label,error)=>{
    const initial={[key]:[1,2,3],target:4,amount:4,length:3};
    const {onApply}=mount(id,initial);
    change(label,'1, invalid, 3'); submit();
    expect(onApply).not.toHaveBeenCalled(); expect(screen.getByText(error)).toBeInTheDocument();
    change(label,'2 4, 6'); submit();
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenLastCalledWith({...initial,[key]:[2,4,6]});
    expect(screen.queryByText(error)).not.toBeInTheDocument();
    expect(initial[key]).toEqual([1,2,3]);
  });
  it.each([
    [Id.FIB_RECURSION,'n',/Fibonacci Index/,3,5],
    [Id.FIB_DP,'n',/Fibonacci Index/,3,5],
    [Id.TOWER_OF_HANOI,'disks',/Disk Count/,3,4],
    [Id.N_QUEENS,'n',/Board Size/,4,5],
  ])('%s updates numeric configuration',(id,key,label,from,to)=>{
    const {onApply,onReset}=mount(id,{[key]:from});
    change(label,to); submit(); expect(onApply).toHaveBeenCalledWith({[key]:to});
    click('Reset Default'); expect(onReset).toHaveBeenCalledTimes(1);
  });
  it('sets and clears the optional subsets highlight target',()=>{
    const {onApply}=mount(Id.RECURSIVE_SUBSETS,{items:[1,2],target:3});
    change(/Optional Highlight Sum Target/,''); submit();
    expect(onApply).toHaveBeenLastCalledWith({items:[1,2],target:undefined});
    change(/Optional Highlight Sum Target/,2); submit();
    expect(onApply).toHaveBeenLastCalledWith({items:[1,2],target:2});
  });
  it('supports the queens enumeration option',()=>{
    const {onApply}=mount(Id.N_QUEENS,{n:4,findAll:false});
    fireEvent.click(screen.getByLabelText(/Enumerate all solutions/)); submit();
    expect(onApply).toHaveBeenCalledWith({n:4,findAll:true});
  });
  it.each([Id.COMBINATION_SUM,Id.SUBSET_SUM])('%s edits target sum',id=>{
    const base=id===Id.COMBINATION_SUM?{candidates:[1,3]}:{items:[1,3]};
    const {onApply}=mount(id,{...base,target:2}); change('Target Sum',4); submit();
    expect(onApply).toHaveBeenCalledWith({...base,target:4});
  });
  it.each([Id.COIN_CHANGE_MIN,Id.COIN_CHANGE_COUNT])('%s edits target amount',id=>{
    const {onApply}=mount(id,{coins:[1,3],amount:4}); change(/Target Amount/,6); submit();
    expect(onApply).toHaveBeenCalledWith({coins:[1,3],amount:6});
  });
  it.each([Id.LCS,Id.EDIT_DISTANCE])('%s submits both edited strings',id=>{
    const {onApply}=mount(id,{strA:'abc',strB:'bc'});
    change(/First String/,'kitten'); change(/Second String/,'sitting'); submit();
    expect(onApply).toHaveBeenCalledWith({strA:'kitten',strB:'sitting'});
  });
  it('rejects malformed departure times and submits both valid time lists',()=>{
    const {onApply}=mount(Id.MINIMUM_PLATFORMS,{arrivals:[900],departures:[1000]});
    change(/Departure Times/,'bad'); submit(); expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByText('Arrival and departure times must be valid numbers.')).toBeInTheDocument();
    change(/Arrival Times/,'900, 930'); change(/Departure Times/,'945, 1000'); submit();
    expect(onApply).toHaveBeenCalledWith({arrivals:[900,930],departures:[945,1000]});
  });
  it('edits and clears the Sudoku grid without changing the original board',()=>{
    const board=Array.from({length:9},()=>Array(9).fill(0)); board[0][0]=5;
    const {onApply}=mount(Id.SUDOKU_SOLVER,{board});
    change('Sudoku row 1 col 2',3); submit();
    expect(onApply.mock.calls[0][0].board[0].slice(0,2)).toEqual([5,3]);
    expect(board[0][1]).toBe(0);
    click('Clear Grid'); submit(); expect(onApply.mock.calls[1][0].board.flat()).toEqual(Array(81).fill(0));
  });
  it('resizes the maze and toggles a nonterminal cell while endpoints stay locked',()=>{
    const {onApply}=mount(Id.RAT_IN_A_MAZE,{maze:[[1,1,0],[0,1,1],[0,0,1]]});
    expect(screen.getByRole('button',{name:'S',exact:true})).toBeDisabled();
    expect(screen.getByRole('button',{name:'E',exact:true})).toBeDisabled();
    change('Maze size',4); fireEvent.click(screen.getAllByRole('button',{name:'1',exact:true})[0]); submit();
    const maze=onApply.mock.calls[0][0].maze;
    expect(maze).toHaveLength(4); expect(maze.every(row=>row.length===4)).toBe(true);
    expect(maze[0][0]).toBe(1); expect(maze[3][3]).toBe(1); expect(maze[0][1]).toBe(0);
  });
  it('normalizes word-search letters and rows',()=>{
    const {onApply}=mount(Id.WORD_SEARCH,{word:'A',grid:[['A']]});
    change('Target Word','cab'); change(/Character Grid/,'abc\n\ndef'); submit();
    expect(onApply).toHaveBeenCalledWith({word:'CAB',grid:[['A','B','C'],['D','E','F']]});
  });
  it.each([
    [Id.ACTIVITY_SELECTION,'activities',{id:'A1',start:1,finish:2},'Add Activity','Start row 2','start'],
    [Id.FRACTIONAL_KNAPSACK,'items',{id:'I1',weight:1,value:4},'Add Item','Wt row 2','weight'],
    [Id.ZERO_ONE_KNAPSACK,'items',{id:'I1',weight:1,value:4},'Add Item','Wt row 2','weight'],
    [Id.JOB_SEQUENCING,'jobs',{id:'J1',deadline:1,profit:20},'Add Job','Due row 2','deadline'],
    [Id.HUFFMAN_CODING,'frequencies',{symbol:'a',freq:5},'Add Symbol','Frequency row 2','freq'],
  ])('%s adds, edits and removes table rows',(id,key,row,add,label,field)=>{
    const {onApply}=mount(id,{[key]:[row],capacity:6});
    expect(screen.getByRole('button',{name:'Remove row 1'})).toBeDisabled();
    click(add); change(label,4); submit();
    const rows=onApply.mock.calls[0][0][key]; expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual(row); expect(rows[1][field]).toBe(4);
    click('Remove row 2'); submit(); expect(onApply.mock.calls[1][0][key]).toEqual([row]);
  });
  it.each(['null','[]','42','"text"','{broken'])('rejects nonobject or malformed JSON %s',raw=>{
    const {onApply}=mount(Id.FIB_DP,{n:5}); click('Edit Raw JSON (Optional)');
    change('Algorithm input JSON',raw); click('Apply JSON Input');
    expect(onApply).not.toHaveBeenCalled(); expect(screen.getByText('Invalid JSON input format.')).toBeInTheDocument();
    change('Algorithm input JSON','{"n":6}'); click('Apply JSON Input');
    expect(onApply).toHaveBeenCalledWith({n:6}); expect(screen.getByLabelText(/Fibonacci Index/)).toHaveValue(6);
    click('Hide Advanced JSON'); expect(screen.queryByLabelText('Algorithm input JSON')).not.toBeInTheDocument();
  });
});
