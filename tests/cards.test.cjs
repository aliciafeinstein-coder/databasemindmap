const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const script = readFileSync('dist/index.html','utf8').split('<script>')[1].split('</script>')[0];
new vm.Script(script);
const ctx = vm.createContext({structuredClone, innerWidth:1440, console, crypto:require('node:crypto').webcrypto,
  localStorage:{getItem:()=>null},document:{querySelector:()=>null},assert});
vm.runInContext(script.split("$('#nodes').addEventListener('dblclick'")[0],ctx);
vm.runInContext(script.slice(script.indexOf('function libraryDropAnchor'), script.indexOf('function finishLibDrag')),ctx);
vm.runInContext(`
render=()=>{};persist=()=>{};toast=()=>{};
const n=node('brand');
n.content=null;
applyDroppedElement(n.id,{kind:'progress',value:'dots'});
assert.equal(n.style.progressMode,'dots');
assert.equal(noteAtEnd(n).at(-1),'note');
assert.ok(!n.content);
const sibling=(innerBlock,top)=>({dataset:{innerBlock},getBoundingClientRect:()=>({top,height:30,bottom:top+30,left:0,width:80})});
const card={querySelector:()=>({children:[sibling('head',0),sibling('widget',35)]})};
const spec={kind:'custom-block',blockKind:'textbox'};
const anchor=libraryDropAnchor(card,32,spec,{});
assert.equal(anchor,'widget');
applyDroppedElement(n.id,spec,anchor);
const text=n.blocks.at(-1);
text.text='Existing content';
text.html='<b>Existing</b> content';
assert.equal(n.blockOrder[n.blockOrder.indexOf('widget')-1],text.id);
applyCardTemplate([n.id],'media-profile');
applyCardTemplate([n.id],'media-profile');
assert.equal(n.blocks.filter(b=>b.id==='blk_img').length,1);
assert.equal(n.blocks.find(b=>b.id===text.id).html,text.html);
applyBlockDropPlacement(n.id,text.id,'blk_txt','below');
assert.equal(n.rows[0].cols[1].keys[1],text.id);
applyCardTemplate([n.id],'media-container');
applyDroppedElement(n.id,{kind:'table'},{containerId:'blk_ctr'});
assert.ok(n.blocks.find(b=>b.id==='blk_ctr').children.includes('table'));
applyDroppedElement(n.id,{kind:'custom-block',blockKind:'container'},{containerId:'blk_ctr'});
const inner=n.blocks.at(-1);
applyDroppedElement(n.id,spec,{containerId:inner.id});
assert.equal(applyBlockDropPlacement(n.id,'blk_ctr',n.blocks.at(-1).id,'above'),false);
applyDroppedElement(n.id,{kind:'header',value:'banner'});
applyHeaderSnap(n.id,'bottom');
assert.equal(n.blockOrder.at(-1),'head');
applyBadgeSnap(n.id,'left-spine');
assert.equal(n.style.badgeStyle,'strip');
undo();
assert.notEqual(node(n.id).style.badgeStyle,'strip');
for (const tpl of CARD_TEMPLATES) assert.ok(applyCardTemplate(['brand'],tpl.id));
console.log('Passed: '+CARD_TEMPLATES.length+' templates, formatted text, visible drop order, notes, columns, nesting, cycle prevention, header and badge snapping, undo.');
`,ctx);
Object.assign(ctx,{clearTimeout,setTimeout,performance,window:{matchMedia:()=>({matches:false})}});
vm.runInContext(`
const sample=node('ai');
sample.blocks=[{id:'a',kind:'textbox',text:'First'},{id:'b',kind:'textbox',text:'Second'},
  {id:'c',kind:'container',children:[],title:'Group'}];
sample.blockOrder=['head','a','b','c'];
normalizeNode(sample);
layout();
const snapshot=JSON.stringify(nodes), changes=history.length;
const hover=(mode, key='b')=>projectCard(sample,{blockKey:'a', dropTargetKey:key, dropMode:mode}).draft;
const markup=draft=>cardMarkup(draft,positions.ai,new Set());
const reordered=markup(hover('below'));
assert.ok(reordered.indexOf('data-inner-block="b"')<reordered.indexOf('data-inner-block="a"'));
assert.match(markup(hover('left')), /class="card-row-group"/);
assert.equal(hover('right').rows[0].cols[1].keys[0],'a');
assert.equal(hover('into-container','c').blocks.find(b=>b.id==='c').children[0],'a');
for (const tpl of CARD_TEMPLATES) assert.ok(markup(projectCard(sample,{spec:{kind:'template',templateId:tpl.id}}).draft).includes('node-body'));
const rating={spec:{kind:'progress',value:'dots'},dropIndex:'b'};
const shown=projectCard(sample,rating);
assert.match(markup(shown.draft),/card-rating-dots/);
projectCard(sample,{spec:{kind:'badge',mode:'step',badgePrefix:'Step'}});
assert.equal(JSON.stringify(nodes),snapshot);
assert.equal(history.length,changes);
applyDroppedElement('ai',rating.spec,rating.dropIndex);
assert.equal(markup(sample),markup(shown.draft));
assert.equal(history.length,changes+1);
undo();
const calls=[];
const el={dataset:{innerBlock:'a'},classList:{add(){}},parentElement:{closest:()=>null},
  getBoundingClientRect:()=>({left:30,top:60,width:120}),animate:(frames,opts)=>calls.push({frames,opts})};
const layer={querySelectorAll:()=>[el]};
const oldRects=new Map([['a',{left:30,top:30,width:120}]]);
for (const z of [0.5,1,2]) {
  animateProjectedBlocks(oldRects,layer,z,'a',true);
  assert.equal(calls.at(-1).frames[0].transform,'translate3d(0px,'+(-30/z)+'px,0)');
  assert.ok(calls.at(-1).opts.duration>0);
}
window.matchMedia=()=>({matches:true});
animateProjectedBlocks(oldRects,layer,1,'a',true);
assert.equal(calls.length,3);
let cleared=false,restored=false;
const pending={active:true,previewOrigin:{classList:{remove(){restored=true}}},projection:{remove(){cleared=true}}};
scheduleProjection(pending,{isConnected:true},['a','b','left'],1,1);
clearProjection(pending);
assert.ok(cleared && restored && !pending.pendingKey);
console.log('Passed: projected markup, order, columns, containers, templates, drawer preview vs commit, no hover mutations, zoom offsets, reduced motion, cancellation.');
`,ctx);
vm.runInContext(`
const sideDrop={spec:{kind:'custom-block',blockKind:'textbox'},dropIndex:{beside:'b',side:'right'}};
const split=projectCard(node('ai'),sideDrop);
assert.ok(split.draft.rows.some(r=>r.cols[0].keys.includes('b') && r.cols[1].keys.includes(split.slot)));
assert.ok(!node('ai').rows?.length);
console.log('Passed: temporary side-by-side layout from drawer.');
`,ctx);
assert.doesNotMatch(readFileSync('dist/index.html','utf8'), /card-block-drop-guide|is-drop-into|is-element-drop-target/);
vm.runInContext(`
const docNode=node('brand');
docNode.blocks=[];
docNode.rows=[];
docNode.content={kind:'text',text:'First'};
docNode.blockOrder=['head','note','widget'];
const second=appendParagraph(docNode,'note',{text:'Second',html:'<b>Second</b>'});
const third=appendParagraph(docNode,second.id,{text:'Third',html:'<i>Third</i>'});
normalizeNode(docNode);
assert.equal(docNode.blockOrder[2],second.id);
assert.equal(docNode.blockOrder[3],third.id);
assert.equal(exportCardContent(docNode).text,['First','Second','Third'].join(String.fromCharCode(10)));
const rendered=cardMarkup(docNode,positions.brand,new Set());
assert.ok(rendered.includes('data-textbox-editor="'+second.id+'"'));
assert.ok(rendered.includes('<b>Second</b>'));
assert.ok(rendered.includes('data-inner-block="'+third.id+'"'));
placeBlock(docNode,third.id,second.id,'above');
assert.equal(exportCardContent(docNode).text,['First','Third','Second'].join(String.fromCharCode(10)));
placeBlock(docNode,third.id,second.id,'left');
const fourth=appendParagraph(docNode,third.id,{text:'Fourth'});
assert.equal(docNode.rows[0].cols[0].keys[1],fourth.id);
docNode.blocks.push({kind:'container',id:'group',children:[second.id]});
const fifth=appendParagraph(docNode,second.id,{text:'Fifth',type:'check'});
normalizeNode(docNode);
assert.equal(docNode.blocks.find(b=>b.id==='group').children[1],fifth.id);
assert.ok(renderCustomBlockHTML(docNode,fifth,{}).includes('note-checkbox'));
const afterReload=normalizeNode(JSON.parse(JSON.stringify(docNode)));
assert.equal(exportCardContent(afterReload).text,exportCardContent(docNode).text);
assert.equal(afterReload.blocks.find(b=>b.id===third.id).html,'<i>Third</i>');
console.log('Passed: independent paragraphs, formatting, nested splitting, reordering, checkbox rendering, export and reload.');
`,ctx);
// Exercise keyboard control flow with a simulated range, leaving browser hit testing separate.
vm.runInContext(`
const typed=node('ai');
typed.blocks=[{id:'testText',kind:'textbox',text:'onetwo'}];
typed.blockOrder=['head','testText'];
const testBox={dataset:{innerBlock:'testText'},closest:()=>({dataset:{id:'ai'}})};
const testHost={closest:selector=>selector==='[data-inner-block]'?testBox:null};
let focusKey=null,prevented=false;
focusCardBlock=(n,key,offset)=>focusKey=[key,offset];
splitCardRange=()=>[{text:'one',html:'<b>one</b>'},{text:'two',html:'<i>two</i>'}];
const keyEvent={target:{closest:()=>testHost},key:'Enter',preventDefault(){prevented=true},stopImmediatePropagation(){}};
handleCardTextKey(keyEvent);
assert.ok(prevented);
assert.equal(typed.blocks[0].text,'one');
assert.equal(typed.blocks[1].html,'<i>two</i>');
assert.equal(focusKey[0],typed.blocks[1].id);
assert.equal(focusKey[1],0);
const splitKey=focusKey[0];
testBox.previousElementSibling={dataset:{innerBlock:'testText'}};
testBox.dataset.innerBlock=splitKey;
globalThis.isCaretCollapsed=()=>true;
globalThis.getCaretOffset=()=>0;
handleCardTextKey({...keyEvent,key:'Backspace'});
assert.equal(typed.blocks.length,1);
assert.equal(typed.blocks[0].html,'<b>one</b><i>two</i>');
assert.equal(focusKey[1],3);
let command;
document.execCommand=cmd=>{command=cmd;return true};
handleCardTextKey({...keyEvent,shiftKey:true});
assert.equal(command,'insertLineBreak');
assert.equal(typed.blocks.length,1);
const leaf={nodeValue:'Letters'};
globalThis.NodeFilter={SHOW_TEXT:4};
document.createTreeWalker=()=>{let used=false;return {nextNode(){if(used)return null;used=true;return leaf}}};
document.createRange=()=>({selectNodeContents(){},getClientRects(){return [{left:10,right:70,top:10,bottom:28,width:60}]}});
assert.equal(hitsCardText({textContent:'Letters'},24,15),true);
assert.equal(hitsCardText({textContent:'Letters'},154,15),false);
console.log('Passed: simulated Enter, Backspace, Shift+Enter and rendered text vs whitespace.');
`,ctx);
// Editing is explicit, never triggered by a hover timeout.
const decisionTest=vm.createContext({assert});
const between=(a,b)=>script.slice(script.indexOf(a),script.indexOf(b,script.indexOf(a)));
vm.runInContext([
  between('const CARD_TEXT_SELECTOR=', 'function releaseCardEditor'),
  between('function pinPickup(', 'function releasePickup('),
  between('const approach=[];', 'function activateInnerBlockDrag(')
].join('\n'),decisionTest);
vm.runInContext(`
let innerBlockDrag=null;
const performance={now:()=>0};
const block={dataset:{innerBlock:'paragraph'},getBoundingClientRect:()=>({left:3,top:7})};
const card={querySelectorAll:()=>[block,{}],querySelector:()=>card,getBoundingClientRect:()=>({})};
const host={};
const intent=opts=>cardTextIntent({movable:true,...opts});
assert.equal(intent({}),'pickup');
assert.equal(intent({shift:true}),'native');
assert.equal(intent({onlyTitle:true}),'card');
assert.equal(intent({onlyTitle:true,focused:true}),'native');
assert.equal(intent({onlyTitle:true,option:true}),'pickup');
assert.equal(intent({onlyTitle:true,shift:true}),'native');
assert.equal(intent({overText:false}),'pickup');
assert.equal(intent({focused:true,option:true}),'pickup');
assert.equal(intent({focused:true}),'native');
assert.equal(intent({touch:true}),'native');
assert.equal(intent({movable:false}),'native');
assert.ok(armInnerBlockDrag({clientX:100,clientY:15,pointerId:9},card,block,{id:'test',parent:'root'},{textHost:host}));

assert.ok(!innerBlockDrag.canFallbackToCard);
assert.equal(innerBlockDrag.grabOffsetX,97);
assert.equal(innerBlockDrag.grabOffsetY,8);
console.log('Passed: explicit editing, Option override, locked pickup, grab offset and no card fallback.');
`,decisionTest);
assert.doesNotMatch(readFileSync('dist/index.html','utf8'),/card-inner-block\[data-block-draggable\].*::before/);

