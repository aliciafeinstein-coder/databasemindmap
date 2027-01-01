// ============================================================================
// DIMENSIONELLE — INTEGRATED SOURCE EXCERPTING, REFERENCING & ANNOTATION MODEL
// Unified source registry, precise visual-order/region locators, hierarchical
// searchable tags (hidden by default in workspace), bidirectional links, and
// cross-surface materialization (Pages, Mind Maps, Freeform Canvases, Databases).
// ============================================================================

const SOURCE_DEFAULT_APPEARANCE = Object.freeze({
  style: 'highlight',
  color: '#f4d769',
  opacity: 0.35,
  gap: 2,
  width: 1.4,
  pattern: 'solid'
});

const VALID_SOURCE_OUTCOMES = Object.freeze([
  'excerpt',
  'comment',
  'both',
  'highlight',
  'note',
  'reference',
  'link'
]);

const VALID_SOURCE_KINDS = Object.freeze([
  'textbook',
  'pdf',
  'website',
  'video',
  'image',
  'document'
]);

const SOURCE_KIND_LABELS = Object.freeze({
  textbook: 'Textbooks',
  pdf: 'PDFs',
  website: 'Websites',
  video: 'Videos',
  image: 'Images',
  document: 'Documents'
});

const SOURCE_KIND_SINGULAR = Object.freeze({
  textbook: 'Textbook',
  pdf: 'PDF',
  website: 'Website',
  video: 'Video',
  image: 'Image',
  document: 'Document'
});

const SOURCE_COVER_PALETTES = Object.freeze([
  '#2c3e50',
  '#344e41',
  '#5c3a21',
  '#4a3f55',
  '#2f4858',
  '#6b3a3a',
  '#3d405b',
  '#385144',
  '#524136',
  '#2d3748'
]);

function normalizeSourceKind(raw, fallback = 'pdf') {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'book' || s === 'books' || s === 'textbook' || s === 'textbooks' || s === 'publication') return 'textbook';
  if (s === 'pdf' || s === 'pdfs') return 'pdf';
  if (s === 'web' || s === 'website' || s === 'websites' || s === 'article' || s === 'articles' || s === 'link' || s === 'url') return 'website';
  if (s === 'video' || s === 'videos' || s === 'lecture') return 'video';
  if (s === 'image' || s === 'images' || s === 'diagram' || s === 'photo') return 'image';
  if (s === 'doc' || s === 'document' || s === 'documents' || s === 'text' || s === 'note' || s === 'markdown') return 'document';
  return VALID_SOURCE_KINDS.includes(fallback) ? fallback : 'pdf';
}

function parseSourceDomain(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s || s.startsWith('idb://') || s.startsWith('data:') || s.startsWith('blob:') || s.startsWith('/')) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return u.hostname.replace(/^www\./i, '');
  } catch (_) {
    return '';
  }
}

function extractVideoEmbedInfo(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
      let vid = '';
      if (host === 'youtu.be') vid = u.pathname.replace(/^\//, '').split('/')[0];
      else if (u.pathname.startsWith('/embed/')) vid = u.pathname.split('/')[2] || '';
      else if (u.pathname.startsWith('/shorts/')) vid = u.pathname.split('/')[2] || '';
      else vid = u.searchParams.get('v') || '';
      if (vid) {
        return {
          provider: 'youtube',
          videoId: vid,
          embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(vid)}`,
          thumbUrl: `https://i.ytimg.com/vi/${encodeURIComponent(vid)}/hqdefault.jpg`
        };
      }
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const m = u.pathname.match(/\/(\d+)/);
      if (m && m[1]) {
        return {
          provider: 'vimeo',
          videoId: m[1],
          embedUrl: `https://player.vimeo.com/video/${m[1]}`,
          thumbUrl: ''
        };
      }
    }
  } catch (_) {}
  return null;
}

function inferSourceKindFromUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return 'website';
  if (extractVideoEmbedInfo(s)) return 'video';
  if (/\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(s)) return 'video';
  if (/\.pdf(\?|$)/i.test(s)) return 'pdf';
  if (/\.(png|jpe?g|webp|gif|svg|avif)(\?|$)/i.test(s)) return 'image';
  if (/\.(md|txt|rtf|docx?|epub)(\?|$)/i.test(s)) return 'document';
  return 'website';
}

function pickSourceCoverColor(seedStr = '') {
  const str = String(seedStr || 'source');
  let h = 0;
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return SOURCE_COVER_PALETTES[Math.abs(h) % SOURCE_COVER_PALETTES.length];
}

function formatSourceTimeSec(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function normalizeHierarchicalTag(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  const parts = s
    .split('/')
    .map(seg => seg.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (!parts.length) return '';
  return parts.join('/').slice(0, 120);
}

function normalizeTagList(arr) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of arr) {
    const clean = normalizeHierarchicalTag(raw);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function matchesHierarchicalTagFilter(itemTags, selectedPath) {
  const filter = normalizeHierarchicalTag(selectedPath);
  if (!filter) return true;
  const fLow = filter.toLowerCase();
  const prefix = `${fLow}/`;
  const list = Array.isArray(itemTags) ? itemTags : [];
  return list.some(t => {
    const tl = normalizeHierarchicalTag(t).toLowerCase();
    return tl === fLow || tl.startsWith(prefix);
  });
}

function buildTagHierarchyTree(tagCountsMapOrList) {
  const entries = [];
  if (tagCountsMapOrList instanceof Map) {
    tagCountsMapOrList.forEach((count, tag) => entries.push({ tag, count: Number(count) || 0 }));
  } else if (Array.isArray(tagCountsMapOrList)) {
    for (const item of tagCountsMapOrList) {
      if (typeof item === 'string') entries.push({ tag: item, count: 1 });
      else if (item && item.tag) entries.push({ tag: item.tag, count: Number(item.count) || 1 });
    }
  }
  const root = { segment: '', fullPath: '', directCount: 0, totalCount: 0, children: [] };
  const nodeIndex = new Map([['', root]]);
  for (const { tag, count } of entries) {
    const norm = normalizeHierarchicalTag(tag);
    if (!norm) continue;
    const segs = norm.split('/');
    let parentPath = '';
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const fullPath = parentPath ? `${parentPath}/${seg}` : seg;
      const key = fullPath.toLowerCase();
      let treeNode = nodeIndex.get(key);
      if (!treeNode) {
        treeNode = { segment: seg, fullPath, directCount: 0, totalCount: 0, children: [] };
        nodeIndex.set(key, treeNode);
        const parentNode = nodeIndex.get(parentPath.toLowerCase()) || root;
        parentNode.children.push(treeNode);
      }
      treeNode.totalCount += count;
      if (i === segs.length - 1) treeNode.directCount += count;
      parentPath = fullPath;
    }
  }
  const sortTree = n => {
    n.children.sort((a, b) => a.segment.localeCompare(b.segment));
    n.children.forEach(sortTree);
  };
  sortTree(root);
  return root.children;
}

function normalizeSourceRect(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const x = Number(raw.x);
  const y = Number(raw.y);
  const w = Number(raw.w);
  const h = Number(raw.h);
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
    w: Math.max(0.001, Math.min(1, w)),
    h: Math.max(0.001, Math.min(1, h))
  };
}

function normalizeSourceLocator(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const page = Math.max(1, Math.floor(Number(raw.page) || 1));
  const pageEnd = Math.max(page, Math.floor(Number(raw.pageEnd) || page));
  const out = { page, pageEnd };
  if (typeof raw.quote === 'string' && raw.quote.trim()) {
    out.quote = raw.quote.slice(0, 12000);
  }
  if (Number.isFinite(Number(raw.timeSec)) && Number(raw.timeSec) >= 0) {
    out.timeSec = Math.floor(Number(raw.timeSec));
  }
  if (typeof raw.section === 'string' && raw.section.trim()) {
    out.section = raw.section.trim().slice(0, 160);
  }
  if (raw.rect) {
    const cleanRect = normalizeSourceRect(raw.rect);
    if (cleanRect) out.rect = cleanRect;
  }
  if (raw.lines18 && typeof raw.lines18 === 'object' && !Array.isArray(raw.lines18)) {
    const cleanLines = {};
    let hasAny = false;
    for (const [pageKey, group] of Object.entries(raw.lines18)) {
      const pNum = Math.max(1, Math.floor(Number(pageKey) || 0));
      if (!pNum || !group || !Array.isArray(group.rows)) continue;
      const rows = group.rows
        .map(row => {
          const rect = normalizeSourceRect(row);
          if (!rect) return null;
          const next = { ...rect };
          if (row.special28) next.special28 = true;
          if (row.region === 'body' || row.region === 'label') next.region = row.region;
          return next;
        })
        .filter(Boolean);
      if (!rows.length) continue;
      cleanLines[pNum] = {
        rows,
        first: Math.max(0, Math.floor(Number(group.first) || 0)),
        last: Math.max(0, Math.floor(Number(group.last) || 0))
      };
      hasAny = true;
    }
    if (hasAny) out.lines18 = cleanLines;
  }
  if (raw.visual24 && typeof raw.visual24 === 'object') {
    const normAnchor = a => {
      if (!a || typeof a !== 'object') return null;
      const p = Math.max(1, Math.floor(Number(a.page) || 0));
      const offset = Math.max(0, Math.floor(Number(a.offset) || 0));
      const part = Math.max(0, Math.floor(Number(a.part) || 0));
      if (!p) return null;
      return { page: p, offset, part };
    };
    const start = normAnchor(raw.visual24.start);
    const end = normAnchor(raw.visual24.end);
    if (start && end) out.visual24 = { start, end };
  }
  return out;
}

function normalizeSourceAppearance(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const style = ['highlight', 'outline', 'glass'].includes(src.style) ? src.style : SOURCE_DEFAULT_APPEARANCE.style;
  const color = typeof src.color === 'string' && /^#[0-9a-f]{3,8}$/i.test(src.color.trim())
    ? src.color.trim()
    : SOURCE_DEFAULT_APPEARANCE.color;
  const opacity = Number.isFinite(Number(src.opacity))
    ? Math.max(0.08, Math.min(0.85, Number(src.opacity)))
    : SOURCE_DEFAULT_APPEARANCE.opacity;
  const gap = Number.isFinite(Number(src.gap))
    ? Math.max(0, Math.min(6, Number(src.gap)))
    : SOURCE_DEFAULT_APPEARANCE.gap;
  const width = Number.isFinite(Number(src.width))
    ? Math.max(0.6, Math.min(4, Number(src.width)))
    : SOURCE_DEFAULT_APPEARANCE.width;
  const pattern = ['solid', 'dashed', 'dotted'].includes(src.pattern) ? src.pattern : SOURCE_DEFAULT_APPEARANCE.pattern;
  return { style, color, opacity, gap, width, pattern };
}

