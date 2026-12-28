/* Learning Studio — Non-destructive UX & Component Clarity Layer */
(() => {
  const ENHANCED_LABEL_RULES = [
    // Top bar
    ['#assetToggle', 'Sources'],
    ['[data-sp-toggle]', 'Spec links'],

    // Right sidebar scope toggle
    ['.rf-switch [data-rf-current]', 'This topic'],
    ['.rf-switch [data-rf-all]', 'All sources'],

    // Source library primary actions
    ['.lib8-page-head [data-rf-upload]', 'Upload', { primary: true }],
    ['.lib8-page-head [data-lib8-open="url"]', 'Add link'],
    ['.lib8-page-head [data-lib8-open="folder"]', 'New folder'],
    ['.lib8-page-head [data-lib8-open="existing"]', 'Link file'],
    ['.lib8-page-head [data-lib8-open="text"]', 'Text source'],
    ['.lib8-study-tools [data-rf-upload]', 'Upload'],
    ['.lib8-study-tools [data-lib8-open="url"]', 'Add link'],
    ['.lib8-study-tools [data-lib8-open="folder"]', 'New folder'],
    ['.lib8-study-tools [data-lib8-open="existing"]', 'Link file'],
    ['#v18OpenOrg', 'Organiser'],

    // Study library heading controls
    ['.l10-tools [data-l10-action="gallery"]', 'Gallery'],
    ['.l10-tools [data-l10-action="read"]', 'Read all'],
    ['.l10-tools [data-l10-action="work"]', 'Write report'],

    // Report & writing controls
    ['#printDoc', 'Print / PDF'],
    ['#exportDoc', 'Export HTML'],
    ['[data-w-outline]', 'Outline'],
    ['[data-w-headings]', 'Headings'],
    ['[data-s7-lines]', 'Dividers'],
    ['.w-topicheader [data-p9-action="toggle"]', 'Writing structure'],

    // Canvas header & key tools
    ['.c14-header [data-c14="back"]', 'Back'],
    ['.c14-header [data-c14="sources"]', 'Sources'],
    ['.c12-tools [data-c12="text"]', 'Text'],
    ['.c12-tools [data-study-action="table"]', 'Table'],
    ['.c12-tools [data-study-action="map"]', 'Mind map'],
    ['.c12-tools [data-c14="upload"]', 'Image'],
    ['.c12-tools [data-c14="video"]', 'Video'],

    // Document page toolbar
    ['.study-toolbar .l10-tools [data-study-action="note"]', 'Text'],
    ['.study-toolbar .l10-tools [data-study-action="heading"]', 'Heading'],
    ['.study-toolbar .l10-tools [data-study-action="table"]', 'Table'],
    ['.study-toolbar .l10-tools [data-study-action="map"]', 'Mind map'],
    ['.study-toolbar .l10-tools [data-l10-action="reader"]', 'Open source'],
    ['.study-toolbar .l10-tools [data-l10-action="upload"]', 'Upload'],
    ['.study-toolbar .l10-tools [data-l10-action="url-canvas"]', 'Web link'],
    ['.study-toolbar .l10-tools [data-l10-action="layout"]', 'Free canvas'],

    // PDF reader key actions
    ['.p13-toolbar [data-p13="highlight"]', 'Highlight'],
    ['.p13-toolbar [data-p13="crop"]', 'Capture'],
    ['.p13-toolbar [data-p13="search"]', 'Search'],
    ['.p13-toolbar [data-p13="folders"]', 'Folders'],
  ];

  const userOpenedStructure = new Set();

  document.addEventListener(
    'click',
    (e) => {
      const toggle = e.target.closest('[data-p9-action="toggle"]');
      if (toggle) {
        const topic = toggle.dataset.p9Topic;
        if (topic) userOpenedStructure.add(topic);
      }
    },
    true
  );

  function applyLabel(btn, text, opts = {}) {
    if (!btn) return;
    btn.classList.add('ls-labeled');
    if (opts.primary) btn.classList.add('ls-primary');

    let span = btn.querySelector(':scope > .ls-btn-label');
    if (!span) {
      span = document.createElement('span');
      span.className = 'ls-btn-label';
      btn.appendChild(span);
    }
    if (span.textContent !== text) {
      span.textContent = text;
    }
  }

  function enhanceDynamicControls() {
    for (const [selector, label, opts] of ENHANCED_LABEL_RULES) {
      document.querySelectorAll(selector).forEach((btn) => applyLabel(btn, label, opts));
    }

    // Active state indicators on top-bar toggles
    const assetBtn = document.querySelector('#assetToggle');
    if (assetBtn) {
      assetBtn.classList.toggle('ls-active', document.body.classList.contains('rf-visible'));
    }
    const specBtn = document.querySelector('[data-sp-toggle]');
    if (specBtn) {
      specBtn.classList.toggle(
        'ls-active',
        document.body.classList.contains('sp-open') || document.body.classList.contains('spec-open')
      );
    }

    // Study mode button: make current mode unmistakable
    const isDocPage = Boolean(document.querySelector('#studyBlocks.document-drop'));
    document.querySelectorAll('.l10-tools [data-l10-action="mode"]').forEach((btn) => {
      const isEditing = !document.body.classList.contains('reading-study');
      applyLabel(btn, isDocPage ? (isEditing ? 'Done' : 'Edit') : isEditing ? 'Editing · Done' : 'Edit & organise', {
        primary: false,
      });
      btn.classList.toggle('ls-active', isEditing);
    });

    // Canvas mode button
    document.querySelectorAll('.c14-header [data-c14="mode"]').forEach((btn) => {
      const isEditing = !document.body.classList.contains('reading-study');
      applyLabel(btn, isEditing ? 'Reading view' : 'Edit canvas');
    });

    // Save status: only reveal on genuine error
    const status = document.querySelector('#saveStatus');
    if (status) {
      const msg = (status.textContent || '').toLowerCase();
      status.classList.toggle('ls-save-error', /error|fail|quota|full|unable/.test(msg));
    }

    // Auto-collapse the bulky V9 Writing Structure box on initial topic visit so the writing surface is immediately visible
    document.querySelectorAll('.p9-panel[data-p9-panel]').forEach((panel) => {
      const topicId = panel.dataset.p9Panel;
      if (topicId && !userOpenedStructure.has(topicId) && !panel.dataset.lsAutoCollapsed) {
        panel.dataset.lsAutoCollapsed = '1';
        const closeBtn = panel.querySelector('[data-p9-action="close"]');
        if (closeBtn) closeBtn.click();
      }
    });

    ensureSidebarToggle();
    enhanceDocumentPage();
    enhanceCanvasImages();
    syncSourceDragMode();
    enhanceHomeQuickStart();
    enhanceSettingsBanner();
    window.__lsBlockInteractions?.syncHierarchyDOM?.();
  }

  const SIDEBAR_ICON_SVG = `
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="2" y="2.5" width="12" height="11" rx="2"/>
      <path d="M6 2.5v11"/>
    </svg>
  `;

  function setSidebarCollapsed(collapsed) {
    document.body.classList.toggle('ls-sidebar-collapsed', Boolean(collapsed));
    try {
      localStorage.setItem('ls-sidebar-collapsed', collapsed ? '1' : '0');
    } catch {}
    const tip = collapsed ? 'Show sidebar (⌘\\)' : 'Hide sidebar (⌘\\)';
    document.querySelectorAll('.ls-sidebar-toggle').forEach((btn) => {
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btn.setAttribute('aria-label', collapsed ? 'Show sidebar' : 'Hide sidebar');
      btn.dataset.lsTip = tip;
      btn.removeAttribute('title');
    });
  }

  function ensureSidebarToggle() {
    const collapsed = document.body.classList.contains('ls-sidebar-collapsed');
    const tip = collapsed ? 'Show sidebar (⌘\\)' : 'Hide sidebar (⌘\\)';

    // 1. Top-bar desktop toggle button (always accessible whether collapsed or expanded)
    const topBar = document.querySelector('header.top');
    if (topBar && !document.getElementById('lsSidebarToggle')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'lsSidebarToggle';
      btn.className = 'ls-sidebar-toggle';
      btn.innerHTML = SIDEBAR_ICON_SVG;
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btn.setAttribute('aria-label', collapsed ? 'Show sidebar' : 'Hide sidebar');
      btn.dataset.lsTip = tip;
      btn.addEventListener('click', () => {
        setSidebarCollapsed(!document.body.classList.contains('ls-sidebar-collapsed'));
      });
      const navToggle = topBar.querySelector('#navToggle');
      if (navToggle) navToggle.insertAdjacentElement('afterend', btn);
      else topBar.prepend(btn);
    }

    // 2. Subtle collapse button inside the sidebar brand header
    const brand = document.querySelector('#sidebar .brand');
    if (brand && !brand.querySelector('.ls-sidebar-toggle-brand')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ls-sidebar-toggle ls-sidebar-toggle-brand';
      btn.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M10 4L6 8l4 4"/>
        </svg>
      `;
      btn.setAttribute('aria-label', 'Hide sidebar');
      btn.dataset.lsTip = 'Hide sidebar (⌘\\)';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        setSidebarCollapsed(true);
      });
      brand.appendChild(btn);
    }
  }

  function initSidebarCollapse() {
    try {
      if (localStorage.getItem('ls-sidebar-collapsed') === '1') {
        document.body.classList.add('ls-sidebar-collapsed');
      }
    } catch {}
    ensureSidebarToggle();

    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\' && !e.altKey) {
        e.preventDefault();
        setSidebarCollapsed(!document.body.classList.contains('ls-sidebar-collapsed'));
      }
    });
  }

  function friendlySourceLabel(blockId) {
    const b = typeof blockData === 'function' ? blockData(blockId) : null;
    if (!b) return 'Block';
    if (b.kind === 'source') {
      const s = typeof st === 'function' ? st().sources?.[b.source] : null;
      const map = { image: 'Image', pdf: 'PDF', video: 'Video', web: 'Web link', text: 'Text', excerpt: 'Excerpt' };
      return map[s?.kind] || 'Source';
    }
    const map = { note: 'Text', heading: 'Heading', table: 'Table', map: 'Mind map', excerpt: 'Excerpt', shape: 'Shape' };
    return map[b.kind] || 'Block';
  }

  // Existing flat block order remains authoritative; column identifiers add
  // vertical stacks without copying any block or changing its content.
  // Explicit semantic groups are independent of the existing row/column layout.
  // Leaf sets form a laminar family: disjoint or wholly contained, never crossing.
  function explicitGroups(node) {
    const order=node?.blocks||[], accepted=[];
    for(const g of node?.lsBlockGroups||[]){
      if(!g?.id||!Array.isArray(g.ids)||accepted.some(a=>a.id===g.id))continue;
      const ids=order.filter(id=>g.ids.includes(id));
      if(ids.length<(g.region?1:2)||accepted.some(a=>{
        const overlap=ids.filter(id=>a.ids.includes(id)).length;
        return overlap&&(overlap===ids.length&&overlap===a.ids.length||overlap<ids.length&&overlap<a.ids.length);
      }))continue;
      const item={id:g.id,ids};
      if(g.region)item.region=true;
      if(g.anchorId&&ids.includes(g.anchorId))item.anchorId=g.anchorId;
      if(['horizontal','vertical','free'].includes(g.flow))item.flow=g.flow;
      if(Number.isFinite(g.width))item.width=Math.max(24,Math.min(100,g.width));
      if(Number.isFinite(g.minHeight))item.minHeight=Math.max(40,Math.min(2400,g.minHeight));
      if(g.overflow==='scroll')item.overflow='scroll';
      if(g.positions&&typeof g.positions==='object')item.positions=g.positions;
      accepted.push(item);
    }
    return accepted;
  }
  // The recursive layout is opt-in. Ordinary groups retain the original flat
  // layout until a direction or an explicit multi-block region is requested.
  function groupChildren(group,groups,order){
    const descendants=groups.filter(g=>g.id!==group.id&&g.ids.every(id=>group.ids.includes(id)));
    const direct=descendants.filter(g=>!descendants.some(p=>p.id!==g.id&&p.ids.length>g.ids.length&&g.ids.every(id=>p.ids.includes(id))));
    const covered=new Set(direct.flatMap(g=>g.ids));
    return [...direct.map(g=>({id:g.id,ids:g.ids,group:g})),...group.ids.filter(id=>!covered.has(id)).map(id=>({id,ids:[id]}))]
      .sort((a,b)=>order.indexOf(a.ids[0])-order.indexOf(b.ids[0]));
  }
  function recursiveRoots(node){
    const groups=explicitGroups(node),active=groups.filter(g=>g.region||g.flow||g.width||g.minHeight||g.overflow);
    return groups.filter(g=>active.some(a=>a.ids.every(id=>g.ids.includes(id)))&&!groups.some(p=>p.id!==g.id&&p.ids.length>g.ids.length&&g.ids.every(id=>p.ids.includes(id))));
  }
  function updateGroupProperties(node,id,patch){
    const groups=explicitGroups(node),g=groups.find(g=>g.id===id);
    if(!g)return false;
    if('flow' in patch){if(['horizontal','vertical','free'].includes(patch.flow))g.flow=patch.flow;else delete g.flow;}
    if('width' in patch){if(Number.isFinite(patch.width))g.width=Math.max(24,Math.min(100,patch.width));else delete g.width;}
    if('minHeight' in patch){if(Number.isFinite(patch.minHeight))g.minHeight=Math.max(40,Math.min(2400,patch.minHeight));else delete g.minHeight;}
    if('overflow' in patch){if(patch.overflow==='scroll')g.overflow='scroll';else delete g.overflow;}
    if('positions' in patch)g.positions=patch.positions;
    node.lsBlockGroups=groups;return true;
  }
  function recursiveLayoutPlan(node,lookup){
    const roots=recursiveRoots(node),rootFor=new Map(roots.flatMap(g=>g.ids.map(id=>[id,g]))),seen=new Set(),rows=[];
    let ordinary=[],byAnchor={};
    const flush=()=>{
      if(!ordinary.length)return;
      for(const row of documentGroups({blocks:ordinary},lookup)){
        const recursiveById=Object.fromEntries(row.columns.flatMap(c=>c.ids).filter(id=>byAnchor[id]).map(id=>[id,byAnchor[id]]));
        rows.push(Object.keys(recursiveById).length?{...row,recursiveById}:row);
      }
      ordinary=[];byAnchor={};
    };
    for(const id of node.blocks){
      const root=rootFor.get(id);
      if(!root){ordinary.push(id);continue;}
      if(seen.has(root.id))continue;
      seen.add(root.id);
      // A container in a normal column is one layout item, represented by
      // its anchor rather than by each of its content leaves.
      if(root.anchorId&&lookup(root.anchorId)?.lsRow){
        ordinary.push(root.anchorId);byAnchor[root.anchorId]=root;
      }else{flush();rows.push({recursive:root});}
    }
    flush();return rows;
  }
  function groupLayoutLanes(children,lookup){
    const lanes=[];
    for(const child of children){
      const first=lookup(child.ids[0]),row=first?.lsRow||first?.lsTextGroup||child.id;
      const sameRow=child.ids.every(id=>{const b=lookup(id);return (b?.lsRow||b?.lsTextGroup||child.id)===row;});
      const key=sameRow?row:child.id,col=first?.lsColumn||first?.lsTextGroup||child.id;
      let lane=lanes.at(-1);
      if(!lane||lane.key!==key){lane={key,columns:[]};lanes.push(lane);}
      let column=lane.columns.find(c=>c.key===col);
      if(!column){column={key:col,weight:Math.max(.01,Number(first?.lsColWeight)||1),children:[]};lane.columns.push(column);}
      column.children.push(child);
    }
    return lanes;
  }
  // A container has a private, empty anchor record so it remains an object
  // even after its last content child is moved out. The anchor is not prose.
  function createEmptyContainer(node,anchorId,makeId){
    return addExplicitGroup(node,[anchorId],makeId,{region:true,anchorId,flow:'vertical',minHeight:150});
  }
  function writingContainerForBlock(node,id,lookup=blockData,groups=explicitGroups(node)){
    const b=lookup(id);
    if(!b||b.kind!=='note'||b.lsContainerAnchor||b.lsImagePlaceholder||b.lsVideoPlaceholder)return null;
    return groups.find(g=>g.region&&g.anchorId&&g.ids.length===2&&g.ids.includes(id)&&groupChildren(g,groups,node.blocks).some(c=>c.id===id&&!c.group))||null;
  }
  function moveIntoBlock(node,moving,target,lookup,makeId){
    const groups=explicitGroups(node),picked=new Set(moving);
    if(!node.blocks.includes(target)||picked.has(target)||lookup(target)?.lsContainerAnchor)return false;
    const writingContainer=writingContainerForBlock(node,target,lookup,groups);
    if(writingContainer&&!picked.has(writingContainer.anchorId))return moveInsideRecursiveGroup(node,moving,{mode:'region-into',targetId:target,groupId:writingContainer.id},lookup,makeId);
    const targetGroups=groups.filter(g=>g.ids.includes(target));
    const order=node.blocks.filter(id=>!picked.has(id));
    const movingOrder=node.blocks.filter(id=>picked.has(id));
    order.splice(order.indexOf(target)+1,0,...movingOrder);
    node.blocks=order;
    node.lsBlockGroups=groups.map(g=>{
      if(g.ids.every(id=>picked.has(id)))return g;
      const ids=g.ids.filter(id=>!picked.has(id));
      if(targetGroups.some(p=>p.id===g.id))ids.push(...movingOrder);
      return {...g,ids};
    });
    const ids=[target,...movingOrder],existing=node.lsBlockGroups.find(g=>sameMembers(g.ids,ids));
    if(existing){existing.region=true;existing.flow=existing.flow||'vertical';}
    else node.lsBlockGroups.push({id:makeId(),ids,region:true,flow:'vertical'});
    for(const id of movingOrder){
      const b=lookup(id);if(!b)continue;
      delete b.lsRow;delete b.lsColumn;delete b.lsColWeight;
    }
    node.lsBlockGroups=explicitGroups(node);
    return true;
  }
  function moveInsideRecursiveGroup(node,moving,placement,lookup,makeId){
    const groups=explicitGroups(node),picked=new Set(moving),target=placement.targetId;
    const parent=groups.find(g=>g.id===placement.groupId);
    if(placement.mode==='region-free'){
      if(!parent||parent.flow!=='free'||!placement.position)return false;
      const child=groupChildren(parent,groups,node.blocks).find(c=>sameMembers(c.ids,moving));
      if(!child)return false;
      return updateGroupProperties(node,parent.id,{positions:{...parent.positions,[child.id]:placement.position}});
    }
    if(placement.mode==='region-outside-before'||placement.mode==='region-outside-after'){
      if(!parent)return false;
      const remaining=parent.ids.filter(id=>!picked.has(id));if(!remaining.length)return false;
      const order=node.blocks.filter(id=>!picked.has(id));
      const indices=remaining.map(id=>order.indexOf(id)).filter(i=>i>=0);
      if(!indices.length)return false;
      const at=placement.mode.endsWith('before')?Math.min(...indices):Math.max(...indices)+1;
      const movingOrder=node.blocks.filter(id=>picked.has(id));
      order.splice(at,0,...movingOrder);node.blocks=order;
      node.lsBlockGroups=groups.map(g=>g.ids.every(id=>picked.has(id))?g:{...g,ids:g.ids.filter(id=>!picked.has(id))});
      const movingGroup=lookup(movingOrder[0])?.lsTextGroup;
      const wholeTextGroup=Boolean(movingGroup&&movingOrder.every(id=>lookup(id)?.lsTextGroup===movingGroup)&&node.blocks.filter(id=>lookup(id)?.lsTextGroup===movingGroup).every(id=>picked.has(id)));
      for(const id of movingOrder){const b=lookup(id);if(b){delete b.lsRow;delete b.lsColumn;delete b.lsColWeight;delete b.lsWidth;if(!wholeTextGroup)delete b.lsTextGroup;}}
      node.lsBlockGroups=explicitGroups(node);return true;
    }
    if(!target||picked.has(target)||!node.blocks.includes(target))return false;
    if(!parent||!parent.ids.includes(target)||parent.ids.every(id=>picked.has(id)))return false;
    if(placement.mode==='region-into'){
      const remaining=parent.ids.filter(id=>!picked.has(id));
      const order=node.blocks.filter(id=>!picked.has(id)),movingOrder=node.blocks.filter(id=>picked.has(id));
      const indices=remaining.map(id=>order.indexOf(id)).filter(i=>i>=0);
      if(!indices.length)return false;
      order.splice(Math.max(...indices)+1,0,...movingOrder);
      const ancestors=new Set(groups.filter(g=>parent.ids.every(id=>g.ids.includes(id))).map(g=>g.id));
      node.blocks=order;
      node.lsBlockGroups=groups.map(g=>{
        if(g.ids.every(id=>picked.has(id)))return g;
        const ids=g.ids.filter(id=>!picked.has(id));
        if(ancestors.has(g.id))ids.push(...movingOrder);
        return {...g,ids};
      });
      const movingGroup=lookup(movingOrder[0])?.lsTextGroup;
      const wholeTextGroup=Boolean(movingGroup&&movingOrder.every(id=>lookup(id)?.lsTextGroup===movingGroup)&&node.blocks.filter(id=>lookup(id)?.lsTextGroup===movingGroup).every(id=>picked.has(id)));
      for(const id of movingOrder){const b=lookup(id);if(b){delete b.lsRow;delete b.lsColumn;delete b.lsColWeight;if(!wholeTextGroup)delete b.lsTextGroup;}}
      node.lsBlockGroups=explicitGroups(node);
      return true;
    }
    const children=groupChildren(parent,groups,node.blocks),child=children.find(c=>c.ids.includes(target));
    if(!child||child.ids.some(id=>picked.has(id)))return false;
    const axis=placement.mode==='region-left'||placement.mode==='region-right'?'horizontal':'vertical';
    const before=placement.mode==='region-left'||placement.mode==='region-before';
    const movingOrder=node.blocks.filter(id=>picked.has(id)),childOrder=child.ids.filter(id=>!picked.has(id));
    const order=node.blocks.filter(id=>!picked.has(id));
    const childIndices=childOrder.map(id=>order.indexOf(id)).filter(i=>i>=0);
    if(!childIndices.length)return false;
    const at=before?Math.min(...childIndices):Math.max(...childIndices)+1;
    order.splice(at,0,...movingOrder);
    const ancestors=new Set(groups.filter(g=>parent.ids.every(id=>g.ids.includes(id))).map(g=>g.id));
    node.blocks=order;
    node.lsBlockGroups=groups.map(g=>{
      if(g.ids.every(id=>picked.has(id)))return g;
      const ids=g.ids.filter(id=>!picked.has(id));
      if(ancestors.has(g.id))ids.push(...movingOrder);
      return {...g,ids};
    });
    if(parent.flow==='free'){
      const current=node.lsBlockGroups.find(g=>g.id===parent.id);
      const direct=groupChildren(current,explicitGroups(node),node.blocks);
      const key=direct.find(c=>movingOrder.every(id=>c.ids.includes(id)))?.id||movingOrder[0];
      if(placement.position)current.positions={...current.positions,[key]:placement.position};
    }else if((parent.flow==='horizontal'||parent.flow==='vertical'||(parent.flow==='preserve'&&axis==='horizontal'))&&parent.flow!==axis&&children.filter(c=>c.id!==parent.anchorId).length>0){
      const ids=[...childOrder,...movingOrder];
      const current=node.lsBlockGroups.find(g=>g.id===parent.id);
      if(ids.length===current.ids.length-(current.anchorId?1:0))current.flow=axis;
      else if(!node.lsBlockGroups.some(g=>sameMembers(g.ids,ids)))node.lsBlockGroups.push({id:makeId(),ids,flow:axis});
    }else{
      const current=node.lsBlockGroups.find(g=>g.id===parent.id);
      if(!current.flow)current.flow=axis;
    }
    // Recursive layout owns these leaves now. Legacy row IDs cannot reorder
    // them behind the recursive renderer's back.
    for(const id of [...parent.ids,...movingOrder]){
      if(id===parent.anchorId)continue;
      const b=lookup(id);if(!b)continue;
      delete b.lsRow;delete b.lsColumn;delete b.lsColWeight;
      if(axis==='horizontal'&&(childOrder.includes(id)||movingOrder.includes(id))){
        delete b.lsWidth;delete b.lsInnerWidth;
      }
      if(b.lsTextGroup&&movingOrder.includes(id)&&!movingOrder.every(mid=>lookup(mid)?.lsTextGroup===b.lsTextGroup))delete b.lsTextGroup;
    }
    if(axis==='horizontal'){
      // Reform participating direct sibling containers to fill their new horizontal tracks cleanly.
      for(const g of node.lsBlockGroups){
        if(sameMembers(g.ids,childOrder)||sameMembers(g.ids,movingOrder)){
          delete g.width;
        }
      }
    }
    node.lsBlockGroups=explicitGroups(node);
    return true;
  }
  function sameMembers(a,b){return a.length===b.length&&a.every(id=>b.includes(id));}
  function addExplicitGroup(node,ids,makeId,options={}){
    const selected=(node.blocks||[]).filter(id=>ids.includes(id)), groups=explicitGroups(node);
    if(selected.length<(options.region?1:2))return null;
    if(groups.some(g=>{
      const n=g.ids.filter(id=>selected.includes(id)).length;
      return sameMembers(g.ids,selected)||(n>0&&n<g.ids.length&&n<selected.length);
    }))return null;
    const group={id:makeId(),ids:selected,...options};
    node.lsBlockGroups=[...groups,group];return group;
  }
  function removeExplicitGroup(node,id){
    const groups=explicitGroups(node);
    if(!groups.some(g=>g.id===id))return false;
    node.lsBlockGroups=groups.filter(g=>g.id!==id);return true;
  }
  function extendExplicitGroups(node,after,id,makeId){
    const next=explicitGroups(node).map(g=>g.ids.includes(after)?{...g,ids:[...g.ids,id]}:g);
    if(makeId){
      const enclosing=next.filter(g=>g.ids.includes(after)&&g.ids.includes(id)).sort((a,b)=>a.ids.length-b.ids.length);
      const inner=enclosing[0];
      if(inner&&inner.flow==='horizontal'&&inner.anchorId!==after&&groupChildren(inner,next,node.blocks).filter(c=>c.id!==inner.anchorId).length>2){
        const pair=[after,id];
        if(!next.some(g=>sameMembers(g.ids,pair)))next.push({id:makeId(),ids:pair,flow:'vertical'});
      }
    }
    node.lsBlockGroups=next;
  }
  function reconcileExplicitMove(node,moving,targetId,mode,previous){
    const selected=new Set(moving), into=mode==='stack-before'||mode==='stack-after';
    node.lsBlockGroups=previous.map(g=>{
      if(g.ids.every(id=>selected.has(id)))return g;
      const ids=g.ids.filter(id=>!selected.has(id));
      if(into&&g.ids.includes(targetId))ids.push(...moving);
      return {...g,ids};
    });
    node.lsBlockGroups=explicitGroups(node);
  }
  // Preserve internal rows, columns and weights for a compound pickup.
  function moveCompoundRows(node,moving,placement,lookup,makeId){
    const groups=documentGroups(node,lookup), selected=new Set(moving);
    const target=groups.find(g=>g.columns.some(c=>c.ids.includes(placement.targetId)));
    if(!target||!['above','below'].includes(placement.mode))return false;
    const fragments=[],remaining=[];
    for(const g of groups){
      const part=want=>g.columns.map(c=>({...c,ids:c.ids.filter(id=>selected.has(id)===want)})).filter(c=>c.ids.length);
      const yes=part(true),no=part(false);
      if(yes.length)fragments.push({row:no.length?makeId():g.row,columns:yes});
      if(no.length)remaining.push({original:g,row:g.row,columns:no});
    }
    const at=remaining.findIndex(g=>g.original===target);
    if(at<0)return false;
    remaining.splice(at+(placement.mode==='below'?1:0),0,...fragments);
    writeDocumentGroups(node,remaining,lookup);
    return true;
  }
  function compoundCanPlace(node,ids,placement,lookup){
    if(!placement)return false;
    if(placement.mode==='into-block'||placement.mode?.startsWith('region-'))return true;
    if(['above','below'].includes(placement.mode))return true;
    if(explicitGroups(node).some(g=>g.anchorId&&sameMembers(g.ids,ids)))return true;
    const picked=new Set(ids);
    const parts=documentGroups(node,lookup).map(g=>g.columns.filter(c=>c.ids.some(id=>picked.has(id)))).filter(c=>c.length);
    return parts.length===1&&parts[0].length===1;
  }

  function documentGroups(node, lookup = blockData) {
    const groups = [];
    for (const id of node.blocks || []) {
      const b = lookup(id);
      if (!b) continue;
      const row = b.lsRow || b.lsTextGroup || null;
      let group = groups.at(-1);
      if (!row || group?.row !== row) {
        group = { row, columns: [] };
        groups.push(group);
      }
      const key = b.lsColumn || b.lsTextGroup || id;
      let column = group.columns.find(c => c.key === key);
      if (!column) {
        column = { key, weight: Math.max(.01, Number(b.lsColWeight) || 1), ids: [] };
        group.columns.push(column);
      }
      column.ids.push(id);
    }
    return groups;
  }

  function writeDocumentGroups(node, groups, lookup = blockData) {
    const order = [];
    for (const group of groups) {
      const columns = group.columns.filter(c => c.ids.length);
      for (const column of columns) {
        const textGroup=column.ids.length>0&&column.ids.every(id=>lookup(id)?.lsTextGroup&&lookup(id).lsTextGroup===lookup(column.ids[0]).lsTextGroup);
        const groupWidth=lookup(column.ids[0])?.lsWidth;
        for (const id of column.ids) {
          const b = lookup(id);
          order.push(id);
          if (columns.length > 1) {
            b.lsRow = group.row;
            b.lsColumn = column.key;
            b.lsColWeight = column.weight;
            delete b.lsWidth;
          } else {
            delete b.lsRow;
            delete b.lsColumn;
            delete b.lsColWeight;
            if(textGroup){if(groupWidth)b.lsWidth=groupWidth;else delete b.lsWidth;}
          }
        }
      }
    }
    if (order.length === node.blocks.length && order.some((id,i) => id !== node.blocks[i])) node.blocks = order;
    else if (order.length !== node.blocks.length) node.blocks = order;
  }

  function normalizeRowGroups(node) {
    if (!node || !Array.isArray(node.blocks) || typeof blockData !== 'function') return;
    // Don't discard references whose data is not currently loaded.
    if (node.blocks.some(id => !blockData(id))) return;
    if(!recursiveRoots(node).length)writeDocumentGroups(node, documentGroups(node));
    node.lsBlockGroups=explicitGroups(node);
  }

  function moveDocumentBlocks(node, dragIds, placement, lookup = blockData, makeId = () => 'row_' + Math.random().toString(36).slice(2,10)) {
    const moving = [...new Set(dragIds)].filter(id => node.blocks.includes(id) && lookup(id));
    if (!moving.length || !placement?.targetId || (moving.includes(placement.targetId)&&placement.mode!=='region-free') || !lookup(placement.targetId)) return false;
    if (node.blocks.some(id => !lookup(id))) return false;
    if(placement.mode==='into-block')return moveIntoBlock(node,moving,placement.targetId,lookup,makeId);
    if(placement.mode?.startsWith('region-'))return moveInsideRecursiveGroup(node,moving,placement,lookup,makeId);
    const explicit=explicitGroups(node);
    const compound=explicit.some(g=>sameMembers(g.ids,moving));
    if(compound){
      if(!compoundCanPlace(node,moving,placement,lookup))return false;
      if(['above','below'].includes(placement.mode)){
        const moved=moveCompoundRows(node,moving,placement,lookup,makeId);
        if(moved)reconcileExplicitMove(node,moving,placement.targetId,placement.mode,explicit);
        return moved;
      }
    }
    // A root container occupies a column as one object. Its representative
    // anchor participates in the legacy row while descendants remain recursive.
    if(['left','right'].includes(placement.mode)){
      const targetRoot=recursiveRoots(node).find(g=>g.anchorId===placement.targetId);
      if(targetRoot){
        const anchor=lookup(targetRoot.anchorId);
        if(!anchor.lsRow){
          const row=makeId(),key=makeId();
          for(const id of targetRoot.ids){const b=lookup(id);b.lsRow=row;b.lsColumn=key;b.lsColWeight=1;}
        }
      }
    }
    const groups = documentGroups(node, lookup);
    const group = groups.find(g => g.columns.some(c => c.ids.includes(placement.targetId)));
    if (!group) return false;
    const column = group.columns.find(c => c.ids.includes(placement.targetId));
    const movingSet = new Set(moving);
    const movingGroup=lookup(moving[0])?.lsTextGroup;
    const wholeGroup=Boolean(movingGroup&&moving.every(id=>lookup(id)?.lsTextGroup===movingGroup)&&node.blocks.filter(id=>lookup(id)?.lsTextGroup===movingGroup).every(id=>movingSet.has(id)));
    if(!wholeGroup)for(const id of moving)delete lookup(id).lsTextGroup;
    for (const g of groups) for (const c of g.columns) c.ids = c.ids.filter(id => !movingSet.has(id));
    if (placement.mode === 'left' || placement.mode === 'right') {
      if (!group.row) group.row = makeId();
      const index = group.columns.indexOf(column) + (placement.mode === 'right' ? 1 : 0);
      const keepNarrowWidth = (group.columns.length === 1 || placement.splitColumn) && placement.mode === 'right' && Number.isFinite(placement.existingWeight) && Number.isFinite(placement.newWeight) && placement.existingWeight > 0 && placement.newWeight > 0;
      const totalSpace = placement.existingWeight + placement.newWeight;
      // If the existing item takes > 68% of the available space, reform it to give the incoming item usable width.
      const clampedExisting = keepNarrowWidth && placement.existingWeight / totalSpace > 0.68 ? totalSpace * 0.65 : placement.existingWeight;
      const clampedNew = keepNarrowWidth ? totalSpace - clampedExisting : placement.newWeight;
      const weightBudget = placement.splitColumn ? column.weight : 2;
      const weightScale = keepNarrowWidth ? weightBudget / totalSpace : 1;
      if (keepNarrowWidth) column.weight = clampedExisting * weightScale;
      group.columns.splice(index, 0, { key: makeId(), weight: keepNarrowWidth ? clampedNew * weightScale : 1, ids: moving });
      // Clear stale inner widths so items actively placed side-by-side reform cleanly into their tracks.
      for (const c of group.columns) {
        for (const id of c.ids) delete lookup(id)?.lsInnerWidth;
      }
    } else if (placement.mode === 'stack-before' || placement.mode === 'stack-after') {
      const index = column.ids.indexOf(placement.targetId) + (placement.mode === 'stack-after' ? 1 : 0);
      const targetGroup=lookup(placement.targetId)?.lsTextGroup;
      if(targetGroup&&!wholeGroup&&!moving.some(id=>lookup(id)?.lsContainerAnchor)&&moving.every(id=>['note','heading'].includes(lookup(id)?.kind)))for(const id of moving)lookup(id).lsTextGroup=targetGroup;
      column.ids.splice(index, 0, ...moving);
    } else {
      const index = groups.indexOf(group) + (placement.mode === 'below' ? 1 : 0);
      if(wholeGroup)groups.splice(index,0,{row:movingGroup,columns:[{key:movingGroup,weight:1,ids:moving}]});
      else groups.splice(index, 0, ...moving.map(id => ({row: null, columns: [{key:id,weight:1,ids:[id]}]})));
    }
    writeDocumentGroups(node, groups, lookup);
    reconcileExplicitMove(node,moving,placement.targetId,placement.mode,explicit);
    if(['left','right'].includes(placement.mode)){
      const rowBlockIds=new Set(group.columns.flatMap(c=>c.ids));
      const roots=recursiveRoots(node);
      for(const g of roots)if(g.anchorId&&(rowBlockIds.has(g.anchorId)||g.anchorId===placement.targetId||moving.includes(g.anchorId)))updateGroupProperties(node,g.id,{width:100});
    }
    return true;
  }

  // Plan on isolated layout records: previews must never mutate saved blocks,
  // group membership, or the mounted editors/players.
  function projectDocumentMove(node,ids,placement,lookup=blockData){
    if(!node||!Array.isArray(node.blocks)||!placement)return null;
    const records=new Map(node.blocks.map(id=>[id,lookup(id)]));
    if([...records.values()].some(b=>!b))return null;
    for(const [id,b] of records)records.set(id,{...b});
    const groups=explicitGroups(node);
    const draft={...node,blocks:node.blocks.slice(),lsBlockGroups:groups.map(g=>({...g,ids:g.ids.slice(),positions:g.positions?{...g.positions}:undefined}))};
    const used=new Set([...node.blocks,...groups.map(g=>g.id),...Array.from(records.values()).flatMap(b=>[b.lsRow,b.lsColumn,b.lsTextGroup])]);
    let serial=0;
    const makeId=()=>{let id;do{id='__ls_preview_'+ ++serial;}while(used.has(id));used.add(id);return id;};
    const get=id=>records.get(id);
    if(!moveDocumentBlocks(draft,ids,placement,get,makeId))return null;
    if(!recursiveRoots(draft).length)writeDocumentGroups(draft,documentGroups(draft,get),get);
    return {node:draft,lookup:get};
  }

  function textGroupRuns(ids,lookup=blockData){
    const runs=[];
    for(const id of ids){
      const b=lookup(id),key=['note','heading'].includes(b?.kind)?b.lsTextGroup:null;
      const last=runs.at(-1);
      if(key&&last?.key===key)last.ids.push(id);
      else runs.push({key,ids:[id]});
    }
    return runs;
  }
  function ensureTextGroupControls(column,ids,lookup=blockData){
    const members=new Map();
    for(const run of textGroupRuns(ids,lookup)){
      if(!run.key||run.ids.length<2)continue;
      run.ids.forEach((id,index)=>members.set(id,{run,index}));
    }
    for(const cell of column.querySelectorAll(':scope > .ls-doc-cell')){
      const membership=members.get(cell.dataset.lsCellBlock);
      const block=cell.querySelector(':scope > .study-block');
      if(!block)continue;
      cell.classList.toggle('ls-group-member',Boolean(membership));
      cell.classList.toggle('ls-group-first',membership?.index===0);
      cell.classList.toggle('ls-group-last',Boolean(membership&&membership.index===membership.run.ids.length-1));
      if(membership){cell.dataset.lsGroupKey=membership.run.key;}
      else delete cell.dataset.lsGroupKey;
      block.querySelector(':scope > .ls-text-group-grip')?.remove();
    }
  }
  // Intentional blank boxes share the image-placeholder presentation; transient
  // click-to-write drafts remain ordinary caret-only paragraphs.
  function textPlaceholderKind(b,editor){
    if(!b||b.lsBlankDraft||b.lsImagePlaceholder||b.lsVideoPlaceholder||b.lsContainerAnchor||!['note','heading'].includes(b.kind)||!(b.lsTextBox||Number(b.lsTextHeight)>0))return null;
    if(editor.textContent.replace(/[\u200b\ufeff]/g,'').trim()||editor.querySelector('img,video,iframe,svg,table,hr'))return null;
    return b.kind==='heading'?'heading':'text';
  }
  function refreshTextPlaceholder(blockEl,b=blockData(blockEl?.dataset.studyBlock)){
    const editor=blockEl?.querySelector(':scope > [data-study-edit]');
    if(!editor)return;
    const kind=textPlaceholderKind(b,editor);
    blockEl.classList.toggle('ls-empty-text-placeholder',Boolean(kind));
    let button=blockEl.querySelector(':scope > .ls-text-placeholder-face');
    if(!kind){button?.remove();return;}
    if(!button){
      button=document.createElement('button');button.type='button';button.className='ls-text-placeholder-face';
      button.addEventListener('click',e=>{
        // Pointer pickup owns drag vs click; native keyboard activation reaches
        // the same editor without inserting or replacing a block.
        e.preventDefault();e.stopPropagation();
        if(e.detail===0)window.__lsBlockInteractions?.activateTextPlaceholder?.(blockEl.dataset.studyBlock);
      });
      blockEl.append(button);
    }
    if(button.dataset.kind!==kind){
      button.dataset.kind=kind;
      button.setAttribute('aria-label',kind==='heading'?'Write heading':'Write text');
      const glyph=kind==='heading'
        ? '<path d="M7 5h4M13 5h4M9 5v14m6-14v14M9 12h6M7 19h4m2 0h4"/>'
        : '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M8 8V6h8v2M12 6v12m-2 0h4"/><path d="M2.5 2.5h3v3h-3zm16 0h3v3h-3zm-16 16h3v3h-3zm16 0h3v3h-3z" fill="white"/>';
      button.innerHTML='<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyph+'</svg><span>'+(kind==='heading'?'Heading':'Text')+'</span>';
    }
  }
  function ensureBlockRail(blockEl, blockId) {
    blockEl.querySelector(':scope > .ls-block-rail')?.remove();
    const b=blockData(blockId);
    const reserved=Number(b?.lsBlockMinHeight)||0;
    const reservedStyle=reserved?reserved+'px':'';
    if(blockEl.style.getPropertyValue('--ls-block-min-height')!==reservedStyle)blockEl.style.setProperty('--ls-block-min-height',reservedStyle);
    if(b?.lsContainerAnchor){
      blockEl.classList.add('ls-container-anchor');
      const ed=blockEl.querySelector(':scope > [data-study-edit]');if(ed&&ed.getAttribute('contenteditable')!=='false')ed.setAttribute('contenteditable','false');
      blockEl.querySelectorAll(':scope > .ls-text-grip,:scope > .ls-block-del,:scope > .study-block-head,:scope > .ls-text-height,:scope > .ls-text-overflow').forEach(el=>el.remove());
      return;
    }
    const isText = ['note','heading'].includes(b?.kind);
    blockEl.querySelector(':scope > .ls-text-grip')?.remove();
    blockEl.classList.toggle('ls-blank-draft',Boolean(b?.lsBlankDraft));
    if(isText){
      blockEl.querySelector(':scope > .ls-text-group-toggle')?.remove();
      const ed=blockEl.querySelector(':scope > [data-study-edit]');
      const height=Number(b.lsTextHeight)|| (b.lsTextBox?80:0);
      blockEl.classList.toggle('ls-text-box',Boolean(b.lsTextBox||height));
      if(ed){
        const videoPlaceholder=Boolean(b.lsVideoPlaceholder);
        blockEl.classList.toggle('ls-video-placeholder',videoPlaceholder);
        let form=blockEl.querySelector(':scope > .ls-video-placeholder-form');
        if(videoPlaceholder&&!form){
          form=document.createElement('form');form.className='ls-video-placeholder-form';
          form.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></svg><span>Video</span><div class="ls-video-placeholder-fields"><input type="url" required placeholder="Paste YouTube link" aria-label="YouTube video URL"><button type="submit">Embed</button></div><small role="status"></small>';
          form.addEventListener('submit',e=>{
            e.preventDefault();e.stopPropagation();
            const input=form.querySelector('input');
            if(!window.__lsBlockInteractions?.fillVideoPlaceholder?.(blockId,input.value)){form.querySelector('small').textContent='Enter a valid YouTube video URL.';input.focus();}
          });
          blockEl.append(form);
        }else if(!videoPlaceholder)form?.remove();
        const placeholder=Boolean(b.lsImagePlaceholder);
        blockEl.classList.toggle('ls-image-placeholder',placeholder);
        let upload=blockEl.querySelector(':scope > .ls-image-placeholder-upload');
        if(placeholder&&!upload){
          upload=document.createElement('button');upload.type='button';upload.className='ls-image-placeholder-upload';
          upload.setAttribute('aria-label','Fill image placeholder');
          upload.innerHTML='<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 17 5-5 4 4 4-6 5 6"/></svg><span>Image</span><small>Click to upload</small>';
          upload.addEventListener('click',()=>{
            const input=document.createElement('input');input.type='file';input.accept='image/*';
            input.addEventListener('change',()=>{
              const file=input.files?.[0];if(!file||!['image/png','image/jpeg','image/webp','image/gif','image/bmp','image/avif'].includes(file.type)){if(typeof toast==='function')toast('Choose a PNG, JPEG, WebP, GIF, BMP or AVIF image');return;}
              const reader=new FileReader();
              reader.onload=()=>{
                const record=blockData(blockId);if(!record?.lsImagePlaceholder||typeof reader.result!=='string')return;
                const img=document.createElement('img');img.src=reader.result;img.alt=file.name;
                record.html=img.outerHTML;delete record.lsImagePlaceholder;record.lsTextMode='rich';
                if(typeof schedule==='function')schedule();if(typeof renderStudy==='function')renderStudy();
              };reader.readAsDataURL(file);
            });input.click();
          });blockEl.append(upload);
        }else if(!placeholder)upload?.remove();
        if(placeholder||videoPlaceholder){ed.dataset.lsPlaceholderEditor='true';if(ed.getAttribute('contenteditable')!=='false')ed.setAttribute('contenteditable','false');}
        else if(ed.dataset.lsPlaceholderEditor){delete ed.dataset.lsPlaceholderEditor;if(!document.body.classList.contains('reading-study'))ed.setAttribute('contenteditable','true');}
        const desiredHeight=height?height+'px':'1.45em';if(ed.style.getPropertyValue('--ls-text-height')!==desiredHeight)ed.style.setProperty('--ls-text-height',desiredHeight);
        ed.classList.toggle('ls-text-scroll',b.lsTextOverflow==='scroll'&&height>0);
      }
      refreshTextPlaceholder(blockEl,b);
      let size=blockEl.querySelector(':scope > .ls-text-height');
      let overflow=blockEl.querySelector(':scope > .ls-text-overflow');
      if(b.lsTextBox||height){
        if(!size){size=document.createElement('button');size.type='button';size.className='ls-text-height';size.setAttribute('aria-label','Resize text box height');size.title='Resize text box height';blockEl.append(size)}
        if(!overflow){overflow=document.createElement('button');overflow.type='button';overflow.className='ls-text-overflow';overflow.dataset.lsTextOverflowAction=blockId;blockEl.append(overflow)}
        const scroll=b.lsTextOverflow==='scroll';
        const label=scroll?'Fixed height · click to grow with text':'Grow with text · click for scrolling';
        overflow.setAttribute('aria-label',label);overflow.title=label;
        const glyph=scroll?'<path d="M5 3v10m-2-2 2 2 2-2M11 3v10m-2-8 2-2 2 2"/>':'<path d="M3 6V3h3m4 0h3v3m0 4v3h-3m-4 0H3v-3M6 10l4-4"/>';
        const icon='<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">'+glyph+'</svg>';
        if(overflow.dataset.lsMode!==b.lsTextOverflow){overflow.innerHTML=icon;overflow.dataset.lsMode=b.lsTextOverflow||'grow'}else if(!overflow.firstChild)overflow.innerHTML=icon;
      }else{size?.remove();overflow?.remove();}
      blockEl.dataset.lsTextGroup=b.lsTextGroup||'';
      blockEl.style.setProperty('--ls-text-indent',String(Math.max(0,Math.min(12,Number(b.lsIndent)||0))));
    }else {blockEl.querySelectorAll(':scope > .ls-text-group-toggle,:scope > .ls-text-height,:scope > .ls-text-overflow').forEach(n=>n.remove());delete blockEl.dataset.lsTextGroup;blockEl.classList.remove('ls-text-box');}
    // Remove baseline block-info hover header completely so it never displaces content or duplicates ×
    blockEl.querySelector(':scope > .study-block-head')?.remove();
    let del = blockEl.querySelector(':scope > .ls-block-del');
    if (del && del.dataset.blockRemove === blockId) return;
    del?.remove();
    del = document.createElement('button');
    del.type = 'button';
    del.className = 'ls-block-del';
    del.dataset.blockRemove = blockId;
    del.title = 'Delete block';
    del.setAttribute('aria-label', 'Delete block');
    del.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <path d="M4 4l8 8M12 4l-8 8"/>
      </svg>
    `;
    blockEl.appendChild(del);
    blockEl.querySelectorAll('[data-excerpt-drag]').forEach((el) => {
      el.setAttribute('draggable', 'false');
    });
  }

  function refreshRegionEmptyMarkers(container,node){
    if(!container)return;
    const groups=explicitGroups(node);
    for(const el of container.querySelectorAll('[data-ls-recursive-group]')){
      const g=groups.find(g=>g.id===el.dataset.lsRecursiveGroup);
      const empty=g?.anchorId?g.ids.length===1:Boolean(g?.region&&g.ids.every(id=>{
        const b=blockData(id);
        const editor=container.querySelector('[data-study-edit="'+CSS.escape(id)+'"]');
        return b?.kind==='note'&&!b.lsImagePlaceholder&&!(editor?.textContent||'').trim()&&!editor?.querySelector('img,video,iframe,table');
      }));
      const value=String(empty);if(el.dataset.lsRegionEmpty!==value)el.dataset.lsRegionEmpty=value;
    }
  }
  function layoutDocumentRows(docContainer, projection = null) {
    if (!docContainer || (!projection && (typeof ensureStudy !== 'function' || typeof studyId === 'undefined' || !studyId))) return;
    const lookup=projection?.lookup || blockData;
    // Keep the actual resize targets and live track sizes in place until
    // the gesture finishes. A mutation observer also calls this routine.
    if (!projection && (document.body.classList.contains('ls-spatial-dragging') ||
        document.body.classList.contains('ls-resizing-col'))) return;

    const node = projection?.node || ensureStudy(studyId);
    if (!node || !Array.isArray(node.blocks)) return;
    const abandoned=projection?[]:window.__lsBlockInteractions?.recoverBlankDrafts?.(node)||[];
    for(const id of abandoned){
      const el=docContainer.querySelector('.study-block[data-study-block="'+CSS.escape(id)+'"]');
      if(el){const cell=el.closest('.ls-doc-cell');if(cell)cell.remove();else el.remove();}
    }
    if(!projection)normalizeRowGroups(node);

    const isReading = !projection && document.body.classList.contains('reading-study');
    const blockEls = new Map();
    docContainer.querySelectorAll('.study-block[data-study-block]').forEach((el) => {
      blockEls.set(el.dataset.studyBlock, el);
    });
    if (!blockEls.size) {docContainer.querySelectorAll(':scope > .ls-doc-row').forEach(row=>row.remove());return;}

    const orderedIds = node.blocks.filter((id) => blockEls.has(id));
    const sig =
      (projection?'preview':studyId) +
      '|' +
      (isReading ? 'R' : 'E') +
      '|' +
      orderedIds
        .map((id) => {
          const b = lookup(id);
          return `${id}:${b?.lsRow || ''}:${b?.lsColumn || ''}:${b?.lsColWeight || 1}:${b?.lsWidth || 100}:${b?.lsInnerWidth||100}:${b?.lsTextGroup||''}`;
        })
        .join(',')+'|'+JSON.stringify(explicitGroups(node));

    // Fast path: DOM already matches current row layout
    if (docContainer.dataset.lsLayoutSig === sig && docContainer.querySelector(':scope > .ls-doc-row')) {
      if (!isReading&&!projection) {
        orderedIds.forEach((id) => ensureBlockRail(blockEls.get(id), id));
        for(const col of docContainer.querySelectorAll('.ls-doc-column'))ensureTextGroupControls(col,[...col.querySelectorAll(':scope > .ls-doc-cell')].map(c=>c.dataset.lsCellBlock));
      }
      if(!projection)refreshRegionEmptyMarkers(docContainer,node);
      return;
    }

    // Reconcile in place. An unchanged row/cell/iframe must never pass
    // through a fragment, even on a width-only change.
    const oldRows=[...docContainer.querySelectorAll(':scope > .ls-doc-row')];
    const oldCells=new Map([...docContainer.querySelectorAll('.ls-doc-cell[data-ls-cell-block]')].map(c=>[c.dataset.lsCellBlock,c]));
    const usedRows=new Set(),usedCols=new Set(),usedCells=new Set();
    const desiredRows=[];
    function place(parent,child,before){
      if(child.parentNode===parent&&child===before)return;
      if(child.parentNode===parent&&child.nextSibling===before)return;
      if(child.isConnected&&parent.isConnected&&typeof parent.moveBefore==='function'){
        try{parent.moveBefore(child,before);return}catch{}
      }
      parent.insertBefore(child,before);
    }
    const recursiveGroups=explicitGroups(node);
    const oldParts=new Map([...docContainer.querySelectorAll('[data-ls-recursive-key]')].map(el=>[el.dataset.lsRecursiveKey,el]));
    const usedParts=new Set();
    function part(parent,key,className,before=null){
      let el=oldParts.get(key);if(!el||usedParts.has(el))el=document.createElement('div');
      usedParts.add(el);el.dataset.lsRecursiveKey=key;
      if(el.className!==className)el.className=className;
      if(el.parentNode!==parent||el!==before&&el.nextSibling!==before)place(parent,el,before);
      return el;
    }
    function renderLeaf(parent,id,before=null){
      if(!blockEls.has(id))return null;
      let cell=oldCells.get(id);if(!cell)cell=document.createElement('div');
      usedCells.add(cell);cell.className='ls-doc-cell ls-recursive-cell';cell.dataset.lsCellBlock=id;
      const b=lookup(id),free=parent.classList.contains('ls-recursive-free');
      const writingOwner=writingContainerForBlock(node,id,lookup,recursiveGroups);
      cell.classList.toggle('ls-container-writing-cell',Boolean(writingOwner&&!free));
      cell.classList.toggle('ls-container-anchor-cell',Boolean(b?.lsContainerAnchor));
      cell.style.width=!free&&b?.lsWidth&&Number(b.lsWidth)<100?Math.max(24,Math.min(100,Number(b.lsWidth)))+'%':'';
      cell.style.position='';cell.style.left='';cell.style.top='';cell.style.minWidth='';
      let edge=cell.querySelector(':scope > .ls-block-edge-r');
      if(!isReading&&!projection&&!free&&!writingOwner){
        if(!edge){edge=document.createElement('div');edge.className='ls-block-edge ls-block-edge-r';cell.append(edge);}
        edge.dataset.lsEdgeBlock=id;edge.dataset.lsEdgeSide='right';edge.dataset.lsTip='Drag to resize block width';
      }else edge?.remove();
      if(cell.parentNode!==parent||cell!==before&&cell.nextSibling!==before)place(parent,cell,before);
      const block=blockEls.get(id);if(!projection)ensureBlockRail(block,id);if(block.parentNode!==cell)place(cell,block,cell.firstChild);
      return cell;
    }
    function renderRecursive(parent,group,before=null){
      const wrapper=part(parent,'group:'+group.id,'ls-recursive-group',before);
      wrapper.dataset.lsRecursiveGroup=group.id;
      if(group.anchorId)wrapper.dataset.lsAnchorId=group.anchorId;else delete wrapper.dataset.lsAnchorId;
      if(parent.classList.contains('ls-doc-column')&&!parent.classList.contains('ls-recursive-host')&&group.anchorId)wrapper.dataset.lsCellBlock=group.anchorId;else delete wrapper.dataset.lsCellBlock;
      wrapper.style.position='';wrapper.style.left='';wrapper.style.top='';
      const flow=group.flow||'preserve';
      wrapper.dataset.lsGroupFlow=flow;
      wrapper.dataset.lsRegionEmpty=String(Boolean(group.region&&group.ids.every(id=>{const b=lookup(id);return b?.kind==='note'&&!b.lsImagePlaceholder&&!String(b.html||'').replace(/<[^>]*>|&nbsp;|\s/g,'').trim();})));
      wrapper.style.width=group.width?group.width+'%':'';
      wrapper.style.minHeight=group.overflow==='scroll'?'':group.minHeight?group.minHeight+'px':'';
      wrapper.style.height=group.overflow==='scroll'?(group.minHeight||160)+'px':'';
      wrapper.style.overflow=group.overflow==='scroll'?'auto':'';
      wrapper.style.setProperty('--ls-container-writing-height',(group.minHeight||150)+'px');
      const children=groupChildren(group,recursiveGroups,orderedIds);
      wrapper.dataset.lsContainer=group.region?'true':'false';
      const body=part(wrapper,'body:'+group.id,'ls-recursive-body ls-recursive-'+flow,wrapper.firstElementChild);
      // Keep the anchor mounted for persistence, but never lay it out as an
      // extra text child once the container holds actual content.
      const anchorChild=group.anchorId&&children.find(c=>c.id===group.anchorId);
      if(anchorChild){
        const anchor=renderLeaf(body,anchorChild.id,body.firstElementChild);
        if(anchor)anchor.classList.add('ls-container-anchor-cell');
        children.splice(children.indexOf(anchorChild),1);
      }
      let face=wrapper.querySelector(':scope > .ls-container-face');
      if(anchorChild&&!children.length&&!isReading){
        if(!face){
          face=document.createElement('button');face.type='button';face.className='ls-container-face';
          face.innerHTML='<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3" stroke-dasharray="3 2"/><path d="M12 8v8M8 12h8"/></svg><span>Container</span><small>Click to type or drop blocks</small>';
          wrapper.append(face);
        }
        face.dataset.explicitGroup=group.id;
        face.setAttribute('aria-label','Click to write or drag empty container');
        if(!face.dataset.lsKeyboard){face.dataset.lsKeyboard='1';face.addEventListener('click',e=>{if(e.detail===0)window.__lsBlockInteractions?.writeInContainer?.(face.dataset.explicitGroup);});}
      }else face?.remove();
      body.style.minHeight=flow==='free'?Math.max(180,group.minHeight||0,Math.ceil(children.length/2)*110,...Object.values(group.positions||{}).map(p=>Math.max(0,Number(p.y)||0)+120))+'px':'';
      const renderChild=(host,child,cursor)=>child.group?renderRecursive(host,child.group,cursor):renderLeaf(host,child.id,cursor);
      if(flow==='preserve'){
        let cursor=body.firstElementChild;
        for(const [laneIndex,lane] of groupLayoutLanes(children,lookup).entries()){
          const row=part(body,'lane:'+group.id+':'+laneIndex+':'+lane.key,'ls-recursive-lane',cursor);
          row.style.gridTemplateColumns=lane.columns.map(c=>'minmax(0,'+c.weight+'fr)').join(' ');
          let cc=row.firstElementChild;
          for(const col of lane.columns){
            const c=part(row,'column:'+group.id+':'+laneIndex+':'+lane.key+':'+col.key,'ls-recursive-column',cc);
            let lc=c.firstElementChild;
            for(const child of col.children){const el=renderChild(c,child,lc);if(el)lc=el.nextElementSibling;}
            cc=c.nextElementSibling;
          }
          cursor=row.nextElementSibling;
        }
      }else{
        let cursor=body.firstElementChild;
        for(const [i,child] of children.entries()){
          const el=renderChild(body,child,cursor);if(!el)continue;
          if(flow==='free'){
            const pos=group.positions?.[child.id]||{x:(i%2)*50,y:Math.floor(i/2)*110,w:48};
            Object.assign(el.style,{position:'absolute',left:Math.max(0,Math.min(76,Number(pos.x)||0))+'%',top:Math.max(0,Number(pos.y)||0)+'px',width:Math.max(24,Math.min(100,Number(pos.w)||48))+'%'});
          }else{el.style.position='';el.style.left='';el.style.top='';if(child.group)el.style.width=child.group.width?child.group.width+'%':'';}
          cursor=el.nextElementSibling;
        }
      }
      return wrapper;
    }
    const plan=recursiveLayoutPlan({blocks:orderedIds,lsBlockGroups:node.lsBlockGroups},lookup);
    for (const group of plan) {
      if(group.recursive){
        const root=group.recursive,key='recursive:'+root.id;
        let rowEl=oldRows.find(row=>!usedRows.has(row)&&row.dataset.lsLayoutKey===key);
        if(!rowEl)rowEl=document.createElement('div');
        usedRows.add(rowEl);desiredRows.push(rowEl);rowEl.className='ls-doc-row is-single ls-recursive-row';
        rowEl.dataset.lsLayoutKey=key;delete rowEl.dataset.lsRow;rowEl.style.gridTemplateColumns='';
        if(!rowEl.isConnected)docContainer.append(rowEl);
        const host=part(rowEl,'host:'+root.id,'ls-doc-column ls-recursive-host',rowEl.firstElementChild);
        usedCols.add(host);host.dataset.lsCellBlock=root.ids[0];host.dataset.lsColumn=root.id;
        renderRecursive(host,root,host.firstElementChild);
        continue;
      }

      const columns=group.columns,multi=columns.length>1;
      const first=columns[0].ids[0],key=group.row||first;
      let rowEl=oldRows.find(row=>!usedRows.has(row)&&row.dataset.lsLayoutKey===key)
        || oldCells.get(first)?.closest('.ls-doc-row');
      if(!rowEl||usedRows.has(rowEl))rowEl=document.createElement('div');
      usedRows.add(rowEl);desiredRows.push(rowEl);
      rowEl.className='ls-doc-row '+(multi?'is-multi':'is-single');rowEl.dataset.lsLayoutKey=key;
      if(multi)rowEl.dataset.lsRow=group.row;else delete rowEl.dataset.lsRow;
      rowEl.style.gridTemplateColumns=multi?columns.map(c=>'minmax(0, '+c.weight+'fr)').join(' '):'';
      if(!rowEl.isConnected)docContainer.append(rowEl);
      let colCursor=rowEl.firstElementChild;
      for(const [colIdx,column] of columns.entries()){
        let col=[...rowEl.children].find(c=>c.classList.contains('ls-doc-column')&&c.dataset.lsColumn===column.key&&!usedCols.has(c))
          ||oldCells.get(column.ids[0])?.closest('.ls-doc-column');
        if(!col||usedCols.has(col))col=document.createElement('div');
        usedCols.add(col);col.className='ls-doc-column';col.dataset.lsColumn=column.key;col.dataset.lsCellBlock=column.ids[0];
        if(col!==colCursor)place(rowEl,col,colCursor);
        colCursor=col.nextElementSibling;
        const textGroup=column.ids.length&&column.ids.every(id=>lookup(id)?.lsTextGroup&&lookup(id).lsTextGroup===lookup(column.ids[0]).lsTextGroup);
        col.classList.toggle('ls-text-group-column',Boolean(textGroup));
        let cellCursor=col.firstElementChild;
        for(const id of column.ids){
          const recursive=group.recursiveById?.[id];
          if(recursive){const wrapper=renderRecursive(col,recursive,cellCursor);cellCursor=wrapper.nextElementSibling;continue;}
          let cell=oldCells.get(id);if(!cell)cell=document.createElement('div');
          usedCells.add(cell);cell.className='ls-doc-cell';cell.dataset.lsCellBlock=id;
          cell.style.position='';cell.style.left='';cell.style.top='';cell.style.minWidth='';
          const bObj=lookup(id),blockEl=blockEls.get(id);
          const widthValue=multi?bObj?.lsInnerWidth:bObj?.lsWidth;
          const width=widthValue&&Number(widthValue)<100?Math.max(24,Math.min(100,Number(widthValue)))+'%':'';
          if(cell.style.width!==width)cell.style.width=width;
          if(cell!==cellCursor)place(col,cell,cellCursor);
          cellCursor=cell.nextElementSibling;
          if(!projection)ensureBlockRail(blockEl,id);
          if(blockEl.parentNode!==cell)place(cell,blockEl,cell.firstChild);
          let edge=cell.querySelector(':scope > .ls-block-edge-r');
          if(!isReading&&!projection&&!multi){
            if(!edge){edge=document.createElement('div');edge.className='ls-block-edge ls-block-edge-r';cell.append(edge)}
            edge.dataset.lsEdgeBlock=id;edge.dataset.lsEdgeSide='right';edge.dataset.lsTip='Drag to resize width · Double-click for full width';
          }else edge?.remove();
        }
        if(!isReading&&!projection)ensureTextGroupControls(col,column.ids.filter(id=>!group.recursiveById?.[id]));
        let resizer=col.querySelector(':scope > .ls-col-resizer');
        if(!isReading&&!projection&&multi&&colIdx<columns.length-1){
          if(!resizer){resizer=document.createElement('div');resizer.className='ls-col-resizer';col.append(resizer)}
          resizer.dataset.lsLeftBlock=column.ids[0];resizer.dataset.lsRightBlock=columns[colIdx+1].ids[0];resizer.dataset.lsTip='Drag to resize columns · Double-click to equalize';
        }else resizer?.remove();
      }
    }
    for(const cell of oldCells.values())if(!usedCells.has(cell))cell.remove();
    for(const el of oldParts.values())if(!usedParts.has(el))el.remove();
    for(const row of oldRows)for(const col of [...row.querySelectorAll(':scope > .ls-doc-column')])if(!usedCols.has(col))col.remove();
    for(const row of oldRows)if(!usedRows.has(row))row.remove();
    // Insert/move only when order actually differs.
    let cursor=docContainer.firstElementChild;
    for(const row of desiredRows){while(cursor&&!cursor.classList.contains('ls-doc-row'))cursor=cursor.nextElementSibling;if(row!==cursor)place(docContainer,row,cursor);cursor=row.nextElementSibling;}
    docContainer.querySelectorAll(':scope > .study-empty').forEach(n=>n.remove());
    docContainer.dataset.lsLayoutSig = sig;
    if(!projection)refreshRegionEmptyMarkers(docContainer,node);
  }

  function sameVideoBlock(old,fresh){
    const a=old?.querySelector('.embedded-source iframe'),b=fresh?.querySelector('.embedded-source iframe');
    if(!a||!b)return false;
    try{
      const x=new URL(a.src),y=new URL(b.src);
      return /^(www\.)?youtube(-nocookie)?\.com$/.test(x.hostname)&&x.hostname===y.hostname&&x.pathname===y.pathname;
    }catch{return false}
  }
  function replaceAroundWorkspace(content,workspace,nodes){
    const keep=new Set(nodes);
    for(const child of [...content.childNodes])if(!keep.has(child))child.remove();
    const index=nodes.indexOf(workspace);
    for(const child of nodes.slice(0,index))content.insertBefore(child,workspace);
    // Append after the fixed anchor, never reinsert the workspace itself.
    for(const child of nodes.slice(index+1))content.appendChild(child);
  }
  function reconcileWorkspace(oldRoot,newRoot){
    const board=oldRoot.classList.contains('study-board');
    const oldHost=board?oldRoot.querySelector('.board-world'):oldRoot;
    const newHost=board?newRoot.querySelector('.board-world'):newRoot;
    if(!oldHost||!newHost)return false;
    const oldBlocks=new Map([...oldHost.querySelectorAll('.study-block[data-study-block]')].map(el=>[el.dataset.studyBlock,el]));
    const freshBlocks=[...newHost.querySelectorAll('.study-block[data-study-block]')];
    const seen=new Set();
    if(board){
      oldHost.style.minWidth=newHost.style.minWidth;oldHost.style.minHeight=newHost.style.minHeight;
      oldHost.querySelectorAll(':scope > .canvas-hint').forEach(n=>n.remove());
    }
    for(const fresh of freshBlocks){
      const id=fresh.dataset.studyBlock,old=oldBlocks.get(id);seen.add(id);
      if(sameVideoBlock(old,fresh)){
        // Keep the actual browsing context, not a cloned iframe.
        if(old.style.cssText!==fresh.style.cssText)old.style.cssText=fresh.style.cssText;
      }else if(old)old.replaceWith(fresh);
      else oldHost.appendChild(fresh);
    }
    for(const [id,old] of oldBlocks)if(!seen.has(id))old.remove();
    if(!freshBlocks.length){
      for(const hint of newHost.querySelectorAll(':scope > .canvas-hint,:scope > .study-empty'))oldHost.appendChild(hint);
    }
    if(!board)delete oldRoot.dataset.lsLayoutSig;
    return true;
  }
  function initStableWorkspaceRender(){
    if(typeof renderCanvas!=='function')return;
    const base=renderCanvas;let previousId=null;
    renderCanvas=function(...args){
      const content=document.getElementById('content'),workspace=content?.querySelector(':scope > #studyBlocks');
      const id=typeof studyId!=='undefined'?studyId:null;
      // Restrict interception to the same page containing a live video.
      if(!content||!workspace||!id||id!==previousId||!workspace.querySelector('.embedded-source iframe')){
        const result=base.apply(this,args);previousId=id;return result;
      }
      const descriptor=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
      const nativeReplace=content.replaceChildren;
      if(!descriptor?.set)return base.apply(this,args);
      Object.defineProperty(content,'innerHTML',{configurable:true,get(){return descriptor.get.call(this)},set(html){
        const template=document.createElement('template');template.innerHTML=html;
        const next=template.content.querySelector(':scope > #studyBlocks')||[...template.content.children].find(n=>n.id==='studyBlocks');
        if(!workspace.isConnected||!next||workspace.classList.contains('study-board')!==next.classList.contains('study-board')||!reconcileWorkspace(workspace,next)){descriptor.set.call(content,html);return}
        replaceAroundWorkspace(content,workspace,[...template.content.childNodes].map(n=>n===next?workspace:n));
      }});
      content.replaceChildren=function(...nodes){
        if(workspace.parentNode===content&&nodes.includes(workspace))return replaceAroundWorkspace(content,workspace,nodes);
        return nativeReplace.apply(content,nodes);
      };
      try{return base.apply(this,args)}
      finally{delete content.innerHTML;delete content.replaceChildren;previousId=id;
        if(workspace.isConnected&&workspace.classList.contains('document-drop'))layoutDocumentRows(workspace);
      }
    };
    previousId=typeof studyId!=='undefined'?studyId:null;
  }

  // Session navigation is separate from workspace data: restoring a route must
  // never create a missing document or overwrite another tab's location.
  function resolveWorkspaceRoute(saved, nodes, topics, sectionIds) {
    if (!saved || typeof saved !== 'object' || saved.version !== 1) return null;
    const fixed = ['home','document','plan','checklist','references','library','brief','settings',
      'assignment-map','workspace','study-library','sources','work-topics'];
    const own = (obj, id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(obj, id);
    let route = saved.page, id = typeof saved.studyId === 'string' ? saved.studyId : '';
    if (route === 'canvases') route = 'study-library';
    if (['study','canvas','sub-work'].includes(route)) {
      if (!own(nodes,id)) { route = 'study-library'; id = 'study-home'; }
      else if (route !== 'sub-work') route = id === 'study-home' ? 'study-library' : nodes[id].kind === 'canvas' ? 'canvas' : 'study';
      else if (nodes[id].kind === 'canvas') { route = 'canvas'; }
    } else if (!fixed.includes(route) && !own(topics,route) && !sectionIds.includes(route)) return null;
    if (route === 'study-library' || route === 'sources') id = 'study-home';
    return {page:route, studyId:id, studyEdit:saved.studyEdit === true,
      writingEdit:saved.writingEdit !== false, l10Read:route === 'study' && saved.l10Read === true,
      folder:own(topics,saved.folder) ? saved.folder : null};
  }

  function initWorkspaceRoutePersistence() {
    if (typeof render !== 'function' || typeof ready === 'undefined') return;
    const key = 'learning-studio:session-route:v1';
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch {}
    let restored = false;
    function persist() {
      if (!ready || !restored) return;
      try {
        sessionStorage.setItem(key, JSON.stringify({version:1,page,studyId,studyEdit,writingEdit,l10Read,folder}));
      } catch {} // Storage restrictions must never interfere with navigation.
    }
    const base = render;
    render = function(...args) {
      if (ready && !restored) {
        restored = true;
        // IndexedDB has finished loading. Validate against the real workspace,
        // not the temporary initial state that exists during startup.
        if (saved) {
          v3Init();
          const route = resolveWorkspaceRoute(saved, st().nodes, T, sections.map(s=>s.id));
          if (route) {
            page=route.page; studyId=route.studyId; studyEdit=route.studyEdit;
            writingEdit=route.writingEdit; l10Read=route.l10Read;
            if (route.folder) folder=route.folder;
          }
        }
      }
      const result = base.apply(this,args);
      persist();
      return result;
    };
    window.addEventListener('pagehide', persist);
    // A deferred script can run after IndexedDB has already finished.
    if (ready) render();
  }

  function enhanceDocumentPage() {
    const docContainer = document.querySelector('#studyBlocks.document-drop');
    const isDocPage = Boolean(docContainer);
    document.body.classList.toggle('ls-doc-page', isDocPage);

    // Enable double-click / double-tap inline renaming on page & folder headings
    const headingH1 = document.querySelector('#content .l10-heading h1');
    if (headingH1 && typeof studyId !== 'undefined' && studyId) {
      headingH1.dataset.lsEditableTitle = '1';
      headingH1.title = 'Double-click to rename';
    }

    // Replace confusing "Original source" wording across block heads & toolbar
    document.querySelectorAll('.study-block .study-block-head .name').forEach((el) => {
      if (/original source/i.test(el.textContent || '')) {
        const bid = el.closest('.study-block')?.dataset?.studyBlock;
        el.textContent = `⠿ ${friendlySourceLabel(bid)}`;
      }
    });

    if (!isDocPage) return;

    // Move "Free canvas" layout switcher neatly into the single toolbar so .study-nav can stay hidden
    const layoutBtn = document.querySelector('#content .study-nav [data-l10-action="layout"]');
    const toolbarTools = document.querySelector('#content > .study-toolbar .l10-tools');
    if (layoutBtn && toolbarTools && !toolbarTools.contains(layoutBtn)) {
      layoutBtn.setAttribute('title', 'Switch to free canvas');
      layoutBtn.setAttribute('aria-label', 'Switch to free canvas');
      toolbarTools.appendChild(layoutBtn);
      applyLabel(layoutBtn, 'Free canvas');
    }

    // Replace "Open original source" tooltip with plain language
    const readerBtn = document.querySelector('#content > .study-toolbar [data-l10-action="reader"]');
    if (readerBtn) {
      readerBtn.setAttribute('title', 'Open a source side-by-side');
      readerBtn.setAttribute('aria-label', 'Open a source side-by-side');
      applyLabel(readerBtn, 'Open source');
    }

    layoutDocumentRows(docContainer);
  }

  function enhanceCanvasImages() {
    document
      .querySelectorAll('#studyBlocks .study-block, .l10-reading-board .study-block, .l10-reading-section .study-block')
      .forEach((block) => {
        const img = block.querySelector('.embedded-source > img, .excerpt-body > img');
        const isImg = Boolean(img);
        block.classList.toggle('ls-canvas-image', isImg);
        if (img) {
          img.draggable = false;
        }
      });
  }

  function syncSourceDragMode() {
    const onEditableCanvas = Boolean(
      document.getElementById('studyBlocks') && !document.body.classList.contains('reading-study')
    );
    const items = document.querySelectorAll(
      '#right [data-v3-source], #right [data-v18-source], #right [data-asset], .canvas-shelf [data-v3-source], .canvas-shelf [data-asset]'
    );
    items.forEach((el) => {
      if (onEditableCanvas) {
        if (el.getAttribute('draggable') === 'true') {
          el.dataset.lsWasDraggable = '1';
        }
        el.setAttribute('draggable', 'false');
        el.querySelectorAll('img').forEach((img) => {
          img.draggable = false;
        });
      } else if (el.dataset.lsWasDraggable === '1') {
        el.setAttribute('draggable', 'true');
        delete el.dataset.lsWasDraggable;
      }
    });
  }

  function enhanceHomeQuickStart() {
    const content = document.querySelector('#content');
    if (!content) return;
    const h1 = content.querySelector('.hero h1');
    const startHead = [...content.querySelectorAll('.sectionhead h2')].find(
      (h) => h.textContent.trim() === 'Start here'
    );
    if (!h1 || h1.textContent.trim() !== 'Cell Biology' || !startHead) return;
    if (content.querySelector('.ls-quickstart')) return;

    const oldGallery = startHead.parentElement?.nextElementSibling;
    if (!oldGallery || !oldGallery.classList.contains('gallery')) return;

    const grid = document.createElement('div');
    grid.className = 'ls-quickstart';
    grid.innerHTML = `
      <button type="button" class="ls-qcard" data-page="study-library">
        <span class="ls-qcard-kicker">Learning station</span>
        <span class="ls-qcard-title">Study library &amp; canvases</span>
        <span class="ls-qcard-desc">Organise notes, diagrams, mind maps and topic folders before writing.</span>
        <span class="ls-qcard-cta">Open study library →</span>
      </button>
      <button type="button" class="ls-qcard" data-page="sources">
        <span class="ls-qcard-kicker">Materials</span>
        <span class="ls-qcard-title">Source library &amp; PDF reader</span>
        <span class="ls-qcard-desc">Upload PDFs, images, videos or web links and highlight excerpts.</span>
        <span class="ls-qcard-cta">Open sources →</span>
      </button>
      <button type="button" class="ls-qcard" data-page="document">
        <span class="ls-qcard-kicker">Work station</span>
        <span class="ls-qcard-title">Final report editor</span>
        <span class="ls-qcard-desc">Draft and format your 1,000–1,500 word report with synced topic blocks.</span>
        <span class="ls-qcard-cta">Open final report →</span>
      </button>
      <button type="button" class="ls-qcard" data-page="assignment-map">
        <span class="ls-qcard-kicker">Specification</span>
        <span class="ls-qcard-title">Assignment requirements</span>
        <span class="ls-qcard-desc">Review learning outcomes, grading standards and linked evidence.</span>
        <span class="ls-qcard-cta">View requirements →</span>
      </button>
    `;
    oldGallery.replaceWith(grid);
  }

  function enhanceSettingsBanner() {
    const content = document.querySelector('#content');
    if (!content) return;
    const h1 = content.querySelector('.hero h1');
    if (!h1 || h1.textContent.trim() !== 'Backup & settings') return;
    if (content.querySelector('.ls-ui-banner')) return;

    const banner = document.createElement('div');
    banner.className = 'ls-ui-banner';
    banner.innerHTML = `
      <div>
        <strong>Enhanced interface active</strong>
        <span>Labeled controls, faster tooltips, and higher-contrast navigation layered non-destructively on V29.</span>
      </div>
      <a class="btn" href="/?raw=v29">Switch to classic V29</a>
    `;
    const hero = content.querySelector('.hero');
    if (hero) hero.after(banner);
  }

  // Fast 220ms tooltip system (replaces the sluggish 2,000ms delay)
  function initFastTooltip() {
    if (document.getElementById('ls-fast-tooltip')) return;
    const tip = document.createElement('div');
    tip.id = 'ls-fast-tooltip';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);

    let activeEl = null;
    let showTimer = 0;
    let warm = false;
    let coolTimer = 0;

    function getTipText(el) {
      if (!el || el.matches('[role="slider"]') || el.closest('.ls-trim-track')) return '';
      // Skip tooltip if button already shows the exact same visible label
      const visible = el.querySelector(':scope > .ls-btn-label')?.textContent?.trim();
      const raw = (
        el.getAttribute('data-tooltip') ||
        el.getAttribute('aria-label') ||
        el.getAttribute('title') ||
        ''
      ).trim();
      if (!raw) return '';
      if (visible && raw.toLowerCase() === visible.toLowerCase()) return '';
      return raw;
    }

    function hide(resetWarm = false) {
      clearTimeout(showTimer);
      clearTimeout(coolTimer);
      tip.classList.remove('is-visible');
      activeEl = null;
      if (resetWarm) {
        warm = false;
      } else {
        coolTimer = window.setTimeout(() => {
          warm = false;
        }, 700);
      }
    }

    function place(el) {
      const r = el.getBoundingClientRect();
      const b = tip.getBoundingClientRect();
      const x = Math.max(8, Math.min(window.innerWidth - b.width - 8, r.left + (r.width - b.width) / 2));
      let y = r.bottom + 8;
      if (y + b.height > window.innerHeight - 8 && r.top - b.height - 8 >= 8) {
        y = r.top - b.height - 8;
      }
      tip.style.left = `${Math.round(x)}px`;
      tip.style.top = `${Math.round(Math.max(8, y))}px`;
    }

    function show(el, text) {
      if (!el.isConnected) return;
      tip.textContent = text;
      tip.classList.add('is-visible');
      place(el);
      warm = true;
    }

    document.addEventListener(
      'pointerover',
      (e) => {
        if (e.pointerType === 'touch') return;
        if(e.target.closest?.('.ls-trim-track')){hide(true);return;}
        const el = e.target.closest?.('button, [role="button"], select, input[type="color"], a[data-tooltip]');
        const text = getTipText(el);
        if (!el || !text) {
          if (activeEl && !activeEl.contains(e.target)) hide();
          return;
        }
        if (el === activeEl) return;
        clearTimeout(showTimer);
        clearTimeout(coolTimer);
        activeEl = el;
        if (warm) {
          show(el, text);
        } else {
          showTimer = window.setTimeout(() => show(el, text), 220);
        }
      },
      true
    );

    document.addEventListener(
      'pointerout',
      (e) => {
        if (!activeEl || !activeEl.contains(e.target)) return;
        if (activeEl.contains(e.relatedTarget)) return;
        hide();
      },
      true
    );

    document.addEventListener('pointerdown', () => hide(true), true);
    document.addEventListener('scroll', () => hide(true), true);
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') hide(true);
      },
      true
    );
  }

  // Tactile Sources -> Canvas pointer drag engine (live preview, footprint, smart snap, edge pan, settle animation)
  function initSourceToCanvasDrag() {
    let drag = null;
    let suppressClickUntil = 0;
    let panRaf = 0;

    function isEditableCanvas() {
      const board = document.getElementById('studyBlocks');
      return Boolean(board && !document.body.classList.contains('reading-study'));
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function computeImageDims(natW, natH) {
      const aspect = natW > 0 && natH > 0 ? natW / natH : 1.4;
      const w = natW > 0 ? Math.max(180, Math.min(360, Math.round(natW * 0.6))) : 300;
      const h = Math.max(84, Math.min(460, Math.round(w / aspect)));
      return { w, h };
    }

    function resolveSourcePayload(el) {
      const sourceId = el.dataset.v3Source || el.dataset.v18Source || '';
      const assetId = el.dataset.asset || '';
      const fromFolder = el.dataset.rfFrom || '';

      const src = sourceId && typeof st === 'function' ? st().sources?.[sourceId] : null;
      const asset = assetId && typeof S !== 'undefined' ? S.assets?.find((x) => x.id === assetId) : null;

      const imgUrl =
        (src?.kind === 'image' && src?.data) ||
        (src?.kind === 'excerpt' && src?.image) ||
        asset?.data ||
        '';
      const isImage = Boolean(imgUrl);
      const title = src?.title || asset?.name || el.getAttribute('title') || 'Source';
      const kind = src?.kind || (asset ? 'image' : 'source');
      const isYoutube = Boolean(src?.url && /(?:youtube\.com|youtu\.be)/i.test(src.url));
      const kindLabel =
        kind === 'excerpt'
          ? isImage
            ? 'Image excerpt'
            : 'Text excerpt'
          : isYoutube
            ? 'Video'
            : kind.toUpperCase();

      let dropW = 280;
      let dropH = 120;
      if (isImage) {
        const existingImg = el.querySelector('img');
        const dims = computeImageDims(existingImg?.naturalWidth || 0, existingImg?.naturalHeight || 0);
        dropW = dims.w;
        dropH = dims.h;
      } else if (kind === 'video' || isYoutube) {
        dropW = 420;
        dropH = 236;
      } else if (kind === 'pdf') {
        dropW = 340;
        dropH = 380;
      } else if (kind === 'text' || (kind === 'excerpt' && src?.text)) {
        dropW = 320;
        dropH = 116;
      }

      const payload = {
        sourceId,
        assetId,
        fromFolder,
        src,
        asset,
        imgUrl,
        isImage,
        title,
        kindLabel,
        textPreview: (src?.text || '').trim().slice(0, 140),
        dropW,
        dropH,
      };

      if (isImage) {
        const existingImg = el.querySelector('img');
        if (!existingImg || !existingImg.naturalWidth) {
          const probe = new Image();
          probe.onload = () => {
            const dims = computeImageDims(probe.naturalWidth, probe.naturalHeight);
            payload.dropW = dims.w;
            payload.dropH = dims.h;
            if (drag && drag.payload === payload && drag.started) {
              updateDragVisuals(drag);
            }
          };
          probe.src = imgUrl;
        }
      }

      return payload;
    }

    function buildGhostHTML(payload, mode) {
      if (mode === 'canvas') {
        if (payload.isImage) {
          return `<img src="${escapeHtml(payload.imgUrl)}" alt="">`;
        }
        return `
          <span class="ls-ghost-card-kind">${escapeHtml(payload.kindLabel)}</span>
          <span class="ls-ghost-card-title">${escapeHtml(payload.textPreview || payload.title)}</span>
        `;
      }
      const thumb = payload.isImage
        ? `<img class="ls-ghost-thumb" src="${escapeHtml(payload.imgUrl)}" alt="">`
        : `<span class="ls-ghost-icon">${escapeHtml(payload.kindLabel.slice(0, 4))}</span>`;
      return `
        ${thumb}
        <span class="ls-ghost-meta">
          <span class="ls-ghost-title">${escapeHtml(payload.title)}</span>
          <span class="ls-ghost-sub">Drag to canvas</span>
        </span>
      `;
    }

    function setGhostMode(d, mode) {
      if (d.mode === mode && d.ghost.innerHTML) return;
      d.mode = mode;
      d.ghost.className =
        'ls-drag-ghost ' +
        (mode === 'canvas' ? (d.payload.isImage ? 'is-canvas is-image' : 'is-canvas is-card') : 'is-chip');
      d.ghost.innerHTML = buildGhostHTML(d.payload, mode);
    }

    function clearDropTargets(d) {
      if (d.boardEl) {
        d.boardEl.classList.remove('ls-drop-active');
        d.boardEl = null;
      }
      if (d.footprint) {
        d.footprint.remove();
        d.footprint = null;
      }
      if (d.guideXEl) {
        d.guideXEl.remove();
        d.guideXEl = null;
      }
      if (d.guideYEl) {
        d.guideYEl.remove();
        d.guideYEl = null;
      }
      if (d.folderEl) {
        d.folderEl.classList.remove('ls-folder-drop-target');
        d.folderEl = null;
      }
      if (d.cellEl) {
        d.cellEl.classList.remove('ls-cell-drop-target');
        d.cellEl = null;
      }
      d.snap = null;
      d.targetKind = null;
    }

    function computeSnap(worldEl, rawX, rawY, w, h, zoom) {
      const tol = 8 / zoom;
      let bestDx = tol + 1;
      let bestDy = tol + 1;
      let snapX = rawX;
      let snapY = rawY;
      let guideX = null;
      let guideY = null;

      const xEdges = [0, w / 2, w];
      const yEdges = [0, h / 2, h];

      const blocks = worldEl.querySelectorAll(':scope > .study-block');
      blocks.forEach((b) => {
        const bx = b.offsetLeft;
        const by = b.offsetTop;
        const bw = b.offsetWidth;
        const bh = b.offsetHeight;
        if (!bw || !bh) return;

        const targetXs = [bx, bx + bw / 2, bx + bw];
        for (const offset of xEdges) {
          const cur = rawX + offset;
          for (const tx of targetXs) {
            const dist = Math.abs(cur - tx);
            if (dist < bestDx) {
              bestDx = dist;
              snapX = Math.max(0, tx - offset);
              guideX = tx;
            }
          }
        }

        const targetYs = [by, by + bh / 2, by + bh];
        for (const offset of yEdges) {
          const cur = rawY + offset;
          for (const ty of targetYs) {
            const dist = Math.abs(cur - ty);
            if (dist < bestDy) {
              bestDy = dist;
              snapY = Math.max(0, ty - offset);
              guideY = ty;
            }
          }
        }
      });

      return { x: snapX, y: snapY, guideX, guideY };
    }

    function updateDragVisuals(d) {
      const hit = document.elementFromPoint(d.lastX, d.lastY);
      const cellEl = hit?.closest?.('#studyBlocks [data-c15-cell]') || null;
      const boardEl = hit?.closest?.('#studyBlocks') || null;
      const folderEl = !boardEl ? hit?.closest?.('[data-v18-folder], [data-rf-drop]') || null : null;

      if (d.folderEl && d.folderEl !== folderEl) {
        d.folderEl.classList.remove('ls-folder-drop-target');
        d.folderEl = null;
      }
      if (d.cellEl && d.cellEl !== cellEl) {
        d.cellEl.classList.remove('ls-cell-drop-target');
        d.cellEl = null;
      }
      if (d.boardEl && d.boardEl !== boardEl) {
        d.boardEl.classList.remove('ls-drop-active');
        d.footprint?.remove();
        d.footprint = null;
        d.guideXEl?.remove();
        d.guideXEl = null;
        d.guideYEl?.remove();
        d.guideYEl = null;
        hideDocDropBar();
        d.docPlacement = null;
        d.boardEl = null;
      }

      if (cellEl) {
        d.targetKind = 'cell';
        d.cellEl = cellEl;
        cellEl.classList.add('ls-cell-drop-target');
        d.footprint?.remove();
        d.footprint = null;
        d.guideXEl?.remove();
        d.guideXEl = null;
        d.guideYEl?.remove();
        d.guideYEl = null;
        hideDocDropBar();
        d.docPlacement = null;
        setGhostMode(d, 'chip');
        d.ghost.style.width = '224px';
        d.ghost.style.height = '56px';
        d.ghost.style.transform = `translate3d(${Math.round(d.lastX + 14)}px, ${Math.round(d.lastY - 28)}px, 0)`;
        return;
      }

      if (boardEl) {
        d.boardEl = boardEl;
        boardEl.classList.add('ls-drop-active');
        const worldEl = boardEl.querySelector('.board-world');

        if (worldEl && boardEl.classList.contains('study-board')) {
          d.targetKind = 'board';
          const wr = worldEl.getBoundingClientRect();
          const zoom = parseFloat(worldEl.style.zoom) || 1;
          const w = d.payload.dropW;
          const h = d.payload.dropH;
          const rawX = Math.max(0, (d.lastX - wr.left) / zoom - w / 2);
          const rawY = Math.max(0, (d.lastY - wr.top) / zoom - h / 2);
          const snap = computeSnap(worldEl, rawX, rawY, w, h, zoom);
          d.snap = snap;

          if (!d.footprint || !d.footprint.isConnected) {
            d.footprint = document.createElement('div');
            d.footprint.className = 'ls-drop-footprint' + (d.payload.isImage ? ' is-image' : '');
            worldEl.appendChild(d.footprint);
          }
          d.footprint.style.left = `${Math.round(snap.x)}px`;
          d.footprint.style.top = `${Math.round(snap.y)}px`;
          d.footprint.style.width = `${Math.round(w)}px`;
          d.footprint.style.height = `${Math.round(h)}px`;

          if (snap.guideX !== null) {
            if (!d.guideXEl || !d.guideXEl.isConnected) {
              d.guideXEl = document.createElement('div');
              d.guideXEl.className = 'ls-snap-guide-x';
              worldEl.appendChild(d.guideXEl);
            }
            d.guideXEl.style.left = `${Math.round(snap.guideX)}px`;
          } else if (d.guideXEl) {
            d.guideXEl.remove();
            d.guideXEl = null;
          }

          if (snap.guideY !== null) {
            if (!d.guideYEl || !d.guideYEl.isConnected) {
              d.guideYEl = document.createElement('div');
              d.guideYEl.className = 'ls-snap-guide-y';
              worldEl.appendChild(d.guideYEl);
            }
            d.guideYEl.style.top = `${Math.round(snap.guideY)}px`;
          } else if (d.guideYEl) {
            d.guideYEl.remove();
            d.guideYEl = null;
          }

          setGhostMode(d, 'canvas');
          const gw = Math.round(w * zoom);
          const gh = Math.round(h * zoom);
          const gx = Math.round(wr.left + snap.x * zoom);
          const gy = Math.round(wr.top + snap.y * zoom);
          d.ghost.style.width = `${gw}px`;
          d.ghost.style.height = `${gh}px`;
          d.ghost.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
          return;
        }

        // Document-layout canvas: show Notion-style horizontal/vertical row drop bar!
        d.targetKind = 'document-board';
        d.docPlacement = findDocDropPlacement(boardEl, d.lastX, d.lastY, null);
        if (d.docPlacement) {
          showDocDropBar(d.docPlacement.barRect, d.docPlacement.mode === 'left' || d.docPlacement.mode === 'right');
        } else {
          hideDocDropBar();
        }
        setGhostMode(d, 'chip');
        d.ghost.style.width = '224px';
        d.ghost.style.height = '56px';
        d.ghost.style.transform = `translate3d(${Math.round(d.lastX + 14)}px, ${Math.round(d.lastY - 28)}px, 0)`;
        return;
      }

      if (folderEl) {
        d.targetKind = 'folder';
        d.folderEl = folderEl;
        folderEl.classList.add('ls-folder-drop-target');
        setGhostMode(d, 'chip');
        d.ghost.style.width = '224px';
        d.ghost.style.height = '56px';
        d.ghost.style.transform = `translate3d(${Math.round(d.lastX + 14)}px, ${Math.round(d.lastY - 28)}px, 0)`;
        return;
      }

      d.targetKind = null;
      setGhostMode(d, 'chip');
      d.ghost.style.width = '224px';
      d.ghost.style.height = '56px';
      d.ghost.style.transform = `translate3d(${Math.round(d.lastX + 14)}px, ${Math.round(d.lastY - 28)}px, 0)`;
    }

    function runEdgeAutoPan() {
      if (!drag || !drag.started) {
        panRaf = 0;
        return;
      }
      const board = document.querySelector('#studyBlocks.study-board');
      if (board && drag.targetKind === 'board') {
        const r = board.getBoundingClientRect();
        const edge = 44;
        let dx = 0;
        let dy = 0;
        if (drag.lastX < r.left + edge) dx = -Math.ceil(((r.left + edge - drag.lastX) / edge) * 14);
        else if (drag.lastX > r.right - edge) dx = Math.ceil(((drag.lastX - (r.right - edge)) / edge) * 14);
        if (drag.lastY < r.top + edge) dy = -Math.ceil(((r.top + edge - drag.lastY) / edge) * 14);
        else if (drag.lastY > r.bottom - edge) dy = Math.ceil(((drag.lastY - (r.bottom - edge)) / edge) * 14);

        if (dx || dy) {
          board.scrollLeft += dx;
          board.scrollTop += dy;
          updateDragVisuals(drag);
        }
      }
      panRaf = requestAnimationFrame(runEdgeAutoPan);
    }

    function beginDrag(d) {
      d.started = true;
      document.body.classList.add('ls-dragging-source');
      d.item.classList.add('ls-drag-origin');
      try {
        window.getSelection?.()?.removeAllRanges();
        if (document.activeElement && document.activeElement !== document.body) {
          document.activeElement.blur?.();
        }
      } catch {}
      const tip = document.getElementById('ls-fast-tooltip');
      if (tip) tip.classList.remove('is-visible');

      const ghost = document.createElement('div');
      ghost.className = 'ls-drag-ghost is-chip';
      document.body.appendChild(ghost);
      d.ghost = ghost;
      setGhostMode(d, 'chip');
      updateDragVisuals(d);
      panRaf = requestAnimationFrame(runEdgeAutoPan);
    }

    function animateDropSettle(blockId) {
      if (!blockId) return;
      enhanceCanvasImages();
      if (typeof window.c16Select === 'function') {
        window.c16Select(blockId);
      }
      const el = document.querySelector(`#studyBlocks [data-study-block="${CSS.escape(blockId)}"]`);
      if (el) {
        el.classList.add('ls-just-dropped');
        window.setTimeout(() => el.classList.remove('ls-just-dropped'), 240);
      }
    }

    function dropPayloadOnCanvas(payload, xy) {
      let sid = payload.sourceId;
      if (!sid && payload.asset && typeof addSource === 'function') {
        const created = addSource('image', payload.asset.name, payload.asset.data);
        sid = created?.id || '';
      }
      if (!sid || typeof insertWholeSource !== 'function') return;

      const node = typeof ensureStudy === 'function' && typeof studyId !== 'undefined' ? ensureStudy(studyId) : null;
      const beforeCount = node?.blocks?.length || 0;
      insertWholeSource(sid, xy);
      const afterId = node && node.blocks.length > beforeCount ? node.blocks[node.blocks.length - 1] : null;
      if (afterId) {
        animateDropSettle(afterId);
      } else {
        enhanceCanvasImages();
      }
    }

    function finishDrag(d, commit, event) {
      cancelAnimationFrame(panRaf);
      panRaf = 0;

      const targetKind = d.targetKind;
      const snap = d.snap;
      const folderEl = d.folderEl;
      const cellEl = d.cellEl;
      const ghost = d.ghost;

      const docPlacement = d.docPlacement;
      hideDocDropBar();
      clearDropTargets(d);
      document.body.classList.remove('ls-dragging-source');
      d.item.classList.remove('ls-drag-origin');

      if (commit && targetKind === 'board' && snap) {
        ghost?.remove();
        dropPayloadOnCanvas(d.payload, {
          x: Math.round(snap.x),
          y: Math.round(snap.y),
          w: Math.round(d.payload.dropW),
        });
        return;
      }

      if (commit && targetKind === 'document-board') {
        ghost?.remove();
        let sid = d.payload.sourceId;
        if (!sid && d.payload.asset && typeof addSource === 'function') {
          const created = addSource('image', d.payload.asset.name, d.payload.asset.data);
          sid = created?.id || '';
        }
        if (sid && typeof insertWholeSource === 'function') {
          const node =
            typeof ensureStudy === 'function' && typeof studyId !== 'undefined' ? ensureStudy(studyId) : null;
          const beforeCount = node?.blocks?.length || 0;
          insertWholeSource(sid, { w: Math.round(d.payload.dropW) });
          const newId = node && node.blocks.length > beforeCount ? node.blocks[node.blocks.length - 1] : null;
          if (newId && node && docPlacement) {
            applyDocBlockPlacement(node, newId, docPlacement);
          } else if (newId) {
            animateDropSettle(newId);
          }
        }
        return;
      }

      if (commit && targetKind === 'cell' && cellEl) {
        ghost?.remove();
        try {
          const dt = new DataTransfer();
          if (d.payload.sourceId) dt.setData('application/x-v3-source', d.payload.sourceId);
          if (d.payload.assetId) dt.setData('application/x-cell-asset', d.payload.assetId);
          cellEl.dispatchEvent(
            new DragEvent('drop', {
              bubbles: true,
              cancelable: true,
              clientX: event.clientX,
              clientY: event.clientY,
              dataTransfer: dt,
            })
          );
        } catch {}
        return;
      }

      if (commit && targetKind === 'folder' && folderEl) {
        ghost?.remove();
        const folderId = folderEl.dataset.v18Folder || folderEl.dataset.rfDrop;
        if (folderId) {
          if (d.payload.sourceId && typeof rfPlace === 'function') {
            const copyMode = Boolean(event?.altKey || event?.ctrlKey || event?.metaKey);
            rfPlace(d.payload.sourceId, folderId, copyMode ? '' : d.payload.fromFolder || '');
            if (typeof rfRefresh === 'function') rfRefresh();
            if (typeof toast === 'function') toast('Source organised');
          } else if (d.payload.asset) {
            d.payload.asset.folder = folderId;
            if (typeof rfRefresh === 'function') rfRefresh();
          }
        }
        return;
      }

      // Cancelled or dropped outside valid zone — smooth fade-out
      if (ghost) {
        ghost.classList.add('is-cancelling');
        window.setTimeout(() => ghost.remove(), 160);
      }
    }

    document.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0 || !isEditableCanvas()) return;
        const item = e.target.closest?.(
          '#right [data-v3-source], #right [data-v18-source], #right [data-asset], .canvas-shelf [data-v3-source], .canvas-shelf [data-asset]'
        );
        if (!item) return;
        if (
          e.target.closest?.(
            '.lib8-card-actions, .rf-itemactions, [data-lib8-open], [data-rf-move], [data-rf-insert], [data-insert], [data-move], [data-v18], [data-sp-payload], input, textarea, select'
          )
        ) {
          return;
        }
        const payload = resolveSourcePayload(item);
        if (!payload.sourceId && !payload.assetId) return;

        drag = {
          item,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          started: false,
          payload,
          mode: '',
          ghost: null,
          boardEl: null,
          footprint: null,
          guideXEl: null,
          guideYEl: null,
          folderEl: null,
          cellEl: null,
          snap: null,
          targetKind: null,
        };
      },
      true
    );

    document.addEventListener(
      'dragstart',
      (e) => {
        if (!drag) return;
        if (drag.started || drag.item.contains(e.target) || e.target === drag.item) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    window.addEventListener(
      'pointermove',
      (e) => {
        if (!drag || e.pointerId !== drag.pointerId) return;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;

        if (!drag.started) {
          if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return;
          beginDrag(drag);
        }
        e.preventDefault();
        updateDragVisuals(drag);
      },
      true
    );

    window.addEventListener(
      'pointerup',
      (e) => {
        if (!drag || e.pointerId !== drag.pointerId) return;
        const current = drag;
        drag = null;
        if (!current.started) return;

        suppressClickUntil = performance.now() + 350;
        e.preventDefault();
        e.stopImmediatePropagation();
        finishDrag(current, true, e);
      },
      true
    );

    window.addEventListener(
      'pointercancel',
      (e) => {
        if (!drag || e.pointerId !== drag.pointerId) return;
        const current = drag;
        drag = null;
        if (current.started) finishDrag(current, false, e);
      },
      true
    );

    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && drag && drag.started) {
          const current = drag;
          drag = null;
          e.preventDefault();
          e.stopImmediatePropagation();
          finishDrag(current, false, e);
        }
      },
      true
    );

    document.addEventListener(
      'click',
      (e) => {
        if (performance.now() < suppressClickUntil) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );
  }

  // Allow dropping local image/media files straight from desktop onto the canvas
  function initCanvasFileDrop() {
    let banner = null;

    function clearFileOverlay(board) {
      board?.classList.remove('ls-drop-active');
      banner?.remove();
      banner = null;
    }

    window.addEventListener(
      'dragover',
      (e) => {
        if (document.body.classList.contains('reading-study')) return;
        const board = e.target.closest?.('#studyBlocks');
        if (!board || !e.dataTransfer?.types?.includes('Files')) return;
        e.preventDefault();
        board.classList.add('ls-drop-active');
        if (!banner || !banner.isConnected) {
          banner = document.createElement('div');
          banner.className = 'ls-file-drop-banner';
          banner.textContent = 'Drop image or file to place on canvas';
          board.prepend(banner);
        }
      },
      true
    );

    window.addEventListener(
      'dragleave',
      (e) => {
        const board = e.target.closest?.('#studyBlocks');
        if (!board) return;
        if (!e.relatedTarget || !board.contains(e.relatedTarget)) {
          clearFileOverlay(board);
        }
      },
      true
    );

    window.addEventListener(
      'drop',
      (e) => {
        if (document.body.classList.contains('reading-study')) return;
        const board = e.target.closest?.('#studyBlocks');
        const files = [...(e.dataTransfer?.files || [])];
        if (!board || !files.length) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        clearFileOverlay(board);

        const worldEl = board.querySelector('.board-world');
        const wr = worldEl?.getBoundingClientRect();
        const zoom = worldEl ? parseFloat(worldEl.style.zoom) || 1 : 1;
        const dropCenterX = wr ? (e.clientX - wr.left) / zoom : 80;
        const dropCenterY = wr ? (e.clientY - wr.top) / zoom : 80;

        const node = typeof ensureStudy === 'function' && typeof studyId !== 'undefined' ? ensureStudy(studyId) : null;
        const folder = node && typeof actualFolder === 'function' ? actualFolder(node) : null;
        if (!folder || typeof rfAdd !== 'function' || typeof insertWholeSource !== 'function') return;

        files.forEach((file, idx) => {
          const offset = idx * 28;
          if (/^image\//i.test(file.type)) {
            const reader = new FileReader();
            reader.onload = () => {
              const dataUrl = String(reader.result || '');
              if (!dataUrl) return;
              const img = new Image();
              img.onload = () => {
                const w = Math.max(180, Math.min(360, Math.round(img.naturalWidth * 0.6)));
                const h = Math.max(84, Math.min(460, Math.round(w / (img.naturalWidth / img.naturalHeight || 1.4))));
                const s = rfAdd(folder.id, 'image', file.name, dataUrl);
                const beforeCount = node.blocks.length;
                insertWholeSource(s.id, {
                  x: Math.max(0, Math.round(dropCenterX - w / 2 + offset)),
                  y: Math.max(0, Math.round(dropCenterY - h / 2 + offset)),
                  w,
                });
                if (typeof renderRight === 'function') renderRight();
                const newId = node.blocks.length > beforeCount ? node.blocks[node.blocks.length - 1] : null;
                enhanceCanvasImages();
                if (newId) {
                  window.c16Select?.(newId);
                  const el = document.querySelector(`#studyBlocks [data-study-block="${CSS.escape(newId)}"]`);
                  if (el) {
                    el.classList.add('ls-just-dropped');
                    window.setTimeout(() => el.classList.remove('ls-just-dropped'), 240);
                  }
                }
              };
              img.src = dataUrl;
            };
            reader.readAsDataURL(file);
          } else if (typeof rfImport === 'function') {
            rfImport([file], folder.id);
          }
        });
      },
      true
    );
  }

  // Shared Notion-style Document Page Drop Bar & Row Placement Helpers
  let sharedDocDropBar = null;

  function showDocDropBar(barRect, isVertical) {
    if (!barRect) {
      hideDocDropBar();
      return;
    }
    if (!sharedDocDropBar || !sharedDocDropBar.isConnected) {
      sharedDocDropBar = document.createElement('div');
      sharedDocDropBar.className = 'ls-doc-drop-bar';
      document.body.appendChild(sharedDocDropBar);
    }
    sharedDocDropBar.className = 'ls-doc-drop-bar ' + (isVertical ? 'is-vertical' : 'is-horizontal');
    sharedDocDropBar.style.left = `${Math.round(barRect.left)}px`;
    sharedDocDropBar.style.top = `${Math.round(barRect.top)}px`;
    sharedDocDropBar.style.width = `${Math.round(barRect.width)}px`;
    sharedDocDropBar.style.height = `${Math.round(barRect.height)}px`;
  }

  function hideDocDropBar() {
    sharedDocDropBar?.remove();
    sharedDocDropBar = null;
  }

  function findDocDropPlacement(docContainer, clientX, clientY, excludeBlockId) {
    const hooks = window.__lsBlockInteractions;
    if (!hooks?.findDocumentPlacement) return null;
    return hooks.findDocumentPlacement(docContainer, clientX, clientY, excludeBlockId);
  }

  function applyDocBlockPlacement(node, blockId, placement) {
    if (!moveDocumentBlocks(node, [blockId], placement)) return;
    if (typeof schedule === 'function') schedule();
    if (typeof renderStudy === 'function') renderStudy();
    const container = document.querySelector('#studyBlocks.document-drop');
    if (container) {
      delete container.dataset.lsLayoutSig;
      layoutDocumentRows(container);
      enhanceCanvasImages();
    }
  }

  // Fallback × delete fix for non-document views (Document Page deletion is handled in block-interactions.js)
  function initBlockDeleteFix() {
    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target.closest?.('[data-block-remove]');
        if (!btn) return;
        if (btn.closest('#studyBlocks.document-drop')) return;
        const id = btn.dataset.blockRemove;
        if (!id || typeof ensureStudy !== 'function' || typeof studyId === 'undefined' || !studyId) return;

        e.preventDefault();
        e.stopImmediatePropagation();
        const node = ensureStudy(studyId);
        if (!node) return;
        node.blocks = (node.blocks || []).filter((x) => x !== id);
        if (Array.isArray(node.connections)) {
          node.connections = node.connections.filter(([a, b]) => a !== id && b !== id);
        }
        if (typeof schedule === 'function') schedule();
        if (typeof renderStudy === 'function') renderStudy();
        if (typeof toast === 'function') toast('Block removed');
      },
      true
    );
  }

  // Inline double-click / double-tap renaming of page & topic titles
  function initInlineTitleRename() {
    let lastTapAt = 0;
    let lastTapEl = null;

    function startInlineRename(h1) {
      if (!h1 || !h1.isConnected || h1.dataset.lsRenaming === '1') return;
      if (typeof ensureStudy !== 'function' || typeof studyId === 'undefined' || !studyId) return;
      const node = ensureStudy(studyId);
      if (!node) return;

      h1.dataset.lsRenaming = '1';
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'ls-inline-title-input';
      input.value = node.title || h1.textContent.trim();
      input.setAttribute('aria-label', 'Page name');

      h1.replaceWith(input);
      input.focus();
      input.select();

      let done = false;
      function finish(commit) {
        if (done) return;
        done = true;
        if (commit) {
          const next = input.value.trim();
          if (next && next !== node.title) {
            node.title = next;
            if (typeof schedule === 'function') schedule();
          }
          if (typeof render === 'function') render();
        } else {
          delete h1.dataset.lsRenaming;
          input.replaceWith(h1);
        }
      }

      input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          finish(true);
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          finish(false);
        }
      });
      input.addEventListener('blur', () => finish(true));
    }

    document.addEventListener(
      'dblclick',
      (e) => {
        const h1 = e.target.closest?.('#content .l10-heading h1[data-ls-editable-title]');
        if (!h1) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        startInlineRename(h1);
      },
      true
    );

    // Double-tap support for touch screens / trackpad tap
    document.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerType === 'mouse') return;
        const h1 = e.target.closest?.('#content .l10-heading h1[data-ls-editable-title]');
        if (!h1) return;
        const now = performance.now();
        if (lastTapEl === h1 && now - lastTapAt < 340) {
          lastTapEl = null;
          lastTapAt = 0;
          e.preventDefault();
          startInlineRename(h1);
        } else {
          lastTapEl = h1;
          lastTapAt = now;
        }
      },
      true
    );
  }

  window.__lsStudio = {
    normalizeRowGroups,
    projectDocumentMove,
    documentGroups,
    moveDocumentBlocks,
    layoutDocumentRows,
    explicitGroups, addExplicitGroup, removeExplicitGroup, extendExplicitGroups, compoundCanPlace,
    groupChildren, recursiveRoots, recursiveLayoutPlan, updateGroupProperties, moveInsideRecursiveGroup, createEmptyContainer, moveIntoBlock, writingContainerForBlock, refreshRegionEmptyMarkers, refreshTextPlaceholder,
  };

  let scheduled = false;
  function scheduleEnhance() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      enhanceDynamicControls();
    });
  }

  initStableWorkspaceRender();
  initWorkspaceRoutePersistence();
  initSidebarCollapse();
  initFastTooltip();
  initBlockDeleteFix();
  initInlineTitleRename();
  initSourceToCanvasDrag();
  initCanvasFileDrop();
  scheduleEnhance();

  new MutationObserver(() => {
    scheduleEnhance();
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
  });
})();