// Lists from old maps, templates and the drawer must share the same block structure.
vm.runInContext(`
const legacy=normalizeNode({id:'legacy',parent:'root',title:'Ideas',content:{kind:'bullets',items:['Alpha','Beta','Gamma']},noteHtmlLines:['','<b>Beta</b>','']});
const group=legacy.blocks.find(b=>b.bulletList);
const [a,b,c]=group.children;
assert.equal(new Set(group.children).size,3);
const listMarkup=cardMarkup(legacy,positions.brand,new Set());
assert.equal(listMarkup.match(/role="listitem"/g).length,3);
assert.equal(listMarkup.match(/role="list"/g).length,1);
assert.ok(listMarkup.includes('<b>Beta</b>'));
for (const key of [a,b,c]) assert.ok(listMarkup.includes('data-inner-block="'+key+'"'));
const preview=projectCard(legacy,{blockKey:c,dropTargetKey:a,dropMode:'above'}).draft;
assert.equal(exportCardContent(preview).items.join(','),'Gamma,Alpha,Beta');
assert.equal(exportCardContent(legacy).items.join(','),'Alpha,Beta,Gamma');
placeBlock(legacy,c,a,'above');
assert.equal(listOf(legacy,c).id,group.id);
assert.equal(listOf(legacy,c).children.join(','),[c,a,b].join(','));
const fresh=normalizeNode(JSON.parse(JSON.stringify(legacy)));
assert.equal(listOf(fresh,c).id,group.id);
assert.equal(exportCardContent(fresh).items.join(','),'Gamma,Alpha,Beta');
assert.equal(fresh.blocks.find(x=>x.id===b).html,'<b>Beta</b>');
const middle=appendParagraph(fresh,a,{text:'Delta',type:'bullet'});
organizeBullets(fresh);
assert.equal(listOf(fresh,a).children.join(','),[c,a,middle.id,b].join(','));
middle.lineType='text';organizeBullets(fresh);
assert.ok(!listOf(fresh,middle.id));
assert.notEqual(listOf(fresh,a).id,listOf(fresh,b).id);
assert.equal(exportCardContent(fresh).text.split(String.fromCharCode(10))[2],'Delta');
const destCard=normalizeNode({id:'another',title:'Other',parent:'root'});
const destination=insertCardItem(destCard,{kind:'custom-block',blockKind:'container'},-1);
const added=insertCardItem(destCard,{kind:'content',value:'bullets'},{containerId:destination});
const outer=destCard.blocks.find(x=>x.id===destination);
assert.equal(outer.children[0],added);
const firstList=destCard.blocks.find(x=>x.id===added);
const [k1,k2]=firstList.children;
placeBlock(destCard,k1,k2,'below');
assert.equal(listOf(destCard,k2).children.join(','),[k2,k1].join(','));
assert.equal(destCard.blocks.find(x=>x.id===destination).children[0],added);
placeBlock(destCard,added,'head','above');
assert.equal(destCard.blockOrder[0],added);
assert.equal(listOf(destCard,k2).children.join(','),[k2,k1].join(','));
const paste=pasteBulletRows(destCard,destCard.blocks.find(x=>x.id===k2),[{text:'A',html:'A'},{text:'Z',html:'Z'}],['- B','• C','D']);
assert.equal(listOf(destCard,paste.id).children.length,4);
assert.equal(exportCardContent(destCard).items.join(','),'AB,C,DZ,Key point');
const end=appendParagraph(destCard,k1,{text:'',type:'bullet'});
end.lineType='text';organizeBullets(destCard);
assert.ok(!listOf(destCard,end.id));
assert.equal(destCard.blockOrder.indexOf(end.id),destCard.blockOrder.indexOf(added)+1);
console.log('Passed: bullet blocks, list container, live projection, row and group moves, nested lists, exit, paste, reload and formatting.');
`,ctx);
const dragCtx=vm.createContext({assert,nestedPlacement:()=>null});
vm.runInContext(between('function rowEdgeTarget(', 'function consumeDragClick('),dragCtx);
vm.runInContext(`
const list={getBoundingClientRect:()=>({left:10,right:180,top:50,bottom:140}),matches:()=>true,closest:()=>list};
const rowAt=(id,top)=>({parentElement:list,dataset:{innerBlock:id},contains:()=>false,querySelector:()=>null,
  getBoundingClientRect:()=>({left:10,right:180,width:170,top,bottom:top+26,height:26})});
list.children=[rowAt('one',50),rowAt('two',80),rowAt('three',110)];
const st={active:true,blockEl:list.children[0],blockKey:'one',cardEl:{getBoundingClientRect:()=>({left:0,right:200,top:0,bottom:170})}};
let intent;
function scheduleProjection(state,card,keys){intent=keys.join(' ')}
updateInnerBlockReorder(st,12,103);
assert.equal(intent,'one two below');
updateInnerBlockReorder(st,12,112);
assert.equal(intent,'one three above');
updateInnerBlockReorder(st,12,133);
assert.equal(intent,'one three below');
`,dragCtx);
console.log('Passed: dragging by the bullet dot selects vertical insertion even at the left edge.');
vm.runInContext(`
const rowRect={left:70,right:690,top:56,bottom:140,height:84,width:620};
const rowEl={dataset:{cardRow:'row_visual'},getBoundingClientRect:()=>rowRect};
const leftColumn={...rowAt('head',56),getBoundingClientRect:()=>({...rowRect,right:365,width:295}),parentElement:{matches:()=>false}};
const rightColumn={...rowAt('linen',56),getBoundingClientRect:()=>({...rowRect,left:386,width:304}),parentElement:{matches:()=>false}};
const source=rowAt('warm',170);
source.parentElement={closest:()=>null};
const rowState={active:true,blockEl:source,blockKey:'warm',
 cardEl:{getBoundingClientRect:()=>({left:28,right:710,top:8,bottom:270})},
 bodyEl:{children:[rowEl,source],querySelectorAll:()=>[leftColumn,rightColumn]}};
for (const x of [70,200,375,515,680]) {
  updateInnerBlockReorder(rowState,x,48); assert.equal(intent,'warm row_visual above');
  updateInnerBlockReorder(rowState,x,63); assert.equal(intent,'warm row_visual above');
  updateInnerBlockReorder(rowState,x,137); assert.equal(intent,'warm row_visual below');
}
updateInnerBlockReorder(rowState,515,82);assert.equal(intent,'warm linen above');
updateInnerBlockReorder(rowState,200,82);assert.equal(intent,'warm head above');
`,dragCtx);
vm.runInContext(`
const visual=normalizeNode({id:'visual',title:'Visual codes',parent:'root',
  blocks:[{id:'linen',kind:'textbox',paragraph:true,lineType:'bullet',text:'Unbleached linen & chalk'},
    {id:'warm',kind:'textbox',paragraph:true,lineType:'bullet',text:'Warm editorial serif headings'},
    {id:'quiet',kind:'textbox',paragraph:true,lineType:'bullet',text:'Quiet daylight photography'}],
  rows:[{id:'row_visual',cols:[{keys:['head'],weight:1},{keys:['linen'],weight:1}]}],
  blockOrder:['row_visual','warm','quiet']});
const columns=JSON.stringify(visual.rows);
for (const mode of ['above','below']) {
 const projected=projectCard(visual,{blockKey:'warm',dropTargetKey:'row_visual',dropMode:mode}).draft;
 const committed=structuredClone(visual);
 placeBlock(committed,'warm','row_visual',mode);
 for (const draft of [projected,committed,normalizeNode(JSON.parse(JSON.stringify(committed)))]) {
   assert.equal(JSON.stringify(draft.rows),columns);
   const view=cardMarkup(draft,positions.brand,new Set());
   const warmPos=view.indexOf('Warm editorial'), rowPos=view.indexOf('data-card-row="row_visual"');
   assert.ok(warmPos>=0 && rowPos>=0 && view.indexOf('Quiet daylight')>rowPos);
   assert.equal(warmPos<rowPos,mode==='above');
   assert.equal(view.split('Warm editorial').length,2);
 }
}
const stacked=normalizeNode({id:'stacked',title:'Header',parent:'root',subtitle:'Sub',
 rows:[{id:'row_stack',cols:[{keys:['head','subtitle']},{keys:['widget']}]}],
 blockOrder:['row_stack','head','subtitle','widget']});
placeBlock(stacked,'widget','row_stack','above');
assert.equal(stacked.rows,undefined);
assert.equal(stacked.blockOrder.slice(0,3).join(','),'widget,head,subtitle');
`,ctx);
console.log('Passed: row edges across both columns, inner placements, full-width bullet projection, grouped list split, reload and row collapse.');

