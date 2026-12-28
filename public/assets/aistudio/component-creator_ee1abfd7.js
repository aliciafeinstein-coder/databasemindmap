// =================================================================================================
// PERSONAL TEMPLATE LIBRARY UI ("My Library") & COMPONENT CREATOR STUDIO DOM CONTROLLER
// =================================================================================================
function renderMyLibraryPane() {
  const pane = $('#el-pane-mine');
  if (!pane) return;
  const allItems = userLibrary.items;
  const filtered = getUserLibraryItems({
    kind: myLibUiState.kindFilter,
    folderId: myLibUiState.folderId,
    search: myLibUiState.search
  });
  const activeFolder = myLibUiState.folderId !== 'all'
    ? userLibrary.folders.find(f => f.id === myLibUiState.folderId)
    : null;

  const countForFolder = fid => allItems.filter(it => (fid === 'all' || it.folderId === fid) && (myLibUiState.kindFilter === 'all' || it.kind === myLibUiState.kindFilter)).length;

  pane.innerHTML = `
    <div class="mylib-bar" data-mylib-no-drag="1">
      <input id="mylib-search-input" class="mylib-search" type="search" value="${escapeHTML(myLibUiState.search)}" placeholder="Search templates…" aria-label="Search my library" />
      <button type="button" class="mylib-new-btn" data-mylib-act="open-creator">+ Create</button>
    </div>
    <div class="mylib-seg" role="tablist" aria-label="Filter template type" data-mylib-no-drag="1">
      <button type="button" class="mylib-seg-btn${myLibUiState.kindFilter === 'all' ? ' active' : ''}" data-mylib-kind="all">All</button>
      <button type="button" class="mylib-seg-btn${myLibUiState.kindFilter === 'component' ? ' active' : ''}" data-mylib-kind="component">Components</button>
      <button type="button" class="mylib-seg-btn${myLibUiState.kindFilter === 'card' ? ' active' : ''}" data-mylib-kind="card">Cards</button>
    </div>
    <div class="mylib-folders-head" data-mylib-no-drag="1">
      <span>Folders</span>
      <button type="button" class="mylib-folder-add-btn" data-mylib-act="start-new-folder">+ New folder</button>
    </div>
    ${myLibUiState.creatingFolder ? `
      <div class="mylib-folder-inline-form" data-mylib-no-drag="1">
        <input id="mylib-new-folder-input" type="text" placeholder="Folder name…" aria-label="New folder name" />
        <button type="button" class="primary" data-mylib-act="commit-new-folder">Add</button>
        <button type="button" data-mylib-act="cancel-new-folder">Cancel</button>
      </div>
    ` : ''}
    <div class="mylib-folder-list" data-mylib-no-drag="1">
      <button type="button" class="mylib-folder-btn${myLibUiState.folderId === 'all' ? ' active' : ''}" data-mylib-folder="all">
        <span>All</span><span class="mylib-folder-count">${countForFolder('all')}</span>
      </button>
      ${userLibrary.folders.map(f => `
        <button type="button" class="mylib-folder-btn${myLibUiState.folderId === f.id ? ' active' : ''}" data-mylib-folder="${escapeHTML(f.id)}">
          <span>${escapeHTML(f.name)}</span><span class="mylib-folder-count">${countForFolder(f.id)}</span>
        </button>
      `).join('')}
    </div>
    ${activeFolder && activeFolder.id !== 'folder_general' ? (
      myLibUiState.renamingFolderId === activeFolder.id ? `
        <div class="mylib-folder-inline-form" data-mylib-no-drag="1">
          <input id="mylib-rename-folder-input" type="text" value="${escapeHTML(activeFolder.name)}" aria-label="Rename folder" />
          <button type="button" class="primary" data-mylib-act="commit-rename-folder" data-folder-id="${escapeHTML(activeFolder.id)}">Save</button>
          <button type="button" data-mylib-act="cancel-rename-folder">Cancel</button>
        </div>
      ` : `
        <div class="mylib-folder-manage" data-mylib-no-drag="1">
          <span>${escapeHTML(activeFolder.name)}</span>
          <div class="mylib-folder-manage-btns">
            <button type="button" class="mylib-mini-link" data-mylib-act="start-rename-folder" data-folder-id="${escapeHTML(activeFolder.id)}">Rename</button>
            <button type="button" class="mylib-mini-link danger" data-mylib-act="delete-folder" data-folder-id="${escapeHTML(activeFolder.id)}">Delete</button>
          </div>
        </div>
      `
    ) : ''}
    ${filtered.length ? `
      <div class="mylib-items-grid">
        ${filtered.map(item => {
          const payload = item.kind === 'card'
            ? { kind: 'custom-card', templateId: item.id, label: item.name }
            : { kind: 'custom-component', templateId: item.id, label: item.name };
          const typeLabel = item.kind === 'card' ? 'Card template' : 'Component';
          const folderName = getUserLibraryFolderName(item.folderId);
          return `
            <div class="mylib-item-card">
              <button type="button" class="mylib-item-drag" data-lib-item='${escapeHTML(JSON.stringify(payload))}' title="Click or drag onto any card">
                <div class="mylib-item-preview">${renderUserTemplateMini(item)}</div>
                <div class="mylib-item-name">${escapeHTML(item.name)}</div>
                <div class="mylib-item-meta">${escapeHTML(typeLabel)} · ${escapeHTML(folderName)}</div>
              </button>
              <div class="mylib-item-actions" data-mylib-no-drag="1">
                <select class="mylib-item-folder-sel" data-mylib-move-item="${escapeHTML(item.id)}" aria-label="Move ${escapeHTML(item.name)} to folder">
                  ${userLibrary.folders.map(f => `<option value="${escapeHTML(f.id)}"${f.id === item.folderId ? ' selected' : ''}>${escapeHTML(f.name)}</option>`).join('')}
                </select>
                <div class="mylib-item-btn-row">
                  <button type="button" class="mylib-mini-link" data-mylib-act="edit-item" data-item-id="${escapeHTML(item.id)}" aria-label="Edit ${escapeHTML(item.name)}">Edit</button>
                  <button type="button" class="mylib-mini-link" data-mylib-act="dup-item" data-item-id="${escapeHTML(item.id)}" aria-label="Duplicate ${escapeHTML(item.name)}">Copy</button>
                  <button type="button" class="mylib-mini-link danger" data-mylib-act="del-item" data-item-id="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.name)}">Delete</button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="mylib-empty" data-mylib-no-drag="1">
        <strong>${allItems.length ? 'No matching templates' : 'Your library is empty'}</strong>
        ${allItems.length
          ? 'Try clearing your search or switching folders.'
          : 'Design a reusable container or card layout in the Component Creator, then save it here.'}
        <div><button type="button" data-mylib-act="open-creator">Open Component Creator</button></div>
      </div>
    `}
  `;
}

// =================================================================================================
// COMPONENT CREATOR STUDIO ENGINE (Floating, Draggable, Resizable, Expandable to Full Page)
// =================================================================================================
const ccWinEl = $('#component-creator-win');
const ccTitlebarEl = $('#cc-titlebar');
const ccNameInput = $('#cc-name-input');
const ccLayersEl = $('#cc-layers');
const ccStageEl = $('#cc-stage');
const ccInspectorEl = $('#cc-inspector');
const ccWidthRange = $('#cc-width-range');
const ccWidthReadout = $('#cc-width-readout');
const ccCardFillInput = $('#cc-card-fill-input');
const ccFolderSelect = $('#cc-folder-select');
const ccExpandBtn = $('#cc-btn-expand');
const ccExpandLabel = $('#cc-expand-label');
const ccImageInput = $('#cc-image-input');
const btnComponentCreator = $('#btn-component-creator');

const ccState = {
  open: false,
  fullscreen: false,
  floatRect: null, // { left, top, width, height }
  draft: null,
  selectedBlockId: null, // null = Card Root
  zoom: 1,
  saveKind: 'component', // 'component' | 'card'
  editingTemplateId: null,
  pendingImageBlockId: null
};

function isComponentCreatorOpen() {
  return Boolean(ccState.open && ccWinEl?.classList.contains('open'));
}

function clampCcRect(rect) {
  const vw = window.innerWidth || 1440;
  const vh = window.innerHeight || 900;
  const minW = Math.min(720, Math.max(360, vw - 24));
  const minH = Math.min(480, Math.max(320, vh - 24));
  const width = Math.max(minW, Math.min(vw - 16, rect.width));
  const height = Math.max(minH, Math.min(vh - 16, rect.height));
  const left = Math.max(8, Math.min(vw - width - 8, rect.left));
  const top = Math.max(8, Math.min(vh - height - 8, rect.top));
  return { left, top, width, height };
}

function applyCcRect(rect) {
  if (!ccWinEl || !rect) return;
  const c = clampCcRect(rect);
  ccState.floatRect = c;
  ccWinEl.style.left = Math.round(c.left) + 'px';
  ccWinEl.style.top = Math.round(c.top) + 'px';
  ccWinEl.style.width = Math.round(c.width) + 'px';
  ccWinEl.style.height = Math.round(c.height) + 'px';
}

function setCcFullscreen(nextFull) {
  ccState.fullscreen = Boolean(nextFull);
  if (!ccWinEl) return;
  ccWinEl.classList.toggle('is-fullscreen', ccState.fullscreen);
  if (!ccState.fullscreen && ccState.floatRect) {
    applyCcRect(ccState.floatRect);
  }
  if (ccExpandLabel) ccExpandLabel.textContent = ccState.fullscreen ? 'Restore' : 'Full Page';
  if (ccExpandBtn) {
    ccExpandBtn.setAttribute('aria-label', ccState.fullscreen ? 'Restore floating window' : 'Expand to full page');
    ccExpandBtn.title = ccState.fullscreen ? 'Restore floating window' : 'Expand to full page';
  }
}

function syncCcFolderSelect(selectFolderId = null) {
  if (!ccFolderSelect) return;
  const cur = selectFolderId || ccFolderSelect.value || userLibrary.folders[0]?.id || 'folder_general';
  ccFolderSelect.innerHTML = userLibrary.folders.map(f =>
    `<option value="${escapeHTML(f.id)}">${escapeHTML(f.name)}</option>`
  ).join('');
  ccFolderSelect.value = userLibrary.folders.some(f => f.id === cur) ? cur : (userLibrary.folders[0]?.id || 'folder_general');
}

function setCcSaveKind(kind) {
  ccState.saveKind = kind === 'card' ? 'card' : 'component';
  if (!ccWinEl) return;
  ccWinEl.querySelectorAll('[data-cc-save-kind]').forEach(b => {
    b.classList.toggle('active', b.dataset.ccSaveKind === ccState.saveKind);
  });
}

function openComponentCreator({ fromNode = null, fromTemplate = null, preset = null, saveKind = null, focusName = false } = {}) {
  if (!ccWinEl) return;
  closeOverlays();
  if (fromTemplate && fromTemplate.data) {
    ccState.editingTemplateId = fromTemplate.id;
    ccState.draft = {
      id: '__cc_draft__',
      parent: '__cc_parent__',
      title: fromTemplate.data.title || '',
      subtitle: '',
      content: null,
      style: { ...(fromTemplate.data.style || {}), customWidth: fromTemplate.data.width || fromTemplate.data.style?.customWidth || 340 },
      blocks: structuredClone(fromTemplate.data.blocks || []),
      rows: structuredClone(fromTemplate.data.rows || []),
      blockOrder: structuredClone(fromTemplate.data.blockOrder || ['head'])
    };
    normalizeNode(ccState.draft);
    if (ccNameInput) ccNameInput.value = fromTemplate.name;
    setCcSaveKind(fromTemplate.kind);
    syncCcFolderSelect(fromTemplate.folderId);
  } else if (fromNode) {
    ccState.editingTemplateId = null;
    ccState.draft = cloneDraftFromNode(fromNode);
    if (ccNameInput) ccNameInput.value = (fromNode.title && fromNode.title.trim()) ? `${fromNode.title.trim()} Template` : 'Custom Template';
    setCcSaveKind(saveKind || 'component');
    syncCcFolderSelect();
  } else if (preset) {
    ccState.editingTemplateId = null;
    ccState.draft = createComponentPresetDraft(preset);
    if (ccNameInput) ccNameInput.value = preset === 'split-grid' ? 'Split Grid' : (preset === 'story-card' ? 'Story Card' : 'Custom Component');
    setCcSaveKind(saveKind || 'component');
    syncCcFolderSelect();
  } else if (!ccState.draft) {
    ccState.editingTemplateId = null;
    ccState.draft = createComponentPresetDraft('split-grid');
    if (ccNameInput) ccNameInput.value = 'Split Grid Component';
    setCcSaveKind(saveKind || 'component');
    syncCcFolderSelect();
  } else {
    if (saveKind) setCcSaveKind(saveKind);
    syncCcFolderSelect();
  }

  ccState.selectedBlockId = ccCollectLayers(ccState.draft)[0]?.key || null;
  if (!ccState.floatRect) {
    const vw = window.innerWidth || 1440;
    const vh = window.innerHeight || 900;
    const w = Math.min(1060, vw - 64);
    const h = Math.min(690, vh - 104);
    applyCcRect({ left: Math.round((vw - w) / 2), top: Math.round((vh - h) / 2), width: w, height: h });
  } else if (!ccState.fullscreen) {
    applyCcRect(ccState.floatRect);
  }

  ccState.open = true;
  ccWinEl.classList.add('open');
  ccWinEl.setAttribute('aria-hidden', 'false');
  if (btnComponentCreator) btnComponentCreator.setAttribute('aria-expanded', 'true');
  renderComponentCreator();
  if (focusName && ccNameInput) {
    setTimeout(() => { ccNameInput.focus(); ccNameInput.select(); }, 30);
  }
}

function closeComponentCreator() {
  if (!ccWinEl) return;
  ccState.open = false;
  ccWinEl.classList.remove('open');
  ccWinEl.setAttribute('aria-hidden', 'true');
  if (btnComponentCreator) btnComponentCreator.setAttribute('aria-expanded', 'false');
}

function ccResolveSelectableId(d, id) {
  if (!d || !id) return null;
  const tbWrap = textBoxOf(d, id);
  if (tbWrap) return tbWrap.id;
  return id;
}

function ccCollectLayers(n) {
  if (!n) return [];
  const out = [];
  const visited = new Set();
  const blockById = new Map((n.blocks || []).map(b => [b.id, b]));
  const rowById = new Map((n.rows || []).map(r => [r.id, r]));

  const labelFor = blk => {
    if (blk.textBox === true) {
      const p = blk.blockPattern && blk.blockPattern !== 'none' ? ` (${blk.blockPattern})` : '';
      const childTxt = (blk.children || []).map(cid => blockById.get(cid)?.text || '').join(' ').trim();
      return childTxt ? `Text: ${childTxt.slice(0, 20)}` : `Text Box${p}`;
    }
    if (blk.kind === 'container') {
      const t = (blk.title || '').trim();
      const base = t || (blk.containerDividers ? 'Split Grid' : (blk.flow === 'horizontal' ? 'Row Container' : 'Container'));
      return blk.locked ? `🔒 ${base}` : base;
    }
    if (blk.kind === 'textbox') {
      const p = blk.blockPattern && blk.blockPattern !== 'none' ? ` (${blk.blockPattern})` : '';
      const txt = (blk.text || '').trim().slice(0, 20);
      return txt ? `Text: ${txt}` : `Text Box${p}`;
    }
    if (blk.kind === 'heading') return (blk.text || '').trim().slice(0, 20) || 'Heading';
    if (blk.kind === 'image') return 'Image Frame';
    if (blk.kind === 'table') return 'Table';
    return blk.kind || 'Block';
  };

  const walkKey = (key, depth, parentId) => {
    if (visited.has(key)) return;
    if (rowById.has(key)) {
      visited.add(key);
      const r = rowById.get(key);
      out.push({ key, kind: 'row', label: `Columns (${r.cols.length})`, depth, parentId, row: r });
      r.cols.forEach(col => {
        (col.keys || []).forEach(ck => walkKey(ck, depth + 1, key));
      });
      return;
    }
    const blk = blockById.get(key);
    if (!blk) return;
    visited.add(key);
    if (blk.kind === 'container' && blk.textBox === true) {
      (blk.children || []).forEach(ck => visited.add(ck));
      out.push({ key: blk.id, kind: 'textbox', label: labelFor(blk), depth, parentId, blk });
      return;
    }
    out.push({ key: blk.id, kind: blk.kind, label: labelFor(blk), depth, parentId, blk });
    if (blk.kind === 'container' && Array.isArray(blk.children)) {
      blk.children.forEach(ck => walkKey(ck, depth + 1, blk.id));
    }
  };

  const owned = new Set();
  (n.blocks || []).forEach(b => (b.children || []).forEach(ck => owned.add(ck)));
  (n.rows || []).forEach(r => (r.cols || []).forEach(c => (c.keys || []).forEach(ck => owned.add(ck))));

  const topKeys = effectiveBlockOrder(n).filter(k => (blockById.has(k) || rowById.has(k)) && !owned.has(k));
  topKeys.forEach(k => walkKey(k, 0, null));
  (n.blocks || []).forEach(b => { if (!visited.has(b.id) && !owned.has(b.id)) walkKey(b.id, 0, null); });
  return out;
}

function ccRenderLayers() {
  if (!ccLayersEl || !ccState.draft) return;
  const items = ccCollectLayers(ccState.draft);
  if (!items.length) {
    ccLayersEl.innerHTML = `<div style="font-size:11px;color:var(--ink-soft);padding:6px 2px;">Empty — add a container or box above.</div>`;
    return;
  }
  ccLayersEl.innerHTML = items.map(it => {
    const active = ccState.selectedBlockId === it.key;
    const padL = 6 + Math.min(4, it.depth) * 8;
    const isCtr = it.blk && it.blk.kind === 'container' && !isListGroup(it.blk) && !it.blk.textBox;
    const isRow = it.kind === 'row';
    return `
      <div class="cc-layer-row${active ? ' active' : ''}" style="padding-left:${padL}px;" data-cc-layer-select="${escapeHTML(it.key)}">
        <button type="button" class="cc-layer-name" data-cc-layer-select="${escapeHTML(it.key)}" title="${escapeHTML(it.label)}">${it.depth > 0 ? '↳ ' : ''}${escapeHTML(it.label)}</button>
        <div class="cc-layer-acts">
          ${!isRow ? `<button type="button" class="cc-layer-ico" data-cc-layer-act="up" data-cc-key="${escapeHTML(it.key)}" title="Move up" aria-label="Move up">▲</button>` : ''}
          ${!isRow ? `<button type="button" class="cc-layer-ico" data-cc-layer-act="down" data-cc-key="${escapeHTML(it.key)}" title="Move down" aria-label="Move down">▼</button>` : ''}
          ${!isRow ? `<button type="button" class="cc-layer-ico" data-cc-layer-act="col" data-cc-key="${escapeHTML(it.key)}" title="Toggle side-by-side column" aria-label="Toggle column">◫</button>` : ''}
          ${isCtr ? `<button type="button" class="cc-layer-ico" data-cc-layer-act="lock" data-cc-key="${escapeHTML(it.key)}" title="${it.blk.locked ? 'Unlock container' : 'Lock container'}" aria-label="Toggle lock">${it.blk.locked ? '🔒' : '🔓'}</button>` : ''}
          ${!isRow ? `<button type="button" class="cc-layer-ico" data-cc-layer-act="dup" data-cc-key="${escapeHTML(it.key)}" title="Duplicate" aria-label="Duplicate">⧉</button>` : ''}
          <button type="button" class="cc-layer-ico danger" data-cc-layer-act="del" data-cc-key="${escapeHTML(it.key)}" title="Delete" aria-label="Delete">×</button>
        </div>
      </div>
    `;
  }).join('');
}

function ccRenderStage() {
  if (!ccStageEl || !ccState.draft) return;
  const d = ccState.draft;
  const w = Math.max(220, Math.min(560, Number(d.style?.customWidth) || 340));
  if (ccWidthRange) ccWidthRange.value = String(w);
  if (ccWidthReadout) ccWidthReadout.textContent = `${w}px`;
  const fill = d.style?.fill || '#ffffff';
  if (ccCardFillInput && /^#[0-9a-f]{6}$/i.test(fill)) ccCardFillInput.value = fill;
  if (ccWinEl) {
    ccWinEl.querySelectorAll('[data-cc-card-fill]').forEach(b => {
      b.classList.toggle('active', (b.dataset.ccCardFill || '').toLowerCase() === fill.toLowerCase());
    });
    ccWinEl.querySelectorAll('[data-cc-zoom]').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.ccZoom) === ccState.zoom);
    });
  }

  const pos = { x: 0, y: 0, width: w, height: 140, branch: 0, depth: 1 };
  ccStageEl.innerHTML = cardMarkup(d, pos, new Set());
  ccStageEl.style.transform = `scale(${ccState.zoom})`;

  const selId = ccResolveSelectableId(d, ccState.selectedBlockId);
  if (selId) {
    const selEl = ccStageEl.querySelector(`[data-inner-block="${CSS.escape(selId)}"]`) || ccStageEl.querySelector(`[data-custom-block="${CSS.escape(selId)}"]`);
    if (selEl) selEl.classList.add('cc-block-selected');
  }
}

function ccRenderInspector() {
  if (!ccInspectorEl || !ccState.draft) return;
  const d = ccState.draft;
  const bid = ccResolveSelectableId(d, ccState.selectedBlockId);
  if (bid && bid !== ccState.selectedBlockId) ccState.selectedBlockId = bid;
  const blk = bid ? d.blocks?.find(b => b.id === bid) : null;

  if (!blk) {
    const st = d.style || {};
    const curShape = st.shape || 'rounded';
    const curBd = st.borderStyle || 'solid';
    const curPad = st.cardPadding || 'normal';
    ccInspectorEl.innerHTML = `
      <div>
        <div class="cc-sec-label"><span>Card Root Surface</span></div>
        <div class="cc-field" style="margin-bottom:8px;">
          <label for="cc-card-title-inp" style="font-size:11px;color:var(--ink-muted);">Card header title (optional)</label>
          <input id="cc-card-title-inp" class="cc-text-input" type="text" value="${escapeHTML(d.title || '')}" placeholder="Leave empty for clean template" data-cc-card-prop="title" />
        </div>
        <div class="cc-sec-label"><span>Shape</span></div>
        <div class="cc-grid-3" style="margin-bottom:10px;">
          ${[['rounded', 'Rounded'], ['sharp', 'Sharp'], ['pill', 'Pill']].map(([v, l]) =>
            `<button type="button" class="cc-chip-btn${curShape === v ? ' active' : ''}" data-cc-card-style="shape" data-cc-val="${v}">${l}</button>`
          ).join('')}
        </div>
        <div class="cc-sec-label"><span>Card border</span></div>
        <div class="cc-grid-3" style="margin-bottom:8px;">
          ${[['none', 'None'], ['solid', 'Solid'], ['dashed', 'Dashed']].map(([v, l]) =>
            `<button type="button" class="cc-chip-btn${curBd === v ? ' active' : ''}" data-cc-card-style="borderStyle" data-cc-val="${v}">${l}</button>`
          ).join('')}
        </div>
        <div class="cc-swatch-row" style="margin-bottom:10px;">
          ${['#d0d5dd', '#2b2f36', '#e98a75', '#2563eb', '#059669'].map(hex =>
            `<button type="button" class="sel-swatch${(st.borderColor || '').toLowerCase() === hex ? ' active' : ''}" data-cc-card-style="borderColor" data-cc-val="${hex}" style="background:${hex};" aria-label="Card border ${hex}"></button>`
          ).join('')}
          <label class="color-custom-wrap" title="Custom card border"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(st.borderColor || '') ? st.borderColor : '#2b2f36'}" data-cc-card-color="borderColor" aria-label="Custom card border" /></label>
        </div>
        <div class="cc-sec-label"><span>Card padding</span></div>
        <div class="cc-grid-3">
          ${[['compact', 'Compact'], ['normal', 'Normal'], ['airy', 'Airy']].map(([v, l]) =>
            `<button type="button" class="cc-chip-btn${curPad === v ? ' active' : ''}" data-cc-card-style="cardPadding" data-cc-val="${v}">${l}</button>`
          ).join('')}
        </div>
      </div>
      <div class="cc-divider"></div>
      <div style="font-size:11px;color:var(--ink-soft);line-height:1.5;">
        Click any container or box on the preview stage (or in Layers) to edit its layout, borders, paper pattern, header, or lock state.
      </div>
    `;
    return;
  }

  const isCtr = blk.kind === 'container' && !isListGroup(blk) && !blk.textBox;
  const isTb = blk.textBox === true || blk.kind === 'textbox' || blk.kind === 'heading';
  const isImg = blk.kind === 'image';
  const curBg = blk.blockBg || '';
  const curBd = blk.blockBorder || 'none';
  const curBdCol = blk.blockBorderColor || '';
  const curRad = blk.blockRadius || 'soft';
  const curPat = blk.blockPattern || 'none';
  const curHdr = blk.containerHeader || 'default';
  const curAcc = blk.containerAccent || '#e98a75';
  const curPad = blk.containerPad || 'normal';
  const curFlow = blk.flow || 'vertical';
  const curOver = blk.overflow === 'scroll' ? 'scroll' : 'grow';

  ccInspectorEl.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
      <span style="font-size:12px;font-weight:700;color:var(--ink);">${isCtr ? 'Container' : (isImg ? 'Image Frame' : (blk.kind === 'heading' ? 'Heading' : (blk.kind === 'table' ? 'Table' : 'Text Box')))}</span>
      <div style="display:flex;gap:4px;">
        <button type="button" class="cc-chip-btn" style="height:24px;padding:0 7px;" data-cc-blk-act="dup">Duplicate</button>
        <button type="button" class="cc-chip-btn danger" style="height:24px;padding:0 7px;" data-cc-blk-act="del">Delete</button>
      </div>
    </div>
    ${isCtr ? `
      <div>
        <div class="cc-sec-label"><span>Layout &amp; lock</span></div>
        <div class="cc-grid-3" style="margin-bottom:6px;">
          <button type="button" class="cc-chip-btn${curFlow === 'vertical' ? ' active' : ''}" data-cc-blk-prop="flow" data-cc-val="vertical">Vertical</button>
          <button type="button" class="cc-chip-btn${curFlow === 'horizontal' ? ' active' : ''}" data-cc-blk-prop="flow" data-cc-val="horizontal">Horizontal</button>
          <button type="button" class="cc-chip-btn${blk.locked ? ' active' : ''}" data-cc-blk-act="toggle-lock">${blk.locked ? '🔒 Locked' : '🔓 Unlock'}</button>
        </div>
        <div class="cc-grid-2">
          <button type="button" class="cc-chip-btn" data-cc-blk-act="add-child">${curFlow === 'horizontal' ? '+ Add Column' : '+ Add Box'}</button>
          <button type="button" class="cc-chip-btn" data-cc-blk-act="ungroup">Ungroup</button>
        </div>
      </div>
      <div>
        <div class="cc-sec-label"><span>Container header</span></div>
        <div class="cc-grid-2" style="margin-bottom:6px;">
          ${[['default', 'Default'], ['hidden', 'Hidden'], ['bar', 'Bar'], ['num-cell', 'Num Cell']].map(([v, l]) =>
            `<button type="button" class="cc-chip-btn${curHdr === v ? ' active' : ''}" data-cc-blk-prop="containerHeader" data-cc-val="${v}">${l}</button>`
          ).join('')}
        </div>
        <div class="cc-field-row" style="margin-bottom:6px;">
          ${curHdr === 'num-cell' ? `<input class="cc-text-input" style="width:52px;flex-shrink:0;" type="text" value="${escapeHTML(blk.containerBadge !== undefined ? blk.containerBadge : '1')}" placeholder="#" data-cc-blk-input="containerBadge" aria-label="Header badge" />` : ''}
          <input class="cc-text-input" type="text" value="${escapeHTML(blk.title || '')}" placeholder="Header label (optional)" data-cc-blk-input="title" aria-label="Container title" />
        </div>
        <div class="cc-swatch-row">
          ${['#e98a75', '#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#2b2f36'].map(hex =>
            `<button type="button" class="sel-swatch${curAcc.toLowerCase() === hex ? ' active' : ''}" data-cc-blk-prop="containerAccent" data-cc-val="${hex}" style="background:${hex};" aria-label="Accent ${hex}"></button>`
          ).join('')}
          <label class="color-custom-wrap" title="Custom accent"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(curAcc) ? curAcc : '#e98a75'}" data-cc-blk-color="containerAccent" aria-label="Custom accent" /></label>
        </div>
      </div>
      <div>
        <div class="cc-sec-label"><span>Padding &amp; dividers</span></div>
        <div class="cc-grid-2" style="margin-bottom:6px;">
          ${[['none', 'None'], ['compact', 'Compact'], ['normal', 'Normal'], ['spacious', 'Spacious']].map(([v, l]) =>
            `<button type="button" class="cc-chip-btn${curPad === v ? ' active' : ''}" data-cc-blk-prop="containerPad" data-cc-val="${v}">${l}</button>`
          ).join('')}
        </div>
        <div class="cc-grid-2">
          <button type="button" class="cc-chip-btn${!blk.containerDividers ? ' active' : ''}" data-cc-blk-bool="containerDividers" data-cc-val="0">Dividers: Off</button>
          <button type="button" class="cc-chip-btn${blk.containerDividers ? ' active' : ''}" data-cc-blk-bool="containerDividers" data-cc-val="1">Split Grid</button>
        </div>
      </div>
    ` : ''}
    ${isTb ? `
      <div>
        <div class="cc-sec-label"><span>Text box sizing</span></div>
        <div class="cc-grid-2" style="margin-bottom:6px;">
          <button type="button" class="cc-chip-btn${curOver === 'grow' ? ' active' : ''}" data-cc-blk-prop="overflow" data-cc-val="grow">Grow</button>
          <button type="button" class="cc-chip-btn${curOver === 'scroll' ? ' active' : ''}" data-cc-blk-prop="overflow" data-cc-val="scroll">Scroll</button>
        </div>
        <div class="cc-field-row" style="margin-bottom:6px;">
          <span style="font-size:11px;color:var(--ink-muted);">Height</span>
          <input class="cc-range" style="flex:1;" type="range" min="28" max="240" step="4" value="${Number(blk.height) || 56}" data-cc-blk-num="height" aria-label="Text box height" />
          <span class="cc-num-readout">${Number(blk.height) || 56}px</span>
        </div>
        <input class="cc-text-input" type="text" value="${escapeHTML(blk.placeholder || '')}" placeholder="Placeholder text…" data-cc-blk-input="placeholder" aria-label="Placeholder text" />
      </div>
    ` : ''}
    ${isImg ? `
      <div>
        <div class="cc-sec-label"><span>Image frame</span></div>
        <div class="cc-grid-2" style="margin-bottom:6px;">
          <button type="button" class="cc-chip-btn" data-cc-blk-act="pick-img">Upload Image</button>
          <button type="button" class="cc-chip-btn" data-cc-blk-act="clear-img">Clear Image</button>
        </div>
        <div class="cc-field-row">
          <span style="font-size:11px;color:var(--ink-muted);">Height</span>
          <input class="cc-range" style="flex:1;" type="range" min="64" max="320" step="6" value="${Number(blk.height) || 140}" data-cc-blk-num="height" aria-label="Image height" />
          <span class="cc-num-readout">${Number(blk.height) || 140}px</span>
        </div>
      </div>
    ` : ''}
    <div class="cc-divider"></div>
    <div>
      <div class="cc-sec-label"><span>Fill / Background</span></div>
      <div class="cc-swatch-row">
        <button type="button" class="sel-swatch sel-swatch-none${curBg === '' ? ' active' : ''}" data-cc-blk-prop="blockBg" data-cc-val="" title="Transparent" aria-label="Transparent fill"></button>
        ${['#ffffff', '#fef9ef', '#fce7f3', '#eff6ff', '#f0fdf4', '#1e2430'].map(hex =>
          `<button type="button" class="sel-swatch${curBg.toLowerCase() === hex ? ' active' : ''}" data-cc-blk-prop="blockBg" data-cc-val="${hex}" style="background:${hex};border:1px solid rgba(15,17,21,0.16);" aria-label="Fill ${hex}"></button>`
        ).join('')}
        <label class="color-custom-wrap" title="Custom fill"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(curBg) ? curBg : '#ffffff'}" data-cc-blk-color="blockBg" aria-label="Custom fill" /></label>
      </div>
    </div>
    <div>
      <div class="cc-sec-label"><span>Border</span></div>
      <div class="cc-grid-3" style="margin-bottom:6px;">
        ${[['none', 'None'], ['subtle', 'Subtle'], ['ink', 'Ink'], ['solid', 'Solid'], ['dashed', 'Dashed']].map(([v, l]) =>
          `<button type="button" class="cc-chip-btn${curBd === v ? ' active' : ''}" data-cc-blk-prop="blockBorder" data-cc-val="${v}">${l}</button>`
        ).join('')}
      </div>
      <div class="cc-swatch-row">
        <button type="button" class="sel-swatch sel-swatch-none${curBdCol === '' ? ' active' : ''}" data-cc-blk-prop="blockBorderColor" data-cc-val="" title="Default border" aria-label="Default border color"></button>
        ${['#2b2f36', '#94a3b8', '#e98a75', '#2563eb', '#059669'].map(hex =>
          `<button type="button" class="sel-swatch${curBdCol.toLowerCase() === hex ? ' active' : ''}" data-cc-blk-prop="blockBorderColor" data-cc-val="${hex}" style="background:${hex};" aria-label="Border ${hex}"></button>`
        ).join('')}
        <label class="color-custom-wrap" title="Custom border"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(curBdCol) ? curBdCol : '#2b2f36'}" data-cc-blk-color="blockBorderColor" aria-label="Custom border color" /></label>
      </div>
    </div>
    <div>
      <div class="cc-sec-label"><span>Corners</span></div>
      <div class="cc-grid-2">
        ${[['sharp', 'Sharp'], ['soft', 'Soft'], ['round', 'Round'], ['pill', 'Pill']].map(([v, l]) =>
          `<button type="button" class="cc-chip-btn${curRad === v ? ' active' : ''}" data-cc-blk-prop="blockRadius" data-cc-val="${v}">${l}</button>`
        ).join('')}
      </div>
    </div>
    ${!isImg ? `
      <div>
        <div class="cc-sec-label"><span>Paper pattern</span></div>
        <div class="cc-grid-2">
          ${[['none', 'Plain'], ['dotgrid', 'Dot Grid'], ['graph', 'Graph'], ['ruled', 'Ruled']].map(([v, l]) =>
            `<button type="button" class="cc-chip-btn${curPat === v ? ' active' : ''}" data-cc-blk-prop="blockPattern" data-cc-val="${v}">${l}</button>`
          ).join('')}
        </div>
      </div>
    ` : ''}
  `;
}

