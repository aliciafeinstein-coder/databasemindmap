(() => {
  'use strict';

  /**
   * Direct-Manipulation Block Interaction Engine (Canva / LiveDiagram / Craft inspired)
   *
   * Architecture:
   * - Single unified interaction state machine with strict gesture ownership
   * - 4-level selection hierarchy:
   *     0: NONE     — nothing selected
   *     1: BLOCK    — one or more blocks selected (Cmd/Ctrl or Shift multi-select)
   *     2: INTERNAL — drilled inside a composite block (table columns/rows/cells, mind-map nodes, embed controls)
   *     3: EDITING  — actively typing inside editable content (simple text/heading, table cell, map node, excerpt note)
   * - Physical-pickup drag preserving exact grab offset + jitter-free live spatial layout preview (FLIP reflow)
   * - Direct boundary resizing for standalone blocks, multi-column rows, and internal table columns (independently)
   * - Context-aware, globally locked cursors during active manipulation (zero flicker)
   */

  const state = {
    studyId: null,
    level: 0, // 0=NONE, 1=BLOCK, 2=INTERNAL, 3=EDITING
    selectedBlocks: new Set(),
    explicitSelectionId: null,
    containerScope: null,
    enteredBlockId: null,
    // Internal component selection when level === 2 (or anchor during level === 3)
    // { kind: 'table-col', blockId, col }
    // | { kind: 'table-row', blockId, row }
    // | { kind: 'table-cell', blockId, row, col }
    // | { kind: 'table-range', blockId, r1, c1, r2, c2 }
    // | { kind: 'map-node', blockId, nodeId }
    internalSel: null,
    // Active Level 3 cell text editing target (distinct from Level 2 cell selection)
    // { blockId, row, col } | null
    editingCell: null,
    // Strict single active gesture owner (pointerdown -> pointermove -> pointerup/cancel)
    gesture: null,
  };

  // Free Canvas table state (when #studyBlocks.study-board is active)
  const boardState = {
    internalSel: null,
    editingCell: null,
    lastSelectedIds: new Set(),
  };

  function getDocContainer() {
    return document.querySelector('#studyBlocks.document-drop');
  }

  function getBoardContainer() {
    return document.querySelector('#studyBlocks.study-board');
  }

  function getAnyStudyContainer() {
    return getDocContainer() || getBoardContainer();
  }

  function getContainerZoom(el) {
    const world = el?.closest?.('.board-world');
    if (!world) return 1;
    const z = parseFloat(world.style.zoom);
    return Number.isFinite(z) && z > 0 ? z : 1;
  }

  function isReadingMode() {
    return document.body.classList.contains('reading-study');
  }

  function currentStudyId() {
    return typeof studyId !== 'undefined' ? studyId : null;
  }

  function currentNode() {
    const sid = currentStudyId();
    return sid && typeof ensureStudy === 'function' ? ensureStudy(sid) : null;
  }

  function getBlockObj(id) {
    return id && typeof blockData === 'function' ? blockData(id) : null;
  }

  function getBlockEl(id, container = getAnyStudyContainer()) {
    if (!id || !container) return null;
    return container.querySelector(`.study-block[data-study-block="${CSS.escape(id)}"]`);
  }

  function getTableWrap(blockEl) {
    if (!blockEl) return null;
    const wrap = blockEl.querySelector('.c15-table-wrap');
    if (wrap) return wrap;
    const table = blockEl.querySelector('table.study-table');
    if (!table || !table.parentElement) return null;
    if (getComputedStyle(table.parentElement).position === 'static') {
      table.parentElement.style.position = 'relative';
    }
    return table.parentElement;
  }

  function getTableRows(tableEl) {
    return tableEl ? [...tableEl.querySelectorAll(':scope > tbody > tr, :scope > tr')] : [];
  }

  function getTableCellEl(blockId, row, col, isBoard = false) {
    const container = isBoard ? getBoardContainer() : getDocContainer();
    const blockEl = getBlockEl(blockId, container);
    const table = blockEl?.querySelector('table.study-table');
    const rows = getTableRows(table);
    return rows[row]?.children?.[col] || null;
  }

  function findTableCell(target) {
    return target?.closest?.('td[data-c15-cell], td[data-study-cell]') || null;
  }

  function parseTableCellCoords(td) {
    const raw = td?.dataset?.c15Cell || td?.dataset?.studyCell || '';
    const parts = raw.split(':');
    if (parts.length < 3) return null;
    const row = Number(parts[1]);
    const col = Number(parts[2]);
    if (!Number.isFinite(row) || !Number.isFinite(col)) return null;
    return { blockId: parts[0], row, col, raw };
  }

  function placeCaretAtPointOrEnd(el, clientX, clientY) {
    if (!el) return;
    el.focus();
    try {
      let range = null;
      if (typeof clientX === 'number' && typeof clientY === 'number') {
        if (document.caretRangeFromPoint) {
          const r = document.caretRangeFromPoint(clientX, clientY);
          if (r && el.contains(r.startContainer)) range = r;
        } else if (document.caretPositionFromPoint) {
          const pos = document.caretPositionFromPoint(clientX, clientY);
          if (pos && el.contains(pos.offsetNode)) {
            range = document.createRange();
            range.setStart(pos.offsetNode, pos.offset);
            range.collapse(true);
          }
        }
      }
      if (!range) {
        range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
      }
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch {}
  }

  function selectAllInEditable(el) {
    if (!el) return;
    el.focus();
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch {}
  }

  function classifyBlockKind(blockEl, blockId) {
    const b = getBlockObj(blockId);
    if (b) {
      if (b.kind === 'table') return 'table';
      if (b.kind === 'map') return 'map';
      if (b.kind === 'heading') return 'heading';
      if (b.kind === 'note') return 'text';
      if (b.kind === 'excerpt') return 'excerpt';
      if (b.kind === 'source') {
        const s = typeof st === 'function' ? st().sources?.[b.source] : null;
        if (s?.kind === 'image') return 'image';
        return 'embed';
      }
      if (b.kind === 'shape') return 'shape';
    }
    if (blockEl?.querySelector('.study-table')) return 'table';
    if (blockEl?.querySelector('.map-area')) return 'map';
    if (blockEl?.classList.contains('ls-canvas-image')) return 'image';
    if (blockEl?.querySelector('.excerpt-body')) return 'excerpt';
    if (blockEl?.querySelector('.study-edit')) return 'text';
    return 'embed';
  }

  function isCompositeKind(kind) {
    return kind === 'table' || kind === 'map' || kind === 'embed';
  }

  function isSimpleEditableKind(kind) {
    return kind === 'text' || kind === 'heading';
  }

  function setGlobalCursor(cursorClass) {
    document.body.classList.remove(
      'ls-cursor-grabbing',
      'ls-cursor-move',
      'ls-cursor-col-resize',
      'ls-cursor-row-resize',
      'ls-cursor-ew-resize',
      'ls-cursor-nwse-resize',
      'ls-cursor-cell-select'
    );
    if (cursorClass) document.body.classList.add(cursorClass);
  }

  function blurActiveEditor() {
    try {
      const ae = document.activeElement;
      if (ae && ae !== document.body && typeof ae.blur === 'function') {
        ae.blur();
      }
      window.getSelection?.()?.removeAllRanges();
    } catch {}
  }

  function focusEditableAtEnd(el) {
    if (!el) return;
    el.focus();
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch {}
  }

  // ---------------------------------------------------------------------------
  // 1. Hierarchical Selection State & DOM Synchronization
  // ---------------------------------------------------------------------------

  function resetSelection() {
    state.explicitSelectionId=null;
    state.containerScope=null;
    if(typeof cancelHoverDrillTimer==='function')cancelHoverDrillTimer();
    hoverDrillScope=null;
    state.level = 0;
    state.selectedBlocks.clear();
    state.enteredBlockId = null;
    state.internalSel = null;
    state.editingCell = null;
    syncHierarchyDOM();
  }

  let recentDocBlock=null;
  function rememberDocBlock(id){if(id&&getDocContainer())recentDocBlock={study:currentStudyId(),id};}
  function selectBlock(blockId, { additive = false, range = false } = {}) {
    state.explicitSelectionId=null;
    state.containerScope=containerParentFor(blockId)?.id||null;
    rememberDocBlock(blockId);
    if (!blockId) {
      resetSelection();
      return;
    }
    state.studyId = currentStudyId();
    state.enteredBlockId = null;
    state.internalSel = null;
    state.editingCell = null;
    state.level = 1;

    if (range && state.selectedBlocks.size) {
      const container = getDocContainer();
      const ordered = container
        ? [...container.querySelectorAll('.study-block[data-study-block]')].map((el) => el.dataset.studyBlock)
        : [];
      const anchor = [...state.selectedBlocks][state.selectedBlocks.size - 1];
      const aIdx = ordered.indexOf(anchor);
      const bIdx = ordered.indexOf(blockId);
      if (aIdx >= 0 && bIdx >= 0) {
        const [lo, hi] = aIdx < bIdx ? [aIdx, bIdx] : [bIdx, aIdx];
        for (let i = lo; i <= hi; i++) state.selectedBlocks.add(ordered[i]);
      } else {
        state.selectedBlocks.add(blockId);
      }
    } else if (additive) {
      if (state.selectedBlocks.has(blockId)) {
        state.selectedBlocks.delete(blockId);
        if (!state.selectedBlocks.size) state.level = 0;
      } else {
        state.selectedBlocks.add(blockId);
      }
    } else {
      state.selectedBlocks.clear();
      state.selectedBlocks.add(blockId);
    }

    blurActiveEditor();
    syncHierarchyDOM();
  }

  function enterBlock(blockId, internalSel = null) {
    state.explicitSelectionId=null;
    state.containerScope=containerParentFor(blockId)?.id||null;
    rememberDocBlock(blockId);
    if (!blockId) return;
    state.studyId = currentStudyId();
    state.selectedBlocks.clear();
    state.enteredBlockId = blockId;
    state.internalSel = internalSel;
    state.editingCell = null;
    state.level = 2;
    syncHierarchyDOM();
  }

  function enterEditing(blockId, editableEl, internalSel = null) {
    state.explicitSelectionId=null;
    state.containerScope=containerParentFor(blockId)?.id||null;
    rememberDocBlock(blockId);
    state.studyId = currentStudyId();
    state.selectedBlocks.clear();
    const blockEl = getBlockEl(blockId);
    const kind = classifyBlockKind(blockEl, blockId);
    state.enteredBlockId = isCompositeKind(kind) ? blockId : null;
    state.internalSel = internalSel;
    if (kind === 'table' && internalSel?.kind === 'table-cell') {
      state.editingCell = { blockId, row: internalSel.row, col: internalSel.col };
    } else {
      state.editingCell = null;
    }
    state.level = 3;
    syncHierarchyDOM();
    if (editableEl && document.activeElement !== editableEl) {
      editableEl.focus();
    }
  }

  function stepUpLevel() {
    const container = getDocContainer();
    if (!container) return false;

    if (state.level === 3) {
      const active = document.activeElement;
      const activeBlock = active?.closest?.('.study-block[data-study-block]');
      const activeBlockId = activeBlock?.dataset.studyBlock || state.enteredBlockId;
      blurActiveEditor();

      if (state.enteredBlockId) {
        // Step from cell/node text editing -> Level 2 (inside composite block, keeping cell/node selected!)
        state.editingCell = null;
        state.level = 2;
        syncHierarchyDOM();
        return true;
      }
      if (activeBlockId) {
        // Step from editing a Text container -> whole Text container selected (Level 1),
        // or from an ordinary block -> that block selected (Level 1).
        const owner = window.__lsStudio?.writingContainerForBlock?.(currentNode(), activeBlockId, getBlockObj);
        if (owner) {
          selectTextGroup(owner.ids, owner.id);
          return true;
        }
        selectBlock(activeBlockId);
        return true;
      }
      resetSelection();
      return true;
    }

    if (state.level === 2) {
      const parentId = state.enteredBlockId;
      if (parentId) {
        selectBlock(parentId);
        return true;
      }
      resetSelection();
      return true;
    }

    if (state.level === 1 && state.selectedBlocks.size) {
      const groups=explicitGroupList(),ids=[...state.selectedBlocks],exact=selectedExplicitGroup(groups);
      const parent=groups.filter(g=>g.id!==exact?.id&&ids.every(id=>g.ids.includes(id))).sort((a,b)=>a.ids.length-b.ids.length)[0];
      if(parent){selectTextGroup(parent.ids,parent.id);return true;}
      resetSelection();
      return true;
    }

    return false;
  }

  // ---------------------------------------------------------------------------
  // 2. Table & Mind-Map Internal Controls Decoration (Level 2 & Level 3)
  // ---------------------------------------------------------------------------

  function ensureTableColgroup(tableEl, blockObj) {
    if (!tableEl || !blockObj || !Array.isArray(blockObj.cells) || !blockObj.cells.length) return;
    const colCount = blockObj.cells[0]?.length || 0;
    if (!colCount) return;

    const hasValidWidths = Array.isArray(blockObj.lsColWidths) && blockObj.lsColWidths.length === colCount;
    let colgroup = tableEl.querySelector(':scope > colgroup.ls-tbl-colgroup');

    if (!hasValidWidths) {
      if (Array.isArray(blockObj.lsColWidths) && blockObj.lsColWidths.length !== colCount) {
        delete blockObj.lsColWidths;
      }
      if (colgroup) colgroup.remove();
      return;
    }

    const sig = blockObj.lsColWidths.map((w) => Number(w).toFixed(2)).join(',');
    if (colgroup && colgroup.dataset.lsColSig === sig && colgroup.children.length === colCount) {
      return;
    }

    if (!colgroup) {
      colgroup = document.createElement('colgroup');
      colgroup.className = 'ls-tbl-colgroup';
      tableEl.prepend(colgroup);
    }
    const cols = [...colgroup.querySelectorAll('col')];
    if (cols.length !== colCount) {
      colgroup.innerHTML = blockObj.lsColWidths.map((w) => `<col style="width:${Number(w).toFixed(2)}%">`).join('');
    } else {
      blockObj.lsColWidths.forEach((w, i) => {
        const next = `${Number(w).toFixed(2)}%`;
        if (cols[i].style.width !== next) cols[i].style.width = next;
      });
    }
    colgroup.dataset.lsColSig = sig;
  }

  function ensureTableRowHeights(tableEl, blockObj) {
    if (!tableEl || !blockObj || !Array.isArray(blockObj.cells) || !blockObj.cells.length) return;
    const rows = getTableRows(tableEl);
    const rowCount = rows.length;
    if (!rowCount) return;

    const hasValidHeights = Array.isArray(blockObj.lsRowHeights) && blockObj.lsRowHeights.length === rowCount;
    if (!hasValidHeights) {
      if (Array.isArray(blockObj.lsRowHeights) && blockObj.lsRowHeights.length !== rowCount) {
        delete blockObj.lsRowHeights;
      }
      if (tableEl.dataset.lsRowHSig) {
        rows.forEach((tr) => {
          tr.style.height = '';
          [...tr.children].forEach((td) => {
            td.style.height = '';
          });
        });
        delete tableEl.dataset.lsRowHSig;
      }
      return;
    }

    const sig = blockObj.lsRowHeights.map((h) => (h ? Math.round(Number(h)) : '')).join(',');
    if (tableEl.dataset.lsRowHSig === sig) return;

    rows.forEach((tr, ri) => {
      const h = blockObj.lsRowHeights[ri];
      const next = Number.isFinite(h) && h > 0 ? `${Math.round(h)}px` : '';
      if (tr.style.height !== next) tr.style.height = next;
      [...tr.children].forEach((td) => {
        if (td.style.height !== next) td.style.height = next;
      });
    });
    tableEl.dataset.lsRowHSig = sig;
  }

  function clearTableHover(tableEl) {
    if (!tableEl) return;
    tableEl.classList.remove('ls-tbl-hover-divider', 'ls-tbl-hover-axis');
    tableEl.querySelectorAll('.ls-tbl-col-hover, .ls-tbl-row-hover').forEach((td) => {
      td.classList.remove('ls-tbl-col-hover', 'ls-tbl-row-hover');
    });
  }

  function getTableSelectionBounds(sel, editingCell, rowCount, colCount) {
    if (editingCell && rowCount > 0 && colCount > 0) {
      const r = Math.max(0, Math.min(rowCount - 1, editingCell.row));
      const c = Math.max(0, Math.min(colCount - 1, editingCell.col));
      return { minR: r, maxR: r, minC: c, maxC: c, isAxis: false, isEditing: true };
    }
    if (!sel || rowCount <= 0 || colCount <= 0) return null;
    if (sel.kind === 'table-cell') {
      const r = Math.max(0, Math.min(rowCount - 1, sel.row));
      const c = Math.max(0, Math.min(colCount - 1, sel.col));
      return { minR: r, maxR: r, minC: c, maxC: c, isAxis: false, isEditing: false };
    }
    if (sel.kind === 'table-range') {
      const minR = Math.max(0, Math.min(rowCount - 1, Math.min(sel.r1, sel.r2)));
      const maxR = Math.max(0, Math.min(rowCount - 1, Math.max(sel.r1, sel.r2)));
      const minC = Math.max(0, Math.min(colCount - 1, Math.min(sel.c1, sel.c2)));
      const maxC = Math.max(0, Math.min(colCount - 1, Math.max(sel.c1, sel.c2)));
      return { minR, maxR, minC, maxC, isAxis: false, isEditing: false };
    }
    if (sel.kind === 'table-col') {
      const c = Math.max(0, Math.min(colCount - 1, sel.col));
      return { minR: 0, maxR: rowCount - 1, minC: c, maxC: c, isAxis: true, isEditing: false };
    }
    if (sel.kind === 'table-row') {
      const r = Math.max(0, Math.min(rowCount - 1, sel.row));
      return { minR: r, maxR: r, minC: 0, maxC: colCount - 1, isAxis: true, isEditing: false };
    }
    return null;
  }

  function applyTableCellSelectionClasses(table, rows, blockId, sel, editCell, isEntered) {
    const isMultiRange =
      sel?.kind === 'table-range' && (sel.r1 !== sel.r2 || sel.c1 !== sel.c2);
    const rangeMinR = isMultiRange ? Math.min(sel.r1, sel.r2) : -1;
    const rangeMaxR = isMultiRange ? Math.max(sel.r1, sel.r2) : -1;
    const rangeMinC = isMultiRange ? Math.min(sel.c1, sel.c2) : -1;
    const rangeMaxC = isMultiRange ? Math.max(sel.c1, sel.c2) : -1;

    rows.forEach((tr, ri) => {
      [...tr.children].forEach((td, ci) => {
        const wantEditing = Boolean(
          isEntered && editCell && editCell.blockId === blockId && editCell.row === ri && editCell.col === ci
        );
        const wantCol = Boolean(!wantEditing && sel?.kind === 'table-col' && sel.col === ci);
        const wantRow = Boolean(!wantEditing && sel?.kind === 'table-row' && sel.row === ri);
        const wantRange = Boolean(
          !wantEditing && isMultiRange && ri >= rangeMinR && ri <= rangeMaxR && ci >= rangeMinC && ci <= rangeMaxC
        );
        const wantCell = Boolean(
          !wantEditing &&
            !wantRange &&
            ((sel?.kind === 'table-cell' && sel.row === ri && sel.col === ci) ||
              (sel?.kind === 'table-range' && !isMultiRange && sel.r1 === ri && sel.c1 === ci))
        );

        if (td.classList.contains('ls-tbl-col-selected') !== wantCol) td.classList.toggle('ls-tbl-col-selected', wantCol);
        if (td.classList.contains('ls-tbl-row-selected') !== wantRow) td.classList.toggle('ls-tbl-row-selected', wantRow);
        if (td.classList.contains('ls-tbl-range-selected') !== wantRange)
          td.classList.toggle('ls-tbl-range-selected', wantRange);
        if (td.classList.contains('ls-tbl-cell-selected') !== wantCell)
          td.classList.toggle('ls-tbl-cell-selected', wantCell);
        if (td.classList.contains('ls-tbl-cell-editing') !== wantEditing)
          td.classList.toggle('ls-tbl-cell-editing', wantEditing);

        // Strict Level 2 vs Level 3 contentEditable gating:
        // Only the actively edited cell (Level 3) is contentEditable; Level 2 selected cells never flash a caret!
        if (!td.querySelector('.c15-cellspace')) {
          const wantEditable = wantEditing ? 'true' : 'false';
          if (td.getAttribute('contenteditable') !== wantEditable) {
            td.setAttribute('contenteditable', wantEditable);
          }
        }
      });
    });
  }

  function positionSelectionBox(overlay, table, wrap, sel, editCell, zoom) {
    if (!overlay || !table || !wrap) return;
    const rows = getTableRows(table);
    const rowCount = rows.length;
    const colCount = rows[0]?.children.length || 0;
    const bounds = getTableSelectionBounds(sel, editCell, rowCount, colCount);

    let box = overlay.querySelector(':scope > .ls-tbl-selection-box');
    if (!bounds) {
      if (box) box.remove();
      return;
    }

    const tlCell = rows[bounds.minR]?.children[bounds.minC];
    const brCell = rows[bounds.maxR]?.children[bounds.maxC];
    if (!tlCell || !brCell) {
      if (box) box.remove();
      return;
    }

    const wrapRect = wrap.getBoundingClientRect();
    const tlRect = tlCell.getBoundingClientRect();
    const brRect = brCell.getBoundingClientRect();
    const left = Math.round((tlRect.left - wrapRect.left) / zoom);
    const top = Math.round((tlRect.top - wrapRect.top) / zoom);
    const width = Math.max(2, Math.round((brRect.right - tlRect.left) / zoom));
    const height = Math.max(2, Math.round((brRect.bottom - tlRect.top) / zoom));

    if (!box) {
      box = document.createElement('div');
      box.className = 'ls-tbl-selection-box';
      overlay.prepend(box);
    }
    box.classList.toggle('is-axis', bounds.isAxis);
    box.classList.toggle('is-editing', bounds.isEditing);
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
    box.style.width = `${width}px`;
    box.style.height = `${height}px`;
  }

  function enhanceTableOverlay(blockEl, blockId, isEntered, activeSel = null, activeEditCell = null, { force = false } = {}) {
    const wrap = getTableWrap(blockEl);
    const table = wrap?.querySelector('table.study-table');
    const b = getBlockObj(blockId);
    if (!wrap || !table || !b || !Array.isArray(b.cells) || !b.cells.length) return;

    ensureTableColgroup(table, b);
    ensureTableRowHeights(table, b);

    // Never destroy/rebuild the overlay while an active gesture is manipulating this table!
    if (
      !force &&
      state.gesture &&
      state.gesture.blockId === blockId &&
      (state.gesture.type === 'table-col-resize' ||
        state.gesture.type === 'table-row-resize' ||
        state.gesture.type === 'table-reorder' ||
        state.gesture.type === 'table-cell-select')
    ) {
      return;
    }

    const rows = getTableRows(table);
    const rowCount = rows.length;
    const colCount = rows[0]?.children.length || 0;
    if (!rowCount || !colCount) return;

    // Clear old internal overlays when not entered or reading
    if (!isEntered || isReadingMode()) {
      const existingOverlay = wrap.querySelector(':scope > .ls-tbl-overlay');
      if (existingOverlay) existingOverlay.remove();
      clearTableHover(table);
      applyTableCellSelectionClasses(table, rows, blockId, null, null, false);
      return;
    }

    const sel = activeSel && activeSel.blockId === blockId ? activeSel : null;
    const editCell = activeEditCell && activeEditCell.blockId === blockId ? activeEditCell : null;
    applyTableCellSelectionClasses(table, rows, blockId, sel, editCell, true);

    const zoom = getContainerZoom(wrap);
    const wrapRect = wrap.getBoundingClientRect();
    const tableRect = table.getBoundingClientRect();
    if (!tableRect.width || !tableRect.height) return;

    const firstRowCells = [...rows[0].children];
    const colMetrics = firstRowCells.map((td) => {
      const cr = td.getBoundingClientRect();
      return {
        left: Math.round((cr.left - wrapRect.left) / zoom),
        width: Math.round(cr.width / zoom),
        right: Math.round((cr.right - wrapRect.left) / zoom),
      };
    });
    const rowMetrics = rows.map((tr) => {
      const rr = tr.getBoundingClientRect();
      return {
        top: Math.round((rr.top - wrapRect.top) / zoom),
        height: Math.round(rr.height / zoom),
        bottom: Math.round((rr.bottom - wrapRect.top) / zoom),
      };
    });
    const tableW = Math.round(tableRect.width / zoom);
    const tableH = Math.round(tableRect.height / zoom);
    const tableLeft = Math.round((tableRect.left - wrapRect.left) / zoom);
    const tableTop = Math.round((tableRect.top - wrapRect.top) / zoom);

    const selSig = sel
      ? sel.kind === 'table-range'
        ? `range:${sel.r1},${sel.c1},${sel.r2},${sel.c2}`
        : `${sel.kind}:${sel.col ?? ''}:${sel.row ?? ''}`
      : 'none';
    const editSig = editCell ? `edit:${editCell.row},${editCell.col}` : 'noedit';
    const sig = [
      blockId,
      rowCount,
      colCount,
      tableW,
      tableH,
      selSig,
      editSig,
      colMetrics.map((m) => `${m.left},${m.width}`).join(';'),
      rowMetrics.map((m) => `${m.top},${m.height}`).join(';'),
    ].join('|');

    let overlay = wrap.querySelector(':scope > .ls-tbl-overlay');
    if (overlay && !force && overlay.dataset.lsTblSig === sig) {
      return; // Signature unchanged — zero DOM churn, zero MutationObserver loop!
    }

    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'ls-tbl-overlay';
      wrap.appendChild(overlay);
    }

    const frag = document.createDocumentFragment();

    // 0. Unified cohesive selection outline box (cell, multi-cell range, row, column, or editing cell)
    const bounds = getTableSelectionBounds(sel, editCell, rowCount, colCount);
    if (bounds) {
      const box = document.createElement('div');
      box.className =
        'ls-tbl-selection-box' +
        (bounds.isAxis ? ' is-axis' : '') +
        (bounds.isEditing ? ' is-editing' : '');
      const left = colMetrics[bounds.minC].left;
      const top = rowMetrics[bounds.minR].top;
      const width = Math.max(2, colMetrics[bounds.maxC].right - colMetrics[bounds.minC].left);
      const height = Math.max(2, rowMetrics[bounds.maxR].bottom - rowMetrics[bounds.minR].top);
      box.style.left = `${left}px`;
      box.style.top = `${top}px`;
      box.style.width = `${width}px`;
      box.style.height = `${height}px`;
      frag.appendChild(box);
    }

    // 1. Column drag/select handles along top edge of each column + 12px column divider resizers
    colMetrics.forEach((cm, ci) => {
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.tabIndex = -1;
      handle.className = 'ls-tbl-col-handle' + (sel?.kind === 'table-col' && sel.col === ci ? ' is-selected' : '');
      handle.dataset.lsTblCol = String(ci);
      handle.dataset.lsTblBlock = blockId;
      handle.style.left = `${Math.round(cm.left + cm.width / 2 - 16)}px`;
      handle.style.top = `${tableTop - 15}px`;
      handle.setAttribute('aria-label', `Column ${ci + 1} — drag to reorder, click to select`);
      handle.dataset.lsTip = 'Drag to reorder column · Click to select';
      handle.innerHTML = `<span class="ls-tbl-grip-dots"></span>`;
      frag.appendChild(handle);

      // 2. Column width divider resizer (12px invisible hit target centered on vertical border, full table height)
      if (ci < colCount - 1) {
        const resizer = document.createElement('button');
        resizer.type = 'button';
        resizer.tabIndex = -1;
        resizer.className = 'ls-tbl-col-resizer';
        resizer.dataset.lsTblResizeCol = String(ci);
        resizer.dataset.lsTblBlock = blockId;
        resizer.style.left = `${Math.round(cm.right - 6)}px`;
        resizer.style.top = `${tableTop}px`;
        resizer.style.height = `${tableH}px`;
        resizer.setAttribute('aria-label', `Resize column ${ci + 1}`);
        resizer.dataset.lsTip = 'Drag to resize column · Double-click to equalize';
        frag.appendChild(resizer);
      }
    });

    // 3. Row drag/select handles along left edge + 12px horizontal row divider resizers
    rowMetrics.forEach((rm, ri) => {
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.tabIndex = -1;
      handle.className = 'ls-tbl-row-handle' + (sel?.kind === 'table-row' && sel.row === ri ? ' is-selected' : '');
      handle.dataset.lsTblRow = String(ri);
      handle.dataset.lsTblBlock = blockId;
      handle.style.left = `${tableLeft - 16}px`;
      handle.style.top = `${Math.round(rm.top + rm.height / 2 - 12)}px`;
      handle.setAttribute('aria-label', `Row ${ri + 1} — drag to reorder, click to select`);
      handle.dataset.lsTip = 'Drag to reorder row · Click to select';
      handle.innerHTML = `<span class="ls-tbl-grip-dots is-vert"></span>`;
      frag.appendChild(handle);

      // 4. Row height divider resizer (12px invisible hit target centered on horizontal border, full table width)
      const rowResizer = document.createElement('button');
      rowResizer.type = 'button';
      rowResizer.tabIndex = -1;
      rowResizer.className = 'ls-tbl-row-resizer';
      rowResizer.dataset.lsTblResizeRow = String(ri);
      rowResizer.dataset.lsTblBlock = blockId;
      rowResizer.style.left = `${tableLeft}px`;
      rowResizer.style.top = `${Math.round(rm.bottom - 6)}px`;
      rowResizer.style.width = `${tableW}px`;
      rowResizer.setAttribute('aria-label', `Resize row ${ri + 1}`);
      rowResizer.dataset.lsTip = 'Drag to resize row · Double-click to reset';
      frag.appendChild(rowResizer);
    });

    overlay.dataset.lsTblSig = sig;
    overlay.replaceChildren(frag);
  }

  function enhanceMapNodes(blockEl, blockId, isEntered) {
    const sel = state.internalSel && state.internalSel.blockId === blockId ? state.internalSel : null;
    blockEl.querySelectorAll('.map-node[data-map-node]').forEach((nodeEl) => {
      const nid = nodeEl.dataset.mapNode.split(':')[1];
      const want = Boolean(isEntered && sel?.kind === 'map-node' && sel.nodeId === nid);
      if (nodeEl.classList.contains('ls-map-node-selected') !== want) {
        nodeEl.classList.toggle('ls-map-node-selected', want);
      }
    });
  }

  function syncBoardTables() {
    const board = getBoardContainer();
    if (!board) {
      boardState.internalSel = null;
      boardState.editingCell = null;
      boardState.lastSelectedIds.clear();
      return;
    }

    const reading = isReadingMode();
    const editingId = typeof window.c16Editing === 'function' ? window.c16Editing() : null;
    const selList = typeof window.c15Selection === 'function' ? window.c15Selection() : [];

    // Prune stale board internal selection if user exited that table
    if (boardState.internalSel && boardState.internalSel.blockId !== editingId) {
      boardState.internalSel = null;
    }
    if (boardState.editingCell && boardState.editingCell.blockId !== editingId) {
      boardState.editingCell = null;
    }

    board.querySelectorAll('.study-block[data-study-block]').forEach((blockEl) => {
      const id = blockEl.dataset.studyBlock;
      const kind = classifyBlockKind(blockEl, id);
      if (blockEl.dataset.lsKind !== kind) blockEl.dataset.lsKind = kind;
      if(['text','heading'].includes(kind)&&!getBlockObj(id)?.map16)blockEl.style.setProperty('--ls-text-indent',String(Math.max(0,Math.min(12,Number(getBlockObj(id)?.lsIndent)||0))));
      // Replace the legacy always-visible corner without modifying V29.
      const legacyCorner = blockEl.querySelector(':scope > .c12-corner');
      if (legacyCorner && !blockEl.querySelector('.embedded-source iframe.c14-video,.embedded-source video')) {
        legacyCorner.classList.replace('c12-corner', 'ls-board-resize');
        legacyCorner.dataset.lsAxis = kind === 'text' || kind === 'shape' ? 'both' : 'x';
      }
      if (kind !== 'table') return;

      const isEntered = !reading && editingId === id;
      if (blockEl.classList.contains('ls-block-entered') !== isEntered) {
        blockEl.classList.toggle('ls-block-entered', isEntered);
      }
      enhanceTableOverlay(blockEl, id, isEntered, boardState.internalSel, boardState.editingCell);
    });

    // Record current Free Canvas selection so next pointerdown knows if table was already selected
    if (!state.gesture) {
      boardState.lastSelectedIds = new Set(selList);
    }
  }

  function syncHierarchyDOM() {
    enhanceVideoBlocks();
    const container = getDocContainer();
    const sid = currentStudyId();

    if (!container || isReadingMode()) {
      syncExplicitGroupOverlay(null);
      if (sid !== state.studyId) {
        state.studyId = sid;
        state.level = 0;
        state.selectedBlocks.clear();
        state.enteredBlockId = null;
        state.internalSel = null;
        state.editingCell = null;
      }
      syncBoardTables();
      return;
    }

    if (sid !== state.studyId) {
      state.studyId = sid;
      state.containerScope=null;
      state.level = 0;
      state.selectedBlocks.clear();
      state.enteredBlockId = null;
      state.internalSel = null;
      state.editingCell = null;
    }

    const existingIds = new Set();
    syncContainerChildSelection(container);
    for(const cell of container.querySelectorAll('.ls-group-member')){const ids=groupRunIds(currentNode(),cell.dataset.lsCellBlock);cell.classList.toggle('ls-group-selected',ids.length>1&&ids.every(id=>state.selectedBlocks.has(id)));}
    container.querySelectorAll('.study-block[data-study-block]').forEach((blockEl) => {
      const id = blockEl.dataset.studyBlock;
      existingIds.add(id);
      const kind = classifyBlockKind(blockEl, id);
      if (blockEl.dataset.lsKind !== kind) blockEl.dataset.lsKind = kind;
      if(kind==='heading'){
        const level=getBlockObj(id)?.lsHeadingLevel||1;
        if(blockEl.dataset.lsHeadingLevel!==String(level))blockEl.dataset.lsHeadingLevel=String(level);
      }else if(blockEl.dataset.lsHeadingLevel)delete blockEl.dataset.lsHeadingLevel;

      const isSelected = state.level === 1 && state.selectedBlocks.has(id)&&!getBlockObj(id)?.lsContainerAnchor&&!state.containerScope&&!state.explicitSelectionId;
      const isEntered = (state.level === 2 || state.level === 3) && state.enteredBlockId === id;
      const isEditingSimple =
        state.level === 3 &&
        !state.enteredBlockId &&
        Boolean(document.activeElement && blockEl.contains(document.activeElement));
      const wantEditing = isEditingSimple || (state.level === 3 && isEntered);

      if (blockEl.classList.contains('ls-block-selected') !== isSelected) {
        blockEl.classList.toggle('ls-block-selected', isSelected);
      }
      if (blockEl.classList.contains('ls-block-entered') !== isEntered) {
        blockEl.classList.toggle('ls-block-entered', isEntered);
      }
      if (blockEl.classList.contains('ls-block-editing') !== wantEditing) {
        blockEl.classList.toggle('ls-block-editing', wantEditing);
      }

      if (isSelected || isEditingSimple) {
        const directEd = blockEl.querySelector(':scope > [contenteditable="true"]');
        if (directEd && directEd.style.cursor) directEd.style.cursor = '';
      }

      if (kind === 'table') {
        enhanceTableOverlay(blockEl, id, isEntered, state.internalSel, state.editingCell);
      } else if (kind === 'map') {
        blockEl.querySelectorAll('[data-map-text]').forEach((mt) => {
          const wantEditable = isEntered ? 'true' : 'false';
          if (mt.getAttribute('contenteditable') !== wantEditable) {
            mt.setAttribute('contenteditable', wantEditable);
          }
        });
        enhanceMapNodes(blockEl, id, isEntered);
      }
    });

    // Prune deleted block IDs from selection
    for (const id of [...state.selectedBlocks]) {
      if (!existingIds.has(id)) state.selectedBlocks.delete(id);
    }
    if (state.enteredBlockId && !existingIds.has(state.enteredBlockId)) {
      state.enteredBlockId = null;
      state.internalSel = null;
      state.editingCell = null;
      if (state.level >= 2) state.level = 0;
    }
    if (state.level === 1 && !state.selectedBlocks.size) {
      state.level = 0;
    }
    syncExplicitGroupOverlay(container);
  }

  // ---------------------------------------------------------------------------
  // 3. Block & Internal Component Deletion / Cell Operations (Level-Aware)
  // ---------------------------------------------------------------------------

  function removeDocBlocks(ids, { focusPrevId = null } = {}) {
    const idSet = new Set((ids || []).filter(Boolean));
    const node = currentNode();
    if (!idSet.size || !node) return;

    node.blocks = (node.blocks || []).filter((x) => !idSet.has(x));
    if (Array.isArray(node.connections)) {
      node.connections = node.connections.filter(([a, b]) => !idSet.has(a) && !idSet.has(b));
    }
    for (const id of idSet) state.selectedBlocks.delete(id);
    if (state.enteredBlockId && idSet.has(state.enteredBlockId)) {
      state.enteredBlockId = null;
      state.internalSel = null;
      state.editingCell = null;
    }
    state.level = state.selectedBlocks.size ? 1 : 0;

    window.__lsStudio?.normalizeRowGroups?.(node);
    if (typeof schedule === 'function') schedule();
    if (typeof renderStudy === 'function') renderStudy();

    if (focusPrevId) {
      requestAnimationFrame(() => {
        const prevEl = getBlockEl(focusPrevId);
        const prevEd = prevEl?.querySelector('[contenteditable="true"]');
        if (prevEd) focusEditableAtEnd(prevEd);
      });
    }
    if (typeof toast === 'function') {
      toast(idSet.size === 1 ? 'Block removed' : `${idSet.size} blocks removed`);
    }
  }

  function appendTableRow(blockId, isBoard = false, { focusCol = 0, startEditing = false } = {}) {
    const b = getBlockObj(blockId);
    if (!b || b.kind !== 'table' || !Array.isArray(b.cells) || !b.cells.length) return -1;
    const newRowIdx = b.cells.length;
    b.cells.push(b.cells[0].map(() => ''));
    if (Array.isArray(b.lsRowHeights)) {
      b.lsRowHeights.push(null);
    }
    if (typeof schedule === 'function') schedule();
    if (typeof renderStudy === 'function') renderStudy();

    requestAnimationFrame(() => {
      const nextSel = { kind: 'table-cell', blockId, row: newRowIdx, col: focusCol };
      if (isBoard) {
        if (typeof window.c16Select === 'function') window.c16Select(blockId, true);
        boardState.internalSel = nextSel;
        boardState.editingCell = startEditing ? { blockId, row: newRowIdx, col: focusCol } : null;
        if (!startEditing) blurActiveEditor();
        syncBoardTables();
      } else {
        if (startEditing) {
          state.enteredBlockId = blockId;
          state.internalSel = nextSel;
          state.editingCell = { blockId, row: newRowIdx, col: focusCol };
          state.level = 3;
          syncHierarchyDOM();
        } else {
          enterBlock(blockId, nextSel);
          blurActiveEditor();
        }
      }
      if (startEditing) {
        const td = getTableCellEl(blockId, newRowIdx, focusCol, isBoard);
        if (td) focusEditableAtEnd(td);
      }
    });
    return newRowIdx;
  }

  function activateTableCellEditing(
    blockId,
    row,
    col,
    isBoard = false,
    { clientX = null, clientY = null, selectAll = false } = {}
  ) {
    const b = getBlockObj(blockId);
    if (!b || b.kind !== 'table' || !Array.isArray(b.cells) || !b.cells.length) return null;
    const r = Math.max(0, Math.min(b.cells.length - 1, row));
    const c = Math.max(0, Math.min((b.cells[0]?.length || 1) - 1, col));
    const cellSel = { kind: 'table-cell', blockId, row: r, col: c };
    const editTarget = { blockId, row: r, col: c };

    if (isBoard) {
      if (typeof window.c16Select === 'function') window.c16Select(blockId, true);
      boardState.internalSel = cellSel;
      boardState.editingCell = editTarget;
      syncBoardTables();
    } else {
      state.studyId = currentStudyId();
      state.selectedBlocks.clear();
      state.enteredBlockId = blockId;
      state.internalSel = cellSel;
      state.editingCell = editTarget;
      state.level = 3;
      syncHierarchyDOM();
    }

    const td = getTableCellEl(blockId, r, c, isBoard);
    if (td && !td.querySelector('.c15-cellspace')) {
      if (td.getAttribute('contenteditable') !== 'true') {
        td.setAttribute('contenteditable', 'true');
      }
      if (selectAll) {
        selectAllInEditable(td);
      } else if (typeof clientX === 'number' && typeof clientY === 'number') {
        placeCaretAtPointOrEnd(td, clientX, clientY);
      } else {
        focusEditableAtEnd(td);
      }
    }
    return td;
  }

  function deleteInternalSelection(overrideSel = null, isBoard = false) {
    const sel = overrideSel || (isBoard ? boardState.internalSel : state.internalSel);
    if (!sel) return false;
    const b = getBlockObj(sel.blockId);
    if (!b) return false;

    const commitTableMutation = (nextSel) => {
      if (isBoard) {
        boardState.internalSel = nextSel;
        boardState.editingCell = null;
      } else {
        state.internalSel = nextSel;
        state.editingCell = null;
        state.level = 2;
      }
      if (typeof schedule === 'function') schedule();
      if (typeof renderStudy === 'function') renderStudy();
      requestAnimationFrame(() => {
        if (isBoard && typeof window.c16Select === 'function') {
          window.c16Select(sel.blockId, true);
          blurActiveEditor();
        }
        syncHierarchyDOM();
      });
    };

    if ((sel.kind === 'table-cell' || sel.kind === 'table-range') && b.kind === 'table' && Array.isArray(b.cells)) {
      const rowCount = b.cells.length;
      const colCount = b.cells[0]?.length || 0;
      const bounds = getTableSelectionBounds(sel, null, rowCount, colCount);
      if (!bounds) return false;
      const container = isBoard ? getBoardContainer() : getDocContainer();
      const table = getBlockEl(sel.blockId, container)?.querySelector('table.study-table');
      const rows = getTableRows(table);
      let clearedAny = false;
      for (let r = bounds.minR; r <= bounds.maxR; r++) {
        for (let c = bounds.minC; c <= bounds.maxC; c++) {
          if (b.cells[r] && c < b.cells[r].length) {
            if (b.cells[r][c]) clearedAny = true;
            b.cells[r][c] = '';
          }
          const td = rows[r]?.children[c];
          if (td && !td.querySelector('.c15-cellspace')) {
            if (td.innerHTML) clearedAny = true;
            td.innerHTML = '';
          }
        }
      }
      if (clearedAny && typeof schedule === 'function') schedule();
      const blockEl = getBlockEl(sel.blockId, container);
      if (blockEl) {
        enhanceTableOverlay(blockEl, sel.blockId, true, sel, null, { force: true });
      }
      return true;
    }

    if (sel.kind === 'table-col' && b.kind === 'table' && Array.isArray(b.cells)) {
      const colCount = b.cells[0]?.length || 0;
      if (colCount <= 1) {
        removeDocBlocks([sel.blockId]);
        if (isBoard) {
          boardState.internalSel = null;
          boardState.editingCell = null;
        }
        return true;
      }
      const c = sel.col;
      b.cells.forEach((row) => row.splice(c, 1));
      if (b.spaces) {
        const nextSpaces = {};
        for (const [k, v] of Object.entries(b.spaces)) {
          const [r, col] = k.split(':').map(Number);
          if (col === c) continue;
          nextSpaces[`${r}:${col > c ? col - 1 : col}`] = v;
        }
        b.spaces = nextSpaces;
      }
      if (Array.isArray(b.lsColWidths) && b.lsColWidths.length === colCount) {
        b.lsColWidths.splice(c, 1);
        const sum = b.lsColWidths.reduce((a, x) => a + x, 0) || 100;
        b.lsColWidths = b.lsColWidths.map((w) => Number(((w / sum) * 100).toFixed(2)));
      }
      commitTableMutation({ kind: 'table-col', blockId: sel.blockId, col: Math.min(c, colCount - 2) });
      if (typeof toast === 'function') toast('Column removed');
      return true;
    }

    if (sel.kind === 'table-row' && b.kind === 'table' && Array.isArray(b.cells)) {
      const rowCount = b.cells.length;
      if (rowCount <= 1) {
        removeDocBlocks([sel.blockId]);
        if (isBoard) {
          boardState.internalSel = null;
          boardState.editingCell = null;
        }
        return true;
      }
      const r = sel.row;
      b.cells.splice(r, 1);
      if (Array.isArray(b.lsRowHeights) && b.lsRowHeights.length === rowCount) {
        b.lsRowHeights.splice(r, 1);
      }
      if (b.spaces) {
        const nextSpaces = {};
        for (const [k, v] of Object.entries(b.spaces)) {
          const [row, col] = k.split(':').map(Number);
          if (row === r) continue;
          nextSpaces[`${row > r ? row - 1 : row}:${col}`] = v;
        }
        b.spaces = nextSpaces;
      }
      commitTableMutation({ kind: 'table-row', blockId: sel.blockId, row: Math.min(r, rowCount - 2) });
      if (typeof toast === 'function') toast('Row removed');
      return true;
    }

    if (sel.kind === 'map-node' && b.kind === 'map' && Array.isArray(b.nodes)) {
      b.nodes = b.nodes.filter((n) => n.id !== sel.nodeId);
      if (Array.isArray(b.edges)) {
        b.edges = b.edges.filter(([a, c]) => a !== sel.nodeId && c !== sel.nodeId);
      }
      state.internalSel = null;
      if (typeof schedule === 'function') schedule();
      if (typeof renderStudy === 'function') renderStudy();
      requestAnimationFrame(syncHierarchyDOM);
      if (typeof toast === 'function') toast('Node removed');
      return true;
    }

    return false;
  }

  // ---------------------------------------------------------------------------
  // 4. Table Internal Direct Manipulation (Reorder, Col/Row Resize, Range Select)
  // ---------------------------------------------------------------------------

  function reorderTableAxis(blockId, axis, fromIdx, toIdx, isBoard = false) {
    if (fromIdx === toIdx) return;
    const b = getBlockObj(blockId);
    if (!b || b.kind !== 'table' || !Array.isArray(b.cells) || !b.cells.length) return;

    let nextSel = null;
    if (axis === 'col') {
      const colCount = b.cells[0].length;
      if (fromIdx < 0 || fromIdx >= colCount || toIdx < 0 || toIdx >= colCount) return;
      b.cells.forEach((row) => {
        const [moved] = row.splice(fromIdx, 1);
        row.splice(toIdx, 0, moved);
      });
      if (Array.isArray(b.lsColWidths) && b.lsColWidths.length === colCount) {
        const [movedW] = b.lsColWidths.splice(fromIdx, 1);
        b.lsColWidths.splice(toIdx, 0, movedW);
      }
      if (b.spaces) {
        const mapIdx = (idx) => {
          if (idx === fromIdx) return toIdx;
          if (fromIdx < toIdx && idx > fromIdx && idx <= toIdx) return idx - 1;
          if (fromIdx > toIdx && idx >= toIdx && idx < fromIdx) return idx + 1;
          return idx;
        };
        const nextSpaces = {};
        for (const [k, v] of Object.entries(b.spaces)) {
          const [r, c] = k.split(':').map(Number);
          nextSpaces[`${r}:${mapIdx(c)}`] = v;
        }
        b.spaces = nextSpaces;
      }
      nextSel = { kind: 'table-col', blockId, col: toIdx };
    } else {
      const rowCount = b.cells.length;
      if (fromIdx < 0 || fromIdx >= rowCount || toIdx < 0 || toIdx >= rowCount) return;
      const [movedRow] = b.cells.splice(fromIdx, 1);
      b.cells.splice(toIdx, 0, movedRow);
      if (Array.isArray(b.lsRowHeights) && b.lsRowHeights.length === rowCount) {
        const [movedH] = b.lsRowHeights.splice(fromIdx, 1);
        b.lsRowHeights.splice(toIdx, 0, movedH);
      }
      if (b.spaces) {
        const mapIdx = (idx) => {
          if (idx === fromIdx) return toIdx;
          if (fromIdx < toIdx && idx > fromIdx && idx <= toIdx) return idx - 1;
          if (fromIdx > toIdx && idx >= toIdx && idx < fromIdx) return idx + 1;
          return idx;
        };
        const nextSpaces = {};
        for (const [k, v] of Object.entries(b.spaces)) {
          const [r, c] = k.split(':').map(Number);
          nextSpaces[`${mapIdx(r)}:${c}`] = v;
        }
        b.spaces = nextSpaces;
      }
      nextSel = { kind: 'table-row', blockId, row: toIdx };
    }

    if (isBoard) {
      boardState.internalSel = nextSel;
      boardState.editingCell = null;
    } else {
      state.internalSel = nextSel;
      state.editingCell = null;
      state.level = 2;
    }

    if (typeof schedule === 'function') schedule();
    if (typeof renderStudy === 'function') renderStudy();
    requestAnimationFrame(() => {
      if (isBoard && typeof window.c16Select === 'function') {
        window.c16Select(blockId, true);
        blurActiveEditor();
      }
      syncHierarchyDOM();
    });
  }

  // Destination centres account for unequal strip sizes. Switch when the
  // dragged centre passes halfway towards the next slot, not when the strip
  // entirely covers the neighbour. A small hysteresis prevents flicker.
  function tableReorderTarget(items, axis, from, previous, center, hysteresis = 3) {
    const size = axis === 'col' ? items[from].rect.width : items[from].rect.height;
    const slotCenter = i => {
      const rect = items[i].rect;
      const start = axis === 'col' ? rect.left : rect.top;
      const end = axis === 'col' ? rect.right : rect.bottom;
      return (i > from ? end - size : start) + size / 2;
    };
    const margin = (a,b) => Math.min(hysteresis, Math.abs(slotCenter(a) - slotCenter(b)) / 4);
    let target = previous;
    while (target < items.length - 1) {
      const boundary = (slotCenter(target) + slotCenter(target + 1)) / 2;
      if (center <= boundary + margin(target, target + 1)) break;
      target++;
    }
    while (target > 0) {
      const boundary = (slotCenter(target) + slotCenter(target - 1)) / 2;
      if (center >= boundary - margin(target, target - 1)) break;
      target--;
    }
    return target;
  }

  function tableReorderShift(from, target, index, size) {
    if (target > from && index > from && index <= target) return -size;
    if (target < from && index >= target && index < from) return size;
    return 0;
  }

  function tableReorderSlot(g, target) {
    const rect = g.items[target].rect;
    const start = g.axis === 'col' ? rect.left : rect.top;
    const end = g.axis === 'col' ? rect.right : rect.bottom;
    const origin = g.axis === 'col' ? g.tableRect.left : g.tableRect.top;
    return (target > g.fromIdx ? end - g.dragSize : start) - origin;
  }

  function moveTableStrip(el, axis, delta) {
    el.style.transform = axis === 'col'
      ? 'translate3d(' + delta + 'px,0,0)'
      : 'translate3d(0,' + delta + 'px,0)';
  }

  let settlingTablePreview = null;
  function removeSettlingTablePreview() {
    if (!settlingTablePreview) return;
    clearTimeout(settlingTablePreview.timer);
    settlingTablePreview.layer.remove();
    settlingTablePreview = null;
  }

  function makeTableReorderCell(td, stripRect, zoom) {
    const rect = td.getBoundingClientRect(), computed = getComputedStyle(td);
    const box = document.createElement('div');
    box.className = 'ls-tbl-preview-cell';
    Object.assign(box.style, {
      left: (rect.left - stripRect.left) + 'px',
      top: (rect.top - stripRect.top) + 'px',
      width: rect.width + 'px', height: rect.height + 'px',
      background: computed.backgroundColor === 'rgba(0, 0, 0, 0)' ? '#fff' : computed.backgroundColor
    });
    const scaled = document.createElement('div');
    scaled.className = 'ls-tbl-preview-cell-scaled';
    Object.assign(scaled.style, {
      width: rect.width / zoom + 'px', height: rect.height / zoom + 'px',
      transform: 'scale(' + zoom + ')'
    });
    const content = document.createElement('div');
    content.className = 'ls-tbl-preview-cell-content';
    const properties = ['font-family', 'font-size', 'font-weight', 'font-style',
      'line-height', 'letter-spacing', 'text-align', 'color', 'white-space',
      'overflow-wrap', 'word-break', 'vertical-align',
      'padding-top', 'padding-right', 'padding-bottom', 'padding-left'];
    for (const property of properties) content.style.setProperty(property, computed.getPropertyValue(property));
    content.style.width = rect.width / zoom + 'px';
    content.style.height = rect.height / zoom + 'px';
    for (const child of td.childNodes) content.appendChild(child.cloneNode(true));
    // Decorative copies must not be found by persistence, input or selection hooks.
    for (const el of content.querySelectorAll('*')) {
      for (const attr of [...el.attributes]) {
        if (/^(id$|data-|contenteditable$|tabindex$|autofocus$|draggable$|on)/i.test(attr.name)) {
          el.removeAttribute(attr.name);
        }
      }
    }
    scaled.appendChild(content);
    box.appendChild(scaled);
    return box;
  }

  function createTableReorderPreview(g) {
    removeSettlingTablePreview();
    const layer = document.createElement('div');
    layer.className = 'ls-tbl-reorder-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    Object.assign(layer.style, { width: g.tableRect.width + 'px', height: g.tableRect.height + 'px' });

    const slot = document.createElement('div');
    slot.className = 'ls-tbl-reorder-slot';
    Object.assign(slot.style, {
      width: (g.axis === 'col' ? g.dragSize : g.tableRect.width) + 'px',
      height: (g.axis === 'row' ? g.dragSize : g.tableRect.height) + 'px'
    });
    layer.appendChild(slot);
    g.slot = slot;
    g.strips = g.items.map((item, index) => {
      const strip = document.createElement('div');
      strip.className = 'ls-tbl-reorder-strip';
      const rect = g.axis === 'col'
        ? { left: item.rect.left, top: g.tableRect.top, width: item.rect.width, height: g.tableRect.height }
        : { left: g.tableRect.left, top: item.rect.top, width: g.tableRect.width, height: item.rect.height };
      Object.assign(strip.style, {
        left: rect.left - g.tableRect.left + 'px',
        top: rect.top - g.tableRect.top + 'px',
        width: rect.width + 'px', height: rect.height + 'px'
      });
      const cells = g.axis === 'col' ? g.rows.map(row => row.children[index]).filter(Boolean) : [...g.rows[index].children];
      for (const cell of cells) strip.appendChild(makeTableReorderCell(cell, rect, g.zoom));
      if (index === g.fromIdx) strip.classList.add('is-lifted');
      layer.appendChild(strip);
      return strip;
    });
    g.ghost = g.strips[g.fromIdx];
    document.body.appendChild(layer);
    g.layer = layer;
    moveTableStrip(slot, g.axis, tableReorderSlot(g, g.fromIdx));
    positionTableReorderLayer(g);
    // Keep the actual table in the layout, but paint a geometry-faithful
    // preview above it. Avoid collapsed-border/transform artefacts on cells.
    g.wrap.classList.add('ls-tbl-axis-preview');
    // Establish initial geometry before the first animated neighbour move.
    void layer.offsetWidth;
  }

  function positionTableReorderLayer(g) {
    const rect = g.table.getBoundingClientRect();
    g.layer.style.left = rect.left + 'px';
    g.layer.style.top = rect.top + 'px';
    return rect;
  }

  function applyTableReorderPreviewTransforms(g, target) {
    if (g.previewTarget === target) return;
    g.previewTarget = target;
    for (let i = 0; i < g.strips.length; i++) {
      if (i !== g.fromIdx) moveTableStrip(g.strips[i], g.axis, tableReorderShift(g.fromIdx, target, i, g.dragSize));
    }
    moveTableStrip(g.slot, g.axis, tableReorderSlot(g, target));
  }

  function startTableAxisReorder(e, blockId, axis, index, isBoard = false) {
    const container = isBoard ? getBoardContainer() : getDocContainer();
    const blockEl = getBlockEl(blockId, container);
    const wrap = getTableWrap(blockEl);
    const table = wrap?.querySelector('table.study-table');
    if (!table || !wrap) return;
    const zoom = getContainerZoom(wrap);
    const rows = getTableRows(table);
    const items = axis === 'col'
      ? [...(rows[0]?.children || [])].map((td, idx) => ({ idx, rect: td.getBoundingClientRect() }))
      : rows.map((tr, idx) => ({ idx, rect: tr.getBoundingClientRect() }));
    if (!items[index]) return;
    const tableRect = table.getBoundingClientRect();
    const rect = items[index].rect;
    const dragSize = axis === 'col' ? rect.width : rect.height;
    if (!dragSize || !tableRect.width || !tableRect.height) return;
    state.gesture = {
      type: 'table-reorder', pointerId: e.pointerId, isBoard, blockId, axis,
      fromIdx: index, targetIdx: index, previewTarget: index,
      startX: e.clientX, startY: e.clientY, started: false,
      zoom, dragSize, items, rows, table, wrap, tableRect,
      grabOffset: (axis === 'col' ? e.clientX - rect.left : e.clientY - rect.top)
    };
  }

  function updateTableAxisReorder(g, e) {
    if (!g.started) {
      if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < 4) return;
      g.started = true;
      blurActiveEditor();
      if (g.isBoard) boardState.editingCell = null;
      else state.editingCell = null;
      clearTableHover(g.table);
      clearTableProbe();
      setGlobalCursor('ls-cursor-grabbing');
      document.body.classList.add('ls-dragging-source');
      createTableReorderPreview(g);
    }
    const rect = positionTableReorderLayer(g);
    const origin = g.axis === 'col' ? rect.left : rect.top;
    const originalOrigin = g.axis === 'col' ? g.tableRect.left : g.tableRect.top;
    const pointer = g.axis === 'col' ? e.clientX : e.clientY;
    const extent = g.axis === 'col' ? g.tableRect.width : g.tableRect.height;
    // Constrain to the table's axis; preserve the pickup point until a bound.
    const offset = Math.max(0, Math.min(extent - g.dragSize, pointer - origin - g.grabOffset));
    const initial = tableReorderSlot(g, g.fromIdx);
    moveTableStrip(g.ghost, g.axis, offset - initial);
    // Use the pointer's unclamped centre for stable end-of-table targeting.
    const center = pointer - origin - g.grabOffset + originalOrigin + g.dragSize / 2;
    const target = tableReorderTarget(g.items, g.axis, g.fromIdx, g.targetIdx, center);
    g.targetIdx = target;
    applyTableReorderPreviewTransforms(g, target);
  }

  function finishTableAxisReorder(g, commit) {
    setGlobalCursor(null);
    document.body.classList.remove('ls-dragging-source');
    if (!g.started) {
      if (!commit) return;
      const nextSel = {
        kind: g.axis === 'col' ? 'table-col' : 'table-row',
        blockId: g.blockId, [g.axis]: g.fromIdx,
      };
      if (g.isBoard) {
        boardState.internalSel = nextSel;
        boardState.editingCell = null;
        blurActiveEditor();
        syncBoardTables();
      } else {
        enterBlock(g.blockId, nextSel);
        blurActiveEditor();
      }
      return;
    }
    const target = commit ? g.targetIdx : g.fromIdx;
    // Keep the complete preview painted through the synchronous model commit,
    // then settle the lifted strip onto its final slot. No delayed data writes.
    applyTableReorderPreviewTransforms(g, target);
    if (g.ghost) {
      g.ghost.classList.add('is-settling');
      moveTableStrip(g.ghost, g.axis, tableReorderSlot(g, target) - tableReorderSlot(g, g.fromIdx));
    }
    g.wrap?.classList.remove('ls-tbl-axis-preview');
    if (commit && target !== g.fromIdx) {
      reorderTableAxis(g.blockId, g.axis, g.fromIdx, target, g.isBoard);
    } else {
      const blockEl = getBlockEl(g.blockId, g.isBoard ? getBoardContainer() : getDocContainer());
      if (blockEl) enhanceTableOverlay(blockEl, g.blockId, true,
        g.isBoard ? boardState.internalSel : state.internalSel,
        g.isBoard ? boardState.editingCell : state.editingCell, { force: true });
    }
    if (g.layer) {
      removeSettlingTablePreview();
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) g.layer.remove();
      else {
        const layer = g.layer;
        layer.classList.add('is-settling');
        settlingTablePreview = { layer, timer: setTimeout(() => {
          layer.remove();
          if (settlingTablePreview?.layer === layer) settlingTablePreview = null;
        }, 210) };
      }
    }
  }

  function startTableColResize(e, blockId, colIdx, handleEl, isBoard = false) {
    const container = isBoard ? getBoardContainer() : getDocContainer();
    const blockEl = getBlockEl(blockId, container);
    const wrap = getTableWrap(blockEl);
    const table = wrap?.querySelector('table.study-table');
    const b = getBlockObj(blockId);
    if (!table || !wrap || !b || !Array.isArray(b.cells) || !b.cells.length) return;

    const firstRow = getTableRows(table)[0];
    const cells = [...(firstRow?.children || [])];
    const colCount = cells.length;
    if (colIdx < 0 || colIdx >= colCount - 1) return;

    const zoom = getContainerZoom(wrap);
    const tableRect = table.getBoundingClientRect();
    const totalW = tableRect.width || 600;
    const widths = cells.map((td) => (td.getBoundingClientRect().width / totalW) * 100);

    b.lsColWidths = widths.map((w) => Number(w.toFixed(2)));
    ensureTableColgroup(table, b);
    clearTableHover(table);

    setGlobalCursor('ls-cursor-col-resize');
    document.body.classList.add('ls-resizing-col');
    handleEl.classList.add('is-resizing');

    state.gesture = {
      type: 'table-col-resize',
      pointerId: e.pointerId,
      isBoard,
      blockId,
      wrap,
      table,
      zoom,
      b,
      handleEl,
      colIdx,
      lastX: e.clientX,
      totalW,
      pairSum: widths[colIdx] + widths[colIdx + 1],
      minPct: Math.min(widths[colIdx], widths[colIdx + 1], Math.max(8, (54 * zoom / totalW) * 100)),
      widths: [...widths],
    };
  }

  function updateTableColResize(g, e) {
    const dxPct = ((e.clientX - g.lastX) / g.totalW) * 100;
    g.lastX = e.clientX;
    const nextLeft = boundedResize(g.widths[g.colIdx], dxPct, g.minPct, g.pairSum - g.minPct);
    const nextRight = g.pairSum - nextLeft;

    g.widths[g.colIdx] = nextLeft;
    g.widths[g.colIdx + 1] = nextRight;
    g.b.lsColWidths = [...g.widths];
    ensureTableColgroup(g.table, g.b);

    // Keep dividers, handles, row resizers, and selection box aligned continuously
    const rows = getTableRows(g.table);
    const firstRow = rows[0];
    const leftCell = firstRow?.children[g.colIdx];
    const rightCell = firstRow?.children[g.colIdx + 1];
    if (g.wrap && leftCell) {
      const wrapRect = g.wrap.getBoundingClientRect();
      const tableRect = g.table.getBoundingClientRect();
      const tableH = Math.round(tableRect.height / g.zoom);
      const leftRect = leftCell.getBoundingClientRect();
      const rightRect = rightCell ? rightCell.getBoundingClientRect() : null;

      g.handleEl.style.left = `${Math.round((leftRect.right - wrapRect.left) / g.zoom - 6)}px`;
      const overlay = g.wrap.querySelector(':scope > .ls-tbl-overlay');
      if (overlay) {
        [...firstRow.children].forEach((td, ci) => {
          const ch = overlay.querySelector(`.ls-tbl-col-handle[data-ls-tbl-col="${ci}"]`);
          const cr = td.getBoundingClientRect();
          if (ch) {
            ch.style.left = `${Math.round((cr.left - wrapRect.left + cr.width / 2) / g.zoom - 16)}px`;
          }
          const cres = overlay.querySelector(`.ls-tbl-col-resizer[data-ls-tbl-resize-col="${ci}"]`);
          if (cres) {
            cres.style.left = `${Math.round((cr.right - wrapRect.left) / g.zoom - 6)}px`;
            cres.style.height = `${tableH}px`;
          }
        });
        rows.forEach((tr, ri) => {
          const rr = tr.getBoundingClientRect();
          const rh = overlay.querySelector(`.ls-tbl-row-handle[data-ls-tbl-row="${ri}"]`);
          if (rh) rh.style.top = `${Math.round((rr.top - wrapRect.top + rr.height / 2) / g.zoom - 12)}px`;
          const rres = overlay.querySelector(`.ls-tbl-row-resizer[data-ls-tbl-resize-row="${ri}"]`);
          if (rres) rres.style.top = `${Math.round((rr.bottom - wrapRect.top) / g.zoom - 6)}px`;
        });
        positionSelectionBox(
          overlay,
          g.table,
          g.wrap,
          g.isBoard ? boardState.internalSel : state.internalSel,
          g.isBoard ? boardState.editingCell : state.editingCell,
          g.zoom
        );
      }

      const leftPx = Math.round(leftRect.width / g.zoom);
      const rightPx = rightRect ? Math.round(rightRect.width / g.zoom) : 0;
      showResizeReadout(`${leftPx}px · ${rightPx}px`, leftRect.right - 34, tableRect.top - 28);
    }
  }

  function finishTableColResize(g) {
    setGlobalCursor(null);
    document.body.classList.remove('ls-resizing-col');
    g.handleEl?.classList.remove('is-resizing');
    hideResizeReadout();
    if (typeof schedule === 'function') schedule();
    requestAnimationFrame(() => {
      const container = g.isBoard ? getBoardContainer() : getDocContainer();
      const blockEl = getBlockEl(g.blockId, container);
      if (blockEl) {
        enhanceTableOverlay(
          blockEl,
          g.blockId,
          true,
          g.isBoard ? boardState.internalSel : state.internalSel,
          g.isBoard ? boardState.editingCell : state.editingCell,
          { force: true }
        );
      }
    });
  }

  function startTableRowResize(e, blockId, rowIdx, handleEl, isBoard = false) {
    const container = isBoard ? getBoardContainer() : getDocContainer();
    const blockEl = getBlockEl(blockId, container);
    const wrap = getTableWrap(blockEl);
    const table = wrap?.querySelector('table.study-table');
    const b = getBlockObj(blockId);
    if (!table || !wrap || !b || !Array.isArray(b.cells) || !b.cells.length) return;

    const rows = getTableRows(table);
    const rowCount = rows.length;
    if (rowIdx < 0 || rowIdx >= rowCount) return;

    const zoom = getContainerZoom(wrap);
    const targetRow = rows[rowIdx];
    const origH = targetRow.getBoundingClientRect().height / zoom;

    if (!Array.isArray(b.lsRowHeights) || b.lsRowHeights.length !== rowCount) {
      b.lsRowHeights = rows.map(() => null);
    }
    b.lsRowHeights[rowIdx] = origH;
    clearTableHover(table);

    setGlobalCursor('ls-cursor-row-resize');
    document.body.classList.add('ls-resizing-col');
    handleEl.classList.add('is-resizing');

    state.gesture = {
      type: 'table-row-resize',
      pointerId: e.pointerId,
      isBoard,
      blockId,
      wrap,
      table,
      rows,
      targetRow,
      zoom,
      b,
      handleEl,
      rowIdx,
      lastY: e.clientY,
      currentH: origH,
      minH: Math.min(32, origH),
      maxH: Math.max(480, origH),
    };
  }

  function updateTableRowResize(g, e) {
    const dy = (e.clientY - g.lastY) / g.zoom;
    g.lastY = e.clientY;
    const nextH = boundedResize(g.currentH, dy, g.minH, g.maxH);

    g.b.lsRowHeights[g.rowIdx] = nextH;
    g.targetRow.style.height = `${nextH}px`;
    [...g.targetRow.children].forEach((td) => {
      td.style.height = `${nextH}px`;
    });
    g.table.dataset.lsRowHSig = g.b.lsRowHeights.map((h) => (h ? Math.round(Number(h)) : '')).join(',');
    // Content can impose a larger minimum than the declared row height.
    g.currentH = g.targetRow.getBoundingClientRect().height / g.zoom;
    g.b.lsRowHeights[g.rowIdx] = g.currentH;

    const wrapRect = g.wrap.getBoundingClientRect();
    const tableRect = g.table.getBoundingClientRect();
    const tableH = Math.round(tableRect.height / g.zoom);
    const overlay = g.wrap.querySelector(':scope > .ls-tbl-overlay');
    if (overlay) {
      g.rows.forEach((tr, ri) => {
        const rr = tr.getBoundingClientRect();
        const rh = overlay.querySelector(`.ls-tbl-row-handle[data-ls-tbl-row="${ri}"]`);
        if (rh) rh.style.top = `${Math.round((rr.top - wrapRect.top + rr.height / 2) / g.zoom - 12)}px`;
        const rres = overlay.querySelector(`.ls-tbl-row-resizer[data-ls-tbl-resize-row="${ri}"]`);
        if (rres) rres.style.top = `${Math.round((rr.bottom - wrapRect.top) / g.zoom - 6)}px`;
      });
      overlay.querySelectorAll('.ls-tbl-col-resizer').forEach((cres) => {
        cres.style.height = `${tableH}px`;
      });
      positionSelectionBox(
        overlay,
        g.table,
        g.wrap,
        g.isBoard ? boardState.internalSel : state.internalSel,
        g.isBoard ? boardState.editingCell : state.editingCell,
        g.zoom
      );
    }

    const rowRect = g.targetRow.getBoundingClientRect();
    showResizeReadout(`${Math.round(g.currentH)}px`, tableRect.right + 10, rowRect.bottom - 12);
  }

  function finishTableRowResize(g) {
    setGlobalCursor(null);
    document.body.classList.remove('ls-resizing-col');
    g.handleEl?.classList.remove('is-resizing');
    hideResizeReadout();
    if (typeof schedule === 'function') schedule();
    requestAnimationFrame(() => {
      const container = g.isBoard ? getBoardContainer() : getDocContainer();
      const blockEl = getBlockEl(g.blockId, container);
      if (blockEl) {
        enhanceTableOverlay(
          blockEl,
          g.blockId,
          true,
          g.isBoard ? boardState.internalSel : state.internalSel,
          g.isBoard ? boardState.editingCell : state.editingCell,
          { force: true }
        );
      }
    });
  }

  function hitTestTableCellAtPoint(table, clientX, clientY) {
    const rows = getTableRows(table);
    if (!rows.length) return null;
    let bestRow = 0;
    let bestRowDist = Infinity;
    rows.forEach((tr, ri) => {
      const rr = tr.getBoundingClientRect();
      const dist = clientY < rr.top ? rr.top - clientY : clientY > rr.bottom ? clientY - rr.bottom : 0;
      if (dist < bestRowDist) {
        bestRowDist = dist;
        bestRow = ri;
      }
    });
    const cells = [...(rows[bestRow]?.children || [])];
    if (!cells.length) return null;
    let bestCol = 0;
    let bestColDist = Infinity;
    cells.forEach((td, ci) => {
      const cr = td.getBoundingClientRect();
      const dist = clientX < cr.left ? cr.left - clientX : clientX > cr.right ? clientX - cr.right : 0;
      if (dist < bestColDist) {
        bestColDist = dist;
        bestCol = ci;
      }
    });
    return { row: bestRow, col: bestCol };
  }

  function startTableCellSelect(e, blockId, row, col, isBoard = false) {
    const container = isBoard ? getBoardContainer() : getDocContainer();
    const blockEl = getBlockEl(blockId, container);
    const wrap = getTableWrap(blockEl);
    const table = wrap?.querySelector('table.study-table');
    if (!table || !wrap) return;

    blurActiveEditor();
    clearTableHover(table);

    const nextSel = { kind: 'table-cell', blockId, row, col };
    if (isBoard) {
      boardState.internalSel = nextSel;
      boardState.editingCell = null;
      syncBoardTables();
    } else {
      state.enteredBlockId = blockId;
      state.internalSel = nextSel;
      state.editingCell = null;
      state.level = 2;
      syncHierarchyDOM();
    }

    setGlobalCursor('ls-cursor-cell-select');
    state.gesture = {
      type: 'table-cell-select',
      pointerId: e.pointerId,
      isBoard,
      blockId,
      table,
      wrap,
      zoom: getContainerZoom(wrap),
      anchorRow: row,
      anchorCol: col,
      curRow: row,
      curCol: col,
    };
  }

  function updateTableCellSelect(g, e) {
    const hit = hitTestTableCellAtPoint(g.table, e.clientX, e.clientY);
    if (!hit || (hit.row === g.curRow && hit.col === g.curCol)) return;
    g.curRow = hit.row;
    g.curCol = hit.col;

    const isSingle = hit.row === g.anchorRow && hit.col === g.anchorCol;
    const nextSel = isSingle
      ? { kind: 'table-cell', blockId: g.blockId, row: g.anchorRow, col: g.anchorCol }
      : {
          kind: 'table-range',
          blockId: g.blockId,
          r1: g.anchorRow,
          c1: g.anchorCol,
          r2: hit.row,
          c2: hit.col,
        };

    if (g.isBoard) boardState.internalSel = nextSel;
    else state.internalSel = nextSel;

    const rows = getTableRows(g.table);
    applyTableCellSelectionClasses(g.table, rows, g.blockId, nextSel, null, true);
    const overlay = g.wrap.querySelector(':scope > .ls-tbl-overlay');
    if (overlay) {
      overlay.querySelectorAll('.ls-tbl-col-handle.is-selected, .ls-tbl-row-handle.is-selected').forEach((h) => {
        h.classList.remove('is-selected');
      });
      positionSelectionBox(overlay, g.table, g.wrap, nextSel, null, g.zoom);
    }
  }

  function finishTableCellSelect(g) {
    setGlobalCursor(null);
    const container = g.isBoard ? getBoardContainer() : getDocContainer();
    const blockEl = getBlockEl(g.blockId, container);
    if (blockEl) {
      enhanceTableOverlay(
        blockEl,
        g.blockId,
        true,
        g.isBoard ? boardState.internalSel : state.internalSel,
        null,
        { force: true }
      );
    }
  }

  // Free Canvas Level 0/1 whole-table drag (fixes baseline c12 blocking drag over table cells)
  function startBoardTableMove(e, blockId, wasAlreadySelected, clickedTd) {
    const board = getBoardContainer();
    const world = board?.querySelector('.board-world');
    if (!board || !world) return;
    const zoom = getContainerZoom(world);
    const selIds = typeof window.c15Selection === 'function' ? window.c15Selection() : [blockId];
    const moveIds = selIds.includes(blockId) ? selIds : [blockId];
    const items = moveIds
      .map((id) => {
        const obj = getBlockObj(id);
        const el = getBlockEl(id, board);
        return obj && el ? { id, obj, el, x: Number(obj.x) || 0, y: Number(obj.y) || 0 } : null;
      })
      .filter(Boolean);
    if (!items.length) return;

    state.gesture = {
      type: 'board-table-move',
      pointerId: e.pointerId,
      blockId,
      wasAlreadySelected,
      clickedTd,
      clickCell: !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
        ? parseTableCellCoords(clickedTd) : null,
      zoom,
      items,
      startX: e.clientX,
      startY: e.clientY,
      started: false,
    };
  }

  function updateBoardTableMove(g, e) {
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.started) {
      if (Math.hypot(dx, dy) < 4) return;
      g.started = true;
      setGlobalCursor('ls-cursor-grabbing');
      blurActiveEditor();
    }
    for (const item of g.items) {
      item.obj.x = Math.max(0, Math.round(item.x + dx / g.zoom));
      item.obj.y = Math.max(0, Math.round(item.y + dy / g.zoom));
      item.el.style.left = `${item.obj.x}px`;
      item.el.style.top = `${item.obj.y}px`;
    }
    if (typeof window.c16Update === 'function') window.c16Update();
  }

  function finishBoardTableMove(g) {
    setGlobalCursor(null);
    if (!g.started) {
      if ((g.clickCell || g.wasAlreadySelected) && typeof window.c16Select === 'function') {
        // A stationary click selects the indicated cell; crossing the drag
        // threshold instead moves the original whole table, as before.
        window.c16Select(g.blockId, true);
        blurActiveEditor();
        const coords = g.clickCell || parseTableCellCoords(g.clickedTd);
        boardState.internalSel = coords
          ? { kind: 'table-cell', blockId: g.blockId, row: coords.row, col: coords.col }
          : null;
        boardState.editingCell = null;
        syncBoardTables();
      } else {
        syncBoardTables();
      }
      return;
    }
    if (typeof schedule === 'function') schedule();
    if (typeof window.c16Update === 'function') window.c16Update();
    syncBoardTables();
  }

  // ---------------------------------------------------------------------------
  // 5. Outer Block Width Resizing & Multi-Column Row Resizing
  // ---------------------------------------------------------------------------

  let resizeReadoutEl = null;

  function showResizeReadout(text, x, y) {
    if (!resizeReadoutEl || !resizeReadoutEl.isConnected) {
      resizeReadoutEl = document.createElement('div');
      resizeReadoutEl.className = 'ls-resize-readout';
      document.body.appendChild(resizeReadoutEl);
    }
    resizeReadoutEl.textContent = text;
    resizeReadoutEl.style.left = `${Math.round(x)}px`;
    resizeReadoutEl.style.top = `${Math.round(y)}px`;
  }

  function hideResizeReadout() {
    resizeReadoutEl?.remove();
    resizeReadoutEl = null;
  }

  // Incremental, bounded movement: discard overshoot so reversing at a
  // constraint immediately moves the boundary back, without a dead zone.
  function boundedResize(current, delta, min, max) {
    return Math.min(max, Math.max(min, current + delta));
  }

  function startBlockEdgeResize(e, blockId, side, handleEl) {
    const blockEl = getBlockEl(blockId);
    const cell = blockEl?.closest('.ls-doc-cell');
    const rowEl = cell?.closest('.ls-doc-row');
    const b = getBlockObj(blockId);
    if (!cell || !rowEl || !b) return;

    const cellRect = cell.getBoundingClientRect();
    const rowRect = cell.classList.contains('ls-recursive-cell')?{width:cellRect.width/(Number(b.lsWidth)||100)*100}:rowEl.getBoundingClientRect();
    if (side !== 'right' || rowRect.width <= 0 || cellRect.width <= 0) return;
    const minPx = Math.min(cellRect.width, rowRect.width, Math.max(180, rowRect.width * 0.24));
    const startPct = (cellRect.width / rowRect.width) * 100;

    setGlobalCursor('ls-cursor-ew-resize');
    document.body.classList.add('ls-resizing-col');
    handleEl.classList.add('is-resizing');
    cell.classList.add('is-resizing-width');

    state.gesture = {
      type: 'block-edge-resize',
      pointerId: e.pointerId,
      blockId,
      b,
      cell,
      rowEl,
      handleEl,
      side,
      lastX: e.clientX,
      rowWidth: rowRect.width,
      currentPx: cellRect.width,
      minPx,
      currentPct: startPct,
    };
  }

  function updateBlockEdgeResize(g, e) {
    const dx = e.clientX - g.lastX;
    g.lastX = e.clientX;
    const nextPx = boundedResize(g.currentPx, dx, g.minPx, g.rowWidth);
    if (nextPx !== g.currentPx) {
      g.currentPx = nextPx;
      const pct = (nextPx / g.rowWidth) * 100;
      g.currentPct = pct;
      // Preserve sub-percent movement. The exact upper bound is the only
      // point at which the block returns to its default full-width state.
      if (nextPx >= g.rowWidth) {
        delete g.b.lsWidth;
        g.cell.style.width = '';
      } else {
        g.b.lsWidth = pct;
        g.cell.style.width = `${pct}%`;
      }
      if(g.b.lsTextGroup&&!g.cell.classList.contains('ls-recursive-cell')){for(const id of currentNode()?.blocks||[]){const b=getBlockObj(id);if(b?.lsTextGroup!==g.b.lsTextGroup||b.lsRow)continue;if(g.b.lsWidth)b.lsWidth=g.b.lsWidth;else delete b.lsWidth;const cell=getBlockEl(id)?.closest('.ls-doc-cell');if(cell)cell.style.width=g.cell.style.width;}}
    }
    const r = g.cell.getBoundingClientRect();
    showResizeReadout(`${Math.round(g.currentPct)}%`, r.right - 28, r.top - 26);
    if (g.b.kind === 'table' && state.enteredBlockId === g.blockId) {
      enhanceTableOverlay(getBlockEl(g.blockId), g.blockId, true, state.internalSel, state.editingCell, { force: true });
    }
  }

  function finishBlockEdgeResize(g) {
    try{if(g.capture?.hasPointerCapture?.(g.pointerId))g.capture.releasePointerCapture(g.pointerId)}catch{}
    setGlobalCursor(null);
    document.body.classList.remove('ls-resizing-col');
    g.handleEl?.classList.remove('is-resizing');
    g.cell?.classList.remove('is-resizing-width');
    hideResizeReadout();
    const container = getDocContainer();
    if (container) delete container.dataset.lsLayoutSig;
    if (typeof schedule === 'function') schedule();
    requestAnimationFrame(syncHierarchyDOM);
  }

  function startRowColResize(e, resizer) {
    const rowEl = resizer.closest('.ls-doc-row');
    const leftId = resizer.dataset.lsLeftBlock;
    const rightId = resizer.dataset.lsRightBlock;
    const leftB = getBlockObj(leftId);
    const rightB = getBlockObj(rightId);
    if (!rowEl || !leftB || !rightB) return;

    const cells = documentColumns(rowEl);
    const ids = cells.map((c) => c.dataset.lsCellBlock);
    const weights = ids.map((id) => Number(getBlockObj(id)?.lsColWeight) || 1);
    const leftIdx = ids.indexOf(leftId);
    const rightIdx = ids.indexOf(rightId);
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    if (leftIdx < 0 || rightIdx < 0) return;
    // Grid tracks occupy the row minus its gutters. Measuring their actual
    // widths makes one CSS pixel of pointer movement equal one track pixel.
    const trackWidth = cells.reduce((sum, cell) => sum + cell.getBoundingClientRect().width, 0);
    if (trackWidth <= 0 || totalWeight <= 0) return;
    const pairSum = weights[leftIdx] + weights[rightIdx];
    const minW = Math.min(weights[leftIdx], weights[rightIdx], Math.max(0.25, pairSum * 0.16));

    setGlobalCursor('ls-cursor-col-resize');
    document.body.classList.add('ls-resizing-col');
    resizer.classList.add('is-resizing');

    state.gesture = {
      type: 'row-col-resize',
      pointerId: e.pointerId,
      resizer,
      rowEl,
      ids,
      weights,
      leftIdx,
      rightIdx,
      lastX: e.clientX,
      trackWidth,
      totalWeight,
      pairSum,
      minW,
    };
  }

  function updateRowColResize(g, e) {
    const dx = e.clientX - g.lastX;
    g.lastX = e.clientX;
    const deltaWeight = (dx / g.trackWidth) * g.totalWeight;
    const nextLeft = boundedResize(g.weights[g.leftIdx], deltaWeight, g.minW, g.pairSum - g.minW);
    const nextRight = g.pairSum - nextLeft;

    if (nextLeft !== g.weights[g.leftIdx]) {
      g.weights[g.leftIdx] = nextLeft;
      g.weights[g.rightIdx] = nextRight;
      [g.leftIdx,g.rightIdx].forEach(i=>{
        const col=documentColumns(g.rowEl)[i];
        for(const cell of columnBlocks(col))getBlockObj(cell.dataset.lsCellBlock).lsColWeight=g.weights[i];
      });
      g.rowEl.style.gridTemplateColumns = g.weights.map((w) => `minmax(0, ${w}fr)`).join(' ');
    }

    const lp = Math.round((nextLeft / g.totalWeight) * 100);
    const rp = Math.round((nextRight / g.totalWeight) * 100);
    const rr = g.resizer.getBoundingClientRect();
    showResizeReadout(`${lp}% · ${rp}%`, rr.left - 24, rr.top - 26);
  }

  function finishRowColResize(g) {
    try{if(g.capture?.hasPointerCapture?.(g.pointerId))g.capture.releasePointerCapture(g.pointerId)}catch{}
    setGlobalCursor(null);
    document.body.classList.remove('ls-resizing-col');
    g.resizer?.classList.remove('is-resizing');
    hideResizeReadout();
    const container = getDocContainer();
    if (container) delete container.dataset.lsLayoutSig;
    if (typeof schedule === 'function') schedule();
    requestAnimationFrame(syncHierarchyDOM);
  }

  // ---------------------------------------------------------------------------
  // 6. Physical-Pickup Drag + Jitter-Free Live Spatial Layout Preview (FLIP)
  // ---------------------------------------------------------------------------

  const PICKUP_PAD_X = 11;
  const PICKUP_PAD_Y = 7;
  function buildPhysicalPickupClone(blockEl, dragIds) {
    const group=explicitGroupList().find(g=>g.ids.length===dragIds.length&&g.ids.every(id=>dragIds.includes(id)));
    const wrapper=group&&getDocContainer()?.querySelector('[data-ls-recursive-group="'+CSS.escape(group.id)+'"]');
    const source=wrapper||blockEl,origRect=source.getBoundingClientRect();
    const cloneWrap=document.createElement('div');cloneWrap.className='ls-pickup-clone';
    const contentW=Math.min(origRect.width,580),cappedH=Math.min(origRect.height,260);
    cloneWrap.style.width=Math.round(contentW+PICKUP_PAD_X*2)+'px';
    const surface=document.createElement('div');surface.className='ls-pickup-surface';
    surface.classList.toggle('is-clipped',origRect.height>264);
    surface.classList.toggle('is-multi',dragIds.length>1);
    surface.style.maxHeight=Math.round(cappedH+PICKUP_PAD_Y*2)+'px';
    const inner=previewBlockCopy(source);
    for(const el of [inner,...inner.querySelectorAll(PREVIEW_STRIP_SELECTOR)])for(const attr of PREVIEW_STRIP_ATTRS)el.removeAttribute(attr);
    inner.classList.remove('ls-block-dragging');inner.style.margin='0';inner.style.width='100%';
    surface.append(inner);
    if(dragIds.length>1){const badge=document.createElement('span');badge.className='ls-pickup-badge';badge.textContent=group?'Container':dragIds.length+' blocks';surface.append(badge);}
    cloneWrap.inert=true;cloneWrap.setAttribute('aria-hidden','true');
    cloneWrap.append(surface);document.body.append(cloneWrap);
    return {cloneWrap,surface,origRect,padX:PICKUP_PAD_X,padY:PICKUP_PAD_Y};
  }

  // Compute invariant reference snapshot of all non-dragged rows & cells BEFORE inserting any preview slot.
  // Hit-testing strictly against this snapshot (adjusted only for scroll delta) eliminates 100% of preview jitter!
  function documentColumns(row) {
    return [...row.querySelectorAll(':scope > .ls-doc-column')].filter(c => c.style.display !== 'none' && !c.classList.contains('ls-preview-column'));
  }
  function columnBlocks(col, excluded = new Set()) {
    return [...col.querySelectorAll(':scope > .ls-doc-cell[data-ls-cell-block], :scope > [data-ls-recursive-group][data-ls-cell-block]')].filter(c => c.style.display !== 'none' && !excluded.has(c.dataset.lsCellBlock));
  }
  function boxMetrics(el) {
    const r = el.getBoundingClientRect();
    return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};
  }
  function captureSpatialSnapshot(container, dragIdSet = new Set()) {
    let scroller=container.parentElement;
    while(scroller&&scroller!==document.body&&!/(auto|scroll)/.test(getComputedStyle(scroller).overflowY))scroller=scroller.parentElement;
    if(!scroller||scroller===document.body)scroller=document.scrollingElement;
    const rows = [...container.querySelectorAll(':scope > .ls-doc-row')].filter(r=>r.style.display!=='none').map(rowEl=>{
      const columns=documentColumns(rowEl).map(col=>({col,...boxMetrics(col),cells:[...columnBlocks(col,dragIdSet),...col.querySelectorAll(':scope > .ls-recursive-group:not([data-ls-cell-block])')].map(cell=>({cell,blockId:cell.dataset.lsCellBlock||cell.dataset.lsAnchorId,...boxMetrics(cell)})).filter(c=>c.blockId&&!dragIdSet.has(c.blockId))})).filter(c=>c.cells.length);
      const gap=parseFloat(getComputedStyle(rowEl).columnGap);
      return {rowEl,...boxMetrics(rowEl),gap:Number.isFinite(gap)?gap:18,columns};
    }).filter(r=>r.columns.length);
    const node=currentNode(),api=window.__lsStudio,groups=api?.explicitGroups(node)||[];
    const blocks=[...container.querySelectorAll('.ls-doc-cell[data-ls-cell-block]')].map(cell=>{
      const id=cell.dataset.lsCellBlock,b=getBlockObj(id);
      if(dragIdSet.has(id)||b?.lsContainerAnchor||cell.style.display==='none')return null;
      const rect=boxMetrics(cell);if(!rect.width||!rect.height)return null;
      const owner=api?.writingContainerForBlock(node,id,getBlockObj,groups);
      return {id,...rect,writingOwner:owner?.id};
    }).filter(Boolean);
    const recursive=[...container.querySelectorAll('[data-ls-recursive-group]')].map(el=>{
      const g=groups.find(g=>g.id===el.dataset.lsRecursiveGroup);
      if(!g||g.ids.every(id=>dragIdSet.has(id)))return null;
      const children=api.groupChildren(g,groups,node.blocks).filter(child=>child.id!==g.anchorId).map(child=>{
        const target=child.group?container.querySelector('[data-ls-recursive-group="'+CSS.escape(child.id)+'"]'):getBlockEl(child.id,container)?.closest('.ls-doc-cell');
        if(!target)return null;
        return {id:child.id,ids:child.ids,blockId:child.ids.find(id=>!dragIdSet.has(id))||child.ids[0],picked:child.ids.some(id=>dragIdSet.has(id)),...boxMetrics(target)};
      }).filter(Boolean);
      const writingOnly=Boolean(children.length===1&&api.writingContainerForBlock(node,children[0].id,getBlockObj,groups)?.id===g.id);
      return {id:g.id,ids:g.ids,anchorId:g.anchorId,flow:g.flow||'preserve',writingOnly,root:!el.parentElement.closest('[data-ls-recursive-group]'),children,...boxMetrics(el)};
    }).filter(Boolean);
    return {rows,recursive,blocks,picked:[...dragIdSet],baseScrollTop:scroller?.scrollTop||0,scroller};
  }

  // A narrowed block or container occupies only its measured footprint. Preserve
  // that width when converting its remaining space into a real adjacent column,
  // both on standalone rows and inside an existing multi-column row.
  function narrowSidePlacement(row,x,y) {
    if(!row.columns?.length || row.columns.length>=4)return null;
    const gap=Number.isFinite(row.gap)?row.gap:18;
    if(row.columns.length===1){
      const cells=row.columns[0].cells;if(!cells.length)return null;
      const cell=cells[0],right=Math.max(...cells.map(c=>c.right));
      const used=right-row.left, free=row.right-right-gap;
      if(!Number.isFinite(used)||!Number.isFinite(free)||used<=0||free<40)return null;
      if(y<cell.top||y>cells.at(-1).bottom||x<=right+6||x>row.right)return null;
      return {mode:'right',targetId:cell.blockId,existingWeight:used,newWeight:free};
    }
    for(const col of row.columns){
      const cells=col.cells;
      if(!cells?.length || !Number.isFinite(col.left) || !Number.isFinite(col.right))continue;
      if(x<col.left||x>col.right)continue;
      if(cells.some(c=>!Number.isFinite(c.right)))continue;
      const right=Math.max(...cells.map(c=>c.right));
      const used=right-col.left, free=col.right-right-gap;
      if(!Number.isFinite(used)||!Number.isFinite(free)||used<=0||free<40)return null;
      if(y<cells[0].top||y>cells.at(-1).bottom||x<=right+6)return null;
      return {mode:'right',targetId:cells[0].blockId,existingWeight:used,newWeight:free,splitColumn:true};
    }
    return null;
  }

  function centerBlockPlacement(snapshot,x,y){
    const hits=(snapshot.blocks||[]).filter(b=>{
      const mx=Math.min(55,b.width*.22),my=Math.min(28,b.height*.27);
      return x>b.left+mx&&x<b.right-mx&&y>b.top+my&&y<b.bottom-my;
    }).sort((a,b)=>a.width*a.height-b.width*b.height);
    const b=hits[0];
    if(!b)return null;
    const owner=b.writingOwner&&snapshot.recursive?.find(g=>g.id===b.writingOwner);
    if(owner)return {mode:'region-into',groupId:owner.id,targetId:b.id,barRect:{left:owner.left,top:owner.top,width:owner.width,height:owner.height}};
    return {mode:'into-block',targetId:b.id,barRect:{left:b.left,top:b.top,width:b.width,height:b.height}};
  }
  function rootColumnPlacement(snapshot,x,y){
    const picked=new Set(snapshot.picked||[]);
    const hits=(snapshot.recursive||[]).filter(g=>g.root&&g.anchorId&&!picked.has(g.anchorId)&&y>g.top+8&&y<g.bottom-8);
    for(const g of hits){
      const row=(snapshot.rows||[]).find(r=>r.columns.some(c=>c.cells.some(cell=>cell.blockId===g.anchorId)));
      const rightLimit=row?.right||g.right+40,leftLimit=row?.left||g.left-40;
      const edge=Math.min(32,Math.max(12,g.width*.13));
      const mode=x>=g.right-edge&&x<=Math.max(g.right+12,rightLimit)?'right':x<=g.left+edge&&x>=Math.min(g.left-12,leftLimit)?'left':null;
      if(!mode)continue;
      // Do not claim the interior of an existing neighbouring column.
      if((snapshot.blocks||[]).some(b=>!g.ids.includes(b.id)&&x>b.left+8&&x<b.right-8&&y>b.top&&y<b.bottom))continue;
      if((snapshot.recursive||[]).some(b=>b.id!==g.id&&b.root&&x>b.left+8&&x<b.right-8&&y>b.top&&y<b.bottom))continue;
      const p={mode,targetId:g.anchorId,barRect:{left:mode==='right'?g.right:g.left,top:g.top,width:2,height:g.height}};
      if(mode==='right'&&row?.columns.length===1&&row.right-g.right>40){p.existingWeight=g.width;p.newWeight=row.right-g.right-(row.gap||16);}
      return p;
    }
    return null;
  }
  function recursivePlacement(snapshot,x,y,allowCenter=false){
    const regions=snapshot.recursive||[],picked=new Set(snapshot.picked||[]);
    const roots=regions.filter(g=>g.root&&g.ids.some(id=>!picked.has(id)));
    const line=(mode,g,c,extra={})=>{
      const horizontal=mode==='region-left'||mode==='region-right';
      const before=mode==='region-left'||mode.endsWith('before');
      return {mode,groupId:g.id,targetId:c.blockId||c.ids.find(id=>!picked.has(id))||c.ids[0],barRect:horizontal?{left:before?c.left:c.right,top:c.top,width:2,height:c.height}:{left:c.left,top:before?c.top:c.bottom,width:c.width,height:2},...extra};
    };
    const rootEdge=roots.find(g=>x>=g.left-10&&x<=g.right+10&&(Math.abs(y-g.top)<=7||Math.abs(y-g.bottom)<=7));
    if(rootEdge)return line(Math.abs(y-rootEdge.top)<Math.abs(y-rootEdge.bottom)?'region-outside-before':'region-outside-after',rootEdge,rootEdge);
    // A nested container's outer edge is a sibling-arrangement target in
    // its parent. Its interior remains a nesting target inside the child.
    // A single-writing-child Text container also yields its left/right side
    // strip to arrange siblings in its parent rather than splitting internally.
    const edges=[];
    for(const g of regions){
      if(g.root||g.ids.some(id=>picked.has(id)))continue;
      const parent=regions.find(p=>p.children.some(c=>c.id===g.id));
      if(!parent||x<g.left-5||x>g.right+5||y<g.top-5||y>g.bottom+5)continue;
      const child=parent.children.find(c=>c.id===g.id);
      if(allowCenter){
        const sides=[['region-left',Math.abs(x-g.left)],['region-right',Math.abs(x-g.right)],['region-before',Math.abs(y-g.top)],['region-after',Math.abs(y-g.bottom)]].sort((a,b)=>a[1]-b[1]);
        if(sides[0][1]<=7)edges.push({parent,child,mode:sides[0][0],distance:sides[0][1],area:g.width*g.height});
      }
      if(g.writingOnly&&y>=g.top+8&&y<=g.bottom-8){
        const sideBand=Math.min(28,Math.max(10,g.width*.16));
        if(x>=g.right-sideBand)edges.push({parent,child,mode:'region-right',distance:Math.abs(x-g.right),area:g.width*g.height});
        else if(x<=g.left+sideBand)edges.push({parent,child,mode:'region-left',distance:Math.abs(x-g.left),area:g.width*g.height});
      }
    }
    edges.sort((a,b)=>a.distance-b.distance||a.area-b.area);
    if(edges.length){const {parent,child,mode}=edges[0];return line(mode,parent,child);}
    const candidates=regions.filter(g=>x>=g.left-5&&x<=g.right+5&&y>=g.top-5&&y<=g.bottom+5)
      .sort((a,b)=>a.width*a.height-b.width*b.height||a.ids.length-b.ids.length);
    for(const g of candidates){
      // A nested single-writing Text container acts as an atomic child of its
      // parent for reordering/inserting between siblings; center-hold nesting
      // into it is handled by centerBlockPlacement before recursivePlacement.
      if(!g.root&&g.writingOnly)continue;
      if(g.flow==='free'){
        const child=g.children.find(c=>c.ids.length===picked.size&&c.ids.every(id=>picked.has(id)));
        if(child){
          const w=Math.max(24,Math.min(100,child.width/g.width*100));
          const pos={x:Math.max(0,Math.min(100-w,(x-g.left-child.width/2)/g.width*100)),y:Math.max(0,Math.round(y-g.top-child.height/2)),w};
          return {mode:'region-free',groupId:g.id,targetId:child.blockId,position:pos,barRect:{left:g.left+g.width*pos.x/100,top:g.top+pos.y,width:Math.max(20,child.width),height:2}};
        }
      }
      const eligible=g.children.filter(c=>!c.picked);
      if(!eligible.length){
        if(g.anchorId&&!picked.has(g.anchorId))return {mode:'region-into',groupId:g.id,targetId:g.anchorId,barRect:{left:g.left,top:g.top,width:g.width,height:g.height}};
        continue;
      }
      // Open horizontal space or inter-sibling gap in the same vertical band
      // is a side-by-side placement target, never a distant lower-row match or append.
      if(g.flow!=='free'){
        const inBand=eligible.filter(c=>y>=c.top&&y<=c.bottom);
        const covering=inBand.some(c=>x>=c.left-1&&x<=c.right+1);
        if(inBand.length&&!covering){
          const leftSiblings=inBand.filter(c=>x>c.right+1).sort((a,b)=>b.right-a.right);
          if(leftSiblings.length)return line('region-right',g,leftSiblings[0]);
          const rightSiblings=inBand.filter(c=>x<c.left-1).sort((a,b)=>a.left-b.left);
          if(rightSiblings.length)return line('region-left',g,rightSiblings[0]);
        }
      }
      if(allowCenter&&g.anchorId){
        const maxBottom=Math.max(...eligible.map(c=>c.bottom));
        const hit=eligible.some(c=>x>=c.left-3&&x<=c.right+3&&y>=c.top-3&&y<=c.bottom+3);
        // Only append via region-into in trailing empty space well below all children;
        // gaps between children must insert between those children.
        if(!hit&&y>maxBottom+24&&x>g.left+8&&x<g.right-8&&y<g.bottom-8)return {mode:'region-into',groupId:g.id,targetId:g.anchorId,barRect:{left:g.left,top:g.top,width:g.width,height:g.height}};
      }
      const distance=c=>{
        const dx=Math.max(c.left-x,0,x-c.right),dy=Math.max(c.top-y,0,y-c.bottom);
        return g.flow==='horizontal'?Math.hypot(dx,dy):Math.hypot(dx*0.35,dy);
      };
      const c=eligible.reduce((a,b)=>distance(a)<=distance(b)?a:b);
      if(g.flow==='free'){
        return line('region-after',g,c,{position:{x:Math.max(0,Math.min(52,(x-g.left)/g.width*100)),y:Math.max(0,Math.round(y-g.top)),w:48}});
      }
      const side=Math.min(35,Math.max(9,c.width*.17)),edge=Math.min(13,Math.max(5,c.height*.18));
      if(y>=c.top+edge&&y<=c.bottom-edge){
        if(x<=c.left+side)return line('region-left',g,c);
        if(x>=c.right-side)return line('region-right',g,c);
        if(g.flow==='horizontal')return line(x<c.left+c.width/2?'region-left':'region-right',g,c);
      }
      return line(y<c.top+c.height/2?'region-before':'region-after',g,c);
    }
    // Space above/below a top-level region belongs to the document, not to it.
    const nearest=roots.reduce((best,g)=>{
      const d=Math.hypot(Math.max(g.left-x,0,x-g.right),Math.max(g.top-y,0,y-g.bottom));
      return !best||d<best.d?{g,d}:best;
    },null);
    const ordinaryDistance=Math.min(Infinity,...(snapshot.blocks||[]).filter(b=>!roots.some(g=>g.ids.includes(b.id))).map(b=>Math.hypot(Math.max(b.left-x,0,x-b.right),Math.max(b.top-y,0,y-b.bottom))),...(snapshot.rows||[]).filter(row=>!row.columns?.some(c=>c.cells.some(cell=>roots.some(g=>g.anchorId===cell.blockId)))).map(row=>Math.max(row.top-y,0,y-row.bottom)));
    if(nearest&&nearest.d<=ordinaryDistance&&x>=nearest.g.left-40&&x<=nearest.g.right+40)return line(y<nearest.g.top?'region-outside-before':'region-outside-after',nearest.g,nearest.g);
    return null;
  }
  function resolveSpatialPlacement(snapshot, clientX, clientY, dragCount, allowCenter=false) {
    if(!snapshot)return null;
    const offset=snapshot.scroller ? snapshot.scroller.scrollTop-snapshot.baseScrollTop : 0;
    const y=clientY+offset;
    if(allowCenter){const p=rootColumnPlacement(snapshot,clientX,y);if(p){p.barRect.top-=offset;return p;}}
    if(allowCenter){const p=centerBlockPlacement(snapshot,clientX,y);if(p){p.barRect.top-=offset;return p;}}
    if(snapshot.recursive?.length){
      const p=recursivePlacement(snapshot,clientX,y,allowCenter);
      if(p){p.barRect.top-=offset;return p;}
    }
    if (!snapshot.rows.length) return null;
    let row=snapshot.rows.reduce((best,r)=>{
      const d=Math.max(r.top-y,0,y-r.bottom);
      return !best||d<best.d?{r,d}:best;
    },null).r;
    const narrow=narrowSidePlacement(row,clientX,y);
    if(narrow)return narrow;
    const cols=row.columns, first=cols[0].cells[0], last=cols.at(-1).cells.at(-1);
    const boundary=Math.min(8,row.height/5);
    if(y<=row.top+boundary) return {mode:'above',targetId:first.blockId};
    if(y>=row.bottom-boundary) return {mode:'below',targetId:last.blockId};
    const col=cols.reduce((best,c)=>{
      const d=Math.max(c.left-clientX,0,clientX-c.right);
      return !best||d<best.d?{c,d}:best;
    },null).c;
    const cells=col.cells;
    // Empty space below a short column is a stack destination, not a new full-width row.
    const tail=cells.at(-1);
    if(cols.length>1 && y>tail.bottom+5 && clientX>=col.left && clientX<=col.right) return {mode:'stack-after',targetId:tail.blockId};
    const c=cells.reduce((best,c)=>{
      const d=Math.max(c.top-y,0,y-c.bottom);
      return !best||d<best.d?{c,d}:best;
    },null).c;
    const edge=Math.min(70,Math.max(18,col.width*.18));
    const v=Math.min(8,c.height*.18);
    if(cols.length<4 && y>=c.top+v && y<=c.bottom-v) {
      if(clientX<=col.left+edge) return {mode:'left',targetId:cells[0].blockId};
      if(clientX>=col.right-edge) return {mode:'right',targetId:cells[0].blockId};
    }
    const before=y<c.top+c.height/2;
    return {mode:cols.length>1||cells.length>1?(before?'stack-before':'stack-after'):(before?'above':'below'),targetId:c.blockId};
  }

  // Ordinary reordering is immediate; intentionally holding over the centre
  // of occupied content enables nesting without stealing a passing drag.
  function chooseDragPlacement(snapshot,x,y,count,intent,now){
    const direct=resolveSpatialPlacement(snapshot,x,y,count,true);
    if(!direct||!['into-block','region-into'].includes(direct.mode))return {placement:direct,intent:null};
    const normal=resolveSpatialPlacement(snapshot,x,y,count,false);
    if(normal&&normal.mode===direct.mode&&normal.targetId===direct.targetId&&normal.groupId===direct.groupId)return {placement:direct,intent:null};
    const key=[direct.mode,direct.groupId||'',direct.targetId].join(':');
    const next=intent?.key===key&&Math.hypot(x-intent.x,y-intent.y)<=7?intent:{key,x,y,since:now,armed:false};
    if(now-next.since>=360)return {placement:direct,intent:{...next,armed:true}};
    return {placement:normal,intent:next};
  }

  function dragPlacementKey(placement){
    return placement?JSON.stringify([placement.mode,placement.groupId,placement.targetId,placement.existingWeight,placement.newWeight,placement.position]):'none';
  }

  function findDocumentPlacement(container,x,y,excluded) {
    const p=resolveSpatialPlacement(captureSpatialSnapshot(container,new Set(excluded?[excluded]:[])),x,y,1);
    if(!p)return null;
    if(p.barRect||p.mode.startsWith('region-')||p.mode==='into-block')return p;
    const cell=container.querySelector('.ls-doc-cell[data-ls-cell-block="'+CSS.escape(p.targetId)+'"]');
    if(!cell)return null;
    const r=boxMetrics(cell), col=boxMetrics(cell.closest('.ls-doc-column')), row=boxMetrics(cell.closest('.ls-doc-row'));
    const side=p.mode==='left'||p.mode==='right';
    const stack=p.mode.startsWith('stack-');
    const b=stack?r:row;
    p.barRect=side?{left:p.mode==='left'?col.left:p.existingWeight?r.right:col.right,top:row.top,width:1,height:row.height}:{left:b.left,top:p.mode==='above'||p.mode==='stack-before'?b.top:b.bottom,width:b.width,height:1};
    return p;
  }

  // Neon: distortion-free FLIP and spatial hysteresis.
  function computePreviewFlipMotion(beforeRect,afterRect){
    if(!beforeRect||!afterRect||!afterRect.width||!afterRect.height)return null;
    const widthChanged=Math.abs(beforeRect.width-afterRect.width)>6;
    const heightDelta=Math.abs(beforeRect.height-afterRect.height);
    let dx=beforeRect.left-afterRect.left;
    const dy=beforeRect.top-afterRect.top;
    if(widthChanged){
      const leftAligned=Math.abs(beforeRect.left-afterRect.left)<=6;
      const rightAligned=Math.abs(beforeRect.left+beforeRect.width-afterRect.left-afterRect.width)<=6;
      if(leftAligned)dx=0;
      else if(rightAligned)dx*=.45;
      else dx=beforeRect.left+beforeRect.width/2-afterRect.left-afterRect.width/2;
      dx=Math.max(-240,Math.min(240,dx));
    }
    const dist=Math.hypot(dx,dy);
    if(dist<=.7&&!widthChanged&&heightDelta<=4)return null;
    return {dx,dy,widthChanged,opacityFrom:widthChanged?.84:1,duration:Math.round(Math.max(245,Math.min(330,240+dist*.16)))};
  }
  function stabilizeDragPlacement(current,candidate,x,y,guard,now){
    const curKey=dragPlacementKey(current),nextKey=dragPlacementKey(candidate);
    if(!candidate||!current||nextKey===curKey)return {placement:candidate,guard:candidate?(guard?.key===nextKey?guard:{key:nextKey,prevKey:curKey,x,y,at:now}):null};
    if(['into-block','region-into','region-free'].includes(candidate.mode)||['into-block','region-into','region-free'].includes(current.mode))return {placement:candidate,guard:{key:nextKey,prevKey:curKey,x,y,at:now}};
    if(guard?.key===curKey){
      const moved=Math.hypot(x-guard.x,y-guard.y),elapsed=now-guard.at;
      if((guard.prevKey===nextKey&&moved<11&&elapsed<280)||(moved<6&&elapsed<95))return {placement:current,guard};
    }
    return {placement:candidate,guard:{key:nextKey,prevKey:curKey,x,y,at:now}};
  }
  // Calm intent-settle gate: fast sweeps glide smoothly over intermediate blocks
  // without thrashing the layout, while hovering briefly commits the preview cleanly.
  function resolvePreviewIntent(current,candidate,x,y,pending,now,speed=0){
    const curKey=dragPlacementKey(current),nextKey=dragPlacementKey(candidate);
    if(!candidate||!current||nextKey===curKey)return {placement:candidate,pending:null};
    if(['into-block','region-into','region-free'].includes(candidate.mode)||['into-block','region-into','region-free'].includes(current.mode))return {placement:candidate,pending:null};
    const isSide=['left','right','region-left','region-right'].includes(candidate.mode);
    const fast=speed>0.45;
    const delay=isSide?(fast?145:105):(fast?115:65);
    const nextPending=pending?.key===nextKey?{...pending,placement:candidate,delay}:{key:nextKey,placement:candidate,since:now,delay,x,y};
    if(now-nextPending.since>=delay)return {placement:candidate,pending:null};
    return {placement:current,pending:nextPending};
  }
  const PREVIEW_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const PREVIEW_STRIP_ATTRS=['data-study-block','data-ls-cell-block','data-ls-recursive-group','data-ls-recursive-key','data-ls-anchor-id','data-ls-column','data-ls-row','data-ls-layout-key','data-ls-group-key'];
  const PREVIEW_STRIP_SELECTOR=PREVIEW_STRIP_ATTRS.map(a=>'['+a+']').join(',');
  function cancelPreviewAnims(g){
    for(const anim of g.previewAnims||[])anim.cancel();
    g.previewAnims=[];
  }
  function clearSpatialPreview(g){
    cancelPreviewAnims(g);
    g.previewLayer?.remove();
    g.previewLayer=null;g.previewContent=null;g.slotIndicator=null;g.previewNodes=null;g.chargingKey=null;
    g.container?.classList.remove('ls-projecting-drop');
    if(g.container&&g.previewMinHeight!==undefined)g.container.style.minHeight=g.previewMinHeight;
    g.lastPlacementKey=null;g.placementGuard=null;g.previewPending=null;
  }

  // Non-interactive copies share the exact layout renderer and move operation.
  // Real DOM nodes remain mounted, so moving across a video never reloads it.
  function previewBlockCopy(source){
    const clone=source.cloneNode(true);
    const originalMedia=[...source.querySelectorAll('iframe,video,audio,object,embed')];
    [...clone.querySelectorAll('iframe,video,audio,object,embed')].forEach((media,n)=>{
      const rect=originalMedia[n]?.getBoundingClientRect();
      const face=document.createElement('div');face.className='ls-preview-media';
      face.textContent='Video';
      face.style.aspectRatio=rect?.width&&rect?.height?rect.width+' / '+rect.height:'16 / 9';
      media.replaceWith(face);
    });
    clone.querySelectorAll('.ls-block-del,.ls-block-edge,.ls-tbl-overlay,.c15-table-add,.ls-video-trim,.ls-video-trimbar,.ls-video-surface,.ls-video-corner,.ls-text-grip,.ls-text-group-grip,.ls-text-height,.ls-text-overflow,.ls-block-rail').forEach(el=>el.remove());
    for(const el of [clone,...clone.querySelectorAll('[id],[contenteditable]')]){
      el.removeAttribute('id');el.removeAttribute('contenteditable');
    }
    for(const el of [clone,...clone.querySelectorAll('.ls-block-hover,.ls-block-selected,.ls-block-entered,.ls-block-editing,.ls-highlight-owned,.ls-container-hover,.ls-container-frame-hover,.ls-container-selected,.ls-container-entered,.ls-container-child-hover,.ls-container-child-selected,.ls-text-under-pointer,.c12-selected,.c12-editing')]){
      el.classList.remove('ls-block-hover','ls-block-selected','ls-block-entered','ls-block-editing','ls-highlight-owned','ls-container-hover','ls-container-frame-hover','ls-container-selected','ls-container-entered','ls-container-child-hover','ls-container-child-selected','ls-text-under-pointer','c12-selected','c12-editing');
    }
    return clone;
  }

  function previewMotionRects(g){
    const map=new Map();
    if(g.previewContent){
      for(const el of g.previewContent.querySelectorAll('[data-ls-preview-motion]'))map.set(el.dataset.lsPreviewMotion,boxMetrics(el));
    }else{
      for(const el of g.container.querySelectorAll('.ls-doc-cell[data-ls-cell-block]')){
        const rect=boxMetrics(el);if(rect.width&&rect.height)map.set('b:'+el.dataset.lsCellBlock,rect);
      }
      for(const el of g.container.querySelectorAll('[data-ls-recursive-group]'))map.set('g:'+el.dataset.lsRecursiveGroup,boxMetrics(el));
    }
    return map;
  }

  function syncNestingChargeCue(g){
    if(!g.previewContent)return;
    const intent=g.nestingIntent&&!g.nestingIntent.armed?g.nestingIntent:null;
    const [mode,groupId,targetId]=(intent?.key||'').split(':');
    const want=mode==='region-into'&&groupId?'g:'+groupId:targetId?'b:'+targetId:null;
    if(g.chargingKey===want)return;
    g.previewContent.querySelectorAll('.ls-nesting-charging').forEach(el=>el.classList.remove('ls-nesting-charging'));
    g.chargingKey=want;
    if(want){
      const el=g.previewContent.querySelector('[data-ls-preview-motion="'+CSS.escape(want)+'"],[data-ls-preview-group="'+CSS.escape(want)+'"]');
      if(el&&!el.classList.contains('ls-projected-slot'))el.classList.add('ls-nesting-charging');
    }
  }
  function positionProjectedSlotIndicator(g,placement,reducedMotion){
    const layer=g.previewLayer,ind=g.slotIndicator;if(!layer||!ind)return;
    const slots=[...g.previewContent.querySelectorAll('.ls-projected-slot')].filter(el=>!el.parentElement.closest('.ls-projected-slot'));
    const rects=slots.map(boxMetrics).filter(r=>r.width&&r.height);
    if(!rects.length){ind.classList.remove('is-visible');return;}
    const base=layer.getBoundingClientRect(),left=Math.min(...rects.map(r=>r.left))-base.left,top=Math.min(...rects.map(r=>r.top))-base.top;
    const width=Math.max(24,Math.max(...rects.map(r=>r.right))-base.left-left),height=Math.max(20,Math.max(...rects.map(r=>r.bottom))-base.top-top);
    const first=!ind.classList.contains('is-placed');
    ind.classList.toggle('is-nesting',['into-block','region-into'].includes(placement.mode));
    ind.classList.toggle('is-column',['left','right','region-left','region-right'].includes(placement.mode));
    ind.style.transition=first||reducedMotion?'none':'';
    Object.assign(ind.style,{transform:`translate3d(${left.toFixed(2)}px,${top.toFixed(2)}px,0)`,width:width.toFixed(2)+'px',height:height.toFixed(2)+'px'});
    ind.classList.add('is-placed');
    if(first&&!reducedMotion){void ind.offsetWidth;ind.style.transition='';}
    ind.classList.add('is-visible');
  }
  function animatePreviewMotion(el,m){
    if(!m||!el.animate)return null;
    const from={transform:`translate3d(${m.dx.toFixed(2)}px,${m.dy.toFixed(2)}px,0)`},to={transform:'translate3d(0px,0px,0)'};
    if(m.opacityFrom<1){from.opacity=m.opacityFrom;to.opacity=1;}
    return el.animate([from,to],{duration:m.duration,easing:PREVIEW_EASING});
  }
  function applyLiveSpatialPreview(g,placement) {
    const key=dragPlacementKey(placement);
    if(key===g.lastPlacementKey){syncNestingChargeCue(g);return !!g.previewLayer;}
    if(!placement){clearSpatialPreview(g);return false;}
    const api=window.__lsStudio,projection=api?.projectDocumentMove?.(g.projectNode||currentNode(),g.dragIds,placement,g.projectLookup||getBlockObj);
    if(!projection){clearSpatialPreview(g);return false;}
    const before=previewMotionRects(g);cancelPreviewAnims(g);
    if(!g.previewNodes)g.previewNodes=new Map();
    if(!g.previewLayer){
      const layer=document.createElement('div');layer.className='ls-document-drag-projection';layer.setAttribute('aria-hidden','true');layer.inert=true;
      const content=document.createElement('div');content.className='ls-document-drag-content';
      const indicator=document.createElement('div');indicator.className='ls-projected-slot-indicator';
      layer.append(content,indicator);g.previewLayer=layer;g.previewContent=content;g.slotIndicator=indicator;
    }
    const layer=g.previewLayer,content=g.previewContent,nextNodes=[];
    for(const id of projection.node.blocks){
      let copy=g.previewNodes.get(id);
      if(!copy){
        // Whole-list extraction supplies a separate draft model and cloned
        // source elements. Never look up its provisional ID in live data.
        const source=g.previewSourceFor?g.previewSourceFor(id):getBlockEl(id,g.container);
        if(!source){clearSpatialPreview(g);return false;}
        copy=previewBlockCopy(source);g.previewNodes.set(id,copy);
      }
      copy.dataset.studyBlock=id;nextNodes.push(copy);
    }
    // Restore identities only during this synchronous isolated layout pass.
    // Cached leaf nodes are reused; wrapper layout is rebuilt safely.
    content.replaceChildren(...nextNodes);delete content.dataset.lsLayoutSig;
    api.layoutDocumentRows(content,projection);
    const groups=api.explicitGroups(projection.node),picked=g.dragIdSet;
    const slotGroups=new Set(groups.filter(group=>group.ids.every(id=>picked.has(id))).map(group=>group.id));
    for(const el of content.querySelectorAll('[data-ls-recursive-group]')){
      const id=el.dataset.lsRecursiveGroup;
      if(slotGroups.has(id)&&!el.parentElement.closest('.ls-projected-slot'))el.classList.add('ls-projected-slot');
      // A group outline/empty group may move, but never animate both a
      // populated ancestor and its visible child cells.
      if(el.classList.contains('ls-projected-slot')||el.querySelector(':scope > .ls-container-face'))el.dataset.lsPreviewMotion='g:'+id;
      else el.dataset.lsPreviewGroup='g:'+id;
    }
    for(const el of content.querySelectorAll('.ls-doc-cell[data-ls-cell-block]')){
      const id=el.dataset.lsCellBlock;
      if(picked.has(id)&&!el.closest('.ls-projected-slot')&&!projection.lookup(id)?.lsContainerAnchor)el.classList.add('ls-projected-slot');
      if(!el.parentElement.closest('.ls-projected-slot'))el.dataset.lsPreviewMotion='b:'+id;
    }
    if(['into-block','region-into'].includes(placement.mode)){
      const host=content.querySelector('.ls-projected-slot')?.parentElement?.closest('.ls-recursive-group');
      if(host&&!host.classList.contains('ls-projected-slot'))host.classList.add('ls-projected-nest-host');
    }
    for(const el of content.querySelectorAll(PREVIEW_STRIP_SELECTOR))for(const attr of PREVIEW_STRIP_ATTRS)el.removeAttribute(attr);
    if(g.previewMinHeight===undefined)g.previewMinHeight=g.container.style.minHeight;
    if(layer.parentNode!==g.container)g.container.append(layer);
    g.container.classList.add('ls-projecting-drop');g.lastPlacementKey=key;g.chargingKey=null;
    const padding=parseFloat(getComputedStyle(g.container).paddingBottom)||0;
    g.maxDragHeight=Math.max(g.maxDragHeight||g.baseMinHeight||0,g.container.offsetHeight,layer.offsetHeight+padding);
    g.container.style.minHeight=g.maxDragHeight+'px';
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    positionProjectedSlotIndicator(g,placement,reduced);syncNestingChargeCue(g);
    if(!reduced){
      for(const el of content.querySelectorAll('[data-ls-preview-motion]')){
        if(el.closest('.ls-projected-slot'))continue;
        const anim=animatePreviewMotion(el,computePreviewFlipMotion(before.get(el.dataset.lsPreviewMotion),boxMetrics(el)));
        if(anim)g.previewAnims.push(anim);
      }
    }
    return true;
  }

  function applyMultiBlockPlacement(node,dragIds,placement) {
    if(!window.__lsStudio?.moveDocumentBlocks(node,dragIds,placement))return false;
    if(typeof schedule==='function')schedule();
    if(typeof renderStudy==='function')renderStudy();
    requestAnimationFrame(syncHierarchyDOM);return true;
  }

  function beginBlockDrag(g) {
    g.started = true;
    window.__lsVideoCommitForDrag?.(g.blockEl);
    // Keep pickup events in the document even when passing over embedded media.
    try { g.container.setPointerCapture?.(g.pointerId); } catch {}
    document.body.classList.add('ls-dragging-source', 'ls-spatial-dragging');
    setGlobalCursor('ls-cursor-grabbing');
    blurActiveEditor();

    const tip = document.getElementById('ls-fast-tooltip');
    if (tip) tip.classList.remove('is-visible');

    const {cloneWrap,surface,origRect,padX,padY}=buildPhysicalPickupClone(g.blockEl,g.dragIds);
    Object.assign(g,{cloneWrap,cloneSurface:surface,origRect,pickupPadX:padX,pickupPadY:padY});
    g.grabOffsetX=Math.max(0,Math.min(origRect.width,580,g.startX-origRect.left))+padX;
    g.grabOffsetY=Math.max(0,Math.min(origRect.height,260,g.startY-origRect.top))+padY;
    cloneWrap.style.transform=`translate3d(${(g.lastX-g.grabOffsetX).toFixed(2)}px,${(g.lastY-g.grabOffsetY).toFixed(2)}px,0)`;
    requestAnimationFrame(()=>{if(surface.isConnected&&!surface.classList.contains('is-settling'))surface.classList.add('is-lifted');});

    // All drags use the same invariant hit geometry and projected layout,
    // regardless of whether other containers happen to exist on the page.
    const exact=explicitGroupList().find(group=>group.ids.length===g.dragIds.length&&group.ids.every(id=>g.dragIdSet.has(id)));
    const wrapper=exact&&g.container.querySelector('[data-ls-recursive-group="'+CSS.escape(exact.id)+'"]');
    g.regionSources=wrapper?[wrapper]:g.dragIds.map(id=>getBlockEl(id,g.container)?.closest('.ls-doc-cell')).filter(Boolean);
    g.regionSources.forEach(el=>el.classList.add('ls-region-drag-source'));
    g.baseMinHeight=parseFloat(getComputedStyle(g.container).minHeight)||0;
    g.maxDragHeight=Math.max(g.baseMinHeight,g.container.offsetHeight);
    g.snapshot=captureSpatialSnapshot(g.container,g.dragIdSet);
    updateBlockDrag(g);

    // Start edge auto-scroll loop
    function scrollLoop() {
      if (!state.gesture || state.gesture !== g || !g.started) {
        g.scrollRaf = 0;
        return;
      }
      const scroller = g.snapshot?.scroller;
      if (scroller) {
        const sr = scroller === document.scrollingElement
          ? { top: 0, bottom: window.innerHeight }
          : scroller.getBoundingClientRect();
        const edge = 36;
        let step = 0;
        if (g.lastY < sr.top + edge && scroller.scrollTop > 0) {
          step = -Math.ceil(((sr.top + edge - g.lastY) / edge) * 12);
        } else if (g.lastY > sr.bottom - edge && scroller.scrollTop < scroller.scrollHeight - scroller.clientHeight) {
          step = Math.ceil(((g.lastY - (sr.bottom - edge)) / edge) * 12);
        }
        const beforeTop = scroller.scrollTop;
        if (step) scroller.scrollTop = beforeTop + step;
        if (scroller.scrollTop !== beforeTop) {
          updateBlockDrag(g);
        } else {
          const now=performance.now();
          const nestingDue=g.nestingIntent&&!g.nestingIntent.armed&&now-g.nestingIntent.since>=360;
          const guardDue=g.pendingPlacement&&now-(g.placementGuard?.at||0)>=280;
          const intentDue=g.previewPending&&now-g.previewPending.since>=g.previewPending.delay;
          if(nestingDue||guardDue||intentDue)updateBlockDrag(g);
        }
      }
      g.scrollRaf = requestAnimationFrame(scrollLoop);
    }
    g.scrollRaf = requestAnimationFrame(scrollLoop);
  }

  function cellDropPayload(b,source){
    if(!b)return null;
    if(['note','heading'].includes(b.kind)&&!b.map16)return {kind:'text',html:b.html||'',font:b.font,fontSize:b.fontSize,textColor:b.textColor,heading:b.kind==='heading',sourceBlock:b.id};
    const image=b.kind==='source'&&source?.kind==='image'?source.data:b.kind==='excerpt'?b.image:null;
    if(typeof image==='string'&&/^data:image\/(png|jpe?g|gif|webp|avif|bmp);base64,[A-Za-z0-9+/=\s]+$/i.test(image))return {kind:'image',image,source:b.source,sourceBlock:b.id};
    return null;
  }
  function cellDropPlan(node,ids,target,lookup,sourceLookup){
    if(!node||!target||!ids.length||ids.includes(target.blockId)||!node.blocks.includes(target.blockId))return null;
    const table=lookup(target.blockId);
    if(table?.kind!=='table'||typeof table.cells?.[target.row]?.[target.col]!=='string')return null;
    const unique=[...new Set(ids)];
    const payloads=unique.map(id=>node.blocks.includes(id)?cellDropPayload(lookup(id),sourceLookup(lookup(id)?.source)):null);
    return payloads.every(Boolean)?{table,ids:unique,payloads,key:target.row+':'+target.col,row:target.row,col:target.col}:null;
  }
  function applyCellDrop(node,plan,width,clean,makeId){
    if(!plan)return false;
    const {table,ids,payloads,key,row,col}=plan;
    const space=table.spaces?.[key];
    if(space){
      if(!Array.isArray(space.objects))return false;
      const w=Math.max(24,width-16),y=Math.max(8,...space.objects.map(o=>(Number(o.y)||0)+(Number(o.h)||38)+8));
      let cursor=y;
      const objects=payloads.map(p=>{
        const h=p.kind==='image'?Math.min(120,w):Math.max(38,Math.ceil((p.html||'').length/Math.max(8,w/7))*20);
        const o={...p,id:makeId(),x:8,y:cursor,w,h};if(p.kind==='text')o.html=clean(p.html);cursor+=h+8;return o;
      });
      space.objects.push(...objects);space.height=Math.max(Number(space.height)||0,cursor);
    }else{
      const content=payloads.map(p=>{
        if(p.kind==='image')return '<p><img src="'+p.image.replace(/\s/g,'')+'" alt=""></p>';
        const body=clean(p.html),styled=p.heading?'<strong>'+body+'</strong>':body;
        return '<div>'+styled+'</div>';
      }).join('');
      table.cells[row][col]=clean(table.cells[row][col]+content);
    }
    const removed=new Set(ids);node.blocks=node.blocks.filter(id=>!removed.has(id));
    if(Array.isArray(node.connections))node.connections=node.connections.filter(([a,b])=>!removed.has(a)&&!removed.has(b));
    return true;
  }
  let cellDropHover=null;
  function clearCellDropHover(){cellDropHover?.classList.remove('ls-cell-drop-target');cellDropHover=null;}
  function targetCellAt(x,y,ids){
    const node=currentNode();if(!node||!ids.length||!ids.every(id=>cellDropPayload(getBlockObj(id),typeof st==='function'?st().sources?.[getBlockObj(id)?.source]:null)))return null;
    for(const hit of document.elementsFromPoint(x,y)){
      const block=hit.closest?.('#studyBlocks .study-block[data-study-block]');
      if(!block||ids.includes(block.dataset.studyBlock))continue;
      const td=findTableCell(hit),target=parseTableCellCoords(td);
      if(!target||td.closest('.study-block')!==block)return null;
      if(!cellDropPlan(node,ids,target,getBlockObj,id=>st().sources?.[id]))return null;
      return {...target,td,width:td.getBoundingClientRect().width/getContainerZoom(td)};
    }
    return null;
  }
  function paintCellDrop(target){
    if(cellDropHover===target?.td)return;
    clearCellDropHover();if(target?.td){cellDropHover=target.td;cellDropHover.classList.add('ls-cell-drop-target');}
  }
  function commitCellDrop(ids,target){
    const node=currentNode(),plan=cellDropPlan(node,ids,target,getBlockObj,id=>st().sources?.[id]);
    if(!plan||!applyCellDrop(node,plan,target.width,sanitize,uid))return false;
    // The original saved block records are retained; only their top-level placements are removed.
    for(const id of ids)state.selectedBlocks.delete(id);
    window.__lsStudio?.normalizeRowGroups?.(node);
    if(typeof schedule==='function')schedule();
    return true;
  }
  function initCanvasCellDrops(){
    // Legacy canvas movement already owns pointer pickup. Use its completed
    // move hook rather than creating a competing second drag gesture.
    const moved=window.c17Moved;let release=null,positions=new Map();
    window.addEventListener('pointermove',e=>{
      if(!getBoardContainer()||isReadingMode()||!e.buttons||state.gesture||document.body.classList.contains('ls-video-gesturing')){positions.clear();clearCellDropHover();return}
      const ids=window.c15Selection?.()||[];
      const changed=ids.some(id=>{const b=getBlockObj(id),p=positions.get(id);return p&&b&&(p.x!==b.x||p.y!==b.y)});
      const next=new Map(ids.map(id=>{const b=getBlockObj(id);return [id,{x:b?.x,y:b?.y}]}));
      positions=next;
      if(changed||cellDropHover)paintCellDrop(targetCellAt(e.clientX,e.clientY,ids));
    });
    window.addEventListener('pointerup',e=>{const record={x:e.clientX,y:e.clientY,valid:true};release=record;setTimeout(()=>{if(release===record){release=null;positions.clear();clearCellDropHover()}},0)},true);
    window.addEventListener('pointercancel',()=>{release=null;positions.clear();clearCellDropHover()},true);
    window.addEventListener('blur',()=>{release=null;positions.clear();clearCellDropHover()});
    window.c17Moved=function(d){
      const ids=(d.items||[]).map(i=>i.id),target=release?.valid&&!d.group?targetCellAt(release.x,release.y,ids):null;
      if(target&&commitCellDrop(ids,target)){
        release=null;positions.clear();clearCellDropHover();
        queueMicrotask(()=>{if(typeof renderStudy==='function')renderStudy();window.c16Select?.(target.blockId);syncHierarchyDOM()});
        return;
      }
      return moved?.call(this,d);
    };
  }

  function updateBlockDrag(g) {
    if(!g.cloneWrap||!g.container.isConnected)return;
    const now=performance.now();
    const dt=g.lastMoveAt?Math.max(8,now-g.lastMoveAt):16;
    const stepDist=g.lastMoveX!==undefined?Math.hypot(g.lastX-g.lastMoveX,g.lastY-g.lastMoveY):0;
    const instSpeed=stepDist/dt;
    g.dragSpeed=g.dragSpeed===undefined?instSpeed:g.dragSpeed*0.6+instSpeed*0.4;
    g.lastMoveX=g.lastX;g.lastMoveY=g.lastY;g.lastMoveAt=now;

    g.cloneWrap.style.transform=`translate3d(${(g.lastX-g.grabOffsetX).toFixed(2)}px,${(g.lastY-g.grabOffsetY).toFixed(2)}px,0)`;
    const rect=g.container.getBoundingClientRect();
    const inside=g.lastX>=rect.left-24&&g.lastX<=rect.right+24&&g.lastY>=Math.max(0,rect.top-36)&&g.lastY<=Math.min(window.innerHeight,rect.bottom+48);
    const compound=explicitGroupList().some(group=>group.ids.length===g.dragIds.length&&group.ids.every(id=>g.dragIdSet.has(id)));
    const target=inside&&!compound?targetCellAt(g.lastX,g.lastY,g.dragIds):null;
    g.cellDrop=target;paintCellDrop(target);
    const choice=inside&&!target?chooseDragPlacement(g.snapshot,g.lastX,g.lastY,g.dragIds.length,g.nestingIntent,now):{placement:null,intent:null};
    g.nestingIntent=choice.intent;
    let placement=choice.placement;
    if(compound&&!window.__lsStudio?.compoundCanPlace(currentNode(),g.dragIds,placement,getBlockObj))placement=null;
    const stable=stabilizeDragPlacement(g.placement,placement,g.lastX,g.lastY,g.placementGuard,now);
    g.placementGuard=stable.guard;g.pendingPlacement=dragPlacementKey(stable.placement)!==dragPlacementKey(placement);
    const settled=resolvePreviewIntent(g.placement,stable.placement,g.lastX,g.lastY,g.previewPending,now,g.dragSpeed);
    g.previewPending=settled.pending;
    placement=settled.placement;
    g.placement=applyLiveSpatialPreview(g,placement)?placement:null;
  }

  function resolveDropPlacement(current, pendingPlacement, compound = false, canPlace = null) {
    if (pendingPlacement && (!compound || !canPlace || canPlace(pendingPlacement))) return pendingPlacement;
    return current || null;
  }

  function settlePickupCard(g,targetRect,revealEls=[]){
    const cw=g.cloneWrap;if(!cw)return;
    if(!targetRect||window.matchMedia('(prefers-reduced-motion: reduce)').matches){cw.remove();return;}
    for(const el of revealEls)if(el?.animate)el.animate([{opacity:.04},{opacity:.04,offset:.35},{opacity:1}],{duration:185,easing:PREVIEW_EASING});
    cw.style.transition='transform 180ms '+PREVIEW_EASING;
    cw.style.transform=`translate3d(${(targetRect.left-(g.pickupPadX||0)).toFixed(2)}px,${(targetRect.top-(g.pickupPadY||0)).toFixed(2)}px,0)`;
    g.cloneSurface?.classList.remove('is-lifted');g.cloneSurface?.classList.add('is-settling');
    setTimeout(()=>cw.remove(),200);
  }

  function finishBlockDrag(g, commit) {
    try { if (g.container.hasPointerCapture?.(g.pointerId)) g.container.releasePointerCapture(g.pointerId); } catch {}
    if (g.scrollRaf) cancelAnimationFrame(g.scrollRaf);
    g.scrollRaf = 0;
    setGlobalCursor(null);
    document.body.classList.remove('ls-dragging-source', 'ls-spatial-dragging');
    if (typeof cancelHoverDrillTimer === 'function') cancelHoverDrillTimer();
    hoverDrillScope = null;
    const scroller = g.snapshot?.scroller || null;
    const savedScrollTop = scroller ? scroller.scrollTop : null;
    const compound = explicitGroupList().some(group => group.ids.length === g.dragIds.length && group.ids.every(id => g.dragIdSet.has(id)));
    const finalPlacement = resolveDropPlacement(
      g.placement,
      g.previewPending?.placement || null,
      compound,
      p => Boolean(window.__lsStudio?.compoundCanPlace?.(currentNode(), g.dragIds, p, getBlockObj))
    );
    const slotRect=g.previewLayer?.querySelector('.ls-projected-slot')?.getBoundingClientRect()||null;
    const before=g.previewLayer?previewMotionRects(g):null;
    clearSpatialPreview(g);g.regionSources?.forEach(el=>el.classList.remove('ls-region-drag-source'));
    clearCellDropHover();
    if(commit&&g.cellDrop&&commitCellDrop(g.dragIds,g.cellDrop)){
      g.cloneWrap?.remove();delete g.container.dataset.lsLayoutSig;
      if(typeof renderStudy==='function')renderStudy();
      if(scroller&&savedScrollTop!==null)scroller.scrollTop=savedScrollTop;
      selectBlock(g.cellDrop.blockId);return;
    }
    if(commit&&finalPlacement){
      const contentEl=document.getElementById('content');
      const savedContentMinH=contentEl?contentEl.style.minHeight:'';
      if(contentEl&&scroller&&savedScrollTop>0){
        contentEl.style.minHeight=Math.max(contentEl.offsetHeight,savedScrollTop+scroller.clientHeight)+'px';
      }
      delete g.container.dataset.lsLayoutSig;
      const moved=applyMultiBlockPlacement(currentNode(),g.dragIds,finalPlacement);
      const doc=getDocContainer()||g.container;
      if(moved){
        // Rendering may replace the original document DOM; lay out and restore
        // scroll position synchronously before measuring the landed card rect.
        window.__lsStudio?.layoutDocumentRows?.(doc);
        if(scroller&&savedScrollTop!==null)scroller.scrollTop=savedScrollTop;
        if(contentEl)contentEl.style.minHeight=savedContentMinH;
        if(scroller&&savedScrollTop!==null)scroller.scrollTop=savedScrollTop;
        const exact=explicitGroupList().find(group=>group.ids.length===g.dragIds.length&&group.ids.every(id=>g.dragIdSet.has(id)));
        const group=exact&&doc.querySelector('[data-ls-recursive-group="'+CSS.escape(exact.id)+'"]');
        const landed=group?[group]:g.dragIds.map(id=>getBlockEl(id,doc)?.closest('.ls-doc-cell')).filter(Boolean);
        const landedRect=landed[0]?.getBoundingClientRect();
        settlePickupCard(g,landedRect&&landedRect.width&&landedRect.height?landedRect:slotRect,landed);return;
      }
      if(contentEl)contentEl.style.minHeight=savedContentMinH;
      if(scroller&&savedScrollTop!==null)scroller.scrollTop=savedScrollTop;
    }
    delete g.container.dataset.lsLayoutSig;
    window.__lsStudio?.layoutDocumentRows?.(g.container);syncHierarchyDOM();
    if(scroller&&savedScrollTop!==null)scroller.scrollTop=savedScrollTop;
    if(before&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      for(const el of g.container.querySelectorAll('.ls-doc-cell[data-ls-cell-block],[data-ls-recursive-group]')){
        if(g.regionSources?.some(source=>source===el||source.contains(el)))continue;
        if(el.dataset.lsRecursiveGroup&&!el.querySelector(':scope > .ls-container-face'))continue;
        const key=el.dataset.lsRecursiveGroup?'g:'+el.dataset.lsRecursiveGroup:'b:'+el.dataset.lsCellBlock;
        animatePreviewMotion(el,computePreviewFlipMotion(before.get(key),boxMetrics(el)));
      }
    }
    settlePickupCard(g,g.origRect,g.regionSources||[]);
  }

  // ---------------------------------------------------------------------------
  // 7. Mind-Map Node Direct Manipulation (Level 2 — Independent of Parent Block)
  // ---------------------------------------------------------------------------

  // Match the visible node affordance at every selection level. A node owns
  // its drag immediately; only an already focused editor owns text selection.
  function mapPointerIntent({ node, editingText, connecting, modified, control }) {
    if (control || connecting || modified) return 'native';
    if (!node) return 'block';
    return editingText ? 'text' : 'node';
  }

  function startMapNodeDrag(e, blockId, nodeId, nodeEl, isBoard = false) {
    const b = getBlockObj(blockId);
    const nodeObj = b?.nodes?.find((n) => n.id === nodeId);
    if (!b || !nodeObj) return;

    state.gesture = {
      type: 'map-node-drag',
      pointerId: e.pointerId,
      isBoard,
      zoom: getContainerZoom(nodeEl),
      blockId,
      nodeId,
      b,
      nodeObj,
      nodeEl,
      startX: e.clientX,
      startY: e.clientY,
      origX: Number(nodeObj.x) || 0,
      origY: Number(nodeObj.y) || 0,
      started: false,
    };
  }

  function updateMapNodeDrag(g, e) {
    if (!g.started) {
      if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < 4) return;
      g.started = true;
      blurActiveEditor();
      if (!g.isBoard) enterBlock(g.blockId, {kind:'map-node',blockId:g.blockId,nodeId:g.nodeId});
      g.nodeEl.classList.add('ls-map-node-dragging');
      setGlobalCursor('ls-cursor-grabbing');
    }
    const nx = Math.max(0, Math.round(g.origX + (e.clientX - g.startX) / g.zoom));
    const ny = Math.max(0, Math.round(g.origY + (e.clientY - g.startY) / g.zoom));
    g.nodeObj.x = nx;
    g.nodeObj.y = ny;
    g.nodeEl.style.left = `${nx}px`;
    g.nodeEl.style.top = `${ny}px`;

    const svg = g.nodeEl.closest('.map-world')?.querySelector('svg.map-lines');
    if (svg && Array.isArray(g.b.edges)) {
      svg.innerHTML = g.b.edges
        .map(([a, c]) => {
          const x = g.b.nodes.find((n) => n.id === a);
          const y = g.b.nodes.find((n) => n.id === c);
          return x && y
            ? `<line x1="${x.x + 77}" y1="${x.y + 32}" x2="${y.x + 77}" y2="${y.y + 32}" stroke="#9a9a9a" stroke-width="2"/>`
            : '';
        })
        .join('');
    }
  }

  function finishMapNodeDrag(g, commit = true) {
    setGlobalCursor(null);
    g.nodeEl.classList.remove('ls-map-node-dragging');
    if (!commit) {
      if (g.started) {
        g.nodeObj.x = g.origX;
        g.nodeObj.y = g.origY;
        // Repaint original geometry and connector lines without a data write.
        if (typeof renderStudy === 'function') renderStudy();
      }
      syncHierarchyDOM();
      return;
    }
    if (g.isBoard) {
      if (g.started && typeof schedule === 'function') schedule();
      if (typeof window.c16Update === 'function') window.c16Update();
      return;
    }
    if (!g.started) {
      // Click selects the node, double-click edits (the existing dblclick route).
      blurActiveEditor();
      enterBlock(g.blockId, { kind: 'map-node', blockId: g.blockId, nodeId: g.nodeId });
      return;
    }
    if (typeof schedule === 'function') schedule();
    syncHierarchyDOM();
  }

  // ---------------------------------------------------------------------------
  // 8. Text Hit-Testing Helper (Preserves Single-Click Editing on Simple Blocks)
  // ---------------------------------------------------------------------------

  function isClickOnRenderedText(editableEl, clientX, clientY) {
    if (!editableEl) return false;
    const box = editableEl.getBoundingClientRect();
    const rawText = (editableEl.textContent || '').trim();
    if (!rawText) {
      // Any empty text area is immediately editable on click.
      return true;
    }
    try {
      const walker = document.createTreeWalker(editableEl, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (!node.nodeValue || !node.nodeValue.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) {
          if (r.width <= 0 && r.height <= 0) continue;
          if (
            clientX >= r.left - 8 &&
            clientX <= r.right + 22 &&
            clientY >= r.top - 10 &&
            clientY <= r.bottom + 10
          ) {
            return true;
          }
        }
      }
    } catch {}
    return false;
  }

  // ---------------------------------------------------------------------------
  // 9. Unified Event Wiring (Strict Gesture Ownership)
  // ---------------------------------------------------------------------------

  // Fast approach: grab. Brief dwell over actual letters: native text selection.
  // A stationary click ALWAYS starts editing, independent of the dwell state.
  const TEXT_EDIT_DWELL_MS=420;
  const TEXT_EDIT_SETTLE_RADIUS=4;
  function sameSettledPoint(p,x,y,radius=4){return Boolean(p)&&Math.hypot(x-p.anchorX,y-p.anchorY)<=radius;}
  let textHover=null,textHoverTimer=null;
  function clearTextHover(){
    if(textHoverTimer!==null)clearTimeout(textHoverTimer);
    textHoverTimer=null;
    if(textHover?.el){textHover.el.style.cursor='';textHover.el.classList.remove('ls-text-hover-armed');}
    textHover=null;
  }
  function textPointerIntent({grip,focused,overText,armed}){
    if(grip)return 'pickup';
    if(focused || (overText&&armed))return 'native';
    return 'pickup';
  }
  function updateTextHover(e){
    const ed=e.target?.closest?.('#studyBlocks.document-drop .study-block > [data-study-edit][contenteditable="true"]');
    const block=ed?.closest('.study-block');
    const blockId=block?.dataset.studyBlock;
    const lockedByContainer=Boolean(blockId&&!block.classList.contains('ls-empty-text-placeholder')&&resolveContainerPickupTarget(explicitGroupList(),blockId,{activeScopeId:effectiveContainerScope(),explicitSelectionId:state.explicitSelectionId}));
    if(state.gesture||e.buttons||!ed||!['text','heading'].includes(block?.dataset.lsKind)||document.activeElement===ed||block.classList.contains('ls-block-selected')||lockedByContainer||!isClickOnRenderedText(ed,e.clientX,e.clientY)){
      clearTextHover();return;
    }
    if(textHover?.el===ed&&sameSettledPoint(textHover,e.clientX,e.clientY,TEXT_EDIT_SETTLE_RADIUS)){textHover.x=e.clientX;textHover.y=e.clientY;return;}
    // Anchor is fixed for the whole dwell; continuous small movements cannot
    // accumulate into an editing hover. Moving away immediately disarms it.
    clearTextHover();
    textHover={el:ed,x:e.clientX,y:e.clientY,anchorX:e.clientX,anchorY:e.clientY,armed:false};ed.style.cursor='grab';
    textHoverTimer=setTimeout(()=>{
      textHoverTimer=null;const p=textHover;
      if(!p||!p.el.isConnected||state.gesture||!p.el.contains(document.elementFromPoint(p.x,p.y))||!isClickOnRenderedText(p.el,p.x,p.y)){clearTextHover();return;}
      p.armed=true;p.el.style.cursor='text';p.el.classList.add('ls-text-hover-armed');
    },TEXT_EDIT_DWELL_MS);
  }
  // One transient overlay, not a wrapper around the live editable/media DOM.
  let groupOverlay=null, groupOverlaySignature='', groupPointer=null;
  function explicitGroupList(){return window.__lsStudio?.explicitGroups?.(currentNode())||[];}
  function sameGroupSelection(ids){return state.level===1&&ids.length===state.selectedBlocks.size&&ids.every(id=>state.selectedBlocks.has(id));}
  function selectedExplicitGroup(groups=explicitGroupList()){
    return groups.find(g=>g.id===state.explicitSelectionId&&sameGroupSelection(g.ids))||groups.find(g=>g.ids.length>1&&sameGroupSelection(g.ids));
  }
  function containerParentFor(id){
    if(!id||getBlockObj(id)?.lsContainerAnchor)return null;
    const node=currentNode(),api=window.__lsStudio,groups=explicitGroupList();
    if(!node||!api||api.writingContainerForBlock(node,id,getBlockObj,groups))return null;
    return groups.filter(g=>g.region&&g.ids.includes(id)).sort((a,b)=>a.ids.length-b.ids.length)[0]||null;
  }
  function containerChildrenGeometry(container,group){
    const node=currentNode(),api=window.__lsStudio;
    if(!group||!container||!node||!api)return [];
    return api.groupChildren(group,explicitGroupList(),node.blocks).filter(c=>c.id!==group.anchorId).map(c=>{
      const el=c.group?container.querySelector('[data-ls-recursive-group="'+CSS.escape(c.id)+'"]'):getBlockEl(c.id,container)?.closest('.ls-doc-cell');
      return el?{id:c.id,ids:c.ids,el,...boxMetrics(el)}:null;
    }).filter(c=>c&&c.width&&c.height);
  }
  function containerRangeIds(children,x1,y1,x2,y2){
    const l=Math.min(x1,x2),r=Math.max(x1,x2),t=Math.min(y1,y2),b=Math.max(y1,y2);
    return children.filter(c=>c.left<=r&&c.right>=l&&c.top<=b&&c.bottom>=t).flatMap(c=>c.ids);
  }
  let containerHover=null, containerHoverGroup=null, containerHoverKind=null, containerHoverTimer=null, containerTextHoverEl=null;
  let hoverDrillScope=null, hoverDrillTimer=null, hoverDrillCandidate=null, lastHoverEvent=null;
  const CONTAINER_HOVER_DWELL_MS=30;
  const CONTAINER_DRILL_DWELL_MS=280;
  function effectiveContainerScope(){return state.containerScope||hoverDrillScope||null;}
  function cancelHoverDrillTimer(){
    if(hoverDrillTimer!==null){clearTimeout(hoverDrillTimer);hoverDrillTimer=null;}
    hoverDrillCandidate=null;
  }
  function resetHoverDrill(container=getDocContainer()){
    cancelHoverDrillTimer();
    if(!hoverDrillScope)return;
    hoverDrillScope=null;
    if(container){syncContainerChildSelection(container);syncExplicitGroupOverlay(container);}
  }
  function syncContainerChildSelection(container){
    const groups=explicitGroupList(),activeScope=effectiveContainerScope(),g=groups.find(g=>g.id===activeScope);
    const exact=selectedExplicitGroup(groups);
    const selected=new Set(g&&state.level===1?containerChildrenGeometry(container,g).filter(c=>c.ids.every(id=>state.selectedBlocks.has(id))).map(c=>c.el):[]);
    for(const el of container.querySelectorAll('.ls-container-child-selected'))if(!selected.has(el))el.classList.remove('ls-container-child-selected');
    selected.forEach(el=>{if(!el.classList.contains('ls-container-child-selected'))el.classList.add('ls-container-child-selected');});
    for(const el of container.querySelectorAll('.ls-container-entered'))if(el.dataset.lsRecursiveGroup!==g?.id)el.classList.remove('ls-container-entered');
    if(g){const el=container.querySelector('[data-ls-recursive-group="'+CSS.escape(g.id)+'"]');if(el&&!el.classList.contains('ls-container-entered'))el.classList.add('ls-container-entered');}
    for(const el of container.querySelectorAll('.ls-container-selected'))if(el.dataset.lsRecursiveGroup!==exact?.id)el.classList.remove('ls-container-selected');
    if(exact){const el=container.querySelector('[data-ls-recursive-group="'+CSS.escape(exact.id)+'"]');if(el&&!el.classList.contains('ls-container-selected'))el.classList.add('ls-container-selected');}
  }
  function clearContainerHoverVisuals(){
    containerHover?.classList.remove('ls-container-child-hover','ls-block-hover');containerHover=null;
    containerHoverGroup?.classList.remove('ls-container-hover','ls-container-frame-hover');containerHoverGroup=null;
    containerHoverKind=null;
    containerTextHoverEl?.classList.remove('ls-text-under-pointer');containerTextHoverEl=null;
  }
  function clearContainerChildHover(){
    if(containerHoverTimer!==null){clearTimeout(containerHoverTimer);containerHoverTimer=null;}
    clearContainerHoverVisuals();
  }
  // Hover-to-drill-through: approaching a container starts in whole-container mode;
  // resting briefly inside over a child drills in automatically (zero double-click),
  // and moving the pointer back outside resets the container to a solid whole unit.
  function resolveHoverDrillTarget({frameGroupId=null,bgGroupId=null,blockId=null,groups=[],activeScopeId=null,hoverScopeId=null,explicitSelectionId=null}){
    const pointerInGroup=g=>Boolean(g&&(frameGroupId===g.id||bgGroupId===g.id||(blockId&&g.ids.includes(blockId))));
    let nextHoverScope=null;
    if(hoverScopeId){
      const current=groups.find(g=>g.id===hoverScopeId);
      if(current&&pointerInGroup(current)){
        nextHoverScope=hoverScopeId;
      }else if(current){
        // If stepping out of a nested container onto its parent container, retain the parent scope;
        // leaving the outermost container resets cleanly to null.
        const enclosing=groups
          .filter(g=>g.region&&g.id!==hoverScopeId&&current.ids.every(id=>g.ids.includes(id))&&pointerInGroup(g))
          .sort((a,b)=>a.ids.length-b.ids.length)[0];
        nextHoverScope=enclosing?.id||null;
      }
    }
    if(frameGroupId||bgGroupId||!blockId||explicitSelectionId)return {nextHoverScope,drillToGroupId:null};
    const pickup=resolveContainerPickupTarget(groups,blockId,{activeScopeId:activeScopeId||nextHoverScope,explicitSelectionId});
    return {nextHoverScope,drillToGroupId:pickup?.id||null};
  }
  function resolveContainerHoverState({frameGroupId=null,bgGroupId=null,blockId=null,groups=[],activeScopeId=null,explicitSelectionId=null}){
    if(frameGroupId||bgGroupId)return {kind:'frame',groupId:frameGroupId||bgGroupId,childId:null};
    if(!blockId)return null;
    if(groups?.length){
      const pickup=resolveContainerPickupTarget(groups,blockId,{activeScopeId,explicitSelectionId});
      if(pickup)return {kind:'container',groupId:pickup.id,childId:null};
      if(activeScopeId){
        const scope=groups.find(g=>g.id===activeScopeId&&g.ids.includes(blockId));
        if(scope)return {kind:'child',groupId:scope.id,childId:blockId};
      }
    }
    return {kind:'block',groupId:null,childId:blockId};
  }
  function applyContainerHoverProbe(container,next,e){
    const textTarget=(()=>{
      if((next?.kind!=='child'&&next?.kind!=='block')||!e)return null;
      const blockEl=getBlockEl(next.childId,container);
      if(!blockEl||blockEl.classList.contains('ls-block-selected')||blockEl.classList.contains('ls-empty-text-placeholder'))return null;
      const ed=blockEl.querySelector(':scope > [data-study-edit][contenteditable="true"]');
      if(!ed||!['text','heading'].includes(blockEl.dataset.lsKind)||document.activeElement===ed||!isClickOnRenderedText(ed,e.clientX,e.clientY))return null;
      return ed;
    })();
    if(textTarget!==containerTextHoverEl){
      containerTextHoverEl?.classList.remove('ls-text-under-pointer');
      containerTextHoverEl=textTarget;
      textTarget?.classList.add('ls-text-under-pointer');
    }
    if(!next||!container){clearContainerChildHover();return;}
    let groupEl=null,childEl=null;
    if(next.kind==='frame'||next.kind==='container'){
      groupEl=container.querySelector('[data-ls-recursive-group="'+CSS.escape(next.groupId)+'"]');
      if(groupEl?.dataset.lsRegionEmpty==='true')groupEl=null;
    }else if(next.kind==='child'){
      const scopeGroup=explicitGroupList().find(g=>g.id===next.groupId);
      const blockEl=getBlockEl(next.childId,container);
      const editingThis=Boolean(blockEl&&document.activeElement&&blockEl.contains(document.activeElement)&&document.activeElement.isContentEditable);
      if(scopeGroup&&!editingThis)childEl=containerChildrenGeometry(container,scopeGroup).find(c=>c.ids.includes(next.childId))?.el||null;
    }else if(next.kind==='block'){
      const blockEl=getBlockEl(next.childId,container);
      const editingThis=Boolean(blockEl&&document.activeElement&&blockEl.contains(document.activeElement)&&document.activeElement.isContentEditable);
      const eligible=Boolean(blockEl&&['text','heading','excerpt'].includes(blockEl.dataset.lsKind)&&!editingThis&&!blockEl.classList.contains('ls-block-selected')&&!blockEl.classList.contains('ls-blank-draft')&&!blockEl.classList.contains('ls-empty-text-placeholder')&&!blockEl.classList.contains('ls-image-placeholder')&&!blockEl.classList.contains('ls-video-placeholder'));
      if(eligible)childEl=blockEl;
    }
    if(groupEl===containerHoverGroup&&childEl===containerHover&&next.kind===containerHoverKind)return;
    if(containerHoverTimer!==null){clearTimeout(containerHoverTimer);containerHoverTimer=null;}
    // Clear stale target immediately; dwell-gate new tint (30ms) just like table cells so fast sweeps stay calm.
    if(containerHover&&(containerHover!==childEl||containerHoverKind!==next.kind)){
      containerHover.classList.remove('ls-container-child-hover','ls-block-hover');containerHover=null;
    }
    if(containerHoverGroup&&(containerHoverGroup!==groupEl||containerHoverKind!==next.kind)){
      containerHoverGroup.classList.remove('ls-container-hover','ls-container-frame-hover');containerHoverGroup=null;containerHoverKind=null;
    }
    if(!groupEl&&!childEl)return;
    const kind=next.kind;
    containerHoverTimer=setTimeout(()=>{
      containerHoverTimer=null;
      if(state.gesture||isReadingMode()||document.body.classList.contains('ls-resizing-col'))return;
      if(groupEl&&groupEl.isConnected){
        containerHoverGroup=groupEl;containerHoverKind=kind;
        groupEl.classList.add(kind==='frame'?'ls-container-frame-hover':'ls-container-hover');
      }else if(childEl&&childEl.isConnected){
        containerHover=childEl;containerHoverKind=kind;
        childEl.classList.add(kind==='block'?'ls-block-hover':'ls-container-child-hover');
      }
    },CONTAINER_HOVER_DWELL_MS);
  }
  function updateContainerChildHover(e){
    if(state.gesture||e.buttons||isReadingMode()||document.body.classList.contains('ls-resizing-col')){
      cancelHoverDrillTimer();clearContainerChildHover();return;
    }
    const container=getDocContainer();
    if(!container||!e.target?.closest?.('#studyBlocks.document-drop')){
      resetHoverDrill(container);clearContainerChildHover();return;
    }
    const cornerGroup=e.target.closest?.('.ls-document-corner')?.dataset.explicitResize||null;
    const frameHit=!cornerGroup?visibleContainerFrameHit(container,e.clientX,e.clientY,e.target):null;
    const bgContainerEl=!frameHit&&!cornerGroup&&!e.target.closest?.('.study-block,.ls-document-corner,.ls-explicit-action,.ls-container-face,button,a,input,select,textarea')
      ? e.target.closest?.('.ls-recursive-group[data-ls-container="true"]:not([data-ls-region-empty="true"])') : null;
    const blockId=!frameHit&&!bgContainerEl?e.target.closest?.('.study-block[data-study-block]')?.dataset.studyBlock||null:null;
    const groups=explicitGroupList();
    const drill=resolveHoverDrillTarget({
      frameGroupId:frameHit?.id||null,
      bgGroupId:bgContainerEl?.dataset.lsRecursiveGroup||null,
      blockId,
      groups,
      activeScopeId:state.containerScope,
      hoverScopeId:hoverDrillScope,
      explicitSelectionId:state.explicitSelectionId
    });
    if(drill.nextHoverScope!==hoverDrillScope){
      hoverDrillScope=drill.nextHoverScope;
      syncContainerChildSelection(container);
      syncExplicitGroupOverlay(container);
    }
    if(drill.drillToGroupId){
      lastHoverEvent={target:e.target,clientX:e.clientX,clientY:e.clientY,buttons:0};
      if(hoverDrillCandidate!==drill.drillToGroupId){
        cancelHoverDrillTimer();
        hoverDrillCandidate=drill.drillToGroupId;
        hoverDrillTimer=setTimeout(()=>{
          hoverDrillTimer=null;
          const targetGroupId=hoverDrillCandidate;
          hoverDrillCandidate=null;
          const curDoc=getDocContainer();
          if(!targetGroupId||!curDoc||state.gesture||isReadingMode()||document.body.classList.contains('ls-resizing-col')||state.explicitSelectionId)return;
          const ev=lastHoverEvent;
          if(!ev)return;
          const liveTarget=document.elementFromPoint(ev.clientX,ev.clientY)||ev.target;
          const liveGroup=liveTarget?.closest?.('[data-ls-recursive-group="'+CSS.escape(targetGroupId)+'"]');
          if(!liveGroup||!curDoc.contains(liveGroup))return;
          hoverDrillScope=targetGroupId;
          syncContainerChildSelection(curDoc);
          syncExplicitGroupOverlay(curDoc);
          updateContainerChildHover({target:liveTarget,clientX:ev.clientX,clientY:ev.clientY,buttons:0});
          updateTextHover({target:liveTarget,clientX:ev.clientX,clientY:ev.clientY,buttons:0});
        },CONTAINER_DRILL_DWELL_MS);
      }
    }else{
      cancelHoverDrillTimer();
    }
    const next=resolveContainerHoverState({
      frameGroupId:frameHit?.id||null,
      bgGroupId:bgContainerEl?.dataset.lsRecursiveGroup||null,
      blockId,
      groups,
      activeScopeId:effectiveContainerScope(),
      explicitSelectionId:state.explicitSelectionId
    });
    applyContainerHoverProbe(container,next,e);
  }
  function selectContainerChildren(group,ids){
    state.explicitSelectionId=null;state.containerScope=group.id;state.studyId=currentStudyId();state.level=1;
    state.enteredBlockId=null;state.internalSel=null;state.editingCell=null;
    state.selectedBlocks=new Set(ids);if(!ids.length){state.level=0;state.containerScope=null;}if(ids[0])rememberDocBlock(ids[0]);blurActiveEditor();syncHierarchyDOM();
  }
  function startContainerChildSelect(e,container,group,id){
    const children=containerChildrenGeometry(container,group),child=children.find(c=>c.ids.includes(id));if(!child)return false;
    e.preventDefault();e.stopImmediatePropagation();clearContainerChildHover();
    const prev=state.containerScope===group.id?[...state.selectedBlocks]:[];
    let ids=child.ids;
    if(e.metaKey||e.ctrlKey)ids=child.ids.every(id=>prev.includes(id))?prev.filter(id=>!child.ids.includes(id)):[...new Set([...prev,...child.ids])];
    else if(e.shiftKey&&prev.length){
      const anchor=children.find(c=>c.ids.includes(prev[0]));
      if(anchor)ids=containerRangeIds(children,(anchor.left+anchor.right)/2,(anchor.top+anchor.bottom)/2,e.clientX,e.clientY);
    }
    selectContainerChildren(group,ids);
    state.gesture={type:'container-child-select',pointerId:e.pointerId,container,group,children,x:e.clientX,y:e.clientY,initial:ids,previous:prev};
    setGlobalCursor('ls-cursor-cell-select');
    try{container.setPointerCapture(e.pointerId)}catch{}
    return true;
  }
  function updateContainerChildSelect(g,e){
    if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<4)return;
    const ids=containerRangeIds(g.children,g.x,g.y,e.clientX,e.clientY);
    selectContainerChildren(g.group,ids.length?ids:g.initial);
  }
  function finishContainerChildSelect(g,commit=true){
    try{if(g.container.hasPointerCapture(g.pointerId))g.container.releasePointerCapture(g.pointerId)}catch{}
    setGlobalCursor(null);
    if(!commit)selectContainerChildren(g.group,g.previous);
  }
  function groupBounds(container,ids){
    const g=explicitGroupList().find(g=>g.ids.length===ids.length&&g.ids.every(id=>ids.includes(id)));
    const wrapper=g&&container.querySelector('[data-ls-recursive-group="'+CSS.escape(g.id)+'"]');
    if(wrapper){const r=wrapper.getBoundingClientRect();if(r.width&&r.height)return r;}
    const rs=ids.map(id=>getBlockEl(id,container)?.getBoundingClientRect()).filter(r=>r&&r.width&&r.height);
    if(rs.length!==ids.length)return null;
    return {left:Math.min(...rs.map(r=>r.left)),top:Math.min(...rs.map(r=>r.top)),right:Math.max(...rs.map(r=>r.right)),bottom:Math.max(...rs.map(r=>r.bottom))};
  }
  function groupToolbarAction(action,id){
    const node=currentNode(),api=window.__lsStudio;if(!node||!api)return;
    if(action==='group'){
      const group=api.addExplicitGroup(node,[...state.selectedBlocks],()=> 'group_'+uid());
      if(!group){if(typeof toast==='function')toast('Select whole groups or blocks that do not cross group boundaries');return;}
      state.explicitSelectionId=group.id;
    }else {
      const g=api.explicitGroups(node).find(g=>g.id===id);
      if(!g||!api.removeExplicitGroup(node,id))return;
      state.explicitSelectionId=null;
      if(g.anchorId){removeDocBlocks([g.anchorId]);return;}
    }
    structureRefresh(node);
  }
  // Direct document toolbar, no structure inspector or persistent tree.
  const containerIcon='<svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"><rect x="2" y="2" width="12" height="12" rx="2" stroke-dasharray="2.5 1.5"/><path d="M8 5v6M5 8h6"/></svg>';
  const imageToolIcon='<svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="12" height="12" rx="2"/><circle cx="6" cy="6" r="1.2"/><path d="m2 12 4-4 3 3 2-3 3 4"/></svg>';
  function structureRefresh(node){
    if(typeof schedule==='function')schedule();
    const container=getDocContainer();
    if(container){delete container.dataset.lsLayoutSig;window.__lsStudio?.layoutDocumentRows(container);}
    groupOverlaySignature='';syncHierarchyDOM();
  }
  const videoToolIcon='<svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="10" rx="2"/><path d="m6.5 5.5 4 2.5-4 2.5z"/></svg>';
  function ensureContainerTools(container){
    const toolbar=document.querySelector('#content > .study-toolbar .l10-tools')||document.querySelector('#content .study-toolbar');
    if(!toolbar||!container||isReadingMode())return;
    toolbar.querySelector('.ls-structure-button')?.remove();
    for(const [kind,label,icon] of [['container','Container',containerIcon],['image','Image',imageToolIcon],['video','Video',videoToolIcon]]){
      if(toolbar.querySelector('[data-study-action="'+kind+'"]'))continue;
      const b=document.createElement('button');b.type='button';b.className='ls-direct-container-tool';b.dataset.studyAction=kind;
      b.title=kind==='container'?'Insert or drag a container':kind==='video'?'Insert or drag a YouTube video':'Insert or drag an image placeholder';
      b.setAttribute('aria-label',label);b.innerHTML=icon+'<span>'+label+'</span>';
      toolbar.append(b);
    }
  }
  function initGroupShortcuts(){
    window.addEventListener('keydown',e=>{
      if(!getDocContainer()||isReadingMode())return;
      if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==='g'&&!document.activeElement?.isContentEditable&&state.level===1){
        e.preventDefault();e.stopImmediatePropagation();
        groupToolbarAction(e.shiftKey?'ungroup':'group',selectedExplicitGroup()?.id);
      }
    },true);
  }
  let explicitResize=null;
  function cornerDimensions(w,h,dx,dy,baseWidth,zoom=1){
    return {width:Math.max(24,Math.min(100,(w+dx)/Math.max(1,baseWidth)*100)),height:Math.max(30,Math.min(2400,(h+dy)/Math.max(.01,zoom)))};
  }
  function startExplicitResize(e,handle){
    const api=window.__lsStudio,node=currentNode(),container=getDocContainer();
    if(!api||!container||!node||state.gesture||explicitResize)return;
    const g=explicitGroupList().find(x=>x.id===handle.dataset.explicitResize);
    const b=g?null:getBlockObj(handle.dataset.blockResize);
    if(!g&&!b)return;
    e.preventDefault();e.stopImmediatePropagation();clearOuterResizeProbe();
    const original=JSON.parse(JSON.stringify(node.lsBlockGroups||[]));
    let wrapper=g?container.querySelector('[data-ls-recursive-group="'+CSS.escape(g.id)+'"]'):getBlockEl(b.id,container)?.closest('.ls-doc-cell');
    if(g&&!wrapper){
      api.updateGroupProperties(node,g.id,{width:g.width||100});delete container.dataset.lsLayoutSig;api.layoutDocumentRows(container);
      wrapper=container.querySelector('[data-ls-recursive-group="'+CSS.escape(g.id)+'"]');
    }
    if(!wrapper)return;
    const block=b&&getBlockEl(b.id,container),ed=block?.querySelector(':scope > [data-study-edit]'),rect=wrapper.getBoundingClientRect(),zoom=getContainerZoom(wrapper)||1;
    const columnLocal=Boolean(b&&wrapper.closest('.ls-doc-row.is-multi')&&!wrapper.classList.contains('ls-recursive-cell'));
    const width=g?.width||(columnLocal?b?.lsInnerWidth:b?.lsWidth)||100;
    const originalBlock=b&&{lsWidth:b.lsWidth,lsInnerWidth:b.lsInnerWidth,lsTextHeight:b.lsTextHeight,lsBlockMinHeight:b.lsBlockMinHeight};
    explicitResize={pointerId:e.pointerId,node,container,wrapper,original,id:g?.id,b,block,ed,originalBlock,
      x:e.clientX,y:e.clientY,w:rect.width,h:rect.height,baseWidth:rect.width/width*100,zoom,overflow:g?.overflow,columnLocal,
      startEditorHeight:ed?.getBoundingClientRect().height||0};
    if(g)selectTextGroup(g.ids,g.id);else selectBlock(b.id);
    setGlobalCursor('ls-cursor-nwse-resize');document.body.classList.add('ls-resizing-col');
    try{container.setPointerCapture(e.pointerId);}catch{}
  }
  function finishExplicitResize(commit){
    const g=explicitResize;if(!g)return;explicitResize=null;
    document.body.classList.remove('ls-resizing-col');setGlobalCursor(null);hideResizeReadout();
    try{if(g.container.hasPointerCapture(g.pointerId))g.container.releasePointerCapture(g.pointerId);}catch{}
    if(!commit){
      g.node.lsBlockGroups=g.original;
      if(g.b)for(const [key,value] of Object.entries(g.originalBlock)){if(value===undefined)delete g.b[key];else g.b[key]=value;}
    }
    if(commit&&g.b?.lsTextGroup&&!g.columnLocal&&!g.wrapper.classList.contains('ls-recursive-cell')){
      for(const id of g.node.blocks){const b=getBlockObj(id);if(b?.lsTextGroup===g.b.lsTextGroup&&!b.lsRow)b.lsWidth=g.b.lsWidth;}
    }
    if(g.b&&g.ed){
      const h=Number(g.b.lsTextHeight)||0;
      g.ed.style.setProperty('--ls-text-height',h?h+'px':'');
    }
    structureRefresh(g.node);
  }
  function initExplicitResize(){
    window.addEventListener('pointerdown',e=>{const h=e.target.closest?.('.ls-explicit-resize');if(h&&e.button===0)startExplicitResize(e,h);},true);
    window.addEventListener('pointermove',e=>{
      const g=explicitResize;if(!g||g.pointerId!==e.pointerId)return;
      e.preventDefault();e.stopImmediatePropagation();
      const {width,height}=cornerDimensions(g.w,g.h,e.clientX-g.x,e.clientY-g.y,g.baseWidth,g.zoom);
      if(g.id){
        window.__lsStudio?.updateGroupProperties(g.node,g.id,{width,minHeight:height});
        g.wrapper.style.width=width+'%';g.wrapper.style.setProperty('--ls-container-writing-height',height+'px');
        if(g.overflow==='scroll')g.wrapper.style.height=height+'px';else g.wrapper.style.minHeight=height+'px';
      }else{
        if(g.columnLocal)g.b.lsInnerWidth=width;else g.b.lsWidth=width;
        g.wrapper.style.width=width+'%';
        if(g.ed&&(g.b.lsTextBox||g.b.lsTextHeight)){
          g.b.lsTextHeight=Math.max(30,Math.min(2400,(g.startEditorHeight+e.clientY-g.y)/g.zoom));
          g.ed.style.setProperty('--ls-text-height',g.b.lsTextHeight+'px');
        }else{
          g.b.lsBlockMinHeight=height;g.block.style.setProperty('--ls-block-min-height',height+'px');
        }
      }
      const r=g.wrapper.getBoundingClientRect();showResizeReadout(Math.round(width)+'% · '+Math.round(height)+' px',r.right-65,r.top-26);
    },true);
    window.addEventListener('pointerup',e=>{if(explicitResize?.pointerId===e.pointerId){e.preventDefault();e.stopImmediatePropagation();finishExplicitResize(true);}},true);
    window.addEventListener('pointercancel',e=>{if(explicitResize?.pointerId===e.pointerId)finishExplicitResize(false);},true);
    window.addEventListener('keydown',e=>{if(e.key==='Escape'&&explicitResize){e.preventDefault();e.stopImmediatePropagation();finishExplicitResize(false);}},true);
    window.addEventListener('blur',()=>finishExplicitResize(false));
  }
  function appendCorner(rect,groupId,blockId){
    const resize=document.createElement('button');resize.type='button';resize.className='ls-explicit-resize ls-document-corner';
    if(groupId)resize.dataset.explicitResize=groupId;else resize.dataset.blockResize=blockId;
    resize.title='Drag corner to resize';resize.setAttribute('aria-label','Resize '+(groupId?'container':'block'));
    resize.innerHTML='<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v8H4"/></svg>';
    Object.assign(resize.style,{left:Math.round(rect.right-10)+'px',top:Math.round(rect.bottom-10)+'px'});
    groupOverlay.append(resize);
  }
  // Render one boundary per physical edge, strongest selection first.
  // Shared and nearly coincident ancestor/child edges are subtracted rather
  // than displaced into multiple concentric rectangles.
  function documentHighlightEdges(items,tolerance=4){
    const edges=[];
    for(const item of [...items].sort((a,b)=>b.strength-a.strength)){
      const {left,top,right,bottom}=item.rect;
      if(!(right>left&&bottom>top))continue;
      for(const [axis,at,start,end] of [['h',top,left,right],['h',bottom,left,right],['v',left,top,bottom],['v',right,top,bottom]]){
        let spans=[[start,end]];
        for(const e of edges){
          if(e.axis!==axis||Math.abs(e.at-at)>tolerance)continue;
          spans=spans.flatMap(([a,b])=>e.end<=a||e.start>=b?[[a,b]]:[[a,Math.max(a,e.start)],[Math.min(b,e.end),b]].filter(([l,r])=>r-l>tolerance));
          if(!spans.length)break;
        }
        for(const [a,b] of spans)if(b>a)edges.push({axis,at,start:a,end:b,strength:item.strength,id:item.id});
      }
    }
    return edges;
  }
  function documentHighlightItems(groups,leaves,activeIds,exactId,hoverGroupId,hoverLeafId){
    const selected=new Set(activeIds),exact=groups.find(g=>g.id===exactId);
    const active=exact?[{...exact,strength:3}]:selected.size?leaves.filter(b=>selected.has(b.id)).map(b=>({...b,strength:3})):hoverGroupId?groups.filter(g=>g.id===hoverGroupId).map(g=>({...g,strength:2})):leaves.filter(b=>b.id===hoverLeafId).map(b=>({...b,strength:2}));
    const ancestors=groups.filter(g=>!active.some(a=>a.id===g.id)&&active.some(a=>(a.ids||[a.id]).every(id=>g.ids.includes(id))));
    return [...active,...ancestors.map(g=>({...g,strength:1}))];
  }
  // Group-first container pickup: containers move unanimously as solid units
  // until the user steps inside them (via click-to-type, Enter, or selecting a child).
  // Holding Alt/Option deep-grabs the direct child immediately.
  function resolveContainerPickupTarget(groups,blockId,{activeScopeId=null,explicitSelectionId=null,altKey=false}={}){
    if(altKey||!blockId||!groups?.length)return null;
    if(explicitSelectionId){
      const selected=groups.find(g=>g.id===explicitSelectionId&&g.ids.includes(blockId));
      if(selected)return selected;
    }
    const containers=groups.filter(g=>g.region&&g.ids.includes(blockId)).sort((a,b)=>b.ids.length-a.ids.length);
    if(!containers.length)return null;
    if(!activeScopeId)return containers[0];
    const scope=groups.find(g=>g.id===activeScopeId);
    if(!scope||!scope.ids.includes(blockId))return containers[0];
    const nested=containers.filter(g=>g.id!==activeScopeId&&g.ids.length<scope.ids.length);
    return nested[0]||null;
  }
  // Direct container/group selection without floating tabs: hovering or clicking
  // a container's outer perimeter band (or generous top drag edge) targets the container itself.
  function containerFrameHit(groups,x,y,scopedGroupId=null){
    const matches=[];
    const scopedSize=scopedGroupId?(groups.find(g=>g.id===scopedGroupId)?.ids.length||Infinity):Infinity;
    for(const g of groups||[]){
      const r=g.rect;
      if(!r||!(r.right>r.left&&r.bottom>r.top))continue;
      const w=r.right-r.left,h=r.bottom-r.top;
      if(x<r.left-6||x>r.right+6||y<r.top-6||y>r.bottom+6)continue;
      if(x>=r.right-16&&y>=r.bottom-16)continue;
      const band=Math.min(12,Math.max(8,Math.min(w,h)*.14));
      const topBand=Math.min(18,Math.max(12,h*.16));
      const onFrame=x<=r.left+band||x>=r.right-band||y<=r.top+topBand||y>=r.bottom-band;
      if(!onFrame)continue;
      const edgeDist=Math.min(Math.abs(x-r.left),Math.abs(x-r.right),Math.abs(y-r.top),Math.abs(y-r.bottom));
      const exterior=x<r.left+2||x>r.right-2||y<r.top+2||y>r.bottom-2;
      matches.push({g,edgeDist,exterior,area:w*h});
    }
    if(!matches.length)return null;
    matches.sort((a,b)=>{
      if(scopedGroupId){
        const aInScope=a.g.id!==scopedGroupId&&a.g.ids.length<scopedSize;
        const bInScope=b.g.id!==scopedGroupId&&b.g.ids.length<scopedSize;
        if(aInScope!==bInScope&&Math.abs(a.edgeDist-b.edgeDist)<=4)return aInScope?-1:1;
      }
      if(Math.abs(a.edgeDist-b.edgeDist)<=3){
        if(a.exterior!==b.exterior)return a.exterior?-1:1;
        if(a.exterior&&b.exterior)return b.area-a.area;
        return a.area-b.area;
      }
      return a.edgeDist-b.edgeDist||a.area-b.area;
    });
    return matches[0].g;
  }
  function visibleContainerFrameHit(container,x,y,target=null){
    if(!container||isReadingMode()||state.gesture||document.body.classList.contains('ls-resizing-col'))return null;
    if(target?.closest?.('.ls-document-corner,.ls-explicit-action,.ls-col-resizer,.ls-block-edge,.ls-tbl-overlay,.ls-video-trimbar,.ls-video-corner,.ls-container-face,button,a,input,select,textarea'))return null;
    const active=document.activeElement;
    if(active?.isContentEditable&&target&&active.contains(target)){
      const ar=active.getBoundingClientRect();
      if(x>=ar.left+2&&x<=ar.right-2&&y>=ar.top+2&&y<=ar.bottom-2)return null;
    }
    const region=container.getBoundingClientRect();
    const groups=explicitGroupList().map(g=>({...g,rect:groupBounds(container,g.ids)})).filter(g=>g.rect&&g.rect.right>region.left&&g.rect.left<region.right&&g.rect.bottom>Math.max(0,region.top)&&g.rect.top<Math.min(innerHeight,region.bottom));
    if(!groups.length)return null;
    const scoped=effectiveContainerScope()||state.explicitSelectionId||null;
    return containerFrameHit(groups,x,y,scoped);
  }
  function initExplicitGroupOverlay(){
    initGroupShortcuts();
    initExplicitResize();
    const style=document.createElement('style');
    style.textContent=`
      .ls-explicit-overlay{position:fixed;inset:0;z-index:60;pointer-events:none}
      .ls-document-highlight-edge{position:absolute;pointer-events:none;box-sizing:border-box;background:#37373d;opacity:.26}
      .ls-document-highlight-edge[data-strength='2']{opacity:.56}
      .ls-document-highlight-edge[data-strength='3']{opacity:.9}
      .ls-explicit-action{pointer-events:auto;appearance:none;background:#fff;color:#222;border:1px solid #e5e5e7;border-radius:7px;box-shadow:0 2px 7px #0000000d;font:inherit;display:flex;align-items:center;justify-content:center;gap:5px;padding:5px 9px;min-height:28px;font-size:11px;white-space:nowrap;cursor:pointer}
      .ls-explicit-action:hover{background:#24242a;color:#fff;border-color:#24242a}
      .ls-explicit-action:focus-visible{outline:2px solid #555;outline-offset:2px}
      .ls-explicit-toolbar{position:absolute;display:flex;gap:4px;pointer-events:none}
      body.ls-spatial-dragging .ls-explicit-overlay,body.ls-resizing-col .ls-explicit-overlay,body.reading-study .ls-explicit-overlay{display:none}
    `;
    document.head.append(style);
    groupOverlay=document.createElement('div');groupOverlay.className='ls-explicit-overlay';document.body.append(groupOverlay);
    window.addEventListener('pointermove',updateContainerChildHover,true);
    window.addEventListener('blur',()=>{resetHoverDrill();clearContainerChildHover();});
    document.documentElement.addEventListener('mouseleave',()=>{resetHoverDrill();clearContainerChildHover();});
    window.addEventListener('pointermove',e=>{
      const container=getDocContainer();
      const inside=Boolean(e.target.closest?.('#studyBlocks.document-drop,.ls-explicit-overlay'));
      const cornerGroup=e.target.closest?.('.ls-document-corner')?.dataset.explicitResize||null;
      const frameHit=inside&&!cornerGroup?visibleContainerFrameHit(container,e.clientX,e.clientY,e.target):null;
      const bgContainerEl=!frameHit&&!cornerGroup&&inside&&!e.target.closest?.('.study-block,.ls-document-corner,.ls-explicit-action,.ls-container-face,button,a,input,select,textarea')
        ? e.target.closest?.('.ls-recursive-group[data-ls-container="true"]:not([data-ls-region-empty="true"])') : null;
      const bgGroupId=bgContainerEl?.dataset.lsRecursiveGroup||null;
      container?.classList.toggle('ls-frame-grab',Boolean(frameHit||bgGroupId));
      groupPointer={x:e.clientX,y:e.clientY,group:cornerGroup||frameHit?.id||bgGroupId||null,block:e.target.closest?.('.ls-document-corner')?.dataset.blockResize||(!frameHit&&!bgGroupId?e.target.closest?.('.study-block[data-study-block]')?.dataset.studyBlock:null),inside};
      syncExplicitGroupOverlay(container);
    },true);
    window.addEventListener('scroll',()=>syncExplicitGroupOverlay(getDocContainer()),true);
    window.addEventListener('resize',()=>syncExplicitGroupOverlay(getDocContainer()));
    window.addEventListener('blur',()=>{groupPointer=null;getDocContainer()?.classList.remove('ls-frame-grab');syncExplicitGroupOverlay(getDocContainer());});
  }
  function syncHighlightOwners(container,items){
    if(!container)return;
    const owned=new Set(items.map(i=>i.ids?container.querySelector('[data-ls-recursive-group="'+CSS.escape(i.id)+'"]'):getBlockEl(i.id,container)).filter(Boolean));
    for(const el of container.querySelectorAll('.ls-highlight-owned'))if(!owned.has(el))el.classList.remove('ls-highlight-owned');
    for(const el of owned)if(!el.classList.contains('ls-highlight-owned'))el.classList.add('ls-highlight-owned');
  }
  function syncExplicitGroupOverlay(container){
    ensureContainerTools(container);
    if(!groupOverlay)return;
    const clear=()=>{syncHighlightOwners(container||getDocContainer(),[]);if(groupOverlaySignature){groupOverlaySignature='';groupOverlay.replaceChildren();}};
    if(!container||isReadingMode()||state.gesture?.started||document.body.classList.contains('ls-resizing-col')){container?.classList.remove('ls-frame-grab');clear();return;}
    const groups=explicitGroupList(), region=container.getBoundingClientRect();
    const inView=r=>r.right>region.left&&r.left<region.right&&r.bottom>Math.max(0,region.top)&&r.top<Math.min(innerHeight,region.bottom);
    const visible=groups.map(g=>({...g,rect:groupBounds(container,g.ids)})).filter(g=>g.rect&&inView(g.rect));
    const pointer=groupPointer;
    const hit=rect=>pointer?.inside&&pointer.x>=rect.left-4&&pointer.x<=rect.right+5&&pointer.y>=rect.top-4&&pointer.y<=rect.bottom+5;
    const leaves=[...container.querySelectorAll('.study-block[data-study-block]')].map(el=>{
      const id=el.dataset.studyBlock,b=getBlockObj(id),cell=el.closest('.ls-doc-cell');
      const owner=window.__lsStudio?.writingContainerForBlock(currentNode(),id,getBlockObj,groups);
      if(!b||b.lsContainerAnchor||b.lsBlankDraft||!cell||(owner&&effectiveContainerScope()!==owner.id))return null;
      const rect=cell.getBoundingClientRect();if(!rect.width||!rect.height||!inView(rect))return null;
      return {id,rect,video:el.classList.contains('ls-video-block'),editing:el.classList.contains('ls-block-editing')||el.classList.contains('ls-block-entered')};
    }).filter(Boolean);
    const area=r=>(r.right-r.left)*(r.bottom-r.top);
    const hoveredLeaf=leaves.find(b=>pointer?.block===b.id)||leaves.filter(b=>hit(b.rect)).sort((a,b)=>area(a.rect)-area(b.rect))[0];
    const hoveredGroup=visible.find(g=>pointer?.group===g.id)||visible.filter(g=>hit(g.rect)).sort((a,b)=>a.ids.length-b.ids.length)[0];
    const selectedIds=state.level===1?[...state.selectedBlocks]:[];
    const focusedId=state.level===3?document.activeElement?.closest?.('.study-block[data-study-block]')?.dataset.studyBlock:null;
    const writingId=selectedIds.length===1?selectedIds[0]:focusedId;
    const writingOwner=writingId&&window.__lsStudio?.writingContainerForBlock(currentNode(),writingId,getBlockObj,groups);
    const exact=selectedExplicitGroup(groups)||writingOwner||null;
    const editingLeaf=state.level>=2?leaves.find(b=>b.id===state.enteredBlockId||b.editing):null;
    const pickupHoverGroup=!pointer?.group&&hoveredLeaf?resolveContainerPickupTarget(visible,hoveredLeaf.id,{activeScopeId:effectiveContainerScope(),explicitSelectionId:state.explicitSelectionId}):null;
    const hoverGroup=pointer?.group?hoveredGroup:pickupHoverGroup||(!hoveredLeaf?hoveredGroup:null);
    const effectiveHoveredLeaf=pickupHoverGroup?null:hoveredLeaf;
    // Selected object (or current editing scope) wins; hovering unrelated
    // neighbours never draws their whole group hierarchy at the same time.
    const items=documentHighlightItems(visible,leaves,selectedIds.length?selectedIds:editingLeaf?[editingLeaf.id]:[],exact?.id,hoverGroup?.id,effectiveHoveredLeaf?.id);
    if(state.level>=2)for(const i of items)if(i.id===editingLeaf?.id||i.id===writingOwner?.id)i.strength=1;
    syncHighlightOwners(container,items);
    const activeGroup=visible.find(g=>g.id===exact?.id)||(!selectedIds.length&&!editingLeaf?hoverGroup:null);
    const activeLeaf=selectedIds.length===1&&!exact?leaves.find(b=>b.id===selectedIds[0]):!selectedIds.length&&!editingLeaf&&!activeGroup?hoveredLeaf:null;
    const groupCorner=activeGroup;
    const leafCorner=activeLeaf&&!activeLeaf.video?activeLeaf:null;
    const selection=state.level===1&&(state.selectedBlocks.size>1||exact)?(exact?.ids||[...state.selectedBlocks]):[];
    const selectionRect=selection.length?groupBounds(container,selection):null;
    const pos=r=>[r.left,r.top,r.right,r.bottom].map(Math.round).join(',');
    const sig=items.map(i=>i.id+':'+i.strength+':'+pos(i.rect)).join('|')+';'+(selectionRect?selection.join(',')+':'+pos(selectionRect)+':'+(exact?.id||'')+':'+(exact?.flow||'')+':'+(exact?.overflow||''):'');
    const cornerSig=sig+';corner:'+(groupCorner?groupCorner.id+':'+pos(groupCorner.rect):'')+';'+(leafCorner?leafCorner.id+':'+pos(leafCorner.rect):'');
    if(cornerSig===groupOverlaySignature)return;
    groupOverlaySignature=cornerSig;groupOverlay.replaceChildren();
    for(const edge of documentHighlightEdges(items)){
      const h=edge.axis==='h',line=document.createElement('div');line.className='ls-document-highlight-edge';line.dataset.strength=edge.strength;
      const thickness=edge.strength===3?1.5:1;
      const left=h?Math.max(edge.start,region.left):edge.at,top=h?edge.at:Math.max(edge.start,region.top);
      const length=h?Math.min(edge.end,region.right)-left:Math.min(edge.end,region.bottom)-top;
      if(length<=0||left<region.left-1||left>region.right+1||top<region.top-1||top>region.bottom+1)continue;
      Object.assign(line.style,{left:left+'px',top:top+'px',width:(h?length:thickness)+'px',height:(h?thickness:length)+'px'});
      groupOverlay.append(line);
    }
    if(groupCorner)appendCorner(groupCorner.rect,groupCorner.id,null);
    if(leafCorner)appendCorner(leafCorner.rect,null,leafCorner.id);
    if(selectionRect&&selectionRect.top<innerHeight&&selectionRect.bottom>0){
      const bar=document.createElement('div');bar.className='ls-explicit-toolbar';
      Object.assign(bar.style,{left:Math.max(5,Math.min(innerWidth-(exact?220:105),Math.round(selectionRect.right-(exact?215:85))))+'px',top:Math.max(5,Math.round(selectionRect.top-35))+'px'});
      const btn=document.createElement('button');btn.type='button';btn.className='ls-explicit-action';btn.textContent=exact?'Ungroup':'Group';
      btn.title=exact?'Remove only this group; keep its blocks and subgroups':'Group selected blocks without changing their appearance';
      btn.addEventListener('click',()=>groupToolbarAction(exact?'ungroup':'group',exact?.id));bar.append(btn);
      if(exact){
        const action=(title,glyph,patch,active)=>{const b=document.createElement('button');b.type='button';b.className='ls-explicit-action ls-layout-action';b.title=title;b.setAttribute('aria-label',title);b.setAttribute('aria-pressed',String(active));b.innerHTML='<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">'+glyph+'</svg>';b.addEventListener('click',()=>{window.__lsStudio?.updateGroupProperties(currentNode(),exact.id,patch);structureRefresh(currentNode());});bar.append(b);};
        action('Arrange vertically','<rect x="3" y="3" width="10" height="4" rx="1"/><rect x="3" y="9" width="10" height="4" rx="1"/>',{flow:'vertical'},exact.flow==='vertical');
        action('Arrange horizontally','<rect x="3" y="3" width="4" height="10" rx="1"/><rect x="9" y="3" width="4" height="10" rx="1"/>',{flow:'horizontal'},exact.flow==='horizontal');
        action('Free arrangement','<rect x="2" y="2" width="6" height="6" rx="1"/><rect x="8" y="8" width="6" height="6" rx="1"/>',{flow:'free'},exact.flow==='free');
        action(exact.overflow==='scroll'?'Expand with content':'Scroll inside container','<path d="M5 3v10m-2-2 2 2 2-2M11 13V3m-2 2 2-2 2 2"/>',{overflow:exact.overflow==='scroll'?'grow':'scroll'},exact.overflow==='scroll');
      }
      groupOverlay.append(bar);
    }
  }
  function startExplicitGroupPickup(e,targetOrGroup,containerArg=null,options={}){
    const isFace=Boolean(targetOrGroup?.classList?.contains?.('ls-container-face'));
    const g=targetOrGroup?.ids?targetOrGroup:explicitGroupList().find(x=>x.id===targetOrGroup?.dataset?.explicitGroup);
    const container=containerArg||getDocContainer();
    const blockId=g?.ids.find(id=>!getBlockObj(id)?.lsContainerAnchor)||g?.ids[0],blockEl=getBlockEl(blockId,container);
    if(!g||!container||!blockEl)return;
    e.preventDefault();e.stopImmediatePropagation();clearTextHover();clearContainerChildHover();
    const wasSelected=selectedExplicitGroup()?.id===g.id;
    const wasEntered=state.containerScope===g.id;
    state.gesture={type:'block-drag',pointerId:e.pointerId,container,blockEl,blockId,dragIds:g.ids,dragIdSet:new Set(g.ids),startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,started:false,threshold:6,onClickAction:()=>{
      if(isFace){focusBlankWritingTarget({mode:'region-blank',targetId:g.anchorId||g.ids.at(-1),groupId:g.id},container);return;}
      if(e.metaKey||e.ctrlKey){
        const prev=state.level===1?[...state.selectedBlocks]:[];
        const allIn=g.ids.every(id=>prev.includes(id));
        const next=allIn?prev.filter(id=>!g.ids.includes(id)):[...new Set([...prev,...g.ids])];
        if(!next.length)resetSelection();
        else{state.explicitSelectionId=null;state.containerScope=null;state.studyId=currentStudyId();state.level=1;state.enteredBlockId=null;state.internalSel=null;state.editingCell=null;state.selectedBlocks=new Set(next);blurActiveEditor();syncHierarchyDOM();}
        return;
      }
      if(options.fromBackground&&(wasSelected||wasEntered)&&options.placement){
        focusBlankWritingTarget(options.placement,container);return;
      }
      if(options.fromChild&&wasSelected){
        const childGroup=explicitGroupList().filter(c=>c.id!==g.id&&c.ids.length<g.ids.length&&c.ids.includes(options.fromChild)).sort((a,b)=>b.ids.length-a.ids.length)[0];
        if(childGroup){selectTextGroup(childGroup.ids,childGroup.id);return;}
        selectContainerChildren(g,[options.fromChild]);return;
      }
      selectTextGroup(g.ids,g.id);
    }};
  }

  function groupRunIds(node,id,lookup=getBlockObj){
    const b=lookup(id),key=b?.lsTextGroup;
    if(!key||!node)return [id];
    const col=b.lsColumn||null,row=b.lsRow||null,ids=node.blocks,at=ids.indexOf(id);
    if(at<0)return [id];
    const matches=i=>{const p=lookup(ids[i]);return p?.lsTextGroup===key&&(p.lsRow||null)===row&&(p.lsColumn||null)===col&&['note','heading'].includes(p.kind)};
    let first=at,last=at;while(first>0&&matches(first-1))first--;while(last+1<ids.length&&matches(last+1))last++;
    return ids.slice(first,last+1);
  }
  function selectTextGroup(ids,groupId=null){
    if(!ids.length)return;
    state.explicitSelectionId=groupId;
    state.containerScope=groupId?explicitGroupList().filter(g=>g.id!==groupId&&ids.every(id=>g.ids.includes(id))).sort((a,b)=>a.ids.length-b.ids.length)[0]?.id||null:null;
    state.studyId=currentStudyId();state.level=1;state.enteredBlockId=null;state.internalSel=null;state.editingCell=null;
    state.selectedBlocks.clear();ids.forEach(id=>state.selectedBlocks.add(id));rememberDocBlock(ids[0]);blurActiveEditor();syncHierarchyDOM();
  }
  function startGroupPickup(e,container,blockEl,blockId){
    const dragIds=groupRunIds(currentNode(),blockId);
    e.preventDefault();e.stopImmediatePropagation();clearTextHover();
    state.gesture={type:'block-drag',pointerId:e.pointerId,container,blockEl,blockId,dragIds,dragIdSet:new Set(dragIds),startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,started:false,threshold:4,onClickAction:()=>selectTextGroup(dragIds)};
  }
  function activateTextPlaceholder(id){
    const ed=getBlockEl(id)?.querySelector(':scope > [data-study-edit][contenteditable="true"]');
    if(!ed||isReadingMode())return;
    enterEditing(id,ed);focusEditableAtEnd(ed);
  }
  function startTextPickup(e,container,blockEl,blockId,ed,grip){
    e.preventDefault();e.stopImmediatePropagation();clearTextHover();clearContainerChildHover();
    const groups=explicitGroupList();
    const pickupContainer=resolveContainerPickupTarget(groups,blockId,{activeScopeId:effectiveContainerScope(),explicitSelectionId:state.explicitSelectionId,altKey:e.altKey});
    const isEmptyPlaceholder=blockEl.classList.contains('ls-empty-text-placeholder');
    const wasSelected=Boolean(pickupContainer&&selectedExplicitGroup(groups)?.id===pickupContainer.id);
    const overRenderedText=Boolean(ed?.contains(e.target)&&isClickOnRenderedText(ed,e.clientX,e.clientY));
    const selected=orderedDragIds(container,blockId);
    const dragIds=pickupContainer&&(selected.length===1||pickupContainer.ids.every(id=>selected.includes(id)))?pickupContainer.ids:selected;
    state.gesture={type:'block-drag',pointerId:e.pointerId,container,blockEl,blockId,dragIds,dragIdSet:new Set(dragIds),startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,started:false,threshold:4,
      onClickAction:()=>{
        if(pickupContainer&&!isEmptyPlaceholder){
          if(grip){selectTextGroup(pickupContainer.ids,pickupContainer.id);return;}
          if(overRenderedText&&!wasSelected){
            enterEditing(blockId,ed);placeCaretAtPointOrEnd(ed,e.clientX,e.clientY);return;
          }
          if(!wasSelected){selectTextGroup(pickupContainer.ids,pickupContainer.id);return;}
          const nested=groups.filter(c=>c.region&&c.id!==pickupContainer.id&&c.ids.length<pickupContainer.ids.length&&c.ids.includes(blockId)).sort((a,b)=>b.ids.length-a.ids.length)[0];
          if(nested&&e.detail<2){selectTextGroup(nested.ids,nested.id);return;}
          enterEditing(blockId,ed);placeCaretAtPointOrEnd(ed,e.clientX,e.clientY);return;
        }
        if(grip){if(pickupContainer)selectTextGroup(pickupContainer.ids,pickupContainer.id);else selectBlock(blockId);}
        else{enterEditing(blockId,ed);placeCaretAtPointOrEnd(ed,e.clientX,e.clientY);}
      }};
  }

  function handleEnteredTableKeydown(e, blockId, isBoard) {
    const b = getBlockObj(blockId);
    if (!b || b.kind !== 'table' || !Array.isArray(b.cells) || !b.cells.length) return false;
    const rowCount = b.cells.length;
    const colCount = b.cells[0]?.length || 0;
    if (!rowCount || !colCount) return false;

    const sel = isBoard ? boardState.internalSel : state.internalSel;
    const editCell = isBoard ? boardState.editingCell : state.editingCell;
    const isEditingThisTable = Boolean(editCell && editCell.blockId === blockId);

    const setTableSelection = (nextSel) => {
      if (isBoard) {
        boardState.internalSel = nextSel;
        boardState.editingCell = null;
        syncBoardTables();
      } else {
        state.enteredBlockId = blockId;
        state.internalSel = nextSel;
        state.editingCell = null;
        state.level = 2;
        syncHierarchyDOM();
      }
    };

    // LEVEL 3: Actively editing a cell inside this table
    if (isEditingThisTable) {
      if (e.key === 'Escape') {
        const keepSel = { kind: 'table-cell', blockId, row: editCell.row, col: editCell.col };
        blurActiveEditor();
        setTableSelection(keepSel);
        e.preventDefault();
        e.stopImmediatePropagation();
        return true;
      }
      if (e.key === 'Tab') {
        const linear = editCell.row * colCount + editCell.col;
        const next = e.shiftKey ? linear - 1 : linear + 1;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (next >= 0 && next < rowCount * colCount) {
          activateTableCellEditing(blockId, Math.floor(next / colCount), next % colCount, isBoard);
        } else if (!e.shiftKey && next >= rowCount * colCount) {
          appendTableRow(blockId, isBoard, { focusCol: 0, startEditing: true });
        }
        return true;
      }
      return false;
    }

    // LEVEL 2: Entered inside table (cell, multi-cell range, column, row, or container)
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (isBoard) {
        boardState.internalSel = null;
        boardState.editingCell = null;
        if (typeof window.c16Select === 'function') window.c16Select(blockId, false);
        syncBoardTables();
      } else {
        selectBlock(blockId);
      }
      return true;
    }

    if (e.key === 'Backspace' || e.key === 'Delete') {
      if (sel && sel.blockId === blockId) {
        if (deleteInternalSelection(sel, isBoard)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          return true;
        }
      }
      return false;
    }

    const resolveActiveCoords = () => {
      if (sel && sel.blockId === blockId) {
        if (sel.kind === 'table-range') return { ar: sel.r1, ac: sel.c1, fr: sel.r2, fc: sel.c2 };
        if (sel.kind === 'table-cell') return { ar: sel.row, ac: sel.col, fr: sel.row, fc: sel.col };
        if (sel.kind === 'table-col') return { ar: 0, ac: sel.col, fr: 0, fc: sel.col };
        if (sel.kind === 'table-row') return { ar: sel.row, ac: 0, fr: sel.row, fc: 0 };
      }
      return { ar: 0, ac: 0, fr: 0, fc: 0 };
    };

    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const { ar, ac, fr, fc } = resolveActiveCoords();
      const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      const dc = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      const nr = Math.max(0, Math.min(rowCount - 1, fr + dr));
      const nc = Math.max(0, Math.min(colCount - 1, fc + dc));
      if (e.shiftKey) {
        const nextSel =
          nr === ar && nc === ac
            ? { kind: 'table-cell', blockId, row: ar, col: ac }
            : { kind: 'table-range', blockId, r1: ar, c1: ac, r2: nr, c2: nc };
        setTableSelection(nextSel);
      } else {
        setTableSelection({ kind: 'table-cell', blockId, row: nr, col: nc });
      }
      return true;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const { ar, ac } = resolveActiveCoords();
      const linear = ar * colCount + ac;
      const next = e.shiftKey ? linear - 1 : linear + 1;
      if (next >= 0 && next < rowCount * colCount) {
        setTableSelection({
          kind: 'table-cell',
          blockId,
          row: Math.floor(next / colCount),
          col: next % colCount,
        });
      } else if (!e.shiftKey && next >= rowCount * colCount) {
        appendTableRow(blockId, isBoard, { focusCol: 0, startEditing: false });
      }
      return true;
    }

    if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const { ar, ac } = resolveActiveCoords();
      activateTableCellEditing(blockId, ar, ac, isBoard);
      return true;
    }

    // Beginning to type any printable key on a selected cell/range activates Level 3 cell editing immediately!
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const { ar, ac } = resolveActiveCoords();
      activateTableCellEditing(blockId, ar, ac, isBoard, { selectAll: true });
      // Do NOT preventDefault so the browser natively inserts this first keystroke into the focused cell!
      return 'passthrough';
    }

    return false;
  }

  // Pointer-based table affordances: independent of the selection overlay and of
  // the browser's :hover retargeting when the internal overlay is rebuilt.
  const TABLE_DIVIDER_DWELL_MS = 220;
  const TABLE_CELL_DWELL_MS = 30;
  let tableProbe = null;
  let tableProbeLine = null;
  let tableProbeTimer = null;

  function clearTableProbe() {
    if (tableProbeTimer !== null) {
      clearTimeout(tableProbeTimer);
      tableProbeTimer = null;
    }
    if (tableProbe) {
      tableProbe.table.classList.remove('ls-tbl-probe-col', 'ls-tbl-probe-row');
      tableProbe.cell?.classList.remove('ls-tbl-probe-cell');
      tableProbe = null;
    }
    if (tableProbeLine) tableProbeLine.classList.remove('is-visible');
  }

  function nearestTableDivider(columnEdges, rowEdges, x, y, tolerance = 5) {
    let best = null;
    for (const [axis, edges, point] of [['col', columnEdges, x], ['row', rowEdges, y]]) {
      edges.forEach((position, index) => {
        const distance = Math.abs(point - position);
        if (distance <= tolerance && (!best || distance < best.distance)) {
          best = { axis, index, position, distance };
        }
      });
    }
    return best;
  }

  function tableProbeAt(e) {
    const target = e.target;
    if (isReadingMode() || !target?.closest || target.closest('.modal, .v18-dialog, .p13-reader')) return null;
    const block = target.closest('#studyBlocks .study-block[data-study-block]');
    if (!block || !block.closest('#studyBlocks.document-drop, #studyBlocks.study-board')) return null;
    if (target.closest('.ls-tbl-col-handle, .ls-tbl-row-handle, .c15-table-add, .ls-block-edge, .ls-col-resizer, .c12-corner, .ls-block-del')) return null;
    const wrap = getTableWrap(block);
    const table = wrap?.querySelector('table.study-table');
    if (!table || !wrap.contains(target) || classifyBlockKind(block, block.dataset.studyBlock) !== 'table') return null;
    const rows = getTableRows(table);
    if (!rows.length || !rows[0].children.length) return null;
    const rect = table.getBoundingClientRect();
    const x = e.clientX, y = e.clientY;
    const explicit = target.closest('.ls-tbl-col-resizer, .ls-tbl-row-resizer');
    // Outside the table, only an existing divider hit area owns the pointer.
    if (!explicit && (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom)) return null;
    const isBoard = Boolean(block.closest('#studyBlocks.study-board'));
    const entered = isBoard
      ? typeof window.c16Editing === 'function' && window.c16Editing() === block.dataset.studyBlock
      : state.enteredBlockId === block.dataset.studyBlock && state.level >= 2;
    const columnEdges = [...rows[0].children].slice(0, -1).map(td => td.getBoundingClientRect().right);
    // The exterior bottom edge retains its block-level meaning until drilled in.
    const rowEdges = rows.slice(0, entered ? rows.length : -1).map(tr => tr.getBoundingClientRect().bottom);
    const divider = nearestTableDivider(columnEdges, rowEdges, x, y, 6);
    if (divider) return { block, table, rect, isBoard, entered, ...divider };
    const cell = target.closest('td[data-c15-cell], td[data-study-cell]');
    if (!cell || cell.closest('table') !== table) return null;
    return { block, table, rect, isBoard, entered, cell };
  }

  function sameTableProbe(a, b) {
    return Boolean(a && b && a.table === b.table && a.cell === b.cell &&
      a.axis === b.axis && a.index === b.index && a.entered === b.entered);
  }

  function updateTableProbe(e) {
    if (state.gesture || e.buttons || e.pointerType === 'touch') {
      clearTableProbe();
      return;
    }
    const next = tableProbeAt(e);
    if (!next) {
      clearTableProbe();
      return;
    }
    next.clientX = e.clientX;
    next.clientY = e.clientY;
    if (sameTableProbe(tableProbe, next)) {
      next.armed = tableProbe.armed;
      tableProbe = next;
      if (next.armed && next.axis) renderTableProbeLine(next);
      return;
    }
    clearTableProbe();
    tableProbe = next;
    if (next.axis && next.entered) {
      next.armed = true;
      renderTableProbeLine(next);
      return;
    }
    // At block level, a quick pass over a grid line is still a block drag.
    // Only a deliberate dwell on the same divider changes the cursor and
    // grants resize ownership. A stationary pointer must also arm it.
    tableProbeTimer = setTimeout(() => {
      tableProbeTimer = null;
      const pending = tableProbe;
      if (!pending || state.gesture || isReadingMode()) {
        clearTableProbe();
        return;
      }
      const target = document.elementFromPoint(pending.clientX, pending.clientY);
      const hit = tableProbeAt({ target, clientX: pending.clientX, clientY: pending.clientY });
      if (!sameTableProbe(pending, hit)) {
        clearTableProbe();
        return;
      }
      tableProbe = { ...hit, clientX: pending.clientX, clientY: pending.clientY, armed: true };
      if (tableProbe.axis) renderTableProbeLine(tableProbe);
      else if (!tableProbe.cell.classList.contains('ls-tbl-cell-editing')) {
        tableProbe.cell.classList.add('ls-tbl-probe-cell');
      }
    }, next.axis ? TABLE_DIVIDER_DWELL_MS : TABLE_CELL_DWELL_MS);
  }

  function renderTableProbeLine(next) {
    next.table.classList.add('ls-tbl-probe-' + next.axis);
    if (!tableProbeLine) {
      tableProbeLine = document.createElement('div');
      tableProbeLine.className = 'ls-tbl-probe-line';
      tableProbeLine.setAttribute('aria-hidden', 'true');
      document.body.appendChild(tableProbeLine);
    }
    const vertical = next.axis === 'col';
    Object.assign(tableProbeLine.style, {
      left: (vertical ? next.position - 1 : next.rect.left) + 'px',
      top: (vertical ? next.rect.top : next.position - 1) + 'px',
      width: (vertical ? 2 : next.rect.width) + 'px',
      height: (vertical ? next.rect.height : 2) + 'px'
    });
    if (!tableProbeLine.classList.contains('is-visible')) {
      // Establish the invisible starting frame even on first insertion or
      // when the pointer moves directly between two different dividers.
      tableProbeLine.style.transition = 'none';
      tableProbeLine.style.opacity = '0';
      void tableProbeLine.offsetWidth;
      tableProbeLine.style.removeProperty('transition');
      tableProbeLine.style.removeProperty('opacity');
      tableProbeLine.classList.add('is-visible');
    }
  }

  function tryStartTableProbeResize(e, isBoard) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || state.gesture) return false;
    const hit = tableProbeAt(e);
    if (!hit?.axis || hit.isBoard !== isBoard) return false;
    if (!hit.entered && !(tableProbe?.armed && sameTableProbe(tableProbe, hit))) return false;
    const blockId = hit.block.dataset.studyBlock;
    if (!getBlockObj(blockId)?.cells?.length) return false;
    // A divider is an explicit, narrowly bounded manipulation surface. Enter
    // the table on this gesture rather than requiring an unrelated prior click.
    if (!hit.entered) {
      if (isBoard) {
        if (typeof window.c16Select !== 'function') return false;
        window.c16Select(blockId, true);
        boardState.internalSel = null;
        boardState.editingCell = null;
        syncBoardTables();
      } else {
        blurActiveEditor();
        enterBlock(blockId);
      }
    }
    const block = getBlockEl(blockId, isBoard ? getBoardContainer() : getDocContainer());
    const handle = getTableWrap(block)?.querySelector(hit.axis === 'col'
      ? '.ls-tbl-col-resizer[data-ls-tbl-resize-col="' + hit.index + '"]'
      : '.ls-tbl-row-resizer[data-ls-tbl-resize-row="' + hit.index + '"]');
    if (!handle) return false;
    if (hit.axis === 'col') startTableColResize(e, blockId, hit.index, handle, isBoard);
    else startTableRowResize(e, blockId, hit.index, handle, isBoard);
    if (!state.gesture) return false;
    clearTableProbe();
    e.preventDefault();
    e.stopImmediatePropagation();
    return true;
  }

  let outerResizeProbe = null;
  let outerResizeTimer = null;
  function clearOuterResizeProbe() {
    if (outerResizeTimer !== null) clearTimeout(outerResizeTimer);
    outerResizeTimer = null;
    outerResizeProbe?.handle.classList.remove('ls-resize-armed','ls-resize-near');
    outerResizeProbe = null;
  }

  function outerResizeTarget(e) {
    const target = e.target;
    if (isReadingMode() || !target?.closest || target.closest('.ls-video-trimbar')) return null;
    const edge = target.closest('#studyBlocks.document-drop .ls-block-edge-r, #studyBlocks.document-drop .ls-col-resizer');
    if (edge && edge.isConnected && edge.getBoundingClientRect().width > 0) return edge;
    const row=target.closest('#studyBlocks.document-drop .ls-doc-row');
    if(row && !target.closest('button,a,input,select,textarea,.ls-tbl-overlay')){
      let closest=null,distance=Infinity;
      for(const handle of row.querySelectorAll('.ls-block-edge-r,.ls-col-resizer')){
        const r=handle.getBoundingClientRect();if(!r.width||!r.height)continue;
        const d=Math.abs(e.clientX-(r.left+r.right)/2);
        if(e.clientY>=r.top-6&&e.clientY<=r.bottom+6&&d<=20&&d<distance){closest=handle;distance=d;}
      }
      if(closest)return closest;
    }
    const block = target.closest('#studyBlocks.study-board .study-block.c12-selected:not(.c12-editing)');
    if (!block || block.classList.contains('c17-whole')) return null;
    const handle = block.querySelector(':scope > .ls-board-resize');
    if (!handle) return null;
    const rect = handle.getBoundingClientRect();
    return rect.width && e.clientX >= rect.left && e.clientX <= rect.right &&
      e.clientY >= rect.top && e.clientY <= rect.bottom ? handle : null;
  }

  function updateOuterResizeProbe(e) {
    if (state.gesture || e.buttons || e.pointerType === 'touch') {
      clearOuterResizeProbe();
      return;
    }
    const handle = outerResizeTarget(e);
    if (!handle) { clearOuterResizeProbe(); return; }
    if (outerResizeProbe?.handle === handle) {
      outerResizeProbe.x = e.clientX;
      outerResizeProbe.y = e.clientY;
      return;
    }
    clearOuterResizeProbe();
    outerResizeProbe = { handle, x: e.clientX, y: e.clientY };
    if(handle.closest('#studyBlocks.document-drop'))handle.classList.add('ls-resize-near');
    outerResizeTimer = setTimeout(() => {
      outerResizeTimer = null;
      const p = outerResizeProbe;
      if (!p || state.gesture || isReadingMode() || !p.handle.isConnected ||
          outerResizeTarget({ target: document.elementFromPoint(p.x, p.y), clientX: p.x, clientY: p.y }) !== p.handle) {
        clearOuterResizeProbe();
        return;
      }
      p.armed = true;
      p.handle.classList.add('ls-resize-armed');
    }, handle.closest('#studyBlocks.document-drop') ? 140 : TABLE_DIVIDER_DWELL_MS);
  }

  function isOuterResizeArmed(handle) {
    return Boolean(outerResizeProbe?.armed && outerResizeProbe.handle === handle);
  }

  function startDocumentBoundaryGesture(e, handle, container) {
    const blockId = handle.dataset.lsEdgeBlock || handle.dataset.lsLeftBlock;
    const blockEl = getBlockEl(blockId, container);
    if (!blockEl) return false;
    const armed = isOuterResizeArmed(handle) || handle.classList.contains('ls-resize-near') || blockEl.classList.contains('ls-video-block') || blockEl.classList.contains('ls-text-box');
    clearOuterResizeProbe();
    e.preventDefault();
    e.stopImmediatePropagation();
    if (armed) {
      window.__lsVideoCommitForDrag?.(blockEl);
      if (handle.classList.contains('ls-col-resizer')) startRowColResize(e, handle);
      else startBlockEdgeResize(e, blockId, handle.dataset.lsEdgeSide, handle);
      if(state.gesture){state.gesture.capture=container;try{container.setPointerCapture?.(e.pointerId)}catch{}}
      return true;
    }
    // Quick pickup on an unarmed edge uses the same spatial drag path as
    // the owning block, including its normal multi-selection semantics.
    const dragIds = orderedDragIds(container, blockId);
    state.gesture = {
      type: 'block-drag', pointerId: e.pointerId, container, blockEl, blockId,
      dragIds, dragIdSet: new Set(dragIds), startX: e.clientX, startY: e.clientY,
      lastX: e.clientX, lastY: e.clientY, started: false,
      onClickAction: () => {
        const ed=blockEl.querySelector(':scope > [data-study-edit]');
        if(ed && ['note','heading'].includes(getBlockObj(blockId)?.kind) && !e.metaKey&&!e.ctrlKey&&!e.shiftKey){enterEditing(blockId,ed);placeCaretAtPointOrEnd(ed,e.clientX,e.clientY)}
        else selectBlock(blockId, { additive: e.metaKey || e.ctrlKey, range: e.shiftKey });
      }
    };
    return true;
  }

  function startBoardBoundaryResize(e, handle) {
    const block = handle.closest('.study-block[data-study-block]');
    const b = getBlockObj(block?.dataset.studyBlock);
    if (!block || !b || !isOuterResizeArmed(handle)) return false;
    const zoom = getContainerZoom(block);
    const width = block.getBoundingClientRect().width / zoom;
    const vertical = b.kind === 'note' || b.kind === 'shape';
    const inner = vertical ? block.querySelector(b.kind === 'note' ? '.study-edit' : '.c12-shape') : null;
    const height = inner ? inner.getBoundingClientRect().height / zoom : 0;
    clearOuterResizeProbe();
    e.preventDefault();
    e.stopImmediatePropagation();
    setGlobalCursor(inner ? 'ls-cursor-nwse-resize' : 'ls-cursor-ew-resize');
    document.body.classList.add('ls-resizing-col');
    handle.classList.add('is-resizing');
    state.gesture = { type: 'board-boundary-resize', pointerId: e.pointerId, blockId: block.dataset.studyBlock,
      block, b, handleEl: handle, zoom, inner, width, height, minWidth: Math.min(65, width), maxWidth: Math.max(1800, width), lastX: e.clientX, lastY: e.clientY };
    return true;
  }

  function updateBoardBoundaryResize(g, e) {
    const dx = (e.clientX - g.lastX) / g.zoom, dy = (e.clientY - g.lastY) / g.zoom;
    g.lastX = e.clientX; g.lastY = e.clientY;
    const w = boundedResize(g.width, dx, g.minWidth, g.maxWidth);
    if (w !== g.width) {
      g.width = w;
      g.b.w = w;
      g.block.style.width = w + 'px';
    }
    if (g.inner && dy) {
      const h = Math.max(Math.min(g.b.kind === 'note' ? 38 : 50, g.height), g.height + dy);
      g.inner.style.minHeight = h + 'px';
      g.height = g.inner.getBoundingClientRect().height / g.zoom;
      g.b.h = g.height;
    }
    if (typeof window.c16Update === 'function') window.c16Update();
  }

  function finishBoardBoundaryResize(g) {
    setGlobalCursor(null);
    document.body.classList.remove('ls-resizing-col');
    g.handleEl?.classList.remove('is-resizing');
    if (typeof schedule === 'function') schedule();
    if (typeof window.c16Update === 'function') window.c16Update();
  }

  // Rich-text shortcuts use the browser's native list editing and undo model.
  // Run only on typed spaces, never paste, IME composition or plain-text titles.
  function initRichTextListShortcuts() {
    let converting = false;
    const selector = '[data-study-edit], [data-study-cell], [data-map-text], [data-c15-celltext], [data-editor]';
    const elementOf = node => node?.nodeType === 1 ? node : node?.parentElement;
    const markerPattern = /^(?:[-*+] |\d{1,3}\. )$/;
    function plainLine(fragment) {
      let text = '';
      function visit(node) {
        if (node.nodeType === 3) { text += node.data; return; }
        if (node.nodeName === 'BR') { text += '\n'; return; }
        if (node.nodeType === 1 && /^(DIV|P|H[1-6]|BLOCKQUOTE|LI)$/.test(node.nodeName)) text += '\n';
        if (node.nodeType === 1 && /^(IMG|TABLE|HR|VIDEO|IFRAME)$/.test(node.nodeName)) text += '\ufffc';
        for (const child of node.childNodes) visit(child);
      }
      visit(fragment);
      return text.replace(/\u00a0/g, ' ').split('\n').at(-1);
    }
    document.addEventListener('input', e => {
      if (converting || e.isComposing || e.inputType !== 'insertText' || !/^[ \u00a0]$/.test(e.data || '')) return;
      const sel = window.getSelection();
      if (!sel?.rangeCount || !sel.isCollapsed) return;
      const caret = sel.getRangeAt(0);
      const anchor = elementOf(caret.startContainer);
      const editor = anchor?.closest(selector);
      if (!editor?.isContentEditable || anchor.closest('li') || !elementOf(e.target)?.contains(anchor)) return;
      const paragraph = anchor.closest('p, div, h1, h2, h3, h4, h5, h6, blockquote');
      const scope = paragraph && editor.contains(paragraph) ? paragraph : editor;
      const prefix = document.createRange();
      prefix.selectNodeContents(scope);
      prefix.setEnd(caret.startContainer, caret.startOffset);
      const marker = plainLine(prefix.cloneContents());
      if (!markerPattern.test(marker)) return;
      converting = true;
      try {
        const command = /^\d/.test(marker) ? 'insertOrderedList' : 'insertUnorderedList';
        if (!document.execCommand(command, false, null)) return;
        const newCaret = sel.rangeCount ? sel.getRangeAt(0) : null;
        const item = elementOf(newCaret?.startContainer)?.closest('li');
        if (!item || !editor.contains(item)) return;
        // Remove exactly the typed prefix, after successful list creation.
        // Native deletion keeps surrounding formatting and content intact.
        const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
        let text = '', end = null, offset = 0;
        while (text.length < marker.length && walker.nextNode()) {
          end = walker.currentNode;
          offset = Math.min(end.data.length, marker.length - text.length);
          text += end.data.slice(0, offset);
        }
        if (!end || text.replace(/\u00a0/g, ' ') !== marker) return;
        const remove = document.createRange();
        remove.setStart(item, 0);
        remove.setEnd(end, offset);
        sel.removeAllRanges(); sel.addRange(remove);
        document.execCommand('delete', false, null);
        // All existing document, table, canvas and report persistence hooks
        // consume input events, including when Safari omits a command event.
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      } finally { converting = false; }
    }, true);
  }

  // A text hit is distinct from a cell background or a divider hit.
  function tableTextHit(e, td = findTableCell(e.target)) {
    if(!td || !td.hasAttribute('data-study-cell') || !td.textContent.trim() || td.querySelector('.c15-cellspace'))return false;
    if(e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||tableProbeAt(e)?.axis)return false;
    const walker=document.createTreeWalker(td,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const n=walker.currentNode;if(!n.data.trim())continue;
      const range=document.createRange();range.selectNodeContents(n);
      for(const r of range.getClientRects())if(r.width>0&&e.clientX>=r.left-3&&e.clientX<=r.right+3&&e.clientY>=r.top-3&&e.clientY<=r.bottom+3)return true;
    }
    return false;
  }
  let textHoverCell=null;
  function updateTableTextPointer(e){
    const td=!state.gesture&&!isReadingMode()&&!e.buttons&&tableTextHit(e)?findTableCell(e.target):null;
    if(td===textHoverCell)return;
    textHoverCell?.classList.remove('ls-text-under-pointer');
    textHoverCell=td;
    td?.classList.add('ls-text-under-pointer');
  }
  function tryEditTableText(e, isBoard){
    const td=findTableCell(e.target);
    if(!tableTextHit(e,td))return false;
    const c=parseTableCellCoords(td);
    if(!c)return false;
    activateTableCellEditing(c.blockId,c.row,c.col,isBoard,{clientX:e.clientX,clientY:e.clientY});
    // Preserve the native mouse selection gesture once editing is enabled.
    e.stopImmediatePropagation();
    return true;
  }

  function docNote(id,html=''){
    return {id,kind:'note',html,x:30,y:30};
  }
  function copyColumnMembership(from,to){
    if(from.lsRow){to.lsRow=from.lsRow;to.lsColumn=from.lsColumn||from.id;to.lsColWeight=from.lsColWeight||1;}
    else if(from.lsWidth)to.lsWidth=from.lsWidth;
  }
  function insertDocumentBlock(node,after,kind='note',html=''){
    const id=uid(),b={...docNote(id,html),kind};
    if(kind==='table')b.cells=[['Heading 1','Heading 2'],['',''],['','']];
    if(kind==='map'){
      b.nodes=[{id:uid(),x:40,y:100,html:'Central concept'},{id:uid(),x:270,y:35,html:'Related idea'},{id:uid(),x:270,y:180,html:'Related idea'}];
      b.edges=[[b.nodes[0].id,b.nodes[1].id],[b.nodes[0].id,b.nodes[2].id]];
    }
    const prev=getBlockObj(after);
    if(prev){copyColumnMembership(prev,b);if(['note','heading'].includes(kind)){if(prev.lsTextGroup)b.lsTextGroup=prev.lsTextGroup;if(prev.lsIndent)b.lsIndent=prev.lsIndent;}}
    st().blocks[id]=b;
    const at=node.blocks.indexOf(after);
    node.blocks.splice(at<0?node.blocks.length:at+1,0,id);
    return b;
  }
  function renderDocumentFocus(id,atStart=true,persistChange=true,selectOnly=false){
    if(persistChange&&typeof schedule==='function')schedule();
    if(typeof renderStudy==='function')renderStudy();
    const container=getDocContainer();
    if(container){
      delete container.dataset.lsLayoutSig;
      window.__lsStudio?.layoutDocumentRows(container);
      const block=getBlockEl(id,container);
      const ed=block?.querySelector('[data-study-edit]');
      if(ed&&!selectOnly){
        enterEditing(id,ed);
        const range=document.createRange();range.selectNodeContents(ed);range.collapse(atStart);
        const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
      }else selectBlock(id);
    }
  }
  // Whitespace is a document-flow insertion surface. Column-local gaps
  // belong to the column, not to the whole row or to the taller neighbour.
  function blankWritingPlacement(rows, x, y) {
    if (!rows.length) return {mode:'append',targetId:null};
    for (const row of rows) {
      if (y < row.top) return {mode:'above',targetId:row.columns[0].cells[0].blockId};
      if (y > row.bottom) continue;
      const narrow=narrowSidePlacement(row,x,y);
      if(narrow)return narrow;
      const column = row.columns.find(c => x >= c.left && x <= c.right);
      if (!column) return null; // Leave column gutters free for resizing/deselection.
      const cells = column.cells;
      for (const cell of cells) {
        if (y < cell.top) return {mode:row.columns.length>1||cells.length>1?'stack-before':'above',targetId:cell.blockId};
        if (y <= cell.bottom) return null; // Never insert through an existing block's footprint.
      }
      return {mode:row.columns.length>1||cells.length>1?'stack-after':'below',targetId:cells.at(-1).blockId};
    }
    return {mode:'below',targetId:rows.at(-1).columns.at(-1).cells.at(-1).blockId};
  }

  function blankWritingTarget(container, target, x, y) {
    if (!container?.contains(target) || !target.closest ||
        target.closest('.study-block, .ls-col-resizer, .ls-block-edge, button, a, input, select, textarea, [contenteditable="true"], .ls-preview-row, .ls-preview-column')) return null;
    if (target !== container && !target.closest('.ls-doc-row, .study-empty')) return null;
    const rect=container.getBoundingClientRect();
    if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return null;
    const snapshot=captureSpatialSnapshot(container);
    const groupEl=target.closest('[data-ls-recursive-group]');
    if(groupEl){
      const group=explicitGroupList().find(g=>g.id===groupEl.dataset.lsRecursiveGroup);
      if(group){
        const rec=snapshot.recursive?.find(r=>r.id===group.id);
        if(rec?.children?.length&&rec.flow!=='free'){
          const inBand=rec.children.filter(c=>y>=c.top&&y<=c.bottom);
          const covering=inBand.some(c=>x>=c.left-3&&x<=c.right+3);
          if(inBand.length&&!covering){
            const leftSiblings=inBand.filter(c=>x>c.right+6).sort((a,b)=>b.right-a.right);
            if(leftSiblings.length)return {mode:'region-blank-right',targetId:leftSiblings[0].blockId,groupId:group.id};
          }
        }
        return {mode:'region-blank',targetId:group.ids.at(-1),groupId:group.id};
      }
    }
    // Check row-level narrow-side whitespace BEFORE recursive outside-proximity
    // so clicking in open space beside or between narrowed Text containers creates
    // a standard Enter->new-block typing column right there rather than below the row.
    const rowPlace=snapshot.rows.length?blankWritingPlacement(snapshot.rows,x,y):null;
    if(rowPlace?.mode==='right')return rowPlace;
    if(snapshot.recursive?.length){
      const p=recursivePlacement(snapshot,x,y);
      if(p?.mode.startsWith('region-outside-'))return p;
    }
    if(!snapshot.rows.length&&container.querySelector('.study-block[data-study-block]'))return null;
    return rowPlace||blankWritingPlacement(snapshot.rows,x,y);
  }

  function insertBlankDocumentText(node, placement, lookup = getBlockObj, create = insertDocumentBlock) {
    if (!node || !placement) return null;
    const target = placement.targetId ? lookup(placement.targetId) : null;
    if (placement.targetId && (!target || !node.blocks.includes(target.id))) return null;
    const roots = typeof window !== 'undefined' ? window.__lsStudio?.recursiveRoots?.(node) || [] : [];
    const targetRoot = placement.mode === 'right' && target ? roots.find(g => g.anchorId === target.id) : null;
    // When inserting beside a multi-block column or container, place the new note
    // right after that column's last member (never inside a container's own children).
    let insertAfterId = target?.id || node.blocks.at(-1);
    if (placement.mode === 'right' && target) {
      if (targetRoot) {
        insertAfterId = targetRoot.ids.at(-1);
      } else if (target.lsRow && target.lsColumn) {
        const colIds = node.blocks.filter(id => {
          const item = lookup(id);
          return item?.lsRow === target.lsRow && item?.lsColumn === target.lsColumn;
        });
        if (colIds.length) insertAfterId = colIds.at(-1);
      } else if (target.lsTextGroup) {
        const groupIds = node.blocks.filter(id => lookup(id)?.lsTextGroup === target.lsTextGroup);
        if (groupIds.length) insertAfterId = groupIds.at(-1);
      }
    }
    // The existing insertion helper inherits column membership. Only
    // stack-local destinations should retain that membership.
    const b = create(node, insertAfterId, 'note', '');
    if (!placement.mode.startsWith('stack-')) {
      delete b.lsRow; delete b.lsColumn; delete b.lsColWeight; delete b.lsWidth; delete b.lsTextGroup;
    }
    if(placement.mode==='right' && target && Number.isFinite(placement.existingWeight) && Number.isFinite(placement.newWeight) && placement.existingWeight>0 && placement.newWeight>0){
      const existingRow = target.lsRow;
      const existingCol = target.lsColumn;
      const row = existingRow || ('row_' + b.id);
      const colKey = existingCol || target.id;
      const budget = existingRow ? Math.max(0.01, Number(target.lsColWeight) || 1) : 2;
      const scale = budget / (placement.existingWeight + placement.newWeight);
      let peers;
      if (existingRow && existingCol) {
        peers = node.blocks.map(lookup).filter(p => p && p.id !== b.id && p.lsRow === existingRow && p.lsColumn === existingCol);
        if (targetRoot) {
          for (const id of targetRoot.ids) {
            const p = lookup(id);
            if (p && !peers.includes(p)) peers.push(p);
          }
        }
      } else if (targetRoot) {
        peers = targetRoot.ids.map(lookup).filter(Boolean);
      } else {
        peers = target.lsTextGroup ? node.blocks.map(lookup).filter(p => p?.lsTextGroup === target.lsTextGroup) : [target];
      }
      for(const p of peers){p.lsRow=row;p.lsColumn=colKey;p.lsColWeight=placement.existingWeight*scale;delete p.lsWidth;delete p.lsInnerWidth;}
      if (targetRoot) {
        if (typeof window !== 'undefined' && window.__lsStudio?.updateGroupProperties) {
          window.__lsStudio.updateGroupProperties(node, targetRoot.id, { width: 100 });
        } else if (Array.isArray(node.lsBlockGroups)) {
          const g = node.lsBlockGroups.find(item => item.id === targetRoot.id);
          if (g) g.width = 100;
        }
      }
      b.lsRow=row;b.lsColumn=b.id;b.lsColWeight=placement.newWeight*scale;
    }
    if (placement.mode === 'above' || placement.mode === 'stack-before') {
      node.blocks = node.blocks.filter(id => id !== b.id);
      node.blocks.splice(node.blocks.indexOf(target.id), 0, b.id);
    }
    return b;
  }

  // Only the whitespace-click path makes a provisional paragraph. Toolbar
  // placeholders and deliberately created Enter rows are never swept.
  const BLANK_LAYOUT_KEYS=['lsRow','lsColumn','lsColWeight','lsWidth','lsInnerWidth','lsTextGroup'];
  let blankDraft=null;
  function blankLayoutFields(b){
    return Object.fromEntries(BLANK_LAYOUT_KEYS.map(k=>[k,b[k]??null]));
  }
  function hasBlankDraftContent(b,editor){
    if(!b||b.kind!=='note')return Boolean(b);
    if(editor)return Boolean(editor.textContent.replace(/[\u200b\ufeff]/g,'').trim()||editor.querySelector('img,video,iframe,svg,table,ul,ol,blockquote'));
    const html=String(b.html||'');
    return /<(?:img|video|iframe|svg|table|ul|ol|blockquote)\b/i.test(html)||Boolean(html.replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;|&#8203;|[\u200b\ufeff]/gi,'').trim());
  }
  function discardBlankDraftRecord(node,blocks,id){
    const b=blocks[id],draft=b?.lsBlankDraft;
    if(!draft)return false;
    // Only undo fields that still equal the preview's own applied values.
    // An unrelated edit made since creation must never be reverted.
    for(const item of draft.layout||[]){
      const other=blocks[item.id];if(!other)continue;
      for(const k of BLANK_LAYOUT_KEYS){
        if((other[k]??null)!==item.after[k])continue;
        if(item.before[k]===null)delete other[k];else other[k]=item.before[k];
      }
    }
    for(const item of draft.groups||[]){
      const g=(node.lsBlockGroups||[]).find(x=>x.id===item.id);
      if(!g)continue;
      if((g.width??null)===item.afterWidth){
        if(item.beforeWidth===null)delete g.width;else g.width=item.beforeWidth;
      }
      if(item.afterFlow!==undefined&&(g.flow??null)===item.afterFlow){
        if(item.beforeFlow===null)delete g.flow;else g.flow=item.beforeFlow;
      }
    }
    if(Array.isArray(node.lsBlockGroups)){
      node.lsBlockGroups=node.lsBlockGroups.map(g=>({...g,ids:g.ids.filter(x=>x!==id)})).filter(g=>g.ids.length>=(g.region?1:2));
    }
    node.blocks=node.blocks.filter(x=>x!==id);
    if(Array.isArray(node.connections))node.connections=node.connections.filter(([a,b])=>a!==id&&b!==id);
    delete blocks[id];return true;
  }
  function commitBlankDraft(id){
    const b=getBlockObj(id);
    if(!b?.lsBlankDraft)return;
    delete b.lsBlankDraft;if(blankDraft?.id===id)blankDraft=null;
    const el=getBlockEl(id);el?.classList.remove('ls-blank-draft');
    if(typeof schedule==='function')schedule();
  }
  function discardActiveBlankDraft(){
    const d=blankDraft;if(!d)return false;
    const b=d.blocks[d.id],el=getBlockEl(d.id),ed=el?.querySelector('[data-study-edit]');
    if(hasBlankDraftContent(b,ed)){delete b.lsBlankDraft;blankDraft=null;if(typeof schedule==='function')schedule();return false;}
    blankDraft=null;
    if(!discardBlankDraftRecord(d.node,d.blocks,d.id))return false;
    if(recentDocBlock?.id===d.id)recentDocBlock=d.previousRecent;
    state.selectedBlocks.delete(d.id);
    if(state.enteredBlockId===d.id){state.enteredBlockId=null;state.internalSel=null;state.editingCell=null;}
    if(state.level===3&&!state.enteredBlockId&&!state.selectedBlocks.size)state.level=0;
    const container=getDocContainer();
    if(el&&container?.contains(el)){
      const cell=el.closest('.ls-doc-cell'),col=cell?.closest('.ls-doc-column'),row=cell?.closest('.ls-doc-row');
      if(cell){cell.remove();if(col&&!col.querySelector('.ls-doc-cell'))col.remove();if(row&&!row.querySelector('.ls-doc-cell'))row.remove();}
      else el.remove();
      delete container.dataset.lsLayoutSig;
      window.__lsStudio?.layoutDocumentRows(container);
      syncHierarchyDOM();
    }
    if(typeof schedule==='function')schedule();
    return true;
  }
  function recoverBlankDrafts(node){
    if(!node||typeof st!=='function')return [];
    const blocks=st().blocks,removed=[];
    if(blankDraft&&blankDraft.node!==node){const d=blankDraft;blankDraft=null;if(hasBlankDraftContent(d.blocks[d.id],null))delete d.blocks[d.id].lsBlankDraft;else discardBlankDraftRecord(d.node,d.blocks,d.id);if(typeof schedule==='function')schedule();}
    for(const id of [...node.blocks]){
      const b=blocks[id];
      if(!b?.lsBlankDraft||blankDraft?.id===id)continue;
      if(hasBlankDraftContent(b,null))delete b.lsBlankDraft;
      else if(discardBlankDraftRecord(node,blocks,id))removed.push(id);
      if(typeof schedule==='function')schedule();
    }
    return removed;
  }
  function focusBlankWritingTarget(placement, container) {
    const node=currentNode();
    if(!node||!placement)return false;
    // Reuse an adjacent empty paragraph rather than accumulating blank blocks.
    const target=placement.targetId&&getBlockObj(placement.targetId);
    const stack=placement.mode.startsWith('stack-');
    if(placement.mode!=='right' && placement.mode!=='region-blank-right' && !placement.mode.startsWith('region-outside-') && !target?.lsImagePlaceholder && !target?.lsContainerAnchor && target?.kind==='note' && (stack || !target.lsRow)) {
      const editor=getBlockEl(target.id,container)?.querySelector('[data-study-edit]');
      if(editor && !editor.textContent.replace(/\u200b/g,'').trim() &&
          !editor.querySelector('img,video,iframe,svg,table,ul,ol,blockquote')) {
        enterEditing(target.id,editor);focusEditableAtEnd(editor);return true;
      }
    }
    const previousRecent=recentDocBlock;
    const before=Object.fromEntries(node.blocks.map(id=>[id,blankLayoutFields(getBlockObj(id)||{})]));
    const beforeGroups=Object.fromEntries((node.lsBlockGroups||[]).map(g=>[g.id,{width:g.width??null,flow:g.flow??null}]));
    const b=insertBlankDocumentText(node,placement);
    if(!b)return false;
    if(placement.mode==='region-blank-right'){
      window.__lsStudio?.moveDocumentBlocks?.(node,[b.id],{mode:'region-right',groupId:placement.groupId,targetId:placement.targetId},getBlockObj);
    }else if(placement.mode==='region-blank'){
      const api=window.__lsStudio,groups=api.explicitGroups(node),parent=groups.find(g=>g.id===placement.groupId);
      if(parent){node.lsBlockGroups=groups.map(g=>parent.ids.every(id=>g.ids.includes(id))?{...g,ids:[...g.ids,b.id]}:g);}
    }else if(placement.mode==='region-outside-before'){
      const g=explicitGroupList().find(g=>g.id===placement.groupId);
      if(g){node.blocks=node.blocks.filter(id=>id!==b.id);node.blocks.splice(node.blocks.indexOf(g.ids[0]),0,b.id);}
    }
    b.lsBlankDraft={layout:[],groups:[]};blankDraft={id:b.id,node,blocks:st().blocks,previousRecent};
    const captureChanges=()=>{
      b.lsBlankDraft.layout=node.blocks.filter(id=>id!==b.id&&before[id]).map(id=>({id,before:before[id],after:blankLayoutFields(getBlockObj(id)||{})})).filter(item=>BLANK_LAYOUT_KEYS.some(k=>item.before[k]!==item.after[k]));
      b.lsBlankDraft.groups=(node.lsBlockGroups||[]).filter(g=>beforeGroups[g.id]).map(g=>({id:g.id,beforeWidth:beforeGroups[g.id].width,afterWidth:g.width??null,beforeFlow:beforeGroups[g.id].flow,afterFlow:g.flow??null})).filter(item=>item.beforeWidth!==item.afterWidth||item.beforeFlow!==item.afterFlow);
    };
    captureChanges();
    renderDocumentFocus(b.id,true,false);
    if(b.lsBlankDraft)captureChanges();
    return true;
  }

  function rangeHTML(range){
    const div=document.createElement('div');div.appendChild(range.cloneContents());return sanitize(div.innerHTML);
  }
  function groupDocumentText(id,addRow=true){
    const node=currentNode(),b=getBlockObj(id);if(!node||!b||!['note','heading'].includes(b.kind))return false;
    if(!b.lsTextGroup)b.lsTextGroup='text_'+uid();
    const next=addRow?insertDocumentBlock(node,id,'note',''):b;
    if(addRow)window.__lsStudio?.extendExplicitGroups?.(node,id,next.id);
    renderDocumentFocus(next.id);return true;
  }
  function indentDocumentText(ed,backwards){
    const b=getBlockObj(ed.dataset.studyEdit);if(!b||!['note','heading'].includes(b.kind))return false;
    const sel=window.getSelection(),anchor=sel?.anchorNode;
    const li=(anchor?.nodeType===1?anchor:anchor?.parentElement)?.closest('li');
    if(li&&ed.contains(li)){
      document.execCommand(backwards?'outdent':'indent',false,null);
      ed.dispatchEvent(new Event('input',{bubbles:true}));return true;
    }
    const next=Math.max(0,Math.min(12,(Number(b.lsIndent)||0)+(backwards?-1:1)));
    if(next)b.lsIndent=next;else delete b.lsIndent;
    ed.closest('.study-block')?.style.setProperty('--ls-text-indent',String(next));
    if(typeof schedule==='function')schedule();return true;
  }
  function splitTextGroup(node,b,left,right,separate,lookup,create,makeId,inContainer=false){
    b.html=left;
    for(const key of ['lsTextBox','lsTextHeight','lsTextOverflow','lsTextMode'])delete b[key];
    if(!inContainer){if(!b.lsTextGroup)b.lsTextGroup='text_'+makeId();}
    else delete b.lsTextGroup;
    const next=create(node,b.id,'note',right);
    for(const key of ['lsTextBox','lsTextHeight','lsTextOverflow','lsTextMode'])delete next[key];
    if(inContainer){
      delete next.lsTextGroup;
    }else{
      next.lsTextGroup=b.lsTextGroup;
      if(separate){
        const old=b.lsTextGroup,newGroup='text_'+makeId();next.lsTextGroup=newGroup;
        for(const tailId of node.blocks.slice(node.blocks.indexOf(next.id)+1)){
          const tail=lookup(tailId);if(tail?.lsTextGroup!==old)break;tail.lsTextGroup=newGroup;
        }
      }
    }
    return next;
  }
  function splitDocumentText(ed,separate=false){
    const node=currentNode(),id=ed.dataset.studyEdit,b=getBlockObj(id);
    const sel=window.getSelection();
    if(!node||!b||!['note','heading'].includes(b.kind)||!sel?.rangeCount)return false;
    const caret=sel.getRangeAt(0);
    if(!ed.contains(caret.startContainer)||!ed.contains(caret.endContainer))return false;
    const anchor=caret.startContainer.nodeType===1?caret.startContainer:caret.startContainer.parentElement;
    if(anchor.closest('li')&&!separate)return false; // Native list continuation and empty-item exit.
    const inContainer=explicitGroupList().some(g=>g.region&&g.ids.includes(b.id));
    const left=document.createRange(),right=document.createRange();
    left.selectNodeContents(ed);left.setEnd(caret.startContainer,caret.startOffset);
    right.selectNodeContents(ed);right.setStart(caret.endContainer,caret.endOffset);
    const next=splitTextGroup(node,b,rangeHTML(left),rangeHTML(right),separate,getBlockObj,insertDocumentBlock,uid,inContainer);
    if(!separate)window.__lsStudio?.extendExplicitGroups?.(node,b.id,next.id,uid);
    renderDocumentFocus(next.id);
    return true;
  }

  const slashChoices=[
    ['note','Text','Plain paragraph'],['textgroup','Text group','Multiple independent text rows'],['heading','Heading','Section heading'],
    ['bullet','Bullet list','Unordered list'],['number','Numbered list','Ordered list'],
    ['quote','Quote','Quoted paragraph'],['table','Table','Rows and columns'],['map','Mind map','Connected concepts']
  ];
  let slashMenu=null,slashEditor=null,slashIndex=0,slashMatches=[];
  function closeSlashMenu(){slashMenu?.remove();slashMenu=null;slashEditor=null;slashMatches=[];}
  function pickSlash(item){
    const ed=slashEditor;closeSlashMenu();if(!ed?.isConnected||!item)return;
    const b=getBlockObj(ed.dataset.studyEdit),node=currentNode();if(!b||!node)return;
    const [kind]=item;
    if(kind==='textgroup'){b.kind='note';b.html='';groupDocumentText(b.id,false);return;}
    if(['bullet','number','quote'].includes(kind)){
      ed.focus();const range=document.createRange();range.selectNodeContents(ed);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
      document.execCommand('delete',false,null);
      document.execCommand(kind==='quote'?'formatBlock':kind==='bullet'?'insertUnorderedList':'insertOrderedList',false,kind==='quote'?'blockquote':null);
      ed.dispatchEvent(new Event('input',{bubbles:true}));return;
    }
    if(kind==='table'||kind==='map'){
      // Keep the existing block identity, source links and column membership.
      b.kind=kind;b.html='';delete b.lsTextGroup;delete b.lsIndent;
      if(kind==='table')b.cells=[['Heading 1','Heading 2'],['',''],['','']];
      else {
        b.nodes=[{id:uid(),x:40,y:100,html:'Central concept'},{id:uid(),x:270,y:35,html:'Related idea'},{id:uid(),x:270,y:180,html:'Related idea'}];
        b.edges=[[b.nodes[0].id,b.nodes[1].id],[b.nodes[0].id,b.nodes[2].id]];
      }
      renderDocumentFocus(b.id);return;
    }
    b.kind=kind;b.html='';renderDocumentFocus(b.id);
  }
  function refreshSlashMenu(ed){
    if(!ed||!ed.closest('#studyBlocks.document-drop')||!['note','heading'].includes(getBlockObj(ed.dataset.studyEdit)?.kind))return closeSlashMenu();
    const text=ed.textContent.trim();
    if(!/^\/[\w -]*$/.test(text))return closeSlashMenu();
    const matches=slashChoices.filter(c=>(c[1]+' '+c[0]+' '+c[2]).toLowerCase().includes(text.slice(1).toLowerCase()));
    if(!matches.length)return closeSlashMenu();
    if(!slashMenu){
      slashMenu=document.createElement('div');slashMenu.className='ls-slash-menu';slashMenu.setAttribute('role','listbox');document.body.appendChild(slashMenu);
      slashMenu.addEventListener('pointerdown',e=>e.preventDefault());
    }
    slashEditor=ed;slashMatches=matches;slashIndex=0;
    const r=ed.getBoundingClientRect();Object.assign(slashMenu.style,{left:Math.max(8,Math.min(r.left,innerWidth-250))+'px',top:Math.min(r.bottom+5,innerHeight-260)+'px'});
    paintSlashMenu();
  }
  function paintSlashMenu(){
    if(!slashMenu)return;
    slashMenu.replaceChildren(...slashMatches.map((choice,i)=>{
      const btn=document.createElement('button');btn.type='button';btn.className=i===slashIndex?'is-active':'';
      const label=document.createElement('span');label.textContent=choice[1];const sub=document.createElement('small');sub.textContent=choice[2];btn.append(label,sub);
      btn.addEventListener('click',()=>pickSlash(choice));return btn;
    }));
  }

  // Accept only a standalone video URL from an exact YouTube hostname.
  function parseVideoTime(value){
    const v=String(value??'').trim();
    if(!v)return null;
    if(/^\d+$/.test(v))return Number(v);
    if(/^\d{1,4}(?::[0-5]\d){1,2}$/.test(v))return v.split(':').reduce((a,n)=>a*60+Number(n),0);
    const m=v.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
    return m?(Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0)):NaN;
  }
  function parseYouTubeLink(text){
    try{
      const url=new URL(text.trim());if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return null;
      const host=url.hostname.toLowerCase().replace(/^(www|m)\./,'');
      let id=host==='youtu.be'?url.pathname.split('/')[1]:['youtube.com','youtube-nocookie.com'].includes(host)?url.searchParams.get('v')||url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]:null;
      if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))return null;
      const requestedStart=parseVideoTime(url.searchParams.get('t')||url.searchParams.get('start'));
      const start=Number.isSafeInteger(requestedStart)&&requestedStart>=0?requestedStart:0,end=parseVideoTime(url.searchParams.get('end'));
      return {id,start,end:Number.isSafeInteger(end)&&end>start?end:null,url:'https://www.youtube.com/watch?v='+id+(start?'&t='+start:'')};
    }catch{return null;}
  }
  function fillVideoPlaceholder(id,url){
    const node=currentNode(),b=getBlockObj(id),video=parseYouTubeLink(url);
    if(!node?.blocks.includes(id)||!b?.lsVideoPlaceholder||isReadingMode())return false;
    if(!video)return false;
    const source=rfAdd(actualFolder(node).id,'web','YouTube video','',video.url);
    if(!source?.id)return false;
    b.kind='source';b.source=source.id;b.html='';b.lsVideoTrim={start:video.start,end:video.end};
    for(const key of ['lsVideoPlaceholder','lsTextBox','lsTextHeight','lsTextOverflow','lsTextMode','lsTextGroup','lsIndent'])delete b[key];
    renderDocumentFocus(id,true,true,true);
    return true;
  }
  function videoEmbedURL(video,start,end){
    const u=new URL('https://www.youtube-nocookie.com/embed/'+video.id);
    if(start>0)u.searchParams.set('start',String(start));
    if(end!==null&&end>start)u.searchParams.set('end',String(end));
    return u.href;
  }
  function formatVideoTime(t){return t===null?'':Math.floor(t/60)+':'+String(t%60).padStart(2,'0');}
  function enhanceVideoBlocks(){
    document.querySelectorAll('#studyBlocks .study-block[data-study-block] .embedded-source iframe.c14-video, .l10-reading-section .study-block[data-study-block] .embedded-source iframe.c14-video, .l10-reading-board .study-block[data-study-block] .embedded-source iframe.c14-video').forEach(frame=>{
      if(frame.classList.contains('ls-video-youtube'))return; // video overlay owns the live player and trim parameters
      const block=frame.closest('.study-block'),b=getBlockObj(block.dataset.studyBlock),source=b?.source&&st().sources[b.source],video=parseYouTubeLink(source?.url||'');
      if(!video)return;
      const trim=b.lsVideoTrim||{start:video.start,end:video.end};
      const src=videoEmbedURL(video,trim.start,trim.end);
      if((b.lsVideoTrim||video.end!==null)&&frame.getAttribute('src')!==src)frame.setAttribute('src',src);
      block.querySelector('.ls-video-trim')?.remove();
    });
  }
  function recentInsertionAnchor(node,active,selected,recent,study){
    const valid=id=>id&&node.blocks.includes(id);
    if(valid(active))return active;
    const last=[...selected].reverse().find(valid);if(last)return last;
    if(recent?.study===study&&valid(recent.id))return recent.id;
    return node.blocks.at(-1)||null;
  }
  function insertFromDocTool(kind,placement=null,anchor=null){
    const node=currentNode();if(!node||!getDocContainer())return;
    const after=placement?.targetId||(placement?.mode==='append'?node.blocks.at(-1):anchor)||node.blocks.at(-1);
    const api=window.__lsStudio;
    const parent=!placement?selectedExplicitGroup():null;
    const isContainer=kind==='container'||kind==='note';
    const b=insertDocumentBlock(node,parent?.ids.at(-1)||after,isContainer||kind==='image'||kind==='video'?'note':kind,'');
    let group=null,writing=null;
    // Explicit tool insertion is a new independent box, never a paragraph
    // accidentally inheriting the previously edited group's identity.
    delete b.lsTextGroup;delete b.lsIndent;delete b.lsWidth;
    if(kind==='heading'||kind==='image'){b.lsTextBox=true;b.lsTextHeight=kind==='heading'?44:150;b.lsTextOverflow='grow';if(kind==='image')b.lsImagePlaceholder=true;}
    if(kind==='video'){b.lsVideoPlaceholder=true;b.lsTextBox=true;b.lsTextHeight=150;b.lsTextOverflow='grow';}
    if(isContainer){
      b.lsContainerAnchor=true;group=api?.createEmptyContainer(node,b.id,()=> 'group_'+uid());
      if(kind==='note'&&group){
        writing=insertDocumentBlock(node,b.id,'note','');
        for(const key of ['lsRow','lsColumn','lsColWeight','lsTextGroup','lsIndent','lsWidth'])delete writing[key];
        writing.lsTextBox=true;writing.lsTextHeight=150;writing.lsTextOverflow='grow';
        api.extendExplicitGroups(node,b.id,writing.id);
        group=api.explicitGroups(node).find(g=>g.id===group.id);
      }
    }
    if(placement?.targetId||parent){
      delete b.lsRow;delete b.lsColumn;delete b.lsColWeight;
      api?.moveDocumentBlocks(node,group?.ids||[b.id],placement?.targetId?placement:{mode:'region-into',targetId:parent.ids[0],groupId:parent.id});
    }else if(after){
      const prev=getBlockObj(after),old=prev?.lsTextGroup;
      // Inserting into a standalone group separates its trailing text rows.
      if(old){const next='text_'+uid();for(const id of node.blocks.slice(node.blocks.indexOf(b.id)+1)){const item=getBlockObj(id);if(item?.lsTextGroup!==old)break;item.lsTextGroup=next;}}
    }
    renderDocumentFocus(writing?.id||b.id,true,true,['note','heading','image','container'].includes(kind)||kind==='video');
    if(group){const current=api.explicitGroups(node).find(g=>g.id===group.id);if(current)selectTextGroup(current.ids,current.id);}
    return b;
  }
  function initDocumentToolDrag(){
    const selector='#content .study-toolbar [data-study-action]';
    const allowed=new Set(['note','heading','table','map','container','image','video']);
    let tool=null,height=null,suppressClickUntil=0;
    const clearTool=()=>{if(!tool)return;const g=tool;tool=null;g.ghost?.remove();g.marker?.remove();document.body.classList.remove('ls-doc-tool-dragging');try{if(g.button.hasPointerCapture(g.id))g.button.releasePointerCapture(g.id)}catch{}};
    function currentAnchor(){const n=currentNode();return n?recentInsertionAnchor(n,document.activeElement?.closest?.('.study-block')?.dataset.studyBlock,state.selectedBlocks,recentDocBlock,currentStudyId()):null;}
    window.addEventListener('pointerdown',ev=>{
      const container=getDocContainer();if(!container||isReadingMode()||ev.button!==0)return;
      const handle=ev.target.closest?.('.ls-text-height');
      if(handle&&container.contains(handle)){
        const block=handle.closest('.study-block'),b=getBlockObj(block.dataset.studyBlock),ed=block.querySelector('[data-study-edit]');
        if(!b||!ed)return;ev.preventDefault();ev.stopImmediatePropagation();
        height={id:ev.pointerId,handle,b,ed,y:ev.clientY,h:Number(b.lsTextHeight)||ed.getBoundingClientRect().height,original:b.lsTextHeight,container};
        document.body.classList.add('ls-text-height-resizing');
        try{container.setPointerCapture(ev.pointerId)}catch{}return;
      }
      const button=ev.target.closest?.(selector),kind=button?.dataset.studyAction;
      if(!allowed.has(kind))return;
      ev.preventDefault();ev.stopImmediatePropagation();
      tool={id:ev.pointerId,button,kind,container,x:ev.clientX,y:ev.clientY,anchor:currentAnchor(),drag:false,placement:null};
      try{button.setPointerCapture(ev.pointerId)}catch{}
    },true);
    window.addEventListener('pointermove',ev=>{
      if(height?.id===ev.pointerId){ev.preventDefault();ev.stopImmediatePropagation();const g=height;g.b.lsTextHeight=Math.max(30,Math.min(1600,Math.round(g.h+ev.clientY-g.y)));g.ed.style.setProperty('--ls-text-height',g.b.lsTextHeight+'px');return}
      const g=tool;if(!g||g.id!==ev.pointerId)return;
      if(!g.drag&&Math.hypot(ev.clientX-g.x,ev.clientY-g.y)<5)return;
      if(!g.drag){g.drag=true;document.body.classList.add('ls-doc-tool-dragging');g.ghost=document.createElement('div');g.ghost.className='ls-doc-tool-ghost';g.ghost.textContent=({note:'Text',heading:'Heading',table:'Table',map:'Mind map',container:'Container',image:'Image',video:'Video'})[g.kind];g.marker=document.createElement('div');g.marker.className='ls-doc-tool-marker';document.body.append(g.ghost,g.marker);}
      ev.preventDefault();g.ghost.style.left=ev.clientX+12+'px';g.ghost.style.top=ev.clientY+12+'px';
      const bounds=g.container.getBoundingClientRect();
      if(ev.clientX<bounds.left||ev.clientX>bounds.right||ev.clientY<bounds.top||ev.clientY>bounds.bottom){g.placement=null;g.marker.hidden=true;return}
      g.placement=resolveSpatialPlacement(captureSpatialSnapshot(g.container),ev.clientX,ev.clientY,1,true)||{mode:'append',targetId:null};
      const p=g.placement,cell=p.targetId?getBlockEl(p.targetId,g.container)?.closest('.ls-doc-cell'):g.container;
      g.marker.classList.toggle('is-container-target',p.mode==='into-block'||p.mode==='region-into');
      if(p.barRect){const r=p.barRect;Object.assign(g.marker.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});g.marker.hidden=false;return;}
      if(!cell){g.marker.hidden=true;return}
      const rect=cell.getBoundingClientRect(),vertical=p.mode==='left'||p.mode==='right';
      const left=vertical?(p.mode==='left'?rect.left:rect.right):rect.left;
      const top=vertical?rect.top:p.mode==='above'||p.mode==='stack-before'?rect.top:rect.bottom;
      Object.assign(g.marker.style,{left:left+'px',top:top+'px',width:(vertical?2:rect.width)+'px',height:(vertical?rect.height:2)+'px'});g.marker.hidden=false;
    },true);
    window.addEventListener('pointerup',ev=>{
      if(height?.id===ev.pointerId){ev.preventDefault();ev.stopImmediatePropagation();const g=height;height=null;document.body.classList.remove('ls-text-height-resizing');try{g.container.releasePointerCapture(ev.pointerId)}catch{}schedule();return}
      const g=tool;if(!g||g.id!==ev.pointerId)return;
      ev.preventDefault();ev.stopImmediatePropagation();suppressClickUntil=Date.now()+250;clearTool();
      if(g.container!==getDocContainer())return;
      if(g.drag){const rect=g.container.getBoundingClientRect();if(ev.clientX>=rect.left&&ev.clientX<=rect.right&&ev.clientY>=rect.top&&ev.clientY<=rect.bottom){const p=resolveSpatialPlacement(captureSpatialSnapshot(g.container),ev.clientX,ev.clientY,1,true)||{mode:'append',targetId:null};insertFromDocTool(g.kind,p,g.anchor)}}else insertFromDocTool(g.kind,null,g.anchor);
    },true);
    window.addEventListener('pointercancel',()=>{clearTool();if(height){const g=height;height=null;document.body.classList.remove('ls-text-height-resizing');if(g.original)g.b.lsTextHeight=g.original;else delete g.b.lsTextHeight;g.ed.style.setProperty('--ls-text-height',(g.original||80)+'px')}},true);
    window.addEventListener('blur',()=>{clearTool();if(height){height=null;document.body.classList.remove('ls-text-height-resizing');schedule()}});
    window.addEventListener('click',ev=>{
      if(!getDocContainer()||isReadingMode())return;
      const overflow=ev.target.closest?.('[data-ls-text-overflow-action]');
      if(overflow){ev.preventDefault();ev.stopImmediatePropagation();const b=getBlockObj(overflow.dataset.lsTextOverflowAction),ed=overflow.closest('.study-block')?.querySelector('[data-study-edit]');if(!b||!ed)return;
        b.lsTextHeight=Math.max(30,Number(b.lsTextHeight)||ed.offsetHeight);b.lsTextOverflow=b.lsTextOverflow==='scroll'?'grow':'scroll';ed.classList.toggle('ls-text-scroll',b.lsTextOverflow==='scroll');schedule();window.__lsStudio?.layoutDocumentRows(getDocContainer());return}
      const button=ev.target.closest?.(selector);if(!allowed.has(button?.dataset.studyAction))return;
      ev.preventDefault();ev.stopImmediatePropagation();if(Date.now()<suppressClickUntil)return;
      insertFromDocTool(button.dataset.studyAction,null,currentAnchor());
    },true);
  }
  // Native rich-text lists retain their semantic UL/OL/LI structure. A
  // transient gutter grip picks up one sibling item (including its subtree);
  // a second grip picks up the outer list as a single document component.
  function listReorderPlan(rects,from,y){
    if(from<0||from>=rects.length||!Number.isFinite(y))return null;
    const remaining=rects.filter((_,i)=>i!==from);
    let to=remaining.findIndex(r=>y<(r.top+r.bottom)/2);
    if(to<0)to=remaining.length;
    const order=rects.map((_,i)=>i).filter(i=>i!==from);order.splice(to,0,from);
    const source=rects[from];
    // Include the original inter-item gap; wrapped lines and child lists
    // contribute their actual measured height, never a fixed row estimate.
    const gap=from+1<rects.length?rects[from+1].top-source.bottom:from>0?source.top-rects[from-1].bottom:0;
    const height=Math.max(1,source.bottom-source.top+Math.max(0,gap));
    const shifts=rects.map((_,i)=>to>from&&i>from&&i<=to?-height:to<from&&i>=to&&i<from?height:0);
    const top=to===from?source.top:to<from?rects[to].top:rects[to].bottom-(source.bottom-source.top);
    return {to,order,shifts,top,height:source.bottom-source.top};
  }
  function moveListUnit(parent,units,from,to){
    if(!parent||from<0||from>=units.length||to<0||to>=units.length||from===to)return false;
    if(units.some(u=>u.nodes.some(n=>n.parentNode!==parent)))return false;
    const moving=units[from].nodes,remaining=units.filter((_,i)=>i!==from);
    const before=remaining[to]?.nodes[0]||null;
    for(const n of moving)parent.insertBefore(n,before);
    return true;
  }
  function listSiblingUnits(list){
    const units=[];
    for(const child of list.children){
      if(child.tagName==='LI')units.push({el:child,nodes:[child]});
      // Some native indent implementations emit a sublist as a sibling
      // instead of a descendant. Keep it attached to its owning bullet.
      else if(/^(UL|OL)$/.test(child.tagName)&&units.length)units.at(-1).nodes.push(child);
    }
    return units;
  }
  function listNodePath(root,child){
    const path=[];for(let n=child;n&&n!==root;n=n.parentNode){
      if(!n.parentNode)return null;path.unshift([...n.parentNode.childNodes].indexOf(n));
    }
    return root.contains(child)?path:null;
  }
  function listAtPath(root,path){return path?.reduce((n,i)=>n?.childNodes[i],root)||null;}
  function listIsWholeEditor(ed,list){
    let child=list;
    while(child&&child!==ed){
      const parent=child.parentNode;if(!parent)return false;
      const other=[...parent.childNodes].some(n=>n!==child&&(n.nodeType===3?Boolean(n.textContent.replace(/[\s\u200b\ufeff]/g,'')):n.nodeType===1&&n.tagName!=='BR'));
      if(other)return false;
      child=parent;
    }
    return child===ed;
  }
  function listUnitRect(unit){
    const rects=unit.nodes.map(n=>boxMetrics(n));
    const left=Math.min(...rects.map(r=>r.left)),right=Math.max(...rects.map(r=>r.right)),top=Math.min(...rects.map(r=>r.top)),bottom=Math.max(...rects.map(r=>r.bottom));
    return {left,right,top,bottom,width:right-left,height:bottom-top};
  }

  let listGripLayer=null,listGripTarget=null;
  function hideListGrips(){if(listGripLayer)listGripLayer.hidden=true;listGripTarget=null;}
  function refreshListGrips(e){
    if(state.gesture||isReadingMode()||!getDocContainer()){hideListGrips();return;}
    if(e.target.closest?.('.ls-list-grips'))return;
    const li=e.target.closest?.('li'),ed=li?.closest('[data-study-edit]');
    const block=ed?.closest('.study-block[data-study-block]'),record=block&&getBlockObj(block.dataset.studyBlock);
    if(!li||!ed||!block?.closest('#studyBlocks.document-drop')||!['note','heading'].includes(record?.kind)||!ed.isContentEditable){
      // Allow the short gap between a native marker and its floating grip.
      if(listGripTarget?.item?.isConnected&&listGripLayer&&!listGripLayer.hidden){
        const r=listGripTarget.item.getBoundingClientRect(),left=parseFloat(listGripLayer.firstElementChild.style.left);
        if(e.clientY>=r.top-5&&e.clientY<=r.bottom+5&&e.clientX>=left-5&&e.clientX<=r.left+4)return;
      }
      hideListGrips();return;
    }
    const list=li.parentElement;if(!/^(UL|OL)$/.test(list?.tagName))return hideListGrips();
    let root=list;
    while(root.parentElement?.closest('ul,ol')&&ed.contains(root.parentElement.closest('ul,ol')))root=root.parentElement.closest('ul,ol');
    const rect=li.getBoundingClientRect(),outer=root.getBoundingClientRect(),er=ed.getBoundingClientRect();
    if(!rect.width||!rect.height||rect.top>=innerHeight||rect.bottom<=0)return hideListGrips();
    listGripTarget={item:li,list,root,ed,block};
    listGripLayer.hidden=false;
    const itemGrip=listGripLayer.children[0],wholeGrip=listGripLayer.children[1];
    // A whole-list icon is farther left than the per-bullet six-dot grip;
    // the normal text/canvas block handle remains a separate affordance.
    const left=Math.max(6,Math.min(rect.left-32,outer.left+((rect.left-outer.left)-32)));
    const top=Math.max(3,Math.min(rect.top+1,innerHeight-22));
    Object.assign(itemGrip.style,{left:left+'px',top:top+'px'});
    Object.assign(wholeGrip.style,{left:Math.max(2,Math.min(left-22,er.left-22))+'px',top:top+'px'});
  }

  function listGhost(g){
    const ghost=document.createElement('div');ghost.className='ls-list-drag-ghost';
    const style=getComputedStyle(g.ed),r=g.rects[g.from];
    Object.assign(ghost.style,{width:Math.max(90,Math.min(r.width+26,580))+'px',font:style.font,color:style.color,lineHeight:style.lineHeight});
    const unit=g.units[g.from];
    if(g.whole)ghost.append(...unit.nodes.map(n=>n.cloneNode(true)));
    else{
      const wrap=document.createElement(g.parent.tagName.toLowerCase());
      if(wrap.tagName==='OL')wrap.start=g.from+1;
      wrap.append(...unit.nodes.map(n=>n.cloneNode(true)));ghost.append(wrap);
    }
    ghost.querySelectorAll('[id],[contenteditable]').forEach(n=>{n.removeAttribute('id');n.removeAttribute('contenteditable');});
    ghost.querySelectorAll('iframe,video,audio,object,embed').forEach(n=>n.remove());
    ghost.inert=true;ghost.setAttribute('aria-hidden','true');document.body.append(ghost);return ghost;
  }
  function clearListMotion(g){
    for(const animation of g.animations?.values()||[])animation.cancel();
    g.animations?.clear();g.shifts=null;g.marker?.remove();g.marker=null;
    g.units[g.from].nodes.forEach(n=>n.classList.remove('ls-list-drag-source'));
  }
  function beginListReorder(g){
    g.started=true;hideListGrips();clearTextHover();
    try{g.container.setPointerCapture?.(g.pointerId)}catch{}
    document.body.classList.add('ls-list-reordering','ls-spatial-dragging');
    setGlobalCursor('ls-cursor-grabbing');
    g.rects=g.units.map(listUnitRect);g.parentTop=g.parent.getBoundingClientRect().top;g.parentScroll=g.parent.scrollTop||0;
    g.animations=new Map();
    g.ghost=listGhost(g);
    g.pageSnapshot=g.whole?captureSpatialSnapshot(g.container):null;
    g.units[g.from].nodes.forEach(n=>n.classList.add('ls-list-drag-source'));
  }
  function listProjectionFor(g){
    const node=currentNode(),record=getBlockObj(g.block.dataset.studyBlock),path=listNodePath(g.ed,g.root);
    if(!node||!record||!path)return null;
    const copy=g.ed.cloneNode(true),list=listAtPath(copy,path);
    if(!list)return null;
    const html=sanitize(list.outerHTML);list.remove();
    const remaining=sanitize(copy.innerHTML);
    const id=uid(),newBlock=docNote(id,html);
    for(const key of ['font','fontSize','textColor','bold','italic','underline','align'])if(record[key]!==undefined)newBlock[key]=record[key];
    const draft={...node,blocks:[...node.blocks,id]};
    const lookup=key=>key===id?newBlock:key===record.id?{...record,html:remaining}:getBlockObj(key);
    const detached=document.createElement('article');detached.className='study-block';detached.dataset.studyBlock=id;detached.dataset.lsKind='text';
    const editor=g.ed.cloneNode(false);editor.dataset.studyEdit=id;editor.removeAttribute('id');editor.removeAttribute('contenteditable');
    editor.style.minHeight='';editor.style.height='';editor.style.maxHeight='';editor.style.overflow='';editor.classList.remove('ls-text-scroll');editor.innerHTML=html;
    detached.append(editor);
    const original=g.block.cloneNode(true),oldEditor=original.querySelector('[data-study-edit]');if(oldEditor)oldEditor.innerHTML=remaining;
    return {node,record,newBlock,remaining,draft,lookup,sourceFor:key=>key===id?detached:key===record.id?original:getBlockEl(key,g.container)};
  }
  function updateListReorder(g,x,y){
    if(!g.started||!g.parent.isConnected)return;
    g.lastX=x;g.lastY=y;
    const r=g.rects[g.from];
    g.ghost.style.transform='translate3d('+Math.round(x-Math.max(0,Math.min(25,g.startX-r.left+25)))+'px,'+Math.round(y-Math.max(0,Math.min(r.height,g.startY-r.top)))+'px,0)';
    const pr=g.parent.getBoundingClientRect(),er=g.ed.getBoundingClientRect(),dr=g.container.getBoundingClientRect();
    const insideEditor=x>=er.left-45&&x<=er.right+14&&y>=er.top-5&&y<=er.bottom+5;
    const insideList=x>=pr.left-45&&x<=pr.right+14&&y>=pr.top-18&&y<=pr.bottom+18;
    if(g.whole&&!insideEditor&&x>=dr.left-12&&x<=dr.right+12&&y>=Math.max(0,dr.top-12)&&y<=Math.min(innerHeight,dr.bottom+24)){
      if(!g.extract)g.extract=listProjectionFor(g);
      const ex=g.extract;
      if(ex){
        clearListMotion(g);g.units[g.from].nodes.forEach(n=>n.classList.add('ls-list-drag-source'));
        g.projectNode=ex.draft;g.projectLookup=ex.lookup;g.previewSourceFor=ex.sourceFor;
        g.dragIds=[ex.newBlock.id];g.dragIdSet=new Set(g.dragIds);
        const p=resolveSpatialPlacement(g.pageSnapshot,x,y,1,false);
        g.pagePlacement=applyLiveSpatialPreview(g,p)?p:null;g.to=null;return;
      }
    }
    if(g.previewLayer)clearSpatialPreview(g);g.pagePlacement=null;
    if(!(g.whole?insideEditor:insideList)){clearListMotion(g);g.to=null;return;}
    const offset=pr.top-g.parentTop-((g.parent.scrollTop||0)-g.parentScroll);
    const plan=listReorderPlan(g.rects,g.from,y-offset);if(!plan)return;
    g.units[g.from].nodes.forEach(n=>n.classList.add('ls-list-drag-source'));
    g.to=plan.to;
    if(!g.shifts||g.shifts.some((v,i)=>v!==plan.shifts[i])){
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      for(let i=0;i<g.units.length;i++){
        if(i===g.from)continue;
        for(const n of g.units[i].nodes){
          const old=g.animations.get(n);
          const previous=old?n.getBoundingClientRect().top-(g.rects[i].top+offset):0;
          old?.cancel();g.animations.delete(n);
          const delta=plan.shifts[i];
          if(n.animate&&(delta||old))g.animations.set(n,n.animate([{transform:'translateY('+previous+'px)'},{transform:'translateY('+delta+'px)'}],{duration:reduced?0:170,easing:'cubic-bezier(.22,.8,.25,1)',fill:'both'}));
        }
      }
      g.shifts=plan.shifts;
    }
    if(!g.marker){g.marker=document.createElement('div');g.marker.className='ls-list-drop-slot';document.body.append(g.marker);}
    Object.assign(g.marker.style,{left:r.left+'px',top:plan.top+offset+'px',width:r.width+'px',height:Math.max(12,plan.height)+'px'});
  }
  function finishListReorder(g,commit){
    try{if(g.container.hasPointerCapture?.(g.pointerId))g.container.releasePointerCapture(g.pointerId)}catch{}
    if(!g.started)return;
    const valid=commit&&g.ed.isConnected&&getDocContainer()===g.container;
    clearSpatialPreview(g);clearListMotion(g);g.ghost?.remove();
    document.body.classList.remove('ls-list-reordering','ls-spatial-dragging');setGlobalCursor(null);hideListGrips();
    if(!valid)return;
    if(g.pagePlacement&&g.extract){
      const ex=g.extract,node=currentNode(),api=window.__lsStudio;
      // Only now create the independent list block. A failed/cancelled
      // projection cannot remove the original list or create an empty block.
      if(node!==ex.node||getBlockObj(ex.record.id)!==ex.record)return;
      if(!api.projectDocumentMove(ex.draft,[ex.newBlock.id],g.pagePlacement,ex.lookup))return;
      const originalOrder=node.blocks.slice();
      st().blocks[ex.newBlock.id]=ex.newBlock;node.blocks.push(ex.newBlock.id);
      if(!api.moveDocumentBlocks(node,[ex.newBlock.id],g.pagePlacement,getBlockObj)){
        node.blocks=originalOrder;delete st().blocks[ex.newBlock.id];return;
      }
      ex.record.html=ex.remaining;
      renderDocumentFocus(ex.newBlock.id,true,true,true);return;
    }
    if(g.to!==null&&g.to!==undefined&&moveListUnit(g.parent,g.units,g.from,g.to)){
      // Existing input persistence sanitizes HTML and saves the local
      // workspace. No grip/preview DOM was inserted into editable content.
      g.ed.dispatchEvent(new Event('input',{bubbles:true}));
      if(typeof schedule==='function')schedule();
    }
    syncHierarchyDOM();
  }
  function initListReordering(){
    listGripLayer=document.createElement('div');listGripLayer.className='ls-list-grips';listGripLayer.hidden=true;
    const addGrip=(whole,label,svg)=>{
      const button=document.createElement('button');button.type='button';button.dataset.lsListGrip=whole?'whole':'item';
      button.title=label;button.setAttribute('aria-label',label);button.innerHTML=svg;listGripLayer.append(button);
    };
    addGrip(false,'Drag individual bullet','<svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="1"/><circle cx="8" cy="4" r="1"/><circle cx="4" cy="8" r="1"/><circle cx="8" cy="8" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="8" cy="12" r="1"/></svg>');
    addGrip(true,'Drag entire list','<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true"><rect x="1.8" y="2" width="12.4" height="12" rx="2"/><path d="M5 5.5h.1M5 8h.1M5 10.5h.1M7.5 5.5h4M7.5 8h4M7.5 10.5h4"/></svg>');
    document.body.append(listGripLayer);
    window.addEventListener('pointermove',refreshListGrips,true);
    window.addEventListener('pointerdown',e=>{
      const handle=e.target.closest?.('[data-ls-list-grip]'),target=listGripTarget;
      if(!handle||!target||e.button!==0||isReadingMode()||state.gesture)return;
      const {ed,block,root,list,item}=target,container=getDocContainer(),id=block.dataset.studyBlock,whole=handle.dataset.lsListGrip==='whole';
      if(!container?.contains(ed)||!ed.contains(item))return hideListGrips();
      e.preventDefault();e.stopImmediatePropagation();clearTextHover();
      if(whole&&listIsWholeEditor(ed,root)){
        // Existing block/container pickup is already the correct page-level
        // gesture when the editor consists of one list.
        const owner=window.__lsStudio?.writingContainerForBlock(currentNode(),id,getBlockObj),ids=owner?owner.ids:[id];
        hideListGrips();
        state.gesture={type:'block-drag',pointerId:e.pointerId,container,blockEl:block,blockId:id,dragIds:ids,dragIdSet:new Set(ids),startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,started:false,threshold:4,onClickAction:()=>owner?selectTextGroup(ids,owner.id):selectBlock(id)};
        return;
      }
      const parent=whole?root.parentElement:list;
      const units=whole?[...parent.children].map(el=>({el,nodes:[el]})):listSiblingUnits(list);
      const from=units.findIndex(u=>u.el===(whole?root:item));
      if(from<0)return;
      state.gesture={type:'list-reorder',pointerId:e.pointerId,container,ed,block,root,parent,units,from,whole,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,started:false,to:null};
    },true);
    window.addEventListener('scroll',()=>{
      const g=state.gesture;if(g?.type==='list-reorder'&&g.started)updateListReorder(g,g.lastX,g.lastY);else hideListGrips();
    },true);
    window.addEventListener('resize',hideListGrips);
    window.addEventListener('blur',()=>{
      const g=state.gesture;if(g?.type==='list-reorder'){state.gesture=null;finishListReorder(g,false);}hideListGrips();
    });
    document.addEventListener('pointerout',e=>{if(!e.relatedTarget&&!state.gesture)hideListGrips();},true);
  }

  function initDocumentWriting(){
    document.addEventListener('beforeinput',ev=>{
      if(isReadingMode()||ev.isComposing||ev.inputType!=='insertParagraph'||!ev.cancelable)return;
      const ed=ev.target.closest?.('#studyBlocks.document-drop [data-study-edit]');
      if(!ed?.isContentEditable)return;
      if(blankDraft?.id===ed.dataset.studyEdit)commitBlankDraft(ed.dataset.studyEdit);
      if(splitDocumentText(ed)){ev.preventDefault();ev.stopImmediatePropagation();}
    },true);
    // Cancel before the next interaction so a click on whitespace can place
    // its new draft against the restored layout, not against phantom rows.
    window.addEventListener('pointerdown',ev=>{
      if(!blankDraft)return;
      const el=getBlockEl(blankDraft.id);
      if(el?.contains(ev.target)||ev.target.closest?.('.c16-text-toolbar,.ls-slash-menu'))return;
      discardActiveBlankDraft();
    },true);
    document.addEventListener('focusout',()=>setTimeout(()=>{
      if(!blankDraft||state.gesture)return;
      const el=getBlockEl(blankDraft.id),active=document.activeElement;
      if(el?.contains(active)||active?.closest?.('.c16-text-toolbar,.ls-slash-menu'))return;
      discardActiveBlankDraft();
    },0),true);
    window.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')discardActiveBlankDraft()},true);
    window.addEventListener('pagehide',discardActiveBlankDraft,true);
    document.addEventListener('input',e=>{
      const ed=e.target.closest?.('#studyBlocks.document-drop [data-study-edit]');
      if(ed&&hasBlankDraftContent(getBlockObj(ed.dataset.studyEdit),ed)&&!e.isComposing)commitBlankDraft(ed.dataset.studyEdit);
      if(ed&&!e.isComposing){
        window.__lsStudio?.refreshTextPlaceholder?.(ed.closest('.study-block'));
        window.__lsStudio?.refreshRegionEmptyMarkers?.(getDocContainer(),currentNode());
        rememberDocBlock(ed.dataset.studyEdit);
        refreshSlashMenu(ed);
        // Convert an otherwise empty paragraph into a heading or quote.
        // Defer until existing input persistence has saved the original event.
        if(e.inputType==='insertText'&&e.data===' '&&/^(?:#{1,3}|>)\s$/.test(ed.textContent)){
          const marker=ed.textContent.trim(),b=getBlockObj(ed.dataset.studyEdit);
          if(b?.kind==='note')queueMicrotask(()=>{
            if(!ed.isConnected||ed.textContent.trim()!==marker)return;
            if(marker==='>'){
              ed.focus();const range=document.createRange();range.selectNodeContents(ed);
              const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
              document.execCommand('delete',false,null);document.execCommand('formatBlock',false,'blockquote');
              ed.dispatchEvent(new Event('input',{bubbles:true}));return;
            }
            b.kind='heading';b.lsHeadingLevel=marker.length;b.html='';renderDocumentFocus(b.id);
          });
        }
      }
    },true);
    document.addEventListener('compositionend',e=>{const ed=e.target.closest?.('#studyBlocks.document-drop [data-study-edit]');if(ed&&hasBlankDraftContent(getBlockObj(ed.dataset.studyEdit),ed))commitBlankDraft(ed.dataset.studyEdit)},true);
    document.addEventListener('focusout',()=>setTimeout(()=>{if(slashEditor&&document.activeElement!==slashEditor)closeSlashMenu();},0),true);
    window.addEventListener('keydown',e=>{
      if(isReadingMode()||e.isComposing)return;
      const active=document.activeElement;
      const canvasEd=active?.closest?.('#studyBlocks.study-board [data-study-edit]');
      if(e.key==='Tab'&&canvasEd?.isContentEditable&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!getBlockObj(canvasEd.dataset.studyEdit)?.map16&&indentDocumentText(canvasEd,e.shiftKey)){e.preventDefault();e.stopImmediatePropagation();return;}
      const ed=active?.closest?.('#studyBlocks.document-drop [data-study-edit]');
      if(!ed?.isContentEditable)return;
      if(e.key==='Escape'&&blankDraft?.id===ed.dataset.studyEdit){e.preventDefault();e.stopImmediatePropagation();discardActiveBlankDraft();return;}
      if(e.key==='Enter'&&blankDraft?.id===ed.dataset.studyEdit)commitBlankDraft(ed.dataset.studyEdit);
      if(slashMenu&&slashEditor===ed){
        if(['ArrowDown','ArrowUp','Escape','Enter'].includes(e.key)){
          e.preventDefault();e.stopImmediatePropagation();
          if(e.key==='Escape')closeSlashMenu();
          else if(e.key==='Enter')pickSlash(slashMatches[slashIndex]);
          else{slashIndex=(slashIndex+(e.key==='ArrowDown'?1:-1)+slashMatches.length)%slashMatches.length;paintSlashMenu();}
          return;
        }
      }
      if(e.key==='Tab'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&indentDocumentText(ed,e.shiftKey)){e.preventDefault();e.stopImmediatePropagation();return;}
      if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&splitDocumentText(ed,true)){e.preventDefault();e.stopImmediatePropagation();return;}
      if(e.key==='Enter'&&!e.shiftKey&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&splitDocumentText(ed)){
        e.preventDefault();e.stopImmediatePropagation();
      }
    },true);
    document.addEventListener('click',e=>{const toggle=e.target.closest?.('[data-ls-text-group-action]');if(toggle&&!isReadingMode()){e.preventDefault();e.stopImmediatePropagation();groupDocumentText(toggle.dataset.lsTextGroupAction);}},true);
    document.addEventListener('paste',e=>{
      if(isReadingMode())return;
      const container=e.target.closest?.('#studyBlocks.document-drop, #studyBlocks.study-board');
      const doc=getDocContainer(),node=currentNode();
      if(!container||!node||e.target.closest('td, .map-node, .ls-video-trim, input, textarea'))return;
      const video=parseYouTubeLink(e.clipboardData?.getData('text/plain')||'');if(!video)return;
      const ed=e.target.closest('[data-study-edit]'),prev=ed&&getBlockObj(ed.dataset.studyEdit);
      if(ed&&(!prev||!['note','heading'].includes(prev.kind)))return;
      e.preventDefault();e.stopImmediatePropagation();
      const source=rfAdd(actualFolder(node).id,'web','YouTube video','',video.url);
      let b;
      if(prev&&!ed.textContent.trim()&&!ed.querySelector('img,table')){
        b=prev;b.kind='source';b.source=source.id;b.html='';delete b.lsTextGroup;delete b.lsIndent;
      }else if(doc){
        b=insertDocumentBlock(node,prev?.id||node.blocks.at(-1),'source');b.source=source.id;
      }else{
        b=addStudyBlock('source',{source:source.id});if(!b)return;
      }
      commitBlankDraft(b.id);
      b.lsVideoTrim={start:video.start,end:video.end};
      closeSlashMenu();
      if(doc)renderDocumentFocus(b.id);else{schedule();renderStudy();window.c16Select?.(b.id);}
    },true);
  }


  function initUnifiedInteractions() {
    initExplicitGroupOverlay();
    initListReordering();
    initDocumentWriting();
    initDocumentToolDrag();
    initCanvasCellDrops();
    let hoveredGroup=[];
    window.addEventListener('pointermove',ev=>{
      const cell=ev.target.closest?.('#studyBlocks.document-drop .ls-group-member');
      const key=cell?.dataset.lsGroupKey;
      const next=key&&!state.gesture&&!isReadingMode()?[...cell.closest('.ls-doc-column').querySelectorAll(':scope > .ls-group-member')].filter(c=>c.dataset.lsGroupKey===key):[];
      if(next.length===hoveredGroup.length&&next.every((c,i)=>c===hoveredGroup[i]))return;
      hoveredGroup.forEach(c=>c.classList.remove('ls-group-hover'));next.forEach(c=>c.classList.add('ls-group-hover'));hoveredGroup=next;
    },true);
    window.addEventListener('blur',()=>{hoveredGroup.forEach(c=>c.classList.remove('ls-group-hover'));hoveredGroup=[]});
    window.addEventListener('pointermove', updateTableTextPointer, true);
    initRichTextListShortcuts();
    window.addEventListener('pointerdown', removeSettlingTablePreview, true);
    window.addEventListener('scroll', () => {
      removeSettlingTablePreview();
      const g = state.gesture;
      if (g?.type === 'table-reorder' && g.layer) positionTableReorderLayer(g);
    }, true);
    window.addEventListener('blur', removeSettlingTablePreview);
    window.addEventListener('pointermove', updateTableProbe, true);
    window.addEventListener('pointermove', updateOuterResizeProbe, true);
    window.addEventListener('pointerdown', () => setTimeout(clearOuterResizeProbe, 0), true);
    window.addEventListener('pointercancel', clearOuterResizeProbe, true);
    window.addEventListener('scroll', clearOuterResizeProbe, true);
    window.addEventListener('blur', clearOuterResizeProbe);
    document.addEventListener('pointerout', e => { if (!e.relatedTarget) clearOuterResizeProbe(); }, true);
    // Preserve the armed target through synchronous pointerdown dispatch;
    // its owner consumes it before cleanup, even for legacy canvas routing.
    window.addEventListener('pointerdown', () => setTimeout(clearTableProbe, 0), true);
    window.addEventListener('pointercancel', clearTableProbe, true);
    window.addEventListener('scroll', clearTableProbe, true);
    window.addEventListener('blur', clearTableProbe);
    document.addEventListener('pointerout', e => {
      if (!e.relatedTarget) clearTableProbe();
    }, true);

    // Hover feedback for table handles & dividers (Document Pages & Free Canvas)
    document.addEventListener(
      'pointerover',
      (e) => {
        if (isReadingMode() || state.gesture) return;
        const target = e.target;
        const divider = target?.closest?.('.ls-tbl-col-resizer, .ls-tbl-row-resizer');
        if (divider) {
          const table = divider.closest('.c15-table-wrap')?.querySelector('table.study-table');
          if (table) {
            clearTableHover(table);
            table.classList.add('ls-tbl-hover-divider');
          }
          return;
        }
        const colHandle = target?.closest?.('.ls-tbl-col-handle');
        if (colHandle) {
          const table = colHandle.closest('.c15-table-wrap')?.querySelector('table.study-table');
          const ci = Number(colHandle.dataset.lsTblCol);
          if (table && Number.isFinite(ci)) {
            clearTableHover(table);
            table.classList.add('ls-tbl-hover-axis');
            getTableRows(table).forEach((tr) => {
              tr.children[ci]?.classList.add('ls-tbl-col-hover');
            });
          }
          return;
        }
        const rowHandle = target?.closest?.('.ls-tbl-row-handle');
        if (rowHandle) {
          const table = rowHandle.closest('.c15-table-wrap')?.querySelector('table.study-table');
          const ri = Number(rowHandle.dataset.lsTblRow);
          if (table && Number.isFinite(ri)) {
            clearTableHover(table);
            table.classList.add('ls-tbl-hover-axis');
            const tr = getTableRows(table)[ri];
            if (tr) {
              [...tr.children].forEach((td) => td.classList.add('ls-tbl-row-hover'));
            }
          }
        }
      },
      true
    );

    document.addEventListener(
      'pointerout',
      (e) => {
        const ctrl = e.target?.closest?.('.ls-tbl-col-resizer, .ls-tbl-row-resizer, .ls-tbl-col-handle, .ls-tbl-row-handle');
        if (!ctrl) return;
        if (e.relatedTarget && ctrl.contains(e.relatedTarget)) return;
        const table = ctrl.closest('.c15-table-wrap')?.querySelector('table.study-table');
        if (table) clearTableHover(table);
      },
      true
    );

    // Hook Free Canvas table cell pointerdown & keyboard so tables work identically on Free Canvas too!
    if (typeof window.c15CellDown === 'function' && !window.c15CellDown.__lsWrapped) {
      const origC15CellDown = window.c15CellDown;
      const wrappedC15CellDown = function (e) {
        const board = getBoardContainer();
        const td = findTableCell(e.target);
        if (board && td && board.contains(td) && !isReadingMode() && e.button === 0) {
          if (tryStartTableProbeResize(e, true)) return;
          if (tryEditTableText(e,true)) return;
          clearTableProbe();
          const blockEl = td.closest('.study-block[data-study-block]');
          const bid = blockEl?.dataset.studyBlock;
          const editingId = typeof window.c16Editing === 'function' ? window.c16Editing() : null;
          if (bid && editingId !== bid) {
            // Table is at Level 0 or Level 1 on Free Canvas: allow whole-table drag OR click-to-drill-in!
            e.preventDefault();
            e.stopImmediatePropagation();
            const wasAlreadySelected =
              boardState.lastSelectedIds.has(bid) && boardState.lastSelectedIds.size === 1;
            startBoardTableMove(e, bid, wasAlreadySelected, td);
            return;
          }
          if (bid && editingId === bid) {
            const coords = parseTableCellCoords(td);
            if (coords) {
              const isEditingThisCell = Boolean(
                boardState.editingCell &&
                  boardState.editingCell.blockId === bid &&
                  boardState.editingCell.row === coords.row &&
                  boardState.editingCell.col === coords.col
              );
              if (isEditingThisCell) {
                return origC15CellDown.call(this, e);
              }
              e.preventDefault();
              e.stopImmediatePropagation();
              if (
                e.shiftKey &&
                boardState.internalSel &&
                boardState.internalSel.blockId === bid &&
                (boardState.internalSel.kind === 'table-cell' || boardState.internalSel.kind === 'table-range')
              ) {
                const ar = boardState.internalSel.kind === 'table-range' ? boardState.internalSel.r1 : boardState.internalSel.row;
                const ac = boardState.internalSel.kind === 'table-range' ? boardState.internalSel.c1 : boardState.internalSel.col;
                boardState.editingCell = null;
                boardState.internalSel =
                  ar === coords.row && ac === coords.col
                    ? { kind: 'table-cell', blockId: bid, row: ar, col: ac }
                    : { kind: 'table-range', blockId: bid, r1: ar, c1: ac, r2: coords.row, c2: coords.col };
                blurActiveEditor();
                syncBoardTables();
                return;
              }
              startTableCellSelect(e, bid, coords.row, coords.col, true);
              return;
            }
          }
        }
        return origC15CellDown.call(this, e);
      };
      wrappedC15CellDown.__lsWrapped = true;
      window.c15CellDown = wrappedC15CellDown;
    }

    if (!window.__lsC17KeyWrapped) {
      window.__lsC17KeyWrapped = true;
      const origC17Key = window.c17Key;
      window.c17Key = function (e) {
        const board = getBoardContainer();
        if (board && !isReadingMode()) {
          const editingId = typeof window.c16Editing === 'function' ? window.c16Editing() : null;
          if (editingId && getBlockObj(editingId)?.kind === 'table') {
            const res = handleEnteredTableKeydown(e, editingId, true);
            if (res === true) return true;
            if (res === 'passthrough') return false;
          }
        }
        return typeof origC17Key === 'function' ? origC17Key(e) : false;
      };
    }

    // Capture-phase pointerdown: decides gesture owner once and cleanly
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0 || isReadingMode()) return;
        const containerFace=e.target.closest?.('.ls-container-face');
        if(containerFace){startExplicitGroupPickup(e,containerFace);return;}
        if(e.target.closest?.('.ls-explicit-action,.ls-direct-container-tool,.ls-image-placeholder-upload,.ls-video-placeholder-form')){return;}
        window.__lsVideoCloseExcept?.(e.target);

        // Ignore clicks in modals / popovers / PDF reader
        if (e.target.closest?.('.modal, .v18-dialog, .p13-reader')) return;

        const boardBoundary = e.target.closest?.('.ls-board-resize');
        if (boardBoundary && startBoardBoundaryResize(e, boardBoundary)) return;
        // 0. Geometry and explicit table-divider controls own resize gestures before block dragging.
        if (tryStartTableProbeResize(e, Boolean(e.target.closest?.('#studyBlocks.study-board')))) return;
        if (e.target.closest?.('.ls-video-trimbar, .ls-video-corner, .ls-slash-menu')) return;
        if (e.target.closest?.('#studyBlocks.document-drop') && tryEditTableText(e,false)) return;
        clearTableProbe();
        const tblColResizer = e.target.closest?.('.ls-tbl-col-resizer');
        if (tblColResizer) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const isBoard = Boolean(tblColResizer.closest('#studyBlocks.study-board'));
          startTableColResize(
            e,
            tblColResizer.dataset.lsTblBlock,
            Number(tblColResizer.dataset.lsTblResizeCol),
            tblColResizer,
            isBoard
          );
          return;
        }
        const tblRowResizer = e.target.closest?.('.ls-tbl-row-resizer');
        if (tblRowResizer) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const isBoard = Boolean(tblRowResizer.closest('#studyBlocks.study-board'));
          startTableRowResize(
            e,
            tblRowResizer.dataset.lsTblBlock,
            Number(tblRowResizer.dataset.lsTblResizeRow),
            tblRowResizer,
            isBoard
          );
          return;
        }
        const colHandle = e.target.closest?.('.ls-tbl-col-handle');
        if (colHandle) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const isBoard = Boolean(colHandle.closest('#studyBlocks.study-board'));
          startTableAxisReorder(e, colHandle.dataset.lsTblBlock, 'col', Number(colHandle.dataset.lsTblCol), isBoard);
          return;
        }
        const rowHandle = e.target.closest?.('.ls-tbl-row-handle');
        if (rowHandle) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const isBoard = Boolean(rowHandle.closest('#studyBlocks.study-board'));
          startTableAxisReorder(e, rowHandle.dataset.lsTblBlock, 'row', Number(rowHandle.dataset.lsTblRow), isBoard);
          return;
        }

        const boardNode=e.target.closest?.('#studyBlocks.study-board .map-node[data-map-node]');
        if(boardNode && !e.defaultPrevented){
          const block=boardNode.closest('.study-block[data-study-block]');
          const bid=block?.dataset.studyBlock;
          const nid=boardNode.dataset.mapNode.split(':')[1];
          const intent=mapPointerIntent({
            node:true,
            editingText:Boolean(boardNode.contains(document.activeElement)&&document.activeElement?.isContentEditable&&e.target.closest?.('[data-map-text]')),
            connecting:typeof mapSelection!=='undefined'&&Boolean(mapSelection[bid]?.active),
            modified:e.metaKey||e.ctrlKey||e.shiftKey||e.altKey,
            control:Boolean(e.target.closest?.('button,a,input,select,textarea'))
          });
          if(intent==='node'&&getBlockObj(bid)?.nodes?.some(n=>n.id===nid)){
            e.preventDefault();e.stopImmediatePropagation();
            startMapNodeDrag(e,bid,nid,boardNode,true);
            return;
          }
        }
        const container = getDocContainer();
        if (!container) return;

        // Clicks outside the document container clear selection (except study toolbar / text toolbar)
        if (!container.contains(e.target)) {
          if (!e.target.closest?.('.study-toolbar, .c16-text-toolbar')) {
            resetSelection();
          }
          return;
        }

        // A. Actionable buttons (delete ×, +Row, +Col, mind-map toolbar, source jump): let click execute cleanly
        if (e.target.closest?.('.ls-video-trimbar, .ls-video-corner, .ls-text-group-toggle, .ls-text-height, .ls-text-overflow, .ls-block-del, .c15-table-add, .inlineactions button, .source-jump, [data-map-delete]')) {
          return;
        }

        // D/E. External boundaries are deliberately armed; otherwise pick up the block.
        const outerBoundary = e.target.closest?.('.ls-col-resizer, .ls-block-edge-r') || (e.target.closest?.('.ls-video-block')&&outerResizeTarget(e));
        if (outerBoundary && startDocumentBoundaryGesture(e, outerBoundary, container)) return;

        // Direct container/group perimeter selection and pickup without floating tabs.
        const frameHit = visibleContainerFrameHit(container, e.clientX, e.clientY, e.target);
        if (frameHit) {
          startExplicitGroupPickup(e, frameHit, container, { fromFrame: true });
          return;
        }

        // A stationary click on document whitespace creates an editable
        // paragraph in the clicked column; a drag/modified click does not.
        const blockEl = e.target.closest?.('.study-block[data-study-block]');
        if (!blockEl) {
          const placement=!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey
            ? blankWritingTarget(container,e.target,e.clientX,e.clientY) : null;
          if(placement?.mode==='region-blank'){
            const targetGroup=explicitGroupList().find(g=>g.id===placement.groupId);
            const hasContent=targetGroup?.ids.some(id=>!getBlockObj(id)?.lsContainerAnchor);
            if(targetGroup&&hasContent){
              startExplicitGroupPickup(e,targetGroup,container,{fromBackground:true,placement});
              return;
            }
          }
          if(placement){
            e.preventDefault();
            e.stopImmediatePropagation();
            state.gesture={type:'blank-writing',pointerId:e.pointerId,container,placement,
              startX:e.clientX,startY:e.clientY,moved:false};
          }else resetSelection();
          return;
        }

        const blockId = blockEl.dataset.studyBlock;
        const kind = classifyBlockKind(blockEl, blockId);
        const modMulti = e.metaKey || e.ctrlKey;
        const shiftMulti = e.shiftKey;

        const isSelectedL1 = state.level === 1 && state.selectedBlocks.has(blockId);
        const parent=containerParentFor(blockId);
        const nativeEditing=blockEl.contains(document.activeElement)&&document.activeElement?.isContentEditable;
        const childControl=e.target.closest?.('button,a,input,select,textarea,.ls-text-grip,.ls-video-surface,.map-node,.ls-tbl-overlay');
        const isPlainTextInContainer=(kind==='text'||kind==='heading')&&!modMulti&&!shiftMulti;
        const pickupContainer=!modMulti&&!shiftMulti&&!childControl&&!nativeEditing?resolveContainerPickupTarget(explicitGroupList(),blockId,{activeScopeId:effectiveContainerScope(),explicitSelectionId:state.explicitSelectionId,altKey:e.altKey}):null;
        if(pickupContainer&&!isPlainTextInContainer&&!((state.level===2||state.level===3)&&state.enteredBlockId===blockId)){
          startExplicitGroupPickup(e,pickupContainer,container,{fromChild:blockId});return;
        }
        if(parent&&!isPlainTextInContainer&&!childControl&&!nativeEditing&&!e.altKey&&(modMulti||shiftMulti)&&!((state.level===2||state.level===3)&&state.enteredBlockId===blockId)){
          if(startContainerChildSelect(e,container,parent,blockId))return;
        }
        if(e.target.closest?.('.ls-text-group-grip')||(e.target.closest?.('.ls-text-grip')&&e.altKey&&getBlockObj(blockId)?.lsTextGroup)){
          startGroupPickup(e,container,blockEl,blockId);return;
        }
        if(e.target.closest?.('.ls-video-surface')&&!modMulti&&!shiftMulti){
          e.preventDefault();e.stopImmediatePropagation();
          try{container.setPointerCapture?.(e.pointerId)}catch{}
          const dragIds=orderedDragIds(container,blockId);
          state.gesture={type:'block-drag',pointerId:e.pointerId,container,blockEl,blockId,dragIds,dragIdSet:new Set(dragIds),startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,started:false,threshold:4,onClickAction:()=>{selectBlock(blockId);window.__lsVideoToggle?.(blockEl)}};
          return;
        }
        const isEnteredL23 = !e.target.closest?.('.ls-video-surface') && (state.level === 2 || state.level === 3) && state.enteredBlockId === blockId;

        // G. Inside an Entered Table, Shift-click on a cell extends the cell range (NOT multi-block selection!)
        if (isEnteredL23 && kind === 'table' && shiftMulti && !modMulti) {
          const td = findTableCell(e.target);
          if (td) {
            const coords = parseTableCellCoords(td);
            if (coords) {
              e.preventDefault();
              e.stopImmediatePropagation();
              const prev = state.internalSel;
              const ar =
                prev?.blockId === blockId && prev.kind === 'table-range'
                  ? prev.r1
                  : prev?.blockId === blockId && prev.kind === 'table-cell'
                    ? prev.row
                    : coords.row;
              const ac =
                prev?.blockId === blockId && prev.kind === 'table-range'
                  ? prev.c1
                  : prev?.blockId === blockId && prev.kind === 'table-cell'
                    ? prev.col
                    : coords.col;
              state.editingCell = null;
              state.level = 2;
              state.internalSel =
                ar === coords.row && ac === coords.col
                  ? { kind: 'table-cell', blockId, row: ar, col: ac }
                  : { kind: 'table-range', blockId, r1: ar, c1: ac, r2: coords.row, c2: coords.col };
              blurActiveEditor();
              syncHierarchyDOM();
              return;
            }
          }
        }

        // G2. Cmd/Ctrl-click or Shift-click operates at Level 1 (multi-block selection & multi-drag!)
        if (modMulti || shiftMulti) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const alreadySelected = state.level === 1 && state.selectedBlocks.has(blockId);
          if (!alreadySelected) {
            selectBlock(blockId, { additive: modMulti, range: shiftMulti && !modMulti });
          } else if (modMulti) {
            state.gesture = {
              type: 'block-drag',
              pointerId: e.pointerId,
              container,
              blockEl,
              blockId,
              dragIds: orderedDragIds(container, blockId),
              dragIdSet: new Set(orderedDragIds(container, blockId)),
              startX: e.clientX,
              startY: e.clientY,
              lastX: e.clientX,
              lastY: e.clientY,
              started: false,
              onClickAction: () => selectBlock(blockId, { additive: true }),
            };
            return;
          }
          const dragIds = orderedDragIds(container, blockId);
          state.gesture = {
            type: 'block-drag',
            pointerId: e.pointerId,
            container,
            blockEl,
            blockId,
            dragIds,
            dragIdSet: new Set(dragIds),
            startX: e.clientX,
            startY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            started: false,
            onClickAction: null,
          };
          return;
        }

        // A node is the direct manipulation target at *every* level.
        // Keep the original connection tool and interactive controls functional.
        if (kind === 'map') {
          const mapNodeEl = e.target.closest?.('.map-node[data-map-node]');
          const connecting = typeof mapSelection !== 'undefined' && Boolean(mapSelection[blockId]?.active);
          const intent = mapPointerIntent({
            node: Boolean(mapNodeEl),
            editingText: Boolean(mapNodeEl?.contains(document.activeElement) && document.activeElement?.isContentEditable && e.target.closest?.('[data-map-text]')),
            connecting,
            modified: false,
            control: Boolean(e.target.closest?.('button,a,input,select,textarea'))
          });
          if (intent === 'native' || intent === 'text') return;
          if (intent === 'node') {
            const nid = mapNodeEl.dataset.mapNode.split(':')[1];
            if (getBlockObj(blockId)?.nodes?.some(n=>n.id===nid)) {
              e.preventDefault();
              e.stopImmediatePropagation();
              startMapNodeDrag(e,blockId,nid,mapNodeEl);
              return;
            }
          }
          // Empty space remains a whole-map pickup surface even when entered.
        }

        // H. Inside an Entered Composite Block (Level 2 or 3)
        if (isEnteredL23) {
          if (kind === 'table') {
            const td = findTableCell(e.target);
            if (td) {
              const coords = parseTableCellCoords(td);
              if (coords) {
                const isEditingThisCell = Boolean(
                  state.editingCell &&
                    state.editingCell.blockId === blockId &&
                    state.editingCell.row === coords.row &&
                    state.editingCell.col === coords.col
                );
                if (isEditingThisCell) {
                  // Allow native caret placement & text drag-selection inside this actively edited cell!
                  return;
                }
                // Level 2 cell selection & drag-across multi-cell range selection!
                e.preventDefault();
                e.stopImmediatePropagation();
                startTableCellSelect(e, blockId, coords.row, coords.col, false);
                return;
              }
            }
            // Clicking table borders/padding while entered stays cleanly at Level 2 (never ejects to Level 1!)
            state.internalSel = null;
            state.editingCell = null;
            state.level = 2;
            blurActiveEditor();
            syncHierarchyDOM();
            return;
          }
          if (kind === 'embed') {
            return;
          }
        }

        // I. Composite Block at Level 0 or Level 1 (Table, Mind Map, Embed)
        if (isCompositeKind(kind)) {
          e.preventDefault();
          e.stopImmediatePropagation();

          const dragIds = isSelectedL1 ? orderedDragIds(container, blockId) : [blockId];
          const clickedTarget = e.target;
          const clickedCell = kind === 'table' ? parseTableCellCoords(findTableCell(clickedTarget)) : null;
          state.gesture = {
            type: 'block-drag',
            pointerId: e.pointerId,
            container,
            blockEl,
            blockId,
            dragIds,
            dragIdSet: new Set(dragIds),
            startX: e.clientX,
            startY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            started: false,
            onClickAction: () => {
              // Hovered cell is the click target, even on an unselected table.
              // This callback runs ONLY if the block-drag threshold was not crossed.
              if (kind === 'map') {
                selectBlock(blockId);
                return;
              }
              if (clickedCell) {
                enterBlock(blockId, { kind: 'table-cell', blockId, row: clickedCell.row, col: clickedCell.col });
                blurActiveEditor();
                return;
              }
              if (isSelectedL1 && state.selectedBlocks.size === 1) {
                // Drill through! Level 1 -> Level 2 (Internal components & cell selection, NOT editing yet!)
                const td = findTableCell(clickedTarget);
                const mapNodeEl = clickedTarget.closest?.('.map-node[data-map-node]');
                if (kind === 'table' && td) {
                  const coords = parseTableCellCoords(td);
                  const cellSel = coords
                    ? { kind: 'table-cell', blockId, row: coords.row, col: coords.col }
                    : null;
                  enterBlock(blockId, cellSel);
                  blurActiveEditor();
                } else if (kind === 'map' && mapNodeEl) {
                  const nid = mapNodeEl.dataset.mapNode.split(':')[1];
                  enterBlock(blockId, { kind: 'map-node', blockId, nodeId: nid });
                } else {
                  enterBlock(blockId, null);
                }
              } else {
                // First click selects the whole composite block (Level 1)
                selectBlock(blockId);
              }
            },
          };
          return;
        }

        // J. Text and heading blocks have the same drag/resize affordances as other blocks.
        if(kind==='text'||kind==='heading'){
          const ed=blockEl.querySelector(':scope > [data-study-edit][contenteditable="true"]');
          if(ed){
            const focused=document.activeElement===ed && ed.contains(e.target);
            const overText=ed.contains(e.target)&&isClickOnRenderedText(ed,e.clientX,e.clientY);
            const br=blockEl.getBoundingClientRect();
            const inSelectedContainer=Boolean(state.explicitSelectionId&&state.selectedBlocks.has(blockId));
            const lockedByContainer=Boolean(!blockEl.classList.contains('ls-empty-text-placeholder')&&resolveContainerPickupTarget(explicitGroupList(),blockId,{activeScopeId:effectiveContainerScope(),explicitSelectionId:state.explicitSelectionId,altKey:e.altKey}));
            const onBorder=!focused&&!overText&&!e.target.closest?.('.ls-text-placeholder-face')&&(e.clientX<=br.left+6||e.clientY<=br.top+5||e.clientY>=br.bottom-5);
            const intent=textPointerIntent({grip:onBorder||inSelectedContainer||(lockedByContainer&&!focused),focused:focused&&!inSelectedContainer,overText,armed:!isSelectedL1&&!lockedByContainer&&textHover?.el===ed&&textHover.armed&&sameSettledPoint(textHover,e.clientX,e.clientY,TEXT_EDIT_SETTLE_RADIUS)});
            if(intent==='native'){
              clearTextHover();state.selectedBlocks.clear();state.enteredBlockId=null;state.internalSel=null;state.editingCell=null;state.level=3;syncHierarchyDOM();return;
            }
            startTextPickup(e,container,blockEl,blockId,ed,onBorder);return;
          }
        }
        const editableEl = e.target.closest?.('[contenteditable="true"]');
        const isEditingThisSimple = Boolean(
          document.activeElement && blockEl.contains(document.activeElement) && document.activeElement.isContentEditable
        );

        if (isEditingThisSimple && editableEl) {
          state.level = 3;
          return;
        }

        if (!editableEl) {
          const dragIds = isSelectedL1 ? orderedDragIds(container, blockId) : [blockId];
          state.gesture = {
            type: 'block-drag',
            pointerId: e.pointerId,
            container,
            blockEl,
            blockId,
            dragIds,
            dragIdSet: new Set(dragIds),
            startX: e.clientX,
            startY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            started: false,
            onClickAction: () => selectBlock(blockId),
          };
          return;
        }

        const clickedOnText = isClickOnRenderedText(editableEl, e.clientX, e.clientY);

        if (isSelectedL1) {
          e.preventDefault();
          const dragIds = orderedDragIds(container, blockId);
          state.gesture = {
            type: 'block-drag',
            pointerId: e.pointerId,
            container,
            blockEl,
            blockId,
            dragIds,
            dragIdSet: new Set(dragIds),
            startX: e.clientX,
            startY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            started: false,
            onClickAction: () => {
              if (state.selectedBlocks.size === 1) {
                enterEditing(blockId, editableEl);
                placeCaretAtPointOrEnd(editableEl,e.clientX,e.clientY);
              } else {
                selectBlock(blockId);
              }
            },
          };
          return;
        }

        if (!clickedOnText) {
          e.preventDefault();
          state.gesture = {
            type: 'block-drag',
            pointerId: e.pointerId,
            container,
            blockEl,
            blockId,
            dragIds: [blockId],
            dragIdSet: new Set([blockId]),
            startX: e.clientX,
            startY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            started: false,
            onClickAction: () => {
              enterEditing(blockId,editableEl);
              placeCaretAtPointOrEnd(editableEl,e.clientX,e.clientY);
            },
          };
          return;
        }

        state.selectedBlocks.clear();
        state.enteredBlockId = null;
        state.internalSel = null;
        state.editingCell = null;
        state.level = 3;
        syncHierarchyDOM();
      },
      true
    );

    // Double-click: reset dividers, OR enter Level 3 cell content editing (Document Pages & Free Canvas)!
    document.addEventListener(
      'dblclick',
      (e) => {
        if (isReadingMode()) return;

        // 1. Reset internal table column widths to equal (Document Pages & Free Canvas)
        const tblColResizer = e.target.closest?.('.ls-tbl-col-resizer');
        if (tblColResizer) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const bid = tblColResizer.dataset.lsTblBlock;
          const b = getBlockObj(bid);
          if (b) {
            delete b.lsColWidths;
            if (typeof schedule === 'function') schedule();
            const isBoard = Boolean(tblColResizer.closest('#studyBlocks.study-board'));
            const blockEl = getBlockEl(bid, isBoard ? getBoardContainer() : getDocContainer());
            const table = blockEl?.querySelector('table.study-table');
            if (table) ensureTableColgroup(table, b);
            requestAnimationFrame(() => {
              if (blockEl) {
                enhanceTableOverlay(
                  blockEl,
                  bid,
                  true,
                  isBoard ? boardState.internalSel : state.internalSel,
                  isBoard ? boardState.editingCell : state.editingCell,
                  { force: true }
                );
              }
            });
          }
          return;
        }

        // 2. Reset internal table row height to auto (Document Pages & Free Canvas)
        const tblRowResizer = e.target.closest?.('.ls-tbl-row-resizer');
        if (tblRowResizer) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const bid = tblRowResizer.dataset.lsTblBlock;
          const ri = Number(tblRowResizer.dataset.lsTblResizeRow);
          const b = getBlockObj(bid);
          if (b && Array.isArray(b.lsRowHeights) && ri >= 0 && ri < b.lsRowHeights.length) {
            b.lsRowHeights[ri] = null;
            if (b.lsRowHeights.every((h) => !h)) delete b.lsRowHeights;
            if (typeof schedule === 'function') schedule();
            const isBoard = Boolean(tblRowResizer.closest('#studyBlocks.study-board'));
            const blockEl = getBlockEl(bid, isBoard ? getBoardContainer() : getDocContainer());
            const table = blockEl?.querySelector('table.study-table');
            if (table) {
              delete table.dataset.lsRowHSig;
              ensureTableRowHeights(table, b);
            }
            requestAnimationFrame(() => {
              if (blockEl) {
                enhanceTableOverlay(
                  blockEl,
                  bid,
                  true,
                  isBoard ? boardState.internalSel : state.internalSel,
                  isBoard ? boardState.editingCell : state.editingCell,
                  { force: true }
                );
              }
            });
          }
          return;
        }

        // 3. Double-click on ANY table cell activates Level 3 cell content editing (Document Pages & Free Canvas!)
        const td = findTableCell(e.target);
        if (td) {
          const blockEl = td.closest('.study-block[data-study-block]');
          const bid = blockEl?.dataset.studyBlock;
          const isBoard = Boolean(blockEl?.closest('#studyBlocks.study-board'));
          const isDoc = Boolean(blockEl?.closest('#studyBlocks.document-drop'));
          if (bid && (isBoard || isDoc)) {
            const coords = parseTableCellCoords(td);
            if (coords) {
              const activeEdit = isBoard ? boardState.editingCell : state.editingCell;
              if (
                activeEdit &&
                activeEdit.blockId === bid &&
                activeEdit.row === coords.row &&
                activeEdit.col === coords.col
              ) {
                // Already editing this cell -> allow native word selection!
                return;
              }
              e.preventDefault();
              e.stopImmediatePropagation();
              activateTableCellEditing(bid, coords.row, coords.col, isBoard, {
                clientX: e.clientX,
                clientY: e.clientY,
              });
              return;
            }
          }
        }

        const container = getDocContainer();
        if (!container || !container.contains(e.target)) return;

        // 4. Reset outer block width to 100%
        const edge = e.target.closest?.('.ls-block-edge');
        if (edge) {
          const b = getBlockObj(edge.dataset.lsEdgeBlock);
          if (b) {
            delete b.lsWidth;
            delete container.dataset.lsLayoutSig;
            if (typeof schedule === 'function') schedule();
            window.__lsStudio?.layoutDocumentRows?.(container);
            syncHierarchyDOM();
          }
          return;
        }

        // 5. Reset multi-column row to equal widths
        const rowResizer = e.target.closest?.('.ls-col-resizer');
        if (rowResizer) {
          const rowEl = rowResizer.closest('.ls-doc-row');
          if (rowEl) {
            rowEl.querySelectorAll('.ls-doc-cell[data-ls-cell-block]').forEach((c) => {
              const b = getBlockObj(c.dataset.lsCellBlock);
              if (b) b.lsColWeight = 1;
            });
            delete container.dataset.lsLayoutSig;
            if (typeof schedule === 'function') schedule();
            window.__lsStudio?.layoutDocumentRows?.(container);
            syncHierarchyDOM();
          }
          return;
        }

        // 6. Double-click inside other composite blocks (mind map / embed) drills immediately
        const blockEl = e.target.closest?.('.study-block[data-study-block]');
        if (!blockEl) return;
        const blockId = blockEl.dataset.studyBlock;
        const kind = classifyBlockKind(blockEl, blockId);
        if (!isCompositeKind(kind) || kind === 'table') return;

        e.preventDefault();
        e.stopImmediatePropagation();
        const mapNodeEl = e.target.closest?.('.map-node[data-map-node]');
        if (kind === 'map' && mapNodeEl) {
          const nid = mapNodeEl.dataset.mapNode.split(':')[1];
          enterBlock(blockId, { kind: 'map-node', blockId, nodeId: nid });
          const textEl = mapNodeEl.querySelector('[data-map-text]');
          if (textEl) {
            enterEditing(blockId, textEl, state.internalSel);
            focusEditableAtEnd(textEl);
          }
        } else {
          enterBlock(blockId, null);
        }
      },
      true
    );

    // Prevent native HTML5 dragstart from hijacking our pointer gesture
    document.addEventListener(
      'dragstart',
      (e) => {
        if (!state.gesture) return;
        if (getAnyStudyContainer()?.contains(e.target)) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    // Enable baseline +Row / +Col table buttons on Document Pages too (and sync lsRowHeights on Free Canvas too!)
    document.addEventListener(
      'click',
      (e) => {
        if (isReadingMode()) return;
        const container = getDocContainer();
        if (!container) return;

        // Block delete × button
        const delBtn = e.target.closest?.('[data-block-remove]');
        if (delBtn && container.contains(delBtn)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          removeDocBlocks([delBtn.dataset.blockRemove]);
          return;
        }

        // Table +Row / +Col buttons on Document Pages
        const addBtn = e.target.closest?.('[data-c15-row], [data-c15-col]');
        if (addBtn && container.contains(addBtn)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const bid = addBtn.dataset.c15Row || addBtn.dataset.c15Col;
          const b = getBlockObj(bid);
          if (!b || !Array.isArray(b.cells) || !b.cells.length) return;
          if (addBtn.dataset.c15Row) {
            b.cells.push(b.cells[0].map(() => ''));
            if (Array.isArray(b.lsRowHeights)) b.lsRowHeights.push(null);
          } else {
            b.cells.forEach((row) => row.push(''));
            if (Array.isArray(b.lsColWidths)) {
              const n = b.cells[0].length;
              b.lsColWidths = Array.from({ length: n }, () => Number((100 / n).toFixed(2)));
            }
          }
          if (typeof schedule === 'function') schedule();
          if (typeof renderStudy === 'function') renderStudy();
          requestAnimationFrame(() => enterBlock(bid, state.internalSel));
          return;
        }

        // Prevent accidental source-open when first-clicking an excerpt block to select it
        const excerptBody = e.target.closest?.('[data-excerpt-body]');
        if (excerptBody && container.contains(excerptBody)) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    // Global pointermove owned strictly by active gesture (+ accurate text-vs-grab hover cursor on simple blocks)
    window.addEventListener('pointerout',e=>{if(textHover&&!textHover.el.contains(e.relatedTarget))clearTextHover()},true);
    window.addEventListener('blur',clearTextHover);
    window.addEventListener(
      'pointermove',
      (e) => {
        const g = state.gesture;
        if (!g) {
          if (isReadingMode() || !getDocContainer()) {clearTextHover();return;}
          updateTextHover(e);
          return;
        }
        if (e.pointerId !== g.pointerId) return;

        if(g.type==='list-reorder'){
          if(!g.started&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<4)return;
          if(!g.started)beginListReorder(g);
          e.preventDefault();e.stopImmediatePropagation();updateListReorder(g,e.clientX,e.clientY);return;
        }
        if(g.type==='container-child-select'){e.preventDefault();updateContainerChildSelect(g,e);return;}
        if (g.type === 'blank-writing') {
          if(Math.hypot(e.clientX-g.startX,e.clientY-g.startY)>=5)g.moved=true;
          return;
        }
        if (g.type === 'table-col-resize') {
          e.preventDefault();
          updateTableColResize(g, e);
          return;
        }
        if (g.type === 'table-row-resize') {
          e.preventDefault();
          updateTableRowResize(g, e);
          return;
        }
        if (g.type === 'table-reorder') {
          e.preventDefault();
          updateTableAxisReorder(g, e);
          return;
        }
        if (g.type === 'table-cell-select') {
          e.preventDefault();
          updateTableCellSelect(g, e);
          return;
        }
        if (g.type === 'board-table-move') {
          e.preventDefault();
          updateBoardTableMove(g, e);
          return;
        }
        if (g.type === 'board-boundary-resize') {
          e.preventDefault();
          updateBoardBoundaryResize(g, e);
          return;
        }
        if (g.type === 'block-edge-resize') {
          e.preventDefault();
          updateBlockEdgeResize(g, e);
          return;
        }
        if (g.type === 'row-col-resize') {
          e.preventDefault();
          updateRowColResize(g, e);
          return;
        }
        if (g.type === 'map-node-drag') {
          e.preventDefault();
          updateMapNodeDrag(g, e);
          return;
        }
        if (g.type === 'block-drag') {
          g.lastX = e.clientX;
          g.lastY = e.clientY;
          if (!g.started) {
            if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < (g.threshold??7)) return;
            beginBlockDrag(g);
          }
          e.preventDefault();
          updateBlockDrag(g);
        }
      },
      true
    );

    // Global pointerup: commit active gesture cleanly
    window.addEventListener(
      'pointerup',
      (e) => {
        const g = state.gesture;
        if (!g || e.pointerId !== g.pointerId) return;
        state.gesture = null;

        if(g.type==='list-reorder'){
          if(g.started){e.preventDefault();e.stopImmediatePropagation();updateListReorder(g,e.clientX,e.clientY);finishListReorder(g,true);}return;
        }
        if(g.type==='container-child-select'){finishContainerChildSelect(g);return;}
        if(g.type==='blank-writing'){
          if(!g.moved && Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<5 &&
             g.container===getDocContainer()&&!isReadingMode()){
            const p=blankWritingTarget(g.container,document.elementFromPoint(e.clientX,e.clientY)||e.target,e.clientX,e.clientY);
            if(p&&p.mode===g.placement.mode&&p.targetId===g.placement.targetId){
              e.preventDefault();e.stopImmediatePropagation();
              focusBlankWritingTarget(p,g.container);
            }
          }
          return;
        }
        if (g.type === 'table-col-resize') {
          finishTableColResize(g);
          return;
        }
        if (g.type === 'table-row-resize') {
          finishTableRowResize(g);
          return;
        }
        if (g.type === 'table-reorder') {
          finishTableAxisReorder(g, true);
          return;
        }
        if (g.type === 'table-cell-select') {
          finishTableCellSelect(g);
          return;
        }
        if (g.type === 'board-table-move') {
          finishBoardTableMove(g);
          return;
        }
        if (g.type === 'board-boundary-resize') {
          finishBoardBoundaryResize(g);
          return;
        }
        if (g.type === 'block-edge-resize') {
          finishBlockEdgeResize(g);
          return;
        }
        if (g.type === 'row-col-resize') {
          finishRowColResize(g);
          return;
        }
        if (g.type === 'map-node-drag') {
          finishMapNodeDrag(g);
          return;
        }
        if (g.type === 'block-drag') {
          if (!g.started) {
            if (typeof g.onClickAction === 'function') g.onClickAction();
            return;
          }
          e.preventDefault();
          e.stopImmediatePropagation();
          if(g.lastX!==e.clientX||g.lastY!==e.clientY){g.lastX=e.clientX;g.lastY=e.clientY;updateBlockDrag(g);}
          finishBlockDrag(g, true);
        }
      },
      true
    );

    // Global pointercancel: cleanly abort active gesture without corrupting layout
    window.addEventListener(
      'pointercancel',
      (e) => {
        const g = state.gesture;
        if (!g || e.pointerId !== g.pointerId) return;
        state.gesture = null;

        if(g.type==='list-reorder')finishListReorder(g,false);
        else if(g.type==='container-child-select')finishContainerChildSelect(g,false);
        else if (g.type === 'table-col-resize') finishTableColResize(g);
        else if (g.type === 'table-row-resize') finishTableRowResize(g);
        else if (g.type === 'table-reorder') finishTableAxisReorder(g, false);
        else if (g.type === 'table-cell-select') finishTableCellSelect(g);
        else if (g.type === 'board-table-move') finishBoardTableMove(g);
        else if (g.type === 'board-boundary-resize') finishBoardBoundaryResize(g);
          else if (g.type === 'block-edge-resize') finishBlockEdgeResize(g);
        else if (g.type === 'row-col-resize') finishRowColResize(g);
        else if (g.type === 'map-node-drag') finishMapNodeDrag(g, false);
        else if (g.type === 'block-drag' && g.started) finishBlockDrag(g, false);
      },
      true
    );

    // Track focusin inside document editable blocks to keep level === 3 accurate
    document.addEventListener(
      'focusin',
      (e) => {
        const container = getDocContainer();
        if (!container || isReadingMode() || !container.contains(e.target)) return;
        if (!e.target.isContentEditable) return;
        const blockEl = e.target.closest?.('.study-block[data-study-block]');
        if (!blockEl) return;
        const blockId = blockEl.dataset.studyBlock;
        const kind = classifyBlockKind(blockEl, blockId);
        state.explicitSelectionId=null;state.containerScope=containerParentFor(blockId)?.id||null;
        state.level = 3;
        state.selectedBlocks.clear();
        if (isCompositeKind(kind)) {
          state.enteredBlockId = blockId;
          if (kind === 'table') {
            const td = findTableCell(e.target);
            const coords = parseTableCellCoords(td);
            if (coords) {
              state.internalSel = { kind: 'table-cell', blockId, row: coords.row, col: coords.col };
              state.editingCell = { blockId, row: coords.row, col: coords.col };
            }
          }
        } else {
          state.enteredBlockId = null;
          state.internalSel = null;
          state.editingCell = null;
        }
        syncHierarchyDOM();
      },
      true
    );

    // Hierarchical keyboard navigation (Escape step-up, Level-aware Backspace/Delete, Enter drill-in, Arrow/Tab nav, Type-to-edit)
    window.addEventListener(
      'keydown',
      (e) => {
        if (isReadingMode()) return;

        // Cancel active drag/resize gesture on Escape (works on BOTH Document Pages & Free Canvas)
        if (e.key === 'Escape' && state.gesture) {
          const g = state.gesture;
          state.gesture = null;
          e.preventDefault();
          e.stopImmediatePropagation();
          if(g.type==='list-reorder')finishListReorder(g,false);
          else if(g.type==='container-child-select')finishContainerChildSelect(g,false);
          else if (g.type === 'block-drag' && g.started) finishBlockDrag(g, false);
          else if (g.type === 'table-reorder') finishTableAxisReorder(g, false);
          else if (g.type === 'table-col-resize') finishTableColResize(g);
          else if (g.type === 'table-row-resize') finishTableRowResize(g);
          else if (g.type === 'table-cell-select') finishTableCellSelect(g);
          else if (g.type === 'board-table-move') finishBoardTableMove(g);
          else if (g.type === 'board-boundary-resize') finishBoardBoundaryResize(g);
          else if (g.type === 'block-edge-resize') finishBlockEdgeResize(g);
          else if (g.type === 'row-col-resize') finishRowColResize(g);
          else if (g.type === 'map-node-drag') finishMapNodeDrag(g, false);
          else setGlobalCursor(null);
          return;
        }

        const container = getDocContainer();
        if (!container) return;

        const active = document.activeElement;
        if (active?.closest?.('.modal, .v18-dialog, .p13-reader, .ls-video-trimbar, .ls-video-surface') || (e.key==='Escape'&&document.querySelector('.ls-video-trimming,.ls-video-trim-pending')) || document.body.classList.contains('ls-video-gesturing')) return;

        const inBlockEditable = Boolean(active && active.isContentEditable && container.contains(active));
        const inOtherInput = Boolean(
          !inBlockEditable && active && (active.matches?.('input, textarea, select') || active.isContentEditable)
        );
        if (inOtherInput) return;

        // Dedicated Canva/LiveDiagram keyboard engine whenever inside an entered Document Page table (Level 2 or 3)!
        if (
          (state.level === 2 || state.level === 3) &&
          state.enteredBlockId &&
          getBlockObj(state.enteredBlockId)?.kind === 'table'
        ) {
          const res = handleEnteredTableKeydown(e, state.enteredBlockId, false);
          if (res === true || res === 'passthrough') return;
        }

        // ESCAPE: always step back one level in the selection hierarchy!
        if (e.key === 'Escape') {
          if (inBlockEditable) state.level = 3;
          if (stepUpLevel()) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
          return;
        }

        // BACKSPACE / DELETE:
        if (e.key === 'Backspace' || e.key === 'Delete') {
          // Level 3 (editing an empty simple text/heading block) -> Notion-style delete empty block
          if (inBlockEditable && e.key === 'Backspace' && !active.closest('td, th, .map-node')) {
            const text = (active.textContent || '').replace(/\u200B/g, '').trim();
            if (!text && !active.querySelector('img, table, svg')) {
              const blockId = active.closest?.('.study-block[data-study-block]')?.dataset.studyBlock;
              const node = currentNode();
              if (blockId && node) {
                const idx = (node.blocks || []).indexOf(blockId);
                let prevId = null;
                for (let i = idx - 1; i >= 0; i--) {
                  const cand = getBlockObj(node.blocks[i]);
                  if (cand && !cand.lsContainerAnchor) { prevId = node.blocks[i]; break; }
                }
                e.preventDefault();
                e.stopImmediatePropagation();
                removeDocBlocks([blockId], { focusPrevId: prevId });
              }
            }
            return;
          }

          if (inBlockEditable) return;

          // Level 2 (internal component selected: mind-map node)
          if (state.level === 2 && state.internalSel) {
            if (deleteInternalSelection()) {
              e.preventDefault();
              e.stopImmediatePropagation();
            }
            return;
          }

          // Level 1 (one or more blocks selected)
          if (state.level === 1 && state.selectedBlocks.size) {
            e.preventDefault();
            e.stopImmediatePropagation();
            removeDocBlocks([...state.selectedBlocks]);
            return;
          }
        }

        if (inBlockEditable) return;

        // ENTER: drill into a selected container or Level-1 block
        if (e.key === 'Enter' && state.level === 1 && state.selectedBlocks.size) {
          const exact = selectedExplicitGroup();
          if (exact) {
            const node = currentNode(), api = window.__lsStudio;
            const children = api?.groupChildren?.(exact, explicitGroupList(), node?.blocks || []).filter(c => c.id !== exact.anchorId) || [];
            e.preventDefault();
            if (children.length === 1 && !children[0].group && api?.writingContainerForBlock?.(node, children[0].id, getBlockObj)?.id === exact.id) {
              const ed = getBlockEl(children[0].id, container)?.querySelector('[contenteditable="true"]');
              if (ed) { enterEditing(children[0].id, ed); focusEditableAtEnd(ed); }
            } else if (children.length) {
              selectContainerChildren(exact, children[0].ids);
            } else {
              focusBlankWritingTarget({ mode: 'region-blank', targetId: exact.anchorId || exact.ids.at(-1), groupId: exact.id }, container);
            }
            return;
          }
          if (state.selectedBlocks.size === 1) {
            const [onlyId] = [...state.selectedBlocks];
            const blockEl = getBlockEl(onlyId, container);
            const kind = classifyBlockKind(blockEl, onlyId);
            e.preventDefault();
            if (kind === 'table') {
              enterBlock(onlyId, { kind: 'table-cell', blockId: onlyId, row: 0, col: 0 });
            } else if (isCompositeKind(kind)) {
              enterBlock(onlyId, null);
            } else {
              const ed = blockEl?.querySelector('[contenteditable="true"]');
              if (ed) {
                enterEditing(onlyId, ed);
                focusEditableAtEnd(ed);
              }
            }
            return;
          }
        }

        // ARROW UP / DOWN: navigate Level-1 block selection cleanly
        if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && state.level === 1 && state.selectedBlocks.size === 1) {
          const ordered = [...container.querySelectorAll('.study-block[data-study-block]')].map(
            (el) => el.dataset.studyBlock
          );
          const [onlyId] = [...state.selectedBlocks];
          const idx = ordered.indexOf(onlyId);
          if (idx >= 0) {
            const nextIdx = e.key === 'ArrowUp' ? Math.max(0, idx - 1) : Math.min(ordered.length - 1, idx + 1);
            if (nextIdx !== idx) {
              e.preventDefault();
              selectBlock(ordered[nextIdx]);
            }
          }
        }
      },
      true
    );

    // Keep table row handles, row dividers & selection box aligned when typing wraps cell lines
    let tblInputRaf = 0;
    document.addEventListener(
      'input',
      (e) => {
        const td = findTableCell(e.target);
        if (!td || isReadingMode()) return;
        if (tblInputRaf) return;
        tblInputRaf = requestAnimationFrame(() => {
          tblInputRaf = 0;
          syncHierarchyDOM();
        });
      },
      true
    );

    // Keep table overlays aligned on window resize
    window.addEventListener('resize', () => {
      if (state.enteredBlockId) {
        const el = getBlockEl(state.enteredBlockId, getDocContainer());
        if (el && classifyBlockKind(el, state.enteredBlockId) === 'table') {
          enhanceTableOverlay(el, state.enteredBlockId, true, state.internalSel, state.editingCell);
        }
      }
      syncBoardTables();
    });
  }

  function orderedDragIds(container, primaryBlockId) {
    const ordered = [...container.querySelectorAll('.study-block[data-study-block]')].map(
      (el) => el.dataset.studyBlock
    );
    if (state.selectedBlocks.has(primaryBlockId) && state.selectedBlocks.size > 1) {
      return ordered.filter((id) => state.selectedBlocks.has(id));
    }
    return [primaryBlockId];
  }

  // Expose hooks for studio-polish.js layout integration
  window.__lsBlockInteractions = {
    syncHierarchyDOM,
    classifyBlockKind,
    removeDocBlocks,
    ensureTableColgroup,
    ensureTableRowHeights,
    findDocumentPlacement,
    enhanceVideoBlocks,
    recoverBlankDrafts, activateTextPlaceholder, fillVideoPlaceholder,
    selectContainer: id=>{const g=explicitGroupList().find(g=>g.id===id);if(g)selectTextGroup(g.ids,g.id);},
    writeInContainer: id=>{const g=explicitGroupList().find(g=>g.id===id),c=getDocContainer();if(g&&c&&!isReadingMode())focusBlankWritingTarget({mode:'region-blank',targetId:g.anchorId||g.ids.at(-1),groupId:g.id},c);},
    isSpatialDragging: () => document.body.classList.contains('ls-spatial-dragging'),
  };

  initUnifiedInteractions();
})();