const studio=vm.createContext({structuredClone,innerWidth:1440,crypto:require('node:crypto').webcrypto,console,assert,localStorage:{getItem:()=>null},document:{querySelector:()=>null}});
vm.runInContext(script.split("$('#nodes').addEventListener('dblclick'")[0],studio);
vm.runInContext(script.slice(script.indexOf('function libraryDropAnchor'), script.indexOf('function finishLibDrag')),studio);
vm.runInContext(`
render=()=>{};persist=()=>{};toast=()=>{};layout();
{
for (const [key,mod,action] of [['Enter',{},'body'],['Enter',{shiftKey:true},''],['Tab',{},'sibling'],['Tab',{shiftKey:true},''],['ArrowRight',{metaKey:true},'indent'],['ArrowLeft',{ctrlKey:true},'outdent'],['ArrowLeft',{metaKey:true,shiftKey:true},''],['Enter',{metaKey:true},''],['Enter',{isComposing:true},'']]) assert.equal(cardKeyAction({key,...mod}),action);
const para=id=>({kind:'textbox',paragraph:true,id,text:'testing',html:'<b>testing</b>'});
const sample=Object.assign(node('ai'),{blocks:['test1','test2','test3'].map(para),rows:[],style:{},content:null,subtitle:'',title:'Fitting review',blockOrder:['head','test1','test2','test3']});
const w=nodeSize(sample).width;
const preview=projectCard(sample,{blockKey:'test3',dropTargetKey:'test2',dropMode:'right'}).draft;
assert.equal(preview.rows[0].cols.length,2);
assert.equal(nodeSize(preview).width,w);
placeBlock(sample,'test3','test2','right');
assert.equal(nodeSize(sample).width,w);
assert.equal(changeIndent(sample,'test1',1),1);
const next=appendParagraph(sample,'test1',{text:'next'});
assert.equal(blockIndent(sample,next.id),1);
assert.equal(changeIndent(sample,next.id,-1),0);
const group=(id,k)=>({id,kind:'container',title:id,flow:'vertical',children:[k]});
Object.assign(sample,{blocks:[group('bundle','sub'),group('sub','test1'),para('test1')],rows:[],blockOrder:['head','bundle']});
const dest=Object.assign(node('brand'),{blocks:[{...para('test1'),text:'original',html:''}],blockOrder:['head','test1']});
const snap=JSON.stringify(nodes);
const projected=projectCard(dest,{nodeId:'ai',blockKey:'bundle',dropTargetKey:'head',dropMode:'below'});
assert.equal(JSON.stringify(nodes),snap);
const checkMove=n=>{
 const find=id=>n.blocks.find(b=>b.id===id);
 const leaf=find(find(find('bundle').children[0]).children[0]);
 assert.equal(leaf.html,'<b>testing</b>');
 assert.equal(blockIndent(n,leaf.id),1);
 assert.equal(find('test1').text,'original');
};
checkMove(projected.draft);
const length=history.length;
assert.ok(transferCardBlock('ai','brand','bundle','head','below'));
assert.equal(history.length,length+1);
checkMove(node('brand'));
assert.ok(!node('ai').blocks?.length);
undo();assert.equal(node('ai').blocks.length,3);assert.equal(node('brand').blocks.length,1);
redo();checkMove(node('brand'));
const from=Object.assign(node('ai'),{style:{progressMode:'dots',ratingVal:3},table:defaultMiniTable(),content:{kind:'text',text:'first'}});
const to=Object.assign(node('brand'),{style:{progressMode:'bar'},table:defaultMiniTable(),content:{kind:'text',text:'second'}});
for (const k of ['table','widget','note']) {
 const {source,draft,slot}=transferDraft(from,to,k,'head','below');
 assert.ok(draft.blocks.find(b=>b.id===slot));
 assert.equal(draft.content.text,'second');
 assert.equal(draft.style.progressMode,'bar');
 assert.ok(draft.table);
 assert.ok(cardMarkup(draft,positions.brand,new Set()).includes(slot));
 if(k==='widget')assert.equal(source.style.progressMode,'none');
 if(k==='table')assert.ok(!source.table);
 if(k==='note')assert.ok(!source.content);
}
}
`,studio);
console.log('Passed: short column width, keyboard actions, paragraph indents, nested cross-card transfer, ID conflicts, undo/redo and existing notes, widgets and tables.');