function renderComponentCreator() {
  if (!ccState.draft) return;
  normalizeNode(ccState.draft);
  ccRenderLayers();
  ccRenderStage();
  ccRenderInspector();
}

function ccMoveLayer(key, dir) {
  const d = ccState.draft;
  if (!d) return;
  const parentCtr = parentContainerOf(d, key);
  const list = parentCtr ? parentCtr.children : effectiveBlockOrder(d);
  const idx = list.indexOf(key);
  if (idx < 0) return;
  const nextIdx = idx + dir;
  if (nextIdx < 0 || nextIdx >= list.length) return;
  if (!parentCtr && list[nextIdx] === 'head') return;
  [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
  if (!parentCtr) d.blockOrder = list;
  renderComponentCreator();
}

function ccToggleColumn(key) {
  const d = ccState.draft;
  if (!d) return;
  const inRow = d.rows?.find(r => r.cols.some(c => c.keys.includes(key)));
  if (inRow) {
    placeBlock(d, key, inRow.id, 'below');
    renderComponentCreator();
    return;
  }
  const parentCtr = parentContainerOf(d, key);
  const list = parentCtr ? parentCtr.children : effectiveBlockOrder(d).filter(k => k !== 'head');
  const idx = list.indexOf(key);
  const neighbor = idx > 0 ? list[idx - 1] : list[idx + 1];
  if (neighbor && neighbor !== key) {
    placeBlock(d, key, neighbor, 'right');
    renderComponentCreator();
  }
}

function ccDuplicateBlock(key) {
  const d = ccState.draft;
  if (!d) return;
  const src = d.blocks?.find(b => b.id === key);
  if (!src) return;
  const collectIds = new Set();
  const gather = id => {
    if (collectIds.has(id)) return;
    collectIds.add(id);
    const b = d.blocks?.find(x => x.id === id);
    if (b && Array.isArray(b.children)) b.children.forEach(gather);
    const r = d.rows?.find(x => x.id === id);
    if (r) r.cols.forEach(c => c.keys.forEach(gather));
  };
  gather(key);
  const subBlocks = (d.blocks || []).filter(b => collectIds.has(b.id));
  const subRows = (d.rows || []).filter(r => collectIds.has(r.id));
  const { blocks, rows, idMap } = cloneBlocksAndRowsWithFreshIds(subBlocks, subRows, []);
  const newRootId = idMap.get(key);
  if (!newRootId) return;
  d.blocks.push(...blocks);
  d.rows = [...(d.rows || []), ...rows];
  const parentCtr = parentContainerOf(d, key);
  if (parentCtr) {
    const idx = parentCtr.children.indexOf(key);
    parentCtr.children.splice(idx >= 0 ? idx + 1 : parentCtr.children.length, 0, newRootId);
  } else {
    const order = effectiveBlockOrder(d);
    const idx = order.indexOf(key);
    order.splice(idx >= 0 ? idx + 1 : order.length, 0, newRootId);
    d.blockOrder = order;
  }
  ccState.selectedBlockId = newRootId;
  renderComponentCreator();
}

function ccDeleteBlock(key) {
  const d = ccState.draft;
  if (!d) return;
  const rowIdx = (d.rows || []).findIndex(r => r.id === key);
  if (rowIdx >= 0) {
    const row = d.rows[rowIdx];
    const keys = row.cols.flatMap(c => c.keys);
    const parentCtr = parentContainerOf(d, key);
    if (parentCtr) {
      const ci = parentCtr.children.indexOf(key);
      parentCtr.children.splice(ci, 1, ...keys);
    } else {
      const order = effectiveBlockOrder(d);
      const oi = order.indexOf(key);
      order.splice(oi, 1, ...keys);
      d.blockOrder = order;
    }
    d.rows.splice(rowIdx, 1);
    if (ccState.selectedBlockId === key) ccState.selectedBlockId = keys[0] || null;
    renderComponentCreator();
    return;
  }
  const blk = d.blocks?.find(b => b.id === key);
  if (!blk) return;
  if (blk.kind === 'container' && Array.isArray(blk.children) && blk.children.length) {
    // Delete container and its children cleanly
    const toRemove = new Set();
    const walk = id => {
      if (toRemove.has(id)) return;
      toRemove.add(id);
      const b = d.blocks?.find(x => x.id === id);
      if (b && Array.isArray(b.children)) b.children.forEach(walk);
      const r = d.rows?.find(x => x.id === id);
      if (r) r.cols.forEach(c => c.keys.forEach(walk));
    };
    walk(key);
    detachBlockFromContainersAndRows(d, key);
    d.blocks = (d.blocks || []).filter(b => !toRemove.has(b.id));
    d.rows = (d.rows || []).filter(r => !toRemove.has(r.id));
    d.blockOrder = effectiveBlockOrder(d).filter(k => !toRemove.has(k));
  } else {
    detachBlockFromContainersAndRows(d, key);
    d.blocks = (d.blocks || []).filter(b => b.id !== key);
    d.blockOrder = effectiveBlockOrder(d).filter(k => k !== key);
  }
  if (ccState.selectedBlockId === key) ccState.selectedBlockId = d.blocks?.[d.blocks.length - 1]?.id || null;
  renderComponentCreator();
}

function ccUngroupContainer(key) {
  const d = ccState.draft;
  if (!d) return;
  const blk = d.blocks?.find(b => b.id === key && b.kind === 'container');
  if (!blk) return;
  const kids = [...(blk.children || [])];
  const parentCtr = parentContainerOf(d, key);
  if (parentCtr) {
    const idx = parentCtr.children.indexOf(key);
    parentCtr.children.splice(idx, 1, ...kids);
  } else {
    const order = effectiveBlockOrder(d);
    const idx = order.indexOf(key);
    if (idx >= 0) order.splice(idx, 1, ...kids);
    else order.push(...kids);
    d.blockOrder = order;
  }
  d.blocks = (d.blocks || []).filter(b => b.id !== key);
  ccState.selectedBlockId = kids[0] || null;
  renderComponentCreator();
}

function ccAddBlock(kind) {
  const d = ccState.draft;
  if (!d) return;
  const selBlk = ccState.selectedBlockId ? d.blocks?.find(b => b.id === ccState.selectedBlockId) : null;
  const targetCtr = selBlk && selBlk.kind === 'container' && !isListGroup(selBlk) && !selBlk.textBox ? selBlk : null;
  const dropTarget = targetCtr ? { containerId: targetCtr.id } : -1;
  let newKey = null;
  if (kind === 'split-grid') newKey = insertCardItem(d, { kind: 'split-grid' }, dropTarget, false);
  else if (kind === 'row') newKey = insertCardItem(d, { kind: 'row' }, dropTarget, false);
  else if (kind === 'table') newKey = insertCardItem(d, { kind: 'table', value: 'basic' }, dropTarget, false);
  else newKey = insertCardItem(d, { kind: 'custom-block', blockKind: kind }, dropTarget, false);
  if (newKey) ccState.selectedBlockId = newKey;
  renderComponentCreator();
}

// ---------- Wire Toolbar Trigger, My Library Drawer Events, and Component Creator Window Gestures ----------
if (btnComponentCreator) {
  btnComponentCreator.addEventListener('click', e => {
    e.stopPropagation();
    if (isComponentCreatorOpen()) closeComponentCreator();
    else openComponentCreator();
  });
}

if (elementsDrawer) {
  elementsDrawer.addEventListener('click', e => {
    const jumpBtn = e.target.closest('[data-el-jump-mine]');
    if (jumpBtn) {
      e.stopPropagation();
      myLibUiState.kindFilter = jumpBtn.dataset.elJumpMine || 'all';
      setElementsDrawerTab('mine');
      renderMyLibraryPane();
      return;
    }
    const kindBtn = e.target.closest('[data-mylib-kind]');
    if (kindBtn) {
      e.stopPropagation();
      myLibUiState.kindFilter = kindBtn.dataset.mylibKind;
      renderMyLibraryPane();
      return;
    }
    const folderBtn = e.target.closest('[data-mylib-folder]');
    if (folderBtn) {
      e.stopPropagation();
      myLibUiState.folderId = folderBtn.dataset.mylibFolder;
      myLibUiState.renamingFolderId = null;
      renderMyLibraryPane();
      return;
    }
    const actBtn = e.target.closest('[data-mylib-act]');
    if (actBtn) {
      e.stopPropagation();
      const act = actBtn.dataset.mylibAct;
      if (act === 'open-creator') {
        openComponentCreator({ saveKind: myLibUiState.kindFilter === 'card' ? 'card' : 'component' });
      } else if (act === 'start-new-folder') {
        myLibUiState.creatingFolder = true;
        renderMyLibraryPane();
        setTimeout(() => $('#mylib-new-folder-input')?.focus(), 10);
      } else if (act === 'cancel-new-folder') {
        myLibUiState.creatingFolder = false;
        renderMyLibraryPane();
      } else if (act === 'commit-new-folder') {
        const val = $('#mylib-new-folder-input')?.value || '';
        const created = createUserLibraryFolder(val);
        myLibUiState.creatingFolder = false;
        if (created) {
          myLibUiState.folderId = created.id;
          toast(`Created folder "${created.name}"`);
        }
        renderMyLibraryPane();
      } else if (act === 'start-rename-folder') {
        myLibUiState.renamingFolderId = actBtn.dataset.folderId;
        renderMyLibraryPane();
        setTimeout(() => $('#mylib-rename-folder-input')?.focus(), 10);
      } else if (act === 'cancel-rename-folder') {
        myLibUiState.renamingFolderId = null;
        renderMyLibraryPane();
      } else if (act === 'commit-rename-folder') {
        const fid = actBtn.dataset.folderId;
        const val = $('#mylib-rename-folder-input')?.value || '';
        if (renameUserLibraryFolder(fid, val)) toast('Renamed folder');
        myLibUiState.renamingFolderId = null;
        renderMyLibraryPane();
      } else if (act === 'delete-folder') {
        const fid = actBtn.dataset.folderId;
        if (deleteUserLibraryFolder(fid)) toast('Folder deleted — items moved to General');
        renderMyLibraryPane();
      } else if (act === 'edit-item') {
        const item = getUserLibraryItem(actBtn.dataset.itemId);
        if (item) openComponentCreator({ fromTemplate: item });
      } else if (act === 'dup-item') {
        const copy = duplicateUserLibraryItem(actBtn.dataset.itemId);
        if (copy) toast(`Duplicated "${copy.name}"`);
      } else if (act === 'del-item') {
        const item = getUserLibraryItem(actBtn.dataset.itemId);
        if (item && deleteUserLibraryItem(item.id)) toast(`Deleted "${item.name}"`);
      }
    }
  });

  elementsDrawer.addEventListener('input', e => {
    if (e.target.id === 'mylib-search-input') {
      myLibUiState.search = e.target.value;
      const caret = e.target.selectionStart;
      renderMyLibraryPane();
      const inp = $('#mylib-search-input');
      if (inp) { inp.focus(); try { inp.setSelectionRange(caret, caret); } catch (_) {} }
    }
  });

  elementsDrawer.addEventListener('change', e => {
    const moveSel = e.target.closest('[data-mylib-move-item]');
    if (moveSel) {
      const id = moveSel.dataset.mylibMoveItem;
      const fid = moveSel.value;
      if (moveUserLibraryItem(id, fid)) {
        toast(`Moved to "${getUserLibraryFolderName(fid)}"`);
      }
    }
  });

  elementsDrawer.addEventListener('keydown', e => {
    if (e.target.id === 'mylib-new-folder-input') {
      if (e.key === 'Enter') {
        e.preventDefault();
        const created = createUserLibraryFolder(e.target.value);
        myLibUiState.creatingFolder = false;
        if (created) myLibUiState.folderId = created.id;
        renderMyLibraryPane();
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        myLibUiState.creatingFolder = false;
        renderMyLibraryPane();
      }
    } else if (e.target.id === 'mylib-rename-folder-input') {
      if (e.key === 'Enter') {
        e.preventDefault();
        renameUserLibraryFolder(myLibUiState.renamingFolderId, e.target.value);
        myLibUiState.renamingFolderId = null;
        renderMyLibraryPane();
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        myLibUiState.renamingFolderId = null;
        renderMyLibraryPane();
      }
    }
  });
}

if (ccWinEl) {
  // Prevent canvas interactions from firing through the studio window
  ccWinEl.addEventListener('pointerdown', e => e.stopPropagation());
  ccWinEl.addEventListener('click', e => e.stopPropagation());

  // Dragging the floating window via titlebar
  let ccGesture = null;
  if (ccTitlebarEl) {
    ccTitlebarEl.addEventListener('dblclick', e => {
      if (e.target.closest('button, input, select')) return;
      setCcFullscreen(!ccState.fullscreen);
    });
    ccTitlebarEl.addEventListener('pointerdown', e => {
      if (e.button !== 0 || ccState.fullscreen) return;
      if (e.target.closest('button, input, select')) return;
      e.preventDefault();
      const rect = ccWinEl.getBoundingClientRect();
      ccGesture = {
        mode: 'drag',
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originLeft: rect.left,
        originTop: rect.top,
        originWidth: rect.width,
        originHeight: rect.height
      };
      ccWinEl.classList.add('is-dragging');
    });
  }

  // Resizing the floating window via edge/corner handles
  ccWinEl.querySelectorAll('[data-cc-resize]').forEach(handle => {
    handle.addEventListener('pointerdown', e => {
      if (e.button !== 0 || ccState.fullscreen) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = ccWinEl.getBoundingClientRect();
      ccGesture = {
        mode: 'resize',
        edge: handle.dataset.ccResize,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originLeft: rect.left,
        originTop: rect.top,
        originWidth: rect.width,
        originHeight: rect.height
      };
      ccWinEl.classList.add('is-resizing');
    });
  });

  window.addEventListener('pointermove', e => {
    if (!ccGesture || e.pointerId !== ccGesture.pointerId) return;
    const dx = e.clientX - ccGesture.startX;
    const dy = e.clientY - ccGesture.startY;
    if (ccGesture.mode === 'drag') {
      applyCcRect({
        left: ccGesture.originLeft + dx,
        top: ccGesture.originTop + dy,
        width: ccGesture.originWidth,
        height: ccGesture.originHeight
      });
    } else if (ccGesture.mode === 'resize') {
      const edge = ccGesture.edge;
      const nextW = (edge === 'e' || edge === 'se') ? ccGesture.originWidth + dx : ccGesture.originWidth;
      const nextH = (edge === 's' || edge === 'se') ? ccGesture.originHeight + dy : ccGesture.originHeight;
      applyCcRect({
        left: ccGesture.originLeft,
        top: ccGesture.originTop,
        width: nextW,
        height: nextH
      });
    }
  });

  const endCcGesture = () => {
    if (!ccGesture) return;
    ccGesture = null;
    ccWinEl.classList.remove('is-dragging', 'is-resizing');
  };
  window.addEventListener('pointerup', endCcGesture);
  window.addEventListener('pointercancel', endCcGesture);
  window.addEventListener('resize', () => {
    if (ccState.open && !ccState.fullscreen && ccState.floatRect) applyCcRect(ccState.floatRect);
  });

  // Top Header Buttons
  $('#cc-btn-close')?.addEventListener('click', () => closeComponentCreator());
  ccExpandBtn?.addEventListener('click', () => setCcFullscreen(!ccState.fullscreen));
  $('#cc-btn-load-selected')?.addEventListener('click', () => {
    const n = node(selectedId) || rootNode();
    if (!n) return;
    ccState.editingTemplateId = null;
    ccState.draft = cloneDraftFromNode(n);
    ccState.selectedBlockId = ccCollectLayers(ccState.draft)[0]?.key || null;
    if (ccNameInput) ccNameInput.value = `${(n.title || 'Card').trim()} Template`;
    renderComponentCreator();
    toast(`Loaded "${n.title || 'card'}" into Component Creator`);
  });

  // Left Pane: Presets, Add Blocks, Layers Tree
  ccWinEl.addEventListener('click', e => {
    const presetBtn = e.target.closest('[data-cc-preset]');
    if (presetBtn) {
      const pid = presetBtn.dataset.ccPreset;
      ccState.editingTemplateId = null;
      if (pid === 'selected-card') {
        const n = node(selectedId) || rootNode();
        ccState.draft = cloneDraftFromNode(n);
      } else {
        ccState.draft = createComponentPresetDraft(pid);
      }
      ccState.selectedBlockId = ccCollectLayers(ccState.draft)[0]?.key || null;
      renderComponentCreator();
      return;
    }

    const addBtn = e.target.closest('[data-cc-add]');
    if (addBtn) {
      ccAddBlock(addBtn.dataset.ccAdd);
      return;
    }

    const layerAct = e.target.closest('[data-cc-layer-act]');
    if (layerAct) {
      const act = layerAct.dataset.ccLayerAct;
      const key = layerAct.dataset.ccKey;
      if (act === 'up') ccMoveLayer(key, -1);
      else if (act === 'down') ccMoveLayer(key, 1);
      else if (act === 'col') ccToggleColumn(key);
      else if (act === 'dup') ccDuplicateBlock(key);
      else if (act === 'del') ccDeleteBlock(key);
      else if (act === 'lock') {
        const blk = ccState.draft?.blocks?.find(b => b.id === key);
        if (blk) { blk.locked = !blk.locked; renderComponentCreator(); }
      }
      return;
    }

    const layerSel = e.target.closest('[data-cc-layer-select]');
    if (layerSel) {
      ccState.selectedBlockId = layerSel.dataset.ccLayerSelect;
      renderComponentCreator();
      return;
    }

    const zoomBtn = e.target.closest('[data-cc-zoom]');
    if (zoomBtn) {
      ccState.zoom = Number(zoomBtn.dataset.ccZoom) || 1;
      ccRenderStage();
      return;
    }

    const cardFillBtn = e.target.closest('[data-cc-card-fill]');
    if (cardFillBtn && ccState.draft) {
      ccState.draft.style = ccState.draft.style || {};
      ccState.draft.style.fill = cardFillBtn.dataset.ccCardFill;
      ccRenderStage();
      return;
    }

    const saveKindBtn = e.target.closest('[data-cc-save-kind]');
    if (saveKindBtn) {
      setCcSaveKind(saveKindBtn.dataset.ccSaveKind);
      return;
    }
  });

  $('#cc-btn-select-root')?.addEventListener('click', () => {
    ccState.selectedBlockId = null;
    renderComponentCreator();
  });

  // Center Stage: Width slider, Card fill picker, Live click-to-select & inline text editing
  ccWidthRange?.addEventListener('input', e => {
    if (!ccState.draft) return;
    ccState.draft.style = ccState.draft.style || {};
    ccState.draft.style.customWidth = Number(e.target.value) || 340;
    ccRenderStage();
  });
  ccCardFillInput?.addEventListener('input', e => {
    if (!ccState.draft) return;
    ccState.draft.style = ccState.draft.style || {};
    ccState.draft.style.fill = e.target.value;
    ccRenderStage();
  });

  if (ccStageEl) {
    ccStageEl.addEventListener('click', e => {
      if (e.target.closest('[contenteditable="true"]')) {
        const host = e.target.closest('[data-textbox-id]') || e.target.closest('[data-inner-block]');
        const rawId = host?.dataset?.textboxId || host?.dataset?.innerBlock || null;
        const resolvedId = ccResolveSelectableId(ccState.draft, rawId);
        if (resolvedId && resolvedId !== ccState.selectedBlockId) {
          ccState.selectedBlockId = resolvedId;
          ccRenderLayers();
          ccRenderInspector();
          ccStageEl.querySelectorAll('.cc-block-selected').forEach(el => el.classList.remove('cc-block-selected'));
          const visHost = ccStageEl.querySelector(`[data-inner-block="${CSS.escape(resolvedId)}"]`) || host;
          if (visHost) visHost.classList.add('cc-block-selected');
        }
        return;
      }
      const imgEmpty = e.target.closest('[data-custom-kind="image"]');
      if (imgEmpty && ccState.draft) {
        const bid = imgEmpty.dataset.customBlock;
        if (bid) {
          ccState.selectedBlockId = bid;
          renderComponentCreator();
          return;
        }
      }
      const tbWrapEl = e.target.closest('[data-textbox-id]');
      if (tbWrapEl && tbWrapEl.dataset.textboxId) {
        ccState.selectedBlockId = ccResolveSelectableId(ccState.draft, tbWrapEl.dataset.textboxId);
        renderComponentCreator();
        return;
      }
      const blkEl = e.target.closest('[data-inner-block]');
      if (blkEl && blkEl.dataset.innerBlock && blkEl.dataset.innerBlock !== 'head') {
        ccState.selectedBlockId = ccResolveSelectableId(ccState.draft, blkEl.dataset.innerBlock);
        renderComponentCreator();
      } else {
        ccState.selectedBlockId = null;
        renderComponentCreator();
      }
    });

    ccStageEl.addEventListener('input', e => {
      if (!ccState.draft) return;
      const tbEd = e.target.closest('[data-textbox-editor]');
      if (tbEd) {
        const blk = ccState.draft.blocks?.find(b => b.id === tbEd.dataset.textboxEditor);
        if (blk) {
          blk.text = tbEd.innerText || '';
          blk.html = sanitizeInlineHTML(tbEd.innerHTML || '');
          tbEd.classList.toggle('has-text', Boolean(blk.text.trim()));
          ccRenderLayers();
        }
        return;
      }
      const ctrTitle = e.target.closest('[data-container-title]');
      if (ctrTitle) {
        const blk = ccState.draft.blocks?.find(b => b.id === ctrTitle.dataset.containerTitle);
        if (blk) {
          blk.title = ctrTitle.textContent || '';
          ccRenderLayers();
        }
        return;
      }
      const ctrBadge = e.target.closest('[data-container-badge]');
      if (ctrBadge) {
        const blk = ccState.draft.blocks?.find(b => b.id === ctrBadge.dataset.containerBadge);
        if (blk) blk.containerBadge = ctrBadge.textContent || '';
      }
    });
  }

  // Right Inspector interactions
  if (ccInspectorEl) {
    ccInspectorEl.addEventListener('click', e => {
      if (!ccState.draft) return;
      const cardStyleBtn = e.target.closest('[data-cc-card-style]');
      if (cardStyleBtn) {
        ccState.draft.style = ccState.draft.style || {};
        ccState.draft.style[cardStyleBtn.dataset.ccCardStyle] = cardStyleBtn.dataset.ccVal;
        if (cardStyleBtn.dataset.ccCardStyle === 'borderStyle' && cardStyleBtn.dataset.ccVal !== 'none' && !ccState.draft.style.borderWidth) {
          ccState.draft.style.borderWidth = 1.5;
        }
        renderComponentCreator();
        return;
      }

      const bid = ccResolveSelectableId(ccState.draft, ccState.selectedBlockId);
      const blk = bid ? ccState.draft.blocks?.find(b => b.id === bid) : null;
      if (!blk) return;

      const propBtn = e.target.closest('[data-cc-blk-prop]');
      if (propBtn) {
        blk[propBtn.dataset.ccBlkProp] = propBtn.dataset.ccVal;
        renderComponentCreator();
        return;
      }
      const boolBtn = e.target.closest('[data-cc-blk-bool]');
      if (boolBtn) {
        blk[boolBtn.dataset.ccBlkBool] = boolBtn.dataset.ccVal === '1';
        renderComponentCreator();
        return;
      }
      const actBtn = e.target.closest('[data-cc-blk-act]');
      if (actBtn) {
        const a = actBtn.dataset.ccBlkAct;
        if (a === 'dup') ccDuplicateBlock(bid);
        else if (a === 'del') ccDeleteBlock(bid);
        else if (a === 'ungroup') ccUngroupContainer(bid);
        else if (a === 'toggle-lock') { blk.locked = !blk.locked; renderComponentCreator(); }
        else if (a === 'add-child') {
          if (blk.flow === 'horizontal' && blk.containerDividers) {
            const tb = createCustomBlockObj('textbox');
            tb.placeholder = '';
            tb.height = 66;
            tb.blockPattern = 'dotgrid';
            tb.blockBorder = 'none';
            const col = createCustomBlockObj('container');
            col.title = '';
            col.flow = 'vertical';
            col.blockBorder = 'none';
            col.containerPad = 'none';
            col.containerHeader = 'num-cell';
            col.containerBadge = String((blk.children || []).length + 1);
            col.containerAccent = '#e98a75';
            col.children = [tb.id];
            ccState.draft.blocks.push(tb, col);
            blk.children = [...(blk.children || []), col.id];
            ccState.selectedBlockId = col.id;
          } else {
            const tb = createCustomBlockObj('textbox');
            ccState.draft.blocks.push(tb);
            blk.children = [...(blk.children || []), tb.id];
            ccState.selectedBlockId = tb.id;
          }
          renderComponentCreator();
        } else if (a === 'pick-img') {
          ccState.pendingImageBlockId = bid;
          ccImageInput?.click();
        } else if (a === 'clear-img') {
          blk.src = '';
          renderComponentCreator();
        }
      }
    });

    ccInspectorEl.addEventListener('input', e => {
      if (!ccState.draft) return;
      if (e.target.dataset.ccCardProp === 'title') {
        ccState.draft.title = e.target.value;
        ccRenderStage();
        return;
      }
      if (e.target.dataset.ccCardColor) {
        ccState.draft.style = ccState.draft.style || {};
        ccState.draft.style[e.target.dataset.ccCardColor] = e.target.value;
        ccRenderStage();
        return;
      }
      const bid = ccResolveSelectableId(ccState.draft, ccState.selectedBlockId);
      const blk = bid ? ccState.draft.blocks?.find(b => b.id === bid) : null;
      if (!blk) return;
      if (e.target.dataset.ccBlkInput) {
        blk[e.target.dataset.ccBlkInput] = e.target.value;
        ccRenderStage();
        ccRenderLayers();
      } else if (e.target.dataset.ccBlkColor) {
        blk[e.target.dataset.ccBlkColor] = e.target.value;
        ccRenderStage();
      } else if (e.target.dataset.ccBlkNum) {
        blk[e.target.dataset.ccBlkNum] = Number(e.target.value) || 56;
        const ro = e.target.parentElement?.querySelector('.cc-num-readout');
        if (ro) ro.textContent = `${blk[e.target.dataset.ccBlkNum]}px`;
        ccRenderStage();
      }
    });
  }

  // Image file picker inside Creator
  ccImageInput?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    const bid = ccState.pendingImageBlockId;
    ccImageInput.value = '';
    if (!file || !bid || !ccState.draft) return;
    const reader = new FileReader();
    reader.onload = () => {
      const blk = ccState.draft?.blocks?.find(b => b.id === bid);
      if (blk && typeof reader.result === 'string') {
        blk.src = reader.result;
        renderComponentCreator();
      }
    };
    reader.readAsDataURL(file);
  });

  // Footer: Inline New Folder, Open My Library, Apply to Card, Save to Library
  const newFolderBtn = $('#cc-btn-new-folder');
  const newFolderWrap = $('#cc-new-folder-wrap');
  const newFolderInput = $('#cc-new-folder-input');
  const showCcNewFolder = show => {
    if (newFolderWrap) newFolderWrap.style.display = show ? 'inline-flex' : 'none';
    if (newFolderBtn) newFolderBtn.style.display = show ? 'none' : '';
    if (show && newFolderInput) { newFolderInput.value = ''; newFolderInput.focus(); }
  };
  newFolderBtn?.addEventListener('click', () => showCcNewFolder(true));
  $('#cc-new-folder-cancel')?.addEventListener('click', () => showCcNewFolder(false));
  const commitCcNewFolder = () => {
    const f = createUserLibraryFolder(newFolderInput?.value || '');
    if (f) {
      syncCcFolderSelect(f.id);
      toast(`Created folder "${f.name}"`);
    }
    showCcNewFolder(false);
  };
  $('#cc-new-folder-ok')?.addEventListener('click', commitCcNewFolder);
  newFolderInput?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); commitCcNewFolder(); }
    else if (e.key === 'Escape') { e.stopPropagation(); showCcNewFolder(false); }
  });

  $('#cc-btn-open-library')?.addEventListener('click', () => {
    closeComponentCreator();
    openElementsDrawerTab('mine');
  });

  $('#cc-btn-apply')?.addEventListener('click', () => {
    if (!ccState.draft) return;
    const target = node(selectedId) || rootNode();
    if (!target) return;
    pushHistory();
    applyCreatorDraftToNode(target, ccState.draft);
    delete measuredHeights[target.id];
    layout();
    persist();
    render();
    toast(`Applied layout to "${target.title || 'selected card'}"`);
  });

  $('#cc-btn-save')?.addEventListener('click', () => {
    if (!ccState.draft) return;
    const name = (ccNameInput?.value || '').trim();
    if (!name) {
      toast('Enter a template name before saving');
      ccNameInput?.focus();
      return;
    }
    const folderId = ccFolderSelect?.value || userLibrary.folders[0]?.id || 'folder_general';
    const saved = saveUserLibraryTemplate({
      id: ccState.editingTemplateId,
      name,
      kind: ccState.saveKind,
      folderId,
      draft: ccState.draft
    });
    if (saved) {
      ccState.editingTemplateId = saved.id;
      const typeLabel = saved.kind === 'card' ? 'card template' : 'component';
      toast(`Saved "${saved.name}" as ${typeLabel} in ${getUserLibraryFolderName(saved.folderId)}`);
    }
  });
}

