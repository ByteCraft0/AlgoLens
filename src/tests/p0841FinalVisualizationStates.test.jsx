import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { StringVisualizer } from '../components/visualizers/StringVisualizer.jsx';
import AdvancedStudioVisualizer from '../components/visualizers/AdvancedStudioVisualizer.jsx';
afterEach(cleanup);
function draw(visualMode,panel,algorithmId='test') {
  return render(<StringVisualizer frame={{stepIndex:2,operationType:'compare',explanation:'Inspect the current step',metadata:{visualMode,panel,algorithmId}}}/>);
}
describe('Final educational visualization states',()=>{
  it('renders no string frame when execution has not started',()=>{
    const {container}=render(<StringVisualizer frame={null}/>);
    expect(container).toBeEmptyDOMElement();
  });
  it('shows empty input and absent match state',()=>{
    draw('pattern',{text:'',pattern:'',matches:[]});
    expect(screen.getByText('Empty text')).toBeInTheDocument(); expect(screen.getByText('None yet')).toBeInTheDocument();
  });
  it.each([
    ['collision-reject',true,'Hash Collision Rejected (Mismatch)'],
    ['match',true,'Verified String Match'],
    ['compare',true,'Hash Match -> Verifying Chars'],
    ['skip',false,'Hash Mismatch -> Skip'],
  ])('accurately labels rolling-hash state %s',(lastOperation,hashMatch,label)=>{
    draw('rolling-hash',{text:'ababa',pattern:'aba',alignment:2,textIdx:2,patternIdx:0,equal:hashMatch,matchedPrefix:1,matches:[0],lastOperation,hashMatch,patternHash:8,windowHash:hashMatch?8:9,mod:13,outgoingChar:'b',incomingChar:'a'});
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText('Pattern Hash (mod 13)')).toBeInTheDocument();
  });
  it('shows explicit prefix index and Z-box boundaries',()=>{
    draw('prefix-z',{text:'aba',pattern:'ab',lps:[0,0],lpsIndex:1,z:[0,0,2,0],displayTokens:['a','b','a','b'],zLeft:2,zRight:3,zIndex:3});
    expect(screen.getByText('LPS Prefix Table (index 1)')).toBeInTheDocument();
    expect(screen.getByText(/Active Z-Box \[2, 3\]/)).toBeInTheDocument();
  });
  it('renders shift-table semantics for both named characters and the default case',()=>{
    draw('shift-table',{text:'abab',pattern:'ab',badChar:{a:0,b:1},goodSuffix:[2,1],shiftTable:{a:1,'*':2},bcShift:1,gsShift:2,selectedShift:2});
    expect(screen.getByText('Bad-Character Last Index')).toBeInTheDocument();
    expect(screen.getByText('Good-Suffix Shift Table')).toBeInTheDocument();
    expect(screen.getByText('Horspool Shift Table')).toBeInTheDocument();
    expect(screen.getByText('Other → 2')).toBeInTheDocument(); expect(screen.getByText('Selected Shift: 2')).toBeInTheDocument();
  });
  it('shows accepting DFA state and actual transition rows',()=>{
    draw('finite-automaton',{text:'a',pattern:'a',dfaChars:['a'],dfaTable:[{a:1},{a:1}],currentState:1,acceptingState:1,isAccepting:true,prevState:0,incomingChar:'a'});
    expect(screen.getByRole('table')).toBeInTheDocument(); expect(screen.getByText('q1 *')).toBeInTheDocument();
    expect(screen.getByText('1 (ACCEPT)')).toBeInTheDocument();
  });
  it('reports the best palindrome span and transformed array',()=>{
    draw('palindrome',{text:'abba',bestStart:0,bestEnd:4,bestLen:4,left:1,right:2,transformedTokens:['#','a','#','b','#','b','#','a','#'],radius:[0,1,0,1,4,1,0,1,0],center:4,currentCenter:4,mirrorCenter:2});
    expect(screen.getByText('[0, 4) (len 4)')).toBeInTheDocument(); expect(screen.getByText('"abba"')).toBeInTheDocument();
    expect(screen.getByText(/Transformed Odd\/Even Array/)).toBeInTheDocument();
  });
  it('reports even center without transformed array',()=>{
    draw('palindrome',{text:'abba',parity:'even',centerLeft:1,centerRight:2,bestStart:1,bestEnd:3,bestLen:2,bestSubstring:'bb'});
    expect(screen.getByText('even (1, 2)')).toBeInTheDocument(); expect(screen.getByText('"bb"')).toBeInTheDocument();
  });
  it('labels the active prefix comparison row',()=>{
    draw('properties',{strings:['flower','flow','flight'],candidate:'fl',prefixLen:2,activeStringIndex:2},'longest-common-prefix');
    expect(screen.getByText('Active',{exact:true})).toBeInTheDocument(); expect(screen.getByText('"fl"')).toBeInTheDocument();
  });
  it('renders spaces visibly in run-length output',()=>{
    draw('properties',{text:'  aa',runStart:0,runEnd:2,runs:[{char:' ',count:2},{char:'a',count:2}]},'run-length-encoding');
    expect(screen.getByText("('␣', 2)")).toBeInTheDocument(); expect(screen.getByText("('a', 2)")).toBeInTheDocument();
  });
  it('shows unresolved frequency balance',()=>{
    draw('properties',{first:'a ',second:'ab',counts:{a:0,' ':1,b:-1}},'string-anagram-checking');
    expect(screen.getByText("'␣': 1")).toBeInTheDocument(); expect(screen.getByText("'b': -1")).toBeInTheDocument();
  });
  it('shows a bijection conflict rather than implying a match',()=>{
    draw('properties',{forward:{a:'x'},reverse:{x:'a'},lastOperation:'map-conflict',index:1,charA:'a',charB:'y'},'isomorphic-strings');
    expect(screen.getByText(/Bijection conflict at index 1/)).toBeInTheDocument(); expect(screen.getByText('a → x')).toBeInTheDocument();
  });
  it.each([true,false])('displays actual periodicity verdict %s',isPeriodic=>{
    draw('properties',{lps:[0,0,1,2],unit:'ab',isPeriodic,period:2,repetitions:2},'string-periodicity');
    expect(screen.getByText(`Periodic: ${isPeriodic?'Yes':'No'}`)).toBeInTheDocument();
  });
  it('labels rotation virtual index and final boolean result',()=>{
    draw('properties',{first:'abc',second:'bca',virtualIdx:4,firstIdx:1,secondIdx:0,result:true},'string-rotation');
    expect(screen.getByText(/Virtual Index: 4/)).toBeInTheDocument(); expect(screen.getByText('Final Result:')).toBeInTheDocument();
  });
  it.each([[0,1,80],[50,11,90],[99,21,100]])('keeps large recursion tree window centered or bounded at %i',(active,start,end)=>{
    const treeNodes=Array.from({length:100},(_,i)=>({id:i,label:`call-${i}`,depth:i%6,status:i===0?'base':i===1?'completed':'pending',result:i===1?1:null,repeated:i===2}));
    render(<AdvancedStudioVisualizer frame={{snapshot:{kind:'recursion-tree',treeNodes,activeNodeId:active,callStack:[{id:1,label:'Parent frame'},{id:active,label:'Active frame'}]}}}/>);
    expect(screen.getByText(`Showing ${start}–${end} of 100`)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`call-${active}$`))).toBeInTheDocument();
    expect(screen.getByText('Active frame')).toBeInTheDocument();
  });
  it('renders empty stack and base case clearly',()=>{
    render(<AdvancedStudioVisualizer frame={{snapshot:{kind:'recursion-tree',treeNodes:[{id:1,label:'Base call',depth:0,status:'base',result:0}],callStack:[]}}}/>);
    expect(screen.getByText('Stack empty')).toBeInTheDocument(); expect(screen.getByText('base',{exact:true})).toBeInTheDocument();
  });
});