vm.runInContext(`
{
const other={dataset:{id:'other'},querySelector:()=>rowState.bodyEl,getBoundingClientRect:rowState.cardEl.getBoundingClientRect};
function targetAt(x,y){return x<0?null:x<210?st.cardEl:other;}
globalThis.hitTestCardAtClient=targetAt;
globalThis.clearProjection=()=>{intent=null;};
st.cardEl.isConnected=true;
updateInnerBlockReorder(st,515,82);
assert.equal(st.destination,other);
assert.equal(intent,'one linen above');
updateInnerBlockReorder(st,515,56);
assert.equal(intent,'one row_visual above');
updateInnerBlockReorder(st,-40,82);
assert.equal(st.destination,null);
assert.equal(st.dropTargetKey,null);
assert.equal(intent,null);
updateInnerBlockReorder(st,12,103);
assert.equal(st.destination,st.cardEl);
assert.equal(intent,'one two below');
}
`,dragCtx);
console.log('Passed: simulated pointer transfer to a column and row edge, leaving the card and returning to the source list.');

vm.runInContext(`
{
const rect=(left,top,width,height)=>()=>({left,top,width,height,right:left+width,bottom:top+height});
const item=(id,x,y,h)=>({dataset:{innerBlock:id},getBoundingClientRect:rect(x,y,100,h)});
const columns=[{dataset:{rowCol:'0'},getBoundingClientRect:rect(0,0,100,120),children:[item('head',0,0,30)]},
 {dataset:{rowCol:'1'},getBoundingClientRect:rect(110,0,100,120),children:[item('a',110,0,56),item('b',110,64,56)]}];
const row={dataset:{cardRow:'row_sample'},getBoundingClientRect:rect(0,0,210,120),children:columns};
const menuCard={querySelector:()=>({children:[row]})};
const original=normalizeNode({id:'quick',parent:'root',title:'Title',blocks:['a','b'].map(id=>({kind:'textbox',id,text:id})),
 rows:[{id:'row_sample',cols:[{keys:['head']},{keys:['a','b']}]}],blockOrder:['row_sample']});
for(const blockKind of ['textbox','container']){
 const spec={kind:'custom-block',blockKind};
 assert.equal(libraryDropAnchor(menuCard,4,spec,{},162),'row_sample');
 assert.equal(libraryDropAnchor(menuCard,116,spec,{},162),-1);
 for(const [x,y,index,offset] of [[25,82,0,1],[160,16,1,0],[175,60,1,1],[194,100,1,2]]){
   const dropIndex=libraryDropAnchor(menuCard,y,spec,{},x);
   const {draft,slot}=projectCard(original,{spec,dropIndex});
   assert.equal(draft.rows[0].cols[index].keys[offset],slot);
   const actual=structuredClone(original);
   const id=insertCardItem(actual,spec,dropIndex);
   assert.equal(actual.rows[0].cols[index].keys[offset],id);
   assert.equal(actual.rows[0].cols.length,2);
 }
}
const n=node('ai');
Object.assign(n,{content:null,blocks:[{id:'body',kind:'textbox',text:'Start',paragraph:true}],blockOrder:['head','body']});
const box={dataset:{innerBlock:'body'},closest:()=>({dataset:{id:n.id}})};
const host={closest:q=>q==='[data-inner-block]'?box:null};
const press=(key,repeat=false)=>handleCardTextKey({key,repeat,target:{closest:()=>host},preventDefault(){},stopImmediatePropagation(){}});
focusCardBlock=(n,key)=>box.dataset.innerBlock=key;
splitCardRange=()=>[{text:'Start',html:''},{text:'',html:''}];
clearHoverUnder=()=>{};
ensureVisible=()=>{};
const count=nodes.length;
for(const key of ['Enter','Tab']){
 box.dataset.innerBlock='body';
 editingNodeId=editingNoteId=null;
 press('Enter');
 assert.equal(node('ai').blocks.length,2);
 press('Enter',true);
 assert.equal(nodes.length,count);
 press(key);
 assert.equal(nodes.length,count+1);
 assert.equal(node(selectedId).parent,key==='Tab'?n.parent:n.id);
 assert.equal(node('ai').blocks.length,1);
 assert.equal(node('ai').blocks[0].text,'Start');
 undo();
 assert.equal(node('ai').blocks.length,1);
 assert.equal(nodes.length,count);
}
}
`,studio);
console.log('Passed: direct drawer drops into uneven columns, row edges, repeated Enter, sibling and child creation, blank-line cleanup and undo.');

