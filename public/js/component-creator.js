// =================================================================================================
// PERSONAL TEMPLATE LIBRARY UI ("My Library") & FOCUSED COMPONENT CREATOR STUDIO CONTROLLER
// =================================================================================================
function renderMyLibraryPane(targetPane = null) {
  const pane = targetPane || $('#el-pane-templates-mine') || $('#el-pane-mine');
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
// FOCUSED COMPONENT CREATOR STUDIO (Canvas-Level Single-Card Editor, Zero Sidebars)
// =================================================================================================
const btnComponentCreator = $('#btn-component-creator');
const studioSubtoolbarEl = $('#studio-subtoolbar');
const studioBackBtn = $('#btn-studio-back');
const studioParentMapBtn = $('#studio-parent-map');
const studioNameInput = $('#studio-name-input');
const studioStartersBtn = $('#btn-studio-starters');
const studioStartersPopover = $('#studio-starters-popover');
const studioPaperBtn = $('#btn-studio-paper');
const studioPaperPopover = $('#studio-paper-popover');
const studioApplyBtn = $('#btn-studio-apply');
const studioSavePopBtn = $('#btn-studio-save-pop');
const studioSavePopover = $('#studio-save-popover');
const studioSaveNameInput = $('#studio-save-name');
const studioFolderSelect = $('#studio-folder-select');
const studioNewFolderBtn = $('#btn-studio-new-folder');
const studioNewFolderRow = $('#studio-new-folder-row');
const studioNewFolderInput = $('#studio-new-folder-input');
const studioNewFolderOkBtn = $('#btn-studio-new-folder-ok');
const studioSaveCommitBtn = $('#btn-studio-save-commit');
const studioOpenLibBtn = $('#btn-studio-open-library');

const STUDIO_PRESET_NAMES = {
  blank: 'Custom Component',
  'split-grid': 'Split Grid Component',
  'story-card': 'Story Card',
  'two-col': '2-Col Split',
  'ruled-note': 'Ruled Note'
};

const studioState = {
  open: false,
  saveKind: 'component', // 'component' | 'card'
  editingTemplateId: null,
  name: 'Custom Component',
  activePreset: 'blank',
  savedSession: null // { nodes, history, future, selectedId, selectedIds, measuredHeights, pan, panelTargetMode, editScope, sourceNodeId }
};

function isComponentCreatorOpen() {
  return Boolean(studioState.open);
}

function syncCcFolderSelect(selectFolderId = null) {
  if (!studioFolderSelect) return;
  const cur = selectFolderId || studioFolderSelect.value || userLibrary.folders[0]?.id || 'folder_general';
  studioFolderSelect.innerHTML = userLibrary.folders.map(f =>
    `<option value="${escapeHTML(f.id)}">${escapeHTML(f.name)}</option>`
  ).join('');
  studioFolderSelect.value = userLibrary.folders.some(f => f.id === cur) ? cur : (userLibrary.folders[0]?.id || 'folder_general');
}

function setStudioSaveKind(kind) {
  studioState.saveKind = kind === 'card' ? 'card' : 'component';
  if (!studioSavePopover) return;
  studioSavePopover.querySelectorAll('[data-studio-save-kind]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.studioSaveKind === studioState.saveKind);
  });
}

function setStudioName(nextName, { syncCrumb = true, syncSave = true } = {}) {
  const clean = typeof nextName === 'string' ? nextName : 'Custom Component';
  studioState.name = clean;
  if (syncCrumb && studioNameInput && document.activeElement !== studioNameInput) {
    studioNameInput.value = clean;
  }
  if (syncSave && studioSaveNameInput && document.activeElement !== studioSaveNameInput) {
    studioSaveNameInput.value = clean;
  }
}

function findStudioTargetMapNode() {
  const list = studioState.savedSession?.nodes;
  if (!Array.isArray(list) || !list.length) return null;
  const sid = studioState.savedSession.sourceNodeId || studioState.savedSession.selectedId;
  return (sid && node(sid, list)) || rootNode(list);
}

function makeStudioCardFromDraft(draft) {
  const card = structuredClone(draft || createComponentPresetDraft('split-grid'));
  card.id = '__studio_card__';
  card.parent = null;
  card._studioCard = true;
  normalizeNode(card);
  return card;
}

