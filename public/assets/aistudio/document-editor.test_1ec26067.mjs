import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const layout = readFileSync(new URL('../public/studio-polish.js', import.meta.url), 'utf8');
const interactions = readFileSync(new URL('../public/block-interactions.js', import.meta.url), 'utf8');
function between(src, start, end) {
  const a = src.indexOf(start), b = src.indexOf(end, a + 1);
  assert.ok(a >= 0 && b > a, 'Source test anchors exist');
  return src.slice(a, b);
}
const groups = new Function(between(layout, '  function explicitGroups(', '  function ensureBlockRail') +
  '\nreturn {documentGroups,writeDocumentGroups,moveDocumentBlocks,explicitGroups,addExplicitGroup,removeExplicitGroup,compoundCanPlace,extendExplicitGroups,groupChildren,recursiveRoots,recursiveLayoutPlan,updateGroupProperties,groupLayoutLanes,createEmptyContainer,moveIntoBlock,writingContainerForBlock};')();
const placement = new Function(between(interactions, '  function narrowSidePlacement(', '  function findDocumentPlacement') +
  '\nreturn resolveSpatialPlacement;')();
const video = new Function(between(interactions, '  function parseVideoTime(', '  function formatVideoTime') +
  '\nreturn {parseVideoTime,parseYouTubeLink,videoEmbedURL};')();

function fixture() {
  const blocks = {
    A: {id:'A',lsRow:'r',lsColWeight:2,html:'A'},
    B: {id:'B',lsRow:'r',lsColWeight:1,html:'B'},
    C: {id:'C',html:'C'}, D:{id:'D',html:'D'}, E:{id:'E',html:'E'}
  };
  const node = {blocks:['A','B','C','D','E']};
  let serial = 0;
  const lookup = id => blocks[id];
  const move = (ids,mode,targetId) => groups.moveDocumentBlocks(node,ids,{mode,targetId},lookup,()=> 'new'+ ++serial);
  return {blocks,node,lookup,move};
}
test('legacy columns migrate and preserve stack contents, widths and order', () => {
  const {blocks,node,lookup,move} = fixture();
  assert.equal(groups.documentGroups(node,lookup)[0].columns.length,2);
  assert.ok(move(['C'],'stack-after','B'));
  assert.equal(blocks.C.lsColumn,blocks.B.lsColumn);
  assert.equal(blocks.C.lsColWeight,1);
  assert.ok(move(['D'],'stack-before','B'));
  assert.deepEqual(node.blocks,['A','D','B','C','E']);
  assert.ok(move(['E'],'right','C'));
  assert.equal(groups.documentGroups(node,lookup)[0].columns.length,3);
  assert.ok(move(['A'],'stack-after','C'));
  assert.equal(groups.documentGroups(node,lookup)[0].columns.length,2);
  assert.ok(move(['E'],'below','A'));
  assert.deepEqual(node.blocks,['D','B','C','A','E']);
  assert.equal(groups.documentGroups(node,lookup).length,5);
  assert.ok(Object.values(blocks).every(b=>!b.lsRow&&!b.lsColumn&&b.html===b.id));
  assert.ok(move(['B','C'],'right','D'));
  assert.deepEqual(groups.documentGroups(node,lookup)[0].columns[1].ids,['B','C']);
});
test('self-drop or missing references do not mutate block order', () => {
  const {node,move}=fixture();
  assert.equal(move(['A'],'right','A'),false);
  assert.equal(move(['A'],'right','missing'),false);
  assert.deepEqual(node.blocks,['A','B','C','D','E']);
});
test('drop geometry uses the column, including empty area below a short block', () => {
  const snapshot={rows:[{top:0,bottom:220,height:220,columns:[
    {left:0,right:300,width:300,cells:[{blockId:'A',top:0,bottom:220,height:220}]},
    {left:318,right:618,width:300,cells:[{blockId:'B',top:0,bottom:45,height:45}]}
  ]}],scroller:null};
  assert.deepEqual(placement(snapshot,470,130,1),{mode:'stack-after',targetId:'B'});
  assert.deepEqual(placement(snapshot,615,25,1),{mode:'right',targetId:'B'});
  assert.deepEqual(placement(snapshot,470,219,1),{mode:'below',targetId:'B'});
  assert.deepEqual(placement(snapshot,470,37,1),{mode:'stack-after',targetId:'B'});
});
test('YouTube timecodes and embed parameters use the platform URL parser', () => {
  const v=video.parseYouTubeLink('https://youtu.be/M7lc1UVf-VE?t=1m30s&end=125');
  assert.equal(v.id,'M7lc1UVf-VE');
  assert.equal(v.start,90);
  assert.equal(v.end,125);
  assert.equal(video.videoEmbedURL(v,90,125),'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?start=90&end=125');
  assert.equal(video.parseVideoTime('1:02:03'),3723);
  assert.equal(video.parseVideoTime('2:30'),150);
  assert.ok(Number.isNaN(video.parseVideoTime('foo')));
  assert.equal(video.parseYouTubeLink('https://www.youtube.com/watch?v=M7lc1UVf-VE&t=90&end=20').end,null);
  assert.equal(video.parseYouTubeLink('https://youtube.com.evil.example/watch?v=M7lc1UVf-VE'),null);
  assert.equal(video.parseYouTubeLink('Some text https://youtu.be/M7lc1UVf-VE'),null);
  assert.equal(video.parseYouTubeLink('javascript:alert(1)'),null);
});


test('mind-map pickup targets node directly without prior parent selection', () => {
  const intent = new Function(between(interactions,'  function mapPointerIntent(', '  function startMapNodeDrag(') + '\nreturn mapPointerIntent;')();
  assert.equal(intent({node:true}), 'node');
  assert.equal(intent({node:false}), 'block');
  assert.equal(intent({node:true,editingText:true}), 'text');
  assert.equal(intent({node:true,connecting:true}), 'native');
  assert.equal(intent({node:true,control:true}), 'native');
  assert.equal(intent({node:true,modified:true}), 'native');
  const pointer = interactions.slice(interactions.indexOf('// Capture-phase pointerdown: decides'), interactions.indexOf('// J. Simple Text'));
  assert.ok(pointer.indexOf('startMapNodeDrag(e,blockId,nid,mapNodeEl)') >= 0);
  assert.ok(pointer.indexOf('startMapNodeDrag(e,blockId,nid,mapNodeEl)') < pointer.indexOf('if (isEnteredL23) {'));
  assert.ok(!pointer.slice(pointer.indexOf('// H. Inside an Entered Composite'),pointer.indexOf('// I. Composite Block')).includes("if (kind === 'map')"));
});

test('node drag changes only the node, updates edges, respects zoom and cancels cleanly', () => {
  const parent = {x:100,y:200,nodes:[{id:'a',x:30,y:40},{id:'b',x:200,y:120}],edges:[['a','b']]};
  const state = {};
  let saves=0, selected=null, repaints=0;
  const svg={innerHTML:''}, el={style:{},classList:{add(){},remove(){}},closest(){return {querySelector(){return svg;}}}};
  const api = new Function('state','getBlockObj','getContainerZoom','blurActiveEditor','enterBlock','setGlobalCursor','schedule','syncHierarchyDOM','renderStudy','window',
    between(interactions,'  function startMapNodeDrag(', '  // 8. Text Hit-Testing')+'\nreturn {startMapNodeDrag,updateMapNodeDrag,finishMapNodeDrag};')(
    state,()=>parent,()=>2,()=>{},(id,s)=>{selected=s;},()=>{},()=>{saves++;},()=>{},()=>{repaints++;},{});
  api.startMapNodeDrag({pointerId:1,clientX:100,clientY:100},'m','a',el);
  api.updateMapNodeDrag(state.gesture,{clientX:102,clientY:100});
  assert.equal(parent.nodes[0].x,30);
  api.updateMapNodeDrag(state.gesture,{clientX:140,clientY:120});
  assert.deepEqual(parent.nodes[0],{id:'a',x:50,y:50});
  assert.deepEqual(parent.nodes[1],{id:'b',x:200,y:120});
  assert.equal(parent.x,100);
  assert.equal(parent.y,200);
  assert.equal(selected.nodeId,'a');
  assert.match(svg.innerHTML,/x1="127" y1="82"/);
  api.finishMapNodeDrag(state.gesture,false);
  assert.deepEqual(parent.nodes[0],{id:'a',x:30,y:40});
  assert.equal(saves,0);
  assert.equal(repaints,1);
  api.startMapNodeDrag({pointerId:1,clientX:100,clientY:100},'m','a',el);
  api.updateMapNodeDrag(state.gesture,{clientX:120,clientY:140});
  api.finishMapNodeDrag(state.gesture);
  assert.equal(saves,1);
  assert.deepEqual(parent.nodes[0],{id:'a',x:40,y:60});
});


test('blank writing chooses the shorter column, not the taller neighbour or a full row', () => {
  const place=new Function(between(interactions,'  function narrowSidePlacement(', '  function resolveSpatialPlacement(')+between(interactions,'  function blankWritingPlacement(', '  function blankWritingTarget(')+'\nreturn blankWritingPlacement;')();
  const rows=[{top:0,bottom:300,columns:[
    {left:0,right:220,cells:[{blockId:'left',top:0,bottom:80}]},
    {left:240,right:460,cells:[{blockId:'right1',top:0,bottom:120},{blockId:'right2',top:140,bottom:300}]}
  ]},{top:320,bottom:380,columns:[{left:0,right:460,cells:[{blockId:'next',top:320,bottom:380}]}]}];
  assert.deepEqual(place(rows,100,170),{mode:'stack-after',targetId:'left'});
  assert.deepEqual(place(rows,350,130),{mode:'stack-before',targetId:'right2'});
  assert.equal(place(rows,230,170),null);
  assert.equal(place(rows,350,180),null);
  assert.deepEqual(place(rows,100,310),{mode:'above',targetId:'next'});
  assert.deepEqual(place(rows,100,420),{mode:'below',targetId:'next'});
  assert.deepEqual(place([],100,100),{mode:'append',targetId:null});
});

test('blank writing preserves column membership only for stack-local insertion', () => {
  const insert=new Function(between(interactions,'  function insertBlankDocumentText(', '  function focusBlankWritingTarget(')+'\nreturn insertBlankDocumentText;')();
  const blocks={left:{id:'left',lsRow:'r',lsColumn:'l',lsColWeight:2},right:{id:'right',lsRow:'r',lsColumn:'r2',lsColWeight:1}};
  const node={blocks:['left','right']};
  let i=0;
  const lookup=id=>blocks[id];
  const create=(n,after,kind,html)=>{
    const b={...lookup(after),id:'new'+(++i),kind,html};
    blocks[b.id]=b;
    const at=n.blocks.indexOf(after);
    n.blocks.splice(at<0?n.blocks.length:at+1,0,b.id);
    return b;
  };
  const b=insert(node,{mode:'stack-after',targetId:'left'},lookup,create);
  assert.deepEqual(node.blocks,['left',b.id,'right']);
  assert.equal(b.lsColumn,'l');
  assert.equal(b.lsRow,'r');
  assert.equal(b.lsColWeight,2);
  assert.equal(b.kind,'note');
  assert.equal(b.html,'');
  const full=insert(node,{mode:'below',targetId:'right'},lookup,create);
  assert.equal(node.blocks.at(-1),full.id);
  assert.equal(full.lsRow,undefined);
  assert.equal(full.lsColumn,undefined);
  const before=insert(node,{mode:'stack-before',targetId:'left'},lookup,create);
  assert.equal(node.blocks[0],before.id);
  assert.equal(before.lsColumn,'l');
  const empty={blocks:[]};
  assert.equal(insert(empty,{mode:'append',targetId:null},lookup,create).kind,'note');
  assert.equal(empty.blocks.length,1);
  assert.equal(insert(node,{mode:'stack-after',targetId:'missing'},lookup,create),null);
});

test('video timeline applies the saved range and reset clears embed bounds', () => {
  const script=readFileSync(new URL('../public/video-interactions.js',import.meta.url),'utf8');
  const {rangeOf,applyTrim}=new Function('const players=new Map();'+between(script,'  function videoURL(', '  const icons=')+
    '\nreturn {rangeOf,applyTrim};')();
  const frame={src:'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?start=5&end=40'};
  assert.deepEqual(rangeOf(frame,null),{start:5,end:40});
  applyTrim(frame,{lsVideoTrim:{start:13,end:70}});
  assert.equal(frame.src,'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?start=13&end=70');
  applyTrim(frame,{lsVideoTrim:{start:0,end:null}});
  assert.equal(frame.src,'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE');
  const other={src:'https://youtube.com.example/embed/M7lc1UVf-VE'};
  applyTrim(other,{lsVideoTrim:{start:13,end:70}});
  assert.equal(other.src,'https://youtube.com.example/embed/M7lc1UVf-VE');
});