const levels=vm.createContext({assert,performance:{now:()=>0},pointerAim:null});
vm.runInContext(between('function shellsAt(', 'function canMoveCardText(')+between('function nestedPlacement(', 'function updateLibraryTarget('),levels);
vm.runInContext(`
let timer=0,innerBlockDrag=null,dragState=null,libDragState=null,spaceHeld=false;
const setTimeout=(fn,ms)=>timer={fn,ms};
const clearTimeout=()=>timer=0;
function tick(){const t=timer;timer=0;t.fn();}
const node=()=>({}),CARD_TEXT_SELECTOR='text';
const card={dataset:{id:'ai'},contains:()=>true};
const rect=()=>({top:0,bottom:100,left:0,width:80,height:100});
const box=(id,parent)=>({isConnected:true,dataset:{innerBlock:id},getBoundingClientRect:rect,
  closest:selector=>selector==='.card-container-block'?parent:selector==='.node'?card:null});
function group(id,parent){
 const wrap=box(id,parent);
 const body={children:[],classList:{contains:()=>false},getBoundingClientRect:rect};
 const shell={parentElement:wrap,isConnected:true,dataset:{containerId:id},contains:()=>false,
   querySelector:()=>body,getBoundingClientRect:rect};
 if(parent)parent.querySelector().children.push(wrap);
 return shell;
}
const outer=group('outer',null), middle=group('middle',outer), inner=group('inner',middle);
const leaf=box('leaf',inner);
inner.querySelector().children.push(leaf);
const target={isConnected:true,closest:q=>q==='.card-inner-block'?leaf:q==='.card-container-block'?inner:q==='text'?target:null};
const document={activeElement:{},elementFromPoint:()=>target};
const event={target,clientX:30,clientY:30,button:0,preventDefault(){}};
function armInnerBlockDrag(e,owner,chosen){innerBlockDrag={key:chosen.dataset.innerBlock};return true;}
for(const [steps,key] of ['outer','middle','inner','leaf'].entries()){
 trackPickup(event);
 for(let i=0;i<steps;i++)tick();
 assert.equal(pickupDepth.current.dataset.innerBlock,key);
 if(steps===3)assert.equal(armNestedPickup(event),false);
 else {assert.ok(armNestedPickup(event));assert.equal(innerBlockDrag.key,key);}
 innerBlockDrag=null;clearPickupDepth();assert.ok(!timer);
}
trackPickup(event);
const first=timer;assert.equal(timer.ms,365);
trackPickup({...event,clientX:31});
assert.equal(timer,first);
trackPickup({...event,clientX:60});
assert.notEqual(timer,first);
clearPickupDepth();
const state={};
let current;
const check=()=>current=nestedPlacement(state,card,30,30,check);
check();assert.equal(current.key,'middle');
tick();assert.equal(current.key,'inner');
tick();assert.equal(current.key,'leaf');
assert.equal(current.mode,'above');
assert.ok(!timer);
inner.querySelector().classList.contains=()=>true;
assert.equal(nestedPlacement(state,card,70,30,check).mode,'below');
resetDepth(state.depth);
check();assert.ok(timer);
document.elementFromPoint=()=>null;
check();assert.equal(current,null);assert.ok(!timer);
`,levels);
vm.runInContext(`
{
const base=normalizeNode({id:'nest',parent:'root',title:'Test',blocks:[
 ...['outer','middle','inner'].map((id,i)=>({id,kind:'container',title:id,children:[['middle','inner','leaf'][i]]})),
 {kind:'textbox',id:'leaf',text:'A'},{kind:'textbox',id:'moving',text:'B'}],blockOrder:['head','outer','moving']});
for(const [id,key] of [['outer','middle'],['middle','inner'],['inner','leaf']]){
 const preview=projectCard(base,{blockKey:'moving',dropTargetKey:key,dropMode:'above'});
 const moved=structuredClone(base);
 assert.ok(placeBlock(moved,'moving',key,'above'));
 for (const n of [preview.draft,moved]) assert.equal(n.blocks.find(b=>b.id===id).children.join(','),'moving,'+key);
 const added=structuredClone(base);
 const slot=insertCardItem(added,{kind:'custom-block',blockKind:'container'},{anchorKey:key,mode:'below'});
 assert.equal(added.blocks.find(b=>b.id===id).children.join(','),key+','+slot);
}
assert.equal(placeBlock(base,'outer','inner','into-container'),false);
}
`,studio);
console.log('Passed: progressive pickup and drop through three nested groups, horizontal placement, movement tolerance, cancellation, drawer insertion, preview/commit and cycle rejection.');
vm.runInContext(`
{
const listWrap=box('list',inner);
const item=box('bullet',inner),second=box('second',inner);
item.getBoundingClientRect=()=>({top:0,height:30});
second.getBoundingClientRect=()=>({top:34,height:30});
const list={dataset:{listId:'list'},parentElement:listWrap,isConnected:true,children:[item,second],contains:()=>false};
globalThis.hitsCardText=(line,x)=>x<90;
const text={isConnected:true,textContent:'Bullet',closest:q=>q==='.note-line-body'?text:q==='.card-bullet-list'?list:q==='.card-inner-block'?item:q==='.card-container-block'?inner:q==='text'?text:null};
const e={...event,target:text};
const keys=()=>pickupPath(text).map(el=>el.dataset.innerBlock).join(',');
assert.equal(keys(),'outer,middle,inner,list,bullet');
trackPickup(e);
tick();tick();tick();
assert.equal(pickupDepth.current,listWrap);assert.equal(timer.ms,460);
assert.ok(armNestedPickup(e));assert.equal(innerBlockDrag.key,'list');
innerBlockDrag=null;
trackPickup(e);tick();tick();tick();tick();
assert.equal(pickupDepth.current,item);
assert.equal(armNestedPickup(e),false);
clearPickupDepth();
const dot={closest:q=>q.includes('.note-bullet-dot')?dot:text.closest(q)};
trackPickup({...e,target:dot});assert.equal(pickupDepth.current,item);
assert.ok(!timer);assert.equal(armNestedPickup({...e,target:dot}),false);
clearPickupDepth();
const flat={...text,closest:q=>q==='.card-container-block'?null:text.closest(q)};
trackPickup({...e,target:flat});assert.equal(pickupDepth.current,listWrap);
assert.equal(timer.ms,460);
const jitterTimer=timer;
trackPickup({...e,target:flat,clientX:32});assert.equal(timer,jitterTimer);
tick();assert.equal(pickupDepth.current,item);
const sibling={...flat,closest:q=>q==='.card-inner-block'?second:flat.closest(q)};
trackPickup({...e,target:sibling,clientY:56});
assert.equal(pickupDepth.current,second);assert.ok(!timer);
const blank={...e,target:sibling,clientX:132,clientY:56};
trackPickup(blank);
assert.equal(pickupDepth.current,second);assert.ok(!timer);
assert.equal(armNestedPickup(blank),false);
innerBlockDrag=null;clearPickupDepth();
document.elementFromPoint=()=>text;
inner.querySelector().children=[listWrap];
const dragged={parentElement:{closest:()=>({})},contains:()=>false};
const move={blockEl:dragged};
let placement;
const refresh=()=>placement=nestedPlacement(move,card,25,40,refresh);
refresh();assert.equal(timer.ms,275);tick();assert.equal(timer.ms,225);tick();assert.equal(placement.key,'list');
tick();assert.equal(placement.key,'second');assert.equal(placement.mode,'above');
assert.equal(nestedPlacement(move,card,25,62,refresh).mode,'below');
resetDepth(move.depth);
}
`,levels);
vm.runInContext(`
{
const make=id=>normalizeNode({id,parent:'root',title:id,content:{kind:'bullets',items:['Alpha','Beta']}});
const a=make('from'),b=make('to');
const from=a.blocks.find(x=>x.bulletList),to=b.blocks.find(x=>x.bulletList);
const {source,draft,slot}=transferDraft(a,b,from.children[1],to.children[0],'above');
assert.equal(listOf(draft,slot).id,to.id);
assert.equal(listOf(draft,slot).children.length,3);
assert.equal(listOf(source,from.children[0]).children.length,1);
const whole=transferDraft(a,b,from.id,to.id,'above');
assert.equal(whole.draft.blocks.filter(x=>x.bulletList).length,2);
assert.ok(!whole.source.blocks?.some(x=>x.bulletList));
}
`,studio);
console.log('Passed: list-to-row dwell, direct dot pickup, nested list targets, single bullet transfer and separate whole-list transfer.');

