function positionFloatBar() {
  const bar = $('#node-float-bar');
  if (!bar || !bar.style || !bar.classList) return;
  const vp = $('#viewport');
  const ids = activeSelectedIds().filter(id => Boolean(positions[id]));
  const contentBarOpen = Boolean($('#text-selection-toolbar')?.classList?.contains('open'));
  const anyDragActive = Boolean(
    (dragState && dragState.active) ||
    resizeState ||
    (marqueeDrag && marqueeDrag.active) ||
    (typeof innerBlockDrag !== 'undefined' && innerBlockDrag && innerBlockDrag.active) ||
    (typeof libDragState !== 'undefined' && libDragState && libDragState.active) ||
    (typeof attachmentDrag !== 'undefined' && attachmentDrag && attachmentDrag.active)
  );
  if (!ids.length || !vp || !vp.getBoundingClientRect || editingNodeId || editingNoteId || contentBarOpen || selectedStructTarget || anyDragActive) {
    bar.classList.remove('visible');
    return;
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const id of ids) {
    const p = positions[id];
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x + p.width);
    maxY = Math.max(maxY, p.y + p.height);
  }
  const vpRect = vp.getBoundingClientRect();
  const sx = vpRect.left + minX * pan.scale + pan.x;
  const sy = vpRect.top + minY * pan.scale + pan.y;
  const sw = (maxX - minX) * pan.scale;
  const sh = (maxY - minY) * pan.scale;
  const winW = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const winH = typeof window !== 'undefined' ? window.innerHeight : 800;

  if (sx + sw < 0 || sx > winW || sy + sh < 0 || sy > winH) {
    bar.classList.remove('visible');
    return;
  }

  const bw = bar.offsetWidth || 340;
  const bh = bar.offsetHeight || 48;
  const left = Math.max(12, Math.min(winW - bw - 12, sx + sw / 2 - bw / 2));
  let top = sy + sh + 14;
  if (top + bh > winH - 72) {
    top = sy - bh - 14;
  }
  top = Math.max(82, Math.min(winH - bh - 72, top));
  bar.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
  bar.classList.add('visible');
}


function allowedScopesForSelection() {
  if (panelTargetMode === 'map') return ['map'];
  const selList = activeSelectedIds();
  if (!selList.length) return ['map'];
  const selNodes = selList.map(id => node(id)).filter(Boolean);
  if (!selNodes.length) return ['map'];
  const anyHasChildren = selNodes.some(n => children(n.id).length > 0);
  return anyHasChildren ? ['node', 'branch'] : ['node'];
}

function syncToolbar() {
  const m = activeMap();
  const titleInput = $('#map-title-input');
  if (titleInput && m && document.activeElement !== titleInput) {
    titleInput.value = m.name;
  }

  const selList = activeSelectedIds();
  const selNodes = selList.map(id => node(id)).filter(Boolean);
  const sel = selNodes[0] || rootNode();
  const isOnlyRoot = selNodes.length === 1 && selNodes[0].parent === null;
  const anyHasChildren = selNodes.some(n => children(n.id).length > 0);

  const allowed = allowedScopesForSelection();
  if (!allowed.includes(editScope)) {
    editScope = allowed[0];
  }
  if (!anyHasChildren && cardTypoScope === 'branch') {
    cardTypoScope = 'node';
  }
  const st = (panelTargetMode === 'map' || editScope === 'map') ? settings : effectiveStyle(sel);
  const lineSt = panelTargetMode === 'connector' ? normalizeConnectorSpec(activeConnectorDraft) : st;
  const cardSt = effectiveStyle(sel);
  const mapSt = settings;

  const LAYOUT_ICONS = {
    mindmap: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="7.5" y="7.5" width="5" height="5" rx="1.2"/><path d="M7.5 10H3.2M12.5 10h4.3M5 5.6H3.2v8.8H5M15 5.6h1.8v8.8H15"/></svg>',
    right: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7.5" width="4.4" height="5" rx="1.2"/><path d="M6.9 10H11m0 0V5h6M11 10h6M11 10v5h6"/></svg>',
    org: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="7.5" y="2.5" width="5" height="4" rx="1.1"/><rect x="2.2" y="13.2" width="4.2" height="3.8" rx="1"/><rect x="7.9" y="13.2" width="4.2" height="3.8" rx="1"/><rect x="13.6" y="13.2" width="4.2" height="3.8" rx="1"/><path d="M10 6.5V10m-5.7 3.2V10h11.4v3.2M10 10v3.2"/></svg>',
    outline: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 4.5h11.5M6.2 8.8h10.8M9.4 13.1h7.6M6.2 16.8h10.8"/></svg>'
  };
  const layoutBtn = $('#btn-layout-trigger');
  if (layoutBtn && LAYOUT_ICONS[settings.layout]) {
    layoutBtn.innerHTML = LAYOUT_ICONS[settings.layout];
  }

  $$('[data-layout]').forEach(btn => btn.classList.toggle('active', btn.dataset.layout === settings.layout));
  $$('[data-scope]').forEach(btn => btn.classList.toggle('active', btn.dataset.scope === editScope));
  $$('[data-curve]').forEach(btn => btn.classList.toggle('active', btn.dataset.curve === lineSt.curve));
  $$('[data-pattern]').forEach(btn => btn.classList.toggle('active', btn.dataset.pattern === lineSt.pattern));
  $$('[data-arrow]').forEach(btn => btn.classList.toggle('active', btn.dataset.arrow === (lineSt.arrow || 'none')));
  const effLineColor = lineSt.lineColor || '';
  $$('[data-line-color]').forEach(btn => btn.classList.toggle('active', (btn.dataset.lineColor || '').toLowerCase() === effLineColor.toLowerCase()));
  $$('[data-mode]').forEach(btn => btn.classList.toggle('active', sel && btn.dataset.mode === sel.mapping.mode));
  $$('[data-location]').forEach(btn => btn.classList.toggle('active', sel && btn.dataset.location === sel.mapping.location));
  $$('[data-fill]').forEach(btn => btn.classList.toggle('active', btn.dataset.fill.toLowerCase() === st.fill.toLowerCase()));
  const effBorderColor = st.borderColor || (sel && sel.parent === null ? '#0f1115' : '#d4d8e0');
  $$('[data-border-color]').forEach(btn => btn.classList.toggle('active', btn.dataset.borderColor.toLowerCase() === effBorderColor.toLowerCase()));
  $$('[data-border-style]').forEach(btn => btn.classList.toggle('active', btn.dataset.borderStyle === st.borderStyle));
  $$('[data-border-width]').forEach(btn => btn.classList.toggle('active', Math.round(st.borderWidth) === Number(btn.dataset.borderWidth)));
  $$('[data-shape]').forEach(btn => btn.classList.toggle('active', btn.dataset.shape === st.shape));
  $$('[data-shadow]').forEach(btn => btn.classList.toggle('active', btn.dataset.shadow === st.shadow));
  const effShadowColor = st.shadowColor || '#0f1115';
  $$('[data-shadow-color]').forEach(btn => btn.classList.toggle('active', btn.dataset.shadowColor.toLowerCase() === effShadowColor.toLowerCase()));

  const ALIGN_ICONS_18 = {
    left: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M3 5h12M3 9h8.5M3 13h11"/></svg>',
    center: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M3 5h12M4.8 9h8.4M3.6 13h10.8"/></svg>',
    right: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M3 5h12M6.5 9H15M4 13h11"/></svg>'
  };

  // Whole-Map Typography panel (#text-menu) ALWAYS reflects mapSt (settings)
  const mapAlign = mapSt.align || 'left';
  const mapAlignIco = $('#map-align-ico');
  if (mapAlignIco && ALIGN_ICONS_18[mapAlign]) mapAlignIco.innerHTML = ALIGN_ICONS_18[mapAlign];
  const mapFontMeta = FONT_MAP[mapSt.font] || FONT_CATALOG[0];
  const fontTriggerLabel = $('#font-trigger-label');
  if (fontTriggerLabel && mapFontMeta) {
    fontTriggerLabel.textContent = mapFontMeta.label;
    fontTriggerLabel.style.fontFamily = mapFontMeta.stack;
  }
  const rs = $('#readout-size');
  if (rs && document.activeElement !== rs) {
    if (rs.tagName === 'INPUT') rs.value = `${mapSt.size}`;
    else rs.textContent = `${mapSt.size}`;
  }
  $$('#text-menu [data-map-fmt]').forEach(btn => {
    const f = btn.dataset.mapFmt;
    const on = f === 'bold' ? Boolean(mapSt.bold || Number(mapSt.fontWeight) >= 600)
      : f === 'italic' ? Boolean(mapSt.italic)
      : f === 'underline' ? Boolean(mapSt.underline)
      : f === 'strike' ? Boolean(mapSt.strike)
      : false;
    btn.classList.toggle('active', on);
  });
  const mapTextColorDot = $('#map-text-color-dot');
  if (mapTextColorDot) mapTextColorDot.style.background = mapSt.textColor || '#0f1115';

  // Dedicated Card Typography panel (#card-text-menu) ALWAYS reflects cardSt (selected card)
  const cardFontMeta = FONT_MAP[cardSt.font] || FONT_CATALOG[0];
  const cardFontLabel = $('#card-font-label');
  if (cardFontLabel && cardFontMeta) {
    cardFontLabel.textContent = cardFontMeta.label;
    cardFontLabel.style.fontFamily = cardFontMeta.stack;
  }
  const rcs = $('#readout-card-size');
  if (rcs && document.activeElement !== rcs) rcs.value = `${cardSt.size}`;
  $$('#card-text-menu [data-card-fmt]').forEach(btn => {
    const f = btn.dataset.cardFmt;
    const on = f === 'bold' ? Boolean(cardSt.bold || Number(cardSt.fontWeight) >= 600)
      : f === 'italic' ? Boolean(cardSt.italic)
      : f === 'underline' ? Boolean(cardSt.underline)
      : f === 'strike' ? Boolean(cardSt.strike)
      : false;
    btn.classList.toggle('active', on);
  });
  const cardTextColorDot = $('#card-text-color-dot');
  if (cardTextColorDot) cardTextColorDot.style.background = cardSt.textColor || (isDarkHex(cardSt.fill) ? '#ffffff' : '#0f1115');
  const cardAlign = cardSt.align || 'left';
  const cardAlignIco = $('#card-align-ico');
  if (cardAlignIco && ALIGN_ICONS_18[cardAlign]) cardAlignIco.innerHTML = ALIGN_ICONS_18[cardAlign];
  const activeTypoAlign = (panelTargetMode === 'map' ? mapAlign : cardAlign);
  $$('#card-align-submenu [data-typo-align]').forEach(btn => btn.classList.toggle('active', btn.dataset.typoAlign === activeTypoAlign));
  const cardScopeSeg = $('#card-typo-scope-seg');
  const cardScopeDiv = $('#card-typo-scope-divider');
  if (cardScopeSeg) {
    cardScopeSeg.style.display = anyHasChildren ? '' : 'none';
    if (cardScopeDiv) cardScopeDiv.style.display = anyHasChildren ? '' : 'none';
    $$('#card-typo-scope-seg [data-card-typo-scope]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.cardTypoScope === cardTypoScope);
      if (btn.dataset.cardTypoScope === 'node') {
        const lbl = selList.length > 1 ? 'Selected cards' : 'This card';
        btn.setAttribute('aria-label', lbl);
        btn.setAttribute('data-tip', lbl);
      }
      if (btn.dataset.cardTypoScope === 'branch') {
        const lbl = selList.length > 1 ? 'Selected branches' : 'Whole branch';
        btn.setAttribute('aria-label', lbl);
        btn.setAttribute('data-tip', lbl);
      }
    });
  }

  // Advanced Typography & Text Colour submenus reflect active panel mode (map vs card)
  const typoSt = panelTargetMode === 'map' ? mapSt : cardSt;
  const effTextColor = typoSt.textColor || '';
  $$('[data-card-text-color]').forEach(btn => btn.classList.toggle('active', (btn.dataset.cardTextColor || '').toLowerCase() === effTextColor.toLowerCase()));
  const customCardTextCol = $('#custom-card-text-color-input');
  if (customCardTextCol && /^#[0-9a-f]{6}$/i.test(effTextColor)) customCardTextCol.value = effTextColor;
  $$('[data-letter-spacing]').forEach(btn => btn.classList.toggle('active', btn.dataset.letterSpacing === (typoSt.letterSpacing || 'normal')));
  $$('[data-line-height]').forEach(btn => btn.classList.toggle('active', btn.dataset.lineHeight === (typoSt.lineHeight || 'normal')));
  $$('[data-text-transform]').forEach(btn => btn.classList.toggle('active', btn.dataset.textTransform === (typoSt.textTransform || 'none')));
  $$('[data-card-padding]').forEach(btn => btn.classList.toggle('active', btn.dataset.cardPadding === (cardSt.cardPadding || 'normal')));

  $$('[data-badge-mode]').forEach(btn => btn.classList.toggle('active', btn.dataset.badgeMode === (st.badgeMode || 'none')));
  $$('[data-badge-style]').forEach(btn => btn.classList.toggle('active', btn.dataset.badgeStyle === (st.badgeStyle || 'corner')));
  const prefixInput = $('#badge-prefix-input');
  if (prefixInput && document.activeElement !== prefixInput) {
    prefixInput.value = st.badgePrefix !== undefined ? st.badgePrefix : 'STEP';
  }
  $$('[data-header-style]').forEach(btn => btn.classList.toggle('active', btn.dataset.headerStyle === (st.headerStyle || 'none')));
  $$('[data-progress-mode]').forEach(btn => btn.classList.toggle('active', btn.dataset.progressMode === (st.progressMode || 'none')));
  const effWidgetColor = st.widgetColor || '';
  $$('[data-widget-color]').forEach(btn => btn.classList.toggle('active', (btn.dataset.widgetColor || '').toLowerCase() === effWidgetColor.toLowerCase()));
  $$('[data-icon-pos]').forEach(btn => btn.classList.toggle('active', btn.dataset.iconPos === (st.iconPos || 'inline')));
  $$('[data-icon-style]').forEach(btn => btn.classList.toggle('active', btn.dataset.iconStyle === (st.iconStyle || 'line')));
  $$('[data-text-tint]').forEach(btn => btn.classList.toggle('active', btn.dataset.textTint === (st.textTint || 'auto')));
  const iconGrid = $('#widget-icon-grid');
  if (iconGrid) {
    const iconStyleMode = st.iconStyle === 'solid' ? 'solid' : 'line';
    if (!iconGrid.children.length || iconGrid.dataset.renderedStyle !== iconStyleMode) {
      iconGrid.dataset.renderedStyle = iconStyleMode;
      iconGrid.innerHTML = CARD_ICONS.map(ic => {
        const innerSvg = ic.id === 'none'
          ? `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${ic.path}</svg>`
          : cardIconSVG(ic.id, iconStyleMode);
        return `<button type="button" class="icon-pick-btn" data-icon="${escapeHTML(ic.id)}" title="${escapeHTML(ic.label)}" aria-label="${escapeHTML(ic.label)}">${innerSvg}</button>`;
      }).join('');
    }
    const activeIcon = st.icon || 'none';
    $$('#widget-icon-grid [data-icon]').forEach(btn => btn.classList.toggle('active', btn.dataset.icon === activeIcon));
  }
  const widgetTrigger = $('#btn-widget-trigger');
  if (widgetTrigger) {
    const hasWidget = (st.badgeMode && st.badgeMode !== 'none') || (st.icon && st.icon !== 'none') || (st.headerStyle && st.headerStyle !== 'none') || (st.progressMode && st.progressMode !== 'none') || st.textTint === 'accent' || st.textTint === 'title-accent';
    widgetTrigger.classList.toggle('active', Boolean(hasWidget));
  }
  $$('[data-canvas-theme]').forEach(btn => btn.classList.toggle('active', btn.dataset.canvasTheme === (settings.canvasTheme || 'dots')));

  const customFill = $('#custom-fill-input');
  if (customFill && /^#[0-9a-f]{6}$/i.test(st.fill)) customFill.value = st.fill;
  const customBorder = $('#custom-border-input');
  if (customBorder && /^#[0-9a-f]{6}$/i.test(effBorderColor)) customBorder.value = effBorderColor;
  const customShadow = $('#custom-shadow-input');
  if (customShadow && /^#[0-9a-f]{6}$/i.test(effShadowColor)) customShadow.value = effShadowColor;
  const customLineColor = $('#custom-line-color-input');
  if (customLineColor && /^#[0-9a-f]{6}$/i.test(effLineColor)) customLineColor.value = effLineColor;
  const customWidgetColor = $('#custom-widget-color-input');
  if (customWidgetColor && /^#[0-9a-f]{6}$/i.test(effWidgetColor)) customWidgetColor.value = effWidgetColor;

  const shadowOffsetIcon = $('#shadow-trigger-offset');
  if (shadowOffsetIcon) {
    shadowOffsetIcon.setAttribute('stroke', (st.shadow !== 'none' && st.shadow !== 'soft') ? effShadowColor : 'currentColor');
  }

  if (typeof syncAllFontViews === 'function') {
    syncAllFontViews({ light: true });
  }

  const rw = $('#readout-width');
  if (rw) rw.textContent = `${lineSt.width}px`;

  const curveTrigger = $('#btn-curve-trigger');
  const activeCurveBtn = $(`#curve-submenu [data-curve="${lineSt.curve}"]`);
  if (curveTrigger && activeCurveBtn) curveTrigger.innerHTML = activeCurveBtn.innerHTML;

  const patternTrigger = $('#btn-pattern-trigger');
  const activePatternBtn = $(`#pattern-submenu [data-pattern="${lineSt.pattern}"]`);
  if (patternTrigger && activePatternBtn) patternTrigger.innerHTML = activePatternBtn.innerHTML;

  const arrowTrigger = $('#btn-arrow-trigger');
  const activeArrowBtn = $(`#arrow-submenu [data-arrow="${lineSt.arrow || 'none'}"]`);
  if (arrowTrigger && activeArrowBtn) arrowTrigger.innerHTML = activeArrowBtn.innerHTML;

  const lineColorDot = $('#line-color-dot');
  if (lineColorDot) {
    lineColorDot.style.background = effLineColor || (isDarkCanvasTheme() ? '#e5e7eb' : '#141414');
  }
  if (typeof renderMainConnectorBtnIcon === 'function') renderMainConnectorBtnIcon();

  const fillDot = $('#fill-trigger-dot');
  if (fillDot) fillDot.style.background = st.fill;

  const outlineRing = $('#outline-trigger-ring');
  if (outlineRing) {
    outlineRing.style.borderColor = effBorderColor;
    outlineRing.style.borderStyle = st.borderStyle === 'none' ? 'dashed' : st.borderStyle;
    outlineRing.style.opacity = st.borderStyle === 'none' ? '0.32' : '1';
  }

  const shapeTrigger = $('#btn-shape-trigger');
  const activeShapeSvg = $(`#shape-submenu [data-shape="${st.shape}"] svg`);
  if (shapeTrigger && activeShapeSvg) {
    shapeTrigger.innerHTML = activeShapeSvg.outerHTML;
  }

  // Scope indicators on shared Card / Line menus: hidden for Whole map & Draggable Connector tool vs Card/Branch toggle from Card Toolbar
  const isMapPanel = panelTargetMode === 'map';
  const showCycleScope = !isMapPanel && panelTargetMode !== 'connector' && allowed.length > 1;
  const scopeLabels = {
    map: 'Whole map',
    node: selList.length > 1 ? 'Cards' : 'Card',
    branch: selList.length > 1 ? 'Branches' : 'Branch'
  };
  $$('[data-map-only-fx="1"]').forEach(el => { el.style.display = isMapPanel ? '' : 'none'; });
  $$('[data-scope-divider]').forEach(div => { div.style.display = showCycleScope ? '' : 'none'; });
  $$('[data-cycle-scope]').forEach(btn => {
    btn.style.display = showCycleScope ? '' : 'none';
    if (showCycleScope) {
      btn.textContent = scopeLabels[editScope] || 'Card';
      btn.classList.toggle('active', editScope === 'branch');
    }
  });

  const undoBtn = $('#btn-undo');
  if (undoBtn) undoBtn.disabled = history.length === 0;
  const redoBtn = $('#btn-redo');
  if (redoBtn) redoBtn.disabled = future.length === 0;

  // Card toolbar contextual visibility rules
  const isMulti = selList.length > 1;
  const countBadge = $('#float-sel-count');
  if (countBadge) {
    countBadge.style.display = isMulti ? '' : 'none';
    if (isMulti) countBadge.textContent = `${selList.length} selected`;
  }
  $$('#node-float-bar [data-single-only="1"]').forEach(el => {
    el.style.display = isMulti ? 'none' : '';
  });
  const floatSibling = $('#float-btn-sibling');
  if (floatSibling) {
    floatSibling.style.display = (isMulti || isOnlyRoot) ? 'none' : '';
  }
  const floatLine = $('#float-btn-line');
  if (floatLine) {
    floatLine.style.display = isOnlyRoot ? 'none' : '';
  }
  // Hide group 1 divider if creation group has no visible buttons (e.g. multi-select)
  const floatBar = $('#node-float-bar');
  if (floatBar) {
    const createGroup = floatBar.querySelector('[data-float-group="creation"]');
    const createVisible = createGroup && Array.from(createGroup.children).some(el => el.style.display !== 'none');
    if (createGroup) createGroup.style.display = createVisible ? '' : 'none';
    const createDiv = createGroup ? createGroup.nextElementSibling : null;
    if (createDiv && createDiv.classList.contains('divider')) {
      createDiv.style.display = createVisible ? '' : 'none';
    }
  }

  const floatDel = $('#float-btn-delete');
  if (floatDel) {
    const hasDeletable = selList.some(id => {
      const item = node(id);
      return item && item.parent !== null;
    });
    floatDel.disabled = !hasDeletable;
  }

  // Storage mapping scope badge & options
  const storageBadge = $('#storage-scope-badge');
  if (storageBadge) {
    if (panelTargetMode === 'map') {
      storageBadge.textContent = 'Whole map';
    } else if (selList.length > 1) {
      storageBadge.textContent = `${selList.length} cards`;
    } else {
      storageBadge.textContent = sel ? sel.title.slice(0, 18) : 'Selected card';
    }
  }
  const locGroup = $('#location-group');
  if (locGroup) locGroup.style.display = sel && sel.mapping.mode === 'page' ? 'block' : 'none';

  const dbSection = $('#db-section');
  const dbWrap = $('#db-chips');
  if (dbWrap && sel) {
    const showDbs = sel.mapping.mode === 'item' || sel.mapping.mode === 'related';
    if (dbSection) dbSection.style.display = showDbs ? 'block' : 'none';
    if (showDbs) {
      const dbSet = Array.from(new Set([...DEFAULT_DATABASES, ...nodes.map(n => n.mapping.database).filter(Boolean)]));
      dbWrap.innerHTML = dbSet.map(db => `<button type="button" class="db-chip ${sel.mapping.database === db ? 'active' : ''}" data-db="${escapeHTML(db)}" title="Assign database: ${escapeHTML(db)}">${escapeHTML(db)}</button>`).join('');
    }
  }
  positionFloatBar();
}


function renderMapsPopover() {
  const listEl = $('#maps-list');
  if (!listEl) return;
  listEl.innerHTML = library.maps.map(m => `
    <div class="map-item ${m.id === library.activeId ? 'active' : ''}" data-open-map="${escapeHTML(m.id)}">
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHTML(m.name)} <span style="color:var(--ink-soft);font-size:11.5px;">· ${m.nodes.length}</span></span>
      <span class="map-item-actions">
        <button type="button" class="tb-btn icon-only" data-dup-map="${escapeHTML(m.id)}" title="Duplicate map">⧉</button>
        ${library.maps.length > 1 ? `<button type="button" class="tb-btn icon-only" data-del-map="${escapeHTML(m.id)}" title="Delete map">✕</button>` : ''}
      </span>
    </div>
  `).join('');
}


function renderStudioPopover() {
  const themesGrid = $('#studio-themes-grid');
  if (themesGrid) {
    themesGrid.innerHTML = VISUAL_THEMES.map(t => `
      <button type="button" class="theme-card" data-apply-theme="${escapeHTML(t.id)}">
        <div class="theme-preview" style="background:${escapeHTML(t.previewBg)};">
          ${t.previewChips.map(c => `<span class="theme-mini-chip" style="background:${escapeHTML(c.bg)};color:${escapeHTML(c.fg)};border-color:${escapeHTML(c.bd)};">${escapeHTML(c.txt)}</span>`).join('')}
        </div>
        <div class="theme-name">${escapeHTML(t.name)}</div>
        <div class="theme-sub">${escapeHTML(t.sub)}</div>
      </button>
    `).join('');
  }
  const templatesGrid = $('#studio-templates-grid');
  if (templatesGrid) {
    templatesGrid.innerHTML = STARTER_TEMPLATES.map(t => `
      <button type="button" class="theme-card" data-create-template="${escapeHTML(t.id)}">
        <div class="theme-preview" style="background:${escapeHTML(t.previewBg)};">
          ${t.previewChips.map(c => `<span class="theme-mini-chip" style="background:${escapeHTML(c.bg)};color:${escapeHTML(c.fg)};border-color:${escapeHTML(c.bd)};">${escapeHTML(c.txt)}</span>`).join('')}
        </div>
        <div class="theme-name">${escapeHTML(t.name)}</div>
        <div class="theme-sub">${escapeHTML(t.sub)}</div>
      </button>
    `).join('');
  }
  const canvasGrid = $('#studio-canvas-grid');
  if (canvasGrid) {
    const cur = settings.canvasTheme || 'dots';
    canvasGrid.innerHTML = CANVAS_THEMES_META.map(c => `
      <button type="button" class="canvas-opt ${c.id === cur ? 'active' : ''}" data-canvas-theme="${escapeHTML(c.id)}">
        <span class="canvas-swatch" style="${c.swatchStyle}"></span>
        <span>${escapeHTML(c.label)}</span>
      </button>
    `).join('');
  }
}


function renderElementsDrawer() {
  const myComponents = typeof getUserLibraryItems === 'function' ? getUserLibraryItems({ kind: 'component' }) : [];
  const myCards = typeof getUserLibraryItems === 'function' ? getUserLibraryItems({ kind: 'card' }) : [];
  const elPane = $('#el-pane-elements');
  if (elPane) {
    const myCompHtml = myComponents.length ? `
      <div class="el-group">
        <div class="el-group-label" style="display:flex;align-items:center;justify-content:space-between;">
          <span>My Components</span>
          <button type="button" class="mylib-folder-add-btn" data-el-jump-mine="component" data-mylib-no-drag="1">Manage</button>
        </div>
        <div class="el-tile-grid">
          ${myComponents.map(item => {
            const payload = { kind: 'custom-component', templateId: item.id, label: item.name };
            const mini = typeof renderUserTemplateMini === 'function' ? renderUserTemplateMini(item) : escapeHTML(item.name);
            return `
              <button type="button" class="el-tile" data-lib-item='${escapeHTML(JSON.stringify(payload))}'>
                <div class="el-mini-stage">${mini}</div>
                <span class="el-tile-label">${escapeHTML(item.name)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';
    elPane.innerHTML = myCompHtml + ELEMENT_LIBRARY_SECTIONS.map(sec => `
      <div class="el-group">
        <div class="el-group-label">${escapeHTML(sec.label)}</div>
        <div class="el-tile-grid">
          ${sec.items.map(item => {
            const payload = { id: item.id, label: item.label, kind: item.kind, value: item.value, mode: item.mode, style: item.style, pos: item.pos, badgePrefix: item.badgePrefix, blockKind: item.blockKind, cols: item.cols, iconPos: item.iconPos, iconStyle: item.iconStyle };
            const mini = typeof item.renderMini === 'function' ? item.renderMini() : escapeHTML(item.label);
            return `
              <button type="button" class="el-tile" data-lib-item='${escapeHTML(JSON.stringify(payload))}'>
                <div class="el-mini-stage">${mini}</div>
                <span class="el-tile-label">${escapeHTML(item.label)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `).join('');
  }
  const cardPane = $('#el-pane-cards');
  if (cardPane) {
    const myCardsHtml = myCards.length ? `
      <div class="el-group" style="margin-bottom:10px;">
        <div class="el-group-label" style="display:flex;align-items:center;justify-content:space-between;">
          <span>My Card Templates</span>
          <button type="button" class="mylib-folder-add-btn" data-el-jump-mine="card" data-mylib-no-drag="1">Manage</button>
        </div>
        <div class="card-tpl-grid">
          ${myCards.map(item => {
            const folderName = typeof getUserLibraryFolderName === 'function' ? getUserLibraryFolderName(item.folderId) : 'General';
            return `
              <button type="button" class="card-tpl-item" data-lib-item='${escapeHTML(JSON.stringify({ kind: 'custom-card', templateId: item.id, label: item.name }))}'>
                <div class="card-tpl-stage">
                  ${typeof renderUserTemplateMini === 'function' ? renderUserTemplateMini(item) : ''}
                </div>
                <div class="card-tpl-name">${escapeHTML(item.name)}</div>
                <div class="card-tpl-sub">${escapeHTML(folderName)}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';
    cardPane.innerHTML = myCardsHtml + `
      <div class="card-tpl-grid">
        ${CARD_TEMPLATES.map(t => `
          <button type="button" class="card-tpl-item" data-lib-item='${escapeHTML(JSON.stringify({ kind: 'template', templateId: t.id, label: t.name }))}'>
            <div class="card-tpl-stage">
              ${typeof t.renderMini === 'function' ? t.renderMini() : ''}
            </div>
            <div class="card-tpl-name">${escapeHTML(t.name)}</div>
            <div class="card-tpl-sub">${escapeHTML(t.sub)}</div>
          </button>
        `).join('')}
      </div>
    `;
  }
  if (typeof renderMyLibraryPane === 'function') renderMyLibraryPane();
  const iconPane = $('#el-pane-icons');
  if (iconPane) {
    iconPane.innerHTML = `
      <div class="el-group">
        <div class="el-group-label">Drag any icon onto a card</div>
        <div class="el-icon-grid">
          ${CARD_ICONS.map(ic => `
            <button type="button" class="el-icon-tile" title="${escapeHTML(ic.label)}" data-lib-item='${escapeHTML(JSON.stringify({ kind: 'icon', value: ic.id, label: ic.label }))}'>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ic.path}</svg>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }
  const fxPane = $('#el-pane-effects');
  if (fxPane) {
    fxPane.innerHTML = `
      <div class="el-group">
        <div class="el-group-label">Drag an effect onto any card</div>
        <div class="fx-lib-grid">
          ${CARD_EFFECTS_CATALOG.map(fx => `
            <button type="button" class="fx-lib-tile" title="Drag ${escapeHTML(fx.label)} onto a card" data-lib-item='${escapeHTML(JSON.stringify({ kind: 'effect', value: fx.id, label: fx.label + ' effect' }))}'>
              ${fx.demo}
              <span>${escapeHTML(fx.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }
}


function connectorPreviewSVG(rawConn, opts = {}) {
  const conn = normalizeConnectorSpec(rawConn);
  const w = opts.w || 44;
  const h = opts.h || 18;
  const compact = Boolean(opts.compact);
  const onDark = Boolean(opts.onDark);
  const padX = compact ? 5 : 14;
  const x1 = padX;
  const x2 = w - padX;
  const y1 = Math.round(h * 0.72);
  const y2 = Math.round(h * 0.28);
  const midX = (x1 + x2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  let d = '';
  let angle = 0;

  if (conn.curve === 'straight') {
    d = `M ${x1} ${y1} L ${x2} ${y2}`;
    angle = Math.atan2(dy, dx);
  } else if (conn.curve === 'elbow') {
    d = `M ${x1} ${y1} L ${midX.toFixed(1)} ${y1} L ${midX.toFixed(1)} ${y2} L ${x2} ${y2}`;
    angle = 0;
  } else if (conn.curve === 'wave') {
    const q1x = x1 + dx * 0.25;
    const q3x = x1 + dx * 0.75;
    const amp = Math.max(4, h * 0.26);
    const ym = (y1 + y2) / 2;
    d = `M ${x1} ${y1} Q ${q1x.toFixed(1)} ${(ym - amp).toFixed(1)}, ${midX.toFixed(1)} ${ym.toFixed(1)} T ${x2} ${y2}`;
    angle = Math.atan2(y2 - (ym + amp), x2 - q3x);
  } else if (conn.curve === 'loop') {
    const loopR = Math.max(4.5, Math.min(11, h * 0.27));
    const cx = midX;
    const cy = (y1 + y2) / 2;
    d = `M ${x1} ${y1} C ${(cx + loopR * 1.1).toFixed(1)} ${y1}, ${(cx + loopR * 1.25).toFixed(1)} ${(cy - loopR).toFixed(1)}, ${cx.toFixed(1)} ${(cy - loopR).toFixed(1)} C ${(cx - loopR * 1.25).toFixed(1)} ${(cy - loopR).toFixed(1)}, ${(cx - loopR * 1.15).toFixed(1)} ${(cy + loopR * 0.95).toFixed(1)}, ${(cx + loopR * 0.5).toFixed(1)} ${(cy + loopR * 0.5).toFixed(1)} C ${(cx + loopR * 1.6).toFixed(1)} ${y2}, ${(x2 - dx * 0.16).toFixed(1)} ${y2}, ${x2} ${y2}`;
    angle = 0;
  } else {
    d = `M ${x1} ${y1} C ${midX.toFixed(1)} ${y1}, ${midX.toFixed(1)} ${y2}, ${x2} ${y2}`;
    angle = 0;
  }

  let stroke = conn.lineColor || (onDark ? '#f8fafc' : 'var(--ink)');
  if (onDark && stroke.toLowerCase() === '#111111') stroke = '#f8fafc';
  const sw = compact ? Math.min(3.2, Math.max(1.5, conn.width * 0.85)) : Math.min(5, conn.width);
  const dash = conn.pattern === 'dashed'
    ? (compact ? 'stroke-dasharray="4 3"' : 'stroke-dasharray="7 5"')
    : (conn.pattern === 'dotted' ? (compact ? 'stroke-dasharray="1.5 3"' : 'stroke-dasharray="2 4.5"') : '');
  const terminal = edgeTerminalMarkup(conn.arrow, x2, y2, angle, stroke, sw, '1');
  const startDot = compact ? '' : `<circle cx="${x1}" cy="${y1}" r="${Math.max(2.2, sw * 0.9).toFixed(1)}" fill="${stroke}" opacity="0.45" />`;

  return `<svg class="conn-preview-svg" viewBox="0 0 ${w} ${h}" fill="none" aria-hidden="true">${startDot}<path d="${d}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${dash} />${terminal}</svg>`;
}

function mainConnectorBtnSVG(rawConn, isExpanded = false) {
  const conn = normalizeConnectorSpec(rawConn);
  let d = '';
  let sx = 3.2, sy = 15, tipX = 16.2, tipY = 5, angle = 0;

  if (conn.curve === 'straight') {
    sx = 3.4; sy = 15; tipX = 16.2; tipY = 5;
    d = `M ${sx} ${sy} L ${tipX} ${tipY}`;
    angle = Math.atan2(tipY - sy, tipX - sx);
  } else if (conn.curve === 'elbow') {
    sx = 3.2; sy = 15; tipX = 16.2; tipY = 5;
    d = `M ${sx} ${sy} L 9.8 ${sy} L 9.8 ${tipY} L ${tipX} ${tipY}`;
    angle = 0;
  } else if (conn.curve === 'wave') {
    sx = 2.8; sy = 12.2; tipX = 16.6; tipY = 7.8;
    d = `M ${sx} ${sy} Q 6.2 4.8, 9.8 10 T ${tipX} ${tipY}`;
    angle = Math.atan2(tipY - 15.2, tipX - 13.4);
  } else if (conn.curve === 'loop') {
    sx = 2.8; sy = 13.2; tipX = 16.6; tipY = 6.8;
    d = `M ${sx} ${sy} C 7.5 13.2, 11.8 11.8, 11.4 8.2 C 11 5.6, 7.8 5.8, 7.9 8.4 C 8 11.1, 12.2 11.8, ${tipX} ${tipY}`;
    angle = Math.atan2(tipY - 11.8, tipX - 12.2);
  } else {
    sx = 3.2; sy = 15; tipX = 16.2; tipY = 5;
    d = `M ${sx} ${sy} C 9.2 ${sy}, 10.4 ${tipY}, ${tipX} ${tipY}`;
    angle = 0;
  }

  const sw = Number((1.25 + (conn.width - 1) * 0.42).toFixed(2));
  const dash = conn.pattern === 'dashed'
    ? 'stroke-dasharray="3.4 2.5"'
    : (conn.pattern === 'dotted' ? 'stroke-dasharray="0.35 3.1"' : '');

  const darkUi = document.documentElement.getAttribute('data-ui-resolved') === 'dark';
  const darkBg = isExpanded ? !darkUi : darkUi;
  const stroke = conn.lineColor || 'currentColor';
  let halo = '';
  if (conn.lineColor && /^#[0-9a-f]{3,6}$/i.test(conn.lineColor)) {
    const colIsDark = isDarkHex(conn.lineColor);
    if (colIsDark && darkBg) {
      halo = `<path d="${d}" stroke="rgba(255,255,255,0.7)" stroke-width="${(sw + 1.8).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" ${dash} />`;
    } else if (!colIsDark && !darkBg) {
      let c = conn.lineColor.slice(1);
      if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
      const lum = (0.2126 * parseInt(c.slice(0, 2), 16) + 0.7152 * parseInt(c.slice(2, 4), 16) + 0.0722 * parseInt(c.slice(4, 6), 16)) / 255;
      if (lum > 0.78) {
        halo = `<path d="${d}" stroke="rgba(15,17,21,0.34)" stroke-width="${(sw + 1.4).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" ${dash} />`;
      }
    }
  }

  const deg = ((angle * 180) / Math.PI).toFixed(1);
  const sz = Math.max(4.4, 3.1 + sw * 0.95);
  let term = '';
  if (conn.arrow === 'dot') {
    const r = Math.max(2.1, sw * 0.92);
    term = `<circle cx="${tipX.toFixed(1)}" cy="${tipY.toFixed(1)}" r="${r.toFixed(1)}" fill="${stroke}" />`;
  } else if (conn.arrow === 'arrow') {
    term = `<g transform="translate(${tipX.toFixed(1)}, ${tipY.toFixed(1)}) rotate(${deg})" fill="${stroke}"><polygon points="0,0 ${(-sz).toFixed(1)},${(-sz * 0.62).toFixed(1)} ${(-sz * 0.76).toFixed(1)},0 ${(-sz).toFixed(1)},${(sz * 0.62).toFixed(1)}" /></g>`;
  } else if (conn.arrow === 'open-arrow') {
    term = `<g transform="translate(${tipX.toFixed(1)}, ${tipY.toFixed(1)}) rotate(${deg})" fill="none" stroke="${stroke}" stroke-width="${Math.max(1.4, sw * 0.92).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"><path d="M ${(-sz).toFixed(1)} ${(-sz * 0.58).toFixed(1)} L 0 0 L ${(-sz).toFixed(1)} ${(sz * 0.58).toFixed(1)}" /></g>`;
  } else {
    const rEnd = Math.max(1.15, sw * 0.58);
    term = `<circle cx="${tipX.toFixed(1)}" cy="${tipY.toFixed(1)}" r="${rEnd.toFixed(2)}" fill="${stroke}" />`;
  }

  const startDot = `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${Math.max(1.15, sw * 0.58).toFixed(2)}" fill="${stroke}" />`;
  return `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">${halo}${startDot}<path d="${d}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${dash} />${term}</svg>`;
}

function renderMainConnectorBtnIcon() {
  const btn = $('#btn-connectors-library-trigger');
  if (!btn) return;
  const isExp = btn.getAttribute('aria-expanded') === 'true';
  btn.innerHTML = mainConnectorBtnSVG(activeConnectorDraft, isExp);
}


$('#node-float-bar').addEventListener('click', e => {
  const btn = e.target.closest('[data-float]');
  if (!btn) return;
  e.stopPropagation();
  const act = btn.dataset.float;
  if (act === 'child') { closeOverlays(); addChild(selectedId); }
  else if (act === 'sibling') { closeOverlays(); addSibling(selectedId); }
  else if (act === 'note') {
    closeOverlays();
    if (editingNoteId === selectedId) commitNoteEdit(true);
    else beginNoteEdit(selectedId);
  }
  else if (act === 'card-layout') {
    panelTargetMode = 'card';
    if (editScope === 'map') editScope = 'node';
    syncToolbar();
    openDropdownAnchored('card-layout-menu', btn);
  }
  else if (act === 'containers') {
    panelTargetMode = 'card';
    if (editScope === 'map') editScope = 'node';
    syncCardContainersMenu();
    openDropdownAnchored('card-containers-menu', btn);
  }
  else if (act === 'text') {
    panelTargetMode = 'card';
    if (editScope === 'map') editScope = 'node';
    syncToolbar();
    openDropdownAnchored('card-text-menu', btn);
  }
  else if (act === 'line' || act === 'card') {
    panelTargetMode = 'card';
    if (editScope === 'map') editScope = 'node';
    syncToolbar();
    openDropdownAnchored(`${act}-menu`, btn);
  }
  else if (act === 'effects') {
    panelTargetMode = 'card';
    if (editScope === 'map') editScope = 'node';
    syncToolbar();
    openDropdownAnchored('shadow-submenu', btn);
  }
  else if (act === 'storage') {
    panelTargetMode = 'card';
    syncToolbar();
    openDropdownAnchored('storage-menu', btn);
  }
  else if (act === 'delete') { closeOverlays(); deleteNode(selectedId); }
  else if (act === 'more') {
    const r = btn.getBoundingClientRect();
    closeOverlays();
    openContextMenuAt(r.left, r.bottom + 8);
  }
});

$$('[data-layout]').forEach(btn => btn.addEventListener('click', () => {
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  settings = cleanSettings({ ...settings, layout: btn.dataset.layout });
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 360 } });
  fitView();
  closeOverlays();
}));

$$('[data-scope]').forEach(btn => btn.addEventListener('click', () => {
  editScope = btn.dataset.scope;
  syncToolbar();
}));

$$('[data-cycle-scope]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  const order = allowedScopesForSelection();
  if (order.length <= 1) return;
  const idx = order.indexOf(editScope);
  editScope = order[(idx + 1) % order.length];
  syncToolbar();
}));

$$('[data-curve]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ curve: btn.dataset.curve });
  closeSubOverlays();
}));
$$('[data-pattern]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ pattern: btn.dataset.pattern });
  closeSubOverlays();
}));
const arrowSubmenuEl = $('#arrow-submenu');
if (arrowSubmenuEl) arrowSubmenuEl.addEventListener('click', e => e.stopPropagation());
$$('[data-arrow]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ arrow: btn.dataset.arrow });
  closeSubOverlays();
}));
const lineColorSubmenuEl = $('#line-color-submenu');
if (lineColorSubmenuEl) lineColorSubmenuEl.addEventListener('click', e => e.stopPropagation());
$$('[data-line-color]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ lineColor: btn.dataset.lineColor });
}));
const customLineColorInput = $('#custom-line-color-input');
if (customLineColorInput) {
  customLineColorInput.addEventListener('click', e => e.stopPropagation());
  customLineColorInput.addEventListener('input', e => applyStyleChange({ lineColor: e.target.value }));
}

$$('[data-fill]').forEach(btn => btn.addEventListener('click', () => applyStyleChange({ fill: btn.dataset.fill })));
const customFillInput = $('#custom-fill-input');
if (customFillInput) {
  customFillInput.addEventListener('input', e => applyStyleChange({ fill: e.target.value }));
}
$$('[data-border-color]').forEach(btn => btn.addEventListener('click', () => applyStyleChange({ borderColor: btn.dataset.borderColor })));
const customBorderInput = $('#custom-border-input');
if (customBorderInput) {
  customBorderInput.addEventListener('input', e => applyStyleChange({ borderColor: e.target.value }));
}
$$('[data-border-style]').forEach(btn => btn.addEventListener('click', () => applyStyleChange({ borderStyle: btn.dataset.borderStyle })));
$$('[data-border-width]').forEach(btn => btn.addEventListener('click', () => applyStyleChange({ borderWidth: Number(btn.dataset.borderWidth) })));
$$('[data-shape]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ shape: btn.dataset.shape });
  closeSubOverlays();
}));
$$('[data-shadow]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ shadow: btn.dataset.shadow });
}));
$$('[data-shadow-color]').forEach(btn => btn.addEventListener('click', () => {
  const sel = node(activeSelectedIds()[0]) || rootNode();
  const curShadow = (panelTargetMode === 'map' ? settings : effectiveStyle(sel)).shadow;
  const patch = { shadowColor: btn.dataset.shadowColor };
  if (curShadow === 'none' || curShadow === 'soft') patch.shadow = 'offset';
  applyStyleChange(patch);
}));
const customShadowInput = $('#custom-shadow-input');
if (customShadowInput) {
  customShadowInput.addEventListener('input', e => {
    const sel = node(activeSelectedIds()[0]) || rootNode();
    const curShadow = (panelTargetMode === 'map' ? settings : effectiveStyle(sel)).shadow;
    const patch = { shadowColor: e.target.value };
    if (curShadow === 'none' || curShadow === 'soft') patch.shadow = 'offset';
    applyStyleChange(patch);
  });
}

// Card / Map typography alignment sub-toolbar (#card-align-submenu)
const cardAlignSubEl = $('#card-align-submenu');
if (cardAlignSubEl) cardAlignSubEl.addEventListener('click', e => e.stopPropagation());
$$('#card-align-submenu [data-typo-align]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ align: btn.dataset.typoAlign }, { forceScope: panelTargetMode === 'map' ? 'map' : cardTypoScope });
  closeSubOverlays();
}));
$$('[data-card-typo-scope]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  const nextScope = btn.dataset.cardTypoScope;
  if (nextScope === 'node' || nextScope === 'branch') {
    cardTypoScope = nextScope;
    syncToolbar();
  }
}));
const btnCardTypoReset = $('#btn-card-typo-reset');
if (btnCardTypoReset) {
  btnCardTypoReset.addEventListener('click', e => {
    e.stopPropagation();
    resetCardTypography(cardTypoScope);
  });
}

// Card / Map default text colour submenu
const cardTextColorSub = $('#card-text-color-submenu');
if (cardTextColorSub) cardTextColorSub.addEventListener('click', e => e.stopPropagation());
$$('[data-card-text-color]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ textColor: btn.dataset.cardTextColor }, { forceScope: panelTargetMode === 'map' ? 'map' : cardTypoScope });
}));
const customCardTextColorInput = $('#custom-card-text-color-input');
if (customCardTextColorInput) {
  customCardTextColorInput.addEventListener('click', e => e.stopPropagation());
  customCardTextColorInput.addEventListener('input', e => {
    applyStyleChange({ textColor: e.target.value }, { forceScope: panelTargetMode === 'map' ? 'map' : cardTypoScope });
  });
}

// Advanced Typography submenu (Letter spacing, Line height, Text case)
const cardTypoAdvSub = $('#card-typo-adv-submenu');
if (cardTypoAdvSub) cardTypoAdvSub.addEventListener('click', e => e.stopPropagation());
$$('[data-letter-spacing]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ letterSpacing: btn.dataset.letterSpacing }, { forceScope: panelTargetMode === 'map' ? 'map' : cardTypoScope });
}));
$$('[data-line-height]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ lineHeight: btn.dataset.lineHeight }, { forceScope: panelTargetMode === 'map' ? 'map' : cardTypoScope });
}));
$$('[data-text-transform]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ textTransform: btn.dataset.textTransform }, { forceScope: panelTargetMode === 'map' ? 'map' : cardTypoScope });
}));

// Card Layout submenu (Card Toolbar Group 2)
const cardLayoutMenuEl = $('#card-layout-menu');
if (cardLayoutMenuEl) cardLayoutMenuEl.addEventListener('click', e => e.stopPropagation());
$$('[data-card-padding]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ cardPadding: btn.dataset.cardPadding }, { forceScope: 'node' });
}));
const btnCardAddCols = $('#btn-card-add-cols');
if (btnCardAddCols) {
  btnCardAddCols.addEventListener('click', () => {
    const selList = activeSelectedIds();
    if (!selList.length) return;
    pushHistory();
    selList.forEach(id => {
      const target = node(id);
      if (!target) return;
      insertCardItem(target, { kind: 'row', cols: 2 }, -1, false);
      normalizeNode(target);
      delete measuredHeights[id];
    });
    layout();
    persist();
    render();
    closeOverlays();
    toast('Added 2-column row');
  });
}

// Shared helper to add a matching column/item inside a container
function addContainerChildItem(nodeId, blockId) {
  const target = node(nodeId);
  if (!target || !Array.isArray(target.blocks)) return false;
  const blk = target.blocks.find(b => b.id === blockId);
  if (!blk || blk.kind !== 'container' || isListGroup(blk) || blk.textBox) return false;
  if (isBlockLockedByContainer(target, blockId, true)) {
    toast('Container is locked — unlock it to add items');
    return false;
  }
  pushHistory();
  const existing = (blk.children || []).map(cid => target.blocks.find(b => b.id === cid)).filter(Boolean);
  const lastChild = existing[existing.length - 1];
  const newBlocks = [];
  let addedId = '';
  if (lastChild && lastChild.kind === 'container' && !lastChild.textBox && !isListGroup(lastChild)) {
    const col = createCustomBlockObj('container');
    col.title = lastChild.containerHeader === 'num-cell' ? '' : `Column ${existing.length + 1}`;
    col.flow = lastChild.flow || 'vertical';
    if (lastChild.blockBg) col.blockBg = lastChild.blockBg;
    if (lastChild.blockBorder) col.blockBorder = lastChild.blockBorder;
    if (lastChild.blockBorderColor) col.blockBorderColor = lastChild.blockBorderColor;
    if (lastChild.blockRadius) col.blockRadius = lastChild.blockRadius;
    if (lastChild.blockPattern) col.blockPattern = lastChild.blockPattern;
    if (lastChild.containerPad) col.containerPad = lastChild.containerPad;
    if (lastChild.containerHeader) col.containerHeader = lastChild.containerHeader;
    if (lastChild.containerAccent) col.containerAccent = lastChild.containerAccent;
    if (lastChild.containerHeader === 'num-cell') col.containerBadge = String(existing.length + 1);
    const lastInner = (lastChild.children || []).map(cid => target.blocks.find(b => b.id === cid)).find(Boolean);
    const tb = createCustomBlockObj('textbox');
    tb.placeholder = lastInner && typeof lastInner.placeholder === 'string' ? lastInner.placeholder : '';
    tb.height = lastInner?.height || 66;
    if (lastInner?.blockPattern) tb.blockPattern = lastInner.blockPattern;
    if (lastInner?.blockBorder) tb.blockBorder = lastInner.blockBorder;
    if (lastInner?.blockRadius) tb.blockRadius = lastInner.blockRadius;
    if (lastInner?.blockBg) tb.blockBg = lastInner.blockBg;
    col.children = [tb.id];
    newBlocks.push(tb, col);
    addedId = col.id;
  } else {
    const tb = createCustomBlockObj('textbox');
    tb.placeholder = lastChild && typeof lastChild.placeholder === 'string' ? lastChild.placeholder : 'Write text…';
    if (lastChild?.height) tb.height = lastChild.height;
    if (lastChild?.blockPattern) tb.blockPattern = lastChild.blockPattern;
    if (lastChild?.blockBorder) tb.blockBorder = lastChild.blockBorder;
    if (lastChild?.blockRadius) tb.blockRadius = lastChild.blockRadius;
    if (lastChild?.blockBg) tb.blockBg = lastChild.blockBg;
    newBlocks.push(tb);
    addedId = tb.id;
  }
  target.blocks.push(...newBlocks);
  blk.children = [...(blk.children || []), addedId];
  normalizeNode(target);
  delete measuredHeights[nodeId];
  layout(); persist(); render();
  return true;
}

// Containers & Boxes dropdown (Card Toolbar Group 2)
let activeContainerMenuBlockId = null;
function collectCardContainerMenuItems(n) {
  if (!n || !Array.isArray(n.blocks)) return [];
  const map = new Map(n.blocks.map(b => [b.id, b]));
  const rowsById = new Map((Array.isArray(n.rows) ? n.rows : []).map(r => [r.id, r]));
  const owned = new Set();
  n.blocks.forEach(b => {
    if (b.kind === 'container' && Array.isArray(b.children)) {
      b.children.forEach(cid => {
        owned.add(cid);
        const r = rowsById.get(cid);
        if (r) r.cols.forEach(c => c.keys.forEach(k => owned.add(k)));
      });
    }
  });
  const out = [];
  const seen = new Set();
  const isEditableEntry = b => b && (
    (b.kind === 'container' && !isListGroup(b))
    || b.kind === 'heading'
    || (b.kind === 'textbox' && !b.paragraph)
    || b.kind === 'image'
  );
  function labelFor(b) {
    if (b.kind === 'image') return 'Image Frame';
    if (b.kind === 'heading') return b.text?.trim() ? `Heading · ${b.text.trim().slice(0, 16)}` : 'Heading Box';
    if (b.kind === 'container' && b.textBox) {
      const pat = b.blockPattern && b.blockPattern !== 'none' ? ({ dotgrid: 'Dot-Grid', graph: 'Graph', ruled: 'Ruled' }[b.blockPattern] + ' ') : '';
      return `${pat}Text Box`;
    }
    if (b.kind === 'container') {
      const lockMark = b.locked ? ' 🔒' : '';
      if (b.containerDividers) return `Split Grid (${(b.children || []).length})${lockMark}`;
      if (b.containerHeader === 'num-cell') {
        const badge = b.containerBadge || '1';
        return `${badge}${b.title ? ' · ' + b.title.slice(0, 14) : ' · Column'}${lockMark}`;
      }
      return `${(b.title && b.title.trim()) ? b.title.trim().slice(0, 18) : 'Container'}${lockMark}`;
    }
    return 'Text Box';
  }
  function walk(id, depth) {
    if (!id || seen.has(id)) return;
    if (rowsById.has(id)) {
      seen.add(id);
      rowsById.get(id).cols.forEach(c => c.keys.forEach(k => walk(k, depth)));
      return;
    }
    const b = map.get(id);
    if (!b) return;
    seen.add(id);
    if (isEditableEntry(b)) out.push({ blk: b, depth, label: labelFor(b) });
    if (b.kind === 'container' && !b.textBox && Array.isArray(b.children)) {
      b.children.forEach(cid => walk(cid, depth + 1));
    }
  }
  const roots = effectiveBlockOrder(n).filter(k => (map.has(k) || rowsById.has(k)) && !owned.has(k));
  roots.forEach(k => walk(k, 0));
  n.blocks.forEach(b => { if (!seen.has(b.id) && isEditableEntry(b)) walk(b.id, 0); });
  return out;
}

function syncCardContainersMenu() {
  const menu = $('#card-containers-menu');
  const listEl = $('#ctr-menu-targets');
  const ctrlEl = $('#ctr-menu-controls');
  if (!menu || !listEl || !ctrlEl) return;
  const n = node(selectedId);
  if (!n) { listEl.innerHTML = ''; ctrlEl.style.display = 'none'; return; }
  const items = collectCardContainerMenuItems(n);
  if (!items.length) {
    activeContainerMenuBlockId = null;
    listEl.innerHTML = `<div style="font-size:11px;color:var(--ink-soft);padding:4px 2px;">No containers or boxes on this card yet.</div>`;
    ctrlEl.style.display = 'none';
    return;
  }
  if (!items.some(it => it.blk.id === activeContainerMenuBlockId)) {
    activeContainerMenuBlockId = items[0].blk.id;
  }
  listEl.innerHTML = items.map(it => {
    const active = it.blk.id === activeContainerMenuBlockId;
    const padL = 6 + Math.min(3, it.depth) * 12;
    const prefix = it.depth > 0 ? '↳ ' : '';
    return `<button type="button" class="widget-chip${active ? ' active' : ''}" data-cm-target="${escapeHTML(it.blk.id)}" style="justify-content:flex-start;text-align:left;padding:4px 8px 4px ${padL}px;width:100%;font-size:11px;">${escapeHTML(prefix + it.label)}</button>`;
  }).join('');

  const blk = n.blocks?.find(b => b.id === activeContainerMenuBlockId);
  if (!blk) { ctrlEl.style.display = 'none'; return; }
  ctrlEl.style.display = '';

  const isRegCtr = blk.kind === 'container' && !isListGroup(blk) && !blk.textBox;
  const isTb = blk.textBox === true || blk.kind === 'textbox' || blk.kind === 'heading';
  const isImg = blk.kind === 'image';
  const ctrActSec = $('#cm-ctr-actions-sec');
  const ctrStyleSec = $('#cm-ctr-style-sec');
  const tbActSec = $('#cm-tb-actions-sec');
  const imgActSec = $('#cm-img-actions-sec');
  const patSec = $('#cm-pattern-sec');
  if (ctrActSec) ctrActSec.style.display = isRegCtr ? '' : 'none';
  if (ctrStyleSec) ctrStyleSec.style.display = isRegCtr ? '' : 'none';
  if (tbActSec) tbActSec.style.display = isTb ? '' : 'none';
  if (imgActSec) imgActSec.style.display = isImg ? '' : 'none';
  if (patSec) patSec.style.display = isImg ? 'none' : '';

  const curBg = blk.blockBg || '';
  const curBd = blk.blockBorder || 'none';
  const curBdCol = blk.blockBorderColor || '';
  const curRad = blk.blockRadius || 'soft';
  const curPat = blk.blockPattern || 'none';
  const curHdr = blk.containerHeader || 'default';
  const curAcc = blk.containerAccent || '#e98a75';
  const curPad = blk.containerPad || 'normal';
  const curDiv = blk.containerDividers === true ? '1' : '0';
  const curFlow = blk.flow || 'vertical';
  const curOver = blk.overflow === 'scroll' ? 'scroll' : 'grow';

  menu.querySelectorAll('[data-cm-flow]').forEach(b => b.classList.toggle('active', b.dataset.cmFlow === curFlow));
  menu.querySelectorAll('[data-cm-overflow]').forEach(b => b.classList.toggle('active', b.dataset.cmOverflow === curOver));
  menu.querySelectorAll('[data-cm-bg]').forEach(b => b.classList.toggle('active', (b.dataset.cmBg || '').toLowerCase() === curBg.toLowerCase()));
  menu.querySelectorAll('[data-cm-border]').forEach(b => b.classList.toggle('active', b.dataset.cmBorder === curBd));
  menu.querySelectorAll('[data-cm-border-color]').forEach(b => b.classList.toggle('active', (b.dataset.cmBorderColor || '').toLowerCase() === curBdCol.toLowerCase()));
  menu.querySelectorAll('[data-cm-radius]').forEach(b => b.classList.toggle('active', b.dataset.cmRadius === curRad));
  menu.querySelectorAll('[data-cm-pattern]').forEach(b => b.classList.toggle('active', b.dataset.cmPattern === curPat));
  menu.querySelectorAll('[data-cm-header]').forEach(b => b.classList.toggle('active', b.dataset.cmHeader === curHdr));
  menu.querySelectorAll('[data-cm-accent]').forEach(b => b.classList.toggle('active', (b.dataset.cmAccent || '').toLowerCase() === curAcc.toLowerCase()));
  menu.querySelectorAll('[data-cm-pad]').forEach(b => b.classList.toggle('active', b.dataset.cmPad === curPad));
  menu.querySelectorAll('[data-cm-dividers]').forEach(b => b.classList.toggle('active', b.dataset.cmDividers === curDiv));

  const lockBtn = $('#cm-lock-btn');
  if (lockBtn) {
    lockBtn.classList.toggle('active', Boolean(blk.locked));
    lockBtn.textContent = blk.locked ? '🔒 Locked' : '🔓 Unlocked';
  }
  const addBtn = $('#cm-add-item-btn');
  if (addBtn) addBtn.textContent = curFlow === 'horizontal' ? '+ Add Column' : '+ Add Item';
  const colBtn = $('#cm-collapse-btn');
  if (colBtn) colBtn.textContent = blk.collapsed ? 'Expand' : 'Collapse';
  const bgInp = $('#cm-custom-bg-input');
  if (bgInp && /^#[0-9a-f]{6}$/i.test(curBg)) bgInp.value = curBg;
  const bdInp = $('#cm-custom-bd-input');
  if (bdInp && /^#[0-9a-f]{6}$/i.test(curBdCol)) bdInp.value = curBdCol;
  const accInp = $('#cm-custom-acc-input');
  if (accInp && /^#[0-9a-f]{6}$/i.test(curAcc)) accInp.value = curAcc;
}

const cardContainersMenuEl = $('#card-containers-menu');
if (cardContainersMenuEl) {
  cardContainersMenuEl.addEventListener('click', e => {
    e.stopPropagation();
    const n = node(selectedId);
    if (!n) return;

    const studioBtn = e.target.closest('[data-cm-studio]');
    if (studioBtn) {
      closeOverlays();
      const mode = studioBtn.dataset.cmStudio;
      if (typeof openComponentCreator === 'function') {
        openComponentCreator({
          fromNode: n,
          saveKind: mode === 'save' ? 'card' : 'component',
          focusName: mode === 'save'
        });
      }
      return;
    }

    const insBtn = e.target.closest('[data-cm-insert]');
    if (insBtn) {
      pushHistory();
      const kind = insBtn.dataset.cmInsert;
      if (kind === 'split-grid') insertCardItem(n, { kind: 'split-grid' }, -1, false);
      else insertCardItem(n, { kind: 'custom-block', blockKind: kind }, -1, false);
      normalizeNode(n);
      const last = n.blocks?.[n.blocks.length - 1];
      if (last) activeContainerMenuBlockId = last.id;
      delete measuredHeights[n.id];
      layout(); persist(); render();
      syncCardContainersMenu();
      return;
    }

    const tgtBtn = e.target.closest('[data-cm-target]');
    if (tgtBtn) {
      activeContainerMenuBlockId = tgtBtn.dataset.cmTarget;
      syncCardContainersMenu();
      return;
    }

    const bid = activeContainerMenuBlockId;
    const blk = bid ? n.blocks?.find(b => b.id === bid) : null;
    if (!blk) return;

    const patchBlock = patch => {
      updateCardCustomBlock(n.id, bid, patch);
      syncCardContainersMenu();
    };

    const flowBtn = e.target.closest('[data-cm-flow]');
    if (flowBtn) {
      if (isBlockLockedByContainer(n, bid, true)) { toast('Container is locked — unlock it to change layout'); return; }
      patchBlock({ flow: flowBtn.dataset.cmFlow });
      return;
    }
    const lockBtn = e.target.closest('[data-cm-lock]');
    if (lockBtn) {
      const nextLocked = !blk.locked;
      patchBlock({ locked: nextLocked });
      toast(nextLocked ? 'Container layout locked' : 'Container layout unlocked');
      return;
    }
    const overBtn = e.target.closest('[data-cm-overflow]');
    if (overBtn) { patchBlock({ overflow: overBtn.dataset.cmOverflow }); return; }

    const actBtn = e.target.closest('[data-cm-act]');
    if (actBtn) {
      const a = actBtn.dataset.cmAct;
      if (a === 'add-item') { addContainerChildItem(n.id, bid); syncCardContainersMenu(); return; }
      if (a === 'collapse') { patchBlock({ collapsed: !blk.collapsed }); return; }
      if (a === 'img-pick') { triggerCardImageUpload(n.id, bid, 'src'); return; }
      if (a === 'ungroup' || a === 'delete') {
        if (removeCardCustomBlock(n.id, bid)) {
          activeContainerMenuBlockId = null;
          syncCardContainersMenu();
        }
        return;
      }
    }

    const bgBtn = e.target.closest('[data-cm-bg]');
    if (bgBtn) { patchBlock({ blockBg: bgBtn.dataset.cmBg }); return; }
    const bdBtn = e.target.closest('[data-cm-border]');
    if (bdBtn) { patchBlock({ blockBorder: bdBtn.dataset.cmBorder }); return; }
    const bdcBtn = e.target.closest('[data-cm-border-color]');
    if (bdcBtn) { patchBlock({ blockBorderColor: bdcBtn.dataset.cmBorderColor }); return; }
    const radBtn = e.target.closest('[data-cm-radius]');
    if (radBtn) { patchBlock({ blockRadius: radBtn.dataset.cmRadius }); return; }
    const patBtn = e.target.closest('[data-cm-pattern]');
    if (patBtn) { patchBlock({ blockPattern: patBtn.dataset.cmPattern }); return; }
    const hdrBtn = e.target.closest('[data-cm-header]');
    if (hdrBtn) { patchBlock({ containerHeader: hdrBtn.dataset.cmHeader }); return; }
    const accBtn = e.target.closest('[data-cm-accent]');
    if (accBtn) { patchBlock({ containerAccent: accBtn.dataset.cmAccent }); return; }
    const padBtn = e.target.closest('[data-cm-pad]');
    if (padBtn) { patchBlock({ containerPad: padBtn.dataset.cmPad }); return; }
    const divBtn = e.target.closest('[data-cm-dividers]');
    if (divBtn) { patchBlock({ containerDividers: divBtn.dataset.cmDividers === '1' }); }
  });
  cardContainersMenuEl.addEventListener('input', e => {
    const n = node(selectedId);
    const bid = activeContainerMenuBlockId;
    if (!n || !bid) return;
    if (e.target.id === 'cm-custom-bg-input') { updateCardCustomBlock(n.id, bid, { blockBg: e.target.value }); syncCardContainersMenu(); }
    else if (e.target.id === 'cm-custom-bd-input') { updateCardCustomBlock(n.id, bid, { blockBorderColor: e.target.value }); syncCardContainersMenu(); }
    else if (e.target.id === 'cm-custom-acc-input') { updateCardCustomBlock(n.id, bid, { containerAccent: e.target.value }); syncCardContainersMenu(); }
  });
}
const btnCardResetSize = $('#btn-card-reset-size');
if (btnCardResetSize) {
  btnCardResetSize.addEventListener('click', () => {
    const selList = activeSelectedIds();
    if (!selList.length) return;
    pushHistory();
    selList.forEach(id => {
      const target = node(id);
      if (!target || !target.style) return;
      delete target.style.customWidth;
      delete target.style.customHeight;
      delete measuredHeights[id];
    });
    layout();
    persist();
    render();
    closeOverlays();
    toast('Reset card to auto size');
  });
}

// Scoped List Appearance submenus (Content Toolbar Group 7 — Checkbox, Bullet, Numbering)
const checkSubmenuEl = $('#check-submenu');
if (checkSubmenuEl) {
  checkSubmenuEl.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); });
  checkSubmenuEl.addEventListener('click', e => e.stopPropagation());
}
$$('[data-check-style]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('check', { checkStyle: btn.dataset.checkStyle });
}));
$$('[data-check-effect]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('check', { checkEffect: btn.dataset.checkEffect });
}));
$$('[data-check-color]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('check', { checkColor: btn.dataset.checkColor });
}));
const customCheckColorInput = $('#custom-check-color-input');
if (customCheckColorInput) {
  customCheckColorInput.addEventListener('click', e => e.stopPropagation());
  customCheckColorInput.addEventListener('input', e => {
    if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('check', { checkColor: e.target.value });
  });
}

const bulletSubmenuEl = $('#bullet-submenu');
if (bulletSubmenuEl) {
  bulletSubmenuEl.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); });
  bulletSubmenuEl.addEventListener('click', e => e.stopPropagation());
}
$$('[data-bullet-style]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('bullet', { bulletStyle: btn.dataset.bulletStyle });
}));
$$('[data-bullet-color]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('bullet', { bulletColor: btn.dataset.bulletColor });
}));
const customBulletColorInput = $('#custom-bullet-color-input');
if (customBulletColorInput) {
  customBulletColorInput.addEventListener('click', e => e.stopPropagation());
  customBulletColorInput.addEventListener('input', e => {
    if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('bullet', { bulletColor: e.target.value });
  });
}

const numberSubmenuEl = $('#number-submenu');
if (numberSubmenuEl) {
  numberSubmenuEl.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); });
  numberSubmenuEl.addEventListener('click', e => e.stopPropagation());
}
$$('[data-number-style]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('number', { numberStyle: btn.dataset.numberStyle });
}));
$$('[data-number-color]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('number', { numberColor: btn.dataset.numberColor });
}));
const customNumberColorInput = $('#custom-number-color-input');
if (customNumberColorInput) {
  customNumberColorInput.addEventListener('click', e => e.stopPropagation());
  customNumberColorInput.addEventListener('input', e => {
    if (typeof applyScopedListAppearance === 'function') applyScopedListAppearance('number', { numberColor: e.target.value });
  });
}

const widgetSubmenuEl = $('#widget-submenu');
if (widgetSubmenuEl) {
  widgetSubmenuEl.addEventListener('click', e => e.stopPropagation());
}
$$('[data-badge-mode]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ badgeMode: btn.dataset.badgeMode });
}));
$$('[data-badge-style]').forEach(btn => btn.addEventListener('click', () => {
  const sel = node(activeSelectedIds()[0]) || rootNode();
  const curMode = (panelTargetMode === 'map' || editScope === 'map' ? settings : effectiveStyle(sel)).badgeMode;
  const patch = { badgeStyle: btn.dataset.badgeStyle };
  if (btn.dataset.badgeStyle === 'overhang' || btn.dataset.badgeStyle === 'duotone') {
    patch.badgePos = 'left-spine';
    if (!curMode || curMode === 'none') patch.badgeMode = 'plain';
  } else if (!curMode || curMode === 'none') {
    patch.badgeMode = 'num';
  }
  applyStyleChange(patch);
}));
$$('[data-icon-pos]').forEach(btn => btn.addEventListener('click', () => {
  const sel = node(activeSelectedIds()[0]) || rootNode();
  const curIcon = (panelTargetMode === 'map' || editScope === 'map' ? settings : effectiveStyle(sel)).icon;
  const patch = { iconPos: btn.dataset.iconPos };
  if (!curIcon || curIcon === 'none') patch.icon = 'person';
  applyStyleChange(patch);
}));
$$('[data-icon-style]').forEach(btn => btn.addEventListener('click', () => {
  const sel = node(activeSelectedIds()[0]) || rootNode();
  const curIcon = (panelTargetMode === 'map' || editScope === 'map' ? settings : effectiveStyle(sel)).icon;
  const patch = { iconStyle: btn.dataset.iconStyle };
  if (!curIcon || curIcon === 'none') patch.icon = 'person';
  applyStyleChange(patch);
}));
$$('[data-text-tint]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ textTint: btn.dataset.textTint });
}));
$$('[data-header-style]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ headerStyle: btn.dataset.headerStyle });
}));
$$('[data-progress-mode]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ progressMode: btn.dataset.progressMode });
}));
$$('[data-widget-color]').forEach(btn => btn.addEventListener('click', () => {
  applyStyleChange({ widgetColor: btn.dataset.widgetColor });
}));
const customWidgetColorInput = $('#custom-widget-color-input');
if (customWidgetColorInput) {
  customWidgetColorInput.addEventListener('click', e => e.stopPropagation());
  customWidgetColorInput.addEventListener('input', e => applyStyleChange({ widgetColor: e.target.value }));
}
const widgetIconGridEl = $('#widget-icon-grid');
if (widgetIconGridEl) {
  widgetIconGridEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-icon]');
    if (!btn) return;
    e.stopPropagation();
    applyStyleChange({ icon: btn.dataset.icon });
  });
}

const templatesPopoverEl = $('#templates-popover');
if (templatesPopoverEl) {
  templatesPopoverEl.addEventListener('click', e => {
    e.stopPropagation();
    const tabBtn = e.target.closest('[data-studio-tab]');
    if (tabBtn) {
      const tab = tabBtn.dataset.studioTab;
      $$('#templates-popover [data-studio-tab]').forEach(b => b.classList.toggle('active', b === tabBtn));
      $$('#templates-popover .studio-pane').forEach(p => p.classList.toggle('active', p.id === `studio-pane-${tab}`));
      return;
    }
    const themeBtn = e.target.closest('[data-apply-theme]');
    if (themeBtn) {
      applyVisualTheme(themeBtn.dataset.applyTheme);
      closeOverlays();
      return;
    }
    const tplBtn = e.target.closest('[data-create-template]');
    if (tplBtn) {
      createMapFromTemplate(tplBtn.dataset.createTemplate);
    }
  });
}

const canvasPopoverEl = $('#canvas-popover');
if (canvasPopoverEl) {
  canvasPopoverEl.addEventListener('click', e => {
    e.stopPropagation();
    const canvasBtn = e.target.closest('[data-canvas-theme]');
    if (canvasBtn) {
      const nextTheme = canvasBtn.dataset.canvasTheme;
      if (VALID_CANVAS_THEMES.includes(nextTheme)) {
        pushHistory();
        settings = cleanSettings({ ...settings, canvasTheme: nextTheme });
        persist();
        render();
        renderStudioPopover();
      }
    }
  });
}

$('#btn-width-down').addEventListener('click', () => {
  const cur = (panelTargetMode === 'connector' ? activeConnectorDraft : (panelTargetMode === 'map' || editScope === 'map' ? settings : effectiveStyle(node(selectedId)))).width;
  if (cur > 1) applyStyleChange({ width: cur - 1 });
});
$('#btn-width-up').addEventListener('click', () => {
  const cur = (panelTargetMode === 'connector' ? activeConnectorDraft : (panelTargetMode === 'map' || editScope === 'map' ? settings : effectiveStyle(node(selectedId)))).width;
  if (cur < 6) applyStyleChange({ width: cur + 1 });
});

// Whole-map typography size & properties (#text-menu ALWAYS targets 'map')
$('#btn-size-down').addEventListener('click', () => {
  const cur = settings.size;
  if (cur > 10) applyStyleChange({ size: cur - 1 }, { forceScope: 'map' });
});
$('#btn-size-up').addEventListener('click', () => {
  const cur = settings.size;
  if (cur < 36) applyStyleChange({ size: cur + 1 }, { forceScope: 'map' });
});
const readoutSizeEl = $('#readout-size');
if (readoutSizeEl) {
  const commitReadoutSize = () => {
    const raw = parseInt(String(readoutSizeEl.value || '').trim(), 10);
    const cur = settings.size;
    if (Number.isFinite(raw) && raw > 0) {
      const next = Math.min(36, Math.max(10, raw));
      readoutSizeEl.value = String(next);
      if (next !== cur) applyStyleChange({ size: next }, { forceScope: 'map' });
    } else {
      readoutSizeEl.value = String(cur);
    }
  };
  readoutSizeEl.addEventListener('focus', () => readoutSizeEl.select());
  readoutSizeEl.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      commitReadoutSize();
      readoutSizeEl.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      readoutSizeEl.value = String(settings.size);
      readoutSizeEl.blur();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const cur = settings.size;
      const next = Math.min(36, Math.max(10, cur + (e.key === 'ArrowUp' ? 1 : -1)));
      readoutSizeEl.value = String(next);
      if (next !== cur) applyStyleChange({ size: next }, { forceScope: 'map' });
    }
  });
  readoutSizeEl.addEventListener('blur', commitReadoutSize);
}
$$('#text-menu [data-map-fmt]').forEach(btn => btn.addEventListener('click', () => {
  const fmt = btn.dataset.mapFmt;
  if (fmt === 'bold') {
    const next = !(settings.bold || Number(settings.fontWeight) >= 600);
    applyStyleChange({ bold: next, fontWeight: next ? 700 : 400 }, { forceScope: 'map' });
  } else if (fmt === 'italic') {
    applyStyleChange({ italic: !settings.italic }, { forceScope: 'map' });
  } else if (fmt === 'underline') {
    applyStyleChange({ underline: !settings.underline }, { forceScope: 'map' });
  } else if (fmt === 'strike') {
    applyStyleChange({ strike: !settings.strike }, { forceScope: 'map' });
  }
}));

// Dedicated Card Typography size & properties (#card-text-menu — Card / Branch)
const btnCardSizeDown = $('#btn-card-size-down');
if (btnCardSizeDown) {
  btnCardSizeDown.addEventListener('click', () => {
    const sel = node(activeSelectedIds()[0]) || rootNode();
    const cur = effectiveStyle(sel).size;
    if (cur > 10) applyStyleChange({ size: cur - 1 }, { forceScope: cardTypoScope });
  });
}
const btnCardSizeUp = $('#btn-card-size-up');
if (btnCardSizeUp) {
  btnCardSizeUp.addEventListener('click', () => {
    const sel = node(activeSelectedIds()[0]) || rootNode();
    const cur = effectiveStyle(sel).size;
    if (cur < 36) applyStyleChange({ size: cur + 1 }, { forceScope: cardTypoScope });
  });
}
const readoutCardSizeEl = $('#readout-card-size');
if (readoutCardSizeEl) {
  const commitCardSize = () => {
    const sel = node(activeSelectedIds()[0]) || rootNode();
    const cur = effectiveStyle(sel).size;
    const raw = parseInt(String(readoutCardSizeEl.value || '').trim(), 10);
    if (Number.isFinite(raw) && raw > 0) {
      const next = Math.min(36, Math.max(10, raw));
      readoutCardSizeEl.value = String(next);
      if (next !== cur) applyStyleChange({ size: next }, { forceScope: cardTypoScope });
    } else {
      readoutCardSizeEl.value = String(cur);
    }
  };
  readoutCardSizeEl.addEventListener('focus', () => readoutCardSizeEl.select());
  readoutCardSizeEl.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      commitCardSize();
      readoutCardSizeEl.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      const sel = node(activeSelectedIds()[0]) || rootNode();
      readoutCardSizeEl.value = String(effectiveStyle(sel).size);
      readoutCardSizeEl.blur();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const sel = node(activeSelectedIds()[0]) || rootNode();
      const cur = effectiveStyle(sel).size;
      const next = Math.min(36, Math.max(10, cur + (e.key === 'ArrowUp' ? 1 : -1)));
      readoutCardSizeEl.value = String(next);
      if (next !== cur) applyStyleChange({ size: next }, { forceScope: cardTypoScope });
    }
  });
  readoutCardSizeEl.addEventListener('blur', commitCardSize);
}
$$('#card-text-menu [data-card-fmt]').forEach(btn => btn.addEventListener('click', () => {
  const sel = node(activeSelectedIds()[0]) || rootNode();
  const cur = effectiveStyle(sel);
  const fmt = btn.dataset.cardFmt;
  if (fmt === 'bold') {
    const next = !(cur.bold || Number(cur.fontWeight) >= 600);
    applyStyleChange({ bold: next, fontWeight: next ? 700 : 400 }, { forceScope: cardTypoScope });
  } else if (fmt === 'italic') {
    applyStyleChange({ italic: !cur.italic }, { forceScope: cardTypoScope });
  } else if (fmt === 'underline') {
    applyStyleChange({ underline: !cur.underline }, { forceScope: cardTypoScope });
  } else if (fmt === 'strike') {
    applyStyleChange({ strike: !cur.strike }, { forceScope: cardTypoScope });
  }
}));

$$('[data-mode]').forEach(btn => btn.addEventListener('click', () => applyMappingChange({ mode: btn.dataset.mode })));
$$('[data-location]').forEach(btn => btn.addEventListener('click', () => applyMappingChange({ location: btn.dataset.location })));

$('#db-chips').addEventListener('click', e => {
  const chip = e.target.closest('[data-db]');
  if (chip) applyMappingChange({ database: chip.dataset.db });
});

$('#btn-apply-branch').addEventListener('click', () => {
  const sel = node(selectedId) || rootNode();
  if (!sel) return;
  applyMappingChange({ ...sel.mapping }, true);
});

$('#map-title-input').addEventListener('change', e => {
  const name = e.target.value.trim();
  const m = activeMap();
  if (!name || !m) return;
  m.name = name;
  const r = rootNode();
  if (r && r.title === 'Untitled map') r.title = name;
  persist();
  render();
});

function closeSubOverlays() {
  $$('.dd-sub').forEach(p => p.classList.remove('open'));
  $$('[data-sub-dd][aria-expanded="true"], [data-sel-sub][aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  if (typeof closeFontDropdown === 'function') closeFontDropdown();
  if (typeof closeBookmarkPopover === 'function') closeBookmarkPopover();
}

function openSubDropdownAnchored(id, btn) {
  const panel = $(`#${id}`);
  if (!panel) return;
  const wasOpen = panel.classList.contains('open');
  closeSubOverlays();
  if (!wasOpen) {
    const rect = btn.getBoundingClientRect();
    panel.classList.add('open');
    const pw = panel.offsetWidth || 200;
    const ph = panel.offsetHeight || 54;
    const centeredLeft = rect.left + rect.width / 2 - pw / 2;
    const left = Math.max(12, Math.min(window.innerWidth - pw - 12, centeredLeft));
    const selBar = btn.closest ? btn.closest('#text-selection-toolbar') : null;
    const vRect = selBar ? selBar.getBoundingClientRect() : rect;
    const preferAbove = Boolean(selBar && selBar.dataset.placement === 'above');
    let top;
    if (preferAbove) {
      top = vRect.top - ph - 10;
      if (top < 12) top = Math.min(window.innerHeight - ph - 16, vRect.bottom + 10);
    } else {
      top = vRect.bottom + 10;
      if (top + ph > window.innerHeight - 16) {
        top = Math.max(12, vRect.top - ph - 10);
      }
    }
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    btn.setAttribute('aria-expanded', 'true');
  }
}

function openDropdownAnchored(id, btn, { keepParentId = null } = {}) {
  const panel = $(`#${id}`);
  if (!panel) return;
  const wasOpen = panel.classList.contains('open');
  if (keepParentId) {
    $$('.dd-panel, .dd-sub').forEach(p => {
      if (p.id !== keepParentId) p.classList.remove('open');
    });
    $$('[data-map-tool-dd]').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-expanded', 'false');
    });
    closeSubOverlays();
  } else {
    closeOverlays();
  }
  if (!wasOpen) {
    if (id === 'maps-popover') renderMapsPopover();
    if (id === 'templates-popover' || id === 'canvas-popover') renderStudioPopover();
    const rect = btn.getBoundingClientRect();
    panel.classList.add('open');
    const pw = panel.offsetWidth || 240;
    const ph = panel.offsetHeight || 60;
    const centeredLeft = id === 'maps-popover' ? rect.left : rect.left + rect.width / 2 - pw / 2;
    const left = Math.max(12, Math.min(window.innerWidth - pw - 12, centeredLeft));
    let top = rect.bottom + (keepParentId ? 10 : 12);
    if (top + ph > window.innerHeight - 16) {
      top = Math.max(12, rect.top - ph - 12);
    }
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    btn.setAttribute('aria-expanded', 'true');
    if (keepParentId) btn.classList.add('active');
  }
}

$$('[data-dd]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  const targetId = btn.dataset.dd;
  // Permanent Main Toolbar buttons ALWAYS target Whole map — selecting a card never redirects them.
  if (btn.dataset.mainGlobal === '1') {
    panelTargetMode = 'map';
    editScope = 'map';
    syncToolbar();
  }
  openDropdownAnchored(targetId, btn);
}));

$$('[data-map-tool-dd]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  panelTargetMode = 'map';
  editScope = 'map';
  syncToolbar();
  openDropdownAnchored(btn.dataset.mapToolDd, btn, { keepParentId: 'map-design-menu' });
}));

$$('[data-sub-dd]').forEach(btn => btn.addEventListener('click', e => {
  e.stopPropagation();
  if (btn.id === 'btn-map-text-color' || btn.id === 'btn-map-typo-adv' || btn.id === 'btn-map-align-dd') {
    panelTargetMode = 'map';
    syncToolbar();
  } else if (btn.id === 'btn-card-text-color' || btn.id === 'btn-card-typo-adv' || btn.id === 'btn-card-align-dd') {
    panelTargetMode = 'card';
    syncToolbar();
  }
  openSubDropdownAnchored(btn.dataset.subDd, btn);
}));

// Permanent Main Toolbar Group 2 — Independent Libraries (no selection required)
const btnMainFontLib = $('#btn-main-font-library');
if (btnMainFontLib) {
  btnMainFontLib.addEventListener('click', e => {
    e.stopPropagation();
    closeOverlays();
    if (typeof openFontLibrary === 'function') {
      openFontLibrary({ mode: 'browse', triggerMode: 'browse', anchorEl: btnMainFontLib });
    }
  });
}

// Narrow-screen Main Toolbar overflow (#main-more-menu)
const mainMoreMenuEl = $('#main-more-menu');
if (mainMoreMenuEl) {
  mainMoreMenuEl.addEventListener('click', e => {
    const item = e.target.closest('[data-main-more]');
    if (!item) return;
    e.stopPropagation();
    const act = item.dataset.mainMore;
    const moreBtn = $('#btn-main-more');
    closeOverlays();
    if (act === 'font-library') {
      if (typeof openFontLibrary === 'function') openFontLibrary({ mode: 'browse', triggerMode: 'browse', anchorEl: moreBtn });
    } else if (act === 'elements') {
      if (typeof openElementsDrawerTab === 'function') openElementsDrawerTab('elements');
    } else if (act === 'card-templates') {
      if (typeof openElementsDrawerTab === 'function') openElementsDrawerTab('cards');
    } else if (act === 'effects') {
      if (typeof openElementsDrawerTab === 'function') openElementsDrawerTab('effects');
    } else if (act === 'storage') {
      panelTargetMode = 'map';
      editScope = 'map';
      syncToolbar();
      openDropdownAnchored('storage-menu', moreBtn);
    } else if (act === 'preview') {
      $('#btn-preview')?.click();
    } else if (act === 'undo') {
      undo();
    } else if (act === 'redo') {
      redo();
    } else if (act === 'search') {
      openSearch();
    } else if (act === 'settings') {
      $('#help-modal')?.classList.add('open');
    }
  });
}

// Settings — Interface appearance (Light / Dark / System) — UI chrome ONLY, separate from Canvas design & exports
const UI_THEME_KEY = 'dimensionelle.uiTheme';
let uiThemePref = 'light';
try {
  const savedUiTheme = localStorage.getItem(UI_THEME_KEY);
  if (savedUiTheme === 'light' || savedUiTheme === 'dark' || savedUiTheme === 'system') uiThemePref = savedUiTheme;
} catch (_) {}

function applyUiTheme(pref) {
  uiThemePref = (pref === 'dark' || pref === 'system') ? pref : 'light';
  try { localStorage.setItem(UI_THEME_KEY, uiThemePref); } catch (_) {}
  const prefersDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = uiThemePref === 'system' ? (prefersDark ? 'dark' : 'light') : uiThemePref;
  document.documentElement.dataset.uiResolved = resolved;
  $$('[data-ui-theme]').forEach(btn => btn.classList.toggle('active', btn.dataset.uiTheme === uiThemePref));
}
applyUiTheme(uiThemePref);
if (typeof window !== 'undefined' && window.matchMedia) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  if (mq.addEventListener) mq.addEventListener('change', () => { if (uiThemePref === 'system') applyUiTheme('system'); });
}
$$('[data-ui-theme]').forEach(btn => btn.addEventListener('click', () => applyUiTheme(btn.dataset.uiTheme)));

window.addEventListener('resize', () => {
  positionFloatBar();
  if (typeof syncTextSelectionToolbar === 'function' && textSelBar?.classList.contains('open')) syncTextSelectionToolbar();
});

function createBlankMapAndFocus() {
  const created = makeBlankMap('Untitled map');
  library.maps.unshift(created);
  activateMap(created.id, true);
  closeOverlays();
  const titleInput = $('#map-title-input');
  if (titleInput) {
    titleInput.focus();
    titleInput.select();
  }
}

$('#btn-pop-blank').addEventListener('click', createBlankMapAndFocus);
$('#btn-pop-sample').addEventListener('click', () => {
  const created = makeSampleMap(`Dimensionelle (${library.maps.length + 1})`);
  library.maps.unshift(created);
  activateMap(created.id, true);
  closeOverlays();
});

$('#maps-list').addEventListener('click', e => {
  const dupBtn = e.target.closest('[data-dup-map]');
  if (dupBtn) {
    e.stopPropagation();
    const orig = library.maps.find(m => m.id === dupBtn.dataset.dupMap);
    if (!orig) return;
    const copy = structuredClone(orig);
    copy.id = uid();
    copy.name = `${orig.name} copy`;
    copy.updatedAt = Date.now();
    library.maps.unshift(copy);
    activateMap(copy.id, true);
    renderMapsPopover();
    return;
  }
  const delBtn = e.target.closest('[data-del-map]');
  if (delBtn) {
    e.stopPropagation();
    if (library.maps.length <= 1) return;
    library.maps = library.maps.filter(m => m.id !== delBtn.dataset.delMap);
    if (library.activeId === delBtn.dataset.delMap) {
      activateMap(library.maps[0].id, true);
    } else {
      persist();
    }
    renderMapsPopover();
    return;
  }
  const item = e.target.closest('[data-open-map]');
  if (item) {
    activateMap(item.dataset.openMap, true);
    $('#maps-popover').classList.remove('open');
  }
});

$('#btn-zoom-in').addEventListener('click', () => { cancelCameraPanAnim(); pan.scale = Math.min(2.2, pan.scale * 1.15); updateStageTransform(); });
$('#btn-zoom-out').addEventListener('click', () => { cancelCameraPanAnim(); pan.scale = Math.max(0.3, pan.scale / 1.15); updateStageTransform(); });
$('#btn-fit').addEventListener('click', fitView);
$('#btn-center').addEventListener('click', centerRoot);

const btnMainStorage = $('#btn-main-storage');
if (btnMainStorage) {
  btnMainStorage.addEventListener('click', e => {
    e.stopPropagation();
    $('#help-modal')?.classList.remove('open');
    panelTargetMode = 'map';
    syncToolbar();
    const anchor = $('#btn-help') || btnMainStorage;
    openDropdownAnchored('storage-menu', anchor);
  });
}

$('#btn-preview').addEventListener('click', () => {
  $('#help-modal')?.classList.remove('open');
  commitInlineEdit(true);
  commitNoteEdit(true);
  renderPreview();
  $('#preview-view').classList.add('open');
});
$('#btn-close-preview').addEventListener('click', () => $('#preview-view').classList.remove('open'));
$('#btn-export-plan').addEventListener('click', () => {
  const m = activeMap();
  downloadJSON(`${(m ? m.name : 'mindspace').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-conversion-plan.json`, {
    exportedAt: new Date().toISOString(),
    mapName: m ? m.name : 'Dimensionelle',
    plan: plan()
  });
  toast('Exported conversion plan JSON');
});

function openSearch() {
  const modal = $('#search-modal');
  modal.classList.add('open');
  const inp = $('#search-input');
  inp.value = '';
  renderSearchResults('');
  inp.focus();
}

function renderSearchResults(q) {
  const term = q.trim().toLowerCase();
  const hits = nodes.filter(n => {
    if (!term) return true;
    const text = [n.title, n.subtitle, n.mapping.database, n.mapping.mode, contentToEditorText(exportCardContent(n))].join(' ').toLowerCase();
    return text.includes(term);
  });
  $('#search-results').innerHTML = hits.length
    ? hits.map(n => `<button type="button" class="search-hit" data-jump="${escapeHTML(n.id)}"><span><strong>${escapeHTML(n.title)}</strong></span><span style="font-size:12px;color:var(--ink-soft);">${escapeHTML(mappingMetaLabel(n))}</span></button>`).join('')
    : '<div style="padding:12px;color:var(--ink-soft);font-size:13px;">No matching nodes.</div>';
}

$('#btn-search').addEventListener('click', openSearch);
$('#search-input').addEventListener('input', e => renderSearchResults(e.target.value));
$('#search-results').addEventListener('click', e => {
  const hit = e.target.closest('[data-jump]');
  if (!hit) return;
  const id = hit.dataset.jump;
  ancestors(id).forEach(a => { a.collapsed = false; });
  setSelection([id], id);
  $('#search-modal').classList.remove('open');
  layout();
  render();
  ensureVisible(id);
});

$('#btn-help').addEventListener('click', () => $('#help-modal').classList.add('open'));
$('#btn-export-workspace').addEventListener('click', () => {
  const m = activeMap();
  downloadJSON(`${(m ? m.name : 'mindspace').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-workspace.json`, {
    version: 2,
    name: m ? m.name : 'Dimensionelle',
    settings,
    nodes
  });
  toast('Exported workspace JSON');
});
$('#file-import').addEventListener('change', async e => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const incomingNodes = Array.isArray(parsed) ? parsed : parsed.nodes;
    if (!valid(incomingNodes)) {
      toast('Invalid workspace JSON (cycle, missing parent, or bad format)');
      return;
    }
    const created = {
      id: uid(),
      name: String(parsed.name || file.name.replace(/\.json$/i, '') || 'Imported map'),
      updatedAt: Date.now(),
      settings: cleanSettings(parsed.settings),
      nodes: incomingNodes.map(normalizeNode)
    };
    library.maps.unshift(created);
    activateMap(created.id, true);
    $('#help-modal').classList.remove('open');
    toast(`Imported "${created.name}"`);
  } catch (_) {
    toast('Could not read JSON file');
  }
});

$$('[data-close]').forEach(btn => btn.addEventListener('click', () => $(`#${btn.dataset.close}`).classList.remove('open')));
$$('.modal-backdrop').forEach(bd => bd.addEventListener('click', e => {
  if (e.target === bd) bd.classList.remove('open');
}));

function closeOverlays() {
  $$('.dd-panel, .dd-sub').forEach(p => p.classList.remove('open'));
  $$('[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  $$('[data-map-tool-dd].active').forEach(b => b.classList.remove('active'));
  $('#context-menu').classList.remove('open');
  if (typeof closeFontDropdown === 'function') closeFontDropdown();
  if (typeof closeBookmarkPopover === 'function') closeBookmarkPopover();
  if (typeof closeFontLibCtxMenu === 'function') closeFontLibCtxMenu();
  if (typeof renderMainConnectorBtnIcon === 'function') renderMainConnectorBtnIcon();
}


// =============================================================================
// Direct-Manipulation Engine:
// 1. Floating Text Selection Formatting Toolbar
// 2. Drag-and-Drop Elements & Card Templates Library Drawer
// 3. Press-and-Hold Magnetic Snap-Drag for Edge Badges & Header Accents + Editable Cap
// 4. Behavior-Only Hover-Dwell / Speed Arbitration & FLIP Inside-Card Block Reordering
// 5. Interactive Mini-Tables (Cell Editing, Tab/Enter Nav, Column Divider Resize)
// =============================================================================

// ---------- 1. Shared Contextual Content Toolbar (Caret | Highlight | Block | Container) ----------
const textSelBar = $('#text-selection-toolbar');
let savedSelRange = null;
let activeSelFormatAnchor = 'bold';
let activeSelListAnchor = 'bullet';
let activeSelColorMode = 'forecolor';
const selColorState = { forecolor: '#0f1115', hilite: '', underline: '' };
const selColorApplied = { forecolor: false, hilite: false, underline: false };
let selColorExplicitFore = false;
let syncSelColorDrawerUI = () => {};
let syncAllCarouselDrawers = () => {};
let syncToolbarHomePosition = () => {};
const carouselStates = new WeakMap();
let toolbarHomeCenterX = null;
let toolbarHomeTop = null;
let toolbarRestingWidth = 0;
let toolbarLastStructState = null;

function hideTextSelectionToolbar() {
  if (!textSelBar) return;
  const wasOpen = textSelBar.classList.contains('open');
  textSelBar.classList.remove('open', 'is-drawer-handoff');
  toolbarHomeCenterX = null;
  toolbarHomeTop = null;
  $$('#text-selection-toolbar .sel-tb-pop-wrap.open').forEach(el => el.classList.remove('open'));
  ['sel-color-submenu', 'check-submenu', 'bullet-submenu', 'number-submenu', 'block-appear-submenu', 'sel-more-menu'].forEach(id => {
    const p = $(`#${id}`);
    if (p) p.classList.remove('open');
  });
  $$('#text-selection-toolbar [data-sel-sub][aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  $$('#text-selection-toolbar .sel-inline-drawer').forEach(d => {
    d.classList.remove('is-open');
    d.dataset.touchOpenNext = '';
    const grp = d.closest('.sel-tb-group');
    if (grp) grp.classList.remove('is-carousel-active');
  });
  if (typeof syncAllCarouselDrawers === 'function') syncAllCarouselDrawers({ resetOpen: true });
  const fontDd = $('#font-dropdown');
  if (fontDd && fontDd.classList.contains('open') && fontDd.dataset.ownerDrawer === 'sel-font-drawer' && typeof closeFontDropdown === 'function') {
    closeFontDropdown();
  }
  if (wasOpen) positionFloatBar();
}

function clearStructuralSelection() {
  if (!selectedStructTarget) return;
  selectedStructTarget = null;
  $$('.is-struct-selected').forEach(el => el.classList.remove('is-struct-selected'));
  if (!getEditableCaretOrSelectionHost()) hideTextSelectionToolbar();
  else syncTextSelectionToolbar();
  positionFloatBar();
}

function selectStructuralTarget(nodeId, blockIds, kind = 'block') {
  const n = node(nodeId);
  const cleanIds = (Array.isArray(blockIds) ? blockIds : [blockIds]).filter(Boolean);
  if (!n || !cleanIds.length) {
    clearStructuralSelection();
    return;
  }
  const activeEl = document.activeElement;
  if (activeEl && activeEl.isContentEditable && activeEl.closest('.node')) {
    activeEl.blur();
  }
  closeOverlays();
  selectedStructTarget = { nodeId, blockIds: cleanIds, kind };
  $$('.is-struct-selected').forEach(el => el.classList.remove('is-struct-selected'));
  const cardEl = $(`.node[data-id="${CSS.escape(nodeId)}"]`);
  if (cardEl) {
    cleanIds.forEach(bid => {
      const el = cardEl.querySelector(`[data-inner-block="${CSS.escape(bid)}"]`);
      if (el) el.classList.add('is-struct-selected');
    });
  }
  positionFloatBar();
  syncTextSelectionToolbar();
}

function getEditableCaretOrSelectionHost() {
  if (typeof window === 'undefined' || !window.getSelection) return null;
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return null;
  const range = sel.getRangeAt(0);
  const anc = range.commonAncestorContainer;
  const el = anc && anc.nodeType === 1 ? anc : (anc && anc.parentElement);
  if (!el) return null;
  const host = el.closest('[data-edit-title], [data-edit-sub], [data-note-line-body], [data-textbox-editor], [data-table-cell], [data-edit-cap]');
  if (!host || !host.isContentEditable) return null;
  return { sel, range, host, collapsed: sel.isCollapsed };
}

function getEditableSelectionHost() {
  const hit = getEditableCaretOrSelectionHost();
  if (!hit || hit.collapsed) return null;
  const text = hit.sel.toString();
  if (!text || !text.trim()) return null;
  return hit;
}

function collectNodeBlocksRecursive(n, ids, out) {
  if (!n || !Array.isArray(n.blocks)) return;
  const seen = out._seen || (out._seen = new Set());
  for (const bid of ids) {
    if (seen.has(bid)) continue;
    seen.add(bid);
    const blk = n.blocks.find(b => b.id === bid);
    if (!blk) continue;
    out.allBlocks.push(blk);
    if (blk.kind === 'container') {
      if (isListGroup(blk)) out.listContainers.push(blk);
      else out.regularContainers.push(blk);
      if (Array.isArray(blk.children) && blk.children.length) {
        collectNodeBlocksRecursive(n, blk.children, out);
      }
    } else if (blk.kind === 'textbox' || blk.kind === 'heading') {
      out.textBlocks.push(blk);
      if (blk.paragraph && blk.lineType === 'check') out.listItems.check.push(blk);
      else if (blk.paragraph && blk.lineType === 'bullet') out.listItems.bullet.push(blk);
      else if (blk.paragraph && blk.lineType === 'number') out.listItems.number.push(blk);
    }
  }
}

function getActiveContentContext() {
  // 1. Deliberate structural selection (block / list container / regular container)
  if (selectedStructTarget) {
    const n = node(selectedStructTarget.nodeId);
    if (n) {
      const col = { allBlocks: [], textBlocks: [], regularContainers: [], listContainers: [], listItems: { check: [], bullet: [], number: [] } };
      collectNodeBlocksRecursive(n, selectedStructTarget.blockIds, col);
      const cardEl = $(`.node[data-id="${CSS.escape(n.id)}"]`);
      let rect = null;
      if (cardEl) {
        let minL = Infinity, minT = Infinity, maxR = -Infinity, maxB = -Infinity;
        selectedStructTarget.blockIds.forEach(bid => {
          const el = cardEl.querySelector(`[data-inner-block="${CSS.escape(bid)}"]`);
          if (!el) return;
          const r = el.getBoundingClientRect();
          if (r.width || r.height) {
            minL = Math.min(minL, r.left);
            minT = Math.min(minT, r.top);
            maxR = Math.max(maxR, r.right);
            maxB = Math.max(maxB, r.bottom);
          }
        });
        if (Number.isFinite(minL)) rect = { left: minL, top: minT, right: maxR, bottom: maxB, width: maxR - minL, height: maxB - minT };
      }
      const primaryBlock = col.allBlocks[0] || null;
      return {
        mode: 'struct',
        nodeId: n.id,
        targetNode: n,
        cardEl,
        rect,
        host: null,
        range: null,
        selectedIds: selectedStructTarget.blockIds.slice(),
        primaryBlock,
        isSingleItemEdit: false,
        allBlocks: col.allBlocks,
        textBlocks: col.textBlocks,
        regularContainers: col.regularContainers,
        listContainers: col.listContainers,
        listItems: col.listItems
      };
    }
  }

  // 2. Live typing caret or text highlight inside a card
  const live = getEditableCaretOrSelectionHost();
  const fallbackHit = !live && savedSelRange?.startContainer?.isConnected
    ? (() => {
        const s = savedSelRange.startContainer;
        const h = (s.nodeType === 1 ? s : s.parentElement)?.closest('[data-edit-title], [data-edit-sub], [data-note-line-body], [data-textbox-editor], [data-table-cell], [data-edit-cap]');
        return h && h.isContentEditable ? { range: savedSelRange, host: h, collapsed: savedSelRange.collapsed } : null;
      })()
    : null;
  const hit = live || fallbackHit;
  if (!hit) return null;

  const { range, host, collapsed } = hit;
  const cardEl = host.closest('.node');
  const nodeId = cardEl?.dataset?.id || null;
  const n = nodeId ? node(nodeId) : null;
  if (!n) return null;

  const col = { allBlocks: [], textBlocks: [], regularContainers: [], listContainers: [], listItems: { check: [], bullet: [], number: [] } };
  const intersectedIds = [];
  if (!collapsed && cardEl) {
    const editors = Array.from(cardEl.querySelectorAll('[data-textbox-editor]'));
    editors.forEach(ed => {
      try {
        if (range.intersectsNode(ed)) {
          const bid = ed.dataset.textboxEditor;
          if (bid && !intersectedIds.includes(bid)) intersectedIds.push(bid);
        }
      } catch (_) {}
    });
  }
  if (!intersectedIds.length && host.dataset.textboxEditor) {
    intersectedIds.push(host.dataset.textboxEditor);
  }
  if (intersectedIds.length) {
    collectNodeBlocksRecursive(n, intersectedIds, col);
  }
  let legacyNoteLineIdx = -1;
  if (host.hasAttribute('data-note-line-body')) {
    const rowEl = host.closest('[data-note-line]');
    legacyNoteLineIdx = rowEl ? Number(rowEl.dataset.noteLine) : -1;
    if (n.content && n.content.kind === 'check') col.listItems.check.push({ _legacyNote: true, idx: legacyNoteLineIdx });
    else if (n.content && n.content.kind === 'bullets') col.listItems.bullet.push({ _legacyNote: true, idx: legacyNoteLineIdx });
    else if (n.content && n.content.kind === 'number') col.listItems.number.push({ _legacyNote: true, idx: legacyNoteLineIdx });
  }

  let rect = null;
  try {
    const rr = range.getBoundingClientRect();
    if (rr && (rr.width > 0 || rr.height > 0)) rect = rr;
  } catch (_) {}
  if (!rect || (rect.width === 0 && rect.height === 0)) {
    rect = host.getBoundingClientRect();
  }

  return {
    mode: collapsed ? 'caret' : 'selection',
    nodeId,
    targetNode: n,
    cardEl,
    rect,
    host,
    range,
    legacyNoteLineIdx,
    selectedIds: intersectedIds,
    primaryBlock: col.allBlocks[0] || null,
    isSingleItemEdit: intersectedIds.length === 1 && !col.regularContainers.length && !col.listContainers.length,
    allBlocks: col.allBlocks,
    textBlocks: col.textBlocks,
    regularContainers: col.regularContainers,
    listContainers: col.listContainers,
    listItems: col.listItems
  };
}

function getSelectionFontEntry(hit) {
  if (selectedStructTarget) {
    const n = node(selectedStructTarget.nodeId);
    if (n) return FONT_MAP[effectiveStyle(n).font] || FONT_CATALOG[0];
  }
  const range = hit?.range || fontTargetContext?.range || savedSelRange;
  const nodeRef = range?.startContainer;
  const el = nodeRef ? (nodeRef.nodeType === 1 ? nodeRef : nodeRef.parentElement) : hit?.host;
  if (el && typeof getComputedStyle === 'function') {
    const matched = matchFontEntryFromStack(getComputedStyle(el).fontFamily);
    if (matched) return matched;
  }
  const hostEl = hit?.host || (el && el.closest && el.closest('.node'));
  const cardEl = hostEl?.closest ? hostEl.closest('.node') : null;
  const cardNode = cardEl ? node(cardEl.dataset.id) : null;
  if (cardNode) return FONT_MAP[effectiveStyle(cardNode).font] || FONT_CATALOG[0];
  return FONT_MAP[settings.font] || FONT_CATALOG[0];
}

let lastSelFontEntry = null;
function updateSelectionFontTriggerLabel(entry, { force = false } = {}) {
  if (!entry) return;
  lastSelFontEntry = entry;
  const lbl = $('#sel-tb-font-label');
  if (lbl) {
    lbl.textContent = entry.label;
    lbl.style.fontFamily = entry.stack;
  }
  const input = $('#sel-tb-font-input');
  if (input && (force || document.activeElement !== input)) {
    input.value = entry.label;
    input.style.fontFamily = entry.stack;
  }
  const btn = $('#sel-tb-font');
  if (btn) {
    btn.title = `Font: ${entry.label}`;
    btn.setAttribute('aria-label', `Font: ${entry.label}`);
  }
}

function syncListAppearanceSubmenus(ctx) {
  if (!ctx || !ctx.targetNode) return;
  const st = effectiveStyle(ctx.targetNode);

  // Sync active check options
  const firstCheck = ctx.listItems.check[0];
  const checkParent = firstCheck && !firstCheck._legacyNote ? parentContainerOf(ctx.targetNode, firstCheck.id) : null;
  const curCheckStyle = (firstCheck && firstCheck.checkStyle) || (checkParent && checkParent.checkStyle) || st.checkStyle || 'square';
  const curCheckEffect = (firstCheck && firstCheck.checkEffect) || (checkParent && checkParent.checkEffect) || st.checkEffect || 'none';
  const curCheckColor = (firstCheck && firstCheck.checkColor !== undefined ? firstCheck.checkColor : (checkParent && checkParent.checkColor !== undefined ? checkParent.checkColor : (st.checkColor || '')));
  $$('#check-submenu [data-check-style]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.checkStyle === curCheckStyle);
    const ico = btn.querySelector('.check-ico');
    if (ico) ico.innerHTML = renderCheckboxSVG(btn.dataset.checkStyle, curCheckEffect, true, curCheckColor || '');
  });
  $$('#check-submenu [data-check-effect]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.checkEffect === curCheckEffect);
    const ico = btn.querySelector('.check-ico');
    if (ico) ico.innerHTML = renderCheckboxSVG(curCheckStyle, btn.dataset.checkEffect, true, curCheckColor || '');
  });
  $$('#check-submenu [data-check-color]').forEach(btn => btn.classList.toggle('active', (btn.dataset.checkColor || '').toLowerCase() === curCheckColor.toLowerCase()));
  const checkBtn = $('#btn-sel-check-style');
  if (checkBtn) checkBtn.innerHTML = renderCheckboxSVG(curCheckStyle, curCheckEffect, true, curCheckColor || '');

  // Sync active bullet options
  const firstBullet = ctx.listItems.bullet[0];
  const bulletParent = firstBullet && !firstBullet._legacyNote ? parentContainerOf(ctx.targetNode, firstBullet.id) : null;
  const curBulletStyle = (firstBullet && firstBullet.bulletStyle) || (bulletParent && bulletParent.bulletStyle) || st.bulletStyle || 'disc';
  const curBulletColor = (firstBullet && firstBullet.bulletColor !== undefined ? firstBullet.bulletColor : (bulletParent && bulletParent.bulletColor !== undefined ? bulletParent.bulletColor : (st.bulletColor || '')));
  $$('#bullet-submenu [data-bullet-style]').forEach(btn => btn.classList.toggle('active', btn.dataset.bulletStyle === curBulletStyle));
  $$('#bullet-submenu [data-bullet-color]').forEach(btn => btn.classList.toggle('active', (btn.dataset.bulletColor || '').toLowerCase() === curBulletColor.toLowerCase()));
  const bulletGlyph = $('#sel-bullet-style-glyph');
  if (bulletGlyph) {
    const bMap = { disc: '•', circle: '◦', square: '▪', dash: '—', diamond: '◆', arrow: '▸', star: '★', plus: '+' };
    bulletGlyph.textContent = bMap[curBulletStyle] || '•';
    bulletGlyph.style.color = curBulletColor || '';
  }

  // Sync active numbering options
  const firstNum = ctx.listItems.number[0];
  const numParent = firstNum && !firstNum._legacyNote ? parentContainerOf(ctx.targetNode, firstNum.id) : null;
  const curNumStyle = (firstNum && firstNum.numberStyle) || (numParent && numParent.numberStyle) || st.numberStyle || 'decimal';
  const curNumColor = (firstNum && firstNum.numberColor !== undefined ? firstNum.numberColor : (numParent && numParent.numberColor !== undefined ? numParent.numberColor : (st.numberColor || '')));
  $$('#number-submenu [data-number-style]').forEach(btn => btn.classList.toggle('active', btn.dataset.numberStyle === curNumStyle));
  $$('#number-submenu [data-number-color]').forEach(btn => btn.classList.toggle('active', (btn.dataset.numberColor || '').toLowerCase() === curNumColor.toLowerCase()));
  const numGlyph = $('#sel-number-style-glyph');
  if (numGlyph) {
    numGlyph.textContent = formatNumberMarker(0, curNumStyle);
    numGlyph.style.color = curNumColor || '';
  }
}

function syncTextSelectionToolbar() {
  if (!textSelBar) return;
  const anyDragActive = Boolean(
    innerBlockDrag?.active || innerBlockDrag?.selecting ||
    (typeof dragState !== 'undefined' && dragState?.active) ||
    (typeof libDragState !== 'undefined' && libDragState?.active) ||
    (typeof attachmentDrag !== 'undefined' && attachmentDrag?.active)
  );
  if (anyDragActive) {
    hideTextSelectionToolbar();
    return;
  }

  const caretHit = getEditableCaretOrSelectionHost();
  if (caretHit) {
    if (selectedStructTarget) {
      selectedStructTarget = null;
      $$('.is-struct-selected').forEach(el => el.classList.remove('is-struct-selected'));
    }
    savedSelRange = caretHit.range.cloneRange();
    lastEditableCaret = {
      range: caretHit.range.cloneRange(),
      host: caretHit.host,
      collapsed: caretHit.collapsed,
      cardId: caretHit.host.closest('.node')?.dataset?.id || null
    };
  }

  const ctx = getActiveContentContext();
  if (!ctx || !ctx.rect || (ctx.rect.width === 0 && ctx.rect.height === 0)) {
    const fontUIOpen = typeof isAnyFontUIOpen === 'function' && isAnyFontUIOpen();
    const subOpen = Boolean(document.querySelector('#sel-color-submenu.open, #check-submenu.open, #bullet-submenu.open, #number-submenu.open, #block-appear-submenu.open, #sel-more-menu.open'));
    if (textSelBar.contains(document.activeElement) || fontUIOpen || subOpen) return;
    hideTextSelectionToolbar();
    return;
  }

  // Group 6 — Immediate list conversion active states
  const eligibleText = ctx.textBlocks.filter(b => b.kind === 'textbox' || b.kind === 'heading');
  const hasCheckActive = eligibleText.length > 0 && eligibleText.every(b => b.paragraph && b.lineType === 'check')
    || (ctx.listItems.check.length > 0 && ctx.listItems.check[0]._legacyNote);
  const hasBulletActive = eligibleText.length > 0 && eligibleText.every(b => b.paragraph && b.lineType === 'bullet')
    || (ctx.listItems.bullet.length > 0 && ctx.listItems.bullet[0]._legacyNote);
  const hasNumberActive = eligibleText.length > 0 && eligibleText.every(b => b.paragraph && b.lineType === 'number')
    || (ctx.listItems.number.length > 0 && ctx.listItems.number[0]._legacyNote);
  const activeListKind = hasCheckActive
    ? 'check'
    : (hasNumberActive ? 'number' : (hasBulletActive ? 'bullet' : (activeSelListAnchor || 'bullet')));
  if (hasCheckActive || hasNumberActive || hasBulletActive) activeSelListAnchor = activeListKind;
  $$('#sel-list-drawer [data-drawer-slot]').forEach(slot => {
    const t = slot.dataset.drawerSlot;
    slot.classList.toggle('is-anchor', t === activeListKind);
    const btn = slot.querySelector('[data-sel-list]');
    if (btn) {
      const isListOn = (t === 'check' && hasCheckActive) || (t === 'bullet' && hasBulletActive) || (t === 'number' && hasNumberActive);
      btn.classList.toggle('active', isListOn);
      btn.setAttribute('aria-pressed', isListOn ? 'true' : 'false');
    }
  });

  // Sync underneath list appearance submenus whenever the active selection/caret contains list items or while browsing the Lists carousel
  const anyListAppear = ctx.listItems.check.length > 0 || ctx.listItems.bullet.length > 0 || ctx.listItems.number.length > 0;
  const listDrawerOpen = Boolean($('#sel-list-drawer')?.classList.contains('is-open'));
  if (anyListAppear || listDrawerOpen) syncListAppearanceSubmenus(ctx);

  // Group 8 — Conditional Structural Controls (ONLY when a block or container is deliberately selected — NEVER on hover/caret/highlight)
  const structWrap = $('#sel-struct-controls');
  const actionsGrp = textSelBar.querySelector('.sel-tb-group[data-sel-group="actions"]');
  const actionsSep = textSelBar.querySelector('.sel-tb-sep[data-sel-sep="actions"]');
  const isStruct = ctx.mode === 'struct';
  if (actionsGrp) actionsGrp.hidden = !isStruct;
  if (actionsSep) actionsSep.hidden = !isStruct;
  if (structWrap) {
    structWrap.hidden = !isStruct;
    if (isStruct) {
      const singleBlock = ctx.selectedIds.length === 1 ? ctx.primaryBlock : null;
      const isSingleRegCtr = Boolean(singleBlock && singleBlock.kind === 'container' && !isListGroup(singleBlock));
      const isSingleTextBlk = Boolean(singleBlock && (singleBlock.kind === 'textbox' || singleBlock.kind === 'heading'));
      const btnType = $('#btn-struct-block-type');
      const btnFlow = $('#btn-struct-ctr-flow');
      const btnWrap = $('#btn-struct-wrap');
      const btnUngroup = $('#btn-struct-ungroup');
      if (btnType) {
        btnType.hidden = !isSingleTextBlk;
        btnType.classList.toggle('active', Boolean(singleBlock && singleBlock.kind === 'heading'));
      }
      if (btnFlow) {
        btnFlow.hidden = !isSingleRegCtr;
        btnFlow.classList.toggle('active', Boolean(singleBlock && singleBlock.flow === 'horizontal'));
      }
      if (btnWrap) btnWrap.hidden = isSingleRegCtr;
      if (btnUngroup) btnUngroup.hidden = !isSingleRegCtr;
      // Sync block appearance submenu indicators
      const isRegCtr = Boolean(singleBlock && singleBlock.kind === 'container' && !isListGroup(singleBlock) && !singleBlock.textBox);
      const isTbBlk = Boolean(singleBlock && (singleBlock.textBox === true || singleBlock.kind === 'textbox' || singleBlock.kind === 'heading'));
      const ctrSec = $('#block-appear-ctr-sec');
      if (ctrSec) ctrSec.style.display = isRegCtr ? '' : 'none';
      const overSec = $('#block-appear-overflow-sec');
      if (overSec) overSec.style.display = isTbBlk ? '' : 'none';
      const patSec = $('#block-appear-pattern-sec');
      if (patSec) patSec.style.display = (singleBlock && singleBlock.kind === 'image') ? 'none' : '';
      const curBg = singleBlock?.blockBg || '';
      const curBorder = singleBlock?.blockBorder || 'none';
      const curBorderColor = singleBlock?.blockBorderColor || '';
      const curRadius = singleBlock?.blockRadius || 'soft';
      const curPattern = singleBlock?.blockPattern || 'none';
      const curOverflow = singleBlock?.overflow === 'scroll' ? 'scroll' : 'grow';
      const curHeader = singleBlock?.containerHeader || 'default';
      const curAccent = singleBlock?.containerAccent || '#e98a75';
      const curPad = singleBlock?.containerPad || 'normal';
      const curDiv = singleBlock?.containerDividers === true ? '1' : '0';
      const curLock = singleBlock?.locked === true ? '1' : '0';
      $$('#block-appear-submenu [data-block-bg]').forEach(b => b.classList.toggle('active', (b.dataset.blockBg || '').toLowerCase() === curBg.toLowerCase()));
      $$('#block-appear-submenu [data-block-border]').forEach(b => b.classList.toggle('active', b.dataset.blockBorder === curBorder));
      $$('#block-appear-submenu [data-block-border-color]').forEach(b => b.classList.toggle('active', (b.dataset.blockBorderColor || '').toLowerCase() === curBorderColor.toLowerCase()));
      $$('#block-appear-submenu [data-block-radius]').forEach(b => b.classList.toggle('active', b.dataset.blockRadius === curRadius));
      $$('#block-appear-submenu [data-block-pattern]').forEach(b => b.classList.toggle('active', b.dataset.blockPattern === curPattern));
      $$('#block-appear-submenu [data-block-overflow]').forEach(b => b.classList.toggle('active', b.dataset.blockOverflow === curOverflow));
      $$('#block-appear-submenu [data-container-header]').forEach(b => b.classList.toggle('active', b.dataset.containerHeader === curHeader));
      $$('#block-appear-submenu [data-container-accent]').forEach(b => b.classList.toggle('active', (b.dataset.containerAccent || '').toLowerCase() === curAccent.toLowerCase()));
      $$('#block-appear-submenu [data-container-pad]').forEach(b => b.classList.toggle('active', b.dataset.containerPad === curPad));
      $$('#block-appear-submenu [data-container-dividers]').forEach(b => b.classList.toggle('active', b.dataset.containerDividers === curDiv));
      $$('#block-appear-submenu [data-container-lock]').forEach(b => b.classList.toggle('active', b.dataset.containerLock === curLock));
      const cBgInp = $('#custom-block-bg-input');
      if (cBgInp && /^#[0-9a-f]{6}$/i.test(curBg)) cBgInp.value = curBg;
      const cBdInp = $('#custom-block-border-color-input');
      if (cBdInp && /^#[0-9a-f]{6}$/i.test(curBorderColor)) cBdInp.value = curBorderColor;
      const cAccInp = $('#custom-ctr-accent-input');
      if (cAccInp && /^#[0-9a-f]{6}$/i.test(curAccent)) cAccInp.value = curAccent;
    }
  }
  const moreCollapseBtn = $('#sel-more-collapse-btn');
  if (moreCollapseBtn) {
    moreCollapseBtn.style.display = (isStruct && ctx.primaryBlock?.kind === 'container' && !isListGroup(ctx.primaryBlock) && !ctx.primaryBlock?.textBox) ? '' : 'none';
  }
  const moreLockBtn = $('#sel-more-lock-btn');
  if (moreLockBtn) {
    const showLock = isStruct && ctx.primaryBlock?.kind === 'container' && !isListGroup(ctx.primaryBlock) && !ctx.primaryBlock?.textBox;
    moreLockBtn.style.display = showLock ? '' : 'none';
    if (showLock) moreLockBtn.textContent = ctx.primaryBlock.locked ? 'Unlock layout' : 'Lock layout';
  }

  // Open toolbar — CSS transform: translateX(-50%) anchors the capsule symmetrically around toolbarHomeCenterX (0px drift on carousel expand/collapse)
  const wasOpen = textSelBar.classList.contains('open');
  textSelBar.classList.add('open');
  positionFloatBar(); // Guarantees ONE primary contextual toolbar at a time (hides Card Toolbar)

  const rect = ctx.rect;
  if (!wasOpen || !toolbarRestingWidth || toolbarLastStructState !== isStruct) {
    const anyCarouselOpen = Boolean(textSelBar.querySelector('.sel-carousel-drawer.is-open'));
    const curW = textSelBar.offsetWidth || 360;
    toolbarRestingWidth = anyCarouselOpen ? Math.max(280, curW - 54) : curW;
    toolbarLastStructState = isStruct;
  }

  const tbH = textSelBar.offsetHeight || 40;
  const desiredCenterX = rect.left + rect.width / 2;
  let desiredTop = rect.top - tbH - 12;
  let desiredPlacement = 'above';
  if (desiredTop < 66) {
    desiredTop = Math.min(window.innerHeight - tbH - 12, rect.bottom + 12);
    desiredPlacement = 'below';
  }

  const pointerInteracting = textSelBar.matches(':hover') || Boolean(document.querySelector('.sel-under-tray.open:hover, #font-dropdown.open:hover, #font-bookmark-popover.open:hover'));
  const anchorMovedFar = toolbarHomeCenterX === null || toolbarHomeTop === null
    || Math.hypot(desiredCenterX - toolbarHomeCenterX, desiredTop - toolbarHomeTop) > 18;
  const shouldSnapInstant = !wasOpen || (!pointerInteracting && anchorMovedFar);
  if (shouldSnapInstant || toolbarHomeCenterX === null) {
    const maxHalfW = Math.min(window.innerWidth / 2 - 12, ((toolbarRestingWidth || 360) + 54) / 2);
    toolbarHomeCenterX = Math.max(12 + maxHalfW, Math.min(window.innerWidth - 12 - maxHalfW, desiredCenterX));
    toolbarHomeTop = desiredTop;
    textSelBar.dataset.placement = desiredPlacement;
  } else if (!textSelBar.dataset.placement) {
    textSelBar.dataset.placement = (toolbarHomeTop + tbH <= rect.top + 8) ? 'above' : 'below';
  }

  textSelBar.style.left = `${Math.round(toolbarHomeCenterX)}px`;
  textSelBar.style.top = `${Math.round(toolbarHomeTop)}px`;
  const preferAbove = textSelBar.dataset.placement === 'above';
  $$('.sel-under-tray.open').forEach(panel => {
    const owner = panel.dataset.ownerDrawer ? $(`#${panel.dataset.ownerDrawer}`) : null;
    if (!owner) return;
    const barRect = textSelBar.getBoundingClientRect();
    const anchorRect = owner.getBoundingClientRect();
    const pw = panel.offsetWidth || 220;
    const ph = panel.offsetHeight || 44;
    const nextLeft = Math.max(12, Math.min(window.innerWidth - pw - 12, anchorRect.left + anchorRect.width / 2 - pw / 2));
    let nextTop;
    let flipped;
    if (preferAbove) {
      nextTop = barRect.top - ph - 8;
      flipped = true;
      if (nextTop < 12) {
        nextTop = barRect.bottom + 8;
        flipped = false;
      }
    } else {
      nextTop = barRect.bottom + 8;
      flipped = false;
      if (nextTop + ph > window.innerHeight - 14) {
        nextTop = Math.max(12, barRect.top - ph - 8);
        flipped = true;
      }
    }
    panel.classList.toggle('is-flipped', flipped);
    panel.style.left = `${Math.round(nextLeft)}px`;
    panel.style.top = `${Math.round(nextTop)}px`;
  });
  const openFontDd = $('#font-dropdown.open');
  if (openFontDd && openFontDd.dataset.ownerDrawer === 'sel-font-drawer' && typeof positionPopupAnchored === 'function') {
    positionPopupAnchored(openFontDd, $('#sel-font-drawer') || textSelBar, preferAbove ? 'above' : 'below');
  }

  // Detect independently applied Text Colour, Highlight & Underline (multi-select) BEFORE Group 3 so Style U & Colour U stay 100% synced
  detectSelectionAppliedColors(ctx);

  // Sync active toggle indicators (Character Style carousel: B · I · U · S · AA)
  const activeFormatCmds = [];
  const collapsedTypingSpan = (!isStruct && ctx.host && ctx.range && ctx.range.collapsed)
    ? findCollapsedTypingSpan(ctx.host, ctx.range)
    : null;
  ['bold', 'italic', 'underline', 'strikeThrough'].forEach(cmd => {
    const btn = textSelBar.querySelector(`[data-sel-cmd="${cmd}"]`);
    if (btn) {
      let active = false;
      if (!isStruct) {
        if (collapsedTypingSpan) {
          active = detectCollapsedTypingFormatState(cmd, collapsedTypingSpan);
        } else {
          try { active = document.queryCommandState(cmd); } catch (_) {}
          if (cmd === 'underline' && selColorApplied.underline) active = true;
        }
      } else if (ctx.textBlocks.length) {
        if (cmd === 'bold') active = ctx.textBlocks.every(b => /<(strong|b)\b|font-weight\s*:\s*(bold|[6-9]00)/i.test(b.html || ''));
        else if (cmd === 'italic') active = ctx.textBlocks.every(b => /<(em|i)\b|font-style\s*:\s*italic/i.test(b.html || ''));
        else if (cmd === 'underline') active = ctx.textBlocks.every(b => /<u\b|text-decoration(?:-line)?\s*:[^;"]*underline/i.test(b.html || '')) || selColorApplied.underline;
        else if (cmd === 'strikeThrough') active = ctx.textBlocks.every(b => /<(s|strike|del)\b|text-decoration(?:-line)?\s*:[^;"]*line-through/i.test(b.html || ''));
      }
      btn.classList.toggle('active', Boolean(active));
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) activeFormatCmds.push(cmd);
    }
  });
  const allCapsBtn = $('#btn-sel-allcaps');
  if (allCapsBtn) {
    const capsOn = isSelectionAllCaps(ctx);
    allCapsBtn.classList.toggle('active', capsOn);
    allCapsBtn.setAttribute('aria-pressed', capsOn ? 'true' : 'false');
    if (capsOn) activeFormatCmds.push('allCaps');
  }
  const formatAnchor = activeFormatCmds.includes(activeSelFormatAnchor)
    ? activeSelFormatAnchor
    : (activeFormatCmds[0] || activeSelFormatAnchor || 'bold');
  $$('#sel-format-drawer [data-drawer-slot]').forEach(slot => {
    slot.classList.toggle('is-anchor', slot.dataset.drawerSlot === formatAnchor);
  });
  const formatDrawerEl = $('#sel-format-drawer');
  if (formatDrawerEl) {
    const hasHiddenFmt = activeFormatCmds.some(cmd => cmd !== formatAnchor);
    formatDrawerEl.dataset.hasHiddenActive = hasHiddenFmt ? '1' : '0';
  }

  if (typeof syncSelColorDrawerUI === 'function') syncSelColorDrawerUI();
  const curAlign = (ctx.primaryBlock && ctx.primaryBlock.blockAlign) || effectiveStyle(ctx.targetNode).align || 'left';
  $$('#sel-align-drawer [data-drawer-slot]').forEach(slot => {
    const a = slot.dataset.drawerSlot;
    slot.classList.toggle('is-anchor', a === curAlign);
    const btn = slot.querySelector('[data-sel-align]');
    if (btn) {
      btn.classList.toggle('active', a === curAlign);
      btn.setAttribute('aria-pressed', a === curAlign ? 'true' : 'false');
    }
  });
  updateSelectionFontTriggerLabel(getSelectionFontEntry(ctx.host ? { range: ctx.range, host: ctx.host } : null));
  const selSizeEl = $('#sel-tb-size');
  if (selSizeEl && document.activeElement !== selSizeEl) {
    selSizeEl.value = String(getSelectionFontSize(ctx.host ? { range: ctx.range, host: ctx.host } : null));
  }
  if (typeof syncAllCarouselDrawers === 'function') syncAllCarouselDrawers();
}

function normalizeCssColorToHex(val) {
  if (!val) return '';
  const s = String(val).trim();
  if (!s || s === 'transparent' || s === 'none' || s === 'inherit' || s === 'initial') return '';
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return s.toLowerCase();
  const m = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/i);
  if (!m) return s.toLowerCase();
  if (m[4] !== undefined && parseFloat(m[4]) <= 0.01) return '';
  const hex = n => Math.max(0, Math.min(255, parseInt(n, 10))).toString(16).padStart(2, '0');
  return `#${hex(m[1])}${hex(m[2])}${hex(m[3])}`;
}

function detectSelectionAppliedColors(ctx) {
  let fore = '';
  let hilite = '';
  let underline = '';
  const fallbackInk = () => (document.documentElement?.dataset?.uiResolved === 'dark' ? '#e2e8f0' : '#0f1115');

  if (selectedStructTarget) {
    const blocks = ctx?.textBlocks || [];
    if (blocks.length) {
      const sample = blocks[0].html || '';
      const fMatch = sample.match(/(?:^|[;\s"])color\s*:\s*([^;"']+)/i);
      const hMatch = sample.match(/background(?:-color)?\s*:\s*([^;"']+)/i);
      const uMatch = sample.match(/text-decoration-color\s*:\s*([^;"']+)/i);
      const hasPlainUl = /<u\b|text-decoration(?:-line)?\s*:[^;"]*underline/i.test(sample);
      if (fMatch) fore = normalizeCssColorToHex(fMatch[1]);
      if (hMatch) hilite = normalizeCssColorToHex(hMatch[1]);
      if (uMatch && hasPlainUl) underline = normalizeCssColorToHex(uMatch[1]);
      else if (uMatch) underline = normalizeCssColorToHex(uMatch[1]);
      else if (hasPlainUl) underline = fore || fallbackInk();
    }
  } else if (ctx?.host) {
    const range = ctx.range || savedSelRange;
    const host = ctx.host;
    let cur = null;
    if (range) {
      let node = range.startContainer;
      if (node.nodeType === 1 && !range.collapsed && range.startOffset < node.childNodes.length) {
        node = node.childNodes[range.startOffset];
      }
      while (node && node.nodeType === 3 && node.nodeValue === '' && node.nextSibling && range.intersectsNode(node.nextSibling)) {
        node = node.nextSibling;
      }
      while (node && node.nodeType === 1 && node.firstChild) {
        let child = node.firstChild;
        while (child && child.nodeType === 3 && child.nodeValue === '' && child.nextSibling) {
          child = child.nextSibling;
        }
        if (child && child.nodeType === 1 && (range.collapsed || range.intersectsNode(child))) {
          node = child;
        } else {
          break;
        }
      }
      cur = node ? (node.nodeType === 1 ? node : node.parentElement) : null;
    }
    const startEl = cur || host;
    let plainUlEl = null;
    while (cur && cur !== host && host.contains(cur)) {
      if (!fore) {
        const inlineCol = cur.style?.color || (cur.tagName === 'FONT' ? cur.getAttribute('color') : '');
        const norm = normalizeCssColorToHex(inlineCol);
        if (norm) fore = norm;
      }
      if (!hilite) {
        const inlineBg = cur.style?.backgroundColor || '';
        const norm = normalizeCssColorToHex(inlineBg);
        if (norm) hilite = norm;
      }
      if (!underline) {
        const inlineUlCol = cur.style?.textDecorationColor || '';
        const inlineDeco = `${cur.style?.textDecorationLine || ''} ${cur.style?.textDecoration || ''}`;
        const hasUlOnEl = cur.tagName === 'U' || /\bunderline\b/i.test(inlineDeco);
        if (inlineUlCol && (hasUlOnEl || !cur.style?.textDecorationLine)) {
          const norm = normalizeCssColorToHex(inlineUlCol);
          if (norm) underline = norm;
        }
        if (!underline && hasUlOnEl && !plainUlEl) {
          plainUlEl = cur;
        }
      }
      cur = cur.parentElement;
    }
    if (!fore && startEl && typeof getComputedStyle === 'function') {
      fore = normalizeCssColorToHex(getComputedStyle(startEl).color) || '';
    }
    const typingSpan = range && range.collapsed ? findCollapsedTypingSpan(host, range) : null;
    const typingUlExplicitOff = Boolean(typingSpan && typingSpan.dataset.typingUnderline === '0');
    if (typingUlExplicitOff) {
      underline = '';
    }
    if (!underline && plainUlEl && !typingUlExplicitOff) {
      const cs = typeof getComputedStyle === 'function' ? getComputedStyle(plainUlEl) : null;
      underline = normalizeCssColorToHex(cs?.textDecorationColor || cs?.color) || fore || fallbackInk();
    }
    if (!underline && !typingUlExplicitOff) {
      try {
        if (document.queryCommandState('underline')) {
          const cs = startEl && typeof getComputedStyle === 'function' ? getComputedStyle(startEl) : null;
          underline = normalizeCssColorToHex(cs?.textDecorationColor || cs?.color) || fore || fallbackInk();
        }
      } catch (_) {}
    }
  }

  selColorExplicitFore = Boolean(
    selectedStructTarget
      ? (ctx?.textBlocks?.[0]?.html && /(?:^|[;\s"])color\s*:\s*([^;"']+)/i.test(ctx.textBlocks[0].html))
      : false
  );
  if (!selectedStructTarget && ctx?.host) {
    const range = ctx.range || savedSelRange;
    const host = ctx.host;
    let chk = range ? (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement) : null;
    if (chk === host && range && !range.collapsed && range.startOffset < host.childNodes.length) {
      const ch = host.childNodes[range.startOffset];
      if (ch && ch.nodeType === 1) chk = ch;
    }
    while (chk && chk !== host && host.contains(chk)) {
      if (normalizeCssColorToHex(chk.style?.color || (chk.tagName === 'FONT' ? chk.getAttribute('color') : ''))) {
        selColorExplicitFore = true;
        break;
      }
      chk = chk.parentElement;
    }
  }

  // Font colour is ALWAYS present (never a toggle); only Highlight & Underline can be cleared via tray No-colour swatch
  selColorApplied.forecolor = false;
  selColorApplied.hilite = Boolean(hilite);
  selColorApplied.underline = Boolean(underline);
  selColorState.forecolor = fore || fallbackInk();
  selColorState.hilite = hilite || '';
  selColorState.underline = underline || '';
}

function isSelectionAllCaps(ctx) {
  if (selectedStructTarget) {
    const blocks = ctx?.textBlocks || getActiveContentContext()?.textBlocks || [];
    if (!blocks.length) return false;
    return blocks.every(blk => {
      const tmp = document.createElement('div');
      tmp.innerHTML = blk.html || '';
      const walker = document.createTreeWalker(tmp, NodeFilter.SHOW_TEXT);
      let hasText = false;
      let tn;
      while ((tn = walker.nextNode())) {
        if (!tn.nodeValue || !tn.nodeValue.replace(/\u200B/g, '').trim()) continue;
        hasText = true;
        let cur = tn.parentElement;
        let isUp = false;
        while (cur && cur !== tmp) {
          const tt = (cur.style && cur.style.textTransform || '').trim().toLowerCase();
          if (tt) {
            isUp = tt === 'uppercase';
            break;
          }
          cur = cur.parentElement;
        }
        if (!isUp) return false;
      }
      return hasText;
    });
  }
  const range = ctx?.range || savedSelRange;
  if (!range || typeof getComputedStyle !== 'function') return false;
  const host = ctx?.host || (range.commonAncestorContainer.nodeType === 1
    ? range.commonAncestorContainer
    : range.commonAncestorContainer.parentElement);
  if (!host) return false;

  if (range.collapsed) {
    let nodeRef = range.startContainer;
    if (nodeRef.nodeType === 1 && range.startOffset > 0 && range.startOffset <= nodeRef.childNodes.length) {
      const prev = nodeRef.childNodes[range.startOffset - 1];
      if (prev) nodeRef = prev;
    }
    const el = nodeRef.nodeType === 1 ? nodeRef : nodeRef.parentElement;
    return Boolean(el && getComputedStyle(el).textTransform === 'uppercase');
  }

  // Non-collapsed selection: check every selected non-whitespace text slice (handles ranges wrapping spans cleanly)
  const root = range.commonAncestorContainer.nodeType === 1
    ? range.commonAncestorContainer
    : (range.commonAncestorContainer.parentElement || host);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let checked = 0;
  let tn;
  while ((tn = walker.nextNode())) {
    try {
      if (!range.intersectsNode(tn)) continue;
    } catch (_) {
      continue;
    }
    const start = tn === range.startContainer ? range.startOffset : 0;
    const end = tn === range.endContainer ? range.endOffset : tn.nodeValue.length;
    if (end <= start) continue;
    const slice = tn.nodeValue.slice(start, end).replace(/\u200B/g, '');
    if (!slice.trim()) continue;
    checked++;
    const parentEl = tn.parentElement;
    if (!parentEl || getComputedStyle(parentEl).textTransform !== 'uppercase') {
      return false;
    }
  }
  if (checked > 0) return true;

  let nodeRef = range.startContainer;
  if (nodeRef.nodeType === 1 && range.startOffset < nodeRef.childNodes.length) {
    nodeRef = nodeRef.childNodes[range.startOffset];
  }
  const el = nodeRef ? (nodeRef.nodeType === 1 ? nodeRef : nodeRef.parentElement) : host;
  return Boolean(el && getComputedStyle(el).textTransform === 'uppercase');
}

function toggleSelectionAllCaps() {
  const ctx = getActiveContentContext();
  const currentlyOn = isSelectionAllCaps(ctx);
  if (selectedStructTarget) {
    if (!ctx || !ctx.textBlocks.length) return;
    pushHistory();
    ctx.textBlocks.forEach(blk => {
      const rawHtml = blk.html || escapeHTML(blk.text || '');
      const tmp = document.createElement('div');
      tmp.innerHTML = rawHtml;
      tmp.querySelectorAll('[style]').forEach(el => {
        if (el.style.textTransform) el.style.textTransform = '';
      });
      const cleaned = sanitizeRichHTML(tmp.innerHTML);
      blk.html = currentlyOn ? cleaned : `<span style="text-transform:uppercase">${cleaned}</span>`;
    });
    normalizeNode(ctx.targetNode);
    delete measuredHeights[ctx.nodeId];
    layout();
    persist();
    render();
    selectStructuralTarget(ctx.nodeId, ctx.selectedIds, selectedStructTarget.kind);
    return;
  }

  restoreSavedSelection();
  const hit = getEditableCaretOrSelectionHost();
  if (!hit) return;
  const { host, range } = hit;

  if (range.collapsed) {
    const span = getOrCreateCollapsedTypingSpan(host, range);
    if (span) {
      if (currentlyOn) {
        span.style.textTransform = '';
        let cur = span.parentElement;
        while (cur && cur !== host && host.contains(cur)) {
          if (cur.style && cur.style.textTransform && cur.textContent.replace(/\u200B/g, '') === '') {
            cur.style.textTransform = '';
          }
          cur = cur.parentElement;
        }
        const parentCaps = span.parentElement && typeof getComputedStyle === 'function'
          && getComputedStyle(span.parentElement).textTransform === 'uppercase';
        if (parentCaps) span.style.textTransform = 'none';
      } else {
        span.style.textTransform = 'uppercase';
      }
    }
    afterInlineFormatApplied();
    return;
  }

  const marker = '__DIM_CAPS__';
  try {
    document.execCommand('styleWithCSS', false, false);
    document.execCommand('fontName', false, marker);
  } catch (_) {}
  const created = [];
  host.querySelectorAll(`font[face="${marker}"], [style*="${marker}"]`).forEach(f => {
    if (!f.isConnected) return;
    // If turning OFF and the immediate parent is a dedicated uppercase span wrapping only this node, clear it cleanly
    const parentEl = f.parentElement;
    if (currentlyOn && parentEl && parentEl !== host && host.contains(parentEl) && parentEl.tagName === 'SPAN' && parentEl.style.textTransform === 'uppercase') {
      const otherNonEmpty = Array.from(parentEl.childNodes).some(ch => ch !== f && (ch.nodeType === 1 || (ch.nodeType === 3 && ch.nodeValue.replace(/\u200B/g, '') !== '')));
      if (!otherNonEmpty) {
        parentEl.style.textTransform = '';
      }
    }
    const span = document.createElement('span');
    if (f.tagName !== 'FONT' && f.getAttribute('style')) {
      span.setAttribute('style', f.getAttribute('style'));
      if (span.style.fontFamily && span.style.fontFamily.includes(marker)) span.style.fontFamily = '';
    }
    const parentCaps = f.parentElement && getComputedStyle(f.parentElement).textTransform === 'uppercase';
    span.style.textTransform = currentlyOn ? (parentCaps ? 'none' : '') : 'uppercase';
    while (f.firstChild) span.appendChild(f.firstChild);
    span.querySelectorAll('[style]').forEach(ch => {
      if (ch.style.textTransform) ch.style.textTransform = '';
    });
    f.replaceWith(span);
    created.push(span);
  });
  if (created.length) {
    const sel = window.getSelection();
    const nextRange = document.createRange();
    nextRange.setStartBefore(created[0]);
    nextRange.setEndAfter(created[created.length - 1]);
    sel.removeAllRanges();
    sel.addRange(nextRange);
    savedSelRange = nextRange.cloneRange();
  }
  afterInlineFormatApplied();
}

function getSelectionFontSize(hit) {
  if (selectedStructTarget) {
    const ctx = getActiveContentContext();
    const firstBlk = ctx?.textBlocks?.[0];
    if (firstBlk && firstBlk.html) {
      const tmp = document.createElement('div');
      tmp.innerHTML = firstBlk.html;
      const walker = document.createTreeWalker(tmp, NodeFilter.SHOW_TEXT);
      let tn;
      while ((tn = walker.nextNode())) {
        if (!tn.nodeValue || !tn.nodeValue.replace(/\u200B/g, '').trim()) continue;
        let cur = tn.parentElement;
        while (cur && cur !== tmp) {
          if (cur.style && cur.style.fontSize) {
            const parsed = parseFloat(cur.style.fontSize);
            if (Number.isFinite(parsed) && parsed > 0) return Math.max(8, Math.min(72, Math.round(parsed)));
          }
          cur = cur.parentElement;
        }
        break;
      }
    }
    const n = node(selectedStructTarget.nodeId);
    if (n) return effectiveStyle(n).size || 14;
  }
  const range = hit?.range || savedSelRange;
  const host = hit?.host || (range?.commonAncestorContainer
    ? (range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement)
    : null);
  let targetEl = null;
  if (range && !range.collapsed && host) {
    // Walk selected non-empty text nodes so selections whose startContainer sits at the end of a preceding text node read the actual selected text's size
    const root = range.commonAncestorContainer.nodeType === 1
      ? range.commonAncestorContainer
      : (range.commonAncestorContainer.parentElement || host);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let tn;
    while ((tn = walker.nextNode())) {
      try {
        if (!range.intersectsNode(tn)) continue;
      } catch (_) {
        continue;
      }
      const start = tn === range.startContainer ? range.startOffset : 0;
      const end = tn === range.endContainer ? range.endOffset : tn.nodeValue.length;
      if (end <= start) continue;
      const slice = tn.nodeValue.slice(start, end).replace(/\u200B/g, '');
      if (!slice.trim()) continue;
      targetEl = tn.parentElement;
      break;
    }
  }
  if (!targetEl && range) {
    let nodeRef = range.startContainer || null;
    if (nodeRef && nodeRef.nodeType === 1) {
      if (!range.collapsed && range.startOffset < nodeRef.childNodes.length) {
        nodeRef = nodeRef.childNodes[range.startOffset];
      } else if (range.collapsed && range.startOffset > 0 && range.startOffset <= nodeRef.childNodes.length) {
        nodeRef = nodeRef.childNodes[range.startOffset - 1];
      }
    }
    while (nodeRef && nodeRef.nodeType === 1 && nodeRef.firstChild && (range.collapsed || range.intersectsNode(nodeRef.firstChild))) {
      if (nodeRef.style && nodeRef.style.fontSize) break;
      const ch = nodeRef.firstChild;
      if (ch.nodeType === 1) nodeRef = ch;
      else break;
    }
    targetEl = nodeRef ? (nodeRef.nodeType === 1 ? nodeRef : nodeRef.parentElement) : host;
  }
  const el = targetEl || host;
  const raw = el ? parseFloat(getComputedStyle(el).fontSize) : 14;
  return Number.isFinite(raw) ? Math.max(8, Math.min(72, Math.round(raw))) : 14;
}

function applyInlineStyleToStructBlocks(styleProp, styleVal, { clear = false } = {}) {
  if (!selectedStructTarget) return false;
  const ctx = getActiveContentContext();
  if (!ctx || !ctx.textBlocks.length) return false;
  pushHistory();

  const unwrapTag = (root, tags) => {
    root.querySelectorAll(tags).forEach(el => {
      const frag = document.createDocumentFragment();
      while (el.firstChild) frag.appendChild(el.firstChild);
      el.replaceWith(frag);
    });
  };

  // Detect whether all selected blocks already have this formatting so clicking again de-selects (toggles OFF)
  let toggleOff = false;
  if (!clear) {
    if (styleProp === 'tag' && styleVal === 'strong') {
      toggleOff = ctx.textBlocks.every(b => /<(strong|b)\b|font-weight\s*:\s*(bold|[6-9]00)/i.test(b.html || ''));
    } else if (styleProp === 'tag' && styleVal === 'em') {
      toggleOff = ctx.textBlocks.every(b => /<(em|i)\b|font-style\s*:\s*italic/i.test(b.html || ''));
    } else if (styleProp === 'text-decoration' && styleVal === 'underline') {
      toggleOff = ctx.textBlocks.every(b => /<u\b|text-decoration(?:-line)?\s*:[^;"]*underline/i.test(b.html || ''));
    } else if (styleProp === 'text-decoration' && styleVal === 'line-through') {
      toggleOff = ctx.textBlocks.every(b => /<(s|strike|del)\b|text-decoration(?:-line)?\s*:[^;"]*line-through/i.test(b.html || ''));
    }
  }

  ctx.textBlocks.forEach(blk => {
    const rawHtml = blk.html || escapeHTML(blk.text || '');
    if (clear) {
      const tmp = document.createElement('div');
      tmp.innerHTML = rawHtml;
      blk.text = tmp.textContent || '';
      blk.html = escapeHTML(blk.text);
    } else if (toggleOff) {
      const tmp = document.createElement('div');
      tmp.innerHTML = rawHtml;
      if (styleProp === 'tag' && styleVal === 'strong') {
        unwrapTag(tmp, 'strong, b');
        tmp.querySelectorAll('[style]').forEach(el => { if (el.style.fontWeight) el.style.fontWeight = ''; });
      } else if (styleProp === 'tag' && styleVal === 'em') {
        unwrapTag(tmp, 'em, i');
        tmp.querySelectorAll('[style]').forEach(el => { if (el.style.fontStyle) el.style.fontStyle = ''; });
      } else if (styleProp === 'text-decoration' && styleVal === 'underline') {
        unwrapTag(tmp, 'u');
        tmp.querySelectorAll('[style]').forEach(el => {
          if (el.style.textDecoration && /underline/i.test(el.style.textDecoration)) el.style.textDecoration = el.style.textDecoration.replace(/underline/ig, '').trim();
          if (el.style.textDecorationLine && /underline/i.test(el.style.textDecorationLine)) el.style.textDecorationLine = el.style.textDecorationLine.replace(/underline/ig, '').trim();
          if (el.style.textDecorationColor) el.style.textDecorationColor = '';
          if (el.style.textDecorationThickness) el.style.textDecorationThickness = '';
          if (el.style.textUnderlineOffset) el.style.textUnderlineOffset = '';
        });
      } else if (styleProp === 'text-decoration' && styleVal === 'line-through') {
        unwrapTag(tmp, 's, strike, del');
        tmp.querySelectorAll('[style]').forEach(el => {
          if (el.style.textDecoration && /line-through/i.test(el.style.textDecoration)) el.style.textDecoration = el.style.textDecoration.replace(/line-through/ig, '').trim();
          if (el.style.textDecorationLine && /line-through/i.test(el.style.textDecorationLine)) el.style.textDecorationLine = el.style.textDecorationLine.replace(/line-through/ig, '').trim();
        });
      }
      blk.html = sanitizeRichHTML(tmp.innerHTML);
    } else if (styleProp === 'tag') {
      blk.html = `<${styleVal}>${rawHtml}</${styleVal}>`;
    } else {
      blk.html = `<span style="${styleProp}:${styleVal}">${rawHtml}</span>`;
    }
  });
  normalizeNode(ctx.targetNode);
  delete measuredHeights[ctx.nodeId];
  layout();
  persist();
  render();
  selectStructuralTarget(ctx.nodeId, ctx.selectedIds, selectedStructTarget.kind);
  return true;
}

function applySelectionFont(fontEntry) {
  if (!fontEntry) return;
  if (selectedStructTarget) {
    ensureGoogleFontsLoaded(fontEntry, true);
    applyInlineStyleToStructBlocks('font-family', fontEntry.stack);
    updateSelectionFontTriggerLabel(fontEntry);
    if (typeof syncAllFontViews === 'function') syncAllFontViews({ light: true });
    return;
  }
  restoreSavedSelection();
  const hit = getEditableCaretOrSelectionHost();
  if (!hit) return;
  if (hit.collapsed) {
    if (typeof applyCaretTypingFont === 'function') applyCaretTypingFont(hit.host, hit.range, fontEntry);
    return;
  }
  const { host } = hit;
  const cardElRef = host.closest('.node');
  ensureGoogleFontsLoaded(fontEntry, true, () => {
    if (cardElRef && cardElRef.isConnected) syncLiveEditingCard(cardElRef);
  });
  const marker = '__DIM_FONT_PICK__';
  try {
    document.execCommand('styleWithCSS', false, false);
    document.execCommand('fontName', false, marker);
  } catch (_) {}
  const created = [];
  host.querySelectorAll(`font[face="${marker}"], [style*="${marker}"]`).forEach(f => {
    if (!f.isConnected) return;
    const span = document.createElement('span');
    if (f.tagName !== 'FONT' && f.getAttribute('style')) {
      span.setAttribute('style', f.getAttribute('style'));
    }
    span.style.fontFamily = fontEntry.stack;
    while (f.firstChild) span.appendChild(f.firstChild);
    span.querySelectorAll('[style]').forEach(ch => {
      if (ch.style.fontFamily) ch.style.fontFamily = '';
    });
    f.replaceWith(span);
    created.push(span);
  });
  if (created.length) {
    const sel = window.getSelection();
    const nextRange = document.createRange();
    nextRange.setStartBefore(created[0]);
    nextRange.setEndAfter(created[created.length - 1]);
    sel.removeAllRanges();
    sel.addRange(nextRange);
    savedSelRange = nextRange.cloneRange();
  }
  afterInlineFormatApplied();
  updateSelectionFontTriggerLabel(fontEntry);
  if (typeof syncAllFontViews === 'function') syncAllFontViews({ light: true });
}

function applySelectionFontSize(px) {
  const clamped = Math.max(8, Math.min(72, Math.round(Number(px) || 14)));
  const syncSizeBox = () => {
    const selSizeInput = $('#sel-tb-size');
    if (selSizeInput) selSizeInput.value = String(clamped);
  };
  if (selectedStructTarget) {
    applyInlineStyleToStructBlocks('font-size', `${clamped}px`);
    syncSizeBox();
    return;
  }
  restoreSavedSelection();
  const hit = getEditableCaretOrSelectionHost();
  if (!hit) return;
  const { host } = hit;
  if (hit.collapsed) {
    const span = getOrCreateCollapsedTypingSpan(host, hit.range);
    if (span) span.style.fontSize = `${clamped}px`;
    syncSizeBox();
    afterInlineFormatApplied();
    return;
  }
  try {
    document.execCommand('styleWithCSS', false, false);
    document.execCommand('fontSize', false, '7');
  } catch (_) {}
  const created = [];
  host.querySelectorAll('font[size="7"], [style*="xxx-large"]').forEach(f => {
    if (!f.isConnected) return;
    const span = document.createElement('span');
    if (f.tagName !== 'FONT' && f.getAttribute('style')) {
      span.setAttribute('style', f.getAttribute('style'));
    }
    span.style.fontSize = `${clamped}px`;
    while (f.firstChild) span.appendChild(f.firstChild);
    span.querySelectorAll('[style]').forEach(ch => {
      if (ch.style.fontSize) ch.style.fontSize = '';
    });
    f.replaceWith(span);
    created.push(span);
  });
  if (created.length) {
    const sel = window.getSelection();
    const nextRange = document.createRange();
    nextRange.setStartBefore(created[0]);
    nextRange.setEndAfter(created[created.length - 1]);
    sel.removeAllRanges();
    sel.addRange(nextRange);
    savedSelRange = nextRange.cloneRange();
  }
  syncSizeBox();
  afterInlineFormatApplied();
}

function flushCardLiveEditorsToModel(n, cardEl) {
  if (!n || !cardEl) return;
  cardEl.querySelectorAll('[data-textbox-editor]').forEach(ed => {
    const bid = ed.dataset.textboxEditor;
    const blk = Array.isArray(n.blocks) ? n.blocks.find(b => b.id === bid) : null;
    if (!blk) return;
    blk.html = sanitizeInlineHTML(ed.innerHTML);
    blk.text = (ed.textContent || '').replace(/\u200B/g, '');
  });
}

// Group 6 — Immediate List Conversion (Checklist | Bullets | Numbering)
function convertContentTargetToList(targetType) {
  if (!['check', 'bullet', 'number'].includes(targetType)) return false;
  const ctx = getActiveContentContext();
  if (!ctx || !ctx.targetNode) return false;
  const n = ctx.targetNode;
  const keepStruct = ctx.mode === 'struct' ? { nodeId: ctx.nodeId, blockIds: ctx.selectedIds.slice(), kind: selectedStructTarget?.kind || 'block' } : null;

  // Flush any live DOM edits so nothing typed is lost
  flushCardLiveEditorsToModel(n, ctx.cardEl);

  // Case A: Legacy note editor line ([data-note-line-body]) -> expand into first-class paragraph blocks first
  if (ctx.host && ctx.host.hasAttribute('data-note-line-body')) {
    commitNoteEdit(true);
    pushHistory();
    expandBulletNote(n);
    const paraBlocks = (n.blocks || []).filter(b => b.paragraph);
    const idx = ctx.legacyNoteLineIdx >= 0 && ctx.legacyNoteLineIdx < paraBlocks.length ? ctx.legacyNoteLineIdx : 0;
    const targets = paraBlocks[idx] ? [paraBlocks[idx]] : paraBlocks;
    if (targets.length) {
      const allSame = targets.every(b => b.lineType === targetType);
      targets.forEach(b => {
        b.paragraph = true;
        b.lineType = allSame ? 'text' : targetType;
        if (!allSame && targetType === 'check' && typeof b.done !== 'boolean') b.done = false;
      });
      organizeBullets(n);
      normalizeNode(n);
      delete measuredHeights[n.id];
      layout();
      persist();
      render();
      const firstId = targets[0].id;
      const newEd = $(`.node[data-id="${CSS.escape(n.id)}"] [data-textbox-editor="${CSS.escape(firstId)}"]`);
      if (newEd) { newEd.focus(); syncTextSelectionToolbar(); }
      return true;
    }
  }

  // Case B: Editing title or subtitle -> create a new list paragraph block below and focus it
  if (ctx.host && (ctx.host.hasAttribute('data-edit-title') || ctx.host.hasAttribute('data-edit-sub'))) {
    commitInlineEdit(true);
    pushHistory();
    n.blocks = Array.isArray(n.blocks) ? n.blocks : [];
    const newBlk = createCustomBlockObj('textbox');
    newBlk.paragraph = true;
    newBlk.lineType = targetType;
    if (targetType === 'check') newBlk.done = false;
    newBlk.text = '';
    newBlk.html = '';
    n.blocks.push(newBlk);
    n.blockOrder = [...effectiveBlockOrder(n), newBlk.id];
    organizeBullets(n);
    normalizeNode(n);
    delete measuredHeights[n.id];
    layout();
    persist();
    render();
    const newEd = $(`.node[data-id="${CSS.escape(n.id)}"] [data-textbox-editor="${CSS.escape(newBlk.id)}"]`);
    if (newEd) {
      newEd.focus();
      const r = document.createRange();
      r.selectNodeContents(newEd);
      r.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      syncTextSelectionToolbar();
    }
    return true;
  }

  // Case C: Eligible text/paragraph blocks (single caret, partial/multi-paragraph highlight, selected blocks, or selected containers)
  const targets = ctx.textBlocks.filter(b => b.kind === 'textbox' || b.kind === 'heading');
  if (!targets.length) return false;

  pushHistory();
  const allAlreadyTarget = targets.every(b => b.paragraph && b.lineType === targetType);
  const focusBlockId = targets[0].id;

  targets.forEach(b => {
    if (b.kind === 'heading') b.kind = 'textbox';
    b.paragraph = true;
    if (allAlreadyTarget) {
      b.lineType = 'text';
    } else {
      b.lineType = targetType;
      if (targetType === 'check' && typeof b.done !== 'boolean') b.done = false;
    }
  });

  organizeBullets(n);
  normalizeNode(n);
  delete measuredHeights[n.id];
  layout();
  persist();
  render();

  if (keepStruct) {
    // Re-resolve structural selection IDs in case list container was created or unwrapped
    const validIds = keepStruct.blockIds.filter(id => n.blocks?.some(b => b.id === id));
    const finalIds = validIds.length ? validIds : [focusBlockId];
    selectStructuralTarget(n.id, finalIds, keepStruct.kind);
  } else {
    const newEd = $(`.node[data-id="${CSS.escape(n.id)}"] [data-textbox-editor="${CSS.escape(focusBlockId)}"]`);
    if (newEd) {
      newEd.focus();
      const r = document.createRange();
      r.selectNodeContents(newEd);
      r.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      syncTextSelectionToolbar();
    }
  }
  return true;
}

// Group 7 — Scoped List Appearance (scopes to matching items, or auto-converts when picking directly from a previewed list tray)
function applyScopedListAppearance(listType, patch) {
  let ctx = getActiveContentContext();
  if (!ctx || !ctx.targetNode) return false;
  let matching = ctx.listItems[listType] || [];
  let didAutoConvert = false;
  if (!matching.length) {
    activeSelListAnchor = listType;
    if (!convertContentTargetToList(listType)) return false;
    didAutoConvert = true;
    ctx = getActiveContentContext();
    if (!ctx || !ctx.targetNode) return false;
    matching = ctx.listItems[listType] || [];
    if (!matching.length) return false;
  }
  const n = ctx.targetNode;

  flushCardLiveEditorsToModel(n, ctx.cardEl);
  if (!didAutoConvert) pushHistory();

  const keepStruct = ctx.mode === 'struct' ? { nodeId: ctx.nodeId, blockIds: ctx.selectedIds.slice(), kind: selectedStructTarget?.kind || 'block' } : null;
  const focusBlockId = ctx.host?.dataset?.textboxEditor || null;

  if (matching[0]._legacyNote) {
    // Legacy note fallback: apply to card style so the active list renders immediately
    n.style = { ...(n.style || {}), ...patch };
  } else if (ctx.isSingleItemEdit && matching.length === 1) {
    // Editing an individual list item -> style ONLY that item!
    Object.assign(matching[0], patch);
  } else {
    // Whole list container, multi-item selection, or container -> style ONLY matching list containers & items of listType!
    ctx.listContainers.forEach(lc => {
      if (listGroupType(lc) === listType) Object.assign(lc, patch);
    });
    matching.forEach(item => {
      Object.assign(item, patch);
    });
  }

  normalizeNode(n);
  delete measuredHeights[n.id];
  layout();
  persist();
  render();

  if (keepStruct) {
    selectStructuralTarget(n.id, keepStruct.blockIds, keepStruct.kind);
  } else if (focusBlockId) {
    const newEd = $(`.node[data-id="${CSS.escape(n.id)}"] [data-textbox-editor="${CSS.escape(focusBlockId)}"]`);
    if (newEd) {
      newEd.focus();
      const r = document.createRange();
      r.selectNodeContents(newEd);
      r.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      syncTextSelectionToolbar();
    }
  } else {
    syncTextSelectionToolbar();
  }
  if (typeof repositionOpenUnderTray === 'function') repositionOpenUnderTray();
  return true;
}

// Group 8 — Structural Actions (Block type, Container flow, Appearance, Wrap, Ungroup, Indent/Outdent, Duplicate, Delete)
function performStructuralAction(action, payload = {}) {
  const ctx = getActiveContentContext();
  if (!ctx || !ctx.targetNode) return false;
  const n = ctx.targetNode;
  const ids = ctx.selectedIds.length ? ctx.selectedIds : (ctx.primaryBlock ? [ctx.primaryBlock.id] : []);
  if (!ids.length) return false;
  const primary = ctx.primaryBlock;

  if (action === 'toggle-heading' && primary && (primary.kind === 'textbox' || primary.kind === 'heading')) {
    flushCardLiveEditorsToModel(n, ctx.cardEl);
    pushHistory();
    primary.kind = primary.kind === 'heading' ? 'textbox' : 'heading';
    if (primary.kind === 'heading') { primary.paragraph = false; delete primary.lineType; }
    organizeBullets(n);
    normalizeNode(n);
    delete measuredHeights[n.id];
    layout(); persist(); render();
    selectStructuralTarget(n.id, [primary.id], 'block');
    return true;
  }

  if (action === 'toggle-flow' && primary && primary.kind === 'container' && !isListGroup(primary)) {
    pushHistory();
    primary.flow = primary.flow === 'horizontal' ? 'vertical' : 'horizontal';
    normalizeNode(n);
    delete measuredHeights[n.id];
    layout(); persist(); render();
    selectStructuralTarget(n.id, [primary.id], 'container');
    return true;
  }

  if (action === 'toggle-collapse' && primary && primary.kind === 'container' && !isListGroup(primary)) {
    pushHistory();
    primary.collapsed = !primary.collapsed;
    normalizeNode(n);
    delete measuredHeights[n.id];
    layout(); persist(); render();
    selectStructuralTarget(n.id, [primary.id], 'container');
    return true;
  }

  if (action === 'appear') {
    pushHistory();
    ids.forEach(bid => {
      const blk = n.blocks?.find(b => b.id === bid);
      if (blk) Object.assign(blk, payload);
    });
    normalizeNode(n);
    delete measuredHeights[n.id];
    layout(); persist(); render();
    selectStructuralTarget(n.id, ids, selectedStructTarget?.kind || 'block');
    return true;
  }

  if (action === 'wrap') {
    flushCardLiveEditorsToModel(n, ctx.cardEl);
    pushHistory();
    const ctr = createCustomBlockObj('container');
    ctr.title = 'Group';
    ctr.children = ids.slice();
    n.blocks = Array.isArray(n.blocks) ? n.blocks : [];
    const firstId = ids[0];
    const parentCtr = parentContainerOf(n, firstId);
    ids.forEach(bid => detachBlockFromContainersAndRows(n, bid));
    n.blocks.push(ctr);
    if (parentCtr) {
      parentCtr.children = Array.isArray(parentCtr.children) ? parentCtr.children : [];
      parentCtr.children.push(ctr.id);
    } else {
      n.blockOrder = [...effectiveBlockOrder(n), ctr.id];
    }
    normalizeNode(n);
    delete measuredHeights[n.id];
    layout(); persist(); render();
    selectStructuralTarget(n.id, [ctr.id], 'container');
    toast('Wrapped in container');
    return true;
  }

  if (action === 'toggle-lock' && primary && primary.kind === 'container' && !isListGroup(primary) && !primary.textBox) {
    pushHistory();
    primary.locked = !primary.locked;
    normalizeNode(n);
    delete measuredHeights[n.id];
    layout(); persist(); render();
    selectStructuralTarget(n.id, [primary.id], 'container');
    toast(primary.locked ? 'Container layout locked' : 'Container layout unlocked');
    return true;
  }

  if (action === 'ungroup' && primary && primary.kind === 'container' && !isListGroup(primary)) {
    if (isBlockLockedByContainer(n, primary.id, true)) {
      toast('Container is locked — unlock it to ungroup');
      return true;
    }
    const lifted = Array.isArray(primary.children) ? primary.children.slice() : [];
    removeCardCustomBlock(n.id, primary.id);
    if (lifted.length) selectStructuralTarget(n.id, lifted, 'block');
    else clearStructuralSelection();
    toast('Ungrouped container');
    return true;
  }

  if (action === 'indent' || action === 'outdent') {
    const delta = action === 'indent' ? 1 : -1;
    pushHistory();
    n.indents = n.indents || {};
    ids.forEach(bid => {
      const next = Math.max(0, Math.min(4, (Number(n.indents[bid]) || 0) + delta));
      if (next > 0) n.indents[bid] = next;
      else delete n.indents[bid];
    });
    normalizeNode(n);
    delete measuredHeights[n.id];
    layout(); persist(); render();
    if (selectedStructTarget) selectStructuralTarget(n.id, ids, selectedStructTarget.kind);
    return true;
  }

  if (action === 'duplicate' && primary) {
    flushCardLiveEditorsToModel(n, ctx.cardEl);
    pushHistory();
    const clone = structuredClone(primary);
    clone.id = `blk_${uid()}`;
    if (clone.kind === 'container') clone.children = [];
    n.blocks = Array.isArray(n.blocks) ? n.blocks : [];
    n.blocks.push(clone);
    placeBlock(n, clone.id, primary.id, 'below');
    normalizeNode(n);
    delete measuredHeights[n.id];
    layout(); persist(); render();
    selectStructuralTarget(n.id, [clone.id], clone.kind === 'container' ? 'container' : 'block');
    return true;
  }

  if (action === 'delete') {
    ids.forEach(bid => removeCardCustomBlock(n.id, bid));
    clearStructuralSelection();
    return true;
  }
  return false;
}

// Wire #block-appear-submenu & #sel-more-menu
const blockAppearSub = $('#block-appear-submenu');
if (blockAppearSub) {
  blockAppearSub.addEventListener('mousedown', e => {
    if (!e.target.closest('input')) e.preventDefault();
  });
  blockAppearSub.addEventListener('click', e => {
    e.stopPropagation();
    const bgBtn = e.target.closest('[data-block-bg]');
    if (bgBtn) { performStructuralAction('appear', { blockBg: bgBtn.dataset.blockBg }); return; }
    const bdBtn = e.target.closest('[data-block-border]');
    if (bdBtn) { performStructuralAction('appear', { blockBorder: bdBtn.dataset.blockBorder }); return; }
    const bdcBtn = e.target.closest('[data-block-border-color]');
    if (bdcBtn) { performStructuralAction('appear', { blockBorderColor: bdcBtn.dataset.blockBorderColor }); return; }
    const radBtn = e.target.closest('[data-block-radius]');
    if (radBtn) { performStructuralAction('appear', { blockRadius: radBtn.dataset.blockRadius }); return; }
    const patBtn = e.target.closest('[data-block-pattern]');
    if (patBtn) { performStructuralAction('appear', { blockPattern: patBtn.dataset.blockPattern }); return; }
    const overBtn = e.target.closest('[data-block-overflow]');
    if (overBtn) { performStructuralAction('appear', { overflow: overBtn.dataset.blockOverflow }); return; }
    const addBtn = e.target.closest('[data-container-add-item]');
    if (addBtn) {
      const ctx = getActiveContentContext();
      if (ctx?.targetNode && ctx?.primaryBlock) {
        addContainerChildItem(ctx.targetNode.id, ctx.primaryBlock.id);
        selectStructuralTarget(ctx.targetNode.id, [ctx.primaryBlock.id], 'container');
      }
      return;
    }
    const hdrBtn = e.target.closest('[data-container-header]');
    if (hdrBtn) { performStructuralAction('appear', { containerHeader: hdrBtn.dataset.containerHeader }); return; }
    const accBtn = e.target.closest('[data-container-accent]');
    if (accBtn) { performStructuralAction('appear', { containerAccent: accBtn.dataset.containerAccent }); return; }
    const padBtn = e.target.closest('[data-container-pad]');
    if (padBtn) { performStructuralAction('appear', { containerPad: padBtn.dataset.containerPad }); return; }
    const divBtn = e.target.closest('[data-container-dividers]');
    if (divBtn) { performStructuralAction('appear', { containerDividers: divBtn.dataset.containerDividers === '1' }); return; }
    const lockBtn = e.target.closest('[data-container-lock]');
    if (lockBtn) {
      const nextLock = lockBtn.dataset.containerLock === '1';
      performStructuralAction('appear', { locked: nextLock });
      toast(nextLock ? 'Container layout locked' : 'Container layout unlocked');
    }
  });
  blockAppearSub.addEventListener('input', e => {
    if (e.target.id === 'custom-block-bg-input') {
      performStructuralAction('appear', { blockBg: e.target.value });
    } else if (e.target.id === 'custom-block-border-color-input') {
      performStructuralAction('appear', { blockBorderColor: e.target.value });
    } else if (e.target.id === 'custom-ctr-accent-input') {
      performStructuralAction('appear', { containerAccent: e.target.value });
    }
  });
}

const selMoreMenu = $('#sel-more-menu');
if (selMoreMenu) {
  selMoreMenu.addEventListener('mousedown', e => e.preventDefault());
  selMoreMenu.addEventListener('click', e => {
    e.stopPropagation();
    const btn = e.target.closest('[data-sel-more]');
    if (!btn) return;
    selMoreMenu.classList.remove('open');
    performStructuralAction(btn.dataset.selMore);
  });
}


function findCollapsedTypingSpan(host, range) {
  if (!host || !range || !range.collapsed) return null;
  const isTypingSpan = el => Boolean(
    el && el.nodeType === 1 && el.matches && el.matches('span[data-typing-caret="1"]')
    && host.contains(el) && el !== host && el.textContent === '\u200B'
  );
  const nodeRef = range.startContainer;
  if (nodeRef.nodeType === 1) {
    if (isTypingSpan(nodeRef)) return nodeRef;
    if (range.startOffset > 0 && range.startOffset <= nodeRef.childNodes.length) {
      const prev = nodeRef.childNodes[range.startOffset - 1];
      if (isTypingSpan(prev)) return prev;
    }
    if (range.startOffset < nodeRef.childNodes.length) {
      const next = nodeRef.childNodes[range.startOffset];
      if (isTypingSpan(next)) return next;
    }
  }
  const el = nodeRef.nodeType === 1 ? nodeRef : nodeRef.parentElement;
  const span = el && el.closest ? el.closest('span[data-typing-caret="1"]') : null;
  return isTypingSpan(span) ? span : null;
}

function getInheritedInlineFormatFlags(el, host) {
  const flags = { bold: false, italic: false, underline: false, strikeThrough: false };
  if (!el) return flags;
  if (typeof getComputedStyle === 'function') {
    const cs = getComputedStyle(el);
    flags.bold = cs.fontWeight === 'bold' || parseInt(cs.fontWeight, 10) >= 600;
    flags.italic = cs.fontStyle === 'italic' || cs.fontStyle === 'oblique';
  }
  let cur = el;
  while (cur && cur !== host && (!host || host.contains(cur))) {
    const tag = (cur.tagName || '').toUpperCase();
    const deco = `${cur.style?.textDecorationLine || ''} ${cur.style?.textDecoration || ''}`;
    if (tag === 'U' || /\bunderline\b/i.test(deco)) flags.underline = true;
    if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL' || /\bline-through\b/i.test(deco)) flags.strikeThrough = true;
    cur = cur.parentElement;
  }
  return flags;
}

function detectCollapsedTypingFormatState(cmd, typingSpan) {
  if (!typingSpan) return false;
  if (cmd === 'bold') {
    if (typingSpan.style.fontWeight) {
      return typingSpan.style.fontWeight === 'bold' || parseInt(typingSpan.style.fontWeight, 10) >= 600;
    }
    try { return document.queryCommandState('bold'); } catch (_) { return false; }
  }
  if (cmd === 'italic') {
    if (typingSpan.style.fontStyle) {
      return typingSpan.style.fontStyle === 'italic' || typingSpan.style.fontStyle === 'oblique';
    }
    try { return document.queryCommandState('italic'); } catch (_) { return false; }
  }
  if (cmd === 'underline') {
    if (typingSpan.dataset.typingUnderline === '1') return true;
    if (typingSpan.dataset.typingUnderline === '0') return false;
    if (selColorApplied.underline) return true;
    try { return document.queryCommandState('underline'); } catch (_) { return false; }
  }
  if (cmd === 'strikeThrough') {
    if (typingSpan.dataset.typingStrike === '1') return true;
    if (typingSpan.dataset.typingStrike === '0') return false;
    if (/\bline-through\b/i.test(typingSpan.style.textDecorationLine || '')) return true;
    try { return document.queryCommandState('strikeThrough'); } catch (_) { return false; }
  }
  return false;
}

function getOrCreateCollapsedTypingSpan(host, range) {
  if (!host || !range || !range.collapsed) return null;
  const existing = findCollapsedTypingSpan(host, range);
  if (existing) {
    const zwsp = (existing.firstChild && existing.firstChild.nodeType === 3)
      ? existing.firstChild
      : existing.appendChild(document.createTextNode('\u200B'));
    const sel = window.getSelection();
    if (sel && (!sel.rangeCount || !existing.contains(sel.getRangeAt(0).startContainer))) {
      const nextR = document.createRange();
      nextR.setStart(zwsp, zwsp.nodeValue.length);
      nextR.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextR);
      savedSelRange = nextR.cloneRange();
    }
    return existing;
  }

  // Capture active browser typing states BEFORE inserting a node or touching selection
  let cmdBold = false, cmdItalic = false, cmdStrike = false, cmdUl = false;
  try { cmdBold = document.queryCommandState('bold'); } catch (_) {}
  try { cmdItalic = document.queryCommandState('italic'); } catch (_) {}
  try { cmdStrike = document.queryCommandState('strikeThrough'); } catch (_) {}
  try { cmdUl = document.queryCommandState('underline'); } catch (_) {}

  const parentEl = range.startContainer.nodeType === 1
    ? range.startContainer
    : (range.startContainer.parentElement || host);
  const inherited = getInheritedInlineFormatFlags(parentEl, host);

  const span = document.createElement('span');
  span.setAttribute('data-typing-caret', '1');
  if (cmdBold !== inherited.bold) span.style.fontWeight = cmdBold ? 'bold' : 'normal';
  if (cmdItalic !== inherited.italic) span.style.fontStyle = cmdItalic ? 'italic' : 'normal';
  const decoParts = [];
  if (cmdUl && !inherited.underline) {
    decoParts.push('underline');
    span.dataset.typingUnderline = '1';
  }
  if (cmdStrike && !inherited.strikeThrough) {
    decoParts.push('line-through');
    span.dataset.typingStrike = '1';
  }
  if (decoParts.length) span.style.textDecorationLine = decoParts.join(' ');

  const zwsp = document.createTextNode('\u200B');
  span.appendChild(zwsp);
  range.insertNode(span);

  const sel = window.getSelection();
  const nextR = document.createRange();
  nextR.setStart(zwsp, 1);
  nextR.collapse(true);
  sel.removeAllRanges();
  sel.addRange(nextR);
  savedSelRange = nextR.cloneRange();
  return span;
}

function toggleCollapsedTypingFormat(cmd, host, range) {
  const existing = findCollapsedTypingSpan(host, range);
  let currentlyOn = false;
  if (existing) {
    currentlyOn = detectCollapsedTypingFormatState(cmd, existing);
  } else {
    try { currentlyOn = document.queryCommandState(cmd); } catch (_) {}
  }
  const span = getOrCreateCollapsedTypingSpan(host, range);
  if (!span) return;
  const inherited = getInheritedInlineFormatFlags(span.parentElement || host, host);
  if (cmd === 'bold') {
    span.style.fontWeight = currentlyOn ? (inherited.bold ? 'normal' : '') : 'bold';
  } else if (cmd === 'italic') {
    span.style.fontStyle = currentlyOn ? (inherited.italic ? 'normal' : '') : 'italic';
  } else if (cmd === 'strikeThrough') {
    const hasUl = span.dataset.typingUnderline === '1'
      || (span.dataset.typingUnderline !== '0' && /\bunderline\b/i.test(span.style.textDecorationLine || ''));
    if (currentlyOn) {
      span.style.textDecorationLine = hasUl ? 'underline' : '';
      span.dataset.typingStrike = '0';
    } else {
      span.style.textDecorationLine = hasUl ? 'underline line-through' : 'line-through';
      span.dataset.typingStrike = '1';
    }
  }
}

function restoreSavedSelection() {
  // Preserve live selection if still connected inside an editable host so collapsed-caret typing styles are never wiped
  const live = getEditableCaretOrSelectionHost();
  if (live && live.range?.startContainer?.isConnected) {
    savedSelRange = live.range.cloneRange();
    return;
  }
  if (!savedSelRange?.startContainer.isConnected) return;
  const start = savedSelRange.startContainer;
  (start.nodeType === 1 ? start : start.parentElement)?.closest('[contenteditable="true"]')?.focus({preventScroll:true});
  try {
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedSelRange);
  } catch (_) {}
}

function afterInlineFormatApplied() {
  const hit = getEditableCaretOrSelectionHost();
  const host = hit ? hit.host : (document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-edit-title], [data-edit-sub], [data-note-line-body], [data-textbox-editor], [data-table-cell]'));
  if (host?.hasAttribute('data-textbox-editor')) host.dispatchEvent(new Event('input', { bubbles: true }));
  const cardEl = host ? host.closest('.node') : null;
  if (cardEl) syncLiveEditingCard(cardEl);
  syncTextSelectionToolbar();
}

document.addEventListener('selectionchange', () => {
  requestAnimationFrame(syncTextSelectionToolbar);
});
document.addEventListener('mouseup', () => {
  setTimeout(syncTextSelectionToolbar, 10);
});
document.addEventListener('focusin', e => {
  if (e.target && e.target.matches && e.target.matches('[data-edit-title], [data-edit-sub], [data-note-line-body], [data-textbox-editor], [data-table-cell], [data-edit-cap]')) {
    requestAnimationFrame(syncTextSelectionToolbar);
  }
});

if (textSelBar) {
  textSelBar.addEventListener('mousedown', e => {
    if (e.target.closest('select, input')) {
      const hit = getEditableCaretOrSelectionHost();
      if (hit) savedSelRange = hit.range.cloneRange();
      return;
    }
    e.preventDefault();
  });

  textSelBar.addEventListener('click', e => {
    e.stopPropagation();
    const fontInputHit = e.target.closest('#sel-tb-font-input');
    if (fontInputHit) {
      return;
    }
    const fontBtn = e.target.closest('#sel-tb-font, #sel-tb-font-caret');
    if (fontBtn) {
      const drawer = fontBtn.closest('.sel-inline-drawer') || $('#sel-font-drawer');
      $$('#text-selection-toolbar .sel-tb-pop-wrap.open').forEach(w => w.classList.remove('open'));
      closeUnderTrays();
      ['block-appear-submenu', 'sel-more-menu'].forEach(id => {
        const p = $(`#${id}`);
        if (p) p.classList.remove('open');
      });
      const dd = $('#font-dropdown');
      const alreadyOpenForSel = Boolean(dd && dd.classList.contains('open') && dd.dataset.ownerDrawer === 'sel-font-drawer');
      if (alreadyOpenForSel) {
        if (drawer) collapseInlineDrawer(drawer);
        else if (typeof closeFontDropdown === 'function') closeFontDropdown();
      } else {
        if (drawer) {
          drawer.dataset.touchOpenNext = '';
          openInlineDrawer(drawer);
        } else if (typeof openFontDropdown === 'function') {
          openFontDropdown(selectedStructTarget ? 'struct' : 'selection', fontBtn, { keepOpenOnSame: true, ownerDrawerId: 'sel-font-drawer' });
        }
        const fi = $('#sel-tb-font-input');
        if (fi) {
          fi.focus({ preventScroll: true });
          fi.select();
        }
      }
      return;
    }
    if (typeof closeFontDropdown === 'function') closeFontDropdown();
    const selFontDrawerEl = $('#sel-font-drawer');
    if (selFontDrawerEl) selFontDrawerEl.classList.remove('is-open');

    const selSubBtn = e.target.closest('[data-sel-sub]');
    if (selSubBtn) {
      $$('#text-selection-toolbar .sel-tb-pop-wrap.open').forEach(w => w.classList.remove('open'));
      collapseOpenDrawersAnchoredTo(selSubBtn);
      openSubDropdownAnchored(selSubBtn.dataset.selSub, selSubBtn);
      return;
    }

    // Background buttons inside an open carousel act directly in place on click (same toggle/action as the frontmost button, without shifting the carousel).
    // Resolve the button pressed on pointerdown as fallback so clicks are never dropped if the cursor shifted 1px, and settle the carousel calmly afterward.
    let clickTarget = e.target;
    const hitCarouselDrawer = clickTarget.closest ? clickTarget.closest('.sel-carousel-drawer.is-open') : null;
    if (hitCarouselDrawer) {
      const st = getCarouselState(hitCarouselDrawer);
      if (!clickTarget.closest('button') && st.downBtn && hitCarouselDrawer.contains(st.downBtn)) {
        clickTarget = st.downBtn;
      }
      st.downBtn = null;
      settleCarouselAfterClick(hitCarouselDrawer, e.clientX);
    }

    const allCapsBtn = clickTarget.closest('[data-sel-allcaps]');
    if (allCapsBtn) {
      const drawer = allCapsBtn.closest('.sel-inline-drawer');
      if (drawer && drawer.dataset.touchOpenNext === '1' && !drawer.classList.contains('is-open')) {
        drawer.dataset.touchOpenNext = '';
        openInlineDrawer(drawer);
        return;
      }
      const keepOpen = Boolean(drawer && drawer.classList.contains('is-open'));
      const prevRect = keepOpen ? drawer.getBoundingClientRect() : null;
      activeSelFormatAnchor = 'allCaps';
      toggleSelectionAllCaps();
      if (keepOpen && textSelBar.classList.contains('open')) {
        keepInlineDrawerPinned(drawer, prevRect);
      }
      return;
    }

    const colorModeBtn = clickTarget.closest('[data-sel-color-mode]');
    if (colorModeBtn) {
      const drawer = colorModeBtn.closest('.sel-inline-drawer');
      const nextMode = colorModeBtn.dataset.selColorMode;
      const keepOpen = Boolean(drawer && drawer.classList.contains('is-open'));
      // Highlight & Underline can NEVER be toggled off from the main toolbar button;
      // they are only turned off via the "No colour" swatch inside #sel-color-submenu.
      activeSelColorMode = nextMode;
      syncSelColorDrawerUI({ snapFocus: !keepOpen });
      if (drawer) {
        drawer.dataset.touchOpenNext = '';
        if (!keepOpen) openInlineDrawer(drawer);
        openUnderTrayForDrawer('sel-color-submenu', drawer);
      }
      return;
    }

    const sizeStepBtn = clickTarget.closest('[data-sel-size-step]');
    if (sizeStepBtn) {
      collapseOpenDrawersAnchoredTo(sizeStepBtn);
      const delta = Number(sizeStepBtn.dataset.selSizeStep) || 0;
      const cur = getSelectionFontSize(getEditableCaretOrSelectionHost());
      const step = cur >= 24 ? 2 * delta : delta;
      applySelectionFontSize(cur + step);
      return;
    }

    const listBtn = clickTarget.closest('[data-sel-list]');
    if (listBtn) {
      const drawer = listBtn.closest('.sel-inline-drawer');
      if (drawer && drawer.dataset.touchOpenNext === '1' && !drawer.classList.contains('is-open')) {
        drawer.dataset.touchOpenNext = '';
        openInlineDrawer(drawer);
        return;
      }
      const keepOpen = Boolean(drawer && drawer.classList.contains('is-open'));
      const prevRect = keepOpen ? drawer.getBoundingClientRect() : null;
      const listType = listBtn.dataset.selList;
      activeSelListAnchor = listType;
      convertContentTargetToList(listType);
      if (drawer && textSelBar.classList.contains('open')) {
        if (keepOpen) keepInlineDrawerPinned(drawer, prevRect);
        else openInlineDrawer(drawer);
        if (listType === 'check' || listType === 'bullet' || listType === 'number') {
          const ctx = getActiveContentContext();
          if (ctx) syncListAppearanceSubmenus(ctx);
          openUnderTrayForDrawer(`${listType}-submenu`, drawer);
        } else {
          syncUnderTrayForOpenDrawer(drawer);
        }
      }
      return;
    }

    const structBtn = clickTarget.closest('[data-struct-act]');
    if (structBtn) {
      collapseOpenDrawersAnchoredTo(structBtn);
      closeSubOverlays();
      performStructuralAction(structBtn.dataset.structAct);
      return;
    }

    const cmdBtn = clickTarget.closest('[data-sel-cmd]');
    if (cmdBtn) {
      const cmd = cmdBtn.dataset.selCmd;
      const drawer = cmdBtn.closest('.sel-inline-drawer');
      if (drawer && drawer.dataset.touchOpenNext === '1' && !drawer.classList.contains('is-open')) {
        drawer.dataset.touchOpenNext = '';
        openInlineDrawer(drawer);
        return;
      }
      const keepOpen = Boolean(drawer && drawer.classList.contains('is-open'));
      const prevRect = keepOpen ? drawer.getBoundingClientRect() : null;
      if (drawer && ['bold', 'italic', 'underline', 'strikeThrough'].includes(cmd)) {
        activeSelFormatAnchor = cmd;
      }
      // Keep Style U and Colour U 100% synced in both live and structural modes without hijacking Colour's active mode
      if (cmd === 'underline') {
        const isCurrentlyOn = cmdBtn.classList.contains('active') || selColorApplied.underline;
        const defaultInk = selColorState.forecolor
          || (document.documentElement?.dataset?.uiResolved === 'dark' ? '#e2e8f0' : '#0f1115');
        applySelectionUnderlineColor(isCurrentlyOn ? '' : defaultInk, { switchColorMode: false });
        if (keepOpen && textSelBar.classList.contains('open')) {
          keepInlineDrawerPinned(drawer, prevRect);
        }
        return;
      }
      if (selectedStructTarget) {
        if (cmd === 'removeFormat') applyInlineStyleToStructBlocks('', '', { clear: true });
        else if (cmd === 'bold') applyInlineStyleToStructBlocks('tag', 'strong');
        else if (cmd === 'italic') applyInlineStyleToStructBlocks('tag', 'em');
        else if (cmd === 'strikeThrough') applyInlineStyleToStructBlocks('text-decoration', 'line-through');
        if (keepOpen && textSelBar.classList.contains('open')) {
          keepInlineDrawerPinned(drawer, prevRect);
        }
        return;
      }
      restoreSavedSelection();
      const liveHit = getEditableCaretOrSelectionHost();
      if (liveHit && liveHit.collapsed && ['bold', 'italic', 'strikeThrough'].includes(cmd)) {
        toggleCollapsedTypingFormat(cmd, liveHit.host, liveHit.range);
      } else {
        const prevUlColor = (cmd === 'strikeThrough' && selColorApplied.underline) ? selColorState.underline : '';
        try {
          document.execCommand('styleWithCSS', false, true);
          document.execCommand(cmd, false, null);
        } catch (_) {}
        if (prevUlColor && liveHit?.host) {
          const postHit = getEditableCaretOrSelectionHost();
          const postRange = postHit?.range || savedSelRange;
          const restoreUlColorOnEl = el => {
            if (!el || !el.style) return;
            const deco = `${el.style.textDecorationLine || ''} ${el.style.textDecoration || ''}`;
            if (/\bunderline\b/i.test(deco)) {
              if (!el.style.textDecorationColor) el.style.textDecorationColor = prevUlColor;
              if (!el.style.textDecorationThickness) el.style.textDecorationThickness = '2px';
              if (!el.style.textUnderlineOffset) el.style.textUnderlineOffset = '3px';
            }
          };
          if (postRange) {
            let cur = postRange.commonAncestorContainer.nodeType === 3 ? postRange.commonAncestorContainer.parentElement : postRange.commonAncestorContainer;
            while (cur && cur !== liveHit.host && liveHit.host.contains(cur)) {
              restoreUlColorOnEl(cur);
              cur = cur.parentElement;
            }
            liveHit.host.querySelectorAll('[style*="text-decoration"]').forEach(el => {
              try {
                if (postRange.intersectsNode(el)) restoreUlColorOnEl(el);
              } catch (_) {}
            });
          }
        }
      }
      afterInlineFormatApplied();
      if (keepOpen && textSelBar.classList.contains('open')) {
        keepInlineDrawerPinned(drawer, prevRect);
      }
      return;
    }

    const alignBtn = clickTarget.closest('[data-sel-align]');
    if (alignBtn) {
      const drawer = alignBtn.closest('.sel-inline-drawer');
      if (drawer && drawer.dataset.touchOpenNext === '1' && !drawer.classList.contains('is-open')) {
        drawer.dataset.touchOpenNext = '';
        openInlineDrawer(drawer);
        return;
      }
      const keepOpen = Boolean(drawer && drawer.classList.contains('is-open'));
      const prevRect = keepOpen ? drawer.getBoundingClientRect() : null;
      applyContentAlignment(alignBtn.dataset.selAlign);
      if (keepOpen && textSelBar.classList.contains('open')) {
        keepInlineDrawerPinned(drawer, prevRect);
      }
    }
  });

  // Color, highlight & underline color formatting helpers + underneath tray (#sel-color-submenu)
  syncSelColorDrawerUI = function(opts = {}) {
    const fallbackInk = document.documentElement?.dataset?.uiResolved === 'dark' ? '#e2e8f0' : '#0f1115';
    const resolvedFore = (selColorState.forecolor || fallbackInk).toLowerCase();

    $$('#sel-color-drawer [data-drawer-slot]').forEach(slot => {
      const m = slot.dataset.drawerSlot;
      const isApplied = m === 'forecolor' ? false : Boolean(selColorApplied[m]);
      slot.classList.toggle('is-anchor', m === activeSelColorMode);
      const btn = slot.querySelector('[data-sel-color-mode]');
      if (btn) {
        btn.classList.toggle('active', isApplied);
        if (m === 'hilite' || m === 'underline') {
          btn.setAttribute('aria-pressed', isApplied ? 'true' : 'false');
        }
      }
    });
    const colorDrawer = $('#sel-color-drawer');
    if (colorDrawer) {
      const hasHiddenColor = ['hilite', 'underline'].some(m => m !== activeSelColorMode && selColorApplied[m]);
      colorDrawer.dataset.hasHiddenActive = hasHiddenColor ? '1' : '0';
    }
    $$('#sel-color-submenu [data-color-tray]').forEach(row => {
      row.classList.toggle('active', row.dataset.colorTray === activeSelColorMode);
    });

    // Font colour is ALWAYS present — show the real text colour on #sel-color-bar (never checkerboard)
    const foreBar = $('#sel-color-bar');
    if (foreBar) {
      foreBar.classList.remove('is-empty-color');
      foreBar.style.background = resolvedFore;
    }
    const syncToggleColorBar = (el, applied, col) => {
      if (!el) return;
      const hasCol = Boolean(applied && col && col !== 'transparent');
      el.classList.toggle('is-empty-color', !hasCol);
      el.style.background = hasCol ? col : '';
    };
    syncToggleColorBar($('#sel-hilite-bar'), selColorApplied.hilite, selColorState.hilite);
    syncToggleColorBar($('#sel-underline-bar'), selColorApplied.underline, selColorState.underline);

    const foreSwatches = $$('#sel-color-submenu [data-sel-forecolor]');
    const hasExactForeSwatch = foreSwatches.some(b => (b.dataset.selForecolor || '').toLowerCase() === resolvedFore);
    foreSwatches.forEach(b => {
      const sw = (b.dataset.selForecolor || '').toLowerCase();
      const matched = hasExactForeSwatch
        ? sw === resolvedFore
        : (!selColorExplicitFore && document.documentElement?.dataset?.uiResolved !== 'dark' && sw === '#0f1115');
      b.classList.toggle('active', matched);
    });
    const customForeInput = $('#custom-sel-forecolor-input');
    if (customForeInput && /^#[0-9a-f]{6}$/i.test(resolvedFore)) {
      customForeInput.value = resolvedFore;
    }
    $$('#sel-color-submenu [data-sel-hilite]').forEach(b => {
      const sw = (b.dataset.selHilite || '').toLowerCase();
      b.classList.toggle('active', Boolean(selColorApplied.hilite && sw === (selColorState.hilite || '').toLowerCase()));
    });
    const hiNoneBtn = $('#sel-color-submenu [data-sel-hilite-none]');
    if (hiNoneBtn) hiNoneBtn.classList.toggle('active', !selColorApplied.hilite);
    $$('#sel-color-submenu [data-sel-underline]').forEach(b => {
      const sw = (b.dataset.selUnderline || '').toLowerCase();
      b.classList.toggle('active', Boolean(selColorApplied.underline && sw === (selColorState.underline || '').toLowerCase()));
    });
    const ulNoneBtn = $('#sel-color-submenu [data-sel-underline-none]');
    if (ulNoneBtn) ulNoneBtn.classList.toggle('active', !selColorApplied.underline);
    if (colorDrawer && typeof syncCarouselDrawer === 'function') {
      syncCarouselDrawer(colorDrawer, { resetOpen: Boolean(opts.snapFocus) });
    }
  };

  function applySelectionForeColor(col) {
    if (!col) return;
    selColorState.forecolor = col;
    selColorApplied.forecolor = false;
    selColorExplicitFore = true;
    activeSelColorMode = 'forecolor';
    syncSelColorDrawerUI();
    if (selectedStructTarget) {
      if (!col) {
        const ctx = getActiveContentContext();
        if (ctx && ctx.textBlocks.length) {
          pushHistory();
          ctx.textBlocks.forEach(blk => {
            const tmp = document.createElement('div');
            tmp.innerHTML = blk.html || escapeHTML(blk.text || '');
            tmp.querySelectorAll('[style]').forEach(el => { if (el.style.color) el.style.color = ''; });
            tmp.querySelectorAll('font[color]').forEach(el => el.removeAttribute('color'));
            blk.html = sanitizeRichHTML(tmp.innerHTML);
          });
          normalizeNode(ctx.targetNode);
          delete measuredHeights[ctx.nodeId];
          layout();
          persist();
          render();
          selectStructuralTarget(ctx.nodeId, ctx.selectedIds, selectedStructTarget.kind);
        }
      } else {
        applyInlineStyleToStructBlocks('color', col);
      }
      repositionOpenUnderTray();
      return;
    }
    restoreSavedSelection();
    if (!col) {
      // Clear ONLY text color so highlight, underline, bold, italic stay untouched
      const hit = getEditableCaretOrSelectionHost();
      if (hit) {
        const { host, range } = hit;
        const clearAncColor = el => {
          let cur = el;
          while (cur && cur !== host && host.contains(cur)) {
            if (cur.style?.color) cur.style.color = '';
            if (cur.tagName === 'FONT' && cur.hasAttribute('color')) cur.removeAttribute('color');
            cur = cur.parentElement;
          }
        };
        if (range.collapsed) {
          clearAncColor(range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer);
        } else {
          const anc = range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentElement : range.commonAncestorContainer;
          clearAncColor(anc);
          host.querySelectorAll('[style*="color"], font[color]').forEach(el => {
            if (range.intersectsNode(el)) {
              if (el.style?.color) el.style.color = '';
              if (el.tagName === 'FONT') el.removeAttribute('color');
            }
          });
        }
      }
    } else {
      const hit = getEditableCaretOrSelectionHost();
      if (hit && hit.range.collapsed) {
        const span = getOrCreateCollapsedTypingSpan(hit.host, hit.range);
        if (span) span.style.color = col;
      } else {
        try {
          document.execCommand('styleWithCSS', false, true);
          document.execCommand('foreColor', false, col);
        } catch (_) {}
      }
    }
    afterInlineFormatApplied();
    repositionOpenUnderTray();
  }

  function applySelectionHiliteColor(col) {
    const isClear = !col || col === 'transparent';
    selColorState.hilite = isClear ? '' : col;
    selColorApplied.hilite = !isClear;
    activeSelColorMode = 'hilite';
    syncSelColorDrawerUI();
    if (selectedStructTarget) {
      if (isClear) {
        const ctx = getActiveContentContext();
        if (ctx && ctx.textBlocks.length) {
          pushHistory();
          ctx.textBlocks.forEach(blk => {
            const tmp = document.createElement('div');
            tmp.innerHTML = blk.html || escapeHTML(blk.text || '');
            tmp.querySelectorAll('[style]').forEach(el => {
              if (el.style.backgroundColor) el.style.backgroundColor = '';
              if (el.style.background) el.style.background = '';
            });
            blk.html = sanitizeRichHTML(tmp.innerHTML);
          });
          normalizeNode(ctx.targetNode);
          delete measuredHeights[ctx.nodeId];
          layout();
          persist();
          render();
          selectStructuralTarget(ctx.nodeId, ctx.selectedIds, selectedStructTarget.kind);
        }
      } else {
        applyInlineStyleToStructBlocks('background-color', col);
      }
      repositionOpenUnderTray();
      return;
    }
    restoreSavedSelection();
    if (isClear) {
      const hit = getEditableCaretOrSelectionHost();
      if (hit) {
        const { host, range } = hit;
        const clearBg = el => {
          let cur = el;
          while (cur && cur !== host && host.contains(cur)) {
            if (cur.style?.backgroundColor) cur.style.backgroundColor = '';
            if (cur.style?.background) cur.style.background = '';
            cur = cur.parentElement;
          }
        };
        if (range.collapsed) {
          clearBg(range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer);
        } else {
          const anc = range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentElement : range.commonAncestorContainer;
          clearBg(anc);
          host.querySelectorAll('[style*="background"]').forEach(el => {
            if (range.intersectsNode(el)) {
              if (el.style?.backgroundColor) el.style.backgroundColor = '';
              if (el.style?.background) el.style.background = '';
            }
          });
        }
      }
    } else {
      const hit = getEditableCaretOrSelectionHost();
      if (hit && hit.range.collapsed) {
        const span = getOrCreateCollapsedTypingSpan(hit.host, hit.range);
        if (span) span.style.backgroundColor = col;
      } else {
        try {
          document.execCommand('styleWithCSS', false, true);
          document.execCommand('hiliteColor', false, col);
        } catch (_) {
          try { document.execCommand('backColor', false, col); } catch (__) {}
        }
      }
    }
    afterInlineFormatApplied();
    repositionOpenUnderTray();
  }

  function applySelectionUnderlineColor(col, { switchColorMode = true } = {}) {
    selColorState.underline = col || '';
    selColorApplied.underline = Boolean(col);
    if (switchColorMode) activeSelColorMode = 'underline';
    syncSelColorDrawerUI();
    const stripUlOnly = el => {
      if (!el || !el.style) return;
      if (el.style.textDecoration && /underline/i.test(el.style.textDecoration)) {
        el.style.textDecoration = el.style.textDecoration.replace(/\bunderline\b/ig, '').trim();
      }
      if (el.style.textDecorationLine && /underline/i.test(el.style.textDecorationLine)) {
        el.style.textDecorationLine = el.style.textDecorationLine.replace(/\bunderline\b/ig, '').trim();
      }
      if (el.style.textDecorationColor) el.style.textDecorationColor = '';
      if (el.style.textDecorationThickness) el.style.textDecorationThickness = '';
      if (el.style.textUnderlineOffset) el.style.textUnderlineOffset = '';
    };
    if (selectedStructTarget) {
      const ctx = getActiveContentContext();
      if (!ctx || !ctx.textBlocks.length) return;
      pushHistory();
      ctx.textBlocks.forEach(blk => {
        const rawHtml = blk.html || escapeHTML(blk.text || '');
        if (!col) {
          const tmp = document.createElement('div');
          tmp.innerHTML = rawHtml;
          tmp.querySelectorAll('u').forEach(u => {
            const frag = document.createDocumentFragment();
            while (u.firstChild) frag.appendChild(u.firstChild);
            u.replaceWith(frag);
          });
          tmp.querySelectorAll('[style]').forEach(stripUlOnly);
          blk.html = sanitizeRichHTML(tmp.innerHTML);
        } else {
          blk.html = `<span style="text-decoration-line:underline;text-decoration-color:${col};text-decoration-thickness:2px;text-underline-offset:3px">${rawHtml}</span>`;
        }
      });
      normalizeNode(ctx.targetNode);
      delete measuredHeights[ctx.nodeId];
      layout();
      persist();
      render();
      selectStructuralTarget(ctx.nodeId, ctx.selectedIds, selectedStructTarget.kind);
      repositionOpenUnderTray();
      return;
    }

    restoreSavedSelection();
    const hit = getEditableCaretOrSelectionHost();
    if (!hit) return;
    const { host, range } = hit;

    if (!col) {
      if (range.collapsed) {
        const typingSpan = findCollapsedTypingSpan(host, range);
        if (typingSpan) {
          stripUlOnly(typingSpan);
          typingSpan.dataset.typingUnderline = '0';
        } else {
          const span = getOrCreateCollapsedTypingSpan(host, range);
          if (span) {
            stripUlOnly(span);
            span.dataset.typingUnderline = '0';
          }
        }
        let cur = range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentElement : range.commonAncestorContainer;
        while (cur && cur !== host && host.contains(cur)) {
          if (cur.textContent.replace(/\u200B/g, '') === '') stripUlOnly(cur);
          cur = cur.parentElement;
        }
        afterInlineFormatApplied();
        repositionOpenUnderTray();
        return;
      }
      let cur = range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentElement : range.commonAncestorContainer;
      while (cur && cur !== host && host.contains(cur)) {
        stripUlOnly(cur);
        cur = cur.parentElement;
      }
      host.querySelectorAll('[style*="text-decoration"]').forEach(el => {
        if (range.intersectsNode(el)) stripUlOnly(el);
      });
      host.querySelectorAll('u').forEach(u => {
        if (range.intersectsNode(u)) {
          const frag = document.createDocumentFragment();
          while (u.firstChild) frag.appendChild(u.firstChild);
          u.replaceWith(frag);
        }
      });
      try {
        if (document.queryCommandState('underline')) {
          document.execCommand('underline', false, null);
        }
      } catch (_) {}
      afterInlineFormatApplied();
      repositionOpenUnderTray();
      return;
    }

    if (range.collapsed) {
      const span = getOrCreateCollapsedTypingSpan(host, range);
      if (span) {
        const prevDeco = `${span.style.textDecorationLine || ''} ${span.style.textDecoration || ''}`;
        const hasStrike = span.dataset.typingStrike === '1' || /\bline-through\b/i.test(prevDeco);
        span.style.textDecorationLine = hasStrike ? 'underline line-through' : 'underline';
        span.style.textDecorationColor = col;
        span.style.textDecorationThickness = '2px';
        span.style.textUnderlineOffset = '3px';
        span.dataset.typingUnderline = '1';
      }
      afterInlineFormatApplied();
      repositionOpenUnderTray();
      return;
    }

    const marker = '__DIM_UL_COL__';
    try {
      document.execCommand('styleWithCSS', false, false);
      document.execCommand('fontName', false, marker);
    } catch (_) {}
    const created = [];
    host.querySelectorAll(`font[face="${marker}"], [style*="${marker}"]`).forEach(f => {
      if (!f.isConnected) return;
      const span = document.createElement('span');
      if (f.tagName !== 'FONT' && f.getAttribute('style')) {
        span.setAttribute('style', f.getAttribute('style'));
        if (span.style.fontFamily && span.style.fontFamily.includes(marker)) span.style.fontFamily = '';
      }
      const prevDeco = `${span.style.textDecorationLine || ''} ${span.style.textDecoration || ''}`;
      span.style.textDecorationLine = /line-through/i.test(prevDeco) ? 'underline line-through' : 'underline';
      span.style.textDecorationColor = col;
      span.style.textDecorationThickness = '2px';
      span.style.textUnderlineOffset = '3px';
      while (f.firstChild) span.appendChild(f.firstChild);
      span.querySelectorAll('[style]').forEach(ch => {
        if (ch.style.textDecorationColor) ch.style.textDecorationColor = '';
      });
      f.replaceWith(span);
      created.push(span);
    });
    if (created.length) {
      const sel = window.getSelection();
      const nextRange = document.createRange();
      nextRange.setStartBefore(created[0]);
      nextRange.setEndAfter(created[created.length - 1]);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      savedSelRange = nextRange.cloneRange();
    }
    afterInlineFormatApplied();
    repositionOpenUnderTray();
  }

  const selColorSubEl = $('#sel-color-submenu');
  if (selColorSubEl) {
    selColorSubEl.addEventListener('mousedown', e => {
      if (!e.target.closest('input')) e.preventDefault();
    });
    selColorSubEl.addEventListener('click', e => {
      e.stopPropagation();
      const foreBtn = e.target.closest('[data-sel-forecolor]');
      if (foreBtn) {
        const val = foreBtn.dataset.selForecolor;
        if (val) applySelectionForeColor(val);
        return;
      }
      const hiNoneBtn = e.target.closest('[data-sel-hilite-none]');
      if (hiNoneBtn) {
        applySelectionHiliteColor('transparent');
        return;
      }
      const hiBtn = e.target.closest('[data-sel-hilite]');
      if (hiBtn) {
        const val = hiBtn.dataset.selHilite;
        if (val) applySelectionHiliteColor(val);
        return;
      }
      const ulNoneBtn = e.target.closest('[data-sel-underline-none]');
      if (ulNoneBtn) {
        applySelectionUnderlineColor('');
        return;
      }
      const ulBtn = e.target.closest('[data-sel-underline]');
      if (ulBtn) {
        const val = ulBtn.dataset.selUnderline;
        if (val) applySelectionUnderlineColor(val);
        return;
      }
    });
    const customForeInput = $('#custom-sel-forecolor-input');
    if (customForeInput) {
      customForeInput.addEventListener('click', e => e.stopPropagation());
      customForeInput.addEventListener('input', e => applySelectionForeColor(e.target.value));
    }
    const customHiInput = $('#custom-sel-hilite-input');
    if (customHiInput) {
      customHiInput.addEventListener('click', e => e.stopPropagation());
      customHiInput.addEventListener('input', e => applySelectionHiliteColor(e.target.value));
    }
    const customUlInput = $('#custom-sel-underline-input');
    if (customUlInput) {
      customUlInput.addEventListener('click', e => e.stopPropagation());
      customUlInput.addEventListener('input', e => applySelectionUnderlineColor(e.target.value));
    }
  }
  syncSelColorDrawerUI();

  function applyContentAlignment(nextAlign) {
    const ctx = getActiveContentContext();
    if (!ctx || !ctx.targetNode) return;
    if (ctx.textBlocks.length) {
      flushCardLiveEditorsToModel(ctx.targetNode, ctx.cardEl);
      pushHistory();
      ctx.textBlocks.forEach(b => { b.blockAlign = nextAlign; });
      persist();
      if (ctx.cardEl) {
        ctx.textBlocks.forEach(b => {
          const ed = ctx.cardEl.querySelector(`[data-textbox-editor="${CSS.escape(b.id)}"]`);
          if (ed) ed.style.textAlign = nextAlign;
        });
      }
      syncTextSelectionToolbar();
    } else {
      pushHistory();
      ctx.targetNode.style = { ...(ctx.targetNode.style || {}), align: nextAlign };
      if (ctx.cardEl) {
        ctx.cardEl.classList.remove('align-left', 'align-center', 'align-right');
        ctx.cardEl.classList.add(`align-${nextAlign}`);
      }
      persist();
      syncTextSelectionToolbar();
    }
  }

  // 3D Carousel Gallery Expanding Drawers (Index 10 Magnetic Ease-and-Snap Engine) + Zero-Drift CSS-Centered Capsule
  const UNDER_TRAY_IDS = ['sel-color-submenu', 'check-submenu', 'bullet-submenu', 'number-submenu'];
  const inlineDrawerOpenTimers = new WeakMap();
  const inlineDrawerCloseTimers = new WeakMap();
  let trayTrackRafId = null;
  let trayTrackUntil = 0;

  function clearDrawerTimers(drawer) {
    if (!drawer) return;
    const ot = inlineDrawerOpenTimers.get(drawer);
    if (ot) { clearTimeout(ot); inlineDrawerOpenTimers.delete(drawer); }
    const ct = inlineDrawerCloseTimers.get(drawer);
    if (ct) { clearTimeout(ct); inlineDrawerCloseTimers.delete(drawer); }
  }

  function closeUnderTrays(exceptId = null, onlyForOwnerId = null) {
    UNDER_TRAY_IDS.forEach(id => {
      if (id === exceptId) return;
      const el = $(`#${id}`);
      if (!el) return;
      if (onlyForOwnerId && el.dataset.ownerDrawer !== onlyForOwnerId) return;
      el.classList.remove('open', 'is-flipped');
      el.dataset.ownerDrawer = '';
    });
  }

  function positionUnderTray(panel, ownerDrawer) {
    if (!panel || !ownerDrawer || !textSelBar) return;
    const barRect = textSelBar.getBoundingClientRect();
    const anchorRect = ownerDrawer.getBoundingClientRect();
    const pw = panel.offsetWidth || 220;
    const ph = panel.offsetHeight || 44;
    const centeredLeft = anchorRect.left + anchorRect.width / 2 - pw / 2;
    const left = Math.max(12, Math.min(window.innerWidth - pw - 12, centeredLeft));
    const preferAbove = textSelBar.dataset.placement === 'above';
    let top;
    let flipped;
    if (preferAbove) {
      top = barRect.top - ph - 8;
      flipped = true;
      if (top < 12) {
        top = barRect.bottom + 8;
        flipped = false;
      }
    } else {
      top = barRect.bottom + 8;
      flipped = false;
      if (top + ph > window.innerHeight - 14) {
        top = Math.max(12, barRect.top - ph - 8);
        flipped = true;
      }
    }
    panel.classList.toggle('is-flipped', flipped);
    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(top)}px`;
  }

  function repositionOpenUnderTray() {
    let anyOpen = false;
    UNDER_TRAY_IDS.forEach(id => {
      const panel = $(`#${id}`);
      if (!panel || !panel.classList.contains('open')) return;
      const owner = panel.dataset.ownerDrawer ? $(`#${panel.dataset.ownerDrawer}`) : null;
      if (owner && textSelBar.classList.contains('open')) {
        anyOpen = true;
        positionUnderTray(panel, owner);
      }
    });
    const dd = $('#font-dropdown');
    if (dd && dd.classList.contains('open') && dd.dataset.ownerDrawer === 'sel-font-drawer' && typeof positionPopupAnchored === 'function') {
      anyOpen = true;
      const prefSide = textSelBar.dataset.placement === 'above' ? 'above' : 'below';
      positionPopupAnchored(dd, $('#sel-font-drawer') || textSelBar, prefSide);
    }
    return anyOpen;
  }

  function trackOpenTraysDuringTransition(durationMs = 460) {
    const until = performance.now() + durationMs;
    if (until > trayTrackUntil) trayTrackUntil = until;
    if (trayTrackRafId) return;
    const step = () => {
      const hasOpen = repositionOpenUnderTray();
      if (!hasOpen || performance.now() >= trayTrackUntil) {
        trayTrackRafId = null;
        return;
      }
      trayTrackRafId = requestAnimationFrame(step);
    };
    trayTrackRafId = requestAnimationFrame(step);
  }

  function openUnderTrayForDrawer(trayId, ownerDrawer) {
    const panel = $(`#${trayId}`);
    if (!panel || !ownerDrawer) return;
    closeUnderTrays(trayId);
    const dd = $('#font-dropdown');
    if (dd && dd.classList.contains('open') && dd.dataset.ownerDrawer === 'sel-font-drawer' && typeof closeFontDropdown === 'function') {
      closeFontDropdown();
    }
    // Close any unrelated non-tray submenus (e.g., more menu or block appearance)
    ['block-appear-submenu', 'sel-more-menu'].forEach(id => {
      const p = $(`#${id}`);
      if (p) p.classList.remove('open');
    });
    panel.dataset.ownerDrawer = ownerDrawer.id;
    if (!panel.classList.contains('open')) {
      panel.classList.add('open');
    }
    positionUnderTray(panel, ownerDrawer);
    trackOpenTraysDuringTransition(460);
  }

  function syncUnderTrayForOpenDrawer(drawer) {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    if (drawer.id === 'sel-font-drawer') {
      closeUnderTrays();
      ['block-appear-submenu', 'sel-more-menu'].forEach(id => {
        const p = $(`#${id}`);
        if (p) p.classList.remove('open');
      });
      if (typeof openFontDropdown === 'function') {
        openFontDropdown(selectedStructTarget ? 'struct' : 'selection', drawer, { keepOpenOnSame: true, ownerDrawerId: drawer.id });
        trackOpenTraysDuringTransition(460);
      }
      return;
    }
    const openFontDd = $('#font-dropdown.open');
    if (openFontDd && openFontDd.dataset.ownerDrawer === 'sel-font-drawer' && typeof closeFontDropdown === 'function') {
      closeFontDropdown();
    }
    if (drawer.id === 'sel-color-drawer') {
      syncSelColorDrawerUI();
      openUnderTrayForDrawer('sel-color-submenu', drawer);
      return;
    }
    if (drawer.id === 'sel-list-drawer') {
      const st = getCarouselState(drawer);
      const slots = getCarouselSlots(drawer);
      const focusedType = slots[st.idx]?.dataset?.drawerSlot || activeSelListAnchor || 'bullet';
      if (focusedType === 'check' || focusedType === 'bullet' || focusedType === 'number') {
        const ctx = getActiveContentContext();
        if (ctx) syncListAppearanceSubmenus(ctx);
        openUnderTrayForDrawer(`${focusedType}-submenu`, drawer);
      } else {
        closeUnderTrays(null, drawer.id);
      }
      return;
    }
    // Formatting, size & alignment have no underneath tray — ensure no stale tray lingers
    closeUnderTrays();
  }

  function getDrawerExpandedExtraWidth(drawer) {
    if (!drawer) return 0;
    if (drawer.id === 'sel-font-drawer' || drawer.id === 'sel-size-drawer') return 0;
    if (drawer.classList.contains('sel-carousel-drawer')) return 54;
    return 0;
  }

  syncToolbarHomePosition = function() {
    if (!textSelBar || !textSelBar.classList.contains('open')) return;
    if (toolbarHomeCenterX !== null) {
      textSelBar.style.left = `${Math.round(toolbarHomeCenterX)}px`;
    }
    if (toolbarHomeTop !== null) {
      textSelBar.style.top = `${Math.round(toolbarHomeTop)}px`;
    }
    repositionOpenUnderTray();
  };

  // 3D Carousel Gallery Drawer — Magnetic Ease-and-Snap Physics Engine
  function getCarouselState(drawer) {
    let st = carouselStates.get(drawer);
    if (!st) {
      const anchorIdx = getCarouselAnchorIndex(drawer);
      st = {
        idx: anchorIdx,
        pos: anchorIdx,
        vel: 0,
        target: anchorIdx,
        mode: 'snap',
        openT: 0,
        openTarget: 0,
        rafId: null,
        lastFrameTs: 0,
        rearmRequired: false,
        rearmFromHandoff: false,
        snapDir: 0,
        snapX: null,
        snappedAt: 0,
        openClientX: null,
        openedAt: 0,
        lastHoverX: null,
        dwellTimer: null,
        repeatTimer: null,
        wheelAt: 0,
        pointerDown: false,
        downBtn: null
      };
      carouselStates.set(drawer, st);
    }
    return st;
  }

  function clearCarouselTimers(drawer) {
    const st = carouselStates.get(drawer);
    if (!st) return;
    if (st.dwellTimer) { clearTimeout(st.dwellTimer); st.dwellTimer = null; }
    if (st.repeatTimer) { clearTimeout(st.repeatTimer); st.repeatTimer = null; }
  }

  function getCarouselSlots(drawer) {
    return drawer ? Array.from(drawer.querySelectorAll('.sel-drawer-slot')) : [];
  }

  function getCarouselAnchorIndex(drawer) {
    const slots = getCarouselSlots(drawer);
    const idx = slots.findIndex(s => s.classList.contains('is-anchor'));
    return idx >= 0 ? idx : 0;
  }

  function renderCarouselFrame(drawer, st) {
    const slots = getCarouselSlots(drawer);
    const n = slots.length;
    if (!n) return;
    const openT = Math.max(0, Math.min(1, st.openT));
    drawer.dataset.carouselIdx = String(st.idx);
    for (let i = 0; i < n; i++) {
      const slot = slots[i];
      const d = i - st.pos;
      const a = Math.abs(d);
      const s = Math.sign(d);

      // Continuous cylindrical 3D arc: keep all cards strictly at z > 0 (in front of toolbar plane) so background buttons are 100% hit-testable
      const xOpen = Math.sin(Math.min(1.5, a) * 1.48) * 25.5 * s;
      const zOpen = 26 - Math.min(1.5, a) * 14;
      const rotOpen = -Math.max(-1.4, Math.min(1.4, d)) * 22;
      const scOpen = 1.06 - Math.min(1.6, a) * 0.24;
      const opOpen = a <= 1
        ? (1 - a * 0.22)
        : Math.max(0, 0.78 * (1 - (a - 1) * 1.15));

      const zClosed = 2 + (1 - Math.min(1, a)) * 4;
      const scClosed = a < 0.05 ? 1 : 0.55;
      const opClosed = Math.max(0, 1 - a * 3);

      const x = xOpen * openT;
      const z = zClosed * (1 - openT) + zOpen * openT;
      const rotY = rotOpen * openT;
      const sc = scClosed * (1 - openT) + scOpen * openT;
      const op = opClosed * (1 - openT) + opOpen * openT;

      slot.style.transform = `translate3d(${x.toFixed(2)}px, 0px, ${z.toFixed(2)}px) rotateY(${rotY.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      slot.style.opacity = op.toFixed(3);
      slot.style.zIndex = String(Math.max(1, Math.round(20 - a * 8)));
      slot.style.pointerEvents = openT > 0.2
        ? (op > 0.08 ? 'auto' : 'none')
        : (a < 0.35 ? 'auto' : 'none');
      slot.dataset.cFocus = a < 0.45 ? '1' : '0';
      slot.dataset.cOffset = String(Math.max(-2, Math.min(2, Math.round(d))));
    }
  }

  function ensureCarouselLoop(drawer) {
    if (!drawer || !drawer.classList.contains('sel-carousel-drawer')) return;
    const st = getCarouselState(drawer);
    if (st.rafId) return;
    st.lastFrameTs = performance.now();
    const tick = ts => {
      const dt = Math.min(0.032, Math.max(0.001, (ts - st.lastFrameTs) / 1000));
      st.lastFrameTs = ts;
      const n = getCarouselSlots(drawer).length;

      // Smooth exponential bloom/collapse synchronized with width expansion
      const openRate = st.openTarget > st.openT ? 10.5 : 13.5;
      st.openT += (st.openTarget - st.openT) * (1 - Math.exp(-openRate * dt));

      // Freeze card position while mouse button is held down so clicks never slide off target
      if (st.pointerDown) {
        st.vel = 0;
      } else {
        // Magnetic spring: gentle ease on live pull, energetic snap on hover commit
        const stiffness = st.mode === 'pull' ? 180 : (st.mode === 'fast-snap' ? 520 : 285);
        const damping = st.mode === 'pull' ? 25 : (st.mode === 'fast-snap' ? 34 : 27);
        const acc = (st.target - st.pos) * stiffness - st.vel * damping;
        st.vel += acc * dt;
        st.pos += st.vel * dt;
        if (n > 0) {
          st.pos = Math.max(-0.12, Math.min(n - 1 + 0.12, st.pos));
        }
      }

      renderCarouselFrame(drawer, st);

      const posDone = !st.pointerDown && Math.abs(st.target - st.pos) < 0.0015 && Math.abs(st.vel) < 0.004;
      const openDone = Math.abs(st.openTarget - st.openT) < 0.002;
      if (posDone && openDone) {
        st.pos = st.target;
        st.vel = 0;
        st.openT = st.openTarget;
        renderCarouselFrame(drawer, st);
        st.rafId = null;
        return;
      }
      st.rafId = requestAnimationFrame(tick);
    };
    st.rafId = requestAnimationFrame(tick);
  }

  function applyCarouselOffsets(drawer, focusIdx, { immediate = false, boost = false } = {}) {
    if (!drawer || !drawer.classList.contains('sel-carousel-drawer')) return;
    const slots = getCarouselSlots(drawer);
    const n = slots.length;
    if (!n) return;
    const focus = Math.max(0, Math.min(n - 1, focusIdx));
    const st = getCarouselState(drawer);
    const dir = Math.sign(focus - st.pos);
    st.idx = focus;
    st.target = focus;
    st.mode = 'snap';
    if (immediate) {
      st.pos = focus;
      st.vel = 0;
      st.openT = drawer.classList.contains('is-open') ? 1 : 0;
      st.openTarget = st.openT;
      renderCarouselFrame(drawer, st);
      return;
    }
    if (boost && dir !== 0) {
      st.vel += dir * 3.2;
    }
    ensureCarouselLoop(drawer);
  }

  function syncCarouselDrawer(drawer, { resetOpen = false } = {}) {
    if (!drawer || !drawer.classList.contains('sel-carousel-drawer')) return;
    const st = getCarouselState(drawer);
    const isOpen = drawer.classList.contains('is-open');
    st.openTarget = isOpen ? 1 : 0;
    if (!isOpen || resetOpen || typeof st.idx !== 'number') {
      const anchor = getCarouselAnchorIndex(drawer);
      if (!isOpen && st.openT < 0.02) {
        applyCarouselOffsets(drawer, anchor, { immediate: true });
      } else {
        applyCarouselOffsets(drawer, anchor, { immediate: false });
      }
      return;
    }
    ensureCarouselLoop(drawer);
  }

  syncAllCarouselDrawers = function(opts = {}) {
    $$('#text-selection-toolbar .sel-carousel-drawer').forEach(d => syncCarouselDrawer(d, opts));
  };

  function commitCarouselSnap(drawer, nextIdx, { boost = true, fast = false, clientX = null } = {}) {
    if (!drawer || !drawer.classList.contains('sel-carousel-drawer')) return;
    const slots = getCarouselSlots(drawer);
    const n = slots.length;
    if (n < 2) return;
    const st = getCarouselState(drawer);
    const next = Math.max(0, Math.min(n - 1, nextIdx));
    if (next === st.idx && (st.mode === 'snap' || st.mode === 'fast-snap') && Math.abs(st.target - next) < 0.01) return;
    const dir = Math.sign(next - st.pos) || Math.sign(next - st.idx);
    clearCarouselTimers(drawer);
    st.idx = next;
    st.target = next;
    st.mode = fast ? 'fast-snap' : 'snap';
    if (boost && dir !== 0) {
      st.vel += dir * (fast ? 5.6 : 3.4);
    }
    st.rearmRequired = true;
    st.rearmFromHandoff = false;
    st.snapDir = dir;
    st.snapX = typeof clientX === 'number' ? clientX : st.lastHoverX;
    st.snappedAt = performance.now();
    ensureCarouselLoop(drawer);

    // Live-sync underneath swatch tray when gliding through Colours carousel (navigation only; never toggles ON/OFF on glide)
    if (drawer.id === 'sel-color-drawer') {
      const focusedMode = slots[next]?.dataset?.drawerSlot;
      if (focusedMode && focusedMode !== activeSelColorMode) {
        activeSelColorMode = focusedMode;
        syncSelColorDrawerUI();
        openUnderTrayForDrawer('sel-color-submenu', drawer);
      }
      return;
    }

    // Alignment carousel (nav-select): gliding navigates only; clicking the focused alignment switches selection
    if (drawer.id === 'sel-align-drawer') {
      return;
    }

    // Navigator + live style tray preview for Lists: gliding switches the underneath style tray without converting text
    if (drawer.id === 'sel-list-drawer') {
      const focusedList = slots[next]?.dataset?.drawerSlot;
      if (focusedList === 'check' || focusedList === 'bullet' || focusedList === 'number') {
        const ctx = getActiveContentContext();
        if (ctx) syncListAppearanceSubmenus(ctx);
        openUnderTrayForDrawer(`${focusedList}-submenu`, drawer);
      }
    }
  }

  function setCarouselFocusToSlot(drawer, slot, opts = {}) {
    if (!drawer || !slot || !drawer.classList.contains('sel-carousel-drawer')) return;
    const slots = getCarouselSlots(drawer);
    const idx = slots.indexOf(slot);
    if (idx < 0) return;
    commitCarouselSnap(drawer, idx, { boost: true, fast: Boolean(opts.fast) });
  }

  function settleCarouselAfterClick(drawer, clientX = null) {
    if (!drawer || !drawer.classList.contains('sel-carousel-drawer') || !drawer.classList.contains('is-open')) return;
    clearCarouselTimers(drawer);
    const st = getCarouselState(drawer);
    const r = drawer.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const dir = typeof clientX === 'number' ? (clientX < cx ? -1 : (clientX > cx ? 1 : 0)) : 0;
    st.target = st.idx;
    st.mode = 'snap';
    st.vel = 0;
    st.rearmRequired = true;
    st.rearmFromHandoff = true;
    st.snapDir = dir;
    st.snapX = typeof clientX === 'number' ? clientX : st.lastHoverX;
    st.snappedAt = performance.now();
    ensureCarouselLoop(drawer);
  }

  function stepCarousel(drawer, dir, clientX = null) {
    if (!drawer || !drawer.classList.contains('sel-carousel-drawer') || !dir) return;
    const st = getCarouselState(drawer);
    const cur = typeof st.idx === 'number' ? st.idx : getCarouselAnchorIndex(drawer);
    commitCarouselSnap(drawer, cur + dir, { boost: true, clientX });
  }

  function collapseOpenDrawersAnchoredTo() {
    const openDrawers = $$('#text-selection-toolbar .sel-inline-drawer.is-open');
    if (!openDrawers.length) return;
    openDrawers.forEach(d => collapseInlineDrawer(d));
  }

  function openInlineDrawer(drawer) {
    if (!drawer) return;
    clearDrawerTimers(drawer);
    const openOthers = $$('#text-selection-toolbar .sel-inline-drawer.is-open').filter(other => other !== drawer);
    const wasClosed = !drawer.classList.contains('is-open');
    const isCarousel = drawer.classList.contains('sel-carousel-drawer');

    // Detect whether another carousel is closing on the left or right so handoff keeps the front card calm
    let leftShrink = 0;
    let rightShrink = 0;
    openOthers.forEach(other => {
      const extra = getDrawerExpandedExtraWidth(other);
      if (extra <= 0) return;
      if (other.compareDocumentPosition(drawer) & Node.DOCUMENT_POSITION_FOLLOWING) {
        leftShrink += extra;
      } else {
        rightShrink += extra;
      }
    });

    openOthers.forEach(other => collapseInlineDrawer(other));
    if (isCarousel && wasClosed) {
      const st = getCarouselState(drawer);
      clearCarouselTimers(drawer);
      const anchor = getCarouselAnchorIndex(drawer);
      st.idx = anchor;
      st.pos = anchor;
      st.vel = 0;
      st.target = anchor;
      st.mode = 'snap';
      st.openTarget = 1;
      const now = performance.now();
      st.openedAt = now;
      st.openClientX = st.lastHoverX;
      if (leftShrink > 0 || rightShrink > 0) {
        // After a carousel-to-carousel handoff inside the stationary centered capsule, keep the newly focused card calm until user moves intentionally
        st.rearmRequired = true;
        st.rearmFromHandoff = true;
        st.snapDir = leftShrink > 0 ? 1 : -1;
        st.snapX = st.lastHoverX;
        st.snappedAt = now;
      } else {
        st.rearmRequired = false;
        st.rearmFromHandoff = false;
        st.snapDir = 0;
        st.snapX = null;
      }
      ensureCarouselLoop(drawer);
    }
    drawer.classList.add('is-open');
    if (isCarousel) {
      const grp = drawer.closest('.sel-tb-group');
      if (grp) grp.classList.add('is-carousel-active');
    }
    syncUnderTrayForOpenDrawer(drawer);
    trackOpenTraysDuringTransition(460);
  }

  function keepInlineDrawerPinned(drawer) {
    if (!drawer) return;
    openInlineDrawer(drawer);
    repositionOpenUnderTray();
  }

  function collapseInlineDrawer(drawer) {
    if (!drawer) return;
    clearDrawerTimers(drawer);
    drawer.classList.remove('is-open');
    const grp = drawer.closest('.sel-tb-group');
    if (grp) grp.classList.remove('is-carousel-active');
    if (drawer.classList.contains('sel-carousel-drawer')) {
      clearCarouselTimers(drawer);
      const st = getCarouselState(drawer);
      st.rearmRequired = false;
      st.rearmFromHandoff = false;
      st.snapDir = 0;
      st.snapX = null;
      st.openTarget = 0;
      st.target = getCarouselAnchorIndex(drawer);
      st.idx = st.target;
      st.mode = 'snap';
      ensureCarouselLoop(drawer);
    }
    closeUnderTrays(null, drawer.id);
    if (drawer.id === 'sel-font-drawer') {
      const dd = $('#font-dropdown');
      if (dd && dd.classList.contains('open') && dd.dataset.ownerDrawer === 'sel-font-drawer' && typeof closeFontDropdown === 'function') {
        closeFontDropdown();
      }
    }
    trackOpenTraysDuringTransition(460);
  }

  function isFontDrawerLockedOpen(drawer) {
    if (!drawer || drawer.id !== 'sel-font-drawer') return false;
    const inlineInput = $('#sel-tb-font-input');
    if (inlineInput && document.activeElement === inlineInput) return true;
    const dd = $('#font-dropdown');
    if (dd && dd.classList.contains('open') && dd.dataset.ownerDrawer === 'sel-font-drawer') {
      if (document.activeElement && dd.contains(document.activeElement)) return true;
      if ($('#font-bookmark-popover')?.classList.contains('open')) return true;
    }
    return false;
  }

  function scheduleDrawerClose(drawer, delayMs = 240) {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT' && drawer.contains(document.activeElement)) return;
    if (isFontDrawerLockedOpen(drawer)) return;
    const prevClose = inlineDrawerCloseTimers.get(drawer);
    if (prevClose) clearTimeout(prevClose);
    const t = setTimeout(() => {
      inlineDrawerCloseTimers.delete(drawer);
      if (document.activeElement && document.activeElement.tagName === 'INPUT' && drawer.contains(document.activeElement)) return;
      if (isFontDrawerLockedOpen(drawer)) return;
      if (textSelBar.matches(':hover')) return;
      if (document.querySelector('.sel-under-tray.open:hover, #font-dropdown.open:hover, #font-bookmark-popover.open:hover')) return;
      collapseInlineDrawer(drawer);
    }, delayMs);
    inlineDrawerCloseTimers.set(drawer, t);
  }

  // Toolbar-level hover freeze: never collapse an open carousel mid-flight while user is still aiming at another button on the toolbar
  textSelBar.addEventListener('mouseenter', () => {
    $$('#text-selection-toolbar .sel-inline-drawer.is-open').forEach(d => {
      const ct = inlineDrawerCloseTimers.get(d);
      if (ct) { clearTimeout(ct); inlineDrawerCloseTimers.delete(d); }
    });
  });
  textSelBar.addEventListener('mouseleave', e => {
    const dest = e.relatedTarget;
    if (dest && dest.closest && dest.closest('.sel-under-tray, #font-dropdown, #font-bookmark-popover')) return;
    $$('#text-selection-toolbar .sel-inline-drawer.is-open').forEach(d => scheduleDrawerClose(d, 240));
  });

  $$('#text-selection-toolbar .sel-inline-drawer').forEach(drawer => {
    const isCarousel = drawer.classList.contains('sel-carousel-drawer');
    drawer.addEventListener('pointerdown', e => {
      clearDrawerTimers(drawer);
      if (isCarousel) {
        clearCarouselTimers(drawer);
        const st = getCarouselState(drawer);
        st.pointerDown = true;
        st.downBtn = e.target.closest('button') || null;
        st.vel = 0;
        const release = () => {
          st.pointerDown = false;
          ensureCarouselLoop(drawer);
        };
        window.addEventListener('pointerup', release, { once: true, capture: true });
        window.addEventListener('pointercancel', release, { once: true, capture: true });
      }
      if (e.pointerType === 'touch' && !drawer.classList.contains('is-open')) {
        drawer.dataset.touchOpenNext = '1';
      } else {
        drawer.dataset.touchOpenNext = '';
      }
    });
    drawer.addEventListener('mouseenter', e => {
      const ct = inlineDrawerCloseTimers.get(drawer);
      if (ct) { clearTimeout(ct); inlineDrawerCloseTimers.delete(drawer); }
      if (isCarousel) {
        const st = getCarouselState(drawer);
        st.lastHoverX = e.clientX;
      }
      if (drawer.classList.contains('is-open')) return;
      const otherOpen = $$('#text-selection-toolbar .sel-inline-drawer.is-open').some(d => d !== drawer);
      // Stationary Size stepper only needs to trigger handoff if another drawer/tray is open
      if (drawer.id === 'sel-size-drawer' && !otherOpen) return;
      const intentDelay = otherOpen ? 185 : 150;
      const prevOpen = inlineDrawerOpenTimers.get(drawer);
      if (prevOpen) clearTimeout(prevOpen);
      const t = setTimeout(() => {
        inlineDrawerOpenTimers.delete(drawer);
        if (textSelBar.classList.contains('open')) openInlineDrawer(drawer);
      }, intentDelay);
      inlineDrawerOpenTimers.set(drawer, t);
    });
    if (isCarousel) {
      const evaluateCarouselPointer = (clientX, hoveredEl = null) => {
        const st = getCarouselState(drawer);
        st.lastHoverX = clientX;
        if (!drawer.classList.contains('is-open') || st.pointerDown) return;
        const slots = getCarouselSlots(drawer);
        const n = slots.length;
        if (n < 2) return;

        const now = performance.now();
        // Brief grace right after opening if pointer has not intentionally moved
        if (now - st.openedAt < 170 && st.openClientX !== null && Math.abs(clientX - st.openClientX) < 5) {
          return;
        }

        const r = drawer.getBoundingClientRect();
        if (r.width < 46) return;
        const cx = r.left + r.width / 2;
        const hw = Math.max(1, r.width / 2);
        const u = Math.max(-1, Math.min(1, (clientX - cx) / hw));
        const au = Math.abs(u);
        const dir = u < 0 ? -1 : (u > 0 ? 1 : 0);

        const hoveredSlot = hoveredEl && hoveredEl.closest ? hoveredEl.closest('.sel-drawer-slot') : null;
        const hoveredIdx = hoveredSlot ? slots.indexOf(hoveredSlot) : -1;

        // Post-snap / post-handoff settle: keep newly focused card calmly in front until pointer returns near center or nudges further
        if (st.rearmRequired) {
          if (au < 0.34) {
            st.rearmRequired = false;
            st.rearmFromHandoff = false;
            clearCarouselTimers(drawer);
            st.target = st.idx;
            st.mode = 'snap';
            ensureCarouselLoop(drawer);
            return;
          }
          if (dir !== 0 && dir === -st.snapDir && au > 0.22) {
            st.rearmRequired = false;
            st.rearmFromHandoff = false;
          } else if (dir === st.snapDir && st.snapX !== null && (now - st.snappedAt) > 190) {
            const pushed = dir > 0 ? (clientX >= st.snapX + 6) : (clientX <= st.snapX - 6);
            if (pushed) {
              st.rearmRequired = false;
              st.rearmFromHandoff = false;
            }
          }
          if (st.rearmRequired) {
            // Optional gentle outer-rim hold to glide on to the next card in a multi-item strip (only after an active snap, not passive handoff)
            const canContinue = !st.rearmFromHandoff && ((dir < 0 && st.idx > 0) || (dir > 0 && st.idx < n - 1));
            if (au > 0.82 && canContinue && !st.repeatTimer) {
              st.repeatTimer = setTimeout(() => {
                st.repeatTimer = null;
                if (!drawer.classList.contains('is-open') || !drawer.matches(':hover')) return;
                // First pull gently forward so you feel it waking up, then snap smoothly
                st.rearmRequired = false;
                st.rearmFromHandoff = false;
                st.target = st.idx + dir * 0.42;
                st.mode = 'pull';
                ensureCarouselLoop(drawer);
                st.dwellTimer = setTimeout(() => {
                  st.dwellTimer = null;
                  if (!drawer.classList.contains('is-open') || !drawer.matches(':hover')) return;
                  commitCarouselSnap(drawer, st.idx + dir, { boost: true, clientX: st.lastHoverX });
                }, 130);
              }, 340);
            } else if ((au <= 0.82 || !canContinue) && st.repeatTimer) {
              clearTimeout(st.repeatTimer);
              st.repeatTimer = null;
            }
            return;
          }
        }

        // Soft center resting detent — front card stays solid and easy to click
        if (au <= 0.14 || (hoveredIdx === st.idx && au < 0.24)) {
          clearCarouselTimers(drawer);
          st.target = st.idx;
          st.mode = 'snap';
          ensureCarouselLoop(drawer);
          return;
        }

        const canGo = (dir < 0 && st.idx > 0) || (dir > 0 && st.idx < n - 1);
        if (!canGo) {
          // Subtle tactile rubber-band resistance at the start/end boundary
          clearCarouselTimers(drawer);
          const resist = Math.min(0.055, (au - 0.14) * 0.075);
          st.target = st.idx + dir * resist;
          st.mode = 'pull';
          ensureCarouselLoop(drawer);
          return;
        }

        // Outer-rim glide snap: sweeping intentionally to the outer edge smoothly advances the carousel,
        // while keeping the exposed face of a peeking background button calm and directly clickable.
        if (au >= 0.78) {
          commitCarouselSnap(drawer, st.idx + dir, { boost: true, clientX });
          return;
        }

        // Subtle inviting live pull as you move toward a peeking card (small enough that the button stays steady under your cursor to click)
        const t = Math.max(0, Math.min(1, (au - 0.22) / (0.78 - 0.22)));
        const pull = Math.pow(t, 1.35) * 0.22;
        st.target = st.idx + dir * pull;
        st.mode = 'pull';
        ensureCarouselLoop(drawer);

        // Resting on a peeking button without clicking gently glides it forward after a calm breath
        if (hoveredIdx === st.idx + dir && au >= 0.42) {
          if (!st.dwellTimer) {
            st.dwellTimer = setTimeout(() => {
              st.dwellTimer = null;
              if (!drawer.classList.contains('is-open') || !drawer.matches(':hover') || st.pointerDown) return;
              commitCarouselSnap(drawer, st.idx + dir, { boost: true, clientX: st.lastHoverX });
            }, 300);
          }
        } else if (st.dwellTimer) {
          clearTimeout(st.dwellTimer);
          st.dwellTimer = null;
        }
      };

      drawer.addEventListener('mousemove', e => {
        evaluateCarouselPointer(e.clientX, e.target);
      });

      drawer.addEventListener('wheel', e => {
        if (!drawer.classList.contains('is-open')) return;
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (Math.abs(delta) < 2) return;
        e.preventDefault();
        const st = getCarouselState(drawer);
        const now = performance.now();
        if (now - st.wheelAt < 165) return;
        st.wheelAt = now;
        clearCarouselTimers(drawer);
        stepCarousel(drawer, delta > 0 ? 1 : -1);
      }, { passive: false });
    }
    drawer.addEventListener('mouseleave', e => {
      const ot = inlineDrawerOpenTimers.get(drawer);
      if (ot) { clearTimeout(ot); inlineDrawerOpenTimers.delete(drawer); }
      if (isCarousel) {
        clearCarouselTimers(drawer);
        const st = getCarouselState(drawer);
        st.rearmRequired = false;
        st.rearmFromHandoff = false;
        st.snapDir = 0;
        st.snapX = null;
        if (drawer.classList.contains('is-open')) {
          st.target = st.idx;
          st.mode = 'snap';
          ensureCarouselLoop(drawer);
        }
      }
      const dest = e.relatedTarget;
      // Stay frozen while pointer travels elsewhere on #text-selection-toolbar so buttons never shift out from under cursor
      if (dest && textSelBar.contains(dest)) return;
      if (dest && dest.closest && dest.closest('.sel-under-tray, #font-dropdown, #font-bookmark-popover')) return;
      scheduleDrawerClose(drawer, 240);
    });
  });

  syncAllCarouselDrawers({ resetOpen: true });

  // Hover-bridge coordination on underneath trays so moving down from a carousel into its tray never collapses it
  UNDER_TRAY_IDS.forEach(id => {
    const panel = $(`#${id}`);
    if (!panel) return;
    panel.addEventListener('mouseenter', () => {
      const owner = panel.dataset.ownerDrawer ? $(`#${panel.dataset.ownerDrawer}`) : null;
      if (owner) {
        const ct = inlineDrawerCloseTimers.get(owner);
        if (ct) { clearTimeout(ct); inlineDrawerCloseTimers.delete(owner); }
      }
    });
    panel.addEventListener('mouseleave', e => {
      const dest = e.relatedTarget;
      if (dest && textSelBar.contains(dest)) return;
      const owner = panel.dataset.ownerDrawer ? $(`#${panel.dataset.ownerDrawer}`) : null;
      if (owner) {
        scheduleDrawerClose(owner, 240);
      } else {
        panel.classList.remove('open');
      }
    });
  });

  // Hover-bridge coordination for #font-dropdown when owned by #sel-font-drawer
  const fontDdBridgeEl = $('#font-dropdown');
  if (fontDdBridgeEl) {
    fontDdBridgeEl.addEventListener('mouseenter', () => {
      const owner = fontDdBridgeEl.dataset.ownerDrawer ? $(`#${fontDdBridgeEl.dataset.ownerDrawer}`) : null;
      if (owner) {
        const ct = inlineDrawerCloseTimers.get(owner);
        if (ct) { clearTimeout(ct); inlineDrawerCloseTimers.delete(owner); }
      }
    });
    fontDdBridgeEl.addEventListener('mouseleave', e => {
      const dest = e.relatedTarget;
      if (dest && (textSelBar.contains(dest) || (dest.closest && dest.closest('#font-bookmark-popover')))) return;
      const owner = fontDdBridgeEl.dataset.ownerDrawer ? $(`#${fontDdBridgeEl.dataset.ownerDrawer}`) : null;
      if (owner) scheduleDrawerClose(owner, 240);
    });
    const fontDdSearchEl = $('#font-dd-search');
    if (fontDdSearchEl) {
      fontDdSearchEl.addEventListener('blur', () => {
        const owner = fontDdBridgeEl.dataset.ownerDrawer ? $(`#${fontDdBridgeEl.dataset.ownerDrawer}`) : null;
        if (!owner) return;
        setTimeout(() => {
          if (!textSelBar.matches(':hover') && !fontDdBridgeEl.matches(':hover') && !isFontDrawerLockedOpen(owner)) {
            scheduleDrawerClose(owner, 180);
          }
        }, 40);
      });
    }
  }

  document.addEventListener('pointerdown', e => {
    if (e.target.closest('#text-selection-toolbar, .sel-under-tray, #font-dropdown, #font-bookmark-popover')) return;
    const openDrawers = $$('#text-selection-toolbar .sel-inline-drawer.is-open');
    openDrawers.forEach(d => collapseInlineDrawer(d));
    const dd = $('#font-dropdown');
    if (dd && dd.classList.contains('open') && dd.dataset.ownerDrawer === 'sel-font-drawer' && typeof closeFontDropdown === 'function') {
      closeFontDropdown();
    }
    closeUnderTrays();
  }, true);

  // ---- Inline Searchable Font Combobox (#sel-tb-font-input) ----
  const selFontInput = $('#sel-tb-font-input');
  if (selFontInput) {
    let fontInlineSearching = false;
    selFontInput.addEventListener('focus', () => {
      fontInlineSearching = false;
      const drawer = $('#sel-font-drawer');
      if (drawer) openInlineDrawer(drawer);
      // Select current font name immediately so user can type to search right away
      requestAnimationFrame(() => {
        if (document.activeElement === selFontInput) selFontInput.select();
      });
    });
    selFontInput.addEventListener('input', () => {
      fontInlineSearching = true;
      selFontInput.style.fontFamily = 'var(--font-ui)';
      const drawer = $('#sel-font-drawer');
      const dd = $('#font-dropdown');
      if (drawer && (!dd || !dd.classList.contains('open') || dd.dataset.ownerDrawer !== 'sel-font-drawer') && typeof openFontDropdown === 'function') {
        openFontDropdown(selectedStructTarget ? 'struct' : 'selection', drawer, { keepOpenOnSame: true, ownerDrawerId: 'sel-font-drawer' });
      }
      const ddSearch = $('#font-dd-search');
      if (ddSearch) ddSearch.value = selFontInput.value;
      if (typeof renderFontDropdown === 'function') renderFontDropdown({ preserveScroll: false });
      if (dd && drawer && typeof positionPopupAnchored === 'function') positionPopupAnchored(dd, drawer, 'below');
    });
    selFontInput.addEventListener('keydown', e => {
      e.stopPropagation();
      const dd = $('#font-dropdown');
      if (e.key === 'Enter') {
        e.preventDefault();
        const firstRow = dd ? dd.querySelector('[data-dd-font]') : null;
        if (firstRow && typeof applyFontToTarget === 'function') {
          applyFontToTarget(firstRow.dataset.ddFont);
          const ddSearch = $('#font-dd-search');
          if (ddSearch) ddSearch.value = '';
          fontInlineSearching = false;
          if (lastSelFontEntry) updateSelectionFontTriggerLabel(lastSelFontEntry, { force: true });
          selFontInput.blur();
          const drawer = $('#sel-font-drawer');
          if (drawer) collapseInlineDrawer(drawer, { recenterIfIdle: !textSelBar.matches(':hover') });
          else if (typeof closeFontDropdown === 'function') closeFontDropdown();
          restoreSavedSelection();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        const ddSearch = $('#font-dd-search');
        if (ddSearch) ddSearch.value = '';
        fontInlineSearching = false;
        if (lastSelFontEntry) updateSelectionFontTriggerLabel(lastSelFontEntry, { force: true });
        selFontInput.blur();
        const drawer = $('#sel-font-drawer');
        if (drawer) collapseInlineDrawer(drawer, { recenterIfIdle: !textSelBar.matches(':hover') });
        else if (typeof closeFontDropdown === 'function') closeFontDropdown();
        restoreSavedSelection();
      }
    });
    selFontInput.addEventListener('blur', () => {
      setTimeout(() => {
        const ddSearch = $('#font-dd-search');
        const focusedDdSearch = Boolean(ddSearch && document.activeElement === ddSearch);
        if (fontInlineSearching && ddSearch && !focusedDdSearch) {
          ddSearch.value = '';
          if (typeof renderFontDropdown === 'function') renderFontDropdown({ preserveScroll: false });
        }
        fontInlineSearching = false;
        if (lastSelFontEntry && document.activeElement !== selFontInput) {
          updateSelectionFontTriggerLabel(lastSelFontEntry, { force: true });
        }
        const drawer = $('#sel-font-drawer');
        if (drawer && !textSelBar.matches(':hover') && !$('#font-dropdown.open:hover') && !isFontDrawerLockedOpen(drawer)) {
          scheduleDrawerClose(drawer, 180);
        }
      }, 60);
    });
  }

  // ---- Stationary Compact Size Stepper (#sel-size-drawer & #sel-tb-size) ----
  const selSizeDrawer = $('#sel-size-drawer');
  if (selSizeDrawer) {
    let sizeWheelAt = 0;
    selSizeDrawer.addEventListener('wheel', e => {
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? -e.deltaY : e.deltaX;
      if (Math.abs(delta) < 2) return;
      e.preventDefault();
      const now = performance.now();
      if (now - sizeWheelAt < 75) return;
      sizeWheelAt = now;
      const dir = delta > 0 ? 1 : -1;
      const cur = getSelectionFontSize(getEditableCaretOrSelectionHost());
      const step = cur >= 24 ? 2 * dir : dir;
      applySelectionFontSize(cur + step);
    }, { passive: false });
  }

  const selSizeEl = $('#sel-tb-size');
  if (selSizeEl) {
    let selSizeCommitted = false;
    const commitSelSize = (refocusText = false) => {
      const raw = parseInt(String(selSizeEl.value || '').trim(), 10);
      if (Number.isFinite(raw) && raw > 0) {
        const clamped = Math.max(8, Math.min(72, raw));
        selSizeEl.value = String(clamped);
        applySelectionFontSize(clamped);
      } else {
        selSizeEl.value = String(getSelectionFontSize(null));
        if (refocusText) restoreSavedSelection();
      }
    };
    selSizeEl.addEventListener('focus', () => {
      selSizeCommitted = false;
      const sizeDrawer = selSizeEl.closest('.sel-inline-drawer');
      if (sizeDrawer) openInlineDrawer(sizeDrawer);
      selSizeEl.select();
    });
    selSizeEl.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        selSizeCommitted = true;
        commitSelSize(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        selSizeCommitted = true;
        selSizeEl.value = String(getSelectionFontSize(null));
        restoreSavedSelection();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const base = parseInt(selSizeEl.value, 10) || getSelectionFontSize(null);
        const next = Math.max(8, Math.min(72, base + (e.key === 'ArrowUp' ? 1 : -1)));
        selSizeEl.value = String(next);
        applySelectionFontSize(next);
        selSizeEl.focus({ preventScroll: true });
        selSizeEl.select();
      }
    });
    selSizeEl.addEventListener('blur', () => {
      const sizeDrawer = selSizeEl.closest('.sel-inline-drawer');
      if (sizeDrawer && !textSelBar.matches(':hover')) {
        scheduleDrawerClose(sizeDrawer, 160);
      }
      if (selSizeCommitted) { selSizeCommitted = false; return; }
      const raw = parseInt(String(selSizeEl.value || '').trim(), 10);
      const cur = getSelectionFontSize(null);
      if (Number.isFinite(raw) && raw > 0 && Math.max(8, Math.min(72, raw)) !== cur) {
        commitSelSize(false);
      } else {
        selSizeEl.value = String(cur);
      }
    });
  }
}


// ---------- 2. Independent Libraries Drawer (Elements, Card Templates, Icons, Draggable Effects) & Draggable Main Connector ----------
const elementsDrawer = $('#elements-drawer');
const btnElementsTrigger = $('#btn-elements-trigger');
const btnCardTemplatesTrigger = $('#btn-card-templates-trigger');
const btnEffectsLibTrigger = $('#btn-effects-library-trigger');
const btnConnectorsLibTrigger = $('#btn-connectors-library-trigger');
let libDragState = null;
let suppressConnectorBtnClick = false;

function setElementsDrawerTab(tab) {
  if (!elementsDrawer) return;
  const activeTab = ['elements', 'cards', 'mine', 'icons', 'effects'].includes(tab) ? tab : 'elements';
  $$('#elements-drawer [data-el-tab]').forEach(b => b.classList.toggle('active', b.dataset.elTab === activeTab));
  $$('#elements-drawer .el-pane').forEach(p => p.classList.toggle('active', p.id === `el-pane-${activeTab}`));
  const titleEl = $('#el-drawer-title');
  const hintEl = $('#el-drawer-hint');
  const meta = {
    elements: ['Elements', 'Drag onto any card to place blocks or widgets'],
    cards: ['Card templates', 'Drag onto a card or click to apply style'],
    mine: ['My library', 'Organize, edit, or drag your saved templates'],
    icons: ['Icons', 'Drag onto any card to add an emblem'],
    effects: ['Effects library', 'Drag an effect onto any card to apply']
  };
  if (titleEl) titleEl.textContent = meta[activeTab][0];
  if (hintEl) hintEl.textContent = meta[activeTab][1];
}

function syncElementsDrawerTriggers() {
  const isOpen = Boolean(elementsDrawer?.classList.contains('open'));
  const curTab = elementsDrawer?.querySelector('[data-el-tab].active')?.dataset?.elTab || 'elements';
  if (btnElementsTrigger) btnElementsTrigger.setAttribute('aria-expanded', isOpen && (curTab === 'elements' || curTab === 'icons') ? 'true' : 'false');
  if (btnCardTemplatesTrigger) btnCardTemplatesTrigger.setAttribute('aria-expanded', isOpen && curTab === 'cards' ? 'true' : 'false');
  if (btnEffectsLibTrigger) btnEffectsLibTrigger.setAttribute('aria-expanded', isOpen && curTab === 'effects' ? 'true' : 'false');
}

function toggleElementsDrawer(forceState = null) {
  if (!elementsDrawer) return;
  const next = forceState === null ? !elementsDrawer.classList.contains('open') : Boolean(forceState);
  if (next) renderElementsDrawer();
  elementsDrawer.classList.toggle('open', next);
  syncElementsDrawerTriggers();
}

function openElementsDrawerTab(tab) {
  if (!elementsDrawer) return;
  const wasOpen = elementsDrawer.classList.contains('open');
  const curTab = elementsDrawer.querySelector('[data-el-tab].active')?.dataset?.elTab;
  if (wasOpen && curTab === tab) {
    toggleElementsDrawer(false);
    return;
  }
  renderElementsDrawer();
  setElementsDrawerTab(tab);
  elementsDrawer.classList.add('open');
  syncElementsDrawerTriggers();
}

if (btnElementsTrigger) {
  btnElementsTrigger.addEventListener('click', e => {
    e.stopPropagation();
    closeOverlays();
    openElementsDrawerTab('elements');
  });
}
if (btnCardTemplatesTrigger) {
  btnCardTemplatesTrigger.addEventListener('click', e => {
    e.stopPropagation();
    closeOverlays();
    openElementsDrawerTab('cards');
  });
}
if (btnEffectsLibTrigger) {
  btnEffectsLibTrigger.addEventListener('click', e => {
    e.stopPropagation();
    closeOverlays();
    openElementsDrawerTab('effects');
  });
}
if (btnConnectorsLibTrigger) {
  renderMainConnectorBtnIcon();
  btnConnectorsLibTrigger.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    libDragState = {
      spec: {
        kind: 'connector',
        connector: normalizeConnectorSpec(activeConnectorDraft),
        label: 'Connector'
      },
      fromMainConnectorBtn: true,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      ghost: null,
      hoverCardEl: null,
      hoverEdgeNodeId: null,
      dropIndex: -1
    };
  });
  btnConnectorsLibTrigger.addEventListener('click', e => {
    e.stopPropagation();
    if (suppressConnectorBtnClick) {
      suppressConnectorBtnClick = false;
      return;
    }
    const lineMenu = $('#line-menu');
    const wasMine = btnConnectorsLibTrigger.getAttribute('aria-expanded') === 'true' && Boolean(lineMenu?.classList.contains('open'));
    closeOverlays();
    if (!wasMine) {
      panelTargetMode = 'connector';
      syncToolbar();
      openDropdownAnchored('line-menu', btnConnectorsLibTrigger);
      renderMainConnectorBtnIcon();
    }
  });
}
const btnCloseElements = $('#btn-close-elements');
if (btnCloseElements) {
  btnCloseElements.addEventListener('click', () => toggleElementsDrawer(false));
}

if (elementsDrawer) {
  elementsDrawer.addEventListener('click', e => {
    e.stopPropagation();
    const tabBtn = e.target.closest('[data-el-tab]');
    if (tabBtn) {
      setElementsDrawerTab(tabBtn.dataset.elTab);
      syncElementsDrawerTriggers();
    }
  });

  elementsDrawer.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (e.target.closest('[data-mylib-no-drag], [data-mylib-act], select, input')) return;
    const tile = e.target.closest('[data-lib-item]');
    if (!tile) return;
    e.preventDefault();
    let spec = null;
    try { spec = JSON.parse(tile.dataset.libItem); } catch (_) { return; }
    libDragState = {
      spec,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      ghost: null,
      hoverCardEl: null,
      hoverEdgeNodeId: null,
      dropIndex: -1
    };
  });
}

function hitTestEdgeAtClient(clientX, clientY) {
  const paths = $$('#edges path[data-edge-node]');
  let bestId = null;
  let bestDist = 18;
  for (const p of paths) {
    const rect = p.getBoundingClientRect();
    if (clientX < rect.left - 18 || clientX > rect.right + 18 || clientY < rect.top - 18 || clientY > rect.bottom + 18) continue;
    const ctm = p.getScreenCTM();
    if (!ctm) continue;
    let totalLen = 0;
    try { totalLen = p.getTotalLength(); } catch (_) { continue; }
    if (!totalLen) continue;
    const steps = Math.max(12, Math.min(48, Math.ceil(totalLen / 10)));
    for (let i = 0; i <= steps; i++) {
      const pt = p.getPointAtLength((i / steps) * totalLen);
      const sx = pt.x * ctm.a + pt.y * ctm.c + ctm.e;
      const sy = pt.x * ctm.b + pt.y * ctm.d + ctm.f;
      const d = Math.hypot(sx - clientX, sy - clientY);
      if (d < bestDist) {
        bestDist = d;
        bestId = p.dataset.edgeNode;
      }
    }
  }
  return bestId;
}

function clearConnectorDropVisuals() {
  $$('#nodes .node.is-conn-drop-target').forEach(el => el.classList.remove('is-conn-drop-target'));
  const overlay = $('#conn-drop-overlay');
  if (overlay) overlay.remove();
}

function currentLineMenuState() {
  if (panelTargetMode === 'connector') return normalizeConnectorSpec(activeConnectorDraft);
  if (panelTargetMode === 'map' || editScope === 'map') return normalizeConnectorSpec(settings);
  const sel = node(selectedId) || rootNode();
  return normalizeConnectorSpec(effectiveStyle(sel));
}

function buildConnectorPieceDragSpec(targetEl) {
  if (!targetEl) return null;
  const cur = currentLineMenuState();

  const curveOpt = targetEl.closest('#curve-submenu [data-curve]');
  if (curveOpt) {
    const svg = curveOpt.querySelector('svg');
    return {
      kind: 'connector',
      isPiece: true,
      pieceLabel: 'line shape',
      connector: { curve: curveOpt.dataset.curve },
      ghostIconHTML: svg ? svg.outerHTML.replace('<svg ', '<svg class="conn-piece-ico" ') : '',
      label: curveOpt.dataset.tip || 'Line shape'
    };
  }
  const patOpt = targetEl.closest('#pattern-submenu [data-pattern]');
  if (patOpt) {
    const svg = patOpt.querySelector('svg');
    return {
      kind: 'connector',
      isPiece: true,
      pieceLabel: 'line type',
      connector: { pattern: patOpt.dataset.pattern },
      ghostIconHTML: svg ? svg.outerHTML.replace('<svg ', '<svg class="conn-piece-ico" ') : '',
      label: patOpt.dataset.tip || 'Line type'
    };
  }
  const arrOpt = targetEl.closest('#arrow-submenu [data-arrow]');
  if (arrOpt) {
    const svg = arrOpt.querySelector('svg');
    return {
      kind: 'connector',
      isPiece: true,
      pieceLabel: 'line ending',
      connector: { arrow: arrOpt.dataset.arrow },
      ghostIconHTML: svg ? svg.outerHTML.replace('<svg ', '<svg class="conn-piece-ico" ') : '',
      label: arrOpt.dataset.tip || 'Line ending'
    };
  }
  const colOpt = targetEl.closest('#line-color-submenu [data-line-color]');
  if (colOpt) {
    const col = colOpt.dataset.lineColor || '';
    return {
      kind: 'connector',
      isPiece: true,
      pieceLabel: 'line color',
      connector: { lineColor: col },
      ghostIconHTML: col
        ? `<span class="conn-ghost-swatch" style="background:${escapeHTML(col)};"></span>`
        : '<span class="conn-ghost-swatch swatch-auto"></span>',
      label: colOpt.title || 'Line color'
    };
  }

  const curveTrig = targetEl.closest('#btn-curve-trigger');
  if (curveTrig) {
    const svg = curveTrig.querySelector('svg');
    return {
      kind: 'connector',
      isPiece: true,
      pieceLabel: 'line shape',
      connector: { curve: cur.curve },
      ghostIconHTML: svg ? svg.outerHTML.replace('<svg ', '<svg class="conn-piece-ico" ') : '',
      label: 'Line shape'
    };
  }
  const patTrig = targetEl.closest('#btn-pattern-trigger');
  if (patTrig) {
    const svg = patTrig.querySelector('svg');
    return {
      kind: 'connector',
      isPiece: true,
      pieceLabel: 'line type',
      connector: { pattern: cur.pattern },
      ghostIconHTML: svg ? svg.outerHTML.replace('<svg ', '<svg class="conn-piece-ico" ') : '',
      label: 'Line type'
    };
  }
  const arrTrig = targetEl.closest('#btn-arrow-trigger');
  if (arrTrig) {
    const svg = arrTrig.querySelector('svg');
    return {
      kind: 'connector',
      isPiece: true,
      pieceLabel: 'line ending',
      connector: { arrow: cur.arrow },
      ghostIconHTML: svg ? svg.outerHTML.replace('<svg ', '<svg class="conn-piece-ico" ') : '',
      label: 'Line ending'
    };
  }
  const widthEl = targetEl.closest('#readout-width');
  if (widthEl) {
    return {
      kind: 'connector',
      isPiece: true,
      pieceLabel: 'line thickness',
      connector: { width: cur.width },
      ghostIconHTML: `<span class="conn-ghost-width">${cur.width}px</span>`,
      label: `${cur.width}px thickness`
    };
  }
  const colTrig = targetEl.closest('#btn-line-color-trigger');
  if (colTrig) {
    const col = cur.lineColor || '';
    return {
      kind: 'connector',
      isPiece: true,
      pieceLabel: 'line color',
      connector: { lineColor: col },
      ghostIconHTML: col
        ? `<span class="conn-ghost-swatch" style="background:${escapeHTML(col)};"></span>`
        : '<span class="conn-ghost-swatch swatch-auto"></span>',
      label: 'Line color'
    };
  }
  return null;
}

['#line-menu', '#curve-submenu', '#pattern-submenu', '#arrow-submenu', '#line-color-submenu'].forEach(sel => {
  const panel = $(sel);
  if (!panel) return;
  panel.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (e.target.closest('input, #btn-width-down, #btn-width-up, [data-cycle-scope]')) return;
    const spec = buildConnectorPieceDragSpec(e.target);
    if (!spec) return;
    libDragState = {
      spec,
      fromConnectorControl: true,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      ghost: null,
      hoverCardEl: null,
      hoverEdgeNodeId: null,
      dropIndex: -1
    };
  });
});

document.addEventListener('click', e => {
  if (suppressConnectorBtnClick) {
    suppressConnectorBtnClick = false;
    e.stopPropagation();
    e.preventDefault();
  }
}, true);

function renderConnectorDropOverlay(targetNodeIds, rawPatch) {
  const svg = $('#edges');
  if (!svg) return;
  let overlay = $('#conn-drop-overlay');
  if (!targetNodeIds || !targetNodeIds.length) {
    if (overlay) overlay.remove();
    return;
  }
  const patch = normalizeConnectorPatch(rawPatch);
  const darkCanvas = isDarkCanvasTheme();
  const ns = 'http://www.w3.org/2000/svg';
  if (!overlay) {
    overlay = document.createElementNS(ns, 'g');
    overlay.id = 'conn-drop-overlay';
    svg.appendChild(overlay);
  }
  let html = '';
  for (const nid of targetNodeIds) {
    const n = node(nid);
    if (!n || !n.parent) continue;
    const pPos = positions[n.parent];
    const cPos = positions[n.id];
    if (!pPos || !cPos) continue;
    const base = effectiveStyle(n);
    const conn = normalizeConnectorSpec({ ...base, ...patch });
    const geom = edgeGeometry(pPos, cPos, conn.curve, settings.layout);
    const defaultCol = darkCanvas
      ? (settings.canvasTheme === 'midnight' ? '#d4af37' : '#cbd5e1')
      : BRANCH_COLORS[cPos.branch >= 0 ? cPos.branch : 0];
    const stroke = conn.lineColor || defaultCol;
    const dash = conn.pattern === 'dashed' ? 'stroke-dasharray="7 5"' : (conn.pattern === 'dotted' ? 'stroke-dasharray="2 4"' : '');
    html += `<path d="${geom.d}" fill="none" stroke="#2563eb" stroke-width="${conn.width + 7}" stroke-linecap="round" stroke-opacity="0.22" />`;
    html += `<path d="${geom.d}" fill="none" stroke="${stroke}" stroke-width="${conn.width}" stroke-linecap="round" stroke-opacity="0.98" ${dash} />`;
    html += edgeTerminalMarkup(conn.arrow, geom.tipX, geom.tipY, geom.angle, stroke, conn.width, '0.98');
  }
  overlay.innerHTML = html;
}

function applyConnectorToSingleEdge(childNodeId, rawPatch, pieceLabel = '') {
  const target = node(childNodeId);
  if (!target || !target.parent) return;
  const patch = normalizeConnectorPatch(rawPatch);
  if (!Object.keys(patch).length) return;
  pushHistory();
  target.style = { ...(target.style || {}), ...patch };
  persist();
  render();
  syncUI();
  toast(pieceLabel ? `Applied ${pieceLabel} to line` : 'Applied connector to line');
}

function applyConnectorToMultipleEdges(childNodeIds, rawPatch, pieceLabel = '') {
  const targets = childNodeIds.map(id => node(id)).filter(n => n && n.parent);
  const patch = normalizeConnectorPatch(rawPatch);
  if (!targets.length || !Object.keys(patch).length) return;
  pushHistory();
  for (const t of targets) {
    t.style = { ...(t.style || {}), ...patch };
  }
  persist();
  render();
  syncUI();
  const what = pieceLabel || 'connector';
  toast(targets.length === 1 ? `Applied ${what} to line` : `Applied ${what} to ${targets.length} lines`);
}

function applyConnectorToCardChildren(parentIdsOrId, rawPatch, pieceLabel = '') {
  const ids = Array.isArray(parentIdsOrId) ? parentIdsOrId : [parentIdsOrId];
  const parents = ids.map(id => node(id)).filter(Boolean);
  const patch = normalizeConnectorPatch(rawPatch);
  if (!parents.length || !Object.keys(patch).length) return;
  pushHistory();
  let updatedCount = 0;
  for (const parent of parents) {
    parent.childConnector = { ...(parent.childConnector || {}), ...patch };
    const kids = children(parent.id);
    for (const kid of kids) {
      kid.style = { ...(kid.style || {}), ...patch };
      updatedCount++;
    }
  }
  persist();
  render();
  syncUI();
  const what = pieceLabel || 'connector';
  if (updatedCount > 0) {
    toast(`Applied ${what} to ${updatedCount} child ${updatedCount === 1 ? 'line' : 'lines'}`);
  } else {
    toast(`Saved ${what} for future children`);
  }
}

function hitTestCardAtClient(clientX, clientY) {
  const els = $$('#nodes .node');
  for (let i = els.length - 1; i >= 0; i--) {
    const el = els[i];
    const r = el.getBoundingClientRect();
    if (clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 8 && clientY <= r.bottom + 8) {
      return el;
    }
  }
  return null;
}

// Anchor to a visible sibling, since invisible fields and nested children also occupy model slots.
function libraryDropAnchor(card, y, spec, state, x) {
  if (!card || !['progress','table','content','custom-block','row'].includes(spec.kind)) return -1;
  const body = card.querySelector('.node-body');
  // Use direct column children, including the whitespace below a shorter stack.
  // Reserve a narrow band at each outside edge for full-width placement.
  if (Number.isFinite(x) && spec.kind!=='row') {
    for (const row of Array.from(body.children).filter(el=>el.dataset.cardRow)) {
      const r=row.getBoundingClientRect();
      const band=Math.min(12,r.height*.2);
      if (y<=r.top+band || y>=r.bottom-band) continue;
      const cols=Array.from(row.children).filter(el=>el.dataset.rowCol!=null);
      const distance=col=>{
        const rect=col.getBoundingClientRect();
        return Math.max(0,rect.left-x,x-rect.right);
      };
      const col=cols.sort((a,b)=>distance(a)-distance(b))[0];
      if (!col || (state.container && col.contains(state.container) &&
          y>state.container.getBoundingClientRect().top+5 && y<state.container.getBoundingClientRect().bottom-5)) break;
      const items=Array.from(col.children).filter(el=>el.dataset.innerBlock);
      const next=items.find(el=>{
        const b=el.getBoundingClientRect();
        return y<b.top+b.height/2;
      });
      const anchor=next || items.at(-1);
      if (anchor) return {columnAnchor:anchor.dataset.innerBlock,mode:next?'above':'below'};
    }
  }
  const container = state.container;
  if (container && spec.kind !== 'row') {
    const rect = container.getBoundingClientRect();
    if (y > rect.top + 5 && y < rect.bottom - 5) {
      return {containerId: container.dataset.containerId};
    }
  }
  const skip = spec.kind === 'progress' ? 'widget' : spec.kind === 'content' ? 'note' : null;
  const siblings = Array.from(body.children).filter(el =>
    (el.dataset.innerBlock || el.dataset.cardRow) && el.dataset.innerBlock !== skip);
  if (Number.isFinite(x) && spec.kind !== 'row') {
    for (const el of siblings) {
      if (!el.dataset.innerBlock || (el.dataset.innerBlock==='head' && el.querySelector('.is-banner-head'))) continue;
      const rect = el.getBoundingClientRect();
      if (y < rect.top || y > rect.bottom || rect.width < 110 || x < rect.left || x > rect.right) continue;
      const ratio = (x-rect.left)/rect.width;
      if (ratio < .2 || ratio > .8) return {beside:el.dataset.innerBlock, side:ratio<.5?'left':'right'};
    }
  }
  const next = siblings.find(el => {
    const rect = el.getBoundingClientRect();
    return y < rect.top + rect.height / 2;
  });
  return next ? next.dataset.innerBlock || next.dataset.cardRow : -1;
}

// Both the live preview and the eventual drop use the same model operations.
// The original stays in place for hit testing, independent of animated positions.
function canEnterShell(st,shell) {
  if (shell.matches('.card-container-block')) return shell.dataset.ctrLocked !== '1';
  if (!st?.blockEl) return false;
  const dragNode=node(st.nodeId);
  const dragBlk=dragNode?.blocks?.find(b=>b.id===st.blockKey);
  if (shell.matches('.card-bullet-list')) {
    const kind=shell.dataset.listKind || 'bullet';
    return Boolean(dragBlk?.paragraph && dragBlk.lineType===kind);
  }
  if (shell.matches('.card-textbox-block[data-textbox-id]')) {
    return Boolean(dragBlk?.paragraph);
  }
  return false;
}
function nestedPlacement(st,card,x,y,refresh) {
  const state=st.depth ||= {};
  const hit=document.elementFromPoint(x,y);
  if(!card || !hit || !card.contains(hit)) {resetDepth(state);return null;}
  const path=shellsAt(hit,true).filter(shell=>canEnterShell(st,shell));
  // Within the current parent we can reorder immediately. Only entering a
  // different subgroup needs a pause. Never descend into the lifted subtree.
  while(path.length>1 && path[1].contains(st.blockEl||null)) path.shift();
  if(!path.length || st.blockEl?.contains(path[0])) {resetDepth(state);return null;}
  const shell=followDepth(state,path,x,y,refresh);
  if(shell.dataset.listId) {
    const rows=Array.from(shell.children).filter(el=>el!==st.blockEl && el.dataset.innerBlock);
    const next=rows.find(el=>{
      const b=el.getBoundingClientRect();
      return y<b.top+b.height/2;
    });
    const anchor=next||rows.at(-1);
    return anchor ? {key:anchor.dataset.innerBlock,mode:next?'above':'below'} : null;
  }
  if(shell.dataset.textboxId) {
    const id=shell.dataset.textboxId;
    const body=shell.querySelector(':scope > .card-textbox-body');
    const rows=Array.from(body?.children||[]).filter(el=>el!==st.blockEl && el.dataset.innerBlock);
    if(!rows.length) return {key:id,mode:'into-container'};
    const next=rows.find(el=>{
      const b=el.getBoundingClientRect();
      return y<b.top+b.height/2;
    });
    const anchor=next||rows.at(-1);
    return anchor ? {key:anchor.dataset.innerBlock,mode:next?'above':'below'} : {key:id,mode:'into-container'};
  }
  const id=shell.dataset.containerId;
  const rect=shell.getBoundingClientRect();
  const body=shell.querySelector(':scope > .card-container-body');
  const horizontal=body?.classList.contains('flow-horizontal');
  if(y<rect.top+5 || y>rect.bottom-5) return {key:id,mode:y<rect.top+5?'above':'below'};
  if(!body || y<body.getBoundingClientRect().top) return {key:id,mode:'into-container'};
  if(horizontal) {
    const children=Array.from(body.children).filter(el=>el.dataset.innerBlock && el!==st.blockEl);
    if(!children.length) return {key:id,mode:'into-container'};
    const next=children.find(el=>{
      const b=el.getBoundingClientRect();
      return x<b.left+b.width/2;
    });
    return {key:(next||children.at(-1)).dataset.innerBlock,mode:next?'above':'below'};
  }
  // Vertical container boxes support full multi-column rows & live drag preview identical to cards
  const bodyRect=body.getBoundingClientRect();
  const rowEdge=rowEdgeTarget(body,bodyRect,x,y,st);
  if(rowEdge) return {key:rowEdge.key,mode:rowEdge.mode};

  const directBlocks=[];
  for (const ch of Array.from(body.children)) {
    if (ch.dataset.innerBlock) {
      if (ch!==st.blockEl && !st.blockEl?.contains(ch)) directBlocks.push(ch);
    } else if (ch.dataset.cardRow) {
      for (const col of Array.from(ch.children)) {
        if (col.dataset.rowCol==null) continue;
        for (const item of Array.from(col.children)) {
          if (item.dataset.innerBlock && item!==st.blockEl && !st.blockEl?.contains(item)) directBlocks.push(item);
        }
      }
    }
  }
  if(!directBlocks.length) return {key:id,mode:'into-container'};

  if (st.spec) {
    // Elements Library drag: mirror card side-by-side column drop & row column stacking
    if (st.spec.kind !== 'row') {
      for (const el of directBlocks) {
        const b=el.getBoundingClientRect();
        if (y<b.top || y>b.bottom || b.width<80 || x<b.left || x>b.right) continue;
        const ratio=(x-b.left)/Math.max(1,b.width);
        if (ratio<0.22 || ratio>0.78) {
          if (state.timer) { clearTimeout(state.timer); state.timer=0; }
          return {key:el.dataset.innerBlock,mode:ratio<0.5?'left':'right'};
        }
      }
      for (const row of Array.from(body.children).filter(el=>el.dataset.cardRow)) {
        const rr=row.getBoundingClientRect();
        const band=Math.min(12,rr.height*.2);
        if (y<=rr.top+band || y>=rr.bottom-band) continue;
        const cols=Array.from(row.children).filter(el=>el.dataset.rowCol!=null);
        const col=cols.sort((a,b)=>{
          const ra=a.getBoundingClientRect(), rb=b.getBoundingClientRect();
          return Math.max(0,ra.left-x,x-ra.right)-Math.max(0,rb.left-x,x-rb.right);
        })[0];
        if (!col) continue;
        const items=Array.from(col.children).filter(el=>el.dataset.innerBlock);
        const next=items.find(el=>{
          const b=el.getBoundingClientRect();
          return y<b.top+b.height/2;
        });
        const anchor=next||items.at(-1);
        if (anchor) return {key:anchor.dataset.innerBlock,mode:next?'above':'below'};
      }
    }
    const next=directBlocks.find(el=>{
      const b=el.getBoundingClientRect();
      return y<b.top+b.height/2;
    });
    return {key:(next||directBlocks.at(-1)).dataset.innerBlock,mode:next?'above':'below'};
  }

  // Inner-block drag: exact same closest-block + placementOnBlock steering & side-column feel as cards
  let bestEl=null, bestDist=Infinity;
  for (const cand of directBlocks) {
    const r=cand.getBoundingClientRect();
    const dx=Math.max(r.left-x,0,x-r.right);
    const dy=Math.max(r.top-y,0,y-r.bottom);
    const d=Math.hypot(dx,dy);
    if (d<bestDist || (d===bestDist && bestEl?.contains(cand))) { bestDist=d; bestEl=cand; }
  }
  if (!bestEl) return {key:id,mode:'into-container'};
  const r=bestEl.getBoundingClientRect();
  const tbChild=bestEl.querySelector(':scope > .card-textbox-block[data-textbox-id]');
  const isSubCtr=!!bestEl.querySelector(':scope > .card-container-block') || (!!tbChild && canEnterShell(st,tbChild));
  const mode=placementOnBlock(st,bestEl.dataset.innerBlock,r,x,y,false,isSubCtr);
  if ((mode==='left' || mode==='right') && state.timer) {
    clearTimeout(state.timer);
    state.timer=0;
  }
  return {key:bestEl.dataset.innerBlock,mode};
}
function updateLibraryTarget(st,x,y) {
  if (st.spec && st.spec.kind === 'connector') {
    const card = hitTestCardAtClient(x, y);
    const lblEl = st.ghost ? st.ghost.querySelector('.conn-ghost-lbl') : null;
    if (card && card.dataset.id) {
      if (st.hoverCardEl && st.hoverCardEl !== card) {
        st.hoverCardEl.classList.remove('is-conn-drop-target');
      }
      st.hoverCardEl = card;
      st.hoverEdgeNodeId = null;
      card.classList.add('is-conn-drop-target');
      const kids = children(card.dataset.id);
      renderConnectorDropOverlay(kids.map(k => k.id), st.spec.connector);
      if (lblEl) {
        lblEl.textContent = kids.length ? `All children (${kids.length})` : 'Future children';
      }
      return;
    }
    if (st.hoverCardEl) {
      st.hoverCardEl.classList.remove('is-conn-drop-target');
      st.hoverCardEl = null;
    }
    const edgeNodeId = hitTestEdgeAtClient(x, y);
    st.hoverEdgeNodeId = edgeNodeId;
    if (edgeNodeId) {
      renderConnectorDropOverlay([edgeNodeId], st.spec.connector);
      if (lblEl) lblEl.textContent = 'Drop on line';
    } else {
      renderConnectorDropOverlay([], st.spec.connector);
      if (lblEl) lblEl.textContent = st.spec.label || 'Drop on line or card';
    }
    return;
  }
  const card=hitTestCardAtClient(x,y);
  if(card!==st.hoverCardEl) {
    clearProjection(st);
    st.hoverCardEl=card;
  }
  const nested=card && ['progress','table','content','custom-block','split-grid','custom-component'].includes(st.spec.kind) &&
    nestedPlacement(st,card,x,y,()=>{if(st.active && libDragState===st) updateLibraryTarget(st,x,y);});
  st.dropIndex=nested ? {anchorKey:nested.key,mode:nested.mode} : libraryDropAnchor(card,y,st.spec,st,x);
  if(card) scheduleProjection(st,card,[st.spec.kind,st.dropIndex],x,y);
}

function projectCard(source, st) {
  if (!st.spec && st.nodeId && st.nodeId!==source.id) {
    return transferDraft(node(st.nodeId),source,st.blockKey,st.dropTargetKey,st.dropMode);
  }
  const draft = structuredClone(source);
  let slot = st.blockKey;
  if (st.spec?.kind === 'template') {
    const tpl = CARD_TEMPLATES.find(t => t.id === st.spec.templateId);
    if (!tpl) return null;
    fillCardTemplate(draft, tpl);
  } else if (st.spec?.kind === 'custom-card') {
    const ct = typeof getUserLibraryItem === 'function' ? getUserLibraryItem(st.spec.templateId) : null;
    if (!ct || typeof applySavedCardTemplateToNode !== 'function') return null;
    applySavedCardTemplateToNode(draft, ct);
  } else if (st.spec) {
    slot = insertCardItem(draft, st.spec, st.dropIndex, true);
  } else if (!placeBlock(draft, slot, st.dropTargetKey, st.dropMode)) return null;
  return {draft, slot};
}

function clearProjection(st) {
  clearConnectorDropVisuals();
  if(st.depth) resetDepth(st.depth);
  clearTimeout(st.previewTimer);
  st.previewOrigin?.classList.remove('preview-origin');
  st.projection?.remove();
  st.previewOrigin = st.projection = st.previewKey = st.pendingKey = st.lastSample = st.shownDrop = null;
}

// Keep the placement the user can see for a tiny release wobble. A real
// change of direction or a change of card must still win before the next paint.
function rememberPlacement(st) {
  const {x,y}=st.lastSample;
  st.shownDrop={x,y,key:st.dropTargetKey,mode:st.dropMode,index:st.dropIndex};
}
function settlePlacement(st) {
  const shown=st.shownDrop, last=st.lastSample;
  if(!shown || !last || Math.hypot(shown.x-last.x,shown.y-last.y)>5) return;
  if(st.spec) st.dropIndex=shown.index;
  else {st.dropTargetKey=shown.key;st.dropMode=shown.mode;}
}
function scheduleProjection(st, card, intent, x, y) {
  const key = JSON.stringify(intent);
  const now = performance.now(), last = st.lastSample;
  const speed = last ? Math.hypot(x-last.x,y-last.y)/Math.max(1,now-last.now) : 0;
  st.lastSample = {x,y,now};
  if (st.previewKey === key) rememberPlacement(st);
  if (st.pendingKey === key) return;
  clearTimeout(st.previewTimer);
  st.pendingKey = key;
  if (key === st.previewKey) return;
  const side = st.dropIndex?.beside || st.dropIndex?.mode === 'left' || st.dropIndex?.mode === 'right' || st.dropMode === 'left' || st.dropMode === 'right';
  const delay = (side ? 85 : 38) + (speed > .55 ? 48 : 0);
  st.previewTimer = setTimeout(() => {
    if (!card.isConnected || st.pendingKey !== key || !st.active) return;
    const source = node(card.dataset.id);
    const result = source && projectCard(source, st);
    if (!result) { clearProjection(st); return; }
    paintProjection(st, card, result);
    st.previewKey = key;
    rememberPlacement(st);
  }, delay);
}

function projectionBlocks(el) {
  return Array.from(el.querySelectorAll('[data-inner-block]'));
}

function animateProjectedBlocks(before, next, zoom, slot, moving) {
  const elements = projectionBlocks(next);
  const frames = elements.map(el => [el,el.getBoundingClientRect()]);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const [el,rect] of frames) {
    const id = el.dataset.innerBlock;
    if (moving && id === slot) el.classList.add('preview-slot');
    if (reduced || !el.animate) continue;
    const old = before.get(id);
    const parent = el.parentElement.closest('[data-inner-block]');
    const parentOld = parent && before.get(parent.dataset.innerBlock);
    const parentRect = parentOld && frames.find(([item]) => item === parent)?.[1];
    // Subtract motion inherited from a containing block. Never stretch text.
    const dx = old ? (old.left-rect.left-(parentRect ? parentOld.left-parentRect.left : 0))/zoom : 0;
    const dy = old ? (old.top-rect.top-(parentRect ? parentOld.top-parentRect.top : 0))/zoom : 8;
    const changedWidth = old && Math.abs(old.width-rect.width)>3;
    const parentShrank = Boolean(parentOld && parentRect && Math.abs(parentOld.width-parentRect.width)>3);
    const opacity = moving && id===slot ? .54 : 1;
    if (old && !changedWidth && Math.hypot(dx,dy)<.4 && id!==slot) continue;
    const start = {transform:'translate3d('+dx+'px,'+dy+'px,0)',opacity:old ? opacity : 0};
    const end = {transform:'translate3d(0,0,0)',opacity};
    if (changedWidth && old.width > rect.width && !parentShrank) {
      start.width = old.width/zoom+'px';
      end.width = rect.width/zoom+'px';
    }
    el.animate([start,end],{duration:245,easing:'cubic-bezier(.22,1,.36,1)'});
  }
}

function paintProjection(st, card, {draft,slot}) {
  const old = st.projection || card;
  const before = new Map(projectionBlocks(old).map(el => [el.dataset.innerBlock,el.getBoundingClientRect()]));
  const oldHeight = old.getBoundingClientRect().height;
  const zoom = card.getBoundingClientRect().width/Math.max(1,card.offsetWidth) || 1;
  const pos = positions[draft.id];
  if (!pos) return;
  const template = document.createElement('template');
  const previewPos={...pos,width:nodeSize(draft).width};
  template.innerHTML = cardMarkup(draft,previewPos,new Set(activeSelectedIds()));
  const next = template.content.firstElementChild;
  next.classList.add('card-projection');
  const shellData=st.depth?.path?.[st.depth.index]?.dataset;
  const level=shellData?.containerId || shellData?.listId || shellData?.textboxId;
  if(level) {
    const group=Array.from(next.querySelectorAll('[data-container-id],[data-list-id],[data-textbox-id]')).find(el=>(el.dataset.containerId||el.dataset.listId||el.dataset.textboxId)===level);
    group?.classList.add('receiving-group');
  }
  next.inert = true;
  next.setAttribute('aria-hidden','true');
  next.removeAttribute('data-id');
  next.querySelectorAll('iframe,video').forEach(media => {
    const placeholder = document.createElement('div');
    placeholder.style.cssText='height:100%;width:100%;background:#151821';
    media.replaceWith(placeholder);
  });
  next.style.transform = card.style.transform;
  next.style.minHeight = (draft.style?.customHeight || 0)+'px';
  card.parentElement.after(next);
  st.projection?.remove();
  st.projection = next;
  st.previewOrigin = card;
  card.classList.add('preview-origin');
  const height = next.offsetHeight;
  animateProjectedBlocks(before,next,zoom,slot,!st.spec);
  if (next.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && Math.abs(height-oldHeight/zoom)>1) {
    next.animate([{height:oldHeight/zoom+'px'},{height:height+'px'}],
      {duration:225,easing:'cubic-bezier(.22,1,.36,1)'});
  }
}

function finishLibDrag(cancel = false) {
  if (!libDragState) return;
  const st = libDragState;
  libDragState = null;
  if(!cancel && st.active && st.spec?.kind !== 'connector') settlePlacement(st);
  clearProjection(st);
  document.body.classList.remove('ls-cursor-grabbing');
  if (st.ghost) st.ghost.remove();
  if (cancel) {
    positionFloatBar();
    return;
  }

  if (st.spec && st.spec.kind === 'connector') {
    if (st.active) {
      if (st.fromMainConnectorBtn || st.fromConnectorControl) {
        suppressConnectorBtnClick = true;
        setTimeout(() => { suppressConnectorBtnClick = false; }, 0);
      }
      if (st.hoverCardEl && st.hoverCardEl.dataset.id) {
        applyConnectorToCardChildren(st.hoverCardEl.dataset.id, st.spec.connector, st.spec.pieceLabel || '');
      } else if (st.hoverEdgeNodeId) {
        applyConnectorToSingleEdge(st.hoverEdgeNodeId, st.spec.connector, st.spec.pieceLabel || '');
      }
    }
    positionFloatBar();
    return;
  }

  if (st.active) {
    if (st.hoverCardEl && st.hoverCardEl.dataset.id) {
      applyDroppedElement(st.hoverCardEl.dataset.id, st.spec, st.dropIndex);
    }
    positionFloatBar();
  } else {
    if (st.spec.kind === 'effect') {
      toast('Drag an effect onto any card to apply');
      positionFloatBar();
      return;
    }
    const targets = activeSelectedIds();
    const finalTargets = targets.length ? targets : (rootNode() ? [rootNode().id] : []);
    if (st.spec.kind === 'template') {
      applyCardTemplate(finalTargets, st.spec.templateId);
    } else if (st.spec.kind === 'custom-card' && typeof applyCustomCardTemplate === 'function') {
      applyCustomCardTemplate(finalTargets, st.spec.templateId);
    } else if (finalTargets.length) {
      finalTargets.forEach(id => applyDroppedElement(id, st.spec, -1));
    }
    positionFloatBar();
  }
}


// =============================================================================
// Complete Font System:
// - Persistent Font Library Model (Favourites, Recents, Bookmarks, Nested Folders)
// - Separate Library Undo/Redo History
// - Target-Preserving Font Application (Selection, Caret-for-next-typing, Card/Map)
// - Font Dropdown (Favourites -> Recents -> All A–Z + row heart & bookmark)
// - Bookmark Chooser Popover (1-click Save to Unsorted + Choose folders...)
// - Draggable & Resizable Font Browser Popup (shared sample text, search, categories)
// - Draggable & Resizable Font Library Popup (2x2 recursive recent previews,
//   breadcrumbs, search, inline rename, drag-and-drop reorder/move/group/hover-enter,
//   multi-selection, context menu, Bin, rollback on cancel/outside drop)
// =============================================================================

const FONT_LIB_STORAGE_KEY = 'dimensionelle.fontLibrary.v1';
let flSeqCounter = 1;
let flSavedSeq = Date.now();
function flUid(prefix = 'fld') {
  return `${prefix}_${Date.now().toString(36)}_${(flSeqCounter++).toString(36)}`;
}

function createEmptyFontLib() {
  return {
    version: 1,
    recents: [],
    favouritesId: null,
    rootOrder: [],
    folders: {},
    savedAt: {}
  };
}

let fontLib = createEmptyFontLib();
let fontLibHistory = [];
let fontLibFuture = [];

function cloneFontLibContent(src = fontLib) {
  return {
    favouritesId: src.favouritesId || null,
    rootOrder: JSON.parse(JSON.stringify(src.rootOrder || [])),
    folders: JSON.parse(JSON.stringify(src.folders || {})),
    savedAt: JSON.parse(JSON.stringify(src.savedAt || {}))
  };
}

function restoreFontLibContent(snap) {
  if (!snap) return;
  fontLib.favouritesId = snap.favouritesId || null;
  fontLib.rootOrder = JSON.parse(JSON.stringify(snap.rootOrder || []));
  fontLib.folders = JSON.parse(JSON.stringify(snap.folders || {}));
  fontLib.savedAt = JSON.parse(JSON.stringify(snap.savedAt || {}));
}

function normalizeFontLib(raw) {
  const out = createEmptyFontLib();
  if (!raw || typeof raw !== 'object') return out;
  const seenRecents = new Set();
  if (Array.isArray(raw.recents)) {
    for (const id of raw.recents) {
      if (typeof id === 'string' && FONT_MAP[id] && !seenRecents.has(id)) {
        seenRecents.add(id);
        out.recents.push(id);
      }
    }
  }
  const rawFolders = raw.folders && typeof raw.folders === 'object' ? raw.folders : {};
  const validFolderIds = new Set();
  for (const [id, f] of Object.entries(rawFolders)) {
    if (!f || typeof f !== 'object') continue;
    const fid = String(f.id || id);
    validFolderIds.add(fid);
    out.folders[fid] = {
      id: fid,
      name: String(f.name || (f.isFavourites ? 'Favourites' : 'New folder')).trim() || 'New folder',
      parentId: f.parentId && typeof f.parentId === 'string' ? f.parentId : null,
      isFavourites: Boolean(f.isFavourites),
      items: [],
      createdAt: Number(f.createdAt) || Date.now()
    };
  }
  // Repair broken parentIds & cycles
  for (const f of Object.values(out.folders)) {
    if (f.parentId && !validFolderIds.has(f.parentId)) f.parentId = null;
    if (f.isFavourites) f.parentId = null;
    const seen = new Set([f.id]);
    let cur = f.parentId;
    while (cur) {
      if (seen.has(cur)) { f.parentId = null; break; }
      seen.add(cur);
      cur = out.folders[cur]?.parentId || null;
    }
  }
  const cleanItemList = (arr, ownerId) => {
    const res = [];
    const seen = new Set();
    if (!Array.isArray(arr)) return res;
    for (const it of arr) {
      if (!it || typeof it !== 'object') continue;
      if (it.type === 'font' && typeof it.fontId === 'string' && FONT_MAP[it.fontId]) {
        const k = `font:${it.fontId}`;
        if (!seen.has(k)) { seen.add(k); res.push({ type: 'font', fontId: it.fontId }); }
      } else if (it.type === 'folder' && typeof it.id === 'string' && out.folders[it.id] && it.id !== ownerId) {
        const k = `folder:${it.id}`;
        if (!seen.has(k)) {
          seen.add(k);
          out.folders[it.id].parentId = ownerId;
          res.push({ type: 'folder', id: it.id });
        }
      }
    }
    return res;
  };
  out.rootOrder = cleanItemList(raw.rootOrder, null);
  for (const f of Object.values(out.folders)) {
    f.items = cleanItemList(rawFolders[f.id]?.items, f.id);
  }
  // Ensure every folder is referenced in its parent container
  const referenced = new Set();
  out.rootOrder.forEach(it => { if (it.type === 'folder') referenced.add(it.id); });
  Object.values(out.folders).forEach(f => f.items.forEach(it => { if (it.type === 'folder') referenced.add(it.id); }));
  for (const f of Object.values(out.folders)) {
    if (!referenced.has(f.id)) {
      const parentList = f.parentId && out.folders[f.parentId] ? out.folders[f.parentId].items : out.rootOrder;
      parentList.push({ type: 'folder', id: f.id });
      referenced.add(f.id);
    }
  }
  // Reconcile single Favourites folder
  if (raw.favouritesId && out.folders[raw.favouritesId]) {
    out.favouritesId = raw.favouritesId;
    out.folders[out.favouritesId].isFavourites = true;
    out.folders[out.favouritesId].name = 'Favourites';
  } else {
    const foundFav = Object.values(out.folders).find(f => f.isFavourites);
    out.favouritesId = foundFav ? foundFav.id : null;
  }
  if (raw.savedAt && typeof raw.savedAt === 'object') {
    for (const [k, v] of Object.entries(raw.savedAt)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) {
        out.savedAt[k] = n;
        if (n >= flSavedSeq) flSavedSeq = n + 1;
      }
    }
  }
  return out;
}

function loadFontLib() {
  try {
    if (typeof localStorage === 'undefined') {
      fontLib = createEmptyFontLib();
      return;
    }
    const raw = localStorage.getItem(FONT_LIB_STORAGE_KEY);
    if (!raw) {
      fontLib = createEmptyFontLib();
      return;
    }
    fontLib = normalizeFontLib(JSON.parse(raw));
  } catch (_) {
    fontLib = createEmptyFontLib();
  }
}

function persistFontLib() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(FONT_LIB_STORAGE_KEY, JSON.stringify(fontLib));
    }
  } catch (_) {}
}

function pushFontLibHistory(snap = null) {
  fontLibHistory.push(snap ? JSON.parse(JSON.stringify(snap)) : cloneFontLibContent());
  if (fontLibHistory.length > 80) fontLibHistory.shift();
  fontLibFuture = [];
}

function canUndoFontLib() { return fontLibHistory.length > 0; }
function canRedoFontLib() { return fontLibFuture.length > 0; }

function undoFontLib() {
  if (!fontLibHistory.length) return false;
  fontLibFuture.push(cloneFontLibContent());
  restoreFontLibContent(fontLibHistory.pop());
  if (flState.curFolderId && !fontLib.folders[flState.curFolderId]) {
    flState.curFolderId = null;
  }
  flPruneSelection();
  persistFontLib();
  syncAllFontViews();
  return true;
}

function redoFontLib() {
  if (!fontLibFuture.length) return false;
  fontLibHistory.push(cloneFontLibContent());
  restoreFontLibContent(fontLibFuture.pop());
  if (flState.curFolderId && !fontLib.folders[flState.curFolderId]) {
    flState.curFolderId = null;
  }
  flPruneSelection();
  persistFontLib();
  syncAllFontViews();
  return true;
}

function flItemKey(it) {
  return it.type === 'folder' ? `folder:${it.id}` : `font:${it.fontId}`;
}

function flLocKey(folderId) {
  return folderId === null ? 'root' : folderId;
}

function fontLibContainerItems(folderId) {
  if (folderId === null) return fontLib.rootOrder;
  return fontLib.folders[folderId] ? fontLib.folders[folderId].items : null;
}

function isFontHearted(fontId) {
  if (!fontLib.favouritesId) return false;
  const fav = fontLib.folders[fontLib.favouritesId];
  return Boolean(fav && fav.items.some(it => it.type === 'font' && it.fontId === fontId));
}

function getFavouriteFontIds() {
  if (!fontLib.favouritesId) return [];
  const fav = fontLib.folders[fontLib.favouritesId];
  if (!fav) return [];
  return fav.items.filter(it => it.type === 'font' && FONT_MAP[it.fontId]).map(it => it.fontId);
}

function getFontBookmarkLocations(fontId) {
  const unsorted = fontLib.rootOrder.some(it => it.type === 'font' && it.fontId === fontId);
  const folderIds = [];
  for (const f of Object.values(fontLib.folders)) {
    if (f.isFavourites) continue;
    if (f.items.some(it => it.type === 'font' && it.fontId === fontId)) {
      folderIds.push(f.id);
    }
  }
  return { unsorted, folderIds };
}

function isFontBookmarked(fontId) {
  const loc = getFontBookmarkLocations(fontId);
  return loc.unsorted || loc.folderIds.length > 0;
}

function recordRecentFont(fontId) {
  if (!FONT_MAP[fontId]) return;
  fontLib.recents = [fontId, ...fontLib.recents.filter(id => id !== fontId)].slice(0, 30);
  persistFontLib();
}

function toggleFontHeart(fontId, { pushUndo = true } = {}) {
  if (!FONT_MAP[fontId]) return false;
  if (pushUndo) pushFontLibHistory();
  if (isFontHearted(fontId)) {
    const fav = fontLib.folders[fontLib.favouritesId];
    if (fav) {
      fav.items = fav.items.filter(it => !(it.type === 'font' && it.fontId === fontId));
    }
    persistFontLib();
    syncAllFontViews({ preserveScroll: true });
    return false;
  }
  if (!fontLib.favouritesId || !fontLib.folders[fontLib.favouritesId]) {
    const id = flUid('fav');
    fontLib.folders[id] = {
      id,
      name: 'Favourites',
      parentId: null,
      isFavourites: true,
      items: [],
      createdAt: Date.now()
    };
    fontLib.favouritesId = id;
    fontLib.rootOrder.unshift({ type: 'folder', id });
  }
  const fav = fontLib.folders[fontLib.favouritesId];
  if (!fav.items.some(it => it.type === 'font' && it.fontId === fontId)) {
    fav.items.push({ type: 'font', fontId });
    fontLib.savedAt[`${fav.id}:${fontId}`] = ++flSavedSeq;
  }
  persistFontLib();
  syncAllFontViews({ preserveScroll: true });
  return true;
}

function saveFontToUnsorted(fontId, { toggle = false, pushUndo = true } = {}) {
  if (!FONT_MAP[fontId]) return false;
  const exists = fontLib.rootOrder.some(it => it.type === 'font' && it.fontId === fontId);
  if (exists && !toggle) return true;
  if (pushUndo) pushFontLibHistory();
  if (exists && toggle) {
    fontLib.rootOrder = fontLib.rootOrder.filter(it => !(it.type === 'font' && it.fontId === fontId));
    persistFontLib();
    syncAllFontViews({ preserveScroll: true });
    return false;
  }
  fontLib.rootOrder.push({ type: 'font', fontId });
  fontLib.savedAt[`root:${fontId}`] = ++flSavedSeq;
  persistFontLib();
  syncAllFontViews({ preserveScroll: true });
  return true;
}

function setFontBookmarkLocations(fontId, { unsorted, folderIds }, { pushUndo = true, preSnap = null } = {}) {
  if (!FONT_MAP[fontId]) return;
  const targetFolderSet = new Set((folderIds || []).filter(id => fontLib.folders[id] && !fontLib.folders[id].isFavourites));
  if (pushUndo) pushFontLibHistory(preSnap);

  const hasRoot = fontLib.rootOrder.some(it => it.type === 'font' && it.fontId === fontId);
  if (unsorted && !hasRoot) {
    fontLib.rootOrder.push({ type: 'font', fontId });
    fontLib.savedAt[`root:${fontId}`] = ++flSavedSeq;
  } else if (!unsorted && hasRoot) {
    fontLib.rootOrder = fontLib.rootOrder.filter(it => !(it.type === 'font' && it.fontId === fontId));
  }

  for (const f of Object.values(fontLib.folders)) {
    if (f.isFavourites) continue;
    const has = f.items.some(it => it.type === 'font' && it.fontId === fontId);
    const want = targetFolderSet.has(f.id);
    if (want && !has) {
      f.items.push({ type: 'font', fontId });
      fontLib.savedAt[`${f.id}:${fontId}`] = ++flSavedSeq;
    } else if (!want && has) {
      f.items = f.items.filter(it => !(it.type === 'font' && it.fontId === fontId));
    }
  }
  persistFontLib();
  syncAllFontViews({ preserveScroll: true });
}

function createFontFolder(name, parentId = null, { insertAt = null, pushUndo = true } = {}) {
  if (parentId !== null && (!fontLib.folders[parentId] || fontLib.folders[parentId].isFavourites)) {
    parentId = null;
  }
  if (pushUndo) pushFontLibHistory();
  const id = flUid('fld');
  const cleanName = String(name || 'New folder').trim() || 'New folder';
  fontLib.folders[id] = {
    id,
    name: cleanName,
    parentId,
    isFavourites: false,
    items: [],
    createdAt: Date.now()
  };
  const list = fontLibContainerItems(parentId);
  const ref = { type: 'folder', id };
  if (typeof insertAt === 'number' && insertAt >= 0 && insertAt <= list.length) {
    list.splice(insertAt, 0, ref);
  } else {
    list.push(ref);
  }
  persistFontLib();
  syncAllFontViews({ preserveScroll: true });
  return id;
}

function renameFontFolder(folderId, newName, { pushUndo = true } = {}) {
  const f = fontLib.folders[folderId];
  if (!f || f.isFavourites) return false;
  const trimmed = String(newName || '').trim();
  if (!trimmed || trimmed === f.name) return false;
  if (pushUndo) pushFontLibHistory();
  f.name = trimmed;
  persistFontLib();
  syncAllFontViews({ preserveScroll: true });
  return true;
}

function isFolderDescendantOf(candidateId, ancestorId) {
  if (!ancestorId) return false;
  if (candidateId === ancestorId) return true;
  let cur = candidateId ? fontLib.folders[candidateId]?.parentId : null;
  const guard = new Set();
  while (cur && !guard.has(cur)) {
    if (cur === ancestorId) return true;
    guard.add(cur);
    cur = fontLib.folders[cur]?.parentId || null;
  }
  return false;
}

function getFolderPath(folderId) {
  const trail = [];
  let cur = folderId;
  const guard = new Set();
  while (cur && fontLib.folders[cur] && !guard.has(cur)) {
    guard.add(cur);
    trail.unshift({ id: cur, name: fontLib.folders[cur].name });
    cur = fontLib.folders[cur].parentId;
  }
  trail.unshift({ id: null, name: 'Library' });
  return trail;
}

function getFolderPathString(folderId) {
  if (folderId === null) return 'Unsorted';
  const trail = getFolderPath(folderId).slice(1);
  return trail.map(p => p.name).join(' / ') || 'Folder';
}

function getFolderRecentPreviewFonts(folderId, limit = 4) {
  const bestByFont = new Map();
  let orderRank = 0;
  const walk = (fid, visited) => {
    if (!fid || visited.has(fid)) return;
    visited.add(fid);
    const f = fontLib.folders[fid];
    if (!f) return;
    for (const it of f.items) {
      if (it.type === 'font' && FONT_MAP[it.fontId]) {
        const ts = Number(fontLib.savedAt[`${fid}:${it.fontId}`]) || 0;
        const prev = bestByFont.get(it.fontId);
        orderRank++;
        if (!prev || ts > prev.ts) {
          bestByFont.set(it.fontId, { fontId: it.fontId, ts, rank: orderRank });
        }
      } else if (it.type === 'folder') {
        walk(it.id, visited);
      }
    }
  };
  walk(folderId, new Set());
  return Array.from(bestByFont.values())
    .sort((a, b) => (b.ts - a.ts) || (b.rank - a.rank))
    .slice(0, limit)
    .map(x => x.fontId);
}

function countFolderEntries(folderId) {
  const f = fontLib.folders[folderId];
  return f ? f.items.length : 0;
}

function deleteFolderSubtree(folderId) {
  const f = fontLib.folders[folderId];
  if (!f) return;
  for (const it of f.items) {
    if (it.type === 'folder') deleteFolderSubtree(it.id);
  }
  if (fontLib.favouritesId === folderId) fontLib.favouritesId = null;
  delete fontLib.folders[folderId];
}

function removeFontLibItems(containerId, itemKeys, { pushUndo = true } = {}) {
  const list = fontLibContainerItems(containerId);
  if (!list || !itemKeys || !itemKeys.length) return false;
  const keySet = new Set(itemKeys);
  const toRemove = list.filter(it => keySet.has(flItemKey(it)));
  if (!toRemove.length) return false;
  if (pushUndo) pushFontLibHistory();
  const kept = list.filter(it => !keySet.has(flItemKey(it)));
  if (containerId === null) fontLib.rootOrder = kept;
  else fontLib.folders[containerId].items = kept;
  for (const it of toRemove) {
    if (it.type === 'folder') {
      deleteFolderSubtree(it.id);
    }
  }
  if (flState.curFolderId && !fontLib.folders[flState.curFolderId]) {
    flState.curFolderId = null;
  }
  flPruneSelection();
  persistFontLib();
  syncAllFontViews({ preserveScroll: true });
  return true;
}

function canMoveKeysIntoFolder(draggedKeys, targetFolderId) {
  if (targetFolderId !== null && !fontLib.folders[targetFolderId]) return false;
  const targetFolder = targetFolderId ? fontLib.folders[targetFolderId] : null;
  for (const k of draggedKeys) {
    if (k.startsWith('folder:')) {
      const fid = k.slice(7);
      if (targetFolder && targetFolder.isFavourites) return false; // cannot nest folders inside Favourites
      if (targetFolderId !== null && isFolderDescendantOf(targetFolderId, fid)) return false;
    }
  }
  return true;
}

function reorderOrMoveFontLibItems(sourceContainerId, itemKeys, targetSpec, { pushUndo = true } = {}) {
  const srcList = fontLibContainerItems(sourceContainerId);
  if (!srcList || !itemKeys || !itemKeys.length || !targetSpec) return false;
  const keySet = new Set(itemKeys);
  // Preserve exact relative order from source container
  const movingItems = srcList.filter(it => keySet.has(flItemKey(it)));
  if (!movingItems.length) return false;

  if (targetSpec.kind === 'into-folder' || targetSpec.kind === 'crumb') {
    const destId = targetSpec.folderId;
    if (destId === sourceContainerId) return false;
    if (!canMoveKeysIntoFolder(itemKeys, destId)) return false;
    const destList = fontLibContainerItems(destId);
    if (!destList) return false;
    if (pushUndo) pushFontLibHistory();
    const remainSrc = srcList.filter(it => !keySet.has(flItemKey(it)));
    if (sourceContainerId === null) fontLib.rootOrder = remainSrc;
    else fontLib.folders[sourceContainerId].items = remainSrc;

    const existingDestKeys = new Set(destList.map(flItemKey));
    for (const it of movingItems) {
      const k = flItemKey(it);
      if (it.type === 'folder' && fontLib.folders[it.id]) {
        fontLib.folders[it.id].parentId = destId;
      }
      if (!existingDestKeys.has(k)) {
        destList.push(it);
        existingDestKeys.add(k);
        if (it.type === 'font') {
          fontLib.savedAt[`${flLocKey(destId)}:${it.fontId}`] = ++flSavedSeq;
        }
      }
    }
    persistFontLib();
    syncAllFontViews({ preserveScroll: true });
    return true;
  }

  if (targetSpec.kind === 'group') {
    if (movingItems.length !== 1 || movingItems[0].type !== 'font') return false;
    const destContainerId = targetSpec.containerId;
    if (destContainerId !== null && fontLib.folders[destContainerId]?.isFavourites) return false;
    const destList = fontLibContainerItems(destContainerId);
    if (!destList) return false;
    const draggedFontId = movingItems[0].fontId;
    const targetFontId = targetSpec.targetFontId;
    if (!targetFontId || draggedFontId === targetFontId) return false;
    const targetIdx = destList.findIndex(it => it.type === 'font' && it.fontId === targetFontId);
    if (targetIdx < 0) return false;

    if (pushUndo) pushFontLibHistory();
    // Remove dragged font from source
    const newSrc = srcList.filter(it => !(it.type === 'font' && it.fontId === draggedFontId));
    if (sourceContainerId === null) fontLib.rootOrder = newSrc;
    else fontLib.folders[sourceContainerId].items = newSrc;

    const curDest = fontLibContainerItems(destContainerId);
    const updatedTargetIdx = curDest.findIndex(it => it.type === 'font' && it.fontId === targetFontId);
    if (updatedTargetIdx < 0) return false;

    const newFolderId = flUid('fld');
    fontLib.folders[newFolderId] = {
      id: newFolderId,
      name: 'New folder',
      parentId: destContainerId,
      isFavourites: false,
      items: [
        { type: 'font', fontId: targetFontId },
        { type: 'font', fontId: draggedFontId }
      ],
      createdAt: Date.now()
    };
    fontLib.savedAt[`${newFolderId}:${targetFontId}`] = ++flSavedSeq;
    fontLib.savedAt[`${newFolderId}:${draggedFontId}`] = ++flSavedSeq;
    curDest.splice(updatedTargetIdx, 1, { type: 'folder', id: newFolderId });

    persistFontLib();
    syncAllFontViews({ preserveScroll: true });
    return newFolderId;
  }

  if (targetSpec.kind === 'reorder') {
    const destId = targetSpec.containerId;
    if (!canMoveKeysIntoFolder(itemKeys, destId)) return false;
    const destList = fontLibContainerItems(destId);
    if (!destList) return false;

    let beforeIdx = Number(targetSpec.beforeIndex);
    if (!Number.isFinite(beforeIdx)) beforeIdx = destList.length;
    beforeIdx = Math.max(0, Math.min(destList.length, beforeIdx));

    if (destId === sourceContainerId) {
      // Compute adjusted index after removing movingItems
      let removedBefore = 0;
      for (let i = 0; i < beforeIdx; i++) {
        if (keySet.has(flItemKey(srcList[i]))) removedBefore++;
      }
      const remaining = srcList.filter(it => !keySet.has(flItemKey(it)));
      const insertIdx = Math.max(0, Math.min(remaining.length, beforeIdx - removedBefore));
      const next = [...remaining.slice(0, insertIdx), ...movingItems, ...remaining.slice(insertIdx)];
      // Check if order actually changed
      const changed = next.length !== srcList.length || next.some((it, i) => flItemKey(it) !== flItemKey(srcList[i]));
      if (!changed) return false;
      if (pushUndo) pushFontLibHistory();
      if (destId === null) fontLib.rootOrder = next;
      else fontLib.folders[destId].items = next;
      persistFontLib();
      syncAllFontViews({ preserveScroll: true });
      return true;
    }

    // Moving across containers into a specific index
    if (pushUndo) pushFontLibHistory();
    const remainSrc = srcList.filter(it => !keySet.has(flItemKey(it)));
    if (sourceContainerId === null) fontLib.rootOrder = remainSrc;
    else fontLib.folders[sourceContainerId].items = remainSrc;

    const existingDestKeys = new Set(destList.map(flItemKey));
    const toInsert = [];
    for (const it of movingItems) {
      if (it.type === 'folder' && fontLib.folders[it.id]) {
        fontLib.folders[it.id].parentId = destId;
      }
      if (!existingDestKeys.has(flItemKey(it))) {
        toInsert.push(it);
        existingDestKeys.add(flItemKey(it));
        if (it.type === 'font') {
          fontLib.savedAt[`${flLocKey(destId)}:${it.fontId}`] = ++flSavedSeq;
        }
      }
    }
    destList.splice(beforeIdx, 0, ...toInsert);
    persistFontLib();
    syncAllFontViews({ preserveScroll: true });
    return true;
  }

  return false;
}

// =============================================================================
// Target Context Capture & Font Application (Selection, Caret, Card/Map)
// =============================================================================

function captureFontTargetContext(preferredMode = 'auto') {
  if (preferredMode === 'browse') {
    return { mode: 'browse', range: null, host: null, cardId: null };
  }
  if (preferredMode === 'map') {
    return { mode: 'map', range: null, host: null, cardId: null };
  }
  if (preferredMode === 'card') {
    return { mode: 'card', range: null, host: null, cardId: selectedId, scope: cardTypoScope };
  }
  if (preferredMode === 'struct' && selectedStructTarget) {
    return { mode: 'struct', range: null, host: null, cardId: selectedStructTarget.nodeId };
  }
  const live = getEditableCaretOrSelectionHost();
  if (live) {
    return {
      mode: live.collapsed ? 'caret' : 'selection',
      range: live.range.cloneRange(),
      host: live.host,
      cardId: live.host.closest('.node')?.dataset?.id || null
    };
  }
  if (preferredMode === 'selection' && savedSelRange?.startContainer?.isConnected) {
    const start = savedSelRange.startContainer;
    const host = (start.nodeType === 1 ? start : start.parentElement)?.closest('[data-edit-title], [data-edit-sub], [data-note-line-body], [data-textbox-editor], [data-table-cell], [data-edit-cap]');
    if (host && host.isContentEditable) {
      return {
        mode: savedSelRange.collapsed ? 'caret' : 'selection',
        range: savedSelRange.cloneRange(),
        host,
        cardId: host.closest('.node')?.dataset?.id || null
      };
    }
  }
  if (selectedStructTarget) {
    return { mode: 'struct', range: null, host: null, cardId: selectedStructTarget.nodeId };
  }
  if (lastEditableCaret?.range?.startContainer?.isConnected && (editingNodeId || editingNoteId || lastEditableCaret.host?.isContentEditable)) {
    return {
      mode: lastEditableCaret.collapsed ? 'caret' : 'selection',
      range: lastEditableCaret.range.cloneRange(),
      host: lastEditableCaret.host,
      cardId: lastEditableCaret.cardId
    };
  }
  return { mode: panelTargetMode === 'map' ? 'map' : 'card', range: null, host: null, cardId: selectedId, scope: cardTypoScope };
}

function getCurrentActiveFontId() {
  if (fontTargetContext?.mode === 'map') {
    return settings.font || FONT_CATALOG[0].id;
  }
  if (fontTargetContext?.mode === 'card') {
    const sel = node(activeSelectedIds()[0]) || rootNode();
    return effectiveStyle(sel).font || FONT_CATALOG[0].id;
  }
  if (fontTargetContext && (fontTargetContext.mode === 'selection' || fontTargetContext.mode === 'caret') && fontTargetContext.range?.startContainer?.isConnected) {
    const entry = getSelectionFontEntry({ range: fontTargetContext.range, host: fontTargetContext.host });
    if (entry) return entry.id;
  }
  const live = getEditableCaretOrSelectionHost();
  if (live) {
    const entry = getSelectionFontEntry(live);
    if (entry) return entry.id;
  }
  const selList = activeSelectedIds();
  const sel = node(selList[0]) || rootNode();
  const st = (panelTargetMode === 'map' || editScope === 'map') ? settings : effectiveStyle(sel);
  return st.font || FONT_CATALOG[0].id;
}

function applyCaretTypingFont(host, range, fontEntry) {
  if (!host || !range || !range.startContainer?.isConnected || !fontEntry) return false;
  host.focus({ preventScroll: true });
  const sel = window.getSelection();
  const live = getEditableCaretOrSelectionHost();
  if (!live || live.host !== host) {
    try {
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (_) {}
  }
  const liveRange = sel && sel.rangeCount ? sel.getRangeAt(0) : range;
  const span = getOrCreateCollapsedTypingSpan(host, liveRange);
  if (!span) return false;
  span.style.fontFamily = fontEntry.stack;
  const nextRange = (sel && sel.rangeCount ? sel.getRangeAt(0) : liveRange).cloneRange();
  savedSelRange = nextRange.cloneRange();
  fontTargetContext = {
    mode: 'caret',
    range: nextRange.cloneRange(),
    host,
    cardId: host.closest('.node')?.dataset?.id || null
  };
  lastEditableCaret = {
    range: nextRange.cloneRange(),
    host,
    collapsed: true,
    cardId: fontTargetContext.cardId
  };
  afterInlineFormatApplied();
  updateSelectionFontTriggerLabel(fontEntry);
  return true;
}

function applyFontToTarget(fontId) {
  const entry = FONT_MAP[fontId];
  if (!entry) return false;
  ensureGoogleFontsLoaded(entry, true);

  const ctx = fontTargetContext || captureFontTargetContext('auto');
  let applied = false;

  if (ctx.mode === 'map') {
    applyStyleChange({ font: entry.id }, { forceScope: 'map' });
    applied = true;
  } else if (ctx.mode === 'card') {
    applyStyleChange({ font: entry.id }, { forceScope: cardTypoScope });
    applied = true;
  } else if (ctx.mode === 'struct' && selectedStructTarget) {
    applySelectionFont(entry);
    applied = true;
  } else if (ctx.mode === 'selection' && ctx.range?.startContainer?.isConnected && !ctx.range.collapsed) {
    savedSelRange = ctx.range.cloneRange();
    applySelectionFont(entry);
    if (savedSelRange) {
      fontTargetContext = { ...ctx, range: savedSelRange.cloneRange() };
    }
    applied = true;
  } else if (ctx.mode === 'caret' && ctx.range?.startContainer?.isConnected && ctx.host?.isConnected) {
    applied = applyCaretTypingFont(ctx.host, ctx.range, entry);
  } else if (ctx.mode === 'browse') {
    const hasSel = activeSelectedIds().length > 0;
    applyStyleChange({ font: entry.id }, { forceScope: hasSel ? cardTypoScope : 'map' });
    applied = true;
  } else {
    applyStyleChange({ font: entry.id });
    applied = true;
  }

  if (applied) {
    recordRecentFont(entry.id);
    if (ctx.mode === 'map') {
      const fontTriggerLabel = $('#font-trigger-label');
      if (fontTriggerLabel) {
        fontTriggerLabel.textContent = entry.label;
        fontTriggerLabel.style.fontFamily = entry.stack;
      }
    } else if (ctx.mode === 'card') {
      const cardFontLabel = $('#card-font-label');
      if (cardFontLabel) {
        cardFontLabel.textContent = entry.label;
        cardFontLabel.style.fontFamily = entry.stack;
      }
    } else {
      updateSelectionFontTriggerLabel(entry);
    }
    syncAllFontViews({ preserveScroll: true });
  }
  return applied;
}

// =============================================================================
// Shared UI Helpers, Icons & Draggable/Resizable Floating Windows
// =============================================================================

const FONT_ICON_HEART_OUTLINE = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14.8s-5.4-3.3-6.6-6.5C1.5 5.8 3.2 3.4 5.7 3.4c1.4 0 2.6.8 3.3 1.9.7-1.1 1.9-1.9 3.3-1.9 2.5 0 4.2 2.4 3.3 4.9-1.2 3.2-6.6 6.5-6.6 6.5Z"/></svg>';
const FONT_ICON_HEART_FILLED = '<svg viewBox="0 0 18 18" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14.8s-5.4-3.3-6.6-6.5C1.5 5.8 3.2 3.4 5.7 3.4c1.4 0 2.6.8 3.3 1.9.7-1.1 1.9-1.9 3.3-1.9 2.5 0 4.2 2.4 3.3 4.9-1.2 3.2-6.6 6.5-6.6 6.5Z"/></svg>';
const FONT_ICON_BOOKMARK_OUTLINE = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3.2h9a1 1 0 0 1 1 1v10.8L9 11.7l-5.5 3.3V4.2a1 1 0 0 1 1-1Z"/></svg>';
const FONT_ICON_BOOKMARK_FILLED = '<svg viewBox="0 0 18 18" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3.2h9a1 1 0 0 1 1 1v10.8L9 11.7l-5.5 3.3V4.2a1 1 0 0 1 1-1Z"/></svg>';
const FONT_ICON_CHECK = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2.6 7.4 5.5 10.3 11.4 3.8"/></svg>';

function isAnyFontUIOpen() {
  if (typeof document === 'undefined') return false;
  return Boolean(
    $('#font-dropdown')?.classList.contains('open') ||
    $('#font-bookmark-popover')?.classList.contains('open') ||
    $('#font-browser-popup')?.classList.contains('open') ||
    $('#font-library-popup')?.classList.contains('open')
  );
}

function clampWindowRect(left, top, width, height) {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const w = Math.max(320, Math.min(vw - 16, width));
  const h = Math.max(300, Math.min(vh - 16, height));
  const l = Math.max(8, Math.min(vw - w - 8, left));
  const t = Math.max(8, Math.min(vh - h - 8, top));
  return { left: Math.round(l), top: Math.round(t), width: Math.round(w), height: Math.round(h) };
}

function positionWindowNear(winEl, anchorEl, fallbackX = 80, fallbackY = 82) {
  if (!winEl || typeof window === 'undefined') return;
  const curW = parseFloat(winEl.style.width) || winEl.offsetWidth || 460;
  const curH = parseFloat(winEl.style.height) || winEl.offsetHeight || 520;
  let desiredLeft = fallbackX;
  let desiredTop = fallbackY;
  if (anchorEl && anchorEl.getBoundingClientRect) {
    const r = anchorEl.getBoundingClientRect();
    if (r.width > 0 || r.height > 0) {
      desiredLeft = r.left - 12;
      desiredTop = r.bottom + 10;
      if (desiredTop + curH > window.innerHeight - 12) {
        const aboveTop = r.top - curH - 10;
        desiredTop = aboveTop >= 12 ? aboveTop : Math.max(12, window.innerHeight - curH - 12);
      }
    }
  }
  const rect = clampWindowRect(desiredLeft, desiredTop, curW, curH);
  winEl.style.left = `${rect.left}px`;
  winEl.style.top = `${rect.top}px`;
  winEl.style.width = `${rect.width}px`;
  winEl.style.height = `${rect.height}px`;
}

function focusFontWindow(winEl) {
  if (!winEl) return;
  $$('.font-window').forEach(w => w.classList.toggle('is-focused', w === winEl));
}

let fontWinGesture = null; // { kind: 'drag' | 'resize', winEl, pointerId, startX, startY, origRect }
let flJustFinishedGesture = false;

function markFontGestureDone() {
  flJustFinishedGesture = true;
  setTimeout(() => { flJustFinishedGesture = false; }, 60);
}

function cancelFontWindowGesture() {
  if (!fontWinGesture) return false;
  const g = fontWinGesture;
  fontWinGesture = null;
  g.winEl.style.left = `${g.origRect.left}px`;
  g.winEl.style.top = `${g.origRect.top}px`;
  g.winEl.style.width = `${g.origRect.width}px`;
  g.winEl.style.height = `${g.origRect.height}px`;
  markFontGestureDone();
  return true;
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', e => {
    const winEl = e.target.closest?.('.font-window');
    if (winEl) focusFontWindow(winEl);

    const dragHead = e.target.closest?.('[data-win-drag]');
    if (dragHead && !e.target.closest('button, input, textarea, select')) {
      const targetWin = $(`#${dragHead.dataset.winDrag}`);
      if (!targetWin) return;
      e.preventDefault();
      const r = targetWin.getBoundingClientRect();
      fontWinGesture = {
        kind: 'drag',
        winEl: targetWin,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origRect: { left: r.left, top: r.top, width: r.width, height: r.height }
      };
      return;
    }

    const resizeHandle = e.target.closest?.('[data-win-resize]');
    if (resizeHandle) {
      const targetWin = $(`#${resizeHandle.dataset.winResize}`);
      if (!targetWin) return;
      e.preventDefault();
      const r = targetWin.getBoundingClientRect();
      fontWinGesture = {
        kind: 'resize',
        winEl: targetWin,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origRect: { left: r.left, top: r.top, width: r.width, height: r.height }
      };
    }
  });

  window.addEventListener('pointermove', e => {
    if (!fontWinGesture || e.pointerId !== fontWinGesture.pointerId) return;
    const g = fontWinGesture;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (g.kind === 'drag') {
      const next = clampWindowRect(g.origRect.left + dx, g.origRect.top + dy, g.origRect.width, g.origRect.height);
      g.winEl.style.left = `${next.left}px`;
      g.winEl.style.top = `${next.top}px`;
    } else if (g.kind === 'resize') {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const nextW = Math.max(320, Math.min(vw - g.origRect.left - 8, g.origRect.width + dx));
      const nextH = Math.max(300, Math.min(vh - g.origRect.top - 8, g.origRect.height + dy));
      g.winEl.style.width = `${Math.round(nextW)}px`;
      g.winEl.style.height = `${Math.round(nextH)}px`;
    }
  });

  window.addEventListener('pointerup', e => {
    if (!fontWinGesture || e.pointerId !== fontWinGesture.pointerId) return;
    fontWinGesture = null;
    markFontGestureDone();
  });

  window.addEventListener('pointercancel', () => {
    if (fontWinGesture) cancelFontWindowGesture();
  });

  window.addEventListener('resize', () => {
    $$('.font-window.open').forEach(winEl => {
      const r = winEl.getBoundingClientRect();
      const clamped = clampWindowRect(r.left, r.top, r.width, r.height);
      winEl.style.left = `${clamped.left}px`;
      winEl.style.top = `${clamped.top}px`;
      winEl.style.width = `${clamped.width}px`;
      winEl.style.height = `${clamped.height}px`;
    });
  });
}

// =============================================================================
// 1. Font Dropdown (Favourites -> Recents -> All A–Z)
// =============================================================================

let fontDropdownObserver = null;
let fontDropdownAnchorEl = null;

function closeFontDropdown() {
  const dd = $('#font-dropdown');
  if (dd) {
    dd.classList.remove('open', 'is-flipped');
    dd.dataset.ownerDrawer = '';
    dd.style.maxHeight = '';
  }
  const b1 = $('#btn-font-trigger');
  const b2 = $('#sel-tb-font');
  const b3 = $('#card-font-trigger');
  if (b1) b1.setAttribute('aria-expanded', 'false');
  if (b2) b2.setAttribute('aria-expanded', 'false');
  if (b3) b3.setAttribute('aria-expanded', 'false');
  fontDropdownAnchorEl = null;
}

function positionPopupAnchored(panel, anchorEl, preferredSide = 'below') {
  if (!panel || !anchorEl || typeof window === 'undefined') return;
  const r = anchorEl.getBoundingClientRect();
  const pw = panel.offsetWidth || 272;
  let left = r.left;
  let top = r.bottom + 8;
  let flipped = false;
  if (preferredSide === 'right') {
    panel.style.maxHeight = '';
    const ph = panel.offsetHeight || 320;
    left = r.right + 8;
    top = r.top - 8;
    if (left + pw > window.innerWidth - 10) {
      left = Math.max(10, r.left - pw - 8);
    }
    if (top + ph > window.innerHeight - 10) {
      top = Math.max(10, window.innerHeight - ph - 10);
    }
  } else {
    const selBar = anchorEl.closest('#text-selection-toolbar');
    const vRect = selBar ? selBar.getBoundingClientRect() : r;
    const availBelow = Math.floor(window.innerHeight - vRect.bottom - 18);
    const availAbove = Math.floor(vRect.top - 18);
    const maxCap = 320;
    left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.left));
    const preferAbove = preferredSide === 'above' || Boolean(selBar && selBar.dataset.placement === 'above');
    const openAbove = preferAbove
      ? (availAbove >= 140 || availAbove >= availBelow)
      : !(availBelow >= 170 || availBelow >= availAbove);
    if (openAbove) {
      const capH = Math.max(140, Math.min(maxCap, availAbove));
      panel.style.maxHeight = `${capH}px`;
      const ph = Math.min(capH, panel.offsetHeight || capH);
      top = Math.max(10, vRect.top - ph - 8);
      flipped = true;
    } else {
      const capH = Math.max(140, Math.min(maxCap, availBelow));
      panel.style.maxHeight = `${capH}px`;
      top = vRect.bottom + 8;
      flipped = false;
    }
  }
  panel.classList.toggle('is-flipped', flipped);
  panel.style.left = `${Math.round(left)}px`;
  panel.style.top = `${Math.round(top)}px`;
}

function renderFontDropdownRow(f, activeFontId) {
  const isAct = f.id === activeFontId;
  const hearted = isFontHearted(f.id);
  const bookmarked = isFontBookmarked(f.id);
  return `
    <div class="font-dd-row ${isAct ? 'active' : ''}" data-dd-font="${escapeHTML(f.id)}" role="option" aria-selected="${isAct ? 'true' : 'false'}">
      <span class="font-dd-check" aria-hidden="true">${FONT_ICON_CHECK}</span>
      <span class="font-dd-name" style="font-family:${f.stack};">${escapeHTML(f.label)}</span>
      <span class="font-dd-actions">
        <button type="button" class="font-act-btn ${hearted ? 'is-hearted' : ''}" data-font-heart="${escapeHTML(f.id)}" title="${hearted ? 'Remove from Favourites' : 'Add to Favourites'}" aria-label="${hearted ? 'Remove from Favourites' : 'Add to Favourites'}" aria-pressed="${hearted ? 'true' : 'false'}">${hearted ? FONT_ICON_HEART_FILLED : FONT_ICON_HEART_OUTLINE}</button>
        <button type="button" class="font-act-btn ${bookmarked ? 'is-bookmarked' : ''}" data-font-bookmark="${escapeHTML(f.id)}" title="${bookmarked ? 'Edit bookmarks' : 'Bookmark font'}" aria-label="Bookmark font" aria-pressed="${bookmarked ? 'true' : 'false'}">${bookmarked ? FONT_ICON_BOOKMARK_FILLED : FONT_ICON_BOOKMARK_OUTLINE}</button>
      </span>
    </div>
  `;
}

function renderFontDropdown({ preserveScroll = false } = {}) {
  const dd = $('#font-dropdown');
  const listEl = $('#font-dropdown-list');
  if (!dd || !listEl || !dd.classList.contains('open')) return;

  const prevScroll = preserveScroll ? listEl.scrollTop : 0;
  const activeId = getCurrentActiveFontId();
  const searchEl = $('#font-dd-search');
  const clearBtn = $('#font-dd-search-clear');
  const rawQuery = searchEl ? String(searchEl.value || '') : '';
  const query = rawQuery.trim().toLowerCase();
  if (clearBtn) clearBtn.classList.toggle('visible', rawQuery.length > 0);

  const parts = [];
  let eagerLoadIds = [];

  if (query) {
    const starts = [];
    const contains = [];
    for (const f of FONT_CATALOG_ALPHA) {
      const lbl = f.label.toLowerCase();
      const cat = String(f.category || '').toLowerCase();
      if (lbl.startsWith(query)) starts.push(f);
      else if (lbl.includes(query) || cat.includes(query)) contains.push(f);
    }
    const matches = [...starts, ...contains];
    if (matches.length) {
      parts.push(`<div class="font-dd-section-hdr"><span>Matches</span><span>${matches.length}</span></div>`);
      matches.forEach(f => parts.push(renderFontDropdownRow(f, activeId)));
      eagerLoadIds = matches.slice(0, 24).map(f => f.id);
    } else {
      parts.push('<div class="font-dd-empty">No matching fonts</div>');
    }
  } else {
    const favIds = getFavouriteFontIds();
    const favSet = new Set(favIds);
    const recentIds = fontLib.recents.filter(id => Boolean(FONT_MAP[id]) && !favSet.has(id));
    if (favIds.length) {
      parts.push(`<div class="font-dd-section-hdr"><span>Favourites</span><span>${favIds.length}</span></div>`);
      favIds.forEach(id => parts.push(renderFontDropdownRow(FONT_MAP[id], activeId)));
      parts.push('<div class="font-dd-divider"></div>');
    }
    if (recentIds.length) {
      parts.push(`<div class="font-dd-section-hdr"><span>Recents</span><span>${recentIds.length}</span></div>`);
      recentIds.forEach(id => parts.push(renderFontDropdownRow(FONT_MAP[id], activeId)));
      parts.push('<div class="font-dd-divider"></div>');
    }
    parts.push(`<div class="font-dd-section-hdr"><span>All fonts</span><span>${FONT_CATALOG_ALPHA.length}</span></div>`);
    FONT_CATALOG_ALPHA.forEach(f => parts.push(renderFontDropdownRow(f, activeId)));
    eagerLoadIds = [...favIds, ...recentIds, ...FONT_CATALOG_ALPHA.slice(0, 24).map(f => f.id)];
  }

  if (fontDropdownObserver) {
    fontDropdownObserver.disconnect();
    fontDropdownObserver = null;
  }
  listEl.innerHTML = parts.join('');
  if (preserveScroll) listEl.scrollTop = prevScroll;

  if (eagerLoadIds.length) ensureGoogleFontsLoaded(eagerLoadIds, true);
  if (typeof IntersectionObserver !== 'undefined') {
    fontDropdownObserver = new IntersectionObserver(entries => {
      const ids = [];
      for (const ent of entries) {
        if (ent.isIntersecting) {
          const fid = ent.target.dataset.ddFont;
          if (fid) ids.push(fid);
          fontDropdownObserver.unobserve(ent.target);
        }
      }
      if (ids.length) ensureGoogleFontsLoaded(ids, false);
    }, { root: listEl, rootMargin: '220px 0px' });
    listEl.querySelectorAll('[data-dd-font]').forEach(row => fontDropdownObserver.observe(row));
  }
}

function openFontDropdown(triggerMode, anchorEl, { keepOpenOnSame = false, ownerDrawerId = '' } = {}) {
  const dd = $('#font-dropdown');
  if (!dd || !anchorEl) return;
  const isSame = dd.classList.contains('open') && fontDropdownAnchorEl === anchorEl;
  closeBookmarkPopover();
  if (isSame) {
    if (keepOpenOnSame) {
      dd.dataset.ownerDrawer = ownerDrawerId || dd.dataset.ownerDrawer || '';
      positionPopupAnchored(dd, anchorEl, 'below');
      return;
    }
    closeFontDropdown();
    return;
  }
  fontTargetContext = captureFontTargetContext(triggerMode);
  fontDropdownAnchorEl = anchorEl;
  dd.dataset.ownerDrawer = ownerDrawerId || '';
  const searchEl = $('#font-dd-search');
  if (searchEl) searchEl.value = '';
  dd.classList.add('open');
  const expandBtn = anchorEl.id === 'sel-font-drawer' ? $('#sel-tb-font') : anchorEl;
  if (expandBtn) expandBtn.setAttribute('aria-expanded', 'true');
  renderFontDropdown({ preserveScroll: false });
  positionPopupAnchored(dd, anchorEl, 'below');
}

// =============================================================================
// Bookmark Chooser Popover (Save to Unsorted or Choose folders...)
// =============================================================================

let bookmarkPopoverFontId = null;

function closeBookmarkPopover() {
  const pop = $('#font-bookmark-popover');
  if (pop) pop.classList.remove('open');
  bookmarkPopoverFontId = null;
}

function renderBookmarkPopover() {
  const pop = $('#font-bookmark-popover');
  if (!pop || !pop.classList.contains('open') || !bookmarkPopoverFontId) return;
  const entry = FONT_MAP[bookmarkPopoverFontId];
  if (!entry) { closeBookmarkPopover(); return; }

  const titleEl = $('#fbm-font-title');
  if (titleEl) titleEl.textContent = entry.label;

  const loc = getFontBookmarkLocations(entry.id);
  const savedWrap = $('#fbm-saved-wrap');
  if (savedWrap) {
    const tags = [];
    if (loc.unsorted) {
      tags.push(`<span class="fbm-loc-tag"><span>Unsorted</span><button type="button" data-fbm-remove-loc="root" title="Remove from Unsorted">×</button></span>`);
    }
    for (const fid of loc.folderIds) {
      tags.push(`<span class="fbm-loc-tag"><span>${escapeHTML(getFolderPathString(fid))}</span><button type="button" data-fbm-remove-loc="${escapeHTML(fid)}" title="Remove from folder">×</button></span>`);
    }
    savedWrap.innerHTML = tags.length
      ? `<div class="fbm-saved-list">${tags.join('')}</div>`
      : '<div class="fbm-empty-note">Not bookmarked yet</div>';
  }

  const unsBtn = $('#fbm-unsorted-btn');
  const unsLbl = $('#fbm-unsorted-label');
  const unsSt = $('#fbm-unsorted-state');
  if (unsBtn) unsBtn.classList.toggle('is-active', loc.unsorted);
  if (unsLbl) unsLbl.textContent = loc.unsorted ? 'Saved in Unsorted' : 'Save to Unsorted';
  if (unsSt) unsSt.textContent = loc.unsorted ? '✓' : '';
}

function openBookmarkPopover(fontId, anchorEl) {
  const pop = $('#font-bookmark-popover');
  if (!pop || !FONT_MAP[fontId]) return;
  const isSame = pop.classList.contains('open') && bookmarkPopoverFontId === fontId;
  if (isSame) {
    closeBookmarkPopover();
    return;
  }
  bookmarkPopoverFontId = fontId;
  pop.classList.add('open');
  renderBookmarkPopover();
  positionPopupAnchored(pop, anchorEl, 'right');
}

// =============================================================================
// 2. Font Browser Draggable & Resizable Popup
// =============================================================================

const fbState = {
  query: '',
  cat: 'all',
  sampleText: 'Design with clarity and rhythm',
  showSample: true,
  observer: null,
  renderKey: ''
};

function getBrowserFilteredFonts() {
  const q = fbState.query.trim().toLowerCase();
  return FONT_CATALOG_ALPHA.filter(f => {
    if (fbState.cat !== 'all' && !(f.cats ? f.cats.includes(fbState.cat) : f.cat === fbState.cat)) return false;
    if (q) {
      const catLabel = (FONT_CAT_LABELS[f.cat] || f.cat).toLowerCase();
      const allCats = (f.cats || [f.cat]).map(c => (FONT_CAT_LABELS[c] || c).toLowerCase()).join(' ');
      const hay = `${f.label.toLowerCase()} ${catLabel} ${allCats} ${(f.tags || '').toLowerCase()}`;
      if (!q.split(/\s+/).every(tok => hay.includes(tok))) return false;
    }
    return true;
  });
}

function isInlineFontEditingContext() {
  const m = fontTargetContext?.mode;
  return m === 'selection' || m === 'caret' || m === 'struct';
}

function renderFontBrowser({ preserveScroll = true, forceRebuild = false } = {}) {
  const popup = $('#font-browser-popup');
  const listEl = $('#fb-list');
  if (!popup || !listEl || !popup.classList.contains('open')) return;

  const matches = getBrowserFilteredFonts();
  const activeId = getCurrentActiveFontId();
  const inlineCtx = isInlineFontEditingContext();
  const showSample = inlineCtx ? false : fbState.showSample;
  const compact = !showSample;
  const sample = fbState.sampleText.trim() || 'Design with clarity and rhythm';

  const sampleRow = $('#fb-sample-row');
  const sampleToggleBtn = $('#fb-toggle-sample-btn');
  if (sampleRow) sampleRow.classList.toggle('visible', showSample);
  if (sampleToggleBtn) {
    sampleToggleBtn.style.display = inlineCtx ? 'none' : '';
    sampleToggleBtn.classList.toggle('active', showSample);
    sampleToggleBtn.setAttribute('aria-pressed', showSample ? 'true' : 'false');
  }

  const countBadge = $('#fb-count-badge');
  if (countBadge) {
    countBadge.textContent = matches.length === FONT_CATALOG_ALPHA.length
      ? `${FONT_CATALOG_ALPHA.length}`
      : `${matches.length} of ${FONT_CATALOG_ALPHA.length}`;
  }

  const nextKey = `${fbState.cat}::${fbState.query.trim().toLowerCase()}::${matches.length}::${compact ? 'c' : 's'}`;
  if (!forceRebuild && fbState.renderKey === nextKey && listEl.querySelectorAll('.fb-card').length === matches.length) {
    // Update specimen text, heart, bookmark, and current state in place without disturbing scroll
    listEl.querySelectorAll('.fb-card').forEach(card => {
      const fid = card.dataset.fbFont;
      const isCur = fid === activeId;
      card.classList.toggle('is-current', isCur);
      const tag = card.querySelector('.fb-current-tag');
      if (tag) tag.style.display = isCur ? '' : 'none';
      const spec = card.querySelector('.fb-specimen');
      if (spec && spec.textContent !== sample) spec.textContent = sample;
      const heartBtn = card.querySelector('[data-font-heart]');
      if (heartBtn) {
        const hearted = isFontHearted(fid);
        heartBtn.classList.toggle('is-hearted', hearted);
        heartBtn.setAttribute('aria-pressed', hearted ? 'true' : 'false');
        heartBtn.innerHTML = hearted ? FONT_ICON_HEART_FILLED : FONT_ICON_HEART_OUTLINE;
      }
      const bmBtn = card.querySelector('[data-font-bookmark]');
      if (bmBtn) {
        const bm = isFontBookmarked(fid);
        bmBtn.classList.toggle('is-bookmarked', bm);
        bmBtn.setAttribute('aria-pressed', bm ? 'true' : 'false');
        bmBtn.innerHTML = bm ? FONT_ICON_BOOKMARK_FILLED : FONT_ICON_BOOKMARK_OUTLINE;
      }
    });
    return;
  }

  const prevScroll = preserveScroll ? listEl.scrollTop : 0;
  fbState.renderKey = nextKey;
  if (fbState.observer) {
    fbState.observer.disconnect();
    fbState.observer = null;
  }
  if (!matches.length) {
    listEl.innerHTML = '<div class="fl-empty-state"><div class="fl-empty-title">No matching fonts</div><div class="fl-empty-desc">Try a different font name or style keyword.</div></div>';
    return;
  }

  listEl.innerHTML = matches.map(f => {
    const isCur = f.id === activeId;
    const hearted = isFontHearted(f.id);
    const bookmarked = isFontBookmarked(f.id);
    const catName = FONT_CAT_LABELS[f.cat] || f.cat;
    return `
      <div class="fb-card ${isCur ? 'is-current' : ''} ${compact ? 'is-compact' : ''}" data-fb-font="${escapeHTML(f.id)}">
        <div class="fb-card-top">
          <div class="fb-card-meta">
            <span class="fb-card-name" style="${compact ? `font-family:${f.stack};` : ''}">${escapeHTML(f.label)}</span>
            <div style="display:inline-flex;align-items:center;gap:6px;min-width:0;">
              <span class="fb-card-cat">${escapeHTML(catName)}</span>
              <span class="fb-current-tag" style="${isCur ? '' : 'display:none;'}">Active</span>
            </div>
          </div>
          <div class="fb-card-actions">
            <button type="button" class="font-act-btn ${hearted ? 'is-hearted' : ''}" data-font-heart="${escapeHTML(f.id)}" title="${hearted ? 'Remove from Favourites' : 'Add to Favourites'}" aria-label="Favourite ${escapeHTML(f.label)}" aria-pressed="${hearted ? 'true' : 'false'}">${hearted ? FONT_ICON_HEART_FILLED : FONT_ICON_HEART_OUTLINE}</button>
            <button type="button" class="font-act-btn ${bookmarked ? 'is-bookmarked' : ''}" data-font-bookmark="${escapeHTML(f.id)}" title="${bookmarked ? 'Edit bookmarks' : 'Bookmark font'}" aria-label="Bookmark ${escapeHTML(f.label)}" aria-pressed="${bookmarked ? 'true' : 'false'}">${bookmarked ? FONT_ICON_BOOKMARK_FILLED : FONT_ICON_BOOKMARK_OUTLINE}</button>
          </div>
        </div>
        ${compact ? '' : `<div class="fb-specimen" style="font-family:${f.stack};">${escapeHTML(sample)}</div>`}
      </div>
    `;
  }).join('');

  if (preserveScroll) listEl.scrollTop = prevScroll;

  ensureGoogleFontsLoaded(matches.slice(0, 20), true);
  if (typeof IntersectionObserver !== 'undefined') {
    fbState.observer = new IntersectionObserver(entries => {
      const ids = [];
      for (const ent of entries) {
        if (ent.isIntersecting) {
          const fid = ent.target.dataset.fbFont;
          if (fid) ids.push(fid);
          fbState.observer.unobserve(ent.target);
        }
      }
      if (ids.length) ensureGoogleFontsLoaded(ids, false);
    }, { root: listEl, rootMargin: '280px 0px' });
    listEl.querySelectorAll('.fb-card').forEach(el => fbState.observer.observe(el));
  }
}

function openFontBrowser(triggerMode = 'auto', anchorEl = null) {
  const popup = $('#font-browser-popup');
  if (!popup) return;
  const hadOpenFontUI = isAnyFontUIOpen();
  closeFontDropdown();
  closeBookmarkPopover();
  if (!hadOpenFontUI || triggerMode !== 'keep' || !fontTargetContext) {
    fontTargetContext = captureFontTargetContext(triggerMode);
  }
  const wasOpen = popup.classList.contains('open');
  if (!wasOpen) {
    fbState.showSample = !isInlineFontEditingContext();
  }
  popup.classList.add('open');
  focusFontWindow(popup);
  if (!wasOpen) {
    positionWindowNear(popup, anchorEl, 70, 82);
  }
  renderFontBrowser({ preserveScroll: wasOpen, forceRebuild: !wasOpen });
  syncToolbarFontButtons();
}

function closeFontBrowser() {
  const popup = $('#font-browser-popup');
  if (popup) popup.classList.remove('open');
  syncToolbarFontButtons();
}

// =============================================================================
// 3. Font Library Draggable & Resizable Popup
// =============================================================================

const flState = {
  mode: 'browse', // 'browse' | 'bookmark'
  curFolderId: null, // null = library root (Unsorted + root folders)
  searchQuery: '',
  selectionMode: false,
  selectedKeys: new Set(),
  lastClickedKey: null,
  renamingFolderId: null,
  // Bookmark destination picker state
  bookmarkFontId: null,
  beforeBookmarkSnap: null,
  pendingUnsorted: false,
  pendingFolderIds: new Set()
};

function flPruneSelection() {
  const list = fontLibContainerItems(flState.curFolderId) || [];
  const valid = new Set(list.map(flItemKey));
  for (const k of Array.from(flState.selectedKeys)) {
    if (!valid.has(k)) flState.selectedKeys.delete(k);
  }
}

function getVisibleLibraryItems() {
  const list = fontLibContainerItems(flState.curFolderId) || [];
  const q = flState.searchQuery.trim().toLowerCase();
  if (!q) return list;
  return list.filter(it => {
    if (it.type === 'folder') {
      const f = fontLib.folders[it.id];
      return f && f.name.toLowerCase().includes(q);
    }
    const entry = FONT_MAP[it.fontId];
    return entry && entry.label.toLowerCase().includes(q);
  });
}

function renderFontLibrary({ preserveScroll = true } = {}) {
  const popup = $('#font-library-popup');
  const gridEl = $('#fl-grid');
  const wrapEl = $('#fl-grid-wrap');
  if (!popup || !gridEl || !wrapEl || !popup.classList.contains('open')) return;

  if (flState.curFolderId !== null && !fontLib.folders[flState.curFolderId]) {
    flState.curFolderId = null;
  }
  const prevScroll = preserveScroll ? wrapEl.scrollTop : 0;
  const isBookmarkMode = flState.mode === 'bookmark';

  // Header title & count
  const winTitle = $('#fl-win-title');
  const countBadge = $('#fl-count-badge');
  const curItems = fontLibContainerItems(flState.curFolderId) || [];
  const visibleItems = getVisibleLibraryItems();
  if (winTitle) {
    if (isBookmarkMode && flState.bookmarkFontId && FONT_MAP[flState.bookmarkFontId]) {
      winTitle.textContent = `Save "${FONT_MAP[flState.bookmarkFontId].label}"`;
    } else {
      winTitle.textContent = 'Font Library';
    }
  }
  if (countBadge) {
    countBadge.textContent = curItems.length ? `${curItems.length}` : '';
  }

  // Bookmark banner & footer
  const bmBanner = $('#fl-bookmark-banner');
  const bmFooter = $('#fl-bookmark-footer');
  if (bmBanner) bmBanner.classList.toggle('visible', isBookmarkMode);
  if (bmFooter) bmFooter.classList.toggle('visible', isBookmarkMode);
  if (isBookmarkMode && flState.bookmarkFontId && FONT_MAP[flState.bookmarkFontId]) {
    const bText = $('#fl-bm-banner-text');
    if (bText) bText.innerHTML = `Choose destinations for <strong>${escapeHTML(FONT_MAP[flState.bookmarkFontId].label)}</strong>`;
    const unsToggle = $('#fl-bm-unsorted-toggle');
    if (unsToggle) {
      unsToggle.classList.toggle('checked', flState.pendingUnsorted);
      unsToggle.textContent = flState.pendingUnsorted ? '✓ Unsorted' : '+ Unsorted';
    }
    const chipsEl = $('#fl-bm-chips');
    if (chipsEl) {
      const chips = [];
      if (flState.pendingUnsorted) {
        chips.push(`<span class="fl-bm-chip"><span>Unsorted</span><button type="button" data-bm-rm-dest="root" title="Remove">×</button></span>`);
      }
      for (const fid of flState.pendingFolderIds) {
        if (fontLib.folders[fid] && !fontLib.folders[fid].isFavourites) {
          chips.push(`<span class="fl-bm-chip"><span>${escapeHTML(getFolderPathString(fid))}</span><button type="button" data-bm-rm-dest="${escapeHTML(fid)}" title="Remove">×</button></span>`);
        }
      }
      chipsEl.innerHTML = chips.length
        ? chips.join('')
        : '<span style="font-size:11px;color:var(--ink-soft);">No destinations selected (saving will remove bookmarks)</span>';
    }
    const saveHereBtn = $('#fl-bm-save-here-btn');
    if (saveHereBtn) {
      const curFolder = flState.curFolderId ? fontLib.folders[flState.curFolderId] : null;
      if (curFolder && !curFolder.isFavourites) {
        const checked = flState.pendingFolderIds.has(curFolder.id);
        saveHereBtn.style.display = '';
        saveHereBtn.classList.toggle('active', checked);
        saveHereBtn.textContent = checked ? `✓ Saving in "${curFolder.name}"` : `+ Save in "${curFolder.name}"`;
      } else {
        saveHereBtn.style.display = 'none';
      }
    }
  }

  // Breadcrumbs
  const crumbsEl = $('#fl-breadcrumbs');
  if (crumbsEl) {
    const path = getFolderPath(flState.curFolderId);
    crumbsEl.innerHTML = path.map((seg, idx) => {
      const isLast = idx === path.length - 1;
      const crumbIdAttr = seg.id === null ? 'root' : escapeHTML(seg.id);
      const sep = idx > 0 ? '<span class="fl-crumb-sep">›</span>' : '';
      return `${sep}<button type="button" class="fl-crumb ${isLast ? 'is-current' : ''}" data-fl-crumb="${crumbIdAttr}">${escapeHTML(seg.name)}</button>`;
    }).join('');
  }

  // Toolbar controls
  const selBtn = $('#fl-btn-select-mode');
  if (selBtn) {
    selBtn.style.display = isBookmarkMode ? 'none' : '';
    selBtn.classList.toggle('active', flState.selectionMode);
  }
  const tbSep = $('#fl-tb-sep');
  if (tbSep) tbSep.style.display = isBookmarkMode ? 'none' : '';
  const undoBtn = $('#fl-btn-undo');
  const redoBtn = $('#fl-btn-redo');
  if (undoBtn) {
    undoBtn.style.display = isBookmarkMode ? 'none' : '';
    undoBtn.disabled = !canUndoFontLib();
  }
  if (redoBtn) {
    redoBtn.style.display = isBookmarkMode ? 'none' : '';
    redoBtn.disabled = !canRedoFontLib();
  }
  const binBtn = $('#fl-btn-bin');
  if (binBtn) {
    binBtn.style.display = isBookmarkMode ? 'none' : '';
    binBtn.classList.toggle('has-selection', flState.selectedKeys.size > 0);
  }
  const newFolderBtn = $('#fl-btn-new-folder');
  if (newFolderBtn) {
    const inFav = Boolean(flState.curFolderId && fontLib.folders[flState.curFolderId]?.isFavourites);
    newFolderBtn.disabled = inFav;
  }

  // Selection bar
  const selBar = $('#fl-sel-bar');
  const selCountEl = $('#fl-sel-count');
  const showSelBar = !isBookmarkMode && (flState.selectionMode || flState.selectedKeys.size > 0);
  if (selBar) selBar.classList.toggle('visible', showSelBar);
  if (selCountEl) selCountEl.textContent = `${flState.selectedKeys.size} selected`;

  // Empty states (distinct empty folder vs no search matches)
  const searchActive = Boolean(flState.searchQuery.trim());
  if (!visibleItems.length) {
    if (searchActive) {
      gridEl.innerHTML = `
        <div class="fl-empty-state" style="grid-column:1/-1;">
          <div class="fl-empty-title">No matches in this location</div>
          <div class="fl-empty-desc">No fonts or folders match “${escapeHTML(flState.searchQuery.trim())}”.</div>
          <button type="button" id="fl-clear-search-btn" class="fl-tb-btn">Clear search</button>
        </div>
      `;
    } else if (flState.curFolderId === null) {
      gridEl.innerHTML = `
        <div class="fl-empty-state" style="grid-column:1/-1;">
          <div class="fl-empty-title">Your Font Library is empty</div>
          <div class="fl-empty-desc">Heart or bookmark fonts from the font dropdown or Font Browser, or create folders to organise your collection.</div>
          ${isBookmarkMode ? '' : '<button type="button" id="fl-empty-open-browser" class="fl-btn-primary">Open Font Browser</button>'}
        </div>
      `;
    } else {
      const f = fontLib.folders[flState.curFolderId];
      gridEl.innerHTML = `
        <div class="fl-empty-state" style="grid-column:1/-1;">
          <div class="fl-empty-title">${escapeHTML(f?.name || 'Folder')} is empty</div>
          <div class="fl-empty-desc">${f?.isFavourites ? 'Heart any font to add it here automatically.' : 'Drag fonts here, bookmark fonts to this folder, or create a subfolder.'}</div>
        </div>
      `;
    }
    return;
  }

  // Collect fonts to ensure loaded for specimens & folder previews
  const fontsToLoad = [];
  const tilesHTML = visibleItems.map((it, idx) => {
    const key = flItemKey(it);
    const isSel = !isBookmarkMode && flState.selectedKeys.has(key);
    const isDragging = Boolean(flDrag?.active && flDrag.draggedKeys.includes(key));

    if (it.type === 'folder') {
      const f = fontLib.folders[it.id];
      if (!f) return '';
      const previewIds = getFolderRecentPreviewFonts(f.id, 4);
      previewIds.forEach(fid => fontsToLoad.push(fid));
      const cells = [];
      for (let i = 0; i < 4; i++) {
        const pFont = previewIds[i] ? FONT_MAP[previewIds[i]] : null;
        if (pFont) {
          cells.push(`<div class="fl-folder-mini" style="font-family:${pFont.stack};">Aa</div>`);
        } else {
          cells.push('<div class="fl-folder-mini empty"></div>');
        }
      }
      const isBmPickable = isBookmarkMode && !f.isFavourites;
      const isBmChecked = isBmPickable && flState.pendingFolderIds.has(f.id);
      const isRenaming = flState.renamingFolderId === f.id && !f.isFavourites;
      const tileClasses = [
        'fl-tile',
        isSel ? 'is-selected' : '',
        !isBookmarkMode && flState.selectionMode ? 'show-check' : '',
        isBmPickable ? 'is-bm-pickable' : '',
        isBmChecked ? 'is-bm-checked' : '',
        isDragging ? 'is-dragging' : ''
      ].filter(Boolean).join(' ');
      const count = countFolderEntries(f.id);
      return `
        <div class="${tileClasses}" data-fl-tile="${escapeHTML(key)}" data-item-type="folder" data-folder-id="${escapeHTML(f.id)}" data-tile-idx="${idx}">
          ${(isBmPickable || !isBookmarkMode) ? `<button type="button" class="fl-tile-check" data-fl-check="${escapeHTML(key)}" title="${isBmPickable ? 'Save to this folder' : 'Select'}">${FONT_ICON_CHECK}</button>` : ''}
          <div class="fl-tile-thumb" data-fl-folder-thumb="${escapeHTML(f.id)}" title="Open ${escapeHTML(f.name)}">
            <div class="fl-folder-thumb ${f.isFavourites ? 'is-fav-folder' : ''}">${cells.join('')}</div>
            ${f.isFavourites ? `<span class="fl-folder-fav-badge">${FONT_ICON_HEART_FILLED}</span>` : ''}
          </div>
          ${isRenaming
            ? `<input type="text" class="fl-tile-rename-input" data-fl-rename-input="${escapeHTML(f.id)}" value="${escapeHTML(f.name)}" aria-label="Rename folder" />`
            : `<div class="fl-tile-name" data-fl-folder-name="${escapeHTML(f.id)}" title="${f.isFavourites ? 'Favourites' : 'Click to select, double-click to rename'}">${escapeHTML(f.name)}</div>`}
          <div class="fl-tile-sub">${count} ${count === 1 ? 'item' : 'items'}</div>
        </div>
      `;
    }

    const entry = FONT_MAP[it.fontId];
    if (!entry) return '';
    fontsToLoad.push(entry.id);
    const activeFontId = !isBookmarkMode ? getCurrentActiveFontId() : null;
    const isCurFont = Boolean(activeFontId && entry.id === activeFontId);
    const tileClasses = [
      'fl-tile',
      isCurFont ? 'is-current' : '',
      isSel ? 'is-selected' : '',
      !isBookmarkMode && flState.selectionMode ? 'show-check' : '',
      isDragging ? 'is-dragging' : ''
    ].filter(Boolean).join(' ');
    return `
      <div class="${tileClasses}" data-fl-tile="${escapeHTML(key)}" data-item-type="font" data-font-id="${escapeHTML(entry.id)}" data-tile-idx="${idx}">
        ${!isBookmarkMode ? `<button type="button" class="fl-tile-check" data-fl-check="${escapeHTML(key)}" title="Select">${FONT_ICON_CHECK}</button>` : ''}
        <div class="fl-tile-thumb" data-fl-font-thumb="${escapeHTML(entry.id)}">
          <span class="fl-font-aa" style="font-family:${entry.stack};">Aa</span>
        </div>
        <div class="fl-tile-name" title="${escapeHTML(entry.label)}">${escapeHTML(entry.label)}</div>
      </div>
    `;
  }).join('');

  gridEl.innerHTML = tilesHTML;
  if (preserveScroll) wrapEl.scrollTop = prevScroll;
  if (fontsToLoad.length) ensureGoogleFontsLoaded(fontsToLoad, true);

  // Focus inline rename input if active
  if (flState.renamingFolderId) {
    const inp = gridEl.querySelector(`[data-fl-rename-input="${CSS.escape ? CSS.escape(flState.renamingFolderId) : flState.renamingFolderId}"]`);
    if (inp) {
      inp.focus();
      inp.select();
    }
  }
}

function openFontLibrary({ mode = 'browse', fontId = null, triggerMode = 'auto', anchorEl = null } = {}) {
  const popup = $('#font-library-popup');
  if (!popup) return;
  const hadOpenFontUI = isAnyFontUIOpen();
  closeFontDropdown();
  closeBookmarkPopover();
  closeFontLibCtxMenu();

  if (mode === 'browse' && (!hadOpenFontUI || triggerMode !== 'keep' || !fontTargetContext)) {
    fontTargetContext = captureFontTargetContext(triggerMode);
  }

  // If currently in bookmark mode and re-opened in browse mode, discard prior unconfirmed bookmark session
  if (flState.mode === 'bookmark' && mode === 'browse') {
    discardBookmarkSession();
  }

  flState.mode = mode;
  flState.renamingFolderId = null;
  flState.searchQuery = '';
  const searchInp = $('#fl-search-input');
  if (searchInp) searchInp.value = '';

  if (mode === 'bookmark' && fontId && FONT_MAP[fontId]) {
    flState.bookmarkFontId = fontId;
    flState.beforeBookmarkSnap = cloneFontLibContent();
    const existing = getFontBookmarkLocations(fontId);
    flState.pendingUnsorted = existing.unsorted;
    flState.pendingFolderIds = new Set(existing.folderIds);
    flState.curFolderId = null;
    flState.selectionMode = false;
    flState.selectedKeys.clear();
  } else {
    flState.bookmarkFontId = null;
    flState.beforeBookmarkSnap = null;
    flState.pendingUnsorted = false;
    flState.pendingFolderIds.clear();
  }

  const wasOpen = popup.classList.contains('open');
  popup.classList.add('open');
  focusFontWindow(popup);
  if (!wasOpen) {
    positionWindowNear(popup, anchorEl, Math.max(80, (typeof window !== 'undefined' ? window.innerWidth : 1280) - 400), 82);
  }
  renderFontLibrary({ preserveScroll: false });
  syncToolbarFontButtons();
}

function discardBookmarkSession() {
  if (flState.mode === 'bookmark' && flState.beforeBookmarkSnap) {
    restoreFontLibContent(flState.beforeBookmarkSnap);
    persistFontLib();
  }
  flState.mode = 'browse';
  flState.bookmarkFontId = null;
  flState.beforeBookmarkSnap = null;
  flState.pendingUnsorted = false;
  flState.pendingFolderIds.clear();
}

function flushActiveFolderRename() {
  if (!flState.renamingFolderId || typeof document === 'undefined') return;
  const fid = flState.renamingFolderId;
  const inp = $('#font-library-popup')?.querySelector('[data-fl-rename-input]');
  flState.renamingFolderId = null;
  if (inp) {
    renameFontFolder(fid, inp.value, { pushUndo: flState.mode !== 'bookmark' });
  }
}

function commitBookmarkSession() {
  if (flState.mode !== 'bookmark' || !flState.bookmarkFontId) return;
  flushActiveFolderRename();
  const fid = flState.bookmarkFontId;
  const preSnap = flState.beforeBookmarkSnap;
  const unsorted = flState.pendingUnsorted;
  const folderIds = Array.from(flState.pendingFolderIds);
  flState.mode = 'browse';
  flState.bookmarkFontId = null;
  flState.beforeBookmarkSnap = null;
  flState.pendingUnsorted = false;
  flState.pendingFolderIds.clear();
  setFontBookmarkLocations(fid, { unsorted, folderIds }, { pushUndo: true, preSnap });
  closeFontLibrary({ discardBookmark: false });
}

function closeFontLibrary({ discardBookmark = true } = {}) {
  if (flDrag) finishFlDrag(true);
  closeFontLibCtxMenu();
  if (discardBookmark && flState.mode === 'bookmark') {
    discardBookmarkSession();
    syncAllFontViews({ preserveScroll: true });
  }
  flState.renamingFolderId = null;
  const popup = $('#font-library-popup');
  if (popup) popup.classList.remove('open');
  syncToolbarFontButtons();
}

function syncToolbarFontButtons() {
  const bOpen = Boolean($('#font-browser-popup')?.classList.contains('open'));
  const lOpen = Boolean($('#font-library-popup')?.classList.contains('open'));
  $$('[data-open-font-browser]').forEach(btn => btn.classList.toggle('active', bOpen));
  $$('[data-open-font-library]').forEach(btn => btn.classList.toggle('active', lOpen));
}

function syncAllFontViews({ light = false, preserveScroll = true } = {}) {
  renderFontDropdown({ preserveScroll });
  renderBookmarkPopover();
  renderFontBrowser({ preserveScroll, forceRebuild: !light });
  renderFontLibrary({ preserveScroll });
  syncToolbarFontButtons();
}

// =============================================================================
// Font Library Context Menu
// =============================================================================

let flCtxKeys = [];

function closeFontLibCtxMenu() {
  const menu = $('#font-lib-ctx-menu');
  if (menu) menu.classList.remove('open');
  flCtxKeys = [];
}

function openFontLibCtxMenu(clientX, clientY, targetKey) {
  const menu = $('#font-lib-ctx-menu');
  if (!menu || flState.mode === 'bookmark') return;

  if (flState.selectedKeys.has(targetKey)) {
    flCtxKeys = Array.from(flState.selectedKeys);
  } else {
    flState.selectedKeys = new Set([targetKey]);
    flState.lastClickedKey = targetKey;
    flCtxKeys = [targetKey];
    renderFontLibrary({ preserveScroll: true });
  }

  const single = flCtxKeys.length === 1;
  const isFolder = single && flCtxKeys[0].startsWith('folder:');
  const isFont = single && flCtxKeys[0].startsWith('font:');
  const folder = isFolder ? fontLib.folders[flCtxKeys[0].slice(7)] : null;
  const inFav = Boolean(flState.curFolderId && fontLib.folders[flState.curFolderId]?.isFavourites);

  const items = [];
  if (isFolder && folder) {
    items.push(`<button type="button" class="fl-ctx-item" data-fl-ctx="open">Open folder</button>`);
    if (!folder.isFavourites) {
      items.push(`<button type="button" class="fl-ctx-item" data-fl-ctx="rename">Rename</button>`);
    }
  }
  if (isFont) {
    items.push(`<button type="button" class="fl-ctx-item" data-fl-ctx="apply">Apply font</button>`);
  }
  const removeLabel = single
    ? (inFav ? 'Remove from Favourites' : (isFolder ? 'Delete folder' : 'Remove from here'))
    : `Remove ${flCtxKeys.length} items`;
  items.push(`<button type="button" class="fl-ctx-item danger" data-fl-ctx="remove">${escapeHTML(removeLabel)}</button>`);

  menu.innerHTML = items.join('');
  menu.classList.add('open');
  const mw = menu.offsetWidth || 180;
  const mh = menu.offsetHeight || 110;
  menu.style.left = `${Math.max(8, Math.min(window.innerWidth - mw - 8, clientX))}px`;
  menu.style.top = `${Math.max(8, Math.min(window.innerHeight - mh - 8, clientY))}px`;
}

// =============================================================================
// Font Library Pointer Drag-and-Drop Engine (Reorder, Move, Group, Hover-Enter, Rollback)
// =============================================================================

let flDrag = null;

function clearFlDropHighlights() {
  $$('#font-library-popup .is-drop-into, #font-library-popup .is-drop-group, #font-library-popup .is-drop-before, #font-library-popup .is-drop-after, #font-library-popup .is-drag-over').forEach(el => {
    el.classList.remove('is-drop-into', 'is-drop-group', 'is-drop-before', 'is-drop-after', 'is-drag-over');
  });
}

function clearFlHoverTimers(d) {
  if (!d) return;
  if (d.hoverFolderTimer) { clearTimeout(d.hoverFolderTimer); d.hoverFolderTimer = 0; }
  d.hoverFolderId = null;
  if (d.hoverCrumbTimer) { clearTimeout(d.hoverCrumbTimer); d.hoverCrumbTimer = 0; }
  d.hoverCrumbId = undefined;
}

function updateFlDragGhost(d, clientX, clientY) {
  const ghost = $('#font-drag-ghost');
  if (!ghost) return;
  if (!d || !d.active) {
    ghost.classList.remove('visible');
    return;
  }
  const count = d.draggedKeys.length;
  let primaryLabel = '';
  const firstKey = d.draggedKeys[0];
  if (firstKey.startsWith('folder:')) {
    primaryLabel = fontLib.folders[firstKey.slice(7)]?.name || 'Folder';
  } else {
    primaryLabel = FONT_MAP[firstKey.slice(5)]?.label || 'Font';
  }

  let actionLabel = 'Drop outside to cancel';
  let actionCls = '';
  if (d.dropTarget) {
    const t = d.dropTarget;
    if (t.kind === 'bin') { actionLabel = 'Remove'; actionCls = 'is-remove'; }
    else if (t.kind === 'group') { actionLabel = 'Group into folder'; actionCls = 'is-group'; }
    else if (t.kind === 'into-folder') {
      const fn = fontLib.folders[t.folderId]?.name || 'folder';
      actionLabel = `Move into ${fn}`;
      actionCls = 'is-move';
    } else if (t.kind === 'crumb') {
      const fn = t.folderId === null ? 'Library' : (fontLib.folders[t.folderId]?.name || 'folder');
      actionLabel = `Move to ${fn}`;
      actionCls = 'is-move';
    } else if (t.kind === 'reorder') {
      actionLabel = t.containerId === d.sourceFolderId ? 'Reorder' : 'Move here';
      actionCls = 'is-move';
    }
  }

  ghost.innerHTML = `
    <span>${escapeHTML(primaryLabel)}</span>
    ${count > 1 ? `<span class="fdg-badge">${count}</span>` : ''}
    <span class="fdg-action ${actionCls}">${escapeHTML(actionLabel)}</span>
  `;
  ghost.classList.add('visible');
  ghost.style.transform = `translate3d(${Math.round(clientX + 14)}px, ${Math.round(clientY + 14)}px, 0)`;
}

function evaluateFlDropTarget(d, clientX, clientY) {
  clearFlDropHighlights();
  d.dropTarget = null;

  const popup = $('#font-library-popup');
  if (!popup || !popup.classList.contains('open')) {
    clearFlHoverTimers(d);
    updateFlDragGhost(d, clientX, clientY);
    return;
  }

  const elUnder = document.elementFromPoint(clientX, clientY);
  if (!elUnder || !popup.contains(elUnder)) {
    clearFlHoverTimers(d);
    updateFlDragGhost(d, clientX, clientY);
    return;
  }

  // 1. Bin button
  const binBtn = elUnder.closest('#fl-btn-bin');
  if (binBtn) {
    clearFlHoverTimers(d);
    binBtn.classList.add('is-drag-over');
    d.dropTarget = { kind: 'bin' };
    updateFlDragGhost(d, clientX, clientY);
    return;
  }

  // 2. Breadcrumb ancestor
  const crumbBtn = elUnder.closest('[data-fl-crumb]');
  if (crumbBtn) {
    const rawId = crumbBtn.dataset.flCrumb;
    const destId = rawId === 'root' ? null : rawId;
    if (d.hoverFolderTimer) { clearTimeout(d.hoverFolderTimer); d.hoverFolderTimer = 0; d.hoverFolderId = null; }
    const validMove = destId !== d.sourceFolderId && canMoveKeysIntoFolder(d.draggedKeys, destId);
    if (validMove) {
      crumbBtn.classList.add('is-drag-over');
      d.dropTarget = { kind: 'crumb', folderId: destId, crumbEl: crumbBtn };
    }
    if (destId !== flState.curFolderId && d.hoverCrumbId !== destId) {
      if (d.hoverCrumbTimer) clearTimeout(d.hoverCrumbTimer);
      d.hoverCrumbId = destId;
      d.hoverCrumbTimer = setTimeout(() => {
        if (!flDrag || !flDrag.active) return;
        flState.curFolderId = destId;
        renderFontLibrary({ preserveScroll: false });
        evaluateFlDropTarget(flDrag, flDrag.lastClientX, flDrag.lastClientY);
      }, 550);
    }
    updateFlDragGhost(d, clientX, clientY);
    return;
  }
  if (d.hoverCrumbTimer) { clearTimeout(d.hoverCrumbTimer); d.hoverCrumbTimer = 0; d.hoverCrumbId = undefined; }

  // 3. Tile inside grid
  const tileEl = elUnder.closest('[data-fl-tile]');
  const gridWrap = $('#fl-grid-wrap');
  const curItems = fontLibContainerItems(flState.curFolderId) || [];
  const visibleItems = getVisibleLibraryItems();
  const isSearchFiltered = Boolean(flState.searchQuery.trim());

  if (tileEl && gridWrap?.contains(tileEl)) {
    const targetKey = tileEl.dataset.flTile;
    const itemType = tileEl.dataset.itemType;
    const isSelf = d.draggedKeys.includes(targetKey);
    const rect = tileEl.getBoundingClientRect();
    const relX = (clientX - rect.left) / Math.max(1, rect.width);

    // Map visible tile index back to actual container index
    const visIdx = Number(tileEl.dataset.tileIdx);
    const visItem = visibleItems[visIdx];
    const actualIdx = visItem ? curItems.findIndex(x => flItemKey(x) === flItemKey(visItem)) : -1;

    // Middle zone: into-folder OR group-fonts
    if (!isSelf && relX >= 0.24 && relX <= 0.76) {
      if (itemType === 'folder') {
        const fid = tileEl.dataset.folderId;
        if (canMoveKeysIntoFolder(d.draggedKeys, fid)) {
          tileEl.classList.add('is-drop-into');
          d.dropTarget = { kind: 'into-folder', folderId: fid, tileEl };
          // Arm hover-to-enter folder mid-drag
          if (d.hoverFolderId !== fid) {
            if (d.hoverFolderTimer) clearTimeout(d.hoverFolderTimer);
            d.hoverFolderId = fid;
            d.hoverFolderTimer = setTimeout(() => {
              if (!flDrag || !flDrag.active) return;
              if (!canMoveKeysIntoFolder(flDrag.draggedKeys, fid)) return;
              flState.curFolderId = fid;
              renderFontLibrary({ preserveScroll: false });
              evaluateFlDropTarget(flDrag, flDrag.lastClientX, flDrag.lastClientY);
            }, 650);
          }
          updateFlDragGhost(d, clientX, clientY);
          return;
        }
      } else if (
        itemType === 'font' &&
        d.draggedKeys.length === 1 &&
        d.draggedKeys[0].startsWith('font:') &&
        !(flState.curFolderId && fontLib.folders[flState.curFolderId]?.isFavourites)
      ) {
        if (d.hoverFolderTimer) { clearTimeout(d.hoverFolderTimer); d.hoverFolderTimer = 0; d.hoverFolderId = null; }
        tileEl.classList.add('is-drop-group');
        d.dropTarget = { kind: 'group', containerId: flState.curFolderId, targetFontId: tileEl.dataset.fontId, tileEl };
        updateFlDragGhost(d, clientX, clientY);
        return;
      }
    }

    if (d.hoverFolderTimer) { clearTimeout(d.hoverFolderTimer); d.hoverFolderTimer = 0; d.hoverFolderId = null; }

    // Edge zones (or fallback): reorder before/after tile
    if (!isSearchFiltered && actualIdx >= 0 && canMoveKeysIntoFolder(d.draggedKeys, flState.curFolderId)) {
      const side = relX < 0.5 ? 'before' : 'after';
      const beforeIndex = side === 'before' ? actualIdx : actualIdx + 1;
      tileEl.classList.add(side === 'before' ? 'is-drop-before' : 'is-drop-after');
      d.dropTarget = { kind: 'reorder', containerId: flState.curFolderId, beforeIndex, tileEl, side };
    }
    updateFlDragGhost(d, clientX, clientY);
    return;
  }

  if (d.hoverFolderTimer) { clearTimeout(d.hoverFolderTimer); d.hoverFolderTimer = 0; d.hoverFolderId = null; }

  // 4. Whitespace inside grid wrap (append to end of current folder)
  if (gridWrap && gridWrap.contains(elUnder) && canMoveKeysIntoFolder(d.draggedKeys, flState.curFolderId)) {
    d.dropTarget = { kind: 'reorder', containerId: flState.curFolderId, beforeIndex: curItems.length };
  }

  updateFlDragGhost(d, clientX, clientY);
}

function tickFlAutoScroll() {
  if (!flDrag || !flDrag.active) return;
  const wrap = $('#fl-grid-wrap');
  if (wrap) {
    const r = wrap.getBoundingClientRect();
    const edge = 36;
    const y = flDrag.lastClientY;
    if (flDrag.lastClientX >= r.left && flDrag.lastClientX <= r.right) {
      if (y >= r.top && y < r.top + edge) {
        wrap.scrollTop -= Math.ceil(((r.top + edge - y) / edge) * 10);
      } else if (y <= r.bottom && y > r.bottom - edge) {
        wrap.scrollTop += Math.ceil(((y - (r.bottom - edge)) / edge) * 10);
      }
    }
  }
  flDrag.autoScrollRaf = requestAnimationFrame(tickFlAutoScroll);
}

function finishFlDrag(cancel = false) {
  if (!flDrag) return;
  const d = flDrag;
  flDrag = null;
  clearFlHoverTimers(d);
  if (d.autoScrollRaf) cancelAnimationFrame(d.autoScrollRaf);
  clearFlDropHighlights();
  updateFlDragGhost(null, 0, 0);

  if (!d.active) return;
  markFontGestureDone();

  const shouldCancel = cancel || !d.dropTarget;
  if (shouldCancel) {
    // Restore exact starting folder, arrangement, selection, and scroll position
    restoreFontLibContent(d.originSnapshot);
    flState.curFolderId = d.originFolderId;
    flState.selectedKeys = new Set(d.originSelection);
    renderFontLibrary({ preserveScroll: false });
    const wrap = $('#fl-grid-wrap');
    if (wrap) wrap.scrollTop = d.originScrollTop;
    return;
  }

  const t = d.dropTarget;
  if (t.kind === 'bin') {
    removeFontLibItems(d.sourceFolderId, d.draggedKeys, { pushUndo: true });
    flState.selectedKeys.clear();
  } else if (t.kind === 'group') {
    const createdFolderId = reorderOrMoveFontLibItems(d.sourceFolderId, d.draggedKeys, t, { pushUndo: true });
    flState.selectedKeys.clear();
    if (typeof createdFolderId === 'string') {
      flState.renamingFolderId = createdFolderId;
      renderFontLibrary({ preserveScroll: true });
    }
  } else {
    reorderOrMoveFontLibItems(d.sourceFolderId, d.draggedKeys, t, { pushUndo: true });
    flState.selectedKeys.clear();
  }
  renderFontLibrary({ preserveScroll: true });
}

// =============================================================================
// Global Outside-Click & Keyboard Handling for Font System
// =============================================================================

function handleFontSystemOutsideClick(e) {
  if (flJustFinishedGesture) return;
  const t = e.target;

  // Context menu
  if ($('#font-lib-ctx-menu')?.classList.contains('open') && !t.closest('#font-lib-ctx-menu')) {
    closeFontLibCtxMenu();
  }

  // Bookmark chooser popover
  if ($('#font-bookmark-popover')?.classList.contains('open') && !t.closest('#font-bookmark-popover, [data-font-bookmark]')) {
    closeBookmarkPopover();
  }

  // Font dropdown
  if ($('#font-dropdown')?.classList.contains('open') && !t.closest('#font-dropdown, #font-bookmark-popover, #btn-font-trigger, #card-font-trigger, #sel-tb-font, #sel-font-drawer')) {
    closeFontDropdown();
  }

  // Font Library dismisses on outside click and discards unconfirmed bookmark changes
  if (
    $('#font-library-popup')?.classList.contains('open') &&
    !t.closest('#font-library-popup, #font-lib-ctx-menu, #font-bookmark-popover, [data-open-font-library], #font-dd-open-library, #fb-open-library-btn')
  ) {
    closeFontLibrary({ discardBookmark: true });
  }
}

function handleFontSystemKeydown(e) {
  const ae = document.activeElement;
  const inInput = Boolean(ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName));

  // 1. Escape cancels active popup move or resize, restoring previous position & size
  if (e.key === 'Escape' && fontWinGesture) {
    e.preventDefault();
    e.stopPropagation();
    cancelFontWindowGesture();
    return true;
  }

  // 2. Escape cancels active Library tile drag, restoring exact starting folder, arrangement & scroll
  if (e.key === 'Escape' && flDrag?.active) {
    e.preventDefault();
    e.stopPropagation();
    finishFlDrag(true);
    return true;
  }

  // 3. Preserve native editing shortcuts inside search / sample / rename inputs
  if (inInput && ae.closest('#font-library-popup, #font-browser-popup, #font-dropdown, #font-bookmark-popover')) {
    if (e.key === 'Escape') {
      if (ae.hasAttribute('data-fl-rename-input')) {
        e.preventDefault();
        e.stopPropagation();
        flState.renamingFolderId = null;
        renderFontLibrary({ preserveScroll: true });
        return true;
      }
      ae.blur();
      return true;
    }
    return false;
  }

  const libOpen = Boolean($('#font-library-popup')?.classList.contains('open'));
  const browserOpen = Boolean($('#font-browser-popup')?.classList.contains('open'));
  const ddOpen = Boolean($('#font-dropdown')?.classList.contains('open'));
  const bmOpen = Boolean($('#font-bookmark-popover')?.classList.contains('open'));

  const mod = e.metaKey || e.ctrlKey;

  // 4. Font Library dedicated shortcuts (strictly separate from document Undo/Redo)
  if (libOpen && (!browserOpen || $('#font-library-popup')?.classList.contains('is-focused'))) {
    if (flState.mode === 'browse') {
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) redoFontLib();
        else undoFontLib();
        return true;
      }
      if ((e.ctrlKey && e.key.toLowerCase() === 'y') || (e.metaKey && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        e.stopPropagation();
        redoFontLib();
        return true;
      }
      if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        e.stopPropagation();
        const vis = getVisibleLibraryItems();
        flState.selectedKeys = new Set(vis.map(flItemKey));
        if (flState.selectedKeys.size) flState.selectionMode = true;
        renderFontLibrary({ preserveScroll: true });
        return true;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && flState.selectedKeys.size > 0) {
        e.preventDefault();
        e.stopPropagation();
        const keys = Array.from(flState.selectedKeys);
        flState.selectedKeys.clear();
        removeFontLibItems(flState.curFolderId, keys, { pushUndo: true });
        return true;
      }
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if ($('#font-lib-ctx-menu')?.classList.contains('open')) {
        closeFontLibCtxMenu();
        return true;
      }
      if (flState.mode === 'browse' && (flState.selectionMode || flState.selectedKeys.size > 0)) {
        flState.selectionMode = false;
        flState.selectedKeys.clear();
        renderFontLibrary({ preserveScroll: true });
        return true;
      }
      closeFontLibrary({ discardBookmark: true });
      return true;
    }
  }

  if (e.key === 'Escape') {
    if (bmOpen) { e.preventDefault(); e.stopPropagation(); closeBookmarkPopover(); return true; }
    if (ddOpen) { e.preventDefault(); e.stopPropagation(); closeFontDropdown(); return true; }
    if (browserOpen) { e.preventDefault(); e.stopPropagation(); closeFontBrowser(); return true; }
  }

  return false;
}

// =============================================================================
// Wire DOM Event Listeners for Dropdown, Bookmark Chooser, Browser & Library
// =============================================================================

if (typeof document !== 'undefined') {
  // #text-menu (Whole-map Typography — ALWAYS targets 'map')
  const textMenuEl = $('#text-menu');
  if (textMenuEl) {
    textMenuEl.addEventListener('mousedown', e => {
      if (e.target.closest('input, select')) return;
      if (e.target.closest('[data-open-font-dropdown], [data-open-font-browser], [data-open-font-library]')) {
        e.preventDefault();
      }
    });
  }

  const btnFontTrigger = $('#btn-font-trigger');
  if (btnFontTrigger) {
    btnFontTrigger.addEventListener('click', e => {
      e.stopPropagation();
      panelTargetMode = 'map';
      openFontDropdown('map', btnFontTrigger);
    });
  }
  const btnFontBrowser = $('#btn-font-browser');
  if (btnFontBrowser) {
    btnFontBrowser.addEventListener('click', e => {
      e.stopPropagation();
      panelTargetMode = 'map';
      openFontBrowser('map', btnFontBrowser);
    });
  }
  const btnFontLibrary = $('#btn-font-library');
  if (btnFontLibrary) {
    btnFontLibrary.addEventListener('click', e => {
      e.stopPropagation();
      panelTargetMode = 'map';
      openFontLibrary({ mode: 'browse', triggerMode: 'map', anchorEl: btnFontLibrary });
    });
  }

  // #card-text-menu (Card Typography — ALWAYS targets 'card' / cardTypoScope)
  const cardTextMenuEl = $('#card-text-menu');
  if (cardTextMenuEl) {
    cardTextMenuEl.addEventListener('mousedown', e => {
      if (e.target.closest('input, select')) return;
      if (e.target.closest('[data-open-font-dropdown], [data-open-font-browser], [data-open-font-library]')) {
        e.preventDefault();
      }
    });
  }

  const cardFontTrigger = $('#card-font-trigger');
  if (cardFontTrigger) {
    cardFontTrigger.addEventListener('click', e => {
      e.stopPropagation();
      panelTargetMode = 'card';
      openFontDropdown('card', cardFontTrigger);
    });
  }
  const cardFontBrowser = $('#card-font-browser');
  if (cardFontBrowser) {
    cardFontBrowser.addEventListener('click', e => {
      e.stopPropagation();
      panelTargetMode = 'card';
      openFontBrowser('card', cardFontBrowser);
    });
  }
  const cardFontLibrary = $('#card-font-library');
  if (cardFontLibrary) {
    cardFontLibrary.addEventListener('click', e => {
      e.stopPropagation();
      panelTargetMode = 'card';
      openFontLibrary({ mode: 'browse', triggerMode: 'card', anchorEl: cardFontLibrary });
    });
  }

  // Font Dropdown interactions
  const fontDdEl = $('#font-dropdown');
  if (fontDdEl) {
    fontDdEl.addEventListener('mousedown', e => {
      if (!e.target.closest('input')) e.preventDefault();
    });
    const fontDdSearch = $('#font-dd-search');
    const fontDdSearchClear = $('#font-dd-search-clear');
    if (fontDdSearch) {
      fontDdSearch.addEventListener('input', () => {
        renderFontDropdown({ preserveScroll: false });
        if (fontDropdownAnchorEl) positionPopupAnchored(fontDdEl, fontDropdownAnchorEl, 'below');
      });
      fontDdSearch.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          if (fontDdSearch.value) {
            fontDdSearch.value = '';
            renderFontDropdown({ preserveScroll: false });
            if (fontDropdownAnchorEl) positionPopupAnchored(fontDdEl, fontDropdownAnchorEl, 'below');
          } else {
            fontDdSearch.blur();
            closeFontDropdown();
            const fd = $('#sel-font-drawer');
            if (fd) fd.classList.remove('is-open');
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const firstRow = fontDdEl.querySelector('[data-dd-font]');
          if (firstRow) {
            applyFontToTarget(firstRow.dataset.ddFont);
            if (fontDdEl.dataset.ownerDrawer !== 'sel-font-drawer') {
              closeFontDropdown();
            }
          }
        }
      });
    }
    if (fontDdSearchClear) {
      fontDdSearchClear.addEventListener('click', e => {
        e.stopPropagation();
        if (fontDdSearch) {
          fontDdSearch.value = '';
          fontDdSearch.focus({ preventScroll: true });
        }
        renderFontDropdown({ preserveScroll: false });
        if (fontDropdownAnchorEl) positionPopupAnchored(fontDdEl, fontDropdownAnchorEl, 'below');
      });
    }
    fontDdEl.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('#font-dd-search, #font-dd-search-clear')) return;
      const heartBtn = e.target.closest('[data-font-heart]');
      if (heartBtn) {
        toggleFontHeart(heartBtn.dataset.fontHeart);
        return;
      }
      const bmBtn = e.target.closest('[data-font-bookmark]');
      if (bmBtn) {
        openBookmarkPopover(bmBtn.dataset.fontBookmark, bmBtn);
        return;
      }
      const row = e.target.closest('[data-dd-font]');
      if (row) {
        const ownedByDrawer = fontDdEl.dataset.ownerDrawer === 'sel-font-drawer';
        const drawer = ownedByDrawer ? $('#sel-font-drawer') : null;
        applyFontToTarget(row.dataset.ddFont);
        if (ownedByDrawer && drawer) {
          const inlineInput = $('#sel-tb-font-input');
          const ddSearch = $('#font-dd-search');
          if (ddSearch && ddSearch.value) {
            ddSearch.value = '';
            renderFontDropdown({ preserveScroll: false });
          }
          if (inlineInput && document.activeElement === inlineInput) {
            inlineInput.blur();
          }
          const pickedEntry = FONT_MAP[row.dataset.ddFont];
          if (pickedEntry) updateSelectionFontTriggerLabel(pickedEntry, { force: true });
          if (textSelBar && textSelBar.classList.contains('open')) {
            syncToolbarHomePosition({ animate: true });
          }
          positionPopupAnchored(fontDdEl, drawer, 'below');
        } else {
          closeFontDropdown();
        }
        return;
      }
      if (e.target.closest('#font-dd-open-browser')) {
        const anchor = fontDropdownAnchorEl || $('#btn-font-browser');
        const fd = $('#sel-font-drawer');
        if (fd) fd.classList.remove('is-open');
        openFontBrowser('keep', anchor);
        return;
      }
      if (e.target.closest('#font-dd-open-library')) {
        const anchor = fontDropdownAnchorEl || $('#btn-font-library');
        const fd = $('#sel-font-drawer');
        if (fd) fd.classList.remove('is-open');
        openFontLibrary({ mode: 'browse', triggerMode: 'keep', anchorEl: anchor });
      }
    });
  }

  // Bookmark Chooser Popover interactions
  const bmPopEl = $('#font-bookmark-popover');
  if (bmPopEl) {
    bmPopEl.addEventListener('mousedown', e => e.preventDefault());
    bmPopEl.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('#fbm-close-btn')) {
        closeBookmarkPopover();
        return;
      }
      const rmLoc = e.target.closest('[data-fbm-remove-loc]');
      if (rmLoc && bookmarkPopoverFontId) {
        const locId = rmLoc.dataset.fbmRemoveLoc;
        const containerId = locId === 'root' ? null : locId;
        removeFontLibItems(containerId, [`font:${bookmarkPopoverFontId}`], { pushUndo: true });
        renderBookmarkPopover();
        return;
      }
      if (e.target.closest('#fbm-unsorted-btn') && bookmarkPopoverFontId) {
        const added = saveFontToUnsorted(bookmarkPopoverFontId, { toggle: true, pushUndo: true });
        renderBookmarkPopover();
        toast(added ? 'Saved to Unsorted' : 'Removed from Unsorted');
        return;
      }
      if (e.target.closest('#fbm-choose-folders-btn') && bookmarkPopoverFontId) {
        const fid = bookmarkPopoverFontId;
        const anchor = bmPopEl;
        closeBookmarkPopover();
        openFontLibrary({ mode: 'bookmark', fontId: fid, triggerMode: 'keep', anchorEl: anchor });
      }
    });
  }

  // Font Browser Popup interactions
  const fbPopup = $('#font-browser-popup');
  if (fbPopup) {
    fbPopup.addEventListener('mousedown', e => {
      if (e.target.closest('input, textarea')) return;
      e.preventDefault();
    });
    fbPopup.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('#btn-close-font-browser')) {
        closeFontBrowser();
        return;
      }
      if (e.target.closest('#fb-open-library-btn')) {
        openFontLibrary({ mode: 'browse', triggerMode: 'keep', anchorEl: e.target.closest('#fb-open-library-btn') });
        return;
      }
      if (e.target.closest('#fb-toggle-sample-btn')) {
        fbState.showSample = !fbState.showSample;
        renderFontBrowser({ preserveScroll: true, forceRebuild: true });
        if (fbState.showSample) {
          const inp = $('#fb-sample-input');
          if (inp) { inp.focus(); inp.select(); }
        }
        return;
      }
      const catBtn = e.target.closest('[data-fb-cat]');
      if (catBtn) {
        fbState.cat = catBtn.dataset.fbCat;
        $$('#fb-cats .font-cat-btn').forEach(b => b.classList.toggle('active', b === catBtn));
        renderFontBrowser({ preserveScroll: false, forceRebuild: true });
        return;
      }
      const heartBtn = e.target.closest('[data-font-heart]');
      if (heartBtn) {
        toggleFontHeart(heartBtn.dataset.fontHeart);
        return;
      }
      const bmBtn = e.target.closest('[data-font-bookmark]');
      if (bmBtn) {
        openBookmarkPopover(bmBtn.dataset.fontBookmark, bmBtn);
        return;
      }
      const card = e.target.closest('.fb-card[data-fb-font]');
      if (card) {
        applyFontToTarget(card.dataset.fbFont);
      }
    });
  }

  const fbSearchInp = $('#fb-search-input');
  if (fbSearchInp) {
    fbSearchInp.addEventListener('input', e => {
      fbState.query = e.target.value;
      renderFontBrowser({ preserveScroll: false, forceRebuild: true });
    });
  }
  const fbSampleInp = $('#fb-sample-input');
  if (fbSampleInp) {
    fbSampleInp.addEventListener('input', e => {
      fbState.sampleText = e.target.value;
      renderFontBrowser({ preserveScroll: true, forceRebuild: false });
    });
  }

  // Font Library Popup interactions
  const flPopup = $('#font-library-popup');
  if (flPopup) {
    flPopup.addEventListener('mousedown', e => {
      if (e.target.closest('input, textarea')) return;
      e.preventDefault();
    });

    flPopup.addEventListener('click', e => {
      e.stopPropagation();
      if (flJustFinishedGesture) return;

      if (e.target.closest('#btn-close-font-library')) {
        closeFontLibrary({ discardBookmark: true });
        return;
      }
      if (e.target.closest('#fl-open-browser-btn') || e.target.closest('#fl-empty-open-browser')) {
        openFontBrowser('keep', e.target.closest('button'));
        return;
      }
      if (e.target.closest('#fl-clear-search-btn')) {
        flState.searchQuery = '';
        const inp = $('#fl-search-input');
        if (inp) inp.value = '';
        renderFontLibrary({ preserveScroll: false });
        return;
      }

      // Breadcrumb navigation
      const crumb = e.target.closest('[data-fl-crumb]');
      if (crumb) {
        flushActiveFolderRename();
        const dest = crumb.dataset.flCrumb === 'root' ? null : crumb.dataset.flCrumb;
        if (dest !== flState.curFolderId) {
          flState.curFolderId = dest;
          flState.selectedKeys.clear();
          renderFontLibrary({ preserveScroll: false });
        }
        return;
      }

      // Toolbar buttons
      if (e.target.closest('#fl-btn-new-folder')) {
        flushActiveFolderRename();
        const isBm = flState.mode === 'bookmark';
        const fid = createFontFolder('New folder', flState.curFolderId, { pushUndo: !isBm });
        if (isBm) flState.pendingFolderIds.add(fid);
        flState.renamingFolderId = fid;
        renderFontLibrary({ preserveScroll: true });
        return;
      }
      if (e.target.closest('#fl-btn-select-mode')) {
        flState.selectionMode = !flState.selectionMode;
        if (!flState.selectionMode) flState.selectedKeys.clear();
        renderFontLibrary({ preserveScroll: true });
        return;
      }
      if (e.target.closest('#fl-btn-undo')) { undoFontLib(); return; }
      if (e.target.closest('#fl-btn-redo')) { redoFontLib(); return; }
      if (e.target.closest('#fl-btn-bin') || e.target.closest('#fl-sel-remove-btn')) {
        if (flState.selectedKeys.size > 0) {
          const keys = Array.from(flState.selectedKeys);
          flState.selectedKeys.clear();
          removeFontLibItems(flState.curFolderId, keys, { pushUndo: true });
        }
        return;
      }
      if (e.target.closest('#fl-sel-all-btn')) {
        flState.selectedKeys = new Set(getVisibleLibraryItems().map(flItemKey));
        renderFontLibrary({ preserveScroll: true });
        return;
      }
      if (e.target.closest('#fl-sel-clear-btn')) {
        flState.selectionMode = false;
        flState.selectedKeys.clear();
        renderFontLibrary({ preserveScroll: true });
        return;
      }

      // Bookmark mode controls
      if (e.target.closest('#fl-bm-unsorted-toggle')) {
        flState.pendingUnsorted = !flState.pendingUnsorted;
        renderFontLibrary({ preserveScroll: true });
        return;
      }
      const rmDest = e.target.closest('[data-bm-rm-dest]');
      if (rmDest) {
        const dest = rmDest.dataset.bmRmDest;
        if (dest === 'root') flState.pendingUnsorted = false;
        else flState.pendingFolderIds.delete(dest);
        renderFontLibrary({ preserveScroll: true });
        return;
      }
      if (e.target.closest('#fl-bm-save-here-btn') && flState.curFolderId) {
        if (flState.pendingFolderIds.has(flState.curFolderId)) flState.pendingFolderIds.delete(flState.curFolderId);
        else flState.pendingFolderIds.add(flState.curFolderId);
        renderFontLibrary({ preserveScroll: true });
        return;
      }
      if (e.target.closest('#fl-bm-cancel-btn')) {
        closeFontLibrary({ discardBookmark: true });
        return;
      }
      if (e.target.closest('#fl-bm-confirm-btn')) {
        commitBookmarkSession();
        return;
      }

      // Tile interactions
      const tile = e.target.closest('[data-fl-tile]');
      if (!tile) {
        if (flState.selectedKeys.size > 0 && !e.target.closest('.fl-toolbar, .fl-sel-bar')) {
          flState.selectedKeys.clear();
          renderFontLibrary({ preserveScroll: true });
        }
        return;
      }
      if (e.target.closest('[data-fl-rename-input]')) return;

      const key = tile.dataset.flTile;
      const itemType = tile.dataset.itemType;

      // Bookmark destination-picker mode: NEVER applies a font!
      if (flState.mode === 'bookmark') {
        if (itemType === 'folder') {
          const fid = tile.dataset.folderId;
          const folder = fontLib.folders[fid];
          if (!folder) return;
          if (e.target.closest('[data-fl-check]') || e.target.closest('[data-fl-folder-name]')) {
            if (!folder.isFavourites) {
              if (flState.pendingFolderIds.has(fid)) flState.pendingFolderIds.delete(fid);
              else flState.pendingFolderIds.add(fid);
              renderFontLibrary({ preserveScroll: true });
            }
            return;
          }
          // Clicking folder thumbnail navigates inside to explore subfolders
          flState.curFolderId = fid;
          renderFontLibrary({ preserveScroll: false });
        }
        return;
      }

      // Ordinary Browse Mode: checkbox or modifier multi-select
      const mod = e.metaKey || e.ctrlKey;
      const clickedCheck = Boolean(e.target.closest('[data-fl-check]'));
      if (clickedCheck || mod || e.shiftKey || flState.selectionMode) {
        if (e.shiftKey && flState.lastClickedKey) {
          const visKeys = getVisibleLibraryItems().map(flItemKey);
          const a = visKeys.indexOf(flState.lastClickedKey);
          const b = visKeys.indexOf(key);
          if (a >= 0 && b >= 0) {
            const [lo, hi] = a < b ? [a, b] : [b, a];
            if (!mod) flState.selectedKeys.clear();
            for (let i = lo; i <= hi; i++) flState.selectedKeys.add(visKeys[i]);
          } else {
            flState.selectedKeys.add(key);
          }
        } else if (clickedCheck || mod || flState.selectionMode) {
          if (flState.selectedKeys.has(key)) flState.selectedKeys.delete(key);
          else flState.selectedKeys.add(key);
          flState.lastClickedKey = key;
        }
        renderFontLibrary({ preserveScroll: true });
        return;
      }

      // Folder tile: clicking thumbnail opens folder; clicking folder name selects it
      if (itemType === 'folder') {
        const fid = tile.dataset.folderId;
        if (e.target.closest('[data-fl-folder-name]')) {
          flState.selectedKeys = new Set([key]);
          flState.lastClickedKey = key;
          renderFontLibrary({ preserveScroll: true });
          return;
        }
        flState.curFolderId = fid;
        flState.selectedKeys.clear();
        flState.renamingFolderId = null;
        renderFontLibrary({ preserveScroll: false });
        return;
      }

      // Font tile in ordinary mode: applies font live so user can flick through fonts effortlessly
      if (itemType === 'font') {
        const fid = tile.dataset.fontId;
        applyFontToTarget(fid);
      }
    });

    // Double-click folder name to rename in place
    flPopup.addEventListener('dblclick', e => {
      const nameEl = e.target.closest('[data-fl-folder-name]');
      if (!nameEl) return;
      const fid = nameEl.dataset.flFolderName;
      const folder = fontLib.folders[fid];
      if (!folder || folder.isFavourites) return;
      e.stopPropagation();
      flState.renamingFolderId = fid;
      renderFontLibrary({ preserveScroll: true });
    });

    // Inline rename commit (Enter / blur) and cancel (Escape)
    flPopup.addEventListener('keydown', e => {
      const inp = e.target.closest?.('[data-fl-rename-input]');
      if (!inp) return;
      e.stopPropagation();
      const fid = inp.dataset.flRenameInput;
      if (e.key === 'Enter') {
        e.preventDefault();
        const val = inp.value;
        flState.renamingFolderId = null;
        renameFontFolder(fid, val, { pushUndo: flState.mode !== 'bookmark' });
        renderFontLibrary({ preserveScroll: true });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        flState.renamingFolderId = null;
        renderFontLibrary({ preserveScroll: true });
      }
    });

    flPopup.addEventListener('focusout', e => {
      const inp = e.target.closest?.('[data-fl-rename-input]');
      if (!inp) return;
      const fid = inp.dataset.flRenameInput;
      if (flState.renamingFolderId !== fid) return;
      const val = inp.value;
      flState.renamingFolderId = null;
      renameFontFolder(fid, val, { pushUndo: flState.mode !== 'bookmark' });
      renderFontLibrary({ preserveScroll: true });
    });

    // Right-click context menu on tiles
    flPopup.addEventListener('contextmenu', e => {
      const tile = e.target.closest('[data-fl-tile]');
      if (!tile || flState.mode === 'bookmark') return;
      e.preventDefault();
      e.stopPropagation();
      openFontLibCtxMenu(e.clientX, e.clientY, tile.dataset.flTile);
    });

    // Pointer-down initiates drag-and-drop on tiles (browse mode only)
    flPopup.addEventListener('pointerdown', e => {
      if (e.button !== 0 || flState.mode === 'bookmark') return;
      const tile = e.target.closest('[data-fl-tile]');
      if (!tile || e.target.closest('[data-fl-check], [data-fl-rename-input]')) return;
      const key = tile.dataset.flTile;
      const curList = fontLibContainerItems(flState.curFolderId) || [];
      const draggedKeys = flState.selectedKeys.has(key)
        ? curList.filter(it => flState.selectedKeys.has(flItemKey(it))).map(flItemKey)
        : [key];
      const wrap = $('#fl-grid-wrap');
      flDrag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        active: false,
        originFolderId: flState.curFolderId,
        originScrollTop: wrap ? wrap.scrollTop : 0,
        originSelection: new Set(flState.selectedKeys),
        originSnapshot: cloneFontLibContent(),
        draggedKeys,
        sourceFolderId: flState.curFolderId,
        hoverFolderId: null,
        hoverFolderTimer: 0,
        hoverCrumbId: undefined,
        hoverCrumbTimer: 0,
        dropTarget: null,
        autoScrollRaf: 0
      };
    });
  }

  const flSearchInp = $('#fl-search-input');
  if (flSearchInp) {
    flSearchInp.addEventListener('input', e => {
      flState.searchQuery = e.target.value;
      renderFontLibrary({ preserveScroll: false });
    });
  }

  // Context Menu clicks
  const flCtxMenu = $('#font-lib-ctx-menu');
  if (flCtxMenu) {
    flCtxMenu.addEventListener('mousedown', e => e.preventDefault());
    flCtxMenu.addEventListener('click', e => {
      e.stopPropagation();
      const btn = e.target.closest('[data-fl-ctx]');
      if (!btn) return;
      const act = btn.dataset.flCtx;
      const keys = [...flCtxKeys];
      closeFontLibCtxMenu();
      if (!keys.length) return;
      if (act === 'open' && keys[0].startsWith('folder:')) {
        flState.curFolderId = keys[0].slice(7);
        flState.selectedKeys.clear();
        renderFontLibrary({ preserveScroll: false });
      } else if (act === 'rename' && keys[0].startsWith('folder:')) {
        flState.renamingFolderId = keys[0].slice(7);
        renderFontLibrary({ preserveScroll: true });
      } else if (act === 'apply' && keys[0].startsWith('font:')) {
        applyFontToTarget(keys[0].slice(5));
        closeFontLibrary({ discardBookmark: false });
      } else if (act === 'remove') {
        flState.selectedKeys.clear();
        removeFontLibItems(flState.curFolderId, keys, { pushUndo: true });
      }
    });
  }

  // Global pointer tracking for Font Library Drag-and-Drop
  window.addEventListener('pointermove', e => {
    if (!flDrag || e.pointerId !== flDrag.pointerId) return;
    flDrag.lastClientX = e.clientX;
    flDrag.lastClientY = e.clientY;
    if (!flDrag.active) {
      if (Math.hypot(e.clientX - flDrag.startX, e.clientY - flDrag.startY) < 6) return;
      flDrag.active = true;
      closeFontLibCtxMenu();
      renderFontLibrary({ preserveScroll: true });
      flDrag.autoScrollRaf = requestAnimationFrame(tickFlAutoScroll);
    }
    evaluateFlDropTarget(flDrag, e.clientX, e.clientY);
  });

  window.addEventListener('pointerup', e => {
    if (!flDrag || e.pointerId !== flDrag.pointerId) return;
    finishFlDrag(false);
  });

  window.addEventListener('pointercancel', () => {
    if (flDrag) finishFlDrag(true);
  });

  window.addEventListener('blur', () => {
    if (flDrag) finishFlDrag(true);
  });
}

