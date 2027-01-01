// ============================================================================
// UNIFIED HYPERLINKING ENGINE (Origin · Destination · Presentation)
// ============================================================================
(function initHyperlinkSystem() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const DEST_TYPES_BY_SOURCE_KIND = {
    pdf: ['whole', 'page', 'page-range', 'text', 'section', 'position'],
    book: ['whole', 'page', 'page-range', 'text', 'section', 'position'],
    textbook: ['whole', 'page', 'page-range', 'text', 'section', 'position'],
    website: ['whole', 'text', 'section', 'position'],
    document: ['whole', 'text', 'section', 'position'],
    video: ['whole', 'timestamp'],
    image: ['whole', 'position']
  };

  const TARGET_TYPE_LABELS = {
    whole: 'Entire source',
    page: 'Single page',
    'page-range': 'Page range',
    text: 'Text passage',
    section: 'Section / heading',
    position: 'Exact position',
    timestamp: 'Video timestamp'
  };

  let activePopoverOrigin = null;
  let activePopoverDraft = null;
  let activePopoverAnchor = null;
  let savedInlineRange = null;
  let pendingAttachPayload = null;
  let sectionsLoadToken = 0;

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTimeSecSimple(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function parseTimeSecInput(raw) {
    const str = String(raw || '').trim();
    if (!str) return 0;
    if (/^\d+$/.test(str)) return Math.max(0, parseInt(str, 10));
    const parts = str.split(':').map(p => parseInt(p, 10));
    if (parts.some(n => !Number.isFinite(n) || n < 0)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }

  function getActiveMapId() {
    if (typeof library !== 'undefined' && library && library.activeId) return library.activeId;
    return '';
  }

  function findNodeByIdSafe(nodeId) {
    if (!nodeId || typeof nodes === 'undefined' || !Array.isArray(nodes)) return null;
    return nodes.find(n => n && n.id === nodeId) || null;
  }

  function getOriginExistingHyperlinkId(originSpec) {
    if (!originSpec) return '';
    if (originSpec.hyperlinkId) return originSpec.hyperlinkId;
    if (originSpec.type === 'node') {
      const n = findNodeByIdSafe(originSpec.nodeId);
      return n?.hyperlinkId || '';
    }
    if (originSpec.type === 'block') {
      const n = findNodeByIdSafe(originSpec.nodeId);
      const blk = n && Array.isArray(n.blocks) ? n.blocks.find(b => b && b.id === originSpec.blockId) : null;
      return blk?.hyperlinkId || '';
    }
    if (originSpec.type === 'attachment') {
      const n = findNodeByIdSafe(originSpec.nodeId);
      if (!n) return '';
      if (originSpec.blockId && Array.isArray(n.blocks)) {
        const blk = n.blocks.find(b => b && b.id === originSpec.blockId);
        const att = blk && Array.isArray(blk.attachments) ? blk.attachments.find(a => a && a.id === originSpec.attId) : null;
        if (att?.hyperlinkId) return att.hyperlinkId;
      }
      const att = Array.isArray(n.attachments) ? n.attachments.find(a => a && a.id === originSpec.attId) : null;
      return att?.hyperlinkId || '';
    }
    if (originSpec.type === 'inline-text' && originSpec.existingAnchor) {
      return originSpec.existingAnchor.getAttribute('data-hlink-id') || '';
    }
    return '';
  }

  function describeOrigin(originSpec) {
    if (!originSpec) return 'Hyperlink';
    if (originSpec.type === 'inline-text') {
      const t = String(originSpec.selectedText || originSpec.existingAnchor?.textContent || '').trim();
      return t ? `Text · “${t.slice(0, 30)}${t.length > 30 ? '…' : ''}”` : 'Selected text';
    }
    if (originSpec.type === 'block') {
      const n = findNodeByIdSafe(originSpec.nodeId);
      const blk = n?.blocks?.find(b => b && b.id === originSpec.blockId);
      const txt = String(blk?.text || blk?.label || blk?.caption || blk?.type || 'Block').trim();
      return `Block · ${txt.slice(0, 28)}`;
    }
    if (originSpec.type === 'attachment') {
      const n = findNodeByIdSafe(originSpec.nodeId);
      const att = n?.attachments?.find(a => a && a.id === originSpec.attId);
      const label = att?.label || att?.name || (att?.type === 'icon' ? 'Icon' : att?.type === 'sticker' ? 'Sticker' : 'Attachment');
      return `Object · ${String(label).slice(0, 28)}`;
    }
    if (originSpec.type === 'source') {
      const src = typeof getSourceById === 'function' ? getSourceById(originSpec.sourceId) : null;
      const p = originSpec.sourceLoc?.page ? ` · p. ${originSpec.sourceLoc.page}` : '';
      return src ? `Source · ${src.title.slice(0, 26)}${p}` : 'Source link';
    }
    const n = findNodeByIdSafe(originSpec.nodeId);
    if (!n) return 'Object';
    const label = (n.title || n.media?.caption || n.container?.title || (n.isContainer ? 'Container' : n.isCanvasMedia ? 'Media' : 'Card')).trim();
    return `${n.isContainer ? 'Container' : n.isCanvasMedia ? 'Media' : 'Card'} · ${label.slice(0, 28)}`;
  }

  function syncInlineEditableToModel(editableEl, nodeId) {
    if (!editableEl || !nodeId) return;
    const n = findNodeByIdSafe(nodeId);
    if (!n) return;
    const cleanHtml = typeof sanitizeInlineHTML === 'function' ? sanitizeInlineHTML(editableEl.innerHTML) : editableEl.innerHTML;
    const plain = (editableEl.innerText || editableEl.textContent || '').replace(/\u00a0/g, ' ').trim();
    if (editableEl.hasAttribute('data-edit-title')) {
      n.title = plain;
      n.titleHtml = cleanHtml;
    } else if (editableEl.hasAttribute('data-edit-sub')) {
      n.subtitle = plain;
      n.subtitleHtml = cleanHtml;
    } else if (editableEl.hasAttribute('data-note-line-body')) {
      const lineIdx = Number(editableEl.getAttribute('data-note-line-idx'));
      if (Number.isInteger(lineIdx) && lineIdx >= 0) {
        if (!Array.isArray(n.noteHtmlLines)) n.noteHtmlLines = [];
        n.noteHtmlLines[lineIdx] = cleanHtml;
        const lines = String(n.note || '').split('\n');
        lines[lineIdx] = plain;
        n.note = lines.join('\n');
      }
    } else if (editableEl.hasAttribute('data-textbox-editor')) {
      const blockId = editableEl.getAttribute('data-block-id') || editableEl.closest('[data-inner-block]')?.getAttribute('data-inner-block') || '';
      const blk = Array.isArray(n.blocks) ? n.blocks.find(b => b && b.id === blockId) : null;
      if (blk) {
        blk.text = plain;
        blk.html = cleanHtml;
      }
    }
    if (typeof persist === 'function') persist();
  }

  function applyHyperlinkIdToOrigin(originSpec, hlinkId) {
    if (!originSpec || !hlinkId) return false;
    if (originSpec.type === 'source') {
      if (typeof window.refreshSourceReaderIndex === 'function') window.refreshSourceReaderIndex();
      return true;
    }
    if (originSpec.type === 'inline-text') {
      const existingAnchor = originSpec.existingAnchor && document.contains(originSpec.existingAnchor)
        ? originSpec.existingAnchor
        : null;
      if (existingAnchor) {
        existingAnchor.setAttribute('href', `#hlink:${hlinkId}`);
        existingAnchor.setAttribute('data-hlink-id', hlinkId);
        existingAnchor.classList.add('inline-hlink');
        const ed = existingAnchor.closest('[contenteditable="true"], [data-edit-title], [data-edit-sub], [data-note-line-body], [data-textbox-editor]');
        if (ed) syncInlineEditableToModel(ed, originSpec.nodeId);
        return true;
      }
      const range = originSpec.range || savedInlineRange;
      if (range && !range.collapsed) {
        const editable = originSpec.editableEl && document.contains(originSpec.editableEl)
          ? originSpec.editableEl
          : (range.commonAncestorContainer?.nodeType === 1
            ? range.commonAncestorContainer.closest('[contenteditable="true"]')
            : range.commonAncestorContainer?.parentElement?.closest('[contenteditable="true"]'));
        if (editable) {
          try {
            const a = document.createElement('a');
            a.setAttribute('href', `#hlink:${hlinkId}`);
            a.setAttribute('data-hlink-id', hlinkId);
            a.className = 'inline-hlink';
            const frag = range.extractContents();
            // Unwrap nested inline-hlink tags inside selection
            frag.querySelectorAll('a.inline-hlink, a[data-hlink-id]').forEach(oldA => {
              const p = oldA.parentNode;
              while (oldA.firstChild) p.insertBefore(oldA.firstChild, oldA);
              oldA.remove();
            });
            a.appendChild(frag);
            range.insertNode(a);
            const sel = window.getSelection();
            if (sel) {
              sel.removeAllRanges();
              const nextR = document.createRange();
              nextR.selectNodeContents(a);
              sel.addRange(nextR);
            }
            syncInlineEditableToModel(editable, originSpec.nodeId);
            return true;
          } catch (_) {
            // Fall through if DOM changed
          }
        }
      }
      return false;
    }

    const n = findNodeByIdSafe(originSpec.nodeId);
    if (!n) return false;
    if (typeof snapshot === 'function') snapshot();
    if (originSpec.type === 'node') {
      n.hyperlinkId = hlinkId;
    } else if (originSpec.type === 'block') {
      const blk = Array.isArray(n.blocks) ? n.blocks.find(b => b && b.id === originSpec.blockId) : null;
      if (!blk) return false;
      blk.hyperlinkId = hlinkId;
    } else if (originSpec.type === 'attachment') {
      let att = null;
      if (originSpec.blockId && Array.isArray(n.blocks)) {
        const blk = n.blocks.find(b => b && b.id === originSpec.blockId);
        att = blk && Array.isArray(blk.attachments) ? blk.attachments.find(a => a && a.id === originSpec.attId) : null;
      }
      if (!att && Array.isArray(n.attachments)) {
        att = n.attachments.find(a => a && a.id === originSpec.attId) || null;
      }
      if (!att) return false;
      att.hyperlinkId = hlinkId;
    }
    if (typeof persist === 'function') persist();
    if (typeof render === 'function') render();
    if (typeof syncToolbar === 'function') syncToolbar();
    syncHyperlinkToolbarButtons();
    return true;
  }

  function unwrapInlineAnchor(anchorEl, nodeId) {
    if (!anchorEl || !anchorEl.parentNode) return;
    const editable = anchorEl.closest('[contenteditable="true"], [data-edit-title], [data-edit-sub], [data-note-line-body], [data-textbox-editor]');
    const parent = anchorEl.parentNode;
    while (anchorEl.firstChild) parent.insertBefore(anchorEl.firstChild, anchorEl);
    anchorEl.remove();
    if (editable && nodeId) {
      syncInlineEditableToModel(editable, nodeId);
    }
  }

  function removeHyperlinkFromOrigin(originSpec, hlinkId) {
    const id = hlinkId || getOriginExistingHyperlinkId(originSpec);
    if (!id) return false;
    let mutatedWorkspace = false;

    if (originSpec && originSpec.type === 'inline-text') {
      const anchor = originSpec.existingAnchor && document.contains(originSpec.existingAnchor)
        ? originSpec.existingAnchor
        : document.querySelector(`a.inline-hlink[data-hlink-id="${CSS.escape(id)}"]`);
      if (anchor) {
        const cardEl = anchor.closest('.node[data-id]');
        const nid = originSpec.nodeId || cardEl?.getAttribute('data-id') || '';
        unwrapInlineAnchor(anchor, nid);
        mutatedWorkspace = true;
      }
      // Also scrub from stored HTML in case node isn't currently editing
      if (typeof nodes !== 'undefined' && Array.isArray(nodes)) {
        const re = new RegExp(`<a\\b[^>]*data-hlink-id="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([\\s\\S]*?)<\\/a>`, 'gi');
        for (const n of nodes) {
          if (!n) continue;
          if (typeof n.titleHtml === 'string' && re.test(n.titleHtml)) { n.titleHtml = n.titleHtml.replace(re, '$1'); mutatedWorkspace = true; }
          if (typeof n.subtitleHtml === 'string' && re.test(n.subtitleHtml)) { n.subtitleHtml = n.subtitleHtml.replace(re, '$1'); mutatedWorkspace = true; }
          if (Array.isArray(n.noteHtmlLines)) {
            n.noteHtmlLines = n.noteHtmlLines.map(line => (typeof line === 'string' && re.test(line) ? (mutatedWorkspace = true, line.replace(re, '$1')) : line));
          }
          if (Array.isArray(n.blocks)) {
            for (const b of n.blocks) {
              if (b && typeof b.html === 'string' && re.test(b.html)) { b.html = b.html.replace(re, '$1'); mutatedWorkspace = true; }
            }
          }
        }
      }
    } else if (typeof nodes !== 'undefined' && Array.isArray(nodes)) {
      if (typeof snapshot === 'function') snapshot();
      for (const n of nodes) {
        if (!n) continue;
        if (n.hyperlinkId === id) { delete n.hyperlinkId; mutatedWorkspace = true; }
        if (Array.isArray(n.blocks)) {
          for (const b of n.blocks) {
            if (b && b.hyperlinkId === id) { delete b.hyperlinkId; mutatedWorkspace = true; }
            if (b && Array.isArray(b.attachments)) {
              for (const a of b.attachments) {
                if (a && a.hyperlinkId === id) { delete a.hyperlinkId; mutatedWorkspace = true; }
              }
            }
          }
        }
        if (Array.isArray(n.attachments)) {
          for (const a of n.attachments) {
            if (a && a.hyperlinkId === id) { delete a.hyperlinkId; mutatedWorkspace = true; }
          }
        }
      }
    }

    if (typeof deleteHyperlink === 'function') deleteHyperlink(id);
    if (mutatedWorkspace) {
      if (typeof persist === 'function') persist();
      if (typeof render === 'function') render();
      if (typeof syncToolbar === 'function') syncToolbar();
    }
    if (typeof window.refreshSourceReaderIndex === 'function') window.refreshSourceReaderIndex();
    syncHyperlinkToolbarButtons();
    return true;
  }

  // --------------------------------------------------------------------------
  // HYPERLINK ACTIVATION (Navigation)
  // --------------------------------------------------------------------------
  function openExternalUrlSafely(url) {
    const clean = String(url || '').trim();
    if (!clean) return;
    const a = document.createElement('a');
    a.href = clean;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function flashWorkspaceArrival(nodeId, blockId) {
    if (!nodeId) return;
    const targetEl = blockId
      ? (document.querySelector(`.node[data-id="${CSS.escape(nodeId)}"] [data-inner-block="${CSS.escape(blockId)}"]`)
        || document.querySelector(`.node[data-id="${CSS.escape(nodeId)}"]`))
      : document.querySelector(`.node[data-id="${CSS.escape(nodeId)}"]`);
    if (!targetEl) return;
    targetEl.classList.remove('is-hlink-arrival');
    void targetEl.offsetWidth;
    targetEl.classList.add('is-hlink-arrival');
    window.setTimeout(() => targetEl.classList.remove('is-hlink-arrival'), 1600);
  }

  function activateHyperlink(hlinkId, opts = {}) {
    if (!hlinkId || typeof getHyperlinkById !== 'function') return false;
    const hlink = getHyperlinkById(hlinkId);
    if (!hlink || !hlink.destination) {
      if (typeof showToast === 'function') showToast('Linked destination is no longer available');
      return false;
    }
    const d = hlink.destination;

    if (d.kind === 'url') {
      openExternalUrlSafely(d.url);
      return true;
    }

    if (d.kind === 'workspace') {
      const targetMapId = d.mapId || getActiveMapId();
      const maps = typeof library !== 'undefined' && Array.isArray(library?.maps) ? library.maps : [];
      const targetMap = maps.find(m => m && m.id === targetMapId);
      if (!targetMap) {
        if (typeof showToast === 'function') showToast('Linked workspace not found');
        return false;
      }
      // Close Studio Home overlay if currently showing
      const studioHomeEl = document.getElementById('studio-home');
      if (studioHomeEl && studioHomeEl.classList.contains('open') && typeof closeStudioHome === 'function') {
        closeStudioHome();
      }
      const needSwitch = getActiveMapId() !== targetMap.id;
      const wasUseMode = typeof isWorkspaceUseMode === 'function' ? isWorkspaceUseMode() : false;
      if (needSwitch && typeof window.closeFocusPdfPopup === 'function') {
        window.closeFocusPdfPopup();
      }
      if (needSwitch && typeof activateMap === 'function') {
        activateMap(targetMap.id, true);
        if (wasUseMode && typeof setWorkspaceUseMode === 'function') {
          setWorkspaceUseMode(true);
        }
      }
      if (d.nodeId) {
        requestAnimationFrame(() => {
          const targetNode = findNodeByIdSafe(d.nodeId);
          if (!targetNode) {
            if (typeof showToast === 'function') showToast('Linked object was moved or deleted');
            return;
          }
          if (typeof isPageMode === 'function' && isPageMode() && typeof positions !== 'undefined' && positions[d.nodeId]) {
            const p = positions[d.nodeId];
            const bounds = typeof getPageScrollBounds === 'function' ? getPageScrollBounds() : null;
            const scale = (typeof pan !== 'undefined' && pan.scale) ? pan.scale : 1;
            const desiredY = 84 - p.y * scale;
            const targetY = bounds
              ? Math.max(bounds.minPanY, Math.min(bounds.maxPanY, desiredY))
              : desiredY;
            if (typeof pan !== 'undefined' && typeof updateStageTransform === 'function') {
              const startY = pan.y;
              const delta = targetY - startY;
              const t0 = performance.now();
              const dur = 320;
              const step = (now) => {
                const u = Math.min(1, (now - t0) / dur);
                const ease = 1 - Math.pow(1 - u, 3);
                pan.y = startY + delta * ease;
                if (typeof syncPageScrollTarget === 'function') syncPageScrollTarget(pan.y);
                updateStageTransform();
                if (u < 1) requestAnimationFrame(step);
              };
              if (Math.abs(delta) > 1) requestAnimationFrame(step);
            }
          } else if (typeof ensureVisible === 'function') {
            ensureVisible(d.nodeId, { smooth: true, duration: 280 });
          }
          window.setTimeout(() => flashWorkspaceArrival(d.nodeId, d.blockId), 180);
        });
      } else if (needSwitch && typeof showToast === 'function') {
        showToast(`Opened ${targetMap.name || 'workspace'}`);
      }
      return true;
    }

    if (d.kind === 'source') {
      if (typeof window.openSourceWithHyperlink === 'function') {
        window.openSourceWithHyperlink(hlink, opts);
        return true;
      }
      if (typeof window.openSourceAtLocation === 'function') {
        window.openSourceAtLocation(d.sourceId, { page: d.page || 1, timeSec: d.timeSec });
        return true;
      }
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // HYPERLINK POPOVER (Origin -> Destination + Presentation)
  // --------------------------------------------------------------------------
  function getPopoverEl() {
    return document.getElementById('hyperlink-popover');
  }

  function closeHyperlinkPopover() {
    const pop = getPopoverEl();
    if (pop) {
      pop.hidden = true;
      pop.innerHTML = '';
    }
    activePopoverOrigin = null;
    activePopoverDraft = null;
    activePopoverAnchor = null;
    savedInlineRange = null;
    syncHyperlinkToolbarButtons();
  }

  function positionPopoverNearAnchor(pop, anchorEl) {
    if (!pop) return;
    const pad = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const popRect = pop.getBoundingClientRect();
    let left = Math.round((vw - popRect.width) / 2);
    let top = Math.round(Math.min(vh - popRect.height - pad, 96));

    if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
      const r = anchorEl.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) {
        left = r.left + r.width / 2 - popRect.width / 2;
        top = r.bottom + 8;
        if (top + popRect.height > vh - pad) {
          top = r.top - popRect.height - 8;
        }
      }
    }
    left = Math.max(pad, Math.min(vw - popRect.width - pad, left));
    top = Math.max(pad, Math.min(vh - popRect.height - pad, top));
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function makeInitialDraft(originSpec, existingHlink) {
    if (existingHlink) {
      return {
        existingId: existingHlink.id,
        label: existingHlink.label || '',
        destKind: existingHlink.destination?.kind || 'source',
        sourceId: existingHlink.destination?.sourceId || '',
        targetType: existingHlink.destination?.targetType || 'whole',
        page: existingHlink.destination?.page || 1,
        pageEnd: existingHlink.destination?.pageEnd || existingHlink.destination?.page || 1,
        quote: existingHlink.destination?.quote || '',
        section: existingHlink.destination?.section || '',
        posX: existingHlink.destination?.posX ?? 0.5,
        posY: existingHlink.destination?.posY ?? 0.35,
        timeSec: existingHlink.destination?.timeSec ?? 0,
        lines18: existingHlink.destination?.lines18 || null,
        mapId: existingHlink.destination?.mapId || getActiveMapId(),
        nodeId: existingHlink.destination?.nodeId || '',
        blockId: existingHlink.destination?.blockId || '',
        url: existingHlink.destination?.url || '',
        presMode: existingHlink.presentation?.mode || 'normal',
        selectedPagesText: Array.isArray(existingHlink.presentation?.selectedPages)
          ? (typeof formatPageSelectionSpec === 'function' ? formatPageSelectionSpec(existingHlink.presentation.selectedPages) : existingHlink.presentation.selectedPages.join(', '))
          : '',
        savedView: existingHlink.presentation?.mode === 'saved-view'
          ? {
              page: existingHlink.presentation.page || existingHlink.destination?.page || 1,
              zoom: existingHlink.presentation.zoom || 1,
              scrollXRatio: existingHlink.presentation.scrollXRatio || 0,
              scrollYRatio: existingHlink.presentation.scrollYRatio || 0
            }
          : null,
        wsSearch: ''
      };
    }

    const allSources = typeof getSources === 'function' ? getSources() : [];
    const readerSrcId = typeof window.getActiveReaderSourceId === 'function' ? window.getActiveReaderSourceId() : '';
    const defaultSrc = (readerSrcId && allSources.find(s => s.id === readerSrcId && s.id !== originSpec?.sourceId))
      || allSources.find(s => s.id !== originSpec?.sourceId)
      || allSources[0]
      || null;

    return {
      existingId: '',
      label: '',
      destKind: defaultSrc ? 'source' : 'workspace',
      sourceId: defaultSrc ? defaultSrc.id : '',
      targetType: 'whole',
      page: 1,
      pageEnd: 1,
      quote: '',
      section: '',
      posX: 0.5,
      posY: 0.35,
      timeSec: 0,
      lines18: null,
      mapId: getActiveMapId(),
      nodeId: '',
      blockId: '',
      url: '',
      presMode: 'normal',
      selectedPagesText: '',
      savedView: null,
      wsSearch: ''
    };
  }

  function getNodesForMap(mapId) {
    if (typeof library === 'undefined' || !Array.isArray(library?.maps)) return [];
    const targetMap = library.maps.find(m => m && m.id === mapId);
    if (!targetMap) return [];
    const list = (library.activeId === targetMap.id && typeof nodes !== 'undefined' && Array.isArray(nodes))
      ? nodes
      : (Array.isArray(targetMap.nodes) ? targetMap.nodes : []);
    return list.filter(n => n && !n.isPageRoot);
  }

  function getNodeKindLabel(n) {
    if (!n) return 'Card';
    if (n.isContainer) return 'Container';
    if (n.isCanvasMedia) return n.media?.type === 'video' ? 'Video' : n.media?.type === 'pdf' ? 'PDF' : 'Media';
    if (n.blockType === 'heading' || n.headingLevel) return 'Heading';
    if (n.linkUrl) return 'Link card';
    if (n.sourceRef) return 'Source ref';
    return 'Card';
  }

  function renderHyperlinkPopover() {
    const pop = getPopoverEl();
    if (!pop || !activePopoverOrigin || !activePopoverDraft) return;
    const d = activePopoverDraft;
    const isEditing = Boolean(d.existingId);
    const originTitle = describeOrigin(activePopoverOrigin);
    const sources = typeof getSources === 'function' ? getSources() : [];
    const selectedSrc = sources.find(s => s.id === d.sourceId) || sources[0] || null;
    if (selectedSrc && d.sourceId !== selectedSrc.id) d.sourceId = selectedSrc.id;

    const srcKind = selectedSrc?.kind || 'pdf';
    const allowedTargets = DEST_TYPES_BY_SOURCE_KIND[srcKind] || ['whole'];
    if (!allowedTargets.includes(d.targetType)) d.targetType = allowedTargets[0];

    const supportsSelectedPages = srcKind === 'pdf' || srcKind === 'book' || srcKind === 'textbook';
    const supportsSavedView = srcKind !== 'video';
    const supportsCleanReader = Boolean(selectedSrc) && (srcKind === 'pdf' || srcKind === 'book' || srcKind === 'textbook' || srcKind === 'document');
    if (d.presMode === 'selected-pages' && !supportsSelectedPages) d.presMode = 'normal';
    if (d.presMode === 'saved-view' && !supportsSavedView) d.presMode = 'normal';
    if ((d.presMode === 'focus-popup' || d.presMode === 'focus-peek' || d.presMode === 'focus-dropdown' || d.presMode === 'focus-sidebar') && !supportsCleanReader) {
      d.presMode = 'normal';
    }

    const maps = typeof library !== 'undefined' && Array.isArray(library?.maps) ? library.maps : [];
    const currentMapId = getActiveMapId();

    let bodyHtml = '';

    if (d.destKind === 'source') {
      if (!sources.length) {
        bodyHtml = `
          <div class="hlink-empty">
            <div class="hlink-empty-title">No sources in library yet</div>
            <div class="hlink-empty-sub">Add a PDF, document, website, image, or video to the Source Library to link directly into it.</div>
          </div>`;
      } else {
        const srcOptions = sources.map(s => {
          const kindTag = (typeof SOURCE_KIND_SINGULAR !== 'undefined' && SOURCE_KIND_SINGULAR[s.kind]) || s.kind || 'Source';
          return `<option value="${escHtml(s.id)}" ${s.id === d.sourceId ? 'selected' : ''}>${escHtml(s.title)} (${escHtml(kindTag)})</option>`;
        }).join('');

        const targetOptions = allowedTargets.map(tt =>
          `<option value="${escHtml(tt)}" ${tt === d.targetType ? 'selected' : ''}>${escHtml(TARGET_TYPE_LABELS[tt] || tt)}</option>`
        ).join('');

        let detailFields = '';
        const maxPg = Math.max(1, Number(selectedSrc?.pageCount) || 999);
        if (d.targetType === 'page') {
          detailFields = `
            <div class="hlink-row hlink-row-inline">
              <label class="hlink-field">
                <span class="hlink-label">Page</span>
                <input type="number" class="hlink-input" data-hl-field="page" min="1" max="${maxPg}" value="${Math.max(1, Number(d.page) || 1)}">
              </label>
              <span class="hlink-hint">of ${maxPg < 999 ? maxPg : '?'}</span>
            </div>`;
        } else if (d.targetType === 'page-range') {
          detailFields = `
            <div class="hlink-row hlink-row-split">
              <label class="hlink-field">
                <span class="hlink-label">From page</span>
                <input type="number" class="hlink-input" data-hl-field="page" min="1" max="${maxPg}" value="${Math.max(1, Number(d.page) || 1)}">
              </label>
              <label class="hlink-field">
                <span class="hlink-label">To page</span>
                <input type="number" class="hlink-input" data-hl-field="pageEnd" min="1" max="${maxPg}" value="${Math.max(Number(d.page) || 1, Number(d.pageEnd) || 1)}">
              </label>
            </div>`;
        } else if (d.targetType === 'text') {
          detailFields = `
            <div class="hlink-row">
              <label class="hlink-field">
                <span class="hlink-label">Passage text (navigates to start)</span>
                <input type="text" class="hlink-input" data-hl-field="quote" value="${escHtml(d.quote)}" placeholder="Paste phrase or pick directly in reader…">
              </label>
            </div>
            ${supportsSelectedPages ? `
              <div class="hlink-row hlink-row-inline">
                <label class="hlink-field hlink-field-sm">
                  <span class="hlink-label">Page (optional)</span>
                  <input type="number" class="hlink-input" data-hl-field="page" min="1" max="${maxPg}" value="${Number(d.page) || ''}" placeholder="Any">
                </label>
                <button type="button" class="hlink-subtle-btn" data-hl-action="pick-in-reader" data-hl-pick-mode="text">Select in reader →</button>
              </div>` : `
              <div class="hlink-row">
                <button type="button" class="hlink-subtle-btn" data-hl-action="pick-in-reader" data-hl-pick-mode="text">Select passage in reader →</button>
              </div>`}`;
        } else if (d.targetType === 'section') {
          detailFields = `
            <div class="hlink-row">
              <label class="hlink-field">
                <span class="hlink-label">Document section or heading</span>
                <input type="text" class="hlink-input" data-hl-field="section" value="${escHtml(d.section)}" placeholder="Chapter or heading title…">
              </label>
              <div class="hlink-section-list" id="hlink-section-suggestions" data-source-id="${escHtml(d.sourceId)}">
                <span class="hlink-hint">Scanning headings…</span>
              </div>
            </div>`;
        } else if (d.targetType === 'position') {
          const pct = Math.round((Number(d.posY) || 0) * 100);
          detailFields = `
            <div class="hlink-row hlink-row-between">
              <div class="hlink-pos-readout">
                ${supportsSelectedPages ? `Page ${Math.max(1, Number(d.page) || 1)} · ` : ''}${pct}% from top
              </div>
              <button type="button" class="hlink-subtle-btn" data-hl-action="pick-in-reader" data-hl-pick-mode="position">Place marker in reader →</button>
            </div>`;
        } else if (d.targetType === 'timestamp') {
          detailFields = `
            <div class="hlink-row hlink-row-inline">
              <label class="hlink-field">
                <span class="hlink-label">Timestamp (mm:ss)</span>
                <input type="text" class="hlink-input" data-hl-field="timeSec" value="${escHtml(formatTimeSecSimple(d.timeSec))}" placeholder="0:00">
              </label>
              <button type="button" class="hlink-subtle-btn" data-hl-action="pick-in-reader" data-hl-pick-mode="timestamp">Pick in video →</button>
            </div>`;
        }

        // Presentation section
        let presDetail = '';
        if (d.presMode === 'selected-pages' && supportsSelectedPages) {
          const parsedPages = typeof parsePageSelectionSpec === 'function' ? parsePageSelectionSpec(d.selectedPagesText, maxPg) : [];
          presDetail = `
            <div class="hlink-pres-detail">
              <input type="text" class="hlink-input" data-hl-field="selectedPagesText" value="${escHtml(d.selectedPagesText)}" placeholder="e.g. 2, 5-7, 12">
              <div class="hlink-hint">${parsedPages.length ? `Shows ${parsedPages.length} ${parsedPages.length === 1 ? 'page' : 'pages'} (${formatPageSelectionSpec(parsedPages)}) with option to open full PDF` : 'Enter single pages or ranges separated by commas'}</div>
            </div>`;
        } else if (d.presMode === 'saved-view' && supportsSavedView) {
          const sv = d.savedView;
          const readerMatches = typeof window.getActiveReaderSourceId === 'function' && window.getActiveReaderSourceId() === d.sourceId;
          presDetail = `
            <div class="hlink-pres-detail hlink-row-between">
              <div class="hlink-pos-readout">
                ${sv ? `Captured · ${supportsSelectedPages ? `p. ${sv.page || 1} · ` : ''}${Math.round((sv.zoom || 1) * 100)}% zoom` : 'No view framed yet'}
              </div>
              <div class="hlink-inline-actions">
                ${readerMatches ? `<button type="button" class="hlink-subtle-btn" data-hl-action="capture-current-view">Capture current view</button>` : ''}
                <button type="button" class="hlink-subtle-btn" data-hl-action="pick-in-reader" data-hl-pick-mode="saved-view">Frame in reader →</button>
              </div>
            </div>`;
        } else if (d.presMode === 'focus-popup' && supportsCleanReader) {
          presDetail = `
            <div class="hlink-pres-detail">
              <div class="hlink-hint">Frameless, resizable floating window showing only the scrollable document and an exit button.</div>
            </div>`;
        } else if (d.presMode === 'focus-peek' && supportsCleanReader) {
          presDetail = `
            <div class="hlink-pres-detail">
              <div class="hlink-hint">Sleek reading block that pops out directly beside the pressed button — scrollable document only.</div>
            </div>`;
        } else if (d.presMode === 'focus-dropdown' && supportsCleanReader) {
          presDetail = `
            <div class="hlink-pres-detail">
              <div class="hlink-hint">Unfolds a sleek scrollable reading panel directly underneath the pressed button — no extra chrome.</div>
            </div>`;
        } else if (d.presMode === 'focus-sidebar' && supportsCleanReader) {
          presDetail = `
            <div class="hlink-pres-detail">
              <div class="hlink-hint">Minimalistic full-height reading sheet docked cleanly along the right edge — just scrollable pages and ×.</div>
            </div>`;
        }

        bodyHtml = `
          <div class="hlink-row">
            <label class="hlink-field">
              <span class="hlink-label">Source</span>
              <select class="hlink-select" data-hl-field="sourceId">${srcOptions}</select>
            </label>
          </div>
          <div class="hlink-row hlink-row-between-end">
            <label class="hlink-field hlink-field-grow">
              <span class="hlink-label">Destination</span>
              <select class="hlink-select" data-hl-field="targetType">${targetOptions}</select>
            </label>
            <button type="button" class="hlink-ghost-btn" data-hl-action="pick-in-reader" data-hl-pick-mode="auto" title="Open source reader to choose location visually">Pick in reader</button>
          </div>
          ${detailFields}
          <div class="hlink-divider"></div>
          <div class="hlink-row">
            <span class="hlink-label">How it opens</span>
            <div class="hlink-seg" role="radiogroup" aria-label="Presentation mode">
              <button type="button" class="hlink-seg-btn ${d.presMode === 'normal' ? 'is-active' : ''}" data-hl-pres="normal">Normal</button>
              ${supportsCleanReader ? `<button type="button" class="hlink-seg-btn ${d.presMode === 'focus-peek' ? 'is-active' : ''}" data-hl-pres="focus-peek">Beside</button>` : ''}
              ${supportsCleanReader ? `<button type="button" class="hlink-seg-btn ${d.presMode === 'focus-dropdown' ? 'is-active' : ''}" data-hl-pres="focus-dropdown">Dropdown</button>` : ''}
              ${supportsCleanReader ? `<button type="button" class="hlink-seg-btn ${d.presMode === 'focus-popup' ? 'is-active' : ''}" data-hl-pres="focus-popup">Clean popup</button>` : ''}
              ${supportsCleanReader ? `<button type="button" class="hlink-seg-btn ${d.presMode === 'focus-sidebar' ? 'is-active' : ''}" data-hl-pres="focus-sidebar">Clean sidebar</button>` : ''}
              ${supportsSelectedPages ? `<button type="button" class="hlink-seg-btn ${d.presMode === 'selected-pages' ? 'is-active' : ''}" data-hl-pres="selected-pages">Selected pages</button>` : ''}
              ${supportsSavedView ? `<button type="button" class="hlink-seg-btn ${d.presMode === 'saved-view' ? 'is-active' : ''}" data-hl-pres="saved-view">Saved view</button>` : ''}
            </div>
            ${presDetail}
          </div>`;
      }
    } else if (d.destKind === 'workspace') {
      const mapOptions = maps.map(m => {
        const modeName = m.mode === 'page' ? 'Page' : (m.mode === 'freeform' ? 'Canvas' : 'Mind Map');
        const curTag = m.id === currentMapId ? ' · Current' : '';
        return `<option value="${escHtml(m.id)}" ${m.id === d.mapId ? 'selected' : ''}>${escHtml(m.name || 'Untitled')} (${modeName}${curTag})</option>`;
      }).join('');

      const targetNodes = getNodesForMap(d.mapId);
      const q = String(d.wsSearch || '').trim().toLowerCase();
      const filtered = targetNodes.filter(n => {
        if (activePopoverOrigin.type === 'node' && n.id === activePopoverOrigin.nodeId && d.mapId === currentMapId) return false;
        if (!q) return true;
        const text = `${n.title || ''} ${n.subtitle || ''} ${n.media?.caption || ''} ${n.container?.title || ''} ${getNodeKindLabel(n)}`.toLowerCase();
        return text.includes(q);
      });

      const itemsHtml = [
        `<button type="button" class="hlink-ws-item ${!d.nodeId ? 'is-selected' : ''}" data-hl-ws-node="" data-hl-ws-block="">
          <span class="hlink-ws-item-title">Entire workspace</span>
          <span class="hlink-ws-item-meta">Open root</span>
        </button>`
      ];

      for (const n of filtered.slice(0, 60)) {
        const title = (n.title || n.media?.caption || n.container?.title || 'Untitled object').trim();
        const isSel = d.nodeId === n.id && !d.blockId;
        itemsHtml.push(`
          <button type="button" class="hlink-ws-item ${isSel ? 'is-selected' : ''}" data-hl-ws-node="${escHtml(n.id)}" data-hl-ws-block="">
            <span class="hlink-ws-item-title">${escHtml(title.slice(0, 56))}</span>
            <span class="hlink-ws-item-meta">${escHtml(getNodeKindLabel(n))}</span>
          </button>`);
        // Include named heading/section blocks inside containers or cards
        if (Array.isArray(n.blocks)) {
          for (const b of n.blocks) {
            if (!b || !b.id) continue;
            const bText = String(b.text || b.label || b.caption || '').trim();
            if (!bText || (q && !bText.toLowerCase().includes(q))) continue;
            const bKind = b.kind || b.type || '';
            if (!['heading', 'textbox', 'text', 'button', 'callout', 'section'].includes(bKind)) continue;
            const isBSel = d.nodeId === n.id && d.blockId === b.id;
            itemsHtml.push(`
              <button type="button" class="hlink-ws-item hlink-ws-item-child ${isBSel ? 'is-selected' : ''}" data-hl-ws-node="${escHtml(n.id)}" data-hl-ws-block="${escHtml(b.id)}">
                <span class="hlink-ws-item-title">${escHtml(bText.slice(0, 48))}</span>
                <span class="hlink-ws-item-meta">Block</span>
              </button>`);
          }
        }
      }

      bodyHtml = `
        <div class="hlink-row">
          <label class="hlink-field">
            <span class="hlink-label">Workspace / System</span>
            <select class="hlink-select" data-hl-field="mapId">${mapOptions}</select>
          </label>
        </div>
        <div class="hlink-row">
          <label class="hlink-field">
            <span class="hlink-label">Target object or section</span>
            <input type="search" class="hlink-input" data-hl-field="wsSearch" value="${escHtml(d.wsSearch)}" placeholder="Filter cards, headings, containers, nodes…">
          </label>
          <div class="hlink-ws-list">${itemsHtml.join('')}</div>
        </div>`;
    } else {
      bodyHtml = `
        <div class="hlink-row">
          <label class="hlink-field">
            <span class="hlink-label">External URL or file link</span>
            <input type="url" class="hlink-input" data-hl-field="url" value="${escHtml(d.url)}" placeholder="https://example.com/resource">
          </label>
        </div>`;
    }

    pop.innerHTML = `
      <div class="hlink-pop-head">
        <span class="hlink-pop-origin" title="${escHtml(originTitle)}">${escHtml(originTitle)}</span>
        <button type="button" class="hlink-pop-close" data-hl-action="close" aria-label="Close">×</button>
      </div>
      <div class="hlink-tabs" role="tablist">
        <button type="button" class="hlink-tab ${d.destKind === 'source' ? 'is-active' : ''}" data-hl-tab="source" role="tab">Source</button>
        <button type="button" class="hlink-tab ${d.destKind === 'workspace' ? 'is-active' : ''}" data-hl-tab="workspace" role="tab">Workspace</button>
        <button type="button" class="hlink-tab ${d.destKind === 'url' ? 'is-active' : ''}" data-hl-tab="url" role="tab">URL</button>
      </div>
      <div class="hlink-pop-body">
        ${bodyHtml}
        <div class="hlink-row hlink-row-label">
          <label class="hlink-field">
            <span class="hlink-label">Custom link label (optional)</span>
            <input type="text" class="hlink-input" data-hl-field="label" value="${escHtml(d.label)}" placeholder="Auto-generated from destination">
          </label>
        </div>
      </div>
      <div class="hlink-pop-foot">
        <div class="hlink-pop-foot-left">
          ${isEditing ? `<button type="button" class="hlink-btn hlink-btn-danger" data-hl-action="remove">Remove</button>` : ''}
          ${isEditing ? `<button type="button" class="hlink-btn hlink-btn-ghost" data-hl-action="open">Open ↗</button>` : ''}
        </div>
        <div class="hlink-pop-foot-right">
          <button type="button" class="hlink-btn hlink-btn-ghost" data-hl-action="close">Cancel</button>
          <button type="button" class="hlink-btn hlink-btn-primary" data-hl-action="save">${isEditing ? 'Update' : 'Link'}</button>
        </div>
      </div>`;

    pop.hidden = false;
    positionPopoverNearAnchor(pop, activePopoverAnchor);

    // Async load document sections if needed
    if (d.destKind === 'source' && d.targetType === 'section' && d.sourceId) {
      loadSectionSuggestions(d.sourceId);
    }
  }

  async function loadSectionSuggestions(sourceId) {
    const token = ++sectionsLoadToken;
    const container = document.getElementById('hlink-section-suggestions');
    if (!container) return;
    if (typeof window.getSourceSections !== 'function') {
      container.innerHTML = '<span class="hlink-hint">Type any heading or chapter title above</span>';
      return;
    }
    try {
      const sections = await window.getSourceSections(sourceId);
      if (token !== sectionsLoadToken) return;
      const el = document.getElementById('hlink-section-suggestions');
      if (!el || el.getAttribute('data-source-id') !== sourceId) return;
      if (!Array.isArray(sections) || !sections.length) {
        el.innerHTML = '<span class="hlink-hint">No outline headings detected — type a heading above</span>';
        return;
      }
      el.innerHTML = sections.slice(0, 28).map(sec => `
        <button type="button" class="hlink-section-opt ${activePopoverDraft?.section === sec.title ? 'is-selected' : ''}"
          data-hl-sec-title="${escHtml(sec.title)}"
          data-hl-sec-page="${Number(sec.page) || ''}">
          <span class="hlink-section-opt-title" style="padding-left:${Math.min(3, sec.level || 0) * 10}px">${escHtml(sec.title)}</span>
          ${sec.page ? `<span class="hlink-section-opt-pg">p. ${sec.page}</span>` : ''}
        </button>`).join('');
    } catch (_) {
      if (token !== sectionsLoadToken) return;
      const el = document.getElementById('hlink-section-suggestions');
      if (el) el.innerHTML = '<span class="hlink-hint">Type any heading or chapter title above</span>';
    }
  }

  function buildRecordFromDraft(originSpec, d) {
    const origin = {
      type: originSpec.type || 'node',
      mapId: originSpec.mapId || getActiveMapId(),
      nodeId: originSpec.nodeId || '',
      blockId: originSpec.blockId || '',
      attId: originSpec.attId || '',
      sourceId: originSpec.sourceId || '',
      sourceLoc: originSpec.sourceLoc || undefined
    };

    let destination = null;
    let presentation = { mode: 'normal' };

    if (d.destKind === 'source') {
      if (!d.sourceId) return null;
      const src = typeof getSourceById === 'function' ? getSourceById(d.sourceId) : null;
      destination = {
        kind: 'source',
        sourceId: d.sourceId,
        targetType: d.targetType || 'whole'
      };
      if (d.targetType === 'page') {
        destination.page = Math.max(1, Math.floor(Number(d.page) || 1));
      } else if (d.targetType === 'page-range') {
        const a = Math.max(1, Math.floor(Number(d.page) || 1));
        const b = Math.max(a, Math.floor(Number(d.pageEnd) || a));
        destination.page = a;
        destination.pageEnd = b;
      } else if (d.targetType === 'text') {
        destination.quote = String(d.quote || '').trim();
        if (Number(d.page) >= 1) destination.page = Math.floor(Number(d.page));
        if (d.lines18) destination.lines18 = d.lines18;
      } else if (d.targetType === 'section') {
        destination.section = String(d.section || '').trim();
        if (Number(d.page) >= 1) destination.page = Math.floor(Number(d.page));
      } else if (d.targetType === 'position') {
        destination.page = Math.max(1, Math.floor(Number(d.page) || 1));
        destination.posX = Number.isFinite(Number(d.posX)) ? Number(d.posX) : 0.5;
        destination.posY = Number.isFinite(Number(d.posY)) ? Number(d.posY) : 0.35;
      } else if (d.targetType === 'timestamp') {
        destination.timeSec = Math.max(0, Math.floor(Number(d.timeSec) || 0));
      }

      if (d.presMode === 'selected-pages') {
        const maxPg = Math.max(1, Number(src?.pageCount) || 9999);
        const pages = typeof parsePageSelectionSpec === 'function' ? parsePageSelectionSpec(d.selectedPagesText, maxPg) : [];
        if (pages.length) {
          presentation = { mode: 'selected-pages', selectedPages: pages };
          if (!destination.page) destination.page = pages[0];
        }
      } else if (d.presMode === 'saved-view') {
        const sv = d.savedView || (typeof window.captureCurrentSourceView === 'function' && window.getActiveReaderSourceId?.() === d.sourceId
          ? window.captureCurrentSourceView()
          : null);
        presentation = {
          mode: 'saved-view',
          page: sv?.page || destination.page || 1,
          zoom: sv?.zoom || 1,
          scrollXRatio: sv?.scrollXRatio || 0,
          scrollYRatio: sv?.scrollYRatio || 0
        };
      } else if (d.presMode === 'focus-popup' || d.presMode === 'focus-peek' || d.presMode === 'focus-dropdown' || d.presMode === 'focus-sidebar') {
        presentation = { mode: d.presMode };
      }
    } else if (d.destKind === 'workspace') {
      if (!d.mapId && !d.nodeId) return null;
      destination = {
        kind: 'workspace',
        mapId: d.mapId || getActiveMapId(),
        nodeId: d.nodeId || '',
        blockId: d.blockId || ''
      };
    } else {
      const rawUrl = String(d.url || '').trim();
      if (!rawUrl) return null;
      destination = { kind: 'url', url: rawUrl };
    }

    return {
      label: String(d.label || '').trim(),
      origin,
      destination,
      presentation
    };
  }

  function savePopoverDraft() {
    if (!activePopoverOrigin || !activePopoverDraft) return;
    const spec = buildRecordFromDraft(activePopoverOrigin, activePopoverDraft);
    if (!spec) {
      if (typeof showToast === 'function') showToast('Choose a valid destination first');
      return;
    }
    let saved = null;
    if (activePopoverDraft.existingId && typeof updateHyperlink === 'function') {
      saved = updateHyperlink(activePopoverDraft.existingId, spec);
    } else if (typeof createHyperlink === 'function') {
      saved = createHyperlink(spec);
    }
    if (!saved) {
      if (typeof showToast === 'function') showToast('Please enter a valid destination');
      return;
    }
    applyHyperlinkIdToOrigin(activePopoverOrigin, saved.id);
    const sum = typeof formatHyperlinkSummary === 'function' ? formatHyperlinkSummary(saved) : { title: 'Link saved' };
    closeHyperlinkPopover();
    if (typeof showToast === 'function') showToast(`Linked to ${sum.title}`);
  }

  function openHyperlinkPopover(originSpec, anchorEl) {
    if (!originSpec) return;
    activePopoverOrigin = originSpec;
    activePopoverAnchor = anchorEl || null;
    savedInlineRange = originSpec.range || null;

    const existingId = getOriginExistingHyperlinkId(originSpec);
    const existing = existingId && typeof getHyperlinkById === 'function' ? getHyperlinkById(existingId) : null;
    activePopoverDraft = makeInitialDraft(originSpec, existing);
    renderHyperlinkPopover();

    const pop = getPopoverEl();
    if (pop) {
      const firstInput = pop.querySelector('input[type="url"], input[type="search"], select');
      if (firstInput && activePopoverDraft.destKind === 'url') {
        requestAnimationFrame(() => firstInput.focus());
      }
    }
  }

  function captureActiveInlineOrigin() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0);
    const containerEl = range.commonAncestorContainer?.nodeType === 1
      ? range.commonAncestorContainer
      : range.commonAncestorContainer?.parentElement;
    if (!containerEl) return null;
    const editableEl = containerEl.closest('[data-edit-title], [data-edit-sub], [data-note-line-body], [data-textbox-editor]');
    if (!editableEl) return null;
    const cardEl = editableEl.closest('.node[data-id]');
    const nodeId = cardEl?.getAttribute('data-id') || (typeof editingNodeId !== 'undefined' ? editingNodeId : '') || '';
    if (!nodeId) return null;
    const existingAnchor = containerEl.closest('a.inline-hlink[data-hlink-id]')
      || (range.startContainer?.parentElement?.closest?.('a.inline-hlink[data-hlink-id]'))
      || null;
    if (range.collapsed && !existingAnchor) return null;
    return {
      type: 'inline-text',
      mapId: getActiveMapId(),
      nodeId,
      editableEl,
      range: range.cloneRange(),
      existingAnchor,
      hyperlinkId: existingAnchor?.getAttribute('data-hlink-id') || '',
      selectedText: existingAnchor ? existingAnchor.textContent : range.toString()
    };
  }

  function openHyperlinkForActiveSelection(anchorEl) {
    // 1. Inline text selection if actively editing text
    const inlineOrig = captureActiveInlineOrigin();
    if (inlineOrig) {
      openHyperlinkPopover(inlineOrig, anchorEl || inlineOrig.existingAnchor || inlineOrig.editableEl);
      return true;
    }
    // 2. Selected node (card, container, media, mind-map node, heading)
    const selId = (typeof selectedId !== 'undefined' && selectedId)
      || (typeof selectedIds !== 'undefined' && selectedIds && selectedIds.size === 1 ? Array.from(selectedIds)[0] : '');
    if (selId) {
      const cardEl = document.querySelector(`.node[data-id="${CSS.escape(selId)}"]`);
      openHyperlinkPopover({ type: 'node', mapId: getActiveMapId(), nodeId: selId }, anchorEl || cardEl);
      return true;
    }
    if (typeof showToast === 'function') showToast('Select an object or highlight text to add a hyperlink');
    return false;
  }

  function extractOriginFromTriggerEl(triggerEl, hlinkId) {
    if (!triggerEl) return null;
    if (triggerEl.classList.contains('inline-hlink')) {
      const card = triggerEl.closest('.node[data-id]');
      return {
        type: 'inline-text',
        mapId: getActiveMapId(),
        nodeId: card?.getAttribute('data-id') || '',
        existingAnchor: triggerEl,
        hyperlinkId: hlinkId
      };
    }
    const blockId = triggerEl.getAttribute('data-hlink-block') || triggerEl.getAttribute('data-inner-block') || '';
    const attId = triggerEl.getAttribute('data-hlink-att') || triggerEl.getAttribute('data-att-id') || '';
    const nodeId = triggerEl.getAttribute('data-hlink-node')
      || triggerEl.getAttribute('data-id')
      || triggerEl.closest('.node[data-id]')?.getAttribute('data-id')
      || '';
    if (attId && nodeId) return { type: 'attachment', mapId: getActiveMapId(), nodeId, attId, blockId, hyperlinkId: hlinkId };
    if (blockId && nodeId) return { type: 'block', mapId: getActiveMapId(), nodeId, blockId, hyperlinkId: hlinkId };
    if (nodeId) return { type: 'node', mapId: getActiveMapId(), nodeId, hyperlinkId: hlinkId };
    return null;
  }

  // --------------------------------------------------------------------------
  // REVERSE-DIRECTION: CREATE HYPERLINK FROM SOURCE -> ATTACH TO WORKSPACE
  // --------------------------------------------------------------------------
  function clearPendingSourceHyperlink() {
    pendingAttachPayload = null;
    document.body.classList.remove('is-hlink-attach-mode');
    const banner = document.getElementById('hlink-attach-banner');
    if (banner) {
      banner.hidden = true;
      banner.innerHTML = '';
    }
  }

  function createLinkedCardFromPending() {
    if (!pendingAttachPayload) return;
    const payload = pendingAttachPayload;
    const hlink = typeof createHyperlink === 'function' ? createHyperlink({
      label: payload.label || '',
      origin: { type: 'node', mapId: getActiveMapId(), nodeId: '' },
      destination: payload.destination,
      presentation: payload.presentation || { mode: 'normal' }
    }) : null;
    if (!hlink) return;
    const sum = typeof formatHyperlinkSummary === 'function' ? formatHyperlinkSummary(hlink) : { title: 'Linked note', subtitle: '' };

    let created = null;
    if (typeof isPageMode === 'function' && isPageMode() && typeof addPageBlock === 'function') {
      created = addPageBlock('text', { title: sum.title, subtitle: sum.subtitle || sum.presentationTag || '' });
    } else if (typeof addFreeformCardAt === 'function' && typeof isFreeformMode === 'function' && isFreeformMode()) {
      const vp = document.getElementById('viewport');
      const rect = vp ? vp.getBoundingClientRect() : { width: 960, height: 640 };
      const pt = typeof screenToWorld === 'function'
        ? screenToWorld(rect.width * 0.42, rect.height * 0.42)
        : { x: 160, y: 140 };
      created = addFreeformCardAt(pt.x, pt.y, { title: sum.title, subtitle: sum.subtitle || sum.presentationTag || '' });
    } else if (typeof nodes !== 'undefined' && Array.isArray(nodes)) {
      const parentId = (typeof selectedId !== 'undefined' && selectedId) || (nodes.find(n => n && n.parent === null)?.id) || null;
      if (typeof addChildNode === 'function' && parentId) {
        created = addChildNode(parentId, { title: sum.title, subtitle: sum.subtitle || sum.presentationTag || '' });
      }
    }

    if (created) {
      created.hyperlinkId = hlink.id;
      if (typeof updateHyperlink === 'function') {
        updateHyperlink(hlink.id, { origin: { type: 'node', mapId: getActiveMapId(), nodeId: created.id } });
      }
      if (typeof persist === 'function') persist();
      if (typeof render === 'function') render();
      if (typeof showToast === 'function') showToast(`Created linked card for ${sum.title}`);
    }
    clearPendingSourceHyperlink();
  }

  function startPendingSourceHyperlink(payload) {
    if (!payload || !payload.destination) return;
    pendingAttachPayload = payload;
    document.body.classList.add('is-hlink-attach-mode');
    const tempRec = typeof normalizeHyperlinkRecord === 'function'
      ? normalizeHyperlinkRecord({ label: payload.label || '', destination: payload.destination, presentation: payload.presentation || { mode: 'normal' } })
      : null;
    const sum = tempRec && typeof formatHyperlinkSummary === 'function'
      ? formatHyperlinkSummary(tempRec)
      : { title: payload.label || 'Source location', subtitle: '', presentationTag: '' };

    const banner = document.getElementById('hlink-attach-banner');
    if (banner) {
      const detail = [sum.subtitle, sum.presentationTag].filter(Boolean).join(' · ');
      banner.innerHTML = `
        <span class="hlink-attach-dot" aria-hidden="true"></span>
        <span class="hlink-attach-copy">
          <strong>Attach link:</strong> ${escHtml(sum.title)}${detail ? ` <span class="hlink-attach-sub">(${escHtml(detail)})</span>` : ''}
          <span class="hlink-attach-hint"> — click any workspace object or card</span>
        </span>
        <button type="button" class="hlink-attach-btn is-primary" data-hl-attach="new-card">New linked card</button>
        <button type="button" class="hlink-attach-btn" data-hl-attach="cancel">Cancel</button>`;
      banner.hidden = false;
    }
  }

  function attachPendingHyperlinkToOrigin(originSpec) {
    if (!pendingAttachPayload || !originSpec) return false;
    const payload = pendingAttachPayload;
    const hlink = typeof createHyperlink === 'function' ? createHyperlink({
      label: payload.label || '',
      origin: {
        type: originSpec.type || 'node',
        mapId: originSpec.mapId || getActiveMapId(),
        nodeId: originSpec.nodeId || '',
        blockId: originSpec.blockId || '',
        attId: originSpec.attId || '',
        sourceId: originSpec.sourceId || '',
        sourceLoc: originSpec.sourceLoc || undefined
      },
      destination: payload.destination,
      presentation: payload.presentation || { mode: 'normal' }
    }) : null;
    if (!hlink) return false;
    applyHyperlinkIdToOrigin(originSpec, hlink.id);
    const sum = typeof formatHyperlinkSummary === 'function' ? formatHyperlinkSummary(hlink) : { title: 'destination' };
    clearPendingSourceHyperlink();
    if (typeof showToast === 'function') showToast(`Hyperlinked to ${sum.title}`);
    return true;
  }

  function completeSourcePickForOrigin(originSpec, destSpec, presSpec, label = '') {
    if (!originSpec || !destSpec) return false;
    const existingId = getOriginExistingHyperlinkId(originSpec);
    const payload = {
      label: label || '',
      origin: {
        type: originSpec.type || 'node',
        mapId: originSpec.mapId || getActiveMapId(),
        nodeId: originSpec.nodeId || '',
        blockId: originSpec.blockId || '',
        attId: originSpec.attId || '',
        sourceId: originSpec.sourceId || '',
        sourceLoc: originSpec.sourceLoc || undefined
      },
      destination: destSpec,
      presentation: presSpec || { mode: 'normal' }
    };
    const saved = existingId && typeof updateHyperlink === 'function'
      ? updateHyperlink(existingId, payload)
      : (typeof createHyperlink === 'function' ? createHyperlink(payload) : null);
    if (!saved) return false;
    applyHyperlinkIdToOrigin(originSpec, saved.id);
    const sum = typeof formatHyperlinkSummary === 'function' ? formatHyperlinkSummary(saved) : { title: 'source' };
    if (typeof showToast === 'function') showToast(`Hyperlinked to ${sum.title}`);
    return true;
  }

  // --------------------------------------------------------------------------
  // TOOLBAR SYNC
  // --------------------------------------------------------------------------
  function syncHyperlinkToolbarButtons() {
    const floatBtn = document.getElementById('float-btn-hyperlink');
    if (floatBtn) {
      const sid = typeof selectedId !== 'undefined' ? selectedId : '';
      const n = findNodeByIdSafe(sid);
      const hasLink = Boolean(n?.hyperlinkId && typeof getHyperlinkById === 'function' && getHyperlinkById(n.hyperlinkId));
      floatBtn.setAttribute('aria-pressed', hasLink ? 'true' : 'false');
      floatBtn.title = hasLink ? 'Edit hyperlink (⌘L)' : 'Add hyperlink (⌘L)';
    }

    const selBtn = document.getElementById('btn-sel-hyperlink');
    if (selBtn) {
      const inlineOrig = captureActiveInlineOrigin();
      const hasInlineLink = Boolean(inlineOrig?.hyperlinkId);
      selBtn.setAttribute('aria-pressed', hasInlineLink ? 'true' : 'false');
    }

    const useBtn = document.getElementById('btn-workspace-use-mode');
    if (useBtn) {
      const isPage = typeof isPageMode === 'function' && isPageMode();
      useBtn.hidden = isPage;
      const inUse = typeof isWorkspaceUseMode === 'function' && isWorkspaceUseMode();
      useBtn.setAttribute('aria-pressed', inUse ? 'true' : 'false');
      useBtn.title = inUse ? 'Exit Use Mode (Esc)' : 'Use Mode — click linked objects to navigate';
    }

    const useBar = document.getElementById('use-mode-bar');
    if (useBar) {
      const isPage = typeof isPageMode === 'function' && isPageMode();
      const inUse = typeof isWorkspaceUseMode === 'function' && isWorkspaceUseMode();
      useBar.hidden = !inUse || isPage;
    }
  }

  // --------------------------------------------------------------------------
  // DOM EVENT DELEGATION
  // --------------------------------------------------------------------------
  function wireDomListeners() {
    // Popover interactions
    document.addEventListener('click', (e) => {
      const pop = getPopoverEl();
      if (pop && !pop.hidden && pop.contains(e.target)) {
        const tabBtn = e.target.closest('[data-hl-tab]');
        if (tabBtn && activePopoverDraft) {
          activePopoverDraft.destKind = tabBtn.getAttribute('data-hl-tab');
          renderHyperlinkPopover();
          return;
        }
        const presBtn = e.target.closest('[data-hl-pres]');
        if (presBtn && activePopoverDraft) {
          activePopoverDraft.presMode = presBtn.getAttribute('data-hl-pres');
          if (activePopoverDraft.presMode === 'selected-pages' && !activePopoverDraft.selectedPagesText) {
            activePopoverDraft.selectedPagesText = String(activePopoverDraft.page || 1);
          }
          if (activePopoverDraft.presMode === 'saved-view' && !activePopoverDraft.savedView
            && typeof window.captureCurrentSourceView === 'function'
            && window.getActiveReaderSourceId?.() === activePopoverDraft.sourceId) {
            activePopoverDraft.savedView = window.captureCurrentSourceView();
          }
          renderHyperlinkPopover();
          return;
        }
        const wsItem = e.target.closest('[data-hl-ws-node]');
        if (wsItem && activePopoverDraft) {
          activePopoverDraft.nodeId = wsItem.getAttribute('data-hl-ws-node') || '';
          activePopoverDraft.blockId = wsItem.getAttribute('data-hl-ws-block') || '';
          renderHyperlinkPopover();
          return;
        }
        const secOpt = e.target.closest('[data-hl-sec-title]');
        if (secOpt && activePopoverDraft) {
          activePopoverDraft.section = secOpt.getAttribute('data-hl-sec-title') || '';
          const pg = Number(secOpt.getAttribute('data-hl-sec-page'));
          if (Number.isFinite(pg) && pg >= 1) activePopoverDraft.page = pg;
          renderHyperlinkPopover();
          return;
        }
        const actBtn = e.target.closest('[data-hl-action]');
        if (actBtn) {
          const action = actBtn.getAttribute('data-hl-action');
          if (action === 'close') {
            closeHyperlinkPopover();
          } else if (action === 'save') {
            savePopoverDraft();
          } else if (action === 'remove') {
            const orig = activePopoverOrigin;
            const id = activePopoverDraft?.existingId;
            closeHyperlinkPopover();
            removeHyperlinkFromOrigin(orig, id);
            if (typeof showToast === 'function') showToast('Hyperlink removed');
          } else if (action === 'open') {
            const id = activePopoverDraft?.existingId;
            closeHyperlinkPopover();
            if (id) activateHyperlink(id);
          } else if (action === 'capture-current-view' && activePopoverDraft) {
            if (typeof window.captureCurrentSourceView === 'function') {
              activePopoverDraft.savedView = window.captureCurrentSourceView();
              renderHyperlinkPopover();
            }
          } else if (action === 'pick-in-reader' && activePopoverOrigin && activePopoverDraft) {
            const orig = activePopoverOrigin;
            const srcId = activePopoverDraft.sourceId;
            const pickMode = actBtn.getAttribute('data-hl-pick-mode') || 'auto';
            closeHyperlinkPopover();
            if (typeof window.startHyperlinkPickFromSource === 'function') {
              window.startHyperlinkPickFromSource(orig, { sourceId: srcId, pickMode });
            }
          }
          return;
        }
        return;
      }

      // Pending attach banner buttons
      const banner = document.getElementById('hlink-attach-banner');
      if (banner && !banner.hidden && banner.contains(e.target)) {
        const btn = e.target.closest('[data-hl-attach]');
        if (btn) {
          const act = btn.getAttribute('data-hl-attach');
          if (act === 'cancel') clearPendingSourceHyperlink();
          else if (act === 'new-card') createLinkedCardFromPending();
        }
        return;
      }

      // Pending attach mode: clicking a workspace object attaches the source link directly
      if (pendingAttachPayload) {
        const attEl = e.target.closest('.card-att[data-att-id]');
        const blkEl = e.target.closest('[data-inner-block]');
        const nodeEl = e.target.closest('.node[data-id]');
        if (attEl && nodeEl) {
          e.preventDefault();
          e.stopPropagation();
          attachPendingHyperlinkToOrigin({
            type: 'attachment',
            mapId: getActiveMapId(),
            nodeId: nodeEl.getAttribute('data-id'),
            attId: attEl.getAttribute('data-att-id'),
            blockId: blkEl?.getAttribute('data-inner-block') || ''
          });
          return;
        }
        if (blkEl && nodeEl && !e.target.closest('[contenteditable="true"]')) {
          e.preventDefault();
          e.stopPropagation();
          attachPendingHyperlinkToOrigin({
            type: 'block',
            mapId: getActiveMapId(),
            nodeId: nodeEl.getAttribute('data-id'),
            blockId: blkEl.getAttribute('data-inner-block')
          });
          return;
        }
        if (nodeEl && !e.target.closest('[contenteditable="true"]')) {
          e.preventDefault();
          e.stopPropagation();
          attachPendingHyperlinkToOrigin({
            type: 'node',
            mapId: getActiveMapId(),
            nodeId: nodeEl.getAttribute('data-id')
          });
          return;
        }
      }

      // Click on unobtrusive object hyperlink badge -> open destination
      const badge = e.target.closest('.hlink-obj-badge[data-hlink-id]');
      if (badge) {
        e.preventDefault();
        e.stopPropagation();
        const hid = badge.getAttribute('data-hlink-id');
        if (e.altKey) {
          openHyperlinkPopover(extractOriginFromTriggerEl(badge, hid), badge);
        } else {
          activateHyperlink(hid, { triggerEl: badge.closest('.node[data-id]') || badge });
        }
        return;
      }

      // Click on inline hyperlink anchor
      const inlineA = e.target.closest('a.inline-hlink[data-hlink-id]');
      if (inlineA) {
        const hid = inlineA.getAttribute('data-hlink-id');
        const inEditable = Boolean(inlineA.closest('[contenteditable="true"]'));
        const inUse = typeof isWorkspaceUseMode === 'function' && isWorkspaceUseMode();
        if (inUse || !inEditable || e.metaKey || e.ctrlKey) {
          e.preventDefault();
          e.stopPropagation();
          activateHyperlink(hid, { triggerEl: inlineA });
          return;
        }
      }

      // Clicking outside open popover closes it
      if (pop && !pop.hidden && !pop.contains(e.target)
        && !e.target.closest('#float-btn-hyperlink, #btn-sel-hyperlink, #btn-struct-hyperlink, #btn-att-hyperlink')) {
        closeHyperlinkPopover();
      }
    }, true);

    // Popover input & select bindings
    document.addEventListener('input', (e) => {
      const pop = getPopoverEl();
      if (!pop || pop.hidden || !pop.contains(e.target) || !activePopoverDraft) return;
      const field = e.target.getAttribute('data-hl-field');
      if (!field) return;
      if (field === 'page' || field === 'pageEnd') {
        activePopoverDraft[field] = Number(e.target.value) || 1;
      } else if (field === 'timeSec') {
        activePopoverDraft.timeSec = parseTimeSecInput(e.target.value);
      } else if (field === 'wsSearch') {
        activePopoverDraft.wsSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderHyperlinkPopover();
        const nextInp = pop.querySelector('[data-hl-field="wsSearch"]');
        if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
      } else if (field === 'selectedPagesText') {
        activePopoverDraft.selectedPagesText = e.target.value;
        const hintEl = pop.querySelector('.hlink-pres-detail .hlink-hint');
        if (hintEl && typeof parsePageSelectionSpec === 'function') {
          const src = typeof getSourceById === 'function' ? getSourceById(activePopoverDraft.sourceId) : null;
          const pgs = parsePageSelectionSpec(e.target.value, src?.pageCount || 9999);
          hintEl.textContent = pgs.length
            ? `Shows ${pgs.length} ${pgs.length === 1 ? 'page' : 'pages'} (${formatPageSelectionSpec(pgs)}) with option to open full PDF`
            : 'Enter single pages or ranges separated by commas';
        }
      } else {
        activePopoverDraft[field] = e.target.value;
      }
    });

    document.addEventListener('change', (e) => {
      const pop = getPopoverEl();
      if (!pop || pop.hidden || !pop.contains(e.target) || !activePopoverDraft) return;
      const field = e.target.getAttribute('data-hl-field');
      if (!field) return;
      if (field === 'sourceId') {
        activePopoverDraft.sourceId = e.target.value;
        activePopoverDraft.section = '';
        activePopoverDraft.savedView = null;
        renderHyperlinkPopover();
      } else if (field === 'targetType') {
        activePopoverDraft.targetType = e.target.value;
        renderHyperlinkPopover();
      } else if (field === 'mapId') {
        activePopoverDraft.mapId = e.target.value;
        activePopoverDraft.nodeId = '';
        activePopoverDraft.blockId = '';
        activePopoverDraft.wsSearch = '';
        renderHyperlinkPopover();
      }
    });

    // Enter inside popover submits cleanly
    document.addEventListener('keydown', (e) => {
      const pop = getPopoverEl();
      if (pop && !pop.hidden) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeHyperlinkPopover();
          return;
        }
        if (e.key === 'Enter' && pop.contains(e.target) && e.target.tagName === 'INPUT' && e.target.type !== 'search') {
          e.preventDefault();
          savePopoverDraft();
          return;
        }
      }
      if (e.key === 'Escape' && pendingAttachPayload) {
        e.preventDefault();
        clearPendingSourceHyperlink();
      }
    });
  }

  // --------------------------------------------------------------------------
  // HYPERLINKING SHOWCASE WORKSPACE SEEDER (IDEMPOTENT, NEO-BRUTALIST / DOODLE)
  // --------------------------------------------------------------------------
  const SHOWCASE_SEED_FLAG = 'dimensionelle_hlink_showcase_v5';
  const SHOWCASE_MAP_ID = 'map_hyperlink_showcase';
  const SHOWCASE_MINDMAP_ID = 'map_hlink_showcase_mindmap';

  function inlineLinkHtml(id, text) {
    return `<a href="#hlink:${escHtml(id)}" data-hlink-id="${escHtml(id)}" class="inline-hlink">${escHtml(text)}</a>`;
  }

  function ensureDemoHyperlink(spec) {
    if (typeof getHyperlinkById !== 'function' || typeof createHyperlink !== 'function') return null;
    const existing = getHyperlinkById(spec.id);
    if (existing) return existing;
    return createHyperlink(spec);
  }

  function seedHyperlinkingShowcaseWorkspace({ activate = false, upgradeExisting = false, linksOnly = false } = {}) {
    if (typeof library === 'undefined' || !library || !Array.isArray(library.maps)) return false;
    if (linksOnly) {
      const hasAnyShowcaseMap = library.maps.some(m => m && (m.id === SHOWCASE_MAP_ID || m.id === SHOWCASE_MINDMAP_ID));
      if (!hasAnyShowcaseMap) return false;
    }
    if (!linksOnly && (typeof makeDefaultPageRootNode !== 'function' || typeof makePageTextBlockNode !== 'function' || typeof normalizeNode !== 'function')) {
      return false;
    }
    if (typeof ensureSourceForMedia !== 'function' || typeof createHyperlink !== 'function') return false;

    // 1. Seed / reuse two real sources (bundled 2-page PDF + structured Document source)
    const pdfSrc = ensureSourceForMedia({
      mediaRef: '/assets/sample-source.pdf',
      url: '/assets/sample-source.pdf',
      title: 'Spatial Memory, Marginalia & Synthesis',
      kind: 'pdf',
      pageCount: 2,
      author: 'Dr. Clara Lindqvist & Prof. Henrik Okafor',
      year: 2026,
      description: 'Sample research monograph on spatial workspaces, marginalia, and fluid transitions from reading to writing.',
      projectIds: [SHOWCASE_MAP_ID, SHOWCASE_MINDMAP_ID],
      tags: ['showcase', 'spatial-thinking'],
    });

    const docContent = [
      '# 1. Glycolysis Overview',
      '',
      'Glycolysis takes place in the cytosol and splits a six-carbon glucose molecule into two three-carbon pyruvate molecules. Across ten enzyme-catalyzed steps, the pathway produces a net gain of two ATP molecules and two NADH electron carriers without requiring oxygen.',
      '',
      'Key regulatory control points include hexokinase, phosphofructokinase-1 (PFK-1), and pyruvate kinase, allowing cells to respond rapidly to changing energy demand.',
      '',
      '## 2. Citric Acid Cycle',
      '',
      'Inside the mitochondrial matrix, each pyruvate is oxidized to acetyl-CoA before entering the citric acid cycle. Every turn of the cycle releases carbon dioxide while loading high-energy electrons onto NADH and FADH2.',
      '',
      '## 3. Electron Transport & ATP Synthase',
      '',
      'Embedded in the inner mitochondrial membrane, Complexes I through IV pass electrons toward molecular oxygen while pumping protons into the intermembrane space. The resulting electrochemical gradient drives ATP synthase, a rotary molecular motor that synthesizes the majority of cellular ATP.',
      '',
      '## 4. Metabolic Regulation',
      '',
      'High ATP and citrate levels allosterically inhibit early steps of glycolysis, while AMP and ADP accelerate flux through the pathway to restore cellular energy homeostasis.',
    ].join('\n');

    const docSrc = ensureSourceForMedia({
      mediaRef: 'doc://cellular-respiration-field-notes',
      title: 'Cellular Respiration Field Notes',
      kind: 'document',
      author: 'Biology Study Reference',
      year: 2026,
      description: 'Structured study document demonstrating section, passage, and cross-document source hyperlinks.',
      contentText: docContent,
      projectIds: [SHOWCASE_MAP_ID, SHOWCASE_MINDMAP_ID],
      tags: ['showcase', 'biology'],
    });

    if (!pdfSrc || !docSrc) return false;
    const pdfId = pdfSrc.id;
    const docId = docSrc.id;

    // 2. Seed deterministic hyperlinks covering all origins, destinations, and presentations
    // Inline hyperlinks in intro paragraph
    ensureDemoHyperlink({
      id: 'hlnk_sc_inline_pdf',
      label: 'PDF text passage · "spatial excerpting"',
      origin: { type: 'inline', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_intro', textPreview: 'spatial excerpting' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 1, quote: 'spatial excerpting' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_inline_doc',
      label: 'Document section · ATP Synthase',
      origin: { type: 'inline', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_intro', textPreview: 'ATP Synthase' },
      destination: { kind: 'source', sourceId: docId, targetType: 'section', section: '3. Electron Transport & ATP Synthase' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_inline_jump',
      label: 'Jump to Views & Framing section',
      origin: { type: 'inline', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_intro', textPreview: 'Views & Framing ↓' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_sec_pres' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_inline_ext',
      label: 'MDN Web Docs (External URL)',
      origin: { type: 'inline', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_intro', textPreview: 'MDN Web Docs ↗' },
      destination: { kind: 'url', url: 'https://developer.mozilla.org/' },
      presentation: { mode: 'normal' },
    });

    // Custom navigation bar links
    ensureDemoHyperlink({
      id: 'hlnk_sc_nav_dest',
      label: 'Jump to Source Destinations',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_nav_1' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_sec_dest' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_nav_pres',
      label: 'Jump to Presentation Modes',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_nav_2' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_sec_pres' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_nav_map',
      label: 'Biology Mind Map → Mitochondria',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_nav_3' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MINDMAP_ID, nodeId: 'n_hlm_mito' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_nav_pdf',
      label: 'Whole Source · Sample PDF',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_nav_4' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'source' },
      presentation: { mode: 'normal' },
    });

    // Section 1: Precision source destinations
    ensureDemoHyperlink({
      id: 'hlnk_sc_pdf_p2',
      label: 'Single Page · PDF p. 2',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_d_page' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'page', page: 2 },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_pdf_range',
      label: 'Page Range · PDF pp. 1–2',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_d_range' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'page-range', page: 1, pageEnd: 2 },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_pdf_text',
      label: 'Text Passage · "4. Fluid Transitions to Writing"',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_d_text' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 2, quote: '4. Fluid Transitions to Writing' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_doc_section',
      label: 'Document Section · Electron Transport & ATP Synthase',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_d_section' },
      destination: { kind: 'source', sourceId: docId, targetType: 'section', section: '3. Electron Transport & ATP Synthase' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_pdf_pos',
      label: 'Exact Position · PDF p. 1 (56%)',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_d_pos' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'position', page: 1, posY: 0.56 },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_s2s_card',
      label: 'Open PDF p. 1 (check Index → Hyperlinks)',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_d_s2s' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'page', page: 1 },
      presentation: { mode: 'normal' },
    });
    // True Source-to-Source cross-document hyperlink visible in Source Reader Index → Hyperlinks
    ensureDemoHyperlink({
      id: 'hlnk_sc_s2s_actual',
      label: 'Cross-source: PDF p. 1 → Glycolysis Overview',
      origin: { type: 'source', sourceId: pdfId, sourceLoc: { page: 1, quote: 'margins become an active workspace' } },
      destination: { kind: 'source', sourceId: docId, targetType: 'section', section: '1. Glycolysis Overview' },
      presentation: { mode: 'normal' },
    });

    // Section 2: Presentation Modes
    ensureDemoHyperlink({
      id: 'hlnk_sc_selpages',
      label: 'Selected-Page View · Page 2 only',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_p_selpages' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'page', page: 2 },
      presentation: { mode: 'selected-pages', selectedPages: [2] },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_savedview',
      label: 'Saved View · p. 2 at 155% zoom',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_p_savedview' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'page', page: 2 },
      presentation: { mode: 'saved-view', page: 2, zoom: 1.55, scrollXRatio: 0.12, scrollYRatio: 0.36 },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_popup_passage',
      label: 'Clean Popup · "4. Fluid Transitions to Writing"',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_p_popup' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 2, quote: '4. Fluid Transitions to Writing' },
      presentation: { mode: 'focus-popup' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_peek_passage',
      label: 'Pop-up Beside · "1. Three Distinct Epistemic Acts"',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_p_peek' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 1, quote: '1. Three Distinct Epistemic Acts' },
      presentation: { mode: 'focus-peek' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_dropdown_passage',
      label: 'Reading Dropdown · "3. Visual Reading Order & Region Capture"',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_p_dropdown' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 2, quote: '3. Visual Reading Order & Region Capture' },
      presentation: { mode: 'focus-dropdown' },
    });

    // Section 3: Multi-granularity origins & cross-workspace navigation
    ensureDemoHyperlink({
      id: 'hlnk_sc_ws_whole',
      label: 'Whole Workspace · Biology Navigation Map',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_multi' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MINDMAP_ID },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_att_link',
      label: 'Icon Link → Saved View (p. 2 · 155%)',
      origin: { type: 'attachment', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_multi', attachmentId: 'att_sc_star' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'page', page: 2 },
      presentation: { mode: 'saved-view', page: 2, zoom: 1.55, scrollXRatio: 0.12, scrollYRatio: 0.36 },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_block_link',
      label: 'Inner Block → Scroll back to top',
      origin: { type: 'block', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_multi', blockId: 'blk_hl_inner' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_title' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_inline_mito',
      label: 'Mind Map Node · Mitochondria & ATP Synthase',
      origin: { type: 'inline', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_multi', blockId: 'blk_hl_inner', textPreview: 'Mitochondria & ATP Synthase' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MINDMAP_ID, nodeId: 'n_hlm_mito' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_inline_glyco',
      label: 'Document Section · 1. Glycolysis Overview',
      origin: { type: 'inline', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_multi', blockId: 'blk_hl_inner', textPreview: 'Glycolysis Overview' },
      destination: { kind: 'source', sourceId: docId, targetType: 'section', section: '1. Glycolysis Overview' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_container_link',
      label: 'Container Link → Cellular Respiration Field Notes',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_container' },
      destination: { kind: 'source', sourceId: docId, targetType: 'source' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_open_map_root',
      label: 'Open Biology Navigation Map (Root)',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_c_child1' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MINDMAP_ID, nodeId: 'n_hlm_root' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_back_top',
      label: 'Return to Top ↑',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_c_child2' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_title' },
      presentation: { mode: 'normal' },
    });

    ensureDemoHyperlink({
      id: 'hlnk_sc_sidebar_passage',
      label: 'Clean Minimal Sidebar · "2. Provenance Without Visual Noise"',
      origin: { type: 'node', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_p_sidebar' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 1, quote: '2. Provenance Without Visual Noise' },
      presentation: { mode: 'focus-sidebar' },
    });

    // Companion Mind Map links (pure-reading beside, dropdown, clean sidebar & floating popup right in open canvas space)
    ensureDemoHyperlink({
      id: 'hlnk_sc_back_page',
      label: 'Back to Hyperlinking Showcase Page',
      origin: { type: 'node', mapId: SHOWCASE_MINDMAP_ID, nodeId: 'n_hlm_root' },
      destination: { kind: 'workspace', mapId: SHOWCASE_MAP_ID, nodeId: 'n_hls_title' },
      presentation: { mode: 'normal' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_mm_glyco_peek',
      label: 'Pop-up Beside · Glycolysis Passage',
      origin: { type: 'node', mapId: SHOWCASE_MINDMAP_ID, nodeId: 'n_hlm_glyco' },
      destination: { kind: 'source', sourceId: docId, targetType: 'text', quote: 'splits a six-carbon glucose molecule' },
      presentation: { mode: 'focus-peek' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_mm_pdf_peek',
      label: 'Pop-up Beside · PDF p. 1',
      origin: { type: 'node', mapId: SHOWCASE_MINDMAP_ID, nodeId: 'n_hlm_pdf_peek' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 1, quote: '1. Three Distinct Epistemic Acts' },
      presentation: { mode: 'focus-peek' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_mm_pdf_drop',
      label: 'Reading Dropdown · PDF p. 2',
      origin: { type: 'node', mapId: SHOWCASE_MINDMAP_ID, nodeId: 'n_hlm_pdf_drop' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 2, quote: '3. Visual Reading Order & Region Capture' },
      presentation: { mode: 'focus-dropdown' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_mm_mito_sidebar',
      label: 'Clean Minimal Sidebar · PDF p. 2',
      origin: { type: 'node', mapId: SHOWCASE_MINDMAP_ID, nodeId: 'n_hlm_mito' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 2, quote: '4. Fluid Transitions to Writing' },
      presentation: { mode: 'focus-sidebar' },
    });
    ensureDemoHyperlink({
      id: 'hlnk_sc_mm_synth_popup',
      label: 'Clean Floating Popup · PDF p. 2',
      origin: { type: 'node', mapId: SHOWCASE_MINDMAP_ID, nodeId: 'n_hlm_synth' },
      destination: { kind: 'source', sourceId: pdfId, targetType: 'text', page: 2, quote: '4. Fluid Transitions to Writing' },
      presentation: { mode: 'focus-popup' },
    });

    if (linksOnly) return true;

    // 3. Build & add (or upgrade) the Neo-Brutalist / Doodle Showcase Page workspace
    const existingShowcaseIdx = library.maps.findIndex(m => m && m.id === SHOWCASE_MAP_ID);
    if (existingShowcaseIdx < 0 || upgradeExisting) {
      const INK = '#111111';
      const root = makeDefaultPageRootNode('Hyperlinking Showcase');
      const titleNode = makePageTextBlockNode({
        id: 'n_hls_title',
        parent: PAGE_ROOT_ID,
        role: 'title',
        gridSpan: 'full',
        title: 'Hyperlinking Showcase',
        style: { size: 34, fontWeight: 800, titleHighlight: 'marker', titleHighlightColor: '#FFF08A' },
      });

      const introHtml =
        `Every card, icon, block, and phrase below is a live interactive button — <strong>no link icons, just tactile click &amp; press</strong>. ` +
        `Try inline links right inside prose: ` +
        `${inlineLinkHtml('hlnk_sc_inline_pdf', 'spatial excerpting')} (PDF passage), ` +
        `${inlineLinkHtml('hlnk_sc_inline_doc', 'ATP Synthase')} (document section), ` +
        `${inlineLinkHtml('hlnk_sc_inline_jump', 'Views & Framing ↓')} (same-page jump), or ` +
        `${inlineLinkHtml('hlnk_sc_inline_ext', 'MDN Web Docs ↗')} (external URL).`;

      const introNode = makePageTextBlockNode({
        id: 'n_hls_intro',
        parent: PAGE_ROOT_ID,
        role: 'line',
        gridSpan: 'full',
        title: 'Every card, icon, block, and phrase below is a live interactive button — no link icons, just tactile click & press. Try inline links right inside prose: spatial excerpting (PDF passage), ATP Synthase (document section), Views & Framing ↓ (same-page jump), or MDN Web Docs ↗ (external URL).',
        titleHtml: introHtml,
        style: { size: 15, lineHeight: 1.65 },
      });

      const tipNode = makePageTextBlockNode({
        id: 'n_hls_tip',
        parent: PAGE_ROOT_ID,
        role: 'line',
        gridSpan: 'full',
        title: 'Hover any button to lift it and press to feel it bottom out into its shadow. Switch out of Read Mode anytime to edit links, rearrange, or restyle cards normally.',
        style: { size: 12.5, textColor: '#52525b', lineHeight: 1.5 },
      });

      // Custom 4-column Neo-Brutalist Doodle Navigation Bar Section
      const navSecId = 'n_hls_navbar';
      const navSection = normalizeNode({
        id: navSecId,
        parent: PAGE_ROOT_ID,
        gridSpan: 'full',
        nodeKind: 'container',
        container: {
          layout: 'row',
          columns: 4,
          gap: 14,
          pad: 12,
          variant: 'section',
          isSection: true,
          dividers: false,
          showCount: false,
          minWidth: 720,
          minHeight: 112,
        },
        title: 'Custom Navigation Bar',
        subtitle: '',
        mapping: { mode: 'section', database: 'Workspace', location: 'auto' },
      });

      const makeNavCol = (colId) => (typeof makeSectionColumnNode === 'function'
        ? makeSectionColumnNode(navSecId, { id: colId })
        : normalizeNode({
            id: colId,
            parent: navSecId,
            nodeKind: 'container',
            container: { layout: 'column', columns: 2, gap: 8, pad: 0, variant: 'minimal', isSectionCol: true, minWidth: 140, minHeight: 96 },
            title: 'Column',
            subtitle: '',
          }));

      const navCols = ['n_hls_nav_c1', 'n_hls_nav_c2', 'n_hls_nav_c3', 'n_hls_nav_c4'].map(makeNavCol);
      const navCards = [
        normalizeNode({
          id: 'n_hls_nav_1',
          parent: 'n_hls_nav_c1',
          title: 'Source Targets ↓',
          subtitle: '6 precision jumps',
          hyperlinkId: 'hlnk_sc_nav_dest',
          attachments: [{ id: 'att_nav_1', category: 'icon', type: 'target', anchor: 'top-left', inkColor: INK }],
          style: {
            shape: 'rounded',
            shadow: 'offset',
            shadowColor: INK,
            fill: '#FFF08A',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
            cardPadding: 'compact',
          },
        }),
        normalizeNode({
          id: 'n_hls_nav_2',
          parent: 'n_hls_nav_c2',
          title: 'Views & Framing ↓',
          subtitle: 'Pages & saved zoom',
          hyperlinkId: 'hlnk_sc_nav_pres',
          attachments: [{ id: 'att_nav_2', category: 'icon', type: 'layers', anchor: 'top-left', inkColor: INK }],
          style: {
            shape: 'doodle-offset',
            shadow: 'none',
            widgetColor: '#FFF08A',
            fill: '#E5D4FF',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
            cardPadding: 'compact',
          },
        }),
        normalizeNode({
          id: 'n_hls_nav_3',
          parent: 'n_hls_nav_c3',
          title: 'Biology Map ↗',
          subtitle: 'Jump to mind map',
          hyperlinkId: 'hlnk_sc_nav_map',
          attachments: [{ id: 'att_nav_3', category: 'icon', type: 'brain', anchor: 'top-left', inkColor: INK }],
          style: {
            shape: 'rounded',
            edgeCut: 'hand-drawn',
            shadow: 'hatch',
            shadowColor: INK,
            fill: '#C8F7D8',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
            cardPadding: 'compact',
          },
        }),
        normalizeNode({
          id: 'n_hls_nav_4',
          parent: 'n_hls_nav_c4',
          title: 'Sample PDF ↗',
          subtitle: 'Open full source',
          hyperlinkId: 'hlnk_sc_nav_pdf',
          attachments: [{ id: 'att_nav_4', category: 'icon', type: 'bookmark', anchor: 'top-left', inkColor: INK }],
          style: {
            shape: 'notched',
            shadow: 'extrude',
            shadowColor: INK,
            fill: '#FFD6C2',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
            cardPadding: 'compact',
          },
        }),
      ];

      // Section 1: Precision Source Destinations
      const sec1Head = makePageTextBlockNode({
        id: 'n_hls_sec_dest',
        parent: PAGE_ROOT_ID,
        role: 'line',
        gridSpan: 'full',
        title: '1. Precision Source Destinations',
        style: { size: 21, fontWeight: 800 },
      });
      const sec1Sub = makePageTextBlockNode({
        id: 'n_hls_sec_dest_sub',
        parent: PAGE_ROOT_ID,
        role: 'line',
        gridSpan: 'full',
        title: 'Click any button card to jump directly to a page, range, exact passage, heading, or vertical coordinate — without auto-creating excerpts.',
        style: { size: 13.5, textColor: '#52525b' },
      });

      const destCards = [
        normalizeNode({
          id: 'n_hls_d_page',
          parent: PAGE_ROOT_ID,
          gridCol: 0,
          title: 'Single PDF Page (p. 2)',
          subtitle: 'Direct page navigation',
          content: { kind: 'text', text: 'Opens Spatial Memory, Marginalia & Synthesis straight to Page 2 while preserving full document access.' },
          hyperlinkId: 'hlnk_sc_pdf_p2',
          style: {
            shape: 'rounded',
            shadow: 'offset',
            shadowColor: INK,
            paper: 'dotgrid',
            fill: '#FFFDF7',
            borderColor: INK,
            borderWidth: 2.2,
            headerBand: 'edge-bar',
            fontWeight: 700,
          },
        }),
        normalizeNode({
          id: 'n_hls_d_range',
          parent: PAGE_ROOT_ID,
          gridCol: 1,
          title: 'Page Range (pp. 1–2)',
          subtitle: 'Chapter / multi-page span',
          content: { kind: 'text', text: 'Links to a defined span of pages inside the PDF so readers land cleanly at the opening of the chapter.' },
          hyperlinkId: 'hlnk_sc_pdf_range',
          style: {
            shape: 'rounded',
            edgeCut: 'hand-drawn',
            shadow: 'hatch',
            shadowColor: INK,
            fill: '#FFF7CC',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
        normalizeNode({
          id: 'n_hls_d_text',
          parent: PAGE_ROOT_ID,
          gridCol: 0,
          title: 'Text Passage (No Excerpt)',
          subtitle: '“4. Fluid Transitions to Writing” · p. 2',
          content: { kind: 'text', text: 'Scrolls straight to where the selected passage begins and pulses it — zero excerpts or highlights added.' },
          hyperlinkId: 'hlnk_sc_pdf_text',
          style: {
            shape: 'ticket-clean',
            shadow: 'offset',
            shadowColor: INK,
            fill: '#DCFCE7',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
        normalizeNode({
          id: 'n_hls_d_section',
          parent: PAGE_ROOT_ID,
          gridCol: 1,
          title: 'Document Heading / Section',
          subtitle: 'Cellular Respiration Field Notes',
          content: { kind: 'text', text: 'Jumps directly to section “3. Electron Transport & ATP Synthase” inside a structured document source.' },
          hyperlinkId: 'hlnk_sc_doc_section',
          style: {
            shape: 'folded-note',
            shadow: 'offset',
            shadowColor: INK,
            paper: 'ruled',
            fill: '#E0F2FE',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
        normalizeNode({
          id: 'n_hls_d_pos',
          parent: PAGE_ROOT_ID,
          gridCol: 0,
          title: 'Exact Page Position (56%)',
          subtitle: 'Coordinate anchor without selecting text',
          content: { kind: 'text', text: 'Lands at a precise vertical spot on Page 1 and flashes a temporary horizontal guide line where the anchor sits.' },
          hyperlinkId: 'hlnk_sc_pdf_pos',
          style: {
            shape: 'doodle-offset',
            shadow: 'none',
            widgetColor: '#FFF08A',
            fill: '#FFE4D6',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
        normalizeNode({
          id: 'n_hls_d_s2s',
          parent: PAGE_ROOT_ID,
          gridCol: 1,
          title: 'Source-to-Source Cross-Link',
          subtitle: 'PDF p. 1 → Biology Field Notes',
          content: { kind: 'text', text: 'Opens PDF p. 1; switch the Source Reader to Index → Hyperlinks to follow the cross-document link to Glycolysis Overview.' },
          hyperlinkId: 'hlnk_sc_s2s_card',
          style: {
            shape: 'rounded',
            shadow: 'layered',
            shadowColor: INK,
            paper: 'graph',
            fill: '#F3E8FF',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
      ];

      // Section 2: Pure-Reading & Presentation Modes
      const sec2Head = makePageTextBlockNode({
        id: 'n_hls_sec_pres',
        parent: PAGE_ROOT_ID,
        role: 'line',
        gridSpan: 'full',
        title: '2. Pure-Reading & Presentation Modes',
        style: { size: 21, fontWeight: 800 },
      });
      const sec2Sub = makePageTextBlockNode({
        id: 'n_hls_sec_pres_sub',
        parent: PAGE_ROOT_ID,
        role: 'line',
        gridSpan: 'full',
        title: 'Test sleek zero-chrome PDF readers (just scrollable pages and an exit button) — popping beside a button, unfolding as a dropdown, or floating freely.',
        style: { size: 13.5, textColor: '#52525b' },
      });

      const presCards = [
        normalizeNode({
          id: 'n_hls_p_peek',
          parent: PAGE_ROOT_ID,
          gridCol: 0,
          title: 'Pop-up Beside Button',
          subtitle: 'Child reading block · right next to this button',
          content: { kind: 'text', text: 'Pops out a sleek, zero-chrome PDF block directly beside this card — jumped straight to “1. Three Distinct Epistemic Acts” on Page 1. Press again or click × to tuck it away.' },
          hyperlinkId: 'hlnk_sc_peek_passage',
          style: {
            shape: 'rounded',
            shadow: 'offset',
            shadowColor: INK,
            paper: 'dotgrid',
            fill: '#C8F7D8',
            borderColor: INK,
            borderWidth: 2.4,
            fontWeight: 800,
            titleHighlight: 'marker',
            titleHighlightColor: '#FFF08A',
          },
        }),
        normalizeNode({
          id: 'n_hls_p_popup',
          parent: PAGE_ROOT_ID,
          gridCol: 1,
          title: 'Clean Floating Popup',
          subtitle: 'Frameless · resizable · scrollable PDF only',
          content: { kind: 'text', text: 'Opens a minimal, modern floating window scrolled straight to “4. Fluid Transitions to Writing” on Page 2 — drag the top edge or resize any side.' },
          hyperlinkId: 'hlnk_sc_popup_passage',
          style: {
            shape: 'doodle-offset',
            shadow: 'none',
            widgetColor: '#C8F7D8',
            fill: '#FFF08A',
            borderColor: INK,
            borderWidth: 2.4,
            fontWeight: 800,
          },
        }),
        normalizeNode({
          id: 'n_hls_p_dropdown',
          parent: PAGE_ROOT_ID,
          gridCol: 0,
          title: 'Reading Dropdown ▾',
          subtitle: 'Unfolds directly below · zero toolbars',
          content: { kind: 'text', text: 'Unfolds a sleek, full-size scrollable PDF drawer directly underneath this button, landed on “3. Visual Reading Order & Region Capture” (Page 2). Press again or click × to collapse.' },
          hyperlinkId: 'hlnk_sc_dropdown_passage',
          style: {
            shape: 'rounded',
            edgeCut: 'hand-drawn',
            shadow: 'hatch',
            shadowColor: INK,
            fill: '#FFFDF7',
            borderColor: INK,
            borderWidth: 2.4,
            fontWeight: 800,
            titleHighlight: 'marker',
            titleHighlightColor: '#FFD6C2',
          },
        }),
        normalizeNode({
          id: 'n_hls_p_sidebar',
          parent: PAGE_ROOT_ID,
          gridCol: 1,
          title: 'Clean Minimal Sidebar',
          subtitle: 'Sleek right-edge sheet · scrollable PDF + ×',
          content: { kind: 'text', text: 'Slides in a minimalistic full-height reading sheet along the right edge jumped to “2. Provenance Without Visual Noise” — zero top chrome, resizable left edge, pure reading.' },
          hyperlinkId: 'hlnk_sc_sidebar_passage',
          style: {
            shape: 'ticket-clean',
            shadow: 'offset',
            shadowColor: INK,
            fill: '#FFE4D6',
            borderColor: INK,
            borderWidth: 2.4,
            fontWeight: 800,
          },
        }),
        normalizeNode({
          id: 'n_hls_p_selpages',
          parent: PAGE_ROOT_ID,
          gridCol: 0,
          title: 'Selected-Page View (Page 2 Only)',
          subtitle: 'Filtered PDF reader · full sidebar access',
          content: { kind: 'text', text: 'Opens the Source Reader displaying ONLY Page 2 initially. A subtle banner lets you click “Open full document” whenever you want the complete file.' },
          hyperlinkId: 'hlnk_sc_selpages',
          style: {
            shape: 'rounded',
            shadow: 'extrude',
            shadowColor: INK,
            paper: 'halftone',
            fill: '#C7E2FF',
            borderColor: INK,
            borderWidth: 2.4,
            fontWeight: 800,
            titleHighlight: 'marker',
            titleHighlightColor: '#FFF08A',
          },
        }),
        normalizeNode({
          id: 'n_hls_p_savedview',
          parent: PAGE_ROOT_ID,
          gridCol: 1,
          title: 'Saved View (p. 2 · 155% Zoom)',
          subtitle: 'Restores magnification & scroll framing',
          content: { kind: 'text', text: 'Recreates a zoomed-in reading frame directly on the original PDF — no screenshot or duplicated file. Click “Fit width” to reset.' },
          hyperlinkId: 'hlnk_sc_savedview',
          style: {
            shape: 'rounded',
            edgeCut: 'hand-drawn',
            shadow: 'sparkle',
            shadowColor: INK,
            fill: '#E5D4FF',
            borderColor: INK,
            borderWidth: 2.4,
            fontWeight: 800,
            titleHighlight: 'marker',
            titleHighlightColor: '#C8F7D8',
          },
        }),
      ];

      // Section 3: Multi-Granularity Origins & Cross-Workspace Navigation
      const sec3Head = makePageTextBlockNode({
        id: 'n_hls_sec_orig',
        parent: PAGE_ROOT_ID,
        role: 'line',
        gridSpan: 'full',
        title: '3. Multi-Granularity Origins & Cross-System Links',
        style: { size: 21, fontWeight: 800 },
      });
      const sec3Sub = makePageTextBlockNode({
        id: 'n_hls_sec_orig_sub',
        parent: PAGE_ROOT_ID,
        role: 'line',
        gridSpan: 'full',
        title: 'Each level below presses independently: the outer card, the star sticker icon, the yellow nested block, the inline phrases, and the container.',
        style: { size: 13.5, textColor: '#52525b' },
      });

      const innerBlockHtml =
        `Press this yellow nested block to jump back to top ↑ — or click its inline phrases to visit ` +
        `${inlineLinkHtml('hlnk_sc_inline_mito', 'Mitochondria & ATP Synthase')} (Mind Map node) or ` +
        `${inlineLinkHtml('hlnk_sc_inline_glyco', 'Glycolysis Overview')} (Document section).`;

      const multiCard = normalizeNode({
        id: 'n_hls_multi',
        parent: PAGE_ROOT_ID,
        gridSpan: 'full',
        title: 'Four Independent Button Levels on One Card',
        subtitle: 'Card → Biology Mind Map · Star Icon → 155% Saved View · Yellow Block → Top · Inline Phrases → Node & Section',
        content: {
          kind: 'text',
          text: 'Hover each layer separately to watch only that element lift and press: outer card → Biology Mind Map, top-left star → 155% Saved View, yellow nested block → Back to Top.',
        },
        hyperlinkId: 'hlnk_sc_ws_whole',
        attachments: [
          { id: 'att_sc_star', category: 'icon', type: 'star', anchor: 'top-left', color: '#FFF08A', inkColor: INK, hyperlinkId: 'hlnk_sc_att_link' },
        ],
        blocks: [
          {
            id: 'blk_hl_inner',
            kind: 'textbox',
            text: 'Press this yellow nested block to jump back to top ↑ — or click its inline phrases to visit Mitochondria & ATP Synthase (Mind Map node) or Glycolysis Overview (Document section).',
            html: innerBlockHtml,
            blockBg: '#FFF08A',
            blockBorder: 'ink',
            blockRadius: 'soft',
            hyperlinkId: 'hlnk_sc_block_link',
          },
        ],
        blockOrder: ['head', 'subtitle', 'note', 'blk_hl_inner'],
        style: {
          shape: 'rounded',
          shadow: 'offset',
          shadowColor: INK,
          paper: 'dotgrid',
          fill: '#FFFDF7',
          borderColor: INK,
          borderWidth: 2.4,
          fontWeight: 700,
        },
      });

      // Linked Container Group
      const linkedContainer = normalizeNode({
        id: 'n_hls_container',
        parent: PAGE_ROOT_ID,
        gridSpan: 'full',
        nodeKind: 'container',
        container: {
          layout: 'row',
          columns: 2,
          gap: 16,
          pad: 18,
          variant: 'surface',
          showCount: true,
          minWidth: 680,
          minHeight: 152,
        },
        title: 'Linked Container · Cellular Respiration Pack',
        subtitle: 'Press the container frame itself to open the full Field Notes document',
        hyperlinkId: 'hlnk_sc_container_link',
        style: {
          fill: '#FFF5EB',
          borderColor: INK,
          borderWidth: 2.4,
          shadow: 'offset',
          shadowColor: INK,
        },
      });

      const containerChild1 = normalizeNode({
        id: 'n_hls_c_child1',
        parent: 'n_hls_container',
        title: 'Explore Companion Mind Map ↗',
        subtitle: 'Biology Navigation Map',
        content: { kind: 'text', text: 'Jump into the companion doodle Mind Map where every branch links to passages, sections, and selected PDF pages — with a return button back here.' },
        hyperlinkId: 'hlnk_sc_open_map_root',
        style: {
          shape: 'rounded',
          edgeCut: 'hand-drawn',
          shadow: 'hatch',
          shadowColor: INK,
          fill: '#C8F7D8',
          borderColor: INK,
          borderWidth: 2.2,
          fontWeight: 700,
        },
      });

      const containerChild2 = normalizeNode({
        id: 'n_hls_c_child2',
        parent: 'n_hls_container',
        title: 'Return to Top ↑',
        subtitle: 'Smooth in-page anchor jump',
        content: { kind: 'text', text: 'Glides smoothly back up to the top of this Showcase page and flashes the arrival highlight on the title.' },
        hyperlinkId: 'hlnk_sc_back_top',
        style: {
          shape: 'rounded',
          shadow: 'offset',
          shadowColor: INK,
          fill: '#FFF08A',
          borderColor: INK,
          borderWidth: 2.2,
          fontWeight: 700,
        },
      });

      const showcaseMap = {
        id: SHOWCASE_MAP_ID,
        name: 'Hyperlinking Showcase',
        mode: 'page',
        updatedAt: Date.now(),
        settings: typeof cleanSettings === 'function'
          ? cleanSettings({ ...DEFAULT_SETTINGS, canvasTheme: 'clean' })
          : { canvasTheme: 'clean' },
        nodes: [
          root,
          titleNode,
          introNode,
          tipNode,
          navSection,
          ...navCols,
          ...navCards,
          sec1Head,
          sec1Sub,
          ...destCards,
          sec2Head,
          sec2Sub,
          ...presCards,
          sec3Head,
          sec3Sub,
          multiCard,
          linkedContainer,
          containerChild1,
          containerChild2,
        ],
      };

      if (existingShowcaseIdx >= 0) library.maps[existingShowcaseIdx] = showcaseMap;
      else library.maps.unshift(showcaseMap);
    }

    // 4. Build & add (or upgrade) the companion Neo-Brutalist / Doodle Mind Map workspace
    const existingMindMapIdx = library.maps.findIndex(m => m && m.id === SHOWCASE_MINDMAP_ID);
    if (existingMindMapIdx < 0 || upgradeExisting) {
      const INK = '#111111';
      const mmNodes = [
        normalizeNode({
          id: 'n_hlm_root',
          parent: null,
          title: 'Mind Map Reading Demo',
          subtitle: 'Press to return to Hyperlinking Showcase ↩',
          hyperlinkId: 'hlnk_sc_back_page',
          style: {
            shape: 'rounded',
            shadow: 'extrude',
            shadowColor: INK,
            fill: '#FFF08A',
            borderColor: INK,
            borderWidth: 2.4,
            fontWeight: 800,
          },
        }),
        normalizeNode({
          id: 'n_hlm_pdf_peek',
          parent: 'n_hlm_root',
          title: 'PDF · Pop-up Beside Node',
          subtitle: 'Spawns sleek readable PDF right next to this card',
          content: { kind: 'text', text: 'Press to pop a full-size scrollable PDF block directly into the open canvas space beside this node (p. 1 · Epistemic Acts).' },
          hyperlinkId: 'hlnk_sc_mm_pdf_peek',
          style: {
            shape: 'rounded',
            shadow: 'offset',
            shadowColor: INK,
            paper: 'dotgrid',
            fill: '#C8F7D8',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
        normalizeNode({
          id: 'n_hlm_pdf_drop',
          parent: 'n_hlm_root',
          title: 'PDF · Reading Dropdown ▾',
          subtitle: 'Unfolds scrollable PDF directly underneath',
          content: { kind: 'text', text: 'Press to unfold a sleek zero-chrome PDF drawer right below this card, landed on Section 3 (Page 2). Press again to tuck away.' },
          hyperlinkId: 'hlnk_sc_mm_pdf_drop',
          style: {
            shape: 'rounded',
            edgeCut: 'hand-drawn',
            shadow: 'hatch',
            shadowColor: INK,
            fill: '#FFFDF7',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
        normalizeNode({
          id: 'n_hlm_mito',
          parent: 'n_hlm_root',
          title: 'Mitochondria · Clean Sidebar',
          subtitle: 'Minimalistic right-edge PDF reading sheet',
          content: { kind: 'text', text: 'Press to slide in the minimalistic zero-chrome PDF sidebar along the right edge, focused on Section 4 (Page 2).' },
          hyperlinkId: 'hlnk_sc_mm_mito_sidebar',
          attachments: [{ id: 'att_hlm_mito', category: 'icon', type: 'bolt', anchor: 'top-left', inkColor: INK }],
          style: {
            shape: 'doodle-offset',
            shadow: 'none',
            widgetColor: '#FFF08A',
            fill: '#C7E2FF',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
        normalizeNode({
          id: 'n_hlm_glyco',
          parent: 'n_hlm_root',
          title: 'Glycolysis · Doc Beside',
          subtitle: 'Pops clean prose notes right next to card',
          content: { kind: 'text', text: 'Press to pop out the Cellular Respiration Field Notes passage right beside this card in pure reading mode.' },
          hyperlinkId: 'hlnk_sc_mm_glyco_peek',
          style: {
            shape: 'folded-note',
            shadow: 'offset',
            shadowColor: INK,
            fill: '#FFE4D6',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
        normalizeNode({
          id: 'n_hlm_synth',
          parent: 'n_hlm_pdf_peek',
          title: 'PDF · Clean Floating Popup',
          subtitle: 'Resizable floating window · p. 2',
          content: { kind: 'text', text: 'Opens a frameless, draggable floating PDF window jumped straight to “4. Fluid Transitions to Writing”.' },
          hyperlinkId: 'hlnk_sc_mm_synth_popup',
          style: {
            shape: 'ticket-clean',
            shadow: 'offset',
            shadowColor: INK,
            fill: '#E5D4FF',
            borderColor: INK,
            borderWidth: 2.2,
            fontWeight: 700,
          },
        }),
      ];

      const companionMap = {
        id: SHOWCASE_MINDMAP_ID,
        name: 'Biology Navigation Map',
        mode: 'mindmap',
        updatedAt: Date.now() - 1000,
        settings: typeof cleanSettings === 'function'
          ? cleanSettings({ ...DEFAULT_SETTINGS })
          : {},
        nodes: mmNodes,
      };

      if (existingMindMapIdx >= 0) {
        library.maps[existingMindMapIdx] = companionMap;
      } else {
        const insertIdx = library.maps.findIndex(m => m && m.id === SHOWCASE_MAP_ID);
        if (insertIdx >= 0) library.maps.splice(insertIdx + 1, 0, companionMap);
        else library.maps.unshift(companionMap);
      }
    }

    if (typeof saveLibrary === 'function') saveLibrary();

    if (activate && typeof activateMap === 'function') {
      const studioHomeEl = document.getElementById('studio-home');
      if (studioHomeEl && studioHomeEl.classList.contains('open') && typeof closeStudioHome === 'function') {
        closeStudioHome();
      }
      activateMap(SHOWCASE_MAP_ID, true);
      if (typeof setWorkspaceUseMode === 'function') {
        setWorkspaceUseMode(true);
      }
      if (typeof persist === 'function') persist();
    }
    return true;
  }

  function autoSeedShowcaseOnFirstLoad() {
    try {
      const alreadySeeded = localStorage.getItem(SHOWCASE_SEED_FLAG) === '1';
      if (alreadySeeded) {
        const repaired = seedHyperlinkingShowcaseWorkspace({ linksOnly: true });
        if (repaired && typeof render === 'function') render();
        return;
      }
      const ok = seedHyperlinkingShowcaseWorkspace({ activate: true, upgradeExisting: true });
      if (ok) {
        try { localStorage.setItem(SHOWCASE_SEED_FLAG, '1'); } catch (_) {}
      }
    } catch (_) {}
  }

  wireDomListeners();
  autoSeedShowcaseOnFirstLoad();

  // Public API on window
  window.openHyperlinkPopover = openHyperlinkPopover;
  window.closeHyperlinkPopover = closeHyperlinkPopover;
  window.openHyperlinkForActiveSelection = openHyperlinkForActiveSelection;
  window.captureActiveInlineOrigin = captureActiveInlineOrigin;
  window.activateHyperlink = activateHyperlink;
  window.removeHyperlinkFromOrigin = removeHyperlinkFromOrigin;
  window.startPendingSourceHyperlink = startPendingSourceHyperlink;
  window.clearPendingSourceHyperlink = clearPendingSourceHyperlink;
  window.isPendingSourceHyperlinkActive = () => Boolean(pendingAttachPayload);
  window.completeSourcePickForOrigin = completeSourcePickForOrigin;
  window.syncHyperlinkToolbarButtons = syncHyperlinkToolbarButtons;
  window.ensureHyperlinkingShowcaseLinks = () => seedHyperlinkingShowcaseWorkspace({ linksOnly: true });
  window.openHyperlinkingShowcasePage = () => seedHyperlinkingShowcaseWorkspace({ activate: true, upgradeExisting: true });
})();