// Exercise both branches of the real pointerdown handler with the same title.
const pressCtx=vm.createContext({assert});
vm.runInContext(between('const CARD_TEXT_SELECTOR=', 'function releaseCardEditor')+
  'function press(e){'+between('  // Latch ownership at press time.', '  // 3. Space+drag')+'}',pressCtx);
vm.runInContext(`
const node=()=>({parent:'root'}),document={activeElement:null},spaceHeld=false;
const clearHoverUnder=()=>{},canMoveCardText=()=>true;
let multi=true,column=true,owner;
const card={dataset:{id:'visual'},querySelector:()=>multi?{}:null};
const block={dataset:{innerBlock:'head'},closest:()=>column?{}:null};
const text={closest:q=>q==='.node'?card:block};
const armInnerBlockDrag=(e,c,b)=>{owner=b.dataset.innerBlock;return true;};
const armWholeCard=()=>owner='card',activateCardText=()=>owner='edit';
function drag(surface,altKey=false){
 owner=null;
 press({button:0,altKey,preventDefault(){},target:{closest:q=>q===CARD_TEXT_SELECTOR?(surface==='text'?text:null):
 q==='.node'?card:q.startsWith('.card-inner-block')&&surface!=='padding'?block:null}});
 return owner;
}
for(const surface of ['text','box']){
 column=true;multi=true;assert.equal(drag(surface),'head');
 column=false;assert.equal(drag(surface),'head');
 multi=false;assert.equal(drag(surface),'card');
}
assert.equal(drag('text',true),'head');
multi=true;column=true;assert.equal(drag('padding'),'card');
document.activeElement=text;assert.equal(drag('text'),'edit');
`,pressCtx);
vm.runInContext(`
{
const visual=normalizeNode({id:'visual',title:'Visual codes',parent:'root',
 blocks:[{id:'warm',kind:'textbox',paragraph:true,lineType:'bullet',text:'Warm editorial serif headings'},
 {id:'design',kind:'textbox',paragraph:true,text:'Design garments around lived movement and real proportions.'}],
 rows:[{id:'row_visual',cols:[{keys:['warm']},{keys:['head']}]}],blockOrder:['row_visual','design']});
const preview=projectCard(visual,{blockKey:'head',dropTargetKey:'row_visual',dropMode:'above'});
assert.ok(placeBlock(visual,'head','row_visual','above'));
for(const n of [visual,preview.draft]){
 const html=cardMarkup(n,positions.brand,new Set());
 assert.equal(n.parent,'root');
 assert.ok(html.includes('Visual codes') && html.indexOf('Visual codes')<html.indexOf('Warm editorial') && html.indexOf('Warm editorial')<html.indexOf('Design garments'));
 assert.equal((html.match(/data-inner-block="head"/g)||[]).length,1);
}
}
`,studio);
console.log('Passed: Visual codes title and header box pickup, padding, title-only cards, active editing, and moving the right-column heading above the row.');

const trajectory=vm.createContext({assert});
vm.runInContext([
 between('const CARD_TEXT_SELECTOR=', 'function releaseCardEditor'),
 between('const approach=[];', 'function textRunAt('),
 between('function shellsAt(', "window.addEventListener('keydown'")
].join('\n'),trajectory);
vm.runInContext(`
let now=0,innerBlockDrag=null,dragState=null,libDragState=null,attachmentDrag=null,panDrag=null,resizeState=null,spaceHeld=false;
const performance={now:()=>now};
const jobs=new Set();
const setTimeout=(fn,ms)=>{const job={fn,time:now+ms};jobs.add(job);return job;};
const clearTimeout=job=>jobs.delete(job);
function advance(ms){
 const end=now+ms;
 while(jobs.size){
   const job=[...jobs].sort((a,b)=>a.time-b.time)[0];
   if(job.time>end)break;
   now=job.time;jobs.delete(job);job.fn();
 }
 now=end;
}
const hitsCardText=(host,x)=>x<125;
const node=()=>({parent:'root'});
const card={dataset:{id:'visual'}},wrap={dataset:{innerBlock:'list'},isConnected:true,closest:()=>card};
const list={parentElement:wrap,dataset:{listId:'list'}};
const line=id=>{
 const row={dataset:{innerBlock:id},isConnected:true,closest:()=>card};
 const classes=new Set();
 const host={textContent:'Visual codes',isConnected:true,contains:el=>el===host,
 classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},
 closest:q=>q===CARD_TEXT_SELECTOR||q==='.note-line-body'?host:q==='.card-bullet-list'?list:q.startsWith('.card-inner-block')?row:null};
 return host;
};
const a=line('one'),b=line('two');
let current;
const document={activeElement:{},elementFromPoint:()=>current};
function move(host,x,y=30){
 current=host;
 const e={target:host,clientX:x,clientY:y,button:0,preventDefault(){}};
 recordApproach(e);sampleAim(e);
 trackPickup(e);
 return e;
}
const selected=()=>pickupDepth.current.dataset.innerBlock;
function staysPicked(key) {
 advance(30000);
 assert.equal(selected(),key);
 assert.equal(jobs.size,0);
 assert.equal(cardTextIntent({movable:true,focused:false}),'pickup');
}
move(a,10);advance(25);move(a,40);advance(18);move(a,41);
assert.ok(pointerAim.aimed);
advance(360-18-1);assert.equal(selected(),'list');advance(1);assert.equal(selected(),'one');
staysPicked('one');
move(a,55);advance(20);move(b,58,70);assert.ok(pointerAim.passing);
assert.equal(selected(),'two');
staysPicked('two');
const gap={closest:q=>q==='.card-inner-block'?wrap:q==='.card-bullet-list'?list:null};
advance(12);move(gap,58,50);assert.equal(selected(),'two');
advance(10);move(a,58,30);assert.equal(selected(),'one');
advance(12);move(gap,58,50);assert.equal(selected(),'one');
advance(10);move(b,58,70);assert.equal(selected(),'two');
staysPicked('two');
move(a,145,30);assert.equal(selected(),'one');
advance(30);move(b,58,70);assert.equal(selected(),'two');
advance(250);assert.equal(selected(),'two');
move(b,58,70);advance(10);move(gap,58,51);
advance(209);assert.equal(selected(),'two');advance(1);assert.equal(selected(),'list');
move(a,58,30);advance(600);assert.equal(selected(),'one');
move(a,58,48);advance(65);move(gap,58,50);
advance(65);move(gap,58,51);advance(44);assert.equal(selected(),'one');
advance(1);assert.equal(selected(),'list');
move(b,170,70);staysPicked('two');
const rowPress=move(a,20);
advance(30000);
assert.equal(selected(),'one');
assert.equal(armNestedPickup(rowPress),false);
assert.equal(cardTextIntent({movable:true,focused:false}),'pickup');
assert.equal(cardTextIntent({movable:true,focused:true}),'native');
const betweenRows=move(gap,20,50);
assert.ok(armNestedPickup(betweenRows));advance(400);
assert.equal(innerBlockDrag.key,'one');
innerBlockDrag=null;
clearPickupDepth();
const press=move(a,20);
function armInnerBlockDrag(e,c,chosen){innerBlockDrag={key:chosen.dataset.innerBlock};return true;}
assert.ok(armNestedPickup(press));advance(30000);assert.equal(innerBlockDrag.key,'list');assert.equal(selected(),'list');
assert.equal(jobs.size,0);
`,trajectory);
console.log('Passed: timed deceleration, row crossing, 30-second stable block pickup, stable whitespace pickup and press lock.');