function makeStudioCardFromTemplate(tplItem) {
  const d = tplItem?.data || {};
  const card = {
    id: '__studio_card__',
    parent: null,
    _studioCard: true,
    title: typeof d.title === 'string' ? d.title : '',
    subtitle: '',
    content: null,
    style: {
      ...(d.style || {}),
      customWidth: d.width || d.style?.customWidth || 340
    },
    blocks: structuredClone(d.blocks || []),
    rows: structuredClone(d.rows || []),
    blockOrder: structuredClone(d.blockOrder || ['head'])
  };
  normalizeNode(card);
  return card;
}

function syncStudioChrome() {
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('is-studio-mode', studioState.open);
  }
  if (studioSubtoolbarEl) {
    studioSubtoolbarEl.classList.toggle('open', studioState.open);
    studioSubtoolbarEl.setAttribute('aria-hidden', studioState.open ? 'false' : 'true');
  }
  if (btnComponentCreator) {
    btnComponentCreator.setAttribute('aria-expanded', studioState.open ? 'true' : 'false');
    btnComponentCreator.classList.toggle('active', studioState.open);
  }
  if (studioParentMapBtn) {
    const m = activeMap();
    studioParentMapBtn.textContent = (m && m.name) ? m.name : 'Mind Map';
  }
  if (studioStartersPopover) {
    studioStartersPopover.querySelectorAll('[data-studio-preset]').forEach(btn => {
      btn.classList.toggle('active', Boolean(studioState.activePreset && btn.dataset.studioPreset === studioState.activePreset));
    });
  }
  if (studioApplyBtn) {
    const target = findStudioTargetMapNode();
    const lbl = target && target.title && target.title.trim()
      ? `Apply to "${target.title.trim().slice(0, 22)}"`
      : 'Apply to map card';
    studioApplyBtn.setAttribute('data-tip', lbl);
    studioApplyBtn.setAttribute('aria-label', lbl);
  }
}

function centerStudioCard() {
  if (typeof cancelCameraPanAnim === 'function') cancelCameraPanAnim();
  const vp = $('#viewport');
  const card = nodes[0];
  const pos = card && positions[card.id];
  if (!vp || !pos || !vp.getBoundingClientRect) return;
  const rect = vp.getBoundingClientRect();
  const topInset = 136;
  const bottomInset = 92;
  const availW = Math.max(220, rect.width - 80);
  const availH = Math.max(180, rect.height - topInset - bottomInset);
  const fitScale = Math.min(1, availW / Math.max(1, pos.width), availH / Math.max(1, pos.height));
  pan.scale = Number(Math.max(0.45, fitScale).toFixed(3));
  const centerY = topInset + availH / 2;
  pan.x = rect.width / 2 - (pos.x + pos.width / 2) * pan.scale;
  pan.y = centerY - (pos.y + pos.height / 2) * pan.scale;
  updateStageTransform();
  if (typeof positionFloatBar === 'function') positionFloatBar();
}

function openStudioSavePopover({ focusName = false } = {}) {
  if (!studioSavePopover || !studioSavePopBtn) return;
  if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
  if (typeof commitNoteEdit === 'function') commitNoteEdit(true);
  syncCcFolderSelect();
  setStudioSaveKind(studioState.saveKind);
  if (studioNewFolderRow) studioNewFolderRow.style.display = 'none';
  if (studioSaveNameInput) {
    studioSaveNameInput.value = (studioNameInput?.value || studioState.name || 'Custom Component').trim() || 'Custom Component';
  }
  openDropdownAnchored('studio-save-popover', studioSavePopBtn);
  if (focusName && studioSaveNameInput) {
    setTimeout(() => {
      studioSaveNameInput.focus();
      studioSaveNameInput.select();
    }, 30);
  }
}