test('video trim boundaries never cross and preserve a one-second minimum', () => {
  const script=readFileSync(new URL('../public/video-interactions.js',import.meta.url),'utf8');
  const {trimBoundary,resizeBox}=new Function('const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));'+between(script,'  function trimBoundary(', '  function rangeOf(')+'\nreturn {trimBoundary,resizeBox};')();
  assert.deepEqual(trimBoundary('start',99,10,40,120),{start:39,end:40});
  assert.deepEqual(trimBoundary('end',0,10,40,120),{start:10,end:11});
  assert.deepEqual(trimBoundary('end',200,10,40,120),{start:10,end:120});
  assert.deepEqual(trimBoundary('start',120,0,null,120),{start:119,end:null});
  const g={kind:'nw',x:100,y:100,w:400,aspect:16/9};
  const r=resizeBox(g,-40,-22.5,356);
  assert.equal(r.w,440);assert.equal(r.x,60);assert.equal(r.y,77.5);
  assert.equal(r.x+r.w,500);assert.equal(r.y+r.h,325);
  for(const kind of ['nw','ne','sw','se']){
    const box=resizeBox({...g,kind},500,500,356);
    assert.ok(box.x>=0&&box.y>=0&&box.w>=356);
    assert.ok(Math.abs(box.w/box.h-16/9)<1e-9);
    assert.equal(kind.endsWith('w')?box.x+box.w:box.x,kind.endsWith('w')?500:100);
    assert.ok(Math.abs((kind.startsWith('n')?box.y+box.h:box.y)-(kind.startsWith('n')?325:100))<1e-9);
  }
});

test('a narrowed standalone block leaves a writable and droppable adjacent column', () => {
  const place=new Function(between(interactions,'  function narrowSidePlacement(', '  function resolveSpatialPlacement(')+between(interactions,'  function blankWritingPlacement(', '  function blankWritingTarget(')+'\nreturn blankWritingPlacement;')();
  const row={left:0,right:800,top:0,bottom:200,height:200,gap:18,columns:[{left:0,right:800,width:800,cells:[{blockId:'A',left:0,right:360,top:0,bottom:200,width:360,height:200}]}]};
  const expected={mode:'right',targetId:'A',existingWeight:360,newWeight:422};
  assert.deepEqual(place([row],500,80),expected);
  assert.deepEqual(placement({rows:[row],scroller:null},500,80,1),expected);
  assert.equal(place([row],200,80),null);
  assert.equal(place([row],363,80),null);
  assert.equal(place([{...row,columns:[{...row.columns[0],cells:[{...row.columns[0].cells[0],right:790}]}]}],798,80),null);
  const {blocks,node,move}=fixture();
  delete blocks.A.lsRow;delete blocks.B.lsRow;blocks.A.lsWidth=45;
  assert.ok(groups.moveDocumentBlocks(node,['C'],expected,id=>blocks[id],()=> 'new-row'));
  assert.ok(Math.abs(blocks.A.lsColWeight/(blocks.A.lsColWeight+blocks.C.lsColWeight)-360/782)<1e-9);assert.equal(blocks.A.lsColWeight+blocks.C.lsColWeight,2);assert.equal(blocks.A.lsWidth,undefined);
  assert.ok(groups.moveDocumentBlocks(node,['D'],{mode:'right',targetId:'C'},id=>blocks[id],()=> 'third'));
  assert.ok(blocks.D.lsColWeight===1);
});
test('typing next to a narrow block retains its width and creates a genuine column',()=>{
  const insert=new Function(between(interactions,'  function insertBlankDocumentText(', '  function focusBlankWritingTarget(')+'\nreturn insertBlankDocumentText;')();
  const blocks={A:{id:'A',kind:'note',html:'Text',lsWidth:45},B:{id:'B',kind:'note',html:'Next'}};
  const node={blocks:['A','B']};
  const create=(n,after,kind,html)=>{const b={id:'C',kind,html,lsWidth:45};blocks.C=b;n.blocks.splice(n.blocks.indexOf(after)+1,0,b.id);return b;};
  const b=insert(node,{mode:'right',targetId:'A',existingWeight:360,newWeight:422},id=>blocks[id],create);
  assert.deepEqual(node.blocks,['A','C','B']);assert.equal(b.kind,'note');assert.equal(b.html,'');
  assert.equal(b.lsRow,blocks.A.lsRow);assert.ok(Math.abs(b.lsColWeight/(b.lsColWeight+blocks.A.lsColWeight)-422/782)<1e-9);assert.equal(b.lsColWeight+blocks.A.lsColWeight,2);
  assert.equal(blocks.A.lsWidth,undefined);assert.equal(b.lsWidth,undefined);assert.equal(blocks.B.lsRow,undefined);
});
test('text pickup never delays a click and yields native selection only after dwell or while focused',()=>{
  const intent=new Function(between(interactions,'  function textPointerIntent(', '  function updateTextHover(')+'\nreturn textPointerIntent;')();
  assert.equal(intent({overText:true,armed:false}),'pickup');
  assert.equal(intent({overText:true,armed:true}),'native');
  assert.equal(intent({overText:false,armed:true}),'pickup');
  assert.equal(intent({focused:true}),'native');
  assert.equal(intent({grip:true,focused:true,overText:true,armed:true}),'pickup');
  const pickup=between(interactions,'  function startTextPickup(', '  function handleEnteredTableKeydown(');
  assert.ok(pickup.includes('onClickAction:'));
  assert.ok(pickup.includes('placeCaretAtPointOrEnd'));
});

test('trim keyboard input fills right-to-left and rejects invalid or overlong times',()=>{
  const script=readFileSync(new URL('../public/video-interactions.js',import.meta.url),'utf8');
  const digit=new Function(between(script,'  function appendTimeDigit(', '  const icons=')+'\nreturn appendTimeDigit;')();
  let entry=digit('','1',600);entry=digit(entry.digits,'3',600);entry=digit(entry.digits,'0',600);
  assert.deepEqual(entry,{digits:'130',value:90});
  assert.equal(digit('100','5',600),null);
  assert.deepEqual(digit('100','0',600),{digits:'1000',value:600});
  assert.equal(digit('5','9',58),null);
  assert.equal(digit('6','0',600),null);
  assert.equal(digit('000000','1',600),null);
  assert.deepEqual(digit('1234','5',5400),{digits:'12345',value:5025});
});

test('video trim is anchored to the original video and drag has no dedicated move button',()=>{
  const script=readFileSync(new URL('../public/video-interactions.js',import.meta.url),'utf8');
  assert.ok(!script.includes("createElement('dialog')"));
  assert.ok(script.includes('bar.append(panel)'));
  assert.ok(script.includes('connectPlayer(frame)'));
  assert.ok(script.includes('ls-video-surface'));
  assert.ok(!script.includes("button('Drag video to move'"));
  assert.ok(interactions.includes("window.__lsVideoToggle?.(blockEl)"));
});

test('expanded trim strip uses one aligned control row and collision-aware labels',()=>{
  const styles=readFileSync(new URL('../public/video-interactions.css',import.meta.url),'utf8');
  const script=readFileSync(new URL('../public/video-interactions.js',import.meta.url),'utf8');
  assert.match(styles,/\.ls-trim-panel \{[^}]*grid-template-columns:minmax\(0,1fr\) auto/);
  assert.match(styles,/\.ls-trim-track \{[^}]*height:22px/);
  assert.ok(script.includes('panel.dataset.labelLayout'));
});

test('trim initialization rejects unknown duration instead of rendering zero endpoints',()=>{
  const script=readFileSync(new URL('../public/video-interactions.js',import.meta.url),'utf8');
  const initialize=new Function('const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));'+between(script,'  function initialTrimRange(', '  const icons=')+'\nreturn initialTrimRange;')();
  for(const d of [0,NaN,Infinity,-5,.2])assert.equal(initialize({start:0,end:null},d),null);
  assert.deepEqual(initialize({start:180,end:2438},2947),{duration:2947,start:180,end:2438,position:180});
  assert.deepEqual(initialize({start:0,end:null},2947),{duration:2947,start:0,end:null,position:0});
  assert.deepEqual(initialize({start:9999,end:9999},2947),{duration:2947,start:2946,end:2947,position:2946});
  const open=between(script,'  function openTrim(', '  // The legacy canvas');
  const reveal=between(open,'    function reveal(', '    function fail(');
  assert.ok(reveal.indexOf('if(!range)return false')<reveal.indexOf('bar.append(panel)'));
  assert.ok(reveal.indexOf('paint();panel.style.visibility=')<reveal.indexOf('bar.append(panel)'));
  assert.ok(reveal.indexOf('bar.append(panel)')<reveal.indexOf("bar.classList.add('is-expanded')"));
  assert.equal((open.match(/bar\.append\(panel\)/g)||[]).length,1);
  assert.equal((open.match(/bar\.classList\.add\('is-expanded'\)/g)||[]).length,1);
});