function normalizeSourceFolder(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id.trim()
    ? raw.id.trim().slice(0, 96)
    : `sfld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const name = typeof raw.name === 'string' && raw.name.trim()
    ? raw.name.trim().slice(0, 80)
    : 'Untitled Folder';
  const parentId = typeof raw.parentId === 'string' && raw.parentId.trim() && raw.parentId.trim() !== id
    ? raw.parentId.trim()
    : null;
  return {
    id,
    name,
    parentId,
    color: typeof raw.color === 'string' && /^#[0-9a-f]{3,8}$/i.test(raw.color.trim()) ? raw.color.trim() : '',
    createdAt: Number(raw.createdAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

function ensureSourceFolders(list) {
  const cleaned = Array.isArray(list) ? list.map(normalizeSourceFolder).filter(Boolean) : [];
  const seen = new Set();
  const out = [];
  for (const f of cleaned) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    out.push(f);
  }
  const byId = new Map(out.map(f => [f.id, f]));
  for (const f of out) {
    if (f.parentId && !byId.has(f.parentId)) f.parentId = null;
    let cur = f.parentId;
    const visited = new Set([f.id]);
    while (cur) {
      if (visited.has(cur)) { f.parentId = null; break; }
      visited.add(cur);
      const p = byId.get(cur);
      cur = p ? p.parentId : null;
    }
  }
  return out;
}

function normalizeSourceRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawUrl = typeof raw.url === 'string' ? raw.url.trim() : '';
  const mediaRef = typeof raw.mediaRef === 'string' && raw.mediaRef.trim()
    ? raw.mediaRef.trim()
    : rawUrl;
  const kind = normalizeSourceKind(raw.kind, rawUrl ? inferSourceKindFromUrl(rawUrl) : 'pdf');
  const contentText = typeof raw.contentText === 'string' ? raw.contentText.slice(0, 200000) : '';
  if (!mediaRef && kind !== 'document') return null;
  const id = typeof raw.id === 'string' && raw.id.trim()
    ? raw.id.trim().slice(0, 96)
    : `src_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const url = rawUrl || (/^https?:\/\//i.test(mediaRef) ? mediaRef : '');
  const domain = typeof raw.domain === 'string' && raw.domain.trim()
    ? raw.domain.trim().slice(0, 120)
    : parseSourceDomain(url);
  const defaultTitle = domain || `${SOURCE_KIND_SINGULAR[kind] || 'Source'} Source`;
  const title = String(raw.title || defaultTitle).trim().slice(0, 180) || 'Source';
  const projectIds = Array.isArray(raw.projectIds)
    ? Array.from(new Set(raw.projectIds.map(p => String(p || '').trim()).filter(Boolean)))
    : [];
  const yearNum = Number(raw.year);
  const year = Number.isFinite(yearNum) && yearNum >= 1000 && yearNum <= 2200 ? Math.floor(yearNum) : null;
  return {
    id,
    title,
    kind,
    mediaRef: mediaRef || `doc://${id}`,
    url,
    domain,
    author: typeof raw.author === 'string' ? raw.author.trim().slice(0, 160) : '',
    year,
    publisher: typeof raw.publisher === 'string' ? raw.publisher.trim().slice(0, 160) : '',
    isbn: typeof raw.isbn === 'string' ? raw.isbn.trim().slice(0, 48) : '',
    description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 2000) : '',
    notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 12000) : '',
    contentText,
    coverSrc: typeof raw.coverSrc === 'string' && raw.coverSrc.trim() ? raw.coverSrc.trim() : '',
    coverColor: typeof raw.coverColor === 'string' && /^#[0-9a-f]{3,8}$/i.test(raw.coverColor.trim())
      ? raw.coverColor.trim()
      : pickSourceCoverColor(title),
    folderId: typeof raw.folderId === 'string' && raw.folderId.trim() ? raw.folderId.trim() : null,
    projectIds,
    tags: normalizeTagList(raw.tags),
    duration: Math.max(0, Math.floor(Number(raw.duration) || 0)),
    mimeType: typeof raw.mimeType === 'string' ? raw.mimeType.trim().slice(0, 96) : '',
    libraryItemId: typeof raw.libraryItemId === 'string' && raw.libraryItemId.trim() ? raw.libraryItemId.trim() : '',
    pageCount: Math.max(1, Math.floor(Number(raw.pageCount) || 1)),
    fileSize: Math.max(0, Number(raw.fileSize) || 0),
    lastPage: Math.max(1, Math.floor(Number(raw.lastPage) || 1)),
    lastScale: Number.isFinite(Number(raw.lastScale)) ? Math.max(0.5, Math.min(3, Number(raw.lastScale))) : 1.15,
    addedAt: Number(raw.addedAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

function normalizeSourceMarkTarget(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const mapId = typeof raw.mapId === 'string' ? raw.mapId.trim() : '';
  const nodeId = typeof raw.nodeId === 'string' ? raw.nodeId.trim() : '';
  if (!nodeId) return null;
  return {
    mapId,
    nodeId,
    kind: raw.kind === 'excerpt' ? 'excerpt' : 'reference'
  };
}

function normalizeSourceMark(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const sourceId = typeof raw.sourceId === 'string' && raw.sourceId.trim()
    ? raw.sourceId.trim()
    : (typeof raw.original === 'string' && raw.original.trim() ? raw.original.trim() : '');
  const loc = normalizeSourceLocator(raw.loc);
  if (!sourceId || !loc) return null;
  const id = typeof raw.id === 'string' && raw.id.trim()
    ? raw.id.trim().slice(0, 96)
    : `mk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const excerptType = raw.excerptType === 'image' ? 'image' : 'text';
  const outcome = VALID_SOURCE_OUTCOMES.includes(raw.outcome) ? raw.outcome : 'excerpt';
  const targets = [];
  const seenTargets = new Set();
  if (Array.isArray(raw.targets)) {
    for (const t of raw.targets) {
      const clean = normalizeSourceMarkTarget(t);
      if (!clean) continue;
      const key = `${clean.mapId}::${clean.nodeId}::${clean.kind}`;
      if (seenTargets.has(key)) continue;
      seenTargets.add(key);
      targets.push(clean);
    }
  }
  let projectIds = [];
  if (Array.isArray(raw.projectIds)) {
    projectIds = Array.from(new Set(raw.projectIds.map(p => String(p || '').trim()).filter(Boolean)));
  } else if (targets.length) {
    // Legacy backfill only from explicit node placements, never from parent source.projectIds
    projectIds = Array.from(new Set(targets.map(t => t.mapId).filter(Boolean)));
  }
  const inGlobalShelf = raw.inGlobalShelf !== false;
  const text = typeof raw.text === 'string' ? raw.text.slice(0, 12000) : (loc.quote || '');
  const title = typeof raw.title === 'string' && raw.title.trim()
    ? raw.title.trim().slice(0, 160)
    : (text ? text.replace(/\s+/g, ' ').slice(0, 72) : `Region · p. ${loc.page}`);
  return {
    id,
    kind: 'excerpt',
    sourceId,
    original: sourceId,
    excerptType,
    outcome,
    title,
    loc,
    text,
    image: typeof raw.image === 'string' && raw.image.trim() ? raw.image.trim() : null,
    comment: typeof raw.comment === 'string' ? raw.comment.slice(0, 6000) : '',
    tags: normalizeTagList(raw.tags),
    projectIds,
    inGlobalShelf,
    appearance18: normalizeSourceAppearance(raw.appearance18),
    hideHighlight18: Boolean(raw.hideHighlight18),
    targets,
    createdAt: Number(raw.createdAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

function normalizeNodeSourceExcerpt(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const sourceId = typeof raw.sourceId === 'string' ? raw.sourceId.trim() : '';
  const markId = typeof raw.markId === 'string' ? raw.markId.trim() : '';
  if (!sourceId && !markId) return null;
  const loc = normalizeSourceLocator(raw.loc || { page: raw.page || 1, pageEnd: raw.pageEnd || raw.page || 1, quote: raw.quote || '' });
  return {
    markId,
    sourceId,
    sourceTitle: String(raw.sourceTitle || 'Source').trim().slice(0, 180) || 'Source',
    page: loc ? loc.page : Math.max(1, Math.floor(Number(raw.page) || 1)),
    pageEnd: loc ? loc.pageEnd : Math.max(1, Math.floor(Number(raw.pageEnd || raw.page) || 1)),
    excerptType: raw.excerptType === 'image' ? 'image' : 'text',
    quote: typeof raw.quote === 'string' ? raw.quote.slice(0, 12000) : (loc?.quote || ''),
    loc,
    tags: normalizeTagList(raw.tags),
    showTags: Boolean(raw.showTags)
  };
}

function normalizeNodeSourceRef(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const sourceId = typeof raw.sourceId === 'string' ? raw.sourceId.trim() : '';
  const markId = typeof raw.markId === 'string' ? raw.markId.trim() : '';
  if (!sourceId && !markId) return null;
  const id = typeof raw.id === 'string' && raw.id.trim()
    ? raw.id.trim().slice(0, 96)
    : `sref_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const loc = normalizeSourceLocator(raw.loc || { page: raw.page || 1, pageEnd: raw.pageEnd || raw.page || 1, quote: raw.quote || '' });
  return {
    id,
    markId,
    sourceId,
    sourceTitle: String(raw.sourceTitle || 'Source').trim().slice(0, 180) || 'Source',
    page: loc ? loc.page : Math.max(1, Math.floor(Number(raw.page) || 1)),
    pageEnd: loc ? loc.pageEnd : Math.max(1, Math.floor(Number(raw.pageEnd || raw.page) || 1)),
    excerptType: raw.excerptType === 'image' ? 'image' : 'text',
    quote: typeof raw.quote === 'string' ? raw.quote.slice(0, 4000) : (loc?.quote || ''),
    comment: typeof raw.comment === 'string' ? raw.comment.slice(0, 2000) : '',
    loc,
    tags: normalizeTagList(raw.tags),
    ...(raw.fromExcerpt ? { fromExcerpt: true } : {}),
    ...(raw.origin === 'capture' ? { origin: 'capture' } : {}),
    createdAt: Number(raw.createdAt) || Date.now()
  };
}

function formatSourcePageLabel(page, pageEnd, kind = 'pdf', loc = null) {
  const locObj = (page && typeof page === 'object') ? page : (loc && typeof loc === 'object' ? loc : null);
  const resolvedKind = (page && typeof page === 'object' && typeof pageEnd === 'string') ? pageEnd : kind;
  if (resolvedKind === 'image') return 'Region';
  if (resolvedKind === 'video' || (locObj && locObj.timeSec != null && Number.isFinite(Number(locObj.timeSec)))) {
    const sec = locObj && locObj.timeSec != null ? locObj.timeSec : page;
    return `@ ${formatSourceTimeSec(sec ?? 0)}`;
  }
  if (resolvedKind === 'website') return (locObj && locObj.section) ? locObj.section : 'Web';
  if (resolvedKind === 'document') return (locObj && locObj.section) ? locObj.section : 'Excerpt';
  const rawP1 = locObj && locObj.page != null ? locObj.page : page;
  const rawP2 = locObj && locObj.pageEnd != null ? locObj.pageEnd : (page && typeof page === 'object' ? rawP1 : pageEnd);
  const p1 = Math.max(1, Math.floor(Number(rawP1) || 1));
  const p2 = Math.max(p1, Math.floor(Number(rawP2) || p1));
  return p2 > p1 ? `pp. ${p1}–${p2}` : `p. ${p1}`;
}

function normalizeExcerptOrderMap(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    const key = String(k || '').trim();
    if (!key || !Array.isArray(v)) continue;
    out[key] = Array.from(new Set(v.map(id => String(id || '').trim()).filter(Boolean)));
  }
  return out;
}

let sourcesStore = {
  version: 2,
  folders: [],
  sources: [],
  marks: [],
  hyperlinks: [],
  excerptOrder: {}
};

function loadSourcesStore() {
  try {
    if (typeof localStorage === 'undefined') return sourcesStore;
    const key = typeof SOURCES_STORAGE_KEY !== 'undefined' ? SOURCES_STORAGE_KEY : 'dimensionelle.sources.v1';
    const raw = localStorage.getItem(key);
    if (!raw) return sourcesStore;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const folders = ensureSourceFolders(parsed.folders);
      const validFolderIds = new Set(folders.map(f => f.id));
      const sources = Array.isArray(parsed.sources)
        ? parsed.sources.map(normalizeSourceRecord).filter(Boolean).map(s => {
            if (s.folderId && !validFolderIds.has(s.folderId)) s.folderId = null;
            return s;
          })
        : [];
      sourcesStore = {
        version: 2,
        folders,
        sources,
        marks: Array.isArray(parsed.marks) ? parsed.marks.map(normalizeSourceMark).filter(Boolean) : [],
        hyperlinks: Array.isArray(parsed.hyperlinks) ? parsed.hyperlinks.map(normalizeHyperlinkRecord).filter(Boolean) : [],
        excerptOrder: normalizeExcerptOrderMap(parsed.excerptOrder)
      };
    }
  } catch (_) {}
  return sourcesStore;
}

function getSourcesStoreData() {
  return {
    version: 2,
    updatedAt: Date.now(),
    folders: Array.isArray(sourcesStore.folders) ? sourcesStore.folders : [],
    sources: Array.isArray(sourcesStore.sources) ? sourcesStore.sources : [],
    marks: Array.isArray(sourcesStore.marks) ? sourcesStore.marks : [],
    hyperlinks: Array.isArray(sourcesStore.hyperlinks) ? sourcesStore.hyperlinks : [],
    excerptOrder: normalizeExcerptOrderMap(sourcesStore.excerptOrder)
  };
}

function notifySourcesChanged() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('dimensionelle:sources-changed'));
    } catch (_) {}
  }
}

function saveSourcesStore(opts = {}) {
  const payload = getSourcesStoreData();
  const key = typeof SOURCES_STORAGE_KEY !== 'undefined' ? SOURCES_STORAGE_KEY : 'dimensionelle.sources.v1';
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(payload));
    }
  } catch (_) {}
  if (typeof idbWriteStateBackup === 'function') {
    idbWriteStateBackup('sources', payload);
  }
  if (!opts.skipCloudNotify && typeof window !== 'undefined' && window.__mindspaceCloudSync && typeof window.__mindspaceCloudSync.scheduleBundle === 'function') {
    window.__mindspaceCloudSync.scheduleBundle('media_catalog');
  }
  if (!opts.silent) notifySourcesChanged();
  return payload;
}

function applySourcesStoreData(data, opts = {}) {
  if (!data || typeof data !== 'object') return false;
  const folders = ensureSourceFolders(data.folders);
  const validFolderIds = new Set(folders.map(f => f.id));
  const sources = Array.isArray(data.sources)
    ? data.sources.map(normalizeSourceRecord).filter(Boolean).map(s => {
        if (s.folderId && !validFolderIds.has(s.folderId)) s.folderId = null;
        return s;
      })
    : [];
  sourcesStore = {
    version: 2,
    folders,
    sources,
    marks: Array.isArray(data.marks) ? data.marks.map(normalizeSourceMark).filter(Boolean) : [],
    hyperlinks: Array.isArray(data.hyperlinks) ? data.hyperlinks.map(normalizeHyperlinkRecord).filter(Boolean) : [],
    excerptOrder: normalizeExcerptOrderMap(data.excerptOrder)
  };
  saveSourcesStore({ skipCloudNotify: Boolean(opts.skipCloudNotify), silent: Boolean(opts.silent) });
  if (typeof hydrateAllReferencedMediaBlobs === 'function') hydrateAllReferencedMediaBlobs();
  return true;
}

function getSources() {
  return Array.isArray(sourcesStore.sources) ? sourcesStore.sources : [];
}

function getSourceById(sourceId) {
  if (!sourceId) return null;
  return getSources().find(s => s.id === sourceId) || null;
}

function findSourceByMediaRef(mediaRef, libraryItemId = '') {
  const cleanRef = typeof mediaRef === 'string' ? mediaRef.trim() : '';
  const cleanLib = typeof libraryItemId === 'string' ? libraryItemId.trim() : '';
  if (!cleanRef && !cleanLib) return null;
  return getSources().find(s =>
    (cleanRef && (s.mediaRef === cleanRef || (s.url && s.url === cleanRef))) ||
    (cleanLib && s.libraryItemId && s.libraryItemId === cleanLib)
  ) || null;
}