function openComponentCreator({ fromNode = null, fromTemplate = null, preset = null, saveKind = null, focusName = false } = {}) {
  if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
  if (typeof commitNoteEdit === 'function') commitNoteEdit(true);
  if (typeof hideTextSelectionToolbar === 'function') hideTextSelectionToolbar();
  if (typeof clearStructuralSelection === 'function') clearStructuralSelection();
  closeOverlays();

  const wasOpen = studioState.open;
  if (!wasOpen) {
    studioState.savedSession = {
      nodes,
      history,
      future,
      selectedId,
      selectedIds: Array.from(selectedIds),
      measuredHeights: { ...measuredHeights },
      pan: { ...pan },
      panelTargetMode,
      editScope,
      sourceNodeId: (fromNode && !fromNode._studioCard ? fromNode.id : null) || selectedId || rootNode()?.id || null
    };
  } else if (fromNode && !fromNode._studioCard && studioState.savedSession) {
    studioState.savedSession.sourceNodeId = fromNode.id;
  }

  let studioCard = null;
  if (fromTemplate && fromTemplate.data) {
    studioState.editingTemplateId = fromTemplate.id;
    studioState.activePreset = null;
    studioCard = makeStudioCardFromTemplate(fromTemplate);
    setStudioName(fromTemplate.name || 'Custom Template');
    setStudioSaveKind(fromTemplate.kind);
    syncCcFolderSelect(fromTemplate.folderId);
  } else if (fromNode && fromNode._studioCard && wasOpen && nodes[0]) {
    studioCard = nodes[0];
    if (saveKind) setStudioSaveKind(saveKind);
    syncCcFolderSelect();
    if (!focusName) {
      toast('Already focused in Component Creator');
    }
  } else if (fromNode) {
    studioState.editingTemplateId = null;
    studioState.activePreset = 'selected-card';
    studioCard = makeStudioCardFromDraft(cloneDraftFromNode(fromNode));
    const nm = (fromNode.title && fromNode.title.trim()) ? `${fromNode.title.trim()} Template` : 'Custom Component';
    setStudioName(nm);
    setStudioSaveKind(saveKind || 'component');
    syncCcFolderSelect();
  } else if (preset) {
    studioState.editingTemplateId = null;
    studioState.activePreset = preset;
    if (preset === 'selected-card') {
      const target = findStudioTargetMapNode();
      studioCard = makeStudioCardFromDraft(cloneDraftFromNode(target));
      setStudioName(target && target.title?.trim() ? `${target.title.trim()} Template` : 'Custom Component');
    } else {
      studioCard = makeStudioCardFromDraft(createComponentPresetDraft(preset));
      setStudioName(STUDIO_PRESET_NAMES[preset] || 'Custom Component');
    }
    setStudioSaveKind(saveKind || 'component');
    syncCcFolderSelect();
  } else if (!wasOpen || !nodes.length || !nodes[0]?._studioCard) {
    studioState.editingTemplateId = null;
    studioState.activePreset = 'blank';
    studioCard = makeStudioCardFromDraft(createComponentPresetDraft('blank'));
    setStudioName('Custom Component');
    setStudioSaveKind(saveKind || 'component');
    syncCcFolderSelect();
  } else {
    studioCard = nodes[0];
    if (saveKind) setStudioSaveKind(saveKind);
    syncCcFolderSelect();
  }

  studioState.open = true;
  nodes = [studioCard];
  if (!wasOpen) {
    history = [];
    future = [];
  }
  measuredHeights = {};
  editingNodeId = null;
  editingSubtitle = false;
  editingNoteId = null;
  pendingEditPoint = null;
  selectedStructTarget = null;
  setSelection([studioCard.id], studioCard.id);
  panelTargetMode = 'card';
  editScope = 'node';

  syncStudioChrome();
  layout();
  render();
  centerStudioCard();

  if (focusName) {
    openStudioSavePopover({ focusName: true });
  }
}

function closeComponentCreator({ silent = false, skipRender = false } = {}) {
  if (!studioState.open) return;
  if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
  if (typeof commitNoteEdit === 'function') commitNoteEdit(true);
  if (typeof hideTextSelectionToolbar === 'function') hideTextSelectionToolbar();
  if (typeof clearStructuralSelection === 'function') clearStructuralSelection();
  closeOverlays();

  const saved = studioState.savedSession;
  studioState.open = false;
  studioState.savedSession = null;
  studioState.editingTemplateId = null;

  editingNodeId = null;
  editingSubtitle = false;
  editingNoteId = null;
  pendingEditPoint = null;
  selectedStructTarget = null;

  syncStudioChrome();

  if (!skipRender && saved) {
    nodes = saved.nodes;
    history = saved.history;
    future = saved.future;
    measuredHeights = saved.measuredHeights || {};
    pan = saved.pan || { x: 0, y: 0, scale: 1 };
    panelTargetMode = saved.panelTargetMode || 'map';
    editScope = saved.editScope || 'map';
    setSelection(saved.selectedIds, saved.selectedId);
    layout();
    render();
    if (!silent) toast('Returned to mind map');
  }
}