test('trim unfolding removes the trigger and slider focus cannot draw external rings',()=>{
  const styles=readFileSync(new URL('../public/video-interactions.css',import.meta.url),'utf8');
  const script=readFileSync(new URL('../public/video-interactions.js',import.meta.url),'utf8');
  const tooltip=readFileSync(new URL('../public/studio-polish.js',import.meta.url),'utf8');
  assert.match(styles,/\.is-expanded > \.ls-video-trim-toggle \{ display:none!important/);
  assert.match(styles,/\.ls-trim-handle,\.ls-trim-playhead\):is\(:focus,:focus-visible\) \{ outline:none!important/);
  assert.ok(tooltip.includes("el.matches('[role=\"slider\"]')"));
  const unfold=between(script,'  function unfoldTrimBar(', '  function openTrim(');
  assert.ok(unfold.includes('bar.animate('));
  assert.ok(unfold.includes('shell.onfinish=cleanup'));
  assert.ok(unfold.includes("bar.classList.remove('is-unfolding')"));
  assert.ok(unfold.includes('prefers-reduced-motion'));
  assert.ok(script.includes('stopUnfold();session=null'));
});

test('optional text group keeps independently identified rows together',()=>{
  const b={A:{id:'A',kind:'note',lsTextGroup:'G',lsWidth:45},B:{id:'B',kind:'note',lsTextGroup:'G',lsWidth:45},C:{id:'C',kind:'note'}};
  const n={blocks:['A','B','C']},lookup=id=>b[id];
  const g=groups.documentGroups(n,lookup);
  assert.deepEqual(g[0].columns[0].ids,['A','B']);assert.equal(g.length,2);
  groups.writeDocumentGroups(n,g,lookup);assert.equal(b.A.lsTextGroup,'G');assert.equal(b.B.lsWidth,45);
  assert.ok(groups.moveDocumentBlocks(n,['A','B'],{mode:'below',targetId:'C'},lookup,()=> 'row'));
  assert.deepEqual(n.blocks,['C','A','B']);assert.deepEqual(groups.documentGroups(n,lookup)[1].columns[0].ids,['A','B']);
  assert.ok(groups.moveDocumentBlocks(n,['A'],{mode:'above',targetId:'C'},lookup,()=> 'row'));
  assert.equal(b.A.lsTextGroup,undefined);assert.equal(b.B.lsTextGroup,'G');
});
test('video-preserving render retains the workspace anchor and matches only the same YouTube source',()=>{
  const same=new Function(between(layout,'  function sameVideoBlock(', '  function replaceAroundWorkspace(')+'\nreturn sameVideoBlock;')();
  const f=url=>({querySelector:()=>({src:url})});
  assert.equal(same(f('https://www.youtube-nocookie.com/embed/ZhsWaYRjk0U?start=180'),f('https://www.youtube-nocookie.com/embed/ZhsWaYRjk0U')),true);
  assert.equal(same(f('https://www.youtube-nocookie.com/embed/ZhsWaYRjk0U'),f('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE')),false);
  const reconcile=between(layout,'  function reconcileWorkspace(', '  function initStableWorkspaceRender(');
  assert.ok(reconcile.includes('if(sameVideoBlock(old,fresh))'));
  assert.ok(!reconcile.includes('oldHost.replaceChildren'));
  const rows=between(layout,'  function layoutDocumentRows(', '  function sameVideoBlock(');
  assert.ok(!rows.includes('createDocumentFragment'));
  assert.ok(rows.includes('if(blockEl.parentNode!==cell)'));
});
test('document indentation and text group actions are connected to keyboard and controls',()=>{
  assert.ok(interactions.includes("e.key==='Tab'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&indentDocumentText"));
  assert.ok(interactions.includes("['textgroup','Text group'"));
  assert.ok(interactions.includes('groupDocumentText(toggle.dataset.lsTextGroupAction)'));
  assert.ok(interactions.includes('if(prev.lsTextGroup)b.lsTextGroup=prev.lsTextGroup'));
});

test('cell drop validates all blocks and appends without replacing existing cell content',()=>{
  const api=new Function(between(interactions,'  function cellDropPayload(', '  let cellDropHover=')+'\nreturn {cellDropPayload,cellDropPlan,applyCellDrop};')();
  const b={T:{id:'T',kind:'table',cells:[['existing','']]},A:{id:'A',kind:'note',html:'<b>alpha</b>'},I:{id:'I',kind:'source',source:'img'},V:{id:'V',kind:'source',source:'video'}};
  const n={blocks:['T','A','I','V'],connections:[['T','A']]},lookup=id=>b[id],sources=id=>id==='img'?{kind:'image',data:'data:image/png;base64,AAAA'}:{kind:'video'},target={blockId:'T',row:0,col:0};
  assert.equal(api.cellDropPlan(n,['A','V'],target,lookup,sources),null);assert.equal(api.cellDropPlan(n,['T'],target,lookup,sources),null);
  assert.equal(api.cellDropPlan(n,['A'],{...target,col:5},lookup,sources),null);assert.equal(n.blocks.length,4);
  const p=api.cellDropPlan(n,['A','I'],target,lookup,sources);assert.ok(api.applyCellDrop(n,p,160,x=>x,()=> 'new'));
  assert.equal(b.T.cells[0][0],'existing<div><b>alpha</b></div><p><img src="data:image/png;base64,AAAA" alt=""></p>');
  assert.deepEqual(n.blocks,['T','V']);assert.deepEqual(n.connections,[]);assert.equal(b.A.html,'<b>alpha</b>');
});
test('freeform cell drop appends separate objects below existing content',()=>{
  const api=new Function(between(interactions,'  function cellDropPayload(', '  let cellDropHover=')+'\nreturn {cellDropPlan,applyCellDrop};')();
  const b={T:{id:'T',kind:'table',cells:[['']],spaces:{'0:0':{height:60,objects:[{id:'existing',y:8,h:40}]}}},A:{id:'A',kind:'note',html:'alpha'},B:{id:'B',kind:'heading',html:'beta'}};
  const n={blocks:['T','A','B']},p=api.cellDropPlan(n,['A','B'],{blockId:'T',row:0,col:0},id=>b[id],()=>null);let i=0;
  assert.ok(api.applyCellDrop(n,p,180,x=>x,()=>String(++i)));
  const s=b.T.spaces['0:0'];assert.equal(s.objects.length,3);assert.equal(s.objects[0].id,'existing');assert.ok(s.objects[1].y>=56);assert.ok(s.objects[2].y>=s.objects[1].y+s.objects[1].h);assert.ok(s.height>=s.objects[2].y+s.objects[2].h);assert.deepEqual(n.blocks,['T']);
});
test('resize updates only geometry during pointer motion and table hover fades earlier',()=>{
  const script=readFileSync(new URL('../public/video-interactions.js',import.meta.url),'utf8');
  const style=readFileSync(new URL('../public/video-interactions.css',import.meta.url),'utf8');
  const move=between(script,'  function move(e)', '  function frameMinimum');
  assert.ok(!move.includes('c16Update'));assert.ok(move.includes('g.worldLeft-wr.left'));assert.ok(style.includes('border-top-left-radius:3px'));
  assert.ok(interactions.includes('TABLE_CELL_DWELL_MS = 30'));
});

test('document toolbar chooses active, selected, or recent valid insertion anchors',()=>{
  const f=new Function(between(interactions,'  function recentInsertionAnchor(', '  function insertFromDocTool(')+'\nreturn recentInsertionAnchor;')();
  const n={blocks:['A','B','C']};
  assert.equal(f(n,'A',new Set(['B']),{study:'s',id:'C'},'s'),'A');
  assert.equal(f(n,null,new Set(['B']),{study:'s',id:'A'},'s'),'B');
  assert.equal(f(n,null,new Set(),{study:'s',id:'A'},'s'),'A');
  assert.equal(f(n,null,new Set(),{study:'other',id:'A'},'s'),'C');
  assert.equal(f({blocks:[]},null,new Set(),null,'s'),null);
});
test('video trim fits video width and dismiss commits without an apply button',()=>{
  const script=readFileSync(new URL('../public/video-interactions.js',import.meta.url),'utf8'),styles=readFileSync(new URL('../public/video-interactions.css',import.meta.url),'utf8');
  assert.ok(script.includes("if(session&&!session.el.contains(target))closeTrim(true)"));
  assert.ok(script.includes("if(!g.moved&&g.kind==='move')closeTrim(true)"));
  assert.ok(!script.includes('data-save title="Apply trim"'));
  assert.match(styles,/\.ls-video-trimbar\.is-expanded \{ width:100%;max-width:700px;right:50%;transform:translateX\(50%\)/);
  assert.ok(interactions.includes('window.__lsVideoCommitForDrag?.(g.blockEl)'));
});
test('explicit text boxes retain a height and scroll mode and Enter defaults to grouped rows',()=>{
  assert.ok(interactions.includes("writing.lsTextBox=true;writing.lsTextHeight=150;writing.lsTextOverflow='grow'"));
  assert.ok(interactions.includes("if(!b.lsTextGroup)b.lsTextGroup='text_'+makeId()"));
  assert.ok(interactions.includes('splitDocumentText(ed,true)'));
  assert.ok(layout.includes("ed.classList.toggle('ls-text-scroll'"));
});

test('toolbar drag and page video resize capture their own pointer',()=>{
 assert.ok(interactions.includes('button.setPointerCapture(ev.pointerId)'));
 assert.ok(interactions.includes('state.gesture.capture=container'));
 assert.ok(interactions.includes("blockEl.classList.contains('ls-video-block')"));
});

test('text hover dwell is anchored to a fixed position, not accumulated while moving',()=>{
 const f=new Function(between(interactions,'  function sameSettledPoint(', '  let textHover=')+'\nreturn sameSettledPoint;')();
 const p={anchorX:10,anchorY:10};
 assert.equal(f(p,12,12),true);assert.equal(f(p,14,10),true);assert.equal(f(p,15,10),false);
 assert.equal(f(p,13,13),false);
 assert.ok(interactions.includes('TEXT_EDIT_DWELL_MS=420'));
 assert.ok(interactions.includes('sameSettledPoint(textHover,e.clientX,e.clientY,TEXT_EDIT_SETTLE_RADIUS)'));
});
test('discarding a whitespace draft restores only preview geometry and preserves deliberate blanks',()=>{
 const api=new Function(between(interactions,'  const BLANK_LAYOUT_KEYS=', '  function commitBlankDraft(')+'\nreturn {blankLayoutFields,discardBlankDraftRecord,hasBlankDraftContent};')();
 const A={id:'A',kind:'note',lsWidth:45},B={id:'B',kind:'note',lsTextBox:true,html:''};
 const before=api.blankLayoutFields(A);
 A.lsRow='temp';A.lsColumn='A';A.lsColWeight=.9;delete A.lsWidth;
 const after=api.blankLayoutFields(A);
 const D={id:'D',kind:'note',html:'',lsBlankDraft:{layout:[{id:'A',before,after}]}};
 const node={blocks:['A','D','B']},blocks={A,B,D};
 assert.equal(api.hasBlankDraftContent(D),false);assert.equal(api.hasBlankDraftContent({kind:'note',html:'<br>&nbsp;'}),false);
 assert.equal(api.hasBlankDraftContent({kind:'note',html:'<b>hello</b>'}),true);
 assert.equal(api.hasBlankDraftContent({kind:'source'}),true);
 assert.ok(api.discardBlankDraftRecord(node,blocks,'D'));assert.deepEqual(node.blocks,['A','B']);assert.equal(A.lsWidth,45);assert.equal(A.lsRow,undefined);assert.equal(blocks.B,B);assert.equal(blocks.D,undefined);
 assert.equal(api.discardBlankDraftRecord(node,blocks,'B'),false);
});
test('click-created draft skips initial save and is cleaned before the next interaction',()=>{
 assert.ok(interactions.includes('renderDocumentFocus(b.id,true,false)'));
 assert.ok(interactions.includes('discardActiveBlankDraft();'));
 assert.ok(interactions.includes('commitBlankDraft(ed.dataset.studyEdit)'));
 assert.ok(layout.includes('recoverBlankDrafts?.(node)'));
});

test('discarding a draft does not undo another width edit made after the draft',()=>{
 const api=new Function(between(interactions,'  const BLANK_LAYOUT_KEYS=', '  function commitBlankDraft(')+'\nreturn {blankLayoutFields,discardBlankDraftRecord};')();
 const A={id:'A',lsWidth:40},before=api.blankLayoutFields(A);A.lsWidth=60;const after=api.blankLayoutFields(A);A.lsWidth=75;
 const blocks={A,D:{id:'D',lsBlankDraft:{layout:[{id:'A',before,after}]}}},node={blocks:['A','D']};
 assert.ok(api.discardBlankDraftRecord(node,blocks,'D'));assert.equal(A.lsWidth,75);
});

test('Enter and command Enter create actual contiguous groups with separate row identities',()=>{
 const split=new Function(between(interactions,'  function splitTextGroup(', '  function splitDocumentText(')+'\nreturn splitTextGroup;')();
 const runs=new Function(between(layout,'  function textGroupRuns(', '  function ensureTextGroupControls(')+'\nreturn textGroupRuns;')();
 const ids=new Function(between(interactions,'  function groupRunIds(', '  function selectTextGroup(')+'\nreturn groupRunIds;')();
 const blocks={A:{id:'A',kind:'note',html:'one',lsWidth:44}},node={blocks:['A']};let seq=0;const uid=()=>String(++seq),lookup=id=>blocks[id];
 const create=(n,after,kind,html)=>{const b={id:uid(),kind,html,lsWidth:lookup(after).lsWidth};blocks[b.id]=b;n.blocks.splice(n.blocks.indexOf(after)+1,0,b.id);return b};
 const B=split(node,blocks.A,'one','two',false,lookup,create,uid);const C=split(node,B,'two','three',false,lookup,create,uid);
 assert.deepEqual(ids(node,B.id,lookup),['A',B.id,C.id]);assert.equal(runs(node.blocks,lookup).length,1);
 const D=split(node,B,'two','new group',true,lookup,create,uid);
 assert.deepEqual(ids(node,B.id,lookup),['A',B.id]);assert.deepEqual(ids(node,D.id,lookup),[D.id,C.id]);assert.equal(groups.documentGroups(node,lookup).length,2);
 assert.ok(groups.moveDocumentBlocks(node,['A',B.id],{mode:'below',targetId:D.id},lookup,uid));assert.deepEqual(node.blocks,[D.id,C.id,'A',B.id]);
});
test('placeholder height rules no longer compete with compact paragraph minimum height',()=>{
 const styles=readFileSync(new URL('../public/studio-polish.css',import.meta.url),'utf8');
 assert.match(styles,/:not\(\.ls-text-box\) > \.study-edit\[data-study-edit\] \{ min-height:1\.45em!important/);
 assert.match(styles,/\.study-block\.ls-text-box > \.study-edit\[data-study-edit\] \{min-height:var\(--ls-text-height,80px\)!important/);
 assert.ok(interactions.includes("g.container.releasePointerCapture(ev.pointerId)"));
});

test('explicit groups retain independent layout, support nesting and reject crossing memberships',()=>{
 const {node,blocks,lookup,move}=fixture();
 const before=JSON.stringify(blocks);
 let serial=0;const make=()=> 'group'+ ++serial;
 const inner=groups.addExplicitGroup(node,['A','B'],make);
 const outer=groups.addExplicitGroup(node,['A','B','C'],make);
 assert.ok(inner&&outer);
 assert.equal(JSON.stringify(blocks),before);
 assert.equal(groups.addExplicitGroup(node,['B','D'],make),null);
 assert.equal(groups.addExplicitGroup(node,['A','B'],make),null);
 assert.equal(groups.compoundCanPlace(node,outer.ids,{mode:'right'},lookup),false);
 assert.equal(move(outer.ids,'below','E'),true);
 assert.deepEqual(node.blocks,['D','E','A','B','C']);
 assert.equal(blocks.A.lsColWeight,2);
 assert.equal(blocks.B.lsColWeight,1);
 assert.deepEqual(groups.explicitGroups(node).map(g=>g.ids),[['A','B'],['A','B','C']]);
 assert.ok(groups.removeExplicitGroup(node,outer.id));
 assert.deepEqual(groups.explicitGroups(node),[inner]);
 assert.deepEqual(node.blocks,['D','E','A','B','C']);
});
test('typing inside a nested group extends all its ancestors, deletion prunes memberships',()=>{
 const {node}=fixture();let serial=0;const make=()=> 'group'+ ++serial;
 groups.addExplicitGroup(node,['A','B'],make);groups.addExplicitGroup(node,['A','B','C'],make);
 node.blocks.splice(1,0,'F');groups.extendExplicitGroups(node,'A','F');
 assert.deepEqual(groups.explicitGroups(node).map(g=>g.ids),[['A','F','B'],['A','F','B','C']]);
 node.blocks=node.blocks.filter(id=>!['A','B'].includes(id));
 assert.deepEqual(groups.explicitGroups(node).map(g=>g.ids),[['F','C']]);
});

test('recursive layout renders image plus nested heading/body without flattening either group',()=>{
 const {node,blocks,lookup}=fixture();let serial=0;const make=()=> 'r'+ ++serial;
 const child=groups.addExplicitGroup(node,['B','C'],make,{flow:'vertical'});
 const parent=groups.addExplicitGroup(node,['A','B','C'],make,{flow:'horizontal'});
 assert.deepEqual(groups.recursiveRoots(node).map(g=>g.id),[parent.id]);
 assert.deepEqual(groups.groupChildren(parent,groups.explicitGroups(node),node.blocks).map(c=>c.id),['A',child.id]);
 assert.deepEqual(groups.recursiveLayoutPlan(node,lookup).map(row=>row.recursive?.id||row.columns[0].ids[0]),[parent.id,'D','E']);
 assert.equal(groups.explicitGroups(node).find(g=>g.id===child.id).flow,'vertical');
 assert.equal(blocks.A.lsColWeight,2);
});
test('nested edge insertion creates a new perpendicular subgroup instead of flattening a column',()=>{
 const {node,lookup}=fixture();let serial=0;const make=()=> 'r'+ ++serial;
 const inner=groups.addExplicitGroup(node,['B','C'],make,{flow:'vertical'});
 const outer=groups.addExplicitGroup(node,['A','B','C'],make,{flow:'horizontal'});
 assert.ok(groups.moveDocumentBlocks(node,['D'],{mode:'region-right',targetId:'B',groupId:inner.id},lookup,make));
 assert.deepEqual(node.blocks,['A','B','D','C','E']);
 const list=groups.explicitGroups(node);
 assert.deepEqual(list.find(g=>g.id===outer.id).ids,['A','B','D','C']);
 assert.deepEqual(list.find(g=>g.id===inner.id).ids,['B','D','C']);
 assert.ok(list.some(g=>g.flow==='horizontal'&&g.ids.join(',')==='B,D'));
 assert.equal(groups.moveDocumentBlocks(node,['B','D'],{mode:'region-after',targetId:'B',groupId:inner.id},lookup,make),false);
});
test('singleton placeholder region keeps identity, dimensions and overflow as children are added',()=>{
 const {node,lookup}=fixture();let serial=0;const make=()=> 'r'+ ++serial;
 const region=groups.addExplicitGroup(node,['A'],make,{region:true,flow:'vertical',minHeight:160});
 assert.ok(region);assert.ok(groups.updateGroupProperties(node,region.id,{width:72,minHeight:280,overflow:'scroll'}));
 assert.ok(groups.moveDocumentBlocks(node,['D'],{mode:'region-after',targetId:'A',groupId:region.id},lookup,make));
 const g=groups.explicitGroups(node).find(g=>g.id===region.id);
 assert.deepEqual(g.ids,['A','D']);assert.equal(g.width,72);assert.equal(g.minHeight,280);assert.equal(g.overflow,'scroll');
 assert.ok(g.region);assert.equal(g.flow,'vertical');
});
test('free layout reposition stores position without changing document membership',()=>{
 const {node,lookup}=fixture();let serial=0;const make=()=> 'r'+ ++serial;
 const region=groups.addExplicitGroup(node,['A','B'],make,{flow:'free'});
 const position={x:15,y:70,w:42};
 assert.ok(groups.moveDocumentBlocks(node,['A'],{mode:'region-free',targetId:'A',groupId:region.id,position},lookup,make));
 assert.deepEqual(node.blocks,['A','B','C','D','E']);
 assert.deepEqual(groups.explicitGroups(node)[0].positions.A,position);
 assert.ok(groups.moveDocumentBlocks(node,['C'],{mode:'region-outside-before',targetId:'A',groupId:region.id},lookup,make));
 assert.deepEqual(node.blocks,['C','A','B','D','E']);
 assert.deepEqual(groups.explicitGroups(node)[0].ids,['A','B']);
});
test('recursive hit testing picks the deepest region and a perpendicular edge',()=>{
 const pick=new Function(between(interactions,'  function recursivePlacement(', '  function resolveSpatialPlacement(')+'\nreturn recursivePlacement;')();
 const rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
 const snapshot={rows:[],picked:['D'],recursive:[
   {id:'outer',ids:['A','B','C'],flow:'horizontal',root:true,...rect(0,0,300,200),children:[
    {id:'A',ids:['A'],blockId:'A',...rect(0,0,140,200)},
    {id:'inner',ids:['B','C'],blockId:'B',...rect(150,0,300,200)}]},
   {id:'inner',ids:['B','C'],flow:'vertical',root:false,...rect(150,0,300,200),children:[
    {id:'B',ids:['B'],blockId:'B',...rect(150,10,300,90)},
    {id:'C',ids:['C'],blockId:'C',...rect(150,100,300,190)}]}
 ]};
 const p=pick(snapshot,296,50);assert.equal(p.groupId,'inner');assert.equal(p.targetId,'B');assert.equal(p.mode,'region-right');
 const outside=pick(snapshot,100,201);assert.equal(outside.mode,'region-outside-after');
});
test('direct container toolbar and editable regions are connected without an inspector',()=>{
 assert.ok(interactions.includes("['container','Container',containerIcon]"));
 assert.ok(interactions.includes("['image','Image',imageToolIcon]"));
 assert.ok(!interactions.includes("function initStructurePanel("));
 assert.ok(interactions.includes("ls-explicit-resize"));
 assert.ok(interactions.includes("splitTextGroup(node,b,rangeHTML(left),rangeHTML(right),separate,getBlockObj,insertDocumentBlock,uid,inContainer)"));
 assert.ok(layout.includes("function renderRecursive("));
 assert.ok(layout.includes("ls-image-placeholder-upload"));
});

test('only intentional blank text and heading boxes display placeholder faces, even with browser blank markup',()=>{
 const kind=new Function(between(layout,'  function textPlaceholderKind(', '  function refreshTextPlaceholder(')+'\nreturn textPlaceholderKind;')();
 const editor=(textContent='',media=false)=>({textContent,querySelector:()=>media?{}:null});
 assert.equal(kind({kind:'note',lsTextBox:true},editor()),'text');
 assert.equal(kind({kind:'heading',lsTextHeight:44},editor('\u200b\ufeff ')),'heading');
 assert.equal(kind({kind:'note',lsTextBox:true},editor('Written text')),null);
 assert.equal(kind({kind:'note',lsTextBox:true},editor('',true)),null);
 assert.equal(kind({kind:'note',lsBlankDraft:{},lsTextBox:true},editor()),null);
 assert.equal(kind({kind:'note'},editor()),null);
 assert.equal(kind({kind:'note',lsTextBox:true,lsImagePlaceholder:true},editor()),null);
});
test('explicit toolbar text and heading insertion preserves the empty face until editing',()=>{
 assert.ok(interactions.includes("renderDocumentFocus(writing?.id||b.id,true,true,['note','heading','image','container'].includes(kind)||kind==='video')"));
 assert.ok(interactions.includes("if(ed&&!selectOnly)"));
 assert.ok(interactions.includes('refreshTextPlaceholder?.(ed.closest'));
 const css=readFileSync(new URL('../public/studio-polish.css',import.meta.url),'utf8');
 assert.ok(css.includes('.ls-empty-text-placeholder:has(> .study-edit:focus) > .ls-text-placeholder-face'));
 assert.ok(css.includes('outline:1px dashed #d6d6da;outline-offset:2px;border-radius:7px;'));
});

test('empty containers retain their own identity when content is dragged inside and out',()=>{
 const {node,blocks,lookup}=fixture();let n=0;const make=()=> 'container'+ ++n;
 blocks.X={id:'X',kind:'note',lsContainerAnchor:true};node.blocks.push('X');
 const g=groups.createEmptyContainer(node,'X',make);
 assert.equal(g.anchorId,'X');
 assert.ok(groups.moveDocumentBlocks(node,['A'],{mode:'region-into',targetId:'X',groupId:g.id},lookup,make));
 assert.deepEqual(groups.explicitGroups(node).find(x=>x.id===g.id).ids,['X','A']);
 assert.ok(groups.moveDocumentBlocks(node,['A'],{mode:'region-outside-after',targetId:'X',groupId:g.id},lookup,make));
 const empty=groups.explicitGroups(node).find(x=>x.id===g.id);
 assert.deepEqual(empty.ids,['X']);assert.equal(empty.anchorId,'X');assert.equal(empty.minHeight,150);
 assert.equal(blocks.A.html,'A');
});
test('empty and filled containers can be nested as units, then removed from the outer container',()=>{
 const {node,blocks,lookup}=fixture();let n=0;const make=()=> 'container'+ ++n;
 for(const id of ['X','Y']){blocks[id]={id,kind:'note',lsContainerAnchor:true};node.blocks.push(id);}
 const outer=groups.createEmptyContainer(node,'X',make),inner=groups.createEmptyContainer(node,'Y',make);
 assert.ok(groups.moveDocumentBlocks(node,['B'],{mode:'region-into',targetId:'Y',groupId:inner.id},lookup,make));
 assert.ok(groups.moveDocumentBlocks(node,['Y','B'],{mode:'region-into',targetId:'X',groupId:outer.id},lookup,make));
 let list=groups.explicitGroups(node);
 const parent=list.find(x=>x.id===outer.id);
 assert.deepEqual(groups.groupChildren(parent,list,node.blocks).map(x=>x.id),['X',inner.id]);
 assert.deepEqual(list.find(x=>x.id===inner.id).ids,['Y','B']);
 assert.ok(groups.moveDocumentBlocks(node,['Y','B'],{mode:'region-outside-after',targetId:'X',groupId:outer.id},lookup,make));
 list=groups.explicitGroups(node);
 assert.deepEqual(list.find(x=>x.id===outer.id).ids,['X']);
 assert.deepEqual(list.find(x=>x.id===inner.id).ids,['Y','B']);
});
test('a center drop wraps the original block and incoming block without overwriting either',()=>{
 const {node,blocks,lookup}=fixture();let n=0;const make=()=> 'container'+ ++n;
 assert.ok(groups.moveDocumentBlocks(node,['C'],{mode:'into-block',targetId:'A'},lookup,make));
 const g=groups.explicitGroups(node)[0];
 assert.ok(g.region);assert.equal(g.flow,'vertical');assert.deepEqual(g.ids,['A','C']);
 assert.equal(blocks.A.html,'A');assert.equal(blocks.C.html,'C');
 assert.ok(groups.moveDocumentBlocks(node,['D'],{mode:'into-block',targetId:'C'},lookup,make));
 const list=groups.explicitGroups(node);
 assert.deepEqual(list.find(x=>x.id===g.id).ids,['A','C','D']);
 assert.ok(list.some(x=>x.ids.join(',')==='C,D'));
});
test('center target is distinct from an edge and empty container has an interior drop target',()=>{
 const rect={left:0,top:0,right:300,bottom:150,width:300,height:150};
 const hit=new Function(between(interactions,'  function centerBlockPlacement(', '  function resolveSpatialPlacement(')+'\nreturn {centerBlockPlacement,recursivePlacement};')();
 const snapshot={blocks:[{id:'A',...rect}],rows:[],picked:['B'],recursive:[]};
 assert.equal(hit.centerBlockPlacement(snapshot,150,75).mode,'into-block');
 assert.equal(hit.centerBlockPlacement(snapshot,3,75),null);
 const target={id:'g',anchorId:'X',ids:['X'],root:true,flow:'vertical',children:[],...rect};
 assert.equal(hit.recursivePlacement({rows:[],recursive:[target],picked:['B']},150,75,true).mode,'region-into');
 assert.equal(hit.recursivePlacement({rows:[],recursive:[target],picked:['B']},150,1,true).mode,'region-outside-before');
});
test('text containers use standard Enter block splitting just like page flow',()=>{
 const slice=between(interactions,'  function splitDocumentText(', '  const slashChoices=');
 assert.ok(!slice.includes("lsTextMode==='rich'"));
 assert.ok(slice.includes("const inContainer=explicitGroupList().some(g=>g.region&&g.ids.includes(b.id));"));
 const kind=new Function(between(layout,'  function textPlaceholderKind(', '  function refreshTextPlaceholder(')+'\nreturn textPlaceholderKind;')();
 assert.equal(kind({kind:'note',lsContainerAnchor:true,lsTextBox:true},{textContent:'',querySelector:()=>null}),null);
});

test('nested container perimeter arranges a sibling in its parent; the interior nests within it',()=>{
 const pick=new Function(between(interactions,'  function recursivePlacement(', '  function resolveSpatialPlacement(')+'\nreturn recursivePlacement;')();
 const rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
 const outer={id:'outer',ids:['X','Y','Z'],anchorId:'X',root:true,flow:'horizontal',...rect(0,0,400,200),children:[
  {id:'inner',ids:['Y'],blockId:'Y',...rect(10,10,190,190)},
  {id:'Z',ids:['Z'],blockId:'Z',...rect(210,10,390,190)}
 ]};
 const inner={id:'inner',ids:['Y'],anchorId:'Y',root:false,flow:'vertical',children:[],...rect(10,10,190,190)};
 const snapshot={rows:[],recursive:[outer,inner],picked:['Z']};
 const edge=pick(snapshot,189,100,true);
 assert.equal(edge.mode,'region-right');assert.equal(edge.groupId,'outer');assert.equal(edge.targetId,'Y');
 const center=pick(snapshot,100,100,true);
 assert.equal(center.mode,'region-into');assert.equal(center.groupId,'inner');
});

test('the Text tool initializes the same container model with a rich writing child',()=>{
 const {node,blocks,lookup}=fixture();let n=0;const make=()=> 'container'+ ++n;
 blocks.X={id:'X',kind:'note',lsContainerAnchor:true};blocks.W={id:'W',kind:'note',lsTextBox:true,lsTextMode:'rich',html:'One paragraph'};
 node.blocks.push('X','W');
 const g=groups.createEmptyContainer(node,'X',make);
 groups.extendExplicitGroups(node,'X','W');
 assert.equal(groups.writingContainerForBlock(node,'W',lookup).id,g.id);
 assert.ok(groups.moveDocumentBlocks(node,['A'],{mode:'into-block',targetId:'W'},lookup,make));
 const list=groups.explicitGroups(node);
 assert.equal(list.length,1);
 assert.deepEqual(list[0].ids,['X','W','A']);
 assert.equal(list[0].id,g.id);assert.equal(blocks.W.html,'One paragraph');
 assert.equal(groups.writingContainerForBlock(node,'W',lookup),null);
});
test('a text-only container can receive a nested container without wrapping its writing child again',()=>{
 const {node,blocks,lookup}=fixture();let n=0;const make=()=> 'container'+ ++n;
 blocks.X={id:'X',kind:'note',lsContainerAnchor:true};
 blocks.W={id:'W',kind:'note',lsTextMode:'rich',html:'Text'};
 blocks.Y={id:'Y',kind:'note',lsContainerAnchor:true};
 node.blocks.push('X','W','Y');
 const outer=groups.createEmptyContainer(node,'X',make);
 groups.extendExplicitGroups(node,'X','W');
 const inner=groups.createEmptyContainer(node,'Y',make);
 assert.ok(groups.moveDocumentBlocks(node,['Y'],{mode:'into-block',targetId:'W'},lookup,make));
 const list=groups.explicitGroups(node);
 assert.deepEqual(groups.groupChildren(list.find(g=>g.id===outer.id),list,node.blocks).map(c=>c.id),['X','W',inner.id]);
});
test('both toolbar shortcuts and click-to-write use the same container engine',()=>{
 assert.ok(interactions.includes("const isContainer=kind==='container'||kind==='note'"));
 assert.ok(interactions.includes("api.extendExplicitGroups(node,b.id,writing.id)"));
 assert.ok(interactions.includes("group?.ids||[b.id]"));
 assert.ok(interactions.includes("!target?.lsContainerAnchor"));
 assert.ok(!interactions.includes("b.lsTextMode='rich'"));
 assert.ok(layout.includes("writeInContainer?.(face.dataset.explicitGroup)"));
});

test('dragging a unified text container beside a legacy block preserves independent column layout',()=>{
 const {node,blocks,lookup}=fixture();let n=0;const make=()=> 'container'+ ++n;
 blocks.X={id:'X',kind:'note',lsContainerAnchor:true};blocks.W={id:'W',kind:'note',lsTextMode:'rich',html:'Text'};
 node.blocks.push('X','W');
 const g=groups.createEmptyContainer(node,'X',make);
 groups.extendExplicitGroups(node,'X','W');
 assert.ok(groups.moveDocumentBlocks(node,['X','W'],{mode:'right',targetId:'C'},lookup,make));
 const row=groups.recursiveLayoutPlan(node,lookup).find(row=>row.recursiveById?.X);
 assert.ok(row);
 assert.deepEqual(row.columns.map(c=>c.ids),[['C'],['X']]);
 assert.equal(row.recursiveById.X.id,g.id);
 assert.deepEqual(row.recursiveById.X.ids,['X','W']);
 assert.equal(blocks.W.html,'Text');
});

test('container perimeter creates independent columns while the center remains an interior drop',()=>{
 const rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
 const g={id:'G',anchorId:'X',ids:['X'],root:true,flow:'vertical',children:[],...rect(0,0,300,150)};
 const snapshot={rows:[{...rect(0,0,500,150),gap:16,columns:[{cells:[{blockId:'X',...rect(0,0,300,150)}]}]}],blocks:[],recursive:[g],picked:['Y']};
 const p=placement(snapshot,298,75,1,true);
 assert.equal(p.mode,'right');assert.equal(p.targetId,'X');
 assert.equal(placement(snapshot,440,75,1,true).mode,'right');
 assert.equal(placement(snapshot,150,75,1,true).mode,'region-into');
 assert.equal(placement(snapshot,150,2,1,true).mode,'region-outside-before');
});
test('two populated containers share a row without flattening their contents',()=>{
 const {node,blocks,lookup}=fixture();let n=0;const make=()=> 'container'+ ++n;
 for(const id of ['X','Y'])blocks[id]={id,kind:'note',lsContainerAnchor:true};
 for(const id of ['U','V'])blocks[id]={id,kind:'note',lsTextMode:'rich',html:id};
 node.blocks.push('X','U','Y','V');
 const x=groups.createEmptyContainer(node,'X',make);groups.extendExplicitGroups(node,'X','U');
 const y=groups.createEmptyContainer(node,'Y',make);groups.extendExplicitGroups(node,'Y','V');
 assert.ok(groups.moveDocumentBlocks(node,['Y','V'],{mode:'right',targetId:'X'},lookup,make));
 const row=groups.recursiveLayoutPlan(node,lookup).find(r=>r.recursiveById?.X);
 assert.deepEqual(row.columns.map(c=>c.ids),[['X'],['Y']]);
 assert.deepEqual(row.recursiveById.X.ids,['X','U']);
 assert.deepEqual(row.recursiveById.Y.ids,['Y','V']);
 assert.equal(row.recursiveById.X.id,x.id);assert.equal(row.recursiveById.Y.id,y.id);
});
test('corner dimensions respect width bounds, zoom and independent height movement',()=>{
 const size=new Function(between(interactions,'  function cornerDimensions(', '  function startExplicitResize(')+'\nreturn cornerDimensions;')();
 assert.deepEqual(size(300,150,-100,50,500),{width:40,height:200});
 assert.deepEqual(size(300,150,1000,-200,500),{width:100,height:30});
 assert.deepEqual(size(300,150,0,50,500,2),{width:60,height:100});
 assert.ok(interactions.includes("if(groupCorner)appendCorner(groupCorner.rect,groupCorner.id,null)"));
});
test('container selection rectangle selects intersecting children as units, including nested groups',()=>{
 const range=new Function(between(interactions,'  function containerRangeIds(', '  let containerHover=')+'\nreturn containerRangeIds;')();
 const children=[{ids:['A'],left:0,right:90,top:0,bottom:90},{ids:['B','C'],left:100,right:190,top:0,bottom:90},{ids:['D'],left:0,right:90,top:100,bottom:190}];
 assert.deepEqual(range(children,10,10,120,50),['A','B','C']);
 assert.deepEqual(range(children,70,150,10,20),['A','D']);
 assert.deepEqual(range(children,110,20,150,50),['B','C']);
});

const highlightEngine=new Function(between(interactions,'  function documentHighlightEdges(', '  function initExplicitGroupOverlay(')+'\nreturn {documentHighlightEdges,documentHighlightItems};')();
const highlightRect=(left,top,right,bottom)=>({left,top,right,bottom});
test('coincident nested container edges are rendered once at the strongest active boundary',()=>{
 const r=highlightRect(0,0,300,200);
 const edges=highlightEngine.documentHighlightEdges([{id:'parent',strength:1,rect:r},{id:'child',strength:2,rect:r},{id:'leaf',strength:3,rect:r}]);
 assert.equal(edges.length,4);
 assert.ok(edges.every(e=>e.id==='leaf'&&e.strength===3));
});
test('partially shared and near-coincident outlines are clipped rather than offset into parallel lines',()=>{
 const edges=highlightEngine.documentHighlightEdges([
  {id:'outer',strength:1,rect:highlightRect(0,0,300,200)},
  {id:'inner',strength:3,rect:highlightRect(2,20,150,180)}
 ]);
 const shared=edges.filter(e=>e.axis==='v'&&e.at<=4);
 assert.deepEqual(shared.map(e=>[e.start,e.end,e.strength]),[[20,180,3],[0,20,1],[180,200,1]]);
});
test('hovering elsewhere cannot draw another hierarchy over selected blocks',()=>{
 const rect=highlightRect(0,0,100,100);
 const g=[{id:'outer',ids:['A','B'],rect},{id:'unrelated',ids:['C','D'],rect}];
 const leaves=['A','B','C','D'].map(id=>({id,rect}));
 const items=highlightEngine.documentHighlightItems(g,leaves,['A'],null,'unrelated','C');
 assert.deepEqual(items.map(i=>[i.id,i.strength]),[['A',3],['outer',1]]);
 const hover=highlightEngine.documentHighlightItems(g,leaves,[],null,null,'C');
 assert.deepEqual(hover.map(i=>[i.id,i.strength]),[['C',2],['unrelated',1]]);
});
test('ordinary page blocks and adjacent selected siblings use the same shared-edge renderer',()=>{
 const leaves=[{id:'A',rect:highlightRect(0,0,100,100)},{id:'B',rect:highlightRect(100,0,200,100)}];
 const items=highlightEngine.documentHighlightItems([],leaves,['A','B'],null,null,null);
 const edges=highlightEngine.documentHighlightEdges(items);
 assert.equal(edges.filter(e=>e.axis==='v'&&e.at===100).length,1);
 assert.equal(edges.length,7);
 assert.ok(interactions.includes('syncHighlightOwners(container,items)'));
 assert.ok(!interactions.includes("outline.className='ls-explicit-outline'"));
});

test('document Video tool is present for click and drag, with a distinct placeholder',()=>{
 assert.ok(interactions.includes("['video','Video',videoToolIcon]"));
 assert.ok(interactions.includes("new Set(['note','heading','table','map','container','image','video'])"));
 assert.ok(interactions.includes("b.lsVideoPlaceholder=true"));
 const kind=new Function(between(layout,'  function textPlaceholderKind(', '  function refreshTextPlaceholder(')+'\nreturn textPlaceholderKind;')();
 assert.equal(kind({kind:'note',lsVideoPlaceholder:true,lsTextBox:true},{textContent:'',querySelector:()=>null}),null);
});
test('filling a video placeholder retains its identity, placement and trim range',()=>{
 const b={id:'V',kind:'note',lsVideoPlaceholder:true,lsTextHeight:150,lsRow:'R',lsColumn:'C',lsWidth:65};
 const n={blocks:['V']};let adds=0,focus=null;
 const fill=new Function('currentNode','getBlockObj','parseYouTubeLink','isReadingMode','rfAdd','actualFolder','renderDocumentFocus',between(interactions,'  function fillVideoPlaceholder(', '  function videoEmbedURL(')+'\nreturn fillVideoPlaceholder;')(()=>n,()=>b,url=>url==='valid'?{url:'https://www.youtube.com/watch?v=M7lc1UVf-VE',start:30,end:90}:null,()=>false,()=>{adds++;return {id:'source'}},()=>({id:'folder'}),id=>{focus=id});
 assert.equal(fill('V','invalid'),false);assert.equal(adds,0);
 assert.equal(fill('V','valid'),true);assert.equal(adds,1);assert.equal(focus,'V');
 assert.deepEqual(b.lsVideoTrim,{start:30,end:90});assert.equal(b.kind,'source');assert.equal(b.source,'source');
 assert.equal(b.lsRow,'R');assert.equal(b.lsColumn,'C');assert.equal(b.lsWidth,65);assert.equal(b.lsVideoPlaceholder,undefined);
});

// Route restoration waits for workspace hydration and validates document identity.
const routeCode = between(layout, '  function resolveWorkspaceRoute(', '  function enhanceDocumentPage(');
const routeFixture = new Function(routeCode + '\nreturn resolveWorkspaceRoute;')();
test('refresh restores canvas and writing mode, with safe missing-page fallback', () => {
  const nodes={'study-home':{kind:'folder'}, chapter:{kind:'folder'}, doc:{kind:'canvas',layout:'document'}, board:{kind:'canvas',layout:'board'}};
  const route=(page,studyId,extra={})=>routeFixture({version:1,page,studyId,studyEdit:true,...extra},nodes,{nucleus:{}},['section']);
  assert.equal(route('canvas','doc').studyId,'doc');
  assert.equal(route('canvas','board').page,'canvas');
  assert.equal(route('canvas','doc').studyEdit,true);
  assert.equal(route('study','chapter',{l10Read:true}).l10Read,true);
  assert.equal(route('sub-work','chapter',{writingEdit:false}).writingEdit,false);
  assert.equal(route('canvas','deleted').page,'study-library');
  assert.equal(route('canvas','__proto__').page,'study-library');
  assert.equal(route('nucleus','').page,'nucleus');
  assert.equal(route('invalid',''),null);
  assert.equal(Object.keys(nodes).length,4);
});
test('startup render does not overwrite saved route before IndexedDB hydration', () => {
  const harness = new Function(routeCode + `
    let ready=false,page='home',studyId='',studyEdit=false,writingEdit=true,l10Read=false,folder='nucleus';
    const T={nucleus:{}},sections=[],nodes={};
    const st=()=>({nodes}),v3Init=()=>{};
    let stored=JSON.stringify({version:1,page:'canvas',studyId:'doc',studyEdit:true});
    const sessionStorage={getItem:()=>stored,setItem:(_,s)=>{stored=s}};
    const events={},window={addEventListener:(name,fn)=>{events[name]=fn}};
    let render=()=>page;
    initWorkspaceRoutePersistence();render();
    const initial=JSON.parse(stored).studyId;
    nodes.doc={kind:'canvas'};ready=true;render();
    const restored={page,studyId,studyEdit};
    page='home';render();const home=JSON.parse(stored).page;
    studyEdit=false;events.pagehide();
    return {initial,restored,home,mode:JSON.parse(stored).studyEdit};
  ` )();
  assert.deepEqual(harness,{initial:'doc',restored:{page:'canvas',studyId:'doc',studyEdit:true},home:'home',mode:false});
});

test('projected moves use the real recursive layout without mutating saved records',()=>{
 const api=new Function(between(layout,'  function explicitGroups(', '  function ensureBlockRail')+'\nreturn {projectDocumentMove,moveDocumentBlocks,recursiveLayoutPlan,explicitGroups,createEmptyContainer,extendExplicitGroups};')();
 const {node,blocks,lookup}=fixture();let serial=0;const make=()=> 'g'+ ++serial;
 blocks.X={id:'X',kind:'note',lsContainerAnchor:true};blocks.W={id:'W',kind:'note',html:'writing'};
 node.blocks.push('X','W');const region=api.createEmptyContainer(node,'X',make);api.extendExplicitGroups(node,'X','W');
 for(const [ids,p] of [[['C'],{mode:'right',targetId:'D'}],[['X','W'],{mode:'left',targetId:'D'}],[['C'],{mode:'region-into',targetId:'X',groupId:region.id}],[['W'],{mode:'region-outside-before',targetId:'X',groupId:region.id}]]){
   const saved=JSON.stringify({node,blocks});const projected=api.projectDocumentMove(node,ids,p,lookup);assert.ok(projected);
   assert.equal(JSON.stringify({node,blocks}),saved);
   const live=JSON.parse(saved),get=id=>live.blocks[id];
   assert.ok(api.moveDocumentBlocks(live.node,ids,p,get,()=> 'actual'+ ++serial));
   assert.deepEqual(projected.node.blocks,live.node.blocks);
   const shape=(plan)=>plan.map(row=>row.recursive?{members:row.recursive.ids}:row.columns.map(c=>c.ids));
   assert.deepEqual(shape(api.recursiveLayoutPlan(projected.node,projected.lookup)),shape(api.recursiveLayoutPlan(live.node,get)));
 }
 assert.equal(api.projectDocumentMove(node,['X','W'],{mode:'region-into',targetId:'X',groupId:region.id},lookup),null);
});
test('moving over ordinary content reorders immediately; only a steady centre hold nests',()=>{
 const hit=new Function(between(interactions,'  function narrowSidePlacement(', '  function findDocumentPlacement(')+'\nreturn {chooseDragPlacement,dragPlacementKey};')();
 const rect={left:0,top:0,right:300,bottom:150,width:300,height:150};
 const snapshot={rows:[{...rect,gap:16,columns:[{...rect,cells:[{blockId:'A',...rect}]}]}],blocks:[{id:'A',...rect}],recursive:[],picked:['B']};
 let choice=hit.chooseDragPlacement(snapshot,150,65,1,null,0);
 assert.equal(choice.placement.mode,'above');assert.equal(choice.intent.armed,false);
 choice=hit.chooseDragPlacement(snapshot,150,65,1,choice.intent,359);assert.equal(choice.placement.mode,'above');
 choice=hit.chooseDragPlacement(snapshot,150,65,1,choice.intent,360);assert.equal(choice.placement.mode,'into-block');
 choice=hit.chooseDragPlacement(snapshot,150,85,1,choice.intent,400);assert.equal(choice.placement.mode,'below');assert.equal(choice.intent.since,400);
 assert.notEqual(hit.dragPlacementKey({mode:'region-before',targetId:'A',groupId:'g1'}),hit.dragPlacementKey({mode:'region-before',targetId:'A',groupId:'g2'}));
});

test('individual bullets reorder using actual variable row height, preserving sibling order',()=>{
 const plan=new Function(between(interactions,'  function listReorderPlan(', '  function listSiblingUnits(')+'\nreturn listReorderPlan;')();
 const rows=[{top:0,bottom:20},{top:24,bottom:84},{top:88,bottom:108},{top:112,bottom:152}];
 assert.deepEqual(plan(rows,1,145).order,[0,2,3,1]);
 assert.deepEqual(plan(rows,1,145).shifts,[0,0,-64,-64]);
 assert.deepEqual(plan(rows,3,5).order,[3,0,1,2]);
 assert.deepEqual(plan(rows,3,5).shifts,[44,44,44,0]);
 assert.deepEqual(plan(rows,1,50).order,[0,1,2,3]);
 assert.equal(plan(rows,-1,40),null);
});
test('list item moves preserve nested subtrees and reject stale or same-position drops',()=>{
 const move=new Function(between(interactions,'  function listReorderPlan(', '  function listSiblingUnits(')+'\nreturn moveListUnit;')();
 const parent={children:[],insertBefore(n,before){this.children.splice(this.children.indexOf(n),1);this.children.splice(before?this.children.indexOf(before):this.children.length,0,n);}};
 const a={id:'a',parentNode:parent},sub={id:'nested',parentNode:parent},b={id:'b',parentNode:parent},c={id:'c',parentNode:parent};
 parent.children=[a,sub,b,c];const units=[{nodes:[a,sub]},{nodes:[b]},{nodes:[c]}];
 assert.equal(move(parent,units,0,2),true);assert.deepEqual(parent.children.map(n=>n.id),['b','c','a','nested']);
 assert.equal(move(parent,units,0,0),false);
 sub.parentNode={};assert.equal(move(parent,units,0,1),false);
});
test('list-only content uses whole block pickup; mixed content is not silently included',()=>{
 const isWhole=new Function(between(interactions,'  function listIsWholeEditor(', '  function listUnitRect(')+'\nreturn listIsWholeEditor;')();
 const root={childNodes:[]},wrapper={nodeType:1,tagName:'DIV',parentNode:root,childNodes:[]},list={nodeType:1,tagName:'UL',parentNode:wrapper},whitespace={nodeType:3,textContent:'  '};
 root.childNodes=[wrapper];wrapper.childNodes=[whitespace,list];
 assert.equal(isWhole(root,list),true);
 root.childNodes.push({nodeType:1,tagName:'P'});assert.equal(isWhole(root,list),false);
 assert.ok(interactions.includes('g.projectNode||currentNode()'));
 assert.ok(interactions.includes('ex.record.html=ex.remaining'));
});

test('preview FLIP motion translates smoothly without horizontal scale distortion and dampens boundary jitter',()=>{
 const motion=new Function(between(interactions,'  function dragPlacementKey(', '  const PREVIEW_EASING =')+'\nreturn {computePreviewFlipMotion,stabilizeDragPlacement};')();
 const vertical=motion.computePreviewFlipMotion({left:0,top:120,width:600,height:80},{left:0,top:20,width:600,height:80});
 assert.equal(vertical.dx,0);assert.equal(vertical.dy,100);assert.equal(vertical.opacityFrom,1);assert.equal(vertical.widthChanged,false);
 const narrow=motion.computePreviewFlipMotion({left:0,top:20,width:600,height:80},{left:0,top:20,width:290,height:120});
 assert.equal(narrow.dx,0);assert.equal(narrow.widthChanged,true);assert.ok(narrow.opacityFrom>0.7&&narrow.opacityFrom<1);
 const shifted=motion.computePreviewFlipMotion({left:0,top:20,width:600,height:80},{left:310,top:20,width:290,height:120});
 assert.ok(shifted.dx<0&&Math.abs(shifted.dx)<=240);assert.equal(shifted.widthChanged,true);
 assert.equal(motion.computePreviewFlipMotion({left:10,top:20,width:300,height:50},{left:10,top:20,width:300,height:50}),null);
 const above={mode:'above',targetId:'A'},below={mode:'below',targetId:'A'},nest={mode:'into-block',targetId:'A'};
 let s=motion.stabilizeDragPlacement(null,above,100,50,null,0);
 assert.equal(s.placement.mode,'above');
 s=motion.stabilizeDragPlacement(s.placement,below,100,76,s.guard,120);
 assert.equal(s.placement.mode,'below');
 const held=motion.stabilizeDragPlacement(s.placement,above,101,74,s.guard,160);
 assert.equal(held.placement.mode,'below');
 const deliberate=motion.stabilizeDragPlacement(held.placement,above,100,55,held.guard,170);
 assert.equal(deliberate.placement.mode,'above');
 const armed=motion.stabilizeDragPlacement(deliberate.placement,nest,100,55,deliberate.guard,180);
 assert.equal(armed.placement.mode,'into-block');
 assert.equal(motion.stabilizeDragPlacement(armed.placement,above,100,56,armed.guard,181).placement.mode,'above');
 assert.equal(motion.stabilizeDragPlacement(held.placement,above,101,74,held.guard,401).placement.mode,'above');
 assert.ok(!between(interactions,'  function applyLiveSpatialPreview(','  function applyMultiBlockPlacement(').includes('scaleX('));
 const preview=between(interactions,'  function applyLiveSpatialPreview(','  function applyMultiBlockPlacement(');
 assert.ok(preview.includes('g.projectNode||currentNode()')&&preview.includes('g.projectLookup||getBlockObj')&&preview.includes('g.previewSourceFor?g.previewSourceFor(id)'));
 assert.ok(preview.includes('copy.dataset.studyBlock=id')&&preview.includes('PREVIEW_STRIP_ATTRS'));
});

test('open space beside a narrowed block inside a container maps to region-right, not a lower block or append',()=>{
 const place=new Function(between(interactions,'  function narrowSidePlacement(', '  function findDocumentPlacement(')+'\nreturn {recursivePlacement,resolveSpatialPlacement};')();
 const snapshot={
   rows:[],blocks:[],picked:['T2','A2'],
   recursive:[
     {id:'outer',ids:['OA','A1','T1','A2','T2'],anchorId:'OA',flow:'preserve',root:true,left:0,top:0,right:800,bottom:320,width:800,height:320,children:[
       {id:'c1',ids:['A1','T1'],blockId:'A1',picked:false,left:12,top:12,right:220,bottom:140,width:208,height:128},
       {id:'c2',ids:['A2','T2'],blockId:'A2',picked:true,left:12,top:156,right:788,bottom:290,width:776,height:134}
     ]},
     {id:'c1',ids:['A1','T1'],anchorId:'A1',flow:'preserve',writingOnly:true,root:false,left:12,top:12,right:220,bottom:140,width:208,height:128,children:[
       {id:'T1',ids:['T1'],blockId:'T1',picked:false,left:20,top:20,right:212,bottom:132,width:192,height:112}
     ]}
   ]
 };
 const openRight=place.recursivePlacement(snapshot,520,76,true);
 assert.equal(openRight.mode,'region-right');
 assert.equal(openRight.groupId,'outer');
 assert.equal(openRight.targetId,'A1');
 const sideStrip=place.recursivePlacement(snapshot,206,76,false);
 assert.equal(sideStrip.mode,'region-right');
 assert.equal(sideStrip.groupId,'outer');
 assert.equal(sideStrip.targetId,'A1');
 const withWideBelow={...snapshot,recursive:[{...snapshot.recursive[0],children:[
   snapshot.recursive[0].children[0],
   {id:'c3',ids:['A3','T3'],blockId:'A3',picked:false,left:12,top:156,right:788,bottom:290,width:776,height:134}
 ]},snapshot.recursive[1]]};
 const besideTop=place.recursivePlacement(withWideBelow,520,76,true);
 assert.equal(besideTop.mode,'region-right');
 assert.equal(besideTop.targetId,'A1');
});

test('active side-by-side moves reform narrowed and overly-wide items to fit cleanly',()=>{
 const {node,blocks,lookup}=fixture();
 let serial=0;const nextId=()=> 'g'+ ++serial;
 blocks.OA={id:'OA',kind:'note',lsContainerAnchor:true};
 blocks.A1={id:'A1',kind:'note',lsContainerAnchor:true};blocks.T1={id:'T1',kind:'note',html:'One',lsWidth:32,lsInnerWidth:40};
 blocks.A2={id:'A2',kind:'note',lsContainerAnchor:true};blocks.T2={id:'T2',kind:'note',html:'Two',lsWidth:38};
 node.blocks=['OA','A1','T1','A2','T2'];
 node.lsBlockGroups=[
   {id:'outer',region:true,anchorId:'OA',flow:'preserve',ids:['OA','A1','T1','A2','T2']},
   {id:'c1',region:true,anchorId:'A1',flow:'preserve',width:28,ids:['A1','T1']},
   {id:'c2',region:true,anchorId:'A2',flow:'preserve',width:42,ids:['A2','T2']}
 ];
 assert.ok(groups.moveDocumentBlocks(node,['A2','T2'],{mode:'region-right',groupId:'outer',targetId:'A1'},lookup,nextId));
 const g1=node.lsBlockGroups.find(g=>g.id==='c1');
 const g2=node.lsBlockGroups.find(g=>g.id==='c2');
 assert.equal(g1.width,undefined);assert.equal(g2.width,undefined);
 assert.equal(blocks.T1.lsWidth,undefined);assert.equal(blocks.T1.lsInnerWidth,undefined);assert.equal(blocks.T2.lsWidth,undefined);

 const f2=fixture();
 delete f2.blocks.A.lsRow;delete f2.blocks.B.lsRow;f2.blocks.A.lsWidth=85;
 assert.ok(groups.moveDocumentBlocks(f2.node,['C'],{mode:'right',targetId:'A',existingWeight:680,newWeight:120},f2.lookup,nextId));
 const ratioA=f2.blocks.A.lsColWeight/(f2.blocks.A.lsColWeight+f2.blocks.C.lsColWeight);
 assert.ok(Math.abs(ratioA-0.65)<1e-6);
 assert.equal(f2.blocks.A.lsWidth,undefined);
});

test('blank typing between two Text containers in a multi-column row splits the narrowed column cleanly',()=>{
 const place=new Function(between(interactions,'  function narrowSidePlacement(', '  function resolveSpatialPlacement(')+between(interactions,'  function blankWritingPlacement(', '  function blankWritingTarget(')+'\nreturn blankWritingPlacement;')();
 const insert=new Function(between(interactions,'  function insertBlankDocumentText(', '  function focusBlankWritingTarget(')+'\nreturn insertBlankDocumentText;')();
 const row={
   left:0,right:920,top:0,bottom:180,height:180,gap:18,
   columns:[
     {left:0,right:450,width:450,cells:[{blockId:'A1',left:0,right:210,top:0,bottom:180,width:210,height:180}]},
     {left:468,right:920,width:452,cells:[{blockId:'A2',left:468,right:920,top:0,bottom:180,width:452,height:180}]}
   ]
 };
 const hit=place([row],330,90);
 assert.deepEqual(hit,{mode:'right',targetId:'A1',existingWeight:210,newWeight:222,splitColumn:true});
 assert.equal(place([row],459,90),null);

 const blocks={
   A1:{id:'A1',kind:'note',lsContainerAnchor:true,lsRow:'r1',lsColumn:'c1',lsColWeight:1},
   T1:{id:'T1',kind:'note',html:'Left',lsRow:'r1',lsColumn:'c1',lsColWeight:1},
   A2:{id:'A2',kind:'note',lsContainerAnchor:true,lsRow:'r1',lsColumn:'c2',lsColWeight:1},
   T2:{id:'T2',kind:'note',html:'Right',lsRow:'r1',lsColumn:'c2',lsColWeight:1}
 };
 const node={
   blocks:['A1','T1','A2','T2'],
   lsBlockGroups:[
     {id:'g1',region:true,anchorId:'A1',width:46,ids:['A1','T1']},
     {id:'g2',region:true,anchorId:'A2',width:100,ids:['A2','T2']}
   ]
 };
 const create=(n,after,kind,html)=>{
   const b={id:'NEW',kind,html};blocks.NEW=b;
   n.blocks.splice(n.blocks.indexOf(after)+1,0,b.id);return b;
 };
 const prevWindow=globalThis.window;
 globalThis.window={__lsStudio:{recursiveRoots:groups.recursiveRoots,updateGroupProperties:groups.updateGroupProperties}};
 try{
   const b=insert(node,hit,id=>blocks[id],create);
   assert.deepEqual(node.blocks,['A1','T1','NEW','A2','T2']);
   assert.equal(b.lsRow,'r1');assert.equal(b.lsTextMode,undefined);
   assert.equal(blocks.A2.lsColumn,'c2');assert.equal(blocks.A2.lsColWeight,1);
   assert.ok(Math.abs(blocks.A1.lsColWeight+b.lsColWeight-1)<1e-6);
   assert.equal(node.lsBlockGroups.find(g=>g.id==='g1').width,100);
 }finally{
   if(prevWindow===undefined)delete globalThis.window;else globalThis.window=prevWindow;
 }
});

test('preview intent gate calms fast sweeps and side-column splits while committing steady hovers',()=>{
 const intent=new Function(between(interactions,'  function dragPlacementKey(', '  const PREVIEW_EASING =')+'\nreturn {resolvePreviewIntent};')();
 const a={mode:'above',targetId:'A'},b={mode:'below',targetId:'B'},side={mode:'right',targetId:'B'},nest={mode:'into-block',targetId:'B'};
 let r=intent.resolvePreviewIntent(null,a,100,50,null,0,0);
 assert.equal(r.placement.mode,'above');
 r=intent.resolvePreviewIntent(a,b,100,140,null,10,0.8);
 assert.equal(r.placement.mode,'above');assert.ok(r.pending&&r.pending.delay===115);
 r=intent.resolvePreviewIntent(a,b,100,140,r.pending,90,0.8);
 assert.equal(r.placement.mode,'above');
 r=intent.resolvePreviewIntent(a,b,100,140,r.pending,130,0.1);
 assert.equal(r.placement.mode,'below');assert.equal(r.pending,null);
 r=intent.resolvePreviewIntent(b,side,280,140,null,200,0.2);
 assert.equal(r.placement.mode,'below');assert.equal(r.pending.delay,105);
 r=intent.resolvePreviewIntent(b,side,280,140,r.pending,306,0.1);
 assert.equal(r.placement.mode,'right');
 r=intent.resolvePreviewIntent(side,nest,200,140,null,310,0.05);
 assert.equal(r.placement.mode,'into-block');
});

test('no floating container select buttons or left-side text grip tabs are created; direct frame hit-testing replaces them',()=>{
 assert.ok(!interactions.includes("grip.className='ls-explicit-handle'"));
 assert.ok(!layout.includes("grip.className = 'ls-text-grip'"));
 assert.ok(!layout.includes("grip.className='ls-text-group-grip'"));
 const frameHit=new Function(between(interactions,'  function containerFrameHit(', '  function visibleContainerFrameHit(')+'\nreturn containerFrameHit;')();
 const outer={id:'outer',ids:['OA','A1','T1','A2','T2'],rect:{left:0,top:0,right:600,bottom:300}};
 const inner={id:'inner',ids:['A1','T1'],rect:{left:12,top:12,right:260,bottom:140}};
 // Outer container perimeter targets outer container.
 assert.equal(frameHit([outer,inner],2,150)?.id,'outer');
 assert.equal(frameHit([outer,inner],300,3)?.id,'outer');
 // Inner container's own edge targets inner container.
 assert.equal(frameHit([outer,inner],258,75)?.id,'inner');
 // Interior away from edges returns null so content remains directly interactive.
 assert.equal(frameHit([outer,inner],120,75),null);
 // Bottom-right resize corner is reserved for corner resizing.
 assert.equal(frameHit([outer,inner],595,295),null);
 // Coincident edges prefer outer when unscoped, and inner when scoped inside outer.
 const flush={id:'flush',ids:['A1','T1'],rect:{left:2,top:2,right:260,bottom:140}};
 assert.equal(frameHit([outer,flush],1,75,null)?.id,'outer');
 assert.equal(frameHit([outer,flush],1,75,'outer')?.id,'flush');
});

test('an outside text block can be incorporated between text boxes inside a container vertically and horizontally',()=>{
 const place=new Function(between(interactions,'  function narrowSidePlacement(', '  function findDocumentPlacement(')+'\nreturn {recursivePlacement,resolveSpatialPlacement,chooseDragPlacement};')();
 // Vertical gap between two nested writingOnly text containers inside an outer container.
 const vertSnapshot={
   rows:[],blocks:[
     {id:'T1',left:16,top:16,right:784,bottom:136,width:768,height:120,writingOwner:'c1'},
     {id:'T2',left:16,top:160,right:784,bottom:280,width:768,height:120,writingOwner:'c2'}
   ],
   picked:['EXT'],
   recursive:[
     {id:'outer',ids:['OA','A1','T1','A2','T2'],anchorId:'OA',flow:'vertical',root:true,left:0,top:0,right:800,bottom:320,width:800,height:320,children:[
       {id:'c1',ids:['A1','T1'],blockId:'A1',picked:false,left:12,top:12,right:788,bottom:140,width:776,height:128},
       {id:'c2',ids:['A2','T2'],blockId:'A2',picked:false,left:12,top:156,right:788,bottom:284,width:776,height:128}
     ]},
     {id:'c1',ids:['A1','T1'],anchorId:'A1',flow:'preserve',writingOnly:true,root:false,left:12,top:12,right:788,bottom:140,width:776,height:128,children:[
       {id:'T1',ids:['T1'],blockId:'T1',picked:false,left:16,top:16,right:784,bottom:136,width:768,height:120}
     ]},
     {id:'c2',ids:['A2','T2'],anchorId:'A2',flow:'preserve',writingOnly:true,root:false,left:12,top:156,right:788,bottom:284,width:776,height:128,children:[
       {id:'T2',ids:['T2'],blockId:'T2',picked:false,left:16,top:160,right:784,bottom:280,width:768,height:120}
     ]}
   ]
 };
 // Dropping in the vertical gap between c1 and c2 inserts between them, not region-into at the bottom!
 const vGap=place.chooseDragPlacement(vertSnapshot,400,148,1,null,500);
 assert.equal(vGap.placement.groupId,'outer');
 assert.ok(['region-after','region-before'].includes(vGap.placement.mode));
 // Hovering near the bottom of c1 also targets outer between c1 and c2, not inside c1!
 const nearBottom=place.recursivePlacement(vertSnapshot,400,126,false);
 assert.equal(nearBottom.groupId,'outer');assert.equal(nearBottom.mode,'region-after');assert.equal(nearBottom.targetId,'A1');

 // Horizontal gap between two side-by-side text containers inside a container.
 const horizSnapshot={
   rows:[],blocks:[],picked:['EXT'],
   recursive:[
     {id:'outer',ids:['OA','A1','T1','A2','T2'],anchorId:'OA',flow:'vertical',root:true,left:0,top:0,right:800,bottom:200,width:800,height:200,children:[
       {id:'hRow',ids:['A1','T1','A2','T2'],blockId:'A1',picked:false,left:12,top:12,right:788,bottom:160,width:776,height:148}
     ]},
     {id:'hRow',ids:['A1','T1','A2','T2'],flow:'horizontal',root:false,left:12,top:12,right:788,bottom:160,width:776,height:148,children:[
       {id:'c1',ids:['A1','T1'],blockId:'A1',picked:false,left:12,top:12,right:390,bottom:160,width:378,height:148},
       {id:'c2',ids:['A2','T2'],blockId:'A2',picked:false,left:402,top:12,right:788,bottom:160,width:386,height:148}
     ]},
     {id:'c1',ids:['A1','T1'],anchorId:'A1',flow:'preserve',writingOnly:true,root:false,left:12,top:12,right:390,bottom:160,width:378,height:148,children:[{id:'T1',ids:['T1'],blockId:'T1',picked:false,left:16,top:16,right:386,bottom:156,width:370,height:140}]},
     {id:'c2',ids:['A2','T2'],anchorId:'A2',flow:'preserve',writingOnly:true,root:false,left:402,top:12,right:788,bottom:160,width:386,height:148,children:[{id:'T2',ids:['T2'],blockId:'T2',picked:false,left:406,top:16,right:784,bottom:156,width:378,height:140}]}
   ]
 };
 const hGap=place.recursivePlacement(horizSnapshot,396,80,true);
 assert.equal(hGap.mode,'region-right');assert.equal(hGap.groupId,'hRow');assert.equal(hGap.targetId,'A1');

 // Committing the move places the outside block into both outer and hRow right between c1 and c2.
 const {node,blocks,lookup}=fixture();let s=0;
 blocks.OA={id:'OA',kind:'note',lsContainerAnchor:true};
 blocks.A1={id:'A1',kind:'note',lsContainerAnchor:true};blocks.T1={id:'T1',kind:'note',html:'One'};
 blocks.A2={id:'A2',kind:'note',lsContainerAnchor:true};blocks.T2={id:'T2',kind:'note',html:'Two'};
 blocks.EXT={id:'EXT',kind:'note',html:'Outside'};
 node.blocks=['OA','A1','T1','A2','T2','EXT'];
 node.lsBlockGroups=[
   {id:'outer',region:true,anchorId:'OA',flow:'vertical',ids:['OA','A1','T1','A2','T2']},
   {id:'hRow',flow:'horizontal',ids:['A1','T1','A2','T2']},
   {id:'c1',region:true,anchorId:'A1',flow:'preserve',ids:['A1','T1']},
   {id:'c2',region:true,anchorId:'A2',flow:'preserve',ids:['A2','T2']}
 ];
 assert.ok(groups.moveDocumentBlocks(node,['EXT'],hGap,lookup,()=> 'g'+ ++s));
 assert.deepEqual(node.blocks,['OA','A1','T1','EXT','A2','T2']);
 assert.deepEqual(groups.groupChildren(node.lsBlockGroups.find(g=>g.id==='hRow'),groups.explicitGroups(node),node.blocks).map(c=>c.id),['c1','EXT','c2']);
});

test('Enter inside a text container splits into real independent text blocks and allows inserting outside blocks between them',()=>{
 const split=new Function(between(interactions,'  function splitTextGroup(', '  function splitDocumentText(')+'\nreturn splitTextGroup;')();
 const {node,blocks,lookup}=fixture();let seq=0;const make=()=> 'g'+ ++seq;
 blocks.X={id:'X',kind:'note',lsContainerAnchor:true};
 blocks.T1={id:'T1',kind:'note',lsTextBox:true,lsTextHeight:150,lsTextOverflow:'grow',html:'First line Second line'};
 blocks.EXT={id:'EXT',kind:'note',html:'Outside block'};
 node.blocks=['X','T1','EXT'];
 const g=groups.createEmptyContainer(node,'X',make);
 groups.extendExplicitGroups(node,'X','T1');
 // Lone text child inside container is recognized as the initial writing container without lsTextMode='rich'.
 assert.equal(groups.writingContainerForBlock(node,'T1',lookup)?.id,g.id);

 // Pressing Enter splits T1 into two independent text blocks inside the container.
 const create=(n,afterId,kind,html)=>{
   const id='T'+ ++seq;blocks[id]={id,kind,html};
   n.blocks.splice(n.blocks.indexOf(afterId)+1,0,id);
   return blocks[id];
 };
 const t2=split(node,blocks.T1,'First line','Second line',false,lookup,create,make,true);
 groups.extendExplicitGroups(node,'T1',t2.id,make);
 assert.equal(blocks.T1.html,'First line');
 assert.equal(t2.html,'Second line');
 assert.equal(blocks.T1.lsTextBox,undefined);assert.equal(blocks.T1.lsTextGroup,undefined);
 assert.equal(t2.lsTextBox,undefined);assert.equal(t2.lsTextGroup,undefined);
 // Container now holds two independent text blocks, so writingContainerForBlock returns null.
 assert.equal(groups.writingContainerForBlock(node,'T1',lookup),null);
 const container=groups.explicitGroups(node).find(x=>x.id===g.id);
 assert.deepEqual(groups.groupChildren(container,groups.explicitGroups(node),node.blocks).map(c=>c.id),['X','T1',t2.id]);

 // Dragging an outside text block right between T1 and t2 places it cleanly inside the container between them.
 assert.ok(groups.moveDocumentBlocks(node,['EXT'],{mode:'region-after',targetId:'T1',groupId:g.id},lookup,make));
 assert.deepEqual(node.blocks,['X','T1','EXT',t2.id]);
 assert.deepEqual(groups.explicitGroups(node).find(x=>x.id===g.id).ids,['X','T1','EXT',t2.id]);

 // Splitting inside a side-by-side column inside the container stacks vertically inside that column.
 assert.ok(groups.moveDocumentBlocks(node,[t2.id],{mode:'region-right',targetId:'EXT',groupId:g.id},lookup,make));
 const t3=split(node,blocks.EXT,'Outside','Next line',false,lookup,create,make,true);
 groups.extendExplicitGroups(node,'EXT',t3.id,make);
 const updated=groups.explicitGroups(node);
 const hRow=updated.find(x=>x.flow==='horizontal'&&x.ids.includes('EXT'));
 assert.ok(hRow);
 const hChildren=groups.groupChildren(hRow,updated,node.blocks);
 assert.equal(hChildren.length,2);
 assert.deepEqual(hChildren[0].ids,['EXT',t3.id]);
 assert.deepEqual(hChildren[1].ids,[t2.id]);
});

test('containers move unanimously as solid units until entered; stepping inside unlocks child dragging and Alt deep-grabs directly',()=>{
 const resolve=new Function(between(interactions,'  function resolveContainerPickupTarget(', '  // Direct container/group selection without floating tabs:')+'\nreturn resolveContainerPickupTarget;')();
 const outer={id:'outer',region:true,ids:['OA','IA','T1','T2','T3']};
 const inner={id:'inner',region:true,ids:['IA','T1','T2']};
 const hRow={id:'hRow',flow:'horizontal',ids:['T1','T2']}; // internal layout row, not a user container
 const groups=[outer,inner,hRow];

 // At page level (no active scope): dragging any child picks up the outermost container unanimously.
 assert.equal(resolve(groups,'T1',{})?.id,'outer');
 assert.equal(resolve(groups,'T3',{})?.id,'outer');

 // When explicitly selected: dragging anywhere inside that selected container moves that container.
 assert.equal(resolve(groups,'T1',{activeScopeId:'inner',explicitSelectionId:'inner'})?.id,'inner');
 assert.equal(resolve(groups,'T1',{activeScopeId:'outer',explicitSelectionId:'outer'})?.id,'outer');

 // When stepped inside outer: direct child T3 is freely draggable, while inner container still moves as one solid unit.
 assert.equal(resolve(groups,'T3',{activeScopeId:'outer'}),null);
 assert.equal(resolve(groups,'T1',{activeScopeId:'outer'})?.id,'inner');

 // When stepped inside inner: T1 and T2 are freely draggable (internal hRow does not block them).
 assert.equal(resolve(groups,'T1',{activeScopeId:'inner'}),null);
 assert.equal(resolve(groups,'T2',{activeScopeId:'inner'}),null);

 // Holding Alt/Option always deep-grabs the direct child immediately without entering.
 assert.equal(resolve(groups,'T1',{altKey:true}),null);
 assert.equal(resolve(groups,'T1',{explicitSelectionId:'outer',altKey:true}),null);

 // Top edge grab zone is generous enough to pick up the container easily even while entered.
 const frameHit=new Function(between(interactions,'  function containerFrameHit(', '  function visibleContainerFrameHit(')+'\nreturn containerFrameHit;')();
 const box={id:'c1',region:true,ids:['A','T1','T2'],rect:{left:20,top:20,right:420,bottom:200}};
 assert.equal(frameHit([box],220,34,'c1')?.id,'c1');
});

test('container hover probe mirrors table hover/selection states across frame, whole container, and entered children',()=>{
 const hoverEngine=new Function(
   between(interactions,'  function resolveContainerPickupTarget(', '  // Direct container/group selection without floating tabs:')+'\n'+
   between(interactions,'  function resolveContainerHoverState(', '  function applyContainerHoverProbe(')+'\nreturn resolveContainerHoverState;'
 )();
 const outer={id:'outer',region:true,ids:['OA','IA','T1','T2','T3']};
 const inner={id:'inner',region:true,ids:['IA','T1','T2']};
 const groups=[outer,inner];

 // Frame or open background hover always highlights the container itself (even when entered).
 assert.deepEqual(hoverEngine({frameGroupId:'outer',blockId:'T3',groups,activeScopeId:'outer'}),{kind:'frame',groupId:'outer',childId:null});
 assert.deepEqual(hoverEngine({bgGroupId:'inner',groups,activeScopeId:'inner'}),{kind:'frame',groupId:'inner',childId:null});

 // Un-entered container hover highlights the outermost container rather than an individual child.
 assert.deepEqual(hoverEngine({blockId:'T1',groups,activeScopeId:null}),{kind:'container',groupId:'outer',childId:null});

 // Entered outer container highlights direct child T3 individually, while hovering nested inner container highlights inner as a unit.
 assert.deepEqual(hoverEngine({blockId:'T3',groups,activeScopeId:'outer'}),{kind:'child',groupId:'outer',childId:'T3'});
 assert.deepEqual(hoverEngine({blockId:'T1',groups,activeScopeId:'outer'}),{kind:'container',groupId:'inner',childId:null});

 // Entered inner container highlights individual children inside inner.
 assert.deepEqual(hoverEngine({blockId:'T2',groups,activeScopeId:'inner'}),{kind:'child',groupId:'inner',childId:'T2'});

 // Standalone page text block outside any container gets the same table-matched block hover state.
 assert.deepEqual(hoverEngine({blockId:'P1',groups,activeScopeId:null}),{kind:'block',groupId:null,childId:'P1'});
 assert.deepEqual(hoverEngine({blockId:'P1',groups:[],activeScopeId:null}),{kind:'block',groupId:null,childId:'P1'});

 // Table-matched CSS surface tints and 280ms smooth transitions are wired for containers and text blocks.
 const css=readFileSync(new URL('../public/studio-polish.css',import.meta.url),'utf8');
 assert.ok(css.includes('.ls-recursive-group.ls-container-hover'));
 assert.ok(css.includes('.ls-recursive-group.ls-container-frame-hover'));
 assert.ok(css.includes('.ls-recursive-group.ls-container-selected'));
 assert.ok(css.includes('.ls-container-child-hover'));
 assert.ok(css.includes('.ls-container-child-selected'));
 assert.ok(css.includes('.ls-block-hover:not(.ls-block-selected)'));
 assert.ok(css.includes('.ls-block-selected:not(.ls-block-editing):not(.ls-empty-text-placeholder)'));
});

test('hover-to-drill-through steps into containers on hover and resets immediately on mouse leave',()=>{
 const drillEngine=new Function(
   between(interactions,'  function resolveContainerPickupTarget(', '  // Direct container/group selection without floating tabs:')+'\n'+
   between(interactions,'  function resolveHoverDrillTarget(', '  function resolveContainerHoverState(')+'\nreturn resolveHoverDrillTarget;'
 )();
 const outer={id:'outer',region:true,ids:['OA','IA','T1','T2','T3']};
 const inner={id:'inner',region:true,ids:['IA','T1','T2']};
 const groups=[outer,inner];

 // Approaching T3 inside outer starts in whole-container mode and schedules drill into outer.
 assert.deepEqual(drillEngine({blockId:'T3',groups,hoverScopeId:null}),{nextHoverScope:null,drillToGroupId:'outer'});

 // Once hover-drilled into outer, moving across T3 stays drilled in with no extra dwell.
 assert.deepEqual(drillEngine({blockId:'T3',groups,hoverScopeId:'outer'}),{nextHoverScope:'outer',drillToGroupId:null});

 // Hovering nested inner child while drilled into outer schedules one-step drill into inner.
 assert.deepEqual(drillEngine({blockId:'T1',groups,hoverScopeId:'outer'}),{nextHoverScope:'outer',drillToGroupId:'inner'});

 // Stepping out of inner onto sibling T3 in outer retains outer scope; moving outside outer resets cleanly to null.
 assert.deepEqual(drillEngine({blockId:'T3',groups,hoverScopeId:'inner'}),{nextHoverScope:'outer',drillToGroupId:null});
 assert.deepEqual(drillEngine({blockId:'OUTSIDE',groups,hoverScopeId:'outer'}),{nextHoverScope:null,drillToGroupId:null});
 assert.deepEqual(drillEngine({blockId:null,groups,hoverScopeId:'outer'}),{nextHoverScope:null,drillToGroupId:null});

 // Explicitly selected container never auto-drills while hovering its children.
 assert.deepEqual(drillEngine({blockId:'T3',groups,explicitSelectionId:'outer'}),{nextHoverScope:null,drillToGroupId:null});
});

test('drop placement commits pending target instead of stale slot and recursive moves preserve block order without stale text groups',()=>{
 const resolveDrop=new Function(
   between(interactions,'  function resolveDropPlacement(', '  function settlePickupCard(')+'\nreturn resolveDropPlacement;'
 )();
 const stale={mode:'above',targetId:'B2'};
 const livePending={mode:'below',targetId:'B4'};
 assert.deepEqual(resolveDrop(stale,livePending,false),livePending);
 assert.deepEqual(resolveDrop(stale,null,false),stale);
 // Compound drag falls back to current placement if pending fails compoundCanPlace.
 assert.deepEqual(resolveDrop(stale,livePending,true,()=>false),stale);
 assert.deepEqual(resolveDrop(stale,livePending,true,()=>true),livePending);

 // Moving a text block out of a container whose ids order differs from node.blocks places it accurately and clears stale lsTextGroup.
 const blocks={
   A:{kind:'note',lsContainerAnchor:true,html:''},
   T1:{kind:'note',html:'One',lsTextGroup:'tg1'},
   T2:{kind:'note',html:'Two',lsTextGroup:'tg1'},
   T3:{kind:'note',html:'Three',lsTextGroup:'tg1'},
   OUT:{kind:'note',html:'Outside'}
 };
 const lookup=id=>blocks[id];
 const node={
   blocks:['T2','A','T1','T3','OUT'],
   lsBlockGroups:[{id:'c1',region:true,anchorId:'A',flow:'vertical',ids:['A','T3','T1','T2']}]
 };
 assert.equal(groups.moveDocumentBlocks(node,['T2'],{mode:'region-outside-after',groupId:'c1',targetId:'A'},lookup,()=>'id1'),true);
 assert.deepEqual(node.blocks,['A','T1','T3','T2','OUT']);
 assert.equal(blocks.T2.lsTextGroup,undefined);
});




