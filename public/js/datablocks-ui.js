// ============================================================================
// SPATIAL-TO-RELATIONAL DATABASE BLOCKS — PHASE 1 UI CONTROLLERS
// 1. Contextual Floating Toolbar Toggle + Ultra-Compact 3-Row Dropdown Visualiser
// 2. Unnamed [_] Group Peek & One-Click -> DB Routing Popover
// 3. Safe-Delete Inline Popover (Remove from page -> Unplaced vs Delete everywhere)
// 4. Workspace Databases Overlay (Card Deck, Grouped Board, Minimal Table + Live Sync + Origin Jump)
// ============================================================================
(function initDataBlocksPhase1UI() {
  if (typeof document === 'undefined') return;

  const esc = str => (typeof escapeHTML === 'function'
    ? escapeHTML(str)
    : String(str ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));

  const visEl = document.getElementById('db-visualiser');
  const peekEl = document.getElementById('db-group-peek');
  const safeDelEl = document.getElementById('db-safe-delete-popover');
  const ovEl = document.getElementById('databases-overlay');
  const ovCountEl = document.getElementById('db-ov-count');
  const ovFiltersEl = document.getElementById('db-ov-filters');
  const ovBodyEl = document.getElementById('db-ov-body');
  const ovNewBtn = document.getElementById('db-ov-new-btn');
  const ovNewInput = document.getElementById('db-ov-new-input');
  const ovCloseBtn = document.getElementById('db-ov-close');
  const topDbBtn = document.getElementById('btn-databases-view');

  const visState = {
    open: false,
    showMore: false,
    addingDb: false,
    addingTag: false,
    editingSlotField: false,
    targetIds: []
  };

  const peekState = {
    open: false,
    groupId: null,
    addingDb: false
  };

  const safeDelState = {
    open: false,
    targetId: null
  };

  const ovState = {
    open: false,
    layout: 'deck', // 'deck' | 'board' | 'table'
    dbFilter: 'all', // 'all' | 'unassigned' | 'unplaced' | dbId
    groupFilter: 'all',
    pageFilter: 'all',
    tagFilter: 'all',
    boardGroupKey: 'auto',
    search: ''
  };

  function getSelectedTargetNodes(idsOverride = null) {
    const rawIds = Array.isArray(idsOverride) && idsOverride.length
      ? idsOverride
      : (typeof activeSelectedIds === 'function' ? activeSelectedIds() : (selectedId ? [selectedId] : []));
    return rawIds.map(id => (typeof node === 'function' ? node(id) : null)).filter(n => n && !(typeof isPageRoot === 'function' && isPageRoot(n)));
  }

  function clampPopoverPosition(el, anchorRect, opts = {}) {
    if (!el || !anchorRect) return;
    const gap = opts.gap ?? 8;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const rect = el.getBoundingClientRect();
    const w = rect.width || opts.fallbackWidth || 268;
    const h = rect.height || opts.fallbackHeight || 160;
    let left = opts.side === 'right'
      ? anchorRect.right + gap
      : (anchorRect.left + anchorRect.width / 2 - w / 2);
    let top = opts.side === 'right'
      ? anchorRect.top
      : (anchorRect.bottom + gap);

    if (opts.side === 'right' && left + w > vw - 12) {
      left = Math.max(12, anchorRect.left - w - gap);
    }
    if (left + w > vw - 12) left = Math.max(12, vw - w - 12);
    if (left < 12) left = 12;

    if (opts.side !== 'right' && top + h > vh - 12) {
      const aboveTop = anchorRect.top - h - gap;
      if (aboveTop >= 12) top = aboveTop;
      else top = Math.max(12, vh - h - 12);
    } else if (top + h > vh - 12) {
      top = Math.max(12, vh - h - 12);
    }
    if (top < 12) top = 12;

    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  }

  // --------------------------------------------------------------------------
  // 1. FLOATING TOOLBAR TOGGLE + ULTRA-COMPACT 3-ROW DROPDOWN VISUALISER
  // --------------------------------------------------------------------------
  function syncDataBlockFloatButton() {
    const btn = document.getElementById('float-btn-datablock');
    if (!btn) return;
    const targets = getSelectedTargetNodes();
    const hasAny = targets.length > 0;
    const allEnabled = hasAny && targets.every(n => isDataBlockEnabled(n));
    const someEnabled = hasAny && targets.some(n => isDataBlockEnabled(n));
    btn.classList.toggle('active', allEnabled || (visState.open && someEnabled));
    btn.classList.toggle('is-partial', someEnabled && !allEnabled);
    btn.setAttribute('aria-pressed', String(someEnabled));
    btn.setAttribute('aria-expanded', String(visState.open && someEnabled));

    if (visState.open) {
      if (!someEnabled) {
        closeDataBlockVisualiser();
      } else {
        visState.targetIds = targets.map(n => n.id);
        renderDataBlockVisualiser();
      }
    }
  }

  function closeDataBlockVisualiser() {
    visState.open = false;
    visState.addingDb = false;
    visState.addingTag = false;
    visState.editingSlotField = false;
    if (visEl) {
      visEl.hidden = true;
      visEl.classList.remove('open');
    }
    closeUnnamedGroupPeek();
    const btn = document.getElementById('float-btn-datablock');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function openDataBlockVisualiser(anchorEl = null) {
    const targets = getSelectedTargetNodes();
    if (!targets.length || !targets.some(n => isDataBlockEnabled(n))) {
      closeDataBlockVisualiser();
      return;
    }
    visState.open = true;
    visState.targetIds = targets.map(n => n.id);
    renderDataBlockVisualiser(anchorEl);
    const btn = document.getElementById('float-btn-datablock');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }

  function handleFloatDataBlockToggle(anchorBtn) {
    const targets = getSelectedTargetNodes();
    if (!targets.length) return;
    const someEnabled = targets.some(n => isDataBlockEnabled(n));
    if (!someEnabled) {
      toggleNodeDataBlock(targets.map(n => n.id), true);
      visState.showMore = false;
      visState.addingDb = false;
      visState.addingTag = false;
      openDataBlockVisualiser(anchorBtn);
    } else if (visState.open) {
      closeDataBlockVisualiser();
    } else {
      openDataBlockVisualiser(anchorBtn);
    }
    syncDataBlockFloatButton();
  }

  // Clean 1.75px monochrome SVGs (never rely on mismatched system Unicode glyphs)
  function svgIcon(name) {
    switch (name) {
      case 'db':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="8" cy="4.2" rx="5" ry="2"/><path d="M3 4.2v7.6c0 1.1 2.24 2 5 2s5-.9 5-2V4.2"/><path d="M3 8c0 1.1 2.24 2 5 2s5-.9 5-2"/></svg>';
      case 'row':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.2" y="3.2" width="11.6" height="9.6" rx="2"/><path d="M2.2 6.8h11.6M6 6.8v6"/></svg>';
      case 'slot':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.8 5.2L6.4 9.6a1.5 1.5 0 1 0 2.12 2.12l4.8-4.8a2.7 2.7 0 0 0-3.82-3.82l-5 5a3.9 3.9 0 1 0 5.52 5.52l3.8-3.8"/></svg>';
      case 'record':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="11" height="11" rx="2.2"/><path d="M5.2 6h5.6M5.2 9h3.6"/></svg>';
      case 'context':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="11" height="11" rx="2.2" stroke-dasharray="2.5 2"/><circle cx="8" cy="8" r="1.6"/></svg>';
      case 'auto':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 3.5h11l-4.2 5v4l-2.6-1.3V8.5l-4.2-5z"/></svg>';
      case 'media-slot':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.2" y="3" width="11.6" height="10" rx="2"/><circle cx="5.8" cy="6.4" r="1"/><path d="M3 11.2l2.8-2.6 2.2 2 1.8-1.6 3.2 2.6"/></svg>';
      case 'block':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3" width="11" height="10" rx="2"/><path d="M5.5 6.5h5M5.5 9.5h3.2"/></svg>';
      case 'container':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2.5" width="12" height="11" rx="2.2"/><path d="M2 5.8h12"/></svg>';
      case 'tag':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 8.5V3.5a1 1 0 0 1 1-1h5l5.2 5.2a1 1 0 0 1 0 1.4l-4.6 4.6a1 1 0 0 1-1.4 0L2.5 8.5z"/><circle cx="5.6" cy="5.6" r=".8" fill="currentColor" stroke="none"/></svg>';
      case 'check':
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.4l3 3 6-6.4"/></svg>';
      case 'arrow':
        return '<svg viewBox="0 0 24 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6h20M17.5 2.5L21 6l-3.5 3.5"/></svg>';
      case 'plus':
        return '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M7 2.8v8.4M2.8 7h8.4"/></svg>';
      case 'chev':
        return '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg>';
      case 'external':
        return '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 3.5h5v5M10.5 3.5l-6.5 6.5"/></svg>';
      default:
        return '';
    }
  }

  function svgGroupMarker(glyph) {
    switch (glyph) {
      case '○':
        return '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="4.3"/></svg>';
      case '◆':
        return '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 2.2L11.8 7 7 11.8 2.2 7z"/></svg>';
      case '▲':
        return '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 2.6L11.6 10.8H2.4z"/></svg>';
      case '□':
        return '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="1.2"/></svg>';
      case '◇':
        return '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M7 2.4L11.2 7 7 11.6 2.8 7z"/><circle cx="7" cy="7" r="1.1" fill="currentColor" stroke="none"/></svg>';
      case '●':
        return '<svg viewBox="0 0 14 14" fill="currentColor"><circle cx="7" cy="7" r="3.6"/></svg>';
      default:
        return `<span class="db-marker-txt">${esc(glyph || '○')}</span>`;
    }
  }

  function buildFlowDiagramHTML(primary, resolved, isCtr) {
    const dbs = getWorkspaceDatabases();
    const dbNames = (resolved?.databaseIds || [])
      .map(id => dbs.find(d => d.id === id)?.name)
      .filter(Boolean);
    const activeGroups = (resolved?.groupIds || [])
      .map(id => getUnnamedGroupById(id))
      .filter(Boolean);

    const srcIcon = svgIcon(isCtr ? 'container' : 'block');
    const srcLabel = isCtr ? 'Container' : 'Block';

    let dstIcon = svgIcon('db');
    let dstLabel = 'Pick a database';
    let dstConnected = false;

    if (primary.dataBlock.role === 'slot') {
      dstIcon = svgIcon(isCtr ? 'media-slot' : 'slot');
      const ownerLbl = resolved?.slotOwner ? resolved.slotOwner.title : 'Parent record';
      dstLabel = `${primary.dataBlock.slotField || 'Media[]'} · ${ownerLbl}`;
      dstConnected = Boolean(resolved?.slotOwner);
    } else if (primary.dataBlock.role === 'context') {
      dstIcon = svgIcon('tag');
      const tagCount = Object.keys(primary.dataBlock.contextTags || {}).length;
      dstLabel = tagCount ? `Shares ${tagCount} ${tagCount === 1 ? 'tag' : 'tags'}` : 'Add shared tags';
      dstConnected = tagCount > 0;
    } else if (dbNames.length) {
      dstIcon = svgIcon('db');
      dstLabel = dbNames.length === 1 ? dbNames[0] : `${dbNames[0]} +${dbNames.length - 1}`;
      dstConnected = true;
    } else if (activeGroups.length) {
      dstIcon = svgGroupMarker(activeGroups[0].glyph);
      dstLabel = activeGroups[0].name || 'Draft group';
      dstConnected = true;
    }

    const resolvedTags = Object.entries(resolved?.fields || {});
    const tagLineHTML = resolvedTags.length
      ? `<div class="db-flow-tags">${resolvedTags.slice(0, 3).map(([k, v]) => `<span><span class="db-flow-tk">${esc(k)}</span> ${esc(v)}</span>`).join('<span class="db-meta-dot" aria-hidden="true">·</span>')}${resolvedTags.length > 3 ? `<span class="db-flow-more">+${resolvedTags.length - 3}</span>` : ''}</div>`
      : '';

    return `
      <div class="db-flow-strip">
        <span class="db-flow-end is-src">
          <span class="db-flow-ico" aria-hidden="true">${srcIcon}</span>
          <span class="db-flow-lbl">${esc(srcLabel)}</span>
        </span>
        <span class="db-flow-wire ${dstConnected ? 'is-live' : ''}" aria-hidden="true">${svgIcon('arrow')}</span>
        <span class="db-flow-end is-dst ${dstConnected ? 'is-live' : ''}">
          <span class="db-flow-ico" aria-hidden="true">${dstIcon}</span>
          <span class="db-flow-lbl">${esc(dstLabel)}</span>
        </span>
      </div>
      ${tagLineHTML}
    `;
  }

  function renderDataBlockVisualiser(anchorEl = null) {
    if (!visEl || !visState.open) return;
    const targets = getSelectedTargetNodes(visState.targetIds).filter(n => isDataBlockEnabled(n));
    if (!targets.length) {
      closeDataBlockVisualiser();
      return;
    }
    const primary = targets[0];
    const isCtr = isCanvasContainer(primary);
    const db = primary.dataBlock;
    const resolved = resolveNodeDataBlock(primary, nodes, activeMap());

    const roleMeta = isCtr
      ? [
          { id: 'record', label: 'Record', sub: 'Row + shares tags', icon: 'record' },
          { id: 'context', label: 'Context', sub: 'Tags blocks inside', icon: 'context' },
          { id: 'auto', label: 'Auto-feed', sub: 'Auto-adds drops', icon: 'auto' },
          { id: 'slot', label: 'Media slot', sub: 'Collects media', icon: 'media-slot' }
        ]
      : [
          { id: 'row', label: 'Entry', sub: 'Row in a database', icon: 'row' },
          { id: 'slot', label: 'Attachment', sub: 'Files into parent', icon: 'slot' }
        ];

    const roleCardsHTML = roleMeta.map(r => `
      <button type="button" class="db-role-card ${db.role === r.id ? 'active' : ''}" data-db-vis-role="${r.id}">
        <span class="db-role-ico" aria-hidden="true">${svgIcon(r.icon)}</span>
        <span class="db-role-copy">
          <span class="db-role-name">${r.label}</span>
          <span class="db-role-sub">${r.sub}</span>
        </span>
      </button>
    `).join('');

    const dbs = getWorkspaceDatabases();
    const showDatabasesSection = db.role !== 'context' && db.role !== 'slot';
    const showSlotSection = db.role === 'slot';
    const showTagsSection = db.role !== 'slot';

    // Databases list (if 0 DBs exist, show a clean immediate input — zero awkward dashed buttons!)
    let databasesSectionHTML = '';
    if (showDatabasesSection) {
      const dbRowsHTML = dbs.map(item => {
        const isDirect = db.databaseIds.includes(item.id);
        const isInherited = !isDirect && Boolean(resolved && resolved.databaseIds.includes(item.id));
        return `
          <button type="button" class="db-list-row ${isDirect ? 'active' : (isInherited ? 'is-inherited' : '')}" data-db-vis-db="${esc(item.id)}">
            <span class="db-list-ico" aria-hidden="true">${svgIcon('db')}</span>
            <span class="db-list-name">${esc(item.name)}</span>
            ${isDirect
              ? `<span class="db-list-check" aria-hidden="true">${svgIcon('check')}</span>`
              : (isInherited ? `<span class="db-list-hint">Auto</span>` : '')}
          </button>
        `;
      }).join('');

      const showNewDbForm = visState.addingDb || dbs.length === 0;
      const newDbFormHTML = showNewDbForm ? `
        <form class="db-create-bar" data-db-vis-new-db-form>
          <span class="db-create-ico" aria-hidden="true">${svgIcon('db')}</span>
          <input type="text" class="db-create-inp" placeholder="${dbs.length ? 'New database name…' : 'Create a database (e.g. Findings)…'}" maxlength="64" autocomplete="off" spellcheck="false" />
          <button type="submit" class="db-create-submit">Add</button>
        </form>
      ` : '';

      databasesSectionHTML = `
        <div class="db-vis-section">
          <div class="db-sec-head">
            <span class="db-sec-title">Databases</span>
            ${dbs.length > 0 && !visState.addingDb ? `<button type="button" class="db-sec-act" data-db-vis-add-db>+ New</button>` : ''}
          </div>
          ${dbs.length > 0 ? `<div class="db-list">${dbRowsHTML}</div>` : ''}
          ${newDbFormHTML}
        </div>
      `;
    }

    // Slot target controls (clean labeled rows when Attachment / Media Slot is active)
    let slotSectionHTML = '';
    if (showSlotSection) {
      const recordTargets = nodes.filter(it => it && it.id !== primary.id && isDataBlockEnabled(it) && (it.dataBlock.role === 'record' || it.dataBlock.role === 'row'));
      slotSectionHTML = `
        <div class="db-vis-section">
          <div class="db-sec-head">
            <span class="db-sec-title">Attachment target</span>
          </div>
          <div class="db-kv-form-grid">
            <label class="db-field-row">
              <span class="db-field-lbl">Save as</span>
              <select class="db-vis-select" data-db-vis-slot-field aria-label="Slot field name">
                ${[...new Set([...DEFAULT_SLOT_FIELDS, db.slotField || 'Media[]'])].map(f =>
                  `<option value="${esc(f)}" ${f === (db.slotField || 'Media[]') ? 'selected' : ''}>${esc(f)}</option>`
                ).join('')}
              </select>
            </label>
            <label class="db-field-row">
              <span class="db-field-lbl">Parent</span>
              <select class="db-vis-select" data-db-vis-slot-target aria-label="Target record">
                <option value="">Auto (enclosing container)</option>
                ${recordTargets.map(r =>
                  `<option value="${esc(r.id)}" ${db.slotTargetNodeId === r.id ? 'selected' : ''}>${esc(extractNodeDisplayTitle(r).slice(0, 26))}</option>`
                ).join('')}
              </select>
            </label>
          </div>
        </div>
      `;
    }

    // Clean Key: Value tags section (zero bulky pills, zero dashed buttons)
    let tagsSectionHTML = '';
    if (showTagsSection) {
      const ownTagSource = isCtr ? (db.contextTags || {}) : (db.fields || {});
      const tagEntries = Object.entries(ownTagSource);
      const tagRowsHTML = tagEntries.map(([k, v]) => `
        <div class="db-tag-row">
          <span class="db-tag-rk">${esc(k)}</span>
          <span class="db-tag-rv">${esc(v)}</span>
          <button type="button" class="db-tag-del" data-db-vis-del-tag="${esc(k)}" aria-label="Remove ${esc(k)}">×</button>
        </div>
      `).join('');

      const addTagFormHTML = visState.addingTag ? `
        <form class="db-tag-create" data-db-vis-new-tag-form>
          <input type="text" name="k" class="db-tag-inp is-k" placeholder="Field (e.g. Brand)" maxlength="32" autocomplete="off" spellcheck="false" />
          <input type="text" name="v" class="db-tag-inp is-v" placeholder="Value" maxlength="120" autocomplete="off" spellcheck="false" />
          <button type="submit" class="db-create-submit">Add</button>
        </form>
      ` : '';

      tagsSectionHTML = `
        <div class="db-vis-section">
          <div class="db-sec-head">
            <span class="db-sec-title">${isCtr ? 'Shared tags' : 'Tags'}</span>
            ${!visState.addingTag ? `<button type="button" class="db-sec-act" data-db-vis-add-tag>+ Add</button>` : ''}
          </div>
          ${tagEntries.length ? `<div class="db-tag-list">${tagRowsHTML}</div>` : ''}
          ${addTagFormHTML}
        </div>
      `;
    }

    // Draft groups (clean custom SVG markers + inline clickable link to name & route to DB)
    const allGroups = getUnnamedGroups();
    const baseGlyphs = UNNAMED_GROUP_GLYPHS.slice(0, 4);
    const glyphButtons = baseGlyphs.map((gl, idx) => {
      const grp = allGroups.find(g => g.glyph === gl);
      const isOn = Boolean(grp && db.groupIds.includes(grp.id));
      const tip = grp && grp.name ? `${grp.name} · click to toggle` : `Draft group ${idx + 1} · click to assign`;
      return `<button type="button" class="db-marker-btn ${isOn ? 'active' : ''}" data-db-vis-glyph="${esc(gl)}" data-db-vis-gid="${esc(grp ? grp.id : '')}" title="${esc(tip)}">${svgGroupMarker(gl)}</button>`;
    }).join('');
    const extraGroups = allGroups.filter(g => !baseGlyphs.includes(g.glyph)).map(grp => {
      const isOn = db.groupIds.includes(grp.id);
      return `<button type="button" class="db-marker-btn ${isOn ? 'active' : ''}" data-db-vis-glyph="${esc(grp.glyph)}" data-db-vis-gid="${esc(grp.id)}" title="${esc(grp.name || 'Draft group')}">${svgGroupMarker(grp.glyph)}</button>`;
    }).join('');

    const assignedGroups = db.groupIds.map(gid => getUnnamedGroupById(gid)).filter(Boolean);
    const assignedGroupLinksHTML = assignedGroups.length ? `
      <div class="db-draft-links">
        ${assignedGroups.map(g => {
          const cnt = getUnnamedGroupMembers(g.id).length;
          return `<button type="button" class="db-draft-link ${peekState.open && peekState.groupId === g.id ? 'active' : ''}" data-db-vis-peek="${esc(g.id)}">
            <span class="db-draft-link-ico" aria-hidden="true">${svgGroupMarker(g.glyph)}</span>
            <span class="db-draft-link-name">${esc(g.name || 'Unnamed group')}</span>
            <span class="db-mono-num">${cnt}</span>
            <span class="db-draft-link-act">Route →</span>
          </button>`;
        }).join('')}
      </div>
    ` : '';

    // Contextual Options drawer (Live/Stamp, Mind Map Parent Relation, Inherited/Stamped provenance)
    const isMMChild = !isFreeformMode() && primary.parent !== null;
    const inheritedEntries = Object.entries(resolved?.inheritedFields || {});
    const stampedEntries = Object.entries(resolved?.stampedFields || {});
    const moreDrawerHTML = visState.showMore ? `
      <div class="db-vis-more">
        ${isCtr ? `
          <div class="db-vis-more-row">
            <span class="db-more-lbl">When dragged out</span>
            <div class="db-seg-mini">
              <button type="button" class="db-seg-mini-btn ${db.syncPolicy !== 'stamp' ? 'active' : ''}" data-db-vis-sync="live" title="Follows container tags live while nested">Live sync</button>
              <button type="button" class="db-seg-mini-btn ${db.syncPolicy === 'stamp' ? 'active' : ''}" data-db-vis-sync="stamp" title="Keeps stamped tags if dragged out">Stamp</button>
            </div>
          </div>` : ''}
        ${isMMChild ? `
          <div class="db-vis-more-row">
            <span class="db-more-lbl">Link Mind Map parent</span>
            <button type="button" class="db-toggle-chip ${db.linkParentRelation ? 'active' : ''}" data-db-vis-mm-rel>${db.linkParentRelation ? 'Linked' : 'Off'}</button>
          </div>` : ''}
        ${inheritedEntries.length ? `
          <div class="db-vis-prov">
            <span class="db-more-lbl">Inherited</span>
            <span class="db-vis-prov-vals">${inheritedEntries.map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(' · ')}</span>
          </div>` : ''}
        ${stampedEntries.length ? `
          <div class="db-vis-prov">
            <span class="db-more-lbl">Stamped</span>
            <span class="db-vis-prov-vals">${stampedEntries.map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(' · ')}</span>
            <button type="button" class="db-vis-clear-btn" data-db-vis-clear-stamp>Clear</button>
          </div>` : ''}
        ${(!isCtr && !isMMChild && !inheritedEntries.length && !stampedEntries.length) ? `
          <div class="db-vis-prov is-empty">No inherited tags from enclosing containers yet.</div>` : ''}
      </div>
    ` : '';

    visEl.innerHTML = `
      <div class="db-vis-head">
        <div class="db-vis-head-top">
          <div class="db-vis-brand">
            <span class="db-vis-brand-ico" aria-hidden="true">${svgIcon('db')}</span>
            <span class="db-vis-brand-title">Database Block</span>
          </div>
          <button type="button" class="db-switch is-on" role="switch" aria-checked="true" data-db-vis-off title="Turn off Database Block (keep plain visual item)">
            <span class="db-switch-knob"></span>
          </button>
        </div>
        ${buildFlowDiagramHTML(primary, resolved, isCtr)}
      </div>

      <div class="db-vis-body">
        <div class="db-vis-section">
          <div class="db-role-grid">${roleCardsHTML}</div>
        </div>
        ${databasesSectionHTML}
        ${slotSectionHTML}
        ${tagsSectionHTML}
        ${showDatabasesSection ? `
          <div class="db-vis-section is-draft-sec">
            <div class="db-draft-row">
              <span class="db-sec-title">Draft group</span>
              <div class="db-marker-bar" role="group" aria-label="Assign to unnamed draft group">
                ${glyphButtons}${extraGroups}
                <button type="button" class="db-marker-btn is-plus" data-db-vis-new-group title="Create a new unnamed draft group">${svgIcon('plus')}</button>
              </div>
            </div>
            ${assignedGroupLinksHTML}
          </div>
        ` : ''}
      </div>

      ${moreDrawerHTML}

      <div class="db-vis-foot">
        <button type="button" class="db-foot-btn ${visState.showMore ? 'active' : ''}" data-db-vis-more aria-expanded="${visState.showMore}">
          <span class="db-foot-chev ${visState.showMore ? 'is-open' : ''}" aria-hidden="true">${svgIcon('chev')}</span>
          <span>Options</span>
        </button>
        <button type="button" class="db-foot-btn is-open-db" data-db-vis-open-all>
          <span>All databases</span>
          <span class="db-foot-ext" aria-hidden="true">${svgIcon('external')}</span>
        </button>
      </div>
    `;

    visEl.hidden = false;
    visEl.classList.add('open');

    const anchor = anchorEl || document.getElementById('float-btn-datablock') || document.getElementById('node-float-bar');
    if (anchor) {
      clampPopoverPosition(visEl, anchor.getBoundingClientRect(), { gap: 10, fallbackWidth: 296, fallbackHeight: 280 });
    }

    if (visState.addingDb) {
      const inp = visEl.querySelector('[data-db-vis-new-db-form] input');
      if (inp) setTimeout(() => inp.focus(), 10);
    } else if (visState.addingTag) {
      const inp = visEl.querySelector('[data-db-vis-new-tag-form] input[name="k"]');
      if (inp) setTimeout(() => inp.focus(), 10);
    }
  }

  if (visEl) {
    visEl.addEventListener('click', e => {
      e.stopPropagation();
      const targetIds = visState.targetIds;

      if (e.target.closest('[data-db-vis-off]')) {
        toggleNodeDataBlock(targetIds, false);
        closeDataBlockVisualiser();
        syncDataBlockFloatButton();
        return;
      }

      if (e.target.closest('[data-db-vis-open-all]')) {
        closeDataBlockVisualiser();
        openDatabasesOverlay();
        return;
      }

      const roleBtn = e.target.closest('[data-db-vis-role]');
      if (roleBtn) {
        const nextRole = roleBtn.dataset.dbVisRole;
        updateNodeDataBlockConfig(targetIds, db => { db.role = nextRole; });
        renderDataBlockVisualiser();
        return;
      }

      const syncBtn = e.target.closest('[data-db-vis-sync]');
      if (syncBtn) {
        const nextSync = syncBtn.dataset.dbVisSync === 'stamp' ? 'stamp' : 'live';
        updateNodeDataBlockConfig(targetIds, db => { db.syncPolicy = nextSync; });
        renderDataBlockVisualiser();
        return;
      }

      if (e.target.closest('[data-db-vis-mm-rel]')) {
        updateNodeDataBlockConfig(targetIds, db => { db.linkParentRelation = !db.linkParentRelation; });
        renderDataBlockVisualiser();
        return;
      }

      if (e.target.closest('[data-db-vis-clear-stamp]')) {
        updateNodeDataBlockConfig(targetIds, db => { db.stamped = {}; });
        renderDataBlockVisualiser();
        return;
      }

      const glyphBtn = e.target.closest('[data-db-vis-glyph]');
      if (glyphBtn) {
        const gl = glyphBtn.dataset.dbVisGlyph;
        let gid = glyphBtn.dataset.dbVisGid;
        if (!gid) {
          const grp = ensureUnnamedGroupForGlyph(gl);
          gid = grp ? grp.id : '';
        }
        if (gid) {
          updateNodeDataBlockConfig(targetIds, db => {
            const has = db.groupIds.includes(gid);
            db.groupIds = has ? db.groupIds.filter(id => id !== gid) : [...db.groupIds, gid];
          });
          renderDataBlockVisualiser();
          if (peekState.open) renderUnnamedGroupPeek();
        }
        return;
      }

      if (e.target.closest('[data-db-vis-new-group]')) {
        const grp = createUnnamedGroup();
        if (grp) {
          updateNodeDataBlockConfig(targetIds, db => {
            if (!db.groupIds.includes(grp.id)) db.groupIds.push(grp.id);
          });
          renderDataBlockVisualiser();
          openUnnamedGroupPeek(grp.id, visEl);
        }
        return;
      }

      const peekBtn = e.target.closest('[data-db-vis-peek]');
      if (peekBtn) {
        const gid = peekBtn.dataset.dbVisPeek;
        if (peekState.open && peekState.groupId === gid) closeUnnamedGroupPeek();
        else openUnnamedGroupPeek(gid, visEl);
        return;
      }

      const dbBtn = e.target.closest('[data-db-vis-db]');
      if (dbBtn) {
        const dbId = dbBtn.dataset.dbVisDb;
        updateNodeDataBlockConfig(targetIds, db => {
          const has = db.databaseIds.includes(dbId);
          db.databaseIds = has ? db.databaseIds.filter(id => id !== dbId) : [...db.databaseIds, dbId];
        });
        renderDataBlockVisualiser();
        return;
      }

      if (e.target.closest('[data-db-vis-add-db]')) {
        visState.addingDb = true;
        visState.addingTag = false;
        renderDataBlockVisualiser();
        return;
      }

      if (e.target.closest('[data-db-vis-add-tag]')) {
        visState.addingTag = true;
        visState.addingDb = false;
        renderDataBlockVisualiser();
        return;
      }

      const delTagBtn = e.target.closest('[data-db-vis-del-tag]');
      if (delTagBtn) {
        const k = delTagBtn.dataset.dbVisDelTag;
        updateNodeDataBlockConfig(targetIds, (db, _n, isCtr) => {
          const bucket = isCtr ? db.contextTags : db.fields;
          if (bucket) delete bucket[k];
        });
        renderDataBlockVisualiser();
        return;
      }

      if (e.target.closest('[data-db-vis-more]')) {
        visState.showMore = !visState.showMore;
        renderDataBlockVisualiser();
      }
    });

    visEl.addEventListener('change', e => {
      const targetIds = visState.targetIds;
      const slotFieldSel = e.target.closest('[data-db-vis-slot-field]');
      if (slotFieldSel) {
        updateNodeDataBlockConfig(targetIds, db => { db.slotField = slotFieldSel.value || 'Media[]'; });
        renderDataBlockVisualiser();
        return;
      }
      const slotTargetSel = e.target.closest('[data-db-vis-slot-target]');
      if (slotTargetSel) {
        updateNodeDataBlockConfig(targetIds, db => { db.slotTargetNodeId = slotTargetSel.value || null; });
        renderDataBlockVisualiser();
      }
    });

    visEl.addEventListener('submit', e => {
      e.preventDefault();
      e.stopPropagation();
      const targetIds = visState.targetIds;
      if (e.target.matches('[data-db-vis-new-db-form]')) {
        const inp = e.target.querySelector('input');
        const name = inp ? inp.value.trim() : '';
        if (name) {
          const created = createWorkspaceDatabase(name);
          if (created) {
            updateNodeDataBlockConfig(targetIds, db => {
              if (!db.databaseIds.includes(created.id)) db.databaseIds.push(created.id);
            });
          }
        }
        visState.addingDb = false;
        renderDataBlockVisualiser();
        return;
      }
      if (e.target.matches('[data-db-vis-new-tag-form]')) {
        const kInp = e.target.querySelector('input[name="k"]');
        const vInp = e.target.querySelector('input[name="v"]');
        const k = kInp ? kInp.value.trim() : '';
        const v = vInp ? vInp.value.trim() : '';
        if (k && v) {
          updateNodeDataBlockConfig(targetIds, (db, _n, isCtr) => {
            const bucket = isCtr ? (db.contextTags || (db.contextTags = {})) : (db.fields || (db.fields = {}));
            bucket[k] = v;
          });
        }
        visState.addingTag = false;
        renderDataBlockVisualiser();
      }
    });

    visEl.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (visState.addingDb || visState.addingTag) {
          visState.addingDb = false;
          visState.addingTag = false;
          renderDataBlockVisualiser();
        } else {
          closeDataBlockVisualiser();
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // 2. UNNAMED [_] GROUP PEEK & ONE-CLICK -> DB ROUTER POPOVER
  // --------------------------------------------------------------------------
  function closeUnnamedGroupPeek() {
    peekState.open = false;
    peekState.addingDb = false;
    if (peekEl) {
      peekEl.hidden = true;
      peekEl.classList.remove('open');
    }
  }

  function openUnnamedGroupPeek(groupId, anchorEl = null) {
    const grp = getUnnamedGroupById(groupId);
    if (!grp || !peekEl) return;
    peekState.open = true;
    peekState.groupId = grp.id;
    peekState.addingDb = false;
    renderUnnamedGroupPeek(anchorEl);
  }

  function renderUnnamedGroupPeek(anchorEl = null) {
    if (!peekEl || !peekState.open) return;
    const grp = getUnnamedGroupById(peekState.groupId);
    if (!grp) {
      closeUnnamedGroupPeek();
      return;
    }
    const members = getUnnamedGroupMembers(grp.id);
    const dbs = getWorkspaceDatabases();
    const allGroups = getUnnamedGroups();

    const groupTabsHTML = allGroups.length > 1
      ? `<div class="db-peek-tabs">${allGroups.map(g =>
          `<button type="button" class="db-marker-btn ${g.id === grp.id ? 'active' : ''}" data-db-peek-switch="${esc(g.id)}" title="${esc(g.name || 'Draft group')}">${svgGroupMarker(g.glyph)}</button>`
        ).join('')}</div>`
      : '';

    const routeRowsHTML = dbs.map(d => {
      const active = (grp.routedDatabaseIds || []).includes(d.id);
      return `<button type="button" class="db-list-row ${active ? 'active' : ''}" data-db-peek-route="${esc(d.id)}">
        <span class="db-list-ico" aria-hidden="true">${svgIcon('db')}</span>
        <span class="db-list-name">${esc(d.name)}</span>
        ${active ? `<span class="db-list-check" aria-hidden="true">${svgIcon('check')}</span>` : ''}
      </button>`;
    }).join('');

    const showNewDbForm = peekState.addingDb || dbs.length === 0;
    const newDbFormHTML = showNewDbForm
      ? `<form class="db-create-bar" data-db-peek-new-db-form><span class="db-create-ico" aria-hidden="true">${svgIcon('db')}</span><input type="text" class="db-create-inp" placeholder="Route to new database…" maxlength="64" autocomplete="off" spellcheck="false" /><button type="submit" class="db-create-submit">Add</button></form>`
      : '';

    const membersHTML = members.length
      ? members.map(m => `
          <button type="button" class="db-peek-member" data-db-peek-jump-map="${esc(m.mapId)}" data-db-peek-jump-node="${esc(m.nodeId)}" ${m.isUnplaced ? 'disabled' : ''}>
            <span class="db-peek-member-title">${esc(m.title)}</span>
            <span class="db-peek-member-meta">${esc(m.isUnplaced ? 'Unplaced' : m.mapName)}</span>
          </button>
        `).join('')
      : `<div class="db-peek-empty">No blocks assigned to this group yet.</div>`;

    peekEl.innerHTML = `
      <div class="db-peek-head">
        <span class="db-peek-glyph" aria-hidden="true">${svgGroupMarker(grp.glyph)}</span>
        <input type="text" class="db-peek-name-inp" data-db-peek-name value="${esc(grp.name)}" placeholder="Name this group…" maxlength="48" autocomplete="off" spellcheck="false" aria-label="Group name" />
        <span class="db-peek-count">${members.length}</span>
        <button type="button" class="db-peek-close" data-db-peek-close aria-label="Close">×</button>
      </div>
      ${groupTabsHTML}
      <div class="db-peek-route">
        <div class="db-sec-head">
          <span class="db-sec-title">Route group to database</span>
          ${dbs.length > 0 && !peekState.addingDb ? `<button type="button" class="db-sec-act" data-db-peek-add-db>+ New</button>` : ''}
        </div>
        ${dbs.length > 0 ? `<div class="db-list">${routeRowsHTML}</div>` : ''}
        ${newDbFormHTML}
      </div>
      <div class="db-peek-members-wrap">
        <div class="db-sec-head"><span class="db-sec-title">Blocks in group</span></div>
        <div class="db-peek-list">${membersHTML}</div>
      </div>
    `;

    peekEl.hidden = false;
    peekEl.classList.add('open');

    const anchor = anchorEl || (visState.open ? visEl : null);
    if (anchor) {
      clampPopoverPosition(peekEl, anchor.getBoundingClientRect(), { side: 'right', gap: 10, fallbackWidth: 272, fallbackHeight: 260 });
    }

    if (peekState.addingDb) {
      const inp = peekEl.querySelector('[data-db-peek-new-db-form] input');
      if (inp) setTimeout(() => inp.focus(), 10);
    }
  }

  if (peekEl) {
    peekEl.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('[data-db-peek-close]')) {
        closeUnnamedGroupPeek();
        return;
      }
      const sw = e.target.closest('[data-db-peek-switch]');
      if (sw) {
        peekState.groupId = sw.dataset.dbPeekSwitch;
        peekState.addingDb = false;
        renderUnnamedGroupPeek();
        return;
      }
      const rt = e.target.closest('[data-db-peek-route]');
      if (rt) {
        routeUnnamedGroupToDatabase(peekState.groupId, rt.dataset.dbPeekRoute, 'toggle');
        renderUnnamedGroupPeek();
        if (visState.open) renderDataBlockVisualiser();
        if (ovState.open) renderDatabasesOverlay();
        return;
      }
      if (e.target.closest('[data-db-peek-add-db]')) {
        peekState.addingDb = true;
        renderUnnamedGroupPeek();
        return;
      }
      const jump = e.target.closest('[data-db-peek-jump-node]');
      if (jump && !jump.disabled) {
        const mid = jump.dataset.dbPeekJumpMap;
        const nid = jump.dataset.dbPeekJumpNode;
        closeUnnamedGroupPeek();
        closeDataBlockVisualiser();
        jumpToRecordOrigin(mid, nid);
      }
    });

    peekEl.addEventListener('change', e => {
      const nameInp = e.target.closest('[data-db-peek-name]');
      if (nameInp && peekState.groupId) {
        renameUnnamedGroup(peekState.groupId, nameInp.value);
        if (visState.open) renderDataBlockVisualiser();
        if (ovState.open) renderDatabasesOverlay();
      }
    });

    peekEl.addEventListener('submit', e => {
      e.preventDefault();
      e.stopPropagation();
      if (e.target.matches('[data-db-peek-new-db-form]')) {
        const inp = e.target.querySelector('input');
        const name = inp ? inp.value.trim() : '';
        if (name && peekState.groupId) {
          const created = createWorkspaceDatabase(name);
          if (created) routeUnnamedGroupToDatabase(peekState.groupId, created.id, 'add');
        }
        peekState.addingDb = false;
        renderUnnamedGroupPeek();
        if (visState.open) renderDataBlockVisualiser();
        if (ovState.open) renderDatabasesOverlay();
      }
    });

    peekEl.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeUnnamedGroupPeek();
      }
    });
  }

  // --------------------------------------------------------------------------
  // 3. SAFE-DELETE INLINE POPOVER (ANCHORED AT DELETED BLOCK LOCATION)
  // --------------------------------------------------------------------------
  function closeSafeDeletePopover() {
    safeDelState.open = false;
    safeDelState.targetId = null;
    if (safeDelEl) {
      safeDelEl.hidden = true;
      safeDelEl.classList.remove('open');
    }
  }

  function requestSafeDelete(id = null) {
    const dbTargets = typeof getSelectedDataBlockTargetsForDelete === 'function'
      ? getSelectedDataBlockTargetsForDelete(id)
      : [];
    if (!dbTargets.length || !safeDelEl) {
      deleteNode(id);
      return;
    }
    safeDelState.open = true;
    safeDelState.targetId = id || (dbTargets[0] ? dbTargets[0].id : selectedId);
    const count = dbTargets.length;
    safeDelEl.innerHTML = `
      <div class="db-sdel-title">${count > 1 ? `Remove ${count} database blocks?` : 'Remove database block?'}</div>
      <div class="db-sdel-sub">Keep records in Databases as Unplaced, or delete everywhere.</div>
      <div class="db-sdel-actions">
        <button type="button" class="db-sdel-btn is-primary" data-db-sdel="unplaced">Remove from page</button>
        <button type="button" class="db-sdel-btn is-danger" data-db-sdel="everywhere">Delete everywhere</button>
        <button type="button" class="db-sdel-btn is-cancel" data-db-sdel="cancel">Cancel</button>
      </div>
    `;
    safeDelEl.hidden = false;
    safeDelEl.classList.add('open');

    const anchorNodeId = dbTargets[0]?.id || safeDelState.targetId;
    const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(anchorNodeId) : anchorNodeId;
    const nodeEl = anchorNodeId ? document.querySelector(`.node[data-id="${safeId}"]`) : null;
    const fallbackRect = {
      left: (window.innerWidth || 1280) / 2 - 120,
      right: (window.innerWidth || 1280) / 2 + 120,
      top: (window.innerHeight || 800) / 2 - 40,
      bottom: (window.innerHeight || 800) / 2 + 40,
      width: 240,
      height: 80
    };
    clampPopoverPosition(safeDelEl, nodeEl ? nodeEl.getBoundingClientRect() : fallbackRect, { gap: 10, fallbackWidth: 254, fallbackHeight: 118 });
  }

  if (safeDelEl) {
    safeDelEl.addEventListener('click', e => {
      e.stopPropagation();
      const btn = e.target.closest('[data-db-sdel]');
      if (!btn) return;
      const act = btn.dataset.dbSdel;
      const tid = safeDelState.targetId;
      closeSafeDeletePopover();
      if (act === 'unplaced') {
        deleteNode(tid, { archiveToUnplaced: true });
      } else if (act === 'everywhere') {
        deleteNode(tid, { archiveToUnplaced: false });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 4. WORKSPACE DATABASES OVERLAY (CARD DECK, GROUPED BOARD, MINIMAL TABLE)
  // --------------------------------------------------------------------------
  function isDatabasesOverlayOpen() {
    return Boolean(ovState.open && ovEl && !ovEl.hidden);
  }

  function openDatabasesOverlay() {
    if (!ovEl) return;
    if (typeof closeOverlays === 'function') closeOverlays();
    closeDataBlockVisualiser();
    closeSafeDeletePopover();
    ovState.open = true;
    ovEl.hidden = false;
    ovEl.classList.add('open');
    if (topDbBtn) {
      topDbBtn.classList.add('active');
      topDbBtn.setAttribute('aria-pressed', 'true');
    }
    renderDatabasesOverlay();
  }

  function closeDatabasesOverlay() {
    ovState.open = false;
    if (ovEl) {
      ovEl.hidden = true;
      ovEl.classList.remove('open');
    }
    closeUnnamedGroupPeek();
    if (topDbBtn) {
      topDbBtn.classList.remove('active');
      topDbBtn.setAttribute('aria-pressed', 'false');
    }
  }

  function toggleDatabasesOverlay() {
    if (isDatabasesOverlayOpen()) closeDatabasesOverlay();
    else openDatabasesOverlay();
  }

  function refreshDatabasesViewIfOpen() {
    if (isDatabasesOverlayOpen()) renderDatabasesOverlay();
  }

  function getFilteredWorkspaceRecords(allRecords) {
    const q = ovState.search.trim().toLowerCase();
    return allRecords.filter(rec => {
      if (ovState.dbFilter === 'unplaced') {
        if (!rec.isUnplaced) return false;
      } else if (ovState.dbFilter === 'unassigned') {
        if ((rec.databaseIds || []).length > 0) return false;
      } else if (ovState.dbFilter !== 'all') {
        if (!(rec.databaseIds || []).includes(ovState.dbFilter)) return false;
      }
      if (ovState.groupFilter !== 'all') {
        if (!(rec.groupIds || []).includes(ovState.groupFilter)) return false;
      }
      if (ovState.pageFilter !== 'all') {
        if ((rec.origin?.mapId || '') !== ovState.pageFilter) return false;
      }
      if (ovState.tagFilter !== 'all') {
        const sepIdx = ovState.tagFilter.indexOf('::');
        if (sepIdx > 0) {
          const fk = ovState.tagFilter.slice(0, sepIdx);
          const fv = ovState.tagFilter.slice(sepIdx + 2);
          if ((rec.fields || {})[fk] !== fv) return false;
        }
      }
      if (q) {
        const hay = [
          rec.title,
          rec.body,
          rec.origin?.mapName,
          rec.parentRelation?.title,
          rec.sourceAnchor?.sourceTitle,
          rec.sourceAnchor?.quote,
          ...(rec.sourceTags || []),
          ...(rec.sourceRefs || []).map(r => `${r.sourceTitle || ''} ${r.quote || ''}`),
          ...Object.entries(rec.fields || {}).map(([k, v]) => `${k} ${v}`)
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function collectAllTagKeysAndPairs(records) {
    const keys = new Set();
    const pairs = new Set();
    records.forEach(r => {
      Object.entries(r.fields || {}).forEach(([k, v]) => {
        keys.add(k);
        pairs.add(`${k}::${v}`);
      });
    });
    return { keys: [...keys], pairs: [...pairs] };
  }

  function renderSlotMediaStripHTML(rec) {
    const strips = [];
    const ownImages = (rec.ownMedia || []).filter(m => m && m.src);
    if (ownImages.length) {
      strips.push({ label: 'Media', items: ownImages });
    }
    Object.entries(rec.slotAttachments || {}).forEach(([fieldName, items]) => {
      if (Array.isArray(items) && items.length) {
        strips.push({ label: fieldName, items });
      }
    });
    if (!strips.length) return '';
    return `<div class="db-card-slots">
      ${strips.map(st => {
        const thumbs = st.items.map(it => {
          if (it.kind === 'image' && it.src) {
            return `<img class="db-slot-thumb" src="${esc(it.src)}" alt="${esc(it.title || 'Attachment')}" title="${esc(it.caption || it.title || '')}" />`;
          }
          return `<span class="db-slot-note" title="${esc(it.text || it.title || '')}">${esc(it.title || 'Item')}</span>`;
        }).join('');
        return `<div class="db-slot-group">
          <span class="db-slot-lbl">${esc(st.label)} <span class="db-mono-num">${st.items.length}</span></span>
          <div class="db-slot-items">${thumbs}</div>
        </div>`;
      }).join('')}
    </div>`;
  }

  function renderRecordSourceLinkHTML(rec, compact = false) {
    const a = rec && rec.sourceAnchor;
    if (!a || !a.sourceId) return '';
    const liveSrc = typeof getSourceById === 'function' ? getSourceById(a.sourceId) : null;
    const title = (liveSrc && liveSrc.title) || a.sourceTitle || 'Source';
    const isPdf = !liveSrc || liveSrc.kind === 'pdf';
    const p1 = (a.loc && a.loc.page) || a.page || 1;
    const p2 = (a.loc && a.loc.pageEnd) || a.pageEnd || p1;
    const pageLabel = isPdf && typeof formatSourcePageLabel === 'function'
      ? formatSourcePageLabel(p1, p2, liveSrc?.kind || 'pdf')
      : (isPdf && p1 ? `p. ${p1}` : '');
    const label = compact
      ? (pageLabel ? `Open source · ${pageLabel}` : 'Open source')
      : (pageLabel ? `${title} · ${pageLabel}` : title);
    return `<button type="button" class="db-origin-btn is-source-jump" data-db-ov-open-source-id="${esc(a.sourceId)}" data-db-ov-open-mark-id="${esc(a.markId || '')}" data-db-ov-open-source-page="${Number(p1)}" title="Open source · ${esc(title)}${pageLabel ? ` (${esc(pageLabel)})` : ''}">
      <span>${esc(label)}</span>
      <span class="db-origin-arr" aria-hidden="true">↗</span>
    </button>`;
  }

  function renderCardDeckHTML(filtered, dbs) {
    const dbNameById = new Map(dbs.map(d => [d.id, d.name]));
    const modeLabel = { mindmap: 'Mind Map', freeform: 'Freeform', page: 'Page' };
    return `<div class="db-deck-grid">
      ${filtered.map(rec => {
        const dbNames = (rec.databaseIds || []).map(id => dbNameById.get(id)).filter(Boolean);
        const groups = (rec.groupIds || []).map(gid => getUnnamedGroupById(gid)).filter(Boolean);
        const fieldEntries = Object.entries(rec.fields || {});
        const metaParts = [];
        if (rec.role === 'record') metaParts.push(`<span class="db-meta-role">Record</span>`);
        if (rec.isUnplaced) metaParts.push(`<span class="db-meta-unplaced">Unplaced</span>`);
        dbNames.forEach(nm => metaParts.push(`<span class="db-meta-db">${esc(nm)}</span>`));
        groups.forEach(g => metaParts.push(`<button type="button" class="db-meta-grp-btn" data-db-ov-peek="${esc(g.id)}" title="Peek & route group">${esc(formatUnnamedGroupLabel(g))}</button>`));

        const fieldsHTML = fieldEntries.map(([k, v]) => `
          <span class="db-meta-kv">
            <span class="db-meta-k">${esc(k)}:</span>
            <input type="text" class="db-meta-v-inp" data-db-edit-field-rec="${esc(rec.recordKey)}" data-db-edit-field-key="${esc(k)}" value="${esc(v)}" size="${Math.max(4, Math.min(20, v.length + 1))}" aria-label="${esc(k)}" />
          </span>
        `).join('<span class="db-meta-dot" aria-hidden="true">·</span>');

        const parentRelHTML = rec.parentRelation
          ? `<button type="button" class="db-rel-link" data-db-ov-jump-map="${esc(rec.parentRelation.mapId)}" data-db-ov-jump-node="${esc(rec.parentRelation.nodeId)}" title="Jump to parent record">↳ ${esc(rec.parentRelation.title)}</button>`
          : '';

        const sourceLinkHTML = renderRecordSourceLinkHTML(rec, false);
        const originHTML = rec.isUnplaced
          ? `<span class="db-origin-muted">Unplaced · ${esc(rec.origin?.mapName || 'Removed')}</span>
             <button type="button" class="db-origin-del" data-db-ov-del-unplaced="${esc(rec.recordKey)}" title="Delete unplaced record">Delete</button>`
          : `<button type="button" class="db-origin-btn" data-db-ov-jump-map="${esc(rec.origin.mapId)}" data-db-ov-jump-node="${esc(rec.origin.nodeId)}" title="Jump to original block">
               <span>${esc(rec.origin.mapName)}</span>
               <span class="db-meta-dot">·</span>
               <span>${esc(modeLabel[rec.origin.mode] || 'Canvas')}</span>
               <span class="db-origin-arr" aria-hidden="true">↗</span>
             </button>`;

        return `<article class="db-card ${rec.isUnplaced ? 'is-unplaced' : ''}" data-db-rec="${esc(rec.recordKey)}">
          <div class="db-card-top">
            <div class="db-card-meta-line">${metaParts.length ? metaParts.join('<span class="db-meta-dot" aria-hidden="true">·</span>') : '<span class="db-meta-muted">Unassigned</span>'}</div>
            ${parentRelHTML}
          </div>
          <input type="text" class="db-card-title-inp" data-db-edit-title="${esc(rec.recordKey)}" value="${esc(rec.title)}" aria-label="Record title" />
          ${rec.body ? `<textarea class="db-card-body-inp" data-db-edit-body="${esc(rec.recordKey)}" rows="2" aria-label="Record body">${esc(rec.body)}</textarea>` : ''}
          ${renderSlotMediaStripHTML(rec)}
          <div class="db-card-fields">
            ${fieldsHTML}
            <button type="button" class="db-add-kv-btn" data-db-ov-add-kv="${esc(rec.recordKey)}" title="Add Key: Value tag">+ tag</button>
          </div>
          <div class="db-card-foot">${originHTML}${sourceLinkHTML}</div>
        </article>`;
      }).join('')}
    </div>`;
  }

  function renderGroupedBoardHTML(filtered, allKeys, dbs) {
    const groupKey = (ovState.boardGroupKey && ovState.boardGroupKey !== 'auto')
      ? ovState.boardGroupKey
      : (allKeys[0] || '__page__');
    const colMap = new Map();
    const isPageGrouping = groupKey === '__page__';
    const isDbGrouping = groupKey === '__db__';
    const dbNameById = new Map(dbs.map(d => [d.id, d.name]));

    filtered.forEach(rec => {
      let colVals = [];
      if (isPageGrouping) {
        colVals = [rec.isUnplaced ? 'Unplaced' : (rec.origin?.mapName || 'Untitled')];
      } else if (isDbGrouping) {
        colVals = (rec.databaseIds || []).map(id => dbNameById.get(id)).filter(Boolean);
        if (!colVals.length) colVals = ['Unassigned'];
      } else {
        const val = (rec.fields || {})[groupKey];
        colVals = [val || 'Uncategorized'];
      }
      colVals.forEach(cv => {
        if (!colMap.has(cv)) colMap.set(cv, []);
        colMap.get(cv).push(rec);
      });
    });

    const colNames = [...colMap.keys()];
    return `<div class="db-board">
      ${colNames.map(colName => {
        const items = colMap.get(colName) || [];
        return `<div class="db-board-col">
          <div class="db-board-col-head">
            <span class="db-board-col-title">${esc(colName)}</span>
            <span class="db-board-col-count">${items.length}</span>
          </div>
          <div class="db-board-col-list">
            ${items.map(rec => {
              const otherFields = Object.entries(rec.fields || {}).filter(([k]) => k !== groupKey);
              const moveSelectHTML = (!isPageGrouping && !isDbGrouping && colNames.length > 1)
                ? `<select class="db-board-move" data-db-board-move-rec="${esc(rec.recordKey)}" data-db-board-move-key="${esc(groupKey)}" aria-label="Change ${esc(groupKey)}">
                    ${colNames.map(cn => `<option value="${esc(cn === 'Uncategorized' ? '' : cn)}" ${cn === colName ? 'selected' : ''}>${esc(cn)}</option>`).join('')}
                  </select>`
                : '';
              return `<div class="db-board-card ${rec.isUnplaced ? 'is-unplaced' : ''}">
                <input type="text" class="db-card-title-inp is-compact" data-db-edit-title="${esc(rec.recordKey)}" value="${esc(rec.title)}" aria-label="Record title" />
                ${renderSlotMediaStripHTML(rec)}
                ${otherFields.length ? `<div class="db-board-kv">${otherFields.map(([k, v]) => `<span>${esc(k)}: ${esc(v)}</span>`).join('<span class="db-meta-dot">·</span>')}</div>` : ''}
                <div class="db-board-card-foot">
                  ${rec.isUnplaced
                    ? `<span class="db-origin-muted">Unplaced</span>`
                    : `<button type="button" class="db-origin-btn" data-db-ov-jump-map="${esc(rec.origin.mapId)}" data-db-ov-jump-node="${esc(rec.origin.nodeId)}">${esc(rec.origin.mapName)} ↗</button>`}
                  ${renderRecordSourceLinkHTML(rec, true)}
                  ${moveSelectHTML}
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>`;
  }

  function renderMinimalTableHTML(filtered, allKeys, dbs) {
    const dbNameById = new Map(dbs.map(d => [d.id, d.name]));
    return `<div class="db-table-wrap">
      <table class="db-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Databases</th>
            ${allKeys.map(k => `<th>${esc(k)}</th>`).join('')}
            <th>Media / Slots</th>
            <th>Origin</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.map(rec => {
            const dbNames = (rec.databaseIds || []).map(id => dbNameById.get(id)).filter(Boolean);
            const groups = (rec.groupIds || []).map(gid => getUnnamedGroupById(gid)).filter(Boolean).map(g => formatUnnamedGroupLabel(g));
            const dbText = [...dbNames, ...groups].join(' · ') || '—';
            const slotSummary = [];
            if ((rec.ownMedia || []).length) slotSummary.push(`Media (${rec.ownMedia.length})`);
            Object.entries(rec.slotAttachments || {}).forEach(([k, arr]) => {
              if (arr && arr.length) slotSummary.push(`${k} (${arr.length})`);
            });
            return `<tr class="${rec.isUnplaced ? 'is-unplaced' : ''}">
              <td class="db-td-title">
                <input type="text" class="db-tbl-inp" data-db-edit-title="${esc(rec.recordKey)}" value="${esc(rec.title)}" aria-label="Title" />
              </td>
              <td class="db-td-muted">${esc(dbText)}</td>
              ${allKeys.map(k => {
                const val = (rec.fields || {})[k] || '';
                return `<td class="db-td-kv"><input type="text" class="db-tbl-inp" data-db-edit-field-rec="${esc(rec.recordKey)}" data-db-edit-field-key="${esc(k)}" value="${esc(val)}" placeholder="—" aria-label="${esc(k)}" /></td>`;
              }).join('')}
              <td class="db-td-mono">${esc(slotSummary.join(' · ') || '—')}</td>
              <td class="db-td-origin">
                ${rec.isUnplaced
                  ? `<span class="db-origin-muted">Unplaced</span> <button type="button" class="db-origin-del" data-db-ov-del-unplaced="${esc(rec.recordKey)}">×</button>`
                  : `<button type="button" class="db-origin-btn" data-db-ov-jump-map="${esc(rec.origin.mapId)}" data-db-ov-jump-node="${esc(rec.origin.nodeId)}">${esc(rec.origin.mapName)} ↗</button>`}
                ${renderRecordSourceLinkHTML(rec, true)}
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
  }

  function renderDatabasesOverlay() {
    if (!ovEl || !ovState.open) return;
    const allRecords = projectWorkspaceRecords();
    const dbs = getWorkspaceDatabases();
    const groups = getUnnamedGroups();
    const maps = getAllWorkspaceMapsWithLiveNodes();
    const filtered = getFilteredWorkspaceRecords(allRecords);
    const { keys: allKeys, pairs: allPairs } = collectAllTagKeysAndPairs(allRecords);

    if (ovCountEl) ovCountEl.textContent = String(filtered.length);

    // Sync layout switcher buttons
    ovEl.querySelectorAll('[data-db-layout]').forEach(btn => {
      const active = btn.dataset.dbLayout === ovState.layout;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Render compact filter strip
    if (ovFiltersEl) {
      const unplacedCount = allRecords.filter(r => r.isUnplaced).length;
      const dbTabs = [
        `<button type="button" class="db-ov-tab ${ovState.dbFilter === 'all' ? 'active' : ''}" data-db-filter-db="all">All <span class="db-mono-num">${allRecords.length}</span></button>`,
        ...dbs.map(d => {
          const cnt = allRecords.filter(r => (r.databaseIds || []).includes(d.id)).length;
          const active = ovState.dbFilter === d.id;
          return `<span class="db-ov-tab-wrap ${active ? 'active' : ''}">
            <button type="button" class="db-ov-tab ${active ? 'active' : ''}" data-db-filter-db="${esc(d.id)}">${esc(d.name)} <span class="db-mono-num">${cnt}</span></button>
            ${active ? `<button type="button" class="db-ov-tab-del" data-db-ov-del-db="${esc(d.id)}" title="Delete database">×</button>` : ''}
          </span>`;
        }),
        ...(unplacedCount ? [`<button type="button" class="db-ov-tab ${ovState.dbFilter === 'unplaced' ? 'active' : ''}" data-db-filter-db="unplaced">Unplaced <span class="db-mono-num">${unplacedCount}</span></button>`] : [])
      ].join('');

      const boardGroupSelHTML = ovState.layout === 'board'
        ? `<select class="db-ov-select" data-db-ov-board-key aria-label="Group board by">
            <option value="auto" ${ovState.boardGroupKey === 'auto' ? 'selected' : ''}>Group: Auto</option>
            ${allKeys.map(k => `<option value="${esc(k)}" ${ovState.boardGroupKey === k ? 'selected' : ''}>Group: ${esc(k)}</option>`).join('')}
            <option value="__db__" ${ovState.boardGroupKey === '__db__' ? 'selected' : ''}>Group: Database</option>
            <option value="__page__" ${ovState.boardGroupKey === '__page__' ? 'selected' : ''}>Group: Page</option>
          </select>`
        : '';

      ovFiltersEl.innerHTML = `
        <div class="db-ov-tabs">${dbTabs}</div>
        <div class="db-ov-controls">
          ${groups.length ? `
            <select class="db-ov-select" data-db-ov-filter-group aria-label="Filter by unnamed group">
              <option value="all">Group: All</option>
              ${groups.map(g => `<option value="${esc(g.id)}" ${ovState.groupFilter === g.id ? 'selected' : ''}>${esc(formatUnnamedGroupLabel(g))}</option>`).join('')}
            </select>` : ''}
          ${allPairs.length ? `
            <select class="db-ov-select" data-db-ov-filter-tag aria-label="Filter by tag">
              <option value="all">Tag: All</option>
              ${allPairs.map(p => {
                const idx = p.indexOf('::');
                const lbl = `${p.slice(0, idx)}: ${p.slice(idx + 2)}`;
                return `<option value="${esc(p)}" ${ovState.tagFilter === p ? 'selected' : ''}>${esc(lbl)}</option>`;
              }).join('')}
            </select>` : ''}
          ${maps.length > 1 ? `
            <select class="db-ov-select" data-db-ov-filter-page aria-label="Filter by source page">
              <option value="all">Page: All</option>
              ${maps.map(m => `<option value="${esc(m.id)}" ${ovState.pageFilter === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
            </select>` : ''}
          ${boardGroupSelHTML}
          <input type="search" class="db-ov-search" data-db-ov-search value="${esc(ovState.search)}" placeholder="Search…" autocomplete="off" spellcheck="false" aria-label="Search records" />
        </div>
      `;
    }

    if (!ovBodyEl) return;

    if (!filtered.length) {
      const hasAnyData = allRecords.length > 0 || dbs.length > 0;
      ovBodyEl.innerHTML = `
        <div class="db-ov-empty">
          <div class="db-ov-empty-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6.2" rx="7" ry="2.8"/><path d="M5 6.2v11.6c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V6.2"/><path d="M5 12c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8"/></svg>
          </div>
          <div class="db-ov-empty-title">${hasAnyData ? 'No matching records' : 'No databases or blocks yet'}</div>
          <div class="db-ov-empty-sub">${hasAnyData
            ? 'Adjust your filters or promote more blocks from any canvas or page.'
            : 'Create your first database above, or select any block on a page and toggle Database Block on its floating toolbar.'}</div>
        </div>
      `;
      return;
    }

    if (ovState.layout === 'board') {
      ovBodyEl.innerHTML = renderGroupedBoardHTML(filtered, allKeys, dbs);
    } else if (ovState.layout === 'table') {
      ovBodyEl.innerHTML = renderMinimalTableHTML(filtered, allKeys, dbs);
    } else {
      ovBodyEl.innerHTML = renderCardDeckHTML(filtered, dbs);
    }
  }

  // Event bindings for Databases Overlay & Top Bar Toggle
  if (topDbBtn) {
    topDbBtn.addEventListener('click', e => {
      e.stopPropagation();
      toggleDatabasesOverlay();
    });
  }
  if (ovCloseBtn) {
    ovCloseBtn.addEventListener('click', () => closeDatabasesOverlay());
  }
  if (ovNewBtn && ovNewInput) {
    const commitNewDb = () => {
      const name = ovNewInput.value.trim();
      if (name) {
        const created = createWorkspaceDatabase(name);
        if (created) ovState.dbFilter = created.id;
      }
      ovNewInput.value = '';
      ovNewInput.hidden = true;
      renderDatabasesOverlay();
    };
    ovNewBtn.addEventListener('click', () => {
      if (ovNewInput.hidden) {
        ovNewInput.hidden = false;
        ovNewInput.focus();
      } else {
        commitNewDb();
      }
    });
    ovNewInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitNewDb();
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        ovNewInput.value = '';
        ovNewInput.hidden = true;
      }
    });
    ovNewInput.addEventListener('blur', () => {
      if (ovNewInput.value.trim()) commitNewDb();
      else ovNewInput.hidden = true;
    });
  }

  if (ovEl) {
    ovEl.addEventListener('click', e => {
      const layoutBtn = e.target.closest('[data-db-layout]');
      if (layoutBtn) {
        ovState.layout = layoutBtn.dataset.dbLayout;
        renderDatabasesOverlay();
        return;
      }
      const dbTab = e.target.closest('[data-db-filter-db]');
      if (dbTab) {
        ovState.dbFilter = dbTab.dataset.dbFilterDb;
        renderDatabasesOverlay();
        return;
      }
      const delDbBtn = e.target.closest('[data-db-ov-del-db]');
      if (delDbBtn) {
        const did = delDbBtn.dataset.dbOvDelDb;
        deleteWorkspaceDatabase(did);
        if (ovState.dbFilter === did) ovState.dbFilter = 'all';
        renderDatabasesOverlay();
        return;
      }
      const srcJumpBtn = e.target.closest('[data-db-ov-open-source-id]');
      if (srcJumpBtn) {
        const sid = srcJumpBtn.dataset.dbOvOpenSourceId || '';
        const mid = srcJumpBtn.dataset.dbOvOpenMarkId || '';
        const page = Number(srcJumpBtn.dataset.dbOvOpenSourcePage) || 1;
        closeDatabasesOverlay();
        if (typeof window.openSourceAtLocation === 'function') {
          window.openSourceAtLocation({ sourceId: sid, markId: mid, loc: mid ? null : { page, pageEnd: page } });
        }
        return;
      }
      const jumpBtn = e.target.closest('[data-db-ov-jump-node]');
      if (jumpBtn) {
        jumpToRecordOrigin(jumpBtn.dataset.dbOvJumpMap, jumpBtn.dataset.dbOvJumpNode);
        return;
      }
      const delUnplacedBtn = e.target.closest('[data-db-ov-del-unplaced]');
      if (delUnplacedBtn) {
        deleteUnplacedRecord(delUnplacedBtn.dataset.dbOvDelUnplaced);
        renderDatabasesOverlay();
        return;
      }
      const peekBtn = e.target.closest('[data-db-ov-peek]');
      if (peekBtn) {
        openUnnamedGroupPeek(peekBtn.dataset.dbOvPeek, peekBtn);
        return;
      }
      const addKvBtn = e.target.closest('[data-db-ov-add-kv]');
      if (addKvBtn) {
        const rKey = addKvBtn.dataset.dbOvAddKv;
        const wrap = addKvBtn.parentElement;
        if (wrap && !wrap.querySelector('.db-ov-add-kv-form')) {
          const form = document.createElement('form');
          form.className = 'db-inline-form is-tag db-ov-add-kv-form';
          form.dataset.dbOvKvForm = rKey;
          form.innerHTML = `<input type="text" name="k" class="db-inline-inp is-k" placeholder="Key" maxlength="32" autocomplete="off" /><span class="db-tag-sep">:</span><input type="text" name="v" class="db-inline-inp is-v" placeholder="Value" maxlength="120" autocomplete="off" /><button type="submit" class="db-inline-ok">↵</button>`;
          addKvBtn.replaceWith(form);
          const kInp = form.querySelector('input[name="k"]');
          if (kInp) kInp.focus();
        }
      }
    });

    ovEl.addEventListener('change', e => {
      const grpSel = e.target.closest('[data-db-ov-filter-group]');
      if (grpSel) { ovState.groupFilter = grpSel.value; renderDatabasesOverlay(); return; }
      const tagSel = e.target.closest('[data-db-ov-filter-tag]');
      if (tagSel) { ovState.tagFilter = tagSel.value; renderDatabasesOverlay(); return; }
      const pageSel = e.target.closest('[data-db-ov-filter-page]');
      if (pageSel) { ovState.pageFilter = pageSel.value; renderDatabasesOverlay(); return; }
      const boardKeySel = e.target.closest('[data-db-ov-board-key]');
      if (boardKeySel) { ovState.boardGroupKey = boardKeySel.value; renderDatabasesOverlay(); return; }

      const titleInp = e.target.closest('[data-db-edit-title]');
      if (titleInp) {
        updateWorkspaceRecord(titleInp.dataset.dbEditTitle, { title: titleInp.value });
        renderDatabasesOverlay();
        return;
      }
      const bodyInp = e.target.closest('[data-db-edit-body]');
      if (bodyInp) {
        updateWorkspaceRecord(bodyInp.dataset.dbEditBody, { body: bodyInp.value });
        renderDatabasesOverlay();
        return;
      }
      const fieldInp = e.target.closest('[data-db-edit-field-rec]');
      if (fieldInp) {
        updateWorkspaceRecord(fieldInp.dataset.dbEditFieldRec, {
          fieldKey: fieldInp.dataset.dbEditFieldKey,
          fieldValue: fieldInp.value
        });
        renderDatabasesOverlay();
        return;
      }
      const boardMove = e.target.closest('[data-db-board-move-rec]');
      if (boardMove) {
        updateWorkspaceRecord(boardMove.dataset.dbBoardMoveRec, {
          fieldKey: boardMove.dataset.dbBoardMoveKey,
          fieldValue: boardMove.value
        });
        renderDatabasesOverlay();
      }
    });

    ovEl.addEventListener('input', e => {
      const searchInp = e.target.closest('[data-db-ov-search]');
      if (searchInp) {
        ovState.search = searchInp.value;
        renderDatabasesOverlay();
        const fresh = ovEl.querySelector('[data-db-ov-search]');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      }
    });

    ovEl.addEventListener('submit', e => {
      if (e.target.matches('[data-db-ov-kv-form]')) {
        e.preventDefault();
        const rKey = e.target.dataset.dbOvKvForm;
        const k = e.target.querySelector('input[name="k"]')?.value.trim() || '';
        const v = e.target.querySelector('input[name="v"]')?.value.trim() || '';
        if (k && v) {
          updateWorkspaceRecord(rKey, { fieldKey: k, fieldValue: v });
        }
        renderDatabasesOverlay();
      }
    });
  }

  // Outside click & Escape dismissal
  document.addEventListener('mousedown', e => {
    if (visState.open && !e.target.closest('#db-visualiser, #db-group-peek, #float-btn-datablock')) {
      closeDataBlockVisualiser();
    } else if (peekState.open && !e.target.closest('#db-group-peek, [data-db-vis-peek], [data-db-ov-peek]')) {
      closeUnnamedGroupPeek();
    }
    if (safeDelState.open && !e.target.closest('#db-safe-delete-popover')) {
      closeSafeDeletePopover();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (safeDelState.open) {
        e.stopPropagation();
        closeSafeDeletePopover();
      } else if (peekState.open) {
        e.stopPropagation();
        closeUnnamedGroupPeek();
      } else if (visState.open) {
        e.stopPropagation();
        closeDataBlockVisualiser();
      } else if (isDatabasesOverlayOpen()) {
        e.stopPropagation();
        closeDatabasesOverlay();
      }
    }
  }, true);

  // Expose clean global hooks consumed by toolbars.js, model.js, and interactions.js
  window.syncDataBlockFloatButton = syncDataBlockFloatButton;
  window.handleFloatDataBlockToggle = handleFloatDataBlockToggle;
  window.closeDataBlockVisualiser = closeDataBlockVisualiser;
  window.closeUnnamedGroupPeek = closeUnnamedGroupPeek;
  window.closeSafeDeletePopover = closeSafeDeletePopover;
  window.requestSafeDelete = requestSafeDelete;
  window.openDatabasesOverlay = openDatabasesOverlay;
  window.closeDatabasesOverlay = closeDatabasesOverlay;
  window.toggleDatabasesOverlay = toggleDatabasesOverlay;
  window.isDatabasesOverlayOpen = isDatabasesOverlayOpen;
  window.refreshDatabasesViewIfOpen = refreshDatabasesViewIfOpen;
})();