function addBlockToStudioCard(kind) {
  if (!studioState.open) return;
  const card = nodes[0];
  if (!card) return;
  if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
  if (typeof commitNoteEdit === 'function') commitNoteEdit(true);

  let dropTarget = -1;
  if (selectedStructTarget && selectedStructTarget.nodeId === card.id && selectedStructTarget.blockIds?.length === 1) {
    const selBlk = card.blocks?.find(b => b.id === selectedStructTarget.blockIds[0]);
    if (selBlk && selBlk.kind === 'container' && !isListGroup(selBlk) && !selBlk.textBox) {
      dropTarget = { containerId: selBlk.id };
    }
  }

  pushHistory();
  if (kind === 'split-grid') insertCardItem(card, { kind: 'split-grid' }, dropTarget, false);
  else if (kind === 'table') insertCardItem(card, { kind: 'table', value: 'basic' }, dropTarget, false);
  else insertCardItem(card, { kind: 'custom-block', blockKind: kind }, dropTarget, false);

  normalizeNode(card);
  delete measuredHeights[card.id];
  setSelection([card.id], card.id);
  layout();
  render();
}

function renderStudioPaperPopover() {
  if (!studioPaperPopover || typeof PICKER_PAPERS === 'undefined') return;
  const card = nodes[0];
  let activePaper = '';
  if (card && selectedStructTarget && selectedStructTarget.nodeId === card.id && selectedStructTarget.blockIds?.length === 1) {
    const selBlk = card.blocks?.find(b => b.id === selectedStructTarget.blockIds[0]);
    if (selBlk && (selBlk.kind === 'textbox' || (selBlk.kind === 'container' && !isListGroup(selBlk)))) {
      activePaper = selBlk.blockPattern || 'none';
    }
  }
  const thumbFn = typeof paperThumbHTML === 'function'
    ? paperThumbHTML
    : (id => `<span class="paper-thumb paper-thumb-${escapeHTML(id)}"></span>`);
  studioPaperPopover.innerHTML = `
    <div class="studio-pop-title">Paper Patterns</div>
    <div class="studio-paper-grid">
      ${PICKER_PAPERS.map(p => `
        <button type="button" class="studio-pop-item studio-paper-item${activePaper === p.id ? ' active' : ''}" data-studio-paper="${escapeHTML(p.id)}" title="${escapeHTML(p.label)}">
          ${thumbFn(p.id)}
          <span>${escapeHTML(p.label)}</span>
        </button>
      `).join('')}
    </div>
  `;
}

function applyOrAddStudioPaper(paperId) {
  if (!studioState.open) return;
  const card = nodes[0];
  if (!card) return;
  const nextPaper = (typeof VALID_PAPERS !== 'undefined' && VALID_PAPERS.includes(paperId)) ? paperId : 'none';
  if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
  if (typeof commitNoteEdit === 'function') commitNoteEdit(true);

  if (selectedStructTarget && selectedStructTarget.nodeId === card.id && selectedStructTarget.blockIds?.length === 1) {
    const selBlk = card.blocks?.find(b => b.id === selectedStructTarget.blockIds[0]);
    if (selBlk && (selBlk.kind === 'textbox' || (selBlk.kind === 'container' && !isListGroup(selBlk)))) {
      pushHistory();
      selBlk.blockPattern = nextPaper;
      normalizeNode(card);
      delete measuredHeights[card.id];
      layout();
      render();
      return;
    }
  }

  let dropTarget = -1;
  if (selectedStructTarget && selectedStructTarget.nodeId === card.id && selectedStructTarget.blockIds?.length === 1) {
    const selBlk = card.blocks?.find(b => b.id === selectedStructTarget.blockIds[0]);
    if (selBlk && selBlk.kind === 'container' && !isListGroup(selBlk) && !selBlk.textBox) {
      dropTarget = { containerId: selBlk.id };
    }
  }

  pushHistory();
  const blk = createCustomBlockObj('textbox');
  blk.blockPattern = nextPaper;
  blk.text = '';
  card.blocks = Array.isArray(card.blocks) ? card.blocks : [];
  card.blocks.push(blk);
  if (dropTarget && typeof dropTarget === 'object' && dropTarget.containerId) {
    const ctr = card.blocks.find(b => b.id === dropTarget.containerId);
    if (ctr) {
      ctr.childIds = Array.isArray(ctr.childIds) ? ctr.childIds : [];
      ctr.childIds.push(blk.id);
    }
  } else {
    const ord = effectiveBlockOrder(card);
    if (!ord.includes(blk.id)) ord.push(blk.id);
    card.blockOrder = ord;
  }
  normalizeNode(card);
  delete measuredHeights[card.id];
  setSelection([card.id], card.id);
  layout();
  render();
}

