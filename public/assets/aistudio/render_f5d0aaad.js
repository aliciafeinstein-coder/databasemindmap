function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

function renderCheckboxSVG(style, effect, done, checkColor) {
  const s = VALID_CHECK_STYLES.includes(style) ? style : 'square';
  const fx = VALID_CHECK_EFFECTS.includes(effect) ? effect : 'none';
  const isDone = Boolean(done);
  const hasCustomColor = Boolean(checkColor && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(checkColor));
  const accent = hasCustomColor ? checkColor : 'currentColor';
  const isOpenStyle = s === 'square-open' || s === 'circle-open' || s === 'brush';
  const frameStroke = (hasCustomColor && !isOpenStyle) ? accent : 'currentColor';
  const innerStroke = hasCustomColor
    ? (isDarkHex(accent) ? '#ffffff' : '#0f1115')
    : 'var(--card-fill, #ffffff)';
  const dashAttr = fx === 'dashed' ? ' stroke-dasharray="2.7 2.1"' : '';
  const svgCls = fx === 'soft' ? ' class="check-fx-soft"' : '';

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
      frame = `<rect x="2" y="2" width="14" height="14" rx="1.4" fill="#ffffff" stroke="${isDone ? (hasCustomColor ? accent : 'rgba(38,43,52,0.35)') : 'none'}" stroke-width="1.1"${dashAttr}/>`;
      if (isDone) mark = `<path d="M5.2 9.1 7.9 11.7 12.9 6.3" fill="none" stroke="${hasCustomColor ? accent : '#2f7d57'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (isDone) {
      if (s === 'dotted-check') {
        frame = `<rect x="2" y="2" width="14" height="14" rx="${boxRx}" fill="none" stroke="${frameStroke}" stroke-width="1.45"${dashAttr}/>`;
        mark = `<path d="M5.2 9.1 7.9 11.7 12.9 6.3" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
      } else {
        frame = `<rect x="2" y="2" width="14" height="14" rx="${boxRx}" fill="${accent}" stroke="${accent}" stroke-width="1.5"${dashAttr}/>`;
        mark = `<path d="M5.4 9.2 8.0 11.8 12.9 6.4" fill="none" stroke="${innerStroke}" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
    } else {
      frame = `<rect x="2" y="2" width="14" height="14" rx="${boxRx}" fill="none" stroke="${frameStroke}" stroke-width="${s === 'dotted-check' ? '1.45' : '1.55'}"${dashAttr}/>`;
    }
  } else if (s === 'circle') {
    if (isDone) {
      frame = `<circle cx="9" cy="9" r="6.9" fill="${accent}" stroke="${accent}" stroke-width="1.5"${dashAttr}/>`;
      mark = `<path d="M5.6 9.2 8.1 11.7 12.7 6.5" fill="none" stroke="${innerStroke}" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      frame = `<circle cx="9" cy="9" r="6.9" fill="none" stroke="${frameStroke}" stroke-width="1.55"${dashAttr}/>`;
    }
  } else if (s === 'diamond') {
    if (isDone) {
      frame = `<path d="M9 1.6 16.4 9 9 16.4 1.6 9Z" fill="${accent}" stroke="${accent}" stroke-width="1.45" stroke-linejoin="round"${dashAttr}/>`;
      mark = `<path d="M6.1 9.2 8.2 11.3 12.1 7.1" fill="none" stroke="${innerStroke}" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      frame = `<path d="M9 1.6 16.4 9 9 16.4 1.6 9Z" fill="none" stroke="${frameStroke}" stroke-width="1.5" stroke-linejoin="round"${dashAttr}/>`;
    }
  } else if (s === 'square-open') {
    frame = `<path d="M11.6 2.1H4.8A2.7 2.7 0 0 0 2.1 4.8V13.2A2.7 2.7 0 0 0 4.8 15.9H13.2A2.7 2.7 0 0 0 15.9 13.2V8.7" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>`;
    if (isDone) {
      mark = `<path d="M5.2 9.1 8.2 12.2 17.1 2.3" fill="none" stroke="${accent}" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (s === 'circle-open') {
    frame = `<path d="M15.65 7.59A6.8 6.8 0 1 1 12.9 3.43" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"${dashAttr}/>`;
    if (isDone) {
      mark = `<path d="M5.6 9.2 8.3 12.0 16.8 2.6" fill="none" stroke="${accent}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (s === 'brush') {
    frame = `<path d="M11.1 2.1H4.8A2.7 2.7 0 0 0 2.1 4.8V13.2A2.7 2.7 0 0 0 4.8 15.9H13.2A2.7 2.7 0 0 0 15.9 13.2V9.1" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>`;
    if (isDone) {
      mark = `<path d="M4.2 9.2C5.6 8.8 7.2 10.6 8.1 12.1 10.4 8.2 13.6 4.1 17.7 1.2 17.9 2.4 17.6 3.5 16.9 4.5 13.8 7.0 10.8 10.6 8.6 14.2 8.1 14.7 7.4 14.6 7.0 14.0 6.2 12.3 5.2 10.7 4.2 9.2Z" fill="${accent}"/>`;
    }
  } else if (s === 'outline-check') {
    frame = `<rect x="2" y="2" width="14" height="14" rx="2.3" fill="none" stroke="${frameStroke}" stroke-width="1.45"${dashAttr}/>`;
    if (isDone) {
      mark = `<path d="M5.2 9.3 7.9 12.0 13.1 6.3" fill="none" stroke="${accent}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (s === 'circle-outline') {
    frame = `<circle cx="9" cy="9" r="6.85" fill="none" stroke="${frameStroke}" stroke-width="1.45"${dashAttr}/>`;
    if (isDone) {
      mark = `<path d="M5.4 9.3 8.0 11.8 12.9 6.4" fill="none" stroke="${accent}" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (s === 'square-x') {
    frame = `<rect x="2" y="2" width="14" height="14" rx="3.2" fill="none" stroke="${frameStroke}" stroke-width="1.65"${dashAttr}/>`;
    if (isDone) {
      mark = `<path d="M5.9 5.9 12.1 12.1M12.1 5.9 5.9 12.1" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>`;
    }
  } else if (s === 'circle-x') {
    frame = `<circle cx="9" cy="9" r="6.85" fill="none" stroke="${frameStroke}" stroke-width="1.65"${dashAttr}/>`;
    if (isDone) {
      mark = `<path d="M6.1 6.1 11.9 11.9M11.9 6.1 6.1 11.9" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>`;
    }
  }

  return `<svg${svgCls} viewBox="0 0 18 18" fill="none" aria-hidden="true">${shadowLayer}${frame}${mark}</svg>`;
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
  if (style === 'blush-dotted') return `${n}`;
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

function renderNumberMarkerHTML(index, numberStyle = 'decimal', numberColor = '') {
  const s = VALID_NUMBER_STYLES.includes(numberStyle) ? numberStyle : 'decimal';
  const colorStyle = numberColor ? ` style="color:${escapeHTML(numberColor)};"` : '';
  return `<span class="note-number-marker" contenteditable="false" aria-hidden="true"${colorStyle}>${escapeHTML(formatNumberMarker(index, s))}</span>`;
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

function renderNoteLineHTML(nodeId, line, idx, isEditing, showPlaceholder = false, st = null, lineHtml = '', orderIndex = 1) {
  const type = (line.type === 'check' || line.type === 'bullet' || line.type === 'number') ? line.type : 'text';
  const doneAttr = type === 'check' ? ` data-done="${line.done ? '1' : '0'}"` : '';
  const eff = st || effectiveStyle(node(nodeId));
  let prefix = '';
  if (type === 'check') {
    const svg = renderCheckboxSVG(eff.checkStyle, eff.checkEffect, line.done, eff.checkColor);
    prefix = `<button type="button" class="note-checkbox" contenteditable="false" tabindex="-1" data-check-node="${escapeHTML(nodeId)}" data-check-idx="${idx}" aria-pressed="${line.done ? 'true' : 'false'}" aria-label="Toggle item">${svg}</button>`;
  } else if (type === 'bullet') {
    prefix = renderBulletMarkerHTML(eff.bulletStyle, eff.bulletColor);
  } else if (type === 'number') {
    prefix = renderNumberMarkerHTML(orderIndex || (idx + 1), eff.numberStyle, eff.numberColor);
  }
  const textStr = String(line.text || '');
  const emptyCls = (isEditing && !textStr && showPlaceholder) ? ' is-empty' : '';
  const phAttr = (isEditing && showPlaceholder) ? ' data-placeholder="Write below…"' : '';
  const editAttrs = isEditing ? ' contenteditable="true" spellcheck="false" data-note-line-body="1"' : '';
  const safeBody = lineHtml ? sanitizeInlineHTML(lineHtml) : escapeHTML(textStr);
  return `<div class="note-line note-line-${type}" data-line-type="${type}" data-line-idx="${idx}"${doneAttr}>${prefix}<span class="note-line-body${emptyCls}"${phAttr}${editAttrs}>${safeBody}</span></div>`;
}

function renderNodeContentHTML(n, st = null) {
  const eff = st || effectiveStyle(n);
  const isEditing = editingNoteId === n.id;
  let lines = contentToNoteLines(n.content);
  const htmlArr = Array.isArray(n.noteHtmlLines) && n.noteHtmlLines.length === lines.length ? n.noteHtmlLines : null;
  if (isEditing) {
    if (!lines.length) lines = [{ type: 'text', text: '', done: false }];
    const rows = lines.map((line, idx) => renderNoteLineHTML(n.id, line, idx, true, lines.length === 1 && idx === 0 && line.type === 'text', eff, htmlArr ? htmlArr[idx] : '')).join('');
    return `<div class="node-content is-editing" data-note-box="${escapeHTML(n.id)}" data-note-editor="${escapeHTML(n.id)}">${rows}</div>`;
  }
  if (!lines.length) return '';
  const rows = lines.map((line, idx) => renderNoteLineHTML(n.id, line, idx, false, false, eff, htmlArr ? htmlArr[idx] : '')).join('');
  return `<div class="node-content" data-note-box="${escapeHTML(n.id)}">${rows}</div>`;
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
  if (n.parent === null) {
    if (mode === 'alpha') return 'A';
    if (mode === 'plain') return '1';
    if (mode === 'step') return cleanPrefix ? `${cleanPrefix} 1` : '1';
    return '01';
  }
  const sibs = children(n.parent);
  const idx = Math.max(0, sibs.findIndex(s => s.id === n.id));
  if (mode === 'alpha') {
    return String.fromCharCode(65 + (idx % 26));
  }
  if (mode === 'plain') {
    return String(idx + 1);
  }
  if (mode === 'step') {
    return cleanPrefix ? `${cleanPrefix} ${idx + 1}` : `${idx + 1}`;
  }
  return String(idx + 1).padStart(2, '0');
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


function renderInteractiveTableHTML(n, tblData, tableKey = 'table') {
  if (!n || !tblData || !Array.isArray(tblData.rows) || !tblData.rows.length) return '';
  const rows = tblData.rows;
  const colCount = rows[0].length || 2;
  const widths = Array.isArray(tblData.colWidths) && tblData.colWidths.length === colCount
    ? tblData.colWidths
    : Array.from({ length: colCount }, () => 100 / colCount);
  const rowHeights = Array.isArray(tblData.rowHeights) ? tblData.rowHeights : [];
  const colgroup = `<colgroup>${widths.map(w => `<col style="width:${Number(w).toFixed(1)}%;">`).join('')}</colgroup>`;
  const isSchedule = tblData.style === 'schedule';
  const isLedger = tblData.style === 'ledger';
  const bodyRows = rows.map((row, rIdx) => {
    const tag = (!isSchedule && rIdx === 0) ? 'th' : 'td';
    const isTotalRow = isLedger && rIdx === rows.length - 1 && rIdx > 0 && /total/i.test(String(row[0] ?? ''));
    const rh = rowHeights[rIdx] ? ` style="height:${Math.round(rowHeights[rIdx])}px;"` : '';
    const cells = row.map((cell, cIdx) => {
      return `<${tag} contenteditable="false" spellcheck="false" data-table-cell="${escapeHTML(n.id)}" data-table-key="${escapeHTML(tableKey)}" data-row="${rIdx}" data-col="${cIdx}">${escapeHTML(String(cell ?? ''))}</${tag}>`;
    }).join('');
    return `<tr${isTotalRow ? ' class="is-total-row"' : ''}${rh}>${cells}</tr>`;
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
    const cls = `card-media-block${styledFrame ? ' is-styled-frame' : ''}`;
    if (blk.src) {
      return `
        <div class="${cls}" data-custom-block="${bid}" data-custom-kind="image" data-custom-node="${nid}" style="${imgVars.join(';')};">
          <div class="card-media-frame">
            <img src="${escapeHTML(blk.src)}" alt="Card image" />
            <div class="card-media-actions">
              <button type="button" class="mini-tbl-btn" data-blk-act="img-pick" data-blk-node="${nid}" data-blk-id="${bid}" title="Replace image">Replace</button>
              <button type="button" class="mini-tbl-btn" data-blk-act="blk-remove" data-blk-node="${nid}" data-blk-id="${bid}" title="Remove image">×</button>
            </div>
          </div>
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
      const player = blk.isDirectVideo
        ? `<video src="${escapeHTML(blk.embedUrl)}" controls playsinline></video>`
        : `<iframe src="${escapeHTML(blk.embedUrl)}" allowfullscreen loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>`;
      return `
        <div class="card-media-block" data-custom-block="${bid}" data-custom-kind="video" data-custom-node="${nid}" style="--media-h:${h}px;">
          <div class="card-media-frame">
            ${player}
            <div class="card-media-actions">
              <button type="button" class="mini-tbl-btn" data-blk-act="vid-clear" data-blk-node="${nid}" data-blk-id="${bid}" title="Change video">Change</button>
              <button type="button" class="mini-tbl-btn" data-blk-act="blk-remove" data-blk-node="${nid}" data-blk-id="${bid}" title="Remove video">×</button>
            </div>
          </div>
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
      bulletStyle: blk.bulletStyle || parentList?.bulletStyle || baseSt.bulletStyle,
      bulletColor: blk.bulletColor !== undefined ? blk.bulletColor : (parentList?.bulletColor !== undefined ? parentList.bulletColor : baseSt.bulletColor),
      numberStyle: blk.numberStyle || parentList?.numberStyle || baseSt.numberStyle,
      numberColor: blk.numberColor !== undefined ? blk.numberColor : (parentList?.numberColor !== undefined ? parentList.numberColor : baseSt.numberColor)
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
      const effNumStyle = blk.numberStyle || effectiveStyle(n).numberStyle;
      const effCheckStyle = blk.checkStyle || effectiveStyle(n).checkStyle;
      const numModCls = listType === 'number'
        ? (effNumStyle === 'pastel-slots' ? ' is-pastel-slots'
          : (effNumStyle === 'blush-dotted' ? ' is-blush-dotted'
          : (effNumStyle === 'sparkle-dashed' ? ' is-sparkle-dashed' : '')))
        : '';
      const checkModCls = listType === 'check'
        ? (effCheckStyle === 'dotted-check' ? ' is-dotted-check' : (effCheckStyle === 'pastel-ruled' ? ' is-pastel-ruled' : ''))
        : '';
      const cls = listType === 'check' ? `card-bullet-list card-check-list${checkModCls}`
        : (listType === 'number' ? `card-bullet-list card-number-list${numModCls}` : 'card-bullet-list');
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
    const ctrClasses = ['card-container-block'];
    if (radCls) ctrClasses.push(radCls.trim());
    if (patCls) ctrClasses.push(patCls.trim());
    if (padMode !== 'normal') ctrClasses.push(`is-pad-${padMode}`);
    if (hdrMode !== 'default') ctrClasses.push(`is-hdr-${hdrMode}`);
    if (blk.containerDividers) ctrClasses.push('is-split-grid');
    if (isLightBlockBg(blk.blockBg)) ctrClasses.push('is-light-bg');
    if (isLocked) ctrClasses.push('is-locked');

    const ctrStyles = [];
    const bgVal = resolveBlockBgValue(blk.blockBg);
    if (bgVal) ctrStyles.push(`background:${bgVal}`);
    if (blk.blockBorder) {
      const bd = resolveBlockBorderCSS(blk.blockBorder, blk.blockBorderColor);
      if (bd) ctrStyles.push(`border:${bd}`);
    }
    if (blk.blockBorderColor) ctrStyles.push(`--ctr-bd-color:${blk.blockBorderColor}`);
    if (blk.containerAccent) ctrStyles.push(`--ctr-accent:${blk.containerAccent}`);
    const ctrStyleAttr = ctrStyles.length ? ` style="${ctrStyles.join(';')};"` : '';

    const badgeHTML = hdrMode === 'num-cell'
      ? `<div class="card-container-badge" contenteditable="true" spellcheck="false" data-container-badge="${bid}" data-container-node="${nid}">${escapeHTML(blk.containerBadge !== undefined ? blk.containerBadge : '1')}</div>`
      : '';
    const titleVal = typeof blk.title === 'string' ? blk.title : '';
    const hasVisibleHead = hdrMode === 'bar' || hdrMode === 'num-cell' || (hdrMode === 'default' && (Boolean(titleVal.trim()) || blk.collapsed));
    const headHTML = hasVisibleHead
      ? `<div class="card-container-head" data-select-container="${bid}" data-select-node="${nid}">${badgeHTML}<div class="card-container-title" contenteditable="true" spellcheck="false" data-container-title="${bid}" data-container-node="${nid}">${escapeHTML(titleVal || (blk.collapsed ? `${(blk.children || []).length} items` : ''))}</div></div>`
      : '';

    return `
      <div class="${ctrClasses.join(' ')}" data-container-id="${bid}" data-custom-node="${nid}"${isLocked ? ' data-ctr-locked="1"' : ''}${ctrStyleAttr}>
        ${headHTML}
        ${blk.collapsed ? '' : `<div class="card-container-body${blk.flow === 'horizontal' ? ' flow-horizontal' : ''}" data-container-body="${bid}">${bodyInner}</div>`}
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
            <img src="${escapeHTML(cleanSrc)}" alt="${escapeHTML(label)}" />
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
    const widget=renderCardWidgets({...n,content:null},{...effectiveStyle(n),...blk},false);
    return `<div data-extra-widget="${bid}" style="--widget-color:${widget.widgetCol}">${widget.footerHTML}</div>`;
  }
  if (blk.kind === 'table' && blk.table) {
    return renderInteractiveTableHTML(n, blk.table, blk.id);
  }
  return '';
}


function renderCardWidgets(n, st, isDark) {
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

  const badgeText = computeSiblingBadgeText(n, st.badgeMode, st.badgePrefix);
  let outerHTML = '';
  let inlinePrefixHTML = '';
  const extraClasses = [];

  if (badgeText) {
    const bs = st.badgeStyle || 'corner';
    const bPos = st.badgePos && st.badgePos !== 'auto' ? st.badgePos : '';
    const editBadgeAttr = st.badgeMode === 'step' ? ` data-edit-badge="${escapeHTML(n.id)}"` : '';
    const badgeTip = st.badgeMode === 'step'
      ? 'Double-click to edit sibling prefix · Hold &amp; drag to snap'
      : 'Hold &amp; drag to snap badge';
    if (bs === 'overhang') {
      const oPos = VALID_BADGE_POS.includes(bPos) && bPos !== 'auto' ? bPos : 'left-spine';
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      if (oPos === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-overhang pos-inline" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      } else {
        extraClasses.push('has-badge-overhang-frame', `has-badge-overhang-${oPos}`);
        outerHTML += `<span class="card-badge-overhang pos-${oPos}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
      }
    } else if (bs === 'duotone') {
      const dPos = VALID_BADGE_POS.includes(bPos) && bPos !== 'auto' ? bPos : 'left-spine';
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      const duoSvg = renderDuotoneNumeralSVG(shortNum);
      if (dPos === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-duotone pos-inline" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}" aria-label="Step ${escapeHTML(shortNum)}">${duoSvg}</span>`;
      } else {
        extraClasses.push('has-badge-duotone-frame', `has-badge-duotone-${dPos}`);
        outerHTML += `<span class="card-badge-duotone pos-${dPos}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}" aria-label="Step ${escapeHTML(shortNum)}">${duoSvg}</span>`;
      }
    } else if (bs === 'pill-cap') {
      extraClasses.push('has-badge-pill-cap');
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      outerHTML += `<span class="card-badge-pill-cap" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
    } else if (bs === 'arc-medal') {
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      outerHTML += `<span class="card-badge-arc-medal" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortNum)}</span>`;
    } else if (bs === 'cutout-num') {
      extraClasses.push('has-badge-cutout-num');
      const shortNum = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
      const fillCol = st.widgetColor || '#ffd624';
      const inkCol = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#1b1464';
      const maskFill = st.fill || '#ffffff';
      const digitKey = String(shortNum || '1').trim();
      let cutoutSvg = '';
      if (/^[0-9]$/.test(digitKey) && DUOTONE_DIGIT_PATHS[digitKey]) {
        const d = DUOTONE_DIGIT_PATHS[digitKey];
        cutoutSvg = `<svg viewBox="0 0 88 106" preserveAspectRatio="xMidYMid meet" aria-hidden="true">` +
          `<path d="${d}" fill="${maskFill}" stroke="${maskFill}" stroke-width="14" stroke-linejoin="round" fill-rule="evenodd" />` +
          `<path d="${d}" fill="${fillCol}" fill-rule="evenodd" transform="translate(3.5, 4)" />` +
          `<path d="${d}" fill="none" stroke="${inkCol}" stroke-width="3.6" stroke-linejoin="round" fill-rule="evenodd" />` +
          `</svg>`;
      } else {
        const safeTxt = escapeHTML(digitKey.slice(0, 2));
        cutoutSvg = `<svg viewBox="0 0 88 106" preserveAspectRatio="xMidYMid meet" aria-hidden="true">` +
          `<text x="44" y="84" text-anchor="middle" font-size="82" font-weight="900" font-family="Plus Jakarta Sans,Inter,sans-serif" fill="${maskFill}" stroke="${maskFill}" stroke-width="12" stroke-linejoin="round">${safeTxt}</text>` +
          `<text x="47" y="88" text-anchor="middle" font-size="82" font-weight="900" font-family="Plus Jakarta Sans,Inter,sans-serif" fill="${fillCol}">${safeTxt}</text>` +
          `<text x="44" y="84" text-anchor="middle" font-size="82" font-weight="900" font-family="Plus Jakarta Sans,Inter,sans-serif" fill="none" stroke="${inkCol}" stroke-width="3.2" stroke-linejoin="round">${safeTxt}</text>` +
          `</svg>`;
      }
      outerHTML += `<span class="card-badge-cutout-num" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}" aria-label="Step ${escapeHTML(shortNum)}">${cutoutSvg}</span>`;
    } else {
      const effectiveBs = bPos === 'inline'
        ? 'inline'
        : ((bPos === 'left-spine' || bPos === 'right-spine') ? 'strip' : bs);
      if (effectiveBs === 'inline') {
        inlinePrefixHTML += `<span class="card-badge-inline" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}">${escapeHTML(badgeText)}</span>`;
      } else if (effectiveBs === 'strip') {
        const side = bPos === 'right-spine' ? 'right-spine' : 'left-spine';
        extraClasses.push(side === 'right-spine' ? 'has-badge-strip-right' : 'has-badge-strip-left');
        const shortStrip = st.badgeMode === 'step' ? badgeText.split(' ').pop() : badgeText;
        outerHTML += `<span class="card-badge-strip pos-${side}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}">${escapeHTML(shortStrip)}</span>`;
      } else {
        const posCls = bPos && ['top-left', 'top-center', 'top-right', 'bottom-right', 'bottom-center', 'bottom-left'].includes(bPos)
          ? ` pos-${bPos}`
          : '';
        outerHTML += `<span class="card-badge-${effectiveBs}${posCls}" data-drag-attachment="badge" data-attach-node="${escapeHTML(n.id)}"${editBadgeAttr} title="${badgeTip}">${escapeHTML(badgeText)}</span>`;
      }
    }
  }

  if (st.icon && st.icon !== 'none') {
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

  if (st.textTint === 'accent') {
    extraClasses.push('is-accent-text');
  } else if (st.textTint === 'title-accent') {
    extraClasses.push('is-title-accent-text');
  }

  let isBannerHeader = false;
  let bannerPos = 'top';
  let headOrnamentHTML = '';
  if (st.headerStyle && st.headerStyle !== 'none') {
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
  if (st.headerStyle === 'quote-marks') {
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
  }
}

function cardMarkup(n, pos, selSet) {
    const isRoot = n.parent === null && !n._studioCard;
    const st = effectiveStyle(n);
    const kids = children(n.id);
    const isSvg = usesSvgCard(st);
    const isDark = isDarkHex(st.fill);
    const resolvedTextColor = (() => {
      if (!st.textColor) return '';
      if (st.fill && (isDarkHex(st.textColor) === isDark || contrastRatioHex(st.textColor, st.fill) < 2.6)) {
        return isDark ? '#ffffff' : '#18181b';
      }
      return st.textColor;
    })();
    const isSelected = selSet.has(n.id);
    const isEditingAny = editingNodeId === n.id || editingNoteId === n.id;
    const widgets = renderCardWidgets(n, st, isDark);

    const hasWeekPlannerBlk = Array.isArray(n.blocks) && n.blocks.some(b => b && b.kind === 'widget' && b.widgetType === 'week-planner');
    const hasTimeClocksBlk = Array.isArray(n.blocks) && n.blocks.some(b => b && b.kind === 'widget' && b.widgetType === 'time-clocks');
    const hasStoryCardBlk = Array.isArray(n.blocks) && n.blocks.some(b => b && b.kind === 'widget' && b.widgetType === 'story-card');
    const hasPastelCatStrip = st.checkStyle === 'pastel-ruled' && Boolean(n.subtitle) && st.headerStyle !== 'band-tint';
    const cls = [
      'node',
      isRoot ? 'root-node' : `branch-${pos.branch}`,
      `depth-${pos.depth}`,
      `shape-${st.shape}`,
      isSvg ? 'is-svg-shape' : '',
      `shadow-${st.shadow}`,
      `align-${st.align || 'left'}`,
      st.cardPadding === 'compact' ? 'pad-compact' : (st.cardPadding === 'airy' ? 'pad-airy' : ''),
      isDark ? 'is-dark-fill' : '',
      resolvedTextColor ? 'has-custom-text-color' : '',
      hasWeekPlannerBlk ? 'has-week-planner' : '',
      hasTimeClocksBlk ? 'has-time-clocks' : '',
      hasStoryCardBlk ? 'has-story-card' : '',
      hasPastelCatStrip ? 'has-pastel-cat-strip' : '',
      isSelected ? 'selected' : '',
      isEditingAny ? 'is-editing-any' : '',
      ...widgets.extraClasses
    ].filter(Boolean).join(' ');

    const shapeVars = computeHeaderShapeVars(st.shape, pos.width, pos.height, isSvg, isRoot);
    const frameBw = st.borderStyle === 'none' ? 0 : (st.borderWidth || 1.5);
    const frameCol = st.borderColor || (isRoot ? '#0f1115' : '#bdbdbd');
    const duotoneInk = st.borderColor || (isDark ? '#f1f5f9' : '#2b2f36');
    const lsMap = { tight: '-0.025em', normal: '', wide: '0.06em' };
    const lhMap = { compact: '1.22', normal: '', relaxed: '1.62' };
    const styleParts = [
      `width:${pos.width}px`,
      `min-height:${pos.height}px`,
      `transform:translate3d(${pos.x}px,${pos.y}px,0)`,
      `--shadow-color:${st.shadowColor || '#0f1115'}`,
      `--card-fill:${st.fill || '#ffffff'}`,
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
    if (!isSvg) {
      styleParts.push(`background:${st.fill}`);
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
    const titleHTML = `<div class="node-title${isEditingTitle ? ' is-editing' : ''}" style="${titleFont}"${isEditingTitle ? ` contenteditable="true" spellcheck="false" data-edit-title="${escapeHTML(n.id)}"` : ''}>${titleInner}</div>`;

    const bannerGrip = widgets.isBannerHeader
      ? `<span class="banner-drag-grip" data-drag-attachment="header" data-attach-node="${escapeHTML(n.id)}" title="Drag to snap banner">⋮</span>`
      : '';
    const headCls = widgets.isBannerHeader ? `node-head is-banner-head pos-${widgets.bannerPos}` : 'node-head';
    const headBlockHTML = `<div class="card-inner-block${isEditingTitle ? ' is-editing-block' : ''}" data-inner-block="head" data-block-draggable="1"><div class="${headCls}">${widgets.inlinePrefixHTML}${titleHTML}${bannerGrip}</div>${widgets.headOrnamentHTML || ''}</div>`;

    let subtitleBlockHTML = '';
    if (n.subtitle || isEditingSub) {
      const subDisplay = (n.subtitleHtml && sanitizeInlineHTML(n.subtitleHtml)) || escapeHTML(n.subtitle || '');
      subtitleBlockHTML = `<div class="card-inner-block${isEditingSub ? ' is-editing-block' : ''}" data-inner-block="subtitle" data-block-draggable="1"><div class="node-subtitle${isEditingSub ? ' is-editing' : ''}" data-subtitle-for="${escapeHTML(n.id)}"${isEditingSub ? ` contenteditable="true" spellcheck="false" data-edit-sub="${escapeHTML(n.id)}"` : ''}>${subDisplay}</div></div>`;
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
        if (inner) blockMap[blk.id] = `<div class="card-inner-block${selCls}"${(blk.lineType==='bullet'||blk.lineType==='check'||blk.lineType==='number')?' role="listitem"':''} data-inner-block="${escapeHTML(blk.id)}" data-block-draggable="1">${inner}</div>`;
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
        if (inner) blockMap[blk.id] = `<div class="card-inner-block${selCls}" data-inner-block="${escapeHTML(blk.id)}" data-block-draggable="1">${inner}</div>`;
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

    const underPreviewHTML = (!n.content && !n.blocks?.some(b=>b.paragraph && !ancestorTextBoxOf(n,b.id)) && editingNoteId !== n.id)
      ? `<div class="under-header-preview" data-quick-note="${escapeHTML(n.id)}"><div class="under-header-inner"><span class="under-preview-text"><span class="under-caret"></span><span class="under-placeholder">Write below…</span></span></div></div>`
      : '';

    let foldHTML = '';
    if (kids.length) {
      const foldPosStyle = foldPosStyleFor(pos);
      const collapsedCls = n.collapsed ? ' is-collapsed' : '';
      const label = n.collapsed ? `${kids.length}` : '−';
      const title = n.collapsed
        ? `Expand ${kids.length} hidden ${kids.length === 1 ? 'child' : 'children'}`
        : `Collapse ${kids.length} ${kids.length === 1 ? 'child' : 'children'}`;
      foldHTML = `<button type="button" class="fold-btn${collapsedCls}" data-fold="${escapeHTML(n.id)}" style="${foldPosStyle}" title="${title}">${label}</button>`;
    }

    const plusSVG = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 2.5v7M2.5 6h7"/></svg>';
    const isOrgLayout = settings.layout === 'org';
    const childPosCls = isOrgLayout ? 'pos-bottom' : (pos.side < 0 ? 'pos-left' : 'pos-right');
    const foldOffsetCls = kids.length ? ' has-fold' : '';
    let quickAddHTML = `<button type="button" class="node-quick-add ${childPosCls}${foldOffsetCls}" data-quick-add-child="${escapeHTML(n.id)}" aria-label="Add child" title="Add child (Enter twice)">${plusSVG}</button>`;
    if (!isRoot) {
      const sibPosCls = isOrgLayout ? 'pos-right' : 'pos-bottom';
      quickAddHTML += `<button type="button" class="node-quick-add ${sibPosCls}" data-quick-add-sibling="${escapeHTML(n.id)}" aria-label="Add sibling" title="Add sibling (Tab)">${plusSVG}</button>`;
    }

    const svgHTML = isSvg ? cardShapeSVG(st.shape, pos.width, pos.height, st, isRoot) : '';
    const customBorderAttr = st.borderColor ? ' data-custom-border="1"' : '';
    const noBorderAttr = st.borderStyle === 'none' ? ' data-no-border="1"' : '';

    return `
      <div class="${cls}" data-id="${escapeHTML(n.id)}"${customBorderAttr}${noBorderAttr} style="${styleParts.join(';')};">
        ${svgHTML}
        ${widgets.outerHTML}
        <div class="node-body">
          ${orderedBlocksHTML}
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
  const kind = spec.kind || 'reflow';
  const duration = spec.duration || (enteredSet.size ? 350 : 280);
  const layoutMode = settings.layout;

  const elMap = {};
  nodesEl.querySelectorAll('.node[data-id]').forEach(el => {
    if (el.dataset && el.dataset.id) elMap[el.dataset.id] = el;
  });

  // Check if anything actually moves or enters
  let hasMotion = enteredSet.size > 0;
  if (!hasMotion) {
    for (const [id, to] of Object.entries(targetSnapshot)) {
      const fr = fromPos[id];
      if (fr && (Math.abs(fr.x - to.x) > 0.5 || Math.abs(fr.y - to.y) > 0.5)) {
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
        framePos[id] = { ...to, x: ix, y: iy };
        if (el) {
          el.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0)`;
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
        if (to) el.style.transform = `translate3d(${to.x}px, ${to.y}px, 0)`;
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
  for (const n of nodes) {
    const pos = positions[n.id];
    if (!pos) continue;
    html += cardMarkup(n, pos, selSet);
  }

  nodesEl.classList.add('measuring-cards');
  nodesEl.innerHTML = html;
  syncMeasuredDOMLayout();
  void nodesEl.offsetWidth;
  nodesEl.classList.remove('measuring-cards');
  syncToolbar();
  updateStageTransform();
  if (typeof syncAllTableOverlays === 'function') syncAllTableOverlays();

  if (opts && opts.branchTransition) {
    animateBranchTransition(opts.branchTransition);
  }

  if (editingNodeId) {
    const editable = nodesEl.querySelector(editingSubtitle ? `[data-edit-sub="${editingNodeId}"]` : `[data-edit-title="${editingNodeId}"]`);
    if (editable) {
      if (pendingEditPoint) {
        const pt = pendingEditPoint;
        pendingEditPoint = null;
        placeCaretAtPoint(editable, pt.x, pt.y);
      } else {
        const isNewDefault = !editingSubtitle && editable.textContent.trim() === 'New idea';
        focusEditable(editable, isNewDefault);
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
  let needsReflow = false;
  // Temporarily clear heuristic min-height floor so we measure exact natural content height
  els.forEach(el => {
    const id = el.dataset.id;
    const target = node(id);
    const st = target ? effectiveStyle(target) : null;
    const floorH = st && st.customHeight ? st.customHeight : 0;
    el.style.minHeight = floorH ? `${floorH}px` : '0px';
  });
  els.forEach(el => {
    const id = el.dataset.id;
    const pos = positions[id];
    if (!pos) return;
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
  if (!needsReflow) {
    els.forEach(el => {
      const pos = positions[el.dataset.id];
      if (pos) el.style.minHeight = `${pos.height}px`;
    });
    return;
  }
  layout();
  renderedPositions = structuredClone(positions);
  const edgesEl = $('#edges');
  if (edgesEl) edgesEl.innerHTML = edgesMarkup();
  els.forEach(el => {
    const id = el.dataset.id;
    const pos = positions[id];
    const target = node(id);
    if (!pos || !target) return;
    const st = effectiveStyle(target);
    el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
    el.style.minHeight = `${pos.height}px`;
    const shapeVars = computeHeaderShapeVars(st.shape, pos.width, pos.height, usesSvgCard(st), target.parent === null);
    for (const [k, val] of Object.entries(shapeVars)) el.style.setProperty(k, val);
    if (usesSvgCard(st)) {
      const oldSvg = el.querySelector('.node-shape-svg');
      if (oldSvg) {
        oldSvg.outerHTML = cardShapeSVG(st.shape, pos.width, pos.height, st, target.parent === null);
      }
    }
    const foldEl = el.querySelector('.fold-btn');
    if (foldEl) {
      foldEl.setAttribute('style', foldPosStyleFor(pos));
    }
  });
}


function fitView() {
  cancelCameraPanAnim();
  const vp = $('#viewport');
  if (!vp || !vp.getBoundingClientRect) return;
  const rect = vp.getBoundingClientRect();
  const entries = Object.values(positions);
  if (!entries.length) return;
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
  const vp = $('#viewport');
  const r = rootNode();
  const pos = r && positions[r.id];
  if (!vp || !pos) return;
  const rect = vp.getBoundingClientRect();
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

