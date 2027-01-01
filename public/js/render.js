function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMediaSrcAttrs(rawSrc, fallbackSrc = '') {
  const raw = String(rawSrc || '');
  const isIdb = typeof isIdbMediaRef === 'function' && isIdbMediaRef(raw);
  const resolved = typeof resolveMediaUrl === 'function' ? resolveMediaUrl(raw, fallbackSrc) : raw;
  const idbAttr = isIdb ? ` data-idb-src="${escapeHTML(raw)}"` : '';
  if (isIdb && !resolved) return idbAttr.trim();
  return `src="${escapeHTML(resolved)}"${idbAttr}`;
}

function renderMediaPosterAttrs(rawSrc) {
  const raw = String(rawSrc || '').trim();
  if (!raw) return '';
  const isIdb = typeof isIdbMediaRef === 'function' && isIdbMediaRef(raw);
  const resolved = typeof resolveMediaUrl === 'function' ? resolveMediaUrl(raw, '') : raw;
  const idbAttr = isIdb ? ` data-idb-poster="${escapeHTML(raw)}"` : '';
  if (isIdb && !resolved) return idbAttr;
  return ` poster="${escapeHTML(resolved)}"${idbAttr}`;
}

function renderPdfPreviewStageHTML(rawSrc, opts = {}) {
  const src = String(rawSrc || '').trim();
  const page = Math.max(1, Math.floor(Number(opts.page) || 1));
  const compact = Boolean(opts.compact);
  const nodeId = opts.nodeId ? String(opts.nodeId) : '';
  const sourceId = opts.sourceId ? String(opts.sourceId) : '';
  const thumbFallback = page === 1 && opts.thumbSrc ? String(opts.thumbSrc).trim() : '';
  const cacheMap = typeof window !== 'undefined' ? window.__pdfPreviewCache : null;
  const cached = cacheMap ? cacheMap.get(`${src}::${page}`) : null;
  const knownPages = cached?.numPages || Number(opts.pageCount) || 0;
  let imgHTML = '';
  let stateCls = ' is-loading';
  if (cached && cached.dataUrl) {
    imgHTML = `<img class="cm-pdf-preview-img" src="${escapeHTML(cached.dataUrl)}" alt="Page ${page}" draggable="false" />`;
    stateCls = ' is-ready';
  } else if (thumbFallback) {
    imgHTML = `<img class="cm-pdf-preview-img is-thumb-fallback" ${renderMediaSrcAttrs(thumbFallback)} alt="Page ${page}" draggable="false" />`;
    stateCls = ' is-thumb';
  }
  const loaderHTML = `<div class="cm-pdf-loading" aria-hidden="true"><span class="cm-pdf-spinner"></span><span>Rendering page ${page}…</span></div>`;
  const nodeAttr = nodeId ? ` data-pdf-node="${escapeHTML(nodeId)}"` : '';
  const srcIdAttr = sourceId ? ` data-pdf-source-id="${escapeHTML(sourceId)}"` : '';
  const pagesAttr = knownPages > 0 ? ` data-pdf-pages="${knownPages}"` : '';
  return `
    <div class="cm-pdf-stage${compact ? ' is-compact' : ''}${stateCls}" data-pdf-preview-src="${escapeHTML(src)}" data-pdf-page="${page}"${nodeAttr}${srcIdAttr}${pagesAttr}>
      ${imgHTML}
      ${loaderHTML}
    </div>
  `;
}

function renderMediaHrefAttrs(rawSrc) {
  const raw = String(rawSrc || '');
  const isIdb = typeof isIdbMediaRef === 'function' && isIdbMediaRef(raw);
  const resolved = typeof resolveMediaUrl === 'function' ? resolveMediaUrl(raw, '') : raw;
  const idbAttr = isIdb ? ` data-idb-href="${escapeHTML(raw)}"` : '';
  return `href="${escapeHTML(resolved || '#')}"${idbAttr}`;
}

function resolveWebEmbedIframeSrc(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase();
    const path = u.pathname.toLowerCase();
    const isDirectEmbedPlayer =
      ((host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) && path.startsWith('/embed/')) ||
      host === 'player.vimeo.com' ||
      (host.endsWith('figma.com') && path.startsWith('/embed')) ||
      (host.endsWith('loom.com') && path.startsWith('/embed/')) ||
      (host.endsWith('spotify.com') && path.startsWith('/embed/')) ||
      (host.endsWith('codepen.io') && path.includes('/embed/')) ||
      (host === 'docs.google.com' && (path.includes('/preview') || path.includes('/embed')));
    if (isDirectEmbedPlayer) return s;
  } catch (_) {}
  return `/api/web-proxy?url=${encodeURIComponent(s)}`;
}

function contentSummaryHTML(content) {
  if (!content) return '';
  if (content.kind === 'text' && content.text) {
    return `<div class="storage-note-preview">${escapeHTML(content.text)}</div>`;
  }
  if (content.kind === 'bullets' && Array.isArray(content.items) && content.items.length) {
    return `<div class="storage-note-preview">${content.items.map(i => '• ' + escapeHTML(typeof i === 'string' ? i : i.text)).join(' · ')}</div>`;
  }
  if (content.kind === 'check' && Array.isArray(content.items) && content.items.length) {
    const done = content.items.filter(i => i.done).length;
    return `<div class="storage-note-preview">Checklist (${done}/${content.items.length} done): ${content.items.map(i => (i.done ? '☑ ' : '☐ ') + escapeHTML(i.text)).join(', ')}</div>`;
  }
  return '';
}

function storageHTML(entries) {
  const byId = new Map(entries.map(e => [e.id, e]));
  const pages = entries.filter(e => e.representation === 'page');
  const sections = entries.filter(e => e.representation === 'section');
  const dbEntries = entries.filter(e => e.representation === 'item' || e.representation === 'related');

  const sectionsFor = containerId => sections.filter(s => s.container === containerId);
  const childPagesFor = parentId => pages.filter(p => p.parentPage === parentId);

  function renderPageTree(entry) {
    const nestedPages = childPagesFor(entry.id);
    const flatSections = sectionsFor(entry.id);
    const sub = entry.subtitle ? ` <span class="storage-item-meta">— ${escapeHTML(entry.subtitle)}</span>` : '';
    let inner = '';
    if (flatSections.length || nestedPages.length) {
      inner = '<ul>' +
        flatSections.map(s => `<li><div class="storage-item-line"><span class="storage-item-title">${escapeHTML(s.title)}</span><span class="storage-item-meta">· Section heading</span></div>${contentSummaryHTML(s.content)}</li>`).join('') +
        nestedPages.map(p => renderPageTree(p)).join('') +
      '</ul>';
    }
    return `<li><div class="storage-item-line"><span class="storage-item-title">${escapeHTML(entry.title)}</span>${sub}<span class="storage-item-meta">· Page</span></div>${contentSummaryHTML(entry.content)}${inner}</li>`;
  }

  let html = '';
  const landingSections = sectionsFor('workspace-page');
  if (landingSections.length) {
    html += `<div class="storage-section"><div class="storage-group-title">Workspace landing page (proposed container)</div><ul class="storage-tree">${landingSections.map(s => `<li><div class="storage-item-line"><span class="storage-item-title">${escapeHTML(s.title)}</span><span class="storage-item-meta">· Section heading</span></div>${contentSummaryHTML(s.content)}</li>`).join('')}</ul></div>`;
  }

  const rootPages = pages.filter(p => p.parentPage === 'workspace-root' || !byId.has(p.parentPage) || byId.get(p.parentPage).representation !== 'page');
  if (rootPages.length) {
    html += `<div class="storage-section"><div class="storage-group-title">Workspace pages</div><ul class="storage-tree">${rootPages.map(p => renderPageTree(p)).join('')}</ul></div>`;
  }

  const dbs = new Map();
  for (const e of dbEntries) {
    const dbName = e.database || 'Database';
    if (!dbs.has(dbName)) dbs.set(dbName, []);
    dbs.get(dbName).push(e);
  }

  for (const [dbName, items] of dbs.entries()) {
    const itemIds = new Set(items.map(i => i.id));
    const topItems = items.filter(i => !i.parentItem || !itemIds.has(i.parentItem));

    function renderDbItem(item) {
      const subItems = items.filter(i => i.parentItem === item.id);
      const flatSections = sectionsFor(item.id);
      const attachedPages = childPagesFor(item.id);
      const relMeta = item.representation === 'related' && item.relationship
        ? `· ${escapeHTML(item.relationship.kind)} → ${escapeHTML(item.relationship.targetTitle)}`
        : (item.parentItem ? `· Parent relation → ${escapeHTML((byId.get(item.parentItem) || {}).title || item.parentItem)}` : '· Database item');
      let nested = '';
      if (flatSections.length || subItems.length || attachedPages.length) {
        nested = '<ul>' +
          flatSections.map(s => `<li><div class="storage-item-line"><span class="storage-item-title">${escapeHTML(s.title)}</span><span class="storage-item-meta">· Section heading</span></div>${contentSummaryHTML(s.content)}</li>`).join('') +
          subItems.map(si => renderDbItem(si)).join('') +
          attachedPages.map(ap => renderPageTree(ap)).join('') +
        '</ul>';
      }
      return `<li><div class="storage-item-line"><span class="storage-item-title">${escapeHTML(item.title)}</span><span class="storage-item-meta">${relMeta}</span></div>${contentSummaryHTML(item.content)}${nested}</li>`;
    }

    html += `<div class="storage-section"><div class="storage-group-title">Database: ${escapeHTML(dbName)}</div><ul class="storage-tree">${topItems.map(renderDbItem).join('')}</ul></div>`;
  }

  return html || '<div class="storage-item-meta">No nodes in map.</div>';
}


function updateStageTransform() {
  const stage = $('#stage');
  if (stage && stage.style) {
    stage.style.transform = `translate3d(${Math.round(pan.x)}px, ${Math.round(pan.y)}px, 0) scale(${pan.scale})`;
  }
  const zv = $('#zoom-val');
  if (zv) zv.textContent = `${Math.round(pan.scale * 100)}%`;
  positionFloatBar();
  if (typeof updatePageScrollDynamics === 'function' && typeof isPageMode === 'function' && isPageMode()) {
    updatePageScrollDynamics(false);
  }
}


function edgeGeometry(parentPos, childPos, curveStyle, layoutMode) {
  let x1, y1, x2, y2;
  if (layoutMode === 'org') {
    x1 = parentPos.x + parentPos.width / 2;
    y1 = parentPos.y + parentPos.height;
    x2 = childPos.x + childPos.width / 2;
    y2 = childPos.y;
    const midY = (y1 + y2) / 2;
    if (curveStyle === 'straight') {
      return { d: `M ${x1} ${y1} L ${x2} ${y2}`, tipX: x2, tipY: y2, angle: Math.atan2(y2 - y1, x2 - x1) };
    }
    if (curveStyle === 'elbow') {
      return { d: `M ${x1} ${y1} V ${midY} H ${x2} V ${y2}`, tipX: x2, tipY: y2, angle: Math.PI / 2 };
    }
    if (curveStyle === 'wave') {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const amp = Math.min(22, Math.max(10, Math.abs(dy) * 0.25));
      const sgn = dx >= 0 ? 1 : -1;
      const c1x = x1 + dx * 0.25 + amp * sgn;
      const c1y = y1 + dy * 0.3;
      const c2x = x1 + dx * 0.75 - amp * sgn;
      const c2y = y1 + dy * 0.7;
      return {
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        tipX: x2, tipY: y2, angle: Math.atan2(y2 - c2y, x2 - c2x)
      };
    }
    if (curveStyle === 'loop') {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const r = Math.min(13, Math.max(8, Math.abs(y2 - y1) * 0.18));
      const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${(my + r * 0.6).toFixed(1)}, ${(mx + r * 1.4).toFixed(1)} ${(my + r * 1.1).toFixed(1)}, ${(mx + r).toFixed(1)} ${my.toFixed(1)} C ${(mx + r * 0.4).toFixed(1)} ${(my - r * 1.2).toFixed(1)}, ${(mx - r * 1.1).toFixed(1)} ${(my - r * 0.7).toFixed(1)}, ${(mx - r * 0.3).toFixed(1)} ${(my + r * 0.5).toFixed(1)} C ${(mx + r * 0.6).toFixed(1)} ${(my + r * 1.4).toFixed(1)}, ${x2.toFixed(1)} ${(my + r * 0.5).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      return { d, tipX: x2, tipY: y2, angle: Math.PI / 2 };
    }
    return {
      d: `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`,
      tipX: x2, tipY: y2, angle: Math.PI / 2
    };
  }
  if (layoutMode === 'outline') {
    x1 = parentPos.x + 18;
    y1 = parentPos.y + parentPos.height;
    x2 = childPos.x;
    y2 = childPos.y + childPos.height / 2;
    if (curveStyle === 'straight') {
      return { d: `M ${x1} ${y1} L ${x2} ${y2}`, tipX: x2, tipY: y2, angle: Math.atan2(y2 - y1, x2 - x1) };
    }
    if (curveStyle === 'curved' || curveStyle === 'wave' || curveStyle === 'loop') {
      return { d: `M ${x1} ${y1} C ${x1} ${y2}, ${x1} ${y2}, ${x2} ${y2}`, tipX: x2, tipY: y2, angle: 0 };
    }
    return { d: `M ${x1} ${y1} V ${y2} H ${x2}`, tipX: x2, tipY: y2, angle: 0 };
  }
  const goingLeft = childPos.side < 0;
  x1 = goingLeft ? parentPos.x : parentPos.x + parentPos.width;
  y1 = parentPos.y + parentPos.height / 2;
  x2 = goingLeft ? childPos.x + childPos.width : childPos.x;
  y2 = childPos.y + childPos.height / 2;
  const midX = (x1 + x2) / 2;
  const horizAngle = goingLeft ? Math.PI : 0;
  if (curveStyle === 'straight') {
    return { d: `M ${x1} ${y1} L ${x2} ${y2}`, tipX: x2, tipY: y2, angle: Math.atan2(y2 - y1, x2 - x1) };
  }
  if (curveStyle === 'elbow') {
    return { d: `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`, tipX: x2, tipY: y2, angle: horizAngle };
  }
  if (curveStyle === 'wave') {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const amp = Math.min(20, Math.max(11, Math.abs(dx) * 0.24));
    const c1x = x1 + dx * 0.34;
    const c1y = y1 + dy * 0.15 - amp;
    const c2x = x1 + dx * 0.66;
    const c2y = y1 + dy * 0.85 + amp;
    return {
      d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      tipX: x2, tipY: y2, angle: Math.atan2(y2 - c2y, x2 - c2x)
    };
  }
  if (curveStyle === 'loop') {
    const dir = goingLeft ? -1 : 1;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const r = Math.min(13, Math.max(8, Math.abs(x2 - x1) * 0.19));
    const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(mx + dir * r * 1.1).toFixed(1)} ${y1.toFixed(1)}, ${(mx + dir * r * 1.2).toFixed(1)} ${(my - r * 1.6).toFixed(1)}, ${mx.toFixed(1)} ${(my - r * 1.2).toFixed(1)} C ${(mx - dir * r * 1.2).toFixed(1)} ${(my - r * 0.8).toFixed(1)}, ${(mx - dir * r * 0.9).toFixed(1)} ${(my + r * 1.1).toFixed(1)}, ${(mx + dir * r * 0.5).toFixed(1)} ${(my + r * 0.4).toFixed(1)} C ${(mx + dir * r * 1.5).toFixed(1)} ${(my - r * 0.2).toFixed(1)}, ${(x2 - dir * 12).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    return { d, tipX: x2, tipY: y2, angle: horizAngle };
  }
  return {
    d: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
    tipX: x2, tipY: y2, angle: horizAngle
  };
}

function edgePath(parentPos, childPos, curveStyle, layoutMode) {
  return edgeGeometry(parentPos, childPos, curveStyle, layoutMode).d;
}

function edgeTerminalMarkup(arrowType, tipX, tipY, angleRad, color, sw, opacity) {
  if (!arrowType || arrowType === 'none') return '';
  const deg = ((angleRad * 180) / Math.PI).toFixed(1);
  const sz = Math.max(6.5, 4.5 + sw * 1.5);
  if (arrowType === 'dot') {
    const r = Math.max(3, 1.8 + sw * 0.85);
    return `<circle cx="${tipX.toFixed(1)}" cy="${tipY.toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" fill-opacity="${opacity}" />`;
  }
  if (arrowType === 'arrow') {
    return `<g transform="translate(${tipX.toFixed(1)}, ${tipY.toFixed(1)}) rotate(${deg})" fill="${color}" fill-opacity="${opacity}"><polygon points="0,0 ${(-sz).toFixed(1)},${(-sz * 0.58).toFixed(1)} ${(-sz * 0.78).toFixed(1)},0 ${(-sz).toFixed(1)},${(sz * 0.58).toFixed(1)}" /></g>`;
  }
  if (arrowType === 'open-arrow') {
    return `<g transform="translate(${tipX.toFixed(1)}, ${tipY.toFixed(1)}) rotate(${deg})" fill="none" stroke="${color}" stroke-width="${Math.max(1.5, sw).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${opacity}"><path d="M ${(-sz).toFixed(1)} ${(-sz * 0.56).toFixed(1)} L 0 0 L ${(-sz).toFixed(1)} ${(sz * 0.56).toFixed(1)}" /></g>`;
  }
  return '';
}

function isDarkCanvasTheme() {
  return settings.canvasTheme === 'chalk' || settings.canvasTheme === 'midnight';
}

function edgesMarkup(posMap = positions, dragInfo = null, animInfo = null) {
  if (typeof isFreeformMode === 'function' && isFreeformMode()) return '';
  let svg = '';
  const subtreeIds = dragInfo && dragInfo.active ? new Set(descendants(dragInfo.id).map(d => d.id)) : null;
  const enteringEdges = animInfo && animInfo.enteringEdges ? animInfo.enteringEdges : null;
  const darkCanvas = isDarkCanvasTheme();
  for (const n of nodes) {
    if (!n.parent || !posMap[n.id] || !posMap[n.parent]) continue;
    const pPos = posMap[n.parent];
    const cPos = posMap[n.id];
    const st = effectiveStyle(n);
    const geom = edgeGeometry(pPos, cPos, st.curve, settings.layout);
    const d = geom.d;
    const isPreviewEdge = Boolean(dragInfo && dragInfo.active && n.id === dragInfo.id);
    const isSubtreeEdge = Boolean(subtreeIds && subtreeIds.has(n.id));
    if (isPreviewEdge) {
      const prevStroke = darkCanvas ? '#f8fafc' : '#111111';
      svg += `<path d="${d}" fill="none" stroke="${prevStroke}" stroke-width="${Math.max(2, st.width)}" stroke-linecap="round" stroke-opacity="0.78" stroke-dasharray="5 4" />`;
      svg += `<circle cx="${geom.tipX.toFixed(1)}" cy="${geom.tipY.toFixed(1)}" r="3.2" fill="${prevStroke}" />`;
    } else {
      const defaultCol = darkCanvas
        ? (settings.canvasTheme === 'midnight' ? '#d4af37' : '#cbd5e1')
        : BRANCH_COLORS[cPos.branch >= 0 ? cPos.branch : 0];
      const color = st.lineColor || defaultCol;
      const baseOpacity = isSubtreeEdge ? 0.35 : (darkCanvas ? 0.82 : 0.72);
      const enterProgress = enteringEdges && enteringEdges.has(n.id) ? enteringEdges.get(n.id) : null;
      if (enterProgress !== null) {
        const clamped = Math.max(0, Math.min(1, enterProgress));
        const drawT = Math.min(1, 1 - Math.pow(1 - Math.min(1, clamped / 0.78), 2.5));
        const edgeOpacity = (baseOpacity * (0.14 + 0.86 * Math.min(1, clamped / 0.42))).toFixed(3);
        const termOpacity = clamped > 0.32 ? (baseOpacity * Math.min(1, (clamped - 0.32) / 0.38)).toFixed(3) : '0';
        const dashAttrs = st.pattern === 'dashed'
          ? 'stroke-dasharray="7 5"'
          : (st.pattern === 'dotted'
            ? 'stroke-dasharray="2 4"'
            : `pathLength="100" stroke-dasharray="100" stroke-dashoffset="${((1 - drawT) * 100).toFixed(2)}"`);
        svg += `<path data-edge-node="${escapeHTML(n.id)}" data-edge-parent="${escapeHTML(n.parent)}" d="${d}" fill="none" stroke="${color}" stroke-width="${st.width}" stroke-linecap="round" stroke-opacity="${edgeOpacity}" ${dashAttrs} />`;
        if (Number(termOpacity) > 0.01) {
          svg += edgeTerminalMarkup(st.arrow, geom.tipX, geom.tipY, geom.angle, color, st.width, termOpacity);
        }
      } else {
        const dash = st.pattern === 'dashed' ? 'stroke-dasharray="7 5"' : (st.pattern === 'dotted' ? 'stroke-dasharray="2 4"' : '');
        svg += `<path data-edge-node="${escapeHTML(n.id)}" data-edge-parent="${escapeHTML(n.parent)}" d="${d}" fill="none" stroke="${color}" stroke-width="${st.width}" stroke-linecap="round" stroke-opacity="${baseOpacity}" ${dash} />`;
        svg += edgeTerminalMarkup(st.arrow, geom.tipX, geom.tipY, geom.angle, color, st.width, String(baseOpacity));
      }
    }
  }
  return svg;
}

function fontVar(fontKey) {
  const entry = FONT_MAP[fontKey];
  return entry ? entry.stack : FONT_MAP.serif.stack;
}

function mappingMetaLabel(n) {
  if (n.mapping.mode === 'page') {
    return n.mapping.location === 'root' ? 'Page · Workspace root' : 'Nested page';
  }
  if (n.mapping.mode === 'item') return `Item · ${n.mapping.database}`;
  if (n.mapping.mode === 'related') return `Related · ${n.mapping.database}`;
  return 'Page section';
}

function contentToEditorText(content) {
  if (!content) return '';
  if (content.kind === 'text') return content.text || '';
  if (content.kind === 'bullets') return (content.items || []).map(i => '- ' + (typeof i === 'string' ? i : i.text)).join('\n');
  if (content.kind === 'check') return (content.items || []).map(i => (i.done ? '[x] ' : '[] ') + i.text).join('\n');
  return '';
}

function parseNoteLine(line) {
  const checkMatch = line.match(/^\[(\s*|x|X)\]\s*(.*)$/);
  if (checkMatch) {
    return { type: 'check', done: checkMatch[1].toLowerCase() === 'x', text: checkMatch[2] };
  }
  const numMatch = line.match(/^\d+[.)]\s+(.*)$/);
  if (numMatch) {
    return { type: 'number', text: numMatch[1] };
  }
  const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
  if (bulletMatch) {
    return { type: 'bullet', text: bulletMatch[1] };
  }
  return { type: 'text', text: line };
}

function parseEditorContent(rawOrKind, maybeRaw) {
  const raw = maybeRaw !== undefined ? maybeRaw : rawOrKind;
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  const rawLines = trimmed.split('\n');
  const nonEmpty = rawLines.map(l => l.trim()).filter(Boolean);
  if (!nonEmpty.length) return null;
  const parsed = nonEmpty.map(parseNoteLine);

  if (parsed.every(p => p.type === 'check')) {
    const items = parsed.filter(p => p.text.trim()).map(p => ({ text: p.text.trim(), done: p.done }));
    return items.length ? { kind: 'check', items } : null;
  }
  if (parsed.every(p => p.type === 'bullet')) {
    const items = parsed.filter(p => p.text.trim()).map(p => p.text.trim());
    return items.length ? { kind: 'bullets', items } : null;
  }
  return { kind: 'text', text: trimmed };
}

function renderCheckboxSVG(style, effect, done, checkColor, checkAnim = 'none', opts = null) {
  const s = VALID_CHECK_STYLES.includes(style) ? style : 'square';
  const fx = VALID_CHECK_EFFECTS.includes(effect) ? effect : 'none';
  const anim = (typeof VALID_CHECK_ANIMS !== 'undefined' && VALID_CHECK_ANIMS.includes(checkAnim)) ? checkAnim : 'none';
  const isDone = Boolean(done);
  const hasCustomColor = Boolean(checkColor && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(checkColor));
  const accent = hasCustomColor ? checkColor : 'currentColor';
  const isOpenStyle = s === 'square-open' || s === 'circle-open' || s === 'brush';
  const frameStroke = (hasCustomColor && !isOpenStyle) ? accent : 'currentColor';
  const fallbackSurface = (opts && opts.surfaceColor && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(opts.surfaceColor))
    ? opts.surfaceColor
    : '#ffffff';
  const innerStroke = hasCustomColor
    ? (isDarkHex(accent) ? '#ffffff' : '#0f1115')
    : `var(--card-fill, ${fallbackSurface})`;
  const dashAttr = fx === 'dashed' ? ' stroke-dasharray="2.7 2.1"' : '';
  const svgClsList = [];
  if (fx === 'soft') svgClsList.push('check-fx-soft');
  if (anim !== 'none') svgClsList.push(`check-anim-${anim}`);
  const svgCls = svgClsList.length ? ` class="${svgClsList.join(' ')}"` : '';

  const isCircle = s === 'circle' || s === 'circle-open' || s === 'circle-outline' || s === 'circle-x';
  const isDiamond = s === 'diamond';
  const isFilledStyle = s === 'square' || s === 'circle' || s === 'sharp' || s === 'squircle' || s === 'diamond';
  const rectRx = s === 'sharp' ? 0.45 : (s === 'squircle' ? 5.3 : (s === 'outline-check' ? 2.3 : 3.2));

  let shadowLayer = '';
  if (fx === 'offset') {
    if (isDone && isFilledStyle) {
      if (isCircle) {
        shadowLayer = `<circle cx="9" cy="9" r="6.9" transform="translate(2.1 2.1)" fill="currentColor" fill-opacity="0.34"/>`;
      } else if (isDiamond) {
        shadowLayer = `<path d="M9 1.6 16.4 9 9 16.4 1.6 9Z" transform="translate(2.1 2.1)" fill="currentColor" fill-opacity="0.34"/>`;
      } else {
        shadowLayer = `<rect x="2" y="2" width="14" height="14" rx="${rectRx}" transform="translate(2.1 2.1)" fill="currentColor" fill-opacity="0.34"/>`;
      }
    } else if (isCircle) {
      shadowLayer = `<path d="M15.6 5.4A7.1 7.1 0 0 1 5.4 15.6" fill="none" stroke="currentColor" stroke-opacity="0.36" stroke-width="2.1" stroke-linecap="round"/>`;
    } else if (isDiamond) {
      shadowLayer = `<path d="M16.9 10.6 9.9 17.6 2.9 10.6" fill="none" stroke="currentColor" stroke-opacity="0.36" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      const rCorner = Math.min(rectRx + 0.3, 4.8);
      shadowLayer = `<path d="M4.6 17.4H${(17.4 - rCorner).toFixed(1)}A${rCorner.toFixed(1)} ${rCorner.toFixed(1)} 0 0 0 17.4 ${(17.4 - rCorner).toFixed(1)}V4.6" fill="none" stroke="currentColor" stroke-opacity="0.36" stroke-width="2.1" stroke-linecap="round"/>`;
    }
  } else if (fx === 'double') {
    if (isCircle) {
      shadowLayer = `<circle cx="9" cy="9" r="6.8" transform="translate(1.8 1.8)" fill="none" stroke="currentColor" stroke-opacity="0.42" stroke-width="1.2"/>`;
    } else if (isDiamond) {
      shadowLayer = `<path d="M9 1.7 16.3 9 9 16.3 1.7 9Z" transform="translate(1.8 1.8)" fill="none" stroke="currentColor" stroke-opacity="0.42" stroke-width="1.2" stroke-linejoin="round"/>`;
    } else {
      shadowLayer = `<rect x="2" y="2" width="14" height="14" rx="${rectRx}" transform="translate(1.8 1.8)" fill="none" stroke="currentColor" stroke-opacity="0.42" stroke-width="1.2"/>`;
    }
  }

  let frame = '';
  let mark = '';

  if (s === 'square' || s === 'sharp' || s === 'squircle' || s === 'dotted-check' || s === 'pastel-ruled') {
    const boxRx = s === 'dotted-check' ? 2.1 : (s === 'pastel-ruled' ? 2.2 : rectRx);
    if (s === 'pastel-ruled') {
      frame = `<rect class="check-frame" x="2" y="2" width="14" height="14" rx="1.4" fill="#ffffff" stroke="${isDone ? (hasCustomColor ? accent : 'rgba(38,43,52,0.35)') : 'none'}" stroke-width="1.1"${dashAttr}/>`;
      if (isDone) mark = `<path class="check-mark-path" pathLength="1" d="M5.2 9.1 7.9 11.7 12.9 6.3" fill="none" stroke="${hasCustomColor ? accent : '#2f7d57'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (isDone) {
      if (s === 'dotted-check') {
        frame = `<rect class="check-frame" x="2" y="2" width="14" height="14" rx="${boxRx}" fill="none" stroke="${frameStroke}" stroke-width="1.45"${dashAttr}/>`;
        mark = `<path class="check-mark-path" pathLength="1" d="M5.2 9.1 7.9 11.7 12.9 6.3" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
      } else {
        frame = `<rect class="check-frame" x="2" y="2" width="14" height="14" rx="${boxRx}" fill="${accent}" stroke="${accent}" stroke-width="1.5"${dashAttr}/>`;
        mark = `<path class="check-mark-path" pathLength="1" d="M5.4 9.2 8.0 11.8 12.9 6.4" fill="none" stroke="${innerStroke}" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
    } else {
      frame = `<rect class="check-frame" x="2" y="2" width="14" height="14" rx="${boxRx}" fill="none" stroke="${frameStroke}" stroke-width="${s === 'dotted-check' ? '1.45' : '1.55'}"${dashAttr}/>`;
    }
  } else if (s === 'circle') {
    if (isDone) {
      frame = `<circle class="check-frame" cx="9" cy="9" r="6.9" fill="${accent}" stroke="${accent}" stroke-width="1.5"${dashAttr}/>`;
      mark = `<path class="check-mark-path" pathLength="1" d="M5.6 9.2 8.1 11.7 12.7 6.5" fill="none" stroke="${innerStroke}" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      frame = `<circle class="check-frame" cx="9" cy="9" r="6.9" fill="none" stroke="${frameStroke}" stroke-width="1.55"${dashAttr}/>`;
    }
  } else if (s === 'diamond') {
    if (isDone) {
      frame = `<path class="check-frame" d="M9 1.6 16.4 9 9 16.4 1.6 9Z" fill="${accent}" stroke="${accent}" stroke-width="1.45" stroke-linejoin="round"${dashAttr}/>`;
      mark = `<path class="check-mark-path" pathLength="1" d="M6.1 9.2 8.2 11.3 12.1 7.1" fill="none" stroke="${innerStroke}" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      frame = `<path class="check-frame" d="M9 1.6 16.4 9 9 16.4 1.6 9Z" fill="none" stroke="${frameStroke}" stroke-width="1.5" stroke-linejoin="round"${dashAttr}/>`;
    }
  } else if (s === 'square-open') {
    frame = `<path class="check-frame" d="M11.6 2.1H4.8A2.7 2.7 0 0 0 2.1 4.8V13.2A2.7 2.7 0 0 0 4.8 15.9H13.2A2.7 2.7 0 0 0 15.9 13.2V8.7" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>`;
    if (isDone) {
      mark = `<path class="check-mark-path" pathLength="1" d="M5.2 9.1 8.2 12.2 17.1 2.3" fill="none" stroke="${accent}" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (s === 'circle-open') {
    frame = `<path class="check-frame" d="M15.65 7.59A6.8 6.8 0 1 1 12.9 3.43" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"${dashAttr}/>`;
    if (isDone) {
      mark = `<path class="check-mark-path" pathLength="1" d="M5.6 9.2 8.3 12.0 16.8 2.6" fill="none" stroke="${accent}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (s === 'brush') {
    frame = `<path class="check-frame" d="M11.1 2.1H4.8A2.7 2.7 0 0 0 2.1 4.8V13.2A2.7 2.7 0 0 0 4.8 15.9H13.2A2.7 2.7 0 0 0 15.9 13.2V9.1" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>`;
    if (isDone) {
      mark = `<path class="check-mark-path is-fill-mark" d="M4.2 9.2C5.6 8.8 7.2 10.6 8.1 12.1 10.4 8.2 13.6 4.1 17.7 1.2 17.9 2.4 17.6 3.5 16.9 4.5 13.8 7.0 10.8 10.6 8.6 14.2 8.1 14.7 7.4 14.6 7.0 14.0 6.2 12.3 5.2 10.7 4.2 9.2Z" fill="${accent}"/>`;
    }
  } else if (s === 'outline-check') {
    frame = `<rect class="check-frame" x="2" y="2" width="14" height="14" rx="2.3" fill="none" stroke="${frameStroke}" stroke-width="1.45"${dashAttr}/>`;
    if (isDone) {
      mark = `<path class="check-mark-path" pathLength="1" d="M5.2 9.3 7.9 12.0 13.1 6.3" fill="none" stroke="${accent}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (s === 'circle-outline') {
    frame = `<circle class="check-frame" cx="9" cy="9" r="6.85" fill="none" stroke="${frameStroke}" stroke-width="1.45"${dashAttr}/>`;
    if (isDone) {
      mark = `<path class="check-mark-path" pathLength="1" d="M5.4 9.3 8.0 11.8 12.9 6.4" fill="none" stroke="${accent}" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (s === 'square-x') {
    frame = `<rect class="check-frame" x="2" y="2" width="14" height="14" rx="3.2" fill="none" stroke="${frameStroke}" stroke-width="1.65"${dashAttr}/>`;
    if (isDone) {
      mark = `<path class="check-mark-path" pathLength="1" d="M5.9 5.9 12.1 12.1M12.1 5.9 5.9 12.1" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>`;
    }
  } else if (s === 'circle-x') {
    frame = `<circle class="check-frame" cx="9" cy="9" r="6.85" fill="none" stroke="${frameStroke}" stroke-width="1.65"${dashAttr}/>`;
    if (isDone) {
      mark = `<path class="check-mark-path" pathLength="1" d="M6.1 6.1 11.9 11.9M11.9 6.1 6.1 11.9" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>`;
    }
  }

  let animOverlay = '';
  if (anim === 'cb-sparkle') {
    const sparkleTone = hasCustomColor
      ? checkColor
      : ((typeof CHECK_ANIM_PRESETS !== 'undefined' && CHECK_ANIM_PRESETS['cb-sparkle']?.accentColor) || '#FF5A36');
    animOverlay = `<g class="cb-sparkle-burst" style="color:${sparkleTone};">` +
      `<circle class="cb-sparkle-halo" cx="9" cy="9" r="7.1" fill="none" stroke="${sparkleTone}" stroke-width="1.65"/>` +
      `<path class="cb-sparkle-ray is-glint" style="--sx:-5.2px;--sy:-5.2px;--sd:0ms;" d="M2.2 0.2 2.85 1.75 4.4 2.4 2.85 3.05 2.2 4.6 1.55 3.05 0 2.4 1.55 1.75Z" fill="currentColor"/>` +
      `<path class="cb-sparkle-ray is-glint" style="--sx:5.4px;--sy:-5.0px;--sd:24ms;" d="M15.8 0.1 16.4 1.55 17.85 2.15 16.4 2.75 15.8 4.2 15.2 2.75 13.75 2.15 15.2 1.55Z" fill="currentColor"/>` +
      `<path class="cb-sparkle-ray is-glint" style="--sx:5.2px;--sy:5.2px;--sd:42ms;" d="M15.8 13.8 16.35 15.1 17.65 15.65 16.35 16.2 15.8 17.5 15.25 16.2 13.95 15.65 15.25 15.1Z" fill="currentColor"/>` +
      `<path class="cb-sparkle-ray" style="--sx:-5.2px;--sy:5.1px;--sd:32ms;" d="M2.2 13.9 2.7 15.1 3.9 15.6 2.7 16.1 2.2 17.3 1.7 16.1 0.5 15.6 1.7 15.1Z" fill="currentColor"/>` +
      `<circle class="cb-sparkle-ray" style="--sx:0px;--sy:-6.2px;--sd:16ms;" cx="9.0" cy="0.6" r="1.25" fill="currentColor"/>` +
      `<circle class="cb-sparkle-ray" style="--sx:6.2px;--sy:0px;--sd:30ms;" cx="17.4" cy="9.0" r="1.15" fill="currentColor"/>` +
      `<circle class="cb-sparkle-ray" style="--sx:0px;--sy:6.2px;--sd:50ms;" cx="9.0" cy="17.4" r="1.2" fill="currentColor"/>` +
      `<circle class="cb-sparkle-ray" style="--sx:-6.2px;--sy:0px;--sd:26ms;" cx="0.6" cy="9.0" r="1.15" fill="currentColor"/>` +
      `</g>`;
  } else if (anim === 'ripple') {
    const rippleTone = hasCustomColor ? checkColor : 'currentColor';
    animOverlay = `<circle class="cb-ripple-ring" cx="9" cy="9" r="6.8" fill="none" stroke="${rippleTone}" stroke-width="1.65"/>`;
  }

  return `<svg${svgCls} viewBox="0 0 18 18" fill="none" aria-hidden="true">${animOverlay}${shadowLayer}${frame}${mark}</svg>`;
}

function contentToNoteLines(content) {
  if (!content) return [];
  if (content.kind === 'check' && Array.isArray(content.items)) {
    return content.items.map(it => ({ type: 'check', text: String(it.text || ''), done: Boolean(it.done) }));
  }
  if (content.kind === 'bullets' && Array.isArray(content.items)) {
    return content.items.map(it => ({ type: 'bullet', text: String(typeof it === 'string' ? it : (it.text || '')), done: false }));
  }
  if (content.kind === 'text' && content.text) {
    return String(content.text).split('\n').map(line => {
      const p = parseNoteLine(line);
      return { type: p.type, text: p.text, done: Boolean(p.done) };
    });
  }
  return [];
}

function formatNumberMarker(index, style = 'decimal') {
  const n = Math.max(1, Number(index) || 1);
  if (style === 'leading-zero' || style === 'sparkle-dashed') return `${String(n).padStart(2, '0')}.`;
  if (style === 'blush-dotted' || style === 'circle') return `${n}`;
  if (style === 'paren') return `${n})`;
  if (style === 'lower-alpha') {
    let s = '', v = n;
    while (v > 0) { v--; s = String.fromCharCode(97 + (v % 26)) + s; v = Math.floor(v / 26); }
    return `${s}.`;
  }
  if (style === 'upper-alpha') {
    let s = '', v = n;
    while (v > 0) { v--; s = String.fromCharCode(65 + (v % 26)) + s; v = Math.floor(v / 26); }
    return `${s}.`;
  }
  if (style === 'lower-roman') {
    const map = [[1000,'m'],[900,'cm'],[500,'d'],[400,'cd'],[100,'c'],[90,'xc'],[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']];
    let v = Math.min(3999, n), s = '';
    for (const [num, sym] of map) { while (v >= num) { s += sym; v -= num; } }
    return `${s}.`;
  }
  return `${n}.`;
}

function renderBulletMarkerHTML(bulletStyle = 'disc', bulletColor = '') {
  const s = VALID_BULLET_STYLES.includes(bulletStyle) ? bulletStyle : 'disc';
  const glyphs = { disc: '•', circle: '◦', square: '▪', dash: '—', diamond: '◆', arrow: '▸', star: '★', plus: '+' };
  const colorStyle = bulletColor ? ` style="color:${escapeHTML(bulletColor)};"` : '';
  return `<span class="note-bullet-dot bullet-style-${s}" contenteditable="false" aria-hidden="true"${colorStyle}>${glyphs[s] || '•'}</span>`;
}

function renderNumberMarkerHTML(index, numberStyle = 'decimal', numberColor = '', numberBadge = 'plain') {
  const s = VALID_NUMBER_STYLES.includes(numberStyle) ? numberStyle : 'decimal';
  const effBadge = ['circle', 'sparkle'].includes(numberBadge)
    ? numberBadge
    : (s === 'circle' ? 'circle' : (s === 'sparkle' ? 'sparkle' : 'plain'));
  const colorStyle = numberColor ? ` style="color:${escapeHTML(numberColor)};"` : '';
  const modCls = effBadge === 'circle' ? ' is-num-circle' : (effBadge === 'sparkle' ? ' is-num-sparkle' : '');
  const sparkleHTML = effBadge === 'sparkle' ? '<span class="note-num-sparkle" aria-hidden="true">✦</span>' : '';
  const rawLabel = formatNumberMarker(index, s);
  const label = effBadge === 'circle' ? rawLabel.replace(/[.)]$/, '') : rawLabel;
  return `<span class="note-number-marker${modCls}" contenteditable="false" aria-hidden="true"${colorStyle}>${sparkleHTML}${escapeHTML(label)}</span>`;
}

function noteLinesToContent(lines) {
  const cleaned = (lines || []).map(l => ({
    type: (l.type === 'check' || l.type === 'bullet' || l.type === 'number') ? l.type : 'text',
    text: String(l.text || '').replace(/\u00A0/g, ' '),
    done: Boolean(l.done)
  }));
  // Drop completely empty trailing plain-text lines
  while (cleaned.length && cleaned[cleaned.length - 1].type === 'text' && !cleaned[cleaned.length - 1].text.trim()) {
    cleaned.pop();
  }
  const meaningful = cleaned.filter(l => l.text.trim() || l.type === 'check' || l.type === 'bullet' || l.type === 'number');
  if (!meaningful.length) return null;

  const nonEmptyCheck = meaningful.every(l => l.type === 'check');
  if (nonEmptyCheck) {
    const items = meaningful.filter(l => l.text.trim()).map(l => ({ text: l.text.trim(), done: l.done }));
    return items.length ? { kind: 'check', items } : null;
  }
  const nonEmptyBullet = meaningful.every(l => l.type === 'bullet');
  if (nonEmptyBullet) {
    const items = meaningful.filter(l => l.text.trim()).map(l => l.text.trim());
    return items.length ? { kind: 'bullets', items } : null;
  }
  let numCounter = 0;
  const rawLines = cleaned.map(l => {
    if (l.type === 'check') { numCounter = 0; return (l.done ? '[x] ' : '[] ') + l.text; }
    if (l.type === 'bullet') { numCounter = 0; return '- ' + l.text; }
    if (l.type === 'number') { numCounter++; return `${numCounter}. ${l.text}`; }
    numCounter = 0;
    return l.text;
  });
  const joined = rawLines.join('\n').trim();
  return joined ? { kind: 'text', text: joined } : null;
}

function extractNoteLineFontSize(lineHtml, fallbackSize = 12.5) {
  const base = Number.isFinite(Number(fallbackSize)) && Number(fallbackSize) > 0 ? Number(fallbackSize) : 12.5;
  if (!lineHtml || typeof lineHtml !== 'string') return base;
  const matches = [...lineHtml.matchAll(/font-size\s*:\s*([0-9]+(?:\.[0-9]+)?)px/gi)];
  if (!matches.length) return base;
  let maxPx = 0;
  for (const m of matches) {
    const v = parseFloat(m[1]);
    if (Number.isFinite(v) && v >= 8 && v <= 72 && v > maxPx) maxPx = v;
  }
  return maxPx || base;
}

function computeCheckboxSizeMetrics(fontSize, checkStyle = 'square') {
  const f = Number.isFinite(Number(fontSize)) && Number(fontSize) > 0
    ? Math.max(8, Math.min(72, Number(fontSize)))
    : 12.5;
  const ratio = checkStyle === 'dotted-check' ? 1.32 : 1.16;
  const sizePx = Math.round(Math.max(13, Math.min(68, f * ratio)));
  const topPx = Math.max(0, Number((((f * 1.45) - sizePx) / 2).toFixed(1)));
  const gapPx = Math.max(7, Math.round(sizePx * 0.44));
  return { fontSize: f, sizePx, topPx, gapPx };
}

function renderNoteLineHTML(nodeId, line, idx, isEditing, showPlaceholder = false, st = null, lineHtml = '', orderIndex = 1) {
  const type = (line.type === 'check' || line.type === 'bullet' || line.type === 'number') ? line.type : 'text';
  const doneAttr = type === 'check' ? ` data-done="${line.done ? '1' : '0'}"` : '';
  const eff = st || effectiveStyle(node(nodeId));
  let prefix = '';
  let checkStyleAttr = '';
  if (type === 'check') {
    const effAnim = (typeof VALID_CHECK_ANIMS !== 'undefined' && VALID_CHECK_ANIMS.includes(eff.checkAnim)) ? eff.checkAnim : 'none';
    const effStiff = typeof clampCheckStiffness === 'function' ? clampCheckStiffness(eff.checkStiffness, 320) : 320;
    const effDamp = typeof clampCheckDamping === 'function' ? clampCheckDamping(eff.checkDamping, 26) : 26;
    const canvasDark = typeof isDarkCanvasTheme === 'function' ? isDarkCanvasTheme() : false;
    const isTransOrGlass = eff.fill === 'transparent' || eff.fill === 'glass';
    const surfaceColor = isTransOrGlass
      ? (canvasDark ? '#14171f' : '#ffffff')
      : (eff.fill || '#ffffff');
    const svg = renderCheckboxSVG(eff.checkStyle, eff.checkEffect, line.done, eff.checkColor, effAnim, { surfaceColor });
    const animAttrs = effAnim !== 'none'
      ? ` data-check-anim="${escapeHTML(effAnim)}" data-check-stiffness="${effStiff}" data-check-damping="${effDamp}"`
      : ' data-check-anim="none"';
    const fallbackFs = eff.checkStyle === 'pastel-ruled' ? 11 : 12.5;
    const lineFontSize = extractNoteLineFontSize(lineHtml, fallbackFs);
    const metrics = computeCheckboxSizeMetrics(lineFontSize, eff.checkStyle);
    checkStyleAttr = ` style="--cb-size:${metrics.sizePx}px;--cb-top:${metrics.topPx}px;--cb-gap:${metrics.gapPx}px;"`;
    prefix = `<button type="button" class="note-checkbox" contenteditable="false" tabindex="-1" data-check-node="${escapeHTML(nodeId)}" data-check-idx="${idx}"${animAttrs} aria-pressed="${line.done ? 'true' : 'false'}" aria-label="Toggle item">${svg}</button>`;
  } else if (type === 'bullet') {
    prefix = renderBulletMarkerHTML(eff.bulletStyle, eff.bulletColor);
  } else if (type === 'number') {
    prefix = renderNumberMarkerHTML(orderIndex || (idx + 1), eff.numberStyle, eff.numberColor, eff.numberBadge);
  }
  const textStr = String(line.text || '');
  const emptyCls = (isEditing && !textStr && showPlaceholder) ? ' is-empty' : '';
  const phAttr = (isEditing && showPlaceholder) ? ' data-placeholder="Write below…"' : '';
  const editAttrs = isEditing ? ' contenteditable="true" spellcheck="false" data-note-line-body="1"' : '';
  const safeBody = lineHtml ? sanitizeInlineHTML(lineHtml) : escapeHTML(textStr);
  return `<div class="note-line note-line-${type}" data-line-type="${type}" data-line-idx="${idx}"${doneAttr}${checkStyleAttr}>${prefix}<span class="note-line-body${emptyCls}"${phAttr}${editAttrs}>${safeBody}</span></div>`;
}

function renderNodeContentHTML(n, st = null) {
  const eff = st || effectiveStyle(n);
  const isEditing = editingNoteId === n.id;
  let lines = contentToNoteLines(n.content);
  const htmlArr = Array.isArray(n.noteHtmlLines) && n.noteHtmlLines.length === lines.length ? n.noteHtmlLines : null;
  const listRowCls = (eff.listRowStyle && eff.listRowStyle !== 'plain' && lines.some(l => l.type !== 'text'))
    ? ` is-list-row-${eff.listRowStyle}`
    : '';
  if (isEditing) {
    if (!lines.length) lines = [{ type: 'text', text: '', done: false }];
    let numOrder = 0;
    const rows = lines.map((line, idx) => {
      const ord = line.type === 'number' ? ++numOrder : (numOrder = 0);
      return renderNoteLineHTML(n.id, line, idx, true, lines.length === 1 && idx === 0 && line.type === 'text', eff, htmlArr ? htmlArr[idx] : '', ord);
    }).join('');
    return `<div class="node-content is-editing${listRowCls}" data-note-box="${escapeHTML(n.id)}" data-note-editor="${escapeHTML(n.id)}">${rows}</div>`;
  }
  if (!lines.length) return '';
  let numOrder = 0;
  const rows = lines.map((line, idx) => {
    const ord = line.type === 'number' ? ++numOrder : (numOrder = 0);
    return renderNoteLineHTML(n.id, line, idx, false, false, eff, htmlArr ? htmlArr[idx] : '', ord);
  }).join('');
  return `<div class="node-content${listRowCls}" data-note-box="${escapeHTML(n.id)}">${rows}</div>`;
}

function foldPosStyleFor(pos) {
  if (settings.layout === 'org') {
    return `left:${Math.round(pos.width / 2 - 10)}px;bottom:-11px;`;
  }
  if (pos.side < 0) {
    return `left:-11px;top:${Math.round(pos.height / 2 - 10)}px;`;
  }
  return `right:-11px;top:${Math.round(pos.height / 2 - 10)}px;`;
}


function computeSiblingBadgeText(n, mode, customPrefix) {
  if (!n || !mode || mode === 'none') return '';
  const rawPrefix = customPrefix !== undefined ? customPrefix : (effectiveStyle(n).badgePrefix ?? 'STEP');
  const cleanPrefix = String(rawPrefix || '').trim().toUpperCase();
  const posInfo = typeof getCounterCardPosition === 'function'
    ? getCounterCardPosition(n, nodes)
    : { displayNum: 1 };
  const num = Math.max(1, Number(posInfo.displayNum) || 1);
  if (mode === 'alpha') {
    return String.fromCharCode(65 + ((num - 1) % 26));
  }
  if (mode === 'plain') {
    return String(num);
  }
  if (mode === 'step') {
    return cleanPrefix ? `${cleanPrefix} ${num}` : `${num}`;
  }
  return String(num).padStart(2, '0');
}

function applySiblingBadgePrefix(nodeId, nextPrefix, scopeOverride) {
  const clean = String(nextPrefix || '').replace(/\r?\n/g, ' ').trim().slice(0, 14).toUpperCase();
  const target = node(nodeId);
  if (!target) return false;
  pushHistory();
  const effectiveScope = scopeOverride || editScope;
  if (effectiveScope === 'map') {
    settings.badgePrefix = clean;
    if (clean || settings.badgeMode === 'none') settings.badgeMode = 'step';
    nodes.forEach(item => {
      if (item.style && item.style.badgePrefix !== undefined) delete item.style.badgePrefix;
      if (clean && item.style && item.style.badgeMode && item.style.badgeMode !== 'step') delete item.style.badgeMode;
    });
  } else {
    const sibs = target.parent === null ? [target] : children(target.parent);
    sibs.forEach(sib => {
      sib.style = sib.style || {};
      sib.style.badgePrefix = clean;
      if (clean || effectiveStyle(sib).badgeMode === 'none') sib.style.badgeMode = 'step';
      delete measuredHeights[sib.id];
    });
  }
  layout();
  persist();
  render();
  return true;
}

function computeHeaderShapeVars(shape, w, h, isSvg, isRoot) {
  const W = Math.max(120, Number(w) || 200);
  const H = Math.max(40, Number(h) || 72);
  const s = shape || 'rounded';
  const v = {
    '--hdr-bar-inset-x': '0px',
    '--hdr-bar-inset-y': '0px',
    '--hdr-bar-side-inset': '0px',
    '--hdr-bar-side-x': '0px',
    '--hdr-bar-thick': `${Math.max(5, Math.min(8, Math.round(H * 0.085)))}px`,
    '--hdr-bar-rad-top': '11px 11px 0 0',
    '--hdr-bar-rad-bottom': '0 0 11px 11px',
    '--hdr-bar-rad-left': '11px 0 0 11px',
    '--hdr-bar-rad-right': '0 11px 11px 0',
    '--banner-rad': '8px',
    '--banner-rad-bottom': '8px',
    '--banner-pad': '6px 10px',
    '--banner-margin-top': '-2px -4px 6px',
    '--banner-margin-bottom': '6px -4px -2px',
    '--banner-width': 'calc(100% + 8px)',
    '--cap-inset-x': '14px'
  };

  if (s === 'sharp' || s === 'offset-line' || s === 'quote' || s === 'quote-double') {
    v['--hdr-bar-rad-top'] = '0px';
    v['--hdr-bar-rad-bottom'] = '0px';
    v['--hdr-bar-rad-left'] = '0px';
    v['--hdr-bar-rad-right'] = '0px';
    v['--banner-rad'] = '2px';
    v['--banner-rad-bottom'] = '2px';
  } else if (s === 'chamfer' || s === 'notched') {
    const cut = Math.round(Math.min(18, W * 0.08));
    v['--hdr-bar-inset-x'] = `${cut}px`;
    v['--hdr-bar-side-inset'] = `${Math.round(Math.min(14, H * 0.2))}px`;
    v['--hdr-bar-rad-top'] = '0 0 4px 4px';
    v['--hdr-bar-rad-bottom'] = '4px 4px 0 0';
    v['--hdr-bar-rad-left'] = '0 4px 4px 0';
    v['--hdr-bar-rad-right'] = '4px 0 0 4px';
    v['--banner-rad'] = '4px';
    v['--banner-rad-bottom'] = '4px';
    v['--banner-width'] = '100%';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
    v['--cap-inset-x'] = `${cut + 4}px`;
  } else if (s === 'pill') {
    const pillR = Math.round(Math.min(28, H * 0.42));
    v['--hdr-bar-inset-x'] = `${pillR}px`;
    v['--hdr-bar-inset-y'] = '3px';
    v['--hdr-bar-thick'] = '5px';
    v['--hdr-bar-side-inset'] = `${Math.round(H * 0.28)}px`;
    v['--hdr-bar-side-x'] = '6px';
    v['--hdr-bar-rad-top'] = '999px';
    v['--hdr-bar-rad-bottom'] = '999px';
    v['--hdr-bar-rad-left'] = '999px';
    v['--hdr-bar-rad-right'] = '999px';
    v['--banner-rad'] = H < 86 ? '999px' : '16px 16px 8px 8px';
    v['--banner-rad-bottom'] = H < 86 ? '999px' : '8px 8px 16px 16px';
    v['--banner-pad'] = '5px 14px';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
    v['--banner-width'] = '100%';
    v['--cap-inset-x'] = `${pillR}px`;
  } else if (s === 'oval') {
    const ox = Math.round(W * 0.24);
    v['--hdr-bar-inset-x'] = `${ox}px`;
    v['--hdr-bar-inset-y'] = '8px';
    v['--hdr-bar-thick'] = '5px';
    v['--hdr-bar-side-inset'] = `${Math.round(H * 0.28)}px`;
    v['--hdr-bar-side-x'] = '14px';
    v['--hdr-bar-rad-top'] = '999px';
    v['--hdr-bar-rad-bottom'] = '999px';
    v['--hdr-bar-rad-left'] = '999px';
    v['--hdr-bar-rad-right'] = '999px';
    v['--banner-rad'] = '999px';
    v['--banner-rad-bottom'] = '999px';
    v['--banner-pad'] = '5px 14px';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
    v['--banner-width'] = '100%';
    v['--cap-inset-x'] = `${ox}px`;
  } else if (['cloud', 'cloud-flat', 'cloud-fluffy', 'cloud-stitch', 'wavy', 'thought', 'blob', 'burst', 'brush'].includes(s)) {
    const cx = Math.round(W * 0.23);
    const cy = s === 'burst' || s === 'thought' ? 16 : 13;
    v['--hdr-bar-inset-x'] = `${cx}px`;
    v['--hdr-bar-inset-y'] = `${cy}px`;
    v['--hdr-bar-thick'] = '5px';
    v['--hdr-bar-side-inset'] = `${Math.round(H * 0.28)}px`;
    v['--hdr-bar-side-x'] = '20px';
    v['--hdr-bar-rad-top'] = '999px';
    v['--hdr-bar-rad-bottom'] = '999px';
    v['--hdr-bar-rad-left'] = '999px';
    v['--hdr-bar-rad-right'] = '999px';
    v['--banner-rad'] = '12px';
    v['--banner-rad-bottom'] = '12px';
    v['--banner-pad'] = '5px 12px';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
    v['--banner-width'] = '100%';
    v['--cap-inset-x'] = `${cx}px`;
  } else if (['hexagon', 'parallelogram', 'ribbon', 'banner', 'bracket', 'chevron-bracket'].includes(s)) {
    const bx = s === 'ribbon' || s === 'banner' ? 24 : 20;
    v['--hdr-bar-inset-x'] = `${bx}px`;
    v['--hdr-bar-inset-y'] = '3px';
    v['--hdr-bar-thick'] = '5px';
    v['--hdr-bar-side-inset'] = `${Math.round(H * 0.22)}px`;
    v['--hdr-bar-side-x'] = `${Math.round(bx * 0.7)}px`;
    v['--hdr-bar-rad-top'] = '4px';
    v['--hdr-bar-rad-bottom'] = '4px';
    v['--hdr-bar-rad-left'] = '4px';
    v['--hdr-bar-rad-right'] = '4px';
    v['--banner-rad'] = '6px';
    v['--banner-rad-bottom'] = '6px';
    v['--banner-pad'] = '5px 10px';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
    v['--banner-width'] = '100%';
    v['--cap-inset-x'] = `${bx}px`;
  } else if (s === 'notebook') {
    v['--hdr-bar-inset-x'] = '24px';
    v['--hdr-bar-side-x'] = '22px';
    v['--hdr-bar-rad-top'] = '0 8px 0 0';
    v['--hdr-bar-rad-bottom'] = '0 0 8px 0';
    v['--banner-rad'] = '6px';
    v['--banner-rad-bottom'] = '6px';
    v['--banner-width'] = '100%';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
    v['--cap-inset-x'] = '28px';
  } else if (s === 'folder' || s === 'tab-top') {
    v['--hdr-bar-inset-y'] = '13px';
    v['--hdr-bar-inset-x'] = '4px';
    v['--hdr-bar-side-inset'] = '14px';
    v['--hdr-bar-rad-top'] = '4px 4px 0 0';
    v['--banner-width'] = '100%';
    v['--banner-margin-top'] = '2px 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
  } else if (s === 'speech') {
    v['--hdr-bar-inset-y'] = '10px';
    v['--hdr-bar-inset-x'] = '10px';
    v['--hdr-bar-thick'] = '5px';
    v['--hdr-bar-rad-top'] = '999px';
    v['--hdr-bar-rad-bottom'] = '999px';
    v['--banner-width'] = '100%';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
  } else if (s === 'torn' || s === 'wiggle') {
    v['--hdr-bar-inset-x'] = '10px';
    v['--hdr-bar-inset-y'] = '9px';
    v['--hdr-bar-thick'] = '5px';
    v['--hdr-bar-rad-top'] = '4px';
    v['--hdr-bar-rad-bottom'] = '4px';
    v['--banner-width'] = '100%';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
  } else if (s === 'leaf') {
    v['--hdr-bar-rad-top'] = '16px 4px 0 0';
    v['--hdr-bar-rad-bottom'] = '0 0 16px 4px';
    v['--banner-rad'] = '12px 4px 6px 6px';
    v['--banner-rad-bottom'] = '6px 6px 12px 4px';
    v['--banner-width'] = '100%';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
  } else if (isSvg) {
    v['--hdr-bar-inset-x'] = '6px';
    v['--hdr-bar-inset-y'] = '4px';
    v['--banner-width'] = '100%';
    v['--banner-margin-top'] = '0 0 6px';
    v['--banner-margin-bottom'] = '6px 0 0';
  }
  return v;
}

function computeNodeProgress(n, st) {
  if (n && n.content && n.content.kind === 'check' && Array.isArray(n.content.items) && n.content.items.length) {
    const done = n.content.items.filter(it => it.done).length;
    return Math.round((done / n.content.items.length) * 100);
  }
  const checkBlocks = n?.blocks?.filter(b => b.paragraph && b.lineType === 'check');
  if (checkBlocks && checkBlocks.length) {
    const done = checkBlocks.filter(b => b.done).length;
    return Math.round((done / checkBlocks.length) * 100);
  }
  return st.progressVal !== null && st.progressVal !== undefined ? st.progressVal : 65;
}


function isCellItemDarkFill(hex) {
  const s = String(hex || '').trim();
  if (!s || s === 'transparent' || s === 'glass') return false;
  if (/^#([0-9a-f]{3})$/i.test(s)) {
    const r = parseInt(s[1] + s[1], 16);
    const g = parseInt(s[2] + s[2], 16);
    const b = parseInt(s[3] + s[3], 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 130;
  }
  if (/^#([0-9a-f]{6})$/i.test(s)) {
    const r = parseInt(s.slice(1, 3), 16);
    const g = parseInt(s.slice(3, 5), 16);
    const b = parseInt(s.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 130;
  }
  return false;
}

function renderTableCellItemHTML(n, tableKey, rIdx, cIdx, item) {
  if (!n || !item || !item.id) return '';
  const nid = escapeHTML(n.id);
  const tkey = escapeHTML(tableKey);
  const iid = escapeHTML(item.id);
  const kind = item.kind || item.mediaType || 'image';
  const hostSt = effectiveStyle(n);
  const ns = (item.nodeStyle && typeof item.nodeStyle === 'object') ? item.nodeStyle : null;
  const itemSt = ns ? { ...hostSt, ...ns } : hostSt;
  const isItemSelected = typeof window !== 'undefined' && window.__selectedTableCellItemId === item.id;
  const hasSavedFill = Boolean(ns && ns.fill);
  const isItemDark = hasSavedFill
    ? isCellItemDarkFill(ns.fill)
    : (typeof isDarkColor === 'function' ? isDarkColor(hostSt.fill) : isCellItemDarkFill(hostSt.fill));
  const popSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5h4v4M13.5 2.5 7 9M6.5 4H3.8A1.3 1.3 0 0 0 2.5 5.3v6.9A1.3 1.3 0 0 0 3.8 13.5h6.9a1.3 1.3 0 0 0 1.3-1.3V9.5"/></svg>';
  const chromeHTML = `
    <div class="tbl-item-chrome" contenteditable="false" data-tbl-item-chrome="1">
      <button type="button" class="tbl-item-btn tbl-item-drag" data-tbl-item-drag="${iid}" data-tbl-node="${nid}" data-table-key="${tkey}" data-row="${rIdx}" data-col="${cIdx}" title="Drag to another cell or out to canvas" aria-label="Drag media">⋮⋮</button>
      <button type="button" class="tbl-item-btn" data-tbl-item-act="popout" data-tbl-item="${iid}" data-tbl-node="${nid}" data-table-key="${tkey}" data-row="${rIdx}" data-col="${cIdx}" title="Pop out to canvas" aria-label="Pop out to canvas">${popSVG}</button>
      <button type="button" class="tbl-item-btn is-del" data-tbl-item-act="remove" data-tbl-item="${iid}" data-tbl-node="${nid}" data-table-key="${tkey}" data-row="${rIdx}" data-col="${cIdx}" title="Remove from cell" aria-label="Remove from cell">×</button>
    </div>
  `;
  const resizeHandleHTML = `
    <div class="tbl-item-resize-handle" data-tbl-item-resize="${iid}" data-tbl-node="${nid}" data-table-key="${tkey}" data-row="${rIdx}" data-col="${cIdx}" contenteditable="false" title="Drag corner to resize inside cell">
      <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9.5 4.5v2.2a2.8 2.8 0 0 1-2.8 2.8H4.5"/></svg>
    </div>
  `;

  const wrapStyleParts = [];
  const savedW = Number.isFinite(Number(item.width)) && Number(item.width) > 0 ? Math.round(Number(item.width)) : 0;
  const savedH = Number.isFinite(Number(item.height)) && Number(item.height) > 0 ? Math.round(Number(item.height)) : 0;
  if (savedW > 0) {
    wrapStyleParts.push(`width:${savedW}px`);
    wrapStyleParts.push('max-width:100%');
  }
  if (hasSavedFill) {
    const cssFill = ns.fill === 'transparent' ? 'transparent' : (ns.fill === 'glass' ? 'rgba(255,255,255,0.72)' : ns.fill);
    wrapStyleParts.push(`background:${escapeHTML(cssFill)}`);
    wrapStyleParts.push(`--card-fill:${escapeHTML(ns.fill === 'transparent' ? '#ffffff' : cssFill)}`);
  }
  if (ns && ns.textColor) {
    wrapStyleParts.push(`color:${escapeHTML(ns.textColor)}`);
    wrapStyleParts.push(`--card-text-color:${escapeHTML(ns.textColor)}`);
  } else if (hasSavedFill && isItemDark) {
    wrapStyleParts.push('color:#f4f4f5');
    wrapStyleParts.push('--card-text-color:#f4f4f5');
  }
  if (ns && ns.borderStyle === 'none') {
    wrapStyleParts.push('border-width:0');
    wrapStyleParts.push('border-color:transparent');
  } else if (ns && (ns.borderColor || ns.borderWidth || ns.borderStyle)) {
    const bw = ns.borderWidth ? `${Number(ns.borderWidth)}px` : '1.5px';
    const bs = ns.borderStyle || 'solid';
    const bc = ns.borderColor || 'rgba(15,23,42,0.18)';
    wrapStyleParts.push(`border:${bw} ${escapeHTML(bs)} ${escapeHTML(bc)}`);
    wrapStyleParts.push(`--frame-color:${escapeHTML(bc)}`);
  }
  if (ns && ns.font && typeof fontVar === 'function') {
    wrapStyleParts.push(`font-family:${fontVar(ns.font)}`);
  }
  if (ns && ns.shadowColor) {
    wrapStyleParts.push(`--shadow-color:${escapeHTML(ns.shadowColor)}`);
  }
  if (kind === 'image' && item.pad !== undefined && item.pad !== null && Number.isFinite(Number(item.pad))) {
    wrapStyleParts.push(`--cm-img-pad:${Math.max(0, Math.min(48, Math.round(Number(item.pad))))}px`);
  }

  let bodyHTML = '';
  if (kind === 'card') {
    const snap = (item.cardSnapshot && typeof item.cardSnapshot === 'object') ? item.cardSnapshot : {};
    const vStyle = { ...(snap.style || {}), ...(ns || {}) };
    const vW = savedW || 220;
    const vH = savedH || 76;
    const vNode = {
      id: item.id,
      parent: null,
      title: snap.title || item.title || 'Card',
      titleHtml: snap.titleHtml || '',
      subtitle: snap.subtitle || '',
      subtitleHtml: snap.subtitleHtml || '',
      content: snap.content || null,
      blocks: Array.isArray(snap.blocks) ? snap.blocks.filter(b => b && b.kind !== 'table') : [],
      rows: Array.isArray(snap.rows) ? snap.rows : [],
      attachments: Array.isArray(snap.attachments) ? snap.attachments : [],
      pageBlock: Boolean(snap.pageBlock),
      pageBlockRole: snap.pageBlockRole || '',
      lineType: snap.lineType || '',
      done: Boolean(snap.done),
      style: vStyle,
      _inTableCell: true
    };
    bodyHTML = cardMarkup(vNode, { x: 0, y: 0, width: vW, height: vH, depth: 1, side: 0, branch: 0 }, new Set());
    // Clear outer wrapper bg/border so the embedded card owns its exact shape, fill, border, and shadow
    wrapStyleParts.length = 0;
    if (savedW > 0) {
      wrapStyleParts.push(`width:${savedW}px`);
      wrapStyleParts.push('max-width:100%');
    }
  } else if (kind === 'audio') {
    const defaultAudioH = item.navigator === 'vinyl' ? 290 : (item.navigator === 'vinyl-sleeve' ? 232 : 96);
    const h = savedH || defaultAudioH;
    const hasSrc = Boolean(item.src);
    const nav = item.navigator || 'editorial';
    const isPlaying = typeof isAudioBlockPlaying === 'function' ? isAudioBlockPlaying(item.id) : false;
    const resolvedTxt = (ns && ns.textColor) || (hasSavedFill && isItemDark ? '#f4f4f5' : '');
    const titleFont = ns
      ? `${ns.font && typeof fontVar === 'function' ? `font-family:${fontVar(ns.font)};` : ''}${ns.size ? `font-size:${ns.size}px;` : ''}${ns.bold ? 'font-weight:700;' : ''}${ns.italic ? 'font-style:italic;' : ''}${resolvedTxt ? `color:${escapeHTML(resolvedTxt)};` : ''}`
      : '';
    const playerHTML = renderAudioPlayerUI({
      nodeId: n.id,
      audioId: item.id,
      audioData: item,
      st: itemSt,
      titleFont,
      inlinePrefixHTML: '',
      isStandalone: false,
      showInlineSourceBar: false,
      height: h
    });
    const audioBlockStyle = savedH ? ` style="min-height:${h}px;"` : '';
    bodyHTML = `
      <div class="card-media-block card-audio-block tbl-audio-item audio-nav-${escapeHTML(nav)}${isPlaying ? ' is-playing' : ''}${hasSrc ? ' has-src' : ' is-empty-audio'}${isItemDark ? ' is-dark-fill' : ''}${resolvedTxt ? ' has-custom-text-color' : ''}" data-custom-block="${iid}" data-custom-kind="audio" data-custom-node="${nid}" data-audio-id="${iid}" data-tbl-audio="1"${audioBlockStyle}>
        ${playerHTML}
      </div>
    `;
  } else if (kind === 'video') {
    const h = savedH || 126;
    if (item.embedUrl) {
      const player = item.isDirectVideo
        ? `<video class="tbl-item-video" ${renderMediaSrcAttrs(item.embedUrl)}${renderMediaPosterAttrs(item.thumbSrc)} controls playsinline preload="metadata"></video>`
        : `<iframe class="tbl-item-iframe" ${renderMediaSrcAttrs(item.embedUrl)} allowfullscreen loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>`;
      bodyHTML = `
        <div class="tbl-item-frame" style="--tbl-media-h:${h}px;">${player}</div>
        ${item.caption ? `<div class="tbl-item-cap">${escapeHTML(item.caption)}</div>` : ''}
      `;
    } else {
      bodyHTML = `
        <div class="tbl-item-empty" data-tbl-item-act="pick" data-tbl-item="${iid}" data-tbl-node="${nid}" data-table-key="${tkey}" data-row="${rIdx}" data-col="${cIdx}"${savedH ? ` style="min-height:${h}px;"` : ''}>
          <span>Video · Drop or click to add</span>
        </div>
      `;
    }
  } else if (kind === 'pdf') {
    const h = savedH || 156;
    const pdfTitle = item.title || item.caption || 'PDF Document';
    const rawPdfSrc = String(item.src || '').trim();
    const idbFallback = item.assetBlobId && typeof toIdbMediaRef === 'function' ? toIdbMediaRef(item.assetBlobId) : '';
    const effectivePdfSrc = (rawPdfSrc && !rawPdfSrc.startsWith('blob:')) ? rawPdfSrc : (idbFallback || rawPdfSrc);
    const isExternalPdf = /^https?:\/\//i.test(effectivePdfSrc) || effectivePdfSrc.startsWith('/');
    if (effectivePdfSrc) {
      const readBtn = `<button type="button" class="cm-doc-open is-read-source" data-open-pdf-src="${escapeHTML(effectivePdfSrc)}" data-open-pdf-title="${escapeHTML(pdfTitle)}" data-stop-tbl-select="1" title="Open in Source Reader">Read</button>`;
      const openLink = isExternalPdf
        ? `<a class="cm-doc-open" ${renderMediaHrefAttrs(effectivePdfSrc)} target="_blank" rel="noopener noreferrer" data-stop-tbl-select="1">Open</a>`
        : '';
      bodyHTML = `
        <div class="tbl-doc-shell" style="--tbl-media-h:${h}px;">
          <div class="cm-doc-head">
            <span class="cm-doc-badge" aria-hidden="true">PDF</span>
            <span class="cm-doc-title" title="${escapeHTML(pdfTitle)}">${escapeHTML(pdfTitle)}</span>
            ${readBtn}
            ${openLink}
          </div>
          ${renderPdfPreviewStageHTML(effectivePdfSrc, { page: item.pdfPage || 1, pageCount: item.pageCount || 0, thumbSrc: item.thumbSrc || '', compact: true })}
        </div>
      `;
    } else {
      bodyHTML = `
        <div class="tbl-item-empty" data-tbl-item-act="pick" data-tbl-item="${iid}" data-tbl-node="${nid}" data-table-key="${tkey}" data-row="${rIdx}" data-col="${cIdx}"${savedH ? ` style="min-height:${h}px;"` : ''}>
          <span>PDF · Drop or click to upload</span>
        </div>
      `;
    }
  } else if (kind === 'embed') {
    const h = savedH || 140;
    const embedSrc = item.embedUrl || item.url || '';
    const embedTitle = item.title || item.caption || embedSrc || 'Embedded link';
    if (embedSrc) {
      const safeOpen = /^https?:\/\//i.test(embedSrc) ? embedSrc : '';
      const frameSrc = resolveWebEmbedIframeSrc(embedSrc);
      const openLink = safeOpen
        ? `<a class="cm-doc-open" href="${escapeHTML(safeOpen)}" target="_blank" rel="noopener noreferrer" data-stop-tbl-select="1">Open</a>`
        : '';
      bodyHTML = `
        <div class="tbl-doc-shell" style="--tbl-media-h:${h}px;">
          <div class="cm-doc-head">
            <span class="cm-doc-badge cm-embed-badge" aria-hidden="true">WEB</span>
            <span class="cm-doc-title" title="${escapeHTML(embedTitle)}">${escapeHTML(embedTitle)}</span>
            ${openLink}
          </div>
          <iframe class="cm-embed-frame tbl-doc-frame" src="${escapeHTML(frameSrc)}" title="${escapeHTML(embedTitle)}" loading="lazy" sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe>
        </div>
      `;
    } else {
      bodyHTML = `
        <div class="tbl-item-empty"${savedH ? ` style="min-height:${h}px;"` : ''}>
          <span>Web Embed · Paste URL via pop-out</span>
        </div>
      `;
    }
  } else if (kind === 'gallery') {
    const items = Array.isArray(item.items) ? item.items : [];
    const h = savedH || 148;
    if (items.length) {
      const shown = items.slice(0, 4);
      const gridCls = shown.length === 1 ? 'is-1' : (shown.length === 2 ? 'is-2' : 'is-multi');
      const tiles = shown.map((it, idx) => {
        const vis = resolveMediaCardVisual(it);
        const isLastMore = idx === 3 && items.length > 4;
        return `
          <div class="tbl-gal-tile${vis.surfaceCls}" style="${vis.surfaceStyle}">
            <img ${renderMediaSrcAttrs(it.src, it.thumbSrc || '')} alt="${escapeHTML(it.caption || `Photo ${idx + 1}`)}" style="${vis.imgStyle}" draggable="false" />
            ${isLastMore ? `<span class="tbl-gal-more">+${items.length - 3}</span>` : ''}
          </div>
        `;
      }).join('');
      bodyHTML = `
        <div class="tbl-gal-shell ${gridCls}" style="--tbl-media-h:${h}px;">
          ${tiles}
          <span class="tbl-gal-count">${items.length}</span>
        </div>
        ${item.caption ? `<div class="tbl-item-cap">${escapeHTML(item.caption)}</div>` : ''}
      `;
    } else {
      bodyHTML = `
        <div class="tbl-item-empty" data-tbl-item-act="pick" data-tbl-item="${iid}" data-tbl-node="${nid}" data-table-key="${tkey}" data-row="${rIdx}" data-col="${cIdx}"${savedH ? ` style="min-height:${h}px;"` : ''}>
          <span>Gallery · Drop photos here</span>
        </div>
      `;
    }
  } else {
    const h = savedH || 116;
    const vis = resolveMediaCardVisual(item);
    if (item.src) {
      const fitStyle = (item.fit === 'contain' || vis.isPng) ? 'object-fit:contain;' : '';
      const imgStyle = `${fitStyle}${vis.imgStyle}`;
      bodyHTML = `
        <div class="tbl-item-frame${vis.surfaceCls}" style="--tbl-media-h:${h}px;${vis.surfaceStyle}">
          <img class="tbl-item-img" ${renderMediaSrcAttrs(item.src, item.thumbSrc || '')} alt="${escapeHTML(item.caption || 'Cell image')}"${imgStyle ? ` style="${imgStyle}"` : ''} draggable="false" />
        </div>
        ${item.caption ? `<div class="tbl-item-cap">${escapeHTML(item.caption)}</div>` : ''}
      `;
    } else {
      bodyHTML = `
        <div class="tbl-item-empty" data-tbl-item-act="pick" data-tbl-item="${iid}" data-tbl-node="${nid}" data-table-key="${tkey}" data-row="${rIdx}" data-col="${cIdx}"${savedH ? ` style="min-height:${h}px;"` : ''}>
          <span>Image · Drop or click to upload</span>
        </div>
      `;
    }
  }

  const wrapCls = [
    'tbl-cell-item',
    `is-kind-${escapeHTML(kind)}`,
    isItemSelected ? 'is-selected' : '',
    hasSavedFill ? 'has-custom-fill' : '',
    isItemDark ? 'is-dark-fill' : '',
    savedW > 0 ? 'has-saved-w' : ''
  ].filter(Boolean).join(' ');
  const wrapStyleAttr = wrapStyleParts.length ? ` style="${wrapStyleParts.join(';')};"` : '';
  return `<div class="${wrapCls}" data-tbl-cell-item="${iid}" data-tbl-item-kind="${escapeHTML(kind)}" data-tbl-node="${nid}" data-table-key="${tkey}" data-row="${rIdx}" data-col="${cIdx}" contenteditable="false"${wrapStyleAttr}>${chromeHTML}${bodyHTML}${resizeHandleHTML}</div>`;
}

function renderInteractiveTableHTML(n, tblData, tableKey = 'table') {
  if (!n || !tblData || !Array.isArray(tblData.rows) || !tblData.rows.length) return '';
  const rows = tblData.rows;
  const colCount = rows[0].length || 2;
  const widths = Array.isArray(tblData.colWidths) && tblData.colWidths.length === colCount
    ? tblData.colWidths
    : Array.from({ length: colCount }, () => 100 / colCount);
  const rowHeights = Array.isArray(tblData.rowHeights) ? tblData.rowHeights : [];
  const cellItemsMap = (tblData.cellItems && typeof tblData.cellItems === 'object') ? tblData.cellItems : null;
  const colgroup = `<colgroup>${widths.map(w => `<col style="width:${Number(w).toFixed(1)}%;">`).join('')}</colgroup>`;
  const isSchedule = tblData.style === 'schedule';
  const isLedger = tblData.style === 'ledger';
  const bodyRows = rows.map((row, rIdx) => {
    const tag = (!isSchedule && rIdx === 0) ? 'th' : 'td';
    const isTotalRow = isLedger && rIdx === rows.length - 1 && rIdx > 0 && /total/i.test(String(row[0] ?? ''));
    const rhVal = rowHeights[rIdx];
    const rh = rhVal ? ` style="height:${Math.round(rhVal)}px;"` : '';
    const cells = row.map((cell, cIdx) => {
      const items = cellItemsMap && Array.isArray(cellItemsMap[`${rIdx}:${cIdx}`]) ? cellItemsMap[`${rIdx}:${cIdx}`] : [];
      const textVal = String(cell ?? '');
      if (items.length) {
        const itemsHTML = items.map(it => renderTableCellItemHTML(n, tableKey, rIdx, cIdx, it)).join('');
        return `<${tag} class="has-cell-items" contenteditable="false" spellcheck="false" data-table-cell="${escapeHTML(n.id)}" data-table-key="${escapeHTML(tableKey)}" data-row="${rIdx}" data-col="${cIdx}" data-cell-container="1"><div class="tbl-cell-text${textVal ? '' : ' is-empty'}" data-tbl-cell-text="1" contenteditable="false" spellcheck="false">${escapeHTML(textVal)}</div><div class="tbl-cell-items" data-tbl-cell-items="${rIdx}:${cIdx}" contenteditable="false">${itemsHTML}</div></${tag}>`;
      }
      return `<${tag} contenteditable="false" spellcheck="false" data-table-cell="${escapeHTML(n.id)}" data-table-key="${escapeHTML(tableKey)}" data-row="${rIdx}" data-col="${cIdx}" data-cell-container="1">${escapeHTML(textVal)}</${tag}>`;
    }).join('');
    return `<tr data-tbl-row="${rIdx}"${isTotalRow ? ' class="is-total-row"' : ''}${rh}>${cells}</tr>`;
  }).join('');
  return `
    <div class="card-mini-table-wrap${isSchedule ? ' is-schedule-table' : (isLedger ? ' is-ledger-table' : '')}" data-mini-table="${escapeHTML(n.id)}" data-table-key="${escapeHTML(tableKey)}">
      <div class="card-mini-table-dragbar" data-table-dragbar="1" title="Drag to move table">⋮⋮⋮</div>
      <table class="card-mini-table">${colgroup}<tbody>${bodyRows}</tbody></table>
      <div class="ls-tbl-overlay" data-tbl-overlay="1" aria-hidden="true"></div>
      <div class="mini-table-controls" contenteditable="false">
        <button type="button" class="mini-tbl-btn" data-tbl-act="add-row" data-tbl-node="${escapeHTML(n.id)}" data-table-key="${escapeHTML(tableKey)}" title="Add row">+Row</button>
        <button type="button" class="mini-tbl-btn" data-tbl-act="add-col" data-tbl-node="${escapeHTML(n.id)}" data-table-key="${escapeHTML(tableKey)}" title="Add column">+Col</button>
        <button type="button" class="mini-tbl-btn" data-tbl-act="remove" data-tbl-node="${escapeHTML(n.id)}" data-table-key="${escapeHTML(tableKey)}" title="Remove table">×</button>
      </div>
    </div>
  `;
}

function renderMiniTableHTML(n) {
  return n && n.table ? renderInteractiveTableHTML(n, n.table, 'table') : '';
}

function resolveBlockBgValue(bg) {
  if (!bg) return '';
  if (bg === 'glass') return 'rgba(255,255,255,0.72)';
  return bg;
}
function isLightBlockBg(bg) {
  if (!bg) return false;
  if (bg === 'glass') return true;
  if (!/^#[0-9a-f]{6}$/i.test(bg)) return false;
  const r = parseInt(bg.slice(1, 3), 16);
  const g = parseInt(bg.slice(3, 5), 16);
  const b = parseInt(bg.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) >= 168;
}
function resolveBlockBorderCSS(border, borderColor) {
  if (!border || border === 'none') return border === 'none' ? 'none' : '';
  const col = borderColor || (border === 'ink' ? '#2b2f36' : '');
  if (border === 'ink') return `1.25px solid ${col || '#2b2f36'}`;
  if (border === 'subtle') return `1px solid ${col || 'rgba(15,17,21,0.14)'}`;
  if (border === 'solid') return `1.5px solid ${col || 'rgba(15,17,21,0.42)'}`;
  if (border === 'dashed') return `1.5px dashed ${col || 'rgba(15,17,21,0.32)'}`;
  return '';
}
function resolveBlockRadiusPx(radius) {
  if (radius === 'sharp') return '0px';
  if (radius === 'soft') return '7px';
  if (radius === 'round') return '10px';
  if (radius === 'pill') return '18px';
  return '';
}

function renderDefaultAudioCoverSVG() {
  return `<svg class="card-audio-default-cover" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="audSkyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ece7e1"/>
        <stop offset="58%" stop-color="#e7e0d9"/>
        <stop offset="100%" stop-color="#d8cdc3"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#audSkyGrad)"/>
    <g stroke-linecap="round" fill="none">
      <path d="M22 122 C24 98, 28 74, 38 48" stroke="#9d7b60" stroke-width="1.3" opacity="0.72"/>
      <path d="M38 48 C34 55, 29 63, 25 71 M37 51 C39 58, 40 66, 39 74 M35 58 C29 64, 24 72, 21 82 M33 65 C37 71, 39 80, 38 90 M30 76 C24 83, 19 92, 16 102" stroke="#c8ac93" stroke-width="1.7" opacity="0.78"/>
      <path d="M38 48 C35 57, 32 66, 30 76 M36 56 C41 63, 44 71, 44 80 M33 68 C27 75, 24 85, 23 94" stroke="#8b6950" stroke-width="1.1" opacity="0.72"/>
      <path d="M56 122 C54 102, 57 82, 65 62" stroke="#a6866c" stroke-width="1.2" opacity="0.65"/>
      <path d="M65 62 C61 69, 57 77, 54 86 M64 66 C67 73, 69 81, 69 90 M61 75 C56 83, 53 91, 51 101 M59 83 C63 90, 65 98, 65 108" stroke="#d4bda7" stroke-width="1.8" opacity="0.82"/>
      <path d="M84 122 C86 106, 91 90, 99 76" stroke="#8a6850" stroke-width="1.15" opacity="0.68"/>
      <path d="M99 76 C94 82, 90 90, 88 99 M98 79 C102 86, 104 94, 104 103 M94 89 C88 96, 84 104, 82 114 M92 97 C96 104, 98 112, 98 120" stroke="#b9987d" stroke-width="1.6" opacity="0.76"/>
      <path d="M8 122 C10 108, 12 94, 18 82" stroke="#7c5d46" stroke-width="1.2" opacity="0.66"/>
      <path d="M18 82 C13 89, 10 98, 8 107 M17 86 C21 93, 23 101, 22 111 M13 96 C9 103, 5 111, 3 119" stroke="#a68468" stroke-width="1.6" opacity="0.75"/>
      <path d="M40 122 C43 108, 49 95, 58 84" stroke="#795942" stroke-width="1.1" opacity="0.6"/>
      <path d="M58 84 C52 91, 47 99, 44 109 M56 89 C60 95, 62 103, 62 112" stroke="#bfa084" stroke-width="1.5" opacity="0.72"/>
      <path d="M104 122 C107 109, 111 97, 117 88" stroke="#99775c" stroke-width="1.1" opacity="0.62"/>
      <path d="M117 88 C112 95, 108 103, 106 112 M115 94 C118 101, 119 109, 118 118" stroke="#cfb49c" stroke-width="1.5" opacity="0.72"/>
    </g>
    <g fill="#f5efe9" opacity="0.48">
      <ellipse cx="42" cy="54" rx="9" ry="3.2" transform="rotate(-26 42 54)"/>
      <ellipse cx="66" cy="70" rx="8" ry="2.8" transform="rotate(-22 66 70)"/>
      <ellipse cx="97" cy="84" rx="7" ry="2.5" transform="rotate(-18 97 84)"/>
    </g>
  </svg>`;
}

function renderCustomBlockHTML(n, blk, blockMap, rowMap) {
  if (!n || !blk) return '';
  const nid = escapeHTML(n.id);
  const bid = escapeHTML(blk.id);
  const radCls = blk.blockRadius ? ` is-rad-${blk.blockRadius}` : '';
  const patCls = blk.blockPattern && blk.blockPattern !== 'none' ? ` is-pat-${blk.blockPattern}` : '';
  if (blk.kind === 'image') {
    const h = blk.height || 114;
    const styledFrame = Boolean(blk.blockBg || (blk.blockBorder && blk.blockBorder !== 'none') || blk.blockRadius);
    const imgVars = [`--media-h:${h}px`];
    if (styledFrame) {
      const bd = resolveBlockBorderCSS(blk.blockBorder || 'ink', blk.blockBorderColor || '#2c2b29');
      if (bd) imgVars.push(`--blk-bd:${bd}`);
      const rpx = resolveBlockRadiusPx(blk.blockRadius || 'round');
      if (rpx) imgVars.push(`--blk-rad:${rpx}`);
      const bgv = resolveBlockBgValue(blk.blockBg || '#fbfaf5');
      if (bgv) imgVars.push(`--blk-bg:${bgv}`);
    }
    const isBlkPng = typeof isPngImageSrc === 'function' && isPngImageSrc(blk.src);
    const cls = `card-media-block${styledFrame ? ' is-styled-frame' : ''}${isBlkPng ? ' is-png' : ''}`;
    if (blk.src) {
      const imgStyle = (blk.fit === 'contain' || isBlkPng) ? ' style="object-fit:contain;"' : '';
      const capHTML = blk.caption ? `<div class="card-media-caption">${escapeHTML(blk.caption)}</div>` : '';
      return `
        <div class="${cls}" data-custom-block="${bid}" data-custom-kind="image" data-custom-node="${nid}" style="${imgVars.join(';')};">
          <div class="card-media-frame${isBlkPng ? ' is-png is-card-white' : ''}">
            <img ${renderMediaSrcAttrs(blk.src, blk.thumbSrc || '')} alt="${escapeHTML(blk.caption || 'Card image')}"${imgStyle} />
            <div class="card-media-actions">
              <button type="button" class="mini-tbl-btn" data-blk-act="img-pick" data-blk-node="${nid}" data-blk-id="${bid}" title="Replace image">Replace</button>
              <button type="button" class="mini-tbl-btn" data-blk-act="blk-remove" data-blk-node="${nid}" data-blk-id="${bid}" title="Remove image">×</button>
            </div>
          </div>
          ${capHTML}
          <div class="card-media-resize-h" data-media-resize="${bid}" data-media-node="${nid}" title="Drag to resize height"></div>
        </div>
      `;
    }
    return `
      <div class="${cls}" data-custom-block="${bid}" data-custom-kind="image" data-custom-node="${nid}" style="${imgVars.join(';')};">
        <div class="card-media-placeholder" data-blk-act="img-pick" data-blk-node="${nid}" data-blk-id="${bid}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/></svg>
          <span>Add Image</span>
          <small>Click to upload or paste URL below</small>
          <div class="card-video-form" data-stop-img-pick="1">
            <input type="url" placeholder="https://… image URL" data-img-url-input="${bid}" />
            <button type="button" data-blk-act="img-url" data-blk-node="${nid}" data-blk-id="${bid}">Add</button>
          </div>
        </div>
      </div>
    `;
  }
  if (blk.kind === 'video') {
    const h = blk.height || 132;
    if (blk.embedUrl) {
      const capHTML = blk.caption ? `<div class="card-media-caption">${escapeHTML(blk.caption)}</div>` : '';
      const player = blk.isDirectVideo
        ? `<video ${renderMediaSrcAttrs(blk.embedUrl)} controls playsinline></video>`
        : `<iframe ${renderMediaSrcAttrs(blk.embedUrl)} allowfullscreen loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>`;
      return `
        <div class="card-media-block" data-custom-block="${bid}" data-custom-kind="video" data-custom-node="${nid}" style="--media-h:${h}px;">
          <div class="card-media-frame">
            ${player}
            <div class="card-media-actions">
              <button type="button" class="mini-tbl-btn" data-blk-act="vid-clear" data-blk-node="${nid}" data-blk-id="${bid}" title="Change video">Change</button>
              <button type="button" class="mini-tbl-btn" data-blk-act="blk-remove" data-blk-node="${nid}" data-blk-id="${bid}" title="Remove video">×</button>
            </div>
          </div>
          ${capHTML}
          <div class="card-media-resize-h" data-media-resize="${bid}" data-media-node="${nid}" title="Drag to resize height"></div>
        </div>
      `;
    }
    return `
      <div class="card-media-block" data-custom-block="${bid}" data-custom-kind="video" data-custom-node="${nid}">
        <div class="card-media-placeholder" style="cursor:default;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m10 9.5 5 2.5-5 2.5v-5Z" fill="currentColor" stroke="none"/></svg>
          <span>Embed Video</span>
          <small>YouTube, Vimeo, or MP4 link</small>
          <div class="card-video-form">
            <input type="url" placeholder="Paste video URL…" data-vid-url-input="${bid}" value="${escapeHTML(blk.url || '')}" />
            <button type="button" data-blk-act="vid-embed" data-blk-node="${nid}" data-blk-id="${bid}">Embed</button>
          </div>
        </div>
        <div class="card-media-actions">
          <button type="button" class="mini-tbl-btn" data-blk-act="blk-remove" data-blk-node="${nid}" data-blk-id="${bid}" title="Remove video placeholder">×</button>
        </div>
      </div>
    `;
  }
  if (blk.kind === 'embed') {
    const embedSrc = blk.embedUrl || blk.url || '';
    const embedTitle = blk.title || blk.caption || blk.domain || embedSrc || 'Embedded link';
    const safeOpen = /^https?:\/\//i.test(embedSrc) ? embedSrc : '';
    const isBookmark = blk.displayMode === 'bookmark';
    const isLinkCard = blk.displayMode === 'link-card';
    const h = blk.height || (isBookmark ? (blk.coverSrc ? 210 : 124) : (isLinkCard ? 104 : 180));
    const openLink = safeOpen
      ? `<a class="cm-doc-open" href="${escapeHTML(safeOpen)}" target="_blank" rel="noopener noreferrer" title="Open link in new tab" data-stop-cm-pick="1">Open</a>`
      : '';
    if (isLinkCard) {
      const domainLbl = blk.domain || (typeof parseSourceDomain === 'function' ? parseSourceDomain(embedSrc) : '') || 'Website';
      const favHTML = blk.favicon && /^https?:\/\//i.test(blk.favicon)
        ? `<img class="cm-bm-fav" src="${escapeHTML(blk.favicon)}" alt="" loading="lazy" draggable="false" onerror="this.style.display='none'" />`
        : `<svg class="cm-bm-globe" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M2.6 8h10.8"/><ellipse cx="8" cy="8" rx="2.4" ry="5.6"/></svg>`;
      const openHref = safeOpen
        ? `<a class="cm-lc-open" href="${escapeHTML(safeOpen)}" target="_blank" rel="noopener noreferrer" title="Open ${escapeHTML(safeOpen)}" data-stop-cm-pick="1">Open ↗</a>`
        : '';
      return `
        <div class="card-media-block card-embed-block is-link-card" data-custom-block="${bid}" data-custom-kind="embed" data-custom-node="${nid}">
          <div class="cm-link-card">
            <div class="cm-lc-title" contenteditable="true" spellcheck="false" data-link-card-title="${bid}" data-blk-node="${nid}" data-placeholder="Card title">${escapeHTML(blk.title || domainLbl)}</div>
            <div class="cm-lc-desc" contenteditable="true" spellcheck="false" data-link-card-desc="${bid}" data-blk-node="${nid}" data-placeholder="Add a description…">${escapeHTML(blk.description || '')}</div>
            <div class="cm-lc-foot">
              <span class="cm-lc-origin">${favHTML}<span class="cm-lc-domain">${escapeHTML(domainLbl)}</span></span>
              ${openHref}
            </div>
          </div>
          <div class="card-media-actions">
            <button type="button" class="mini-tbl-btn" data-blk-act="link-card-popout" data-blk-node="${nid}" data-blk-id="${bid}" title="Pop out as a standalone designable card">Card ↗</button>
            <button type="button" class="mini-tbl-btn" data-blk-act="blk-remove" data-blk-node="${nid}" data-blk-id="${bid}" title="Remove link card">×</button>
          </div>
        </div>
      `;
    }
    if (isBookmark) {
      const domainLbl = blk.domain || (typeof parseSourceDomain === 'function' ? parseSourceDomain(embedSrc) : '') || 'Website';
      const coverHTML = blk.coverSrc && /^https?:\/\//i.test(blk.coverSrc)
        ? `<div class="cm-bm-cover"><img src="${escapeHTML(blk.coverSrc)}" alt="" loading="lazy" draggable="false" /></div>`
        : '';
      const favHTML = blk.favicon && /^https?:\/\//i.test(blk.favicon)
        ? `<img class="cm-bm-fav" src="${escapeHTML(blk.favicon)}" alt="" loading="lazy" draggable="false" onerror="this.style.display='none'" />`
        : `<svg class="cm-bm-globe" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M2.6 8h10.8"/><ellipse cx="8" cy="8" rx="2.4" ry="5.6"/></svg>`;
      const descHTML = blk.description
        ? `<div class="cm-bm-desc">${escapeHTML(blk.description)}</div>`
        : '';
      return `
        <div class="card-media-block card-embed-block is-bookmark" data-custom-block="${bid}" data-custom-kind="embed" data-custom-node="${nid}" style="--media-h:${h}px;">
          <div class="cm-bookmark-card">
            ${coverHTML}
            <div class="cm-bm-body">
              <div class="cm-bm-top">
                <span class="cm-bm-origin">${favHTML}<span class="cm-bm-domain">${escapeHTML(domainLbl)}</span></span>
                <span class="cm-bm-acts">${openLink}</span>
              </div>
              <div class="cm-bm-title" title="${escapeHTML(embedTitle)}">${escapeHTML(embedTitle)}</div>
              ${descHTML}
            </div>
          </div>
          <div class="card-media-actions">
            <button type="button" class="mini-tbl-btn" data-blk-act="blk-remove" data-blk-node="${nid}" data-blk-id="${bid}" title="Remove bookmark">×</button>
          </div>
          <div class="card-media-resize-h" data-media-resize="${bid}" data-media-node="${nid}" title="Drag to resize height"></div>
        </div>
      `;
    }
    const frameSrc = resolveWebEmbedIframeSrc(embedSrc);
    return `
      <div class="card-media-block card-embed-block" data-custom-block="${bid}" data-custom-kind="embed" data-custom-node="${nid}" style="--media-h:${h}px;">
        <div class="cm-doc-shell">
          <div class="cm-doc-head">
            <span class="cm-doc-badge cm-embed-badge" aria-hidden="true">WEB</span>
            <span class="cm-doc-title" title="${escapeHTML(embedTitle)}">${escapeHTML(embedTitle)}</span>
            ${openLink}
          </div>
          <iframe class="cm-el cm-embed-frame" src="${escapeHTML(frameSrc)}" title="${escapeHTML(embedTitle)}" loading="lazy" sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe>
        </div>
        <div class="card-media-actions">
          <button type="button" class="mini-tbl-btn" data-blk-act="blk-remove" data-blk-node="${nid}" data-blk-id="${bid}" title="Remove embed">×</button>
        </div>
        <div class="card-media-resize-h" data-media-resize="${bid}" data-media-node="${nid}" title="Drag to resize height"></div>
      </div>
    `;
  }
  if (blk.kind === 'audio') {
    const h = blk.height || (blk.navigator === 'vinyl-sleeve' ? 224 : 108);
    const hasSrc = Boolean(blk.src);
    const nav = blk.navigator || 'editorial';
    const isSourceOpen = false;
    const playerHTML = renderAudioPlayerUI({
      nodeId: n.id,
      audioId: blk.id,
      audioData: blk,
      st: effectiveStyle(n),
      titleFont: '',
      inlinePrefixHTML: '',
      isStandalone: false,
      showInlineSourceBar: isSourceOpen,
      height: h
    });
    const isPlaying = typeof isAudioBlockPlaying === 'function' ? isAudioBlockPlaying(blk.id) : false;
    return `
      <div class="card-media-block card-audio-block audio-nav-${escapeHTML(nav)}${isPlaying ? ' is-playing' : ''}${hasSrc ? ' has-src' : ' is-empty-audio'}" data-custom-block="${bid}" data-custom-kind="audio" data-custom-node="${nid}" data-audio-id="${bid}" style="--media-h:${h}px;">
        ${playerHTML}
        <div class="card-media-resize-h" data-media-resize="${bid}" data-media-node="${nid}" title="Drag to resize height"></div>
      </div>
    `;
  }
  if (blk.kind === 'textbox' && blk.paragraph) {
    const line = {text:blk.text, type:blk.lineType, done:blk.done};
    const parentList = listOf(n, blk.id);
    const orderIdx = parentList ? Math.max(1, (parentList.children || []).indexOf(blk.id) + 1) : 1;
    const baseSt = effectiveStyle(n);
    const itemSt = {
      ...baseSt,
      checkStyle: blk.checkStyle || parentList?.checkStyle || baseSt.checkStyle,
      checkEffect: blk.checkEffect || parentList?.checkEffect || baseSt.checkEffect,
      checkColor: blk.checkColor !== undefined ? blk.checkColor : (parentList?.checkColor !== undefined ? parentList.checkColor : baseSt.checkColor),
      checkAnim: blk.checkAnim || parentList?.checkAnim || baseSt.checkAnim || 'none',
      checkStiffness: blk.checkStiffness !== undefined ? blk.checkStiffness : (parentList?.checkStiffness !== undefined ? parentList.checkStiffness : baseSt.checkStiffness),
      checkDamping: blk.checkDamping !== undefined ? blk.checkDamping : (parentList?.checkDamping !== undefined ? parentList.checkDamping : baseSt.checkDamping),
      bulletStyle: blk.bulletStyle || parentList?.bulletStyle || baseSt.bulletStyle,
      bulletColor: blk.bulletColor !== undefined ? blk.bulletColor : (parentList?.bulletColor !== undefined ? parentList.bulletColor : baseSt.bulletColor),
      numberStyle: blk.numberStyle || parentList?.numberStyle || baseSt.numberStyle,
      numberBadge: blk.numberBadge || parentList?.numberBadge || baseSt.numberBadge || 'plain',
      numberColor: blk.numberColor !== undefined ? blk.numberColor : (parentList?.numberColor !== undefined ? parentList.numberColor : baseSt.numberColor),
      listRowStyle: blk.listRowStyle || parentList?.listRowStyle || baseSt.listRowStyle || 'plain'
    };
    const blkStyles = [];
    const bgVal = resolveBlockBgValue(blk.blockBg);
    if (bgVal) blkStyles.push(`background:${bgVal};border-radius:${resolveBlockRadiusPx(blk.blockRadius) || '7px'};padding:3px 6px;`);
    if (blk.blockBorder && blk.blockBorder !== 'none') {
      const bd = resolveBlockBorderCSS(blk.blockBorder, blk.blockBorderColor);
      if (bd) blkStyles.push(`border:${bd};border-radius:${resolveBlockRadiusPx(blk.blockRadius) || '7px'};padding:3px 6px;`);
    }
    if (blk.blockAlign) blkStyles.push(`text-align:${blk.blockAlign};`);
    const styleAttr = blkStyles.length ? ` style="${blkStyles.join('')}"` : '';
    const row = renderNoteLineHTML(n.id, line, 0, false, false, itemSt, blk.html, orderIdx)
      .replace('class="note-line-body"',`class="note-line-body" data-textbox-editor="${bid}" data-textbox-node="${nid}" contenteditable="true" spellcheck="false"`);
    return `<div class="node-content${patCls}" data-paragraph="${bid}"${styleAttr}>${row}</div>`;
  }
  if (blk.kind === 'textbox' || blk.kind === 'heading') {
    const h = blk.height || (blk.kind === 'heading' ? 32 : 48);
    const hasText = Boolean(blk.text && blk.text.trim());
    const isScroll = blk.overflow === 'scroll';
    const extraS = [`--tb-h:${h}px`];
    const bgVal = resolveBlockBgValue(blk.blockBg);
    if (bgVal) extraS.push(`background:${bgVal}`);
    if (blk.blockBorder && blk.blockBorder !== 'none') {
      const bd = resolveBlockBorderCSS(blk.blockBorder, blk.blockBorderColor);
      if (bd) extraS.push(`border:${bd}`);
    }
    if (blk.blockAlign) extraS.push(`text-align:${blk.blockAlign}`);
    const cleanSurf = Boolean(bgVal || (blk.blockBorder && blk.blockBorder !== 'none') || (blk.blockPattern && blk.blockPattern !== 'none') || blk.blockBorder === 'none');
    const lightCls = isLightBlockBg(blk.blockBg) ? ' is-light-bg' : '';
    return `
      <div class="card-textbox-block${radCls}${patCls}${cleanSurf ? ' is-clean-surface' : ''}${lightCls}" data-custom-block="${bid}" data-custom-kind="${blk.kind}" data-custom-node="${nid}" style="${extraS.join(';')};">
        <div class="card-textbox-editor${blk.kind === 'heading' ? ' is-heading' : ''}${hasText ? ' has-text' : ''}${isScroll ? ' is-scroll' : ''}" contenteditable="true" spellcheck="false" data-textbox-editor="${bid}" data-textbox-node="${nid}" data-placeholder="${escapeHTML(blk.placeholder !== undefined ? blk.placeholder : (blk.kind === 'heading' ? 'Heading…' : 'Write text…'))}">${sanitizeInlineHTML(blk.html) || escapeHTML(blk.text || '')}</div>
        <div class="card-media-resize-h" data-media-resize="${bid}" data-media-node="${nid}" title="Drag to resize box height"></div>
      </div>
    `;
  }
  if (blk.kind === 'container') {
    const childHTML = (blk.children || []).map(ck => (rowMap && rowMap[ck]) || blockMap[ck] || '').filter(Boolean).join('');
    if (isListGroup(blk)) {
      const listType = listGroupType(blk);
      const effSt = effectiveStyle(n);
      const effNumStyle = blk.numberStyle || effSt.numberStyle;
      const effNumBadge = blk.numberBadge || effSt.numberBadge || 'plain';
      const effCheckStyle = blk.checkStyle || effSt.checkStyle;
      const effRowStyleVal = blk.listRowStyle || effSt.listRowStyle;
      const effListRow = effRowStyleVal && effRowStyleVal !== 'plain' ? ` is-list-row-${effRowStyleVal}` : '';
      const numModCls = listType === 'number'
        ? (effNumStyle === 'pastel-slots' ? ' is-pastel-slots'
          : (effNumStyle === 'blush-dotted' ? ' is-blush-dotted'
          : (effNumStyle === 'sparkle-dashed' ? ' is-sparkle-dashed'
          : ((effNumBadge === 'circle' || effNumStyle === 'circle') ? ' is-num-circle'
          : ((effNumBadge === 'sparkle' || effNumStyle === 'sparkle') ? ' is-num-sparkle' : '')))))
        : '';
      const checkModCls = listType === 'check'
        ? (effCheckStyle === 'dotted-check' ? ' is-dotted-check' : (effCheckStyle === 'pastel-ruled' ? ' is-pastel-ruled' : ''))
        : '';
      const cls = listType === 'check' ? `card-bullet-list card-check-list${checkModCls}${effListRow}`
        : (listType === 'number' ? `card-bullet-list card-number-list${numModCls}${effListRow}` : `card-bullet-list${effListRow}`);
      return `<div class="${cls}" role="list" data-list-id="${bid}" data-list-kind="${listType}">${childHTML}</div>`;
    }
    if (blk.textBox) {
      const h = blk.height || 48;
      const isScroll = blk.overflow === 'scroll';
      const childBlks = (blk.children || []).map(ck => (n.blocks || []).find(b => b.id === ck)).filter(Boolean);
      const hasText = childBlks.some(cb => cb.kind === 'container'
        ? (cb.children || []).some(gc => (n.blocks || []).find(b => b.id === gc)?.text?.trim())
        : Boolean(cb.text && cb.text.trim()));
      const showPh = childBlks.length === 0 || (childBlks.length === 1 && childBlks[0].kind !== 'container' && !childBlks[0].text);
      const tbStyles = [`--tb-h:${h}px`];
      const bgVal = resolveBlockBgValue(blk.blockBg);
      if (bgVal) tbStyles.push(`background:${bgVal}`);
      if (blk.blockBorder && blk.blockBorder !== 'none') {
        const bd = resolveBlockBorderCSS(blk.blockBorder, blk.blockBorderColor);
        if (bd) tbStyles.push(`border:${bd}`);
      }
      if (blk.blockAlign) tbStyles.push(`text-align:${blk.blockAlign}`);
      const cleanSurf = Boolean(bgVal || (blk.blockBorder && blk.blockBorder !== 'none') || (blk.blockPattern && blk.blockPattern !== 'none') || blk.blockBorder === 'none');
      const lightCls = isLightBlockBg(blk.blockBg) ? ' is-light-bg' : '';
      return `
        <div class="card-textbox-block${radCls}${patCls}${cleanSurf ? ' is-clean-surface' : ''}${lightCls}" data-custom-block="${bid}" data-custom-kind="textbox" data-custom-node="${nid}" data-textbox-id="${bid}" style="${tbStyles.join(';')};">
          <div class="card-textbox-body${hasText ? ' has-text' : ''}${isScroll ? ' is-scroll' : ''}" data-textbox-body="${bid}" data-placeholder="${escapeHTML(blk.placeholder !== undefined ? blk.placeholder : 'Write text…')}"${showPh ? ' data-show-ph="1"' : ''}>${childHTML}</div>
          <div class="card-media-resize-h" data-media-resize="${bid}" data-media-node="${nid}" title="Drag to resize box height"></div>
        </div>
      `;
    }
    const emptyCtrHTML = `<div class="card-container-empty"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="3" stroke-dasharray="2.5 2.5"/><path d="M10 7v6M7 10h6"/></svg><span>Drag blocks or elements here</span></div>`;
    const bodyInner = blk.collapsed
      ? ''
      : (childHTML || emptyCtrHTML);
    const hdrMode = blk.containerHeader || 'default';
    const padMode = blk.containerPad || 'normal';
    const isLocked = blk.locked === true;
    const customH = (!blk.collapsed && typeof blk.height === 'number' && Number.isFinite(blk.height)) ? Math.round(blk.height) : null;
    const customW = (typeof blk.width === 'number' && Number.isFinite(blk.width)) ? Math.round(blk.width) : null;
    const ctrClasses = ['card-container-block'];
    if (radCls) ctrClasses.push(radCls.trim());
    if (patCls) ctrClasses.push(patCls.trim());
    if (padMode !== 'normal') ctrClasses.push(`is-pad-${padMode}`);
    if (hdrMode !== 'default') ctrClasses.push(`is-hdr-${hdrMode}`);
    if (blk.containerDividers) ctrClasses.push('is-split-grid');
    if (isLightBlockBg(blk.blockBg)) ctrClasses.push('is-light-bg');
    if (isLocked) ctrClasses.push('is-locked');
    if (customH !== null) ctrClasses.push('has-custom-h');
    if (customW !== null) ctrClasses.push('has-custom-w');

    const ctrStyles = [];
    const bgVal = resolveBlockBgValue(blk.blockBg);
    if (bgVal) ctrStyles.push(`background:${bgVal}`);
    if (blk.blockBorder) {
      const bd = resolveBlockBorderCSS(blk.blockBorder, blk.blockBorderColor);
      if (bd) ctrStyles.push(`border:${bd}`);
    }
    if (blk.blockBorderColor) ctrStyles.push(`--ctr-bd-color:${blk.blockBorderColor}`);
    if (blk.containerAccent) ctrStyles.push(`--ctr-accent:${blk.containerAccent}`);
    if (customH !== null) ctrStyles.push(`--ctr-h:${customH}px`);
    if (customW !== null) ctrStyles.push(`--ctr-w:${customW}px`);
    const ctrStyleAttr = ctrStyles.length ? ` style="${ctrStyles.join(';')};"` : '';

    const badgeDisplayVal = hdrMode === 'num-cell'
      ? (blk.containerBadgeAuto
        ? resolveAutoNumber(n, { auto: true, autoFormat: 'plain' }, { scope: 'inline', containerId: blk.id })
        : (blk.containerBadge !== undefined ? blk.containerBadge : '1'))
      : '';
    const badgeHTML = hdrMode === 'num-cell'
      ? `<div class="card-container-badge" contenteditable="true" spellcheck="false" data-container-badge="${bid}" data-container-node="${nid}"${blk.containerBadgeAuto ? ' data-badge-auto="1"' : ''}>${escapeHTML(badgeDisplayVal)}</div>`
      : '';
    const titleVal = typeof blk.title === 'string' ? blk.title : '';
    const hasVisibleHead = hdrMode === 'bar' || hdrMode === 'num-cell' || (hdrMode === 'default' && (Boolean(titleVal.trim()) || blk.collapsed));
    const headHTML = hasVisibleHead
      ? `<div class="card-container-head" data-select-container="${bid}" data-select-node="${nid}">${badgeHTML}<div class="card-container-title" contenteditable="true" spellcheck="false" data-container-title="${bid}" data-container-node="${nid}">${escapeHTML(titleVal || (blk.collapsed ? `${(blk.children || []).length} items` : ''))}</div></div>`
      : '';
    const ctrResizeHTML = blk.collapsed ? '' : (
      `<div class="card-ctr-resize card-ctr-resize-s" data-ctr-resize="s" data-ctr-id="${bid}" data-ctr-node="${nid}" title="Drag to resize height (double-click to reset)"></div>` +
      `<div class="card-ctr-resize card-ctr-resize-e" data-ctr-resize="e" data-ctr-id="${bid}" data-ctr-node="${nid}" title="Drag to resize width (double-click to reset)"></div>` +
      `<div class="card-ctr-resize card-ctr-resize-se" data-ctr-resize="se" data-ctr-id="${bid}" data-ctr-node="${nid}" title="Drag to resize container (double-click to reset)"></div>`
    );

    return `
      <div class="${ctrClasses.join(' ')}" data-container-id="${bid}" data-custom-node="${nid}"${isLocked ? ' data-ctr-locked="1"' : ''}${ctrStyleAttr}>
        ${headHTML}
        ${blk.collapsed ? '' : `<div class="card-container-body${blk.flow === 'horizontal' ? ' flow-horizontal' : ''}" data-container-body="${bid}">${bodyInner}</div>`}
        ${ctrResizeHTML}
      </div>
    `;
  }
  if (blk.kind==='widget') {
    if (blk.widgetType === 'monthly-30') {
      const doneSet = new Set(Array.isArray(blk.doneDays) ? blk.doneDays : []);
      const dots = Array.from({ length: 30 }, (_, i) => {
        const d = i + 1;
        const on = doneSet.has(d);
        return `<button type="button" class="cw-day-dot${on ? ' is-done' : ''}" data-cw-toggle="day" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${d}" aria-label="Toggle day ${d}">${d}</button>`;
      }).join('');
      return `
        <div class="cw-stationery-wrap cw-monthly-30" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}" style="--cw-accent:${escapeHTML(blk.widgetColor || '#f3c49d')};">
          <div class="cw-meta-bar">
            <span class="cw-meta-lbl">HABIT</span>
            <span class="cw-meta-val" contenteditable="true" spellcheck="false" data-cw-field="metaLeft" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaLeft || '')}</span>
            <span class="cw-meta-lbl is-mid">MONTH</span>
            <span class="cw-meta-val" contenteditable="true" spellcheck="false" data-cw-field="metaRight" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaRight || '')}</span>
          </div>
          <div class="cw-days-grid">${dots}</div>
        </div>
      `;
    }
    if (blk.widgetType === 'weekly-pills') {
      const doneSet = new Set(Array.isArray(blk.doneDays) ? blk.doneDays : []);
      const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
      const pills = days.map((lbl, idx) => {
        const on = doneSet.has(idx);
        return `<button type="button" class="cw-week-pill${on ? ' is-done' : ''}" data-cw-toggle="day" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${idx}" aria-label="Toggle ${lbl}">${lbl}</button>`;
      }).join('');
      return `
        <div class="cw-stationery-wrap cw-weekly-pills" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}" style="--cw-accent:${escapeHTML(blk.widgetColor || '#f5e1bf')};">
          <div class="cw-week-pills">${pills}</div>
          <div class="cw-meta-bar">
            <span class="cw-meta-lbl">HABIT</span>
            <span class="cw-meta-val" contenteditable="true" spellcheck="false" data-cw-field="metaLeft" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaLeft || '')}</span>
            <span class="cw-meta-lbl is-mid">MONTH</span>
            <span class="cw-meta-val" contenteditable="true" spellcheck="false" data-cw-field="metaRight" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaRight || '')}</span>
          </div>
        </div>
      `;
    }
    if (blk.widgetType === 'meal-plan') {
      const meals = Array.isArray(blk.meals) && blk.meals.length ? blk.meals : [
        { label: 'breakfast', text: '', cups: 2 },
        { label: 'lunch', text: '', cups: 2 },
        { label: 'dinner', text: '', cups: 1 },
        { label: 'snack', text: '', cups: 0 }
      ];
      const rowsHtml = meals.map((m, mIdx) => {
        const cups = [1, 2, 3, 4].map(cVal => {
          const on = (m.cups || 0) >= cVal;
          return `<button type="button" class="cw-cup-btn${on ? ' is-done' : ''}" data-cw-toggle="cup" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-meal="${mIdx}" data-cw-val="${cVal}" aria-label="${escapeHTML(m.label)} water cup ${cVal}"><svg viewBox="0 0 14 14" width="13" height="12"><path class="cup-fill" d="M3.2 5.4H10.8L9.9 11.8H4.1Z" fill="none"/><path d="M2.5 2.5H11.5L10.1 12H3.9L2.5 2.5Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><line x1="3.1" y1="5.4" x2="10.9" y2="5.4" stroke="currentColor" stroke-width="0.95"/></svg></button>`;
        }).join('');
        return `
          <div class="cw-meal-row">
            <div class="cw-meal-left">
              <div class="cw-meal-lbl">${escapeHTML(m.label)}</div>
              <div class="cw-meal-note" contenteditable="true" spellcheck="false" data-cw-meal-text="${mIdx}" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(m.text || '')}</div>
            </div>
            <div class="cw-meal-cups">${cups}</div>
          </div>
        `;
      }).join('');
      return `<div class="cw-stationery-wrap cw-meal-plan" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}"><div class="cw-meal-list">${rowsHtml}</div></div>`;
    }
    if (blk.widgetType === 'star-rating') {
      const isDia = blk.variant === 'diamond';
      const val = Number(blk.ratingVal) || 0;
      const shapePath = isDia
        ? 'M8 1.5 L14.5 8 L8 14.5 L1.5 8 Z'
        : 'M8 1.4 L9.9 5.5 L14.4 6.1 L11.1 9.2 L12 13.7 L8 11.5 L4 13.7 L4.9 9.2 L1.6 6.1 L6.1 5.5 Z';
      const icons = [1, 2, 3, 4, 5].map(i => `
        <button type="button" class="cw-star-btn${i <= val ? ' is-on' : ''}" data-cw-toggle="star" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${i}" aria-label="Rate ${i} of 5">
          <svg viewBox="0 0 16 16" width="13" height="13"><path d="${shapePath}" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>
        </button>
      `).join('');
      return `
        <div class="cw-stationery-wrap cw-star-rating" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}" style="--cw-star-fill:${escapeHTML(blk.widgetColor || '#f59e0b')};">
          <div class="cw-rating-bar${isDia ? ' is-diamond' : ''}">
            <div class="cw-rating-date">
              <span class="cw-rating-lbl">${escapeHTML(blk.label || (isDia ? 'MY RATING' : 'DATE'))}</span>
              ${isDia ? '' : `<span class="cw-rating-input" contenteditable="true" spellcheck="false" data-cw-field="dateVal" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.dateVal || '')}</span>`}
            </div>
            <div class="cw-rating-icons">${icons}</div>
          </div>
        </div>
      `;
    }
    if (blk.widgetType === 'time-clocks') {
      const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
      const doneSet = new Set(Array.isArray(blk.doneDays) ? blk.doneDays : []);
      const clocks = days.map((lbl, idx) => {
        const on = doneSet.has(idx);
        const arc = on ? `<path d="M16 16 L16 5 A11 11 0 1 1 6.5 21.5 Z" fill="rgba(253,230,138,0.45)" />` : '';
        return `
          <button type="button" class="cw-clock-cell${on ? ' is-done' : ''}" data-cw-toggle="day" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${idx}" aria-label="Toggle ${lbl} clock">
            <svg viewBox="0 0 32 32">${arc}<circle cx="16" cy="16" r="11.5" fill="none" stroke="currentColor" stroke-width="1.3"/><line x1="16" y1="4.5" x2="16" y2="7" stroke="currentColor" stroke-width="1.1"/><line x1="16" y1="25" x2="16" y2="27.5" stroke="currentColor" stroke-width="1.1"/><line x1="4.5" y1="16" x2="7" y2="16" stroke="currentColor" stroke-width="1.1"/><line x1="25" y1="16" x2="27.5" y2="16" stroke="currentColor" stroke-width="1.1"/><circle cx="16" cy="16" r="1.4" fill="currentColor"/></svg>
            <span>${lbl}</span>
          </button>
        `;
      }).join('');
      const val = Number(blk.ratingVal) || 0;
      const mkDia = i => `
        <button type="button" class="cw-clock-dia-btn${i <= val ? ' is-on' : ''}" data-cw-toggle="star" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${i}" aria-label="Score ${i} of 5">
          <svg viewBox="0 0 14 14" width="10" height="10"><path d="M7 1.5 L12.5 7 L7 12.5 L1.5 7 Z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>
        </button>`;
      return `
        <div class="cw-stationery-wrap cw-time-wrap" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}">
          <div class="cw-time-shell">
            <div class="cw-time-rail">TIME<br/>TRACKER</div>
            <div class="cw-time-main">
              <div class="cw-time-meta">
                <span>TOPIC</span>
                <span class="cw-time-meta-in" contenteditable="true" spellcheck="false" data-cw-field="metaLeft" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaLeft || '')}</span>
                <span>MONTH</span>
                <span class="cw-time-meta-in" contenteditable="true" spellcheck="false" data-cw-field="metaRight" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaRight || '')}</span>
              </div>
              <div class="cw-time-clocks">
                ${clocks}
                <div class="cw-clock-score">
                  <span class="cw-clock-score-lbl">SCORE</span>
                  <div class="cw-clock-diamonds">
                    <div class="cw-clock-dia-row">${mkDia(1)}${mkDia(2)}</div>
                    <div class="cw-clock-dia-row">${mkDia(3)}${mkDia(4)}${mkDia(5)}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }
    if (blk.widgetType === 'cred-fields') {
      return `
        <div class="cw-stationery-wrap cw-cred-fields" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}">
          <div class="cw-cred-row">
            <span class="cw-cred-lbl">USERNAME</span>
            <div class="cw-cred-input" contenteditable="true" spellcheck="false" data-cw-field="metaLeft" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaLeft || '')}</div>
          </div>
          <div class="cw-cred-row">
            <span class="cw-cred-lbl">PASSWORD</span>
            <div class="cw-cred-input" contenteditable="true" spellcheck="false" data-cw-field="metaRight" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaRight || '')}</div>
          </div>
        </div>
      `;
    }
    if (blk.widgetType === 'review-sheet') {
      const catNames = ['PRODUCT', 'BOOK', 'ANIME', 'MOVIE', 'VIDEO', 'NETFLIX'];
      const selSet = new Set(Array.isArray(blk.selectedCats) ? blk.selectedCats : []);
      const catsHtml = catNames.map((lbl, idx) => `
        <button type="button" class="cw-cat-btn${selSet.has(idx) ? ' is-on' : ''}" data-cw-toggle="cat" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${idx}">
          <span class="cw-cat-dot"></span><span>${lbl}</span>
        </button>`).join('');
      const val = Number(blk.ratingVal) || 0;
      const starPath = 'M8 1.4 L9.9 5.5 L14.4 6.1 L11.1 9.2 L12 13.7 L8 11.5 L4 13.7 L4.9 9.2 L1.6 6.1 L6.1 5.5 Z';
      const stars = [1, 2, 3, 4, 5].map(i => `
        <button type="button" class="cw-star-btn${i <= val ? ' is-on' : ''}" data-cw-toggle="star" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${i}" aria-label="Rate ${i} of 5">
          <svg viewBox="0 0 16 16" width="12" height="12"><path d="${starPath}" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>
        </button>`).join('');
      return `
        <div class="cw-stationery-wrap cw-review-sheet" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}" style="--cw-star-fill:${escapeHTML(blk.widgetColor || '#f59e0b')};">
          <div class="cw-review-cats">${catsHtml}</div>
          <div class="cw-review-detail-box">
            <span class="cw-review-detail-lbl">DETAIL</span>
            <div class="cw-review-detail-body" contenteditable="true" spellcheck="false" data-cw-field="detail" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.detail || '')}</div>
          </div>
          <div class="cw-rating-bar">
            <div class="cw-rating-date">
              <span class="cw-rating-lbl">DATE</span>
              <span class="cw-rating-input" contenteditable="true" spellcheck="false" data-cw-field="dateVal" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.dateVal || '')}</span>
            </div>
            <div class="cw-rating-icons">${stars}</div>
          </div>
        </div>
      `;
    }
    const renderStationeryImageSlot = ({ src, field, label, slotClass }) => {
      const cleanSrc = sanitizeImageSrc(src);
      if (cleanSrc) {
        return `
          <div class="cw-img-slot is-filled ${slotClass}" data-cw-img-drop="1" data-blk-node="${nid}" data-blk-id="${bid}" data-blk-field="${field}">
            <img ${renderMediaSrcAttrs(cleanSrc)} alt="${escapeHTML(label)}" />
            <div class="cw-img-actions">
              <button type="button" class="mini-tbl-btn" data-blk-act="cw-img-pick" data-blk-node="${nid}" data-blk-id="${bid}" data-blk-field="${field}" title="Replace image">Replace</button>
              <button type="button" class="mini-tbl-btn" data-blk-act="cw-img-clear" data-blk-node="${nid}" data-blk-id="${bid}" data-blk-field="${field}" title="Remove image">×</button>
            </div>
          </div>`;
      }
      return `
        <div class="cw-img-slot ${slotClass}" data-cw-img-drop="1" data-blk-act="cw-img-pick" data-blk-node="${nid}" data-blk-id="${bid}" data-blk-field="${field}" role="button" tabindex="0" aria-label="${escapeHTML(label)}">
          <div class="cw-img-ph">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/></svg>
            <span class="cw-img-ph-lbl">${escapeHTML(label)}</span>
            <span class="cw-img-ph-sub">Click or drop image</span>
          </div>
          <div class="cw-img-url-bar" data-stop-img-pick="1">
            <input type="url" placeholder="Paste image URL…" data-cw-img-url="${bid}" data-blk-field="${field}" />
            <button type="button" data-blk-act="cw-img-url" data-blk-node="${nid}" data-blk-id="${bid}" data-blk-field="${field}">Add</button>
          </div>
        </div>`;
    };
    if (blk.widgetType === 'series-watch') {
      const val = Number(blk.ratingVal) || 0;
      const diaPath = 'M8 1.5 L14.5 8 L8 14.5 L1.5 8 Z';
      const dias = [1, 2, 3, 4, 5].map(i => `
        <button type="button" class="cw-star-btn${i <= val ? ' is-on' : ''}" data-cw-toggle="star" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${i}" aria-label="Rate ${i} of 5">
          <svg viewBox="0 0 16 16" width="11" height="11"><path d="${diaPath}" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>
        </button>`).join('');
      return `
        <div class="cw-stationery-wrap cw-series-spread" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}" style="--cw-star-fill:${escapeHTML(blk.widgetColor || '#3b6cb7')};">
          <div class="cw-series-left">
            <div class="cw-series-title">SERIES<br/>TO WATCH</div>
            <div class="cw-series-line">
              <span>NAME :</span>
              <span class="cw-series-input" contenteditable="true" spellcheck="false" data-cw-field="metaLeft" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaLeft || '')}</span>
            </div>
            <div class="cw-series-line">
              <span>PLATFORM :</span>
              <span class="cw-series-input" contenteditable="true" spellcheck="false" data-cw-field="metaRight" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.metaRight || '')}</span>
            </div>
            <div class="cw-series-notes" contenteditable="true" spellcheck="false" data-cw-field="detail" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.detail || '')}</div>
          </div>
          <div class="cw-series-right">
            ${renderStationeryImageSlot({ src: blk.posterSrc, field: 'posterSrc', label: 'Add image', slotClass: 'cw-series-poster' })}
            <div class="cw-rating-bar is-diamond">
              <div class="cw-rating-date"><span class="cw-rating-lbl">MY RATING</span></div>
              <div class="cw-rating-icons">${dias}</div>
            </div>
          </div>
        </div>
      `;
    }
    if (blk.widgetType === 'story-card') {
      return `
        <div class="cw-stationery-wrap cw-story-card" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}">
          ${renderStationeryImageSlot({ src: blk.posterSrc, field: 'posterSrc', label: 'Add photo', slotClass: 'cw-story-photo' })}
          <div class="cw-story-lbl">${escapeHTML(blk.label || 'STORY')}</div>
          <div class="cw-story-lines" contenteditable="true" spellcheck="false" data-cw-field="detail" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.detail || '')}</div>
        </div>
      `;
    }
    if (blk.widgetType === 'top-goals') {
      const goals = Array.isArray(blk.goals) && blk.goals.length === 3 ? blk.goals : [{ title: '', notes: '' }, { title: '', notes: '' }, { title: '', notes: '' }];
      const cols = goals.map((g, idx) => `
        <div class="cw-goal-col">
          <div class="cw-goal-head">
            <span class="cw-goal-num">${idx + 1}</span>
            <div class="cw-goal-title" contenteditable="true" spellcheck="false" data-cw-goal-title="${idx}" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(g.title || '')}</div>
          </div>
          <div class="cw-goal-body" contenteditable="true" spellcheck="false" data-cw-goal-notes="${idx}" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(g.notes || '')}</div>
        </div>`).join('');
      return `<div class="cw-stationery-wrap" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}"><div class="cw-top-goals">${cols}</div></div>`;
    }
    if (blk.widgetType === 'week-planner') {
      const defDays = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
      const days = Array.isArray(blk.days) && blk.days.length === 7 ? blk.days : defDays.map(label => ({ label, margin: '', text: '' }));
      const rows = days.map((d, idx) => `
        <div class="cw-week-row">
          <div class="cw-week-margin" contenteditable="true" spellcheck="false" data-cw-day-margin="${idx}" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(d.margin || '')}</div>
          <div class="cw-week-cell" contenteditable="true" spellcheck="false" data-cw-day-text="${idx}" data-cw-node="${nid}" data-cw-blk="${bid}"><span class="cw-week-day-lbl" contenteditable="false">${escapeHTML(d.label || defDays[idx])}</span>${escapeHTML(d.text || '')}</div>
        </div>`).join('');
      return `
        <div class="cw-stationery-wrap cw-week-planner" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}">
          <div class="cw-week-top">
            <span class="cw-week-heading">${escapeHTML(n.title || 'this week.')}</span>
            <span class="cw-week-pill-tag" contenteditable="true" spellcheck="false" data-cw-field="weekTag" data-cw-node="${nid}" data-cw-blk="${bid}">${escapeHTML(blk.weekTag || '')}</span>
          </div>
          <div class="cw-week-grid">${rows}</div>
        </div>
      `;
    }
    if (blk.widgetType === 'diamond-rating') {
      const val = Number(blk.ratingVal) || 0;
      const diaPath = 'M8 1.5 L14.5 8 L8 14.5 L1.5 8 Z';
      const dias = [1, 2, 3, 4, 5].map(i => `
        <button type="button" class="cw-star-btn${i <= val ? ' is-on' : ''}" data-cw-toggle="star" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${i}" aria-label="Rate ${i} of 5">
          <svg viewBox="0 0 16 16" width="13" height="13"><path d="${diaPath}" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>
        </button>`).join('');
      return `
        <div class="cw-stationery-wrap cw-diamond-rating" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}" style="--cw-star-fill:${escapeHTML(blk.widgetColor || '#3b6cb7')};">
          <div class="cw-rating-bar is-diamond">
            <div class="cw-rating-date"><span class="cw-rating-lbl">${escapeHTML(blk.label || 'MY RATING')}</span></div>
            <div class="cw-rating-icons">${dias}</div>
          </div>
        </div>
      `;
    }
    if (blk.widgetType === 'water-cups') {
      const maxCups = Math.max(1, Math.min(12, Number(blk.maxCups) || 8));
      const filled = Math.max(0, Math.min(maxCups, Number(blk.cups) || 0));
      const cupsHtml = Array.from({ length: maxCups }, (_, idx) => {
        const cVal = idx + 1;
        const on = filled >= cVal;
        return `<button type="button" class="cw-cup-btn${on ? ' is-done' : ''}" data-cw-toggle="water-cup" data-cw-node="${nid}" data-cw-blk="${bid}" data-cw-val="${cVal}" aria-label="Water cup ${cVal} of ${maxCups}"><svg viewBox="0 0 14 14" width="14" height="13"><path class="cup-fill" d="M3.2 5.4H10.8L9.9 11.8H4.1Z" fill="none"/><path d="M2.5 2.5H11.5L10.1 12H3.9L2.5 2.5Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><line x1="3.1" y1="5.4" x2="10.9" y2="5.4" stroke="currentColor" stroke-width="0.95"/></svg></button>`;
      }).join('');
      return `
        <div class="cw-stationery-wrap cw-water-cups" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}" style="--cw-accent:${escapeHTML(blk.widgetColor || '#60a5fa')};">
          <span class="cw-water-lbl">${escapeHTML(blk.label || 'WATER')}</span>
          <div class="cw-water-row">${cupsHtml}</div>
        </div>
      `;
    }
    if (blk.widgetType === 'clock-face') {
      const hr = ((Number(blk.hour) || 0) % 12 + 12) % 12;
      const mn = Math.max(0, Math.min(59, Number(blk.minute) || 0));
      const hrAng = ((hr + mn / 60) * 30 - 90) * (Math.PI / 180);
      const mnAng = (mn * 6 - 90) * (Math.PI / 180);
      const hx = (18 + Math.cos(hrAng) * 7.2).toFixed(1);
      const hy = (18 + Math.sin(hrAng) * 7.2).toFixed(1);
      const mx = (18 + Math.cos(mnAng) * 10.6).toFixed(1);
      const my = (18 + Math.sin(mnAng) * 10.6).toFixed(1);
      const timeStr = `${String(Number(blk.hour) || 0).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
      return `
        <div class="cw-stationery-wrap cw-clock-face" data-custom-block="${bid}" data-custom-kind="widget" data-custom-node="${nid}" style="--cw-accent:${escapeHTML(blk.widgetColor || '#f59e0b')};">
          <svg class="cw-clock-svg" viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
            <line x1="18" y1="4.5" x2="18" y2="7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="18" y1="29" x2="18" y2="31.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="4.5" y1="18" x2="7" y2="18" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="29" y1="18" x2="31.5" y2="18" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="18" y1="18" x2="${hx}" y2="${hy}" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <line x1="18" y1="18" x2="${mx}" y2="${my}" stroke="var(--cw-accent, currentColor)" stroke-width="1.4" stroke-linecap="round"/>
            <circle cx="18" cy="18" r="1.6" fill="currentColor"/>
          </svg>
          <div class="cw-clock-meta">
            <span class="cw-clock-time">${escapeHTML(timeStr)}</span>
            ${blk.label ? `<span class="cw-clock-lbl">${escapeHTML(blk.label)}</span>` : ''}
          </div>
        </div>
      `;
    }
    const widget=renderCardWidgets({...n,content:null},{...effectiveStyle(n),...blk},false);
    return `<div data-extra-widget="${bid}" style="--widget-color:${widget.widgetCol}">${widget.footerHTML}</div>`;
  }
  if (blk.kind === 'divider') {
    const dStyle = VALID_DIVIDERS.includes(blk.dividerStyle) ? blk.dividerStyle : 'solid';
    const st = effectiveStyle(n);
    const dCol = blk.dividerColor || st.widgetColor || st.borderColor || 'currentColor';
    const svg = renderDividerSVG(dStyle, dCol);
    const inner = svg
      ? svg
      : (dStyle === 'double-pill' ? '<span class="card-div-pill"></span><span class="card-div-sub"></span>' : '<span class="card-div-line"></span>');
    return `<div class="card-divider-block is-div-${dStyle}" data-custom-block="${bid}" data-custom-kind="divider" data-custom-node="${nid}" style="--div-color:${escapeHTML(dCol)};" aria-hidden="true">${inner}</div>`;
  }
  if (blk.kind === 'attachment' && blk.attachment) {
    const st = effectiveStyle(n);
    const isDark = isDarkHex(st.fill);
    const widgetCol = st.widgetColor
      || (st.shadowColor && st.shadowColor.toLowerCase() !== '#0f1115' ? st.shadowColor : '')
      || (st.borderColor && st.borderColor.toLowerCase() !== '#d4d8e0' ? st.borderColor : '')
      || (isDark ? '#facc15' : '#0f1115');
    const attHTML = renderSingleAttachmentHTML(n, st, blk.attachment, {
      isInline: true,
      blockId: blk.id,
      widgetCol,
      widgetFg: isDarkHex(widgetCol) ? '#ffffff' : '#0f1115',
      isDark
    });
    if (!attHTML) return '';
    return `<div class="card-inline-att" data-custom-block="${bid}" data-custom-kind="attachment" data-custom-node="${nid}">${attHTML}</div>`;
  }
  if (blk.kind === 'table' && blk.table) {
    return renderInteractiveTableHTML(n, blk.table, blk.id);
  }
  return '';
}


function resolveActiveHyperlink(hyperlinkId) {
  if (!hyperlinkId || typeof getHyperlinkById !== 'function') return null;
  return getHyperlinkById(hyperlinkId) || null;
}

function renderHyperlinkBadgeHTML(hyperlinkId, opts = {}) {
  // Linked workspace objects function directly as tactile buttons without corner link badges
  return '';
}

function renderSingleAttachmentHTML(n, st, att, opts = {}) {
  if (!att || !att.category || !att.type) return '';
  const isInline = Boolean(opts.isInline);
  const blockId = opts.blockId || '';
  const widgetCol = opts.widgetCol || '#0f1115';
  const isDark = Boolean(opts.isDark);
  const attCol = att.color || widgetCol;
  const attFg = isDarkHex(attCol) ? '#ffffff' : '#0f1115';
  const inkCol = att.inkColor
    || ((st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc')
      ? st.borderColor
      : (isDark ? '#f8fafc' : '#18181b'));
  const accCol = att.accentColor || '';
  const maskFill = st.fill || '#ffffff';
  const nid = escapeHTML(n.id);
  const aid = escapeHTML(att.id || '');
  const anchor = VALID_ATTACHMENT_ANCHORS.includes(att.anchor) ? att.anchor : 'top-left';
  const attHlink = resolveActiveHyperlink(att.hyperlinkId);
  const baseAttrs = `data-att-id="${aid}" data-att-cat="${escapeHTML(att.category)}" data-att-type="${escapeHTML(att.type)}" data-attach-node="${nid}"`
    + (isInline ? ` data-att-inline="1" data-att-block="${escapeHTML(blockId)}"` : ` data-att-anchor="${escapeHTML(anchor)}"`)
    + (attHlink ? ` data-hlink-id="${escapeHTML(attHlink.id)}" data-hlink-node="${nid}" data-hlink-att="${aid}"${blockId ? ` data-hlink-block="${escapeHTML(blockId)}"` : ''}` : '');
  const styleVar = `--att-color:${escapeHTML(attCol)};--att-fg:${attFg};--att-ink:${escapeHTML(inkCol)};${accCol ? `--att-accent:${escapeHTML(accCol)};` : ''}`;

  if (att.category === 'badge') {
    const label = resolveAutoNumber(n, att, isInline ? { scope: 'inline', blockId } : { scope: 'card' }) || '1';
    const isMulti = String(label).trim().length >= 2;
    const cgId = (!isInline && att.auto !== false && typeof resolveCounterGroupId === 'function')
      ? resolveCounterGroupId(n, nodes)
      : '';
    const cgAttrs = cgId
      ? ` data-counter-group="${escapeHTML(cgId)}" data-counter-node="${nid}"`
      : '';
    const cls = `card-att card-att-badge is-badge-${escapeHTML(att.type)}${isInline ? ' is-inline' : ` pos-${anchor}`}${isMulti ? ' is-multi-digit' : ''}`;
    if (att.type === 'big-outlined') {
      const svg = renderDuotoneNumeralSVG(label);
      return `<span class="${cls}" ${baseAttrs}${cgAttrs} style="${styleVar}" aria-label="Badge ${escapeHTML(label)}">${svg}</span>`;
    }
    if (att.type === 'big-cutout') {
      const digitKey = String(label).trim();
      let cutoutSvg = '';
      if (/^[0-9]$/.test(digitKey) && typeof DUOTONE_DIGIT_PATHS !== 'undefined' && DUOTONE_DIGIT_PATHS[digitKey]) {
        const d = DUOTONE_DIGIT_PATHS[digitKey];
        cutoutSvg = `<svg viewBox="0 0 88 106" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`
          + `<path d="${d}" fill="${maskFill}" stroke="${maskFill}" stroke-width="14" stroke-linejoin="round" fill-rule="evenodd" />`
          + `<path d="${d}" fill="${attCol}" fill-rule="evenodd" transform="translate(3.5, 4)" />`
          + `<path d="${d}" fill="none" stroke="${inkCol}" stroke-width="3.6" stroke-linejoin="round" fill-rule="evenodd" />`
          + `</svg>`;
      } else {
        const safeTxt = escapeHTML(digitKey.slice(0, 4));
        const len = digitKey.length;
        const vbW = len <= 1 ? 88 : (len === 2 ? 136 : 168);
        const cx = Math.round(vbW / 2);
        const fz = len <= 1 ? 82 : (len === 2 ? 70 : 56);
        cutoutSvg = `<svg viewBox="0 0 ${vbW} 106" preserveAspectRatio="xMinYMid meet" aria-hidden="true">`
          + `<text x="${cx}" y="82" text-anchor="middle" font-size="${fz}" font-weight="900" font-family="Plus Jakarta Sans,Inter,sans-serif" fill="${maskFill}" stroke="${maskFill}" stroke-width="12" stroke-linejoin="round">${safeTxt}</text>`
          + `<text x="${cx + 3}" y="86" text-anchor="middle" font-size="${fz}" font-weight="900" font-family="Plus Jakarta Sans,Inter,sans-serif" fill="${attCol}">${safeTxt}</text>`
          + `<text x="${cx}" y="82" text-anchor="middle" font-size="${fz}" font-weight="900" font-family="Plus Jakarta Sans,Inter,sans-serif" fill="none" stroke="${inkCol}" stroke-width="3.2" stroke-linejoin="round">${safeTxt}</text>`
          + `</svg>`;
      }
      return `<span class="${cls}" ${baseAttrs}${cgAttrs} style="${styleVar}" aria-label="Badge ${escapeHTML(label)}">${cutoutSvg}</span>`;
    }
    return `<span class="${cls}" ${baseAttrs}${cgAttrs} style="${styleVar}">${escapeHTML(label)}</span>`;
  }

  if (att.category === 'mount') {
    if (FRAME_MOUNT_TYPES.has(att.type)) return '';
    const svg = renderMountSVG(att.type, attCol, inkCol);
    if (!svg) return '';
    const isFullFrame = att.type === 'photo-corners' || att.type === 'tech-corners';
    const posCls = isInline ? ' is-inline' : (isFullFrame ? ' pos-frame' : ` pos-${anchor}`);
    return `<span class="card-att card-att-mount is-mount-${escapeHTML(att.type)}${posCls}" ${baseAttrs} style="${styleVar}">${svg}</span>`;
  }

  if (att.category === 'sticker') {
    const svg = renderStickerSVG(att.type, attCol, inkCol, accCol);
    if (!svg) return '';
    return `<span class="card-att card-att-sticker is-sticker-${escapeHTML(att.type)}${isInline ? ' is-inline' : ` pos-${anchor}`}" ${baseAttrs} style="${styleVar}">${svg}</span>`;
  }

  if (att.category === 'icon') {
    if (att.type === 'none') return '';
    const icStyle = att.iconStyle === 'solid' ? 'solid' : 'line';
    const iconColors = (att.inkColor || att.accentColor)
      ? { stroke: att.inkColor || attCol, fill: att.accentColor || '' }
      : null;
    const svg = cardIconSVG(att.type, icStyle, iconColors);
    if (!svg) return '';
    const modCls = att.iconStyle === 'medallion' ? ' is-medallion' : (icStyle === 'solid' ? ' is-solid' : '');
    return `<span class="card-att card-att-icon icon-${escapeHTML(att.type)}${modCls}${isInline ? ' is-inline' : ` pos-${anchor}`}" ${baseAttrs} style="${styleVar}">${svg}</span>`;
  }

  return '';
}

function renderCardWidgets(n, st, isDark, isHeaderless = false) {
  const widgetCol = st.widgetColor
    || (st.shadowColor && st.shadowColor.toLowerCase() !== '#0f1115' ? st.shadowColor : '')
    || (st.borderColor && st.borderColor.toLowerCase() !== '#d4d8e0' ? st.borderColor : '')
    || (isDark ? '#facc15' : '#0f1115');
  const widgetFg = isDarkHex(widgetCol) ? '#ffffff' : '#0f1115';
  const widgetHighlight = hexToRgba(widgetCol === '#0f1115' ? '#facc15' : widgetCol, 0.48);
  const overhangFg = (() => {
    const clean = String(widgetCol || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(clean)) return '#ffffff';
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return lum > 0.84 ? '#0f1115' : '#ffffff';
  })();

  const nodeAtts = Array.isArray(n.attachments) ? n.attachments : [];
  const hasAttBadge = nodeAtts.some(a => a && a.category === 'badge');
  const hasAttIcon = nodeAtts.some(a => a && a.category === 'icon' && a.type && a.type !== 'none');
  const effHeaderBand = (st.headerBand && st.headerBand !== 'none') ? st.headerBand : 'none';
  const effTitleHighlight = (st.titleHighlight && st.titleHighlight !== 'none') ? st.titleHighlight : 'none';

  const badgeText = hasAttBadge ? '' : computeSiblingBadgeText(n, st.badgeMode, st.badgePrefix);
  let outerHTML = '';
  let inlinePrefixHTML = '';
  const extraClasses = [];

  if (badgeText) {
    const bs = st.badgeStyle || 'corner';
    const bPos = st.badgePos && st.badgePos !== 'auto' ? st.badgePos : '';
    const editBadgeAttr = st.badgeMode === 'step' ? ` data-edit-badge="${escapeHTML(n.id)}"` : '';
    const cgId = typeof resolveCounterGroupId === 'function' ? resolveCounterGroupId(n, nodes) : '';
    const cgAttr = cgId ? ` data-counter-group="${escapeHTML(cgId)}" data-counter-node="${escapeHTML(n.id)}"` : '';
    const badgeTip = st.badgeMode === 'step'
      ? 'Click to select · Type 1 to restart or next number to continue · Double-click to edit prefix · Drag to snap'
      : 'Click to select · Type 1 to restart or next number to continue · Drag to snap';
    if (bs === 'overhang') {
      const oPos = VALID_BADGE_POS.includes(bPos) && bPos !== 'auto' ? bPos : 'left-spine';
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      const multiCls = String(shortNum || '').trim().length >= 2 ? ' is-multi-digit' : '';
      if (oPos === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-overhang pos-inline${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      } else {
        extraClasses.push('has-badge-overhang-frame', `has-badge-overhang-${oPos}`);
        outerHTML += `<span class="card-badge-overhang pos-${oPos}${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      }
    } else if (bs === 'duotone') {
      const dPos = VALID_BADGE_POS.includes(bPos) && bPos !== 'auto' ? bPos : 'left-spine';
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      const multiCls = String(shortNum || '').trim().length >= 2 ? ' is-multi-digit' : '';
      const duoSvg = renderDuotoneNumeralSVG(shortNum);
      if (dPos === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-duotone pos-inline${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}" aria-label="Step ${escapeHTML(shortNum)}">${duoSvg}</span>`;
      } else {
        extraClasses.push('has-badge-duotone-frame', `has-badge-duotone-${dPos}`);
        outerHTML += `<span class="card-badge-duotone pos-${dPos}${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}" aria-label="Step ${escapeHTML(shortNum)}">${duoSvg}</span>`;
      }
    } else if (bs === 'pill-cap') {
      const pPos = VALID_BADGE_POS.includes(bPos) && bPos !== 'auto' ? bPos : 'left-spine';
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      const multiCls = String(shortNum || '').trim().length >= 2 ? ' is-multi-digit' : '';
      if (pPos === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-pill-cap pos-inline${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      } else {
        extraClasses.push('has-badge-pill-cap', `has-badge-pill-cap-${pPos}`);
        outerHTML += `<span class="card-badge-pill-cap pos-${pPos}${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      }
    } else if (bs === 'arc-medal') {
      const aPos = VALID_BADGE_POS.includes(bPos) && bPos !== 'auto' ? bPos : 'top-right';
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      const multiCls = String(shortNum || '').trim().length >= 2 ? ' is-multi-digit' : '';
      if (aPos === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-arc-medal pos-inline${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      } else {
        extraClasses.push(`has-badge-arc-medal-${aPos}`);
        outerHTML += `<span class="card-badge-arc-medal pos-${aPos}${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      }
    } else if (bs === 'corner-circle') {
      const ccPos = VALID_BADGE_POS.includes(bPos) && bPos !== 'auto' ? bPos : 'top-left';
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      const multiCls = String(shortNum || '').trim().length >= 2 ? ' is-multi-digit' : '';
      if (ccPos === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-corner-circle pos-inline${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      } else {
        extraClasses.push(`has-badge-corner-circle-${ccPos}`);
        outerHTML += `<span class="card-badge-corner-circle pos-${ccPos}${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      }
    } else if (bs === 'cutout-num') {
      const cPos = VALID_BADGE_POS.includes(bPos) && bPos !== 'auto' ? bPos : 'left-spine';
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      const fillCol = st.widgetColor || '#ffd624';
      const inkCol = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#1b1464';
      const maskFill = st.fill || '#ffffff';
      const digitKey = String(shortNum || '1').trim();
      const multiCls = digitKey.length >= 2 ? ' is-multi-digit' : '';
      let cutoutSvg = '';
      if (/^[0-9]$/.test(digitKey) && DUOTONE_DIGIT_PATHS[digitKey]) {
        const d = DUOTONE_DIGIT_PATHS[digitKey];
        cutoutSvg = `<svg viewBox="0 0 88 106" preserveAspectRatio="xMidYMid meet" aria-hidden="true">` +
          `<path d="${d}" fill="${maskFill}" stroke="${maskFill}" stroke-width="14" stroke-linejoin="round" fill-rule="evenodd" />` +
          `<path d="${d}" fill="${fillCol}" fill-rule="evenodd" transform="translate(3.5, 4)" />` +
          `<path d="${d}" fill="none" stroke="${inkCol}" stroke-width="3.6" stroke-linejoin="round" fill-rule="evenodd" />` +
          `</svg>`;
      } else {
        const safeTxt = escapeHTML(digitKey.slice(0, 4));
        const len = digitKey.length;
        const vbW = len <= 1 ? 88 : (len === 2 ? 136 : 168);
        const cx = Math.round(vbW / 2);
        const fz = len <= 1 ? 82 : (len === 2 ? 70 : 56);
        cutoutSvg = `<svg viewBox="0 0 ${vbW} 106" preserveAspectRatio="xMinYMid meet" aria-hidden="true">` +
          `<text x="${cx}" y="82" text-anchor="middle" font-size="${fz}" font-weight="900" font-family="Plus Jakarta Sans,Inter,sans-serif" fill="${maskFill}" stroke="${maskFill}" stroke-width="12" stroke-linejoin="round">${safeTxt}</text>` +
          `<text x="${cx + 3}" y="86" text-anchor="middle" font-size="${fz}" font-weight="900" font-family="Plus Jakarta Sans,Inter,sans-serif" fill="${fillCol}">${safeTxt}</text>` +
          `<text x="${cx}" y="82" text-anchor="middle" font-size="${fz}" font-weight="900" font-family="Plus Jakarta Sans,Inter,sans-serif" fill="none" stroke="${inkCol}" stroke-width="3.2" stroke-linejoin="round">${safeTxt}</text>` +
          `</svg>`;
      }
      if (cPos === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-cutout-num pos-inline${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}" aria-label="Step ${escapeHTML(shortNum)}">${cutoutSvg}</span>`;
      } else {
        extraClasses.push('has-badge-cutout-num', `has-badge-cutout-num-${cPos}`);
        outerHTML += `<span class="card-badge-cutout-num pos-${cPos}${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}" aria-label="Step ${escapeHTML(shortNum)}">${cutoutSvg}</span>`;
      }
    } else {
      const effectiveBs = bPos === 'inline'
        ? 'inline'
        : ((bPos === 'left-spine' || bPos === 'right-spine') ? 'strip' : bs);
      const multiCls = String(badgeText || '').trim().length >= 2 ? ' is-multi-digit' : '';
      if (effectiveBs === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-inline${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(badgeText)}</span>`;
      } else if (effectiveBs === 'strip') {
        const side = bPos === 'right-spine' ? 'right-spine' : 'left-spine';
        extraClasses.push(side === 'right-spine' ? 'has-badge-strip-right' : 'has-badge-strip-left');
        const shortStrip = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
        const stripMultiCls = String(shortStrip || '').trim().length >= 2 ? ' is-multi-digit' : '';
        outerHTML += `<span class="card-badge-strip pos-${side}${stripMultiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortStrip)}</span>`;
      } else {
        const posCls = bPos && ['top-left', 'top-center', 'top-right', 'bottom-right', 'bottom-center', 'bottom-left'].includes(bPos)
          ? ` pos-${bPos}`
          : '';
        outerHTML += `<span class="card-badge-${effectiveBs}${posCls}${multiCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${cgAttr}${editBadgeAttr} title="${badgeTip}">${escapeHTML(badgeText)}</span>`;
      }
    }
  }

  if (!hasAttIcon && st.icon && st.icon !== 'none') {
    const iconStyle = st.iconStyle === 'solid' ? 'solid' : 'line';
    const iconPos = VALID_ICON_POS.includes(st.iconPos) ? st.iconPos : 'inline';
    const svg = cardIconSVG(st.icon, iconStyle);
    const iconIdCls = ` icon-${escapeHTML(st.icon)}`;
    if (svg) {
      if (iconPos === 'right' || iconPos === 'left' || iconPos === 'top-right' || iconPos === 'left-medallion') {
        extraClasses.push(`has-icon-${iconPos}`);
        outerHTML += `<span class="card-icon-emblem pos-${iconPos}${iconStyle === 'solid' ? ' is-solid' : ''}${iconIdCls}">${svg}</span>`;
      } else {
        inlinePrefixHTML += `<span class="card-icon-emblem${iconStyle === 'solid' ? ' is-solid' : ''}${iconIdCls}">${svg}</span>`;
      }
    }
  }

  // Render modular multi-attachments[] overlays & frame padding hints
  nodeAtts.forEach(att => {
    if (!att) return;
    if (att.category === 'mount') {
      if (att.type === 'spiral-binding') extraClasses.push('has-att-spiral');
      else if (att.type === 'filmstrip-frame') extraClasses.push('has-att-filmstrip');
      else if (att.type === 'browser-frame') extraClasses.push('has-att-browser');
    } else if (att.category === 'badge') {
      if (att.type === 'edge-strip' || att.type === 'side-block' || att.type === 'overhang') {
        extraClasses.push(att.anchor === 'right' ? 'has-att-side-right' : 'has-att-side-left');
      } else if (att.type === 'big-outlined' || att.type === 'big-cutout') {
        extraClasses.push((att.anchor === 'right' || att.anchor === 'top-right') ? 'has-att-num-right' : 'has-att-num-left');
      }
    } else if (att.category === 'icon' && att.iconStyle === 'medallion') {
      extraClasses.push(att.anchor === 'right' ? 'has-att-medallion-right' : 'has-att-medallion-left');
    } else if (att.category === 'sticker' && att.type === 'rim-arc') {
      extraClasses.push('has-att-rim-arc');
    }
    const isTitleInline = att.anchor === 'inline';
    const html = renderSingleAttachmentHTML(n, st, att, { isInline: isTitleInline, widgetCol, widgetFg, isDark });
    if (html) {
      if (isTitleInline) inlinePrefixHTML += html;
      else outerHTML += html;
    }
  });

  if (st.textTint === 'accent') {
    extraClasses.push('is-accent-text');
  } else if (st.textTint === 'title-accent') {
    extraClasses.push('is-title-accent-text');
  }

  let isBannerHeader = false;
  let bannerPos = 'top';
  let headOrnamentHTML = '';

  // Modular Header Band (takes precedence over legacy band/bar headerStyle)
  const isCardFrameBand = effHeaderBand === 'edge-bar' || effHeaderBand === 'memo-strip';
  if (effHeaderBand !== 'none' && (!isHeaderless || isCardFrameBand)) {
    extraClasses.push(`is-hband-${effHeaderBand}`);
    const hPos = st.headerPos && st.headerPos !== 'auto' ? st.headerPos : '';
    if (effHeaderBand === 'edge-bar') {
      const barPos = ['top', 'bottom', 'left', 'right', 'top-accent'].includes(hPos) ? hPos : 'top';
      extraClasses.push('has-hdr-bar');
      if (barPos !== 'top') extraClasses.push(`has-hdr-bar-${barPos}`);
      outerHTML += `<span class="card-hdr-bar pos-${barPos}" data-drag-attachment="header" data-attach-node="${escapeHTML(n.id)}" title="Drag to snap accent bar"></span>`;
    } else if (effHeaderBand === 'color-banner') {
      isBannerHeader = true;
      bannerPos = hPos === 'bottom' ? 'bottom' : 'top';
      extraClasses.push('has-hdr-banner');
    } else if (effHeaderBand === 'tinted-header') {
      extraClasses.push('has-hdr-band-tint');
    } else if (effHeaderBand === 'bordered-band') {
      extraClasses.push('has-hdr-band-outline');
    } else if (effHeaderBand === 'memo-strip') {
      extraClasses.push('has-hband-memo-strip');
      outerHTML += `<span class="card-memo-strip" aria-hidden="true"></span>`;
    }
  }

  // Modular Title Highlight
  if (!isHeaderless && effTitleHighlight !== 'none') {
    extraClasses.push(`is-thl-${effTitleHighlight}`);
  }

  // Legacy headerStyle (suppressed for categories already covered by modular controls to prevent double-rendering)
  const legacyTabHeaders = ['pill-cap', 'notch-pill', 'doodle-tab', 'ink-tag'];
  const legacyBandHeaders = ['bar', 'banner', 'band-tint', 'band-outline', 'underline'];
  const legacyHighlightHeaders = ['highlight', 'quote-marks'];
  const isCardFrameLegacyHdr = st.headerStyle === 'bar' || st.headerStyle === 'pill-cap';
  const suppressLegacyHdr = (hasAttBadge && legacyTabHeaders.includes(st.headerStyle))
    || (effHeaderBand !== 'none' && legacyBandHeaders.includes(st.headerStyle))
    || (effTitleHighlight !== 'none' && legacyHighlightHeaders.includes(st.headerStyle))
    || (isHeaderless && !isCardFrameLegacyHdr);

  if (!suppressLegacyHdr && st.headerStyle && st.headerStyle !== 'none') {
    extraClasses.push(`has-hdr-${st.headerStyle}`);
    const hPos = st.headerPos && st.headerPos !== 'auto' ? st.headerPos : '';
    const ornFill = st.widgetColor || (st.shadowColor && st.shadowColor.toLowerCase() !== '#0f1115' ? st.shadowColor : '#ffe033');
    const ornInk = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : (isDark ? '#f8fafc' : '#111111');
    if (st.headerStyle === 'bar') {
      const barPos = ['top', 'bottom', 'left', 'right', 'top-accent'].includes(hPos) ? hPos : 'top';
      if (barPos !== 'top') extraClasses.push(`has-hdr-bar-${barPos}`);
      outerHTML += `<span class="card-hdr-bar pos-${barPos}" data-drag-attachment="header" data-attach-node="${escapeHTML(n.id)}" title="Drag to snap accent bar"></span>`;
    } else if (st.headerStyle === 'banner') {
      isBannerHeader = true;
      bannerPos = hPos === 'bottom' ? 'bottom' : 'top';
    } else if (st.headerStyle === 'pill-cap') {
      const capPos = ['top-left', 'top-center', 'top-right'].includes(hPos) ? hPos : 'top-center';
      const capText = (typeof n.capLabel === 'string' && n.capLabel.trim())
        ? n.capLabel.trim()
        : (badgeText || (n.mapping && n.mapping.database ? n.mapping.database : 'LABEL'));
      outerHTML += `<span class="card-hdr-pill-cap pos-${capPos}" data-drag-attachment="header" data-edit-cap="${escapeHTML(n.id)}" data-attach-node="${escapeHTML(n.id)}" title="Double-click to edit · Drag to snap">${escapeHTML(capText.slice(0, 22))}</span>`;
    } else if (st.headerStyle === 'pill-rule') {
      headOrnamentHTML = `<div class="card-hdr-ornament" aria-hidden="true"><svg width="68" height="11" viewBox="0 0 68 11"><rect x="4" y="0.5" width="60" height="5.2" rx="2.6" fill="${ornFill}" /><line x1="17" y1="9.2" x2="51" y2="9.2" stroke="${ornInk}" stroke-width="1.45" stroke-linecap="round" /></svg></div>`;
    } else if (st.headerStyle === 'wave-rule') {
      headOrnamentHTML = `<div class="card-hdr-ornament" aria-hidden="true"><svg width="92" height="10" viewBox="0 0 92 10"><path d="M 3 5.5 Q 9 1.2 15 5.5 T 27 5.5 T 39 5.5 T 51 5.5 T 63 5.5 T 75 5.5 T 87 5.5" fill="none" stroke="${ornFill}" stroke-width="3.2" stroke-linecap="round" /></svg></div>`;
    } else if (st.headerStyle === 'dot-rule') {
      headOrnamentHTML = `<div class="card-hdr-ornament" aria-hidden="true"><svg width="36" height="10" viewBox="0 0 36 10"><circle cx="7" cy="5" r="3" fill="${ornFill}" stroke="${ornInk}" stroke-width="1.35" /><circle cx="18" cy="5" r="3" fill="${ornInk}" /><circle cx="29" cy="5" r="3" fill="${ornFill}" stroke="${ornInk}" stroke-width="1.35" /></svg></div>`;
    } else if (st.headerStyle === 'barbell-rule') {
      headOrnamentHTML = `<div class="card-hdr-ornament" aria-hidden="true"><svg width="68" height="10" viewBox="0 0 68 10"><line x1="9" y1="5" x2="59" y2="5" stroke="${ornInk}" stroke-width="1.35" /><circle cx="6" cy="5" r="3" fill="${ornFill}" stroke="${ornInk}" stroke-width="1.35" /><circle cx="62" cy="5" r="3" fill="${ornFill}" stroke="${ornInk}" stroke-width="1.35" /></svg></div>`;
    } else if (st.headerStyle === 'diamond-rule') {
      headOrnamentHTML = `<div class="card-hdr-ornament" aria-hidden="true"><svg width="86" height="12" viewBox="0 0 86 12"><line x1="2" y1="6" x2="36" y2="6" stroke="${ornInk}" stroke-width="1.35" stroke-linecap="round" /><line x1="50" y1="6" x2="84" y2="6" stroke="${ornInk}" stroke-width="1.35" stroke-linecap="round" /><polygon points="43,1.2 48.2,6 43,10.8 37.8,6" fill="${ornFill}" stroke="${ornInk}" stroke-width="1.35" stroke-linejoin="round" /></svg></div>`;
    }
  }

  let footerHTML = '';
  if (st.progressMode === 'bar') {
    const pct = computeNodeProgress(n, st);
    footerHTML = `<div class="card-widget-footer"><div class="card-progress-bar" data-progress-track="${escapeHTML(n.id)}" title="Click to set progress (${pct}%)"><div class="card-progress-fill" style="width:${pct}%;"></div></div><span class="card-progress-pct">${pct}%</span></div>`;
  } else if (st.progressMode === 'ring') {
    const pct = computeNodeProgress(n, st);
    const circ = 2 * Math.PI * 9;
    const off = (circ * (1 - pct / 100)).toFixed(2);
    footerHTML = `<div class="card-widget-footer"><div class="card-progress-ring" data-progress-ring="${escapeHTML(n.id)}" title="Click to cycle progress (${pct}%)"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-opacity="0.16" stroke-width="2.6"/><circle cx="12" cy="12" r="9" fill="none" stroke="var(--widget-color, #0f1115)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${off}" transform="rotate(-90 12 12)"/></svg><span class="card-progress-pct">${pct}%</span></div></div>`;
  } else if (st.progressMode === 'dots') {
    const val = st.ratingVal || 0;
    const dots = [1, 2, 3, 4, 5].map(i => `<button type="button" class="card-rating-dot${i <= val ? ' filled' : ''}" data-rating-node="${escapeHTML(n.id)}" data-rating-val="${i}" aria-label="Rate ${i} of 5"></button>`).join('');
    footerHTML = `<div class="card-widget-footer"><div class="card-rating-dots">${dots}</div></div>`;
  }
  if (!suppressLegacyHdr && !isHeaderless && st.headerStyle === 'quote-marks') {
    footerHTML += `<div class="card-quote-close-mark" aria-hidden="true">”</div>`;
  }

  return {
    widgetCol,
    widgetFg,
    overhangFg,
    widgetHighlight,
    outerHTML,
    inlinePrefixHTML,
    headOrnamentHTML,
    footerHTML,
    isBannerHeader,
    bannerPos,
    extraClasses
  };
}

function syncViewportCanvasTheme() {
  const vp = $('#viewport');
  const theme = VALID_CANVAS_THEMES.includes(settings.canvasTheme) ? settings.canvasTheme : 'dots';
  if (vp && vp.classList) {
    VALID_CANVAS_THEMES.forEach(t => vp.classList.remove(`canvas-${t}`));
    vp.classList.add(`canvas-${theme}`);
  }
  if (typeof document !== 'undefined' && document.body && document.body.classList) {
    document.body.classList.toggle('is-dark-canvas', theme === 'chalk' || theme === 'midnight');
    if (typeof isFreeformMode === 'function') {
      document.body.classList.toggle('is-freeform-mode', isFreeformMode());
    }
  }
}

function canvasContainerPlaceholderMeta(cfg) {
  const layout = cfg?.layout || 'column';
  if (layout === 'row') {
    return {
      label: 'Horizontal Row',
      svg: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="6.5" width="9" height="15" rx="2.5"/><rect x="15.5" y="6.5" width="9" height="15" rx="2.5"/></svg>'
    };
  }
  if (layout === 'grid') {
    return {
      label: `${cfg?.columns || 2}-Column Grid`,
      svg: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="8.5" height="8.5" rx="2.2"/><rect x="15.5" y="4" width="8.5" height="8.5" rx="2.2"/><rect x="4" y="15.5" width="8.5" height="8.5" rx="2.2"/><rect x="15.5" y="15.5" width="8.5" height="8.5" rx="2.2"/></svg>'
    };
  }
  if (layout === 'split') {
    return {
      label: 'Split Board',
      svg: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="21" height="17" rx="3"/><path d="M14 6v16"/></svg>'
    };
  }
  if (layout === 'free') {
    return {
      label: 'Free Frame',
      svg: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="20" height="18" rx="3.2" stroke-dasharray="3 2.5"/><rect x="8.5" y="9.5" width="6.5" height="4.5" rx="1.2"/><rect x="14" y="15" width="6" height="4" rx="1.2"/></svg>'
    };
  }
  return {
    label: 'Stack Column',
    svg: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="18" height="7" rx="2.2"/><rect x="5" y="16" width="18" height="7" rx="2.2"/></svg>'
  };
}

function canvasContainerMarkup(n, pos, selSet) {
  const nid = escapeHTML(n.id);
  const pageRoot = typeof isPageRoot === 'function' && isPageRoot(n);
  const isSection = typeof isPageSection === 'function' && isPageSection(n);
  const isSecCol = typeof isSectionColumn === 'function' && isSectionColumn(n);
  const cfg = n.container || (typeof normalizeCanvasContainerConfig === 'function' ? normalizeCanvasContainerConfig({}) : { layout: 'column', columns: 2, variant: 'surface' });
  const st = effectiveStyle(n);
  const kids = children(n.id);
  const isSelected = !pageRoot && selSet.has(n.id);
  const hasCustomFill = Boolean(n.style && n.style.fill && n.style.fill !== 'transparent');
  const hasCustomBorder = Boolean(n.style && (n.style.borderColor || (n.style.borderStyle && n.style.borderStyle !== 'none')));
  const isDark = hasCustomFill ? (st.fill !== 'glass' && isDarkHex(st.fill)) : (typeof isDarkCanvasTheme === 'function' ? isDarkCanvasTheme() : false);
  const containerHlink = !pageRoot ? resolveActiveHyperlink(n.hyperlinkId) : null;

  const cls = [
    'node',
    'is-canvas-container',
    pageRoot ? 'is-page-root' : '',
    isSection ? 'is-page-section' : '',
    isSecCol ? 'is-section-col' : '',
    `cc-layout-${cfg.layout}`,
    `cc-var-${cfg.variant || 'surface'}`,
    kids.length === 0 ? 'is-empty' : 'is-populated',
    isDark ? 'is-dark-fill' : '',
    containerHlink ? 'has-hyperlink' : '',
    isSelected ? 'selected' : ''
  ].filter(Boolean).join(' ');

  const styleParts = [
    `width:${pos.width}px`,
    `height:${pos.height}px`,
    `min-height:${pos.height}px`,
    `transform:translate3d(${pos.x}px,${pos.y}px,0)`,
    `z-index:${pageRoot ? 0 : (1 + (pos.depth || 0))}`,
    `font-family:${fontVar(st.font)}`
  ];
  if (hasCustomFill && !pageRoot) {
    const cssFill = st.fill === 'glass' ? 'rgba(255,255,255,0.68)' : st.fill;
    styleParts.push(`background:${cssFill}`);
  }
  if (!pageRoot && n.style && n.style.borderColor) styleParts.push(`border-color:${st.borderColor}`);
  if (!pageRoot && n.style && n.style.borderStyle) styleParts.push(`border-style:${st.borderStyle}`);
  if (!pageRoot && n.style && n.style.textColor) styleParts.push(`color:${st.textColor}`);

  const splitLinesHTML = (Array.isArray(pos.splitLines) && pos.splitLines.length)
    ? pos.splitLines.map(lx => `<div class="cc-split-line" style="left:${lx}px;" aria-hidden="true"></div>`).join('')
    : '';

  let gridGuidesHTML = '';
  let colDividersHTML = '';
  if (cfg.layout === 'grid' && kids.length > 0 && pos.gridMeta) {
    const { cols, colW, pad, gap, bands } = pos.gridMeta;
    const colBands = Array.isArray(bands) ? bands.filter(b => b.kind === 'cols') : [];
    if (colBands.length) {
      for (const b of colBands) {
        const gh = Math.max(0, Math.round(b.bottomY - b.topY));
        if (gh < 8) continue;
        const bCols = b.colCount || cols;
        const bWidths = Array.isArray(b.colWidths) && b.colWidths.length === bCols ? b.colWidths : null;
        const bXs = Array.isArray(b.colXs) && b.colXs.length === bCols ? b.colXs : null;
        for (let c = 0; c < bCols - 1; c++) {
          const gx = (bWidths && bXs)
            ? Math.round(bXs[c] + bWidths[c] + gap / 2)
            : Math.round(pad + (c + 1) * colW + (c + 0.5) * gap);
          gridGuidesHTML += `<div class="cc-grid-guide" data-cc-guide="${c}" data-band-idx="${b.colBandIdx ?? 0}" style="left:${gx}px;top:${Math.round(b.topY)}px;bottom:auto;height:${gh}px;" aria-hidden="true"></div>`;
          if (gh >= 16) {
            colDividersHTML += `<div class="cc-row-divider" data-cc-divider="${nid}" data-row-layout="grid" data-band-idx="${b.colBandIdx ?? 0}" data-col-idx="${c}" style="left:${gx}px;top:${Math.round(b.topY)}px;height:${gh}px;" title="Drag to resize columns (double-click to reset)"></div>`;
          }
        }
      }
    } else if (cols > 1) {
      for (let c = 1; c < cols; c++) {
        const gx = Math.round(pad + c * colW + (c - 0.5) * gap);
        gridGuidesHTML += `<div class="cc-grid-guide" style="left:${gx}px;" aria-hidden="true"></div>`;
      }
    }
  } else if ((cfg.layout === 'row' || cfg.layout === 'split') && Array.isArray(pos.rowDividers) && pos.rowDividers.length) {
    for (const d of pos.rowDividers) {
      colDividersHTML += `<div class="cc-row-divider" data-cc-divider="${nid}" data-row-layout="${cfg.layout}" data-col-idx="${d.colIdx}" style="left:${d.x}px;top:${Math.round(d.topY)}px;height:${Math.round(d.height)}px;" title="Drag to resize columns (double-click to reset)"></div>`;
    }
  }

  let choreoDividersHTML = '';
  if (pageRoot && kids.length > 0 && pos.gridMeta && Array.isArray(pos.gridMeta.bands) && pos.gridMeta.bands.length > 1) {
    const divGap = pos.gridMeta.gap || 22;
    for (let bi = 1; bi < pos.gridMeta.bands.length; bi++) {
      const prevB = pos.gridMeta.bands[bi - 1];
      const b = pos.gridMeta.bands[bi];
      const prevNode = prevB && prevB.kind === 'full' ? node(prevB.id) : null;
      const curNode = b && b.kind === 'full' ? node(b.id) : null;
      if (typeof isPageTextBlock === 'function' && isPageTextBlock(prevNode) && isPageTextBlock(curNode)) continue;
      const bTop = b.topY !== undefined ? b.topY : (b.oy || 0);
      const localGap = (prevB && Number.isFinite(prevB.gapAfter)) ? prevB.gapAfter : divGap;
      const topPx = Math.max(8, Math.round(bTop - localGap / 2));
      choreoDividersHTML += `<div class="page-choreo-divider" data-choreo-div-wrap="${bi}" style="top:${topPx}px;" aria-hidden="true"><div class="page-choreo-divider-fill" data-choreo-div="${bi}"></div></div>`;
    }
  }

  let emptyHTML = '';
  if (kids.length === 0) {
    if (isSecCol || (isSection && cfg.layout === 'column')) {
      const parentKidsCount = (isSecCol && n.parent) ? children(n.parent).length : 0;
      const canRemoveCol = isSecCol && parentKidsCount >= 2;
      emptyHTML = `
        <div class="cc-placeholder is-section-slot" data-section-quick-write="${nid}">
          <div class="cc-slot-quick-actions">
            <button type="button" class="cc-slot-act-btn" data-section-quick-media="${nid}" aria-label="Add image to column" title="Add image">
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3.2" width="13" height="11.6" rx="2"/><circle cx="6.5" cy="7.2" r="1.1"/><path d="m15.5 11.8-3.2-3.2-5.4 6.2"/></svg>
            </button>
            ${canRemoveCol ? `<button type="button" class="cc-slot-act-btn is-remove" data-section-remove-col="${nid}" aria-label="Remove column" title="Remove column"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M5 5l8 8M13 5l-8 8"/></svg></button>` : ''}
          </div>
          <div class="cc-slot-prompt">
            <span class="cc-slot-plus" aria-hidden="true">+</span>
            <span class="cc-placeholder-title">Click to write</span>
            <span class="cc-placeholder-hint">or drop cards &amp; media</span>
          </div>
        </div>
      `;
    } else if (pageRoot) {
      emptyHTML = `<div class="page-empty-write-surface" data-page-quick-write="1" aria-label="Click anywhere to start writing"></div>`;
    } else {
      const ph = { ...canvasContainerPlaceholderMeta(cfg), hint: 'Drop cards here' };
      emptyHTML = `
        <div class="cc-placeholder" aria-hidden="true">
          <div class="cc-placeholder-icon">${ph.svg}</div>
          <div class="cc-placeholder-copy">
            <span class="cc-placeholder-title">${escapeHTML(ph.label)}</span>
            <span class="cc-placeholder-hint">${escapeHTML(ph.hint)}</span>
          </div>
        </div>
      `;
    }
  }

  const pageBottomComposerHTML = pageRoot ? `
    <div class="page-bottom-composer">
      <div class="page-bottom-write-zone" data-page-quick-write="1" aria-label="Add writing line"></div>
    </div>
  ` : '';

  const dataAttrs = [
    `data-id="${nid}"`,
    'data-canvas-container="1"',
    pageRoot ? 'data-page-root="1"' : '',
    isSection ? 'data-page-section="1"' : '',
    isSecCol ? 'data-section-col="1"' : '',
    hasCustomFill && !pageRoot ? 'data-custom-fill="1"' : '',
    hasCustomBorder && !pageRoot ? 'data-custom-border="1"' : '',
    containerHlink ? `data-hlink-id="${escapeHTML(containerHlink.id)}"` : ''
  ].filter(Boolean).join(' ');

  const resizeHTML = (pageRoot || isSecCol)
    ? ''
    : '<div class="resize-handle" data-resize="se" title="Drag corner to resize (double-click to reset)"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9.5 4.5v2.2a2.8 2.8 0 0 1-2.8 2.8H4.5"/></svg></div>';
  const containerHlinkBadge = containerHlink ? renderHyperlinkBadgeHTML(containerHlink.id, { nodeId: n.id, extraCls: ' is-container-badge' }) : '';

  return `
    <div class="${cls}" ${dataAttrs} style="${styleParts.join(';')};">
      ${containerHlinkBadge}
      <div class="cc-body" data-cc-body="${nid}">
        ${splitLinesHTML}
        ${gridGuidesHTML}
        ${choreoDividersHTML}
        ${colDividersHTML}
        ${emptyHTML}
        ${pageBottomComposerHTML}
      </div>
      ${resizeHTML}
    </div>
  `;
}

function canvasMediaVideoKey(m) {
  if (!m || m.mediaType !== 'video' || !m.embedUrl) return '';
  if (m.isDirectVideo) return 'vid:' + m.embedUrl;
  if (m.youtubeId) return 'yt:' + m.youtubeId;
  return 'ext:' + m.embedUrl;
}

function audioWaveBarsForSeed(seedStr = '', count = 32) {
  let h = 2166136261;
  const s = String(seedStr || 'audio');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const bars = [];
  for (let i = 0; i < count; i++) {
    h ^= (i + 1) * 2654435761;
    h = Math.imul(h, 1597334677);
    const n = ((h >>> 0) % 1000) / 1000;
    const env = Math.sin((i / Math.max(1, count - 1)) * Math.PI);
    const pct = Math.round(22 + (0.35 + env * 0.65) * (20 + n * 58));
    bars.push(Math.max(20, Math.min(100, pct)));
  }
  return bars;
}

const VINYL_SCALES_COLS = 10;
const VINYL_SCALES_ROWS = 10;
function vinylScalesPartAY(time, col) {
  const dur = 1.5;
  const to = 11;
  const step = 3 / (VINYL_SCALES_COLS - 1);
  const local = time - col * step;
  const period = dur * 2;
  const cyc = ((local % period) + period) % period;
  const sineInOut = x => -(Math.cos(Math.PI * x) - 1) / 2;
  return cyc < dur ? to * sineInOut(cyc / dur) : to * sineInOut(1 - (cyc - dur) / dur);
}
function vinylScalesPartB(time, col, row) {
  const frac = row / VINYL_SCALES_ROWS;
  const yFrom = 77 + (-77 - 77) * frac;
  const yTo = col + (-col - col) * frac;
  const dur = 1;
  const local = time - col / VINYL_SCALES_COLS;
  const period = dur * 2;
  const cyc = ((local % period) + period) % period;
  const sineOut = x => Math.sin((x * Math.PI) / 2);
  const sineIn = x => 1 - Math.cos((x * Math.PI) / 2);
  const e = cyc < dur ? sineOut(cyc / dur) : sineIn(1 - (cyc - dur) / dur);
  const ty = yFrom + (yTo - yFrom) * e;
  const s = 0.133 + (0.8 - 0.133) * e;
  return [ty, s];
}
function renderVinylScalesMixerSVG(aid) {
  const safeMask = `vsm_${String(aid || 'm').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const initTime = 50;
  let colsHTML = '';
  for (let c = 0; c < VINYL_SCALES_COLS; c++) {
    const ay = vinylScalesPartAY(initTime, c);
    let rowsHTML = '';
    for (let r = 0; r < VINYL_SCALES_ROWS; r++) {
      const [ty, s] = vinylScalesPartB(initTime, c, r);
      rowsHTML += `<g mask="url(#${safeMask})" transform="translate(0 ${r * 10})"><circle data-vinyl-dot="${c}:${r}" cx="5" cy="5" r="5" fill="currentColor" style="transform:translateY(${ty.toFixed(2)}px) scale(${s.toFixed(3)});transform-box:fill-box;transform-origin:center;" /></g>`;
    }
    colsHTML += `<g data-vinyl-col="${c}" style="transform:translate(${c * 10}px, ${ay.toFixed(2)}px);">${rowsHTML}</g>`;
  }
  return `
    <svg class="cm-vinyl-scales" data-vinyl-scales="${escapeHTML(aid)}" viewBox="0 0 98 108" aria-hidden="true">
      <mask id="${safeMask}"><rect width="10" height="10" fill="#fff" /></mask>
      ${colsHTML}
    </svg>
  `;
}

function renderAudioPlayerUI({
  nodeId,
  audioId,
  audioData = {},
  st = null,
  titleFont = '',
  inlinePrefixHTML = '',
  isStandalone = false,
  showInlineSourceBar = false,
  height = 108
} = {}) {
  const nid = escapeHTML(nodeId);
  const aid = escapeHTML(audioId);
  const navEnabled = audioData.navEnabled !== undefined ? Boolean(audioData.navEnabled) : (audioData.navigator !== 'none');
  const rawNav = audioData.navigator || (isStandalone ? 'bar' : 'editorial');
  const nav = navEnabled ? (rawNav === 'none' ? (audioData.lastNavigator || 'bar') : rawNav) : 'none';
  const playStyle = audioData.playStyle || (nav === 'vinyl' ? 'solid' : 'soft');
  const tracksList = Array.isArray(audioData.tracks) ? audioData.tracks : [];
  const activeIdx = tracksList.length
    ? Math.max(0, Math.min(tracksList.length - 1, Math.round(Number(audioData.activeTrackIndex) || 0)))
    : 0;
  const activeTrk = tracksList.length ? tracksList[activeIdx] : null;
  const effSrc = (activeTrk && activeTrk.src) || audioData.src || '';
  const hasSrc = Boolean(effSrc);
  const isPlaying = typeof isAudioBlockPlaying === 'function' ? isAudioBlockPlaying(audioId) : false;
  const rawTime = typeof getAudioBlockCurrentTime === 'function' ? getAudioBlockCurrentTime(audioId, audioData.currentTime || 0) : (audioData.currentTime || 0);
  const fullDur = typeof getAudioBlockDuration === 'function' ? getAudioBlockDuration(audioId, (activeTrk && activeTrk.duration) || audioData.duration || 0) : ((activeTrk && activeTrk.duration) || audioData.duration || 0);
  const trimStart = Math.max(0, Number(audioData.trimStart) || 0);
  const trimEnd = (audioData.trimEnd !== null && audioData.trimEnd !== undefined && Number(audioData.trimEnd) > trimStart)
    ? (fullDur > 0 ? Math.min(fullDur, Number(audioData.trimEnd)) : Number(audioData.trimEnd))
    : fullDur;
  const hasTrim = trimStart > 0.05 || (fullDur > 0 && trimEnd > trimStart && trimEnd < fullDur - 0.05);
  const liveDur = hasTrim ? Math.max(0.1, trimEnd - trimStart) : fullDur;
  const liveTime = hasTrim ? Math.max(0, Math.min(liveDur, rawTime - trimStart)) : rawTime;
  const pct = liveDur > 0 ? Math.max(0, Math.min(100, (liveTime / liveDur) * 100)) : 0;
  const titleStr = (activeTrk && activeTrk.title) || audioData.title || (hasSrc ? 'Untitled Track' : 'Audio track');
  const artistStr = (activeTrk && activeTrk.artist) || audioData.artist || '';
  const coverStr = (activeTrk && activeTrk.coverSrc) || audioData.coverSrc || '';
  const curLabel = typeof formatAudioTime === 'function' ? formatAudioTime(liveTime) : '0:00';
  const durLabel = liveDur > 0 && typeof formatAudioTime === 'function' ? formatAudioTime(liveDur) : '0:00';
  const playStyleVars = [
    audioData.playBtnBg ? `--play-btn-bg:${escapeHTML(audioData.playBtnBg)}` : '',
    audioData.playBtnColor ? `--play-btn-color:${escapeHTML(audioData.playBtnColor)}` : '',
    audioData.playBtnAccent ? `--play-btn-accent:${escapeHTML(audioData.playBtnAccent)}` : ''
  ].filter(Boolean).join(';');
  const playStyleAttr = playStyleVars ? ` style="${playStyleVars}"` : '';
  const playCustomCls = (audioData.playBtnBg || audioData.playBtnColor || audioData.playBtnAccent) ? ' has-custom-play-colors' : '';
  const navStyleVars = [
    audioData.navColor ? `--nav-color:${escapeHTML(audioData.navColor)}` : '',
    audioData.navBgColor ? `--nav-bg-color:${escapeHTML(audioData.navBgColor)}` : '',
    audioData.navThumbColor ? `--nav-thumb-color:${escapeHTML(audioData.navThumbColor)}` : ''
  ].filter(Boolean).join(';');
  const navStyleAttr = navStyleVars ? ` style="${navStyleVars}"` : '';
  const navCustomCls = (audioData.navColor || audioData.navBgColor || audioData.navThumbColor) ? ' has-custom-nav-colors' : '';
  const compOrder = (typeof normalizeAudioComponentOrder === 'function')
    ? normalizeAudioComponentOrder(audioData.componentOrder)
    : ['play', 'title', 'nav'];
  const playIcon = isPlaying
    ? '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4.6" y="3.6" width="2.5" height="8.8" rx="0.8"/><rect x="8.9" y="3.6" width="2.5" height="8.8" rx="0.8"/></svg>'
    : '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5.4 3.6a.6.6 0 0 1 .9-.52l6.4 3.8a.6.6 0 0 1 0 1.04l-6.4 3.8a.6.6 0 0 1-.9-.52V3.6Z"/></svg>';

  const sourceBarHTML = '';

  const innerActionsHTML = !isStandalone ? `
    <div class="card-media-actions card-audio-actions">
      <button type="button" class="mini-tbl-btn" data-audio-act="cycle-nav" data-blk-node="${nid}" data-blk-id="${aid}" title="Switch navigator style">Nav</button>
      <button type="button" class="mini-tbl-btn" data-audio-act="toggle-src" data-blk-node="${nid}" data-blk-id="${aid}" title="${hasSrc ? 'Change audio source' : 'Add audio file or URL'}">${hasSrc ? 'Audio' : '+ Audio'}</button>
      ${(nav === 'editorial' || nav === 'vinyl' || nav === 'vinyl-sleeve') ? `<button type="button" class="mini-tbl-btn" data-audio-act="cover" data-blk-node="${nid}" data-blk-id="${aid}" title="Change cover art">Cover</button>` : ''}
      <button type="button" class="mini-tbl-btn" data-blk-act="blk-remove" data-blk-node="${nid}" data-blk-id="${aid}" title="Remove audio">×</button>
    </div>
  ` : '';

  if (nav === 'vinyl-sleeve') {
    const shadeVinylHex = (hex, amt) => {
      const clean = String(hex || '').trim().replace(/^#/, '');
      if (!/^[0-9a-f]{6}$/i.test(clean)) return hex;
      const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      const mix = (ch) => amt >= 0 ? clamp(ch + (255 - ch) * amt) : clamp(ch * (1 + amt));
      return '#' + [mix(r), mix(g), mix(b)].map(v => v.toString(16).padStart(2, '0')).join('');
    };
    const coverInner = coverStr
      ? `<img class="cm-vs-cover-img" ${renderMediaSrcAttrs(coverStr)} alt="${escapeHTML(titleStr)}${artistStr ? ` — ${escapeHTML(artistStr)}` : ''}" draggable="false" />`
      : renderDefaultAudioCoverSVG();
    const toggleTitle = isPlaying ? 'Pause' : (hasSrc ? 'Play' : 'Add audio to play');
    const vsStyleVars = [];
    if (audioData.vinylDiscColor) {
      const dc = audioData.vinylDiscColor;
      const hi = shadeVinylHex(dc, 0.14);
      const mid = shadeVinylHex(dc, -0.09);
      const deep = shadeVinylHex(dc, -0.22);
      const rim = shadeVinylHex(dc, -0.32);
      vsStyleVars.push(`--vs-disc-bg:radial-gradient(ellipse at center, ${dc} 29%, ${hi} 30%, ${hi} 31%, ${dc} 32%, ${dc} 33%, ${mid} 34%, ${mid} 35%, ${dc} 36%, ${dc} 37%, ${deep} 38%, ${deep} 39%, ${dc} 40%, ${dc} 41%, ${hi} 42%, ${hi} 43%, ${dc} 44%, ${dc} 45%, ${deep} 46%, ${deep} 47%, ${dc} 48%, ${dc} 49%, ${mid} 50%, ${mid} 51%, ${dc} 52%, ${dc} 53%, ${deep} 54%, ${deep} 55%, ${dc} 56%, ${dc} 57%, ${hi} 58%, ${hi} 59%, ${dc} 60%, ${dc} 61%, ${hi} 62%, ${hi} 63%, ${dc} 64%, ${dc} 65%, ${mid} 66%, ${mid} 67%, ${dc} 68%)`);
      vsStyleVars.push(`--vs-disc-rim:${rim}`);
    }
    if (audioData.vinylLabelColor) {
      vsStyleVars.push(`--vs-label-bg:${audioData.vinylLabelColor}`);
      vsStyleVars.push(`--vs-label-rim:${shadeVinylHex(audioData.vinylLabelColor, -0.22)}`);
    }
    if (audioData.playBtnColor) {
      vsStyleVars.push(`--vs-play-color:${audioData.playBtnColor}`);
    }
    const vsStyleAttr = vsStyleVars.length ? ` style="${escapeHTML(vsStyleVars.join(';'))}"` : '';
    return `
      <div class="cm-vs-player${isStandalone ? ' is-standalone-vinyl-sleeve' : ' is-embedded-vinyl-sleeve'}${isPlaying ? ' is-playing open' : ''}" data-cm-drop="${nid}" data-vinyl-sleeve-player="${aid}"${vsStyleAttr}>
        <div class="cm-vs-stage">
          <div class="cm-vs-vinyl${isPlaying ? ' animated' : ''}" aria-hidden="true">
            <div class="cm-vs-light"></div>
            <div class="cm-vs-noise"></div>
            <div class="cm-vs-vinyl-inner">
              <div class="cm-vs-light"></div>
              <div class="cm-vs-noise"></div>
            </div>
          </div>
          <div class="cm-vs-cover" data-audio-cover-drop="1" data-blk-node="${nid}" data-blk-id="${aid}" title="${escapeHTML(titleStr)}${artistStr ? ` — ${escapeHTML(artistStr)}` : ''} • Drop image for cover">
            ${coverInner}
            <button type="button" class="card-audio-play-btn cm-vs-toggle ${isPlaying ? 'pause' : 'play'}" data-audio-comp="play" data-audio-act="play" data-blk-node="${nid}" data-blk-id="${aid}" aria-label="${isPlaying ? 'Pause' : 'Play'}" title="${escapeHTML(toggleTitle)}">
              <span class="cm-vs-play" aria-hidden="true"></span>
              <span class="cm-vs-pause" aria-hidden="true"></span>
            </button>
            <button type="button" class="cm-vs-cover-btn" data-audio-act="cover" data-blk-node="${nid}" data-blk-id="${aid}" aria-label="Change cover art" title="Change cover art">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="10" rx="1.8"/><circle cx="5.6" cy="6.4" r="1"/><path d="m14 10.6-3-3-4.6 5.4"/></svg>
            </button>
          </div>
          <div class="cm-vs-shadow" aria-hidden="true"></div>
        </div>
        ${innerActionsHTML}
      </div>
      ${sourceBarHTML}
    `;
  }

  if (nav === 'vinyl') {
    const isZoomed = typeof isVinylDiscZoomed === 'function' ? isVinylDiscZoomed(audioId) : false;
    const loopMode = audioData.loopMode || (audioData.repeat ? 'one' : 'off');
    const shuffleCls = audioData.shuffle ? ' is-active' : '';
    const loopActiveCls = loopMode !== 'off' ? ' is-active' : '';
    const loopOneCls = loopMode === 'one' ? ' mode-one' : '';
    const titleAttrStyle = titleFont ? ` style="${titleFont}"` : '';
    const rotDeg = typeof getVinylDiscAngle === 'function' ? getVinylDiscAngle(audioId) : 0;
    const coverLayer = coverStr
      ? `<img class="cm-vinyl-cover" ${renderMediaSrcAttrs(coverStr)} alt="${escapeHTML(titleStr)}${artistStr ? ` — ${escapeHTML(artistStr)}` : ''}" draggable="false" />`
      : `<div class="cm-vinyl-cover is-default-vinyl" aria-hidden="true"></div>`;
    const vinylPlayIcon = isPlaying
      ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6 5h3.4v14H6zM14.6 5H18v14h-3.4z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M7.5 5v14l11-7z"/></svg>';

    return `
      <div class="cm-vinyl-player${isStandalone ? ' is-standalone-vinyl' : ' is-embedded-vinyl'}${isPlaying ? ' is-playing' : ''}${isZoomed ? ' is-zoomed' : ''}" data-cm-drop="${nid}" data-vinyl-player="${aid}">
        <div class="cm-vinyl-mask${isZoomed ? ' is-zoomed' : ''}" data-audio-act="zoom-disc" data-audio-cover-drop="1" data-blk-node="${nid}" data-blk-id="${aid}" title="${isZoomed ? 'Click to dock disc' : 'Click to inspect disc • Drop image for cover'}">
          <div class="cm-vinyl-spin" data-vinyl-spin="${aid}" style="transform:scale(1.01) rotate(${rotDeg.toFixed(2)}deg);">
            ${coverLayer}
          </div>
          <button type="button" class="cm-vinyl-cover-btn" data-audio-act="cover" data-stop-zoom="1" data-blk-node="${nid}" data-blk-id="${aid}" aria-label="Change cover art" title="Change cover art">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="10" rx="1.8"/><circle cx="5.6" cy="6.4" r="1"/><path d="m14 10.6-3-3-4.6 5.4"/></svg>
          </button>
          <div class="cm-vinyl-hole" aria-hidden="true">
            <div class="cm-vinyl-hole-inner"></div>
          </div>
        </div>
        <div class="cm-vinyl-info">
          ${renderVinylScalesMixerSVG(audioId)}
          <div class="cm-vinyl-track-info" data-vinyl-track-info="${aid}">
            <div class="cm-vinyl-ti-layer">
              <p class="cm-vinyl-artist${artistStr ? '' : ' is-placeholder'}" data-audio-artist="${aid}" data-blk-node="${nid}" data-blk-id="${aid}" title="Double-click to edit artist">${escapeHTML(artistStr || 'Artist')}</p>
              <div class="cm-vinyl-track-row">
                ${inlinePrefixHTML}
                <h2 class="cm-vinyl-track" data-audio-comp="title" data-audio-title="${aid}" data-blk-node="${nid}" data-blk-id="${aid}"${titleAttrStyle} title="Double-click to rename track">${escapeHTML(titleStr)}</h2>
              </div>
              ${tracksList.length > 1 ? `<div class="cm-vinyl-track-count" aria-label="Track ${activeIdx + 1} of ${tracksList.length}">${activeIdx + 1} / ${tracksList.length}</div>` : ''}
            </div>
          </div>
          <div class="card-audio-progress-wrap cm-vinyl-progress${navCustomCls}" data-audio-comp="nav" data-blk-node="${nid}"${navStyleAttr}>
            <div class="card-audio-seek cm-vinyl-bar" role="slider" tabindex="0" aria-label="Seek audio position" aria-valuemin="0" aria-valuemax="${Math.round(liveDur)}" aria-valuenow="${Math.round(liveTime)}" data-audio-seek="${aid}" data-blk-node="${nid}" data-blk-id="${aid}">
              <div class="card-audio-seek-rail cm-vinyl-bar-rail">
                <div class="card-audio-seek-fill cm-vinyl-bar-fill" style="width:${pct.toFixed(2)}%;"></div>
                <div class="card-audio-seek-thumb cm-vinyl-bar-thumb" style="left:${pct.toFixed(2)}%;"></div>
              </div>
            </div>
            <div class="cm-vinyl-time">
              <span class="card-audio-cur cm-vinyl-cur" data-audio-cur="${aid}">${curLabel}</span>
              <span class="cm-vinyl-sep" aria-hidden="true">/</span>
              <span class="card-audio-dur cm-vinyl-dur" data-audio-dur="${aid}">${durLabel}</span>
            </div>
          </div>
          <div class="cm-vinyl-controls">
            <button type="button" class="cm-vinyl-ctrl ctrl-toggle${shuffleCls}" data-audio-act="shuffle" data-blk-node="${nid}" data-blk-id="${aid}" aria-pressed="${audioData.shuffle ? 'true' : 'false'}" aria-label="Shuffle" title="Shuffle">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/><path d="M16 21h5v-5"/><path d="M21 21l-7-7"/><path d="M3 3l7 7"/></svg>
            </button>
            <button type="button" class="cm-vinyl-ctrl" data-audio-act="prev" data-blk-node="${nid}" data-blk-id="${aid}" aria-label="Previous track or restart" title="Previous / restart">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 5L8 12l11 7zM5 5h2v14H5z"/></svg>
            </button>
            <button type="button" class="card-audio-play-btn cm-vinyl-play play-style-${escapeHTML(playStyle)}${playCustomCls}" data-audio-comp="play" data-audio-act="play" data-blk-node="${nid}" data-blk-id="${aid}"${playStyleAttr} aria-label="${isPlaying ? 'Pause' : 'Play'}" title="${isPlaying ? 'Pause' : (hasSrc ? 'Play' : 'Add audio to play')}">
              ${vinylPlayIcon}
            </button>
            <button type="button" class="cm-vinyl-ctrl" data-audio-act="next" data-blk-node="${nid}" data-blk-id="${aid}" aria-label="Next track or skip ahead" title="Next / skip ahead">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M5 5l11 7L5 19zM17 5h2v14h-2z"/></svg>
            </button>
            <button type="button" class="cm-vinyl-ctrl ctrl-toggle ctrl-loop${loopActiveCls}${loopOneCls}" data-audio-act="loop-cycle" data-blk-node="${nid}" data-blk-id="${aid}" aria-label="Loop (${escapeHTML(loopMode)})" title="Loop: ${escapeHTML(loopMode)}">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12V8a2 2 0 0 1 2-2h12"/><path d="M16 3l4 3l-4 3"/><path d="M20 12v4a2 2 0 0 1-2 2H6"/><path d="M8 21l-4-3l4-3"/></svg>
              <span class="loop-one">1</span>
            </button>
          </div>
        </div>
        ${innerActionsHTML}
      </div>
      ${sourceBarHTML}
    `;
  }

  if (nav === 'editorial') {
    const coverInner = coverStr
      ? `<img ${renderMediaSrcAttrs(coverStr)} alt="${escapeHTML(titleStr)}" draggable="false" />`
      : renderDefaultAudioCoverSVG();
    const likedCls = audioData.liked ? ' is-active' : '';
    const shuffleCls = audioData.shuffle ? ' is-active' : '';
    const repeatCls = audioData.repeat ? ' is-active' : '';
    const titleAttrStyle = titleFont ? ` style="${titleFont}"` : '';
    return `
      <div class="card-audio-player${isStandalone ? ' is-standalone-editorial' : ''}" data-cm-drop="${nid}">
        <div class="card-audio-cover" data-audio-cover-drop="1" data-blk-node="${nid}" data-blk-id="${aid}" title="Click or drop image to change cover">
          ${coverInner}
          <button type="button" class="card-audio-cover-btn" data-audio-act="cover" data-blk-node="${nid}" data-blk-id="${aid}" aria-label="Change cover art" title="Change cover art">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="10" rx="1.8"/><circle cx="5.6" cy="6.4" r="1"/><path d="m14 10.6-3-3-4.6 5.4"/></svg>
          </button>
        </div>
        <div class="card-audio-panel">
          <button type="button" class="card-audio-heart${likedCls}" data-audio-act="like" data-blk-node="${nid}" data-blk-id="${aid}" aria-pressed="${audioData.liked ? 'true' : 'false'}" aria-label="${audioData.liked ? 'Unlike track' : 'Like track'}" title="${audioData.liked ? 'Unlike' : 'Like'}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4s-7.4-4.7-9.6-8.8C.7 8.4 2.4 4.8 6 4.4c2-.2 3.7.8 4.8 2.3L12 8.2l1.2-1.5c1.1-1.5 2.8-2.5 4.8-2.3 3.6.4 5.3 4 3.6 7.2-2.2 4.1-9.6 8.8-9.6 8.8Z" fill="${audioData.liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>
          </button>
          <div class="card-audio-title-wrap" data-audio-comp="title" data-blk-node="${nid}">
            ${inlinePrefixHTML}
            <div class="card-audio-title" data-audio-title="${aid}" data-blk-node="${nid}" data-blk-id="${aid}"${titleAttrStyle} title="Double-click to rename track">${escapeHTML(titleStr)}</div>
          </div>
          <div class="card-audio-progress-wrap${navCustomCls}" data-audio-comp="nav" data-blk-node="${nid}"${navStyleAttr}>
            <div class="card-audio-seek" role="slider" tabindex="0" aria-label="Seek audio position" aria-valuemin="0" aria-valuemax="${Math.round(liveDur)}" aria-valuenow="${Math.round(liveTime)}" data-audio-seek="${aid}" data-blk-node="${nid}" data-blk-id="${aid}">
              <div class="card-audio-seek-rail">
                <div class="card-audio-seek-fill" style="width:${pct.toFixed(2)}%;"></div>
                <div class="card-audio-seek-thumb" style="left:${pct.toFixed(2)}%;"></div>
              </div>
            </div>
            <div class="card-audio-times">
              <span class="card-audio-cur" data-audio-cur="${aid}">${curLabel}</span>
              <span class="card-audio-dur" data-audio-dur="${aid}">${durLabel}</span>
            </div>
          </div>
          <div class="card-audio-controls">
            <button type="button" class="card-audio-icon-btn card-audio-mode-btn${shuffleCls}" data-audio-act="shuffle" data-blk-node="${nid}" data-blk-id="${aid}" aria-pressed="${audioData.shuffle ? 'true' : 'false'}" aria-label="Toggle shuffle" title="Shuffle">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h2.8c1.7 0 2.7 1.1 4.2 3.8l.4.8C11.9 13.1 12.9 14 14.5 14H17"/><path d="M14.7 11.7 17 14l-2.3 2.3"/><path d="M3 14h2.8c1.2 0 2.1-.6 3-1.9"/><path d="M11.6 7.8C12.4 6.6 13.3 6 14.5 6H17"/><path d="M14.7 3.7 17 6l-2.3 2.3"/></svg>
            </button>
            <div class="card-audio-transport">
              <button type="button" class="card-audio-icon-btn" data-audio-act="prev" data-blk-node="${nid}" data-blk-id="${aid}" aria-label="Previous or restart" title="Previous / restart">
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="4.2" y="4.8" width="2" height="10.4" rx="0.8"/><path d="M15.2 5.4v9.2a.7.7 0 0 1-1.08.59L7.1 10.59a.7.7 0 0 1 0-1.18l7.02-4.6a.7.7 0 0 1 1.08.59Z"/></svg>
              </button>
              <button type="button" class="card-audio-play-btn play-style-${escapeHTML(playStyle)}${playCustomCls}" data-audio-comp="play" data-audio-act="play" data-blk-node="${nid}" data-blk-id="${aid}"${playStyleAttr} aria-label="${isPlaying ? 'Pause' : 'Play'}" title="${isPlaying ? 'Pause' : (hasSrc ? 'Play' : 'Add audio to play')}">
                ${playIcon}
              </button>
              <button type="button" class="card-audio-icon-btn" data-audio-act="next" data-blk-node="${nid}" data-blk-id="${aid}" aria-label="Next or skip ahead" title="Next / skip ahead">
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="13.8" y="4.8" width="2" height="10.4" rx="0.8"/><path d="M4.8 5.4v9.2a.7.7 0 0 0 1.08.59l7.02-4.6a.7.7 0 0 0 0-1.18L5.88 4.81a.7.7 0 0 0-1.08.59Z"/></svg>
              </button>
            </div>
            <button type="button" class="card-audio-icon-btn card-audio-mode-btn${repeatCls}" data-audio-act="repeat" data-blk-node="${nid}" data-blk-id="${aid}" aria-pressed="${audioData.repeat ? 'true' : 'false'}" aria-label="Toggle repeat" title="Repeat">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14.2 4.8 16.5 7l-2.3 2.2"/><path d="M4 11V9.5A2.5 2.5 0 0 1 6.5 7h10"/><path d="M5.8 15.2 3.5 13l2.3-2.2"/><path d="M16 9v1.5a2.5 2.5 0 0 1-2.5 2.5h-10"/></svg>
            </button>
          </div>
        </div>
        ${innerActionsHTML}
      </div>
      ${sourceBarHTML}
    `;
  }

  let navigatorHTML = '';
  if (nav === 'bar') {
    navigatorHTML = `
      <div class="card-audio-progress-wrap cm-audio-nav is-bar${navCustomCls}" data-audio-comp="nav" data-blk-node="${nid}"${navStyleAttr}>
        <span class="card-audio-cur cm-audio-time" data-audio-cur="${aid}">${curLabel}</span>
        <div class="card-audio-seek" role="slider" tabindex="0" aria-label="Seek audio position" aria-valuemin="0" aria-valuemax="${Math.round(liveDur)}" aria-valuenow="${Math.round(liveTime)}" data-audio-seek="${aid}" data-blk-node="${nid}" data-blk-id="${aid}">
          <div class="card-audio-seek-rail">
            <div class="card-audio-seek-fill" style="width:${pct.toFixed(2)}%;"></div>
            <div class="card-audio-seek-thumb" style="left:${pct.toFixed(2)}%;"></div>
          </div>
        </div>
        <span class="card-audio-dur cm-audio-time" data-audio-dur="${aid}">${durLabel}</span>
      </div>
    `;
  } else if (nav === 'waveform') {
    const bars = audioWaveBarsForSeed(`${audioId}:${titleStr}`, 32);
    const activeCount = Math.round((pct / 100) * bars.length);
    navigatorHTML = `
      <div class="card-audio-progress-wrap cm-audio-nav is-waveform${navCustomCls}" data-audio-comp="nav" data-blk-node="${nid}"${navStyleAttr}>
        <div class="card-audio-seek is-waveform" role="slider" tabindex="0" aria-label="Seek audio waveform" aria-valuemin="0" aria-valuemax="${Math.round(liveDur)}" aria-valuenow="${Math.round(liveTime)}" data-audio-seek="${aid}" data-blk-node="${nid}" data-blk-id="${aid}">
          <div class="cm-audio-wave-bars">
            ${bars.map((bh, idx) => `<span class="cm-audio-wave-bar${idx < activeCount ? ' is-played' : ''}" data-wave-idx="${idx}" style="height:${bh}%;"></span>`).join('')}
          </div>
        </div>
        <div class="card-audio-times cm-audio-wave-times">
          <span class="card-audio-cur cm-audio-time" data-audio-cur="${aid}">${curLabel}</span>
          <span class="card-audio-dur cm-audio-time" data-audio-dur="${aid}">${durLabel}</span>
        </div>
      </div>
    `;
  } else if (nav === 'minimal') {
    navigatorHTML = `
      <div class="card-audio-progress-wrap cm-audio-nav is-minimal${navCustomCls}" data-audio-comp="nav" data-blk-node="${nid}"${navStyleAttr}>
        <div class="card-audio-seek is-minimal" role="slider" tabindex="0" aria-label="Seek audio position" aria-valuemin="0" aria-valuemax="${Math.round(liveDur)}" aria-valuenow="${Math.round(liveTime)}" data-audio-seek="${aid}" data-blk-node="${nid}" data-blk-id="${aid}">
          <div class="card-audio-seek-rail">
            <div class="card-audio-seek-fill" style="width:${pct.toFixed(2)}%;"></div>
            <div class="card-audio-seek-thumb" style="left:${pct.toFixed(2)}%;"></div>
          </div>
        </div>
      </div>
    `;
  }

  const inlineTimeChip = (nav === 'minimal' || nav === 'none')
    ? `<span class="cm-audio-time-chip"><span class="card-audio-cur" data-audio-cur="${aid}">${curLabel}</span><span class="cm-audio-time-sep">/</span><span class="card-audio-dur" data-audio-dur="${aid}">${durLabel}</span></span>`
    : '';
  const titleAttrStyle = titleFont ? ` style="${titleFont}"` : '';

  const playCompHTML = `
    <button type="button" class="card-audio-play-btn cm-audio-play-btn play-style-${escapeHTML(playStyle)}${playCustomCls}" data-audio-comp="play" data-audio-act="play" data-blk-node="${nid}" data-blk-id="${aid}"${playStyleAttr} aria-label="${isPlaying ? 'Pause' : 'Play'}" title="${isPlaying ? 'Pause' : (hasSrc ? 'Play' : 'Upload or paste audio URL to play')}">
      ${playIcon}
    </button>
  `;
  const titleCompHTML = `
    <div class="cm-audio-title-col" data-audio-comp="title" data-blk-node="${nid}">
      ${inlinePrefixHTML}
      <div class="cm-audio-title" data-audio-title="${aid}" data-blk-node="${nid}" data-blk-id="${aid}"${titleAttrStyle} title="Double-click to rename track">${escapeHTML(titleStr)}</div>
    </div>
  `;
  const topParts = compOrder.filter(k => k !== 'nav');
  const navFirst = compOrder[0] === 'nav';
  const rowInnerHTML = topParts.map(k => (k === 'play' ? playCompHTML : titleCompHTML)).join('') + inlineTimeChip;
  const rowHTML = `<div class="cm-audio-row">${rowInnerHTML}</div>`;

  return `
    <div class="cm-audio-card-shell${!isStandalone ? ' is-embedded' : ''}${navFirst ? ' is-nav-first' : ''}" data-cm-drop="${nid}" data-audio-order="${escapeHTML(compOrder.join(','))}">
      ${navFirst ? `${navigatorHTML}${rowHTML}` : `${rowHTML}${navigatorHTML}`}
      ${innerActionsHTML}
    </div>
    ${sourceBarHTML}
  `;
}

function canvasAudioMarkup(n, pos, selSet) {
  const m = n.media || normalizeCanvasMediaConfig({ mediaType: 'audio' });
  const nid = escapeHTML(n.id);
  const freeform = typeof isFreeformMode === 'function' && isFreeformMode();
  const isSelected = selSet.has(n.id);
  const st = effectiveStyle(n);
  const isSvg = usesSvgCard(st, n);
  const isTransparentFill = st.fill === 'transparent';
  const isGlassFill = st.fill === 'glass';
  const canvasDark = typeof isDarkCanvasTheme === 'function' ? isDarkCanvasTheme() : false;
  const isDark = isTransparentFill ? canvasDark : (isGlassFill ? canvasDark : isDarkHex(st.fill));
  const resolvedTextColor = (() => {
    if (!st.textColor) return '';
    if (!isTransparentFill && !isGlassFill && st.fill && (isDarkHex(st.textColor) === isDark || contrastRatioHex(st.textColor, st.fill) < 2.6)) {
      return isDark ? '#ffffff' : '#18181b';
    }
    return st.textColor;
  })();
  const widgets = renderCardWidgets(n, st, isDark);
  const hasMedia = Boolean(m.src);
  const nav = m.navigator || 'bar';
  const isPlaying = typeof isAudioBlockPlaying === 'function' ? isAudioBlockPlaying(n.id) : false;
  const isFramelessObj = typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(n);
  if (isFramelessObj) {
    const baseW = typeof VINYL_SLEEVE_BASE_W === 'number' ? VINYL_SLEEVE_BASE_W : 290;
    const vsScale = Math.max(0.45, Math.min(2.4, (pos.width || baseW) / baseW));
    const framelessCls = [
      'node',
      'is-canvas-media',
      'cm-kind-audio',
      'is-frameless-audio-object',
      `audio-nav-${nav}`,
      hasMedia ? 'is-populated' : 'is-empty',
      isPlaying ? 'is-playing' : '',
      isSelected ? 'selected' : ''
    ].filter(Boolean).join(' ');
    const framelessStyles = [
      `width:${pos.width}px`,
      `height:${pos.height}px`,
      `min-height:${pos.height}px`,
      `--vs-scale:${vsScale.toFixed(4)}`,
      `transform:translate3d(${pos.x}px,${pos.y}px,0)`,
      ...(isSelected ? ['z-index:12'] : (freeform && n.parent !== null ? [`z-index:${4 + (pos.depth || 0)}`] : []))
    ];
    const framelessPlayerHTML = renderAudioPlayerUI({
      nodeId: n.id,
      audioId: n.id,
      audioData: m,
      st,
      titleFont: '',
      inlinePrefixHTML: '',
      isStandalone: true,
      showInlineSourceBar: false,
      height: pos.height
    });
    return `
      <div class="${framelessCls}" data-id="${nid}" data-canvas-media="1" data-audio-id="${nid}" data-frameless-audio="1" style="${framelessStyles.join(';')};">
        <div class="cm-vs-frameless-body">
          ${framelessPlayerHTML}
        </div>
        <div class="resize-handle cm-vs-resize-handle" data-resize="se" title="Drag corner to scale (double-click to reset)"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9.5 4.5v2.2a2.8 2.8 0 0 1-2.8 2.8H4.5"/></svg></div>
      </div>
    `;
  }
  const isEditingCap = typeof editingMediaCaptionId !== 'undefined' && editingMediaCaptionId === n.id;
  const isSourceOpen = false;
  const isLayoutEdit = typeof audioLayoutEditNodeId !== 'undefined' && audioLayoutEditNodeId === n.id;

  const cls = [
    'node',
    'is-canvas-media',
    'cm-kind-audio',
    `audio-nav-${nav}`,
    `shape-${st.shape}`,
    isSvg ? 'is-svg-shape' : '',
    `shadow-${st.shadow}`,
    `align-${st.align || 'left'}`,
    st.cardPadding === 'compact' ? 'pad-compact' : (st.cardPadding === 'airy' ? 'pad-airy' : ''),
    isDark ? 'is-dark-fill' : '',
    resolvedTextColor ? 'has-custom-text-color' : '',
    hasMedia ? 'is-populated' : 'is-empty',
    isPlaying ? 'is-playing' : '',
    isLayoutEdit ? 'is-audio-edit-layout' : '',
    m.caption ? 'has-caption' : '',
    isEditingCap ? 'is-editing-caption' : '',
    isSelected ? 'selected' : '',
    ...widgets.extraClasses
  ].filter(Boolean).join(' ');

  const shapeVars = computeHeaderShapeVars(st.shape, pos.width, pos.height, isSvg, false);
  const frameBw = st.borderStyle === 'none' ? 0 : (st.borderWidth || 1.5);
  const frameCol = st.borderColor || '#bdbdbd';
  const duotoneInk = st.borderColor || (isDark ? '#f1f5f9' : '#2b2f36');
  const lsMap = { tight: '-0.025em', normal: '', wide: '0.06em' };
  const lhMap = { compact: '1.22', normal: '', relaxed: '1.62' };

  const styleParts = [
    `width:${pos.width}px`,
    `min-height:${pos.height}px`,
    ...(st.customHeight ? [`height:${pos.height}px`] : []),
    `transform:translate3d(${pos.x}px,${pos.y}px,0)`,
    ...(isSelected ? ['z-index:12'] : (freeform && n.parent !== null ? [`z-index:${4 + (pos.depth || 0)}`] : [])),
    `font-family:${fontVar(st.font)}`,
    `--shadow-color:${st.shadowColor || '#0f1115'}`,
    `--card-fill:${isTransparentFill ? (canvasDark ? '#14171f' : '#ffffff') : (isGlassFill ? (canvasDark ? '#181c26' : '#ffffff') : (st.fill || '#ffffff'))}`,
    `--widget-color:${widgets.widgetCol}`,
    `--widget-fg:${widgets.widgetFg}`,
    `--overhang-fg:${widgets.overhangFg}`,
    `--duotone-ink:${duotoneInk}`,
    `--widget-highlight:${widgets.widgetHighlight}`,
    `--frame-bw:${frameBw}px`,
    `--frame-bs:${st.borderStyle === 'none' ? 'none' : st.borderStyle}`,
    `--frame-color:${frameCol}`,
    ...Object.entries(shapeVars).map(([k, val]) => `${k}:${val}`)
  ];
  if (resolvedTextColor) {
    styleParts.push(`color:${resolvedTextColor}`);
    styleParts.push(`--card-text-color:${resolvedTextColor}`);
  }
  if (lsMap[st.letterSpacing]) styleParts.push(`letter-spacing:${lsMap[st.letterSpacing]}`);
  if (lhMap[st.lineHeight]) styleParts.push(`line-height:${lhMap[st.lineHeight]}`);
  if (st.textTransform && st.textTransform !== 'none') styleParts.push(`text-transform:${st.textTransform}`);
  const cssCardFill = isTransparentFill ? 'transparent' : (isGlassFill ? (canvasDark ? 'rgba(24,28,38,0.62)' : 'rgba(255,255,255,0.72)') : st.fill);
  if (!isSvg) {
    styleParts.push(`background:${cssCardFill}`);
    if (isGlassFill) styleParts.push('backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)');
    styleParts.push(`border-style:${st.borderStyle}`);
    styleParts.push(`border-width:${frameBw}px`);
    if (st.borderColor) styleParts.push(`border-color:${st.borderColor}`);
  }

  const titleWeight = st.fontWeight || (st.bold ? 600 : 500);
  const titleDecoParts = [];
  if (st.underline) titleDecoParts.push('underline');
  if (st.strike) titleDecoParts.push('line-through');
  const titleDeco = titleDecoParts.length ? `text-decoration:${titleDecoParts.join(' ')};` : '';
  const titleFont = `font-family:${fontVar(st.font)};font-size:${st.size}px;font-weight:${titleWeight};font-style:${st.italic ? 'italic' : 'normal'};${titleDeco}${resolvedTextColor ? `color:${resolvedTextColor};` : ''}`;

  const playerHTML = renderAudioPlayerUI({
    nodeId: n.id,
    audioId: n.id,
    audioData: m,
    st,
    titleFont,
    inlinePrefixHTML: widgets.inlinePrefixHTML || '',
    isStandalone: true,
    showInlineSourceBar: isSourceOpen,
    height: pos.height
  });

  const captionHTML = isEditingCap
    ? `<div class="cm-caption is-editing" contenteditable="true" spellcheck="false" data-cm-caption-edit="${nid}">${escapeHTML(m.caption || '')}</div>`
    : (m.caption ? `<div class="cm-caption" data-cm-caption="${nid}" title="Double-click to edit caption">${escapeHTML(m.caption)}</div>` : '');

  const svgHTML = isSvg ? cardShapeSVG(st.shape, pos.width, pos.height, st, false, n.attachments) : '';
  const customBorderAttr = st.borderColor ? ' data-custom-border="1"' : '';
  const noBorderAttr = st.borderStyle === 'none' ? ' data-no-border="1"' : '';

  return `
    <div class="${cls}" data-id="${nid}" data-canvas-media="1" data-audio-id="${nid}"${customBorderAttr}${noBorderAttr} style="${styleParts.join(';')};">
      ${svgHTML}
      ${widgets.outerHTML}
      <div class="node-body cm-audio-node-body">
        ${playerHTML}
        ${widgets.headOrnamentHTML || ''}
        ${captionHTML}
      </div>
      <div class="resize-handle" data-resize="se" title="Drag corner to resize (double-click to reset)"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9.5 4.5v2.2a2.8 2.8 0 0 1-2.8 2.8H4.5"/></svg></div>
    </div>
  `;
}

function resolveMediaCardVisual(entry) {
  const src = entry?.src || '';
  const cardBg = entry?.cardBg || 'auto';
  const isPng = cardBg !== 'none' && typeof isPngImageSrc === 'function' && isPngImageSrc(src);
  const isWhite = cardBg === 'white' || (isPng && cardBg !== 'dark' && cardBg !== 'none');
  const isDark = cardBg === 'dark';
  const surfaceCls = `${isPng ? ' is-png' : ''}${isWhite ? ' is-card-white' : (isDark ? ' is-card-dark' : '')}`;
  const styleBits = [];
  if (isWhite) styleBits.push('background-color:#ffffff');
  else if (isDark) styleBits.push('background-color:#23262d');
  else if (entry?.color) styleBits.push(`background-color:${escapeHTML(entry.color)}`);
  if (entry?.pad !== undefined && entry?.pad !== null && Number.isFinite(Number(entry.pad))) {
    styleBits.push(`--cm-img-pad:${Math.max(0, Math.min(48, Math.round(Number(entry.pad))))}px`);
  }
  const crop = entry?.crop;
  let imgStyle = '';
  if (crop && typeof crop === 'object') {
    const cx = ((crop.x + crop.w / 2) * 100).toFixed(1);
    const cy = ((crop.y + crop.h / 2) * 100).toFixed(1);
    const zoom = Math.max(0.5, Math.min(3, Number(crop.zoom) || 1));
    const sx = (crop.flipX ? -zoom : zoom).toFixed(2);
    const sy = zoom.toFixed(2);
    const rot = Number(crop.rotate) || 0;
    const insetT = (crop.y * 100).toFixed(1);
    const insetR = (Math.max(0, 1 - crop.x - crop.w) * 100).toFixed(1);
    const insetB = (Math.max(0, 1 - crop.y - crop.h) * 100).toFixed(1);
    const insetL = (crop.x * 100).toFixed(1);
    const hasCropRect = crop.x > 0.005 || crop.y > 0.005 || crop.w < 0.995 || crop.h < 0.995;
    const clip = hasCropRect ? `clip-path:inset(${insetT}% ${insetR}% ${insetB}% ${insetL}%);` : '';
    imgStyle = `object-position:${cx}% ${cy}%;transform:scale(${sx}, ${sy}) rotate(${rot}deg);${clip}`;
  }
  return {
    isPng,
    isWhite,
    surfaceCls,
    surfaceStyle: styleBits.length ? `${styleBits.join(';')};` : '',
    imgStyle
  };
}

function canvasGalleryMarkup(n, m, nid, fit, isSelected) {
  const items = Array.isArray(m.items) ? m.items : [];
  const gLayout = (typeof VALID_GALLERY_LAYOUTS !== 'undefined' && VALID_GALLERY_LAYOUTS.includes(m.galleryLayout))
    ? m.galleryLayout
    : 'stack';
  const total = items.length;
  const plusSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>';
  const expandSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.8 2.8h3.4v3.4M6.2 13.2H2.8V9.8M13.2 2.8 9.2 6.8M2.8 13.2l4-4"/></svg>';
  const cropSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.6 2.2v9.2h9.2"/><path d="M2.2 4.6h9.2v9.2"/></svg>';
  const prevSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m10 3.8-4.2 4.2 4.2 4.2"/></svg>';
  const nextSVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m6 3.8 4.2 4.2L6 12.2"/></svg>';
  const fallbackPhotoSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.4"/><path d="m21 15-4.4-4.4L7 20"/></svg>';

  if (gLayout === 'grid') {
    const isBento = total >= 3;
    const colsCls = total === 1 ? 'is-cols-1' : (total === 2 || total === 4 ? 'is-cols-2' : 'is-cols-3');
    const tilesHTML = items.map((it, idx) => {
      const heroCls = (isBento && idx === 0 && (total === 3 || total >= 5)) ? ' is-hero' : '';
      const vis = resolveMediaCardVisual(it);
      return `
        <div class="cm-grid-tile${heroCls}${vis.surfaceCls}" style="${vis.surfaceStyle}" data-gal-act="lightbox" data-gal-idx="${idx}" data-gal-node="${nid}">
          <img class="cm-el cm-gal-img" ${renderMediaSrcAttrs(it.src, it.thumbSrc || '')} alt="${escapeHTML(it.caption || `Gallery photo ${idx + 1}`)}" style="${vis.imgStyle}" referrerpolicy="no-referrer" draggable="false" onerror="this.classList.add('is-broken');this.parentElement?.classList.add('has-broken-img');" />
          <span class="cm-img-fallback" aria-hidden="true">${fallbackPhotoSVG}</span>
          <button type="button" class="cm-tile-del" data-gal-act="remove-item" data-gal-item="${escapeHTML(it.id)}" data-gal-node="${nid}" aria-label="Remove photo" title="Remove photo">×</button>
        </div>
      `;
    }).join('');
    return `
      <div class="cm-gallery-shell is-grid" data-gal-node="${nid}">
        <div class="cm-gallery-grid ${colsCls}${isBento ? ' is-bento' : ''}">
          ${tilesHTML}
        </div>
        <div class="cm-gallery-hud" data-stop-cm-pick="1">
          <span class="cm-gallery-count">${total} ${total === 1 ? 'photo' : 'photos'}</span>
          <button type="button" class="cm-gal-btn" data-gal-act="lightbox" data-gal-idx="0" data-gal-node="${nid}" aria-label="View full gallery" title="View full gallery">${expandSVG}</button>
          <button type="button" class="cm-gal-btn cm-gal-add-btn" data-gal-act="add" data-gal-node="${nid}" aria-label="Add photos" title="Add photos">${plusSVG}</button>
        </div>
      </div>
    `;
  }

  if (gLayout === 'carousel') {
    const activeIdx = Math.max(0, Math.min(total - 1, Number(m.activeIndex) || 0));
    const active = items[activeIdx];
    const activeVis = resolveMediaCardVisual(active);
    const thumbsHTML = items.map((it, idx) => {
      const tVis = resolveMediaCardVisual(it);
      return `
        <button type="button" class="cm-car-thumb${idx === activeIdx ? ' active' : ''}${tVis.surfaceCls}" style="${tVis.surfaceStyle}" data-gal-act="car-select" data-gal-idx="${idx}" data-gal-node="${nid}" aria-label="View photo ${idx + 1}">
          <img ${renderMediaSrcAttrs(it.src, it.thumbSrc || '')} alt="" style="${tVis.imgStyle}" referrerpolicy="no-referrer" draggable="false" />
        </button>
      `;
    }).join('');
    return `
      <div class="cm-gallery-shell is-carousel" data-gal-node="${nid}">
        <div class="cm-car-stage${activeVis.surfaceCls}" style="${activeVis.surfaceStyle}" data-gal-act="lightbox" data-gal-idx="${activeIdx}" data-gal-node="${nid}">
          <img class="cm-el cm-gal-img" ${renderMediaSrcAttrs(active.src, active.thumbSrc || '')} alt="${escapeHTML(active.caption || `Gallery photo ${activeIdx + 1}`)}" style="${activeVis.imgStyle}" referrerpolicy="no-referrer" draggable="false" onerror="this.classList.add('is-broken');this.parentElement?.classList.add('has-broken-img');" />
          <span class="cm-img-fallback" aria-hidden="true">${fallbackPhotoSVG}</span>
          ${total > 1 ? `
            <button type="button" class="cm-car-arrow is-prev" data-gal-act="car-prev" data-gal-node="${nid}" aria-label="Previous photo">${prevSVG}</button>
            <button type="button" class="cm-car-arrow is-next" data-gal-act="car-next" data-gal-node="${nid}" aria-label="Next photo">${nextSVG}</button>
          ` : ''}
          ${active.caption ? `<div class="cm-stack-cap">${escapeHTML(active.caption)}</div>` : ''}
          <div class="cm-gallery-hud" data-stop-cm-pick="1">
            <span class="cm-gallery-count">${activeIdx + 1} / ${total}</span>
            <button type="button" class="cm-gal-btn" data-gal-act="lightbox" data-gal-idx="${activeIdx}" data-gal-node="${nid}" aria-label="View full gallery" title="View full gallery">${expandSVG}</button>
            <button type="button" class="cm-gal-btn cm-gal-add-btn" data-gal-act="add" data-gal-node="${nid}" aria-label="Add photos" title="Add photos">${plusSVG}</button>
          </div>
        </div>
        <div class="cm-car-thumbs" data-stop-cm-pick="1">
          ${thumbsHTML}
        </div>
      </div>
    `;
  }

  if (gLayout === 'accordion') {
    const isEmptyPlaceholder = total === 0;
    const renderList = isEmptyPlaceholder
      ? [
          { id: 'ag_ph_0', placeholder: true, caption: 'Panel 1', grad: 'linear-gradient(175deg,#3e444b 0%,#262a30 48%,#131519 100%)' },
          { id: 'ag_ph_1', placeholder: true, caption: 'Panel 2', grad: 'linear-gradient(170deg,#4a4f56 0%,#2c3036 52%,#16181c 100%)' },
          { id: 'ag_ph_2', placeholder: true, caption: 'Panel 3', grad: 'linear-gradient(175deg,#393f45 0%,#21252a 50%,#111317 100%)' },
          { id: 'ag_ph_3', placeholder: true, caption: 'Panel 4', grad: 'linear-gradient(168deg,#454b52 0%,#282c32 52%,#14161a 100%)' },
          { id: 'ag_ph_4', placeholder: true, caption: 'Drop photos', grad: 'linear-gradient(162deg,#6a736e 0%,#44514e 38%,#212b2c 72%,#0f1417 100%)' }
        ]
      : items;
    const panelCount = renderList.length;
    const rawActive = isEmptyPlaceholder
      ? panelCount - 1
      : (m.activeIndex !== undefined ? Number(m.activeIndex) : Math.min(2, panelCount - 1));
    const activeIdx = Math.max(0, Math.min(panelCount - 1, Number.isFinite(rawActive) ? rawActive : panelCount - 1));
    const orientation = m.accordionOrientation === 'vertical' ? 'vertical' : 'horizontal';
    const isVertical = orientation === 'vertical';
    const trigger = m.accordionTrigger === 'click' ? 'click' : 'hover';
    const grayscale = m.accordionGrayscale !== false;
    const showLabels = m.accordionLabels !== false;
    const hasBackdrop = m.accordionBackdrop !== false;
    const ratio = Math.max(0.2, Math.min(0.9, Number(m.accordionExpandRatio) || 0.52));
    const tilt = Math.max(0, Math.min(20, m.accordionTilt !== undefined ? Number(m.accordionTilt) : 8));
    const parallax = Math.max(0, Math.min(1.5, m.accordionParallax !== undefined ? Number(m.accordionParallax) : 0.5));
    const gap = Math.max(0, Math.min(28, m.accordionGap !== undefined ? Number(m.accordionGap) : 10));
    const radius = Math.max(0, Math.min(32, m.accordionRadius !== undefined ? Number(m.accordionRadius) : 16));
    const duration = Math.max(0.1, Math.min(2, Number(m.accordionDuration) || 0.6));
    const stagger = Math.max(0, Math.min(0.4, m.accordionStagger !== undefined ? Number(m.accordionStagger) : 0.06));
    const accent = escapeHTML(m.accordionAccent || '#ffffff');
    const overlay = escapeHTML(m.accordionOverlay || '#0b0b0c');
    const textColor = escapeHTML(m.accordionText || '#ffffff');
    const grow = panelCount > 1 ? (ratio * (panelCount - 1)) / (1 - ratio) : 1;
    const estSize = typeof nodeSize === 'function' ? nodeSize(n) : { width: isVertical ? 320 : 580, height: isVertical ? 440 : 300 };
    const axisSpan = Math.max(180, (isVertical ? estSize.height : estSize.width) - 20 - Math.max(0, panelCount - 1) * gap);
    const mediaSize = Math.max(140, Math.round(axisSpan * ratio * 1.22));
    const orientSVG = isVertical
      ? '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3" width="2.4" height="10" rx="0.8"/><rect x="6.1" y="3" width="7.4" height="10" rx="0.8"/></svg>'
      : '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="2.5" width="10" height="2.4" rx="0.8"/><rect x="3" y="6.1" width="10" height="7.4" rx="0.8"/></svg>';
    const graySVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="5.2"/><path d="M8 2.8a5.2 5.2 0 0 1 0 10.4Z" fill="currentColor" stroke="none" opacity="' + (grayscale ? '0.9' : '0.28') + '"/></svg>';
    const backdropSVG = hasBackdrop
      ? '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.4" y="2.8" width="11.2" height="10.4" rx="2" fill="currentColor" fill-opacity="0.28"/><rect x="4.6" y="5" width="6.8" height="6" rx="1"/></svg>'
      : '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2.4 2"><rect x="2.4" y="2.8" width="11.2" height="10.4" rx="2"/></svg>';
    const panelsHTML = renderList.map((it, idx) => {
      const isAct = idx === activeIdx;
      const isPh = Boolean(it.placeholder);
      const vis = isPh ? { surfaceCls: '', surfaceStyle: '', imgStyle: '' } : resolveMediaCardVisual(it);
      const pGrow = isAct ? grow : 1;
      const rot = isAct ? 0 : (idx < activeIdx ? tilt : -tilt);
      const drift = Math.max(-1.5, Math.min(1.5, activeIdx - idx));
      const shift = drift * parallax * mediaSize * 0.06;
      const pGray = grayscale && !isAct ? 1 : 0;
      const pDim = isAct ? 0 : 0.35;
      const labelText = typeof it.caption === 'string' ? it.caption.trim() : '';
      const ariaLabel = labelText || `Gallery photo ${idx + 1}`;
      const mediaInner = isPh
        ? `<div class="ag-ph-art" style="background:${it.grad};"><span class="ag-ph-horizon"></span></div>`
        : `<img class="cm-el cm-gal-img" ${renderMediaSrcAttrs(it.src, it.thumbSrc || '')} alt="${escapeHTML(ariaLabel)}" style="${vis.imgStyle}" referrerpolicy="no-referrer" draggable="false" onerror="this.classList.add('is-broken');this.parentElement?.classList.add('has-broken-img');" /><span class="cm-img-fallback" aria-hidden="true">${fallbackPhotoSVG}</span>`;
      return `
        <div class="ag-panel${isAct ? ' ag-panel--active' : ''}${isPh ? ' is-placeholder' : ''}${vis.surfaceCls}"
          role="listitem"
          tabindex="0"
          data-gal-act="acc-select"
          data-gal-idx="${idx}"
          data-ag-idx="${idx}"
          data-gal-node="${nid}"
          aria-current="${isAct ? 'true' : 'false'}"
          aria-label="${escapeHTML(ariaLabel)}"
          style="--ag-grow:${pGrow.toFixed(4)};--ag-rot:${rot.toFixed(2)}deg;--ag-shift:${shift.toFixed(1)}px;--ag-gray:${pGray};--ag-dim:${pDim};${vis.surfaceStyle}">
          <div class="ag-panel__frame">
            <div class="ag-panel__media">
              ${mediaInner}
            </div>
            <div class="ag-panel__overlay" aria-hidden="true"></div>
            ${showLabels && labelText ? `
              <div class="ag-panel__label">
                <span class="ag-panel__bar" aria-hidden="true"></span>
                <span class="ag-panel__text">${escapeHTML(labelText)}</span>
              </div>
            ` : ''}
            ${isPh ? '' : `<button type="button" class="cm-tile-del" data-gal-act="remove-item" data-gal-item="${escapeHTML(it.id)}" data-gal-node="${nid}" aria-label="Remove photo" title="Remove photo">×</button>`}
          </div>
        </div>
      `;
    }).join('');
    return `
      <div class="cm-gallery-shell is-accordion${isVertical ? ' is-vertical' : ''}${isEmptyPlaceholder ? ' is-empty-accordion' : ''}${hasBackdrop ? '' : ' is-frameless'}"
        role="list"
        aria-label="Accordion image gallery"
        data-gal-node="${nid}"
        data-accordion-gallery="${nid}"
        data-ag-empty="${isEmptyPlaceholder ? '1' : '0'}"
        data-ag-trigger="${trigger}"
        data-ag-orientation="${orientation}"
        data-ag-ratio="${ratio}"
        data-ag-tilt="${tilt}"
        data-ag-parallax="${parallax}"
        data-ag-grayscale="${grayscale ? '1' : '0'}"
        data-ag-labels="${showLabels ? '1' : '0'}"
        data-ag-backdrop="${hasBackdrop ? '1' : '0'}"
        data-ag-gap="${gap}"
        data-ag-active="${activeIdx}"
        style="--ag-accent:${accent};--ag-overlay:${overlay};--ag-text:${textColor};--ag-gap:${gap}px;--ag-radius:${radius}px;--ag-dur:${duration}s;--ag-stagger:${stagger}s;--ag-media-size:${mediaSize}px;">
        ${panelsHTML}
        <div class="cm-gallery-hud" data-stop-cm-pick="1">
          <span class="cm-gallery-count" data-ag-count="1">${isEmptyPlaceholder ? 'Add photos' : `${activeIdx + 1} / ${total}`}</span>
          <button type="button" class="cm-gal-btn" data-gal-act="acc-orient" data-gal-node="${nid}" aria-label="Toggle horizontal or vertical layout" title="${isVertical ? 'Switch to horizontal' : 'Switch to vertical'}">${orientSVG}</button>
          <button type="button" class="cm-gal-btn${grayscale ? ' is-active' : ''}" data-gal-act="acc-gray" data-gal-node="${nid}" aria-pressed="${grayscale ? 'true' : 'false'}" aria-label="Toggle grayscale collapsed panels" title="${grayscale ? 'Disable grayscale panels' : 'Enable grayscale panels'}">${graySVG}</button>
          <button type="button" class="cm-gal-btn${hasBackdrop ? ' is-active' : ''}" data-gal-act="acc-bg" data-gal-node="${nid}" aria-pressed="${hasBackdrop ? 'true' : 'false'}" aria-label="Toggle dark background card" title="${hasBackdrop ? 'Remove background card' : 'Show background card'}">${backdropSVG}</button>
          ${isEmptyPlaceholder ? '' : `<button type="button" class="cm-gal-btn" data-gal-act="lightbox" data-gal-idx="${activeIdx}" data-gal-node="${nid}" aria-label="View full gallery" title="View full gallery">${expandSVG}</button>`}
          <button type="button" class="cm-gal-btn cm-gal-add-btn" data-gal-act="add" data-gal-node="${nid}" aria-label="Add photos" title="Add photos">${plusSVG}</button>
        </div>
      </div>
    `;
  }

  // Default: Interactive 3D Card Stack (React CardStack fidelity)
  const maxVis = Math.max(2, Math.min(8, Number(m.maxVisible) || 5));
  const visibleSlice = items.slice(0, maxVis);
  const visible = [...visibleSlice].reverse();
  const layersHTML = visible.map((it, idx) => {
    const actualIdx = visibleSlice.length - 1 - idx;
    const isTop = idx === visible.length - 1;
    const offset = m.randomRotation !== false
      ? (typeof getDeterministicCardStackRotation === 'function' ? getDeterministicCardStackRotation(actualIdx, it.id) : 0)
      : 0;
    const rotZ = ((visible.length - idx - 1) * 4 + offset).toFixed(2);
    const scale = (1 + idx * 0.06 - visible.length * 0.06).toFixed(3);
    const vis = resolveMediaCardVisual(it);
    return `
      <div class="cm-stack-layer${isTop ? ' is-top' : ''}"
        data-stack-card="${isTop ? 'top' : 'back'}"
        data-stack-node="${nid}"
        data-stack-idx="${actualIdx}"
        data-stack-item-id="${escapeHTML(it.id)}"
        style="z-index:${idx + 1};transform:rotateZ(${rotZ}deg) scale(${scale});">
        <div class="cm-stack-drag-wrap">
          <div class="cm-stack-card${vis.surfaceCls}" style="${vis.surfaceStyle}">
            <img class="cm-stack-img" ${renderMediaSrcAttrs(it.src, it.thumbSrc || '')} alt="${escapeHTML(it.caption || `Stacked photo ${actualIdx + 1}`)}" style="${vis.imgStyle}" referrerpolicy="no-referrer" draggable="false" onerror="this.classList.add('is-broken');this.parentElement?.classList.add('has-broken-img');" />
            <span class="cm-img-fallback" aria-hidden="true">${fallbackPhotoSVG}</span>
            ${it.caption ? `<div class="cm-stack-cap">${escapeHTML(it.caption)}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');

  const stackIdx = total ? ((Number(m.stackIndex) || 0) % total + total) % total : 0;
  return `
    <div class="cm-gallery-shell is-stack" data-gal-node="${nid}">
      <div class="cm-stack-stage" data-stack-stage="${nid}">
        ${layersHTML}
      </div>
      <div class="cm-gallery-hud" data-stop-cm-pick="1">
        ${total > 1 ? `<button type="button" class="cm-gal-btn" data-gal-act="stack-prev" data-gal-node="${nid}" aria-label="Previous card" title="Previous card">${prevSVG}</button>` : ''}
        <span class="cm-gallery-count">${stackIdx + 1} / ${total}</span>
        ${total > 1 ? `<button type="button" class="cm-gal-btn" data-gal-act="stack-next" data-gal-node="${nid}" aria-label="Next card" title="Next card">${nextSVG}</button>` : ''}
        <button type="button" class="cm-gal-btn" data-gal-act="lightbox" data-gal-idx="0" data-gal-node="${nid}" aria-label="Inspect photo" title="View full photo">${expandSVG}</button>
        <button type="button" class="cm-gal-btn cm-gal-add-btn" data-gal-act="add" data-gal-node="${nid}" aria-label="Add photos" title="Add photos">${plusSVG}</button>
      </div>
    </div>
  `;
}

function canvasMediaMarkup(n, pos, selSet) {
  const m = n.media || normalizeCanvasMediaConfig({});
  if ((m.mediaType || 'image') === 'audio') {
    return canvasAudioMarkup(n, pos, selSet);
  }
  const nid = escapeHTML(n.id);
  const freeform = typeof isFreeformMode === 'function' && isFreeformMode();
  const pageMode = typeof isPageMode === 'function' && isPageMode();
  const isSelected = selSet.has(n.id);
  const mType = m.mediaType || 'image';
  const isVideo = mType === 'video';
  const isAudio = false;
  const isPdf = mType === 'pdf';
  const isEmbed = mType === 'embed';
  const isGallery = mType === 'gallery';
  const isImage = !isVideo && !isAudio && !isPdf && !isEmbed && !isGallery;
  const galleryItems = isGallery && Array.isArray(m.items) ? m.items : [];
  const hasMedia = isGallery
    ? (galleryItems.length > 0 || m.galleryLayout === 'accordion')
    : (isVideo ? Boolean(m.embedUrl) : (isEmbed ? Boolean(m.embedUrl || m.url) : Boolean(m.src)));
  const fit = m.fit === 'contain' ? 'contain' : 'cover';
  const radiusMap = isGallery
    ? { sharp: '2px', soft: '12px', round: '20px' }
    : { sharp: '0px', soft: (isVideo || isPdf || isEmbed) ? '6px' : '10px', round: '16px' };
  const frameRadius = radiusMap[m.radius] || (isGallery ? '20px' : ((isVideo || isPdf || isEmbed) ? '6px' : '16px'));
  const isEditingCap = typeof editingMediaCaptionId !== 'undefined' && editingMediaCaptionId === n.id;
  const videoKey = isVideo && hasMedia ? canvasMediaVideoKey(m) : '';
  const isYouTubeVideo = Boolean(isVideo && hasMedia && !m.isDirectVideo && (m.youtubeId || /youtube(-nocookie)?\.com\/embed\//i.test(m.embedUrl || '')));
  const supportsTrim = Boolean(isVideo && hasMedia && (isYouTubeVideo || m.isDirectVideo));
  const useVideoCorners = Boolean(isVideo && hasMedia);
  const isParentFree = !pageMode && (!n.parent || (node(n.parent)?.container?.layout === 'free'));
  const galleryLayoutCls = isGallery ? `cm-gallery-${m.galleryLayout || 'stack'}` : '';
  const accFramelessCls = isGallery && m.galleryLayout === 'accordion' && m.accordionBackdrop === false ? 'is-frameless' : '';
  const kindClass = isGallery ? 'cm-kind-gallery'
    : (isVideo ? 'cm-kind-video'
      : (isAudio ? 'cm-kind-audio'
        : (isPdf ? 'cm-kind-pdf'
          : (isEmbed ? 'cm-kind-embed' : 'cm-kind-photo'))));

  const photoVis = isImage && hasMedia ? resolveMediaCardVisual(m) : { isPng: false, isWhite: false, surfaceCls: '', surfaceStyle: '', imgStyle: '' };
  const mediaHlink = resolveActiveHyperlink(n.hyperlinkId);
  const cls = [
    'node',
    'is-canvas-media',
    kindClass,
    galleryLayoutCls,
    accFramelessCls,
    hasMedia ? 'is-populated' : 'is-empty',
    supportsTrim ? 'ls-video-editable' : '',
    fit === 'contain' ? 'cm-fit-contain' : 'cm-fit-cover',
    photoVis.isPng ? 'is-png' : '',
    photoVis.isWhite ? 'is-card-white' : (m.cardBg === 'dark' ? 'is-card-dark' : ''),
    m.caption ? 'has-caption' : '',
    isEditingCap ? 'is-editing-caption' : '',
    mediaHlink ? 'has-hyperlink' : '',
    isSelected ? 'selected' : ''
  ].filter(Boolean).join(' ');

  const styleParts = [
    `width:${pos.width}px`,
    `height:${pos.height}px`,
    `min-height:${pos.height}px`,
    `transform:translate3d(${pos.x}px,${pos.y}px,0)`,
    ...(isSelected ? ['z-index:12'] : (freeform && n.parent !== null ? [`z-index:${4 + (pos.depth || 0)}`] : [])),
    `--cm-radius:${frameRadius}`,
    `--cm-fit:${fit}`
  ];
  if (m.pad !== undefined && m.pad !== null && Number.isFinite(Number(m.pad))) {
    styleParts.push(`--cm-img-pad:${Math.max(0, Math.min(48, Math.round(Number(m.pad))))}px`);
  }
  if (n.style && n.style.borderColor) styleParts.push(`--cm-border-color:${n.style.borderColor}`);
  if (n.style && n.style.borderStyle && n.style.borderStyle !== 'none') styleParts.push(`--cm-border-style:${n.style.borderStyle}`);
  if (n.style && n.style.shadow && n.style.shadow !== 'none') styleParts.push(`--cm-shadow-color:${n.style.shadowColor || '#0f1115'}`);

  let innerHTML = '';
  if (hasMedia) {
    let mediaEl = '';
    if (isGallery) {
      mediaEl = canvasGalleryMarkup(n, m, nid, fit, isSelected);
    } else if (isVideo) {
      let iframeSrc = m.embedUrl || '';
      if (isYouTubeVideo && typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
        try {
          const u = new URL(iframeSrc);
          if (!u.searchParams.has('enablejsapi')) u.searchParams.set('enablejsapi', '1');
          if (!u.searchParams.has('origin')) u.searchParams.set('origin', window.location.origin);
          iframeSrc = u.toString();
        } catch (_) {}
      }
      mediaEl = m.isDirectVideo
        ? `<video class="cm-el cm-video" ${renderMediaSrcAttrs(m.embedUrl)}${renderMediaPosterAttrs(m.thumbSrc)} controls playsinline preload="metadata"></video>`
        : `<iframe class="cm-el cm-iframe"${isYouTubeVideo ? ' data-ls-yt="1"' : ''} ${renderMediaSrcAttrs(iframeSrc)} allowfullscreen loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>`;
    } else if (isAudio) {
      const audioLabel = m.title || m.caption || n.title || 'Audio track';
      mediaEl = `
        <div class="cm-audio-shell">
          <div class="cm-audio-head">
            <span class="cm-audio-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>
            </span>
            <span class="cm-audio-meta">
              <span class="cm-audio-title">${escapeHTML(audioLabel)}</span>
              ${m.url && !/^data:/i.test(m.url) ? `<span class="cm-audio-sub">${escapeHTML(m.url)}</span>` : ''}
            </span>
          </div>
          <audio class="cm-el cm-audio" ${renderMediaSrcAttrs(m.src)} controls preload="metadata"></audio>
        </div>
      `;
    } else if (isPdf) {
      const pdfTitle = m.title || m.caption || n.title || 'PDF Document';
      const linkedSrc = (m.sourceId && typeof getSourceById === 'function') ? getSourceById(m.sourceId) : null;
      const rawPdfSrc = String(m.src || '').trim();
      const idbBlobFallback = m.assetBlobId && typeof toIdbMediaRef === 'function' ? toIdbMediaRef(m.assetBlobId) : '';
      const linkedRef = (linkedSrc && linkedSrc.mediaRef) ? String(linkedSrc.mediaRef).trim() : '';
      const effectivePdfSrc = (rawPdfSrc && !rawPdfSrc.startsWith('blob:'))
        ? rawPdfSrc
        : (idbBlobFallback || ((linkedRef && !linkedRef.startsWith('blob:')) ? linkedRef : (rawPdfSrc || linkedRef)));
      const effectiveThumb = m.thumbSrc || linkedSrc?.coverSrc || '';
      const pdfPage = Math.max(1, Math.floor(Number(m.pdfPage) || 1));
      const cacheMap = typeof window !== 'undefined' ? window.__pdfPreviewCache : null;
      const cached = cacheMap ? cacheMap.get(`${effectivePdfSrc}::${pdfPage}`) : null;
      const knownPages = cached?.numPages || Number(m.pageCount) || Number(linkedSrc?.pageCount) || 0;
      const isExternalPdf = /^https?:\/\//i.test(effectivePdfSrc) || effectivePdfSrc.startsWith('/');
      const pagerHTML = effectivePdfSrc
        ? `<span class="cm-pdf-pager" data-pdf-pager-node="${nid}"${knownPages === 1 ? ' hidden' : ''} data-stop-cm-pick="1">` +
            `<button type="button" class="cm-pdf-pager-btn" data-pdf-step-node="${nid}" data-pdf-step="-1" title="Previous page" aria-label="Previous page"${pdfPage <= 1 ? ' disabled' : ''}>‹</button>` +
            `<span class="cm-pdf-page-ind" data-pdf-page-ind="${nid}">${pdfPage}${knownPages > 0 ? `/${knownPages}` : ''}</span>` +
            `<button type="button" class="cm-pdf-pager-btn" data-pdf-step-node="${nid}" data-pdf-step="1" title="Next page" aria-label="Next page"${knownPages > 0 && pdfPage >= knownPages ? ' disabled' : ''}>›</button>` +
          `</span>`
        : '';
      const readBtn = effectivePdfSrc
        ? `<button type="button" class="cm-doc-open is-read-source" data-open-pdf-in-reader="${nid}" title="Read, highlight, and excerpt in Source Reader" data-stop-cm-pick="1">Read</button>`
        : '';
      const openLink = (isExternalPdf && effectivePdfSrc)
        ? `<a class="cm-doc-open" ${renderMediaHrefAttrs(effectivePdfSrc)} target="_blank" rel="noopener noreferrer" title="Open PDF in new tab" data-stop-cm-pick="1">↗</a>`
        : '';
      mediaEl = `
        <div class="cm-doc-shell">
          <div class="cm-doc-head">
            <span class="cm-doc-badge" aria-hidden="true">PDF</span>
            <span class="cm-doc-title" title="${escapeHTML(pdfTitle)}">${escapeHTML(pdfTitle)}</span>
            ${pagerHTML}
            ${readBtn}
            ${openLink}
          </div>
          ${renderPdfPreviewStageHTML(effectivePdfSrc, { nodeId: n.id, sourceId: m.sourceId || '', page: pdfPage, pageCount: knownPages, thumbSrc: effectiveThumb })}
        </div>
      `;
    } else if (isEmbed) {
      const embedSrc = m.embedUrl || m.url || '';
      const embedTitle = m.title || m.caption || embedSrc || 'Embedded link';
      const safeOpen = /^https?:\/\//i.test(embedSrc) ? embedSrc : '';
      const openLink = safeOpen
        ? `<a class="cm-doc-open" href="${escapeHTML(safeOpen)}" target="_blank" rel="noopener noreferrer" title="Open link in new tab" data-stop-cm-pick="1">Open</a>`
        : '';
      if (m.displayMode === 'bookmark') {
        const domainLbl = m.domain || (typeof parseSourceDomain === 'function' ? parseSourceDomain(embedSrc) : '') || 'Website';
        const coverHTML = m.coverSrc
          ? `<div class="cm-bm-cover"><img src="${escapeHTML(m.coverSrc)}" alt="" loading="lazy" draggable="false" /></div>`
          : '';
        const favHTML = m.favicon
          ? `<img class="cm-bm-fav" src="${escapeHTML(m.favicon)}" alt="" loading="lazy" draggable="false" onerror="this.style.display='none'" />`
          : `<svg class="cm-bm-globe" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M2.6 8h10.8"/><ellipse cx="8" cy="8" rx="2.4" ry="5.6"/></svg>`;
        const descHTML = m.description
          ? `<div class="cm-bm-desc">${escapeHTML(m.description)}</div>`
          : '';
        mediaEl = `
          <div class="cm-bookmark-card">
            ${coverHTML}
            <div class="cm-bm-body">
              <div class="cm-bm-top">
                <span class="cm-bm-origin">${favHTML}<span class="cm-bm-domain">${escapeHTML(domainLbl)}</span></span>
                <span class="cm-bm-acts">${openLink}</span>
              </div>
              <div class="cm-bm-title" title="${escapeHTML(embedTitle)}">${escapeHTML(embedTitle)}</div>
              ${descHTML}
            </div>
          </div>
        `;
      } else {
        const frameSrc = resolveWebEmbedIframeSrc(embedSrc);
        mediaEl = `
          <div class="cm-doc-shell">
            <div class="cm-doc-head">
              <span class="cm-doc-badge cm-embed-badge" aria-hidden="true">WEB</span>
              <span class="cm-doc-title" title="${escapeHTML(embedTitle)}">${escapeHTML(embedTitle)}</span>
              ${openLink}
            </div>
            <iframe class="cm-el cm-embed-frame" src="${escapeHTML(frameSrc)}" title="${escapeHTML(embedTitle)}" loading="lazy" sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe>
          </div>
        `;
      }
    } else {
      const pImgStyle = photoVis.imgStyle ? ` style="${photoVis.imgStyle}"` : '';
      mediaEl = `<img class="cm-el cm-img" ${renderMediaSrcAttrs(m.src, m.thumbSrc || '')} alt="${escapeHTML(m.caption || n.title || 'Photo')}"${pImgStyle} draggable="false" />`;
    }

    const pickupSurfaceHTML = (isYouTubeVideo || m.isDirectVideo)
      ? `<button type="button" class="ls-video-surface" aria-label="Play or pause; drag video to move"></button>`
      : '';

    const captionHTML = isEditingCap
      ? `<div class="cm-caption is-editing" contenteditable="true" spellcheck="false" data-cm-caption-edit="${nid}">${escapeHTML(m.caption || '')}</div>`
      : (m.caption ? `<div class="cm-caption" data-cm-caption="${nid}" title="Double-click to edit caption">${escapeHTML(m.caption)}</div>` : '');

    const trimBarHTML = supportsTrim
      ? `<div class="ls-video-trimbar" role="group" aria-label="Video trimming" data-ls-trimbar="${nid}"><button type="button" class="ls-video-trim-toggle" data-ls-trim-toggle="${nid}" aria-label="Trim video" title="Trim video" aria-expanded="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3v18M10 6H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h6M13 6h6a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-6"/></svg></button></div>`
      : '';

    innerHTML = `
      <div class="cm-frame" data-cm-frame="${nid}">
        ${mediaEl}
        ${pickupSurfaceHTML}
      </div>
      ${captionHTML}
      ${renderNodeSourceCitationHTML(n)}
      ${trimBarHTML}
    `;
  } else {
    let iconSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.6"/><circle cx="8.6" cy="9.6" r="1.5"/><path d="m21 15-4.4-4.4L7 20"/></svg>';
    let title = 'Add Photo';
    let hint = 'Drop an image, click to upload, or paste an image URL';
    let uploadLabel = '';
    let placeholderText = 'https://… image URL';
    let btnLabel = 'Add';
    let wholeClickPick = true;

    if (isGallery) {
      iconSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="6.8" width="13.2" height="13.2" rx="2.4"/><path d="M7.5 3.6h10.2A2.4 2.4 0 0 1 20 6v10.2"/><circle cx="8.2" cy="11.4" r="1.1"/><path d="m16.6 16.6-3.2-3.2-5 5.2"/></svg>';
      title = 'Image Gallery · Card Stack';
      hint = 'Drop multiple photos, click to upload, or add image URLs';
      uploadLabel = 'Upload Photos';
      placeholderText = 'https://… image URL';
      btnLabel = 'Add';
      wholeClickPick = true;
    } else if (isVideo) {
      iconSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.6"/><path d="m10 9.4 5 2.6-5 2.6V9.4Z" fill="currentColor" stroke="none"/></svg>';
      title = 'Add Video';
      hint = 'Paste YouTube, Vimeo, or MP4 link — or drop a video file';
      uploadLabel = 'Upload Video';
      placeholderText = 'Paste video URL…';
      btnLabel = 'Embed';
      wholeClickPick = false;
    } else if (isAudio) {
      iconSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
      title = 'Add Audio';
      hint = 'MP3, WAV, OGG, or M4A — or paste an audio URL';
      uploadLabel = 'Upload Audio';
      placeholderText = 'https://… audio URL';
      btnLabel = 'Add';
      wholeClickPick = false;
    } else if (isPdf) {
      iconSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2.8H7a2 2 0 0 0-2 2v14.4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7.8L14 2.8Z"/><path d="M14 2.8v5h5"/><path d="M8.5 14h7M8.5 17h4.5"/></svg>';
      title = 'Add PDF';
      hint = 'Drop a PDF file, upload, or paste a PDF URL';
      uploadLabel = 'Upload PDF';
      placeholderText = 'https://… PDF URL';
      btnLabel = 'Embed';
      wholeClickPick = false;
    } else if (isEmbed) {
      iconSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/></svg>';
      title = 'Add Embed';
      hint = 'Paste any webpage, Figma, Loom, or interactive link';
      uploadLabel = '';
      placeholderText = 'https://… embed URL';
      btnLabel = 'Embed';
      wholeClickPick = false;
    }

    const uploadBtnHTML = uploadLabel
      ? `<button type="button" class="cm-upload-pill" data-cm-act="pick" data-cm-node="${nid}">${uploadLabel}</button>`
      : '';

    innerHTML = `
      <div class="cm-empty" data-cm-drop="${nid}"${wholeClickPick ? ` data-cm-act="pick" data-cm-node="${nid}"` : ''}>
        <div class="cm-empty-icon">${iconSVG}</div>
        <div class="cm-empty-title">${title}</div>
        <div class="cm-empty-hint">${hint}</div>
        ${uploadBtnHTML}
        <div class="cm-url-form" data-stop-cm-pick="1">
          <input type="url" placeholder="${placeholderText}" data-cm-url-input="${nid}" value="${escapeHTML(m.url || '')}" />
          <button type="button" data-cm-act="url" data-cm-node="${nid}">${btnLabel}</button>
        </div>
        <button type="button" class="mini-tbl-btn cm-empty-close" data-cm-act="remove" data-cm-node="${nid}" title="Remove">×</button>
      </div>
    `;
  }

  let resizeHandlesHTML = '';
  if (useVideoCorners) {
    const corners = isParentFree ? ['nw', 'ne', 'sw', 'se'] : ['se'];
    resizeHandlesHTML = corners.map(c => {
      const dataAttr = isParentFree ? `data-video-corner="${c}"` : `data-resize="se"`;
      return `<button type="button" class="ls-video-corner ls-video-${c}" ${dataAttr} aria-label="Resize video ${c}" title="Drag corner to resize"></button>`;
    }).join('');
  } else {
    resizeHandlesHTML = '<div class="resize-handle" data-resize="se" title="Drag corner to resize or span columns (double-click to reset)"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9.5 4.5v2.2a2.8 2.8 0 0 1-2.8 2.8H4.5"/></svg></div>';
  }

  const videoKeyAttr = videoKey ? ` data-cm-video-key="${escapeHTML(videoKey)}"` : '';
  const mediaHlinkAttr = mediaHlink ? ` data-hlink-id="${escapeHTML(mediaHlink.id)}"` : '';
  const mediaHlinkBadge = mediaHlink ? renderHyperlinkBadgeHTML(mediaHlink.id, { nodeId: n.id, extraCls: ' is-media-badge' }) : '';
  return `
    <div class="${cls}" data-id="${nid}" data-canvas-media="1"${videoKeyAttr}${mediaHlinkAttr} style="${styleParts.join(';')};">
      ${mediaHlinkBadge}
      ${innerHTML}
      ${resizeHandlesHTML}
    </div>
  `;
}

function renderNodeSourceCitationHTML(n) {
  if (!n || typeof getNodeSourceCitations !== 'function') return '';
  const cites = getNodeSourceCitations(n);
  if (!cites.length) return '';
  const primary = cites[0];
  const extraCount = cites.length - 1;
  const liveSrc = (typeof getSourceById === 'function' && primary.sourceId) ? getSourceById(primary.sourceId) : null;
  const liveMark = (typeof getSourceMarkById === 'function' && primary.markId) ? getSourceMarkById(primary.markId) : null;
  const srcTitle = (liveSrc && liveSrc.title) || primary.sourceTitle || 'Source';
  const loc = (liveMark && liveMark.loc) || primary.loc || { page: primary.page || 1, pageEnd: primary.pageEnd || primary.page || 1 };
  const isPdf = !liveSrc || liveSrc.kind === 'pdf';
  const pageLabel = isPdf && typeof formatSourcePageLabel === 'function'
    ? formatSourcePageLabel(loc.page || primary.page || 1, loc.pageEnd || primary.pageEnd || loc.page || 1, liveSrc?.kind || 'pdf')
    : (isPdf && loc && loc.page ? `p. ${loc.page}` : '');
  const locText = pageLabel ? `${srcTitle} · ${pageLabel}` : srcTitle;
  const showTags = Boolean(n.sourceExcerpt && n.sourceExcerpt.showTags);
  const tags = showTags && typeof getNodeHiddenSourceTags === 'function' ? getNodeHiddenSourceTags(n) : [];
  const tagsHTML = (showTags && tags.length)
    ? `<div class="node-source-cite-tags" title="Source tags">${tags.map(t => `<span class="node-source-cite-tag">${escapeHTML(t)}</span>`).join('<span class="node-source-cite-dot" aria-hidden="true">·</span>')}</div>`
    : '';
  const nid = escapeHTML(n.id);
  const kindCls = primary.role === 'excerpt' ? 'is-excerpt' : 'is-ref';
  const tagsVisCls = (showTags && tags.length) ? ' has-visible-tags' : '';
  return `
    <div class="node-source-cite ${kindCls}${tagsVisCls}" data-source-cite-node="${nid}">
      <div class="node-source-cite-row">
        <button type="button" class="node-source-cite-btn" data-open-source-citation="1" data-source-id="${escapeHTML(primary.sourceId || '')}" data-mark-id="${escapeHTML(primary.markId || '')}" data-source-page="${Number((loc && loc.page) || 1)}" title="Open source · ${escapeHTML(locText)}">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3.6A1.6 1.6 0 0 1 4.1 2H8v11.6H4.1a1.6 1.6 0 0 0-1.6 1.4V3.6Z"/><path d="M13.5 3.6A1.6 1.6 0 0 0 11.9 2H8v11.6h3.9a1.6 1.6 0 0 1 1.6 1.4V3.6Z"/></svg>
          <span class="node-source-cite-loc">${escapeHTML(locText)}</span>
          <span class="node-source-cite-act">Open source</span>
        </button>
        ${extraCount > 0 ? `<button type="button" class="node-source-cite-more" data-open-node-refs="${nid}" title="View all ${cites.length} linked sources">+${extraCount}</button>` : ''}
      </div>
      ${tagsHTML}
    </div>
  `;
}

function renderNodeHyperlinkFooterHTML(n) {
  if (!n || typeof n.linkUrl !== 'string' || !/^https?:\/\//i.test(n.linkUrl)) return '';
  if (typeof isPageTextBlock === 'function' && isPageTextBlock(n)) return '';
  const safeUrl = n.linkUrl;
  const domain = n.linkDomain || safeUrl.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0] || 'website';
  const nid = escapeHTML(n.id);
  const favHTML = n.linkFavicon && /^https?:\/\//i.test(n.linkFavicon)
    ? `<img class="node-link-fav" src="${escapeHTML(n.linkFavicon)}" alt="" loading="lazy" draggable="false" onerror="this.style.display='none'" />`
    : `<svg class="node-link-globe" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M2.6 8h10.8"/><ellipse cx="8" cy="8" rx="2.4" ry="5.6"/></svg>`;
  return `
    <div class="node-link-footer" data-node-link-footer="${nid}">
      <a class="node-link-origin" href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHTML(safeUrl)}">
        ${favHTML}
        <span class="node-link-domain">${escapeHTML(domain)}</span>
      </a>
      <span class="node-link-acts">
        <button type="button" class="node-link-edit-btn" data-node-link-edit="${nid}" title="Edit card link URL" aria-label="Edit card link URL">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.2 2.8a1.6 1.6 0 0 1 2.2 2.2L6.2 12.2l-3 .8.8-3 7.2-7.2Z"/></svg>
        </button>
        <a class="node-link-open" href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer" title="Open ${escapeHTML(safeUrl)}">Open ↗</a>
      </span>
    </div>
  `;
}

function standaloneTableMarkup(n, pos, selSet) {
  const freeform = typeof isFreeformMode === 'function' && isFreeformMode();
  const isSelected = selSet.has(n.id);
  const st = effectiveStyle(n);
  const cls = [
    'node',
    'is-standalone-table',
    n.table?.style ? `is-table-${n.table.style}` : 'is-table-basic',
    isSelected ? 'selected' : ''
  ].filter(Boolean).join(' ');
  const styleParts = [
    `width:${pos.width}px`,
    `min-height:${pos.height}px`,
    ...(st.customHeight ? [`height:${pos.height}px`] : []),
    `transform:translate3d(${pos.x}px,${pos.y}px,0)`,
    ...(isSelected ? ['z-index:12'] : (freeform && n.parent !== null ? [`z-index:${4 + (pos.depth || 0)}`] : []))
  ];
  const tableHTML = renderInteractiveTableHTML(n, n.table, 'table');
  const resizeHandleHTML = '<div class="resize-handle" data-resize="se" title="Drag corner to resize (double-click to reset)"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9.5 4.5v2.2a2.8 2.8 0 0 1-2.8 2.8H4.5"/></svg></div>';
  return `<div class="${cls}" data-id="${escapeHTML(n.id)}" data-standalone-table="1" style="${styleParts.join(';')}"><div class="node-body">${tableHTML}</div>${resizeHandleHTML}</div>`;
}

function cardMarkup(n, pos, selSet) {
    if (typeof isCanvasContainer === 'function' && isCanvasContainer(n)) {
      return canvasContainerMarkup(n, pos, selSet);
    }
    if (typeof isCanvasMedia === 'function' && isCanvasMedia(n)) {
      return canvasMediaMarkup(n, pos, selSet);
    }
    if (typeof isStandaloneTable === 'function' && isStandaloneTable(n)) {
      return standaloneTableMarkup(n, pos, selSet);
    }
    const freeform = typeof isFreeformMode === 'function' && isFreeformMode();
    const isRoot = !freeform && n.parent === null && !n._studioCard;
    const st = effectiveStyle(n);
    const kids = children(n.id);
    const isSvg = usesSvgCard(st, n);
    const isTransparentFill = st.fill === 'transparent';
    const isGlassFill = st.fill === 'glass';
    const canvasDark = typeof isDarkCanvasTheme === 'function' ? isDarkCanvasTheme() : false;
    const isDark = isTransparentFill ? canvasDark : (isGlassFill ? canvasDark : isDarkHex(st.fill));
    const resolvedTextColor = (() => {
      if (!st.textColor) return '';
      if (!isTransparentFill && !isGlassFill && st.fill && (isDarkHex(st.textColor) === isDark || contrastRatioHex(st.textColor, st.fill) < 2.6)) {
        return isDark ? '#ffffff' : '#18181b';
      }
      return st.textColor;
    })();
    const isSelected = selSet.has(n.id);
    const isEditingAny = editingNodeId === n.id || editingNoteId === n.id;
    const isHeaderless = typeof isHeaderlessCard === 'function' && isHeaderlessCard(n, editingNodeId === n.id && !editingSubtitle);
    const widgets = renderCardWidgets(n, st, isDark, isHeaderless);

    const isPageBlk = typeof isPageTextBlock === 'function' && isPageTextBlock(n);
    const isHyperlinkCard = !isPageBlk && Boolean(n.linkUrl && /^https?:\/\//i.test(n.linkUrl));
    const isPageBlkTitle = isPageBlk && n.pageBlockRole === 'title';
    const pageLineType = (isPageBlk && !isPageBlkTitle && (n.lineType === 'check' || n.lineType === 'bullet' || n.lineType === 'number')) ? n.lineType : '';
    const pageDone = pageLineType === 'check' && Boolean(n.done);
    const isPageBlkEmpty = isPageBlk && !(n.title && n.title.trim()) && !(n.titleHtml && n.titleHtml.replace(/[\u200B\uFEFF]/g, '').trim());
    const hasWeekPlannerBlk = Array.isArray(n.blocks) && n.blocks.some(b => b && b.kind === 'widget' && b.widgetType === 'week-planner');
    const hasTimeClocksBlk = Array.isArray(n.blocks) && n.blocks.some(b => b && b.kind === 'widget' && b.widgetType === 'time-clocks');
    const hasStoryCardBlk = Array.isArray(n.blocks) && n.blocks.some(b => b && b.kind === 'widget' && b.widgetType === 'story-card');
    const hasPastelCatStrip = st.checkStyle === 'pastel-ruled' && Boolean(n.subtitle) && st.headerStyle !== 'band-tint';
    const pageListRowCls = (pageLineType && st.listRowStyle && st.listRowStyle !== 'plain') ? `is-list-row-${st.listRowStyle}` : '';
    const isLockedExcerpt = typeof isImmutableTextExcerpt === 'function' && isImmutableTextExcerpt(n);
    const inTableCell = Boolean(n._inTableCell);
    const nodeHlink = resolveActiveHyperlink(n.hyperlinkId);
    const cls = [
      inTableCell ? 'tbl-embedded-card' : 'node',
      isRoot ? 'root-node' : `branch-${pos.branch}`,
      `depth-${pos.depth}`,
      `shape-${st.shape}`,
      isSvg ? 'is-svg-shape' : '',
      `shadow-${st.shadow}`,
      `align-${st.align || 'left'}`,
      st.cardPadding === 'compact' ? 'pad-compact' : (st.cardPadding === 'airy' ? 'pad-airy' : ''),
      isDark ? 'is-dark-fill' : '',
      resolvedTextColor ? 'has-custom-text-color' : '',
      isPageBlk ? 'is-page-block' : '',
      isHyperlinkCard ? 'is-hyperlink-card' : '',
      nodeHlink ? 'has-hyperlink' : '',
      isPageBlkTitle ? 'is-page-block-title' : '',
      pageLineType ? `is-page-list-item is-page-list-${pageLineType}` : '',
      pageListRowCls,
      isPageBlkEmpty ? 'is-empty-line' : '',
      isLockedExcerpt ? 'is-source-excerpt' : '',
      isHeaderless ? 'is-headerless-card' : '',
      hasWeekPlannerBlk ? 'has-week-planner' : '',
      hasTimeClocksBlk ? 'has-time-clocks' : '',
      hasStoryCardBlk ? 'has-story-card' : '',
      hasPastelCatStrip ? 'has-pastel-cat-strip' : '',
      !inTableCell && isSelected ? 'selected' : '',
      !inTableCell && isEditingAny ? 'is-editing-any' : '',
      ...widgets.extraClasses
    ].filter(Boolean).join(' ');

    const shapeVars = computeHeaderShapeVars(st.shape, pos.width, pos.height, isSvg, isRoot);
    const frameBw = st.borderStyle === 'none' ? 0 : (st.borderWidth || 1.5);
    const frameCol = st.borderColor || (isRoot ? '#0f1115' : '#bdbdbd');
    const duotoneInk = st.borderColor || (isDark ? '#f1f5f9' : '#2b2f36');
    const lsMap = { tight: '-0.025em', normal: '', wide: '0.06em' };
    const lhMap = { compact: '1.22', normal: '', relaxed: '1.62' };
    const pageLhMap = { compact: '1.18', normal: '', relaxed: '1.54' };
    const styleParts = [
      inTableCell ? 'width:100%' : `width:${pos.width}px`,
      `min-height:${pos.height}px`,
      ...(inTableCell ? [] : [`transform:translate3d(${pos.x}px,${pos.y}px,0)`]),
      ...(!inTableCell && freeform && n.parent !== null ? [`z-index:${4 + (pos.depth || 0)}`] : []),
      `font-family:${fontVar(st.font)}`,
      `--shadow-color:${st.shadowColor || '#0f1115'}`,
      `--card-fill:${isTransparentFill ? (canvasDark ? '#14171f' : '#ffffff') : (isGlassFill ? (canvasDark ? '#181c26' : '#ffffff') : (st.fill || '#ffffff'))}`,
      `--widget-color:${widgets.widgetCol}`,
      `--widget-fg:${widgets.widgetFg}`,
      `--overhang-fg:${widgets.overhangFg}`,
      `--duotone-ink:${duotoneInk}`,
      `--widget-highlight:${widgets.widgetHighlight}`,
      `--frame-bw:${frameBw}px`,
      `--frame-bs:${st.borderStyle === 'none' ? 'none' : st.borderStyle}`,
      `--frame-color:${frameCol}`,
      ...Object.entries(shapeVars).map(([k, val]) => `${k}:${val}`)
    ];
    if (isPageBlk && pageLhMap[st.lineHeight]) {
      styleParts.push(`--page-lh:${pageLhMap[st.lineHeight]}`);
    }
    if (pageLineType === 'check') {
      const lineFs = extractNoteLineFontSize(n.titleHtml || '', st.size || 15);
      const metrics = computeCheckboxSizeMetrics(lineFs, st.checkStyle);
      const topAdj = Math.max(0, Number((((lineFs * 1.32) - metrics.sizePx) / 2).toFixed(1)));
      styleParts.push(`--cb-size:${metrics.sizePx}px`, `--cb-top:${topAdj}px`, `--cb-gap:${metrics.gapPx}px`);
    } else if (pageLineType) {
      styleParts.push('--cb-gap:7px');
    }
    if (resolvedTextColor) {
      styleParts.push(`color:${resolvedTextColor}`);
      styleParts.push(`--card-text-color:${resolvedTextColor}`);
    }
    if (lsMap[st.letterSpacing]) styleParts.push(`letter-spacing:${lsMap[st.letterSpacing]}`);
    if (lhMap[st.lineHeight]) styleParts.push(`line-height:${lhMap[st.lineHeight]}`);
    if (st.textTransform && st.textTransform !== 'none') styleParts.push(`text-transform:${st.textTransform}`);
    const cssCardFill = isTransparentFill ? 'transparent' : (isGlassFill ? (canvasDark ? 'rgba(24,28,38,0.62)' : 'rgba(255,255,255,0.72)') : st.fill);
    if (!isSvg) {
      styleParts.push(`background:${cssCardFill}`);
      if (isGlassFill) styleParts.push('backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)');
      styleParts.push(`border-style:${st.borderStyle}`);
      styleParts.push(`border-width:${frameBw}px`);
      if (st.borderColor) styleParts.push(`border-color:${st.borderColor}`);
    }

    const titleWeight = st.fontWeight || (st.bold ? 600 : 400);
    const titleDecoParts = [];
    if (st.underline) titleDecoParts.push('underline');
    if (st.strike) titleDecoParts.push('line-through');
    const titleDeco = titleDecoParts.length ? `text-decoration:${titleDecoParts.join(' ')};` : '';
    const titleFont = `font-family:${fontVar(st.font)};font-size:${st.size}px;font-weight:${titleWeight};font-style:${st.italic ? 'italic' : 'normal'};${titleDeco}${resolvedTextColor ? `color:${resolvedTextColor};` : ''}`;
    const isEditingTitle = editingNodeId === n.id && !editingSubtitle;
    const isEditingSub = editingNodeId === n.id && editingSubtitle;

    const titleInner = (n.titleHtml && sanitizeInlineHTML(n.titleHtml)) || escapeHTML(n.title);
    const pageBlkPhAttr = isPageBlk
      ? ` data-placeholder="${escapeHTML(n.placeholder || (isPageBlkTitle ? 'Untitled' : 'Type something…'))}"`
      : '';
    const titleHTML = `<div class="node-title${isEditingTitle ? ' is-editing' : ''}" style="${titleFont}"${pageBlkPhAttr}${isEditingTitle ? ` contenteditable="true" spellcheck="false" data-edit-title="${escapeHTML(n.id)}"` : ''}>${titleInner}</div>`;

    let pageListPrefixHTML = '';
    if (pageLineType === 'check') {
      const effAnim = (typeof VALID_CHECK_ANIMS !== 'undefined' && VALID_CHECK_ANIMS.includes(st.checkAnim)) ? st.checkAnim : 'none';
      const effStiff = typeof clampCheckStiffness === 'function' ? clampCheckStiffness(st.checkStiffness, 320) : 320;
      const effDamp = typeof clampCheckDamping === 'function' ? clampCheckDamping(st.checkDamping, 26) : 26;
      const surfaceColor = canvasDark ? '#14171f' : '#ffffff';
      const svg = renderCheckboxSVG(st.checkStyle, st.checkEffect, pageDone, st.checkColor, effAnim, { surfaceColor });
      const animAttrs = effAnim !== 'none'
        ? ` data-check-anim="${escapeHTML(effAnim)}" data-check-stiffness="${effStiff}" data-check-damping="${effDamp}"`
        : ' data-check-anim="none"';
      pageListPrefixHTML = `<button type="button" class="note-checkbox" contenteditable="false" tabindex="-1" data-page-check="${escapeHTML(n.id)}"${animAttrs} aria-pressed="${pageDone ? 'true' : 'false'}" aria-label="Toggle item">${svg}</button>`;
    } else if (pageLineType === 'bullet') {
      pageListPrefixHTML = renderBulletMarkerHTML(st.bulletStyle, st.bulletColor);
    } else if (pageLineType === 'number') {
      let numOrd = 1;
      if (n.parent) {
        const sibs = children(n.parent);
        const myIdx = sibs.findIndex(s => s.id === n.id);
        for (let si = myIdx - 1; si >= 0; si--) {
          const prev = sibs[si];
          if (typeof isPageTextBlock === 'function' && isPageTextBlock(prev) && prev.pageBlockRole !== 'title' && prev.lineType === 'number') {
            numOrd++;
          } else {
            break;
          }
        }
      }
      pageListPrefixHTML = renderNumberMarkerHTML(numOrd, st.numberStyle, st.numberColor, st.numberBadge);
    }

    const bannerGrip = widgets.isBannerHeader
      ? `<span class="banner-drag-grip" data-drag-attachment="header" data-attach-node="${escapeHTML(n.id)}" title="Drag to snap banner">⋮</span>`
      : '';
    const headCls = widgets.isBannerHeader ? `node-head is-banner-head pos-${widgets.bannerPos}` : 'node-head';
    const headBlockHTML = isHeaderless
      ? ''
      : `<div class="card-inner-block${isEditingTitle ? ' is-editing-block' : ''}" data-inner-block="head" data-block-draggable="1"><div class="${headCls}">${pageListPrefixHTML}${widgets.inlinePrefixHTML}${titleHTML}${bannerGrip}</div>${widgets.headOrnamentHTML || ''}</div>`;

    let subtitleBlockHTML = '';
    if (n.subtitle || isEditingSub || isHyperlinkCard) {
      const subDisplay = (n.subtitleHtml && sanitizeInlineHTML(n.subtitleHtml)) || escapeHTML(n.subtitle || '');
      const emptyDescCls = (isHyperlinkCard && !n.subtitle && !isEditingSub) ? ' is-empty-desc' : '';
      const descPhAttr = isHyperlinkCard ? ' data-placeholder="Add a description…"' : '';
      subtitleBlockHTML = `<div class="card-inner-block${isEditingSub ? ' is-editing-block' : ''}" data-inner-block="subtitle" data-block-draggable="1"><div class="node-subtitle${isEditingSub ? ' is-editing' : ''}${emptyDescCls}" data-subtitle-for="${escapeHTML(n.id)}"${descPhAttr}${isEditingSub ? ` contenteditable="true" spellcheck="false" data-edit-sub="${escapeHTML(n.id)}"` : ''}>${subDisplay}</div></div>`;
    }

    const noteContentHTML = renderNodeContentHTML(n, st);
    const noteBlockHTML = noteContentHTML
      ? `<div class="card-inner-block${editingNoteId === n.id ? ' is-editing-block' : ''}" data-inner-block="note" data-block-draggable="1">${noteContentHTML}</div>`
      : '';

    const widgetBlockHTML = widgets.footerHTML
      ? `<div class="card-inner-block" data-inner-block="widget" data-block-draggable="1">${widgets.footerHTML}</div>`
      : '';

    const tableRawHTML = renderMiniTableHTML(n);
    const tableBlockHTML = tableRawHTML
      ? `<div class="card-inner-block" data-inner-block="table" data-block-draggable="1">${tableRawHTML}</div>`
      : '';

    const blockMap = {
      head: headBlockHTML,
      subtitle: subtitleBlockHTML,
      note: noteBlockHTML,
      widget: widgetBlockHTML,
      table: tableBlockHTML
    };

    function indented(markup,key) {
      const depth=blockIndent(n,key);
      return !depth || !markup ? markup : markup.replace('<div ',`<div style="padding-inline-start:${indentStyle(depth)}" `);
    }
    for (const key of ['subtitle','note']) blockMap[key]=indented(blockMap[key],key);

    // Build custom non-container blocks first, then containers so container children resolve cleanly
    const customBlocks = Array.isArray(n.blocks) ? n.blocks : [];
    const structSelIds = (selectedStructTarget && selectedStructTarget.nodeId === n.id)
      ? new Set(selectedStructTarget.blockIds || [])
      : null;
    const nestedChildSet = new Set();
    customBlocks.forEach(blk => {
      if (blk.kind !== 'container') {
        const inner = renderCustomBlockHTML(n, blk, blockMap);
        const selCls = structSelIds && structSelIds.has(blk.id) ? ' is-struct-selected' : '';
        const blkHlink = resolveActiveHyperlink(blk.hyperlinkId);
        const blkHlinkCls = blkHlink ? ' has-hyperlink' : '';
        const blkHlinkAttr = blkHlink ? ` data-hlink-id="${escapeHTML(blkHlink.id)}"` : '';
        const blkHlinkBadge = blkHlink ? renderHyperlinkBadgeHTML(blkHlink.id, { nodeId: n.id, blockId: blk.id, extraCls: ' is-block-badge' }) : '';
        if (inner) blockMap[blk.id] = `<div class="card-inner-block${selCls}${blkHlinkCls}"${(blk.lineType==='bullet'||blk.lineType==='check'||blk.lineType==='number')?' role="listitem"':''} data-inner-block="${escapeHTML(blk.id)}" data-block-draggable="1"${blkHlinkAttr}>${blkHlinkBadge}${inner}</div>`;
      }
    });
    for (const b of customBlocks) if (b.kind!=='container') blockMap[b.id]=indented(blockMap[b.id],b.id);
    const containers = new Map(customBlocks.filter(b => b.kind === 'container').map(b => [b.id,b]));
    const rowsById = new Map((Array.isArray(n.rows) ? n.rows : []).map(r => [r.id, r]));
    const rowOwnedSet = new Set();
    const rowMap = {};
    const building = new Set();
    function buildRow(rid) {
      if (rowMap[rid] !== undefined) return rowMap[rid];
      const r = rowsById.get(rid);
      if (!r) return '';
      r.cols.forEach(col => col.keys.forEach(k => {
        if (!building.has(k) && containers.has(k)) buildContainer(containers.get(k));
      }));
      const activeCols = r.cols.filter(c => c.keys.some(k => Boolean(blockMap[k])));
      if (activeCols.length < 2) { rowMap[rid] = ''; return ''; }
      const colHTMLParts = [];
      activeCols.forEach((col, cIdx) => {
        col.keys.forEach(k => rowOwnedSet.add(k));
        const colInner = col.keys.map(k => blockMap[k] || '').join('');
        colHTMLParts.push(`<div class="card-row-col" data-row-col="${cIdx}" style="flex:${Number(col.weight || 1).toFixed(3)} 1 0%;">${colInner}</div>`);
        if (cIdx < activeCols.length - 1) {
          colHTMLParts.push(`<div class="card-row-divider" data-row-divider="${escapeHTML(r.id)}" data-row-node="${escapeHTML(n.id)}" data-col-idx="${cIdx}" title="Drag to resize columns"></div>`);
        }
      });
      rowMap[rid] = `<div class="card-row-group" data-card-row="${escapeHTML(r.id)}" data-row-node="${escapeHTML(n.id)}">${colHTMLParts.join('')}</div>`;
      return rowMap[rid];
    }
    function buildContainer(blk) {
      if (blk && !building.has(blk.id) && !blockMap[blk.id]) {
        building.add(blk.id);
        (blk.children || []).forEach(ck => {
          if (building.has(ck)) return;
          nestedChildSet.add(ck);
          if (rowsById.has(ck)) {
            const r = rowsById.get(ck);
            r.cols.forEach(col => col.keys.forEach(k => {
              nestedChildSet.add(k);
              if (!building.has(k) && containers.has(k)) buildContainer(containers.get(k));
            }));
            buildRow(ck);
          } else {
            buildContainer(containers.get(ck));
          }
        });
        building.delete(blk.id);
        const inner = renderCustomBlockHTML(n, blk, blockMap, rowMap);
        const selCls = structSelIds && structSelIds.has(blk.id) ? ' is-struct-selected' : '';
        const blkHlink = resolveActiveHyperlink(blk.hyperlinkId);
        const blkHlinkCls = blkHlink ? ' has-hyperlink' : '';
        const blkHlinkAttr = blkHlink ? ` data-hlink-id="${escapeHTML(blkHlink.id)}"` : '';
        const blkHlinkBadge = blkHlink ? renderHyperlinkBadgeHTML(blkHlink.id, { nodeId: n.id, blockId: blk.id, extraCls: ' is-block-badge' }) : '';
        if (inner) blockMap[blk.id] = `<div class="card-inner-block${selCls}${blkHlinkCls}" data-inner-block="${escapeHTML(blk.id)}" data-block-draggable="1"${blkHlinkAttr}>${blkHlinkBadge}${inner}</div>`;
      }
    }
    containers.forEach(buildContainer);
    rowsById.forEach((_, rid) => buildRow(rid));

    let order = effectiveBlockOrder(n);
    // A new note follows the preview. Commit its position only once it has content.
    if (editingNoteId === n.id && !n.content) order = noteAtEnd(n);
    if (widgets.isBannerHeader && widgets.bannerPos === 'bottom') {
      order = order.filter(k => k !== 'head');
      order.push('head');
    } else if (widgets.isBannerHeader && widgets.bannerPos === 'top' && order[0] !== 'head') {
      order = ['head', ...order.filter(k => k !== 'head')];
    }

    const orderedBlocksHTML = order.map(k => {
      if (nestedChildSet.has(k) || rowOwnedSet.has(k)) return '';
      if (rowMap[k]) return rowMap[k];
      return blockMap[k] || '';
    }).join('');

    const underPreviewHTML = (!isPageBlk && !n.table && !n.content && !n.blocks?.some(b=>b.paragraph && !ancestorTextBoxOf(n,b.id)) && editingNoteId !== n.id)
      ? `<div class="under-header-preview" data-quick-note="${escapeHTML(n.id)}"><div class="under-header-inner"><span class="under-preview-text"><span class="under-caret"></span><span class="under-placeholder">Write below…</span></span></div></div>`
      : '';

    let foldHTML = '';
    if (!freeform && kids.length) {
      const foldPosStyle = foldPosStyleFor(pos);
      const collapsedCls = n.collapsed ? ' is-collapsed' : '';
      const label = n.collapsed ? `${kids.length}` : '−';
      const title = n.collapsed
        ? `Expand ${kids.length} hidden ${kids.length === 1 ? 'child' : 'children'}`
        : `Collapse ${kids.length} ${kids.length === 1 ? 'child' : 'children'}`;
      foldHTML = `<button type="button" class="fold-btn${collapsedCls}" data-fold="${escapeHTML(n.id)}" style="${foldPosStyle}" title="${title}">${label}</button>`;
    }

    let quickAddHTML = '';
    if (!freeform) {
      const plusSVG = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 2.5v7M2.5 6h7"/></svg>';
      const isOrgLayout = settings.layout === 'org';
      const childPosCls = isOrgLayout ? 'pos-bottom' : (pos.side < 0 ? 'pos-left' : 'pos-right');
      const foldOffsetCls = kids.length ? ' has-fold' : '';
      quickAddHTML = `<button type="button" class="node-quick-add ${childPosCls}${foldOffsetCls}" data-quick-add-child="${escapeHTML(n.id)}" aria-label="Add child" title="Add child (Enter twice)">${plusSVG}</button>`;
      if (!isRoot) {
        const sibPosCls = isOrgLayout ? 'pos-right' : 'pos-bottom';
        quickAddHTML += `<button type="button" class="node-quick-add ${sibPosCls}" data-quick-add-sibling="${escapeHTML(n.id)}" aria-label="Add sibling" title="Add sibling (Tab)">${plusSVG}</button>`;
      }
    }

    const svgHTML = isSvg ? cardShapeSVG(st.shape, pos.width, pos.height, st, isRoot, n.attachments) : '';
    const customBorderAttr = st.borderColor ? ' data-custom-border="1"' : '';
    const noBorderAttr = st.borderStyle === 'none' ? ' data-no-border="1"' : '';
    const pageBlkAttr = isPageBlk
      ? ` data-page-block="1"${pageLineType ? ` data-page-line-type="${pageLineType}"` : ''}${pageLineType === 'check' ? ` data-done="${pageDone ? 1 : 0}"` : ''}`
      : '';

    const sourceCiteHTML = renderNodeSourceCitationHTML(n);
    const linkFooterHTML = isHyperlinkCard ? renderNodeHyperlinkFooterHTML(n) : '';
    const nodeHlinkAttr = nodeHlink ? ` data-hlink-id="${escapeHTML(nodeHlink.id)}"` : '';
    const nodeHlinkBadge = nodeHlink ? renderHyperlinkBadgeHTML(nodeHlink.id, { nodeId: n.id }) : '';

    if (inTableCell) {
      return `
        <div class="${cls}" data-tbl-embedded-card="${escapeHTML(n.id)}"${pageBlkAttr}${customBorderAttr}${noBorderAttr}${nodeHlinkAttr} style="${styleParts.join(';')};">
          ${nodeHlinkBadge}
          ${svgHTML}
          ${widgets.outerHTML}
          <div class="node-body">
            ${orderedBlocksHTML}
            ${linkFooterHTML}
            ${sourceCiteHTML}
          </div>
        </div>
      `;
    }

    return `
      <div class="${cls}" data-id="${escapeHTML(n.id)}"${pageBlkAttr}${customBorderAttr}${noBorderAttr}${nodeHlinkAttr} style="${styleParts.join(';')};">
        ${nodeHlinkBadge}
        ${svgHTML}
        ${widgets.outerHTML}
        <div class="node-body">
          ${orderedBlocksHTML}
          ${linkFooterHTML}
          ${sourceCiteHTML}
          ${underPreviewHTML}
        </div>
        ${foldHTML}
        ${quickAddHTML}
        <div class="resize-handle" data-resize="se" title="Drag corner to resize (double-click to reset)"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9.5 4.5v2.2a2.8 2.8 0 0 1-2.8 2.8H4.5"/></svg></div>
      </div>
    `;
}

function animateBranchTransition(spec) {
  if (!spec || !spec.fromPositions || typeof requestAnimationFrame !== 'function') return;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  const nodesEl = $('#nodes');
  const edgesEl = $('#edges');
  if (!nodesEl || !edgesEl) return;

  const targetSnapshot = structuredClone(positions);
  const fromPos = spec.fromPositions;
  const enteredSet = new Set(Array.isArray(spec.enteredIds) ? spec.enteredIds : []);
  const skipSet = new Set(Array.isArray(spec.skipIds) ? spec.skipIds : []);
  const kind = spec.kind || 'reflow';
  const duration = spec.duration || (enteredSet.size ? 350 : 280);
  const layoutMode = settings.layout;

  const elMap = {};
  nodesEl.querySelectorAll('.node[data-id]').forEach(el => {
    if (el.dataset && el.dataset.id && !skipSet.has(el.dataset.id)) elMap[el.dataset.id] = el;
  });

  // Check if anything actually moves, resizes, or enters
  let hasMotion = enteredSet.size > 0;
  if (!hasMotion) {
    for (const [id, to] of Object.entries(targetSnapshot)) {
      if (skipSet.has(id)) continue;
      const fr = fromPos[id];
      if (fr && (Math.abs(fr.x - to.x) > 0.5 || Math.abs(fr.y - to.y) > 0.5 || Math.abs(fr.width - to.width) > 0.5 || Math.abs(fr.height - to.height) > 0.5)) {
        hasMotion = true;
        break;
      }
    }
  }
  if (!hasMotion) return;

  // Compute spawn start geometry, transform-origin, and optional depth stagger for each entering node
  const enterMeta = {};
  const nodeDepth = id => {
    const pos = targetSnapshot[id];
    if (pos && typeof pos.depth === 'number') return pos.depth;
    let d = 0, cur = node(id);
    while (cur && cur.parent) { d++; cur = node(cur.parent); }
    return d;
  };
  const originNode = spec.originId ? node(spec.originId) : null;
  const originDepth = originNode ? nodeDepth(originNode.id) : 0;

  for (const id of enteredSet) {
    const to = targetSnapshot[id];
    const n = node(id);
    if (!to || !n) continue;

    // Locate the closest existing anchor card in fromPos
    let anchor = null;
    if (kind === 'sibling' && spec.originId && fromPos[spec.originId]) {
      anchor = fromPos[spec.originId];
    } else {
      let cur = n.parent;
      while (cur && !fromPos[cur]) {
        const pn = node(cur);
        cur = pn ? pn.parent : null;
      }
      anchor = (cur && fromPos[cur]) || (spec.originId && fromPos[spec.originId]) || (n.parent && targetSnapshot[n.parent]) || to;
    }

    let startX = to.x;
    let startY = to.y;
    let transformOrigin = '50% 50%';
    let startScale = kind === 'sibling' ? 0.85 : 0.80;

    if (layoutMode === 'org') {
      transformOrigin = '50% 0%';
      if (kind === 'sibling') {
        startX = anchor.x + (to.x - anchor.x) * 0.34;
        startY = to.y - 22;
      } else {
        startX = anchor.x + (anchor.width - to.width) / 2;
        startY = anchor.y + anchor.height - Math.min(22, to.height * 0.32);
      }
    } else if (layoutMode === 'outline') {
      transformOrigin = '0% 25%';
      if (kind === 'sibling') {
        startX = to.x - 16;
        startY = anchor.y + (to.y - anchor.y) * 0.34;
      } else {
        startX = anchor.x + 12;
        startY = anchor.y + anchor.height - Math.min(18, to.height * 0.28);
      }
    } else {
      const goingLeft = to.side < 0;
      transformOrigin = goingLeft ? '100% 50%' : '0% 50%';
      if (kind === 'sibling') {
        startX = to.x + (goingLeft ? 24 : -24);
        startY = anchor.y + (to.y - anchor.y) * 0.34;
      } else {
        startX = goingLeft
          ? anchor.x - to.width + Math.min(26, to.width * 0.25)
          : anchor.x + anchor.width - Math.min(26, to.width * 0.25);
        startY = anchor.y + (anchor.height - to.height) / 2;
      }
    }

    let delayMs = 0;
    if (kind === 'unfold') {
      const relDepth = Math.max(0, nodeDepth(id) - originDepth - 1);
      delayMs = Math.min(115, relDepth * 32);
      startScale = 0.82;
    }

    enterMeta[id] = { startX, startY, transformOrigin, startScale, delayMs };
  }

  // Subtle tactile pulse on the parent/sister card that spawned the new branch
  if (spec.pulseId && elMap[spec.pulseId]) {
    const pulseEl = elMap[spec.pulseId];
    pulseEl.classList.remove('is-branch-origin-pulse');
    void pulseEl.offsetWidth;
    pulseEl.classList.add('is-branch-origin-pulse');
    const clearPulse = () => pulseEl.classList.remove('is-branch-origin-pulse');
    pulseEl.addEventListener('animationend', clearPulse, { once: true });
    setTimeout(clearPulse, 440);
  }

  // Disable CSS transform transitions during RAF interpolation
  for (const [id, el] of Object.entries(elMap)) {
    el.classList.add('is-branch-raf');
    if (enterMeta[id]) {
      el.classList.add('is-branch-entering');
      el.style.transformOrigin = enterMeta[id].transformOrigin;
    }
  }

  branchAnimState = { elMap, targetSnapshot };
  const maxDelay = Object.values(enterMeta).reduce((m, v) => Math.max(m, v.delayMs), 0);
  const totalDuration = duration + maxDelay;
  const startTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();

  const easeOutQuart = t => 1 - Math.pow(1 - t, 3.6);
  const easeOutBackSoft = t => {
    const c1 = 0.72;
    const c3 = c1 + 1;
    const u = t - 1;
    return 1 + c3 * u * u * u + c1 * u * u;
  };

  function applyFrame(elapsed) {
    const baseT = Math.min(1, Math.max(0, elapsed / duration));
    const neighborEase = easeOutQuart(baseT);
    const framePos = {};
    const enteringEdges = new Map();

    for (const [id, to] of Object.entries(targetSnapshot)) {
      if (skipSet.has(id)) {
        framePos[id] = { ...to };
        continue;
      }
      const el = elMap[id];
      const em = enterMeta[id];
      if (em) {
        const localT = Math.min(1, Math.max(0, (elapsed - em.delayMs) / duration));
        const posEase = easeOutBackSoft(localT);
        const ix = em.startX + (to.x - em.startX) * posEase;
        const iy = em.startY + (to.y - em.startY) * posEase;
        const sc = em.startScale + (1 - em.startScale) * posEase;
        const op = localT <= 0 ? 0 : Math.min(1, 1 - Math.pow(1 - Math.min(1, localT / 0.40), 2.2));
        framePos[id] = { ...to, x: ix, y: iy };
        enteringEdges.set(id, localT);
        if (el) {
          el.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
          el.style.opacity = op.toFixed(3);
        }
      } else {
        const fr = fromPos[id] || to;
        const ix = fr.x + (to.x - fr.x) * neighborEase;
        const iy = fr.y + (to.y - fr.y) * neighborEase;
        const iw = fr.width + (to.width - fr.width) * neighborEase;
        const ih = fr.height + (to.height - fr.height) * neighborEase;
        framePos[id] = { ...to, x: ix, y: iy, width: iw, height: ih };
        if (el) {
          el.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0)`;
          if (Math.abs(fr.width - to.width) > 0.5) {
            el.style.width = `${iw.toFixed(1)}px`;
          }
          if (el.classList.contains('is-canvas-container') || el.classList.contains('is-canvas-media')) {
            el.style.height = `${ih.toFixed(1)}px`;
            el.style.minHeight = `${ih.toFixed(1)}px`;
          }
        }
      }
    }

    renderedPositions = framePos;
    edgesEl.innerHTML = edgesMarkup(framePos, null, { enteringEdges });
    positionFloatBar();
  }

  // Paint frame 0 immediately so newly added cards never flash at their destination first
  applyFrame(0);

  function step(now) {
    const elapsed = (now || Date.now()) - startTime;
    if (elapsed < totalDuration) {
      applyFrame(elapsed);
      branchAnimFrame = requestAnimationFrame(step);
    } else {
      branchAnimFrame = 0;
      branchAnimState = null;
      for (const [id, el] of Object.entries(elMap)) {
        if (!el || !el.isConnected) continue;
        el.classList.remove('is-branch-raf', 'is-branch-entering');
        el.style.opacity = '';
        el.style.transformOrigin = '';
        const to = targetSnapshot[id];
        if (to) {
          el.style.transform = `translate3d(${to.x}px, ${to.y}px, 0)`;
          el.style.width = `${to.width}px`;
          if (el.classList.contains('is-canvas-container') || el.classList.contains('is-canvas-media')) {
            el.style.height = `${to.height}px`;
            el.style.minHeight = `${to.height}px`;
          }
        }
      }
      renderedPositions = structuredClone(targetSnapshot);
      edgesEl.innerHTML = edgesMarkup(targetSnapshot);
      positionFloatBar();
    }
  }

  branchAnimFrame = requestAnimationFrame(step);
}

function render(opts = {}) {
  if (innerBlockDrag) clearProjection(innerBlockDrag);
  else clearPickupDepth();
  if (libDragState) clearProjection(libDragState);
  cancelDragAnim();
  cancelBranchAnim(false);
  previewHoverHeights = {};
  if (typeof hoverUnderOpenCard !== 'undefined') hoverUnderOpenCard = null;
  syncViewportCanvasTheme();
  ensureMapFontsLoaded();
  const nodesEl = $('#nodes');
  const edgesEl = $('#edges');
  if (!nodesEl || !edgesEl) return;

  layout();
  renderedPositions = structuredClone(positions);
  edgesEl.innerHTML = edgesMarkup();

  const selSet = new Set(activeSelectedIds());
  let html = '';
  const renderList = (typeof isFreeformMode === 'function' && isFreeformMode())
    ? [...nodes].sort((a, b) => {
        const ac = typeof isCanvasContainer === 'function' && isCanvasContainer(a) ? 0 : 1;
        const bc = typeof isCanvasContainer === 'function' && isCanvasContainer(b) ? 0 : 1;
        if (ac !== bc) return ac - bc;
        return ((positions[a.id]?.depth || 0) - (positions[b.id]?.depth || 0));
      })
    : nodes;
  for (const n of renderList) {
    const pos = positions[n.id];
    if (!pos) continue;
    html += cardMarkup(n, pos, selSet);
  }

  const liveVideos = new Map();
  nodesEl.querySelectorAll('.node.is-canvas-media.cm-kind-video.is-populated[data-cm-video-key]').forEach(el => {
    const id = el.dataset.id;
    const n = id ? node(id) : null;
    if (!n || !isCanvasMedia(n)) return;
    const nextKey = canvasMediaVideoKey(n.media);
    const isEdCap = typeof editingMediaCaptionId !== 'undefined' && editingMediaCaptionId === id;
    if (nextKey && el.dataset.cmVideoKey === nextKey && !isEdCap && !el.querySelector('[data-cm-caption-edit]')) {
      liveVideos.set(id, { el, node: n });
    }
  });

  if (typeof window !== 'undefined') window._suppressNodeFocusout = true;
  try {
    nodesEl.classList.add('measuring-cards');
    nodesEl.innerHTML = html;
    if (liveVideos.size) {
      liveVideos.forEach(({ el, node: n }, id) => {
        const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id;
        const fresh = nodesEl.querySelector(`.node[data-id="${safeId}"]`);
        if (!fresh) return;
        const preserveTrimming = el.classList.contains('ls-video-trimming');
        const preservePending = el.classList.contains('ls-video-trim-pending');
        const preserveNative = el.classList.contains('ls-video-native');
        el.className = fresh.className;
        if (preserveTrimming) el.classList.add('ls-video-trimming');
        if (preservePending) el.classList.add('ls-video-trim-pending');
        if (preserveNative) el.classList.add('ls-video-native');
        el.setAttribute('style', fresh.getAttribute('style') || '');
        const oldCap = el.querySelector(':scope > .cm-caption');
        const newCap = fresh.querySelector(':scope > .cm-caption');
        if (oldCap && newCap) {
          oldCap.textContent = newCap.textContent;
        } else if (!oldCap && newCap) {
          const trimBar = el.querySelector(':scope > .ls-video-trimbar');
          if (trimBar) el.insertBefore(newCap, trimBar);
          else el.appendChild(newCap);
        } else if (oldCap && !newCap) {
          oldCap.remove();
        }
        fresh.replaceWith(el);
      });
    }
    if (typeof syncVideoEditors === 'function') syncVideoEditors();
    if (typeof syncAudioPlayers === 'function') syncAudioPlayers();
    syncMeasuredDOMLayout();
    void nodesEl.offsetWidth;
    nodesEl.classList.remove('measuring-cards');
    const emptyHint = $('#freeform-empty-hint');
    if (emptyHint) {
      emptyHint.hidden = !(typeof isFreeformMode === 'function' && isFreeformMode() && !(typeof isPageMode === 'function' && isPageMode()) && nodes.length === 0);
    }
    syncToolbar();
    if (typeof isPageMode === 'function' && isPageMode()) {
      syncPageCamera({ preserveScroll: true });
      if (typeof renderPageScrollRail === 'function') renderPageScrollRail();
      if (typeof updatePageScrollDynamics === 'function') updatePageScrollDynamics(true);
    } else {
      updateStageTransform();
    }
    if (typeof syncAllTableOverlays === 'function') syncAllTableOverlays();
    if (typeof syncDataBlockCornerPips === 'function') syncDataBlockCornerPips(nodesEl);
    if (typeof syncSelectedCardAttachmentDOM === 'function' && typeof selectedCardAttachment !== 'undefined' && selectedCardAttachment) {
      syncSelectedCardAttachmentDOM(true);
    }
    if (typeof window !== 'undefined' && typeof window.hydrateIdbImagesInContainer === 'function') {
      window.hydrateIdbImagesInContainer(nodesEl);
    } else if (typeof window !== 'undefined' && typeof window.renderCanvasPdfPreviews === 'function') {
      window.renderCanvasPdfPreviews(nodesEl);
    }

    if (opts && opts.branchTransition) {
      animateBranchTransition(opts.branchTransition);
    }

    if (editingNodeId) {
      const editable = nodesEl.querySelector(editingSubtitle ? `[data-edit-sub="${editingNodeId}"]` : `[data-edit-title="${editingNodeId}"]`);
      if (editable) {
        if (!editingSubtitle && window._pendingPageTypingHtml && window._pendingPageTypingHtml[editingNodeId]) {
          const pendingHtml = window._pendingPageTypingHtml[editingNodeId];
          delete window._pendingPageTypingHtml[editingNodeId];
          if (!editable.textContent.replace(/[\u200B\uFEFF]/g, '').trim()) {
            editable.innerHTML = pendingHtml;
          }
        }
        if (pendingEditPoint) {
          const pt = pendingEditPoint;
          pendingEditPoint = null;
          placeCaretAtPoint(editable, pt.x, pt.y);
        } else {
          const typingSpan = editable.querySelector('span[data-typing-caret="1"]');
          if (typingSpan && typingSpan.textContent === '\u200B' && typeof window !== 'undefined' && window.getSelection && document.createRange) {
            editable.focus();
            const zwsp = (typingSpan.firstChild && typingSpan.firstChild.nodeType === 3)
              ? typingSpan.firstChild
              : typingSpan.appendChild(document.createTextNode('\u200B'));
            const range = document.createRange();
            range.setStart(zwsp, zwsp.nodeValue.length);
            range.collapse(true);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          } else {
            const trimmed = editable.textContent.replace(/[\u200B\uFEFF]/g, '').trim();
            const isNewDefault = !editingSubtitle && (trimmed === 'New idea' || trimmed === 'New card');
            focusEditable(editable, isNewDefault);
          }
        }
      }
    } else if (editingNoteId) {
      const editor = nodesEl.querySelector('[data-note-editor]');
      if (editor) {
        const bodies = Array.from(editor.querySelectorAll('[data-note-line-body]'));
        if (pendingNoteSeedChar && bodies.length) {
          const targetBody = bodies[bodies.length - 1];
          targetBody.textContent = (targetBody.textContent || '') + pendingNoteSeedChar;
          targetBody.classList.remove('is-empty');
          pendingNoteSeedChar = '';
          focusEditable(targetBody, false);
          syncLiveEditingCard(editor.closest('.node'));
        } else if (pendingEditPoint && bodies.length) {
          const pt = pendingEditPoint;
          pendingEditPoint = null;
          let hitBody = bodies[bodies.length - 1];
          for (const b of bodies) {
            const r = b.getBoundingClientRect();
            if (pt.y >= r.top - 4 && pt.y <= r.bottom + 4) { hitBody = b; break; }
          }
          placeCaretAtPoint(hitBody, pt.x, pt.y);
        } else if (bodies.length) {
          focusEditable(bodies[bodies.length - 1], false);
        }
      }
    } else if (typeof editingMediaCaptionId !== 'undefined' && editingMediaCaptionId) {
      const capEl = nodesEl.querySelector(`[data-cm-caption-edit="${editingMediaCaptionId}"]`);
      if (capEl) focusEditable(capEl, false);
    }
  } finally {
    if (typeof window !== 'undefined') window._suppressNodeFocusout = false;
  }
}

function focusEditable(el, selectAll = false) {
  if (!el) return;
  el.focus();
  if (typeof window !== 'undefined' && window.getSelection && document.createRange) {
    const range = document.createRange();
    range.selectNodeContents(el);
    if (!selectAll) range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
}

function caretInHost(host,x,y) {
  try {
    const p=document.caretPositionFromPoint?.(x,y);
    if(p && host.contains(p.offsetNode)) return {node:p.offsetNode,offset:p.offset};
    const r=document.caretRangeFromPoint?.(x,y);
    if(r && host.contains(r.startContainer)) return {node:r.startContainer,offset:r.startOffset};
  } catch (_) {}
  return null;
}
function placeCaretAtPoint(el, clientX, clientY) {
  if (!el) return;
  el.focus();
  const caret=caretInHost(el,clientX,clientY);
  if(caret && window.getSelection()) window.getSelection().collapse(caret.node,caret.offset);
  else focusEditable(el,false);
}

function updateSelectionClasses() {
  const selSet = new Set(activeSelectedIds());
  $$('#nodes .node').forEach(el => {
    el.classList.toggle('selected', selSet.has(el.dataset.id));
  });
  syncToolbar();
}



function syncMeasuredDOMLayout() {
  const els = $$('#nodes .node');
  if (!els.length) return;
  let didReflowAny = false;
  // Converge over up to 3 passes so wrapped text cards resized into narrow columns stabilize parent container heights
  for (let pass = 0; pass < 3; pass++) {
    let needsReflow = false;
    els.forEach(el => {
      const id = el.dataset.id;
      const pos = positions[id];
      const target = node(id);
      if (!pos || !target) return;
      const isCardAudioTarget = typeof isCanvasAudio === 'function' && isCanvasAudio(target) && !(typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target));
      if ((typeof isCanvasContainer === 'function' && isCanvasContainer(target)) || (typeof isCanvasMedia === 'function' && isCanvasMedia(target) && !isCardAudioTarget)) return;
      const expectedW = `${pos.width}px`;
      if (el.style.width !== expectedW) el.style.width = expectedW;
      const st = effectiveStyle(target);
      const floorH = st && st.customHeight ? st.customHeight : 0;
      el.style.minHeight = floorH ? `${floorH}px` : '0px';
    });
    els.forEach(el => {
      const id = el.dataset.id;
      const pos = positions[id];
      const target = node(id);
      if (!pos || !target) return;
      const isCardAudioTarget = typeof isCanvasAudio === 'function' && isCanvasAudio(target) && !(typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target));
      if ((typeof isCanvasContainer === 'function' && isCanvasContainer(target)) || (typeof isCanvasMedia === 'function' && isCanvasMedia(target) && !isCardAudioTarget)) return;
      const actualH = Math.ceil(el.offsetHeight || 0);
      if (actualH > 0) {
        if (Math.abs(actualH - pos.height) > 1) {
          measuredHeights[id] = actualH;
          needsReflow = true;
        } else {
          measuredHeights[id] = actualH;
        }
      }
    });
    if (!needsReflow) break;
    didReflowAny = true;
    layout();
  }

  if (!didReflowAny) {
    els.forEach(el => {
      const pos = positions[el.dataset.id];
      const target = node(el.dataset.id);
      if (!pos || !target) return;
      const isCardAudioTarget = typeof isCanvasAudio === 'function' && isCanvasAudio(target) && !(typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target));
      if ((typeof isCanvasContainer === 'function' && isCanvasContainer(target)) || (typeof isCanvasMedia === 'function' && isCanvasMedia(target) && !isCardAudioTarget)) {
        el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
        el.style.width = `${pos.width}px`;
        el.style.height = `${pos.height}px`;
        el.style.minHeight = `${pos.height}px`;
        if (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target)) {
          const baseW = typeof VINYL_SLEEVE_BASE_W === 'number' ? VINYL_SLEEVE_BASE_W : 290;
          el.style.setProperty('--vs-scale', Math.max(0.45, Math.min(2.4, (pos.width || baseW) / baseW)).toFixed(4));
        }
      } else {
        el.style.width = `${pos.width}px`;
        el.style.minHeight = `${pos.height}px`;
      }
    });
    return;
  }

  renderedPositions = structuredClone(positions);
  const edgesEl = $('#edges');
  if (edgesEl) edgesEl.innerHTML = edgesMarkup();
  els.forEach(el => {
    const id = el.dataset.id;
    const pos = positions[id];
    const target = node(id);
    if (!pos || !target) return;
    const isCardAudioTarget = typeof isCanvasAudio === 'function' && isCanvasAudio(target) && !(typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target));
    if ((typeof isCanvasContainer === 'function' && isCanvasContainer(target)) || (typeof isCanvasMedia === 'function' && isCanvasMedia(target) && !isCardAudioTarget)) {
      el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
      el.style.width = `${pos.width}px`;
      el.style.height = `${pos.height}px`;
      el.style.minHeight = `${pos.height}px`;
      if (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target)) {
        const baseW = typeof VINYL_SLEEVE_BASE_W === 'number' ? VINYL_SLEEVE_BASE_W : 290;
        el.style.setProperty('--vs-scale', Math.max(0.45, Math.min(2.4, (pos.width || baseW) / baseW)).toFixed(4));
      }
      if (typeof isPageRoot === 'function' && isPageRoot(target) && pos.gridMeta && Array.isArray(pos.gridMeta.bands)) {
        const divGap = pos.gridMeta.gap || 22;
        el.querySelectorAll('.page-choreo-divider').forEach(divEl => {
          const bi = Number(divEl.dataset.choreoDivWrap);
          const b = pos.gridMeta.bands[bi];
          if (b) {
            const bTop = b.topY !== undefined ? b.topY : (b.oy || 0);
            divEl.style.top = `${Math.max(8, Math.round(bTop - divGap / 2))}px`;
          }
        });
      }
      if (pos.gridMeta && Array.isArray(pos.gridMeta.bands)) {
        const gap = pos.gridMeta.gap || 12;
        const colBands = pos.gridMeta.bands.filter(b => b.kind === 'cols');
        el.querySelectorAll('.cc-row-divider[data-row-layout="grid"], .cc-grid-guide[data-band-idx]').forEach(dEl => {
          const b = colBands.find(cb => Number(cb.colBandIdx) === Number(dEl.dataset.bandIdx));
          const c = Number(dEl.dataset.colIdx !== undefined ? dEl.dataset.colIdx : dEl.dataset.ccGuide);
          if (b && Array.isArray(b.colWidths) && Array.isArray(b.colXs) && c >= 0 && c < b.colCount - 1) {
            const x = Math.round(b.colXs[c] + b.colWidths[c] + gap / 2);
            dEl.style.left = `${x}px`;
            dEl.style.top = `${Math.round(b.topY)}px`;
            dEl.style.height = `${Math.max(0, Math.round(b.bottomY - b.topY))}px`;
          }
        });
      } else if (Array.isArray(pos.rowDividers)) {
        el.querySelectorAll('.cc-row-divider[data-row-layout]').forEach(dEl => {
          const d = pos.rowDividers.find(rd => rd.colIdx === Number(dEl.dataset.colIdx));
          if (d) {
            dEl.style.left = `${d.x}px`;
            dEl.style.top = `${Math.round(d.topY)}px`;
            dEl.style.height = `${Math.max(24, Math.round(d.height))}px`;
          }
        });
      }
      return;
    }
    const st = effectiveStyle(target);
    el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
    el.style.width = `${pos.width}px`;
    el.style.minHeight = `${pos.height}px`;
    const targetIsSvg = usesSvgCard(st, target);
    const targetIsRoot = !(typeof isFreeformMode === 'function' && isFreeformMode()) && target.parent === null && !target._studioCard;
    const shapeVars = computeHeaderShapeVars(st.shape, pos.width, pos.height, targetIsSvg, targetIsRoot);
    for (const [k, val] of Object.entries(shapeVars)) el.style.setProperty(k, val);
    if (targetIsSvg) {
      const oldSvg = el.querySelector('.node-shape-svg');
      if (oldSvg) {
        oldSvg.outerHTML = cardShapeSVG(st.shape, pos.width, pos.height, st, targetIsRoot, target.attachments);
      }
    }
    const foldEl = el.querySelector('.fold-btn');
    if (foldEl) {
      foldEl.setAttribute('style', foldPosStyleFor(pos));
    }
  });
}


function getPageScrollBounds() {
  const vp = $('#viewport');
  if (!vp || !vp.getBoundingClientRect) return null;
  const rect = vp.getBoundingClientRect();
  const vw = Math.max(320, rect.width || window.innerWidth || 1280);
  const vh = Math.max(240, rect.height || window.innerHeight || 800);
  const root = typeof getPageRoot === 'function' ? getPageRoot() : null;
  const pos = (root && positions[root.id]) || { x: 0, y: 0, width: 920, height: 640 };
  const reading = typeof pageReadingMode !== 'undefined' && pageReadingMode;
  const topPad = reading ? 92 : 84;
  const bottomPad = reading ? 150 : 124;
  const leftRailW = (reading && vw >= 1120) ? 252 : 0;
  const availW = Math.max(300, vw - leftRailW);
  const scale = availW - 36 < pos.width ? Math.max(0.36, Number(((availW - 36) / pos.width).toFixed(3))) : 1;
  const centerX = Math.round(leftRailW + Math.max(18, (availW - pos.width * scale) / 2)) - pos.x * scale;
  const maxPanY = topPad - pos.y * scale;
  const minPanY = Math.min(maxPanY, vh - bottomPad - (pos.y + pos.height) * scale);
  return {
    vw,
    vh,
    topPad,
    bottomPad,
    leftRailW,
    scale,
    centerX,
    minPanY,
    maxPanY,
    scrollableDist: Math.max(0, maxPanY - minPanY),
    pageW: pos.width * scale,
    pageH: pos.height * scale,
    pos
  };
}

function syncPageCamera({ preserveScroll = false } = {}) {
  if (!(typeof isPageMode === 'function' && isPageMode())) return;
  const b = getPageScrollBounds();
  if (!b) return;
  pan.scale = b.scale || 1;
  pan.x = b.centerX;
  if (preserveScroll) {
    pan.y = Math.max(b.minPanY, Math.min(b.maxPanY, pan.y));
  } else {
    pan.y = b.maxPanY;
  }
  if (typeof syncPageScrollTarget === 'function') syncPageScrollTarget(pan.y);
  updateStageTransform();
}

function fitView() {
  cancelCameraPanAnim();
  if (typeof isPageMode === 'function' && isPageMode()) {
    syncPageCamera({ preserveScroll: false });
    return;
  }
  const vp = $('#viewport');
  if (!vp || !vp.getBoundingClientRect) return;
  const rect = vp.getBoundingClientRect();
  const entries = Object.values(positions);
  if (!entries.length) {
    pan.scale = 1;
    pan.x = rect.width / 2;
    pan.y = rect.height / 2;
    updateStageTransform();
    return;
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of entries) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x + p.width);
    maxY = Math.max(maxY, p.y + p.height);
  }
  const pad = 68;
  const bw = Math.max(120, maxX - minX);
  const bh = Math.max(120, maxY - minY);
  const scale = Math.min(1.15, Math.max(0.35, Math.min((rect.width - pad * 2) / bw, (rect.height - pad * 2) / bh)));
  pan.scale = Number(scale.toFixed(3));
  pan.x = rect.width / 2 - ((minX + maxX) / 2) * pan.scale;
  pan.y = rect.height / 2 - ((minY + maxY) / 2) * pan.scale;
  updateStageTransform();
}

function centerRoot() {
  cancelCameraPanAnim();
  if (typeof isPageMode === 'function' && isPageMode()) {
    syncPageCamera({ preserveScroll: false });
    return;
  }
  const vp = $('#viewport');
  if (!vp || !vp.getBoundingClientRect) return;
  const rect = vp.getBoundingClientRect();
  if (typeof isFreeformMode === 'function' && isFreeformMode()) {
    const entries = Object.values(positions);
    pan.scale = 1;
    if (!entries.length) {
      pan.x = rect.width / 2;
      pan.y = rect.height / 2;
    } else {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of entries) {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x + p.width);
        maxY = Math.max(maxY, p.y + p.height);
      }
      pan.x = rect.width / 2 - (minX + maxX) / 2;
      pan.y = rect.height / 2 - (minY + maxY) / 2;
    }
    updateStageTransform();
    return;
  }
  const r = rootNode();
  const pos = r && positions[r.id];
  if (!pos) return;
  pan.scale = 1;
  pan.x = rect.width / 2 - (pos.x + pos.width / 2);
  pan.y = rect.height / 2 - (pos.y + pos.height / 2);
  updateStageTransform();
}


function renderPreview() {
  const entries = plan();
  const byId = new Map(entries.map(e => [e.id, e]));
  const pages = entries.filter(e => e.representation === 'page').length;
  const items = entries.filter(e => e.representation === 'item').length;
  const related = entries.filter(e => e.representation === 'related').length;
  const sections = entries.filter(e => e.representation === 'section').length;

  const summary = $('#preview-summary');
  if (summary) summary.textContent = `${entries.length} nodes · ${pages} pages · ${items} database items · ${related} related · ${sections} sections`;

  const out = $('#storage-output');
  if (out) out.innerHTML = storageHTML(entries);

  const tbody = $('#compare-tbody');
  if (tbody) {
    tbody.innerHTML = entries.map(e => {
      const parentTitle = e.conceptualParent ? ((byId.get(e.conceptualParent) || {}).title || e.conceptualParent) : 'Root';
      let dest = 'Workspace root';
      if (e.representation === 'page') {
        dest = e.parentPage === 'workspace-root' ? 'Workspace root' : `Inside ${(byId.get(e.parentPage) || {}).title || e.parentPage}`;
      } else if (e.representation === 'item' || e.representation === 'related') {
        dest = `DB: ${e.database}`;
      } else if (e.representation === 'section') {
        dest = e.container === 'workspace-page' ? 'Workspace landing page' : `Heading in ${(byId.get(e.container) || {}).title || e.container}`;
      }
      const notes = [];
      if (e.parentItem) notes.push(`Parent item → ${(byId.get(e.parentItem) || {}).title || e.parentItem}`);
      if (e.relationship) notes.push(`${e.relationship.kind} → ${e.relationship.targetTitle}`);
      if (e.subtitle) notes.push(`Subtitle: ${e.subtitle}`);
      if (e.content && e.content.kind === 'check') {
        const done = e.content.items.filter(i => i.done).length;
        notes.push(`Checklist ${done}/${e.content.items.length}`);
      } else if (e.content && e.content.kind === 'bullets') {
        notes.push(`${e.content.items.length} bullets`);
      } else if (e.content && e.content.kind === 'text') {
        notes.push('Text note');
      }
      return `<tr>
        <td><strong>${escapeHTML(e.title)}</strong></td>
        <td class="muted-cell">${escapeHTML(parentTitle)}</td>
        <td>${escapeHTML(e.representation)}</td>
        <td>${escapeHTML(dest)}</td>
        <td class="muted-cell">${escapeHTML(notes.join(' · ') || '—')}</td>
      </tr>`;
    }).join('');
  }
}


function renderUserTemplateMini(item) {
  const d = item?.data || {};
  const fill = d.style?.fill || '#ffffff';
  const blocks = Array.isArray(d.blocks) ? d.blocks : [];
  const hasSplit = blocks.some(b => b.containerDividers && (b.children || []).length >= 2);
  const hasDot = blocks.some(b => b.blockPattern === 'dotgrid');
  const hasGraph = blocks.some(b => b.blockPattern === 'graph');
  const hasRuled = blocks.some(b => b.blockPattern === 'ruled');
  const hasImg = blocks.some(b => b.kind === 'image');
  const hasRow = Array.isArray(d.rows) && d.rows.length > 0;
  const patBg = hasDot
    ? 'background-image:radial-gradient(rgba(15,23,42,0.22) 0.9px,transparent 0.9px);background-size:6px 6px;'
    : (hasGraph
      ? 'background-image:linear-gradient(rgba(15,23,42,0.09) 1px,transparent 1px),linear-gradient(90deg,rgba(15,23,42,0.09) 1px,transparent 1px);background-size:7px 7px;'
      : (hasRuled ? 'background-image:repeating-linear-gradient(transparent,transparent 6px,rgba(15,23,42,0.14) 7px);' : ''));
  if (hasSplit) {
    return `<div style="width:92%;height:42px;border-radius:6px;border:1.5px solid #2b2f36;background:#fff;display:grid;grid-template-columns:repeat(3,1fr);overflow:hidden;">
      <div style="border-right:1px solid #2b2f36;display:flex;flex-direction:column;"><div style="height:12px;border-bottom:1px solid #2b2f36;display:flex;"><span style="width:12px;border-right:1px solid #2b2f36;font-size:8px;color:#e98a75;font-weight:700;display:flex;align-items:center;justify-content:center;">1</span></div><div style="flex:1;${patBg}"></div></div>
      <div style="border-right:1px solid #2b2f36;display:flex;flex-direction:column;"><div style="height:12px;border-bottom:1px solid #2b2f36;display:flex;"><span style="width:12px;border-right:1px solid #2b2f36;font-size:8px;color:#e98a75;font-weight:700;display:flex;align-items:center;justify-content:center;">2</span></div><div style="flex:1;${patBg}"></div></div>
      <div style="display:flex;flex-direction:column;"><div style="height:12px;border-bottom:1px solid #2b2f36;display:flex;"><span style="width:12px;border-right:1px solid #2b2f36;font-size:8px;color:#e98a75;font-weight:700;display:flex;align-items:center;justify-content:center;">3</span></div><div style="flex:1;${patBg}"></div></div>
    </div>`;
  }
  return `<div style="width:92%;height:42px;border-radius:6px;border:1px solid rgba(15,23,42,0.18);background:${escapeHTML(fill)};padding:4px;display:flex;flex-direction:column;gap:3px;overflow:hidden;${patBg}">
    <div style="height:6px;width:54%;border-radius:2px;background:rgba(15,23,42,0.22);"></div>
    <div style="flex:1;display:flex;gap:3px;">
      ${hasRow || hasImg
        ? `<div style="flex:1;border-radius:3px;border:1px solid rgba(15,23,42,0.16);background:rgba(255,255,255,0.75);"></div><div style="flex:1;border-radius:3px;border:1px solid rgba(15,23,42,0.16);background:rgba(255,255,255,0.75);"></div>`
        : `<div style="flex:1;border-radius:3px;border:1px solid rgba(15,23,42,0.14);background:rgba(255,255,255,0.72);"></div>`}
    </div>
  </div>`;
}

function syncDataBlockCornerPips(nodesEl) {
  if (!nodesEl || typeof isDataBlockEnabled !== 'function') return;
  nodesEl.querySelectorAll('.node[data-id]').forEach(el => {
    const id = el.dataset && el.dataset.id;
    const n = id ? node(id) : null;
    const existingPip = el.querySelector(':scope > .db-corner-pip');
    if (n && isDataBlockEnabled(n)) {
      el.setAttribute('data-db-active', '1');
      el.setAttribute('data-db-role', n.dataBlock.role || 'row');
      let pip = existingPip;
      if (!pip) {
        pip = document.createElement('span');
        pip.className = 'db-corner-pip';
        pip.setAttribute('aria-hidden', 'true');
        el.appendChild(pip);
      }
      pip.dataset.role = n.dataBlock.role || 'row';
    } else {
      el.removeAttribute('data-db-active');
      el.removeAttribute('data-db-role');
      if (existingPip) existingPip.remove();
    }
  });
}