function ensureSourceForMedia({
  mediaRef, title, kind = 'pdf', libraryItemId = '', pageCount = 1, fileSize = 0,
  url = '', author = '', year = null, publisher = '', description = '', notes = '',
  contentText = '', coverSrc = '', coverColor = '', folderId = null, projectIds = null,
  tags = [], duration = 0, mimeType = ''
} = {}) {
  const cleanRef = typeof mediaRef === 'string' && mediaRef.trim() ? mediaRef.trim() : String(url || '').trim();
  const normKind = normalizeSourceKind(kind, url ? inferSourceKindFromUrl(url) : 'pdf');
  if (!cleanRef && normKind !== 'document') return null;
  const existing = cleanRef ? findSourceByMediaRef(cleanRef, libraryItemId) : null;
  if (existing) {
    let dirty = false;
    if (title && (existing.title === 'PDF Source' || existing.title === 'Source') && title !== existing.title) {
      existing.title = String(title).trim().slice(0, 180);
      dirty = true;
    }
    if (libraryItemId && !existing.libraryItemId) {
      existing.libraryItemId = libraryItemId;
      dirty = true;
    }
    if (pageCount > 1 && existing.pageCount !== pageCount) {
      existing.pageCount = Math.max(1, Math.floor(pageCount));
      dirty = true;
    }
    if (Array.isArray(projectIds) && projectIds.length) {
      const nextP = Array.from(new Set([...(existing.projectIds || []), ...projectIds.filter(Boolean)]));
      if (nextP.length !== (existing.projectIds || []).length) {
        existing.projectIds = nextP;
        dirty = true;
      }
    }
    if (dirty) {
      existing.updatedAt = Date.now();
      saveSourcesStore();
    }
    return existing;
  }
  const cleanFolderId = (folderId && getSourceFolderById(folderId)) ? folderId : null;
  const created = normalizeSourceRecord({
    id: `src_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    title: title || parseSourceDomain(url) || `${SOURCE_KIND_SINGULAR[normKind] || 'PDF'} Source`,
    kind: normKind,
    mediaRef: cleanRef,
    url,
    author,
    year,
    publisher,
    description,
    notes,
    contentText,
    coverSrc,
    coverColor,
    folderId: cleanFolderId,
    projectIds: Array.isArray(projectIds) ? projectIds : [],
    tags,
    duration,
    mimeType,
    libraryItemId,
    pageCount,
    fileSize,
    addedAt: Date.now(),
    updatedAt: Date.now()
  });
  if (!created) return null;
  sourcesStore.sources.unshift(created);
  saveSourcesStore();
  return created;
}

function createExternalSource({
  url = '', title = '', kind = '', author = '', year = null, publisher = '',
  description = '', notes = '', contentText = '', coverSrc = '', coverColor = '',
  folderId = null, projectIds = [], tags = []
} = {}) {
  let cleanUrl = String(url || '').trim();
  if (cleanUrl && !/^https?:\/\//i.test(cleanUrl) && !cleanUrl.startsWith('idb://') && !cleanUrl.startsWith('/')) {
    cleanUrl = `https://${cleanUrl}`;
  }
  const inferred = kind ? normalizeSourceKind(kind) : (cleanUrl ? inferSourceKindFromUrl(cleanUrl) : 'document');
  let resolvedCover = coverSrc;
  if (!resolvedCover && inferred === 'video' && cleanUrl) {
    const vInfo = extractVideoEmbedInfo(cleanUrl);
    if (vInfo && vInfo.thumbUrl) resolvedCover = vInfo.thumbUrl;
  }
  return ensureSourceForMedia({
    mediaRef: cleanUrl || undefined,
    url: cleanUrl,
    title: title || parseSourceDomain(cleanUrl) || `${SOURCE_KIND_SINGULAR[inferred] || 'Resource'}`,
    kind: inferred,
    author,
    year,
    publisher,
    description,
    notes,
    contentText,
    coverSrc: resolvedCover,
    coverColor,
    folderId,
    projectIds,
    tags
  });
}

function updateSourceMeta(sourceId, patch = {}) {
  const src = getSourceById(sourceId);
  if (!src || !patch || typeof patch !== 'object') return null;
  if (typeof patch.title === 'string' && patch.title.trim()) src.title = patch.title.trim().slice(0, 180);
  if (typeof patch.kind === 'string' && patch.kind.trim()) src.kind = normalizeSourceKind(patch.kind, src.kind);
  if (typeof patch.url === 'string') {
    const u = patch.url.trim();
    src.url = u ? (/^https?:\/\//i.test(u) || u.startsWith('/') ? u : `https://${u}`) : '';
    src.domain = parseSourceDomain(src.url);
    if (src.url && !src.mediaRef.startsWith('idb://') && !src.mediaRef.startsWith('blob:')) {
      src.mediaRef = src.url;
    }
  }
  if (typeof patch.author === 'string') src.author = patch.author.trim().slice(0, 160);
  if (patch.year !== undefined) {
    const yn = Number(patch.year);
    src.year = Number.isFinite(yn) && yn >= 1000 && yn <= 2200 ? Math.floor(yn) : null;
  }
  if (typeof patch.publisher === 'string') src.publisher = patch.publisher.trim().slice(0, 160);
  if (typeof patch.isbn === 'string') src.isbn = patch.isbn.trim().slice(0, 48);
  if (typeof patch.description === 'string') src.description = patch.description.trim().slice(0, 2000);
  if (typeof patch.notes === 'string') src.notes = patch.notes.slice(0, 12000);
  if (typeof patch.contentText === 'string') src.contentText = patch.contentText.slice(0, 200000);
  if (typeof patch.coverSrc === 'string') src.coverSrc = patch.coverSrc.trim();
  if (typeof patch.coverColor === 'string' && /^#[0-9a-f]{3,8}$/i.test(patch.coverColor.trim())) {
    src.coverColor = patch.coverColor.trim();
  }
  if (patch.folderId !== undefined) {
    src.folderId = (patch.folderId && getSourceFolderById(patch.folderId)) ? patch.folderId : null;
  }
  if (Array.isArray(patch.projectIds)) {
    src.projectIds = Array.from(new Set(patch.projectIds.map(p => String(p || '').trim()).filter(Boolean)));
  }
  if (Array.isArray(patch.tags)) {
    src.tags = normalizeTagList(patch.tags);
  }
  if (Number.isFinite(Number(patch.duration)) && Number(patch.duration) >= 0) {
    src.duration = Math.floor(Number(patch.duration));
  }
  if (Number.isFinite(Number(patch.pageCount)) && Number(patch.pageCount) >= 1) src.pageCount = Math.floor(Number(patch.pageCount));
  if (Number.isFinite(Number(patch.lastPage)) && Number(patch.lastPage) >= 1) src.lastPage = Math.floor(Number(patch.lastPage));
  if (Number.isFinite(Number(patch.lastScale))) src.lastScale = Math.max(0.5, Math.min(3, Number(patch.lastScale)));
  if (typeof patch.mediaRef === 'string' && patch.mediaRef.trim()) src.mediaRef = patch.mediaRef.trim();
  if (typeof patch.libraryItemId === 'string') src.libraryItemId = patch.libraryItemId.trim();
  src.updatedAt = Date.now();
  saveSourcesStore();
  return src;
}

function deleteSourceRecord(sourceId) {
  const before = sourcesStore.sources.length;
  sourcesStore.sources = sourcesStore.sources.filter(s => s.id !== sourceId);
  sourcesStore.marks = sourcesStore.marks.filter(m => m.sourceId !== sourceId);
  if (sourcesStore.sources.length !== before) {
    saveSourcesStore();
    return true;
  }
  return false;
}

// ============================================================================
// SOURCE FOLDERS (UNLIMITED NESTING, INDEPENDENT OF MEDIA TYPE & PROJECTS)
// ============================================================================

function getSourceFolders() {
  if (!Array.isArray(sourcesStore.folders)) sourcesStore.folders = [];
  return sourcesStore.folders;
}

function getSourceFolderById(folderId) {
  if (!folderId) return null;
  return getSourceFolders().find(f => f && f.id === folderId) || null;
}

function getSourceFolderChildren(parentId = null) {
  const target = parentId || null;
  return getSourceFolders().filter(f => f && (f.parentId || null) === target);
}

function getSourceFolderPath(folderId) {
  const path = [];
  const visited = new Set();
  let cur = folderId ? getSourceFolderById(folderId) : null;
  while (cur && !visited.has(cur.id)) {
    visited.add(cur.id);
    path.unshift(cur);
    cur = cur.parentId ? getSourceFolderById(cur.parentId) : null;
  }
  return path;
}

function getSourceDescendantFolderIds(folderId) {
  const out = new Set();
  if (!folderId) return out;
  const stack = [folderId];
  while (stack.length) {
    const cur = stack.pop();
    if (!cur || out.has(cur)) continue;
    out.add(cur);
    for (const child of getSourceFolderChildren(cur)) {
      if (!out.has(child.id)) stack.push(child.id);
    }
  }
  return out;
}

function createSourceFolder(name, parentId = null, opts = {}) {
  const cleanName = String(name || '').trim().slice(0, 80);
  if (!cleanName) return null;
  const cleanParent = (parentId && getSourceFolderById(parentId)) ? parentId : null;
  const folder = normalizeSourceFolder({
    id: `sfld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    parentId: cleanParent,
    color: opts.color || '',
    createdAt: Date.now(),
    updatedAt: Date.now()
  });
  if (!folder) return null;
  getSourceFolders().push(folder);
  saveSourcesStore();
  return folder;
}

function renameSourceFolder(folderId, nextName) {
  const f = getSourceFolderById(folderId);
  const clean = String(nextName || '').trim().slice(0, 80);
  if (!f || !clean) return false;
  f.name = clean;
  f.updatedAt = Date.now();
  saveSourcesStore();
  return true;
}

function moveSourceFolder(folderId, newParentId = null) {
  const f = getSourceFolderById(folderId);
  if (!f) return false;
  const targetParent = (newParentId && getSourceFolderById(newParentId)) ? newParentId : null;
  if (targetParent === f.id) return false;
  if (targetParent && getSourceDescendantFolderIds(f.id).has(targetParent)) return false;
  f.parentId = targetParent;
  f.updatedAt = Date.now();
  saveSourcesStore();
  return true;
}

function deleteSourceFolder(folderId) {
  const f = getSourceFolderById(folderId);
  if (!f) return false;
  const fallbackParent = f.parentId || null;
  for (const child of getSourceFolders()) {
    if (child && child.parentId === f.id) child.parentId = fallbackParent;
  }
  for (const src of getSources()) {
    if (src && src.folderId === f.id) src.folderId = fallbackParent;
  }
  sourcesStore.folders = getSourceFolders().filter(x => x && x.id !== f.id);
  saveSourcesStore();
  return true;
}

function moveSourceToFolder(sourceId, folderId = null) {
  const src = getSourceById(sourceId);
  if (!src) return false;
  src.folderId = (folderId && getSourceFolderById(folderId)) ? folderId : null;
  src.updatedAt = Date.now();
  saveSourcesStore();
  return true;
}

function countSourcesInFolder(folderId, { recursive = true, projectId = null } = {}) {
  const allowed = folderId
    ? (recursive ? getSourceDescendantFolderIds(folderId) : new Set([folderId]))
    : null;
  return getSources().filter(s => {
    if (projectId && !(Array.isArray(s.projectIds) && s.projectIds.includes(projectId))) return false;
    if (!allowed) return true;
    return Boolean(s.folderId && allowed.has(s.folderId));
  }).length;
}

// ============================================================================
// MANY-TO-MANY PROJECT ASSOCIATION (ZERO FILE DUPLICATION)
// ============================================================================

function associateSourceWithProject(sourceId, projectId) {
  const src = getSourceById(sourceId);
  const pid = String(projectId || '').trim();
  if (!src || !pid) return false;
  if (!Array.isArray(src.projectIds)) src.projectIds = [];
  if (!src.projectIds.includes(pid)) {
    src.projectIds.push(pid);
    src.updatedAt = Date.now();
    saveSourcesStore();
  }
  return true;
}

function dissociateSourceFromProject(sourceId, projectId) {
  const src = getSourceById(sourceId);
  const pid = String(projectId || '').trim();
  if (!src || !pid || !Array.isArray(src.projectIds)) return false;
  const before = src.projectIds.length;
  src.projectIds = src.projectIds.filter(id => id !== pid);
  if (src.projectIds.length !== before) {
    src.updatedAt = Date.now();
    saveSourcesStore();
    return true;
  }
  return false;
}

function setSourceProjects(sourceId, projectIds = []) {
  const src = getSourceById(sourceId);
  if (!src) return false;
  src.projectIds = Array.from(new Set((Array.isArray(projectIds) ? projectIds : []).map(p => String(p || '').trim()).filter(Boolean)));
  src.updatedAt = Date.now();
  saveSourcesStore();
  return true;
}

function getSourcesForProject(projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) return [];
  return getSources().filter(s => Array.isArray(s.projectIds) && s.projectIds.includes(pid));
}

function getAllSourceAndMarkTagsWithCounts(opts = {}) {
  const counts = new Map();
  const projectId = opts.projectId || null;
  const allowedSources = projectId ? new Set(getSourcesForProject(projectId).map(s => s.id)) : null;
  for (const s of getSources()) {
    if (allowedSources && !allowedSources.has(s.id)) continue;
    for (const tag of (s.tags || [])) {
      const norm = normalizeHierarchicalTag(tag);
      if (!norm) continue;
      counts.set(norm, (counts.get(norm) || 0) + 1);
    }
  }
  for (const mk of getSourceMarks()) {
    if (allowedSources && !allowedSources.has(mk.sourceId)) continue;
    for (const tag of (mk.tags || [])) {
      const norm = normalizeHierarchicalTag(tag);
      if (!norm) continue;
      counts.set(norm, (counts.get(norm) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

// ============================================================================
// UNIFIED QUERY, FILTERING, GROUPING & SORTING ENGINE (INDEPENDENT OF VIEW)
// ============================================================================

function getProjectNameById(projectId) {
  if (!projectId) return 'Unassigned';
  if (typeof library !== 'undefined' && library && Array.isArray(library.maps)) {
    const m = library.maps.find(x => x && x.id === projectId);
    if (m && m.name) return m.name;
  }
  return projectId;
}

function querySourceLibrary({
  projectId = null,
  folderId = null,
  includeSubfolders = true,
  mediaType = 'all',
  kind = 'all',
  tagPath = '',
  query = '',
  groupBy = 'none',
  sortBy = 'recent',
  sortDir = 'desc'
} = {}) {
  const term = String(query || '').trim().toLowerCase();
  const effMediaType = (mediaType && mediaType !== 'all') ? mediaType : (kind || 'all');
  const rootOnly = folderId === '__root__';
  const allowedFolders = (!rootOnly && folderId)
    ? (includeSubfolders ? getSourceDescendantFolderIds(folderId) : new Set([folderId]))
    : null;
  const allMarks = getSourceMarks();
  const marksBySource = new Map();
  for (const mk of allMarks) {
    if (!marksBySource.has(mk.sourceId)) marksBySource.set(mk.sourceId, []);
    marksBySource.get(mk.sourceId).push(mk);
  }

  let list = getSources().filter(src => {
    if (projectId) {
      if (projectId === '__unassigned__') {
        if (Array.isArray(src.projectIds) && src.projectIds.length > 0) return false;
      } else if (!(Array.isArray(src.projectIds) && src.projectIds.includes(projectId))) {
        return false;
      }
    }
    if (rootOnly) {
      if (src.folderId) return false;
    } else if (allowedFolders) {
      if (!src.folderId || !allowedFolders.has(src.folderId)) return false;
    }
    if (effMediaType && effMediaType !== 'all') {
      if (src.kind !== normalizeSourceKind(effMediaType, effMediaType)) return false;
    }
    const sMarks = marksBySource.get(src.id) || [];
    if (tagPath) {
      const combinedTags = [...(src.tags || [])];
      for (const mk of sMarks) if (Array.isArray(mk.tags)) combinedTags.push(...mk.tags);
      if (!matchesHierarchicalTagFilter(combinedTags, tagPath)) return false;
    }
    if (term) {
      const fPath = src.folderId ? getSourceFolderPath(src.folderId).map(f => f.name).join(' ') : '';
      const pNames = (src.projectIds || []).map(getProjectNameById).join(' ');
      const markHay = sMarks.map(m => `${m.title || ''} ${m.text || ''} ${m.comment || ''} ${(m.tags || []).join(' ')}`).join(' ');
      const hay = [
        src.title,
        src.author,
        src.year || '',
        src.publisher,
        src.domain,
        src.url,
        src.description,
        src.notes,
        SOURCE_KIND_LABELS[src.kind] || src.kind,
        fPath,
        pNames,
        ...(src.tags || []),
        markHay
      ].join(' ').toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  const dir = sortDir === 'asc' ? 1 : -1;
  list.sort((a, b) => {
    switch (sortBy) {
      case 'title':
        return a.title.localeCompare(b.title) * (sortDir === 'desc' ? -1 : 1);
      case 'author':
        return (a.author || 'zzz').localeCompare(b.author || 'zzz') * (sortDir === 'desc' ? -1 : 1) || a.title.localeCompare(b.title);
      case 'year': {
        const ya = a.year || 0;
        const yb = b.year || 0;
        return (ya - yb) * dir || a.title.localeCompare(b.title);
      }
      case 'excerpts': {
        const ca = (marksBySource.get(a.id) || []).length;
        const cb = (marksBySource.get(b.id) || []).length;
        return (ca - cb) * dir || a.title.localeCompare(b.title);
      }
      case 'media': {
        const ia = VALID_SOURCE_KINDS.indexOf(a.kind);
        const ib = VALID_SOURCE_KINDS.indexOf(b.kind);
        return (ia - ib) * (sortDir === 'desc' ? -1 : 1) || a.title.localeCompare(b.title);
      }
      case 'recent':
      default:
        return ((Number(a.updatedAt) || Number(a.addedAt) || 0) - (Number(b.updatedAt) || Number(b.addedAt) || 0)) * dir;
    }
  });

  const groups = [];
  if (!groupBy || groupBy === 'none') {
    groups.push({ key: 'all', label: '', items: list });
  } else {
    const map = new Map();
    const pushTo = (key, label, item, order = 0) => {
      if (!map.has(key)) map.set(key, { key, label, items: [], order });
      map.get(key).items.push(item);
    };
    for (const src of list) {
      if (groupBy === 'media') {
        const k = src.kind || 'pdf';
        pushTo(k, SOURCE_KIND_LABELS[k] || k, src, VALID_SOURCE_KINDS.indexOf(k));
      } else if (groupBy === 'folder') {
        const fPath = src.folderId ? getSourceFolderPath(src.folderId).map(f => f.name).join(' / ') : 'Unfiled';
        pushTo(src.folderId || '__unfiled__', fPath, src, src.folderId ? 0 : 999);
      } else if (groupBy === 'project') {
        const pids = Array.isArray(src.projectIds) && src.projectIds.length ? src.projectIds : ['__unassigned__'];
        for (const pid of pids) {
          pushTo(pid, pid === '__unassigned__' ? 'Unassigned' : getProjectNameById(pid), src, pid === '__unassigned__' ? 999 : 0);
        }
      } else if (groupBy === 'author') {
        const a = src.author || 'Unknown Author';
        pushTo(a.toLowerCase(), a, src, src.author ? 0 : 999);
      } else if (groupBy === 'year') {
        const y = src.year ? String(src.year) : 'No Year';
        pushTo(y, y, src, src.year ? -src.year : 9999);
      } else if (groupBy === 'tag') {
        const sTags = Array.isArray(src.tags) && src.tags.length ? src.tags : ['__untagged__'];
        for (const t of sTags) {
          pushTo(t.toLowerCase(), t === '__untagged__' ? 'Untagged' : t, src, t === '__untagged__' ? 999 : 0);
        }
      }
    }
    const sortedGroups = Array.from(map.values()).sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
    groups.push(...sortedGroups);
  }

  return {
    items: list,
    groups,
    marksBySource
  };
}

function getUsedExcerptIdsForProject(projectId = '') {
  const used = new Set();
  const pid = String(projectId || '').trim();
  const activeId = (typeof activeMap === 'function' ? activeMap()?.id : (typeof library !== 'undefined' && library ? library.activeId : '')) || '';
  const targetId = pid || activeId;
  let scanNodes = null;
  if (targetId && targetId === activeId && typeof nodes !== 'undefined' && Array.isArray(nodes)) {
    scanNodes = nodes;
  } else if (targetId && typeof library !== 'undefined' && library && Array.isArray(library.maps)) {
    const m = library.maps.find(x => x && x.id === targetId);
    if (m && Array.isArray(m.nodes)) scanNodes = m.nodes;
    else if (!activeId && typeof nodes !== 'undefined' && Array.isArray(nodes)) scanNodes = nodes;
  } else if (typeof nodes !== 'undefined' && Array.isArray(nodes)) {
    scanNodes = nodes;
  }
  if (!Array.isArray(scanNodes)) return used;
  for (const n of scanNodes) {
    if (!n || typeof n !== 'object') continue;
    if (n.sourceExcerpt && n.sourceExcerpt.markId) used.add(n.sourceExcerpt.markId);
    if (Array.isArray(n.sourceRefs)) {
      for (const r of n.sourceRefs) {
        if (r && r.markId) used.add(r.markId);
      }
    }
  }
  return used;
}

function isExcerptUsedInProject(markId, projectId = '') {
  if (!markId) return false;
  return getUsedExcerptIdsForProject(projectId).has(markId);
}

function extractMarkVisualPosition(mark) {
  const loc = mark?.loc || {};
  const page = Math.max(1, Math.floor(Number(loc.page) || 1));
  if (loc.timeSec != null && Number.isFinite(Number(loc.timeSec))) {
    return { page, isTime: true, timeSec: Number(loc.timeSec), hasCoords: false, y: 0, x: 0, vPage: null, vOffset: null, vPart: null };
  }
  const vStart = loc.visual24?.start || null;
  const vPage = vStart && Number.isFinite(Number(vStart.page)) ? Number(vStart.page) : null;
  const vOffset = vStart && Number.isFinite(Number(vStart.offset)) ? Number(vStart.offset) : null;
  const vPart = vStart && Number.isFinite(Number(vStart.part)) ? Number(vStart.part) : null;

  let y = null;
  let x = null;
  if (loc.lines18 && typeof loc.lines18 === 'object') {
    const pageEntry = loc.lines18[String(page)] || loc.lines18[page] || Object.values(loc.lines18)[0];
    const rows = Array.isArray(pageEntry?.rows) ? pageEntry.rows : [];
    for (const r of rows) {
      if (Array.isArray(r) && r.length >= 2) {
        const rx = Number(r[0]);
        const ry = Number(r[1]);
        if (Number.isFinite(rx) && Number.isFinite(ry)) {
          if (y === null || ry < y - 0.008 || (Math.abs(ry - y) <= 0.008 && rx < x)) {
            y = ry;
            x = rx;
          }
        }
      }
    }
  }
  if (y === null && loc.rect && typeof loc.rect === 'object') {
    const rx = Number(loc.rect.x);
    const ry = Number(loc.rect.y);
    if (Number.isFinite(rx) && Number.isFinite(ry)) {
      x = rx;
      y = ry;
    }
  }
  return {
    page,
    isTime: false,
    timeSec: null,
    hasCoords: y !== null && x !== null,
    y: y === null ? Number.POSITIVE_INFINITY : y,
    x: x === null ? Number.POSITIVE_INFINITY : x,
    vPage,
    vOffset,
    vPart
  };
}

function compareMarkSourceOrder(entryA, entryB, { includeSourceTitle = true } = {}) {
  const ma = entryA?.mark || entryA;
  const mb = entryB?.mark || entryB;
  const sa = entryA?.source || getSourceById(ma?.sourceId);
  const sb = entryB?.source || getSourceById(mb?.sourceId);
  if (includeSourceTitle) {
    const titleCmp = String(sa?.title || '').localeCompare(String(sb?.title || ''));
    if (titleCmp !== 0) return titleCmp;
  }
  const pa = extractMarkVisualPosition(ma);
  const pb = extractMarkVisualPosition(mb);
  if (pa.isTime && pb.isTime && pa.timeSec !== pb.timeSec) {
    return pa.timeSec - pb.timeSec;
  }
  if (pa.page !== pb.page) return pa.page - pb.page;
  // Within the same page, prefer visual top-to-bottom, left-to-right reading order
  if (pa.hasCoords && pb.hasCoords) {
    if (Math.abs(pa.y - pb.y) > 0.012) return pa.y - pb.y;
    if (Math.abs(pa.x - pb.x) > 0.004) return pa.x - pb.x;
  }
  if (pa.vOffset !== null && pb.vOffset !== null) {
    if (pa.vPage !== pb.vPage) return (pa.vPage || 0) - (pb.vPage || 0);
    if (pa.vOffset !== pb.vOffset) return pa.vOffset - pb.vOffset;
    if (pa.vPart !== pb.vPart) return (pa.vPart || 0) - (pb.vPart || 0);
  }
  if (pa.hasCoords !== pb.hasCoords) return pa.hasCoords ? -1 : 1;
  return (Number(ma?.createdAt) || 0) - (Number(mb?.createdAt) || 0) || String(ma?.id || '').localeCompare(String(mb?.id || ''));
}

function getExcerptCustomOrder(scopeKey = 'global') {
  const key = String(scopeKey || 'global').trim() || 'global';
  if (!sourcesStore.excerptOrder || typeof sourcesStore.excerptOrder !== 'object') {
    sourcesStore.excerptOrder = {};
  }
  return Array.isArray(sourcesStore.excerptOrder[key]) ? sourcesStore.excerptOrder[key] : [];
}

function setExcerptCustomOrder(scopeKey = 'global', orderedMarkIds = [], opts = {}) {
  const key = String(scopeKey || 'global').trim() || 'global';
  if (!sourcesStore.excerptOrder || typeof sourcesStore.excerptOrder !== 'object') {
    sourcesStore.excerptOrder = {};
  }
  sourcesStore.excerptOrder[key] = Array.from(new Set(
    (Array.isArray(orderedMarkIds) ? orderedMarkIds : []).map(id => String(id || '').trim()).filter(Boolean)
  ));
  saveSourcesStore({ silent: Boolean(opts.silent) });
  return sourcesStore.excerptOrder[key];
}

function reorderExcerptInCustomOrder(scopeKey = 'global', movedMarkId, targetMarkId, placeAfter = false, visibleIds = null) {
  if (!movedMarkId || !targetMarkId || movedMarkId === targetMarkId) return false;
  const key = String(scopeKey || 'global').trim() || 'global';
  const existing = getExcerptCustomOrder(key);
  const seed = Array.isArray(visibleIds) && visibleIds.length ? visibleIds : getSourceMarks().map(m => m.id);
  const combined = Array.from(new Set([...existing, ...seed]));
  const filtered = combined.filter(id => id !== movedMarkId);
  const targetIdx = filtered.indexOf(targetMarkId);
  if (targetIdx < 0) return false;
  filtered.splice(placeAfter ? targetIdx + 1 : targetIdx, 0, movedMarkId);
  setExcerptCustomOrder(key, filtered);
  return true;
}

function associateExcerptWithProject(markId, projectId, opts = {}) {
  const mk = getSourceMarkById(markId);
  const pid = String(projectId || '').trim();
  if (!mk || !pid) return false;
  if (!Array.isArray(mk.projectIds)) mk.projectIds = [];
  if (!mk.projectIds.includes(pid)) {
    mk.projectIds.push(pid);
    mk.updatedAt = Date.now();
    saveSourcesStore({ silent: Boolean(opts.silent) });
    return true;
  }
  return false;
}

function dissociateExcerptFromProject(markId, projectId, opts = {}) {
  const mk = getSourceMarkById(markId);
  const pid = String(projectId || '').trim();
  if (!mk || !pid || !Array.isArray(mk.projectIds)) return false;
  const before = mk.projectIds.length;
  mk.projectIds = mk.projectIds.filter(id => id !== pid);
  if (mk.projectIds.length !== before) {
    mk.updatedAt = Date.now();
    saveSourcesStore({ silent: Boolean(opts.silent) });
    return true;
  }
  return false;
}

function setExcerptProjects(markId, projectIds = [], opts = {}) {
  const mk = getSourceMarkById(markId);
  if (!mk) return false;
  const clean = Array.from(new Set((Array.isArray(projectIds) ? projectIds : []).map(p => String(p || '').trim()).filter(Boolean)));
  mk.projectIds = clean;
  mk.updatedAt = Date.now();
  saveSourcesStore({ silent: Boolean(opts.silent) });
  return true;
}

function getExcerptsForProject(projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) return [];
  return getSourceMarks().filter(mk => Array.isArray(mk.projectIds) && mk.projectIds.includes(pid));
}

function querySourceExcerpts({
  projectId = null,
  inGlobalShelfOnly = false,
  sourceId = '',
  folderId = null,
  includeSubfolders = true,
  mediaType = 'all',
  kind = 'all',
  excerptType = 'all',
  tagPath = '',
  usage = 'all',
  usageProjectId = '',
  query = '',
  outcome = 'all',
  groupBy = 'none',
  subgroupByType = false,
  sortBy = 'source-order',
  sortDir = '',
  customOrderScope = ''
} = {}) {
  const term = String(query || '').trim().toLowerCase();
  const effMediaType = (mediaType && mediaType !== 'all') ? mediaType : (kind || 'all');
  const cleanSourceId = String(sourceId || '').trim();
  const rootOnly = folderId === '__root__';
  const allowedFolders = (!rootOnly && folderId)
    ? (includeSubfolders ? getSourceDescendantFolderIds(folderId) : new Set([folderId]))
    : null;
  const sourceById = new Map(getSources().map(s => [s.id, s]));
  const effUsageProjId = String(
    usageProjectId || (projectId && projectId !== '__unassigned__' ? projectId : '') || (typeof activeMap === 'function' ? activeMap()?.id || '' : '')
  ).trim();
  const usedIds = getUsedExcerptIdsForProject(effUsageProjId);

  let items = getSourceMarks().map(mk => ({
    mark: mk,
    source: sourceById.get(mk.sourceId) || null,
    used: usedIds.has(mk.id)
  })).filter(({ mark, source, used }) => {
    if (inGlobalShelfOnly && mark.inGlobalShelf === false) return false;
    if (projectId) {
      // Strictly independent of parent source.projectIds
      const mPids = Array.isArray(mark.projectIds) ? mark.projectIds : [];
      if (projectId === '__unassigned__') {
        if (mPids.length > 0) return false;
      } else if (!mPids.includes(projectId)) {
        return false;
      }
    }
    if (cleanSourceId && mark.sourceId !== cleanSourceId) return false;
    if (rootOnly) {
      if (source && source.folderId) return false;
    } else if (allowedFolders) {
      if (!source || !source.folderId || !allowedFolders.has(source.folderId)) return false;
    }
    if (effMediaType && effMediaType !== 'all') {
      if (!source || source.kind !== normalizeSourceKind(effMediaType, effMediaType)) return false;
    }
    if (excerptType && excerptType !== 'all') {
      if (excerptType === 'image' && mark.excerptType !== 'image') return false;
      if (excerptType === 'text' && mark.excerptType === 'image') return false;
    }
    if (outcome && outcome !== 'all') {
      if (outcome === 'image' && mark.excerptType !== 'image') return false;
      if (outcome === 'excerpt' && !['excerpt', 'both'].includes(mark.outcome)) return false;
      if (outcome === 'reference' && !['reference', 'link'].includes(mark.outcome)) return false;
      if (outcome === 'annotation' && !['highlight', 'comment', 'note', 'both'].includes(mark.outcome)) return false;
    }
    if (usage === 'used' && !used) return false;
    if (usage === 'unused' && used) return false;
    if (tagPath) {
      const combined = [...(mark.tags || []), ...(source?.tags || [])];
      if (!matchesHierarchicalTagFilter(combined, tagPath)) return false;
    }
    if (term) {
      const fPath = source?.folderId ? getSourceFolderPath(source.folderId).map(f => f.name).join(' / ') : '';
      const hay = [
        mark.title,
        mark.text,
        mark.comment,
        ...(mark.tags || []),
        source?.title || '',
        source?.author || '',
        fPath,
        ...(source?.tags || [])
      ].join(' ').toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  const normSort = (sortBy === 'source' ? 'source-order' : (sortBy === 'recent' ? 'updated' : (sortBy || 'source-order')));
  const defaultDir = (normSort === 'created' || normSort === 'updated') ? 'desc' : 'asc';
  const effDir = (sortDir === 'asc' || sortDir === 'desc') ? sortDir : defaultDir;
  const dirMul = effDir === 'desc' ? -1 : 1;

  if (normSort === 'custom') {
    const scopeKey = customOrderScope || ((projectId && projectId !== '__unassigned__') ? projectId : 'global');
    const order = getExcerptCustomOrder(scopeKey);
    const rank = new Map(order.map((id, idx) => [id, idx]));
    items.sort((a, b) => {
      const ra = rank.has(a.mark.id) ? rank.get(a.mark.id) : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.mark.id) ? rank.get(b.mark.id) : Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return (ra - rb) * dirMul;
      return compareMarkSourceOrder(a, b, { includeSourceTitle: true });
    });
  } else if (normSort === 'source-order') {
    items.sort((a, b) => compareMarkSourceOrder(a, b, { includeSourceTitle: true }) * dirMul);
  } else if (normSort === 'created') {
    items.sort((a, b) => ((Number(a.mark.createdAt) || 0) - (Number(b.mark.createdAt) || 0)) * dirMul || a.mark.id.localeCompare(b.mark.id));
  } else if (normSort === 'updated') {
    items.sort((a, b) => ((Number(a.mark.updatedAt) || Number(a.mark.createdAt) || 0) - (Number(b.mark.updatedAt) || Number(b.mark.createdAt) || 0)) * dirMul || a.mark.id.localeCompare(b.mark.id));
  } else if (normSort === 'alpha') {
    items.sort((a, b) => {
      const ta = String(a.mark.text || a.mark.title || a.mark.comment || '').trim();
      const tb = String(b.mark.text || b.mark.title || b.mark.comment || '').trim();
      return ta.localeCompare(tb) * dirMul || compareMarkSourceOrder(a, b, { includeSourceTitle: true });
    });
  }

  const groups = [];
  if (!groupBy || groupBy === 'none') {
    groups.push({ key: 'all', label: '', items, subgroups: null });
  } else {
    const map = new Map();
    const pushTo = (key, label, entry, order = 0) => {
      if (!map.has(key)) map.set(key, { key, label, items: [], subgroups: null, order });
      map.get(key).items.push(entry);
    };
    for (const entry of items) {
      if (groupBy === 'source') {
        const key = entry.source?.id || '__unknown__';
        pushTo(key, entry.source?.title || 'Unknown Source', entry, entry.source ? 0 : 999);
      } else if (groupBy === 'folder') {
        const fid = entry.source?.folderId || '';
        const fPath = fid ? getSourceFolderPath(fid).map(f => f.name).join(' / ') : 'Unfiled';
        pushTo(fid || '__unfiled__', fPath, entry, fid ? 0 : 999);
      } else if (groupBy === 'type') {
        const isImg = entry.mark.excerptType === 'image';
        pushTo(isImg ? 'image' : 'text', isImg ? 'Images' : 'Text', entry, isImg ? 1 : 0);
      } else if (groupBy === 'media') {
        const k = entry.source?.kind || 'pdf';
        pushTo(k, SOURCE_KIND_LABELS[k] || k, entry, VALID_SOURCE_KINDS.indexOf(k));
      } else if (groupBy === 'tag') {
        const tags = Array.isArray(entry.mark.tags) && entry.mark.tags.length ? entry.mark.tags : ['__untagged__'];
        for (const t of tags) {
          pushTo(t.toLowerCase(), t === '__untagged__' ? 'Untagged' : t, entry, t === '__untagged__' ? 999 : 0);
        }
      } else if (groupBy === 'project') {
        const pids = Array.isArray(entry.mark.projectIds) && entry.mark.projectIds.length ? entry.mark.projectIds : ['__unassigned__'];
        for (const pid of pids) {
          pushTo(pid, pid === '__unassigned__' ? 'Unassigned' : getProjectNameById(pid), entry, pid === '__unassigned__' ? 999 : 0);
        }
      } else {
        pushTo('all', '', entry, 0);
      }
    }
    const sortedGroups = Array.from(map.values()).sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
    if (groupBy === 'source' && subgroupByType) {
      for (const g of sortedGroups) {
        const textItems = g.items.filter(e => e.mark.excerptType !== 'image');
        const imgItems = g.items.filter(e => e.mark.excerptType === 'image');
        const subs = [];
        if (textItems.length) subs.push({ key: 'text', label: 'Text', items: textItems });
        if (imgItems.length) subs.push({ key: 'image', label: 'Images', items: imgItems });
        g.subgroups = subs;
      }
    }
    groups.push(...sortedGroups);
  }

  return { items, groups, usedIds };
}

function getSourceMarks(sourceId = null) {
  const all = Array.isArray(sourcesStore.marks) ? sourcesStore.marks : [];
  return sourceId ? all.filter(m => m.sourceId === sourceId) : all;
}

function getSourceMarkById(markId) {
  if (!markId) return null;
  return (sourcesStore.marks || []).find(m => m.id === markId) || null;
}

function upsertSourceMark(rawMark) {
  const clean = normalizeSourceMark(rawMark);
  if (!clean) return null;
  const idx = sourcesStore.marks.findIndex(m => m.id === clean.id);
  if (idx >= 0) {
    clean.createdAt = sourcesStore.marks[idx].createdAt || clean.createdAt;
    clean.updatedAt = Date.now();
    sourcesStore.marks[idx] = clean;
  } else {
    sourcesStore.marks.unshift(clean);
  }
  saveSourcesStore();
  return clean;
}

function updateSourceMark(markId, patch = {}) {
  const existing = getSourceMarkById(markId);
  if (!existing) return null;
  const merged = normalizeSourceMark({
    ...existing,
    ...patch,
    id: existing.id,
    sourceId: existing.sourceId,
    appearance18: patch.appearance18 ? { ...existing.appearance18, ...patch.appearance18 } : existing.appearance18,
    tags: patch.tags !== undefined ? patch.tags : existing.tags,
    projectIds: patch.projectIds !== undefined ? patch.projectIds : existing.projectIds,
    inGlobalShelf: patch.inGlobalShelf !== undefined ? patch.inGlobalShelf : existing.inGlobalShelf,
    targets: patch.targets !== undefined ? patch.targets : existing.targets,
    createdAt: existing.createdAt,
    updatedAt: Date.now()
  });
  if (!merged) return null;
  const idx = sourcesStore.marks.findIndex(m => m.id === markId);
  if (idx >= 0) sourcesStore.marks[idx] = merged;
  saveSourcesStore();
  if (typeof syncMarkUpdatesToWorkspaceNodes === 'function') {
    syncMarkUpdatesToWorkspaceNodes(merged);
  }
  return merged;
}

function deleteSourceMark(markId) {
  const before = sourcesStore.marks.length;
  sourcesStore.marks = sourcesStore.marks.filter(m => m.id !== markId);
  if (sourcesStore.excerptOrder && typeof sourcesStore.excerptOrder === 'object') {
    for (const k of Object.keys(sourcesStore.excerptOrder)) {
      if (Array.isArray(sourcesStore.excerptOrder[k])) {
        sourcesStore.excerptOrder[k] = sourcesStore.excerptOrder[k].filter(id => id !== markId);
      }
    }
  }
  if (sourcesStore.marks.length !== before) {
    saveSourcesStore();
    return true;
  }
  return false;
}

function linkMarkToWorkspaceNode(markId, { mapId, nodeId, kind = 'reference' } = {}) {
  const mk = getSourceMarkById(markId);
  if (!mk || !nodeId) return false;
  const cleanTarget = normalizeSourceMarkTarget({
    mapId: mapId || (typeof activeMap === 'function' ? activeMap()?.id || '' : ''),
    nodeId,
    kind
  });
  if (!cleanTarget) return false;
  let changed = false;
  const exists = mk.targets.some(t => t.mapId === cleanTarget.mapId && t.nodeId === cleanTarget.nodeId && t.kind === cleanTarget.kind);
  if (!exists) {
    mk.targets.push(cleanTarget);
    changed = true;
  }
  if (cleanTarget.mapId) {
    if (!Array.isArray(mk.projectIds)) mk.projectIds = [];
    if (!mk.projectIds.includes(cleanTarget.mapId)) {
      mk.projectIds.push(cleanTarget.mapId);
      changed = true;
    }
  }
  if (changed) {
    mk.updatedAt = Date.now();
    saveSourcesStore();
  }
  return true;
}

function unlinkMarkFromWorkspaceNode(markId, { mapId, nodeId } = {}) {
  const mk = getSourceMarkById(markId);
  if (!mk || !nodeId) return false;
  const before = mk.targets.length;
  mk.targets = mk.targets.filter(t => !(t.nodeId === nodeId && (!mapId || !t.mapId || t.mapId === mapId)));
  if (mk.targets.length !== before) {
    mk.updatedAt = Date.now();
    saveSourcesStore();
    return true;
  }
  return false;
}

function getAllSourceTagsWithCounts(sourceId = null) {
  const counts = new Map();
  const marks = getSourceMarks(sourceId);
  for (const mk of marks) {
    for (const tag of (mk.tags || [])) {
      const norm = normalizeHierarchicalTag(tag);
      if (!norm) continue;
      counts.set(norm, (counts.get(norm) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

function getNodeHiddenSourceTags(n) {
  if (!n || typeof n !== 'object') return [];
  const raw = [];
  const collectMark = markId => {
    const mk = markId ? getSourceMarkById(markId) : null;
    if (mk && Array.isArray(mk.tags)) raw.push(...mk.tags);
  };
  if (n.sourceExcerpt) {
    if (Array.isArray(n.sourceExcerpt.tags)) raw.push(...n.sourceExcerpt.tags);
    collectMark(n.sourceExcerpt.markId);
  }
  if (Array.isArray(n.sourceRefs)) {
    for (const ref of n.sourceRefs) {
      if (Array.isArray(ref.tags)) raw.push(...ref.tags);
      collectMark(ref.markId);
    }
  }
  return normalizeTagList(raw);
}

function getNodeSourceCitations(n) {
  if (!n || typeof n !== 'object') return [];
  const out = [];
  const seen = new Set();
  if (n.sourceExcerpt) {
    const mk = n.sourceExcerpt.markId ? getSourceMarkById(n.sourceExcerpt.markId) : null;
    const src = getSourceById(n.sourceExcerpt.sourceId || mk?.sourceId);
    const key = `ex:${n.sourceExcerpt.markId || n.sourceExcerpt.sourceId}:${n.sourceExcerpt.page}`;
    seen.add(key);
    out.push({
      role: 'excerpt',
      id: n.sourceExcerpt.markId || key,
      markId: n.sourceExcerpt.markId || '',
      sourceId: n.sourceExcerpt.sourceId || src?.id || '',
      sourceTitle: src?.title || n.sourceExcerpt.sourceTitle || 'Source',
      sourceKind: src?.kind || 'pdf',
      page: mk?.loc?.page || n.sourceExcerpt.page || 1,
      pageEnd: mk?.loc?.pageEnd || n.sourceExcerpt.pageEnd || n.sourceExcerpt.page || 1,
      excerptType: mk?.excerptType || n.sourceExcerpt.excerptType || 'text',
      quote: mk?.text || n.sourceExcerpt.quote || '',
      comment: mk?.comment || '',
      loc: mk?.loc || n.sourceExcerpt.loc || { page: n.sourceExcerpt.page || 1 },
      tags: normalizeTagList([...(n.sourceExcerpt.tags || []), ...(mk?.tags || [])])
    });
  }
  if (Array.isArray(n.sourceRefs)) {
    for (const ref of n.sourceRefs) {
      const mk = ref.markId ? getSourceMarkById(ref.markId) : null;
      const src = getSourceById(ref.sourceId || mk?.sourceId);
      const key = `ref:${ref.id || ref.markId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        role: 'reference',
        id: ref.id,
        markId: ref.markId || '',
        sourceId: ref.sourceId || src?.id || '',
        sourceTitle: src?.title || ref.sourceTitle || 'Source',
        sourceKind: src?.kind || 'pdf',
        page: mk?.loc?.page || ref.page || 1,
        pageEnd: mk?.loc?.pageEnd || ref.pageEnd || ref.page || 1,
        excerptType: mk?.excerptType || ref.excerptType || 'text',
        quote: mk?.text || ref.quote || '',
        comment: mk?.comment || ref.comment || '',
        loc: mk?.loc || ref.loc || { page: ref.page || 1 },
        tags: normalizeTagList([...(ref.tags || []), ...(mk?.tags || [])])
      });
    }
  }
  return out;
}

function searchSourceMarks(query = '', opts = {}) {
  const term = String(query || '').trim().toLowerCase();
  const sourceId = opts.sourceId || null;
  const tagPath = opts.tagPath || '';
  const outcomeFilter = opts.outcome || 'all';
  const marks = getSourceMarks(sourceId);
  return marks.filter(mk => {
    if (outcomeFilter && outcomeFilter !== 'all') {
      if (outcomeFilter === 'excerpt' && !['excerpt', 'both'].includes(mk.outcome)) return false;
      if (outcomeFilter === 'reference' && !['reference', 'link'].includes(mk.outcome)) return false;
      if (outcomeFilter === 'annotation' && !['highlight', 'comment', 'note', 'both'].includes(mk.outcome)) return false;
    }
    if (tagPath && !matchesHierarchicalTagFilter(mk.tags, tagPath)) return false;
    if (!term) return true;
    const src = getSourceById(mk.sourceId);
    const haystack = [
      mk.title,
      mk.text,
      mk.comment,
      src?.title || '',
      `p. ${mk.loc?.page || 1}`,
      ...(mk.tags || [])
    ].join(' ').toLowerCase();
    return haystack.includes(term);
  });
}

function syncMarkUpdatesToWorkspaceNodes(mark) {
  if (!mark || !mark.id) return false;
  let activeChanged = false;
  let anyMapChanged = false;
  const src = getSourceById(mark.sourceId);
  const patchList = (list, isActive) => {
    if (!Array.isArray(list)) return false;
    let touched = false;
    for (const n of list) {
      if (!n) continue;
      if (n.sourceExcerpt && n.sourceExcerpt.markId === mark.id) {
        n.sourceExcerpt.page = mark.loc.page;
        n.sourceExcerpt.pageEnd = mark.loc.pageEnd || mark.loc.page;
        n.sourceExcerpt.loc = structuredClone(mark.loc);
        n.sourceExcerpt.quote = mark.text || '';
        n.sourceExcerpt.tags = [...(mark.tags || [])];
        if (src) n.sourceExcerpt.sourceTitle = src.title;
        if (mark.excerptType === 'image' && mark.image) {
          if (n.nodeKind === 'media' && n.media) {
            n.media.src = mark.image;
          } else if (Array.isArray(n.blocks)) {
            const imgBlk = n.blocks.find(b => b && b.kind === 'image');
            if (imgBlk) imgBlk.src = mark.image;
          }
        } else if ((mark.excerptType || 'text') !== 'image' && mark.text) {
          const nextVerbatim = String(mark.text).trim();
          if (nextVerbatim !== String(n.title || '').trim()) {
            n.title = nextVerbatim;
            delete n.titleHtml;
          }
        }
        touched = true;
      }
      if (Array.isArray(n.sourceRefs)) {
        for (const ref of n.sourceRefs) {
          if (ref && ref.markId === mark.id) {
            ref.page = mark.loc.page;
            ref.pageEnd = mark.loc.pageEnd || mark.loc.page;
            ref.loc = structuredClone(mark.loc);
            ref.quote = (mark.text || '').slice(0, 4000);
            ref.comment = (mark.comment || '').slice(0, 2000);
            ref.tags = [...(mark.tags || [])];
            if (src) ref.sourceTitle = src.title;
            touched = true;
          }
        }
      }
    }
    if (touched && isActive) activeChanged = true;
    return touched;
  };

  if (typeof nodes !== 'undefined' && Array.isArray(nodes)) {
    patchList(nodes, true);
  }
  if (typeof library !== 'undefined' && library && Array.isArray(library.maps)) {
    for (const m of library.maps) {
      if (!m || m.id === library.activeId) continue;
      if (patchList(m.nodes, false)) anyMapChanged = true;
    }
  }
  if (activeChanged || anyMapChanged) {
    if (typeof persist === 'function') persist();
    if (activeChanged && typeof render === 'function') render();
    if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
  }
  return activeChanged || anyMapChanged;
}

function attachSourceRefToNode(nodeId, refPayload, opts = {}) {
  if (typeof node !== 'function') return null;
  const target = node(nodeId);
  if (!target || (typeof isPageRoot === 'function' && isPageRoot(target))) return null;
  const src = getSourceById(refPayload?.sourceId);
  const cleanRef = normalizeNodeSourceRef({
    ...refPayload,
    sourceTitle: refPayload?.sourceTitle || src?.title || 'Source'
  });
  if (!cleanRef) return null;
  if (!opts.skipHistory && typeof pushHistory === 'function') pushHistory();
  if (!Array.isArray(target.sourceRefs)) target.sourceRefs = [];
  const dupIdx = cleanRef.markId
    ? target.sourceRefs.findIndex(r => r.markId === cleanRef.markId)
    : -1;
  if (dupIdx >= 0) {
    target.sourceRefs[dupIdx] = { ...target.sourceRefs[dupIdx], ...cleanRef, id: target.sourceRefs[dupIdx].id };
  } else {
    target.sourceRefs.push(cleanRef);
  }
  if (cleanRef.markId) {
    linkMarkToWorkspaceNode(cleanRef.markId, {
      mapId: typeof activeMap === 'function' ? activeMap()?.id || '' : '',
      nodeId: target.id,
      kind: 'reference'
    });
  }
  if (typeof measuredHeights !== 'undefined' && measuredHeights) delete measuredHeights[target.id];
  if (!opts.skipRender) {
    if (typeof layout === 'function') layout();
    if (typeof persist === 'function') persist();
    if (typeof render === 'function') render();
    if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
  }
  return cleanRef;
}

function detachSourceRefFromNode(nodeId, refIdOrMarkId) {
  if (typeof node !== 'function') return false;
  const target = node(nodeId);
  if (!target || !Array.isArray(target.sourceRefs)) return false;
  const match = target.sourceRefs.find(r => r.id === refIdOrMarkId || r.markId === refIdOrMarkId);
  if (!match) return false;
  if (typeof pushHistory === 'function') pushHistory();
  target.sourceRefs = target.sourceRefs.filter(r => r.id !== match.id);
  if (!target.sourceRefs.length) delete target.sourceRefs;
  if (match.markId) {
    unlinkMarkFromWorkspaceNode(match.markId, {
      mapId: typeof activeMap === 'function' ? activeMap()?.id || '' : '',
      nodeId: target.id
    });
  }
  if (typeof measuredHeights !== 'undefined' && measuredHeights) delete measuredHeights[target.id];
  if (typeof layout === 'function') layout();
  if (typeof persist === 'function') persist();
  if (typeof render === 'function') render();
  if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
  return true;
}

function toggleNodeSourceTagsVisible(nodeId, forceVal = null) {
  if (typeof node !== 'function') return false;
  const target = node(nodeId);
  if (!target || !target.sourceExcerpt) return false;
  if (typeof pushHistory === 'function') pushHistory();
  target.sourceExcerpt.showTags = forceVal === null ? !target.sourceExcerpt.showTags : Boolean(forceVal);
  if (typeof measuredHeights !== 'undefined' && measuredHeights) delete measuredHeights[target.id];
  if (typeof layout === 'function') layout();
  if (typeof persist === 'function') persist();
  if (typeof render === 'function') render();
  return target.sourceExcerpt.showTags;
}

function isImmutableTextExcerpt(n) {
  return Boolean(n && n.sourceExcerpt && (n.sourceExcerpt.excerptType || 'text') !== 'image');
}

function convertExcerptToReference(nodeId) {
  const target = typeof node === 'function' ? node(nodeId) : null;
  if (!target || !target.sourceExcerpt) return false;
  // Image excerpts are never references
  if ((target.sourceExcerpt.excerptType || 'text') === 'image') return false;
  if (typeof pushHistory === 'function') pushHistory();
  const ex = target.sourceExcerpt;
  const mk = ex.markId ? getSourceMarkById(ex.markId) : null;
  const src = getSourceById(ex.sourceId || mk?.sourceId);
  const convertedRef = normalizeNodeSourceRef({
    markId: ex.markId || '',
    sourceId: ex.sourceId || src?.id || '',
    sourceTitle: src?.title || ex.sourceTitle || 'Source',
    page: mk?.loc?.page || ex.page || 1,
    pageEnd: mk?.loc?.pageEnd || ex.pageEnd || ex.page || 1,
    excerptType: 'text',
    quote: mk?.text || ex.quote || '',
    comment: mk?.comment || '',
    loc: mk?.loc || ex.loc || { page: ex.page || 1 },
    tags: normalizeTagList([...(ex.tags || []), ...(mk?.tags || [])]),
    fromExcerpt: true
  });
  delete target.sourceExcerpt;
  if (convertedRef) {
    if (!Array.isArray(target.sourceRefs)) target.sourceRefs = [];
    const dupIdx = convertedRef.markId
      ? target.sourceRefs.findIndex(r => r && r.markId === convertedRef.markId)
      : -1;
    if (dupIdx >= 0) target.sourceRefs[dupIdx] = { ...target.sourceRefs[dupIdx], ...convertedRef, id: target.sourceRefs[dupIdx].id };
    else target.sourceRefs.unshift(convertedRef);
  }
  if (mk && Array.isArray(mk.targets)) {
    const mapObj = typeof activeMap === 'function' ? activeMap() : null;
    for (const t of mk.targets) {
      if (t && t.nodeId === target.id && (!mapObj || !t.mapId || t.mapId === mapObj.id)) {
        t.kind = 'reference';
      }
    }
    mk.updatedAt = Date.now();
    saveSourcesStore();
  }
  if (typeof persist === 'function') persist();
  if (typeof render === 'function') render();
  if (typeof window !== 'undefined' && typeof window.refreshSourceReaderUI === 'function') {
    window.refreshSourceReaderUI();
  }
  return true;
}

function createWorkspaceNodeFromSourceCapture(mark, opts = {}) {
  if (!mark || typeof nodes === 'undefined' || !Array.isArray(nodes)) return null;
  const src = getSourceById(mark.sourceId);
  const sourceTitle = src?.title || opts.sourceTitle || 'Source';
  const isImage = mark.excerptType === 'image' && Boolean(mark.image);
  // Images are always excerpts (never references)
  const mode = isImage ? 'excerpt' : (opts.mode || (['excerpt', 'both'].includes(mark.outcome) ? 'excerpt' : 'reference'));
  const isPage = typeof isPageMode === 'function' && isPageMode();
  const isFreeform = typeof isFreeformMode === 'function' && isFreeformMode();
  const pageRoot = isPage && typeof getPageRoot === 'function' ? getPageRoot() : null;
  const mapObj = typeof activeMap === 'function' ? activeMap() : null;

  if (typeof pushHistory === 'function') pushHistory();

  const excerptMeta = mode === 'excerpt'
    ? normalizeNodeSourceExcerpt({
        markId: mark.id,
        sourceId: mark.sourceId,
        sourceTitle,
        page: mark.loc?.page || 1,
        pageEnd: mark.loc?.pageEnd || mark.loc?.page || 1,
        excerptType: mark.excerptType,
        quote: mark.text || '',
        loc: mark.loc,
        tags: mark.tags || [],
        showTags: false
      })
    : null;

  const refMeta = mode === 'reference'
    ? normalizeNodeSourceRef({
        markId: mark.id,
        sourceId: mark.sourceId,
        sourceTitle,
        page: mark.loc?.page || 1,
        pageEnd: mark.loc?.pageEnd || mark.loc?.page || 1,
        excerptType: 'text',
        quote: mark.text || '',
        comment: mark.comment || '',
        loc: mark.loc,
        tags: mark.tags || [],
        origin: 'capture'
      })
    : null;

  let created = null;

  // Determine placement coordinates for freeform canvas
  let worldX = Number.isFinite(opts.worldX) ? opts.worldX : opts.worldPos?.x;
  let worldY = Number.isFinite(opts.worldY) ? opts.worldY : opts.worldPos?.y;
  if (isFreeform && !isPage && (!Number.isFinite(worldX) || !Number.isFinite(worldY))) {
    const vp = (typeof document !== 'undefined' && typeof document.getElementById === 'function')
      ? document.getElementById('viewport')
      : null;
    const rect = vp ? vp.getBoundingClientRect() : { left: 0, top: 0, width: 1200, height: 800 };
    const cx = rect.left + rect.width * 0.56;
    const cy = rect.top + rect.height * 0.45;
    if (typeof screenToWorld === 'function') {
      const w = screenToWorld(cx, cy);
      const jitter = (nodes.length % 5) * 18;
      worldX = Math.round(w.x - 130 + jitter);
      worldY = Math.round(w.y - 50 + jitter);
    } else {
      worldX = 0;
      worldY = 0;
    }
  }

  // Case A: Image / Diagram Excerpt — native image appearance & full native image behavior
  if (mode === 'excerpt' && isImage) {
    if (isFreeform) {
      const id = typeof uid === 'function' ? uid() : `n_${Date.now().toString(36)}`;
      const mediaTitle = opts.title || mark.comment || mark.title || `${sourceTitle} · ${formatSourcePageLabel(mark.loc?.page, mark.loc?.pageEnd, src?.kind)}`;
      const rBox = mark.loc?.rect;
      // Approximate natural aspect ratio from normalized PDF/image rect (assuming standard ~0.77 page ratio for PDFs)
      let estRatio = 0;
      if (rBox && rBox.w > 0 && rBox.h > 0) {
        const pageRatio = src?.kind === 'image' ? 1 : 0.7727;
        estRatio = Math.max(0.35, Math.min(3.2, (rBox.w * pageRatio) / rBox.h));
      }
      const baseW = isPage ? 380 : 300;
      const baseH = estRatio > 0 ? Math.max(96, Math.min(420, Math.round(baseW / estRatio))) : 210;
      const mediaCfg = typeof normalizeCanvasMediaConfig === 'function'
        ? normalizeCanvasMediaConfig({
            mediaType: 'image',
            src: mark.image,
            caption: mark.comment || '',
            fit: 'contain',
            radius: 'soft',
            cardBg: 'none',
            ...(estRatio > 0 ? { naturalRatio: estRatio } : {})
          })
        : {
            mediaType: 'image',
            src: mark.image,
            caption: mark.comment || '',
            fit: 'contain',
            radius: 'soft',
            cardBg: 'none'
          };
      const mediaNode = {
        id,
        parent: isPage && pageRoot ? pageRoot.id : (opts.parentId || null),
        nodeKind: 'media',
        title: mediaTitle,
        subtitle: '',
        collapsed: false,
        mapping: { mode: 'item', database: 'Research', location: 'auto' },
        style: { width: baseW, height: baseH },
        media: mediaCfg,
        sourceExcerpt: excerptMeta
      };
      if (!isPage && !mediaNode.parent) {
        mediaNode.x = Math.round(worldX || 0);
        mediaNode.y = Math.round(worldY || 0);
      } else if (isPage && pageRoot) {
        mediaNode.gridSpan = 'full';
      }
      created = typeof normalizeNode === 'function' ? normalizeNode(mediaNode) : mediaNode;
      nodes.push(created);
    } else {
      // Mind Map child node with embedded cropped image block
      const parentId = opts.parentId || (typeof selectedId !== 'undefined' && selectedId && node(selectedId) ? selectedId : (typeof rootNode === 'function' ? rootNode()?.id : null));
      const parent = parentId ? node(parentId) : null;
      if (parent) parent.collapsed = false;
      const id = typeof uid === 'function' ? uid() : `n_${Date.now().toString(36)}`;
      const imgBlkId = `blk_src_${Math.random().toString(36).slice(2, 8)}`;
      const mmNode = {
        id,
        parent: parent ? parent.id : null,
        title: mark.comment ? mark.comment.slice(0, 72) : (mark.title || `${sourceTitle} · p. ${mark.loc?.page || 1}`),
        subtitle: '',
        collapsed: false,
        mapping: { mode: 'page', database: 'Research', location: 'auto' },
        content: mark.comment && mark.comment.length > 72 ? { kind: 'text', text: mark.comment } : null,
        blocks: [{ id: imgBlkId, kind: 'image', src: mark.image, height: 148, fit: 'contain' }],
        blockOrder: ['title', imgBlkId, 'subtitle', 'content', 'table'],
        style: {},
        sourceExcerpt: excerptMeta
      };
      created = typeof normalizeNode === 'function' ? normalizeNode(mmNode) : mmNode;
      nodes.push(created);
    }
  } else {
    // Case B: Text Excerpt (native text appearance, non-editable verbatim) or
    // Text Reference (the editable version linked back to its source)
    const id = typeof uid === 'function' ? uid() : `n_${Date.now().toString(36)}`;
    const cleanQuote = String(mark.text || '').trim();
    const noteText = String(opts.noteText || mark.comment || '').trim();
    let title = '';
    let content = null;
    if (mode === 'excerpt') {
      title = cleanQuote || (mark.title || `${sourceTitle}`);
      content = noteText ? { kind: 'text', text: noteText } : null;
    } else {
      // Editable reference: use user's note if provided, otherwise seed with the passage ready to edit
      if (noteText) {
        title = noteText;
      } else if (cleanQuote) {
        title = cleanQuote;
      } else {
        title = `Note on ${sourceTitle} (${formatSourcePageLabel(mark.loc?.page, mark.loc?.pageEnd, src?.kind)})`;
      }
    }

    const parentId = isPage && pageRoot
      ? pageRoot.id
      : (isFreeform
        ? (opts.parentId || null)
        : (opts.parentId || (typeof selectedId !== 'undefined' && selectedId && node(selectedId) ? selectedId : (typeof rootNode === 'function' ? rootNode()?.id : null))));
    if (!isFreeform && parentId && typeof node === 'function' && node(parentId)) {
      node(parentId).collapsed = false;
    }

    if (isPage && pageRoot && typeof makePageTextBlockNode === 'function') {
      const pageBlock = makePageTextBlockNode({
        id,
        parent: parentId,
        role: 'line',
        title,
        gridSpan: 'full',
      });
      if (excerptMeta) pageBlock.sourceExcerpt = excerptMeta;
      if (refMeta) pageBlock.sourceRefs = [refMeta];
      if (content) pageBlock.content = content;
      created = pageBlock;
      nodes.push(created);
    } else {
      const baseNode = {
        id,
        parent: parentId,
        title,
        subtitle: '',
        collapsed: false,
        mapping: { mode: 'page', database: 'Research', location: 'auto' },
        content,
        style: mode === 'excerpt' ? { width: isPage ? 0 : 280 } : {},
        ...(excerptMeta ? { sourceExcerpt: excerptMeta } : {}),
        ...(refMeta ? { sourceRefs: [refMeta] } : {})
      };
      if (isFreeform && !isPage && !parentId) {
        baseNode.x = Math.round(worldX || 0);
        baseNode.y = Math.round(worldY || 0);
      } else if (isPage && pageRoot) {
        baseNode.gridSpan = 'full';
      }
      created = typeof normalizeNode === 'function' ? normalizeNode(baseNode) : baseNode;
      nodes.push(created);
    }
  }

  if (!created) return null;

  // Optional immediate Database enrollment
  if ((opts.databaseId || opts.addToDatabase) && typeof normalizeDataBlock === 'function') {
    let targetDbId = opts.databaseId || '';
    if (!targetDbId && typeof getWorkspaceDatabases === 'function') {
      const dbs = getWorkspaceDatabases();
      let researchDb = dbs.find(d => /research|source|reading|notes/i.test(d.name)) || dbs[0];
      if (!researchDb && typeof createWorkspaceDatabase === 'function') {
        researchDb = createWorkspaceDatabase('Research');
      }
      targetDbId = researchDb ? researchDb.id : '';
    }
    const pageLabel = `${sourceTitle} · ${formatSourcePageLabel(mark.loc?.page, mark.loc?.pageEnd, src?.kind)}`;
    const fields = {
      Source: [pageLabel],
      Type: [mode === 'excerpt' ? (isImage ? 'Diagram Excerpt' : 'Excerpt') : 'Reference']
    };
    if (Array.isArray(mark.tags) && mark.tags.length) {
      fields.Tag = [...mark.tags];
    }
    created.dataBlock = normalizeDataBlock({
      enabled: true,
      role: 'record',
      databaseIds: targetDbId ? [targetDbId] : [],
      fields
    }, false);
  }

  linkMarkToWorkspaceNode(mark.id, {
    mapId: mapObj ? mapObj.id : '',
    nodeId: created.id,
    kind: mode === 'excerpt' ? 'excerpt' : 'reference'
  });

  if (typeof setSelection === 'function') setSelection([created.id], created.id);
  if (typeof layout === 'function') layout();
  if (typeof persist === 'function') persist();
  if (typeof render === 'function') render();
  if (typeof ensureVisible === 'function' && !opts.skipEnsureVisible) {
    if (typeof setTimeout === 'function') setTimeout(() => ensureVisible(created.id), 40);
    else ensureVisible(created.id);
  }
  if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
  return created;
}

const _urlMetaCache = new Map();

async function fetchUrlMetadata(rawUrl, opts = {}) {
  const url = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(url)) return null;
  if (!opts.force && _urlMetaCache.has(url)) {
    return _urlMetaCache.get(url);
  }
  const fallbackDomain = typeof parseSourceDomain === 'function'
    ? parseSourceDomain(url)
    : url.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
  const fallback = {
    ok: false,
    url,
    domain: fallbackDomain,
    title: fallbackDomain || url,
    description: '',
    image: '',
    favicon: '',
    author: '',
    year: '',
    contentText: ''
  };
  if (typeof fetch !== 'function') return fallback;
  const promise = fetch(`/api/url-meta?url=${encodeURIComponent(url)}`)
    .then(r => (r.ok ? r.json() : fallback))
    .then(data => {
      if (!data || typeof data !== 'object') return fallback;
      return {
        ok: Boolean(data.ok),
        url: String(data.url || url),
        domain: String(data.domain || fallbackDomain || ''),
        title: String(data.title || fallbackDomain || url),
        description: String(data.description || ''),
        image: String(data.image || ''),
        favicon: String(data.favicon || ''),
        author: String(data.author || ''),
        year: String(data.year || ''),
        contentText: String(data.contentText || '')
      };
    })
    .catch(() => fallback);
  _urlMetaCache.set(url, promise);
  const resolved = await promise;
  if (!resolved.ok) _urlMetaCache.delete(url);
  return resolved;
}

