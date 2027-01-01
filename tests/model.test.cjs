// IMPORTANT: Drag preview & Page text-line parity invariants live in /DRAG_PREVIEW_INVARIANTS.md
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = [
  'dist/js/assets-templates.js',
  'dist/js/sources-model.js',
  'dist/js/model.js',
  'dist/js/render.js'
].map(file => fs.readFileSync(file, 'utf8')).join('\n');
const context = vm.createContext({innerWidth:1440, URL, structuredClone, crypto:require('node:crypto').webcrypto, localStorage:{getItem:()=>null}, document:{querySelector:()=>null}, console});
vm.runInContext(source, context);
const run = code => JSON.parse(JSON.stringify(vm.runInContext(code, context)));
let p=run('plan()');
assert.equal(p.length,17);
assert.equal(p.find(n=>n.id==='profiles').parentItem,'bodies');
assert.equal(p.find(n=>n.id==='review').container,'studio');
assert.equal(p.find(n=>n.id==='voices').relationship.kind,'database relation');
assert.equal(p.find(n=>n.id==='materials').relationship.kind,'page link');
run("node('studio').mapping.mode='item';plan()");
p=run('plan()');
assert.equal(p.find(n=>n.id==='ai').parentItem,'studio');
assert.equal(p.find(n=>n.id==='ai').conceptualParent,'studio');
assert.equal(p.find(n=>n.id==='review').representation,'section');
assert.equal(p.find(n=>n.id==='review').container,'studio');
run("node('root').mapping.mode='section';plan()");
p=run('plan()');
assert.equal(p.find(n=>n.id==='root').container,'workspace-page');
assert.equal(p.find(n=>n.id==='brand').container,null);
assert.ok(run('storageHTML(plan())').includes('Workspace landing page'));
run("node('root').mapping.mode='item';plan()");
assert.ok(run('storageHTML(plan())').includes('Brand foundation'));
assert.equal(run('valid(nodes)'),true);
assert.equal(run("valid(nodes.map(n=>n.id==='brand'?{...n,parent:'codes'}:n))"),false);
assert.equal(run("valid(nodes.map(n=>n.id==='brand'?{...n,parent:'missing'}:n))"),false);
assert.equal(run("valid([...nodes,nodes[0]])"),false);
vm.runInContext('render=()=>{};persist=()=>{};toast=()=>{};',context);
assert.equal(run("reparent('brand','codes')"),false);
assert.equal(run("reparent('ai','collection')"),true);
assert.equal(run("node('ai').parent"),'collection');
assert.equal(run("node('ai').mapping.mode"),'item');
assert.equal(run("node('ai').mapping.database"),'Prototypes');
run('undo();plan()');
assert.equal(run("node('ai').parent"),'studio');
console.log('Passed: mixed mappings, independent hierarchy, database relations, section containers, root conversion, import validation, cycle prevention, reparent and undo.');
vm.runInContext('ensureVisible=()=>{};',context);
run('nodes=structuredClone(seed);nodes.forEach(normalizeNode);settings={...DEFAULT_SETTINGS};layout();true');
const originalOrder=run("children('root').map(n=>n.id)");
assert.equal(run("reorderNode('brand','bodies','swap')"),true);
assert.deepEqual(run("children('root').map(n=>n.id)"),['bodies','brand','studio','collection']);
assert.equal(run("node('brand').mapping.mode"),'page');
assert.equal(run("node('bodies').mapping.mode"),'item');
assert.equal(run("reorderNode('brand','purpose','before')"),false);
assert.equal(run("reorderNode('root','brand','swap')"),false);
assert.equal(run("reorderNode('ai','purpose','before')"),true);
assert.equal(run("node('ai').parent"),'brand');
assert.equal(run("node('ai').mapping.database"),'Prototypes');
run("node('brand').offset={x:900,y:500};layout();true");
const x=run("positions.brand.x");
run("node('brand').offset={x:0,y:0};layout();true");
assert.equal(run('positions.brand.x'),x);
const beforeHeight=run("nodeSize(node('studio')).height");
run("node('studio').content={kind:'check',items:[{text:'Choose fabric',done:true},{text:'Review fit',done:false}]};true");
assert.ok(run("nodeSize(node('studio')).height")>beforeHeight);
assert.equal(run("plan().find(n=>n.id==='studio').content.items[0].done"),true);
run("node('root').subtitle='A custom subtitle';true");
assert.equal(run("plan().find(n=>n.id==='root').subtitle"),'A custom subtitle');
assert.equal(run("valid(nodes.map(n=>n.id==='studio'?{...n,content:{kind:'check',items:[{text:123}]}}:n))"),false);
console.log('Passed: sibling swaps, ordered insertion, preserved mappings, automatic layout, content sizing, checklist export and editable subtitle export.');
context.window={matchMedia:()=>({matches:true})};
context.document.querySelectorAll=()=>[];
context.CSS={escape:s=>s};
context.document.querySelector=()=>({innerHTML:'',dataset:{}});
run("nodes=structuredClone(seed);nodes.forEach(normalizeNode);history=[];future=[];layout();true");
run("dragCase={id:'brand',originalNodes:structuredClone(nodes),originalJSON:JSON.stringify(nodes),previewKey:'',previewTarget:null};true");
run("previewNodeDrop(dragCase,{id:'bodies',mode:'swap'});true");
assert.deepEqual(run("children('root').map(n=>n.id)"),['bodies','brand','studio','collection']);
assert.equal(run('history.length'),0,'hover preview must not add history');
run('finishNodeDrag(dragCase,true);true');
assert.deepEqual(run("children('root').map(n=>n.id)"),originalOrder,'cancel must restore original order');
run("dragCase.previewKey='';previewNodeDrop(dragCase,{id:'bodies',mode:'swap'});finishNodeDrag(dragCase);true");
assert.equal(run('history.length'),1,'one drop produces one undo step');
run('undo();true');
assert.deepEqual(run("children('root').map(n=>n.id)"),originalOrder);
assert.equal(run("applyNodeDrop(structuredClone(nodes),'brand','codes','inside')"),null);
console.log('Passed: order changes during hover before drop, cancel rollback, a single undo step per drag, and cycle rejection.');
run("nodes=structuredClone(seed);nodes.forEach(normalizeNode);settings={...DEFAULT_SETTINGS};true");
const topology=run("nodes.map(n=>[n.id,n.parent,n.mapping.mode])");
for(const layoutStyle of ['mindmap','right','org','outline']){
  run(`settings.layout='${layoutStyle}';layout();true`);
  const layoutPositions=run('positions');
  assert.equal(Object.keys(layoutPositions).length,17);
  for(const position of Object.values(layoutPositions))assert.ok(Number.isFinite(position.x)&&Number.isFinite(position.y));
  assert.deepEqual(run("nodes.map(n=>[n.id,n.parent,n.mapping.mode])"),topology);
  if(layoutStyle==='org'){
    assert.ok(layoutPositions.brand.y>layoutPositions.root.y);
    assert.ok(layoutPositions.purpose.y>layoutPositions.brand.y);
    assert.notEqual(layoutPositions.brand.x,layoutPositions.bodies.x);
  }
  if(layoutStyle==='outline')assert.ok(layoutPositions.purpose.y>layoutPositions.brand.y);
  assert.equal(run(`cleanSettings({layout:'${layoutStyle}'}).layout`),layoutStyle);
}
run("settings.layout='org';node('brand').collapsed=true;layout();true");
assert.equal(run("positions.purpose||null"),null);
assert.equal(run("cleanSettings({bold:true}).bold"),true);
console.log('Passed: four layouts, finite positions, unchanged topology/mappings, persisted layout, organisation depth, outline order and collapse.');
run("nodes=structuredClone(seed);nodes.forEach(normalizeNode);settings={...DEFAULT_SETTINGS};true");
assert.equal(run("cleanSettings({shape:'chevron-bracket',badgeStyle:'duotone',textTint:'title-accent'}).shape"),'chevron-bracket');
assert.equal(run("cleanSettings({shape:'chevron-bracket',badgeStyle:'duotone',textTint:'title-accent'}).badgeStyle"),'duotone');
assert.equal(run("cleanSettings({shape:'chevron-bracket',badgeStyle:'duotone',textTint:'title-accent'}).textTint"),'title-accent');
assert.equal(run("DUOTONE_STEP_PALETTE.length"),9);
assert.ok(run("CARD_TEMPLATES.some(t=>t.id==='duotone-step')"));
assert.equal(run("applyCardTemplate(['brand','bodies','studio','collection'],'duotone-step')"),true);
assert.equal(run("node('brand').style.shape"),'chevron-bracket');
assert.equal(run("node('brand').style.badgeStyle"),'duotone');
assert.equal(run("node('brand').style.textTint"),'title-accent');
assert.deepEqual(
  run("['brand','bodies','studio','collection'].map(id=>node(id).style.widgetColor)"),
  ['#ecc62c','#f2994a','#ef6f73','#eb7fa9']
);
assert.ok(run("cardShapeSVG('chevron-bracket',336,108,effectiveStyle(node('brand')),false)").includes('node-shape-main'));
assert.ok(run("renderDuotoneNumeralSVG('1')").includes('duotone-num-fill') && run("renderDuotoneNumeralSVG('1')").includes('duotone-num-stroke'));
const libIds=run("ELEMENT_LIBRARY_SECTIONS.flatMap(s=>s.items.map(i=>i.id))");
assert.ok(libIds.includes('el-badge-duotone') && libIds.includes('el-shape-chevron-bracket') && libIds.includes('el-accent-title'));
run("insertCardItem(node('purpose'),{kind:'shape',value:'chevron-bracket'},-1,false);insertCardItem(node('purpose'),{kind:'badge',mode:'plain',style:'duotone',pos:'left-spine'},-1,false);insertCardItem(node('purpose'),{kind:'text-tint',value:'title-accent'},-1,false);true");
assert.equal(run("node('purpose').style.shape"),'chevron-bracket');
assert.equal(run("node('purpose').style.badgeStyle"),'duotone');
assert.equal(run("node('purpose').style.textTint"),'title-accent');
console.log('Passed: Duotone Step card template, 9-color sibling palette, Chevron Bracket SVG, Duotone numeral SVG, and new Element Library components.');
run("nodes=structuredClone(seed);nodes.forEach(normalizeNode);settings={...DEFAULT_SETTINGS};true");
const popShapes = ['ticket', 'folder-clip', 'speech-pop', 'taped-note', 'browser-window', 'stamp'];
const newHeaders = ['pill-rule', 'wave-rule', 'dot-rule', 'barbell-rule', 'diamond-rule', 'split-rule'];
const newTemplates = ['ticket-stub', 'paperclip-folder', 'halftone-speech', 'taped-note', 'retro-browser', 'postage-stamp', 'pastel-tasks'];
for (const shp of popShapes) {
  assert.equal(run(`cleanSettings({shape:'${shp}'}).shape`), shp);
  const svg = run(`cardShapeSVG('${shp}',300,170,{...DEFAULT_SETTINGS,shape:'${shp}',borderColor:'#111111',borderWidth:2,widgetColor:'#ffe033',shadow:'offset',shadowColor:'#ffe033'},false)`);
  assert.ok(svg.includes('<svg') && svg.includes('node-shape-main'), `shape SVG missing for ${shp}`);
}
for (const hdr of newHeaders) {
  assert.equal(run(`cleanSettings({headerStyle:'${hdr}'}).headerStyle`), hdr);
}
assert.equal(run("cleanSettings({numberStyle:'pastel-slots'}).numberStyle"), 'pastel-slots');
for (const tplId of newTemplates) {
  assert.ok(run(`CARD_TEMPLATES.some(t=>t.id==='${tplId}')`), `template missing: ${tplId}`);
}
assert.equal(run("applyCardTemplate(['brand'],'ticket-stub')"), true);
assert.equal(run("node('brand').style.shape"), 'ticket');
assert.equal(run("node('brand').style.headerStyle"), 'pill-rule');
assert.equal(run("applyCardTemplate(['bodies'],'pastel-tasks')"), true);
assert.equal(run("node('bodies').style.headerStyle"), 'split-rule');
assert.equal(run("node('bodies').style.numberStyle"), 'pastel-slots');
assert.ok(run("node('bodies').blocks.some(b=>b.kind==='container'&&b.listType==='number'&&b.numberStyle==='pastel-slots'&&b.children.length===3)"));
const requiredLibIds = [
  'el-pastel-tasks',
  'el-hdr-pill-rule', 'el-hdr-wave-rule', 'el-hdr-dot-rule', 'el-hdr-barbell-rule', 'el-hdr-diamond-rule', 'el-hdr-split-rule',
  'el-shape-ticket', 'el-shape-folder-clip', 'el-shape-speech-pop', 'el-shape-taped-note', 'el-shape-browser', 'el-shape-stamp'
];
for (const id of requiredLibIds) {
  assert.ok(libIds.includes(id), `Element Library missing: ${id}`);
}
run("insertCardItem(node('studio'),{kind:'content',value:'pastel-tasks'},-1,false);true");
assert.ok(run("node('studio').blocks.some(b=>b.listType==='number'&&b.numberStyle==='pastel-slots'&&b.children.length===3)"));
assert.ok(run("renderCardWidgets(node('brand'),effectiveStyle(node('brand')),false).headOrnamentHTML").includes('<svg'));
console.log('Passed: 6 pop-editorial templates, Pastel Tasks template, 6 new shapes, 6 new header accents, Pastel Task Slots list, and all Element Library additions.');
run("nodes=structuredClone(seed);nodes.forEach(normalizeNode);settings={...DEFAULT_SETTINGS};true");
const plannerTemplates = ['blush-offset-step', 'blush-priorities', 'coquette-must-do', 'weekly-overview', 'mono-priorities'];
for (const tplId of plannerTemplates) {
  assert.ok(run(`CARD_TEMPLATES.some(t=>t.id==='${tplId}')`), `planner template missing: ${tplId}`);
}
assert.equal(run("cleanSettings({shape:'offset-blush',badgeStyle:'corner-circle',iconPos:'top-right',headerStyle:'notch-pill',numberStyle:'blush-dotted',checkStyle:'dotted-check'}).shape"), 'offset-blush');
assert.equal(run("cleanSettings({badgeStyle:'corner-circle'}).badgeStyle"), 'corner-circle');
assert.equal(run("cleanSettings({iconPos:'top-right'}).iconPos"), 'top-right');
for (const hdr of ['notch-pill', 'band-tint', 'ink-tag']) {
  assert.equal(run(`cleanSettings({headerStyle:'${hdr}'}).headerStyle`), hdr);
}
assert.equal(run("cleanSettings({numberStyle:'sparkle-dashed'}).numberStyle"), 'sparkle-dashed');
assert.ok(run("CARD_ICONS.some(i=>i.id==='ribbon-bow')"), 'ribbon-bow icon missing');
assert.ok(run("cardShapeSVG('offset-blush',310,98,{...DEFAULT_SETTINGS,shape:'offset-blush',fill:'#f2d8ce',borderColor:'#574c48',borderWidth:1.25},false)").includes('node-shape-main'));
assert.equal(run("formatNumberMarker(1,'blush-dotted')"), '1');
assert.equal(run("formatNumberMarker(1,'sparkle-dashed')"), '01.');
assert.ok(run("renderCheckboxSVG('dotted-check','none',false)").includes('<svg') && run("renderCheckboxSVG('dotted-check','none',true)").includes('<path'));
assert.equal(run("normalizeTableObject({style:'schedule',rows:[['MON',''],['TUE','']]}).style"), 'schedule');
assert.equal(run("applyCardTemplate(['brand'],'blush-offset-step')"), true);
assert.equal(run("node('brand').style.shape"), 'offset-blush');
assert.equal(run("node('brand').style.badgeStyle"), 'corner-circle');
assert.equal(run("applyCardTemplate(['bodies'],'blush-priorities')"), true);
assert.equal(run("node('bodies').style.headerStyle"), 'notch-pill');
assert.equal(run("node('bodies').style.icon"), 'check');
assert.equal(run("node('bodies').style.iconPos"), 'top-right');
assert.ok(run("node('bodies').blocks.some(b=>b.kind==='container'&&b.listType==='number'&&b.numberStyle==='blush-dotted'&&b.children.length===3)"));
assert.equal(run("applyCardTemplate(['studio'],'coquette-must-do')"), true);
assert.equal(run("node('studio').style.headerStyle"), 'notch-pill');
assert.equal(run("node('studio').style.icon"), 'ribbon-bow');
assert.equal(run("node('studio').style.iconPos"), 'top-right');
assert.ok(run("node('studio').blocks.some(b=>b.kind==='container'&&b.listType==='check'&&b.checkStyle==='dotted-check'&&b.children.length===5)"));
assert.equal(run("applyCardTemplate(['collection'],'weekly-overview')"), true);
assert.equal(run("node('collection').style.headerStyle"), 'band-tint');
assert.equal(run("node('collection').table?.style"), 'schedule');
assert.equal(run("node('collection').table?.rows?.length"), 7);
assert.ok(!run("renderInteractiveTableHTML(node('collection').table,false)").includes('<th'));
assert.equal(run("applyCardTemplate(['purpose'],'mono-priorities')"), true);
assert.equal(run("node('purpose').style.headerStyle"), 'ink-tag');
assert.ok(run("node('purpose').blocks.some(b=>b.kind==='container'&&b.listType==='number'&&b.numberStyle==='sparkle-dashed'&&b.children.length===3)"));
const plannerLibIds = [
  'el-blush-dotted', 'el-dotted-check', 'el-sparkle-dashed', 'el-weekly-table',
  'el-hdr-notch-pill', 'el-hdr-band-tint', 'el-hdr-ink-tag',
  'el-badge-corner-circle', 'el-shape-offset-blush', 'el-icon-top-right-bow'
];
const allLibIds = run("ELEMENT_LIBRARY_SECTIONS.flatMap(s=>s.items.map(i=>i.id))");
for (const id of plannerLibIds) {
  assert.ok(allLibIds.includes(id), `Element Library missing planner component: ${id}`);
}
run("insertCardItem(node('codes'),{kind:'shape',value:'offset-blush'},-1,false);insertCardItem(node('codes'),{kind:'badge',mode:'plain',style:'corner-circle',pos:'top-left'},-1,false);insertCardItem(node('codes'),{kind:'header',value:'ink-tag'},-1,false);insertCardItem(node('codes'),{kind:'content',value:'sparkle-dashed'},-1,false);insertCardItem(node('codes'),{kind:'table',value:'schedule'},-1,false);true");
assert.equal(run("node('codes').style.shape"), 'offset-blush');
assert.equal(run("node('codes').style.badgeStyle"), 'corner-circle');
assert.equal(run("node('codes').style.headerStyle"), 'ink-tag');
assert.ok(run("node('codes').blocks.some(b=>b.listType==='number'&&b.numberStyle==='sparkle-dashed')"));
assert.ok(run("node('codes').table?.style==='schedule'&&node('codes').table.rows.length===7"));
console.log('Passed: 5 new planner templates (Offset Step, Blush Priorities, Must Do List, Weekly Overview, Sparkle Priorities), ribbon-bow icon, schedule table, and all 10 new Element Library items.');

run("nodes=structuredClone(seed);nodes.forEach(normalizeNode);settings={...DEFAULT_SETTINGS};true");
const batchShapes = [
  'washi-box', 'sparkle-cloud', 'scallop-box', 'double-frame', 'pin-banner', 'corner-bracket',
  'pastel-ribbon', 'bow-cloud', 'torn-clip', 'washi-curl', 'flower-stitch', 'wave-hearts', 'filmstrip', 'pastel-ticket',
  'doodle-offset', 'idea-bulb', 'dotted-pill', 'arc-info', 'organic-blob', 'scoop-card', 'orbit-circle'
];
for (const shp of batchShapes) {
  assert.equal(run(`cleanSettings({shape:'${shp}'}).shape`), shp, `cleanSettings rejected shape: ${shp}`);
  const svg = run(`cardShapeSVG('${shp}',300,140,{...DEFAULT_SETTINGS,shape:'${shp}',fill:'#ffffff',borderColor:'#262522',borderWidth:1.8,widgetColor:'#f8b6c4'},false)`);
  assert.ok(svg.includes('<svg') && svg.includes('node-shape-main'), `cardShapeSVG failed for ${shp}`);
}
const batchIcons = [
  'triple-alert', 'idea-bulb', 'team-chat', 'gears-search', 'bar-growth',
  'globe-grid', 'calendar-check', 'coin-stacks', 'team-group', 'flower-blossom'
];
for (const ic of batchIcons) {
  assert.ok(run(`CARD_ICONS.some(i=>i.id==='${ic}')`), `CARD_ICONS missing: ${ic}`);
  const svg = run(`cardIconSVG('${ic}','line')`);
  assert.ok(svg.includes('<svg'), `cardIconSVG failed for ${ic}`);
}
for (const hdr of ['doodle-tab', 'quote-marks', 'retro-band', 'brush-spark']) {
  assert.equal(run(`cleanSettings({headerStyle:'${hdr}'}).headerStyle`), hdr);
}
for (const bs of ['pill-cap', 'arc-medal']) {
  assert.equal(run(`cleanSettings({badgeStyle:'${bs}'}).badgeStyle`), bs);
}
assert.equal(run("cleanSettings({iconPos:'left-medallion'}).iconPos"), 'left-medallion');

const batchTemplates = [
  'washi-callout', 'sparkle-cloud-card', 'scallop-callout', 'double-callout', 'pin-banner-card', 'corner-bracket-card',
  'pastel-ribbon-card', 'bow-cloud-card', 'torn-clip-card', 'flower-stitch-card', 'wave-hearts-card', 'filmstrip-card',
  'doodle-priority', 'alert-callout', 'idea-bulb-card', 'dotted-pill-step', 'yellow-arc-info', 'organic-quote',
  'retro-scoop-card', 'orbit-circle-card'
];
for (const tplId of batchTemplates) {
  assert.ok(run(`CARD_TEMPLATES.some(t=>t.id==='${tplId}')`), `template missing: ${tplId}`);
}
// Sibling palette cycling on dotted-pill-step (3 colors)
assert.equal(run("applyCardTemplate(['brand','bodies','studio'],'dotted-pill-step')"), true);
assert.equal(run("node('brand').style.badgeStyle"), 'pill-cap');
assert.equal(run("node('brand').style.widgetColor"), '#ffc36e');
assert.equal(run("node('bodies').style.widgetColor"), '#94dfff');
assert.equal(run("node('studio').style.widgetColor"), '#c5b8f2');
assert.ok(run("renderCardWidgets(node('brand'),effectiveStyle(node('brand')),false).outerHTML").includes('card-badge-pill-cap'));

// Sibling icon cycling on yellow-arc-info + left-medallion + arc-medal
assert.equal(run("applyCardTemplate(['brand','bodies','studio'],'yellow-arc-info')"), true);
assert.equal(run("node('brand').style.icon"), 'team-chat');
assert.equal(run("node('bodies').style.icon"), 'gears-search');
assert.equal(run("node('studio').style.icon"), 'bar-growth');
assert.equal(run("node('brand').style.iconPos"), 'left-medallion');
assert.equal(run("node('brand').style.badgeStyle"), 'arc-medal');
const arcWidgets = run("renderCardWidgets(node('brand'),effectiveStyle(node('brand')),false)");
assert.ok(arcWidgets.outerHTML.includes('pos-left-medallion') && arcWidgets.outerHTML.includes('card-badge-arc-medal'));

// Organic Quote sibling color cycling + closing quote mark in footerHTML
assert.equal(run("applyCardTemplate(['collection','purpose'],'organic-quote')"), true);
assert.equal(run("node('collection').style.fill"), '#9c6b3b');
assert.equal(run("node('purpose').style.fill"), '#e08963');
assert.ok(run("renderCardWidgets(node('collection'),effectiveStyle(node('collection')),true).footerHTML").includes('card-quote-close-mark'));

// Verify all 38 new Element Library items exist and insert cleanly
const batchLibIds = [
  'el-hdr-doodle-tab', 'el-hdr-quote-marks', 'el-hdr-retro-band', 'el-hdr-brush-spark',
  'el-badge-pill-cap', 'el-badge-arc-medal',
  ...batchShapes.map(s => `el-shape-${s}`),
  'el-icon-triple-alert', 'el-icon-gold-medallion', 'el-icon-idea-bulb', 'el-icon-team-chat',
  'el-icon-gears-search', 'el-icon-bar-growth', 'el-icon-globe-grid', 'el-icon-calendar-check',
  'el-icon-coin-stacks', 'el-icon-team-group', 'el-icon-flower-blossom'
];
const updatedLibIds = run("ELEMENT_LIBRARY_SECTIONS.flatMap(s=>s.items.map(i=>i.id))");
for (const id of batchLibIds) {
  assert.ok(updatedLibIds.includes(id), `Element Library missing: ${id}`);
}
run("insertCardItem(node('codes'),{kind:'shape',value:'scoop-card'},-1,false);insertCardItem(node('codes'),{kind:'header',value:'retro-band'},-1,false);insertCardItem(node('codes'),{kind:'badge',mode:'num',style:'arc-medal',pos:'top-right'},-1,false);insertCardItem(node('codes'),{kind:'icon',value:'triple-alert',iconPos:'top-right',iconStyle:'line'},-1,false);true");
assert.equal(run("node('codes').style.shape"), 'scoop-card');
assert.equal(run("node('codes').style.headerStyle"), 'retro-band');
assert.equal(run("node('codes').style.badgeStyle"), 'arc-medal');
assert.equal(run("node('codes').style.icon"), 'triple-alert');
console.log('Passed: 20 new card templates, 21 SVG shapes, 10 icons, 4 headers, 2 badges, left-medallion icon pos, sibling palettes, and all 38 new Element Library items.');

// WCAG dark-fill detection & readable text contrast safeguard
assert.equal(run("isDarkHex('#9c6b3b')"), true);
assert.equal(run("isDarkHex('#e08963')"), true);
assert.equal(run("isDarkHex('#e06666')"), true);
assert.equal(run("isDarkHex('#111111')"), true);
assert.equal(run("isDarkHex('#fde2e4')"), false);
assert.equal(run("isDarkHex('#ffc36e')"), false);
assert.equal(run("isDarkHex('#ffd000')"), false);
assert.equal(run("isDarkHex('#ffffff')"), false);
run("node('brand').style = { shape: 'organic-blob', fill: '#9c6b3b', textColor: '#262522' }; true");
const darkCardHtml = run("cardMarkup(node('brand'), { x: 0, y: 0, width: 280, height: 170, branch: 0, depth: 1 }, new Set())");
assert.ok(darkCardHtml.includes('is-dark-fill') && darkCardHtml.includes('--card-text-color:#ffffff'), 'dark fill with dark textColor must auto-flip to readable white text');
console.log('Passed: WCAG dark-fill detection and automatic text contrast safeguard.');

// New 3-Image Batch: Navy Cutout Step, 6 Geometric Quote Cards, and 15 Pastel Stationery Planner Cards
const new10Shapes = [
  'geo-hex', 'geo-tri', 'geo-rect', 'geo-diamond-back', 'geo-speech', 'geo-diamond',
  'memo-dotgrid', 'memo-graph', 'clock-card', 'story-note'
];
for (const shp of new10Shapes) {
  assert.equal(run(`cleanSettings({shape:'${shp}'}).shape`), shp, `cleanSettings rejected shape: ${shp}`);
  const svg = run(`cardShapeSVG('${shp}',280,210,{...DEFAULT_SETTINGS,shape:'${shp}',fill:'#251842',borderColor:'#251842',borderWidth:1.5,widgetColor:'#f59e0b'},false)`);
  assert.ok(svg.includes('<svg') && svg.includes('node-shape-main'), `cardShapeSVG failed for ${shp}`);
}
assert.equal(run("cleanSettings({badgeStyle:'cutout-num'}).badgeStyle"), 'cutout-num');
assert.equal(run("cleanSettings({headerStyle:'memo-strip'}).headerStyle"), 'memo-strip');
assert.equal(run("cleanSettings({headerStyle:'dashed-center'}).headerStyle"), 'dashed-center');
assert.equal(run("cleanSettings({checkStyle:'pastel-ruled'}).checkStyle"), 'pastel-ruled');
assert.equal(run("normalizeTableObject({style:'ledger',rows:[['ITEM','PRICE'],['TOTAL','$10']]}).style"), 'ledger');

const new22Templates = [
  'navy-cutout-step',
  'geo-hex-quote', 'geo-tri-quote', 'geo-rect-quote', 'geo-layered-quote', 'geo-speech-quote', 'geo-diamond-quote',
  'pastel-memo-pad', 'monthly-habit-card', 'weekly-habit-card', 'top-3-goals', 'password-keeper',
  'pastel-checklist-card', 'slate-todo-card', 'money-tracker-card', 'meal-plan-card',
  'pastel-review-card', 'series-watch-card', 'this-week-card', 'clock-tracker-card', 'story-journal-card', 'time-tracker-card'
];
for (const tplId of new22Templates) {
  assert.ok(run(`CARD_TEMPLATES.some(t=>t.id==='${tplId}')`), `template missing: ${tplId}`);
}

// Verify Navy Cutout Step badge renders cutout SVG + title-accent tint + seedSubtitle
assert.equal(run("applyCardTemplate(['brand'],'navy-cutout-step')"), true);
assert.equal(run("node('brand').style.badgeStyle"), 'cutout-num');
assert.ok(run("renderCardWidgets(node('brand'),effectiveStyle(node('brand')),false).outerHTML").includes('card-badge-cutout-num'));

// Verify Pastel Memo Pad sibling cycling (dotgrid coral vs graph mint)
assert.equal(run("applyCardTemplate(['brand','bodies'],'pastel-memo-pad')"), true);
assert.equal(run("node('brand').style.shape"), 'memo-dotgrid');
assert.equal(run("node('brand').style.widgetColor"), '#f38d8c');
assert.equal(run("node('bodies').style.shape"), 'memo-graph');
assert.equal(run("node('bodies').style.widgetColor"), '#6ab499');

// Verify interactive stationery widgets serialize cleanly through normalizeNode & render HTML
assert.equal(run("applyCardTemplate(['studio'],'monthly-habit-card')"), true);
assert.ok(run("cardMarkup(node('studio'), { x: 0, y: 0, width: 310, height: 180, branch: 0, depth: 1 }, new Set())").includes('cw-monthly-30'));
assert.equal(run("applyCardTemplate(['collection'],'meal-plan-card')"), true);
assert.ok(run("cardMarkup(node('collection'), { x: 0, y: 0, width: 250, height: 220, branch: 0, depth: 1 }, new Set())").includes('cw-meal-plan'));
assert.equal(run("applyCardTemplate(['purpose'],'time-tracker-card')"), true);
assert.ok(run("cardMarkup(node('purpose'), { x: 0, y: 0, width: 304, height: 180, branch: 0, depth: 1 }, new Set())").includes('cw-time-clocks'));

// Verify Money Tracker ledger table renders total row class
assert.equal(run("applyCardTemplate(['codes'],'money-tracker-card')"), true);
const moneyHtml = run("cardMarkup(node('codes'), { x: 0, y: 0, width: 260, height: 210, branch: 0, depth: 1 }, new Set())");
assert.ok(moneyHtml.includes('is-ledger-table') && moneyHtml.includes('is-total-row'));

// Verify all 20 new Element Library items exist and insert cleanly
const new20LibIds = [
  'el-pastel-ruled-check', 'el-ledger-table', 'el-monthly-30', 'el-weekly-pills', 'el-meal-plan', 'el-star-rating', 'el-time-clocks',
  'el-hdr-memo-strip', 'el-hdr-dashed-center', 'el-badge-cutout-num',
  ...new10Shapes.map(s => `el-shape-${s}`)
];
const latestLibIds = run("ELEMENT_LIBRARY_SECTIONS.flatMap(s=>s.items.map(i=>i.id))");
for (const id of new20LibIds) {
  assert.ok(latestLibIds.includes(id), `Element Library missing: ${id}`);
}
run("insertCardItem(node('codes'),{kind:'custom-block',blockKind:'weekly-pills'},-1,false);insertCardItem(node('codes'),{kind:'custom-block',blockKind:'star-rating'},-1,false);insertCardItem(node('codes'),{kind:'shape',value:'geo-hex'},-1,false);true");
assert.equal(run("node('codes').style.shape"), 'geo-hex');
assert.ok(run("node('codes').blocks.some(b=>b.kind==='widget' && b.widgetType==='weekly-pills')"));
assert.ok(run("node('codes').blocks.some(b=>b.kind==='widget' && b.widgetType==='star-rating')"));
console.log('Passed: 22 new card templates, 10 SVG shapes, cutout-num badge, 2 headers, pastel-ruled checklist, ledger table, 5 interactive stationery trackers, and all 20 Element Library items.');

// Stationery Overhaul: series-spread shape + 5 dedicated interactive widgets + upgraded time-clocks + 6 new Element Library items
assert.equal(run("cleanSettings({shape:'series-spread'}).shape"), 'series-spread');
const spreadSvg = run("cardShapeSVG('series-spread',336,220,{...DEFAULT_SETTINGS,shape:'series-spread',fill:'#fceee9',borderColor:'#2b2b2b',borderWidth:0},false)");
assert.ok(spreadSvg.includes('<svg') && spreadSvg.includes('node-shape-main'), 'series-spread SVG failed');

const newStationeryWidgets = [
  ['password-keeper', 'cred-fields', 'cw-cred-fields'],
  ['pastel-review-card', 'review-sheet', 'cw-review-sheet'],
  ['series-watch-card', 'series-watch', 'cw-series-spread'],
  ['this-week-card', 'week-planner', 'cw-week-planner']
];
for (const [tplId, wType, cssCls] of newStationeryWidgets) {
  assert.equal(run(`applyCardTemplate(['brand'],'${tplId}')`), true, `failed applying ${tplId}`);
  assert.ok(run(`node('brand').blocks.some(b=>b.kind==='widget'&&b.widgetType==='${wType}')`), `${tplId} missing widgetType ${wType}`);
  const html = run("cardMarkup(node('brand'), { x: 0, y: 0, width: 320, height: 220, branch: 0, depth: 1 }, new Set())");
  assert.ok(html.includes(cssCls), `${tplId} markup missing ${cssCls}`);
}
assert.equal(run("applyCardTemplate(['purpose'],'time-tracker-card')"), true);
const timeHtml = run("cardMarkup(node('purpose'), { x: 0, y: 0, width: 330, height: 185, branch: 0, depth: 1 }, new Set())");
assert.ok(timeHtml.includes('cw-time-rail') && timeHtml.includes('cw-clock-dia-row'), 'time-clocks missing rotated rail or diamond pyramid');

const overhaulLibIds = [
  'el-cred-fields', 'el-review-sheet', 'el-series-watch', 'el-top-goals', 'el-week-planner', 'el-shape-series-spread'
];
for (const id of overhaulLibIds) {
  assert.ok(latestLibIds.includes(id), `Element Library missing stationery overhaul item: ${id}`);
}
run("insertCardItem(node('codes'),{kind:'custom-block',blockKind:'review-sheet'},-1,false);insertCardItem(node('codes'),{kind:'custom-block',blockKind:'top-goals'},-1,false);insertCardItem(node('codes'),{kind:'shape',value:'series-spread'},-1,false);true");
assert.equal(run("node('codes').style.shape"), 'series-spread');
assert.ok(run("node('codes').blocks.some(b=>b.kind==='widget' && b.widgetType==='review-sheet')"));
assert.ok(run("node('codes').blocks.some(b=>b.kind==='widget' && b.widgetType==='top-goals')"));
console.log('Passed: Stationery Overhaul (series-spread shape, interactive stationery widgets, rotated time-clocks rail, and 6 new Element Library items).');

// Interactive Image Placeholders (Series To Watch, Story Note, Filmstrip Banner)
assert.equal(run("sanitizeImageSrc('https://example.com/a.png')"), 'https://example.com/a.png');
assert.equal(run("sanitizeImageSrc('data:image/png;base64,AAAA')"), 'data:image/png;base64,AAAA');
assert.equal(run("sanitizeImageSrc('/assets/aistudio/test.png')"), '/assets/aistudio/test.png');
assert.equal(run("sanitizeImageSrc('javascript:alert(1)')"), '');

assert.equal(run("applyCardTemplate(['brand'],'series-watch-card')"), true);
const seriesEmptyHtml = run("cardMarkup(node('brand'), { x: 0, y: 0, width: 324, height: 210, branch: 0, depth: 1 }, new Set())");
assert.ok(seriesEmptyHtml.includes('cw-img-slot cw-series-poster') && seriesEmptyHtml.includes('data-blk-act="cw-img-pick"'), 'Series To Watch must render interactive image placeholder');
run("node('brand').blocks.find(b=>b.widgetType==='series-watch').posterSrc = 'data:image/png;base64,iVBORw0KGgo='; true");
const seriesFilledHtml = run("cardMarkup(node('brand'), { x: 0, y: 0, width: 324, height: 210, branch: 0, depth: 1 }, new Set())");
assert.ok(seriesFilledHtml.includes('cw-img-slot is-filled cw-series-poster') && seriesFilledHtml.includes('<img src="data:image/png;base64,iVBORw0KGgo="'), 'Series To Watch must render uploaded poster image');

assert.equal(run("applyCardTemplate(['studio'],'filmstrip-card')"), true);
assert.ok(run("node('studio').blocks.some(b=>b.kind==='image')"), 'Filmstrip Banner must include an interactive image placeholder block');

assert.ok(latestLibIds.includes('el-story-card'), 'Element Library missing el-story-card');
run("insertCardItem(node('codes'),{kind:'custom-block',blockKind:'story-card'},-1,false);true");
assert.ok(run("node('codes').blocks.some(b=>b.kind==='widget' && b.widgetType==='story-card')"));

// Composable Native Containers, Text Box Patterns, Layout Locking, and Rebuilt Templates
assert.equal(run("applyCardTemplate(['brand'],'top-3-goals')"), true);
const goalsOuter = run("node('brand').blocks.find(b=>b.id==='tpl_t3g')");
assert.equal(goalsOuter.kind, 'container');
assert.equal(goalsOuter.flow, 'horizontal');
assert.equal(goalsOuter.containerDividers, true);
assert.equal(goalsOuter.containerHeader, 'hidden');
assert.equal(goalsOuter.containerPad, 'none');
assert.equal(goalsOuter.blockBorder, 'ink');
assert.equal(goalsOuter.blockRadius, 'round');
assert.equal(goalsOuter.locked, true);
const goalsHtml = run("cardMarkup(node('brand'), { x: 0, y: 0, width: 332, height: 170, branch: 0, depth: 1 }, new Set())");
assert.ok(goalsHtml.includes('is-split-grid') && goalsHtml.includes('is-locked') && goalsHtml.includes('is-hdr-num-cell') && goalsHtml.includes('is-pat-dotgrid') && goalsHtml.includes('card-container-badge'), 'top-3-goals must render as native composable locked split-grid container with numbered headers and dot-grid textboxes');

// Locked container guards: prevent move/drop/delete while locked, allow once unlocked
assert.equal(run("isBlockLockedByContainer(node('brand'), 'tpl_t3g', true)"), true);
assert.equal(run("isBlockLockedByContainer(node('brand'), 'tpl_g_c1', true)"), true);
assert.equal(run("isBlockLockedByContainer(node('brand'), 'tpl_g_t1', true)"), true);
assert.equal(run("placeBlock(node('brand'), 'tpl_g_c1', 'head', 'above')"), false, 'Locked child must not be draggable out');
assert.equal(run("removeCardCustomBlock('brand', 'tpl_g_c1')"), false, 'Locked child must not be removable');
assert.equal(run("removeCardCustomBlock('brand', 'tpl_t3g')"), false, 'Locked container must not be removable');
run("node('brand').blocks.find(b=>b.id==='tpl_t3g').locked = false; normalizeNode(node('brand')); true");
assert.equal(run("isBlockLockedByContainer(node('brand'), 'tpl_g_c1', true)"), false);

// Story Note built out of 100% native image + header bar container + ruled textbox
assert.equal(run("applyCardTemplate(['bodies'],'story-journal-card')"), true);
const storyOuter = run("node('bodies').blocks.find(b=>b.id==='tpl_story_card')");
assert.equal(storyOuter.kind, 'container');
assert.equal(storyOuter.locked, true);
assert.ok(run("node('bodies').blocks.some(b=>b.id==='tpl_story_img' && b.kind==='image' && b.blockBorder==='ink')"));
assert.ok(run("node('bodies').blocks.some(b=>b.id==='tpl_story_txt' && b.blockPattern==='ruled')"));
const storyNativeHtml = run("cardMarkup(node('bodies'), { x: 0, y: 0, width: 224, height: 250, branch: 0, depth: 1 }, new Set())");
assert.ok(storyNativeHtml.includes('is-styled-frame') && storyNativeHtml.includes('is-hdr-bar') && storyNativeHtml.includes('is-pat-ruled'), 'Story Note must render native styled image frame, bar container, and ruled textbox');

// New Composable Element Library presets
const composableLibIds = ['el-split-grid-ctr', 'el-dotgrid-box', 'el-graph-box', 'el-ruled-box'];
for (const id of composableLibIds) {
  assert.ok(latestLibIds.includes(id), `Element Library missing composable item: ${id}`);
}
run("insertCardItem(node('studio'),{kind:'split-grid'},-1,false);insertCardItem(node('studio'),{kind:'custom-block',blockKind:'dotgrid-box'},-1,false);insertCardItem(node('studio'),{kind:'custom-block',blockKind:'graph-box'},-1,false);insertCardItem(node('studio'),{kind:'custom-block',blockKind:'ruled-box'},-1,false);true");
assert.ok(run("node('studio').blocks.some(b=>b.kind==='container' && b.containerDividers===true && b.children.length===3)"));
assert.ok(run("node('studio').blocks.some(b=>b.blockPattern==='dotgrid')"));
assert.ok(run("node('studio').blocks.some(b=>b.blockPattern==='graph')"));
assert.ok(run("node('studio').blocks.some(b=>b.blockPattern==='ruled')"));

// Zero inline overlay buttons inside container/textbox surfaces (all controls live in Card Toolbar dropdown)
assert.ok(!goalsHtml.includes('card-container-tools') && !goalsHtml.includes('card-container-hover-tab') && !goalsHtml.includes('tb-overflow') && !goalsHtml.includes('blk-style'), 'top-3-goals must not render inline overlay buttons inside container space');
assert.ok(!storyNativeHtml.includes('card-container-tools') && !storyNativeHtml.includes('card-container-hover-tab') && !storyNativeHtml.includes('card-media-actions'), 'Story Note must not render inline overlay buttons inside container or textbox space');

// Multi-column rows inside vertical container boxes (card-identical column creation, stacking, and dissolve)
run(`(() => {
  const n = node('codes');
  n.blocks = [
    { id: 'c_host', kind: 'container', title: 'Columns Box', flow: 'vertical', collapsed: false, children: ['tb_a', 'tb_b', 'tb_c'] },
    { id: 'tb_a', kind: 'textbox', text: 'Alpha', height: 48, overflow: 'grow' },
    { id: 'tb_b', kind: 'textbox', text: 'Beta', height: 48, overflow: 'grow' },
    { id: 'tb_c', kind: 'textbox', text: 'Gamma', height: 48, overflow: 'grow' }
  ];
  n.rows = [];
  n.blockOrder = ['head', 'c_host'];
  normalizeNode(n);
  return true;
})()`);
// Drag tb_b to the right of tb_a inside c_host -> creates 2-column row owned by c_host
assert.equal(run("placeBlock(node('codes'), 'tb_b', 'tb_a', 'right')"), true);
const hostAfter2 = run("node('codes').blocks.find(b => b.id === 'c_host')");
const rowAfter2 = run("node('codes').rows?.[0]");
assert.ok(rowAfter2 && rowAfter2.cols.length === 2, 'Side drop inside vertical container must create a 2-column row');
assert.deepEqual(rowAfter2.cols.map(c => c.keys), [['tb_a'], ['tb_b']]);
assert.deepEqual(hostAfter2.children, [rowAfter2.id, 'tb_c'], 'Container children must hold the new row ID in place of tb_a');
assert.equal(run("parentContainerOf(node('codes'), 'tb_a')?.id"), 'c_host', 'parentContainerOf must resolve through container-owned row');

// Render check: .card-row-group appears ONCE inside .card-container-body and NOT duplicated at top level
const ctrColsHtml = run("cardMarkup(node('codes'), { x: 0, y: 0, width: 320, height: 200, branch: 0, depth: 1 }, new Set())");
assert.equal((ctrColsHtml.match(/class="card-row-group"/g) || []).length, 1, 'Container-owned row must render exactly once');
assert.ok(ctrColsHtml.includes(`data-card-row="${rowAfter2.id}"`), 'Container-owned row markup must render with data-card-row');
assert.ok(!ctrColsHtml.includes('card-container-tools') && !ctrColsHtml.includes('card-media-actions'), 'Vertical container with columns must render cleanly without inline overlay buttons');

// Drag tb_c to the right of tb_b -> expands container row to 3 columns
assert.equal(run("placeBlock(node('codes'), 'tb_c', 'tb_b', 'right')"), true);
assert.equal(run("node('codes').rows[0].cols.length"), 3, 'Third side drop inside container must add a 3rd column');

// Drag tb_c below tb_a -> stacks vertically inside column 0 (row shrinks back to 2 columns)
assert.equal(run("placeBlock(node('codes'), 'tb_c', 'tb_a', 'below')"), true);
assert.deepEqual(run("node('codes').rows[0].cols.map(c => c.keys)"), [['tb_a', 'tb_c'], ['tb_b']]);

// Drag tb_b below the row edge -> dissolves 2-col row cleanly back into c_host.children (never leaks to top-level)
assert.equal(run(`placeBlock(node('codes'), 'tb_b', node('codes').rows[0].id, 'below')`), true);
assert.equal(run("Boolean(node('codes').rows && node('codes').rows.length)"), false, 'Dissolved container row must be removed from n.rows');
assert.deepEqual(run("node('codes').blocks.find(b => b.id === 'c_host').children"), ['tb_a', 'tb_c', 'tb_b'], 'Dissolved column blocks must unwrap back into parent container children');

// Locking container blocks column creation inside it
run("node('codes').blocks.find(b => b.id === 'c_host').locked = true; true");
assert.equal(run("placeBlock(node('codes'), 'tb_b', 'tb_a', 'right')"), false, 'Locked container must reject side-by-side column creation');

// Default empty container: no 'CONTAINER' header in top-left, centered icon + 'Drag blocks or elements here'
const freshCtr = run("createCustomBlockObj('container')");
assert.equal(freshCtr.title, '', 'New container must not default to title "Container"');
run(`(() => {
  const n = node('codes');
  n.blocks = [{ id: 'c_empty', kind: 'container', title: '', flow: 'vertical', collapsed: false, children: [] }];
  n.rows = [];
  n.blockOrder = ['head', 'c_empty'];
  normalizeNode(n);
  return true;
})()`);
const emptyCtrHtml = run("cardMarkup(node('codes'), { x: 0, y: 0, width: 260, height: 140, branch: 0, depth: 1 }, new Set())");
assert.ok(!emptyCtrHtml.includes('card-container-head') && !emptyCtrHtml.includes('>Container<'), 'Empty default container must not render a top-left Container header');
assert.ok(emptyCtrHtml.includes('card-container-empty') && emptyCtrHtml.includes('<svg') && emptyCtrHtml.includes('Drag blocks or elements here'), 'Empty container must render a centered icon and Drag blocks or elements here text');

// Component Creator presets & Personal Template Library (folders, Component vs Card templates, ID remapping)
const sgDraft = run("createComponentPresetDraft('split-grid')");
assert.ok(sgDraft.blocks.some(b => b.kind === 'container' && b.containerDividers && b.locked === true), 'Split Grid preset must build a locked split-grid container');
const storyDraft = run("createComponentPresetDraft('story-card')");
assert.ok(storyDraft.blocks.some(b => b.kind === 'image') && storyDraft.blocks.some(b => b.blockPattern === 'graph'), 'Story Card preset must include image frame and graph box');

// Folder creation, rename, item saving (component + card), moving, filtering, and safe folder deletion
const studyFolder = run("createUserLibraryFolder('Study Kits')");
assert.ok(studyFolder && studyFolder.name === 'Study Kits', 'createUserLibraryFolder must create a custom folder');
const savedComp = run(`saveUserLibraryTemplate({ name: '3-Col Planner', kind: 'component', folderId: '${studyFolder.id}', draft: createComponentPresetDraft('split-grid') })`);
const savedCard = run(`saveUserLibraryTemplate({ name: 'Watchlist Card', kind: 'card', folderId: '${studyFolder.id}', draft: createComponentPresetDraft('story-card') })`);
assert.equal(savedComp.kind, 'component');
assert.equal(savedCard.kind, 'card');
assert.equal(run(`getUserLibraryItems({ folderId: '${studyFolder.id}' }).length`), 2, 'Both templates must be filed in Study Kits folder');
assert.equal(run(`getUserLibraryItems({ kind: 'component', search: 'planner' }).length`), 1, 'Search + kind filter must match saved component');
assert.equal(run(`getUserLibraryItems({ kind: 'card', folderId: '${studyFolder.id}' }).length`), 1, 'Card filter must match saved card template');

// Rename folder & move item
assert.equal(run(`renameUserLibraryFolder('${studyFolder.id}', 'Academic Kits')`), true);
assert.equal(run(`getUserLibraryFolderName('${studyFolder.id}')`), 'Academic Kits');
assert.equal(run(`moveUserLibraryItem('${savedComp.id}', 'folder_planners')`), true);
assert.equal(run(`getUserLibraryItem('${savedComp.id}').folderId`), 'folder_planners');

// Delete custom folder -> remaining items migrate cleanly to General
assert.equal(run(`deleteUserLibraryFolder('${studyFolder.id}')`), true);
assert.equal(run(`getUserLibraryItem('${savedCard.id}').folderId`), 'folder_general', 'Deleting a folder must move its items to General instead of losing them');

// Instantiating a saved Component twice onto a card must remap all IDs with zero collisions
run(`(() => {
  const n = node('brand');
  n.blocks = [];
  n.rows = [];
  n.blockOrder = ['head'];
  insertCardItem(n, { kind: 'custom-component', templateId: '${savedComp.id}' }, -1, false);
  insertCardItem(n, { kind: 'custom-component', templateId: '${savedComp.id}' }, -1, false);
  return true;
})()`);
const brandBlocks = run("node('brand').blocks");
const brandIds = brandBlocks.map(b => b.id);
assert.equal(new Set(brandIds).size, brandIds.length, 'Inserting the same custom component twice must generate unique block IDs with zero collisions');
assert.equal(brandBlocks.filter(b => b.kind === 'container' && b.containerDividers).length, 2, 'Both inserted custom split-grid components must exist independently');

// Applying a saved Card Template to a card copies style, width, and remapped blocks cleanly
assert.equal(run(`applySavedCardTemplateToNode(node('bodies'), getUserLibraryItem('${savedCard.id}'))`), true);
assert.equal(run("node('bodies').style.fill"), '#fceee9', 'Saved card template fill must apply to target card');
assert.ok(run("node('bodies').blocks.some(b => b.kind === 'image')"), 'Saved card template blocks must apply to target card');
assert.ok(run("node('bodies').blocks.some(b => b.blockPattern === 'graph')"), 'Saved card template paper pattern must apply to target card');

// Relocated widget capabilities in Element Library & insertCardItem
const widgetLibIds = run("ELEMENT_LIBRARY_SECTIONS.flatMap(s => s.items.map(i => i.id))");
for (const reqId of ['el-progress-off', 'el-hdr-none', 'el-badge-plain', 'el-badge-pill', 'el-badge-step', 'el-badge-off', 'el-accent-auto', 'el-accent-title', 'el-accent-text']) {
  assert.ok(widgetLibIds.includes(reqId), `Element Library must include ${reqId}`);
}
run(`(() => {
  const n = node('codes');
  insertCardItem(n, { kind: 'widget-color', value: '#2fb286' }, -1, false);
  insertCardItem(n, { kind: 'text-tint', value: 'title-accent' }, -1, false);
  insertCardItem(n, { kind: 'icon', value: 'star', iconPos: 'left-medallion', iconStyle: 'solid' }, -1, false);
  insertCardItem(n, { kind: 'badge', mode: 'plain', style: 'corner', pos: 'top-left' }, -1, false);
  return true;
})()`);
assert.equal(run("node('codes').style.widgetColor"), '#2fb286');
assert.equal(run("node('codes').style.textTint"), 'title-accent');
assert.equal(run("node('codes').style.icon"), 'star');
assert.equal(run("node('codes').style.iconPos"), 'left-medallion');
assert.equal(run("node('codes').style.iconStyle"), 'solid');
assert.equal(run("node('codes').style.badgeMode"), 'plain');
run(`(() => {
  const n = node('codes');
  insertCardItem(n, { kind: 'text-tint', value: 'auto' }, -1, false);
  insertCardItem(n, { kind: 'widget-color', value: '' }, -1, false);
  insertCardItem(n, { kind: 'header', value: 'none' }, -1, false);
  insertCardItem(n, { kind: 'progress', value: 'none' }, -1, false);
  insertCardItem(n, { kind: 'badge', mode: 'none', style: 'corner', pos: 'auto' }, -1, false);
  return true;
})()`);
assert.equal(run("node('codes').style.textTint"), 'auto');
assert.equal(run("node('codes').style.widgetColor"), '');
assert.equal(run("node('codes').style.headerStyle"), 'none');
assert.equal(run("node('codes').style.progressMode"), 'none');
assert.equal(run("node('codes').style.badgeMode"), 'none');

console.log('Passed: Composable Native Containers, Clean Toolbar Dropdown Surfaces, Empty Container State, Container-Internal Multi-Column Rows, Component Creator & Personal Template Library.');

// Font sanitization & map-wide font override cleanup tests
const sanitizedQuoted = run(`sanitizeInlineHTML('<span style="font-family: &quot;Courier Prime&quot;, ui-monospace, monospace; color: #dc2626;">Brand</span>')`);
assert.ok(sanitizedQuoted.includes('font-family:&quot;Courier Prime&quot;, ui-monospace, monospace'), 'sanitizeInlineHTML must preserve quoted multi-word font-family names');
assert.ok(sanitizedQuoted.includes('color:#dc2626'), 'sanitizeInlineHTML must preserve companion inline styles alongside quoted fonts');

const strippedQuoted = run(`stripInlineFontFamilyHTML('<span style="font-family: &quot;Courier Prime&quot;, monospace; color: #dc2626;">Hi</span> <span style="font-family: Lobster, cursive;">There</span>')`);
assert.equal(strippedQuoted, '<span style="color:#dc2626">Hi</span> There', 'stripInlineFontFamilyHTML must remove font-family while keeping other styles and unwrapping bare spans');

run(`(() => {
  selectedIds = ['root'];
  node('brand').titleHtml = '<span style="font-family: &quot;Courier Prime&quot;, monospace;">Brand</span>';
  node('purpose').noteHtmlLines = ['<span style="font-family: Lobster, cursive; color: #2563eb;">Note line</span>'];
  node('codes').style = { ...(node('codes').style || {}), font: 'playfair' };
  applyStyleChange({ font: 'caveat' }, { forceScope: 'map' });
  return true;
})()`);
assert.equal(run("settings.font"), 'caveat', 'Map font setting must update to caveat');
assert.equal(run("nodes.every(n => effectiveStyle(n).font === 'caveat')"), true, 'Every node in map must resolve to caveat after map-wide font change');
assert.equal(run("'titleHtml' in node('brand')"), false, 'Map-wide font change must clear inline font-family override on non-selected child title');
assert.equal(run("node('purpose').noteHtmlLines[0]"), '<span style="color:#2563eb">Note line</span>', 'Map-wide font change must clear inline font-family while preserving text color on child notes');

console.log('Passed: Multi-word inline font sanitization, inline font stripping, and map-wide font application.');

// Container resize persistence, markup handles, and nodeSize height estimation
run(`(() => {
  const n = node('codes');
  n.blocks = [
    { id: 'c_sz', kind: 'container', title: 'Resizable', flow: 'vertical', collapsed: false, width: 210, height: 185, children: ['tb_sz1'] },
    { id: 'tb_sz1', kind: 'textbox', text: 'Inside', height: 48, overflow: 'grow' }
  ];
  n.rows = [];
  n.blockOrder = ['head', 'c_sz'];
  normalizeNode(n);
  return true;
})()`);
assert.equal(run("node('codes').blocks.find(b => b.id === 'c_sz').width"), 210, 'normalizeNode must preserve container custom width');
assert.equal(run("node('codes').blocks.find(b => b.id === 'c_sz').height"), 185, 'normalizeNode must preserve container custom height');
const szHtml = run("cardMarkup(node('codes'), { x: 0, y: 0, width: 280, height: 260, branch: 0, depth: 1 }, new Set())");
assert.ok(szHtml.includes('has-custom-h') && szHtml.includes('--ctr-h:185px'), 'Container with custom height must render has-custom-h and --ctr-h');
assert.ok(szHtml.includes('has-custom-w') && szHtml.includes('--ctr-w:210px'), 'Container with custom width must render has-custom-w and --ctr-w');
assert.ok(szHtml.includes('data-ctr-resize="s"') && szHtml.includes('data-ctr-resize="e"') && szHtml.includes('data-ctr-resize="se"'), 'Expanded regular container must render s, e, and se resize handles');
const tallEst = run("delete measuredHeights['codes']; nodeSize(node('codes')).height");
run("delete node('codes').blocks.find(b => b.id === 'c_sz').height; delete measuredHeights['codes']; true");
const autoEst = run("nodeSize(node('codes')).height");
assert.ok(tallEst > autoEst + 60, 'nodeSize must account for custom container height');

// Deleting selected containers (with nested children & rows), list containers, and locked container protection
run(`(() => {
  const n = node('codes');
  n.blocks = [
    { id: 'c_del', kind: 'container', title: 'Delete Me', flow: 'vertical', collapsed: false, children: ['r_del', 'c_sub'] },
    { id: 'tb_d1', kind: 'textbox', text: 'Col 1', height: 48, overflow: 'grow' },
    { id: 'tb_d2', kind: 'textbox', text: 'Col 2', height: 48, overflow: 'grow' },
    { id: 'c_sub', kind: 'container', title: 'Nested', flow: 'vertical', collapsed: false, children: ['tb_d3'] },
    { id: 'tb_d3', kind: 'textbox', text: 'Deep', height: 48, overflow: 'grow' },
    { id: 'c_lock', kind: 'container', title: 'Locked', flow: 'vertical', collapsed: false, locked: true, children: ['tb_lk'] },
    { id: 'tb_lk', kind: 'textbox', text: 'Safe', height: 48, overflow: 'grow' },
    { id: 'lst_del', kind: 'container', listType: 'bullet', flow: 'vertical', collapsed: false, children: ['li_1', 'li_2'] },
    { id: 'li_1', kind: 'textbox', paragraph: true, lineType: 'bullet', text: 'One', height: 48, overflow: 'grow' },
    { id: 'li_2', kind: 'textbox', paragraph: true, lineType: 'bullet', text: 'Two', height: 48, overflow: 'grow' }
  ];
  n.rows = [{ id: 'r_del', cols: [{ weight: 1, keys: ['tb_d1'] }, { weight: 1, keys: ['tb_d2'] }] }];
  n.blockOrder = ['head', 'c_del', 'c_lock', 'lst_del'];
  normalizeNode(n);
  return true;
})()`);
assert.equal(run("deleteCardStructuralBlocks('codes', ['c_lock'])"), false, 'deleteCardStructuralBlocks must refuse locked container');
assert.ok(run("node('codes').blocks.some(b => b.id === 'c_lock')"), 'Locked container must remain intact');
assert.equal(run("deleteCardStructuralBlocks('codes', ['c_del'])"), true, 'deleteCardStructuralBlocks must delete unlocked container');
assert.equal(run("node('codes').blocks.some(b => ['c_del','tb_d1','tb_d2','c_sub','tb_d3'].includes(b.id))"), false, 'Deleting a container must remove it along with all nested descendants and column items');
assert.equal(run("Boolean(node('codes').rows && node('codes').rows.length)"), false, 'Deleting a container must remove its owned rows');
assert.equal(run("deleteCardStructuralBlocks('codes', ['lst_del'])"), true, 'deleteCardStructuralBlocks must delete list container');
assert.equal(run("node('codes').blocks.some(b => ['lst_del','li_1','li_2'].includes(b.id) || isListGroup(b))"), false, 'Deleting a list container must delete its list items without resurrecting the list');

// Copy & paste structural objects / containers across cards and inside containers
run(`(() => {
  const n = node('codes');
  n.blocks = [
    { id: 'c_src', kind: 'container', title: 'Source', flow: 'vertical', collapsed: false, width: 200, height: 120, children: ['tb_s1', 'tb_s2'] },
    { id: 'tb_s1', kind: 'textbox', text: 'First', height: 48, overflow: 'grow' },
    { id: 'tb_s2', kind: 'textbox', text: 'Second', height: 48, overflow: 'grow' },
    { id: 'c_dst', kind: 'container', title: 'Dest', flow: 'vertical', collapsed: false, children: [] }
  ];
  n.rows = [];
  n.blockOrder = ['head', 'c_src', 'c_dst'];
  normalizeNode(n);
  return true;
})()`);
const pastedBlockIds = run(`(() => {
  const bundle = captureBlockBundle(node('codes'), ['c_src']);
  const pasted = pasteBlockBundleToNode(node('codes'), bundle, { afterKey: 'c_src' });
  return pasted;
})()`);
assert.equal(pastedBlockIds.length, 1, 'Pasting a copied container must return one new root container ID');
assert.notEqual(pastedBlockIds[0], 'c_src', 'Pasted container must get a fresh unique ID');
const pastedCtr = run(`node('codes').blocks.find(b => b.id === '${pastedBlockIds[0]}')`);
assert.equal(pastedCtr.title, 'Source', 'Pasted container must preserve title');
assert.equal(pastedCtr.width, 200, 'Pasted container must preserve custom width');
assert.equal(pastedCtr.height, 120, 'Pasted container must preserve custom height');
assert.equal(pastedCtr.children.length, 2, 'Pasted container must deep-clone all children');
assert.ok(!pastedCtr.children.includes('tb_s1') && !pastedCtr.children.includes('tb_s2'), 'Pasted container children must have remapped unique IDs');

const pastedIntoCtr = run(`(() => {
  const bundle = captureBlockBundle(node('codes'), ['tb_s1']);
  return pasteBlockBundleToNode(node('codes'), bundle, { containerId: 'c_dst' });
})()`);
assert.equal(pastedIntoCtr.length, 1);
assert.ok(run(`node('codes').blocks.find(b => b.id === 'c_dst').children.includes('${pastedIntoCtr[0]}')`), 'Pasting into a selected container must append the cloned block into its children');

// Copy & paste selected card subtrees
const beforeCount = run("nodes.length");
const pastedCardIds = run(`(() => {
  const bundle = captureNodeBundle(['brand']);
  return pasteNodeBundle(bundle, 'brand');
})()`);
assert.equal(pastedCardIds.length, 1, 'Pasting a copied card must create one new root card');
assert.notEqual(pastedCardIds[0], 'brand', 'Pasted card must get a fresh ID');
assert.equal(run(`node('${pastedCardIds[0]}').parent`), run("node('brand').parent"), 'Pasting alongside copied source card must create a sibling under the same parent');
assert.ok(run("nodes.length") > beforeCount, 'Pasting a card subtree must append cloned nodes');

const pastedChildIds = run(`(() => {
  const bundle = captureNodeBundle(['brand']);
  return pasteNodeBundle(bundle, 'studio');
})()`);
assert.equal(run(`node('${pastedChildIds[0]}').parent`), 'studio', 'Pasting onto a different selected card must attach the pasted card as its child');

console.log('Passed: Container resize, container/list deletion, and copy/paste of objects and cards.');

// Sequence template cards: color & icon always follow sequence position on copy/paste, reorder, delete, and legacy nodes
run(`(() => {
  nodes = structuredClone(seed);
  nodes.forEach(normalizeNode);
  settings = { ...DEFAULT_SETTINGS };
  return applyCardTemplate(['brand', 'bodies', 'studio'], 'overhang-banner');
})()`);
const seqInit = run(`['brand', 'bodies', 'studio'].map(id => {
  const st = effectiveStyle(node(id));
  return { id, templateId: node(id).style.templateId, widgetColor: st.widgetColor, icon: st.icon };
})`);
assert.equal(seqInit[0].templateId, 'overhang-banner', 'Applying sequence template must stamp templateId');
assert.equal(seqInit[0].widgetColor, run('OVERHANG_BANNER_PALETTE[0].widgetColor'), 'First sequence card must use palette index 0');
assert.equal(seqInit[1].widgetColor, run('OVERHANG_BANNER_PALETTE[1].widgetColor'), 'Second sequence card must use palette index 1');
assert.equal(seqInit[2].widgetColor, run('OVERHANG_BANNER_PALETTE[2].widgetColor'), 'Third sequence card must use palette index 2');
assert.equal(seqInit[1].icon, run('OVERHANG_BANNER_PALETTE[1].icon'), 'Second sequence card must use palette index 1 icon');

// Copy & paste card #2 (even with a manual color override on source) must NOT duplicate its color; pasted card takes position #3 and pushes old #3 to #4
const seqPastedId = run(`(() => {
  node('bodies').style.widgetColor = '#123456';
  node('bodies').style.manualSequenceKeys = ['widgetColor'];
  const bundle = captureNodeBundle(['bodies']);
  const created = pasteNodeBundle(bundle, 'bodies');
  return created[0];
})()`);
const seqAfterPaste = run(`children(rootNode().id).filter(n => sequenceTemplateForNode(n)?.id === 'overhang-banner').map(n => ({
  id: n.id,
  widgetColor: effectiveStyle(n).widgetColor,
  icon: effectiveStyle(n).icon,
  hasManual: Array.isArray(n.style.manualSequenceKeys) && n.style.manualSequenceKeys.length > 0
}))`);
assert.equal(seqAfterPaste.length, 4, 'Pasting a sequence card alongside its source must yield 4 sequence siblings');
assert.equal(seqAfterPaste[2].id, seqPastedId, 'Pasted sequence card must appear immediately after source card');
assert.equal(seqAfterPaste[2].hasManual, false, 'Pasted sequence card must clear manual color overrides and follow the sequence');
assert.equal(seqAfterPaste[2].widgetColor, run('OVERHANG_BANNER_PALETTE[2].widgetColor'), 'Pasted sequence card must get palette color for position 3 (not duplicated source color)');
assert.equal(seqAfterPaste[2].icon, run('OVERHANG_BANNER_PALETTE[2].icon'), 'Pasted sequence card must get palette icon for position 3');
assert.equal(seqAfterPaste[3].id, 'studio', 'Previously 3rd sequence card must shift to position 4');
assert.equal(seqAfterPaste[3].widgetColor, run('OVERHANG_BANNER_PALETTE[3].widgetColor'), 'Shifted 4th sequence card must automatically update to palette index 3');
assert.equal(seqAfterPaste[3].icon, run('OVERHANG_BANNER_PALETTE[3].icon'), 'Shifted 4th sequence card must automatically update to palette index 3 icon');

// Swapping/reordering sequence cards must immediately re-color cards to their new positions
const seqAfterReorder = run(`(() => {
  delete node('bodies').style.manualSequenceKeys;
  syncSequenceSiblingStyles();
  const next = applyNodeDrop(structuredClone(nodes), 'studio', 'brand', 'before');
  nodes = next;
  return children(rootNode().id).filter(n => sequenceTemplateForNode(n)?.id === 'overhang-banner').map(n => ({
    id: n.id,
    widgetColor: effectiveStyle(n).widgetColor,
    icon: effectiveStyle(n).icon
  }));
})()`);
assert.equal(seqAfterReorder[0].id, 'studio', 'Moved card must now be first in sequence');
assert.equal(seqAfterReorder[0].widgetColor, run('OVERHANG_BANNER_PALETTE[0].widgetColor'), 'Card moved to first position must take palette index 0 color');
assert.equal(seqAfterReorder[0].icon, run('OVERHANG_BANNER_PALETTE[0].icon'), 'Card moved to first position must take palette index 0 icon');
assert.equal(seqAfterReorder[1].id, 'brand', 'Previous first card must now be second');
assert.equal(seqAfterReorder[1].widgetColor, run('OVERHANG_BANNER_PALETTE[1].widgetColor'), 'Previous first card shifted to second must take palette index 1 color');

// Legacy sequence cards (no templateId saved) still resolve palette color by sequence position
const legacyColors = run(`(() => {
  for (const n of children(rootNode().id)) {
    if (n.style && n.style.templateId === 'overhang-banner') {
      delete n.style.templateId;
      n.style.widgetColor = '#d63355';
    }
  }
  return children(rootNode().id).filter(n => sequenceTemplateForNode(n)?.id === 'overhang-banner').map(n => effectiveStyle(n).widgetColor);
})()`);
assert.deepEqual(
  legacyColors,
  run('[0, 1, 2, 3].map(i => OVERHANG_BANNER_PALETTE[i].widgetColor)'),
  'Legacy sequence cards without templateId must still dynamically resolve colors from their sequence position'
);

console.log('Passed: Sequence template cards derive color and icon from sequence position on copy/paste, reorder, and legacy load.');

// =========================================================================
// Step 1 Modular Card Styling, Attachments, Elements & Templates Foundation
// =========================================================================

// 1. Broken ID fixes, calendar-check accent inheritance, and applyVisualTheme propagation
const brokenIdAudit = run(`(() => {
  const tplFonts = ['editorial-yellow', 'midnight-gold', 'split-kpi'].map(id => CARD_TEMPLATES.find(t => t.id === id)?.style?.font);
  const hudRingShape = CARD_TEMPLATES.find(t => t.id === 'hud-ring')?.style?.shape;
  const mgTheme = VISUAL_THEMES.find(t => t.id === 'midnight-gold');
  const dpStarter = STARTER_TEMPLATES.find(t => t.id === 'design-principles');
  const nbTheme = VISUAL_THEMES.find(t => t.id === 'neo-brutalist');
  const skTheme = VISUAL_THEMES.find(t => t.id === 'sketchbook-pop');
  const cbTheme = VISUAL_THEMES.find(t => t.id === 'chalkboard-studio');
  const cdTheme = VISUAL_THEMES.find(t => t.id === 'cloud-dreamscape');
  const bcStarter = STARTER_TEMPLATES.find(t => t.id === 'brainstorm-clouds');
  const calIcon = CARD_ICONS.find(i => i.id === 'calendar-check');
  return {
    tplFonts,
    hudRingShape,
    mgShape: mgTheme?.settings?.shape,
    dpShape: dpStarter?.settings?.shape,
    nbShape: nbTheme?.settings?.shape,
    nbLeafShape: nbTheme?.branchPalette?.[0]?.leafShape,
    skShape: skTheme?.settings?.shape,
    skEdgeCut: skTheme?.settings?.edgeCut,
    skLeafEdgeCut: skTheme?.branchPalette?.[0]?.leafEdgeCut,
    cbShape: cbTheme?.settings?.shape,
    cbEdgeCut: cbTheme?.settings?.edgeCut,
    cdShadow: cdTheme?.settings?.shadow,
    bcShadow: bcStarter?.settings?.shadow,
    calHasHardcodedYellow: String(calIcon?.rawSvg || calIcon?.path || '').toLowerCase().includes('#ffd000')
  };
})()`);
assert.deepEqual(brokenIdAudit.tplFonts, ['space-grotesk', 'space-grotesk', 'space-grotesk'], 'Fixed font: space -> space-grotesk in 3 templates');
assert.equal(brokenIdAudit.hudRingShape, 'notched', 'Fixed hud-ring chamfer -> notched');
assert.equal(brokenIdAudit.mgShape, 'notched', 'Fixed midnight-gold theme chamfer -> notched');
assert.equal(brokenIdAudit.dpShape, 'notched', 'Fixed design-principles starter chamfer -> notched');
assert.equal(brokenIdAudit.nbShape, 'sharp', 'Fixed neo-brutalist box -> sharp');
assert.equal(brokenIdAudit.nbLeafShape, 'sharp', 'Fixed neo-brutalist branchPalette leafShape box -> sharp');
assert.equal(brokenIdAudit.skShape, 'rounded', 'Fixed sketchbook-pop sketch -> rounded');
assert.equal(brokenIdAudit.skEdgeCut, 'hand-drawn', 'Fixed sketchbook-pop edgeCut -> hand-drawn');
assert.equal(brokenIdAudit.skLeafEdgeCut, 'hand-drawn', 'Fixed sketchbook-pop branchPalette leafEdgeCut -> hand-drawn');
assert.equal(brokenIdAudit.cbShape, 'rounded', 'Fixed chalkboard-studio sketch -> rounded');
assert.equal(brokenIdAudit.cbEdgeCut, 'hand-drawn', 'Fixed chalkboard-studio edgeCut -> hand-drawn');
assert.equal(brokenIdAudit.cdShadow, 'dual', 'Fixed cloud-dreamscape double -> dual');
assert.equal(brokenIdAudit.bcShadow, 'dual', 'Fixed brainstorm-clouds double -> dual');
assert.equal(brokenIdAudit.calHasHardcodedYellow, false, 'calendar-check icon must inherit accent color instead of hardcoding #ffd000');

// applyVisualTheme propagates edgeCut/leafEdgeCut, paper/leafPaper, borderStyle/leafBorderStyle
const themePropResult = run(`(() => {
  nodes = structuredClone(seed);
  nodes.forEach(normalizeNode);
  settings = { ...DEFAULT_SETTINGS };
  applyVisualTheme('sketchbook-pop');
  const root = rootNode();
  const branch = children(root.id)[0];
  const leaf = children(branch.id)[0];
  return {
    settingsEdgeCut: settings.edgeCut,
    branchEdgeCut: effectiveStyle(branch).edgeCut,
    leafEdgeCut: effectiveStyle(leaf).edgeCut,
    leafShape: effectiveStyle(leaf).shape
  };
})()`);
assert.equal(themePropResult.settingsEdgeCut, 'hand-drawn', 'applyVisualTheme must set settings.edgeCut');
assert.equal(themePropResult.branchEdgeCut, 'hand-drawn', 'Branch card must inherit hand-drawn edgeCut from sketchbook-pop');
assert.equal(themePropResult.leafEdgeCut, 'hand-drawn', 'Leaf card must get hand-drawn leafEdgeCut from branchPalette');
assert.equal(themePropResult.leafShape, 'rounded', 'Leaf card shape must be rounded under sketchbook-pop');

// 2. Shared Picker Catalogs & Template Category Tags
const catalogAudit = run(`(() => {
  const flat = list => list.map(i => i.id);
  const shapes = flat(PICKER_SHAPES);
  const effects = flat(PICKER_EFFECTS);
  const icons = flat(PICKER_ICONS);
  const validCats = new Set(['planners', 'lists', 'steps', 'notes', 'quotes', 'audio']);
  const untagged = CARD_TEMPLATES.filter(t => !validCats.has(t.category)).map(t => t.id);
  return {
    shapeCount: shapes.length,
    effectCount: effects.length,
    effectExcludedOk: ['tape', 'stitch', 'hud', 'sparkle', 'quote'].every(id => !effects.includes(id) && VALID_SHADOWS.includes(id)),
    paperCount: PICKER_PAPERS.length,
    borderCount: PICKER_BORDERS.length,
    edgeCutCount: PICKER_EDGE_CUTS.length,
    titleHlCount: PICKER_TITLE_HIGHLIGHTS.length,
    dividerCount: PICKER_DIVIDERS.length,
    headerBandCount: PICKER_HEADER_BANDS.length,
    badgeCount: PICKER_BADGES.length,
    mountCount: PICKER_MOUNTS.length,
    stickerCount: PICKER_STICKERS.length,
    iconCount: icons.length,
    iconExcludedOk: ['ribbon-bow', 'triple-alert', 'flower-blossom'].every(id => !icons.includes(id) && PICKER_STICKERS.some(s => s.id === id)),
    legacyShapesIntact: ['ticket', 'scoop-card', 'arc-info', 'chevron-bracket', 'geo-speech', 'pastel-ribbon', 'wave-hearts', 'pin-banner', 'washi-curl'].every(id => VALID_SHAPES.includes(id)),
    newPureShapesRegistered: ['circle', 'triangle', 'diamond', 'heart', 'scoop', 'half-round', 'chevron', 'speech-sharp', 'ribbon-folded', 'wave-banner', 'zigzag-banner', 'ticket-clean', 'folded-note'].every(id => VALID_SHAPES.includes(id) && SVG_SHAPES.has(id)),
    newEffectsRegistered: ['dotted-offset', 'loose-contour', 'circuit-trace', 'backing-plate', 'orbit-rings'].every(id => VALID_SHADOWS.includes(id) && SVG_EFFECTS.has(id)),
    templateTotal: CARD_TEMPLATES.length,
    untagged
  };
})()`);
assert.equal(catalogAudit.shapeCount, 31, 'PICKER_SHAPES must contain 31 pure silhouettes');
assert.equal(catalogAudit.effectCount, 16, 'PICKER_EFFECTS must contain 16 effects');
assert.equal(catalogAudit.effectExcludedOk, true, 'Legacy tape/stitch/hud/sparkle/quote excluded from PICKER_EFFECTS but kept in VALID_SHADOWS');
assert.equal(catalogAudit.paperCount, 7, 'PICKER_PAPERS must have 7 items');
assert.equal(catalogAudit.borderCount, 7, 'PICKER_BORDERS must have 7 items');
assert.equal(catalogAudit.edgeCutCount, 6, 'PICKER_EDGE_CUTS must have 6 items');
assert.equal(catalogAudit.titleHlCount, 6, 'PICKER_TITLE_HIGHLIGHTS must have 6 items');
assert.equal(catalogAudit.dividerCount, 7, 'PICKER_DIVIDERS must have 7 items');
assert.equal(catalogAudit.headerBandCount, 6, 'PICKER_HEADER_BANDS must have 6 items (none + 5 bands)');
assert.equal(catalogAudit.badgeCount, 11, 'PICKER_BADGES must have 11 styles');
assert.equal(catalogAudit.mountCount, 10, 'PICKER_MOUNTS must have 10 items');
assert.equal(catalogAudit.stickerCount, 10, 'PICKER_STICKERS must have 10 items');
assert.equal(catalogAudit.iconCount, 38, 'PICKER_ICONS must have 37 monochrome icons + none');
assert.equal(catalogAudit.iconExcludedOk, true, 'ribbon-bow, triple-alert, flower-blossom moved to PICKER_STICKERS and excluded from PICKER_ICONS');
assert.equal(catalogAudit.legacyShapesIntact, true, 'All legacy shape IDs must remain intact');
assert.equal(catalogAudit.newPureShapesRegistered, true, 'All 13 new pure shapes must be registered in VALID_SHAPES and SVG_SHAPES');
assert.equal(catalogAudit.newEffectsRegistered, true, 'All 5 new effects must be registered in VALID_SHADOWS and SVG_EFFECTS');
assert.deepEqual(catalogAudit.untagged, [], 'Every entry in CARD_TEMPLATES must have a valid category tag');

// 3. Extended style fields in cleanSettings & effectiveStyle (including leaf* fallbacks)
const extStyleAudit = run(`(() => {
  const cleaned = cleanSettings({
    edgeCut: 'wavy',
    leafEdgeCut: 'torn',
    paper: 'dotgrid',
    leafPaper: 'margin-ruled',
    paperColor: '#aabbcc',
    borderStyle: 'stitched',
    leafBorderStyle: 'brackets',
    headerBand: 'memo-strip',
    headerPos: 'left',
    titleHighlight: 'flanking-lines',
    listRowStyle: 'color-bars',
    numberStyle: 'circle'
  });
  settings = cleaned;
  nodes = structuredClone(seed);
  nodes.forEach(normalizeNode);
  const branch = children(rootNode().id)[0];
  const leaf = children(branch.id)[0];
  return {
    cleaned,
    branchSt: effectiveStyle(branch),
    leafSt: effectiveStyle(leaf)
  };
})()`);
assert.equal(extStyleAudit.cleaned.leafEdgeCut, 'torn', 'cleanSettings must preserve leafEdgeCut');
assert.equal(extStyleAudit.cleaned.leafPaper, 'margin-ruled', 'cleanSettings must preserve leafPaper');
assert.equal(extStyleAudit.cleaned.leafBorderStyle, 'brackets', 'cleanSettings must preserve leafBorderStyle');
assert.equal(extStyleAudit.branchSt.edgeCut, 'wavy', 'Branch inherits edgeCut');
assert.equal(extStyleAudit.leafSt.edgeCut, 'torn', 'Leaf resolves leafEdgeCut');
assert.equal(extStyleAudit.branchSt.paper, 'dotgrid', 'Branch inherits paper');
assert.equal(extStyleAudit.leafSt.paper, 'margin-ruled', 'Leaf resolves leafPaper');
assert.equal(extStyleAudit.branchSt.borderStyle, 'stitched', 'Branch inherits borderStyle');
assert.equal(extStyleAudit.leafSt.borderStyle, 'brackets', 'Leaf resolves leafBorderStyle');
assert.equal(extStyleAudit.branchSt.headerBand, 'memo-strip', 'headerBand resolves');
assert.equal(extStyleAudit.branchSt.titleHighlight, 'flanking-lines', 'titleHighlight resolves');
assert.equal(extStyleAudit.branchSt.listRowStyle, 'color-bars', 'listRowStyle resolves');
assert.equal(extStyleAudit.branchSt.numberStyle, 'circle', 'numberStyle circle resolves');

// 4. SVG Card Renderers (13 new pure shapes, 5 new effects, papers, borders, edge cuts, spiral spine, frame mounts, quote-corners)
const svgAudit = run(`(() => {
  settings = { ...DEFAULT_SETTINGS };
  const baseSt = { ...DEFAULT_SETTINGS, fill: '#ffffff', borderColor: '#18181b', borderWidth: 1.5, borderStyle: 'solid' };
  const pureShapesOk = ['circle', 'triangle', 'diamond', 'heart', 'scoop', 'half-round', 'chevron', 'speech-sharp', 'ribbon-folded', 'wave-banner', 'zigzag-banner', 'ticket-clean', 'folded-note']
    .every(s => usesSvgCard({ ...baseSt, shape: s }) && cardShapeSVG(s, 220, 120, { ...baseSt, shape: s }, false).includes('<svg'));
  const effectsOk = ['dotted-offset', 'loose-contour', 'circuit-trace', 'backing-plate', 'orbit-rings']
    .every(e => usesSvgCard({ ...baseSt, shadow: e }) && cardShapeSVG('rounded', 220, 120, { ...baseSt, shadow: e }, false).includes('<svg'));
  const papersOk = ['dotgrid', 'graph', 'ruled', 'margin-ruled', 'halftone', 'split-spread']
    .every(p => usesSvgCard({ ...baseSt, paper: p }) && cardShapeSVG('rounded', 220, 120, { ...baseSt, paper: p }, false).includes('<clipPath'));
  const bordersOk = ['inner-border', 'stitched', 'brackets']
    .every(b => usesSvgCard({ ...baseSt, borderStyle: b }) && cardShapeSVG('rounded', 220, 120, { ...baseSt, borderStyle: b }, false).includes('<svg'));
  const edgeCutsOk = ['hand-drawn', 'wavy', 'scalloped', 'stamp', 'torn']
    .every(ec => usesSvgCard({ ...baseSt, edgeCut: ec }) && cardShapeSVG('rounded', 220, 120, { ...baseSt, edgeCut: ec }, false).includes('<path'));
  const spiralWavySvg = cardShapeSVG('rounded', 220, 120, { ...baseSt, edgeCut: 'wavy' }, false, [{ id: 'a1', category: 'mount', type: 'spiral-binding', anchor: 'frame' }]);
  const quoteCornersSvg = cardShapeSVG('rounded', 220, 120, { ...baseSt, titleHighlight: 'quote-corners' }, false);
  const browserSvg = cardShapeSVG('rounded', 220, 120, baseSt, false, [{ id: 'a2', category: 'mount', type: 'browser-frame', anchor: 'frame' }]);
  const filmstripSvg = cardShapeSVG('rounded', 220, 120, baseSt, false, [{ id: 'a3', category: 'mount', type: 'filmstrip-frame', anchor: 'frame' }]);
  const usesSvgForFrameMount = usesSvgCard(baseSt, { attachments: [{ id: 'a2', category: 'mount', type: 'browser-frame', anchor: 'frame' }] });
  return {
    pureShapesOk,
    effectsOk,
    papersOk,
    bordersOk,
    edgeCutsOk,
    spiralWavyHasRings: spiralWavySvg.includes('<circle') && spiralWavySvg.includes('<path'),
    quoteCornersHasQuotes: quoteCornersSvg.includes('<mask') && quoteCornersSvg.includes('M0 4.6C0 2'),
    browserHasDots: (browserSvg.match(/<circle/g) || []).length >= 3,
    filmstripHasSprockets: (filmstripSvg.match(/<rect/g) || []).length >= 6,
    usesSvgForFrameMount
  };
})()`);
assert.equal(svgAudit.pureShapesOk, true, 'All 13 new pure shapes render via cardShapeSVG');
assert.equal(svgAudit.effectsOk, true, 'All 5 new effects render via cardShapeSVG');
assert.equal(svgAudit.papersOk, true, 'All 6 card-level papers render clipped patterns via cardShapeSVG');
assert.equal(svgAudit.bordersOk, true, 'inner-border, stitched, and brackets render via cardShapeSVG');
assert.equal(svgAudit.edgeCutsOk, true, 'All 5 non-smooth edge cuts render via cardShapeSVG');
assert.equal(svgAudit.spiralWavyHasRings, true, 'spiral-binding + wavy edgeCut renders spiral rings with straight left spine');
assert.equal(svgAudit.quoteCornersHasQuotes, true, 'quote-corners titleHighlight renders corner quote marks in SVG');
assert.equal(svgAudit.browserHasDots, true, 'browser-frame mount renders window chrome dots');
assert.equal(svgAudit.filmstripHasSprockets, true, 'filmstrip-frame mount renders sprocket holes');
assert.equal(svgAudit.usesSvgForFrameMount, true, 'usesSvgCard returns true when node has frame mount attachment');

// 5. Multi-Attachments CRUD, Auto-Numbering, Placement Toggle, Frame Guardrails & Zero Double-Rendering
const attAudit = run(`(() => {
  nodes = structuredClone(seed);
  nodes.forEach(normalizeNode);
  settings = { ...DEFAULT_SETTINGS };
  const branch = children(rootNode().id)[0];
  const branch2 = children(rootNode().id)[1];

  // Legacy fields present before upsert
  branch.style = { shape: 'cloud', edgeCut: 'wavy', badgeMode: 'num', badgeStyle: 'pill', icon: 'star', shadow: 'tape', headerStyle: 'pill-cap' };
  branch.capLabel = 'OLD';

  // Upsert badge + mount + sticker + icon
  const bAtt = upsertNodeAttachment(branch.id, { category: 'badge', type: 'pill', anchor: 'top-left', auto: true, autoFormat: 'leading-zero' }, { silent: true, skipHistory: true });
  const mAtt = upsertNodeAttachment(branch.id, { category: 'mount', type: 'top-tape', anchor: 'top-center' }, { silent: true, skipHistory: true });
  const sAtt = upsertNodeAttachment(branch.id, { category: 'sticker', type: 'sparkles', anchor: 'top-right' }, { silent: true, skipHistory: true });
  const iAtt = upsertNodeAttachment(branch.id, { category: 'icon', type: 'rocket', anchor: 'left', iconStyle: 'medallion' }, { silent: true, skipHistory: true });

  // Zero double-rendering check via cardMarkup
  layout();
  const html = cardMarkup(branch, positions[branch.id], new Set());
  const legacyBadgeRendered = html.includes('card-badge-pill') || html.includes('card-hdr-pill-cap');
  const legacyIconRendered = html.includes('card-icon-emblem');
  const modAttsRendered = html.includes('card-att-badge') && html.includes('card-att-mount') && html.includes('card-att-sticker') && html.includes('card-att-icon');

  // Auto-numbering card sibling scope
  const num1 = resolveAutoNumber(branch, bAtt, { scope: 'card' });
  const num2 = resolveAutoNumber(branch2, { auto: true, autoFormat: 'alpha' }, { scope: 'card' });
  const num3 = resolveAutoNumber(branch2, { auto: true, autoFormat: 'prefix', prefix: 'PHASE' }, { scope: 'card' });
  const manualNum = resolveAutoNumber(branch, { auto: false, text: 'VIP' }, { scope: 'card' });

  // Toggle badge edge -> inline -> edge
  const inlineBlk = toggleAttachmentPlacement(branch.id, bAtt.id, { silent: true, skipHistory: true });
  const isNowInline = Boolean(inlineBlk && inlineBlk.kind === 'attachment' && inlineBlk.attachment.anchor === 'inline' && !branch.attachments.some(a => a.id === bAtt.id));
  const restoredAtt = toggleAttachmentPlacement(branch.id, inlineBlk.id, { silent: true, skipHistory: true });
  const isRestoredEdge = Boolean(restoredAtt && restoredAtt.anchor === 'top-left' && branch.attachments.some(a => a.id === restoredAtt.id));

  // Frame mount compatibility guardrail (adding browser-frame on cloud + wavy normalizes shape->rounded, edgeCut->smooth)
  const frameAtt = upsertNodeAttachment(branch.id, { category: 'mount', type: 'browser-frame' }, { silent: true, skipHistory: true });
  const shapeAfterFrame = effectiveStyle(branch).shape;
  const edgeAfterFrame = effectiveStyle(branch).edgeCut;
  const frameRejectsInline = toggleAttachmentPlacement(branch.id, frameAtt.id, { silent: true, skipHistory: true });

  // Changing shape to cloud auto-detaches browser-frame
  selected = new Set([branch.id]);
  applyStyleChange({ shape: 'cloud' }, { forceScope: 'card' });
  const frameDetachedOnCloud = !branch.attachments.some(a => a.type === 'browser-frame');

  // Adding browser-frame again with hand-drawn edgeCut preserves hand-drawn
  branch.style.shape = 'rounded';
  branch.style.edgeCut = 'hand-drawn';
  upsertNodeAttachment(branch.id, { category: 'mount', type: 'browser-frame' }, { silent: true, skipHistory: true });
  const handDrawnPreserved = effectiveStyle(branch).edgeCut === 'hand-drawn';

  // Removing badge/icon/mount clears legacy ghost fields cleanly
  branch.style.badgeMode = 'num';
  branch.capLabel = 'GHOST';
  branch.style.headerStyle = 'pill-cap';
  removeNodeAttachment(branch.id, restoredAtt.id, { silent: true, skipHistory: true });
  const ghostCleared = branch.style.badgeMode === 'none' && !branch.capLabel && branch.style.headerStyle === 'none';

  return {
    legacyBadgeRendered,
    legacyIconRendered,
    modAttsRendered,
    num1,
    num2,
    num3,
    manualNum,
    isNowInline,
    isRestoredEdge,
    shapeAfterFrame,
    edgeAfterFrame,
    frameRejectsInline,
    frameDetachedOnCloud,
    handDrawnPreserved,
    ghostCleared
  };
})()`);
assert.equal(attAudit.legacyBadgeRendered, false, 'Zero double-rendering: legacy badge and tab header must be suppressed when modular badge is attached');
assert.equal(attAudit.legacyIconRendered, false, 'Zero double-rendering: legacy icon must be suppressed when modular icon is attached');
assert.equal(attAudit.modAttsRendered, true, 'All 4 modular attachment categories must render in cardMarkup');
assert.equal(attAudit.num1, '01', 'First sibling leading-zero badge resolves to 01');
assert.equal(attAudit.num2, 'B', 'Second sibling alpha badge resolves to B');
assert.equal(attAudit.num3, 'PHASE 02', 'Second sibling prefix badge resolves to PHASE 02');
assert.equal(attAudit.manualNum, 'VIP', 'Manual badge text overrides auto-numbering');
assert.equal(attAudit.isNowInline, true, 'toggleAttachmentPlacement moves edge attachment into inline block');
assert.equal(attAudit.isRestoredEdge, true, 'toggleAttachmentPlacement restores inline block back to saved edge anchor');
assert.equal(attAudit.shapeAfterFrame, 'rounded', 'Adding browser-frame on cloud normalizes shape to rounded');
assert.equal(attAudit.edgeAfterFrame, 'smooth', 'Adding browser-frame on wavy normalizes edgeCut to smooth');
assert.equal(attAudit.frameRejectsInline, null, 'Frame mounts cannot be toggled inline');
assert.equal(attAudit.frameDetachedOnCloud, true, 'Switching to incompatible shape auto-detaches browser-frame');
assert.equal(attAudit.handDrawnPreserved, true, 'hand-drawn edgeCut is preserved when adding frame mount');
assert.equal(attAudit.ghostCleared, true, 'Removing badge attachment clears legacy badgeMode, capLabel, and tab headerStyle');

// 6. New Blocks (divider, attachment, numlist), 3 New Widgets, all 7 blockPatterns, split-grid auto-numbering & cloning
const blocksAudit = run(`(() => {
  nodes = structuredClone(seed);
  nodes.forEach(normalizeNode);
  settings = { ...DEFAULT_SETTINGS };
  const target = children(rootNode().id)[0];

  // Insert divider, numlist, inline attachment, and 3 new widgets
  insertCardItem(target, { kind: 'divider', dividerStyle: 'diamond', dividerColor: '#3b82f6' });
  insertCardItem(target, { kind: 'custom-block', blockKind: 'numlist' });
  insertCardItem(target, { kind: 'attachment', inline: true, attachment: { category: 'badge', type: 'circle', auto: true, autoFormat: 'plain' } });
  const wDia = createCustomBlockObj('diamond-rating');
  const wWater = createCustomBlockObj('water-cups');
  const wClock = createCustomBlockObj('clock-face');
  const tbPat = createCustomBlockObj('textbox');
  tbPat.blockPattern = 'margin-ruled';
  target.blocks.push(wDia, wWater, wClock, tbPat);
  normalizeNode(target);

  layout();
  const html = cardMarkup(target, positions[target.id], new Set());

  // Split-grid preset enables containerBadgeAuto while keeping locked + containerDividers
  const splitDraft = createComponentPresetDraft('split-grid');
  const splitCols = splitDraft.blocks.filter(b => b.kind === 'container' && b.containerHeader === 'num-cell');
  const splitRoot = splitDraft.blocks.find(b => b.kind === 'container' && b.containerDividers === true);

  // Inline column auto-numbering resolves 1, 2, 3
  const splitNums = splitCols.map(c => resolveAutoNumber(splitDraft, { auto: true, autoFormat: 'plain' }, { scope: 'inline', containerId: c.id }));

  // Snapshot & clone preserves attachments[], divider, and inline attachment with fresh IDs
  upsertNodeAttachment(target.id, { category: 'sticker', type: 'star-seal', anchor: 'top-right' }, { silent: true, skipHistory: true });
  const snap = extractDraftSnapshot(target);
  const cloned = cloneBlocksAndRowsWithFreshIds(snap.blocks, snap.rows, snap.blockOrder);
  const target2 = children(rootNode().id)[1];
  const origAttId = target.attachments[0].id;
  applySavedCardTemplateToNode(target2, { data: snap });
  const clonedAttId = target2.attachments?.[0]?.id;

  // fillCardTemplate resets attachments cleanly
  const tpl = CARD_TEMPLATES[0];
  fillCardTemplate(target, tpl, 0);
  const attsClearedOnTemplate = !target.attachments || target.attachments.length === 0;

  return {
    hasDividerHtml: html.includes('card-divider-block is-div-diamond'),
    hasNumListHtml: html.includes('card-number-list'),
    hasInlineAttHtml: html.includes('card-inline-att') && html.includes('is-badge-circle'),
    hasDiaHtml: html.includes('cw-diamond-rating'),
    hasWaterHtml: html.includes('cw-water-cups'),
    hasClockHtml: html.includes('cw-clock-face'),
    hasPatHtml: html.includes('is-pat-margin-ruled'),
    splitColsAuto: splitCols.length === 3 && splitCols.every(c => c.containerBadgeAuto === true),
    splitRootLocked: Boolean(splitRoot && splitRoot.locked === true && splitRoot.containerDividers === true),
    splitNums,
    clonedHasFreshAttId: Boolean(clonedAttId && clonedAttId !== origAttId),
    clonedHasDivider: cloned.blocks.some(b => b.kind === 'divider' && b.dividerStyle === 'diamond'),
    clonedHasInlineAtt: cloned.blocks.some(b => b.kind === 'attachment'),
    attsClearedOnTemplate
  };
})()`);
assert.equal(blocksAudit.hasDividerHtml, true, 'Divider block renders with chosen style');
assert.equal(blocksAudit.hasNumListHtml, true, 'Plain numlist block renders as card-number-list');
assert.equal(blocksAudit.hasInlineAttHtml, true, 'Inline attachment block renders inside card-inline-att');
assert.equal(blocksAudit.hasDiaHtml, true, 'diamond-rating widget renders');
assert.equal(blocksAudit.hasWaterHtml, true, 'water-cups widget renders');
assert.equal(blocksAudit.hasClockHtml, true, 'clock-face widget renders');
assert.equal(blocksAudit.hasPatHtml, true, 'margin-ruled blockPattern preserved and rendered');
assert.equal(blocksAudit.splitColsAuto, true, 'split-grid columns enable containerBadgeAuto: true');
assert.equal(blocksAudit.splitRootLocked, true, 'split-grid root keeps locked: true and containerDividers: true');
assert.deepEqual(blocksAudit.splitNums, ['1', '2', '3'], 'split-grid auto-numbered columns resolve to 1, 2, 3');
assert.equal(blocksAudit.clonedHasFreshAttId, true, 'cloneBlocksAndRowsWithFreshIds clones attachments[] with fresh IDs');
assert.equal(blocksAudit.clonedHasDivider, true, 'cloneBlocksAndRowsWithFreshIds preserves divider blocks');
assert.equal(blocksAudit.clonedHasInlineAtt, true, 'cloneBlocksAndRowsWithFreshIds preserves inline attachment blocks');
assert.equal(blocksAudit.attsClearedOnTemplate, true, 'fillCardTemplate resets attachments cleanly');

console.log('Passed: Step 1 Foundation (5 broken ID fixes, shared picker catalogs, extended styles, SVG renderers, multi-attachments, guardrails, inline dividers/widgets, and cloning).');

// ---------- Step 2: Pure Shape Insertion, New Spec Kinds, HeaderBand Snap & Orthogonal numberBadge ----------
const step2Audit = run(`(() => {
  nodes = structuredClone(seed);
  nodes.forEach(normalizeNode);
  settings = { ...DEFAULT_SETTINGS };
  const n = children(rootNode().id)[0];
  // 1. Pure shape insertion must ONLY change style.shape (no fill/border/shadow/header/align side-effects)
  n.style = { fill: '#fef9c3', borderColor: '#2563eb', borderWidth: 2, shadow: 'soft', align: 'center' };
  insertCardItem(n, { kind: 'shape', value: 'heart' }, -1, false);
  const pureShapeOnly =
    n.style.shape === 'heart' &&
    n.style.fill === '#fef9c3' &&
    n.style.borderColor === '#2563eb' &&
    n.style.borderWidth === 2 &&
    n.style.shadow === 'soft' &&
    n.style.align === 'center' &&
    !n.style.headerStyle &&
    !n.style.headerBand;

  // 2. New insertCardItem spec kinds
  insertCardItem(n, { kind: 'edge-cut', value: 'stamp' }, -1, false);
  insertCardItem(n, { kind: 'border-style', value: 'stitched' }, -1, false);
  insertCardItem(n, { kind: 'paper', value: 'graph' }, -1, false);
  insertCardItem(n, { kind: 'effect', value: 'orbit-rings' }, -1, false);
  insertCardItem(n, { kind: 'title-highlight', value: 'flanking-lines' }, -1, false);
  insertCardItem(n, { kind: 'header-band', value: 'edge-bar', pos: 'left' }, -1, false);
  insertCardItem(n, { kind: 'list-row-style', value: 'color-bars' }, -1, false);
  insertCardItem(n, { kind: 'divider', value: 'wavy' }, -1, false);
  insertCardItem(n, { kind: 'row', cols: 3 }, -1, false);
  insertCardItem(n, { kind: 'custom-block', blockKind: 'numlist' }, -1, false);
  insertCardItem(n, { kind: 'custom-block', blockKind: 'textbox' }, -1, false);
  const tb = n.blocks.find(b => b.kind === 'textbox');
  insertCardItem(n, { kind: 'paper', value: 'dotgrid', targetBlockId: tb.id }, -1, false);

  // Attachment insertion: edge, inline block, and inlineTitle
  insertCardItem(n, { kind: 'attachment', category: 'sticker', type: 'star-seal', anchor: 'top-right' }, -1, false);
  insertCardItem(n, { kind: 'attachment', category: 'badge', type: 'pill', label: 'NEW', inline: true }, -1, false);
  insertCardItem(n, { kind: 'attachment', category: 'badge', type: 'circle', label: '7', inlineTitle: true }, -1, false);

  // 3. applyHeaderSnap works on headerBand: 'edge-bar' and 'color-banner'
  const snapKindEdge = resolveHeaderSnapKind(effectiveStyle(n));
  applyHeaderSnap(n.id, 'bottom');
  const edgeSnapApplied = n.style.headerPos === 'bottom';
  insertCardItem(n, { kind: 'header-band', value: 'color-banner', headerPos: 'top' }, -1, false);
  const snapKindBanner = resolveHeaderSnapKind(effectiveStyle(n));
  applyHeaderSnap(n.id, 'bottom');
  const bannerMovedHeadLast = n.style.headerPos === 'bottom' && n.blockOrder[n.blockOrder.length - 1] === 'head';
  insertCardItem(n, { kind: 'header-band', value: 'none' }, -1, false);
  const headerBandCleared = n.style.headerBand === 'none';

  // 4. Orthogonal numberBadge combines with numberStyle while keeping Step 1 numberStyle: 'circle'/'sparkle'
  const comboCircle = renderNumberMarkerHTML(1, 'leading-zero', '#2563eb', 'circle');
  const comboSparkle = renderNumberMarkerHTML(2, 'upper-alpha', '#2563eb', 'sparkle');
  const legacyCircle = renderNumberMarkerHTML(1, 'circle', '#2563eb');
  const legacySparkle = renderNumberMarkerHTML(2, 'sparkle', '#2563eb');

  // 5. Transparent and Glass card fills normalize cleanly
  n.style.fill = 'glass';
  normalizeNode(n);
  const glassKept = n.style.fill === 'glass';
  n.style.fill = 'transparent';
  normalizeNode(n);
  const transparentKept = n.style.fill === 'transparent';

  return {
    pureShapeOnly,
    edgeCutOk: n.style.edgeCut === 'stamp',
    borderStyleOk: n.style.borderStyle === 'stitched',
    cardPaperOk: n.style.paper === 'graph',
    innerPaperOk: tb.blockPattern === 'dotgrid',
    effectOk: n.style.shadow === 'orbit-rings',
    titleHlOk: n.style.titleHighlight === 'flanking-lines',
    listRowOk: n.style.listRowStyle === 'color-bars',
    dividerAdded: n.blocks.some(b => b.kind === 'divider' && b.dividerStyle === 'wavy'),
    row3Added: Array.isArray(n.rows) && n.rows.some(r => r.cols && r.cols.length === 3),
    numlistAdded: n.blocks.some(b => b.kind === 'container' && b.listType === 'number'),
    edgeAttAdded: Array.isArray(n.attachments) && n.attachments.some(a => a.category === 'sticker' && a.type === 'star-seal' && a.anchor === 'top-right'),
    inlineAttBlockAdded: n.blocks.some(b => b.kind === 'attachment' && b.attachment?.type === 'pill'),
    inlineTitleAttAdded: Array.isArray(n.attachments) && n.attachments.some(a => a.category === 'badge' && a.type === 'circle' && a.anchor === 'inline'),
    snapKindEdge,
    edgeSnapApplied,
    snapKindBanner,
    bannerMovedHeadLast,
    headerBandCleared,
    comboCircleOk: comboCircle.includes('is-num-circle') && comboCircle.includes('01'),
    comboSparkleOk: comboSparkle.includes('is-num-sparkle') && comboSparkle.includes('B'),
    legacyCircleOk: legacyCircle.includes('is-num-circle'),
    legacySparkleOk: legacySparkle.includes('is-num-sparkle'),
    glassKept,
    transparentKept
  };
})()`);

assert.equal(step2Audit.pureShapeOnly, true, 'Shape insertion must only modify style.shape with zero style side-effects');
assert.equal(step2Audit.edgeCutOk, true, 'edge-cut insertCardItem sets style.edgeCut');
assert.equal(step2Audit.borderStyleOk, true, 'border-style insertCardItem sets style.borderStyle');
assert.equal(step2Audit.cardPaperOk, true, 'paper insertCardItem sets card style.paper');
assert.equal(step2Audit.innerPaperOk, true, 'paper insertCardItem with targetBlockId sets inner blockPattern');
assert.equal(step2Audit.effectOk, true, 'effect insertCardItem sets style.shadow');
assert.equal(step2Audit.titleHlOk, true, 'title-highlight insertCardItem sets style.titleHighlight');
assert.equal(step2Audit.listRowOk, true, 'list-row-style insertCardItem sets style.listRowStyle');
assert.equal(step2Audit.dividerAdded, true, 'divider insertCardItem inserts divider block');
assert.equal(step2Audit.row3Added, true, 'row cols:3 insertCardItem inserts 3-column row');
assert.equal(step2Audit.numlistAdded, true, 'numlist custom-block insertCardItem inserts numlist block');
assert.equal(step2Audit.edgeAttAdded, true, 'attachment insertCardItem adds edge attachment');
assert.equal(step2Audit.inlineAttBlockAdded, true, 'attachment inline:true inserts inline attachment block');
assert.equal(step2Audit.inlineTitleAttAdded, true, 'attachment inlineTitle:true inserts anchor:inline title attachment');
assert.equal(step2Audit.snapKindEdge, 'bar', 'resolveHeaderSnapKind resolves edge-bar to bar');
assert.equal(step2Audit.edgeSnapApplied, true, 'applyHeaderSnap updates headerPos on edge-bar');
assert.equal(step2Audit.snapKindBanner, 'banner', 'resolveHeaderSnap resolves color-banner to banner');
assert.equal(step2Audit.bannerMovedHeadLast, true, 'applyHeaderSnap moves head to bottom on color-banner');
assert.equal(step2Audit.headerBandCleared, true, 'header-band none clears style.headerBand');
assert.equal(step2Audit.comboCircleOk, true, 'orthogonal numberBadge circle combines with leading-zero');
assert.equal(step2Audit.comboSparkleOk, true, 'orthogonal numberBadge sparkle combines with upper-alpha');
assert.equal(step2Audit.legacyCircleOk, true, 'Step 1 numberStyle circle remains supported');
assert.equal(step2Audit.legacySparkleOk, true, 'Step 1 numberStyle sparkle remains supported');
assert.equal(step2Audit.glassKept, true, 'glass card fill is preserved by normalizeNode');
assert.equal(step2Audit.transparentKept, true, 'transparent card fill is preserved by normalizeNode');

console.log('Passed: Step 2 Model & Renderer Contracts (pure shape, all new spec kinds, headerBand snap, orthogonal numberBadge, transparent/glass fills).');

// ---------- Step 3: Scrollable Page Workspace Mode ('page') ----------
const pageAudit = run(`(() => {
  const blank = makeBlankPageMap('Essay');
  const starter = makeStarterPageMap('Monograph');

  // Activate starter page workspace in memory
  selectedIds = new Set();
  selectedId = null;
  workspaceMode = 'page';
  settings = { ...starter.settings };
  nodes = starter.nodes.map(n => normalizeNode({ ...n }));
  layout();

  const root = getPageRoot();
  const rootPos = positions[root.id];
  const bands = rootPos?.gridMeta?.bands || [];
  const rootHtml = canvasContainerMarkup(root, rootPos, new Set());

  // Nested container children release back to PAGE_ROOT_ID when container is deleted
  const nestedCtr = nodes.find(n => n.parent === PAGE_ROOT_ID && isCanvasContainer(n));
  const nestedChildBefore = nodes.find(n => n.parent === nestedCtr.id);
  deleteNode(nestedCtr.id);
  const nestedChildParentAfterDelete = node(nestedChildBefore.id)?.parent;

  // page_root cannot be deleted or ungrouped
  const countBeforeProtectedDelete = nodes.length;
  deleteNode(PAGE_ROOT_ID);
  const rootSurvivedDelete = Boolean(getPageRoot()) && nodes.length === countBeforeProtectedDelete;
  const ungroupBlocked = ungroupContainer(PAGE_ROOT_ID) === false && Boolean(getPageRoot());

  // Authoring defaults in page mode add full-width cards/containers inside page_root
  const addedCard = addFreeformCard(0, 0, { edit: false, ensureVisible: false });
  const addedCtr = addFreeformContainer('column', 0, 0, { ensureVisible: false });

  // Double-click column add keeps full-width cards unchanged
  const cardAddedIntoCol = addCardToContainer(PAGE_ROOT_ID, { relX: 40, relY: 220, title: 'Col note' });
  const fullCardKeptFull = nodes.find(n => n.gridSpan === 'full')?.gridCol === undefined;

  return {
    blankMode: blank.mode,
    blankValid: valid(blank.nodes, 'page'),
    blankRootOk: blank.nodes.length >= 7 && isPageRoot(blank.nodes[0]) && blank.nodes[0].container.columns === 2 && isPageTextBlock(blank.nodes[1]) && blank.nodes[1].pageBlockRole === 'title' && blank.nodes.slice(2).every(n => isPageTextBlock(n) && n.parent === PAGE_ROOT_ID),
    starterMode: starter.mode,
    starterValid: valid(starter.nodes, 'page'),
    rootCentered: Boolean(rootPos && rootPos.x === 0 && rootPos.y === 0 && rootPos.width >= 920),
    hasFullBand: bands.some(b => b.kind === 'full' && Number.isFinite(b.oy)),
    hasColsBand: bands.some(b => b.kind === 'cols' && Number.isFinite(b.topY) && Number.isFinite(b.bottomY)),
    dividerCount: (rootHtml.match(/page-choreo-divider/g) || []).length,
    nestedReleasedToPageRoot: nestedChildParentAfterDelete === PAGE_ROOT_ID,
    rootSurvivedDelete,
    ungroupBlocked,
    addedCardParentOk: addedCard?.parent === PAGE_ROOT_ID && addedCard?.gridSpan === 'full',
    addedCtrParentOk: addedCtr?.parent === PAGE_ROOT_ID && addedCtr?.gridSpan === 'full' && isCanvasContainer(addedCtr),
    cardAddedIntoColOk: Boolean(cardAddedIntoCol && cardAddedIntoCol.parent === PAGE_ROOT_ID && Number.isInteger(cardAddedIntoCol.gridCol)),
    fullCardKeptFull
  };
})()`);

assert.equal(pageAudit.blankMode, 'page', 'makeBlankPageMap sets mode page');
assert.equal(pageAudit.blankValid, true, 'makeBlankPageMap produces valid page workspace');
assert.equal(pageAudit.blankRootOk, true, 'blank page starts with 2-column page_root seeded with title + ready Notion writing lines');
assert.equal(pageAudit.starterMode, 'page', 'makeStarterPageMap sets mode page');
assert.equal(pageAudit.starterValid, true, 'makeStarterPageMap produces valid page workspace');
assert.equal(pageAudit.rootCentered, true, 'page_root centers horizontally around X=0');
assert.equal(pageAudit.hasFullBand, true, 'Starter Page layout produces full-width Bento bands');
assert.equal(pageAudit.hasColsBand, true, 'Starter Page layout produces multi-column Bento bands');
assert.ok(pageAudit.dividerCount >= 3, 'page_root renders architectural choreography dividers between bands');
assert.equal(pageAudit.nestedReleasedToPageRoot, true, 'deleting a nested container releases children back to page_root');
assert.equal(pageAudit.rootSurvivedDelete, true, 'deleteNode protects page_root');
assert.equal(pageAudit.ungroupBlocked, true, 'ungroupContainer blocks ungrouping page_root');
assert.equal(pageAudit.addedCardParentOk, true, 'addFreeformCard in page mode defaults to page_root + full span');
assert.equal(pageAudit.addedCtrParentOk, true, 'addFreeformContainer in page mode defaults to page_root + full span');
assert.equal(pageAudit.cardAddedIntoColOk, true, 'addCardToContainer places card into targeted column inside page_root');
assert.equal(pageAudit.fullCardKeptFull, true, 'addCardToContainer preserves full-span cards without assigning stale gridCol');

console.log('Passed: Step 3 Scrollable Page Workspace Mode (maps, Bento bands, choreography dividers, authoring defaults, and page_root protection).');

// Standalone Canvas & Page Media (Photos and Videos placed straight onto page/canvas)
const sampleSvgUrl = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="#111"/></svg>').toString('base64');
const mediaAudit = run(`(() => {
  const starter = makeStarterPageMap('Media Test Page');
  selectedIds = new Set();
  selectedId = null;
  workspaceMode = 'page';
  settings = { ...starter.settings };
  nodes = starter.nodes.map(n => normalizeNode({ ...n }));
  layout();

  const photo = addFreeformMedia({
    mediaType: 'image',
    src: '${sampleSvgUrl}',
    aspect: '16:9',
    caption: 'Hero Figure'
  }, 0, 0, { ensureVisible: false });

  const vid = addFreeformMedia({
    mediaType: 'video',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    aspect: '16:9'
  }, 0, 0, { ensureVisible: false, gridSpan: undefined, gridCol: 1 });

  const photoPos = positions[photo.id];
  const vidPos = positions[vid.id];
  const photoHtml = cardMarkup(photo, photoPos, new Set([photo.id]));
  const vidHtml = cardMarkup(vid, vidPos, new Set());
  const expectedFullH = Math.round(photoPos.width * 9 / 16) + 34;

  // Update caption & fit & aspect
  updateCanvasMedia(photo.id, { fit: 'contain', aspect: '1:1', caption: 'Square Figure' });
  const updatedPhoto = node(photo.id);
  const updatedPhotoPos = positions[photo.id];
  const expectedSquareH = Math.round(updatedPhotoPos.width) + 34;

  // Copy & paste standalone media on page
  const bundle = captureNodeBundle([photo.id]);
  const pastedIds = pasteNodeBundle(bundle, photo.id);
  const pastedMedia = node(pastedIds[0]);

  // Empty placeholder markup
  const emptyVid = addFreeformMedia({ mediaType: 'video' }, 0, 0, { ensureVisible: false });
  const emptyHtml = cardMarkup(emptyVid, positions[emptyVid.id], new Set());

  return {
    photoParentOk: photo.parent === PAGE_ROOT_ID && photo.gridSpan === 'full' && isCanvasMedia(photo),
    photoHtmlOk: photoHtml.includes('is-canvas-media') && photoHtml.includes('<img class="cm-el cm-img"') && photoHtml.includes('Hero Figure') && !photoHtml.includes('under-header-preview'),
    photoAspectFullHMatch: Math.abs(photoPos.height - expectedFullH) <= 2 && photoPos.width >= 800,
    vidColEmbedOk: vid.gridCol === 1 && vid.media.embedUrl === 'https://www.youtube.com/embed/dQw4w9WgXcQ' && vidHtml.includes('<iframe class="cm-el cm-iframe"'),
    vidColSizeOk: vidPos.width < photoPos.width && Math.abs(vidPos.height - Math.round(vidPos.width * 9 / 16)) <= 2,
    updatedSquareOk: updatedPhoto.media.fit === 'contain' && updatedPhoto.media.aspect === '1:1' && Math.abs(updatedPhotoPos.height - expectedSquareH) <= 2,
    pastedOk: Boolean(pastedMedia && isCanvasMedia(pastedMedia) && pastedMedia.id !== photo.id && pastedMedia.parent === PAGE_ROOT_ID && pastedMedia.media.caption === 'Square Figure'),
    emptyHtmlOk: emptyHtml.includes('cm-empty') && emptyHtml.includes('data-cm-url-input') && emptyHtml.includes('Upload Video')
  };
})()`);

assert.equal(mediaAudit.photoParentOk, true, 'addFreeformMedia places full-span standalone photo directly inside page_root');
assert.equal(mediaAudit.photoHtmlOk, true, 'cardMarkup renders standalone photo directly without text-card chrome');
assert.equal(mediaAudit.photoAspectFullHMatch, true, 'Bento full-width photo computes clean 16:9 aspect height plus caption');
assert.equal(mediaAudit.vidColEmbedOk, true, 'addFreeformMedia embeds YouTube links and supports column placement');
assert.equal(mediaAudit.vidColSizeOk, true, 'Bento column video sizes proportionally to column width');
assert.equal(mediaAudit.updatedSquareOk, true, 'updateCanvasMedia updates fit, aspect ratio, and layout height');
assert.equal(mediaAudit.pastedOk, true, 'Copy/paste preserves standalone media node inside page_root');
assert.equal(mediaAudit.emptyHtmlOk, true, 'Empty media placeholder renders URL input and upload control');

console.log('Passed: Standalone canvas & page media (photos, videos, embeds, Bento sizing, markup, copy/paste).');

// -----------------------------------------------------------------------------
// Exact Video Editor & Trim Accordion Pure Logic Tests
// -----------------------------------------------------------------------------
const videoEditorAudit = run(`(() => {
  // 1. Time parsing from YouTube links
  const parsedTimed = parseVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ?t=1m30s&end=125');
  const parsedColon = parseVideoTime('1:02:03');
  const parsedBad = parseVideoTime('abc');

  // 2. Boundary clamping & minimum 1s gap without crossing
  const clampStart = trimBoundary('start', 45, 10, 40, 120); // start cannot cross end-1 -> 39
  const clampEnd = trimBoundary('end', 5, 20, 60, 120);      // end cannot cross start+1 -> 21
  const clampMax = trimBoundary('end', 999, 20, 60, 120);    // end clamped to duration 120

  // 3. Right-to-left HH:MM:SS digit entry & overflow/invalid rejection
  const d1 = appendTimeDigit('', '1', 300);
  const d2 = appendTimeDigit(d1.digits, '3', 300);
  const d3 = appendTimeDigit(d2.digits, '0', 300); // '130' -> 00:01:30 = 90s
  const invalidSec = appendTimeDigit('7', '5', 300); // 75s rejected (sec >= 60)
  const overflowDur = appendTimeDigit('9', '0', 60); // 90s > 60s duration rejected

  // 4. Initial trim range rejects unknown / zero / infinite duration
  const zeroRange = initialTrimRange({ start: 5, end: 10 }, 0);
  const nanRange = initialTrimRange({ start: 0, end: null }, NaN);
  const infRange = initialTrimRange({ start: 0, end: null }, Infinity);
  const validRange = initialTrimRange({ start: 15, end: 90 }, 120);

  // 5. Opposite-corner aspect-preserving video resize
  const boxSE = resizeVideoBox({ kind: 'se', x: 100, y: 100, w: 320, h: 180, aspect: 16 / 9 }, 160, 90, 200);
  const boxNW = resizeVideoBox({ kind: 'nw', x: 200, y: 200, w: 320, h: 180, aspect: 16 / 9 }, -80, -45, 200);

  // 6. Live trim persistence on video node & markup rendering
  workspaceMode = 'freeform';
  const ytNode = addFreeformMedia({ mediaType: 'video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }, 40, 40, { ensureVisible: false });
  updateCanvasMedia(ytNode.id, { trim: { start: 12, end: 48 } });
  const savedYt = node(ytNode.id);
  const ytHtml = cardMarkup(savedYt, positions[savedYt.id], new Set([savedYt.id]));

  return {
    parsedTimedOk: Boolean(parsedTimed && parsedTimed.youtubeId === 'dQw4w9WgXcQ' && parsedTimed.trim?.start === 90 && parsedTimed.trim?.end === 125),
    parsedColonOk: parsedColon === 3723 && parsedBad === null,
    clampStartOk: clampStart.start === 39 && clampStart.end === 40,
    clampEndOk: clampEnd.start === 20 && clampEnd.end === 21,
    clampMaxOk: clampMax.start === 20 && clampMax.end === 120,
    rtlDigitsOk: d3 && d3.digits === '130' && d3.value === 90 && invalidSec === null && overflowDur === null,
    rejectBadDurationOk: zeroRange === null && nanRange === null && infRange === null,
    validRangeOk: validRange && validRange.duration === 120 && validRange.start === 15 && validRange.end === 90,
    boxSEOk: boxSE.x === 100 && boxSE.y === 100 && boxSE.w === 480 && boxSE.h === 270,
    boxNWOk: (boxNW.x + boxNW.w) === 520 && (boxNW.y + boxNW.h) === 380 && boxNW.w === 400 && boxNW.h === 225,
    savedTrimOk: Boolean(savedYt.media.trim && savedYt.media.trim.start === 12 && savedYt.media.trim.end === 48 && savedYt.media.embedUrl.includes('start=12') && savedYt.media.embedUrl.includes('end=48')),
    ytMarkupOk: ytHtml.includes('ls-video-surface') && ytHtml.includes('ls-video-trim-toggle') && ytHtml.includes('M10 3v18') && ytHtml.includes('ls-video-corner ls-video-nw') && ytHtml.includes('ls-video-corner ls-video-se')
  };
})()`);

assert.equal(videoEditorAudit.parsedTimedOk, true, 'parseVideoEmbedUrl extracts start/end timestamps from YouTube URLs');
assert.equal(videoEditorAudit.parsedColonOk, true, 'parseVideoTime parses HH:MM:SS and rejects malformed strings');
assert.equal(videoEditorAudit.clampStartOk, true, 'trimBoundary prevents start handle from crossing end');
assert.equal(videoEditorAudit.clampEndOk, true, 'trimBoundary prevents end handle from crossing start');
assert.equal(videoEditorAudit.clampMaxOk, true, 'trimBoundary clamps end handle to video duration');
assert.equal(videoEditorAudit.rtlDigitsOk, true, 'appendTimeDigit parses right-to-left HH:MM:SS and rejects invalid/overflow input');
assert.equal(videoEditorAudit.rejectBadDurationOk, true, 'initialTrimRange rejects zero, NaN, and Infinity durations');
assert.equal(videoEditorAudit.validRangeOk, true, 'initialTrimRange preserves clamped start/end bounds for valid durations');
assert.equal(videoEditorAudit.boxSEOk, true, 'resizeVideoBox preserves aspect ratio anchored on top-left for se corner');
assert.equal(videoEditorAudit.boxNWOk, true, 'resizeVideoBox preserves aspect ratio anchored on bottom-right for nw corner');
assert.equal(videoEditorAudit.savedTrimOk, true, 'updateCanvasMedia persists trim bounds and syncs embedUrl params');
assert.equal(videoEditorAudit.ytMarkupOk, true, 'Video node markup renders exact surface, crop button SVG, and 4 L-shaped corners');

console.log('Passed: Exact video editor trim helpers, RTL HH:MM:SS entry, bounds, aspect-corner math, and markup.');

// -----------------------------------------------------------------------------
// Dynamic >2 Columns, Column Width Resizing Dividers & Clean Populated Media
// -----------------------------------------------------------------------------
const dynamicColsAudit = run(`(() => {
  const starter = makeBlankPageMap('Dynamic Columns Page');
  workspaceMode = 'page';
  settings = { ...starter.settings };
  nodes = starter.nodes.map(n => normalizeNode({ ...n }));
  layout();

  // Create full-width card, full-width photo, full-width video, and a second band with 2 cards
  const c1 = addFreeformCard(0, 0, { edit: false, ensureVisible: false, title: 'Full Card 1' });
  const c2 = addFreeformCard(0, 0, { edit: false, ensureVisible: false, title: 'Card 2' });
  const photo = addFreeformMedia({ mediaType: 'image', src: '${sampleSvgUrl}', aspect: '16:9' }, 0, 0, { ensureVisible: false });
  const vid = addFreeformMedia({ mediaType: 'video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', aspect: '16:9' }, 0, 0, { ensureVisible: false });
  const c5 = addFreeformCard(0, 0, { edit: false, ensureVisible: false, title: 'Band 2 Left' });
  const c6 = addFreeformCard(0, 0, { edit: false, ensureVisible: false, title: 'Band 2 Right' });
  const c7 = addFreeformCard(0, 0, { edit: false, ensureVisible: false, title: 'Band 1 Fourth' });

  // 1. Populated photo & video must NOT have .cm-hover-actions, Upload/Link/Replace/x chrome
  layout();
  const photoHtml = cardMarkup(node(photo.id), positions[photo.id], new Set([photo.id]));
  const vidHtml = cardMarkup(node(vid.id), positions[vid.id], new Set([vid.id]));
  const cleanMediaOk = !photoHtml.includes('cm-hover-actions') &&
    !photoHtml.includes('cm-del-btn') &&
    !vidHtml.includes('cm-hover-actions') &&
    !vidHtml.includes('cm-del-btn') &&
    !vidHtml.includes('>Upload<') &&
    !vidHtml.includes('>Link<');

  // Make c5/c6 an explicit second column band separated by a full-width card c7 initially, then test band 0 splitting
  // First: split c1 & c2 side by side (makePartnerCol)
  let next = applyFreeformContainerDrop(nodes, [c2.id], PAGE_ROOT_ID, -1, null, {
    gridSpan: 1,
    gridCol: 1,
    insertSibIdx: 1,
    makePartnerCol: { id: c1.id, col: 0 },
    gridY: null
  });
  nodes = next;
  layout();
  const afterSplit = {
    c1Col: node(c1.id).gridCol,
    c2Col: node(c2.id).gridCol,
    c1Span: node(c1.id).gridSpan,
    c2Span: node(c2.id).gridSpan
  };

  // Put photo in full band between band 0 (c1|c2) and band 2 (c5|c6)
  // Actually set c5/c6 into their own col band after full card c7 so we can verify per-band col counts!
  const midFull = addFreeformCard(0, 0, { edit: false, ensureVisible: false, title: 'Full Divider' });
  next = nodes.map(n => {
    if (n.id === c5.id) return { ...n, gridSpan: undefined, gridCol: 0 };
    if (n.id === c6.id) return { ...n, gridSpan: undefined, gridCol: 1 };
    return n;
  });
  // Ensure order: [c1(0), c2(1), midFull(full), c5(0), c6(1), photo(full), vid(full), c7(full)]
  const orderedIds = [PAGE_ROOT_ID, c1.id, c2.id, midFull.id, c5.id, c6.id, photo.id, vid.id, c7.id];
  nodes = orderedIds.map(id => node(id, next));
  layout();

  // 2. Side-drop video onto right edge of c2 -> band 0 expands to 3 columns [c1 | c2 | vid]
  nodes = applyFreeformContainerDrop(nodes, [vid.id], PAGE_ROOT_ID, -1, null, {
    gridSpan: 1,
    gridCol: 2,
    insertNewCol: true,
    bandStartSibIdx: 0,
    bandEndSibIdx: 2,
    colBandIdx: 0,
    insertSibIdx: 2,
    gridY: null
  });
  layout();
  // 3. Side-drop c7 into middle of band 0 (left of c2 -> col 1) -> band 0 expands to 4 columns [c1 | c7 | c2 | vid], while band 2 stays 2 columns
  nodes = applyFreeformContainerDrop(nodes, [c7.id], PAGE_ROOT_ID, -1, null, {
    gridSpan: 1,
    gridCol: 1,
    insertNewCol: true,
    bandStartSibIdx: 0,
    bandEndSibIdx: 3,
    colBandIdx: 0,
    insertSibIdx: 1,
    gridY: null
  });
  layout();
  const rootMeta4 = positions[PAGE_ROOT_ID].gridMeta;
  const colBands4 = rootMeta4.bands.filter(b => b.kind === 'cols');
  const band0Cols4 = colBands4[0]?.colCount;
  const band1Cols2 = colBands4[1]?.colCount;
  const fourColPositionsOk = positions[c1.id].x < positions[c7.id].x &&
    positions[c7.id].x < positions[c2.id].x &&
    positions[c2.id].x < positions[vid.id].x &&
    Math.abs(positions[c1.id].y - positions[vid.id].y) <= 2;

  // 4. Weighted column widths scale adjacent widths, update proportional 16:9 media height, and place .cc-row-divider at exact midpoint
  const pRoot = node(PAGE_ROOT_ID);
  pRoot.container.colWeights = { '0': [300, 150, 200, 240] };
  pRoot.container = normalizeCanvasContainerConfig(pRoot.container);
  layout();
  const b0Weighted = positions[PAGE_ROOT_ID].gridMeta.bands.filter(b => b.kind === 'cols')[0];
  const vidPosW = positions[vid.id];
  const c1PosW = positions[c1.id];
  const c7PosW = positions[c7.id];
  const expectedDiv0X = Math.round(b0Weighted.colXs[0] + b0Weighted.colWidths[0] + (rootMeta4.gap || 22) / 2);
  const rootHtml = canvasContainerMarkup(pRoot, positions[PAGE_ROOT_ID], new Set());
  const weightedOk = c1PosW.width > c7PosW.width &&
    Math.abs(vidPosW.width - b0Weighted.colWidths[3]) <= 1 &&
    Math.abs(vidPosW.height - Math.max(120, Math.round(vidPosW.width * 9 / 16))) <= 2 &&
    rootHtml.includes('class="cc-row-divider"') &&
    rootHtml.includes(\`left:\${expectedDiv0X}px\`);

  // 5. Moving c7 under c1 in col 0 compacts empty col 1 cleanly -> 4 cols back down to 3 cols!
  nodes = applyFreeformContainerDrop(nodes, [c7.id], PAGE_ROOT_ID, -1, null, {
    gridSpan: 1,
    gridCol: 0,
    insertSibIdx: 1,
    gridY: null
  });
  layout();
  const b0Compacted = positions[PAGE_ROOT_ID].gridMeta.bands.filter(b => b.kind === 'cols')[0];
  const compactedOk = b0Compacted.colCount === 3 &&
    node(c1.id).gridCol === 0 &&
    node(c7.id).gridCol === 0 &&
    node(c2.id).gridCol === 1 &&
    node(vid.id).gridCol === 2;

  return {
    cleanMediaOk,
    afterSplitOk: afterSplit.c1Col === 0 && afterSplit.c2Col === 1 && afterSplit.c1Span === undefined && afterSplit.c2Span === undefined,
    band0Cols4,
    band1Cols2,
    fourColPositionsOk,
    weightedOk,
    compactedOk
  };
})()`);

assert.equal(dynamicColsAudit.cleanMediaOk, true, 'Populated photos and videos omit top-right Upload/Link/delete hover action chrome');
assert.equal(dynamicColsAudit.afterSplitOk, true, 'Side-dropping next to a full-width card splits it into a 2-column Bento band');
assert.equal(dynamicColsAudit.band0Cols4, 4, 'Side-dropping expands target Bento band to 4 columns dynamically');
assert.equal(dynamicColsAudit.band1Cols2, 2, 'Expanding one Bento band leaves independent sibling bands at 2 columns');
assert.equal(dynamicColsAudit.fourColPositionsOk, true, '4-column Bento band places card, card, card, and video side-by-side left to right');
assert.equal(dynamicColsAudit.weightedOk, true, 'Per-band colWeights resize adjacent widths, scale video aspect height, and emit aligned .cc-row-divider handles');
assert.equal(dynamicColsAudit.compactedOk, true, 'Moving a card out of an expanded column compacts empty gaps from 4 back to 3 columns');

console.log('Passed: Dynamic >2 column creation, compaction, weighted .cc-row-divider resizing, and clean media markup.');

// -----------------------------------------------------------------------------
// Drag Canvas Media (Photo & Video) & Media Metadata Into Regular Cards
// -----------------------------------------------------------------------------
const mediaToCardAudit = run(`(() => {
  const starter = makeBlankPageMap('Media Drop Page');
  workspaceMode = 'page';
  settings = { ...starter.settings };
  nodes = starter.nodes.map(n => normalizeNode({ ...n }));
  layout();

  const hostCard = addFreeformCard(0, 0, { edit: false, ensureVisible: false, title: 'Host Card' });
  const cLeft = addFreeformCard(0, 0, { edit: false, ensureVisible: false, title: 'Left Col' });
  const cRight = addFreeformCard(0, 0, { edit: false, ensureVisible: false, title: 'Right Col' });
  const photo = addFreeformMedia({ mediaType: 'image', src: '${sampleSvgUrl}', aspect: '4:3', fit: 'contain', caption: 'Diagram Snapshot' }, 0, 0, { ensureVisible: false });
  const vid = addFreeformMedia({ mediaType: 'video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', aspect: '16:9', caption: 'Demo Clip' }, 0, 0, { ensureVisible: false });
  updateCanvasMedia(vid.id, { trim: { start: 15, end: 52 } });

  // Arrange cLeft(0), photo(1), cRight(2) in a 3-col band in PAGE_ROOT_ID, with hostCard & vid below
  nodes = nodes.map(n => {
    if (n.id === cLeft.id) return { ...n, gridSpan: undefined, gridCol: 0 };
    if (n.id === photo.id) return { ...n, gridSpan: undefined, gridCol: 1 };
    if (n.id === cRight.id) return { ...n, gridSpan: undefined, gridCol: 2 };
    return n;
  });
  const orderedIds = [PAGE_ROOT_ID, cLeft.id, photo.id, cRight.id, hostCard.id, vid.id];
  nodes = orderedIds.map(id => node(id));
  layout();

  // 1. Guards: reject non-media source, multi-drag, container target, media target, page_root target
  const ctr = addFreeformContainer(0, 0, { ensureVisible: false });
  const rejectNonMedia = applyMediaNodeDropToCard(nodes, [cLeft.id], hostCard.id, 0);
  const rejectMulti = applyMediaNodeDropToCard(nodes, [photo.id, vid.id], hostCard.id, 0);
  const rejectContainer = applyMediaNodeDropToCard(nodes, [photo.id], ctr.id, 0);
  const rejectMediaTarget = applyMediaNodeDropToCard(nodes, [photo.id], vid.id, 0);
  const rejectPageRoot = applyMediaNodeDropToCard(nodes, [photo.id], PAGE_ROOT_ID, 0);
  nodes = nodes.filter(n => n.id !== ctr.id);

  // 2. Spec generation preserves photo fit/caption and video url/trim/youtubeId/caption
  const photoSpec = mediaNodeToCardBlockSpec(node(photo.id), 340);
  const vidSpec = mediaNodeToCardBlockSpec(node(vid.id), 340);

  // 3. Drop photo from 3-col band into hostCard at index 0 -> photo node removed & band compacts 3 cols -> 2 cols
  nodes = applyMediaNodeDropToCard(nodes, [photo.id], hostCard.id, 0, { targetWidth: 340 });
  layout();
  const hostAfterPhoto = node(hostCard.id);
  const photoBlock = hostAfterPhoto.blocks?.find(b => b.kind === 'image');
  const photoRemoved = !node(photo.id);
  const bandAfterPhoto = positions[PAGE_ROOT_ID].gridMeta.bands.filter(b => b.kind === 'cols')[0];
  const bandCompactedOk = bandAfterPhoto && bandAfterPhoto.colCount === 2 && node(cLeft.id).gridCol === 0 && node(cRight.id).gridCol === 1;

  // 4. Drop trimmed video into hostCard at nested placement (below photoBlock) & normalizeNode roundtrip
  const vidDropNodes = applyMediaNodeDropToCard(nodes, [vid.id], hostCard.id, { side: 'below', targetKind: 'block', targetId: photoBlock.id }, { targetWidth: 340 });
  nodes = vidDropNodes;
  const normalizedHost = normalizeNode(structuredClone(node(hostCard.id)));
  nodes = nodes.map(n => n.id === hostCard.id ? normalizedHost : n);
  layout();
  const videoBlock = node(hostCard.id).blocks?.find(b => b.kind === 'video');
  const vidRemoved = !node(vid.id);
  const hostHtml = cardMarkup(node(hostCard.id), positions[hostCard.id], new Set([hostCard.id]));

  return {
    guardsOk: rejectNonMedia === null && rejectMulti === null && rejectContainer === null && rejectMediaTarget === null && rejectPageRoot === null,
    photoSpecOk: Boolean(photoSpec && photoSpec.blockKind === 'image' && photoSpec.mediaData.fit === 'contain' && photoSpec.mediaData.caption === 'Diagram Snapshot'),
    vidSpecOk: Boolean(vidSpec && vidSpec.blockKind === 'video' && vidSpec.mediaData.youtubeId === 'dQw4w9WgXcQ' && vidSpec.mediaData.trim?.start === 15 && vidSpec.mediaData.trim?.end === 52 && vidSpec.mediaData.caption === 'Demo Clip'),
    photoBlockOk: Boolean(photoBlock && photoBlock.src === '${sampleSvgUrl}' && photoBlock.fit === 'contain' && photoBlock.caption === 'Diagram Snapshot'),
    photoRemoved,
    bandCompactedOk,
    videoBlockOk: Boolean(videoBlock && videoBlock.youtubeId === 'dQw4w9WgXcQ' && videoBlock.trim?.start === 15 && videoBlock.trim?.end === 52 && videoBlock.embedUrl.includes('start=15') && videoBlock.embedUrl.includes('end=52') && videoBlock.caption === 'Demo Clip'),
    vidRemoved,
    hostHtmlOk: hostHtml.includes('object-fit:contain') && hostHtml.includes('Diagram Snapshot') && hostHtml.includes('Demo Clip') && hostHtml.includes('start=15')
  };
})()`);

assert.equal(mediaToCardAudit.guardsOk, true, 'applyMediaNodeDropToCard rejects non-media drags, multi-selection, containers, media nodes, and page_root');
assert.equal(mediaToCardAudit.photoSpecOk, true, 'mediaNodeToCardBlockSpec preserves photo fit and caption');
assert.equal(mediaToCardAudit.vidSpecOk, true, 'mediaNodeToCardBlockSpec preserves video youtubeId, trim, and caption');
assert.equal(mediaToCardAudit.photoBlockOk, true, 'Dropping a photo node embeds a populated image block with fit and caption into the host card');
assert.equal(mediaToCardAudit.photoRemoved, true, 'Dropping a photo node into a card removes the standalone photo node');
assert.equal(mediaToCardAudit.bandCompactedOk, true, 'Removing a photo node from a 3-column Bento band compacts the remaining columns cleanly');
assert.equal(mediaToCardAudit.videoBlockOk, true, 'Dropping a trimmed video node embeds a video block and survives normalizeNode intact');
assert.equal(mediaToCardAudit.vidRemoved, true, 'Dropping a video node into a card removes the standalone video node');
assert.equal(mediaToCardAudit.hostHtmlOk, true, 'Host card HTML renders object-fit:contain, trimmed video embedUrl, and captions');

console.log('Passed: Dragging canvas Photo/Video nodes into regular cards preserves metadata, trims, and Bento grid compaction.');

// Audio media block tests (placeholder state, loaded player template, sanitization, normalization & sizing)
const audioAudit = run(`(() => {
  const hasKind = VALID_CUSTOM_BLOCK_KINDS.includes('audio');
  const defAud = createCustomBlockObj('audio');
  const safeData = sanitizeAudioSrc('data:audio/mpeg;base64,SUQz');
  const safeHttps = sanitizeAudioSrc('https://example.com/song.mp3');
  const safeBlob = sanitizeAudioSrc('blob:http://localhost/abc');
  const badJs = sanitizeAudioSrc('javascript:alert(1)');
  const badHtml = sanitizeAudioSrc('data:text/html;base64,PHNjcmlwdD4=');
  const t0 = formatAudioTime(0);
  const t1 = formatAudioTime(85);
  const t2 = formatAudioTime(270);
  const t3 = formatAudioTime(3725);
  const cleanedTitle = deriveAudioTitleFromFilename('summer_breeze_demo.mp3');

  const phHost = addFreeformCard(0, 0, { title: 'Draft', ensureVisible: false });
  const insertedKey = insertCardItem(phHost, {
    kind: 'custom-block',
    blockKind: 'audio',
    label: 'Audio'
  }, -1, false);
  layout();
  const blkDefault = node(phHost.id).blocks.find(b => b.id === insertedKey);
  const phSize = nodeSize(node(phHost.id));
  const phHtml = cardMarkup(node(phHost.id), positions[phHost.id], new Set([phHost.id]));

  const host = addFreeformCard(0, 0, { title: 'Playlist', ensureVisible: false });
  const insertedWithDataKey = insertCardItem(host, {
    kind: 'custom-block',
    blockKind: 'audio',
    label: 'Audio',
    mediaData: {
      src: 'https://example.com/track.mp3',
      url: 'https://example.com/track.mp3',
      title: 'Midnight Tea',
      liked: false,
      repeat: true,
      currentTime: 999,
      duration: 180,
      height: 500
    }
  }, -1, false);
  const normalized = normalizeNode(structuredClone(node(host.id)));
  nodes = nodes.map(n => n.id === host.id ? normalized : n);
  layout();
  const blkCustom = node(host.id).blocks.find(b => b.id === insertedWithDataKey);
  const sz = nodeSize(node(host.id));
  const html = cardMarkup(node(host.id), positions[host.id], new Set([host.id]));

  const unsafeNormalized = normalizeNode({
    id: 'aud_unsafe',
    parent: null,
    title: 'Unsafe',
    blocks: [{ id: 'b1', kind: 'audio', src: 'javascript:evil()', coverSrc: 'javascript:evil()', title: 'Test', height: 20 }]
  });

  return {
    hasKind,
    defOk: defAud.kind === 'audio' && defAud.src === '' && defAud.title === '' && defAud.liked === false && defAud.currentTime === 0 && defAud.duration === 0 && defAud.height === 108,
    sanitizeOk: safeData.startsWith('data:audio/') && safeHttps === 'https://example.com/song.mp3' && safeBlob === 'blob:http://localhost/abc' && badJs === '' && badHtml === '',
    timesOk: t0 === '0:00' && t1 === '1:25' && t2 === '4:30' && t3 === '1:02:05',
    titleCleanOk: cleanedTitle === 'summer breeze demo',
    blkDefaultOk: Boolean(blkDefault && blkDefault.kind === 'audio' && blkDefault.src === ''),
    phSizeOk: phSize.width >= 240 && phSize.width < 336,
    phHtmlOk: phHtml.includes('card-audio-player') && !phHtml.includes('card-audio-source-bar') && !phHtml.includes('data-audio-url-input=') && phHtml.includes('data-audio-act="play"'),
    blkCustomOk: Boolean(blkCustom && blkCustom.src === 'https://example.com/track.mp3' && blkCustom.title === 'Midnight Tea' && blkCustom.repeat === true && blkCustom.currentTime === 180 && blkCustom.height === 220),
    unsafeOk: unsafeNormalized.blocks[0].src === '' && unsafeNormalized.blocks[0].coverSrc === '' && unsafeNormalized.blocks[0].height === 88,
    sizeOk: sz.width >= 336,
    htmlOk: html.includes('card-audio-player') && html.includes('card-audio-default-cover') && html.includes('Midnight Tea') && html.includes('3:00') && html.includes('data-audio-act="play"') && html.includes('data-audio-act="like"')
  };
})()`);

assert.equal(audioAudit.hasKind, true, 'VALID_CUSTOM_BLOCK_KINDS must include audio');
assert.equal(audioAudit.defOk, true, 'createCustomBlockObj(audio) starts as an empty placeholder');
assert.equal(audioAudit.sanitizeOk, true, 'sanitizeAudioSrc allows safe audio sources and rejects unsafe schemes');
assert.equal(audioAudit.timesOk, true, 'formatAudioTime formats mm:ss and h:mm:ss cleanly');
assert.equal(audioAudit.titleCleanOk, true, 'deriveAudioTitleFromFilename cleans extensions and underscores');
assert.equal(audioAudit.blkDefaultOk, true, 'insertCardItem inserts empty audio placeholder block');
assert.equal(audioAudit.phSizeOk, true, 'nodeSize uses compact width for audio placeholder');
assert.equal(audioAudit.phHtmlOk, true, 'cardMarkup renders interactive audio player template without inline source bar before upload');
assert.equal(audioAudit.blkCustomOk, true, 'insertCardItem + normalizeNode preserves valid audio mediaData and clamps currentTime/height');
assert.equal(audioAudit.unsafeOk, true, 'normalizeNode strips unsafe audio/cover URLs and enforces min height');
assert.equal(audioAudit.sizeOk, true, 'nodeSize expands card width once audio source is loaded');
assert.equal(audioAudit.htmlOk, true, 'cardMarkup renders audio player template markup once audio source is loaded');

console.log('Passed: Audio media block placeholder, loaded template, sanitization, normalization, sizing, and rendering.');

// Nested container column clamping & standalone audio/pdf/embed media tests
const nestedClampAndMediaAudit = run(`(() => {
  // 1. Reproduce 2-column Card Grid containing 3 Split Boards
  nodes = [];
  settings.layout = 'freeform';
  const grid = addFreeformContainer('grid', 0, 0, { ensureVisible: false });
  grid.style = { ...(grid.style || {}), customWidth: 560 };
  const s1 = addFreeformContainer('split', 0, 0, { parentId: grid.id, ensureVisible: false });
  const s2 = addFreeformContainer('split', 0, 0, { parentId: grid.id, ensureVisible: false });
  const s3 = addFreeformContainer('split', 0, 0, { parentId: grid.id, ensureVisible: false });
  s1.gridCol = 0; s1.gridSpan = 1;
  s2.gridCol = 1; s2.gridSpan = 1;
  s3.gridCol = 0; s3.gridSpan = 1;
  layout();
  const gp = positions[grid.id];
  const p1 = positions[s1.id];
  const p2 = positions[s2.id];
  const p3 = positions[s3.id];
  const splitNoHorizOverlap = (p1.x + p1.width) <= p2.x + 1;
  const splitInsideGrid = p1.x >= gp.x && (p2.x + p2.width) <= (gp.x + gp.width + 1) && (p3.y + p3.height) <= (gp.y + gp.height + 1);
  const splitBand = gp.gridMeta?.bands?.find(b => b.kind === 'cols');
  const splitColMatches = Boolean(splitBand && Math.abs(p1.width - splitBand.colWidths[0]) <= 2 && Math.abs(p2.width - splitBand.colWidths[1]) <= 2);

  // 2. Reproduce page_root 3-column band with nested container, card, photo, and video
  const pageData = makeBlankPageMap('Clamp Test');
  nodes = pageData.nodes;
  settings = pageData.settings;
  const pRoot = getPageRoot();
  const nestedCol = addFreeformContainer('split', 0, 0, { parentId: pRoot.id, gridCol: 0, gridSpan: 1, ensureVisible: false });
  nestedCol.gridSpan = 1; nestedCol.gridCol = 0;
  const colCard = addFreeformCard(0, 0, { parentId: pRoot.id, gridCol: 1, gridSpan: 1, title: 'Wrapped card', edit: false, ensureVisible: false });
  colCard.gridSpan = 1; colCard.gridCol = 1;
  const colPhoto = addFreeformMedia({ mediaType: 'image', src: 'https://example.com/p.png' }, 0, 0, { parentId: pRoot.id, gridCol: 2, gridSpan: 1, ensureVisible: false });
  colPhoto.gridSpan = 1; colPhoto.gridCol = 2;
  layout();
  const prp = positions[pRoot.id];
  const ncp = positions[nestedCol.id];
  const ccp = positions[colCard.id];
  const cpp = positions[colPhoto.id];
  const pageColsNoOverlap = (ncp.x + ncp.width) <= ccp.x + 1 && (ccp.x + ccp.width) <= cpp.x + 1;
  const pageRootEncloses = ncp.x >= prp.x && (cpp.x + cpp.width) <= (prp.x + prp.width + 1) && (Math.max(ncp.y + ncp.height, ccp.y + ccp.height, cpp.y + cpp.height)) <= (prp.y + prp.height + 1);

  // 3. Free container clamps wide child visually without clobbering saved relX
  settings.layout = 'freeform';
  nodes = [];
  const freeCtr = addFreeformContainer('free', 0, 0, { ensureVisible: false });
  freeCtr.style = { ...(freeCtr.style || {}), customWidth: 360 };
  const wideChild = addFreeformContainer('split', 0, 0, { parentId: freeCtr.id, ensureVisible: false });
  wideChild.relX = 140;
  wideChild.relY = 24;
  layout();
  const fcp = positions[freeCtr.id];
  const wcp = positions[wideChild.id];
  const freeChildClamped = (wcp.x + wcp.width) <= (fcp.x + fcp.width + 1) && wideChild.relX === 140;

  // 4. Standalone audio, pdf, and embed media normalization, sizing, markup & drop-into-card
  const mAudio = addFreeformMedia({ mediaType: 'audio', src: 'https://example.com/a.mp3', title: 'Track A' }, 0, 0, { ensureVisible: false });
  const mPdf = addFreeformMedia({ mediaType: 'pdf', src: 'https://example.com/doc.pdf', title: 'Spec PDF' }, 0, 0, { ensureVisible: false });
  const mEmbed = addFreeformMedia({ mediaType: 'embed', url: 'https://example.com/app', title: 'Demo App' }, 0, 0, { ensureVisible: false });
  const badDoc = normalizeCanvasMediaConfig({ mediaType: 'pdf', src: 'javascript:alert(1)' });
  layout();
  const htmlAudio = canvasMediaMarkup(mAudio, positions[mAudio.id], new Set());
  const htmlPdf = canvasMediaMarkup(mPdf, positions[mPdf.id], new Set());
  const htmlEmbed = canvasMediaMarkup(mEmbed, positions[mEmbed.id], new Set());
  const hostForDocs = addFreeformCard(0, 0, { title: 'Doc Host', edit: false, ensureVisible: false });
  const afterAudDrop = applyMediaNodeDropToCard(nodes, [mAudio.id], hostForDocs.id, 0);
  const droppedAudBlk = afterAudDrop && afterAudDrop.find(n => n.id === hostForDocs.id)?.blocks?.find(b => b.kind === 'audio');
  const afterPdfDrop = applyMediaNodeDropToCard(nodes, [mPdf.id], hostForDocs.id, 0);
  const droppedPdfBlk = afterPdfDrop && afterPdfDrop.find(n => n.id === hostForDocs.id)?.blocks?.find(b => b.kind === 'textbox');

  return {
    splitNoHorizOverlap,
    splitInsideGrid,
    splitColMatches,
    pageColsNoOverlap,
    pageRootEncloses,
    freeChildClamped,
    mediaBadDocStripped: badDoc.src === '' && badDoc.embedUrl === '',
    mediaSizesOk: positions[mAudio.id].height >= 90 && positions[mPdf.id].height >= 180 && positions[mEmbed.id].height >= 180,
    mediaMarkupOk: htmlAudio.includes('cm-kind-audio') && htmlAudio.includes('cm-audio-play-btn') && htmlAudio.includes('data-audio-act="play"') && htmlPdf.includes('cm-kind-pdf') && htmlPdf.includes('Spec PDF') && htmlEmbed.includes('cm-kind-embed') && htmlEmbed.includes('Demo App'),
    dropAudioOk: Boolean(droppedAudBlk && droppedAudBlk.src === 'https://example.com/a.mp3' && droppedAudBlk.title === 'Track A'),
    dropPdfOk: Boolean(droppedPdfBlk && droppedPdfBlk.text && droppedPdfBlk.text.includes('Spec PDF'))
  };
})()`);

assert.equal(nestedClampAndMediaAudit.splitNoHorizOverlap, true, 'Split Boards inside a 2-column Card Grid must not overlap horizontally');
assert.equal(nestedClampAndMediaAudit.splitInsideGrid, true, 'Nested Split Boards must stay inside their parent Card Grid bounds');
assert.equal(nestedClampAndMediaAudit.splitColMatches, true, 'Nested Split Board widths must match their Bento column widths');
assert.equal(nestedClampAndMediaAudit.pageColsNoOverlap, true, '3-column page_root items (nested Split Board, card, photo) must not overlap horizontally');
assert.equal(nestedClampAndMediaAudit.pageRootEncloses, true, 'page_root must fully enclose all nested column children');
assert.equal(nestedClampAndMediaAudit.freeChildClamped, true, 'Free container must clamp wide nested child visually without mutating saved relX');
assert.equal(nestedClampAndMediaAudit.mediaBadDocStripped, true, 'normalizeCanvasMediaConfig must reject javascript: URLs for pdf/embed');
assert.equal(nestedClampAndMediaAudit.mediaSizesOk, true, 'audio, pdf, and embed standalone nodes must have positive default layout heights');
assert.equal(nestedClampAndMediaAudit.mediaMarkupOk, true, 'canvasMediaMarkup must render populated audio, pdf, and embed nodes cleanly');
assert.equal(nestedClampAndMediaAudit.dropAudioOk, true, 'Dropping standalone audio into a card creates a populated audio block');
assert.equal(nestedClampAndMediaAudit.dropPdfOk, true, 'Dropping standalone pdf into a card creates a textbox block referencing the PDF');

console.log('Passed: Nested container column clamping and standalone audio/pdf/embed media nodes.');

// ===== Suite 25: Page Sections, composable stackable columns, Turn into Section & ungroup =====
const pageSectionsAudit = run(`(() => {
  const prevMode = workspaceMode;
  workspaceMode = 'page';
  const pageData = makeBlankPageMap('Sections Test');
  nodes = pageData.nodes;
  settings = pageData.settings;
  history = [];
  future = [];
  const pRoot = getPageRoot();

  // 1. Insert 3-column Section on Page
  const sec3 = addPageSection('cols3', 0, 0, { ensureVisible: false });
  layout();
  const sec3Cols = children(sec3.id);
  const sec3Pos = positions[sec3.id];
  const c0Pos = positions[sec3Cols[0].id];
  const c1Pos = positions[sec3Cols[1].id];
  const c2Pos = positions[sec3Cols[2].id];
  const threeEqualCols = sec3Cols.length === 3 &&
    sec3Cols.every(c => isSectionColumn(c) && c.container.pad === 0) &&
    Math.abs(c0Pos.width - c1Pos.width) <= 2 &&
    Math.abs(c1Pos.width - c2Pos.width) <= 2 &&
    (c0Pos.x + c0Pos.width) < c1Pos.x &&
    (c1Pos.x + c1Pos.width) < c2Pos.x;

  // 2. Stack three default lines (frameless Page text rows) AND verify explicit bordered cards stack inside Column 1 while Columns 2 & 3 stretch flush
  const cardA = addCardToContainer(sec3Cols[0].id, { title: 'Col 1 Top', edit: false });
  const cardB = addCardToContainer(sec3Cols[0].id, { title: 'Col 1 Middle', edit: false });
  const cardC = addCardToContainer(sec3Cols[0].id, { title: 'Col 1 Bottom', edit: false });
  layout();
  const posA = positions[cardA.id];
  const posB = positions[cardB.id];
  const posC = positions[cardC.id];
  const c0After = positions[sec3Cols[0].id];
  const c1After = positions[sec3Cols[1].id];
  const stackedInsideCol1 = Boolean(
    isPageTextBlock(cardA) &&
    isPageTextBlock(cardB) &&
    isPageTextBlock(cardC) &&
    cardA.parent === sec3Cols[0].id &&
    cardB.parent === sec3Cols[0].id &&
    cardC.parent === sec3Cols[0].id &&
    posB.y >= (posA.y + posA.height + 4) &&
    posC.y >= (posB.y + posB.height + 4) &&
    c0After.height >= 70 &&
    Math.abs(posA.width - c0After.width) <= 1 &&
    Math.abs(c1After.height - c0After.height) <= 2
  );

  // 3. Add a 4th column via addColumnToSection, verify 5th is blocked at max 4
  const addedCol4 = addColumnToSection(sec3.id);
  const blockedCol5 = addColumnToSection(sec3.id);
  const col4Ok = Boolean(addedCol4 && children(sec3.id).length === 4 && blockedCol5 === null);

  // 4. Insert Media + Text preset and verify structure + markup
  const secMT = addPageSection('media-text', 0, 0, { ensureVisible: false });
  layout();
  const mtCols = children(secMT.id);
  const mtLeftKids = children(mtCols[0].id);
  const mtRightKids = children(mtCols[1].id);
  const mediaTextOk = mtCols.length === 2 &&
    mtLeftKids.length === 1 && isCanvasMedia(mtLeftKids[0]) &&
    mtRightKids.length === 1 && !isCanvasMedia(mtRightKids[0]) && !isCanvasContainer(mtRightKids[0]);
  const slotHtml = canvasContainerMarkup(sec3Cols[1], positions[sec3Cols[1].id], new Set());
  const pageHtml = canvasContainerMarkup(pRoot, positions[pRoot.id], new Set());
  const markupOk = slotHtml.includes('is-section-slot') && slotHtml.includes('data-section-quick-write') && slotHtml.includes('data-section-quick-media') && pageHtml.includes('page-bottom-composer');

  // 5. Turn freeform multi-column selection into an organized Section + Undo
  workspaceMode = 'freeform';
  settings = { ...pageData.settings, layout: 'freeform' };
  nodes = [];
  history = [];
  const f1 = addFreeformCard(0, 0, { title: 'Left Top', edit: false, ensureVisible: false });
  const f2 = addFreeformCard(10, 120, { title: 'Left Bottom', edit: false, ensureVisible: false });
  const f3 = addFreeformCard(340, 20, { title: 'Right Card', edit: false, ensureVisible: false });
  layout();
  const grouped = groupSelectionIntoSection([f1.id, f2.id, f3.id]);
  layout();
  const gCols = grouped ? children(grouped.id) : [];
  const gCol0Kids = gCols[0] ? children(gCols[0].id) : [];
  const gCol1Kids = gCols[1] ? children(gCols[1].id) : [];
  const groupMultiColOk = Boolean(
    grouped &&
    isPageSection(grouped) &&
    grouped.container.layout === 'row' &&
    gCols.length === 2 &&
    gCol0Kids.map(k => k.id).join(',') === [f1.id, f2.id].join(',') &&
    gCol1Kids.map(k => k.id).join(',') === f3.id
  );

  // 6. Ungrouping a Section cleanly releases real cards & removes internal isSectionCol wrappers
  const ungrouped = ungroupContainer(grouped.id);
  const noSectionColsLeft = !nodes.some(n => isSectionColumn(n) || n.id === grouped.id);
  const allThreeReleased = [f1.id, f2.id, f3.id].every(id => {
    const n = node(id);
    return n && n.parent === null;
  });

  // 7. Single-step Undo restores the grouped Section
  undo();
  const undoRestoredSection = Boolean(node(grouped.id) && isPageSection(node(grouped.id)));

  return {
    sec3FullSpan: sec3.gridSpan === 'full' && sec3Pos.width >= 600,
    threeEqualCols,
    stackedInsideCol1,
    col4Ok,
    mediaTextOk,
    markupOk,
    groupMultiColOk,
    ungroupClean: ungrouped && noSectionColsLeft && allThreeReleased,
    undoRestoredSection
  };
})()`);

assert.equal(pageSectionsAudit.sec3FullSpan, true, 'Page Section must span full width inside page_root');
assert.equal(pageSectionsAudit.threeEqualCols, true, '3-column Section must create 3 equal-width zero-padded Section Columns side by side');
assert.equal(pageSectionsAudit.stackedInsideCol1, true, 'Cards stacked inside Column 1 must stack vertically and keep empty sibling columns height-aligned');
assert.equal(pageSectionsAudit.col4Ok, true, 'addColumnToSection must add a 4th column and cap at 4 columns');
assert.equal(pageSectionsAudit.mediaTextOk, true, 'Media + Text section must create a photo column beside a writing column');
assert.equal(pageSectionsAudit.markupOk, true, 'canvasContainerMarkup must render interactive section slots and Page bottom composer');
assert.equal(pageSectionsAudit.groupMultiColOk, true, 'groupSelectionIntoSection must cluster spatially side-by-side blocks into a multi-column Section preserving top-to-bottom order');
assert.equal(pageSectionsAudit.ungroupClean, true, 'ungroupContainer on a Section must release actual cards cleanly and discard empty isSectionCol wrappers');
assert.equal(pageSectionsAudit.undoRestoredSection, true, 'Undo after ungrouping a Section must cleanly restore the Section');

console.log('Passed: Page Sections, composable stackable columns, Turn into Section & clean ungrouping.');

// ===== Suite 26: Frameless Notion-style Page Text Line Blocks =====
const pageBlocksAudit = run(`(() => {
  workspaceMode = 'page';
  const blank = makeBlankPageMap('Fresh Notes');
  nodes = blank.nodes.map(n => normalizeNode({ ...n }));
  settings = { ...blank.settings };
  history = [];
  future = [];
  layout();

  const root = getPageRoot();
  const kids = children(root.id);
  const titleLine = kids[0];
  const line1 = kids[1];
  const line2 = kids[2];

  // 1. No Blank Page placeholder icon / Write button in rendered page markup
  const rootHtml = canvasContainerMarkup(root, positions[root.id], new Set());
  const noBlankPageChrome = !rootHtml.includes('Blank Page') && !rootHtml.includes('>Write<') && !rootHtml.includes('page-empty-actions');

  // 2. Frameless text block markup, placeholder attr, no "Write below…" clutter
  const titleHtml = cardMarkup(titleLine, positions[titleLine.id], new Set());
  const line1Html = cardMarkup(line1, positions[line1.id], new Set());
  const blockMarkupOk = titleHtml.includes('is-page-block') &&
    titleHtml.includes('is-page-block-title') &&
    titleHtml.includes('data-page-block="1"') &&
    titleHtml.includes('data-placeholder="Untitled"') &&
    !titleHtml.includes('Write below') &&
    line1Html.includes('is-page-block') &&
    line1Html.includes('is-empty-line') &&
    line1Html.includes('data-placeholder="Type something') &&
    !line1Html.includes('Write below');

  // 3. Consecutive text lines use compact vertical spacing (4px between body lines, 10px after title)
  const pTitle = positions[titleLine.id];
  const pLine1 = positions[line1.id];
  const pLine2 = positions[line2.id];
  const titleToLine1Gap = pLine1.y - (pTitle.y + pTitle.height);
  const line1ToLine2Gap = pLine2.y - (pLine1.y + pLine1.height);
  const compactRhythmOk = titleToLine1Gap === 10 && line1ToLine2Gap === 4;

  // 4. Consecutive text blocks do NOT emit choreo dividers between each other
  const noLineDividers = !rootHtml.includes('page-choreo-divider');

  // 5. insertPageTextBlockAfter splices cleanly right after line1 in same parent
  line1.title = 'First paragraph';
  const inserted = insertPageTextBlockAfter(line1.id, { title: 'Second paragraph', edit: false, ensureVisible: false });
  const afterKids = children(root.id);
  const spliceOk = Boolean(
    inserted &&
    isPageTextBlock(inserted) &&
    afterKids[1].id === line1.id &&
    afterKids[2].id === inserted.id &&
    afterKids[3].id === line2.id &&
    inserted.gridSpan === 'full'
  );

  // 6. Drag/drop a pageBlock line into a Section Column works identically to any card
  const sec = addPageSection('cols2', 0, 0, { ensureVisible: false });
  layout();
  const col0 = children(sec.id)[0];
  const nextNodes = applyFreeformContainerDrop(nodes, [inserted.id], col0.id, 0);
  const droppedInColOk = Boolean(nextNodes && nextNodes.find(n => n.id === inserted.id)?.parent === col0.id);

  // 7. Grouping multiple pageBlock lines into a Section works seamlessly
  const grouped = groupSelectionIntoSection([line1.id, line2.id]);
  const groupedOk = Boolean(grouped && isPageSection(grouped));

  // 8. Shared pageBandStepGap matches measureFreeformItem spacing exactly
  const gapHelperOk = pageBandStepGap(titleLine, line1, 22, false) === 10 &&
    pageBandStepGap(line1, line2, 22, false) === 4 &&
    pageBandStepGap(line1, sec, 22, false) === 16 &&
    pageBandStepGap(sec, line1, 22, false) === 22 &&
    pageBandStepGap(titleLine, line1, 12, true) === 8 &&
    pageBandStepGap(line1, line2, 12, true) === 4;

  return {
    seededCountOk: kids.length === 7 && titleLine.pageBlockRole === 'title' && line1.pageBlockRole === 'line',
    noBlankPageChrome,
    blockMarkupOk,
    compactRhythmOk,
    noLineDividers,
    spliceOk,
    droppedInColOk,
    groupedOk,
    gapHelperOk
  };
})()`);

assert.equal(pageBlocksAudit.seededCountOk, true, 'Fresh blank page starts with 1 title block + 6 ready body writing lines');
assert.equal(pageBlocksAudit.noBlankPageChrome, true, 'Page markup must NOT contain Blank Page icon or Write button');
assert.equal(pageBlocksAudit.blockMarkupOk, true, 'Page text blocks render frameless with data-page-block, placeholders, and zero Write-below clutter');
assert.equal(pageBlocksAudit.compactRhythmOk, true, 'Consecutive page text lines use tight Notion vertical spacing (10px after title, 4px between body lines)');
assert.equal(pageBlocksAudit.noLineDividers, true, 'Consecutive page text lines do not render choreography dividers between lines');
assert.equal(pageBlocksAudit.spliceOk, true, 'insertPageTextBlockAfter splices a new full-span page text block immediately after the active line');
assert.equal(pageBlocksAudit.droppedInColOk, true, 'Page text line blocks drop natively into Section Columns');
assert.equal(pageBlocksAudit.groupedOk, true, 'Selecting multiple page text line blocks and turning them into a Section succeeds');
assert.equal(pageBlocksAudit.gapHelperOk, true, 'Shared pageBandStepGap helper matches Page/Grid/Column layout gaps');

// Drag Preview & Card-Text Parity Static Invariant Guard (see /DRAG_PREVIEW_INVARIANTS.md)
const mainCssSrc = fs.readFileSync('public/css/main.css', 'utf8');
const interactionsSrc = fs.readFileSync('public/js/interactions.js', 'utf8');
assert.equal(fs.existsSync('DRAG_PREVIEW_INVARIANTS.md'), true, 'DRAG_PREVIEW_INVARIANTS.md must exist at workspace root');
assert.equal(/^\.node\.is-page-block\s*\{/m.test(mainCssSrc), true, '.node.is-page-block layout rules must NOT be scoped under #nodes so probe/ghost/slot match');
assert.equal(/^\.node\.is-page-block \.node-body\s*\{/m.test(mainCssSrc), true, '.node.is-page-block .node-body padding override must NOT be scoped under #nodes');
assert.equal(/\.drag-ghost \.node\.is-page-block\s*\{/.test(mainCssSrc), true, 'Drag ghost selector must target descendant .drag-ghost .node.is-page-block');
assert.equal(/\.freeform-drop-slot\.is-page-block-slot\s*\{/.test(mainCssSrc), true, 'Page text line drop slot must render frameless .is-page-block-slot preview');
assert.equal(interactionsSrc.includes('pageBandStepGap('), true, 'getGridBaseBands must use shared pageBandStepGap helper');
assert.equal(interactionsSrc.includes('ff-slot-preview-inner'), true, 'syncFreeformDropSlot must populate live .ff-slot-preview-inner');
assert.equal(interactionsSrc.includes("floorH ? `${floorH}px` : '0px'"), true, 'syncPreviewMeasuredHeights must use customHeight || 0 floor (never stale measuredHeights)');

console.log('Passed: Frameless Notion-style Page Text Line Blocks + Drag Preview & Card-Text Parity Invariants.');

// =========================================================================
// Suite 27: Card-Stylable Audio Blocks, Navigators, Templates & Catalog Filtering
// =========================================================================
const audioCardAudit = run(`(() => {
  const prevNodes = nodes;
  const prevLayout = settings.layout;
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings.layout = 'freeform';
  nodes = [];

  // 1. Create a standalone audio card and verify normalization defaults
  const aud = addFreeformMedia({
    mediaType: 'audio',
    src: 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=',
    title: 'Midnight Tape.mp3'
  }, 120, 140, { ensureVisible: false });
  const isAudioOk = isCanvasAudio(aud) && isCanvasMedia(aud);
  const defaultsOk = aud.media.navigator === 'bar' && aud.media.playStyle === 'soft' && aud.media.title === 'Midnight Tape.mp3';

  // 2. Apply full card styling (SVG shape, paper, dark fill, serif font, large size, sticker attachment)
  aud.style = {
    ...(aud.style || {}),
    shape: 'ticket',
    fill: '#1e1b2e',
    borderColor: '#f59e0b',
    borderWidth: 2,
    paper: 'dotgrid',
    font: 'serif',
    size: 18,
    bold: true
  };
  aud.attachments = [{ id: 'att_audio_1', category: 'sticker', type: 'ribbon-bow', anchor: 'tr', color: '#f59e0b' }];
  layout();
  const pos = positions[aud.id];
  const ticketHtml = cardMarkup(aud, pos, new Set([aud.id]));
  const fullCardChromeOk = ticketHtml.includes('cm-kind-audio') &&
    ticketHtml.includes('is-svg-shape') &&
    ticketHtml.includes('node-shape-svg') &&
    ticketHtml.includes('is-dark-fill') &&
    ticketHtml.includes('<pattern') &&
    ticketHtml.includes('font-family:') &&
    ticketHtml.includes('font-size:18px') &&
    ticketHtml.includes('cm-audio-play-btn') &&
    ticketHtml.includes('data-audio-title') &&
    ticketHtml.includes('card-att-sticker');

  // 3. Test all 7 navigator variants & play button styles via insertCardItem
  const navResults = {};
  for (const navId of ['bar', 'waveform', 'minimal', 'editorial', 'vinyl', 'vinyl-sleeve', 'none']) {
    insertCardItem(aud, { kind: 'audio-nav', value: navId }, -1, false);
    layout();
    const h = cardMarkup(aud, positions[aud.id], new Set());
    navResults[navId] = aud.media.navigator === navId && (
      navId === 'none'
        ? !h.includes('cm-audio-nav') && h.includes('cm-audio-play-btn')
        : navId === 'editorial'
          ? h.includes('card-audio-player') && h.includes('is-standalone-editorial')
          : navId === 'vinyl'
            ? h.includes('cm-vinyl-player') && h.includes('is-standalone-vinyl')
            : navId === 'vinyl-sleeve'
              ? h.includes('cm-vs-player') && h.includes('is-standalone-vinyl-sleeve')
              : h.includes('cm-audio-nav is-' + navId)
    );
  }
  insertCardItem(aud, { kind: 'audio-play-style', value: 'solid' }, -1, false);
  const playStyleOk = aud.media.playStyle === 'solid' &&
    cardMarkup(aud, positions[aud.id], new Set()).includes('play-style-solid');

  // 4. Test audio-only templates + regular card template preservation
  const audioOnlyTpls = CARD_TEMPLATES.filter(t => t && t.audioOnly);
  const nonAudioTpls = CARD_TEMPLATES.filter(t => t && !t.audioOnly);
  const origSrc = aud.media.src;
  const waveTpl = CARD_TEMPLATES.find(t => t.id === 'audio-waveform');
  fillCardTemplate(aud, waveTpl);
  const audioTplOk = isCanvasAudio(aud) &&
    aud.media.src === origSrc &&
    aud.media.navigator === 'waveform' &&
    aud.media.playStyle === 'solid' &&
    (!aud.blocks || aud.blocks.length === 0);

  // Applying a regular non-audio template to an audio node applies visual style only (no unrelated blocks)
  const regularTpl = nonAudioTpls.find(t => t.category === 'planners' || t.category === 'notes') || nonAudioTpls[0];
  fillCardTemplate(aud, regularTpl);
  const regularTplPreservesAudioOk = isCanvasAudio(aud) &&
    aud.media.src === origSrc &&
    (!aud.blocks || aud.blocks.length === 0);

  // 5. Inner card el-audio block renders the interactive editorial player immediately (not a broken placeholder)
  const card = addFreeformCard(520, 140, { title: 'Podcast Notes', edit: false, ensureVisible: false });
  insertCardItem(card, { kind: 'custom-block', blockKind: 'audio' }, -1, false);
  layout();
  const cardHtml = cardMarkup(card, positions[card.id], new Set());
  const innerAudioBlk = (card.blocks || []).find(b => b.kind === 'audio');
  const innerAudioOk = Boolean(innerAudioBlk) &&
    cardHtml.includes('card-audio-player') &&
    cardHtml.includes('data-audio-act="play"') &&
    cardHtml.includes('data-audio-act="cycle-nav"') &&
    !cardHtml.includes('card-audio-source-bar');

  // 6. Verify picker catalogs for audio controls
  const catalogArraysOk = Array.isArray(PICKER_AUDIO_NAVIGATORS) && PICKER_AUDIO_NAVIGATORS.length === 7 &&
    Array.isArray(PICKER_AUDIO_PLAY_STYLES) && PICKER_AUDIO_PLAY_STYLES.length === 5 &&
    audioOnlyTpls.length >= 8 &&
    nonAudioTpls.every(t => !t.audioOnly);

  nodes = prevNodes;
  settings.layout = prevLayout;
  workspaceMode = prevMode;
  layout();

  return {
    isAudioOk,
    defaultsOk,
    fullCardChromeOk,
    allNavsOk: Object.values(navResults).every(Boolean),
    playStyleOk,
    audioTplOk,
    regularTplPreservesAudioOk,
    innerAudioOk,
    catalogArraysOk
  };
})()`);

assert.equal(audioCardAudit.isAudioOk, true, 'Standalone audio node must satisfy isCanvasAudio and isCanvasMedia');
assert.equal(audioCardAudit.defaultsOk, true, 'Standalone audio node defaults to bar navigator, soft play style, and filename title');
assert.equal(audioCardAudit.fullCardChromeOk, true, 'Standalone audio card must render full card chrome (SVG shape, paper, dark-fill contrast, typography, attachments)');
assert.equal(audioCardAudit.allNavsOk, true, 'All 6 audio navigators (bar, waveform, minimal, editorial, vinyl, none) must render properly');
assert.equal(audioCardAudit.playStyleOk, true, 'insertCardItem audio-play-style must update play button style');
assert.equal(audioCardAudit.audioTplOk, true, 'Audio-only templates apply style + audioConfig while preserving audio source and keeping body clean');
assert.equal(audioCardAudit.regularTplPreservesAudioOk, true, 'Regular card templates preserve standalone audio media without injecting unrelated card blocks');
assert.equal(audioCardAudit.innerAudioOk, true, 'Inner card el-audio block renders the interactive editorial audio player without inline source bar');
assert.equal(audioCardAudit.catalogArraysOk, true, 'Audio catalog defines 6 navigators, 5 play styles, and >= 7 audioOnly templates');
assert.equal(mainCssSrc.includes('.node.is-canvas-media:not(.cm-kind-audio)'), true, 'Canvas media CSS reset must exclude .cm-kind-audio so audio inherits full .node card styles');
console.log('Passed: Card-Stylable Audio Blocks, Navigators, Templates & Catalog Filtering.');

// =========================================================================
// Suite 28: Card Add-Button Icon, No Double-Click Card Insert, Draggable Toolbar Tables
// =========================================================================
const htmlSrc28 = fs.readFileSync('public/index.html', 'utf8');
const interactionsSrc28 = fs.readFileSync('public/js/interactions.js', 'utf8');

const addCardBtnMatch = htmlSrc28.match(/id="btn-freeform-add-card"[\s\S]*?<\/button>/);
assert.equal(Boolean(addCardBtnMatch), true, '#btn-freeform-add-card must exist');
assert.equal(addCardBtnMatch[0].includes('<rect'), true, '#btn-freeform-add-card must display a card icon (<rect>)');
assert.equal(addCardBtnMatch[0].includes('M10 4.2v11.6M4.2 10h11.6'), false, '#btn-freeform-add-card must NOT display the old + icon');
assert.equal(htmlSrc28.includes('Double-click anywhere on the canvas'), false, 'Empty-state hint must not instruct double-click to insert a card');
assert.equal(htmlSrc28.includes('id="btn-freeform-add-table"') && htmlSrc28.includes('data-ff-drag="table:basic"'), true, 'Toolbar must include draggable Table button');
assert.equal(htmlSrc28.includes('id="freeform-table-menu"') && htmlSrc28.includes('data-ff-drag="table:ledger"') && htmlSrc28.includes('data-ff-drag="table:schedule"'), true, 'Table menu must expose draggable basic, ledger, and schedule presets');
assert.equal(interactionsSrc28.includes("$('#viewport').addEventListener('dblclick'"), false, '#viewport dblclick handler inserting cards must be removed');
assert.equal(interactionsSrc28.includes("kind === 'table'"), true, 'beginToolbarFreeformDrag must support kind === table');

const toolbarTableAudit = run(`(() => {
  const prevNodes = nodes;
  const prevLayout = settings.layout;
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings.layout = 'freeform';
  nodes = [];

  const tBasic = addFreeformTable('basic', 100, 120, { ensureVisible: false });
  const tLedger = addFreeformTable('ledger', 460, 120, { ensureVisible: false });
  const tSched = addFreeformTable('schedule', 820, 120, { ensureVisible: false });
  layout();
  const hBasic = cardMarkup(tBasic, positions[tBasic.id], new Set());
  const hLedger = cardMarkup(tLedger, positions[tLedger.id], new Set());
  const hSched = cardMarkup(tSched, positions[tSched.id], new Set());

  const pageOk = (() => {
    workspaceMode = 'page';
    nodes = [];
    const root = ensurePageRoot(nodes);
    const pTbl = addFreeformTable('basic', 0, 0, { ensureVisible: false });
    return Boolean(pTbl && pTbl.parent === root.id && pTbl.table && pTbl.gridSpan === 'full');
  })();

  nodes = prevNodes;
  settings.layout = prevLayout;
  workspaceMode = prevMode;
  layout();

  return {
    basicOk: Boolean(tBasic.table && isStandaloneTable(tBasic) && hBasic.includes('is-standalone-table') && !hBasic.includes('node-head') && !hBasic.includes('node-title') && !hBasic.includes('under-header-preview')),
    ledgerOk: Boolean(tLedger.table && isStandaloneTable(tLedger) && tLedger.table.style === 'ledger' && hLedger.includes('TOTAL') && !hLedger.includes('node-head') && !hLedger.includes('under-header-preview')),
    schedOk: Boolean(tSched.table && isStandaloneTable(tSched) && tSched.table.style === 'schedule' && hSched.includes('MON') && !hSched.includes('node-head') && !hSched.includes('under-header-preview')),
    pageOk
  };
})()`);

assert.equal(toolbarTableAudit.basicOk, true, 'Basic standalone table renders pure frameless table without card header or Write-below prompt');
assert.equal(toolbarTableAudit.ledgerOk, true, 'Budget/ledger standalone table renders pure frameless table');
assert.equal(toolbarTableAudit.schedOk, true, 'Weekly schedule standalone table renders pure frameless table');
assert.equal(toolbarTableAudit.pageOk, true, 'addFreeformTable inserts full-span pure table inside Page mode');
assert.equal(/^\.node\.is-standalone-table\s*\{/m.test(mainCssSrc), true, '.node.is-standalone-table must NOT be scoped under #nodes so probe/ghost/slot match');
console.log('Passed: Card Add-Button Icon, No Double-Click Card Insert, Draggable Pure Frameless Tables.');

// =========================================================================
// Suite 29: Audio File Toolbar Redesign, Crop/Split, Layout Order & No Source Bar
// =========================================================================
const toolbarsSrc29 = fs.readFileSync('public/js/toolbars.js', 'utf8');
const htmlAudioGroupMatch = htmlSrc28.match(/data-float-group="audio"[\s\S]*?(?=<!-- Group 1)/);
assert.equal(Boolean(htmlAudioGroupMatch), true, 'Audio floating toolbar group must exist');
const audioGroupHtml = htmlAudioGroupMatch[0];
assert.equal(audioGroupHtml.includes('id="float-btn-audio-upload"'), true, 'Audio toolbar must include Upload icon button');
assert.equal(audioGroupHtml.includes('id="float-btn-audio-edit"'), true, 'Audio toolbar must include Edit Audio (crop/split) icon button');
assert.equal(audioGroupHtml.includes('id="float-btn-audio-layout"'), true, 'Audio toolbar must include Edit Component layout toggle button');
assert.equal(audioGroupHtml.includes('id="audio-style-drawer"'), true, 'Audio toolbar must include 3D styling carousel drawer');
assert.equal(audioGroupHtml.includes('data-audio-style-target="card"'), true, 'Styling carousel must include Entire Card slot');
assert.equal(audioGroupHtml.includes('data-audio-style-target="play"'), true, 'Styling carousel must include Play Button slot');
assert.equal(audioGroupHtml.includes('data-audio-style-target="nav"'), true, 'Styling carousel must include Navigator slot');
assert.equal(audioGroupHtml.includes('float-btn-cm-link'), false, 'Audio toolbar must not include old link button');
assert.equal(audioGroupHtml.includes('float-btn-cm-nav'), false, 'Audio toolbar must not include old Bar pill button');
assert.equal(audioGroupHtml.includes('float-btn-cm-caption'), false, 'Audio toolbar must not include old caption/clear button');

// Verify icon-only rule on audio floating toolbar group & audio edit strip action buttons
const stripTags = (s) => s.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim();
const checkNoButtonLabels = (block, name) => {
  const matches = block.match(/<(button|label)\b[^>]*>[\s\S]*?<\/\1>/g) || [];
  for (const m of matches) {
    const txt = stripTags(m);
    assert.equal(txt, '', `${name} control must be icon-only (no text label), found: "${txt}"`);
  }
};
checkNoButtonLabels(audioGroupHtml, 'Audio floating toolbar');

// Symmetrical carousel & shared controller checks
assert.equal(htmlSrc28.includes('<span class="sel-drawer-slot is-anchor" data-drawer-slot="play">'), true, '#audio-style-drawer middle slot (play) must be .is-anchor for symmetrical expansion');
assert.equal(mainCssSrc.includes('left: var(--bar-cx') && mainCssSrc.includes('translate3d(-50%, 0, 0)'), true, '#node-float-bar must center via --bar-cx + translate3d(-50%, 0, 0)');
assert.equal(toolbarsSrc29.includes("$$('#text-selection-toolbar .sel-inline-drawer, #node-float-bar .sel-inline-drawer')"), true, 'Carousel controller must unify #text-selection-toolbar and #node-float-bar');

// Unfolding Video-Style Audio Edit Strip inside #node-float-bar (replaces legacy #audio-edit-menu)
assert.equal(htmlSrc28.includes('id="audio-edit-menu"'), false, 'Legacy #audio-edit-menu popover must be removed');
const stripMatch = htmlSrc28.match(/id="audio-edit-strip"[\s\S]*?<div id="text-selection-toolbar"/);
assert.equal(Boolean(stripMatch), true, '#audio-edit-strip must exist inside #node-float-bar');
const stripHtml = stripMatch[0];
assert.equal(stripHtml.includes('id="audio-edit-start-lbl"'), true, '#audio-edit-start-lbl must sit inside start handle');
assert.equal(stripHtml.includes('id="audio-edit-split-lbl"'), true, '#audio-edit-split-lbl must sit inside split marker');
assert.equal(stripHtml.includes('id="audio-edit-end-lbl"'), true, '#audio-edit-end-lbl must sit inside end handle');
assert.equal(stripHtml.includes('id="audio-edit-total-lbl"'), true, '#audio-edit-total-lbl must exist for true trimmed duration');
assert.equal(stripHtml.includes('id="audio-edit-split-seams"'), true, '#audio-edit-split-seams must exist');
assert.equal(stripHtml.includes('id="audio-split-jump-btn"'), true, '#audio-split-jump-btn must exist');
const editActionsMatch = stripHtml.match(/class="ls-trim-actions audio-edit-actions"[\s\S]*?<\/div>/);
assert.equal(Boolean(editActionsMatch), true, '.audio-edit-actions must exist');
checkNoButtonLabels(editActionsMatch[0], '#audio-edit-strip actions');

// Sleek selection browsers matching #shadow-submenu
const playMenuMatch = htmlSrc28.match(/id="audio-play-style-menu"[\s\S]*?(?=id="audio-nav-style-menu")/);
const navMenuMatch = htmlSrc28.match(/id="audio-nav-style-menu"[\s\S]*?(?=id="fill-submenu")/);
assert.equal(Boolean(playMenuMatch && playMenuMatch[0].includes('sleek-browser-panel') && playMenuMatch[0].includes('shadow-grid') && !playMenuMatch[0].includes('swatch-grid')), true, '#audio-play-style-menu must match sleek #shadow-submenu style-only browser pattern');
assert.equal(Boolean(navMenuMatch && navMenuMatch[0].includes('sleek-browser-panel') && navMenuMatch[0].includes('shadow-grid') && !navMenuMatch[0].includes('swatch-grid') && navMenuMatch[0].includes('id="btn-audio-nav-toggle"')), true, '#audio-nav-style-menu must match sleek #shadow-submenu style-only browser pattern with toggle');
assert.equal(htmlSrc28.includes('id="shadow-submenu" class="dd-panel dd-sub sleek-browser-panel"'), true, '#shadow-submenu must share .sleek-browser-panel class');

// #card-menu extra audio buttons
const cardMenuMatch = htmlSrc28.match(/id="card-menu"[\s\S]*?id="btn-card-text-sub"[\s\S]*?<\/button>/);
assert.equal(Boolean(cardMenuMatch && cardMenuMatch[0].includes('id="btn-card-templates-sub"')), true, '#card-menu must expose #btn-card-templates-sub and #btn-card-text-sub');

// Section button hidden in Freeform mode and single selection
assert.equal(toolbarsSrc29.includes('isPageMode() && selNodes.length > 1'), true, 'Section button must only appear in Page mode with multi-selection');

// Model + render checks: trim, split (2-way & 3-way chained links), play/nav colors, navEnabled/lastNavigator, componentOrder, no source bar
const audioToolbarAudit = run(`(() => {
  const prevNodes = nodes;
  const prevLayout = settings.layout;
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings.layout = 'freeform';
  nodes = [];

  const aud = addFreeformMedia({
    mediaType: 'audio',
    src: 'https://example.com/demo-track.mp3',
    title: 'Demo Track'
  }, 100, 120, { ensureVisible: false });
  aud.media.duration = 120;

  // Trim
  updateAudioTrim(aud.id, 15, 75);
  const trimOk = aud.media.trimStart === 15 && aud.media.trimEnd === 75;

  // Play & Nav custom colors + nav toggle off/on
  updateCanvasMedia(aud.id, {
    playStyle: 'solid',
    playBtnBg: '#112233',
    playBtnColor: '#ffffff',
    playBtnAccent: '#ff5500',
    navigator: 'waveform',
    lastNavigator: 'waveform',
    navEnabled: false,
    navColor: '#22aa88',
    navBgColor: '#eef2f5',
    navThumbColor: '#000000',
    componentOrder: ['nav', 'title', 'play']
  });
  layout();
  const hNavOff = cardMarkup(aud, positions[aud.id], new Set());
  const navOffOk = hNavOff.includes('audio-nav-none') && !hNavOff.includes('cm-audio-nav') && !hNavOff.includes('card-audio-source-bar');

  updateCanvasMedia(aud.id, { navEnabled: true });
  layout();
  const hNavOn = cardMarkup(aud, positions[aud.id], new Set());
  const navOnOk = hNavOn.includes('audio-nav-waveform') &&
    hNavOn.includes('cm-audio-nav is-waveform') &&
    hNavOn.includes('play-style-solid') &&
    hNavOn.includes('has-custom-play-colors') &&
    hNavOn.includes('--play-btn-bg:#112233') &&
    hNavOn.includes('has-custom-nav-colors') &&
    hNavOn.includes('--nav-color:#22aa88') &&
    hNavOn.includes('is-nav-first') &&
    hNavOn.includes('data-audio-comp="nav"') &&
    hNavOn.includes('data-audio-comp="title"') &&
    hNavOn.includes('data-audio-comp="play"') &&
    hNavOn.indexOf('data-audio-comp="nav"') < hNavOn.indexOf('data-audio-comp="play"') &&
    !hNavOn.includes('card-audio-source-bar');

  // Component order normalization rejects invalid/duplicate entries
  const badOrder = normalizeAudioComponentOrder(['title', 'bogus', 'title']);
  const orderNormOk = JSON.stringify(badOrder) === JSON.stringify(['title', 'play', 'nav']);

  // Split into 2 audio clips + bidirectional splitLinks
  const beforeCount = nodes.length;
  const splitRes1 = splitAudioNode(aud.id, 45);
  const clipA = node(aud.id);
  const clipB = splitRes1 ? node(splitRes1.second.id) : null;
  const split2WayOk = Boolean(splitRes1 && clipA && clipB && nodes.length === beforeCount + 1 &&
    clipA.media.trimStart === 15 && clipA.media.trimEnd === 45 &&
    clipB.media.trimStart === 45 && clipB.media.trimEnd === 75 &&
    clipA.media.splitGroupId && clipA.media.splitGroupId === clipB.media.splitGroupId &&
    clipA.media.splitLinks.some(l => l.targetId === clipB.id && l.at === 45 && l.side === 'right') &&
    clipB.media.splitLinks.some(l => l.targetId === clipA.id && l.at === 45 && l.side === 'left'));

  // Split Clip A again at 30 -> Clip B's left link at 45 must repoint from Clip A to new middle Clip C!
  const splitRes2 = clipA ? splitAudioNode(clipA.id, 30) : null;
  const clipAAfter = node(aud.id);
  const clipC = splitRes2 ? node(splitRes2.second.id) : null;
  const clipBAfter = clipB ? node(clipB.id) : null;
  const split3WayOk = Boolean(splitRes2 && clipAAfter && clipC && clipBAfter && nodes.length === beforeCount + 2 &&
    clipAAfter.media.trimStart === 15 && clipAAfter.media.trimEnd === 30 &&
    clipC.media.trimStart === 30 && clipC.media.trimEnd === 45 &&
    clipAAfter.media.splitLinks.some(l => l.targetId === clipC.id && l.at === 30 && l.side === 'right') &&
    clipC.media.splitLinks.some(l => l.targetId === clipAAfter.id && l.at === 30 && l.side === 'left') &&
    clipC.media.splitLinks.some(l => l.targetId === clipBAfter.id && l.at === 45 && l.side === 'right') &&
    clipBAfter.media.splitLinks.some(l => l.targetId === clipC.id && l.at === 45 && l.side === 'left'));

  nodes = prevNodes;
  settings.layout = prevLayout;
  workspaceMode = prevMode;
  layout();

  return { trimOk, navOffOk, navOnOk, orderNormOk, split2WayOk, split3WayOk };
})()`);

assert.equal(audioToolbarAudit.trimOk, true, 'updateAudioTrim persists trimStart/trimEnd');
assert.equal(audioToolbarAudit.navOffOk, true, 'navEnabled=false hides navigator without rendering .card-audio-source-bar');
assert.equal(audioToolbarAudit.navOnOk, true, 'Custom play/nav colors, nav restore, and componentOrder (.is-nav-first) render correctly');
assert.equal(audioToolbarAudit.orderNormOk, true, 'normalizeAudioComponentOrder deduplicates and completes order');
assert.equal(audioToolbarAudit.split2WayOk, true, 'splitAudioNode creates two trimmed audio clips with bidirectional splitLinks');
assert.equal(audioToolbarAudit.split3WayOk, true, '3-way split repoints neighboring clip splitLinks cleanly');

// Component editor uses pickup-surface lift UI (no dashed outline borders)
const interactionsSrc29 = fs.readFileSync('public/js/interactions.js', 'utf8');
assert.equal(interactionsSrc29.includes('audio-comp-drag-ghost') && interactionsSrc29.includes('highlightPickup(under)'), true, 'Component editor must use pickup-surface + .audio-comp-drag-ghost');
assert.equal(/\.node\.is-audio-edit-layout[\s\S]*?outline\s*:\s*[^;]*dashed/.test(mainCssSrc), false, 'Component editor must NOT use dashed outlines');

// Dark UI theme coverage
assert.equal(mainCssSrc.includes(':root[data-ui-resolved="dark"] .sleek-browser-panel'), true, 'Dark UI styles must cover .sleek-browser-panel');
assert.equal(mainCssSrc.includes(':root[data-ui-resolved="dark"] .audio-edit-timeline'), true, 'Dark UI styles must cover .audio-edit-timeline');
assert.equal(mainCssSrc.includes(':root[data-ui-resolved="dark"] .audio-split-jump-btn'), true, 'Dark UI styles must cover .audio-split-jump-btn');
assert.equal(mainCssSrc.includes(':root[data-ui-resolved="dark"] .audio-comp-drag-ghost'), true, 'Dark UI styles must cover .audio-comp-drag-ghost');
assert.equal(mainCssSrc.includes(':root[data-ui-resolved="dark"] #node-float-bar .sel-carousel-drawer'), true, 'Dark UI styles must cover audio styling carousel');

console.log('Passed: Audio File Toolbar Redesign, Sleek Browsers, Symmetrical Carousel, Unfolding Strip, Split Jump, Pickup Component Editor & Dark UI.');

// =========================================================================
// Suite 30: Checkbox Animation Selector & Nougat Sparkle Integration
// =========================================================================
const nougatAssetFile = 'public/assets/aistudio/Nougat_7f49b148.json';
assert.equal(fs.existsSync(nougatAssetFile), true, 'Attached Nougat_7f49b148.json asset must exist in public/assets/aistudio/');
assert.equal(run('NOUGAT_CHECKBOX_ASSET_PATH'), '/assets/aistudio/Nougat_7f49b148.json');
assert.deepEqual(run('VALID_CHECK_ANIMS'), ['none', 'cb-sparkle', 'pop', 'draw', 'ripple', 'flip']);
const sparkleMeta = run("CHECK_ANIM_PRESETS['cb-sparkle']");
assert.equal(sparkleMeta.label, 'Sparkle');
assert.equal(sparkleMeta.sourceAsset, '/assets/aistudio/Nougat_7f49b148.json');
assert.equal(sparkleMeta.stiffness, 320);
assert.equal(sparkleMeta.damping, 26);
assert.equal(sparkleMeta.accentColor, '#FF5A36');

// cleanSettings normalization & clamping
assert.equal(run("cleanSettings({}).checkAnim"), 'none');
assert.equal(run("cleanSettings({checkAnim:'cb-sparkle',checkStiffness:500,checkDamping:18}).checkAnim"), 'cb-sparkle');
assert.equal(run("cleanSettings({checkStiffness:500}).checkStiffness"), 500);
assert.equal(run("cleanSettings({checkStiffness:9999}).checkStiffness"), 1200);
assert.equal(run("cleanSettings({checkStiffness:1}).checkStiffness"), 20);
assert.equal(run("cleanSettings({checkDamping:999}).checkDamping"), 90);
assert.equal(run("cleanSettings({checkDamping:0}).checkDamping"), 2);
assert.equal(run("cleanSettings({checkAnim:'invalid-anim'}).checkAnim"), 'none');

// Node, container, and paragraph block normalization + rendering
const checkAnimAudit = run(`(() => {
  const prevNodes = structuredClone(nodes);
  const testCard = {
    id: 'check_anim_card',
    parent: 'root',
    title: 'Animated Checklist',
    style: { checkStyle: 'circle', checkAnim: 'cb-sparkle', checkStiffness: 420, checkDamping: 22 },
    blocks: [
      { id: 'ca_list', kind: 'container', listType: 'check', checkAnim: 'cb-sparkle', checkStiffness: 320, checkDamping: 26, title: '', flow: 'vertical', collapsed: false, children: ['ca_item1', 'ca_item2'] },
      { id: 'ca_item1', kind: 'textbox', paragraph: true, lineType: 'check', done: true, text: 'Sparkle task', html: '', checkAnim: 'cb-sparkle', checkStiffness: 320, checkDamping: 26 },
      { id: 'ca_item2', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: 'Ripple task', html: '', checkAnim: 'ripple', checkStiffness: 340, checkDamping: 24 }
    ]
  };
  normalizeNode(testCard);
  nodes.push(testCard);

  const effCard = effectiveStyle(testCard);
  const html = cardMarkup(testCard, { x: 0, y: 0, width: 260, height: 140, side: 1 }, new Set());
  const sparkleSvg = renderCheckboxSVG('square', 'none', true, '', 'cb-sparkle');
  const rippleSvg = renderCheckboxSVG('circle', 'none', true, '#2563eb', 'ripple');

  nodes = prevNodes;
  return {
    cardAnim: effCard.checkAnim,
    cardStiff: effCard.checkStiffness,
    cardDamp: effCard.checkDamping,
    blk1Anim: testCard.blocks[1].checkAnim,
    blk2Anim: testCard.blocks[2].checkAnim,
    hasSparkleBurst: sparkleSvg.includes('cb-sparkle-burst') && sparkleSvg.includes('#FF5A36') && sparkleSvg.includes('pathLength="1"'),
    hasRippleRing: rippleSvg.includes('cb-ripple-ring') && rippleSvg.includes('stroke="#2563eb"'),
    htmlHasSparkleAttr: html.includes('data-check-anim="cb-sparkle"') && html.includes('data-check-stiffness="320"') && html.includes('data-check-damping="26"'),
    htmlHasRippleAttr: html.includes('data-check-anim="ripple"')
  };
})()`);

assert.equal(checkAnimAudit.cardAnim, 'cb-sparkle');
assert.equal(checkAnimAudit.cardStiff, 420);
assert.equal(checkAnimAudit.cardDamp, 22);
assert.equal(checkAnimAudit.blk1Anim, 'cb-sparkle');
assert.equal(checkAnimAudit.blk2Anim, 'ripple');
assert.equal(checkAnimAudit.hasSparkleBurst, true, 'renderCheckboxSVG cb-sparkle includes sparkle burst and mark path');
assert.equal(checkAnimAudit.hasRippleRing, true, 'renderCheckboxSVG ripple includes ripple ring');
assert.equal(checkAnimAudit.htmlHasSparkleAttr, true, 'Rendered card checklist includes Nougat sparkle data attributes');
assert.equal(checkAnimAudit.htmlHasRippleAttr, true, 'Per-item checkAnim override renders cleanly');

// UI & CSS contract checks
const indexHtmlSrc30 = fs.readFileSync('public/index.html', 'utf8');
assert.equal(indexHtmlSrc30.includes('id="check-anim-grid"') && indexHtmlSrc30.includes('data-check-anim="cb-sparkle"'), true, 'index.html must include #check-anim-grid with cb-sparkle preset');
assert.equal(indexHtmlSrc30.includes('/assets/aistudio/Nougat_7f49b148.json'), true, 'index.html must reference /assets/aistudio/Nougat_7f49b148.json directly');
assert.equal(indexHtmlSrc30.includes('id="check-stiffness-range"') && indexHtmlSrc30.includes('id="check-damping-range"'), true, 'index.html must include spring stiffness and damping controls');
for (const sleekId of ['check-submenu', 'bullet-submenu', 'number-submenu', 'fill-submenu', 'outline-submenu', 'shape-submenu', 'shadow-submenu']) {
  const re = new RegExp(`id="${sleekId}"[^>]*class="[^"]*sleek-browser-panel`);
  assert.equal(re.test(indexHtmlSrc30), true, `#${sleekId} must share .sleek-browser-panel styling`);
}
assert.equal(mainCssSrc.includes('.sleek-browser-panel .check-opt'), true, 'Unified sleek tile rules must cover .check-opt');
assert.equal(mainCssSrc.includes(':root[data-ui-resolved="dark"] .check-anim-opt'), true, 'Dark UI styles must cover .check-anim-opt');
assert.equal(mainCssSrc.includes(':root[data-ui-resolved="dark"] .sleek-browser-panel .check-opt.active'), true, 'Dark UI styles must cover sleek .check-opt.active');

console.log('Passed: Checkbox Animation Selector, Nougat Sparkle Asset Integration, Spring Physics & Dark UI.');

// =========================================================================
// Suite 31: Image Gallery & Interactive 3D Card Stack
// =========================================================================
assert.equal(run('VALID_MEDIA_TYPES').includes('gallery'), true, 'VALID_MEDIA_TYPES must include gallery');
assert.deepEqual(run('VALID_GALLERY_LAYOUTS'), ['stack', 'grid', 'carousel', 'accordion']);

const galleryAudit = run(`(() => {
  const prevNodes = nodes;
  const prevLayout = settings.layout;
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings.layout = 'freeform';
  nodes = [];

  // Deterministic rotation checks (string id, numeric id, preset fallback)
  const rotStrA = getDeterministicCardStackRotation(0, 'card-0');
  const rotStrB = getDeterministicCardStackRotation(0, 'card-0');
  const rotNum = getDeterministicCardStackRotation(1, 42);
  const rotPreset = getDeterministicCardStackRotation(2);
  const rotOk = rotStrA === rotStrB && rotStrA >= -5 && rotStrA <= 5 &&
    rotNum >= -5 && rotNum <= 5 && rotPreset === -2.8;

  // Empty gallery placeholder
  const emptyGal = addFreeformMedia({ mediaType: 'gallery' }, 100, 120, { ensureVisible: false });
  layout();
  const emptyHtml = cardMarkup(emptyGal, positions[emptyGal.id], new Set());
  const emptyOk = isCanvasGallery(emptyGal) && emptyGal.media.items.length === 0 &&
    emptyHtml.includes('cm-kind-gallery') && emptyHtml.includes('cm-empty') && emptyHtml.includes('Upload Photos');

  // Add multiple photos
  const imgA = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const imgB = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const imgC = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
  addImagesToCanvasGallery(emptyGal.id, [
    { src: imgA, caption: 'First Frame', color: '#2c2018' },
    { src: imgB, caption: 'Second Frame', color: '#2a2418' },
    { src: imgC, caption: 'Third Frame', color: '#1c2a24' }
  ]);
  const populated = node(emptyGal.id);
  layout();
  const stackHtml = cardMarkup(populated, positions[populated.id], new Set());
  const stackOk = populated.media.items.length === 3 &&
    populated.media.src === imgA &&
    stackHtml.includes('cm-stack-stage') &&
    stackHtml.includes('data-stack-card="top"') &&
    stackHtml.includes('1 / 3') &&
    stackHtml.includes('First Frame') &&
    stackHtml.includes('rotateZ(');

  // Cycle card stack forward & backward
  const firstId = populated.media.items[0].id;
  cycleGalleryStackCard(populated.id, 0, { delta: 1 });
  const afterNext = node(populated.id).media.items;
  const cycleNextOk = afterNext[2].id === firstId && afterNext[0].caption === 'Second Frame';
  cycleGalleryStackCard(populated.id, 0, { delta: -1 });
  const afterPrev = node(populated.id).media.items;
  const cyclePrevOk = afterPrev[0].id === firstId;

  // Grid (Bento) & Carousel rendering
  updateCanvasMedia(populated.id, { galleryLayout: 'grid' });
  layout();
  const gridHtml = cardMarkup(node(populated.id), positions[populated.id], new Set());
  const gridOk = gridHtml.includes('cm-gallery-grid') && gridHtml.includes('is-hero') && gridHtml.includes('3 photos');

  updateCanvasMedia(populated.id, { galleryLayout: 'carousel' });
  setGalleryActiveIndex(populated.id, 1);
  layout();
  const carHtml = cardMarkup(node(populated.id), positions[populated.id], new Set());
  const carOk = carHtml.includes('cm-car-stage') && carHtml.includes('cm-car-thumbs') && carHtml.includes('2 / 3');

  // Accordion Gallery layout, prop clamping, sizing & markup
  updateCanvasMedia(populated.id, {
    galleryLayout: 'accordion',
    accordionExpandRatio: 1.5, // should clamp to 0.9
    accordionTilt: 99, // should clamp to 20
    accordionParallax: -2, // should clamp to 0
    accordionGap: 10,
    accordionOrientation: 'horizontal',
    accordionGrayscale: true,
    accordionLabels: true
  });
  setGalleryActiveIndex(populated.id, 2);
  layout();
  const accNode = node(populated.id);
  const accSizeH = nodeSize(accNode);
  const accHtml = cardMarkup(accNode, positions[populated.id], new Set());
  const accClampOk = accNode.media.accordionExpandRatio === 0.9 &&
    accNode.media.accordionTilt === 20 &&
    accNode.media.accordionParallax === 0;
  const accHtmlOk = accHtml.includes('cm-gallery-shell is-accordion') &&
    accHtml.includes('ag-panel') &&
    accHtml.includes('ag-panel--active') &&
    accHtml.includes('ag-panel__media') &&
    accHtml.includes('ag-panel__overlay') &&
    accHtml.includes('ag-panel__bar') &&
    accHtml.includes('ag-panel__text') &&
    accHtml.includes('data-gal-act="acc-select"') &&
    accHtml.includes('data-gal-act="acc-orient"') &&
    accHtml.includes('data-gal-act="acc-gray"') &&
    accHtml.includes('3 / 3') &&
    accHtml.includes('Third Frame') &&
    !accHtml.includes('picsum.photos');
  updateCanvasMedia(populated.id, { accordionOrientation: 'vertical' });
  if (node(populated.id).style) { delete node(populated.id).style.customWidth; delete node(populated.id).style.customHeight; }
  const accSizeV = nodeSize(node(populated.id));
  const accOrientOk = accSizeH.width > accSizeH.height && accSizeV.height > accSizeV.width;

  // Empty Accordion Gallery renders 5 interactive placeholder panels instead of generic box
  const emptyAcc = addFreeformMedia({ mediaType: 'gallery', galleryLayout: 'accordion' }, 80, 320, { ensureVisible: false });
  layout();
  const emptyAccHtml = cardMarkup(emptyAcc, positions[emptyAcc.id], new Set());
  const emptyAccOk = emptyAccHtml.includes('is-empty-accordion') &&
    (emptyAccHtml.match(/data-gal-act="acc-select"/g) || []).length === 5 &&
    emptyAccHtml.includes('Drop photos');

  // Dropping Accordion Gallery onto a regular card never creates a blank textbox
  const plainCard = addFreeformCard(700, 320);
  const prevBlkLen = (node(plainCard.id).blocks || []).length;
  applyDroppedElement(plainCard.id, { kind: 'custom-block', blockKind: 'gallery', galleryLayout: 'accordion' }, -1);
  const noTextboxDropOk = (node(plainCard.id).blocks || []).length === prevBlkLen;

  // Element Library registration
  const libOk = Array.isArray(ELEMENT_LIBRARY_SECTIONS) &&
    ELEMENT_LIBRARY_SECTIONS.some(sec => Array.isArray(sec.items) && sec.items.some(it => it.id === 'el-accordion-gallery' && it.galleryLayout === 'accordion'));

  // Reorder gallery items (forward, backward, follow activeIndex, reject no-op/bounds)
  const ordIds0 = node(populated.id).media.items.map(it => it.id);
  updateCanvasMedia(populated.id, { activeIndex: 0 }, { skipHistory: true });
  const movedFwd = reorderGalleryItems(populated.id, 0, 2);
  const afterFwd = node(populated.id);
  const fwdOk = movedFwd === true &&
    afterFwd.media.items[2].id === ordIds0[0] &&
    afterFwd.media.items[0].id === ordIds0[1] &&
    afterFwd.media.activeIndex === 2;
  const movedBack = reorderGalleryItems(populated.id, 2, 0);
  const afterBack = node(populated.id);
  const backOk = movedBack === true &&
    afterBack.media.items[0].id === ordIds0[0] &&
    afterBack.media.activeIndex === 0;
  const rejectNoop = reorderGalleryItems(populated.id, 1, 1) === false &&
    reorderGalleryItems(populated.id, -1, 1) === false &&
    reorderGalleryItems(populated.id, 0, 99) === false;
  const reorderOk = fwdOk && backOk && rejectNoop;

  // Remove item
  const removeTargetId = node(populated.id).media.items[1].id;
  removeGalleryItem(populated.id, removeTargetId);
  const removeOk = node(populated.id).media.items.length === 2;

  // Single photo -> Gallery conversion
  const singlePhoto = addFreeformMedia({ mediaType: 'image', src: imgA, caption: 'Solo' }, 480, 120, { ensureVisible: false });
  convertPhotoToGallery(singlePhoto.id, 'stack');
  const converted = node(singlePhoto.id);
  const convertOk = isCanvasGallery(converted) && converted.media.items.length === 1 && converted.media.items[0].src === imgA;

  // Drop spec fallback
  const blockSpec = mediaNodeToCardBlockSpec(node(populated.id), 260);
  const specOk = Boolean(blockSpec && blockSpec.blockKind === 'image' && blockSpec.mediaData?.src);

  nodes = prevNodes;
  settings.layout = prevLayout;
  workspaceMode = prevMode;
  layout();

  return { rotOk, emptyOk, stackOk, cycleNextOk, cyclePrevOk, gridOk, carOk, accClampOk, accHtmlOk, accOrientOk, emptyAccOk, noTextboxDropOk, libOk, reorderOk, removeOk, convertOk, specOk };
})()`);

assert.equal(galleryAudit.rotOk, true, 'getDeterministicCardStackRotation produces deterministic [-5, 5] deg offsets');
assert.equal(galleryAudit.emptyOk, true, 'Empty gallery node renders upload/dropzone placeholder');
assert.equal(galleryAudit.stackOk, true, 'Card Stack mode renders stacked 3D layers with rotateZ, scale, top card, and caption');
assert.equal(galleryAudit.cycleNextOk, true, 'cycleGalleryStackCard forward moves top card to back');
assert.equal(galleryAudit.cyclePrevOk, true, 'cycleGalleryStackCard backward restores last card to front');
assert.equal(galleryAudit.gridOk, true, 'Grid mode renders Bento photo grid with hero spotlight tile');
assert.equal(galleryAudit.carOk, true, 'Carousel mode renders active hero frame, thumbnails, and active counter');
assert.equal(galleryAudit.accClampOk, true, 'Accordion Gallery clamps ratio, tilt, and parallax props');
assert.equal(galleryAudit.accHtmlOk, true, 'Accordion Gallery renders panels, active state, parallax media, overlay, label bar/text, controls, and no external sample URLs');
assert.equal(galleryAudit.accOrientOk, true, 'Accordion Gallery switches natural dimensions between horizontal and vertical');
assert.equal(galleryAudit.emptyAccOk, true, 'Empty Accordion Gallery renders 5 interactive placeholder panels');
assert.equal(galleryAudit.noTextboxDropOk, true, 'Dropping Accordion Gallery onto a regular card never inserts a blank textbox');
assert.equal(galleryAudit.libOk, true, 'Accordion Gallery is registered in ELEMENT_LIBRARY_SECTIONS');
assert.equal(galleryAudit.reorderOk, true, 'reorderGalleryItems reorders items, follows activeIndex, and rejects invalid/no-op moves');
assert.equal(galleryAudit.removeOk, true, 'removeGalleryItem cleanly removes item and clamps activeIndex');
assert.equal(galleryAudit.convertOk, true, 'convertPhotoToGallery upgrades single image into Card Stack gallery');
assert.equal(galleryAudit.specOk, true, 'mediaNodeToCardBlockSpec exports gallery cover image cleanly');

const htmlSrc31 = fs.readFileSync('public/index.html', 'utf8');
const interSrc31 = fs.readFileSync('public/js/interactions.js', 'utf8');
const toolSrc31 = fs.readFileSync('public/js/toolbars.js', 'utf8');
assert.equal(htmlSrc31.includes('data-insert-media="gallery"') && htmlSrc31.includes('data-ff-drag="media:gallery"'), true, 'Media menu must include draggable gallery/stack tile');
assert.equal(htmlSrc31.includes('id="float-btn-cm-to-gallery"') && htmlSrc31.includes('id="float-btn-cm-stack-tilt"'), true, 'Media float bar must expose gallery & stack tilt controls');
assert.equal(!htmlSrc31.includes('id="float-btn-cm-gallery-layout"') && !htmlSrc31.includes('id="float-btn-cm-fit"') && !htmlSrc31.includes('id="float-btn-cm-aspect"'), true, 'Media float bar omits gallery layout toggle, Fill toggle, and aspect ratio toggle');
assert.equal(toolSrc31.includes("label: 'Accordion Gallery'"), true, 'Toolbar must expose Accordion Gallery in Elements library');
assert.equal(htmlSrc31.includes('id="gallery-lightbox"') && !htmlSrc31.includes('id="gallery-lightbox-crop"'), true, 'index.html must include #gallery-lightbox dialog without duplicate crop button');
assert.equal(interSrc31.includes('rotateX(') && interSrc31.includes('rotateY(') && interSrc31.includes('addImageFilesToGalleryNode') && interSrc31.includes("act === 'acc-bg'"), true, 'interactions.js must implement 3D card drag tilt, multi-image gallery upload/drop, and accordion backdrop toggle');
assert.equal(toolSrc31.includes("act === 'cm-to-gallery'") && !toolSrc31.includes("act === 'cm-gallery-layout'") && !toolSrc31.includes("act === 'cm-fit'") && !toolSrc31.includes("act === 'cm-aspect'"), true, 'toolbars.js must keep photo conversion and remove gallery-layout/fit/aspect actions');
assert.equal(mainCssSrc.includes('perspective: 600px') && mainCssSrc.includes('transform-origin: 90% 90%') && mainCssSrc.includes('.gallery-lightbox') && mainCssSrc.includes('.is-frameless'), true, 'CSS must style 3D card stack perspective/origin, lightbox, and frameless accordion gallery');
assert.equal(mainCssSrc.includes('body.is-dark-canvas .cm-gallery-hud') && mainCssSrc.includes(':root[data-ui-resolved="dark"] .cm-gallery-hud'), true, 'CSS must support dark canvas and dark UI on gallery controls');

console.log('Passed: Image Gallery, Interactive 3D Card Stack Physics, Bento Grid, Carousel & Lightbox.');




// =========================================================================
// Suite 32: PNG Auto-Contain White Card Framing + Interactive Image Crop & Resize
// =========================================================================
const pngCropAudit = run(`(() => {
  const prevNodes = nodes;
  const prevLayout = settings.layout;
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings.layout = 'freeform';
  nodes = [];

  const pngData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const pngCropData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const jpgUrl = 'https://example.com/photo.jpg';

  const detectOk = isPngImageSrc(pngData) && isPngImageSrc('https://cdn.example.com/sticker.png?w=400') &&
    isPngImageSrc('/assets/logo.PNG') && !isPngImageSrc(jpgUrl);

  // Standalone PNG photo defaults to fit: contain and renders white card
  const pngNode = addFreeformMedia({ mediaType: 'image', src: pngData, caption: 'PNG Sticker' }, 100, 100, { ensureVisible: false });
  layout();
  const pngHtml = cardMarkup(pngNode, positions[pngNode.id], new Set());
  const photoPngOk = pngNode.media.fit === 'contain' &&
    pngHtml.includes('is-png') &&
    pngHtml.includes('is-card-white') &&
    pngHtml.includes('cm-fit-contain');

  // Gallery Card Stack with PNG item renders white #ffffff card & .is-png (without duplicate crop button)
  const galNode = addFreeformMedia({
    mediaType: 'gallery',
    galleryLayout: 'stack',
    items: [
      { src: pngData, caption: 'Transparent PNG', color: '#23262d' },
      { src: jpgUrl, caption: 'Standard JPG', color: '#2a2418' }
    ]
  }, 460, 100, { ensureVisible: false });
  layout();
  const stackPngHtml = cardMarkup(galNode, positions[galNode.id], new Set());
  const stackPngOk = stackPngHtml.includes('cm-stack-card is-png is-card-white') &&
    stackPngHtml.includes('background-color:#ffffff') &&
    !stackPngHtml.includes('data-gal-act="crop"');

  // Accordion Gallery optional dark backdrop toggle (cardless frameless mode)
  const accNode = addFreeformMedia({
    mediaType: 'gallery',
    galleryLayout: 'accordion',
    accordionBackdrop: false,
    items: [
      { src: jpgUrl, caption: 'One' },
      { src: jpgUrl, caption: 'Two' }
    ]
  }, 820, 100, { ensureVisible: false });
  layout();
  const accFramelessHtml = cardMarkup(node(accNode.id), positions[accNode.id], new Set());
  const accFramelessOk = accFramelessHtml.includes('is-frameless') &&
    accFramelessHtml.includes('data-ag-backdrop="0"') &&
    accFramelessHtml.includes('data-gal-act="acc-bg"') &&
    !accFramelessHtml.includes('data-gal-act="crop"');

  // applyImageCropEdit on gallery item (crop + resize + padding + reset)
  const item0 = node(galNode.id).media.items[0];
  applyImageCropEdit(galNode.id, {
    itemId: item0.id,
    nextSrc: pngCropData,
    origSrc: pngData,
    pad: 20,
    cardBg: 'white',
    width: 420,
    height: 310
  });
  const afterCrop = node(galNode.id);
  const cropApplyOk = afterCrop.media.items[0].src === pngCropData &&
    afterCrop.media.items[0].origSrc === pngData &&
    afterCrop.media.items[0].pad === 20 &&
    afterCrop.style.customWidth === 420 &&
    afterCrop.style.customHeight === 310;

  applyImageCropEdit(galNode.id, { itemId: item0.id, reset: true });
  const afterReset = node(galNode.id);
  const resetOk = afterReset.media.items[0].src === pngData && !afterReset.media.items[0].origSrc;

  // applyImageSplitEdit on gallery item replaces inline
  const splitGalOk = applyImageSplitEdit(galNode.id, {
    itemId: item0.id,
    pieces: [
      { src: pngData, width: 100, height: 100, row: 0, col: 0 },
      { src: pngCropData, width: 100, height: 100, row: 0, col: 1 }
    ],
    rowCuts: [],
    colCuts: [0.5]
  }) && node(galNode.id).media.items.length === 3 &&
    node(galNode.id).media.items[0].src === pngData &&
    node(galNode.id).media.items[1].src === pngCropData;

  // CSS crop fallback on external URL
  applyImageCropEdit(pngNode.id, {
    crop: { x: 0.1, y: 0.15, w: 0.7, h: 0.6, zoom: 1.4, rotate: 90, flipX: true },
    cardBg: 'white',
    pad: 16,
    width: 360,
    height: 260
  });
  layout();
  const fallbackHtml = cardMarkup(node(pngNode.id), positions[pngNode.id], new Set());
  const cssFallbackOk = fallbackHtml.includes('clip-path:inset(') &&
    fallbackHtml.includes('--cm-img-pad:16px') &&
    fallbackHtml.includes('rotate(90deg)');

  // applyImageSplitEdit on standalone photo creates positioned grid nodes
  const splitPhoto = addFreeformMedia({ mediaType: 'image', src: pngData, caption: 'Split Me' }, 120, 420, { ensureVisible: false });
  layout();
  const preSplitCount = nodes.length;
  const splitPhotoOk = applyImageSplitEdit(splitPhoto.id, {
    pieces: [
      { src: pngData, width: 150, height: 110, row: 0, col: 0 },
      { src: pngCropData, width: 150, height: 110, row: 0, col: 1 },
      { src: pngData, width: 150, height: 110, row: 1, col: 0 },
      { src: pngCropData, width: 150, height: 110, row: 1, col: 1 }
    ],
    rowCuts: [0.5],
    colCuts: [0.5]
  }) && nodes.length === preSplitCount + 3 && !node(splitPhoto.id);

  nodes = prevNodes;
  settings.layout = prevLayout;
  workspaceMode = prevMode;
  layout();
  return { detectOk, photoPngOk, stackPngOk, accFramelessOk, cropApplyOk, resetOk, splitGalOk, cssFallbackOk, splitPhotoOk };
})()`);
assert.equal(pngCropAudit.detectOk, true, 'isPngImageSrc accurately detects PNG data URIs and URLs');
assert.equal(pngCropAudit.photoPngOk, true, 'Standalone PNG photo defaults to fit: contain and renders white card surface');
assert.equal(pngCropAudit.stackPngOk, true, 'Card Stack PNG card forces white #ffffff surface and omits duplicate crop button');
assert.equal(pngCropAudit.accFramelessOk, true, 'Accordion Gallery supports frameless mode without card backdrop and exposes acc-bg button');
assert.equal(pngCropAudit.cropApplyOk, true, 'applyImageCropEdit updates cropped src, origSrc, padding, and node dimensions');
assert.equal(pngCropAudit.resetOk, true, 'applyImageCropEdit reset restores origSrc cleanly');
assert.equal(pngCropAudit.splitGalOk, true, 'applyImageSplitEdit replaces a gallery item inline with sliced pieces');
assert.equal(pngCropAudit.cssFallbackOk, true, 'CSS crop fallback applies clip-path, zoom/rotate, padding, and white card');
assert.equal(pngCropAudit.splitPhotoOk, true, 'applyImageSplitEdit splits standalone photo into positioned grid image nodes');

const htmlSrc32 = fs.readFileSync('public/index.html', 'utf8');
const interSrc32 = fs.readFileSync('public/js/interactions.js', 'utf8');
const toolSrc32 = fs.readFileSync('public/js/toolbars.js', 'utf8');
const renderSrc32 = fs.readFileSync('public/js/render.js', 'utf8');
assert.equal(htmlSrc32.includes('id="float-btn-cm-crop"') && htmlSrc32.includes('id="image-crop-modal"') && htmlSrc32.includes('id="icm-crop-box"') && htmlSrc32.includes('id="icm-undo"') && htmlSrc32.includes('id="icm-redo"') && htmlSrc32.includes('data-icm-act="close-save"'), true, 'index.html exposes single toolbar crop button and minimal #image-crop-modal with Undo/Redo and auto-save backdrop');
assert.equal(htmlSrc32.includes('id="icm-rotate"') && htmlSrc32.includes('id="icm-flip"') && htmlSrc32.includes('id="icm-tab-split"') && htmlSrc32.includes('id="icm-split-overlay"') && htmlSrc32.includes('id="icm-split-apply"'), true, 'index.html exposes unfolding rotate, flip, and interactive multi-split controls');
assert.equal(!renderSrc32.includes('data-gal-act="crop"') && !htmlSrc32.includes('data-glb-act="crop"'), true, 'Duplicate crop buttons are removed from all gallery HUDs and lightbox');
assert.equal(!htmlSrc32.includes('data-icm-act="apply"') && !htmlSrc32.includes('data-icm-aspect=') && !htmlSrc32.includes('id="icm-zoom"'), true, 'index.html omits Apply button, aspect chips, and extra sliders from minimal cropper');
assert.equal(interSrc32.includes('window.openImageCropModal') && interSrc32.includes('applyImageCropEdit') && interSrc32.includes('applyImageSplitEdit') && interSrc32.includes('undoCropEdit') && interSrc32.includes('redoCropEdit') && interSrc32.includes('__armGalleryReorder') && interSrc32.includes('moveGallerySourceElLive') && interSrc32.includes('scheduleStashEdgeAutoOpen'), true, 'interactions.js implements unfolding editor undo/redo, transform, multi-split, auto-save, live FLIP gallery rearrange, and shelf edge auto-open');
assert.equal(!interSrc32.includes('gal-drop-indicator') && !mainCssSrc.includes('.gal-drop-indicator'), true, 'Gallery rearrange uses live FLIP reflow instead of a drop line indicator');
assert.equal(toolSrc32.includes("act === 'cm-crop'"), true, 'toolbars.js dispatches cm-crop to openImageCropModal');
assert.equal(mainCssSrc.includes('.cm-stack-card.is-png') && mainCssSrc.includes('.image-crop-modal') && mainCssSrc.includes('.icm-fold-tray') && mainCssSrc.includes('.icm-split-line') && mainCssSrc.includes('.is-gal-detached') && mainCssSrc.includes('.is-gal-drop-target'), true, 'CSS styles PNG white cards, unfolding icon-only editor, draggable split dividers, live detached gallery slot, and cross-gallery drop target');

const galDragOutAudit = run(`(() => {
  const prevNodes = nodes;
  const prevStash = stashItems;
  const prevLayout = settings.layout;
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings.layout = 'freeform';
  nodes = [];
  stashItems = [];

  const imgA = 'https://example.com/a.jpg';
  const imgB = 'https://example.com/b.jpg';
  const gal1 = addFreeformMedia({ mediaType: 'gallery', galleryLayout: 'accordion', items: [{ src: imgA, caption: 'A' }, { src: imgB, caption: 'B' }] }, 100, 100, { ensureVisible: false });
  const gal2 = addFreeformMedia({ mediaType: 'gallery', galleryLayout: 'accordion', items: [{ src: imgB, caption: 'C' }] }, 560, 100, { ensureVisible: false });
  layout();

  // Pull image out to canvas
  const itemA = node(gal1.id).media.items[0];
  const popped = extractGalleryItemToCanvas(gal1.id, itemA.id, 300, 420);
  const popOk = Boolean(popped) && popped.media?.mediaType === 'image' && popped.media.src === imgA && node(gal1.id).media.items.length === 1;

  // Move remaining image into another gallery
  const itemB = node(gal1.id).media.items[0];
  const moveOk = moveGalleryItemToGallery(gal1.id, itemB.id, gal2.id) &&
    node(gal1.id).media.items.length === 0 &&
    node(gal2.id).media.items.length === 2;

  // Stash gallery image into Shelf
  const itemToStash = node(gal2.id).media.items[0];
  const stashed = stashGalleryItem(gal2.id, itemToStash.id);
  const stashOk = Boolean(stashed) && stashed.kind === 'media' && stashItems.length === 1 && node(gal2.id).media.items.length === 1;

  nodes = prevNodes;
  stashItems = prevStash;
  settings.layout = prevLayout;
  workspaceMode = prevMode;
  layout();
  return { popOk, moveOk, stashOk };
})()`);
assert.equal(galDragOutAudit.popOk, true, 'extractGalleryItemToCanvas pops gallery image onto canvas as standalone photo');
assert.equal(galDragOutAudit.moveOk, true, 'moveGalleryItemToGallery moves image from one gallery to another');
assert.equal(galDragOutAudit.stashOk, true, 'stashGalleryItem saves gallery image into the Holding Drawer shelf');
console.log('Passed: PNG Auto-Contain White Card Framing, Minimal Frameless Image Editor, Live Gallery Rearrange & Drag-Out.');

// =========================================================================
// Suite 33: Vinyl Mixer Audio Player Template
// =========================================================================
const vinylAudit = run(`(() => {
  const prevNodes = nodes;
  const prevLayout = settings.layout;
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings.layout = 'freeform';
  nodes = [];

  // 1. Check audio-vinyl template registration
  const vinylTpl = CARD_TEMPLATES.find(t => t && t.id === 'audio-vinyl');
  const tplOk = Boolean(vinylTpl) &&
    vinylTpl.audioOnly === true &&
    vinylTpl.audioConfig?.navigator === 'vinyl' &&
    vinylTpl.audioConfig?.playStyle === 'solid' &&
    vinylTpl.style?.align === 'center' &&
    PICKER_AUDIO_NAVIGATORS.some(n => n.id === 'vinyl' && n.label === 'Vinyl Mixer');

  // 2. Create audio node with multi-track playlist + apply audio-vinyl template
  const vNode = addFreeformMedia({
    mediaType: 'audio',
    title: 'Midnight Vinyl',
    artist: 'Clairo',
    src: 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA',
    duration: 215,
    loopMode: 'one',
    tracks: [
      { id: 't1', title: 'Midnight Vinyl', artist: 'Clairo', duration: 215, src: 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA' },
      { id: 't2', title: 'Soft Static', artist: 'Men I Trust', duration: 184, src: 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA' }
    ],
    activeTrackIndex: 0
  }, 320, 220, { ensureVisible: false });
  fillCardTemplate(vNode, vinylTpl);
  layout();
  const sz = nodeSize(vNode);
  const sizeOk = sz.width === 300 && sz.height >= 364;

  // 3. Render markup & verify peeking disc, 10x10 ScalesMixer, artist/track, seek bar, and loop-1 badge
  const h1 = cardMarkup(vNode, positions[vNode.id], new Set());
  const colMatches = h1.match(/data-vinyl-col="/g) || [];
  const dotMatches = h1.match(/data-vinyl-dot="/g) || [];
  const renderOk = h1.includes('cm-vinyl-player is-standalone-vinyl') &&
    h1.includes('cm-vinyl-mask') &&
    h1.includes('cm-vinyl-hole-inner') &&
    h1.includes('cm-vinyl-scales') &&
    colMatches.length === 10 &&
    dotMatches.length === 100 &&
    h1.includes('data-audio-artist') &&
    h1.includes('Clairo') &&
    h1.includes('Midnight Vinyl') &&
    h1.includes('1 / 2') &&
    h1.includes('data-audio-act="zoom-disc"') &&
    h1.includes('data-audio-act="loop-cycle"') &&
    h1.includes('mode-one');

  // 4. Switch activeTrackIndex + sync artist/title edits back to tracks[]
  updateCanvasMedia(vNode.id, { activeTrackIndex: 1 }, { skipHistory: true, silent: true });
  const switchedOk = vNode.media.activeTrackIndex === 1 &&
    vNode.media.title === 'Soft Static' &&
    vNode.media.artist === 'Men I Trust';

  updateCanvasMedia(vNode.id, { artist: 'Kiasmos', title: 'Blurred' }, { skipHistory: true, silent: true });
  const trackSyncOk = vNode.media.tracks[1].artist === 'Kiasmos' &&
    vNode.media.tracks[1].title === 'Blurred' &&
    vNode.media.loopMode === 'one' &&
    vNode.media.repeat === true;

  // 5. Embedded el-audio block inside a regular card supports navigator: 'vinyl' + loopMode
  const host = addFreeformCard(640, 220, { title: 'Listening Log', edit: false, ensureVisible: false });
  insertCardItem(host, {
    kind: 'custom-block',
    blockKind: 'audio',
    mediaData: {
      title: 'Tape Side B',
      artist: 'Nils Frahm',
      navigator: 'vinyl',
      loopMode: 'all'
    }
  }, -1, false);
  layout();
  const hostHtml = cardMarkup(host, positions[host.id], new Set());
  const embBlk = (host.blocks || []).find(b => b.kind === 'audio');
  const embeddedOk = Boolean(embBlk) &&
    embBlk.navigator === 'vinyl' &&
    embBlk.loopMode === 'all' &&
    embBlk.repeat === true &&
    hostHtml.includes('cm-vinyl-player is-embedded-vinyl') &&
    hostHtml.includes('Nils Frahm');

  nodes = prevNodes;
  settings.layout = prevLayout;
  workspaceMode = prevMode;
  layout();
  return { tplOk, sizeOk, renderOk, switchedOk, trackSyncOk, embeddedOk };
})()`);

assert.equal(vinylAudit.tplOk, true, 'audio-vinyl Vinyl Mixer template and picker entry must be registered');
assert.equal(vinylAudit.sizeOk, true, 'Vinyl Mixer standalone node defaults to 300x364+ portrait dimensions');
assert.equal(vinylAudit.renderOk, true, 'Vinyl Mixer renders peeking disc, spindle cutout, 10x10 (100 dots) ScalesMixer SVG, artist/title, playlist counter, and loop-1 badge');
assert.equal(vinylAudit.switchedOk, true, 'updateCanvasMedia activeTrackIndex switches active title, artist, cover, and source from tracks[]');
assert.equal(vinylAudit.trackSyncOk, true, 'Editing artist or title syncs back into the active tracks[] entry and preserves loopMode');
assert.equal(vinylAudit.embeddedOk, true, 'Embedded audio block supports navigator: vinyl and loopMode: all');

const htmlSrc33 = fs.readFileSync('public/index.html', 'utf8');
const interSrc33 = fs.readFileSync('public/js/interactions.js', 'utf8');
const toolSrc33 = fs.readFileSync('public/js/toolbars.js', 'utf8');
assert.equal(htmlSrc33.includes('data-audio-nav-preset="vinyl"'), true, 'index.html exposes Vinyl preset button in audio navigator menu');
assert.equal(htmlSrc33.includes('data-audio-nav-preset="vinyl-sleeve"'), true, 'index.html exposes Vinyl Sleeve preset button in audio navigator menu');
assert.equal(toolSrc33.includes("navId === 'vinyl'") && toolSrc33.includes("'editorial', 'vinyl'"), true, 'toolbars.js renders Vinyl Mixer live preview in navigator menu');
assert.equal(toolSrc33.includes("navId === 'vinyl-sleeve'"), true, 'toolbars.js renders Vinyl Sleeve live preview in navigator menu');

const vinylSleeveAudit = vm.runInContext(`(() => {
  const prevNodes = nodes;
  const prevLayout = settings.layout;
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings.layout = 'freeform';
  nodes = [];

  const tpl = CARD_TEMPLATES.find(t => t && t.id === 'audio-vinyl-sleeve');
  const tplOk = Boolean(tpl) &&
    tpl.audioOnly === true &&
    tpl.audioConfig?.navigator === 'vinyl-sleeve' &&
    PICKER_AUDIO_NAVIGATORS.some(n => n.id === 'vinyl-sleeve' && n.label === 'Vinyl Sleeve');

  const vsNode = addFreeformMedia({
    mediaType: 'audio',
    title: 'La Grange',
    artist: 'ZZ Top',
    src: 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'
  }, 240, 180, { ensureVisible: false });
  fillCardTemplate(vsNode, tpl);
  layout();
  const sz = nodeSize(vsNode);
  const sizeOk = sz.width === 290 && sz.height === 204;

  const h1 = cardMarkup(vsNode, positions[vsNode.id], new Set());
  const renderOk = h1.includes('cm-vs-player is-standalone-vinyl-sleeve') &&
    h1.includes('cm-vs-stage') &&
    h1.includes('cm-vs-cover') &&
    h1.includes('cm-vs-toggle play') &&
    h1.includes('cm-vs-play') &&
    h1.includes('cm-vs-pause') &&
    h1.includes('cm-vs-vinyl') &&
    h1.includes('cm-vs-vinyl-inner') &&
    h1.includes('cm-vs-shadow') &&
    h1.includes('data-audio-act="play"') &&
    h1.includes('data-audio-act="cover"') &&
    !h1.includes('http://') &&
    !h1.includes('id="vinyl"') &&
    !h1.includes('id="cover"');

  const host = addFreeformCard(640, 220, { title: 'Crate', edit: false, ensureVisible: false });
  insertCardItem(host, {
    kind: 'custom-block',
    blockKind: 'audio',
    mediaData: { title: 'Side A', navigator: 'vinyl-sleeve' }
  }, -1, false);
  layout();
  const hostHtml = cardMarkup(host, positions[host.id], new Set());
  const embeddedOk = hostHtml.includes('cm-vs-player is-embedded-vinyl-sleeve');

  nodes = prevNodes;
  settings.layout = prevLayout;
  workspaceMode = prevMode;
  layout();
  return { tplOk, sizeOk, renderOk, embeddedOk };
})()`, context);
assert.equal(vinylSleeveAudit.tplOk, true, 'audio-vinyl-sleeve template and picker entry must be registered');
assert.equal(vinylSleeveAudit.sizeOk, true, 'Vinyl Sleeve standalone node defaults to tight frameless 290x204 dimensions');
assert.equal(vinylSleeveAudit.renderOk, true, 'Vinyl Sleeve renders scoped cover, sliding play/pause overlay, grooved vinyl disc, amber label, shadow, and zero insecure external URLs');
assert.equal(vinylSleeveAudit.embeddedOk, true, 'Embedded audio block supports navigator: vinyl-sleeve');
assert.equal(interSrc33.includes("playBtn.classList.contains('cm-vs-toggle')") && interSrc33.includes('.cm-vs-vinyl'), true, 'interactions.js syncs Vinyl Sleeve play/pause/open/spin state without overwriting button markup');
assert.equal(
  interSrc33.includes('vinylZoomedSet') &&
  interSrc33.includes('connectVinylAudioAnalyser') &&
  interSrc33.includes('playVinylTransitionChime') &&
  interSrc33.includes('stepVinylScalesDOM') &&
  interSrc33.includes('beginAudioArtistEdit') &&
  interSrc33.includes('readDroppedAudioPlaylistToBlock') &&
  interSrc33.includes("act === 'zoom-disc'") &&
  interSrc33.includes("act === 'loop-cycle'"),
  true,
  'interactions.js implements vinyl disc zoom/spin physics, Web Audio ScalesMixer analyser, chimes, artist inline edit, multi-track drop, and loop cycle'
);
assert.equal(
  mainCssSrc.includes('.cm-vinyl-player') &&
  mainCssSrc.includes('.cm-vinyl-mask.is-zoomed') &&
  mainCssSrc.includes('.cm-vinyl-scales') &&
  mainCssSrc.includes('.cm-vinyl-ctrl.ctrl-loop.mode-one .loop-one') &&
  mainCssSrc.includes('.node.is-dark-fill .cm-vinyl-track'),
  true,
  'main.css defines Vinyl Mixer peeking disc, zoom transition, ScalesMixer SVG, loop-1 badge, and dark-fill styles'
);
console.log('Passed: Vinyl Mixer Audio Player Template.');

// =========================================================================
// Suite 34: Table Cell Containers (All Media Types, Move, Remap & Pop-Out)
// =========================================================================
const tableCellAudit = run(`(() => {
  const prevNodes = nodes;
  const prevLayout = settings.layout;
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings.layout = 'freeform';
  nodes = [];

  // Create standalone table (3x3)
  const tblNode = addFreeformCard(120, 120, { title: 'Media Table', edit: false, ensureVisible: false });
  tblNode.standaloneTable = true;
  tblNode.table = normalizeTableObject({
    rows: [
      ['Track', 'Visual', 'Docs'],
      ['Row 1', '', ''],
      ['Row 2', '', '']
    ]
  });

  // Create second standalone table (2x2) for cross-table move test
  const tblNode2 = addFreeformCard(640, 120, { title: 'Target Table', edit: false, ensureVisible: false });
  tblNode2.standaloneTable = true;
  tblNode2.table = normalizeTableObject({
    rows: [
      ['A', 'B'],
      ['', '']
    ]
  });

  const wavSrc = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  const pngSrc = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  // 1. Audio (Vinyl Mixer) node dropped into cell (1,0)
  const audNode = addFreeformMedia({
    mediaType: 'audio',
    title: 'Soft Static',
    artist: 'Men I Trust',
    navigator: 'vinyl',
    loopMode: 'one',
    src: wavSrc,
    tracks: [
      { id: 't1', title: 'Soft Static', artist: 'Men I Trust', duration: 184, src: wavSrc },
      { id: 't2', title: 'Numb', artist: 'Men I Trust', duration: 210, src: wavSrc }
    ],
    activeTrackIndex: 0
  }, 50, 50, { ensureVisible: false });

  const afterAud = applyMediaNodeDropToTableCell(nodes, [audNode.id], tblNode.id, 'table', 1, 0);
  nodes = afterAud;
  const audItems = node(tblNode.id).table.cellItems['1:0'] || [];
  const audItem = audItems[0];
  const audDropOk = !node(audNode.id) &&
    audItems.length === 1 &&
    audItem.kind === 'audio' &&
    audItem.navigator === 'vinyl' &&
    audItem.artist === 'Men I Trust' &&
    audItem.loopMode === 'one' &&
    audItem.tracks.length === 2;

  // 2. PNG Photo, Video, PDF, Embed, Gallery dropped into table cells
  const imgNode = addFreeformMedia({ mediaType: 'image', src: pngSrc, caption: 'Sticker PNG' }, 50, 50, { ensureVisible: false });
  nodes = applyMediaNodeDropToTableCell(nodes, [imgNode.id], tblNode.id, 'table', 1, 1);

  const vidNode = addFreeformMedia({ mediaType: 'video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }, 50, 50, { ensureVisible: false });
  nodes = applyMediaNodeDropToTableCell(nodes, [vidNode.id], tblNode.id, 'table', 2, 1);

  const pdfNode = addFreeformMedia({ mediaType: 'pdf', title: 'Brief.pdf', src: 'https://example.com/brief.pdf' }, 50, 50, { ensureVisible: false });
  nodes = applyMediaNodeDropToTableCell(nodes, [pdfNode.id], tblNode.id, 'table', 1, 2);

  const embNode = addFreeformMedia({ mediaType: 'embed', title: 'Docs', url: 'https://example.com/docs' }, 50, 50, { ensureVisible: false });
  nodes = applyMediaNodeDropToTableCell(nodes, [embNode.id], tblNode.id, 'table', 2, 2);

  const galNode = addFreeformMedia({
    mediaType: 'gallery',
    galleryLayout: 'grid',
    items: [
      { id: 'g1', src: pngSrc, caption: 'One' },
      { id: 'g2', src: pngSrc, caption: 'Two' }
    ]
  }, 50, 50, { ensureVisible: false });
  nodes = applyMediaNodeDropToTableCell(nodes, [galNode.id], tblNode.id, 'table', 1, 1);

  const t1 = node(tblNode.id).table;
  const allMediaTypesOk =
    t1.cellItems['1:1'].length === 2 &&
    t1.cellItems['1:1'][0].kind === 'image' &&
    t1.cellItems['1:1'][0].fit === 'contain' &&
    t1.cellItems['1:1'][1].kind === 'gallery' &&
    t1.cellItems['1:1'][1].items.length === 2 &&
    t1.cellItems['2:1'][0].kind === 'video' &&
    t1.cellItems['1:2'][0].kind === 'pdf' &&
    t1.cellItems['2:2'][0].kind === 'embed';

  // 3. Auto sizing expands standalone table to fit cell media
  layout();
  const sz = nodeSize(node(tblNode.id));
  const autoSizeOk = sz.width >= 480 && sz.height >= 400;

  // 4. Render markup includes all cell containers and keeps empty cell (2,0) clean
  const html = cardMarkup(node(tblNode.id), positions[tblNode.id], new Set());
  const renderOk =
    html.includes('has-cell-items') &&
    html.includes('data-tbl-cell-text="1"') &&
    html.includes('data-tbl-cell-items="1:0"') &&
    html.includes('cm-vinyl-player is-embedded-vinyl') &&
    html.includes('Men I Trust') &&
    html.includes('is-png is-card-white') &&
    html.includes('tbl-gal-shell') &&
    html.includes('tbl-doc-shell') &&
    html.includes('data-tbl-item-act="popout"') &&
    html.includes('data-tbl-item-drag=') &&
    html.includes('>Row 2</td>');

  // 5. Reorder row 1 <-> row 2 and col 0 <-> col 2 remaps cellItems accurately
  mutateCardTable(tblNode.id, 'table', 'reorder-row', { from: 1, to: 2 });
  const afterRowMoveOk = node(tblNode.id).table.cellItems['2:0']?.[0]?.id === audItem.id;
  mutateCardTable(tblNode.id, 'table', 'reorder-col', { from: 0, to: 2 });
  const afterColMoveOk = node(tblNode.id).table.cellItems['2:2']?.[0]?.id === audItem.id;

  // 6. Move item across tables into tblNode2 (1,1)
  const movedCrossOk = moveTableCellItem(audItem.id, tblNode2.id, 'table', 1, 1, { skipHistory: true, silent: true }) &&
    !node(tblNode.id).table.cellItems['2:2'] &&
    node(tblNode2.id).table.cellItems['1:1']?.[0]?.id === audItem.id;

  // 7. Pop audio vinyl item back out to canvas with full metadata preserved
  const popped = popOutTableCellItem(audItem.id, 900, 300, { skipHistory: true, silent: true });
  const popOutOk = Boolean(popped) &&
    isCanvasAudio(popped) &&
    popped.media.navigator === 'vinyl' &&
    popped.media.artist === 'Men I Trust' &&
    popped.media.loopMode === 'one' &&
    popped.media.tracks.length === 2 &&
    !node(tblNode2.id).table.cellItems;

  nodes = prevNodes;
  settings.layout = prevLayout;
  workspaceMode = prevMode;
  layout();
  return { audDropOk, allMediaTypesOk, autoSizeOk, renderOk, afterRowMoveOk, afterColMoveOk, movedCrossOk, popOutOk };
})()`);

assert.equal(tableCellAudit.audDropOk, true, 'Dropping a Vinyl Mixer audio node into a table cell preserves full metadata and removes standalone node');
assert.equal(tableCellAudit.allMediaTypesOk, true, 'All media types (image/PNG, video, PDF, embed, gallery) stack cleanly inside individual table cells');
assert.equal(tableCellAudit.autoSizeOk, true, 'Table auto-expands width and height to fit embedded media cell containers');
assert.equal(tableCellAudit.renderOk, true, 'Table renders cell media containers, vinyl player, PNG white framing, gallery grid, docs, pop-out & drag chrome while keeping empty cells clean');
assert.equal(tableCellAudit.afterRowMoveOk, true, 'Reordering table rows remaps cellItems to the new row index');
assert.equal(tableCellAudit.afterColMoveOk, true, 'Reordering table columns remaps cellItems to the new column index');
assert.equal(tableCellAudit.movedCrossOk, true, 'moveTableCellItem moves media items cleanly between tables');
assert.equal(tableCellAudit.popOutOk, true, 'popOutTableCellItem restores media items back onto canvas with all Vinyl Mixer metadata intact');

const interSrc34 = fs.readFileSync('public/js/interactions.js', 'utf8');
const toolSrc34 = fs.readFileSync('public/js/toolbars.js', 'utf8');
assert.equal(
  interSrc34.includes('hitTableCellAtClient') &&
  interSrc34.includes('applyMediaNodeDropToTableCell') &&
  interSrc34.includes('insertUploadedFilesIntoTableCell') &&
  interSrc34.includes('findTableCellItemEntry') &&
  interSrc34.includes('moveTableCellItem') &&
  interSrc34.includes('popOutTableCellItem'),
  true,
  'interactions.js wires canvas media drag, OS file drop, audio lookup, cell->cell move, and cell->canvas pop-out'
);
assert.equal(
  toolSrc34.includes('hoverTableCellEl') && toolSrc34.includes('insertItemIntoTableCell'),
  true,
  'toolbars.js allows dragging Element Library media directly into table cells'
);
assert.equal(
  mainCssSrc.includes('.is-cell-drop-target') &&
  mainCssSrc.includes('.tbl-cell-item') &&
  mainCssSrc.includes('.tbl-item-drag-ghost') &&
  mainCssSrc.includes('.node.is-dark-fill .tbl-cell-item'),
  true,
  'main.css styles table cell containers, drop target rings, drag ghost, and dark-fill states'
);
console.log('Passed: Table Cell Containers (All Media Types, Move, Remap & Pop-Out).');

// =========================================================================
// Suite 35: Right-Side Holding Drawer (Minimalist & Tactile File Sifting)
// =========================================================================
const stashAudit = run(`(() => {
  const prevNodes = nodes;
  const prevStash = stashItems;
  const prevSettings = structuredClone(settings);
  const prevMode = workspaceMode;
  workspaceMode = 'freeform';
  settings = cleanSettings({ ...DEFAULT_SETTINGS, layout: 'freeform' });
  nodes = [];
  stashItems = [];
  history = [];
  future = [];

  const defaultStyleOk = settings.drawerStyle === 'minimal' && cleanSettings({ drawerStyle: 'invalid' }).drawerStyle === 'minimal';
  setProjectDrawerStyle('tactile');
  const setTactileOk = settings.drawerStyle === 'tactile' && cleanSettings({ drawerStyle: 'tactile' }).drawerStyle === 'tactile';

  const card = addFreeformCard(100, 100, { title: 'Moodboard Note', edit: false, ensureVisible: false });
  card.subtitle = 'Warm linen & brass';
  const aud = addFreeformMedia({
    mediaType: 'audio',
    title: 'Midnight Groove',
    artist: 'Luna Vega',
    navigator: 'vinyl',
    src: 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA',
    tracks: [
      { title: 'Midnight Groove', artist: 'Luna Vega', src: 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA', duration: 185 },
      { title: 'Amber Lights', artist: 'Luna Vega', src: 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA', duration: 142 }
    ]
  }, 420, 100, { ensureVisible: false });
  const tbl = addFreeformTable('basic', 100, 420);
  const tblId = typeof tbl === 'string' ? tbl : tbl.id;
  insertItemIntoTableCell(tblId, 'table', 1, 0, {
    id: 'tci_stash_1',
    kind: 'image',
    mediaType: 'image',
    title: 'swatch.png',
    src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAEklEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
  });

  // Stash Vinyl Mixer audio card (moves off canvas)
  const stashedAud = stashNodesFromCanvas([aud.id]);
  const stashAudOk = stashedAud.length === 1 &&
    !node(aud.id) &&
    stashedAud[0].kind === 'media' &&
    stashedAud[0].meta.mediaType === 'audio' &&
    stashedAud[0].meta.navigator === 'vinyl' &&
    stashedAud[0].meta.artist === 'Luna Vega' &&
    stashedAud[0].meta.trackCount === 2;

  // Undo brings audio card back onto canvas and removes from shelf
  undo();
  const undoOk = Boolean(node(aud.id)) && stashItems.length === 0;
  redo();
  const redoOk = !node(aud.id) && stashItems.length === 1;

  // Stash table cell media item straight into drawer
  const stashedCell = stashTableCellItem('tci_stash_1');
  const tblAfterCell = node(tblId);
  const stashCellOk = Boolean(stashedCell) &&
    stashedCell.kind === 'media' &&
    stashedCell.meta.isPng === true &&
    !tblAfterCell.table.cellItems;

  // Stash container with nested child card & restore with fresh remapped IDs
  const ctr = addFreeformContainer('column', 620, 120);
  const ctrId = typeof ctr === 'string' ? ctr : ctr.id;
  const child = addFreeformCard(0, 0, { title: 'Inside Container', edit: false, ensureVisible: false });
  child.parent = ctrId;
  layout();
  const origCtrW = positions[ctrId]?.width || 0;
  const origCtrH = positions[ctrId]?.height || 0;
  const stashedCtr = stashNodesFromCanvas([ctrId]);
  const ctrPosSaved = stashedCtr[0]?.layoutPositions?.[ctrId];
  const childPosSaved = stashedCtr[0]?.layoutPositions?.[child.id];
  const computedSubPos = computeStashSubtreePositions(stashedCtr[0].nodes);
  const ctrStashOk = stashedCtr.length === 1 &&
    stashedCtr[0].kind === 'container' &&
    stashedCtr[0].meta.childCount === 1 &&
    Boolean(ctrPosSaved && ctrPosSaved.width === Math.round(origCtrW) && ctrPosSaved.height === Math.round(origCtrH)) &&
    Boolean(childPosSaved && childPosSaved.width > 0 && childPosSaved.height > 0) &&
    Boolean(computedSubPos[ctrId] && computedSubPos[child.id] && computedSubPos[ctrId].width >= 200) &&
    !node(ctrId) && !node(child.id);

  // Mind Map leaf node preserves its leafShape when stashed instead of morphing to settings.shape
  const prevMmNodes = structuredClone(nodes);
  const prevMmLayout = settings.layout;
  const prevMmMode = workspaceMode;
  const prevShape = settings.shape;
  const prevLeafShape = settings.leafShape;
  workspaceMode = 'mindmap';
  settings.layout = 'mindmap';
  settings.shape = 'pill';
  settings.leafShape = 'cloud';
  nodes = [
    normalizeNode({ id: 'mm_root', parent: null, title: 'Root', style: {} }),
    normalizeNode({ id: 'mm_b1', parent: 'mm_root', title: 'Branch', style: {} }),
    normalizeNode({ id: 'mm_leaf', parent: 'mm_b1', title: 'Leaf Cloud', style: {} })
  ];
  layout();
  const stashedLeaf = stashNodesFromCanvas(['mm_leaf']);
  const leafShapePreservedOk = stashedLeaf.length === 1 &&
    stashedLeaf[0].nodes[0].style.shape === 'cloud' &&
    Boolean(stashedLeaf[0].layoutPositions?.mm_leaf?.width > 0);
  if (stashedLeaf.length) removeStashItem(stashedLeaf[0].id, { skipHistory: true, silent: true });
  nodes = prevMmNodes;
  settings.layout = prevMmLayout;
  workspaceMode = prevMmMode;
  settings.shape = prevShape;
  settings.leafShape = prevLeafShape;
  layout();

  const restoredCtr = restoreStashItemToCanvas(stashedCtr[0].id, 300, 260);
  const restoredChild = nodes.find(n => n.parent === restoredCtr.id);
  const restoreCtrOk = Boolean(restoredCtr && restoredChild) &&
    restoredCtr.id !== ctrId &&
    restoredChild.id !== child.id &&
    restoredChild.title === 'Inside Container' &&
    restoredCtr.parent === null;

  // Restore Vinyl Mixer audio card while keeping a copy in drawer
  const restoredAud = restoreStashItemToCanvas(stashedAud[0].id, 520, 320, { keepInDrawer: true });
  const restoreAudOk = Boolean(restoredAud) &&
    restoredAud.id !== aud.id &&
    restoredAud.media.navigator === 'vinyl' &&
    restoredAud.media.artist === 'Luna Vega' &&
    restoredAud.media.tracks.length === 2 &&
    stashItems.some(it => it.id === stashedAud[0].id);

  // Reorder, remove, clear
  const stashedCard = stashNodesFromCanvas([card.id]);
  const cardStashId = stashedCard[0].id;
  const orderOk = moveStashItemOrder(cardStashId, stashItems.length - 1) && stashItems[stashItems.length - 1].id === cardStashId;

  // Nested paper folders & subfolders CRUD, auto-routing, cycle breaking, undo/redo
  stashFolders = createDefaultStashFolders();
  const rootNames = getStashFolderChildren(null).map(f => f.name).join(',');
  const textSubNames = getStashFolderChildren('fld_text').map(f => f.name).join(',');
  const ctrSubNames = getStashFolderChildren('fld_containers').map(f => f.name).join(',');
  const mediaSubNames = getStashFolderChildren('fld_media').map(f => f.name).join(',');
  const imgSubNames = getStashFolderChildren('fld_media_images').map(f => f.name).join(',');
  const exSubNames = getStashFolderChildren('fld_excerpts').map(f => f.name).join(',');
  const defaultFoldersOk = rootNames === 'Cards,Text,Containers,Media,Tables,Excerpts' &&
    textSubNames === 'Headers,Paragraphs,Ticklists,Bullet Lists,Numbered Lists' &&
    ctrSubNames === 'Layouts,Sections' &&
    mediaSubNames === 'Images,Music,Videos,PDFs,Embeds' &&
    imgSubNames === 'Photos,Galleries' &&
    exSubNames === 'Images,Text';

  // Verify real node classification & auto-routing for galleries, sections, and text block subtypes
  const galNode = addFreeformMedia({ mediaType: 'gallery', items: [{ id: 'g1', src: 'data:image/png;base64,iVBORw0KGgo=' }] }, 120, 120, { ensureVisible: false });
  const secNode = addFreeformContainer('section', 200, 200, { ensureVisible: false });
  const hdrBlk = makePageTextBlockNode({ role: 'title', title: 'Chapter One', parent: null });
  const paraBlk = makePageTextBlockNode({ role: 'line', title: 'Plain note line', parent: null });
  const tickBlk = makePageTextBlockNode({ role: 'line', title: 'Errands', parent: null });
  tickBlk.content = { kind: 'check', items: [{ text: 'Buy linen', done: false }] };
  const bullBlk = makePageTextBlockNode({ role: 'line', title: 'Notes', parent: null });
  bullBlk.content = { kind: 'bullets', items: ['First bullet'] };
  const numBlk = makePageTextBlockNode({ role: 'line', title: 'Steps', parent: null });
  numBlk.blocks = [{ id: 'nl1', kind: 'container', listType: 'number', children: [] }];
  nodes.push(hdrBlk, paraBlk, tickBlk, bullBlk, numBlk);
  const stashedGal = stashNodesFromCanvas([galNode.id], { copy: true });
  const stashedSec = stashNodesFromCanvas([secNode.id], { copy: true });
  const stashedHdr = stashNodesFromCanvas([hdrBlk.id], { copy: true });
  const stashedPara = stashNodesFromCanvas([paraBlk.id], { copy: true });
  const stashedTick = stashNodesFromCanvas([tickBlk.id], { copy: true });
  const stashedBull = stashNodesFromCanvas([bullBlk.id], { copy: true });
  const stashedNum = stashNodesFromCanvas([numBlk.id], { copy: true });

  const autoRouteOk = stashedAud[0].folderId === 'fld_media_music' &&
    stashedCard[0].folderId === 'fld_cards' &&
    stashedCtr[0].folderId === 'fld_containers_layouts' &&
    stashedSec[0].folderId === 'fld_containers_sections' &&
    stashedGal[0].folderId === 'fld_media_galleries' &&
    stashedHdr[0].folderId === 'fld_text_headers' &&
    stashedPara[0].folderId === 'fld_text_paragraphs' &&
    stashedTick[0].folderId === 'fld_text_ticklists' &&
    stashedBull[0].folderId === 'fld_text_bullets' &&
    stashedNum[0].folderId === 'fld_text_numbered' &&
    inferDefaultFolderIdForKind('media', 'video') === 'fld_media_videos' &&
    inferDefaultFolderIdForKind('media', 'pdf') === 'fld_media_pdfs' &&
    inferDefaultFolderIdForKind('media', 'embed') === 'fld_media_embeds' &&
    inferDefaultFolderIdForKind('media', 'image') === 'fld_media_photos' &&
    inferDefaultFolderIdForKind('media', 'gallery') === 'fld_media_galleries' &&
    inferDefaultFolderIdForKind('table') === 'fld_tables' &&
    inferDefaultFolderIdForKind('excerpt', 'excerpt-image') === 'fld_excerpts_images' &&
    inferDefaultFolderIdForKind('excerpt', 'excerpt-text') === 'fld_excerpts_text';

  // Legacy migration: old workspaces with fld_media_photos directly under fld_media migrate under fld_media_images
  const migrated = ensureStashFolders([
    { id: 'fld_cards', name: 'Cards', parentId: null, systemKind: 'card' },
    { id: 'fld_media', name: 'Media', parentId: null, systemKind: 'media' },
    { id: 'fld_tables', name: 'Tables', parentId: null, systemKind: 'table' },
    { id: 'fld_media_photos', name: 'Photos', parentId: 'fld_media', systemKind: 'media', systemMediaType: 'image' }
  ]);
  const legacyMigratedOk = migrated.find(f => f.id === 'fld_media_photos')?.parentId === 'fld_media_images' &&
    migrated.some(f => f.id === 'fld_media_galleries' && f.parentId === 'fld_media_images') &&
    migrated.some(f => f.id === 'fld_text_ticklists' && f.parentId === 'fld_text') &&
    migrated.some(f => f.id === 'fld_excerpts' && f.parentId === null) &&
    migrated.some(f => f.id === 'fld_excerpts_images' && f.parentId === 'fld_excerpts') &&
    migrated.some(f => f.id === 'fld_excerpts_text' && f.parentId === 'fld_excerpts');

  // Strict subtype guards & blocking user folder creation inside category folders with system subcategories
  const subtypeGuardOk = !moveStashItemToFolder(stashedAud[0].id, 'fld_media_videos') &&
    !moveStashItemToFolder(stashedAud[0].id, 'fld_containers_layouts') &&
    !moveStashItemToFolder(stashedGal[0].id, 'fld_media_photos') &&
    !moveStashItemToFolder(stashedGal[0].id, 'fld_media_images') &&
    !moveStashItemToFolder(stashedTick[0].id, 'fld_text_bullets') &&
    !moveStashItemToFolder(stashedTick[0].id, 'fld_text') &&
    !moveStashItemToFolder(stashedSec[0].id, 'fld_containers_layouts') &&
    !moveStashItemToFolder(stashedSec[0].id, 'fld_containers') &&
    !createStashFolder('NotAllowedInMedia', 'fld_media') &&
    !createStashFolder('NotAllowedInImages', 'fld_media_images') &&
    !createStashFolder('NotAllowedInText', 'fld_text') &&
    !createStashFolder('NotAllowedInContainers', 'fld_containers') &&
    !createStashFolder('NotAllowedInExcerpts', 'fld_excerpts') &&
    !canCreateSubfolderIn('fld_media') &&
    !canCreateSubfolderIn('fld_media_images') &&
    !canCreateSubfolderIn('fld_text') &&
    !canCreateSubfolderIn('fld_containers') &&
    !canCreateSubfolderIn('fld_excerpts') &&
    canCreateSubfolderIn('fld_cards') &&
    canCreateSubfolderIn('fld_media_photos') &&
    canCreateSubfolderIn('fld_media_galleries') &&
    canCreateSubfolderIn('fld_text_ticklists') &&
    canCreateSubfolderIn('fld_containers_sections') &&
    canCreateSubfolderIn('fld_excerpts_images') &&
    canCreateSubfolderIn('fld_excerpts_text') &&
    !renameStashFolder('fld_media_music', 'Renamed') &&
    !renameStashFolder('fld_media_galleries', 'Renamed') &&
    !renameStashFolder('fld_excerpts', 'Renamed') &&
    !renameStashFolder('fld_excerpts_images', 'Renamed') &&
    !renameStashFolder('fld_excerpts_text', 'Renamed') &&
    !deleteStashFolder('fld_media_music') &&
    !deleteStashFolder('fld_media_galleries') &&
    !deleteStashFolder('fld_containers') &&
    !deleteStashFolder('fld_excerpts') &&
    !deleteStashFolder('fld_excerpts_images') &&
    !deleteStashFolder('fld_excerpts_text') &&
    legacyMigratedOk;
  const viewSizeSettingsOk = setStashViewMode('grid') === 'grid' &&
    cleanSettings({ stashViewMode: 'grid' }).stashViewMode === 'grid' &&
    cleanSettings({ stashViewMode: 'bad' }).stashViewMode === 'list' &&
    setStashGridSize('sm') === 'sm' &&
    setStashGridSize('lg') === 'lg' &&
    cleanSettings({ stashGridSize: 'sm' }).stashGridSize === 'sm' &&
    cleanSettings({ stashGridSize: 'xl' }).stashGridSize === 'md' &&
    setStashViewAll(true) === true &&
    cleanSettings({ stashViewAll: true }).stashViewAll === true &&
    setStashViewAll(false) === false;
  setStashViewMode('list');
  setStashGridSize('md');

  const setBirdsOk = setProjectDrawerStyle('birdseye') === 'birdseye' && cleanSettings({ drawerStyle: 'birdseye' }).drawerStyle === 'birdseye';
  const setCabinetOk = setProjectDrawerStyle('cabinet') === 'cabinet' && cleanSettings({ drawerStyle: 'cabinet' }).drawerStyle === 'cabinet';
  setProjectDrawerStyle('tactile');

  const subVinyl = createStashFolder('Vinyl', 'fld_media_music');
  const subDeep = createStashFolder('Favorites', subVinyl.id);
  const movedToSubOk = Boolean(subVinyl && subDeep) &&
    moveStashItemToFolder(stashedAud[0].id, subVinyl.id) &&
    getStashFolderPath(subDeep.id).map(f => f.name).join('/') === 'Media/Music/Vinyl/Favorites' &&
    countStashItemsInFolder('fld_media', { recursive: true }) >= 1 &&
    countStashItemsInFolder('fld_media', { recursive: false }) === 0;

  const renameOk = renameStashFolder(subVinyl.id, 'Records') && getStashFolder(subVinyl.id).name === 'Records';
  const deleteReparentOk = deleteStashFolder(subVinyl.id) &&
    getStashFolder(subDeep.id).parentId === 'fld_media_music' &&
    stashItems.find(it => it.id === stashedAud[0].id)?.folderId === 'fld_media_music';

  undo(); // Undo delete -> Records returns!
  const folderUndoOk = Boolean(getStashFolder(subVinyl.id)) && getStashFolder(subVinyl.id).name === 'Records';
  redo();
  const folderRedoOk = !getStashFolder(subVinyl.id);

  // Cycle breaking safety
  const cyc = ensureStashFolders([
    { id: 'a', name: 'A', parentId: 'b' },
    { id: 'b', name: 'B', parentId: 'a' },
    { id: 'orphan', name: 'Orphan', parentId: 'missing' }
  ]);
  const cycleBreakOk = cyc.every(f => f.parentId === null || cyc.some(x => x.id === f.parentId)) && cyc.some(f => f.id === 'a' && f.parentId === null || f.id === 'b' && f.parentId === null);

  const removeOk = removeStashItem(cardStashId) && !stashItems.some(it => it.id === cardStashId);
  const clearOk = clearStashItems() && stashItems.length === 0;

  nodes = prevNodes;
  stashItems = prevStash;
  stashFolders = ensureStashFolders(createDefaultStashFolders());
  settings = prevSettings;
  workspaceMode = prevMode;
  return {
    defaultStyleOk, setTactileOk, setBirdsOk, setCabinetOk,
    stashAudOk, undoOk, redoOk, stashCellOk, ctrStashOk, leafShapePreservedOk, restoreCtrOk, restoreAudOk,
    orderOk, defaultFoldersOk, autoRouteOk, subtypeGuardOk, viewSizeSettingsOk,
    movedToSubOk, renameOk, deleteReparentOk,
    folderUndoOk, folderRedoOk, cycleBreakOk, removeOk, clearOk
  };
})()`);

assert.equal(stashAudit.defaultStyleOk, true, 'drawerStyle defaults to minimal and sanitizes invalid values');
assert.equal(stashAudit.setTactileOk, true, 'setProjectDrawerStyle switches to tactile paper folders mode');
assert.equal(stashAudit.setBirdsOk, true, 'setProjectDrawerStyle switches to birdseye tray mode');
assert.equal(stashAudit.setCabinetOk, true, 'setProjectDrawerStyle switches to cabinet paper drawers mode');
assert.equal(stashAudit.stashAudOk, true, 'Stashing a Vinyl Mixer audio card preserves full metadata and moves it off canvas');
assert.equal(stashAudit.undoOk, true, 'Undo restores stashed node back onto canvas and empties shelf');
assert.equal(stashAudit.redoOk, true, 'Redo re-stashes the node back onto the shelf');
assert.equal(stashAudit.stashCellOk, true, 'stashTableCellItem extracts table cell media directly into the shelf');
assert.equal(stashAudit.ctrStashOk, true, 'Stashing a container captures its full nested child subtree and exact canvas layoutPositions');
assert.equal(stashAudit.leafShapePreservedOk, true, 'Stashing a Mind Map leaf node preserves its leafShape instead of morphing to root/default shape');
assert.equal(stashAudit.restoreCtrOk, true, 'Restoring a container remaps fresh unique IDs while keeping child parentage intact');
assert.equal(stashAudit.restoreAudOk, true, 'Restoring a Vinyl Mixer preserves tracks, artist, navigator, and keepInDrawer option');
assert.equal(stashAudit.orderOk, true, 'moveStashItemOrder reorders items inside the shelf');
assert.equal(stashAudit.defaultFoldersOk, true, 'Default folders are Cards, Containers, Media, Tables + Media subfolders Photos, Music, Videos, PDFs, Embeds');
assert.equal(stashAudit.autoRouteOk, true, 'Auto-routes stashed items to exact category or media subfolder');
assert.equal(stashAudit.subtypeGuardOk, true, 'Enforces strict media-subtype compatibility and protects built-in folders');
assert.equal(stashAudit.viewSizeSettingsOk, true, 'setStashViewMode and setStashGridSize persist and sanitize cleanly');
assert.equal(stashAudit.movedToSubOk, true, 'moveStashItemToFolder & nested subfolder paths/counts work accurately');
assert.equal(stashAudit.renameOk, true, 'renameStashFolder updates folder name cleanly');
assert.equal(stashAudit.deleteReparentOk, true, 'deleteStashFolder safely reparents child subfolders and items');
assert.equal(stashAudit.folderUndoOk, true, 'Undo restores deleted folder and name');
assert.equal(stashAudit.folderRedoOk, true, 'Redo re-applies folder deletion');
assert.equal(stashAudit.cycleBreakOk, true, 'ensureStashFolders breaks cycles and orphaned parent links');
assert.equal(stashAudit.removeOk, true, 'removeStashItem removes an item from the shelf');
assert.equal(stashAudit.clearOk, true, 'clearStashItems clears all items from the shelf');

const indexSrc35 = fs.readFileSync('public/index.html', 'utf8');
assert.equal(
  indexSrc35.includes('id="stash-drawer"') &&
  indexSrc35.includes('id="stash-drawer-toggle"') &&
  indexSrc35.includes('id="stash-path-bar"') &&
  indexSrc35.includes('id="stash-btn-new-folder"') &&
  indexSrc35.includes('id="stash-view-switch"') &&
  indexSrc35.includes('id="stash-grid-size-switch"') &&
  !indexSrc35.includes('id="stash-filter-tabs"') &&
  indexSrc35.includes('data-drawer-style-btn="minimal"') &&
  indexSrc35.includes('data-drawer-style-btn="tactile"') &&
  indexSrc35.includes('data-drawer-style-btn="birdseye"') &&
  indexSrc35.includes('data-drawer-style-btn="cabinet"'),
  true,
  'index.html includes nested folder path bar, list/grid & size switches, 4 drawer modes, and removes old filter strip'
);
const drawerCssIdx = mainCssSrc.indexOf('Right-Side Holding Drawer');
const drawerCssSlice = mainCssSrc.slice(Math.max(0, mainCssSrc.lastIndexOf('/*', drawerCssIdx)));
assert.equal(
  drawerCssSlice.includes('.stash-drawer[data-drawer-style="tactile"]') &&
  drawerCssSlice.includes('.stash-paper-folder') &&
  drawerCssSlice.includes('.stash-bird-box') &&
  drawerCssSlice.includes('.stash-spine') &&
  drawerCssSlice.includes('.stash-cab-drawer') &&
  drawerCssSlice.includes('.stash-cab-notch') &&
  drawerCssSlice.includes('var(--v-col'),
  true,
  'main.css styles all 4 matte cotton-paper drawer modes and preserves real item colors inside'
);
const drawerCssNoComments = drawerCssSlice.replace(/\/\*[\s\S]*?\*\//g, '');
assert.equal(
  !/steel|metallic|brushed/i.test(drawerCssNoComments),
  true,
  'Drawer CSS must contain zero steel/metallic visual styling'
);
console.log('Passed: Right-Side Holding Drawer (Nested Paper Folders, Bird\'s-Eye Tray, Paper Drawers & Minimalist).');

// =========================================================================
// Suite 36: Formatting Carry-Forward, Container Presets, Tight Line Pitch, Lists & Block Unity
// =========================================================================
const pageUnityAudit = run(`(() => {
  workspaceMode = 'page';
  const blank = makeBlankPageMap('Unity Test');
  nodes = blank.nodes.map(n => normalizeNode({ ...n }));
  settings = { ...blank.settings };
  history = [];
  future = [];
  layout();

  const root = getPageRoot();
  const kids = children(root.id);
  const titleLine = kids[0];
  const line1 = kids[1];

  // 1. Tight body line vertical pitch (~26px step, 22px height)
  const pL1 = positions[line1.id];
  const pL2 = positions[kids[2].id];
  const tightPitchOk = pL1.height === 22 && (pL2.y - pL1.y) === 26;

  // 2. Formatting & list carry-forward on body lines, and reset from title
  line1.title = 'Styled item';
  line1.lineType = 'check';
  line1.done = true;
  line1.style = { ...(line1.style || {}), font: 'mono', size: 19, bold: true, textColor: '#c2410c' };
  const afterStyled = insertPageTextBlockAfter(line1.id, { edit: false, ensureVisible: false });
  const afterTitle = insertPageTextBlockAfter(titleLine.id, { edit: false, ensureVisible: false });
  const carryOk = Boolean(
    afterStyled &&
    afterStyled.style?.font === 'mono' &&
    afterStyled.style?.size === 19 &&
    afterStyled.style?.bold === true &&
    afterStyled.style?.textColor === '#c2410c' &&
    afterStyled.lineType === 'check' &&
    afterStyled.done === false &&
    afterTitle &&
    !afterTitle.style?.size &&
    !afterTitle.style?.bold &&
    !afterTitle.lineType
  );

  // 3. Container style preset cascades to uncustomized Page children without overriding explicit styles
  const sec = addPageSection('cols2', 0, 0, { ensureVisible: false });
  const col0 = children(sec.id)[0];
  col0.style = { ...(col0.style || {}), font: 'serif', size: 18, textColor: '#1d4ed8' };
  const uncustomChild = addCardToContainer(col0.id, { title: 'Preset child', edit: false, inheritStyle: false });
  const effUncustom = effectiveStyle(uncustomChild);
  const customChild = addCardToContainer(col0.id, { title: 'Override child', edit: false, inheritStyle: false, style: { size: 22 } });
  const effCustom = effectiveStyle(customChild);
  const cascadeOk = Boolean(
    isPageTextBlock(uncustomChild) &&
    effUncustom.font === 'serif' &&
    effUncustom.size === 18 &&
    effUncustom.textColor === '#1d4ed8' &&
    effCustom.size === 22 &&
    effCustom.font === 'serif'
  );

  // 4. Sequential numbering across Page list rows
  line1.lineType = 'number';
  delete line1.done;
  afterStyled.lineType = 'number';
  delete afterStyled.done;
  layout();
  const h1 = cardMarkup(line1, positions[line1.id], new Set());
  const h2 = cardMarkup(afterStyled, positions[afterStyled.id], new Set());
  const pageNumberOk = h1.includes('1.') && h2.includes('2.') && h2.includes('is-page-list-number');

  // 5. Extract Card inner block into Page Container -> creates Page text row; absorb Page text row -> inserts Card paragraph
  const card = addCardToContainer(root.id, { title: 'Holder Card', edit: false, pageBlock: false });
  const pBlk = createCustomBlockObj('textbox');
  pBlk.paragraph = true;
  pBlk.lineType = 'bullet';
  pBlk.text = 'Extracted point';
  card.blocks = [pBlk];
  card.blockOrder = ['head', pBlk.id];
  layout();

  const extRes = extractCardBlockDraft(structuredClone(nodes), card.id, pBlk.id, col0.id, 0);
  const extractedNode = extRes && extRes.nodes ? extRes.nodes.find(x => x.id === extRes.primaryCreatedId) : null;
  const srcAfterExt = extRes && extRes.nodes ? extRes.nodes.find(x => x.id === card.id) : null;
  const extractOk = Boolean(
    extractedNode &&
    isPageTextBlock(extractedNode) &&
    extractedNode.parent === col0.id &&
    extractedNode.title === 'Extracted point' &&
    extractedNode.lineType === 'bullet' &&
    srcAfterExt &&
    !(srcAfterExt.blocks || []).some(b => b.id === pBlk.id)
  );

  const absNodes = absorbPageBlockIntoCard(structuredClone(nodes), [afterStyled.id], card.id, -1);
  const cardAfterAbs = absNodes ? absNodes.find(x => x.id === card.id) : null;
  const absorbOk = Boolean(
    absNodes &&
    !absNodes.some(x => x.id === afterStyled.id) &&
    cardAfterAbs &&
    (cardAfterAbs.blocks || []).some(b => b.paragraph && b.lineType === 'number')
  );

  return { tightPitchOk, carryOk, cascadeOk, pageNumberOk, extractOk, absorbOk };
})()`);

assert.equal(pageUnityAudit.tightPitchOk, true, 'Page body text lines use tightened 22px height and 26px vertical step');
assert.equal(pageUnityAudit.carryOk, true, 'Page Enter carries formatting & list type on body lines while resetting after Title');
assert.equal(pageUnityAudit.cascadeOk, true, 'Container style presets cascade to uncustomized child Page lines while respecting overrides');
assert.equal(pageUnityAudit.pageNumberOk, true, 'Consecutive Page numbered list items render sequential 1., 2. markers');
assert.equal(pageUnityAudit.extractOk, true, 'Extracting a Card inner paragraph block into a Section Column converts it into a native Page text line');
assert.equal(pageUnityAudit.absorbOk, true, 'Dropping a Page text line onto a Card absorbs it cleanly as a Card paragraph block');

console.log('Passed: Formatting Carry-Forward, Container Presets, Tight Line Pitch, Page Lists & Card/Page Block Unity.');

// =========================================================================
// Test Suite: Shelf Folder Peek Thumbnails, Viewport Stacking & Focus Stage
// =========================================================================
(() => {
  const path = require('path');
  const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const mainCss = fs.readFileSync(path.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const modelJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'model.js'), 'utf8');
  const interJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');

  // 1. Minimalist folder peek spans render real image thumbnails (fixes blank Galleries folder icon)
  assert.ok(
    interJs.includes("m.mediaType === 'audio' && m.coverSrc") &&
    interJs.includes("m.thumbs.length > 1") &&
    interJs.includes('<span class="stash-min-peek${p.round ? \' is-audio-sleeve\' : \'\'}${p.img ? \' has-img\' : \'\'}"') &&
    (interJs.includes('p.img ? `<img src="${esc(p.img)}" alt="" draggable="false" />` : \'\'') ||
      interJs.includes('p.img ? `<img ${resolveDrawerImgAttrs(p.img, p.thumb || \'\')} alt="" draggable="false" />` : \'\'')),
    'Minimalist folder icons render <img> thumbnails for images, galleries (with multi-thumb fanning), and audio covers'
  );
  assert.ok(
    /\.stash-min-peek\s*\{[^}]*overflow:\s*hidden;/.test(mainCss) &&
    /\.stash-min-peek\s*>\s*img\s*\{[^}]*object-fit:\s*cover;/.test(mainCss),
    'Minimalist folder peek thumbnails clip neatly inside rounded preview cards with object-fit: cover'
  );

  // 2. #viewport creates a z-index: 1 stacking context so canvas nodes never overlap toolbar/drawers
  assert.ok(
    /#viewport\s*\{[^}]*z-index:\s*1;/.test(mainCss),
    '#viewport establishes z-index: 1 so hovered/selected canvas media nodes never paint above the Shelf drawer or toolbar'
  );

  // 3. Shelf Focus Stage DOM, CSS, persistence guard & controller wiring
  assert.ok(
    indexHtml.includes('id="stash-focus-bar"') &&
    indexHtml.includes('id="stash-focus-prev"') &&
    indexHtml.includes('id="stash-focus-next"') &&
    indexHtml.includes('id="stash-focus-counter"') &&
    indexHtml.includes('id="stash-focus-title"') &&
    indexHtml.includes('id="stash-focus-done"'),
    'index.html includes minimal floating #stash-focus-bar controls'
  );
  assert.ok(
    mainCss.includes('body.is-stash-focusing #viewport') &&
    mainCss.includes('background: #ffffff !important;') &&
    mainCss.includes('.stash-focus-bar'),
    'CSS renders blank white non-interactive backdrop during Shelf Focus Stage and styles #stash-focus-bar'
  );
  assert.ok(
    modelJs.includes("isStashFocusActive()") &&
    modelJs.includes('window.syncStashFocusSessionToStore'),
    'persist() delegates to syncStashFocusSessionToStore() during Focus Stage so edits never overwrite underlying map nodes'
  );
  assert.ok(
    interJs.includes('window.openStashFocus = openStashFocus;') &&
    interJs.includes('window.stepStashFocus = stepStashFocus;') &&
    interJs.includes('window.closeStashFocus = closeStashFocus;') &&
    interJs.includes('window.isStashFocusActive = isStashFocusActive;') &&
    interJs.includes('savedFuture:') &&
    !interJs.includes('redoHistory'),
    'Shelf Focus Stage exports live open/step/close/status APIs and uses real redo stack `future` (no undefined `redoHistory`)'
  );
  assert.ok(
    interJs.includes("e.target.closest('.stash-min-row[data-stash-id], .stash-flat-card[data-stash-id], .stash-cab-card[data-stash-id]')") &&
    interJs.includes('openStashFocus(sid, seqIds'),
    'Clicking a stored Shelf item (without dragging) opens Focus Stage with the exact current folder/All sequence'
  );

  // 4. Functional verification: real persist() guard prevents overwriting real map nodes while focusing
  const persistSrcMatch = modelJs.match(/function persist\(\) \{[\s\S]*?\n\}/);
  assert.ok(persistSrcMatch, 'persist() function found in public/js/model.js');
  const guardOk = vm.runInContext(`(() => {
    const fakeMap = { id: 'map_test', mode: 'mindmap', nodes: [{ id: 'real_root', title: 'Real', parent: null }], stashFolders: [], stashItems: [], settings: {}, updatedAt: 0 };
    const activeMap = () => fakeMap;
    const isComponentCreatorOpen = () => false;
    let focusFlag = true;
    const isStashFocusActive = () => focusFlag;
    let syncCalls = 0;
    globalThis.window = globalThis.window || {};
    const prevSync = window.syncStashFocusSessionToStore;
    window.syncStashFocusSessionToStore = () => { syncCalls++; };
    const savedGlobalNodes = nodes;
    ${persistSrcMatch[0]}
    nodes = [{ id: 'temp_focus_only', title: 'Focus Copy', parent: null, x: 0, y: 0 }];
    persist();
    const skippedOverwrite = syncCalls === 1 && fakeMap.nodes.length === 1 && fakeMap.nodes[0].id === 'real_root';
    focusFlag = false;
    persist();
    const normalWrite = fakeMap.nodes.length === 1 && fakeMap.nodes[0].id === 'temp_focus_only';
    nodes = savedGlobalNodes;
    if (prevSync === undefined) delete window.syncStashFocusSessionToStore;
    else window.syncStashFocusSessionToStore = prevSync;
    return skippedOverwrite && normalWrite;
  })()`, context);
  assert.equal(guardOk, true, 'persist() delegates to syncStashFocusSessionToStore when Focus Stage is active and writes normally when inactive');
})();

console.log('Passed: Shelf Folder Peek Thumbnails, Viewport Stacking & Shelf Focus Stage.');

// =========================================================================
// 39. Shelf Focus Stage UX Locks & Accordion Gallery Parity / Reorder / Drag-Out Preview
// =========================================================================
(() => {
  const pathMod = require('path');
  const mainCss = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const modelJs = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'model.js'), 'utf8');
  const renderJs = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'render.js'), 'utf8');
  const interJs = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');

  // Bug 7: Frameless Accordion keeps identical padding/border/axisSpan as backdrop mode
  const framelessBlock = mainCss.match(/\.cm-gallery-shell\.is-accordion\.is-frameless\s*\{[^}]*\}/);
  assert.ok(framelessBlock && !/padding\s*:\s*0/.test(framelessBlock[0]), 'Frameless Accordion preserves constant 10px padding so images never resize or shift');
  const accFrameBlock = mainCss.match(/\.node\.is-canvas-media\.cm-kind-gallery\.cm-gallery-accordion\.is-populated\s*>\s*\.cm-frame\s*\{[^}]*\}/);
  assert.ok(accFrameBlock && /border\s*:\s*0/.test(accFrameBlock[0]), 'Populated Accordion frame keeps border: 0 in both backdrop and frameless modes');
  assert.ok(
    renderJs.includes('(isVertical ? estSize.height : estSize.width) - 20 - Math.max(0, panelCount - 1) * gap') &&
    !renderJs.includes('(hasBackdrop ? 20 : 0)'),
    'render.js always subtracts 20px padding from Accordion axisSpan regardless of hasBackdrop'
  );

  // Bug 6: Accordion horizontal <-> vertical preserves existing outer dimensions
  const accOrientMatch = interJs.match(/else if \(act === 'acc-orient'\) \{[\s\S]*?\n    \}/);
  assert.ok(
    accOrientMatch &&
    !accOrientMatch[0].includes('delete mn.style.customWidth') &&
    !accOrientMatch[0].includes('delete mn.style.customHeight') &&
    accOrientMatch[0].includes('mn.style.customWidth =') &&
    accOrientMatch[0].includes('mn.style.customHeight ='),
    'acc-orient preserves current customWidth/customHeight instead of deleting them'
  );
  assert.ok(
    modelJs.includes('const customAccH = Number(mediaNode?.style?.customHeight);'),
    'model.js honors customHeight for Accordion Gallery inside containers and pages'
  );

  // Bug 5: Equal-slot flicker-free Accordion reorder + live popout workspace preview
  assert.ok(
    mainCss.includes('.cm-gallery-shell.is-accordion.is-gal-reordering .ag-panel') &&
    mainCss.includes('flex: 1 1 0 !important;') &&
    mainCss.includes('transform: none !important;'),
    'CSS equalizes Accordion panel flex/transform while reordering to eliminate flicker'
  );
  assert.ok(
    interJs.includes('if (st.isAccordion && st.parentEl)') &&
    interJs.includes('Math.floor((rel / span) * n)') &&
    interJs.includes('function ensureGalleryPopoutPreview') &&
    interJs.includes('function updateGalleryPopoutPreview') &&
    interJs.includes('updateGalleryPopoutPreview(st, e.clientX, e.clientY)'),
    'Accordion reorder computes uniform slot index and gallery drag-out drives live workspace drop preview'
  );

  // Bugs 1-4: Focus Stage click-away, no duplicate/second item, root move lock, recenter
  assert.ok(
    interJs.includes('fromFocusBackdrop') &&
    interJs.includes('fromFocusBackdrop && !wasActive && !cancel') &&
    interJs.includes('focusStashDrag: Boolean(focusLockedRoot)') &&
    interJs.includes('window.centerStashFocusView = centerStashFocusView;') &&
    interJs.includes('collectNodeSubtreeIds(rootId, allWorking)'),
    'Focus Stage supports click-away close, routes root drag solely to Shelf return, isolates to single root subtree, and exposes centerStashFocusView'
  );
  assert.ok(
    modelJs.includes("if (typeof isStashFocusActive === 'function' && isStashFocusActive()) return [];") &&
    modelJs.includes("if (typeof isStashFocusActive === 'function' && isStashFocusActive()) return null;") &&
    interJs.includes("if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive()) return false;") &&
    interJs.includes("if (typeof window.isStashFocusActive === 'function' && window.isStashFocusActive()) return null;"),
    'model.js and interactions.js block duplicate/second root creation and stashing during Focus Stage'
  );

  // Functional test: stashNodesFromCanvas and restoreStashItemToCanvas return empty/null during Focus Stage
  const blockedInFocus = vm.runInContext(`(() => {
    const prevFocus = globalThis.isStashFocusActive;
    const savedNodes = structuredClone(nodes);
    const savedStash = structuredClone(stashItems);
    globalThis.isStashFocusActive = () => true;
    const stashRes = stashNodesFromCanvas(nodes.map(n => n.id));
    const restoreRes = restoreStashItemToCanvas(stashItems[0]?.id || 'missing');
    const addCardRes = addFreeformCard(0, 0);
    const addMediaRes = addFreeformMedia({ mediaType: 'image' }, 0, 0);
    const addCtrRes = addFreeformContainer('column', 0, 0);
    const addTblRes = addFreeformTable('basic', 0, 0);
    nodes = savedNodes;
    stashItems = savedStash;
    if (prevFocus === undefined) delete globalThis.isStashFocusActive;
    else globalThis.isStashFocusActive = prevFocus;
    return Array.isArray(stashRes) && stashRes.length === 0 &&
      restoreRes === null && addCardRes === null && addMediaRes === null &&
      addCtrRes === null && addTblRes === null;
  })()`, context);
  assert.equal(blockedInFocus, true, 'All top-level stash/restore/add operations are blocked during Focus Stage');
})();

console.log('Passed: Shelf Focus Stage Locks & Accordion Gallery Parity / Reorder / Drag-Out Preview.');

// =========================================================================
// 40. Shelf Focus Stage Smooth Live Resize, Drag-Back to Shelf, Replace & Close Flight
// =========================================================================
(() => {
  const pathMod = require('path');
  const mainCss = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const interJs = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');

  // 1. Live symmetric resize with locked scale during drag + smooth camera settle on release
  assert.ok(
    interJs.includes('const isFocusRootResize = Boolean(') &&
    interJs.includes('const dx = isFocusRootResize ? rawDx * 2 : rawDx;') &&
    interJs.includes('const dy = isFocusRootResize ? rawDy * 2 : rawDy;') &&
    interJs.includes('centerStashFocusView({ lockScale: true })') &&
    interJs.includes('centerStashFocusView({ animate: true })') &&
    mainCss.includes('#stage.is-focus-cam-anim'),
    'Focus Stage resizes symmetrically from center with live recentering and smooth post-resize camera settle'
  );

  // 2. Dragging focused object back into Shelf moves/returns existing item with zero duplication
  const focusDragBlock = interJs.match(/else if \(info\.active && info\.focusStashDrag\) \{[\s\S]*?else if \(info\.active && info\.freeformDrag\)/);
  assert.ok(
    focusDragBlock &&
    !focusDragBlock[0].includes('stashNodesFromCanvas(') &&
    focusDragBlock[0].includes('moveStashItemToFolder') &&
    focusDragBlock[0].includes('animateToDrawer: true, prebuiltGhost: settlingGhost, targetFolderId') &&
    focusDragBlock[0].includes('is-focus-return-snap'),
    'Dragging focused root back into Shelf never calls stashNodesFromCanvas, moves folder when needed, and glides back to center if dropped on stage'
  );

  // 3. Smooth drag-to-replace handoff (steps current object aside + glides incoming ghost to center)
  assert.ok(
    mainCss.includes('body.is-stash-focusing.is-focus-replace-hover') &&
    mainCss.includes('.drag-ghost.is-focus-replacing') &&
    interJs.includes("is-focus-replace-hover") &&
    interJs.includes('function settleStashGhostToFocusTarget') &&
    interJs.includes('openStashFocus(st.stashId, null, { incomingGhost: activeGhost'),
    'Dragging another Shelf item to replace Focus Stage object steps aside gracefully and glides the incoming ghost into dead center'
  );

  // 4. Clicking away / Done / Escape plays smooth back-in-drawer return flight
  assert.ok(
    mainCss.includes('body.is-stash-focus-exiting #viewport') &&
    interJs.includes('function createFocusReturnGhost') &&
    interJs.includes('settleGhostToStash(returnGhost, destFolderId, s.stashId)') &&
    interJs.includes("document.body.classList.add('is-stash-focus-exiting')"),
    'Closing Focus Stage captures return ghost and flies it smoothly back into its Shelf slot with backdrop crossfade'
  );
})();

console.log('Passed: Shelf Focus Stage Smooth Live Resize, Drag-Back to Shelf, Replace & Close Flight.');

// =========================================================================
// Suite 41: Audio Navigator Direct Toggle & Seamless Circular Carousel
// =========================================================================
(() => {
  const fs = require('fs');
  const pathMod = require('path');
  const indexHtml = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const toolbarsJs = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'toolbars.js'), 'utf8');

  // 1. #float-btn-audio-style-nav exposes aria-pressed matching B/I/U toggle buttons
  assert.ok(
    /id="float-btn-audio-style-nav"[^>]*aria-pressed="true"/.test(indexHtml),
    '#float-btn-audio-style-nav must expose aria-pressed like text selection formatting toggles'
  );

  // 2. Shared toggleAudioNavigator helper preserves lastNavigator, clears customHeight, syncs toolbar & popovers, and re-centers Focus Stage
  assert.ok(
    toolbarsJs.includes('function toggleAudioNavigator(mn)') &&
    toolbarsJs.includes('lastNavigator: fallbackNav') &&
    toolbarsJs.includes("navigator: nextOn ? fallbackNav : 'none'") &&
    toolbarsJs.includes("navBtn.setAttribute('aria-pressed', navOn ? 'true' : 'false')") &&
    toolbarsJs.includes("const navTip = navOn ? 'Hide navigator bar' : 'Show navigator bar';") &&
    toolbarsJs.includes('centerStashFocusView({ animate: true })') &&
    toolbarsJs.includes("if (target === 'nav' && wasOpen)") &&
    toolbarsJs.includes('toggleAudioNavigator(mn);'),
    'Audio navigator carousel button and popover switch must share toggleAudioNavigator and sync active/aria-pressed/tooltip state'
  );

  // 3. Toggling navigator OFF closes stale audio popovers cleanly
  assert.ok(
    toolbarsJs.includes("['audio-nav-menu', 'audio-play-menu', 'audio-nav-style-menu', 'audio-play-style-menu', 'card-menu'].forEach"),
    'Toggling navigator OFF from the carousel must close any open audio styling popover'
  );

  // 4. Seamless 3-slot circular wrapping prevents empty trailing gap on left/right ends of #audio-style-drawer
  assert.ok(
    toolbarsJs.includes('function isCircularCarousel(drawer)') &&
    toolbarsJs.includes("drawer.id === 'audio-style-drawer'") &&
    toolbarsJs.includes('function wrapCarouselDelta(d, n)') &&
    toolbarsJs.includes('const d = circular ? wrapCarouselDelta(i - st.pos, n) : (i - st.pos);'),
    '#audio-style-drawer must wrap its 3 slots seamlessly so focusing Card or Navigator leaves no blank trailing gap'
  );

  // 5. Model toggle round-trip preserves lastNavigator cleanly
  const wrapResult = run(`(() => {
    const prevNodes = nodes;
    const prevLayout = settings.layout;
    const prevMode = workspaceMode;
    const prevSel = selectedId;
    try {
      workspaceMode = 'freeform';
      settings.layout = 'freeform';
      nodes = [];
      const aud = addFreeformMedia({
        mediaType: 'audio',
        src: 'https://example.com/demo-track.mp3',
        title: 'Test Clip'
      }, 80, 80, { ensureVisible: false });
      updateCanvasMedia(aud.id, { navigator: 'waveform', lastNavigator: 'waveform', navEnabled: true });
      selectedId = aud.id;
      updateCanvasMedia(aud.id, { navEnabled: false, lastNavigator: 'waveform', navigator: 'none' });
      const offSnap = { navEnabled: node(aud.id).media.navEnabled, navigator: node(aud.id).media.navigator, lastNavigator: node(aud.id).media.lastNavigator };
      updateCanvasMedia(aud.id, { navEnabled: true, lastNavigator: offSnap.lastNavigator, navigator: offSnap.lastNavigator });
      const onSnap = { navEnabled: node(aud.id).media.navEnabled, navigator: node(aud.id).media.navigator, lastNavigator: node(aud.id).media.lastNavigator };
      return { offSnap, onSnap };
    } finally {
      nodes = prevNodes;
      settings.layout = prevLayout;
      workspaceMode = prevMode;
      selectedId = prevSel;
    }
  })()`);
  assert.deepEqual(wrapResult.offSnap, { navEnabled: false, navigator: 'none', lastNavigator: 'waveform' });
  assert.deepEqual(wrapResult.onSnap, { navEnabled: true, navigator: 'waveform', lastNavigator: 'waveform' });
})();

console.log('Passed: Audio Navigator Direct Toggle & Seamless Circular Carousel.');

// =========================================================================
// Suite 42: Colour Studio, Palette Library/Creator & Multi-Part Simulator
// =========================================================================
(() => {
  const fs = require('fs');
  const pathMod = require('path');
  const indexHtml = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const csJs = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'color-studio.js'), 'utf8');
  const mainCss = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const toolbarsJs = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'toolbars.js'), 'utf8');
  const interJs = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');

  // 1. HTML loads color-studio.js and exposes trigger buttons on audio play/nav menus, fill menu & attachment popover
  assert.ok(
    indexHtml.includes('src="js/color-studio.js"') &&
    indexHtml.includes('id="btn-audio-play-sim"') &&
    indexHtml.includes('id="btn-audio-nav-sim"') &&
    indexHtml.includes('id="btn-fill-palettes"') &&
    indexHtml.includes('id="btn-att-color-sim"'),
    'index.html must load color-studio.js and wire simulator/palette triggers across audio, card fill, and attachment menus'
  );

  // 2. Curated screenshot palettes, creator CRUD, picker modes, saved stacks, and drag-drop simulator
  assert.ok(
    csJs.includes("name: 'Rocky Road'") &&
    csJs.includes("name: 'Pastel Playful'") &&
    csJs.includes("name: 'Twilight'") &&
    csJs.includes("name: 'Class'") &&
    csJs.includes('function createPalette(') &&
    csJs.includes('function updatePalette(') &&
    csJs.includes('function deletePalette(') &&
    csJs.includes('function toggleFavPalette(') &&
    csJs.includes('function toggleFavColor(') &&
    csJs.includes('function recordRecent(') &&
    csJs.includes('function startSwatchDrag(') &&
    csJs.includes('cs-wheel-canvas') &&
    csJs.includes('cs-sv-canvas') &&
    csJs.includes('cs-spec-grid') &&
    csJs.includes('runEyedropper') &&
    csJs.includes('cs-fave-pals-stack') &&
    csJs.includes('window.ColorStudio'),
    'color-studio.js must implement curated palettes, creator CRUD, grid/wheel/sliders/eyedropper pickers, recents/faves, and drag-drop simulator'
  );

  // 3. Hover-bridge & live preset refresh integration
  assert.ok(
    toolbarsJs.includes("'color-studio-popover'") &&
    toolbarsJs.includes('window.ColorStudio.openForAudioPlay(') &&
    toolbarsJs.includes('window.ColorStudio.openForAudioNav(') &&
    toolbarsJs.includes('window.ColorStudio.openForNodeSurface(') &&
    interJs.includes('window.ColorStudio.openForAttachment(') &&
    mainCss.includes('#color-studio-popover.cs-popover') &&
    mainCss.includes(':root[data-ui-resolved="dark"] #color-studio-popover.cs-popover'),
    'Colour Studio must bridge hover state, wire all object targets, and include full light/dark CSS'
  );

  // 4. Multi-part attachment color normalization, update helper & SVG rendering
  const attAudit = run(`(() => {
    const prevNodes = nodes;
    const prevLayout = settings.layout;
    const prevMode = workspaceMode;
    try {
      workspaceMode = 'freeform';
      settings.layout = 'freeform';
      const n = {
        id: 'att_cs_test',
        title: 'Palette Test',
        parent: null,
        type: 'note',
        x: 0, y: 0, w: 260, h: 120,
        attachments: [normalizeAttachment({ id: 'a1', category: 'sticker', type: 'flower-blossom', anchor: 'top-right', color: '#ebaec0', inkColor: '#4d4b52', accentColor: '#e6da94' })]
      };
      nodes = [n];
      const before = { ...n.attachments[0] };
      updateNodeAttachmentColors(n.id, 'a1', { color: '#7b8df7', inkColor: '#18181b', accentColor: '#ffffff' });
      const after = { ...n.attachments[0] };
      const stickerSvg = renderStickerSVG('flower-blossom', after.color, after.inkColor, after.accentColor);
      const iconSvg = cardIconSVG('star', 'line', { stroke: '#4d4b52', fill: '#f8d5de' });
      return { before, after, stickerSvg, iconSvg };
    } finally {
      nodes = prevNodes;
      settings.layout = prevLayout;
      workspaceMode = prevMode;
    }
  })()`);
  assert.equal(attAudit.before.inkColor, '#4d4b52');
  assert.equal(attAudit.before.accentColor, '#e6da94');
  assert.equal(attAudit.after.color, '#7b8df7');
  assert.equal(attAudit.after.accentColor, '#ffffff');
  assert.ok(attAudit.stickerSvg.includes('fill="#7b8df7"') && attAudit.stickerSvg.includes('fill="#ffffff"'));
  assert.ok(attAudit.iconSvg.includes('stroke="#4d4b52"') && attAudit.iconSvg.includes('fill="#f8d5de"'));
})();

console.log('Passed: Colour Studio, Palette Library/Creator & Multi-Part Simulator.');

// 43. Audio Tier 2 Icon-Only Drop-Down Pill Toolbars (#audio-play-menu & #audio-nav-menu)
(() => {
  const pathMod = require('path');
  const html = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const tbSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'toolbars.js'), 'utf8');
  const csSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'color-studio.js'), 'utf8');

  // 1. Both Tier 2 pills use the exact #card-menu floating icon-only pill class
  const playPillMatch = html.match(/<div id="audio-play-menu" class="dd-panel dd-pill card-tier-pill"[^>]*>([\s\S]*?)<\/div>/);
  const navPillMatch = html.match(/<div id="audio-nav-menu" class="dd-panel dd-pill card-tier-pill"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(playPillMatch, 'Expected #audio-play-menu pill toolbar matching #card-menu');
  assert.ok(navPillMatch, 'Expected #audio-nav-menu pill toolbar matching #card-menu');

  const playPillHtml = playPillMatch[1];
  const navPillHtml = navPillMatch[1];

  // Style browser triggers + Colour Studio triggers
  assert.ok(playPillHtml.includes('id="btn-audio-play-styles-trigger"') && playPillHtml.includes('data-sub-dd="audio-play-style-menu"'));
  assert.ok(playPillHtml.includes('id="btn-audio-play-pill-color"') && playPillHtml.includes('class="tb-btn icon-only"'));
  assert.ok(navPillHtml.includes('id="btn-audio-nav-styles-trigger"') && navPillHtml.includes('data-sub-dd="audio-nav-style-menu"'));
  assert.ok(navPillHtml.includes('id="btn-audio-nav-pill-color"') && navPillHtml.includes('class="tb-btn icon-only"'));

  // Zero text labels inside either icon-only pill
  const playText = playPillHtml.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim();
  const navText = navPillHtml.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim();
  assert.equal(playText, '', '#audio-play-menu must remain icon-only');
  assert.equal(navText, '', '#audio-nav-menu must remain icon-only');

  // 2. Routing in toolbars.js points carousel play/nav focus to the new Tier 2 pills
  assert.ok(tbSrc.includes("if (target === 'play') return 'audio-play-menu';"));
  assert.ok(tbSrc.includes("if (target === 'nav') return 'audio-nav-menu';"));
  assert.ok(tbSrc.includes("const AUDIO_POPOVER_IDS = ['card-menu', 'card-text-menu', 'audio-play-menu', 'audio-nav-menu', 'audio-play-style-menu', 'audio-nav-style-menu'"));
  assert.ok(tbSrc.includes("bindAudioPillColorBtn('btn-audio-play-pill-color', 'audio-play-menu', 'openForAudioPlay');"));
  assert.ok(tbSrc.includes("bindAudioPillColorBtn('btn-audio-nav-pill-color', 'audio-nav-menu', 'openForAudioNav');"));
  assert.ok(tbSrc.includes("$('#audio-play-menu.open')") && tbSrc.includes("$('#audio-nav-menu.open')"));
  assert.ok(tbSrc.includes("const openTier2Pill = $('#card-menu.open, #audio-play-menu.open, #audio-nav-menu.open');"));

  // 3. ColorStudio click-outside ignores the new pill colour triggers
  assert.ok(csSrc.includes('#btn-audio-play-pill-color') && csSrc.includes('#btn-audio-nav-pill-color'));
})();

console.log('Passed: Audio Tier 2 Icon-Only Drop-Down Pill Toolbars.');

// 44. Universal Colour Editing System — Accordion Pill, Fan Deck, Palettes Window & Digital Paint Palette
(() => {
  const pathMod = require('path');
  const html = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const csSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'color-studio.js'), 'utf8');
  const tbSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'toolbars.js'), 'utf8');
  const cssSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');

  // 1. Two-group hover-carousel accordion pill + adjacent paint palette button + fan-out deck
  assert.ok(
    csSrc.includes('id="color-accordion-pill"') &&
    csSrc.includes('cs-vcarousel-g1') &&
    csSrc.includes('cs-vcarousel-g2') &&
    csSrc.includes('id="btn-ca-paint-palette"') &&
    csSrc.includes('function renderFanDeckHTML(') &&
    csSrc.includes('cs-fan-chip') &&
    csSrc.includes('cs-sim-card'),
    'Expected two-group hover-carousel accordion pill, paint palette button, fan-out paint-chip deck, and part simulator'
  );

  // 2. Movable & resizable Palettes Window (Browser + Library + Creator) & Digital Paint Palette (Snap-to-Grid)
  assert.ok(
    csSrc.includes("palettesWinEl.id = 'cs-palettes-window'") &&
    csSrc.includes("paintBoardWinEl.id = 'cs-paint-board-window'") &&
    csSrc.includes('function bindFloatingWindowChrome(') &&
    csSrc.includes('function addPaletteToPaintBoard(') &&
    csSrc.includes('function addPickerToPaintBoard(') &&
    csSrc.includes('function addColorToPaintBoardWells(') &&
    csSrc.includes('function cyclePaintBoardSpan(') &&
    csSrc.includes('function startModuleDrag(') &&
    csSrc.includes('live-audio-play') &&
    csSrc.includes('live-audio-nav') &&
    csSrc.includes('live-att') &&
    csSrc.includes('live-card'),
    'Expected movable/resizable Palettes & Digital Paint Palette windows, snap-to-grid module actions, and live-canvas drag-and-drop'
  );

  // 3. Workspace-wide wiring across card fill, border, effect, connector line, card/map text, and inline text selection
  assert.ok(
    html.includes('id="btn-border-palettes"') &&
    html.includes('id="btn-shadow-palettes"') &&
    tbSrc.includes("'btn-fill-trigger': 'fill'") &&
    tbSrc.includes("'btn-card-text-color': 'cardText'") &&
    tbSrc.includes("'btn-map-text-color': 'cardText'") &&
    tbSrc.includes("'btn-line-color-trigger': 'line'") &&
    tbSrc.includes('window._applySelColorFromStudio =') &&
    tbSrc.includes('window.ColorStudio.openForSelectionText(') &&
    tbSrc.includes("'cs-palettes-window', 'cs-paint-board-window'"),
    'Expected unified routing across cards, borders, effects, lines, text, and selection colours'
  );

  // 4. Polished light & dark CSS for accordion, fan deck, floating windows, and 4-column snap grid
  assert.ok(
    cssSrc.includes('.cs-acc-pill') &&
    cssSrc.includes('.cs-fan-deck') &&
    cssSrc.includes('.cs-float-win') &&
    cssSrc.includes('.cs-pb-grid') &&
    cssSrc.includes('grid-template-columns: repeat(4, minmax(0, 1fr))') &&
    cssSrc.includes(':root[data-ui-resolved="dark"] .cs-float-win'),
    'Expected complete light/dark studio styles for accordion, fan deck, floating windows, and 4-column snap grid'
  );

  // 5. Collapsed default pill, two-step Group 1 accordion -> Palettes browser flow, and Group 2 collapse flow
  assert.ok(
    csSrc.includes('let accordionExpanded = false;') &&
    csSrc.includes('if (!wasExpanded) {') &&
    csSrc.includes('accordionExpanded = true;') &&
    csSrc.includes("openPalettesWindow({ view: 'browser' });") &&
    csSrc.includes('if (wasExpanded) {') &&
    csSrc.includes('accordionExpanded = false;') &&
    cssSrc.includes('.cs-paint-pal-btn') &&
    cssSrc.includes('border-radius: 14px;'),
    'Expected collapsed default pill, two-step Group 1 expand-then-browse flow, Group 2 accordion collapse, and squircle paint palette button'
  );

  // 6. Frameless 3D vertical spring hover carousels + in-place top/bottom angled palette browser fan
  assert.ok(
    csSrc.includes('function renderVCarFrame(') &&
    csSrc.includes('function ensureVCarLoop(') &&
    csSrc.includes('function commitVCarSnap(') &&
    csSrc.includes('rotateX(') &&
    csSrc.includes('cs-vcar-drawer') &&
    csSrc.includes('cs-pal-browser-wrap') &&
    csSrc.includes('data-cs-pal-edge="top"') &&
    csSrc.includes('data-cs-pal-edge="bottom"') &&
    csSrc.includes('cs-pal-fan-nav is-up') &&
    csSrc.includes('cs-pal-fan-nav is-down') &&
    csSrc.includes('cs-pal-fan-card is-prev') &&
    csSrc.includes('cs-pal-fan-card is-next') &&
    cssSrc.includes('.cs-vcar-drawer') &&
    cssSrc.includes('.cs-vcar-slot[data-c-focus="1"]') &&
    cssSrc.includes('.cs-pal-fan-card.is-prev') &&
    cssSrc.includes('.cs-pal-fan-card.is-next'),
    'Expected frameless 3D vertical spring hover carousels and in-place top/bottom angled palette browser fan'
  );

  // 7. Dynamic auto-sizing Digital Paint Palette that grows & shrinks with content
  assert.ok(
    csSrc.includes('function computePaintBoardAutoWidth(') &&
    csSrc.includes('function applyPaintBoardAutoBounds(') &&
    csSrc.includes('function resetPaintBoardAutoSize(') &&
    csSrc.includes('autoHeightSupported = false') &&
    csSrc.includes('autoHeightSupported: true') &&
    cssSrc.includes('.cs-paint-board-win') &&
    cssSrc.includes('height: auto;') &&
    cssSrc.includes('.cs-pb-wells.is-vertical.is-rows-1'),
    'Expected dynamic auto-sizing Digital Paint Palette bounds and row-responsive wells'
  );

  // 8. Constant total palette width + layered paper-chip continuous sift-through interaction
  assert.ok(
    csSrc.includes('function applyPaletteSift(') &&
    csSrc.includes('function clearPaletteSift(') &&
    csSrc.includes('function bindPaletteSiftEvents(') &&
    csSrc.includes('data-cs-sift-strip="h"') &&
    csSrc.includes('data-cs-sift-strip="v"') &&
    csSrc.includes("cell.setAttribute('data-sift-focus', '1')") &&
    cssSrc.includes('width: 176px;') &&
    cssSrc.includes('flex: 1 1 0;') &&
    cssSrc.includes('.cs-acc-pal-strip .cs-acc-sw[data-sift-focus="1"]') &&
    cssSrc.includes('.cs-win-sw[data-sift-focus="1"]') &&
    cssSrc.includes('.cs-paper-layer[data-sift-focus="1"]'),
    'Expected constant total palette width with flex-fitted swatches and continuous sift-through riffling'
  );

  // 9. Sift-through bugfix, style-accurate live simulator, zero dropdown jump, style-only audio browsers & native FLIP Paint Board blocks
  assert.ok(
    csSrc.includes('if (dragBead || moduleDrag) {') &&
    !csSrc.includes('if (activeDrag)') &&
    csSrc.includes('data-cs-sim-fill="playBtnColor"') &&
    !csSrc.includes('cs-sim-parts-bar') &&
    !csSrc.includes('stroke-dasharray') &&
    csSrc.includes('function syncSimulatorLiveInPlace(') &&
    csSrc.includes('function syncActiveVisualsInPlace(') &&
    tbSrc.includes("if (panel.id === 'color-studio-popover')") &&
    csSrc.includes('function animatePaintBoardFlip(') &&
    csSrc.includes('function startPaintBoardBlockDrag(') &&
    csSrc.includes('function startPaintBoardBlockResize(') &&
    csSrc.includes('cs-pb-blk-resize') &&
    csSrc.includes('cs-pb-drag-clone') &&
    !csSrc.includes('cs-pb-span-btn') &&
    !html.includes('id="audio-play-bg-input"') &&
    !html.includes('id="audio-nav-bg-input"') &&
    cssSrc.includes('.card-audio-play-btn.has-custom-play-colors.play-style-ghost'),
    'Expected fixed sift-through handler, style-accurate live simulator without dashed ring or redundant tabs, jump-free dropdown updates, style-only audio browsers, and native FLIP drag/resize Paint Board blocks'
  );

  // 10. Unified Shelf->Canvas native drag, readable Shelf text thumbnails, Retina wheel fix, single-part simulator hiding, physical card-sift physics & side-by-side Paint Board drag/split
  {
    const interSrc = fs.readFileSync(require('path').join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');
    assert.ok(
      interSrc.includes('function beginStashNativeCanvasDrag(') &&
      interSrc.includes('fromStash: true') &&
      interSrc.includes('beginStashNativeCanvasDrag(st, e)') &&
      interSrc.includes('stash-text-replica-node') &&
      interSrc.includes('is-text-replica-stage') &&
      csSrc.includes('ctx.createImageData(pxSize, pxSize)') &&
      csSrc.includes("if (!parts || parts.length <= 1) return '';") &&
      csSrc.includes("'--sift-tx'") &&
      csSrc.includes("'--sift-ty'") &&
      csSrc.includes("'--sift-rot'") &&
      csSrc.includes("'--sift-sc'") &&
      csSrc.includes('function applyPaintBoardSpanClass(') &&
      csSrc.includes('is-drop-side-left') &&
      csSrc.includes('is-drop-side-right') &&
      csSrc.includes('cs-pb-blk-drag') &&
      cssSrc.includes('.cs-pb-module.is-drop-side-left::before') &&
      cssSrc.includes('.cs-pb-module.is-drop-side-right::after') &&
      cssSrc.includes('.stash-text-replica-node'),
      'Expected unified Shelf->Canvas native drag, readable Shelf text thumbnails, full-DPR colour wheel, hidden single-part simulator, physical card-sift physics, and side-by-side Digital Paint Palette drag/split'
    );
  }
})();

console.log('Passed: Universal Colour Editing System (Accordion, Fan Deck, Palettes Window & Digital Paint Palette).');

// ---------- 45. Frameless Audio Object (Vinyl Sleeve Detachment, Proportional Scaling, Vinyl Colours & Dedicated Toolbar) ----------
(() => {
  const pathMod = require('path');

  // 1. Frameless predicate & proportional sizing helpers
  assert.strictEqual(run("isFramelessAudioNav('vinyl-sleeve')"), true);
  assert.strictEqual(run("isFramelessAudioNav('bar')"), false);
  assert.strictEqual(run("isFramelessAudioNav('editorial')"), false);
  assert.strictEqual(run('clampFramelessAudioWidth(100)'), 150);
  assert.strictEqual(run('clampFramelessAudioWidth(290)'), 290);
  assert.strictEqual(run('clampFramelessAudioWidth(900)'), 640);
  assert.strictEqual(run('framelessAudioHeightForWidth(290)'), 204);
  assert.strictEqual(run('framelessAudioHeightForWidth(435)'), 306);

  // 2. Normalization preserves vinylDiscColor & vinylLabelColor
  const normMedia = run(`normalizeCanvasMediaConfig({
    mediaType: 'audio',
    navigator: 'vinyl-sleeve',
    vinylDiscColor: '#9b2c2c',
    vinylLabelColor: '#f6ad55',
    playBtnColor: '#fefcbf'
  })`);
  assert.strictEqual(normMedia.vinylDiscColor, '#9b2c2c');
  assert.strictEqual(normMedia.vinylLabelColor, '#f6ad55');
  assert.strictEqual(normMedia.playBtnColor, '#fefcbf');

  // 3. Tight proportional sizing standalone AND inside wide Page Mode (never stretches to 860px)
  const vsCheck = run(`(() => {
    const prevNodes = nodes;
    const prevSettings = settings;
    const prevMode = workspaceMode;
    const prevSel = [...selectedIds];
    const prevSelId = selectedId;
    try {
      const vsNode = normalizeNode({
        id: 'vs-standalone-test',
        nodeKind: 'media',
        title: 'Vinyl',
        parent: null,
        x: 40,
        y: 40,
        media: { mediaType: 'audio', navigator: 'vinyl-sleeve', vinylDiscColor: '#9b2c2c', vinylLabelColor: '#f6ad55', playBtnColor: '#fefcbf' }
      });
      const isFramelessStandalone = isFramelessAudioObject(vsNode);
      const baseSz = nodeSize(vsNode);
      vsNode.style = { customWidth: 380 };
      const scaledSz = nodeSize(vsNode);
      const expectedScaledH = framelessAudioHeightForWidth(380);

      const blank = makeBlankPageMap('Vinyl Test');
      workspaceMode = 'page';
      nodes = blank.nodes.map(n => normalizeNode({ ...n }));
      settings = { ...blank.settings };
      const pageVs = addFreeformMedia({
        mediaType: 'audio',
        navigator: 'vinyl-sleeve',
        vinylDiscColor: '#2d3748',
        vinylLabelColor: '#ecc94b'
      }, 0, 0, { ensureVisible: false });
      layout();
      const posInPage = positions[pageVs.id];

      setSelection([pageVs.id], pageVs.id);
      applyStyleChange({ fill: '#ff0000', borderColor: '#00ff00', shape: 'ticket', shadow: 'elevated' }, { forceScope: 'node' });
      const styleAfterCardPatch = { fill: pageVs.style?.fill, shape: pageVs.style?.shape, borderColor: pageVs.style?.borderColor };

      const nonAudioTpl = CARD_TEMPLATES.find(t => t && !t.audioOnly);
      const appliedNonAudio = nonAudioTpl ? applyCardTemplate([pageVs.id], nonAudioTpl.id) : null;
      const droppedNonAudio = applyDroppedElement(pageVs.id, { kind: 'shape', value: 'pill' });
      const insertedAtt = insertCardItem(pageVs, { kind: 'attachment', attachment: { type: 'tape', anchor: 'top' } });

      const markup = cardMarkup(pageVs, posInPage, new Set([pageVs.id]));

      const otherAudioTpl = CARD_TEMPLATES.find(t => t && t.audioOnly && t.audioConfig?.navigator !== 'vinyl-sleeve');
      const switchedAudio = otherAudioTpl ? applyCardTemplate([pageVs.id], otherAudioTpl.id) : true;
      const framelessAfterSwitch = otherAudioTpl ? isFramelessAudioObject(pageVs) : false;

      return {
        isFramelessStandalone,
        baseSz,
        scaledSz,
        expectedScaledH,
        posInPage,
        styleAfterCardPatch,
        appliedNonAudio,
        droppedNonAudio,
        insertedAtt,
        markup,
        switchedAudio,
        framelessAfterSwitch
      };
    } finally {
      workspaceMode = prevMode;
      nodes = prevNodes;
      settings = prevSettings;
      setSelection(prevSel, prevSelId);
      layout();
    }
  })()`);

  assert.strictEqual(vsCheck.isFramelessStandalone, true);
  assert.strictEqual(vsCheck.baseSz.width, 290);
  assert.strictEqual(vsCheck.baseSz.height, 204);
  assert.strictEqual(vsCheck.scaledSz.width, 380);
  assert.strictEqual(vsCheck.scaledSz.height, vsCheck.expectedScaledH);
  assert.ok(vsCheck.posInPage, 'Expected position for Vinyl Sleeve inside Page Mode');
  assert.strictEqual(vsCheck.posInPage.width, 290, 'Vinyl Sleeve must stay 290px wide in Page Mode instead of stretching to full 860px row');
  assert.strictEqual(vsCheck.posInPage.height, 204, 'Vinyl Sleeve height must stay locked to 204px proportional aspect ratio');
  assert.strictEqual(vsCheck.styleAfterCardPatch.fill, undefined, 'applyStyleChange must not apply card fill to frameless Vinyl Sleeve');
  assert.strictEqual(vsCheck.styleAfterCardPatch.shape, undefined, 'applyStyleChange must not apply card shape to frameless Vinyl Sleeve');
  assert.strictEqual(vsCheck.styleAfterCardPatch.borderColor, undefined, 'applyStyleChange must not apply card border to frameless Vinyl Sleeve');
  assert.strictEqual(vsCheck.appliedNonAudio, false, 'Non-audio card template must not apply to frameless Vinyl Sleeve');
  assert.strictEqual(vsCheck.droppedNonAudio, false, 'Non-audio dropped card element must not mutate frameless Vinyl Sleeve');
  assert.strictEqual(vsCheck.insertedAtt, null, 'insertCardItem must reject card attachments on frameless Vinyl Sleeve');
  assert.ok(vsCheck.markup.includes('is-frameless-audio-object'), 'Expected .is-frameless-audio-object class');
  assert.ok(vsCheck.markup.includes('data-frameless-audio="1"'), 'Expected data-frameless-audio="1" attribute');
  assert.ok(vsCheck.markup.includes('--vs-scale:1.0000'), 'Expected --vs-scale CSS variable on frameless Vinyl Sleeve');
  assert.ok(vsCheck.markup.includes('--vs-disc-bg:radial-gradient') && vsCheck.markup.includes('#2d3748'), 'Expected custom vinyl disc colour groove gradient variable');
  assert.ok(vsCheck.markup.includes('--vs-label-bg:#ecc94b'), 'Expected custom vinyl label colour variable');
  assert.ok(vsCheck.markup.includes('cm-vs-resize-handle'), 'Expected proportional corner resize handle');
  assert.ok(!vsCheck.markup.includes('node-shape-svg'), 'Frameless Vinyl Sleeve must never render a card SVG shape');
  assert.strictEqual(vsCheck.switchedAudio, true, 'Audio-only template should still switch frameless Vinyl Sleeve cleanly');
  assert.strictEqual(vsCheck.framelessAfterSwitch, false);

  // 4. Dedicated toolbar, ColorStudio target, CSS, and proportional resize / object context menu wiring
  const htmlSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const cssSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const tbSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'toolbars.js'), 'utf8');
  const csSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'color-studio.js'), 'utf8');
  const intSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');

  assert.ok(
    htmlSrc.includes('id="float-btn-audio-cover"') &&
    htmlSrc.includes('id="float-btn-vinyl-color"') &&
    htmlSrc.includes('id="float-btn-audio-templates"'),
    'Expected dedicated Vinyl Sleeve floating toolbar buttons (Cover Art, Vinyl Colour, Templates) in index.html'
  );
  assert.ok(
    cssSrc.includes('.node.is-canvas-media.cm-kind-audio.is-frameless-audio-object') &&
    cssSrc.includes('.cm-vs-stage') &&
    cssSrc.includes('--vs-disc-bg') &&
    cssSrc.includes('--vs-label-bg') &&
    cssSrc.includes('.cm-vs-resize-handle'),
    'Expected frameless Vinyl Sleeve CSS stripping card chrome and scaling via --vs-scale'
  );
  assert.ok(
    tbSrc.includes('singleFramelessAudio') &&
    tbSrc.includes('openForVinylSleeve') &&
    tbSrc.includes("act === 'audio-cover'") &&
    tbSrc.includes("act === 'vinyl-color'") &&
    tbSrc.includes("act === 'audio-templates'"),
    'Expected toolbars.js to wire dedicated Vinyl Sleeve floating toolbar controls and hide card/layout/navigator chrome'
  );
  assert.ok(
    csSrc.includes('function makeVinylSleeveTarget(') &&
    csSrc.includes('openForVinylSleeve(') &&
    csSrc.includes('function isOpen(') &&
    csSrc.includes('#float-btn-vinyl-color'),
    'Expected ColorStudio to provide 3-part Vinyl Sleeve simulator target, openForVinylSleeve, and isOpen'
  );
  assert.ok(
    intSrc.includes('const isFramelessAudio = typeof isFramelessAudioObject') &&
    intSrc.includes('VINYL_SLEEVE_RATIO') &&
    intSrc.includes('Reset vinyl size to default') &&
    intSrc.includes('hideHierarchy'),
    'Expected interactions.js to wire proportional corner resizing, live --vs-scale sync, and object-only context menu for Vinyl Sleeve'
  );
})();

console.log('Passed: Frameless Audio Object (Vinyl Sleeve Detachment, Proportional Scaling, Vinyl Colours & Dedicated Toolbar).');

// ---------------------------------------------------------------------------
// 46. Permanent Media Library, Shelf vs Library Semantics, Smart Upload Routing
//     & IndexedDB Safeguards (Ref-Checked GC + Shelf Binary Uploads)
// ---------------------------------------------------------------------------
(function testPermanentMediaLibraryAndSafeguards() {
  const pathMod = require('path');
  const res = run(`(() => {
    const prevLib = structuredClone(library);
    const prevMode = workspaceMode;
    const prevNodes = structuredClone(nodes);
    const prevSettings = structuredClone(settings);
    const prevStashFolders = structuredClone(stashFolders);
    const prevStashItems = structuredClone(stashItems);
    const prevLibFolders = structuredClone(mediaLibraryFolders);
    const prevLibItems = structuredClone(mediaLibraryItems);
    const prevHistory = structuredClone(history);
    const prevFuture = structuredClone(future);

    const prevLocalStorage = localStorage;
    const memStore = new Map();
    localStorage = {
      getItem: k => (memStore.has(k) ? memStore.get(k) : null),
      setItem: (k, v) => { memStore.set(k, String(v)); },
      removeItem: k => { memStore.delete(k); }
    };

    try {
      // Reset Media Library cleanly
      mediaLibraryFolders = createDefaultMediaLibraryFolders();
      mediaLibraryItems = [];
      saveMediaLibrary();

      // Create two distinct maps to verify global persistence across maps
      const mapA = makeBlankFreeformMap('Map A');
      const mapB = makeBlankFreeformMap('Map B');
      library.maps = [mapA, mapB];
      library.activeId = mapA.id;
      activateMap(mapA.id, false);

      // 1. Flattened Library root (Images, Music, Videos, PDFs, Embeds directly at root — no redundant Media wrapper) + custom folders
      const libRootIds = getStashFolderChildren(null, 'library').map(f => f.id);
      const customRoot = createStashFolder('Backgrounds', null, { scope: 'library' });
      const customSub = createStashFolder('Paper Textures', customRoot.id, { scope: 'library' });
      const routeInCustom = resolveUploadTargetFolderId(customSub.id, 'image', 'library');
      const routeAtRoot = resolveUploadTargetFolderId(null, 'audio', 'library');
      const routeInMediaSys = resolveUploadTargetFolderId('lib_media_images', 'pdf', 'library');
      const routeInCatSys = resolveUploadTargetFolderId('lib_media_photos', 'video', 'library');

      // 2. Upload image to Library inside custom folder using idb:// ref
      const blobShared = 'mb_test_shared_001';
      const blobSharedRef = toIdbMediaRef(blobShared);
      const libImg = addUploadedMediaItemToDrawer({
        mediaType: 'image',
        title: 'linen.png',
        src: blobSharedRef,
        contentHash: 'hash_linen_001',
        thumbSrc: 'data:image/jpeg;base64,tinythumb'
      }, { scope: 'library', activeFolderId: customSub.id });

      // Uploaded image must NOT automatically have a caption
      const uploadedImgCaption = libImg?.nodes?.[0]?.media?.caption ?? null;

      // Duplicate upload (same contentHash, even with different filename/blob) must be blocked in Library
      let dupUploadCallbackHit = false;
      const dupUpload = addUploadedMediaItemToDrawer({
        mediaType: 'image',
        title: 'linen_copy.png',
        src: toIdbMediaRef('mb_test_dup_999'),
        contentHash: 'hash_linen_001'
      }, { scope: 'library', activeFolderId: customSub.id, onDuplicate: () => { dupUploadCallbackHit = true; } });
      const dupUploadBlocked = dupUpload === null && dupUploadCallbackHit;

      // Upload audio at root -> auto-routes to lib_media_music
      const blobAudio = 'mb_test_audio_002';
      const libAudio = addUploadedMediaItemToDrawer({
        mediaType: 'audio',
        title: 'ambient.mp3',
        src: toIdbMediaRef(blobAudio)
      }, { scope: 'library', activeFolderId: null });

      // 3. Safeguard #2: Upload binary file to Shelf -> persists idb:// ref (not raw base64) in stashItems
      const blobShelfOnly = 'mb_test_shelf_003';
      const shelfUpload = addUploadedMediaItemToDrawer({
        mediaType: 'pdf',
        title: 'brief.pdf',
        src: toIdbMediaRef(blobShelfOnly)
      }, { scope: 'shelf', activeFolderId: null });

      const shelfPdfNode = shelfUpload?.nodes?.[0];
      const shelfUsesIdbRef = Boolean(shelfPdfNode && isIdbMediaRef(shelfPdfNode.media?.src));

      // 4. Library -> Canvas Copy (1-to-many): master stays intact & independent node IDs spawned
      const libCountBefore = mediaLibraryItems.length;
      const placed1 = restoreStashItemToCanvas(libImg.id, 120, 140, { scope: 'library', keepInDrawer: true });
      const placed2 = restoreStashItemToCanvas(libImg.id, 420, 140, { scope: 'library', keepInDrawer: true });
      const libStillHasMaster = mediaLibraryItems.some(it => it.id === libImg.id);
      const libCountAfterCopy = mediaLibraryItems.length;
      const distinctCanvasIds = Boolean(placed1 && placed2 && placed1.id !== placed2.id);

      // Map Undo removes canvas copy without touching Library master
      undo();
      const placed2RemovedByUndo = !nodes.some(n => n.id === placed2.id);
      const libMasterUntouchedByUndo = mediaLibraryItems.some(it => it.id === libImg.id);

      // 5. Shelf -> Canvas Move (1-to-1): removes from Shelf on drop
      const shelfCountBeforeMove = stashItems.length;
      const movedFromShelf = restoreStashItemToCanvas(shelfUpload.id, 300, 320, { scope: 'shelf' });
      const shelfRemovedOnMove = !stashItems.some(it => it.id === shelfUpload.id) && stashItems.length === shelfCountBeforeMove - 1;

      // 6. Canvas -> Library Copy: keeps original node on canvas; rejects non-media; blocks duplicates!
      const textCard = addFreeformCard('Regular Note Card', 50, 50, { ensureVisible: false });
      const rejectedNonMedia = copyNodesToMediaLibrary([textCard.id]);
      const dupCanvasCopyRes = copyNodesToMediaLibrary([placed1.id]);
      const dupCanvasBlocked = dupCanvasCopyRes.items.length === 0 && dupCanvasCopyRes.skippedDuplicates === 1;
      const freshCanvasImg = addFreeformMedia({ mediaType: 'image', src: 'https://example.com/fresh-canvas.png' }, 260, 260, { ensureVisible: false });
      const copiedMediaFromCanvas = copyNodesToMediaLibrary([freshCanvasImg.id]);
      const repeatCanvasCopyRes = copyNodesToMediaLibrary([freshCanvasImg.id]);
      const repeatCanvasBlocked = repeatCanvasCopyRes.items.length === 0 && repeatCanvasCopyRes.skippedDuplicates === 1;
      const canvasNodeKeptAfterCopy = nodes.some(n => n.id === freshCanvasImg.id);

      // 7. Global persistence across maps: save Map A snapshot (persist is stubbed in test harness), switch to Map B
      mapA.nodes = structuredClone(nodes);
      mapA.stashItems = structuredClone(stashItems);
      activateMap(mapB.id, false);
      const libVisibleInMapB = mediaLibraryItems.some(it => it.id === libImg.id) && mediaLibraryItems.some(it => it.id === libAudio.id);
      const mapBShelfEmpty = stashItems.length === 0;

      // Also verify Safeguard #1 (Reference-Checked IndexedDB GC):
      // Even though we are on Map B, Map A's canvas node (placed1) STILL references blobShared!
      // Delete Library copy referencing blobShared while on Map B:
      const allSharedLibIds = mediaLibraryItems
        .filter(it => collectIdbBlobIdsFromValue(it).has(blobShared))
        .map(it => it.id);
      allSharedLibIds.forEach(id => removeStashItem(id, { scope: 'library' }));

      const stillRefdByInactiveMapA = isIdbBlobReferenced(blobShared);
      // Audio blob is ONLY in Library; deleting it should leave zero references!
      const audioRefdBeforeDelete = isIdbBlobReferenced(blobAudio);
      removeStashItem(libAudio.id, { scope: 'library' });
      const audioRefdAfterDelete = isIdbBlobReferenced(blobAudio);

      // Delete custom folder -> promotes remaining items cleanly
      const libImg2 = addUploadedMediaItemToDrawer({
        mediaType: 'image',
        title: 'texture.png',
        src: 'https://example.com/texture.png'
      }, { scope: 'library', activeFolderId: customSub.id });
      const deletedSub = deleteStashFolder(customSub.id, { scope: 'library' });
      const promotedItem = mediaLibraryItems.find(it => it.id === libImg2.id);

      // Verify Shelf also protects idb:// refs in Safeguard #1
      const blobShelfProtected = 'mb_test_shelf_guard_004';
      const shelfGuardItem = addUploadedMediaItemToDrawer({
        mediaType: 'image',
        title: 'guard.png',
        src: toIdbMediaRef(blobShelfProtected)
      }, { scope: 'shelf', activeFolderId: null });
      const refdWhileInShelf = isIdbBlobReferenced(blobShelfProtected);
      removeStashItem(shelfGuardItem.id, { scope: 'shelf' });
      const refdAfterShelfDelete = isIdbBlobReferenced(blobShelfProtected);

      // Reload from localStorage key MEDIA_LIBRARY_STORAGE_KEY to confirm clean serialization
      const persistedRaw = localStorage.getItem(MEDIA_LIBRARY_STORAGE_KEY);
      const parsedLib = persistedRaw ? JSON.parse(persistedRaw) : null;

      return {
        libRootIds,
        customRoot,
        customSub,
        routeInCustom,
        routeAtRoot,
        routeInMediaSys,
        routeInCatSys,
        libImgFolderId: libImg?.folderId,
        uploadedImgCaption,
        dupUploadBlocked,
        libAudioFolderId: libAudio?.folderId,
        shelfUsesIdbRef,
        libCountBefore,
        libCountAfterCopy,
        libStillHasMaster,
        distinctCanvasIds,
        placed2RemovedByUndo,
        libMasterUntouchedByUndo,
        movedFromShelf: Boolean(movedFromShelf),
        shelfRemovedOnMove,
        rejectedNonMediaLen: rejectedNonMedia.items.length,
        rejectedNonMediaFlag: rejectedNonMedia.rejectedNonMedia,
        dupCanvasBlocked,
        copiedMediaFromCanvasLen: copiedMediaFromCanvas.items.length,
        repeatCanvasBlocked,
        canvasNodeKeptAfterCopy,
        libVisibleInMapB,
        mapBShelfEmpty,
        stillRefdByInactiveMapA,
        audioRefdBeforeDelete,
        audioRefdAfterDelete,
        deletedSub,
        promotedFolderId: promotedItem?.folderId,
        refdWhileInShelf,
        refdAfterShelfDelete,
        hasPersistedLib: Boolean(parsedLib && Array.isArray(parsedLib.items) && Array.isArray(parsedLib.folders))
      };
    } finally {
      localStorage = prevLocalStorage;
      library = prevLib;
      workspaceMode = prevMode;
      nodes = prevNodes;
      settings = prevSettings;
      stashFolders = prevStashFolders;
      stashItems = prevStashItems;
      mediaLibraryFolders = prevLibFolders;
      mediaLibraryItems = prevLibItems;
      history = prevHistory;
      future = prevFuture;
      layout();
    }
  })()`);

  assert.deepStrictEqual(res.libRootIds, ['lib_media_images', 'lib_media_music', 'lib_media_videos', 'lib_media_pdfs', 'lib_media_embeds'], 'Library root must show Images, Music, Videos, PDFs, Embeds directly without a redundant Media wrapper');
  assert.ok(res.customRoot && res.customRoot.parentId === null, 'Library should support custom folders at root');
  assert.ok(res.customSub && res.customSub.parentId === res.customRoot.id, 'Library should support nested custom folders');
  assert.strictEqual(res.routeInCustom, res.customSub.id, 'Uploading inside a custom folder must place files into that custom folder');
  assert.strictEqual(res.routeAtRoot, 'lib_media_music', 'Uploading audio at root must auto-route to Music');
  assert.strictEqual(res.routeInMediaSys, 'lib_media_pdfs', 'Uploading PDF inside Images system folder must auto-route to PDFs');
  assert.strictEqual(res.routeInCatSys, 'lib_media_videos', 'Uploading video inside Photos system category must auto-route to Videos');
  assert.strictEqual(res.libImgFolderId, res.customSub.id);
  assert.strictEqual(res.uploadedImgCaption, '', 'Uploaded images must NOT automatically get a caption from filename');
  assert.strictEqual(res.dupUploadBlocked, true, 'Media Library must block duplicate uploads with matching contentHash');
  assert.strictEqual(res.libAudioFolderId, 'lib_media_music');
  assert.strictEqual(res.shelfUsesIdbRef, true, 'Safeguard #2: Shelf binary uploads must persist idb:// blob refs instead of raw base64');
  assert.strictEqual(res.libCountBefore, res.libCountAfterCopy, 'Library copy-on-drop must keep item count unchanged');
  assert.strictEqual(res.libStillHasMaster, true, 'Library master must remain intact after dropping copies onto canvas');
  assert.strictEqual(res.distinctCanvasIds, true, 'Multiple drops from Library must spawn independent canvas node IDs');
  assert.strictEqual(res.placed2RemovedByUndo, true, 'Map Undo must remove the dropped canvas copy');
  assert.strictEqual(res.libMasterUntouchedByUndo, true, 'Map Undo must NOT affect global Media Library');
  assert.strictEqual(res.movedFromShelf, true);
  assert.strictEqual(res.shelfRemovedOnMove, true, 'Shelf drag-out must remain 1-to-1 Move');
  assert.strictEqual(res.rejectedNonMediaLen, 0, 'Media Library must reject non-media canvas cards');
  assert.strictEqual(res.dupCanvasBlocked, true, 'Dragging a Library copy from canvas back into Library must not create a duplicate');
  assert.strictEqual(res.copiedMediaFromCanvasLen, 1, 'Fresh canvas media node must copy cleanly to Media Library');
  assert.strictEqual(res.repeatCanvasBlocked, true, 'Saving the same canvas media node to Library twice must be blocked');
  assert.strictEqual(res.canvasNodeKeptAfterCopy, true, 'Copying canvas media to Library must keep the original node on canvas');
  assert.strictEqual(res.libVisibleInMapB, true, 'Global Media Library must persist across map switches');
  assert.strictEqual(res.mapBShelfEmpty, true, 'Shelf must stay scoped per map');
  assert.strictEqual(res.stillRefdByInactiveMapA, true, 'Safeguard #1: Deleting Library asset must NOT orphan/GC an idb:// blob still referenced by an inactive map');
  assert.strictEqual(res.audioRefdBeforeDelete, true);
  assert.strictEqual(res.audioRefdAfterDelete, false, 'Safeguard #1: Unreferenced idb:// blob must report zero references after Library deletion so it can be GCd');
  assert.strictEqual(res.deletedSub, true);
  assert.strictEqual(res.promotedFolderId, res.customRoot.id, 'Deleting a custom subfolder must promote its assets to parent folder');
  assert.strictEqual(res.refdWhileInShelf, true, 'Safeguard #1: Active Shelf idb:// refs must be counted');
  assert.strictEqual(res.refdAfterShelfDelete, false);
  assert.strictEqual(res.hasPersistedLib, true, 'Media Library metadata must serialize to MEDIA_LIBRARY_STORAGE_KEY');

  // Structural verification of HTML, CSS, Render & Interactions wiring
  const htmlSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const cssSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const renSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'render.js'), 'utf8');
  const intSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');

  assert.ok(
    htmlSrc.includes('class="stash-drawer-dock"') &&
    htmlSrc.includes('id="stash-scope-switch"') &&
    htmlSrc.includes('id="stash-scope-shelf"') &&
    htmlSrc.includes('id="stash-scope-library"') &&
    htmlSrc.includes('id="stash-drawer-title"') &&
    htmlSrc.includes('id="stash-btn-upload"') &&
    htmlSrc.includes('id="stash-picker-bar"') &&
    htmlSrc.includes('data-ctx="save-to-library"'),
    'Expected bottom icon-only Shelf|Library dock, clean header title, Upload button, Picker bar, and Save to Library context action in index.html'
  );
  assert.ok(
    cssSrc.includes('.stash-drawer-dock') &&
    cssSrc.includes('.stash-scope-switch') &&
    cssSrc.includes('.stash-scope-thumb') &&
    cssSrc.includes('.stash-picker-bar') &&
    cssSrc.includes('.is-library-copy-source') &&
    cssSrc.includes('.drag-ghost-copy-badge') &&
    cssSrc.includes('.is-library-incompatible'),
    'Expected CSS rules for bottom icon dock, sliding thumb, picker bar, solid copy source, copy + badge, and incompatible drop state'
  );
  assert.ok(
    renSrc.includes('function renderMediaSrcAttrs(') &&
    renSrc.includes('data-idb-src'),
    'Expected render.js to emit hydrated media src & data-idb-src attributes'
  );
  assert.ok(
    intSrc.includes('openMediaPickerSession') &&
    intSrc.includes('attachDrawerItemToTarget') &&
    intSrc.includes('processDrawerUploadFiles') &&
    intSrc.includes('updateDrawerTabDragDwell') &&
    intSrc.includes('Save to Library'),
    'Expected interactions.js to wire Contextual Picker Mode, batch uploads, tab dwell, and Save to Library actions'
  );
})();

console.log('Passed: Permanent Media Library, Shelf vs Library Semantics, Smart Upload Routing & IndexedDB Safeguards.');

// ===== Suite 47: Shelf Stacking, Inline Audio/Video Playback & Audio Renaming =====
(() => {
  const res = run(`(() => {
    const prevLocalStorage = localStorage;
    const prevLib = library;
    const prevMode = workspaceMode;
    const prevNodes = nodes;
    const prevSettings = settings;
    const prevStashFolders = stashFolders;
    const prevStashItems = stashItems;
    const prevLibFolders = mediaLibraryFolders;
    const prevLibItems = mediaLibraryItems;
    const prevHistory = history;
    const prevFuture = future;
    try {
      const store = new Map();
      localStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => { store.set(String(k), String(v)); },
        removeItem: (k) => { store.delete(k); }
      };
      workspaceMode = 'freeform';
      nodes = [];
      settings = { ...settings };
      stashFolders = [];
      stashItems = [];
      mediaLibraryFolders = createDefaultMediaLibraryFolders();
      mediaLibraryItems = [];
      history = [];
      future = [];

      // 1. Add two identical media items and a distinct item to Shelf -> should stack to 2 groups (count 2, count 1)
      const img1 = addUploadedMediaItemToDrawer({
        mediaType: 'image',
        title: 'poster.png',
        src: 'https://example.com/poster.png',
        contentHash: 'hash_poster_001'
      }, { scope: 'shelf', activeFolderId: null });
      const img2 = addUploadedMediaItemToDrawer({
        mediaType: 'image',
        title: 'poster.png',
        src: 'https://example.com/poster.png',
        contentHash: 'hash_poster_001'
      }, { scope: 'shelf', activeFolderId: null });
      const audShelf = addUploadedMediaItemToDrawer({
        mediaType: 'audio',
        title: 'demo_track.mp3',
        src: 'https://example.com/demo.mp3',
        contentHash: 'hash_audio_001'
      }, { scope: 'shelf', activeFolderId: null });

      // Add two identical non-media cards directly to Shelf
      const cardA = addFreeformCard(0, 0, { title: 'Checklist', ensureVisible: false });
      const stCard1 = stashNodesFromCanvas([cardA.id], { copy: true, scope: 'shelf' })[0];
      const stCard2 = stashNodesFromCanvas([cardA.id], { copy: true, scope: 'shelf' })[0];

      const shelfStacks = groupShelfItemsIntoStacks(stashItems, 'shelf');
      const libStacksSameInput = groupShelfItemsIntoStacks(stashItems, 'library');

      const imgStack = shelfStacks.find(g => g.item.id === img1.id || g.item.id === img2.id);
      const cardStack = shelfStacks.find(g => g.item.id === stCard1.id || g.item.id === stCard2.id);

      // Removing 1 copy pops the stack down from 2 to 1
      removeStashItem(imgStack.item.id, { scope: 'shelf' });
      const shelfStacksAfterPop = groupShelfItemsIntoStacks(stashItems, 'shelf');
      const imgStackAfterPop = shelfStacksAfterPop.find(g => g.item.kind === 'media' && g.item.meta?.mediaType === 'image');

      // 2. Rename audio file in Shelf and Library
      const renamedShelf = renameStashItem(audShelf.id, 'Sunset Loop', { scope: 'shelf' });
      const audShelfAfter = stashItems.find(it => it.id === audShelf.id);
      const audShelfRoot = audShelfAfter?.nodes?.[0];

      const audLib = addUploadedMediaItemToDrawer({
        mediaType: 'audio',
        title: 'raw_take_04.wav',
        src: 'https://example.com/take04.wav',
        contentHash: 'hash_take_04'
      }, { scope: 'library', activeFolderId: null });
      const renamedLib = renameStashItem(audLib.id, 'Warm Analog Pad', { scope: 'library' });
      const audLibAfter = mediaLibraryItems.find(it => it.id === audLib.id);
      const audLibRoot = audLibAfter?.nodes?.[0];
      const blankRejected = renameStashItem(audLib.id, '   ', { scope: 'library' });
      const sameRejected = renameStashItem(audLib.id, 'Warm Analog Pad', { scope: 'library' });

      return {
        rawShelfCountBeforePop: 5,
        shelfStackCount: shelfStacks.length,
        libNoStackCount: libStacksSameInput.length,
        imgStackCount: imgStack?.count || 0,
        cardStackCount: cardStack?.count || 0,
        imgCountAfterPop: imgStackAfterPop?.count || 0,
        renamedShelf,
        shelfTitle: audShelfAfter?.title,
        shelfRootTitle: audShelfRoot?.title,
        shelfMediaTitle: audShelfRoot?.media?.title,
        renamedLib,
        libTitle: audLibAfter?.title,
        libRootTitle: audLibRoot?.title,
        libMediaTitle: audLibRoot?.media?.title,
        libTrack0Title: audLibRoot?.media?.tracks?.[0]?.title ?? null,
        blankRejected,
        sameRejected
      };
    } finally {
      localStorage = prevLocalStorage;
      library = prevLib;
      workspaceMode = prevMode;
      nodes = prevNodes;
      settings = prevSettings;
      stashFolders = prevStashFolders;
      stashItems = prevStashItems;
      mediaLibraryFolders = prevLibFolders;
      mediaLibraryItems = prevLibItems;
      history = prevHistory;
      future = prevFuture;
      layout();
    }
  })()`);

  assert.strictEqual(res.shelfStackCount, 3, 'Shelf must stack identical media and card copies while keeping distinct items separate');
  assert.strictEqual(res.libNoStackCount, 5, 'Library scope must NOT stack items');
  assert.strictEqual(res.imgStackCount, 2, 'Two identical uploaded images in Shelf must stack with count 2');
  assert.strictEqual(res.cardStackCount, 2, 'Two identical canvas cards in Shelf must stack with count 2');
  assert.strictEqual(res.imgCountAfterPop, 1, 'Removing 1 copy from a Shelf stack must decrement the stack cleanly');
  assert.strictEqual(res.renamedShelf, true, 'renameStashItem must succeed in Shelf');
  assert.strictEqual(res.shelfTitle, 'Sunset Loop');
  assert.strictEqual(res.shelfRootTitle, 'Sunset Loop');
  assert.strictEqual(res.shelfMediaTitle, 'Sunset Loop');
  assert.strictEqual(res.renamedLib, true, 'renameStashItem must succeed in Library');
  assert.strictEqual(res.libTitle, 'Warm Analog Pad');
  assert.strictEqual(res.libRootTitle, 'Warm Analog Pad');
  assert.strictEqual(res.libMediaTitle, 'Warm Analog Pad');
  if (res.libTrack0Title !== null) {
    assert.strictEqual(res.libTrack0Title, 'Warm Analog Pad', 'Single-track audio track[0].title should sync on rename');
  }
  assert.strictEqual(res.blankRejected, false, 'renameStashItem must reject blank names');
  assert.strictEqual(res.sameRejected, false, 'renameStashItem must no-op when name is unchanged');

  // Structural verification of CSS & JS wiring
  const pathMod = require('node:path');
  const cssSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const intSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');

  assert.ok(
    cssSrc.includes('.is-stacked') &&
    cssSrc.includes('.stash-stack-badge') &&
    cssSrc.includes('.stash-media-play-btn') &&
    cssSrc.includes('.stash-min-play-slot') &&
    cssSrc.includes('.stash-inline-audio-bar') &&
    cssSrc.includes('.stash-inline-video-stage') &&
    cssSrc.includes('.stash-min-audio-label'),
    'Expected CSS rules for Shelf stacks, stack badge, inline audio/video playback, and minimalist audio rename label'
  );
  assert.ok(
    intSrc.includes('groupShelfItemsIntoStacks') &&
    intSrc.includes('toggleDrawerAudioPlayback') &&
    intSrc.includes('toggleDrawerVideoPreview') &&
    intSrc.includes('renameStashItem') &&
    intSrc.includes('data-item-rename-input') &&
    intSrc.includes('data-stash-audio-scrub'),
    'Expected interactions.js to wire Shelf stacking, inline audio/video preview playback, and inline audio renaming'
  );
})();

console.log('Passed: Shelf Stacking, Inline Audio/Video Playback & Audio Renaming.');

// =========================================================================
// Suite 48: Slash Commands (/table, /audio, /image, /todo, /2col, ...)
// =========================================================================
(() => {
  const res = run(`(() => {
    const prevMode = workspaceMode;
    const prevNodes = nodes;
    const prevHistory = history;
    const prevFuture = future;
    try {
      // 1. Slash token extraction at caret
      const m1 = extractSlashQueryAtCaret('/table', 6);
      const m2 = extractSlashQueryAtCaret('Notes /audio', 12);
      const m3 = extractSlashQueryAtCaret('/', 1);
      const mUrl = extractSlashQueryAtCaret('https://example.com/audio', 25);
      const mSpace = extractSlashQueryAtCaret('/table ', 7);

      // 2. Context-aware ranking & alias search
      const tableFirst = filterSlashCommands('table', 'page')[0]?.id;
      const audioFirst = filterSlashCommands('audio', 'page')[0]?.id;
      const imgFirst = filterSlashCommands('img', 'page')[0]?.id;
      const vidFirst = filterSlashCommands('vid', 'page')[0]?.id;
      const col2First = filterSlashCommands('2col', 'page')[0]?.id;
      const waterCardFirst = filterSlashCommands('water', 'card')[0]?.id;
      const waterPageCount = filterSlashCommands('water', 'page').length;

      // 3. Page mode: /table replaces empty Page line in-place at exact index and reverts in 1 Undo
      workspaceMode = 'page';
      nodes = [];
      history = [];
      future = [];
      ensurePageRoot();
      const lineA = addFreeformCard(0, 0, { pageBlock: true, title: 'Intro line', edit: false });
      const emptySlashLine = addFreeformCard(0, 0, { pageBlock: true, title: '', edit: false });
      const lineB = addFreeformCard(0, 0, { pageBlock: true, title: 'Outro line', edit: false });
      const beforeIdx = nodes.findIndex(n => n.id === emptySlashLine.id);

      const insertedTable = executeSlashCommandOnPageNode(emptySlashLine.id, 'table', { remainingText: '', remainingHtml: '' });
      const emptyRemoved = !nodes.find(n => n.id === emptySlashLine.id);
      const tableIdx = insertedTable ? nodes.findIndex(n => n.id === insertedTable.id) : -1;

      undo();
      const tableGoneAfterUndo = insertedTable ? !nodes.find(n => n.id === insertedTable.id) : false;
      const emptyRestoredAfterUndo = Boolean(nodes.find(n => n.id === emptySlashLine.id));

      // 4. Page mode: /audio on non-empty line preserves remaining prefix text and inserts audio placeholder right below
      const insertedAudio = executeSlashCommandOnPageNode(lineA.id, 'audio', { remainingText: 'Podcast notes', remainingHtml: 'Podcast notes' });
      const lineATitleAfter = node(lineA.id)?.title;
      const audioIdxMatches = insertedAudio ? (nodes.findIndex(n => n.id === insertedAudio.id) === nodes.findIndex(n => n.id === lineA.id) + 1) : false;

      // 5. Page mode: /h1 and /todo transform line in-place
      executeSlashCommandOnPageNode(lineB.id, 'h1', { remainingText: 'Chapter One', remainingHtml: 'Chapter One' });
      const h1Title = node(lineB.id)?.title;
      const h1Size = node(lineB.id)?.style?.fontSize;
      const h1Bold = node(lineB.id)?.style?.bold;

      executeSlashCommandOnPageNode(lineB.id, 'todo', { remainingText: 'Ship feature', remainingHtml: 'Ship feature' });
      const todoLineType = node(lineB.id)?.lineType;
      const todoDone = node(lineB.id)?.done;

      // 6. Card context: /table and /audio insert inline blocks inside a regular card
      workspaceMode = 'freeform';
      nodes = [];
      history = [];
      future = [];
      const card = addFreeformCard(120, 120, { title: 'Studio Notes', edit: false });
      const tblKey = executeSlashCommandInCard(card.id, 'table');
      const cardHasTable = Boolean(tblKey && node(card.id)?.table);
      const audKey = executeSlashCommandInCard(card.id, 'audio');
      const cardHasAudio = Boolean(audKey && node(card.id)?.blocks?.some(b => b.id === audKey && b.kind === 'audio'));

      // 7. Global quick-slash context: inserts standalone table and audio directly onto canvas
      const globalTbl = executeSlashCommandGlobal('table');
      const globalAud = executeSlashCommandGlobal('audio');

      return {
        m1, m2, m3, mUrl, mSpace,
        tableFirst, audioFirst, imgFirst, vidFirst, col2First, waterCardFirst, waterPageCount,
        beforeIdx, tableIdx, emptyRemoved,
        insertedTableStandalone: Boolean(insertedTable?.standaloneTable),
        tableGoneAfterUndo, emptyRestoredAfterUndo,
        insertedAudioIsAudio: Boolean(insertedAudio && insertedAudio.nodeKind === 'media' && insertedAudio.media?.mediaType === 'audio'),
        lineATitleAfter, audioIdxMatches,
        h1Title, h1Size, h1Bold, todoLineType, todoDone,
        cardHasTable, cardHasAudio,
        globalTblStandalone: Boolean(globalTbl?.standaloneTable),
        globalAudIsAudio: Boolean(globalAud && globalAud.nodeKind === 'media' && globalAud.media?.mediaType === 'audio')
      };
    } finally {
      workspaceMode = prevMode;
      nodes = prevNodes;
      history = prevHistory;
      future = prevFuture;
    }
  })()`);

  assert.ok(res.m1 && res.m1.start === 0 && res.m1.end === 6 && res.m1.query === 'table' && res.m1.token === '/table', 'Expected /table at start of line to match');
  assert.ok(res.m2 && res.m2.start === 6 && res.m2.end === 12 && res.m2.query === 'audio' && res.m2.token === '/audio', 'Expected /audio after whitespace to match');
  assert.ok(res.m3 && res.m3.start === 0 && res.m3.end === 1 && res.m3.query === '' && res.m3.token === '/', 'Expected bare / to open full slash menu');
  assert.strictEqual(res.mUrl, null, 'URLs containing slashes should NOT trigger slash commands');
  assert.strictEqual(res.mSpace, null, 'Trailing whitespace after /table should close slash match');

  assert.strictEqual(res.tableFirst, 'table', 'Expected /table to rank Table first');
  assert.strictEqual(res.audioFirst, 'audio', 'Expected /audio to rank Audio first');
  assert.strictEqual(res.imgFirst, 'image', 'Expected /img alias to rank Image first');
  assert.strictEqual(res.vidFirst, 'video', 'Expected /vid alias to rank Video first');
  assert.strictEqual(res.col2First, 'cols2', 'Expected /2col to rank 2 Columns first');
  assert.strictEqual(res.waterCardFirst, 'water', 'Expected /water to match Water Tracker in card context');
  assert.strictEqual(res.waterPageCount, 0, 'Card-only widgets should not appear in Page-level slash context');

  assert.strictEqual(res.insertedTableStandalone, true, 'Expected /table on empty Page line to insert a standalone table');
  assert.strictEqual(res.emptyRemoved, true, 'Expected empty Page slash line to be replaced cleanly');
  assert.strictEqual(res.tableIdx, res.beforeIdx, 'Expected table to be inserted at exact original line index');
  assert.strictEqual(res.tableGoneAfterUndo, true, 'Single undo should remove inserted table');
  assert.strictEqual(res.emptyRestoredAfterUndo, true, 'Single undo should restore original Page line');

  assert.strictEqual(res.insertedAudioIsAudio, true, 'Expected /audio to insert a standalone audio placeholder');
  assert.strictEqual(res.lineATitleAfter, 'Podcast notes', 'Expected prefix text before /audio to be preserved');
  assert.strictEqual(res.audioIdxMatches, true, 'Expected audio placeholder directly below source line');

  assert.strictEqual(res.h1Title, 'Chapter One', 'Expected /h1 to preserve remaining text');
  assert.strictEqual(res.h1Size, 26, 'Expected /h1 to set heading font size');
  assert.strictEqual(res.h1Bold, true, 'Expected /h1 to set bold style');
  assert.strictEqual(res.todoLineType, 'check', 'Expected /todo to turn Page line into a checklist item');
  assert.strictEqual(res.todoDone, false, 'Expected /todo checkbox to start unchecked');

  assert.strictEqual(res.cardHasTable, true, 'Expected /table inside card to insert a table block');
  assert.strictEqual(res.cardHasAudio, true, 'Expected /audio inside card to insert an audio placeholder block');

  assert.strictEqual(res.globalTblStandalone, true, 'Expected global /table to insert a standalone table');
  assert.strictEqual(res.globalAudIsAudio, true, 'Expected global /audio to insert an audio placeholder');

  // 8. Structural HTML, CSS & JS wiring assertions
  const pathMod = require('node:path');
  const htmlSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const cssSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const intSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');
  const tbSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'toolbars.js'), 'utf8');
  assert.ok(
    htmlSrc.includes('id="slash-menu"') &&
    htmlSrc.includes('id="slash-menu-input-wrap" class="slash-menu-input-wrap"') &&
    htmlSrc.includes('id="slash-menu-input"') &&
    htmlSrc.includes('id="slash-menu-list"'),
    'Expected #slash-menu with always-visible search bar markup in public/index.html'
  );
  assert.ok(
    cssSrc.includes('.slash-menu') &&
    cssSrc.includes('.slash-menu-search-ico') &&
    cssSrc.includes('.slash-menu-item.is-active') &&
    cssSrc.includes(':root[data-ui-resolved="dark"] .slash-menu'),
    'Expected light & dark styles for .slash-menu and search bar in public/css/main.css'
  );
  assert.ok(
    intSrc.includes('initSlashCommandPalette') &&
    intSrc.includes('openGlobalSlashMenu') &&
    intSrc.includes('executeSlashCommandOnPageNode') &&
    intSrc.includes('executeSlashCommandInCard') &&
    intSrc.includes('executeSlashCommandGlobal') &&
    intSrc.includes("e.relatedTarget?.closest('#slash-menu,") &&
    !intSrc.includes('escHtml(') &&
    !intSrc.includes('isCanvasTable(') &&
    tbSrc.includes('closeSlashMenu'),
    'Expected slash command controller, focusout whitelist, safe escapeHTML/isStandaloneTable helpers, and closeOverlays integration in interactions.js and toolbars.js'
  );
})();

console.log('Passed: Slash Commands (/table, /audio, /image, /todo, /2col, Page, Card, Global).');

// ============================================================================
// Suite 49: Spatial-to-Relational Database Blocks (Phase 1)
// ============================================================================
(function testDatabaseBlocksPhase1() {
  const res = run(`(() => {
    const prevLibrary = library;
    const prevNodes = nodes;
    const prevMode = workspaceMode;
    try {
      resetDataBlocksStore();

      // 1. Plain by default & empty workspace database initialization
      const initDbCount = getWorkspaceDatabases().length;
      const initRecCount = projectWorkspaceRecords().length;

      // 2. Create two databases inline: Brands & Findings
      const dbBrands = createWorkspaceDatabase('Brands');
      const dbFindings = createWorkspaceDatabase('Findings');

      // Switch to freeform map and build nested Brand Dossier scenario (Test 1):
      // Outer Record container (Brand: Reformation -> Brands)
      //   -> Inner Context column (Verdict: Failing)
      //     -> Finding Card (Pillar: Sizing -> Findings)
      //     -> Plain Note (dataBlock: null -> must stay completely ignored)
      //   -> Receipts Slot container (role:'slot', slotField:'Receipts[]')
      //     -> 2 plain un-promoted images (must auto-ingest into Brand Dossier Receipts[])
      const map1 = {
        id: 'map_ff_brand',
        name: 'Brand Audit Board',
        mode: 'freeform',
        updatedAt: Date.now(),
        settings: cleanSettings(DEFAULT_SETTINGS),
        nodes: [
          normalizeNode({
            id: 'ctr_dossier',
            parent: null,
            nodeKind: 'container',
            title: 'Reformation Dossier',
            container: { layout: 'column', columns: 2, gap: 12, pad: 12 },
            dataBlock: {
              enabled: true,
              role: 'record',
              syncPolicy: 'live',
              databaseIds: [dbBrands.id],
              contextTags: { Brand: 'Reformation' }
            }
          }),
          normalizeNode({
            id: 'ctr_col_fail',
            parent: 'ctr_dossier',
            nodeKind: 'container',
            title: 'Failing Column',
            container: { layout: 'column', columns: 1, gap: 10, pad: 10 },
            dataBlock: {
              enabled: true,
              role: 'context',
              syncPolicy: 'live',
              contextTags: { Verdict: 'Failing' }
            }
          }),
          normalizeNode({
            id: 'card_finding',
            parent: 'ctr_col_fail',
            title: 'Inconsistent waist grading',
            dataBlock: {
              enabled: true,
              role: 'row',
              databaseIds: [dbFindings.id],
              fields: { Pillar: 'Sizing' }
            }
          }),
          normalizeNode({
            id: 'card_plain_note',
            parent: 'ctr_col_fail',
            title: 'Scratch note — ignore me'
          }),
          normalizeNode({
            id: 'ctr_receipts',
            parent: 'ctr_dossier',
            nodeKind: 'container',
            title: 'Receipts Pocket',
            container: { layout: 'row', columns: 2, gap: 8, pad: 8 },
            dataBlock: {
              enabled: true,
              role: 'slot',
              slotField: 'Receipts[]'
            }
          }),
          normalizeNode({
            id: 'img_plain_1',
            parent: 'ctr_receipts',
            nodeKind: 'media',
            media: { mediaType: 'image', src: 'data:image/png;base64,AAA', caption: 'Receipt 1' }
          }),
          normalizeNode({
            id: 'img_plain_2',
            parent: 'ctr_receipts',
            nodeKind: 'media',
            media: { mediaType: 'image', src: 'data:image/png;base64,BBB', caption: 'Receipt 2' }
          }),
          // Loose slot attached via explicit slotTargetNodeId to card_finding
          normalizeNode({
            id: 'img_loose_slot',
            parent: null,
            nodeKind: 'media',
            media: { mediaType: 'image', src: 'data:image/png;base64,CCC', caption: 'Tape measure' },
            dataBlock: {
              enabled: true,
              role: 'slot',
              slotField: 'Evidence[]',
              slotTargetNodeId: 'card_finding'
            }
          })
        ]
      };

      // Map 2: Scrollable Page with an individual promoted paragraph into Findings + plain paragraph
      const map2 = {
        id: 'map_page_notes',
        name: 'Research Page',
        mode: 'page',
        updatedAt: Date.now(),
        settings: cleanSettings(DEFAULT_SETTINGS),
        nodes: [
          makeDefaultPageRootNode('Research Page'),
          makePageTextBlockNode({ id: 'pg_plain', parent: PAGE_ROOT_ID, title: 'Ordinary paragraph' }),
          normalizeNode({
            ...makePageTextBlockNode({ id: 'pg_deduction', parent: PAGE_ROOT_ID, title: 'Return rate spiked 18%' }),
            dataBlock: {
              enabled: true,
              role: 'row',
              databaseIds: [dbFindings.id],
              fields: { Brand: 'Reformation', Pillar: 'Returns' }
            }
          })
        ]
      };

      library = { activeId: map1.id, maps: [map1, map2] };
      activateMap(map1.id, false);

      const recs = projectWorkspaceRecords();
      const brandsRecs = recs.filter(r => r.databaseIds.includes(dbBrands.id));
      const findingsRecs = recs.filter(r => r.databaseIds.includes(dbFindings.id));
      const dossierRec = brandsRecs.find(r => r.nodeId === 'ctr_dossier');
      const findingRec = findingsRecs.find(r => r.nodeId === 'card_finding');
      const pageFindingRec = findingsRecs.find(r => r.nodeId === 'pg_deduction');
      const plainPresent = recs.some(r => r.nodeId === 'card_plain_note' || r.nodeId === 'pg_plain' || r.nodeId === 'img_plain_1');

      // 3. Test flipped cascade order: Manual Fields > Inner Live > Outer/MM Live > Stamped
      const ctrStamp = normalizeNode({
        id: 'ctr_stamp_inbox',
        parent: null,
        nodeKind: 'container',
        title: 'Inbox Stamp',
        container: { layout: 'column' },
        dataBlock: { enabled: true, role: 'context', syncPolicy: 'stamp', contextTags: { Status: 'Inbox' } }
      });
      const ctrLiveZone = normalizeNode({
        id: 'ctr_live_reviewed',
        parent: null,
        nodeKind: 'container',
        title: 'Reviewed Live',
        container: { layout: 'column' },
        dataBlock: { enabled: true, role: 'context', syncPolicy: 'live', contextTags: { Status: 'Reviewed' } }
      });
      const ctrStamp2 = normalizeNode({
        id: 'ctr_stamp_archived',
        parent: null,
        nodeKind: 'container',
        title: 'Archive Stamp',
        container: { layout: 'column' },
        dataBlock: { enabled: true, role: 'context', syncPolicy: 'stamp', contextTags: { Status: 'Archived' } }
      });
      const movable = normalizeNode({
        id: 'card_movable',
        parent: null,
        title: 'Movable finding',
        dataBlock: { enabled: true, role: 'row', databaseIds: [dbFindings.id] }
      });
      nodes.push(ctrStamp, ctrLiveZone, ctrStamp2, movable);

      // Drop into Stamp inbox
      nodes = applyFreeformContainerDrop(nodes, ['card_movable'], 'ctr_stamp_inbox');
      // Drag out into open space -> stamp must persist!
      nodes = applyFreeformContainerDrop(nodes, ['card_movable'], null);
      const statusOpenSpace = resolveNodeDataBlock(node('card_movable'), nodes, activeMap()).fields.Status;
      // Drop into Live zone -> Live container MUST override older stamp!
      nodes = applyFreeformContainerDrop(nodes, ['card_movable'], 'ctr_live_reviewed');
      const statusInLive = resolveNodeDataBlock(node('card_movable'), nodes, activeMap()).fields.Status;
      // Drop into second Stamp container -> overwrites stamped.Status to Archived!
      nodes = applyFreeformContainerDrop(nodes, ['card_movable'], 'ctr_stamp_archived');
      nodes = applyFreeformContainerDrop(nodes, ['card_movable'], null);
      const statusAfterSecondStamp = resolveNodeDataBlock(node('card_movable'), nodes, activeMap()).fields.Status;
      // Manual field override beats Live container too!
      nodes = applyFreeformContainerDrop(nodes, ['card_movable'], 'ctr_live_reviewed');
      node('card_movable').dataBlock.fields.Status = 'Escalated';
      const statusManualOverride = resolveNodeDataBlock(node('card_movable'), nodes, activeMap()).fields.Status;

      // 4. Test Auto container pushes databaseIds & auto-enrolls plain dropped items
      const ctrAuto = normalizeNode({
        id: 'ctr_auto_feed',
        parent: null,
        nodeKind: 'container',
        title: 'Auto Findings',
        container: { layout: 'column' },
        dataBlock: { enabled: true, role: 'auto', databaseIds: [dbFindings.id], contextTags: { Source: 'AutoDrop' } }
      });
      const plainDrop = normalizeNode({ id: 'card_plain_drop', parent: null, title: 'Dropped plain' });
      nodes.push(ctrAuto, plainDrop);
      nodes = applyFreeformContainerDrop(nodes, ['card_plain_drop'], 'ctr_auto_feed');
      const autoEnrolled = isDataBlockEnabled(node('card_plain_drop'));
      const autoResolved = resolveNodeDataBlock(node('card_plain_drop'), nodes, activeMap());

      // 5. Cross-page live two-way sync (editing inactive Scrollable Page record via updateWorkspaceRecord)
      updateWorkspaceRecord(pageFindingRec.recordKey, { title: 'Return rate spiked 22%', fieldKey: 'Severity', fieldValue: 'High' });
      const inactiveMapNode = library.maps.find(m => m.id === map2.id).nodes.find(n => n.id === 'pg_deduction');

      // 6. Unnamed [_] group clustering, peek, rename & one-click -> DB routing
      const grp = ensureUnnamedGroupForGlyph('○');
      const looseA = normalizeNode({ id: 'note_grp_a', parent: null, title: 'Loose A', dataBlock: { enabled: true, role: 'row', groupIds: [grp.id] } });
      const looseB = normalizeNode({ id: 'note_grp_b', parent: null, title: 'Loose B', dataBlock: { enabled: true, role: 'row', groupIds: [grp.id] } });
      nodes.push(looseA, looseB);
      const membersBefore = getUnnamedGroupMembers(grp.id).length;
      renameUnnamedGroup(grp.id, 'Pricing Clues');
      const dbPricing = createWorkspaceDatabase('Pricing');
      routeUnnamedGroupToDatabase(grp.id, dbPricing.id, 'set');
      const pricingRecsAfterRoute = projectWorkspaceRecords().filter(r => r.databaseIds.includes(dbPricing.id));

      // 7. Safe delete: Remove from page -> Unplaced vs Delete everywhere
      setSelection(['note_grp_a'], 'note_grp_a');
      deleteNode('note_grp_a', { archiveToUnplaced: true });
      const nodeAGoneFromPage = !node('note_grp_a');
      const unplacedAfterSafeRemove = projectWorkspaceRecords().filter(r => r.isUnplaced && r.title === 'Loose A');

      setSelection(['note_grp_b'], 'note_grp_b');
      deleteNode('note_grp_b', { archiveToUnplaced: false });
      const nodeBGoneEverywhere = !node('note_grp_b') && !projectWorkspaceRecords().some(r => r.title === 'Loose B');

      return {
        initDbCount,
        initRecCount,
        brandsCount: brandsRecs.length,
        brandsOnlyDossier: brandsRecs.every(r => r.nodeId === 'ctr_dossier'),
        findingsCount: findingsRecs.length,
        findingFields: findingRec ? findingRec.fields : null,
        findingParentRelTitle: findingRec?.parentRelation?.title || '',
        findingDoesNotLeakToBrands: findingRec ? !findingRec.databaseIds.includes(dbBrands.id) : false,
        dossierReceiptsCount: dossierRec?.slotAttachments?.['Receipts[]']?.length || 0,
        findingLooseSlotCount: findingRec?.slotAttachments?.['Evidence[]']?.length || 0,
        pageFindingOriginMode: pageFindingRec?.origin?.mode || '',
        plainPresent,
        statusOpenSpace,
        statusInLive,
        statusAfterSecondStamp,
        statusManualOverride,
        autoEnrolled,
        autoHasFindingsDb: Boolean(autoResolved && autoResolved.databaseIds.includes(dbFindings.id)),
        autoSourceTag: autoResolved?.fields?.Source || '',
        inactiveTitleSynced: inactiveMapNode?.title || '',
        inactiveFieldSynced: inactiveMapNode?.dataBlock?.fields?.Severity || '',
        membersBefore,
        pricingRoutedCount: pricingRecsAfterRoute.length,
        nodeAGoneFromPage,
        unplacedKeptCount: unplacedAfterSafeRemove.length,
        unplacedInPricingDb: Boolean(unplacedAfterSafeRemove[0] && unplacedAfterSafeRemove[0].databaseIds.includes(dbPricing.id)),
        nodeBGoneEverywhere
      };
    } finally {
      library = prevLibrary;
      nodes = prevNodes;
      workspaceMode = prevMode;
      resetDataBlocksStore();
    }
  })()`);

  assert.strictEqual(res.initDbCount, 0, 'Workspace should start with 0 pre-populated databases');
  assert.strictEqual(res.initRecCount, 0, 'Plain nodes should produce 0 database records by default');
  assert.strictEqual(res.brandsCount, 1, 'Brands DB should contain only the Brand Dossier Record container');
  assert.strictEqual(res.brandsOnlyDossier, true, 'Record container must NOT leak its databaseIds onto child Findings');
  assert.strictEqual(res.findingDoesNotLeakToBrands, true, 'Finding Card must stay out of Brands DB');
  assert.strictEqual(res.findingsCount, 2, 'Findings DB should unite Freeform Finding Card + Scrollable Page paragraph');
  assert.deepStrictEqual(res.findingFields, { Brand: 'Reformation', Verdict: 'Failing', Pillar: 'Sizing' }, 'Nested containers + manual block fields must merge distinct keys cleanly');
  assert.strictEqual(res.findingParentRelTitle, 'Reformation Dossier', 'Record container should pass parent relation to opted-in children');
  assert.strictEqual(res.dossierReceiptsCount, 2, 'Slot container must auto-ingest plain un-promoted photos into parent Record');
  assert.strictEqual(res.findingLooseSlotCount, 1, 'Loose slot with slotTargetNodeId must attach to its target record');
  assert.strictEqual(res.pageFindingOriginMode, 'page', 'Scrollable Page paragraph should preserve page origin provenance');
  assert.strictEqual(res.plainPresent, false, 'Plain notes and plain slot images must never emit standalone database rows');

  assert.strictEqual(res.statusOpenSpace, 'Inbox', 'Stamped tag must persist when dragged out into open space');
  assert.strictEqual(res.statusInLive, 'Reviewed', 'Live container must override older stamped tag on drop');
  assert.strictEqual(res.statusAfterSecondStamp, 'Archived', 'Dropping into a new Stamp container must overwrite stamped[key]');
  assert.strictEqual(res.statusManualOverride, 'Escalated', 'Manual block field override must outrank Live containers');

  assert.strictEqual(res.autoEnrolled, true, 'Auto container must auto-enroll plain dropped items');
  assert.strictEqual(res.autoHasFindingsDb, true, 'Auto container must push its databaseIds onto children');
  assert.strictEqual(res.autoSourceTag, 'AutoDrop', 'Auto container must pass contextTags to children');

  assert.strictEqual(res.inactiveTitleSynced, 'Return rate spiked 22%', 'Live two-way edit must update inactive page node title');
  assert.strictEqual(res.inactiveFieldSynced, 'High', 'Live two-way edit must update inactive page node field');

  assert.strictEqual(res.membersBefore, 2, 'Unnamed group peek should find all tagged blocks');
  assert.strictEqual(res.pricingRoutedCount, 2, 'Routing unnamed group -> DB must feed all members into the target DB');
  assert.strictEqual(res.nodeAGoneFromPage, true, 'Safe-delete Remove from page should remove node from active page');
  assert.strictEqual(res.unplacedKeptCount, 1, 'Safe-delete Remove from page should retain record as Unplaced');
  assert.strictEqual(res.unplacedInPricingDb, true, 'Unplaced record should remain queryable inside routed DB');
  assert.strictEqual(res.nodeBGoneEverywhere, true, 'Delete everywhere must remove node without keeping Unplaced record');

  // Structural HTML / CSS / JS wiring checks
  const pathMod = require('node:path');
  const htmlSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const cssSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const uiSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'datablocks-ui.js'), 'utf8');
  assert.ok(
    htmlSrc.includes('id="btn-databases-view"') &&
    htmlSrc.includes('id="float-btn-datablock"') &&
    htmlSrc.includes('id="db-visualiser"') &&
    htmlSrc.includes('id="db-group-peek"') &&
    htmlSrc.includes('id="db-safe-delete-popover"') &&
    htmlSrc.includes('id="databases-overlay"') &&
    htmlSrc.includes('src="js/datablocks-ui.js"'),
    'Expected Phase 1 Database Block toolbar triggers, popovers, overlay, and script tag in public/index.html'
  );
  assert.ok(
    cssSrc.includes('.db-corner-pip') &&
    cssSrc.includes('.db-visualiser') &&
    cssSrc.includes('.db-safe-delete-popover') &&
    cssSrc.includes('.databases-overlay') &&
    cssSrc.includes(':root[data-ui-resolved="dark"] .db-visualiser'),
    'Expected light & dark monochrome styles for Phase 1 Database Blocks in public/css/main.css'
  );
  assert.ok(
    uiSrc.includes('renderDataBlockVisualiser') &&
    uiSrc.includes('openUnnamedGroupPeek') &&
    uiSrc.includes('requestSafeDelete') &&
    uiSrc.includes('renderDatabasesOverlay'),
    'Expected complete Phase 1 UI controller functions in public/js/datablocks-ui.js'
  );
})();

console.log('Passed: Spatial-to-Relational Database Blocks Phase 1 (multi-key inheritance, Record+Context, Live>Stamp, Slot auto-ingest, Cross-page sync, Unnamed [_] routing, Safe Delete).');

// =========================================================================
// Suite 38: 4-Scope Shelf & Library + Left-Edge Top-Left Sidebar Relocation
// =========================================================================
(() => {
  const pathMod = require('node:path');
  const res = run(`(() => {
    const prevLibrary = structuredClone(library);
    const prevNodes = structuredClone(nodes);
    const prevMode = workspaceMode;
    const prevGlobalShelfItems = structuredClone(globalShelfItems);
    const prevGlobalShelfFolders = structuredClone(globalShelfFolders);
    const prevProjectLibItems = structuredClone(projectLibraryItems);
    const prevProjectLibFolders = structuredClone(projectLibraryFolders);
    const prevGlobalLibItems = structuredClone(mediaLibraryItems);
    const prevGlobalLibFolders = structuredClone(mediaLibraryFolders);

    try {
      // 1. Scope helpers & normalization
      const normOk =
        normalizeDrawerScope('shelf') === 'shelf' &&
        normalizeDrawerScope('global_shelf') === 'global_shelf' &&
        normalizeDrawerScope('project_library') === 'project_library' &&
        normalizeDrawerScope('library') === 'library' &&
        normalizeDrawerScope('unknown') === 'shelf';
      const predOk =
        !isLibraryScope('shelf') &&
        !isLibraryScope('global_shelf') &&
        isLibraryScope('project_library') &&
        isLibraryScope('library') &&
        !isGlobalScope('shelf') &&
        isGlobalScope('global_shelf') &&
        !isGlobalScope('project_library') &&
        isGlobalScope('library');
      const labelOk =
        drawerScopeLabel('shelf') === 'Project Shelf' &&
        drawerScopeLabel('global_shelf') === 'Global Shelf' &&
        drawerScopeLabel('project_library') === 'Project Library' &&
        drawerScopeLabel('library') === 'Global Library';

      // Reset workspaces cleanly
      globalShelfItems = [];
      globalShelfFolders = ensureStashFolders([]);
      mediaLibraryItems = [];
      mediaLibraryFolders = ensureMediaLibraryFolders([]);
      library = {
        activeId: 'map_p1',
        maps: [
          normalizeWorkspaceMapRecord({ id: 'map_p1', name: 'Project One', mode: 'freeform', nodes: [] }),
          normalizeWorkspaceMapRecord({ id: 'map_p2', name: 'Project Two', mode: 'freeform', nodes: [] })
        ]
      };
      activateMap('map_p1', { silent: true });

      // 2. Per-project isolation vs Cross-project persistence
      const cardA = addFreeformCard(100, 100);
      cardA.title = 'Project One Card';
      const cardB = addFreeformCard(320, 100);
      cardB.title = 'Shared Card';

      const stashedProj = stashNodesFromCanvas([cardA.id], { scope: 'shelf', skipHistory: true });
      const stashedGlobal = stashNodesFromCanvas([cardB.id], { scope: 'global_shelf', skipHistory: true });

      const projLibAdded = addUploadedMediaItemToDrawer({
        mediaType: 'image',
        src: 'idb://blob_proj_img',
        title: 'ProjImg',
        contentHash: 'hash_proj_img',
        assetBlobId: 'blob_proj_img'
      }, { scope: 'project_library', silent: true });

      const globLibAdded = addUploadedMediaItemToDrawer({
        mediaType: 'image',
        src: 'idb://blob_glob_img',
        title: 'GlobImg',
        contentHash: 'hash_glob_img',
        assetBlobId: 'blob_glob_img'
      }, { scope: 'library', silent: true });

      // Dedup check on project_library
      let projDupCaught = null;
      const projDupRetry = addUploadedMediaItemToDrawer({
        mediaType: 'image',
        src: 'idb://blob_proj_img',
        title: 'ProjImg',
        contentHash: 'hash_proj_img',
        assetBlobId: 'blob_proj_img'
      }, { scope: 'project_library', silent: true, onDuplicate: ex => { projDupCaught = ex; } });

      // Flush Project One snapshot & check IDB refs across all 4 scopes (note: persist() is stubbed in test runner)
      const flushActive = () => {
        const cur = activeMap();
        if (cur) {
          cur.nodes = structuredClone(nodes);
          cur.stashFolders = ensureStashFolders(stashFolders);
          cur.stashItems = structuredClone(stashItems);
          cur.projectLibraryFolders = ensureMediaLibraryFolders(projectLibraryFolders);
          cur.projectLibraryItems = structuredClone(projectLibraryItems);
        }
      };
      flushActive();
      const blobIdsP1 = collectAllReferencedIdbBlobIds();
      const idbAll4Ok = blobIdsP1.has('blob_proj_img') && blobIdsP1.has('blob_glob_img');

      // Switch to Project Two
      activateMap('map_p2', false);
      const isolationInP2Ok =
        stashItems.length === 0 &&
        projectLibraryItems.length === 0 &&
        globalShelfItems.length === 1 &&
        mediaLibraryItems.length === 1 &&
        globalShelfItems[0].title === 'Shared Card' &&
        mediaLibraryItems[0].title === 'GlobImg';

      // Inactive project's projectLibrary blob must still be preserved by collectAllReferencedIdbBlobIds!
      const blobIdsFromP2 = collectAllReferencedIdbBlobIds();
      const inactiveIdbPreserved = blobIdsFromP2.has('blob_proj_img') && blobIdsFromP2.has('blob_glob_img');

      // 3. Copy vs Move semantics on canvas restore & cross-scope copy
      // Library keeps master (copy); Global Shelf moves out unless keepInDrawer
      const placedProjCopy = restoreStashItemToCanvas(globLibAdded ? globLibAdded.id : 'missing', 150, 150, { skipHistory: true, scope: 'library' });
      const globalLibKeptMaster = mediaLibraryItems.length === 1;

      const copyNonMediaRejected = copyDrawerItemBetweenScopes(stashedGlobal[0].id, 'global_shelf', 'project_library') === null;
      const copyShelfToProjectShelf = copyDrawerItemBetweenScopes(stashedGlobal[0].id, 'global_shelf', 'shelf');

      // Move out of Global Shelf in Project Two
      const restoredGlobal = restoreStashItemToCanvas(stashedGlobal[0].id, 260, 260, { skipHistory: true, scope: 'global_shelf', keepInDrawer: false });
      const globalMovedOut = Boolean(restoredGlobal) && globalShelfItems.length === 0;

      // Switch back to Project One & check persistence
      flushActive();
      activateMap('map_p1', false);
      const backInP1Ok =
        stashItems.length === 1 &&
        stashItems[0].title === 'Project One Card' &&
        projectLibraryItems.length === 1 &&
        projectLibraryItems[0].title === 'ProjImg';

      // 4. Active map snapshot & workspace normalization preserves all 4 scopes
      flushActive();
      const mapP1Saved = library.maps.find(m => m.id === 'map_p1');
      const normalizedCopy = normalizeWorkspaceMapRecord(structuredClone(mapP1Saved));
      const bridgeOk =
        Array.isArray(globalShelfItems) &&
        Array.isArray(globalShelfFolders) &&
        Array.isArray(mediaLibraryItems) &&
        normalizedCopy.stashItems.length === 1 &&
        normalizedCopy.projectLibraryItems.length === 1;

      return {
        normOk,
        predOk,
        labelOk,
        stashedProjOk: stashedProj.length === 1,
        stashedGlobalOk: stashedGlobal.length === 1,
        projLibOk: Boolean(projLibAdded),
        globLibOk: Boolean(globLibAdded),
        projDupOk: projDupRetry === null && Boolean(projDupCaught && projDupCaught.id === projLibAdded.id),
        idbAll4Ok,
        isolationInP2Ok,
        inactiveIdbPreserved,
        placedGlobCopyOk: Boolean(placedProjCopy) && globalLibKeptMaster,
        copyNonMediaRejected,
        copyShelfOk: Boolean(copyShelfToProjectShelf) && stashItems.length >= 1,
        globalMovedOut,
        backInP1Ok,
        bridgeOk
      };
    } finally {
      library = prevLibrary;
      nodes = prevNodes;
      workspaceMode = prevMode;
      globalShelfItems = prevGlobalShelfItems;
      globalShelfFolders = prevGlobalShelfFolders;
      projectLibraryItems = prevProjectLibItems;
      projectLibraryFolders = prevProjectLibFolders;
      mediaLibraryItems = prevGlobalLibItems;
      mediaLibraryFolders = prevGlobalLibFolders;
    }
  })()`);

  assert.strictEqual(res.normOk, true, 'normalizeDrawerScope handles all 4 scopes + fallback');
  assert.strictEqual(res.predOk, true, 'isLibraryScope and isGlobalScope classify all 4 scopes accurately');
  assert.strictEqual(res.labelOk, true, 'drawerScopeLabel returns distinct human labels for all 4 scopes');
  assert.strictEqual(res.stashedProjOk && res.stashedGlobalOk && res.projLibOk && res.globLibOk, true, 'Items add to all 4 scopes');
  assert.strictEqual(res.projDupOk, true, 'project_library deduplicates identical uploads just like global library');
  assert.strictEqual(res.idbAll4Ok && res.inactiveIdbPreserved, true, 'IDB garbage collection scans active and inactive project_library + global_shelf blobs');
  assert.strictEqual(res.isolationInP2Ok, true, 'Project scopes isolate per project while Global scopes share across projects');
  assert.strictEqual(res.placedGlobCopyOk, true, 'Library keeps master intact when placing copy onto canvas');
  assert.strictEqual(res.copyNonMediaRejected, true, 'copyDrawerItemBetweenScopes blocks non-media items from project_library');
  assert.strictEqual(res.copyShelfOk, true, 'copyDrawerItemBetweenScopes copies items between global_shelf and shelf');
  assert.strictEqual(res.globalMovedOut, true, 'Global Shelf removes item when moved out onto canvas');
  assert.strictEqual(res.backInP1Ok, true, 'Returning to Project One restores its isolated shelf and project library');
  assert.strictEqual(res.bridgeOk, true, 'Workspace map normalization & global stores preserve all 4 scopes');

  // HTML, CSS, CloudSync, and Interactions wiring assertions for 4-tab dock + top-left / left-edge relocation
  const htmlSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const cssSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'css', 'main.css'), 'utf8');
  const interSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'interactions.js'), 'utf8');
  const toolSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'toolbars.js'), 'utf8');
  const modelSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'model.js'), 'utf8');
  const cloudSrc = fs.readFileSync(pathMod.join(__dirname, '..', 'public', 'js', 'cloud-sync.js'), 'utf8');

  assert.ok(
    modelSrc.includes('getGlobalShelfData()') &&
    modelSrc.includes('applyGlobalShelfData(') &&
    cloudSrc.includes('getGlobalShelfData') &&
    cloudSrc.includes('applyGlobalShelfData'),
    'model.js and cloud-sync.js must wire global_shelf cloud sync handlers'
  );

  assert.ok(
    htmlSrc.includes('id="stash-scope-shelf"') &&
    htmlSrc.includes('data-drawer-section="shelf"') &&
    htmlSrc.includes('id="stash-scope-library"') &&
    htmlSrc.includes('data-drawer-section="library"') &&
    htmlSrc.includes('id="stash-scope-sources"') &&
    htmlSrc.includes('data-drawer-section="sources"') &&
    htmlSrc.includes('id="stash-tier-project"') &&
    htmlSrc.includes('data-drawer-tier="project"') &&
    htmlSrc.includes('id="stash-tier-global"') &&
    htmlSrc.includes('data-drawer-tier="global"'),
    'index.html must expose split section tabs (Shelf, Library, Sources) and tier tabs (Project, Global) in the drawer dock'
  );
  assert.ok(
    cssSrc.includes('left: 16px') &&
    cssSrc.includes('right: 16px') &&
    cssSrc.includes('right: 0;') &&
    cssSrc.includes('translateX(102%)') &&
    !cssSrc.includes('body.is-stash-left-full-open') &&
    cssSrc.includes('body.is-toolbar-stacked .studio-subtoolbar') &&
    cssSrc.includes('[data-active-section="library"] .stash-scope-thumb') &&
    cssSrc.includes('[data-active-tier="global"] .stash-tier-thumb'),
    'main.css must anchor map-pill left, place shelf drawer & toggle on the right, slide from right edge, and style split section/tier thumbs'
  );
  assert.ok(
    htmlSrc.includes('id="btn-card-styling-library"') &&
    !htmlSrc.includes('id="btn-elements-trigger"') &&
    !htmlSrc.includes('id="btn-card-templates-trigger"') &&
    !htmlSrc.includes('id="btn-effects-library-trigger"') &&
    htmlSrc.includes('class="el-drawer-tab active" data-el-tab="templates"'),
    'index.html must replace the 3 separate library triggers with #btn-card-styling-library and default active tab to templates'
  );
  assert.ok(
    toolSrc.includes('is-stash-drawer-open') &&
    toolSrc.includes('is-stash-right-full-open') &&
    toolSrc.includes('function syncTopToolbarPosition()') &&
    toolSrc.includes("CARD_STYLING_TAB_KEY = 'dimensionelle.cardStylingTab.v1'") &&
    toolSrc.includes("return 'templates'") &&
    toolSrc.includes('function createNewCardFromTemplateSpec(') &&
    toolSrc.includes('function updateOpenTemplateDropPreview(') &&
    cloudSrc.includes('window.syncTopToolbarPosition'),
    'toolbars.js and cloud-sync.js must keep top toolbar non-occluding, toggle right-side drawer classes, persist active card styling tab (default templates), and support dropping templates onto open Canvas/Page/Mindmap'
  );
  assert.ok(
    !interSrc.includes('clientX >= window.innerWidth - 36') &&
    interSrc.includes('if (!overToggle)') &&
    interSrc.includes('e.clientX < drawerRect.left - 8') &&
    interSrc.includes('st.lastX >= drawerRect.left') &&
    interSrc.includes('is-template-ghost') &&
    interSrc.includes('const centerScreenX = sidePad + availW / 2;'),
    'interactions.js must not auto-open the right drawer along the full right viewport edge (protecting right-side column creation), only over #stash-drawer-toggle, while keeping drag-out, rich template drag ghost, and Focus Stage centering'
  );
  assert.ok(
    htmlSrc.includes('id="btn-studio-home"') &&
    htmlSrc.includes('id="map-title-input" class="map-title-input map-pill-normal" type="text" readonly tabindex="-1"') &&
    !htmlSrc.includes('id="btn-maps"') &&
    !htmlSrc.includes('id="studio-kind-chip"') &&
    !htmlSrc.includes('id="btn-cloud-auth"') &&
    !htmlSrc.includes('id="btn-home-cloud-auth"') &&
    !htmlSrc.includes('id="btn-pop-cloud-auth"') &&
    htmlSrc.includes('id="btn-help-cloud-auth"') &&
    !cloudSrc.includes('btn-cloud-auth') &&
    !cloudSrc.includes('btn-home-cloud-auth') &&
    !cloudSrc.includes('btn-pop-cloud-auth') &&
    cloudSrc.includes('btn-help-cloud-auth'),
    'index.html and cloud-sync.js must keep left pill to Home + readonly project name and restrict Cloud Sign-In strictly to Settings (#help-modal)'
  );
  assert.ok(
    cssSrc.includes('.map-pill {\n      position: fixed;\n      top: 14px;\n      left: 16px;\n      z-index: 44;\n      height: 50px;') &&
    cssSrc.includes('.toolbar {\n      position: fixed;\n      top: 14px;\n      left: 50%;\n      transform: translateX(-50%);\n      z-index: 45;\n      height: 50px;') &&
    cssSrc.includes('.stash-drawer-toggle {\n  position: fixed;\n  top: 14px;\n  left: auto;\n  right: 16px;\n  width: 50px;\n  height: 50px;') &&
    cssSrc.includes('.stash-drawer-toggle[data-drawer-style="minimal"] {\n  top: 14px;\n  left: auto;\n  right: 16px;\n  width: 50px;\n  height: 50px;') &&
    toolSrc.includes('function beginMapTitleEdit(') &&
    toolSrc.includes('function finishMapTitleEdit(') &&
    toolSrc.includes('function syncMapTitleInputWidth(') &&
    toolSrc.includes("addEventListener('dblclick'"),
    'main.css must align left pill, center toolbar, and right sidebar toggle at top: 14px / height: 50px, and toolbars.js must handle dblclick flashing-caret project title editing'
  );
})();

console.log('Passed: 4-Scope Shelf & Library Isolation, Right-Side Relocation, Non-Occluding Toolbar, Unified Card Styling Library, Open-Workspace Template Drops & Top Bar Alignment.');

// ---------------------------------------------------------------------------
// 50. Integrated Source Excerpting, Referencing, Annotations & Hierarchical Tags
// ---------------------------------------------------------------------------
(function testIntegratedSourceExcerptingReferencingAndAnnotations() {
  const pathMod = require('path');

  const res = run(`(() => {
    const prevLib = structuredClone(library);
    const prevMode = workspaceMode;
    const prevNodes = structuredClone(nodes);
    const prevSettings = structuredClone(settings);
    const prevSources = getSourcesStoreData();
    const prevDbs = structuredClone(dataBlocksStore);
    const prevStashItems = structuredClone(stashItems);
    const prevStashFolders = structuredClone(stashFolders);

    try {
      stashFolders = createDefaultStashFolders();
      stashItems = [];
      applySourcesStoreData({ version: 1, sources: [], marks: [] }, { silent: true });

      // 1. Hierarchical tag normalization, deduplication, tree & ancestor prefix filtering
      const tNorm = normalizeHierarchicalTag('  Research / Visual Systems //  Grids / ');
      const tList = normalizeTagList(['Research / Methods', 'research/methods', 'Theory/Spatial/Anchors']);
      const tree = buildTagHierarchyTree([
        { tag: 'Research/Methods/Reading', count: 1 },
        { tag: 'Theory/Spatial', count: 1 },
        { tag: 'Research/Methods/Diagrams', count: 1 }
      ]);
      const matchParent = matchesHierarchicalTagFilter(['Research/Methods/Reading'], 'Research/Methods');
      const matchRoot = matchesHierarchicalTagFilter(['Research/Methods/Reading'], 'Research');
      const matchOther = matchesHierarchicalTagFilter(['Theory/Spatial'], 'Research');

      // 2. Zero-duplicate source registration & IDB ref protection
      const s1 = ensureSourceForMedia({
        mediaRef: 'idb://mb_source_pdf_001',
        title: 'Spatial Reading Monograph',
        kind: 'pdf',
        pageCount: 2
      });
      const s1Dup = ensureSourceForMedia({
        mediaRef: 'idb://mb_source_pdf_001',
        title: 'Duplicate Title Ignored',
        kind: 'pdf'
      });
      const dedupedOk = Boolean(s1 && s1Dup && s1.id === s1Dup.id && sourcesStore.sources.length === 1);
      const protectedBlobs = collectAllReferencedIdbBlobIds();
      const sourceBlobProtected = protectedBlobs.has('mb_source_pdf_001');

      // 3. Normalized locator preservation (text lines18 + visual24 + region rect)
      const textMark = upsertSourceMark({
        sourceId: s1.id,
        excerptType: 'text',
        outcome: 'excerpt',
        text: 'Visual reading order preserves multi-column flow across drop caps.',
        comment: 'Key invariant for column-aware selection.',
        tags: ['Research / Reading Order / Multi-Column', 'Architecture/PDF'],
        loc: {
          page: 1,
          pageEnd: 1,
          lines18: { '1': { rows: [{ x: 0.08, y: 0.22, w: 0.41, h: 0.025, region: 'body' }], first: 0, last: 0 } },
          visual24: {
            start: { page: 1, offset: 12, part: 0 },
            end: { page: 1, offset: 76, part: 0 }
          }
        },
        appearance: { style: 'highlight', color: '#f4d769', opacity: 0.35, gap: 2 }
      });

      const regionMark = upsertSourceMark({
        sourceId: s1.id,
        excerptType: 'image',
        outcome: 'excerpt',
        text: 'Figure 1 schematic',
        tags: ['Research/Diagrams'],
        image: 'idb://mb_crop_fig1_001',
        loc: {
          page: 2,
          pageEnd: 2,
          rect: { x: 0.12, y: 0.35, w: 0.72, h: 0.28 }
        },
        appearance: { style: 'outline', color: '#2563eb', width: 1.5, pattern: 'solid' }
      });
      const cropBlobProtected = collectAllReferencedIdbBlobIds().has('mb_crop_fig1_001');

      // 4. Excerpt into Freeform & Database enrollment
      const testDb = createWorkspaceDatabase('Literature Evidence');
      const freeMap = makeBlankFreeformMap('Research Canvas');
      library.maps = [freeMap];
      library.activeId = freeMap.id;
      activateMap(freeMap.id, false);

      const excerptNode = createWorkspaceNodeFromSourceCapture(textMark, {
        mode: 'excerpt',
        databaseId: testDb.id,
        worldPos: { x: 180, y: 160 }
      });
      const excerptHiddenTags = getNodeHiddenSourceTags(excerptNode);
      const excerptShowTagsDefault = Boolean(excerptNode?.sourceExcerpt?.showTags);

      // Render markup with hidden tags by default, then toggled visible
      layout();
      const pos = positions[excerptNode.id] || { x: 180, y: 160, width: 280, height: 140 };
      const htmlHiddenTags = cardMarkup(excerptNode, pos, new Set([excerptNode.id]));
      toggleNodeSourceTagsVisible(excerptNode.id);
      const htmlShownTags = cardMarkup(excerptNode, pos, new Set([excerptNode.id]));

      // Database record projection must preserve sourceAnchor and searchable sourceTags
      const dbRecords = projectWorkspaceRecords();
      const projectedRec = dbRecords.find(r => r.origin?.nodeId === excerptNode.id);

      // 5. Reference attachment to existing user-authored card without reproducing quote
      const userCard = normalizeNode({ id: uid(), title: 'My synthesis claim', parent: null, x: 480, y: 180 });
      nodes.push(userCard);
      const refEntry = attachSourceRefToNode(userCard.id, {
        markId: textMark.id,
        sourceId: s1.id,
        sourceTitle: s1.title,
        page: textMark.loc.page,
        pageEnd: textMark.loc.pageEnd,
        quote: textMark.text,
        loc: textMark.loc,
        tags: textMark.tags
      });
      const userCardCites = getNodeSourceCitations(userCard);
      const userCardTitleUnchanged = userCard.title === 'My synthesis claim';

      // Updating mark boundaries & quote propagates to workspace excerpts/references
      const updatedMark = updateSourceMark(textMark.id, {
        text: 'Updated passage after handle resize.',
        loc: { ...textMark.loc, page: 1, pageEnd: 2 }
      });
      const targetsCountBeforeDetach = (updatedMark.targets || []).length;
      const syncedExcerptPageEnd = excerptNode.sourceExcerpt?.loc?.pageEnd;
      const syncedRefPageEnd = userCard.sourceRefs?.[0]?.loc?.pageEnd;

      // Search marks across quote, comment, and ancestor hierarchical tag
      const searchByAncestor = searchSourceMarks('', { tagPath: 'Research/Reading Order' });
      const searchByComment = searchSourceMarks('column-aware');

      // Detach reference cleanly
      const detached = detachSourceRefFromNode(userCard.id, refEntry.id);
      const citesAfterDetach = getNodeSourceCitations(userCard).length;
      const targetsCountAfterDetach = (updatedMark.targets || []).length;

      // 5b. Native image excerpt + immutable text excerpt -> editable reference conversion
      const imgExcerptNode = createWorkspaceNodeFromSourceCapture(regionMark, { mode: 'excerpt', x: 520, y: 260 });
      const imgExcerptNativeOk = Boolean(
        imgExcerptNode &&
        imgExcerptNode.media &&
        imgExcerptNode.media.mediaType === 'image' &&
        imgExcerptNode.media.cardBg === 'none' &&
        !isImmutableTextExcerpt(imgExcerptNode)
      );
      const excerptVerbatimOk = excerptNode.title === 'Updated passage after handle resize.' && !excerptNode.title.startsWith('“');
      // Styling (inline titleHtml + card style + customWidth) must persist freely on text excerpts
      excerptNode.titleHtml = '<b>Updated</b> passage after handle resize.';
      excerptNode.style = { ...(excerptNode.style || {}), customWidth: 360, fill: '#fef3c7' };
      updateSourceMark(textMark.id, { tags: [...textMark.tags, 'Research/Styled'] });
      const excerptStylingPreservedOk =
        excerptNode.titleHtml === '<b>Updated</b> passage after handle resize.' &&
        excerptNode.style.customWidth === 360 &&
        excerptNode.style.fill === '#fef3c7';
      const excerptImmutableBefore = isImmutableTextExcerpt(excerptNode);
      const convertedRefOk = convertExcerptToReference(excerptNode.id);
      const excerptImmutableAfter = isImmutableTextExcerpt(excerptNode);
      const convertedHasRefAndTags = Boolean(
        !excerptNode.sourceExcerpt &&
        Array.isArray(excerptNode.sourceRefs) &&
        excerptNode.sourceRefs.length === 1 &&
        excerptNode.sourceRefs[0].markId === textMark.id &&
        excerptNode.sourceRefs[0].fromExcerpt === true &&
        excerptNode.sourceRefs[0].tags.includes('Research/Reading Order/Multi-Column')
      );

      // 5c. Images can never be references, and Shelf Excerpts routing splits Images vs Text (grouping verbatim + adapted text excerpts)
      const imgConvertBlockedOk = convertExcerptToReference(imgExcerptNode.id) === false && Boolean(imgExcerptNode.sourceExcerpt);
      const forcedImgExcerpt = createWorkspaceNodeFromSourceCapture(regionMark, { mode: 'reference', x: 560, y: 280 });
      const imgRefForcedToExcerptOk = Boolean(
        forcedImgExcerpt &&
        forcedImgExcerpt.sourceExcerpt &&
        forcedImgExcerpt.sourceExcerpt.excerptType === 'image' &&
        (!forcedImgExcerpt.sourceRefs || forcedImgExcerpt.sourceRefs.length === 0)
      );
      const verbatimTextNode = createWorkspaceNodeFromSourceCapture(textMark, { mode: 'excerpt', x: 600, y: 260 });
      const captureRefTextNode = createWorkspaceNodeFromSourceCapture(textMark, { mode: 'reference', x: 640, y: 260 });
      // Re-attach a citation onto plain userCard to verify user-authored cards with citations stay in Cards
      attachSourceRefToNode(userCard.id, {
        markId: textMark.id,
        sourceId: s1.id,
        sourceTitle: s1.title,
        page: textMark.loc.page,
        quote: textMark.text,
        loc: textMark.loc
      });
      const stashedImgEx = stashNodesFromCanvas([imgExcerptNode.id], { copy: true })[0];
      const stashedVerbatimEx = stashNodesFromCanvas([verbatimTextNode.id], { copy: true })[0];
      const stashedConvertedEx = stashNodesFromCanvas([excerptNode.id], { copy: true })[0];
      const stashedCaptureRefEx = stashNodesFromCanvas([captureRefTextNode.id], { copy: true })[0];
      const stashedCitedUserCard = stashNodesFromCanvas([userCard.id], { copy: true })[0];
      const excerptShelfRoutingOk = Boolean(
        stashedImgEx?.kind === 'excerpt' &&
        stashedImgEx?.meta?.subType === 'excerpt-image' &&
        stashedImgEx?.folderId === 'fld_excerpts_images' &&
        stashedVerbatimEx?.kind === 'excerpt' &&
        stashedVerbatimEx?.meta?.subType === 'excerpt-text' &&
        stashedVerbatimEx?.folderId === 'fld_excerpts_text' &&
        stashedVerbatimEx?.meta?.excerptRole === 'excerpt' &&
        stashedConvertedEx?.kind === 'excerpt' &&
        stashedConvertedEx?.meta?.subType === 'excerpt-text' &&
        stashedConvertedEx?.folderId === 'fld_excerpts_text' &&
        stashedConvertedEx?.meta?.excerptRole === 'adapted' &&
        stashedCaptureRefEx?.kind === 'excerpt' &&
        stashedCaptureRefEx?.meta?.subType === 'excerpt-text' &&
        stashedCaptureRefEx?.folderId === 'fld_excerpts_text' &&
        stashedCaptureRefEx?.meta?.excerptRole === 'adapted' &&
        stashedCitedUserCard?.kind === 'card' &&
        stashedCitedUserCard?.folderId === 'fld_cards' &&
        !moveStashItemToFolder(stashedImgEx.id, 'fld_excerpts_text') &&
        !moveStashItemToFolder(stashedVerbatimEx.id, 'fld_excerpts_images')
      );

      // 6. Media catalog bridge round-trip for cloud sync (no Firestore rules breakage)
      const bridgePayload = getSourcesStoreData();

      return {
        tNorm,
        tList,
        treeCount: tree.length,
        treeResearchCount: tree.find(n => n.fullPath === 'Research')?.totalCount || 0,
        matchParent,
        matchRoot,
        matchOther,
        dedupedOk,
        sourceBlobProtected,
        cropBlobProtected,
        textMarkLinesOk: Boolean(textMark.loc.lines18 && textMark.loc.lines18['1'] && textMark.loc.lines18['1'].rows.length === 1),
        textMarkVisualOk: Boolean(textMark.loc.visual24 && textMark.loc.visual24.start.offset === 12),
        regionRectOk: Boolean(regionMark.loc.rect && regionMark.loc.rect.w === 0.72),
        excerptHasAnchor: Boolean(excerptNode && (excerptNode.sourceExcerpt || excerptNode.sourceRefs?.[0]) && (excerptNode.sourceExcerpt?.markId === textMark.id || excerptNode.sourceRefs?.[0]?.markId === textMark.id)),
        excerptHiddenTags,
        excerptShowTagsDefault,
        htmlHasCite: htmlHiddenTags.includes('node-source-cite') && htmlHiddenTags.includes('Open source') && htmlHiddenTags.includes('data-open-source-citation="1"'),
        htmlHidesTagsByDefault: !htmlHiddenTags.includes('node-source-cite-tags'),
        htmlShowsTagsWhenToggled: htmlShownTags.includes('node-source-cite-tags') && htmlShownTags.includes('Research/Reading Order/Multi-Column'),
        projectedHasSourceAnchor: Boolean(projectedRec && projectedRec.sourceAnchor && projectedRec.sourceAnchor.sourceId === s1.id),
        projectedHasSourceTags: Boolean(projectedRec && projectedRec.sourceTags.includes('Research/Reading Order/Multi-Column')),
        userCardTitleUnchanged,
        userCardCiteCount: userCardCites.length,
        syncedExcerptPageEnd,
        syncedRefPageEnd,
        updatedTargetsCount: targetsCountBeforeDetach,
        targetsCountAfterDetach,
        searchByAncestorCount: searchByAncestor.length,
        searchByCommentCount: searchByComment.length,
        detached,
        citesAfterDetach,
        imgExcerptNativeOk,
        excerptVerbatimOk,
        excerptStylingPreservedOk,
        excerptImmutableBefore,
        convertedRefOk,
        excerptImmutableAfter,
        convertedHasRefAndTags,
        imgConvertBlockedOk,
        imgRefForcedToExcerptOk,
        excerptShelfRoutingOk,
        bridgeSourcesCount: bridgePayload.sources.length,
        bridgeMarksCount: bridgePayload.marks.length
      };
    } finally {
      applySourcesStoreData(prevSources, { silent: true });
      dataBlocksStore = prevDbs;
      library = prevLib;
      workspaceMode = prevMode;
      nodes = prevNodes;
      settings = prevSettings;
      stashItems = prevStashItems;
      stashFolders = prevStashFolders;
      layout();
    }
  })()`);

  assert.strictEqual(res.tNorm, 'Research/Visual Systems/Grids');
  assert.deepStrictEqual(res.tList, ['Research/Methods', 'Theory/Spatial/Anchors']);
  assert.strictEqual(res.treeCount, 2);
  assert.strictEqual(res.treeResearchCount, 2);
  assert.strictEqual(res.matchParent, true);
  assert.strictEqual(res.matchRoot, true);
  assert.strictEqual(res.matchOther, false);
  assert.strictEqual(res.dedupedOk, true, 'Opening the same media twice must not duplicate Source records');
  assert.strictEqual(res.sourceBlobProtected, true, 'Source PDF IDB blob must be protected from GC');
  assert.strictEqual(res.cropBlobProtected, true, 'Region crop IDB blob must be protected from GC');
  assert.strictEqual(res.textMarkLinesOk, true, 'Text locator must preserve lines18 normalized rects');
  assert.strictEqual(res.textMarkVisualOk, true, 'Text locator must preserve visual24 reading-order anchor');
  assert.strictEqual(res.regionRectOk, true, 'Region locator must preserve normalized rect');
  assert.strictEqual(res.excerptHasAnchor, true);
  assert.deepStrictEqual(res.excerptHiddenTags, ['Research/Reading Order/Multi-Column', 'Architecture/PDF']);
  assert.strictEqual(res.excerptShowTagsDefault, false, 'Tags must stay hidden on workspace cards by default');
  assert.strictEqual(res.htmlHasCite, true, 'Workspace card must render quiet clickable Open source citation');
  assert.strictEqual(res.htmlHidesTagsByDefault, true, 'Workspace card must not render tags by default');
  assert.strictEqual(res.htmlShowsTagsWhenToggled, true, 'Workspace card must render tags when explicitly toggled');
  assert.strictEqual(res.projectedHasSourceAnchor, true, 'Database projection must preserve sourceAnchor');
  assert.strictEqual(res.projectedHasSourceTags, true, 'Database projection must preserve searchable hidden sourceTags');
  assert.strictEqual(res.userCardTitleUnchanged, true, 'Attaching a reference must not overwrite user content');
  assert.strictEqual(res.userCardCiteCount, 1);
  assert.strictEqual(res.syncedExcerptPageEnd, 2, 'Boundary edits must propagate to linked excerpts');
  assert.strictEqual(res.syncedRefPageEnd, 2, 'Boundary edits must propagate to linked references');
  assert.strictEqual(res.updatedTargetsCount, 2, 'Mark must track bidirectional targets across excerpt & reference');
  assert.strictEqual(res.targetsCountAfterDetach, 1, 'Detaching a reference must remove its backlink from mark targets');
  assert.strictEqual(res.searchByAncestorCount, 1, 'Hierarchical tag filter must match descendant paths');
  assert.strictEqual(res.searchByCommentCount, 1, 'Search must match marginalia comments');
  assert.strictEqual(res.detached, true);
  assert.strictEqual(res.citesAfterDetach, 0);
  assert.strictEqual(res.imgExcerptNativeOk, true, 'Image excerpts must render as native borderless canvas images');
  assert.strictEqual(res.excerptVerbatimOk, true, 'Text excerpts must store verbatim passage text without forced quotes');
  assert.strictEqual(res.excerptStylingPreservedOk, true, 'Text excerpts must preserve inline styling, card styling, and custom resize widths');
  assert.strictEqual(res.excerptImmutableBefore, true, 'Text excerpts must be locked against direct editing');
  assert.strictEqual(res.convertedRefOk, true, 'convertExcerptToReference must succeed on text excerpts');
  assert.strictEqual(res.excerptImmutableAfter, false, 'Converted reference must be unlocked for editing');
  assert.strictEqual(res.convertedHasRefAndTags, true, 'Converted reference must retain exact source anchor and hidden tags');
  assert.strictEqual(res.imgConvertBlockedOk, true, 'Image excerpts must never be convertible into references');
  assert.strictEqual(res.imgRefForcedToExcerptOk, true, 'Image region captures must always be created as excerpts, never references');
  assert.strictEqual(res.excerptShelfRoutingOk, true, 'Shelf must auto-route image excerpts to Excerpts/Images, verbatim & adapted text excerpts to Excerpts/Text, and cited user cards to Cards');
  assert.strictEqual(res.bridgeSourcesCount, 1);
  assert.strictEqual(res.bridgeMarksCount, 2);

  // Structural verification across server, HTML, reader, toolbar, databases, CSS, and preserved PDF core
  const rootDir = pathMod.join(__dirname, '..');
  const serverSrc = fs.readFileSync(pathMod.join(rootDir, 'server.js'), 'utf8');
  const htmlSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'index.html'), 'utf8');
  const readerSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'js', 'source-reader.js'), 'utf8');
  const toolSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'js', 'toolbars.js'), 'utf8');
  const dbSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'js', 'datablocks-ui.js'), 'utf8');
  const cssSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'css', 'main.css'), 'utf8');

  assert.ok(fs.existsSync(pathMod.join(rootDir, 'public', 'assets', 'sample-source.pdf')), 'Sample PDF monograph must exist');
  assert.ok(fs.existsSync(pathMod.join(rootDir, 'public', 'assets', 'aistudio', 'pdf-interaction-core_2a68c075.mjs')), 'Attached PDF interaction core must be preserved intact');
  assert.ok(serverSrc.includes('/vendor/pdfjs') && serverSrc.includes('/vendor/pdfjs-fonts'), 'server.js must serve local PDF.js build and fonts');
  assert.ok(
    !htmlSrc.includes('id="btn-sources-sidebar"') &&
    htmlSrc.includes('id="stash-scope-sources"') &&
    htmlSrc.includes('id="stash-tier-project"') &&
    htmlSrc.includes('id="stash-tier-global"') &&
    htmlSrc.includes('id="float-btn-source-ref"') &&
    htmlSrc.includes('id="source-reader-sidebar"') &&
    htmlSrc.includes('id="sr-capture-bar"') &&
    htmlSrc.includes('id="sr-mark-inspector"') &&
    htmlSrc.includes('id="source-ref-popover"') &&
    htmlSrc.includes('src="js/sources-model.js"') &&
    htmlSrc.includes('src="js/source-reader.js"') &&
    htmlSrc.includes('src="js/source-library.js"'),
    'index.html must mount Source Reader sidebar, Resource Library drawer scopes (replacing top source icon), popovers, and scripts'
  );
  assert.ok(
    readerSrc.includes("from '/assets/aistudio/pdf-interaction-core_2a68c075.mjs'") &&
    readerSrc.includes('createPdfInteractionCore') &&
    readerSrc.includes('window.openSourceAtLocation') &&
    readerSrc.includes('window.openNodeSourceRefPopover') &&
    readerSrc.includes('state.pdfCore.reveal('),
    'source-reader.js must integrate the preserved PDF interaction core and expose navigation APIs'
  );
  assert.ok(
    toolSrc.includes('#source-reader-sidebar') &&
    toolSrc.includes('searchSourceMarks') &&
    toolSrc.includes('syncFloatSourceRefButton'),
    'toolbars.js must prevent toolbar occlusion with Source Reader, sync float ref button, and search hidden source tags/marks'
  );
  assert.ok(
    dbSrc.includes('data-db-ov-open-source-id') &&
    dbSrc.includes('rec.sourceTags'),
    'datablocks-ui.js must search hidden source tags and expose clickable Open source links'
  );
  assert.ok(
    cssSrc.includes('.source-reader-sidebar') &&
    cssSrc.includes('.node-source-cite') &&
    cssSrc.includes('body.is-source-sidebar-open .map-pill'),
    'main.css must style Source Reader sidebar, inline citations, and non-occluding map-pill shift'
  );
})();

console.log('Passed: Integrated Source Excerpting, Referencing, Annotations & Hierarchical Tags.');

// ============================================================================
// Suite 51: Separate Resource Library (Global & Project), Nested Source Folders,
//           Zero-Duplication Project Linking, Multi-Format Reader & 8 Views
// ============================================================================
(function testResourceLibraryAndMultiViewSystem() {
  const pathMod = require('path');

  const res = run(`(() => {
    const prevSources = getSourcesStoreData();
    try {
      applySourcesStoreData({ version: 2, folders: [], sources: [], marks: [] }, { silent: true });

      // 1. Nested subject folder hierarchy (Academics -> Biology -> Cell Biology -> Organelles -> Mitochondria)
      const fAcad = createSourceFolder('Academics', null);
      const fBio = createSourceFolder('Biology', fAcad.id);
      const fCell = createSourceFolder('Cell Biology', fBio.id);
      const fOrg = createSourceFolder('Organelles', fCell.id);
      const fMito = createSourceFolder('Mitochondria', fOrg.id);
      const pathNames = getSourceFolderPath(fMito.id).map(f => f.name).join(' > ');

      // Cycle-safe move check: cannot move Academics into its own descendant Mitochondria
      const cycleBlocked = moveSourceFolder(fAcad.id, fMito.id) === false;

      // 2. Multi-format resources (Textbook, Website, Video, Document)
      const book = ensureSourceForMedia({
        mediaRef: 'idb://mb_campbell_bio_001',
        title: 'Campbell Biology',
        kind: 'textbook',
        author: 'Urry, Cain, Wasserman',
        year: '2021',
        publisher: 'Pearson',
        folderId: fBio.id,
        projectIds: ['proj-bio-101'],
        tags: ['Biology/General'],
      });
      const web = createExternalSource({
        url: 'https://www.nature.com/articles/mito-dynamics',
        title: 'Mitochondrial Dynamics Review',
        author: 'Nunnari',
        year: '2024',
        folderId: fMito.id,
        projectIds: ['proj-bio-101', 'proj-thesis'],
        tags: ['Biology/Cell/Mitochondria'],
      });
      const vid = createExternalSource({
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        title: 'ATP Synthase Animation',
        author: 'Harvard BioVisions',
        year: '2023',
        folderId: fMito.id,
        projectIds: ['proj-thesis'],
      });
      const doc = createExternalSource({
        title: 'Lab Protocol Notes',
        kind: 'document',
        folderId: fCell.id,
        contentText: 'Oxidative phosphorylation occurs across the inner mitochondrial membrane.',
      });

      // 3. Zero-duplication multi-project association
      const catalogCountBeforeLink = getSources().length;
      associateSourceWithProject(book.id, 'proj-thesis');
      const catalogCountAfterLink = getSources().length;
      const projBioSources = getSourcesForProject('proj-bio-101').map(s => s.id);
      const projThesisSources = getSourcesForProject('proj-thesis').map(s => s.id);
      dissociateSourceFromProject(web.id, 'proj-bio-101');
      const projBioAfterUnlink = getSourcesForProject('proj-bio-101').map(s => s.id);

      // 4. Excerpt + timestamp annotation + unified cross-source/excerpt search
      const mk = upsertSourceMark({
        sourceId: vid.id,
        outcome: 'excerpt',
        excerptType: 'text',
        text: 'Proton motive force drives rotary catalysis in ATP synthase.',
        comment: 'Great diagram for lecture 4',
        tags: ['Bioenergetics/ATP'],
        loc: { page: 1, timeSec: 85 },
      });
      const videoLocLabel = formatSourcePageLabel(mk.loc.page, mk.loc.pageEnd, vid.kind, mk.loc);

      // Dynamic media grouping INSIDE Biology folder (independent of folder hierarchy)
      const groupedInBio = querySourceLibrary({
        folderId: fBio.id,
        includeSubfolders: true,
        groupBy: 'media',
        sortBy: 'title',
        sortDir: 'asc',
      });
      const bioGroupKeys = groupedInBio.groups.map(g => g.key);

      // Search sources via excerpt text / hidden mark tags
      const searchViaExcerpt = querySourceLibrary({ query: 'rotary catalysis' });
      const searchViaMarkTag = querySourceLibrary({ tagPath: 'Bioenergetics' });
      const excerptsInBio = querySourceExcerpts({ folderId: fBio.id, includeSubfolders: true, outcome: 'excerpt' });

      // Video embed & timestamp helpers
      const ytEmbed = extractVideoEmbedInfo('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
      const vimeoEmbed = extractVideoEmbedInfo('https://vimeo.com/123456789');
      const fmtTime1 = formatSourceTimeSec(85);
      const fmtTime2 = formatSourceTimeSec(3725);

      // Recursive folder count & folder delete reparenting
      const bioRecursiveCount = countSourcesInFolder(fBio.id, { recursive: true });
      deleteSourceFolder(fOrg.id);
      const mitoParentAfterOrgDelete = getSourceFolders().find(f => f.id === fMito.id)?.parentId || null;

      // 6-scope drawer check
      const sourcesScopeChecks =
        isSourcesScope('project_sources') === true &&
        isSourcesScope('global_sources') === true &&
        isSourcesScope('project_library') === false &&
        isSourcesScope('shelf') === false &&
        VALID_DRAWER_SCOPES.includes('project_sources') &&
        VALID_DRAWER_SCOPES.includes('global_sources');

      return {
        pathNames,
        cycleBlocked,
        webKind: web.kind,
        webDomain: web.domain,
        vidKind: vid.kind,
        catalogCountBeforeLink,
        catalogCountAfterLink,
        bookInBothProjects: projBioSources.includes(book.id) && projThesisSources.includes(book.id),
        webUnlinkedFromBioOnly: !projBioAfterUnlink.includes(web.id) && getSourcesForProject('proj-thesis').some(s => s.id === web.id),
        bioRecursiveCount,
        bioGroupKeys,
        searchViaExcerptCount: searchViaExcerpt.items.length,
        searchViaExcerptId: searchViaExcerpt.items[0]?.id || '',
        vidId: vid.id,
        searchViaMarkTagCount: searchViaMarkTag.items.length,
        excerptsInBioCount: excerptsInBio.items.length,
        mkId: mk.id,
        videoLocLabel,
        ytEmbedOk: Boolean(ytEmbed && ytEmbed.provider === 'youtube' && ytEmbed.embedUrl.includes('dQw4w9WgXcQ')),
        vimeoEmbedOk: Boolean(vimeoEmbed && vimeoEmbed.provider === 'vimeo' && vimeoEmbed.embedUrl.includes('123456789')),
        fmtTime1,
        fmtTime2,
        mitoReparentedToCell: mitoParentAfterOrgDelete === fCell.id,
        sourcesScopeChecks,
      };
    } finally {
      applySourcesStoreData(prevSources, { silent: true });
    }
  })()`);

  assert.strictEqual(res.pathNames, 'Academics > Biology > Cell Biology > Organelles > Mitochondria');
  assert.strictEqual(res.cycleBlocked, true, 'Moving a folder into its own descendant must be blocked');
  assert.strictEqual(res.webKind, 'website');
  assert.strictEqual(res.webDomain, 'nature.com');
  assert.strictEqual(res.vidKind, 'video');
  assert.strictEqual(res.catalogCountBeforeLink, 4);
  assert.strictEqual(res.catalogCountAfterLink, 4, 'Associating a source with multiple projects must not duplicate the source');
  assert.strictEqual(res.bookInBothProjects, true, 'Single source record must appear in both associated projects');
  assert.strictEqual(res.webUnlinkedFromBioOnly, true, 'Unlinking from one project must keep source intact in other projects');
  assert.strictEqual(res.bioRecursiveCount, 4, 'Recursive folder count must aggregate nested descendant folders');
  assert.ok(
    res.bioGroupKeys.includes('textbook') &&
    res.bioGroupKeys.includes('website') &&
    res.bioGroupKeys.includes('video') &&
    res.bioGroupKeys.includes('document'),
    'Dynamic media grouping inside any subject folder must partition sources by media type'
  );
  assert.strictEqual(res.searchViaExcerptCount, 1);
  assert.strictEqual(res.searchViaExcerptId, res.vidId, 'Unified source search must match passages captured in excerpts');
  assert.strictEqual(res.searchViaMarkTagCount, 1, 'Unified tag filter must match hierarchical tags on source excerpts');
  assert.strictEqual(res.excerptsInBioCount, 1, 'Excerpt view query must aggregate excerpts across nested folders');
  assert.strictEqual(res.videoLocLabel, '@ 1:25', 'Video mark location must format timestamp accurately');
  assert.strictEqual(res.ytEmbedOk, true);
  assert.strictEqual(res.vimeoEmbedOk, true);
  assert.strictEqual(res.fmtTime1, '1:25');
  assert.strictEqual(res.fmtTime2, '1:02:05');
  assert.strictEqual(res.mitoReparentedToCell, true, 'Deleting an intermediate folder must reparent child folders without losing resources');
  assert.strictEqual(res.sourcesScopeChecks, true, 'Drawer must recognize project_sources and global_sources as separate Resource Library scopes');

  // Structural verification across HTML, Homepage Source Library, Multi-Mode Reader, Drawer, Toolbars & CSS
  const rootDir = pathMod.join(__dirname, '..');
  const htmlSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'index.html'), 'utf8');
  const libSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'js', 'source-library.js'), 'utf8');
  const readerSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'js', 'source-reader.js'), 'utf8');
  const interSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'js', 'interactions.js'), 'utf8');
  const toolSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'js', 'toolbars.js'), 'utf8');
  const cssSrc = fs.readFileSync(pathMod.join(rootDir, 'public', 'css', 'main.css'), 'utf8');

  assert.ok(
    htmlSrc.includes('id="home-nav-workspaces"') &&
    htmlSrc.includes('id="home-nav-sources"') &&
    htmlSrc.includes('id="home-sources-view"') &&
    htmlSrc.includes('id="source-lib-modal"') &&
    htmlSrc.includes('data-sr-display-mode="sidebar"') &&
    htmlSrc.includes('data-sr-display-mode="window"') &&
    htmlSrc.includes('data-sr-display-mode="full"') &&
    htmlSrc.includes('id="sr-rich-root"') &&
    htmlSrc.includes('id="stash-btn-add-source-url"') &&
    htmlSrc.includes('id="stash-btn-open-source-lib"'),
    'index.html must include Homepage Source Library view, modal, 3-mode reader controls, and drawer resource actions'
  );
  assert.ok(
    ['folders', 'media', 'bookshelf', 'gallery', 'list', 'table', 'projects'].every(v => libSrc.includes(`id: '${v}'`)) &&
    !libSrc.includes("id: 'excerpts'") &&
    libSrc.includes('renderBookshelfGrouped') &&
    libSrc.includes('renderTableHTML') &&
    libSrc.includes('window.openAddSourceUrlModal'),
    'source-library.js must implement the 7 source-organizing library views (without excerpts tab) and the resource modal'
  );
  assert.ok(
    readerSrc.includes('window.setSourceReaderMode') &&
    readerSrc.includes('loadWebsiteSource') &&
    readerSrc.includes('loadVideoSource') &&
    readerSrc.includes('loadDocumentSource') &&
    readerSrc.includes('capturePdfCoverThumbnail'),
    'source-reader.js must support Sidebar/Window/Full modes, multi-format viewers, and PDF cover thumbnails'
  );
  assert.ok(
    interSrc.includes('project_sources') &&
    interSrc.includes('global_sources') &&
    interSrc.includes('renderSourceDrawerCard') &&
    toolSrc.includes('setStudioHomeSection'),
    'interactions.js and toolbars.js must wire drawer Resource Library scopes and Homepage section switching'
  );
  assert.ok(
    cssSrc.includes('.stash-scope-switch[data-active-section="sources"]') &&
    cssSrc.includes('.stash-tier-switch[data-active-tier="global"]') &&
    cssSrc.includes('.source-reader-sidebar[data-sr-mode="window"]') &&
    cssSrc.includes('.source-reader-sidebar[data-sr-mode="full"]') &&
    cssSrc.includes('.sl-bookshelf') &&
    cssSrc.includes('.sl-table'),
    'main.css must style split drawer dock, floating/full reader modes, bookshelf, and table views'
  );
})();

console.log('Passed: Separate Resource Library, Multi-Mode Reader, Nested Folders & 8 Homepage Views.');

// =========================================================================
// Suite 52: Optional Card Headers (Headerless Cards)
// =========================================================================
(() => {
  const res = run(`(() => {
    const prevMode = workspaceMode;
    const prevNodes = nodes;
    const prevEditing = editingNodeId;
    const prevEditingSub = editingSubtitle;
    try {
      workspaceMode = 'freeform';
      editingNodeId = null;
      editingSubtitle = false;

      const bodyCard = {
        id: 'hdrless-1',
        parent: null,
        title: 'COMMENTS',
        x: 100,
        y: 100,
        style: { headerStyle: 'band-tint' },
        blocks: [{ id: 'tb-1', kind: 'textbox', text: 'Body note without needing a title' }]
      };
      const emptyCard = {
        id: 'hdrless-empty',
        parent: null,
        title: '',
        x: 400,
        y: 100,
        style: {}
      };
      nodes = [bodyCard, emptyCard];

      const hasBodyBefore = cardHasBodyContent(bodyCard);
      const isHeaderlessWithTitle = isHeaderlessCard(bodyCard, false);
      const heightWithTitle = nodeSize(bodyCard).height;

      // Deleting the header block clears title without forcing a fallback title
      const delOk = deleteCardStructuralBlocks(bodyCard.id, ['head']);
      const titleAfterDelete = bodyCard.title;
      const isHeaderlessAfterDelete = isHeaderlessCard(bodyCard, false);
      const isHeaderlessWhileEditing = isHeaderlessCard(bodyCard, true);
      const heightHeaderless = nodeSize(bodyCard).height;

      // Markup omits head block & title-only header band when headerless, restores when editing
      const pos = { x: 100, y: 100, width: 260, height: heightHeaderless, branch: 0, depth: 0 };
      const htmlHeaderless = cardMarkup(bodyCard, pos, new Set());
      editingNodeId = bodyCard.id;
      const htmlWhileEditing = cardMarkup(bodyCard, pos, new Set());
      editingNodeId = null;

      // Empty card with no body stays visible (not headerless)
      const emptyCardHeaderless = isHeaderlessCard(emptyCard, false);

      // Extracting head out of a card with body leaves title empty instead of stamping 'New card'
      const extractCard = {
        id: 'hdrless-extract',
        parent: null,
        title: 'Heading to pull out',
        x: 100,
        y: 300,
        content: { kind: 'text', text: 'Remaining body paragraph' },
        style: {}
      };
      nodes.push(extractCard);
      const draft = extractCardBlockDraft(nodes, extractCard.id, 'head', null);
      const srcAfterExtract = draft?.nodes?.find(x => x.id === extractCard.id);
      const extractedNode = draft?.createdIds?.length ? draft.nodes.find(x => x.id === draft.createdIds[0]) : null;
      const titleAfterExtract = srcAfterExtract ? srcAfterExtract.title : null;

      return {
        hasBodyBefore,
        isHeaderlessWithTitle,
        delOk,
        titleAfterDelete,
        isHeaderlessAfterDelete,
        isHeaderlessWhileEditing,
        heightShrank: heightHeaderless < heightWithTitle,
        omitsHeadMarkup: !htmlHeaderless.includes('data-inner-block="head"') && htmlHeaderless.includes('is-headerless-card') && !htmlHeaderless.includes('has-hdr-band-tint'),
        restoresHeadWhenEditing: htmlWhileEditing.includes('data-inner-block="head"') && !htmlWhileEditing.includes('is-headerless-card'),
        emptyCardHeaderless,
        extractedTitle: extractedNode?.title || '',
        titleAfterExtract
      };
    } finally {
      editingNodeId = prevEditing;
      editingSubtitle = prevEditingSub;
      workspaceMode = prevMode;
      nodes = prevNodes;
      layout();
    }
  })()`);

  assert.strictEqual(res.hasBodyBefore, true);
  assert.strictEqual(res.isHeaderlessWithTitle, false);
  assert.strictEqual(res.delOk, true, 'Deleting the card head structural block must succeed');
  assert.strictEqual(res.titleAfterDelete, '', 'Clearing/deleting card header must persist empty string');
  assert.strictEqual(res.isHeaderlessAfterDelete, true, 'Card with body content and empty title must be headerless');
  assert.strictEqual(res.isHeaderlessWhileEditing, false, 'Header editor must re-appear while editing card title');
  assert.strictEqual(res.heightShrank, true, 'Headerless card height must collapse reserved header height');
  assert.strictEqual(res.omitsHeadMarkup, true, 'Headerless card markup must omit empty head block and title-only band classes');
  assert.strictEqual(res.restoresHeadWhenEditing, true, 'Entering title edit must restore head block markup');
  assert.strictEqual(res.emptyCardHeaderless, false, 'Empty card with no body content must keep its title slot visible');
  assert.strictEqual(res.extractedTitle, 'Heading to pull out');
  assert.strictEqual(res.titleAfterExtract, '', 'Extracting header block must leave source card headerless instead of stamping a fallback title');
})();

console.log('Passed: Optional Card Headers (Headerless Cards).');

// ============================================================================
// SUITE 53: Refined Shelf Excerpts & Homepage Excerpts Organisation
// ============================================================================
(() => {
  const res = run(`(() => {
    const prevStore = getSourcesStoreData();
    const prevNodes = nodes;
    const prevLib = typeof library !== 'undefined' ? library : null;
    try {
      applySourcesStoreData({ version: 2, folders: [], sources: [], marks: [], excerptOrder: {} }, { silent: true, skipCloudNotify: true });
      const fBio = createSourceFolder('Biology', null);
      const fCell = createSourceFolder('Cell Biology', fBio.id);
      const fHist = createSourceFolder('History', null);

      const srcBio = ensureSourceForMedia({
        mediaRef: 'https://example.com/bio.pdf',
        title: 'Campbell Biology',
        kind: 'textbook',
        folderId: fCell.id,
        projectIds: ['proj_A'] // Parent source associated with proj_A
      });
      const srcHist = ensureSourceForMedia({
        mediaRef: 'https://example.com/hist.pdf',
        title: 'World History',
        kind: 'pdf',
        folderId: fHist.id,
        projectIds: []
      });

      // Global excerpt created outside a project context (projectIds: [], inGlobalShelf: true)
      const mkGlobal1 = upsertSourceMark({
        sourceId: srcBio.id,
        excerptType: 'text',
        outcome: 'excerpt',
        text: 'Beta passage lower on page 2',
        loc: { page: 2, pageEnd: 2, rect: { x: 0.1, y: 0.65, w: 0.5, h: 0.08 } },
        tags: ['Cell/Energy'],
        projectIds: [],
        inGlobalShelf: true,
        createdAt: 1000,
        updatedAt: 5000
      });
      // Second passage on page 2 higher up visually (should come BEFORE mkGlobal1 in source-order!)
      const mkGlobal2 = upsertSourceMark({
        sourceId: srcBio.id,
        excerptType: 'image',
        outcome: 'excerpt',
        title: 'Mitochondria diagram',
        text: 'Alpha diagram upper on page 2',
        image: 'data:image/png;base64,AAAA',
        loc: { page: 2, pageEnd: 2, rect: { x: 0.1, y: 0.18, w: 0.4, h: 0.25 } },
        tags: ['Cell/Organelles'],
        projectIds: [],
        inGlobalShelf: true,
        createdAt: 2000,
        updatedAt: 2000
      });
      // Same horizontal band on page 2, further right than mkGlobal2 (left-to-right tie-break)
      const mkGlobal3 = upsertSourceMark({
        sourceId: srcBio.id,
        excerptType: 'text',
        outcome: 'excerpt',
        text: 'Gamma note right column page 2',
        loc: { page: 2, pageEnd: 2, rect: { x: 0.58, y: 0.185, w: 0.3, h: 0.08 } },
        tags: ['Cell/Energy'],
        projectIds: ['proj_A'],
        inGlobalShelf: true,
        createdAt: 3000,
        updatedAt: 3000
      });
      const mkHist1 = upsertSourceMark({
        sourceId: srcHist.id,
        excerptType: 'text',
        outcome: 'excerpt',
        text: 'Delta treaty excerpt on page 1',
        loc: { page: 1, pageEnd: 1, rect: { x: 0.12, y: 0.2, w: 0.5, h: 0.08 } },
        tags: ['Treaties'],
        projectIds: ['proj_B'],
        inGlobalShelf: true,
        createdAt: 4000,
        updatedAt: 4000
      });

      // 1. Strict independence from parent source projectIds:
      // srcBio is in proj_A, yet mkGlobal1 and mkGlobal2 must NOT appear in proj_A!
      const projAInit = querySourceExcerpts({ projectId: 'proj_A' });
      const projAIdsInit = projAInit.items.map(e => e.mark.id);

      // 2. Associating a global excerpt with proj_A does not duplicate marks
      const markCountBefore = getSourceMarks().length;
      associateExcerptWithProject(mkGlobal2.id, 'proj_A');
      const markCountAfterAssoc = getSourceMarks().length;
      const projAAfterAssoc = querySourceExcerpts({ projectId: 'proj_A' }).items.map(e => e.mark.id);

      // Dissociating from proj_A keeps the global excerpt intact in Global Shelf
      dissociateExcerptFromProject(mkGlobal2.id, 'proj_A');
      const stillInGlobal = querySourceExcerpts({ inGlobalShelfOnly: true }).items.some(e => e.mark.id === mkGlobal2.id);

      // 3. Visual reading order within the same page (mkGlobal2 top-left -> mkGlobal3 top-right -> mkGlobal1 bottom)
      const bioSourceOrder = querySourceExcerpts({
        sourceId: srcBio.id,
        sortBy: 'source-order',
        sortDir: 'asc'
      }).items.map(e => e.mark.id);

      // 4. Grouping by source: text & images together by default, optional subgrouping by type
      const grpSourceDefault = querySourceExcerpts({ groupBy: 'source', subgroupByType: false });
      const bioGrpDefault = grpSourceDefault.groups.find(g => g.key === srcBio.id);
      const grpSourceSub = querySourceExcerpts({ groupBy: 'source', subgroupByType: true });
      const bioGrpSub = grpSourceSub.groups.find(g => g.key === srcBio.id);

      // 5. All other groupings: folder, type, tag, project, none
      const grpFolder = querySourceExcerpts({ groupBy: 'folder' });
      const grpType = querySourceExcerpts({ groupBy: 'type' });
      const grpTag = querySourceExcerpts({ groupBy: 'tag' });
      const grpProj = querySourceExcerpts({ groupBy: 'project' });
      const grpNone = querySourceExcerpts({ groupBy: 'none' });

      // 6. All other sorts: created, updated, alpha, custom + reorderExcerptInCustomOrder
      const sortCreatedAsc = querySourceExcerpts({ sortBy: 'created', sortDir: 'asc' }).items.map(e => e.mark.id);
      const mk1Ref = getSourceMarkById(mkGlobal1.id);
      if (mk1Ref) mk1Ref.updatedAt = Date.now() + 10000;
      const sortUpdatedDesc = querySourceExcerpts({ sortBy: 'updated', sortDir: 'desc' }).items.map(e => e.mark.id);
      const sortAlphaAsc = querySourceExcerpts({ sortBy: 'alpha', sortDir: 'asc' }).items.map(e => e.mark.id);
      reorderExcerptInCustomOrder('global', mkHist1.id, mkGlobal2.id, false, [mkGlobal2.id, mkGlobal3.id, mkGlobal1.id, mkHist1.id]);
      const sortCustom = querySourceExcerpts({ sortBy: 'custom', customOrderScope: 'global' }).items.map(e => e.mark.id);

      // 7. Filtering: text/images, folder (with nested subfolders), tag, used/unused in current project
      nodes = [
        { id: 'n_used_1', parent: null, title: 'Used excerpt', sourceExcerpt: { markId: mkGlobal3.id, sourceId: srcBio.id, page: 2, excerptType: 'text' } }
      ];
      const activeId = (typeof activeMap === 'function' ? activeMap()?.id : '') || 'proj_A';
      const fltImages = querySourceExcerpts({ excerptType: 'image' }).items.map(e => e.mark.id);
      const fltText = querySourceExcerpts({ excerptType: 'text' }).items.map(e => e.mark.id);
      const fltBioFolder = querySourceExcerpts({ folderId: fBio.id, includeSubfolders: true }).items.map(e => e.mark.id);
      const fltTag = querySourceExcerpts({ tagPath: 'Cell/Energy' }).items.map(e => e.mark.id);
      const fltUsed = querySourceExcerpts({ usage: 'used', usageProjectId: activeId }).items.map(e => e.mark.id);
      const fltUnused = querySourceExcerpts({ usage: 'unused', usageProjectId: activeId }).items.map(e => e.mark.id);

      return {
        projAIdsInit,
        noDuplication: markCountBefore === markCountAfterAssoc,
        projAAfterAssoc,
        stillInGlobal,
        bioSourceOrder,
        expectedBioOrder: [mkGlobal2.id, mkGlobal3.id, mkGlobal1.id],
        defaultCombinedCount: bioGrpDefault?.items?.length || 0,
        defaultSubgroupsNull: bioGrpDefault?.subgroups === null,
        subGroupKeys: (bioGrpSub?.subgroups || []).map(s => s.key),
        folderLabels: grpFolder.groups.map(g => g.label),
        typeKeys: grpType.groups.map(g => g.key),
        tagLabels: grpTag.groups.map(g => g.label),
        projKeys: grpProj.groups.map(g => g.key),
        noneGroupsLen: grpNone.groups.length,
        sortCreatedFirst: sortCreatedAsc[0] === mkGlobal1.id && sortCreatedAsc[3] === mkHist1.id,
        sortUpdatedFirst: sortUpdatedDesc[0] === mkGlobal1.id,
        sortAlphaFirst: sortAlphaAsc[0] === mkGlobal2.id,
        sortCustomFirst: sortCustom[0] === mkHist1.id && sortCustom[1] === mkGlobal2.id,
        fltImages,
        fltTextLen: fltText.length,
        fltBioFolderLen: fltBioFolder.length,
        fltTagLen: fltTag.length,
        fltUsed,
        fltUnusedHasGlobal1: fltUnused.includes(mkGlobal1.id) && !fltUnused.includes(mkGlobal3.id),
        mkGlobal2Id: mkGlobal2.id,
        mkGlobal3Id: mkGlobal3.id
      };
    } finally {
      nodes = prevNodes;
      applySourcesStoreData(prevStore, { silent: true, skipCloudNotify: true });
    }
  })()`);

  assert.deepStrictEqual(res.projAIdsInit, [res.mkGlobal3Id], 'Associating a parent source with a project must NOT automatically associate its excerpts');
  assert.strictEqual(res.noDuplication, true, 'Associating a global excerpt with a project must not duplicate the mark record');
  assert.strictEqual(res.projAAfterAssoc.includes(res.mkGlobal2Id) && res.projAAfterAssoc.includes(res.mkGlobal3Id), true, 'Associated global excerpt must appear in project query');
  assert.strictEqual(res.stillInGlobal, true, 'Dissociating an excerpt from a project must keep it in Global Shelf');
  assert.deepStrictEqual(res.bioSourceOrder, res.expectedBioOrder, 'Source order must respect top-to-bottom, left-to-right visual reading order within a page');
  assert.strictEqual(res.defaultCombinedCount, 3, 'Source grouping must include text and image excerpts together by default');
  assert.strictEqual(res.defaultSubgroupsNull, true, 'Subgrouping by type must be off by default');
  assert.deepStrictEqual(res.subGroupKeys, ['text', 'image'], 'Enabling subgroupByType must split source groups into text and image subgroups');
  assert.strictEqual(res.folderLabels.includes('Biology / Cell Biology') && res.folderLabels.includes('History'), true, 'Folder grouping must reflect source folder hierarchy');
  assert.deepStrictEqual(res.typeKeys, ['text', 'image'], 'Type grouping must split text and images');
  assert.strictEqual(res.tagLabels.includes('Cell/Energy') && res.tagLabels.includes('Treaties'), true, 'Tag grouping must group by excerpt tags');
  assert.strictEqual(res.projKeys.includes('proj_A') && res.projKeys.includes('proj_B') && res.projKeys.includes('__unassigned__'), true, 'Project grouping must use independent excerpt projectIds');
  assert.strictEqual(res.noneGroupsLen, 1, 'Ungrouped mode must produce a single flat group');
  assert.strictEqual(res.sortCreatedFirst, true, 'Creation time sort must order by createdAt');
  assert.strictEqual(res.sortUpdatedFirst, true, 'Last modified sort must order by updatedAt');
  assert.strictEqual(res.sortAlphaFirst, true, 'Alphabetical sort must order by excerpt text');
  assert.strictEqual(res.sortCustomFirst, true, 'Custom sort must respect reorderExcerptInCustomOrder');
  assert.deepStrictEqual(res.fltImages, [res.mkGlobal2Id], 'Image filter must return only image excerpts');
  assert.strictEqual(res.fltTextLen, 3, 'Text filter must return only text excerpts');
  assert.strictEqual(res.fltBioFolderLen, 3, 'Folder filter must include nested subfolder sources');
  assert.strictEqual(res.fltTagLen, 2, 'Tag filter must match excerpt tags');
  assert.deepStrictEqual(res.fltUsed, [res.mkGlobal3Id], 'Used filter must detect excerpts currently placed in the project');
  assert.strictEqual(res.fltUnusedHasGlobal1, true, 'Unused filter must exclude excerpts currently placed in the project');

  // Structural checks across UI modules
  const srSrc = fs.readFileSync('public/js/source-reader.js', 'utf8');
  const intSrc = fs.readFileSync('public/js/interactions.js', 'utf8');
  const slSrc = fs.readFileSync('public/js/source-library.js', 'utf8');
  const cssSrc = fs.readFileSync('public/css/main.css', 'utf8');
  assert.strictEqual(srSrc.includes('isOutsideProjectContext') && srSrc.includes('Excerpt saved to Global Shelf'), true, 'source-reader must route homepage excerpts to Global Shelf');
  assert.strictEqual(intSrc.includes('renderShelfExcerptsView') && intSrc.includes('stash-ex-org-popover') && intSrc.includes('stash-ex-global-picker'), true, 'interactions.js must render refined Shelf Excerpts with Organize popover and Global picker');
  assert.strictEqual(!slSrc.includes("id: 'excerpts'") && !slSrc.includes('data-sl-excerpt-group'), true, 'source-library.js must stay focused on arranging sources without an Excerpts tab');
  assert.strictEqual(cssSrc.includes('.stash-ex-org-popover') && !cssSrc.includes('.sl-ex-proj-pop'), true, 'main.css must style Shelf excerpt organisation controls without unused Source Library excerpt rules');
})();

console.log('Passed: Refined Shelf Excerpts & Homepage Excerpts Organisation.');