function applyStudioPreset(presetId) {
  if (!studioState.open) return;
  if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
  if (typeof commitNoteEdit === 'function') commitNoteEdit(true);
  pushHistory();
  studioState.editingTemplateId = null;
  studioState.activePreset = presetId;
  let card;
  if (presetId === 'selected-card') {
    const target = findStudioTargetMapNode();
    card = makeStudioCardFromDraft(cloneDraftFromNode(target));
    setStudioName(target && target.title?.trim() ? `${target.title.trim()} Template` : 'Custom Component');
  } else {
    card = makeStudioCardFromDraft(createComponentPresetDraft(presetId));
    setStudioName(STUDIO_PRESET_NAMES[presetId] || 'Custom Component');
  }
  nodes = [card];
  measuredHeights = {};
  selectedStructTarget = null;
  setSelection([card.id], card.id);
  closeOverlays();
  syncStudioChrome();
  layout();
  render();
  centerStudioCard();
}

function applyStudioToMapCard() {
  if (!studioState.open || !nodes[0]) return;
  if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
  if (typeof commitNoteEdit === 'function') commitNoteEdit(true);
  const draftSnapshot = structuredClone(nodes[0]);
  const targetRef = findStudioTargetMapNode();
  const targetId = targetRef?.id || null;

  closeComponentCreator({ silent: true, skipRender: false });

  const target = (targetId && node(targetId)) || rootNode();
  if (!target) return;
  pushHistory();
  applyCreatorDraftToNode(target, draftSnapshot);
  delete measuredHeights[target.id];
  setSelection([target.id], target.id);
  layout();
  persist();
  render();
  ensureVisible(target.id);
  toast(`Applied layout to "${target.title || 'selected card'}"`);
}

// ---------- Wire Toolbar Trigger & My Library Drawer Events ----------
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
      if (typeof syncElementsDrawerTriggers === 'function') syncElementsDrawerTriggers();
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

// ---------- Wire Studio Breadcrumb (.studio-crumb) ----------
if (studioBackBtn) {
  studioBackBtn.addEventListener('click', e => {
    e.stopPropagation();
    closeComponentCreator();
  });
}
if (studioParentMapBtn) {
  studioParentMapBtn.addEventListener('click', e => {
    e.stopPropagation();
    closeComponentCreator();
  });
}
if (studioNameInput) {
  studioNameInput.addEventListener('input', e => {
    setStudioName(e.target.value, { syncCrumb: false, syncSave: true });
  });
  studioNameInput.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      studioNameInput.blur();
    }
  });
}

// ---------- Wire Studio Sub-Toolbar (#studio-subtoolbar) ----------
if (studioSubtoolbarEl) {
  studioSubtoolbarEl.addEventListener('click', e => {
    const starterBtn = e.target.closest('#btn-studio-starters');
    if (starterBtn) {
      e.stopPropagation();
      openDropdownAnchored('studio-starters-popover', starterBtn);
      return;
    }
    const paperBtn = e.target.closest('#btn-studio-paper');
    if (paperBtn) {
      e.stopPropagation();
      renderStudioPaperPopover();
      openDropdownAnchored('studio-paper-popover', paperBtn);
      return;
    }
    const addBtn = e.target.closest('[data-studio-add]');
    if (addBtn) {
      e.stopPropagation();
      closeOverlays();
      addBlockToStudioCard(addBtn.dataset.studioAdd);
      return;
    }
    const applyBtn = e.target.closest('#btn-studio-apply');
    if (applyBtn) {
      e.stopPropagation();
      applyStudioToMapCard();
      return;
    }
    const savePopBtn = e.target.closest('#btn-studio-save-pop');
    if (savePopBtn) {
      e.stopPropagation();
      openStudioSavePopover();
    }
  });
}