// ============================================================================
// FLEXIBLE HYPERLINKING REGISTRY (Origin · Destination · Presentation)
// ============================================================================
const VALID_HLINK_ORIGIN_TYPES = Object.freeze(['inline-text', 'node', 'block', 'attachment', 'source']);
const VALID_HLINK_DEST_KINDS = Object.freeze(['source', 'workspace', 'url']);
const VALID_HLINK_SOURCE_TARGETS = Object.freeze(['whole', 'page', 'page-range', 'text', 'section', 'position', 'timestamp']);
const VALID_HLINK_PRESENTATION_MODES = Object.freeze(['normal', 'selected-pages', 'saved-view', 'focus-popup', 'focus-peek', 'focus-dropdown', 'focus-sidebar']);

function parsePageSelectionSpec(rawSpec, maxPage = 9999) {
  const cap = Math.max(1, Math.floor(Number(maxPage) || 9999));
  if (Array.isArray(rawSpec)) {
    return Array.from(new Set(
      rawSpec.map(n => Math.floor(Number(n) || 0)).filter(n => n >= 1 && n <= cap)
    )).sort((a, b) => a - b);
  }
  const str = String(rawSpec || '').trim();
  if (!str) return [];
  const out = new Set();
  for (const part of str.split(/[,;\s]+/)) {
    if (!part) continue;
    const rangeMatch = /^(\d+)\s*[-–—]\s*(\d+)$/.exec(part);
    if (rangeMatch) {
      let a = Math.max(1, Math.min(cap, Number(rangeMatch[1])));
      let b = Math.max(1, Math.min(cap, Number(rangeMatch[2])));
      if (a > b) [a, b] = [b, a];
      for (let p = a; p <= b && out.size < 400; p++) out.add(p);
      continue;
    }
    const single = Number(part);
    if (Number.isInteger(single) && single >= 1 && single <= cap) out.add(single);
  }
  return Array.from(out).sort((a, b) => a - b);
}