const strokes=vm.createContext({assert});
vm.runInContext(between('const approach=[];','function armInnerBlockDrag('),strokes);
vm.runInContext(`
const point=(x,y=20)=>({clientX:x,clientY:y,pointerId:1});
const glyph={};
const host={isConnected:true,textContent:'A line of sample text',contains:n=>n===glyph,
 focus(){},getBoundingClientRect:()=>({left:0,right:200,top:10,bottom:50})};
const NodeFilter={SHOW_TEXT:4};
const document={
 createTreeWalker(){let read=false;return {nextNode(){if(read)return null;read=true;return {nodeValue:host.textContent}}}},
 createRange(){return {selectNodeContents(){},getClientRects:()=>[10,30].map(top=>({left:20,right:160,top,bottom:top+18,height:18,width:140}))}}
};
const caretInHost=(h,x,y)=>({node:glyph,offset:Math.round(x/7)+(y>30?20:0)});
let selection;
const window={getSelection:()=>({setBaseAndExtent:(n,a,m,b)=>selection=[a,b]})};
function activateCardText(){}
function releasePickup(){}
function hideTextSelectionToolbar(){}
document.body={classList:{add(){}}};
function activateInnerBlockDrag(st){st.active=true;}
function start(points,press=100,altKey=false) {
 approach.length=0;
 for(const [t,x,y] of points) recordApproach(point(x,y),t);
 return {startTime:press,startX:80,startY:20,pointerId:1,textHost:host,
   sweep:textSweepStart({...point(80),altKey},host,press)};
}
const side=[[5,25,18],[46,50,21],[81,78,20]];
const vert=[[5,80,72],[42,80,44],[85,80,20]];
for(const path of [side,[[5,140,20],[60,94,21],[91,83,20]]]) {
 const st=start(path);
 assert.ok(st.sweep);
 resolveBlockMotion(st,point(83),110);assert.ok(!st.active&&!st.selecting);
 resolveBlockMotion(st,point(100),140);
 assert.ok(st.selecting&&!st.active);assert.equal(selection.join(','),'11,14');
 resolveBlockMotion(st,point(65,40),400);
 assert.ok(st.selecting&&!st.active);assert.equal(selection.join(','),'11,29');
}
for(const [st,move,time] of [[start(vert),point(98),120],[start(side),point(80,34),115],
 [start(side,300),point(110),320],[start(side),point(104),320],
 [start(side),point(168),119],[start(side,100,true),point(104),120],
 [start(side),point(90,29),120],[start([]),point(98),120]]) {
 resolveBlockMotion(st,move,time);
 assert.ok(st.active&&!st.selecting);
 resolveBlockMotion(st,point(105),time+10);assert.ok(!st.selecting);
}
`,strokes);
console.log('Passed: lateral sweeps from both sides, wrapped text, vertical approach, pause, press hold, diagonal exit, whitespace, modifier and direction lock.');

vm.runInContext(`
{
 for (const hz of [30,60,120,240]) {
   const sweep=start(vert),pull=start(side),rest=start(side,280);
   for(let frame=1;frame<=Math.ceil(.08*hz);frame++){
     const ms=Math.min(80,frame*1000/hz);
     resolveBlockMotion(sweep,point(80+ms*.3,20+ms*.018),100+ms);
     resolveBlockMotion(pull,point(80+ms*.03,20+ms*.3),100+ms);
     resolveBlockMotion(rest,point(80+ms*.3),280+ms);
   }
   assert.ok(sweep.selecting && !sweep.active,'turn over text at '+hz+'Hz');
   assert.ok(pull.active && !pull.selecting,'pull vertically at '+hz+'Hz');
   assert.ok(rest.active && !rest.selecting,'settled move at '+hz+'Hz');
 }
 const tremor=start(vert);
 for(let i=1;i<=23;i++) resolveBlockMotion(tremor,point(80+i,20+(i%2?1:-1)),100+4*i);
 assert.ok(tremor.selecting && !tremor.active);
 const noMotion=start(side);
 resolveBlockMotion(noMotion,point(83,24),145);
 assert.ok(!noMotion.selecting && !noMotion.active);
 resolveBlockMotion(noMotion,point(102),280);
 assert.ok(noMotion.active && !noMotion.selecting);
 const stray=start(vert);
 resolveBlockMotion(stray,{...point(120),pointerId:99},120);
 assert.ok(!stray.active && !stray.selecting);
 const diagonal=start([[10,36,65],[34,54,43],[75,78,21]]);
 resolveBlockMotion(diagonal,point(97),160);
 assert.ok(diagonal.selecting && !diagonal.active);
 const backwards=start(vert);
 resolveBlockMotion(backwards,point(66),150);
 resolveBlockMotion(backwards,point(88),166);
 assert.ok(backwards.active && !backwards.selecting);
 start(side);
 assert.equal(textSweepStart({...point(176)},host,100),null);
 const invisible=start(side);
 host.isConnected=false;
 resolveBlockMotion(invisible,point(100),160);
 assert.ok(!invisible.selecting);
 host.isConnected=true;
}
`,strokes);
console.log('Passed: simulated 30–240 Hz pointer streams, turning onto letters, diagonal approach, tremor, multiple pointers, reversal and missed text.');