// ---------- Wire Starter Layouts Popover (#studio-starters-popover) ----------
if (studioStartersPopover) {
  studioStartersPopover.addEventListener('click', e => {
    e.stopPropagation();
    const chip = e.target.closest('[data-studio-preset]');
    if (chip) applyStudioPreset(chip.dataset.studioPreset);
  });
}

// ---------- Wire Paper Pattern Boxes Popover (#studio-paper-popover) ----------
if (studioPaperPopover) {
  renderStudioPaperPopover();
  studioPaperPopover.addEventListener('click', e => {
    e.stopPropagation();
    const paperBtn = e.target.closest('[data-studio-paper]');
    if (paperBtn) {
      closeOverlays();
      applyOrAddStudioPaper(paperBtn.dataset.studioPaper);
      return;
    }
    const addBtn = e.target.closest('[data-studio-add]');
    if (addBtn) {
      closeOverlays();
      addBlockToStudioCard(addBtn.dataset.studioAdd);
    }
  });
}

// ---------- Wire Save Template Popover (#studio-save-popover) ----------
if (studioSavePopover) {
  studioSavePopover.addEventListener('click', e => {
    e.stopPropagation();
    const kindBtn = e.target.closest('[data-studio-save-kind]');
    if (kindBtn) {
      setStudioSaveKind(kindBtn.dataset.studioSaveKind);
    }
  });
}
if (studioSaveNameInput) {
  studioSaveNameInput.addEventListener('input', e => {
    setStudioName(e.target.value, { syncCrumb: true, syncSave: false });
  });
  studioSaveNameInput.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      studioSaveCommitBtn?.click();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeOverlays();
    }
  });
}
if (studioNewFolderBtn) {
  studioNewFolderBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (!studioNewFolderRow) return;
    const isVisible = studioNewFolderRow.style.display === 'flex';
    studioNewFolderRow.style.display = isVisible ? 'none' : 'flex';
    if (!isVisible && studioNewFolderInput) {
      studioNewFolderInput.value = '';
      studioNewFolderInput.focus();
    }
  });
}
function commitStudioNewFolder() {
  const created = createUserLibraryFolder(studioNewFolderInput?.value || '');
  if (created) {
    syncCcFolderSelect(created.id);
    toast(`Created folder "${created.name}"`);
  }
  if (studioNewFolderRow) studioNewFolderRow.style.display = 'none';
}
if (studioNewFolderOkBtn) {
  studioNewFolderOkBtn.addEventListener('click', e => {
    e.stopPropagation();
    commitStudioNewFolder();
  });
}
if (studioNewFolderInput) {
  studioNewFolderInput.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      commitStudioNewFolder();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (studioNewFolderRow) studioNewFolderRow.style.display = 'none';
    }
  });
}
if (studioSaveCommitBtn) {
  studioSaveCommitBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (!studioState.open || !nodes[0]) return;
    if (typeof commitInlineEdit === 'function') commitInlineEdit(true);
    if (typeof commitNoteEdit === 'function') commitNoteEdit(true);

    const name = (studioSaveNameInput?.value || studioNameInput?.value || '').trim();
    if (!name) {
      toast('Enter a template name before saving');
      studioSaveNameInput?.focus();
      return;
    }
    setStudioName(name);
    const folderId = studioFolderSelect?.value || userLibrary.folders[0]?.id || 'folder_general';
    const saved = saveUserLibraryTemplate({
      id: studioState.editingTemplateId,
      name,
      kind: studioState.saveKind,
      folderId,
      draft: nodes[0]
    });
    if (saved) {
      studioState.editingTemplateId = saved.id;
      closeOverlays();
      const typeLabel = saved.kind === 'card' ? 'card template' : 'component';
      toast(`Saved "${saved.name}" as ${typeLabel} in ${getUserLibraryFolderName(saved.folderId)}`);
    }
  });
}
if (studioOpenLibBtn) {
  studioOpenLibBtn.addEventListener('click', e => {
    e.stopPropagation();
    closeOverlays();
    if (typeof openElementsDrawerTab === 'function') openElementsDrawerTab('mine');
  });
}