function formatPageSelectionSpec(pages) {
  const arr = parsePageSelectionSpec(pages);
  if (!arr.length) return '';
  const runs = [];
  let start = arr[0];
  let prev = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] === prev + 1) {
      prev = arr[i];
    } else {
      runs.push(start === prev ? String(start) : `${start}–${prev}`);
      start = arr[i];
      prev = arr[i];
    }
  }
  runs.push(start === prev ? String(start) : `${start}–${prev}`);
  return runs.join(', ');
}

function normalizeHyperlinkRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(raw.id.trim())
    ? raw.id.trim()
    : `hlnk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const rawOrig = raw.origin && typeof raw.origin === 'object' ? raw.origin : {};
  const origin = {
    type: VALID_HLINK_ORIGIN_TYPES.includes(rawOrig.type) ? rawOrig.type : 'node',
    mapId: typeof rawOrig.mapId === 'string' ? rawOrig.mapId.trim().slice(0, 80) : '',
    nodeId: typeof rawOrig.nodeId === 'string' ? rawOrig.nodeId.trim().slice(0, 80) : '',
    blockId: typeof rawOrig.blockId === 'string' ? rawOrig.blockId.trim().slice(0, 80) : '',
    attId: typeof rawOrig.attId === 'string' ? rawOrig.attId.trim().slice(0, 80) : '',
    sourceId: typeof rawOrig.sourceId === 'string' ? rawOrig.sourceId.trim().slice(0, 80) : ''
  };
  if (rawOrig.sourceLoc && typeof rawOrig.sourceLoc === 'object') {
    const cleanOrigLoc = normalizeSourceLocator(rawOrig.sourceLoc);
    if (cleanOrigLoc) origin.sourceLoc = cleanOrigLoc;
  }

  const rawDest = raw.destination && typeof raw.destination === 'object' ? raw.destination : {};
  const destKind = VALID_HLINK_DEST_KINDS.includes(rawDest.kind) ? rawDest.kind : 'url';
  const destination = { kind: destKind };

  if (destKind === 'source') {
    destination.sourceId = typeof rawDest.sourceId === 'string' ? rawDest.sourceId.trim().slice(0, 80) : '';
    if (!destination.sourceId) return null;
    destination.targetType = VALID_HLINK_SOURCE_TARGETS.includes(rawDest.targetType) ? rawDest.targetType : 'whole';
    if (Number.isFinite(Number(rawDest.page)) && Number(rawDest.page) >= 1) {
      destination.page = Math.floor(Number(rawDest.page));
    }
    if (Number.isFinite(Number(rawDest.pageEnd)) && Number(rawDest.pageEnd) >= (destination.page || 1)) {
      destination.pageEnd = Math.floor(Number(rawDest.pageEnd));
    }
    if (typeof rawDest.quote === 'string' && rawDest.quote.trim()) {
      destination.quote = rawDest.quote.trim().slice(0, 600);
    }
    if (typeof rawDest.section === 'string' && rawDest.section.trim()) {
      destination.section = rawDest.section.trim().slice(0, 180);
    }
    if (Number.isFinite(Number(rawDest.posX))) {
      destination.posX = Math.max(0, Math.min(1, Number(rawDest.posX)));
    }
    if (Number.isFinite(Number(rawDest.posY))) {
      destination.posY = Math.max(0, Math.min(1, Number(rawDest.posY)));
    }
    if (Number.isFinite(Number(rawDest.timeSec)) && Number(rawDest.timeSec) >= 0) {
      destination.timeSec = Math.floor(Number(rawDest.timeSec));
    }
    if (rawDest.lines18 && typeof rawDest.lines18 === 'object') {
      const locWrap = normalizeSourceLocator({ page: destination.page || 1, lines18: rawDest.lines18 });
      if (locWrap && locWrap.lines18) destination.lines18 = locWrap.lines18;
    }
  } else if (destKind === 'workspace') {
    destination.mapId = typeof rawDest.mapId === 'string' ? rawDest.mapId.trim().slice(0, 80) : '';
    destination.nodeId = typeof rawDest.nodeId === 'string' ? rawDest.nodeId.trim().slice(0, 80) : '';
    destination.blockId = typeof rawDest.blockId === 'string' ? rawDest.blockId.trim().slice(0, 80) : '';
    if (!destination.mapId && !destination.nodeId) return null;
  } else {
    let rawUrl = typeof rawDest.url === 'string' ? rawDest.url.trim().slice(0, 2000) : '';
    if (rawUrl && !/^(https?:\/\/|mailto:|file:\/\/)/i.test(rawUrl) && /^[\w.-]+\.[a-z]{2,}/i.test(rawUrl)) {
      rawUrl = `https://${rawUrl}`;
    }
    if (!/^(https?:\/\/|mailto:|file:\/\/)/i.test(rawUrl)) return null;
    destination.url = rawUrl;
  }

  const rawPres = raw.presentation && typeof raw.presentation === 'object' ? raw.presentation : {};
  const presMode = VALID_HLINK_PRESENTATION_MODES.includes(rawPres.mode) ? rawPres.mode : 'normal';
  const presentation = { mode: presMode };
  if (presMode === 'selected-pages') {
    presentation.selectedPages = parsePageSelectionSpec(rawPres.selectedPages || rawDest.pages || []);
  }
  if (presMode === 'saved-view') {
    presentation.zoom = Number.isFinite(Number(rawPres.zoom))
      ? Math.max(0.4, Math.min(3.5, Math.round(Number(rawPres.zoom) * 100) / 100))
      : 1;
    presentation.scrollXRatio = Number.isFinite(Number(rawPres.scrollXRatio))
      ? Math.max(0, Math.min(1, Number(rawPres.scrollXRatio)))
      : 0;
    presentation.scrollYRatio = Number.isFinite(Number(rawPres.scrollYRatio))
      ? Math.max(0, Math.min(1, Number(rawPres.scrollYRatio)))
      : 0;
    if (Number.isFinite(Number(rawPres.page)) && Number(rawPres.page) >= 1) {
      presentation.page = Math.floor(Number(rawPres.page));
    }
  }
  if (presMode === 'focus-popup' || presMode === 'focus-peek' || presMode === 'focus-dropdown' || presMode === 'focus-sidebar') {
    if (Array.isArray(rawPres.selectedPages) && rawPres.selectedPages.length) {
      presentation.selectedPages = parsePageSelectionSpec(rawPres.selectedPages);
    }
  }
  if (['sidebar', 'window', 'full'].includes(rawPres.openIn)) {
    presentation.openIn = rawPres.openIn;
  }

  return {
    id,
    label: typeof raw.label === 'string' ? raw.label.trim().slice(0, 140) : '',
    origin,
    destination,
    presentation,
    createdAt: Number(raw.createdAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

function getHyperlinks() {
  return Array.isArray(sourcesStore.hyperlinks) ? sourcesStore.hyperlinks : [];
}

function getHyperlinkById(id) {
  if (!id) return null;
  return getHyperlinks().find(h => h.id === id) || null;
}

function createHyperlink(spec = {}) {
  const clean = normalizeHyperlinkRecord({
    ...spec,
    createdAt: Date.now(),
    updatedAt: Date.now()
  });
  if (!clean) return null;
  sourcesStore.hyperlinks = getHyperlinks().filter(h => h.id !== clean.id);
  sourcesStore.hyperlinks.unshift(clean);
  saveSourcesStore();
  return clean;
}

function updateHyperlink(id, patch = {}) {
  const existing = getHyperlinkById(id);
  if (!existing) return null;
  const merged = normalizeHyperlinkRecord({
    ...existing,
    ...patch,
    id: existing.id,
    origin: patch.origin ? { ...existing.origin, ...patch.origin } : existing.origin,
    destination: patch.destination ? { ...patch.destination } : existing.destination,
    presentation: patch.presentation ? { ...patch.presentation } : existing.presentation,
    createdAt: existing.createdAt,
    updatedAt: Date.now()
  });
  if (!merged) return null;
  sourcesStore.hyperlinks = getHyperlinks().map(h => (h.id === id ? merged : h));
  saveSourcesStore();
  return merged;
}

function deleteHyperlink(id) {
  if (!id) return false;
  const before = getHyperlinks().length;
  sourcesStore.hyperlinks = getHyperlinks().filter(h => h.id !== id);
  if (sourcesStore.hyperlinks.length !== before) {
    saveSourcesStore();
    return true;
  }
  return false;
}

function getHyperlinksFromSource(sourceId) {
  if (!sourceId) return [];
  return getHyperlinks().filter(h => h.origin?.type === 'source' && h.origin?.sourceId === sourceId);
}

function getHyperlinksToSource(sourceId) {
  if (!sourceId) return [];
  return getHyperlinks().filter(h => h.destination?.kind === 'source' && h.destination?.sourceId === sourceId);
}

function formatHyperlinkSummary(hlink) {
  if (!hlink || !hlink.destination) {
    return { title: 'Broken link', subtitle: '', meta: '', kind: 'url', presentationTag: '' };
  }
  const d = hlink.destination;
  const p = hlink.presentation || { mode: 'normal' };
  let presentationTag = '';
  if (p.mode === 'selected-pages' && Array.isArray(p.selectedPages) && p.selectedPages.length) {
    presentationTag = `Selected pages (${formatPageSelectionSpec(p.selectedPages)})`;
  } else if (p.mode === 'saved-view') {
    const pct = Math.round((Number(p.zoom) || 1) * 100);
    presentationTag = p.page ? `Saved view · p. ${p.page} · ${pct}%` : `Saved view · ${pct}%`;
  } else if (p.mode === 'focus-popup') {
    presentationTag = 'Clean popup';
  } else if (p.mode === 'focus-peek') {
    presentationTag = 'Pop-up beside';
  } else if (p.mode === 'focus-dropdown') {
    presentationTag = 'Reading dropdown';
  } else if (p.mode === 'focus-sidebar') {
    presentationTag = 'Clean sidebar';
  }

  if (d.kind === 'source') {
    const src = getSourceById(d.sourceId);
    const srcTitle = src ? src.title : 'Source document';
    const kindLabel = src ? (SOURCE_KIND_SINGULAR[src.kind] || 'Source') : 'Source';
    let locPart = '';
    if (d.targetType === 'page' && d.page) locPart = `p. ${d.page}`;
    else if (d.targetType === 'page-range' && d.page) locPart = `pp. ${d.page}–${d.pageEnd || d.page}`;
    else if (d.targetType === 'text') locPart = d.page ? `p. ${d.page} · “${(d.quote || '').slice(0, 42)}${(d.quote || '').length > 42 ? '…' : ''}”` : `“${(d.quote || '').slice(0, 48)}”`;
    else if (d.targetType === 'section') locPart = d.section || (d.page ? `Section · p. ${d.page}` : 'Section');
    else if (d.targetType === 'position') locPart = `Exact position · p. ${d.page || 1} (${Math.round((d.posY || 0) * 100)}%)`;
    else if (d.targetType === 'timestamp') locPart = `at ${formatSourceTimeSec(d.timeSec || 0)}`;
    else locPart = 'Whole source';
    return {
      title: hlink.label || srcTitle,
      subtitle: hlink.label ? `${srcTitle} · ${locPart}` : locPart,
      meta: kindLabel,
      kind: 'source',
      sourceKind: src?.kind || 'pdf',
      presentationTag
    };
  }

  if (d.kind === 'workspace') {
    const maps = typeof library !== 'undefined' && Array.isArray(library?.maps) ? library.maps : [];
    const targetMap = maps.find(m => m.id === d.mapId) || (typeof activeMap === 'function' ? activeMap() : null);
    const mapName = targetMap ? (targetMap.name || 'Workspace') : 'Workspace';
    const modeLabel = targetMap?.mode === 'page' ? 'Page' : (targetMap?.mode === 'freeform' ? 'Canvas' : 'Mind Map');
    let nodeTitle = '';
    if (d.nodeId) {
      const activeNodes = (typeof library !== 'undefined' && library.activeId === targetMap?.id && typeof nodes !== 'undefined')
        ? nodes
        : (Array.isArray(targetMap?.nodes) ? targetMap.nodes : []);
      const targetNode = activeNodes.find(x => x && x.id === d.nodeId);
      if (targetNode) nodeTitle = (targetNode.title || targetNode.media?.caption || targetNode.container?.title || 'Object').trim();
    }
    return {
      title: hlink.label || nodeTitle || mapName,
      subtitle: nodeTitle ? `${mapName} · ${modeLabel}` : modeLabel,
      meta: modeLabel,
      kind: 'workspace',
      presentationTag
    };
  }

  const dom = parseSourceDomain(d.url || '') || (d.url || '').replace(/^https?:\/\//i, '').slice(0, 48);
  return {
    title: hlink.label || dom || 'External link',
    subtitle: d.url || '',
    meta: 'External URL',
    kind: 'url',
    presentationTag
  };
}

if (typeof window !== 'undefined') {
  window.fetchUrlMetadata = fetchUrlMetadata;
  window.parsePageSelectionSpec = parsePageSelectionSpec;
  window.formatPageSelectionSpec = formatPageSelectionSpec;
  window.normalizeHyperlinkRecord = normalizeHyperlinkRecord;
  window.getHyperlinks = getHyperlinks;
  window.getHyperlinkById = getHyperlinkById;
  window.createHyperlink = createHyperlink;
  window.updateHyperlink = updateHyperlink;
  window.deleteHyperlink = deleteHyperlink;
  window.getHyperlinksFromSource = getHyperlinksFromSource;
  window.getHyperlinksToSource = getHyperlinksToSource;
  window.formatHyperlinkSummary = formatHyperlinkSummary;
}

loadSourcesStore();