vm.runInContext(`
{
 const rect={left:10,top:100,width:220,height:40};
 const drag={startX:22,startY:10};
 const aim=(x,y,row=false,container=false)=>{
   trackSteering(drag,x,y);
   const mode=placementOnBlock(drag,'target',rect,x,y,row,container);
   drag.dropTargetKey='target';drag.dropMode=mode;
   return mode;
 };
 assert.equal(aim(25,111),'above');
 assert.equal(aim(28,121),'above');
 assert.equal(aim(28,126),'below');
 assert.equal(aim(28,119),'below');
 assert.equal(aim(28,115),'above');
 assert.equal(aim(205,119),'right');
 assert.equal(aim(178,119),'right');
 assert.equal(aim(152,119),'above');
 assert.equal(aim(26,119),'left');
 assert.equal(aim(35,119,true),'above');
 assert.equal(aim(90,119,false,true),'into-container');
 assert.equal(aim(226,102),'above');
 assert.equal(aim(25,139),'below');
 updateInnerBlockReorder(st,12,116);
 assert.equal(st.dropTargetKey,'three');
 updateInnerBlockReorder(st,12,60);
 assert.equal(st.dropTargetKey,null);
 assert.equal(intent,null);
 for(const k of [.5,1,1.39,2]) {
   const actual=pickupTransform({pickupScale:k,grabOffsetX:30*k,grabOffsetY:8*k},186,413);
   assert.equal(actual,'translate3d(156px,405px,0) scale('+k*1.012+')');
 }
}
`,dragCtx);
vm.runInContext(`
{
 const d={lastSample:{x:80,y:75},dropTargetKey:'a',dropMode:'below'};
 rememberPlacement(d);
 d.lastSample={x:81,y:77};d.dropTargetKey='b';d.dropMode='above';
 settlePlacement(d);
 assert.equal(d.dropTargetKey,'a');assert.equal(d.dropMode,'below');
 d.lastSample={x:81,y:87};d.dropTargetKey='b';d.dropMode='above';
 settlePlacement(d);
 assert.equal(d.dropTargetKey,'b');assert.equal(d.dropMode,'above');
 clearProjection(d);assert.equal(d.shownDrop,null);
 const menu={spec:{},lastSample:{x:5,y:6},dropIndex:{columnAnchor:'a',mode:'above'}};
 rememberPlacement(menu);menu.dropIndex='b';settlePlacement(menu);
 assert.equal(menu.dropIndex.columnAnchor,'a');
}
`,ctx);
console.log('Passed: steering to a column, straight reorder, vertical and lateral boundaries, cancelling at origin, grip at four zoom levels and preview stability on release.');

vm.runInContext(`
{
 innerBlockDrag=null;clearPickupDepth();
 for(const hz of [30,60,120,240]) {
   pointerAim=null;approach.length=0;
   for(let i=0;i<=Math.round(hz*.1);i++){
     advance(1000/hz);move(a,50,30+Math.round(i*1000*.4/hz));
   }
   assert.ok(Math.abs(pointerAim.speed-.4)<.065,'hover speed at '+hz+'Hz');
   clearPickupDepth();
 }
 move(a,50,30);advance(600);
 move(a,50,30);advance(10);move(gap,51,51);
 advance(30);move(gap,51,52);advance(105);
 assert.equal(selected(),'one');
 move(b,51,72);assert.equal(selected(),'two');
 advance(600);assert.equal(selected(),'two');
 clearPickupDepth();
}
`,trajectory);
vm.runInContext(`
{
 const listWrap=box('insideList',inner);
 const row=box('insideRow',inner);
 const list={dataset:{listId:'insideList'},parentElement:listWrap,isConnected:true,children:[row]};
 const word={isConnected:true,textContent:'Bullet',closest:q=>q==='.note-line-body'?word:q==='.card-bullet-list'?list:q==='.card-inner-block'?row:q==='.card-container-block'?inner:q==='text'?word:null};
 clearPickupDepth();
 trackPickup({...event,target:word,clientX:116});
 assert.equal(pickupDepth.current,outer.parentElement);tick();tick();tick();
 assert.equal(pickupDepth.current,listWrap);
 trackPickup({...event,target:word,clientX:55});
 assert.equal(pickupDepth.current,listWrap);
 tick();assert.equal(pickupDepth.current,row);
 clearPickupDepth();
}
`,levels);
console.log('Passed: fast gap crossing with slow correction and full-width drill through three groups into a list.');

const cue=vm.createContext({assert});
vm.runInContext([
 between('function resetDepth(', 'function pickupPath('),
 between('const HOLD_MS=', 'function arrivalAtPress('),
 between('function landPickup(', 'function finishInnerBlockDrag(')
].join('\n'),cue);
vm.runInContext(`
let job,innerBlockDrag,added=0;
const setTimeout=(fn,ms)=>(job={fn,ms}),clearTimeout=timer=>{if(timer===job) job=null;};
const classes=new Set(),attrs=new Set();
const document={body:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}},
 createElement:()=>({style:{},isConnected:true,setAttribute:k=>attrs.add(k),
 toggleAttribute:(k,v)=>v?attrs.add(k):attrs.delete(k),hasAttribute:k=>attrs.has(k),removeAttribute:k=>attrs.delete(k)})};
let surface;
const card={dataset:{id:'a'},clientLeft:2,clientTop:2,offsetWidth:220,
 getBoundingClientRect:()=>({left:20,top:40,width:440}),
 querySelector:()=>surface,appendChild(el){added++;surface=el;el.parentElement=el.parentNode=this;}};
const block=(y,group)=>({ownerDocument:document,dataset:{},closest:()=>card,
 querySelector(){return group?this:null;},
 getBoundingClientRect:()=>({left:64,top:y,width:340,height:group?132:38})});
const list=block(92,true),first=block(92),second=block(150);
highlightPickup(list);
assert.ok(attrs.has('data-visible') && attrs.has('data-group'));
assert.equal(surface.style.width,'178px');
highlightPickup(first);
assert.equal(surface.style.transform,'translate3d(17px,23px,0)');
assert.equal(surface.style.height,'21px');
assert.ok(!attrs.has('data-group'));
highlightPickup(second);
assert.equal(added,1);
assert.equal(first.dataset.pickupDepth,undefined);
assert.equal(second.dataset.pickupDepth,'1');
const st=innerBlockDrag={blockEl:second,sweep:{}};
pinPickup(st);
assert.ok(attrs.has('data-pressed') && !attrs.has('data-held'));
assert.equal(job.ms,170);
job.fn();
assert.ok(!st.sweep && classes.has('block-held') && attrs.has('data-held'));
releasePickup(st);
assert.ok(!job && !classes.size && !attrs.has('data-visible') && !attrs.has('data-held'));
pinPickup(st);
releasePickup(st);
assert.ok(!job && !attrs.has('data-pressed') && !classes.size);
let reduced=false;
const window={matchMedia:()=>({matches:reduced})};
const $$=()=>[card],projectionBlocks=()=>[second];
second.dataset.innerBlock='saved';
let removed=0;
const calls=[];
const ghost={style:{transform:'scale(1)'},getBoundingClientRect:()=>({left:94,top:120,width:340}),
 animate(frames,options){calls.push([frames,options]);return {finished:{then(fn){fn();}}}},
 remove:()=>removed++};
landPickup(ghost,'a','saved');
assert.equal(calls[0][0][1].transform,'translate3d(-30px,30px,0) scale(1)');
assert.equal(calls[0][1].duration,135);
reduced=true;
landPickup(ghost,'a','saved');
reduced=false;
landPickup(ghost,'a','missing');
assert.equal(calls.length,1);assert.equal(removed,3);
`,cue);
console.log('Passed: one zoom-correct hover surface, exclusive target, press/hold/release, early cancellation, landing and reduced motion.');
