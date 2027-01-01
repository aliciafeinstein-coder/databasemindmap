const STORAGE_V1_KEY = 'dimensionelle.mindspace.v1';
const STORAGE_V2_KEY = 'dimensionelle.mindspace.library.v2';
const MEDIA_LIBRARY_STORAGE_KEY = 'dimensionelle.mediaLibrary.v1';
const GLOBAL_SHELF_STORAGE_KEY = 'dimensionelle.globalShelf.v1';
const SOURCES_STORAGE_KEY = 'dimensionelle.sources.v1';
const MEDIA_BLOB_DB_NAME = 'dimensionelle.mediaBlobs.v1';
const MEDIA_BLOB_STORE_NAME = 'blobs';
const IDB_MEDIA_PREFIX = 'idb://';
const DEFAULT_DATABASES = ['Brand', 'Bodies', 'Prototypes', 'Collection', 'Research', 'Materials'];
const VALID_MODES = ['page', 'item', 'related', 'section'];
const VALID_LAYOUTS = ['mindmap', 'right', 'org', 'outline'];
const VALID_CURVES = ['curved', 'straight', 'elbow', 'wave', 'loop'];
const VALID_PATTERNS = ['solid', 'dashed', 'dotted'];
const VALID_ARROWS = ['none', 'arrow', 'open-arrow', 'dot'];
const VALID_CANVAS_THEMES = ['dots', 'grid', 'ruled', 'cream', 'sky', 'clean', 'chalk', 'midnight'];

const VALID_DRAWER_STYLES = ['minimal', 'tactile', 'birdseye', 'cabinet'];
const VALID_STASH_VIEW_MODES = ['list', 'grid'];
const VALID_STASH_GRID_SIZES = ['sm', 'md', 'lg'];

const DEFAULT_SETTINGS = {
  layout: (typeof innerWidth === 'number' && innerWidth < 900) ? 'right' : 'mindmap',
  curve: 'curved',
  pattern: 'solid',
  arrow: 'none',
  lineColor: '',
  width: 2,
  canvasTheme: 'dots',
  font: 'serif',
  size: 15,
  bold: false,
  fontWeight: 400,
  italic: false,
  underline: false,
  strike: false,
  textColor: '',
  letterSpacing: 'normal',
  lineHeight: 'normal',
  textTransform: 'none',
  cardPadding: 'normal',
  align: 'left',
  fill: '#ffffff',
  borderColor: '',
  borderStyle: 'solid',
  leafBorderStyle: 'solid',
  borderWidth: 1.5,
  shape: 'rounded',
  leafShape: 'rounded',
  edgeCut: 'smooth',
  leafEdgeCut: 'smooth',
  paper: 'none',
  leafPaper: 'none',
  paperColor: '',
  shadow: 'none',
  shadowColor: '#0f1115',
  checkStyle: 'square',
  checkEffect: 'none',
  checkColor: '',
  checkAnim: 'none',
  checkStiffness: 320,
  checkDamping: 26,
  bulletStyle: 'disc',
  bulletColor: '',
  numberStyle: 'decimal',
  numberBadge: 'plain',
  numberColor: '',
  listRowStyle: 'plain',
  badgeMode: 'none',
  badgeStyle: 'corner',
  badgePos: 'auto',
  badgePrefix: 'STEP',
  icon: 'none',
  iconPos: 'inline',
  iconStyle: 'line',
  textTint: 'auto',
  headerStyle: 'none',
  headerBand: 'none',
  headerPos: 'auto',
  titleHighlight: 'none',
  progressMode: 'none',
  widgetColor: '',
  drawerStyle: 'minimal',
  stashViewMode: 'list',
  stashGridSize: 'md',
  stashViewAll: false
};

const seed = [
  {
    id: 'root',
    parent: null,
    title: 'Dimensionelle',
    subtitle: 'Body-first bespoke fashion house',
    mapping: { mode: 'page', database: 'Workspace', location: 'root' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'brand',
    parent: 'root',
    title: 'Brand foundation',
    subtitle: '',
    mapping: { mode: 'page', database: 'Brand', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'purpose',
    parent: 'brand',
    title: 'Editorial purpose',
    subtitle: '',
    mapping: { mode: 'section', database: 'Brand', location: 'auto' },
    collapsed: false,
    content: { kind: 'text', text: 'Design garments around lived movement and real proportion rather than sample-size templates.' },
    style: {}
  },
  {
    id: 'codes',
    parent: 'brand',
    title: 'Visual codes',
    subtitle: '',
    mapping: { mode: 'section', database: 'Brand', location: 'auto' },
    collapsed: false,
    content: { kind: 'bullets', items: ['Unbleached linen & chalk', 'Ink', 'Warm editorial serif headings', 'Silk', 'Quiet daylight photography'] },
    style: {}
  },
  {
    id: 'tone',
    parent: 'brand',
    title: 'Voice & cadence',
    subtitle: '',
    mapping: { mode: 'page', database: 'Brand', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'bodies',
    parent: 'root',
    title: 'Body archive',
    subtitle: '',
    mapping: { mode: 'item', database: 'Bodies', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'profiles',
    parent: 'bodies',
    title: 'Fit profiles',
    subtitle: '',
    mapping: { mode: 'item', database: 'Bodies', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'measurements',
    parent: 'bodies',
    title: 'Proportion notes',
    subtitle: '',
    mapping: { mode: 'section', database: 'Bodies', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'voices',
    parent: 'bodies',
    title: 'Client interviews',
    subtitle: '',
    mapping: { mode: 'related', database: 'Research', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'studio',
    parent: 'root',
    title: 'Atelier studio',
    subtitle: '',
    mapping: { mode: 'page', database: 'Prototypes', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'ai',
    parent: 'studio',
    title: 'Pattern prototypes',
    subtitle: '',
    mapping: { mode: 'item', database: 'Prototypes', location: 'auto' },
    collapsed: false,
    content: { kind: 'check', items: [{ text: 'Grade shoulder slope', done: true }, { text: 'Test seated ease', done: false }] },
    style: {}
  },
  {
    id: 'review',
    parent: 'studio',
    title: 'Fitting review',
    subtitle: '',
    mapping: { mode: 'section', database: 'Prototypes', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'draping',
    parent: 'studio',
    title: 'Draping trials',
    subtitle: '',
    mapping: { mode: 'item', database: 'Prototypes', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'collection',
    parent: 'root',
    title: 'First collection',
    subtitle: '',
    mapping: { mode: 'page', database: 'Collection', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'silhouettes',
    parent: 'collection',
    title: 'Core silhouettes',
    subtitle: '',
    mapping: { mode: 'item', database: 'Collection', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'materials',
    parent: 'collection',
    title: 'Textile library',
    subtitle: '',
    mapping: { mode: 'related', database: 'Materials', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  },
  {
    id: 'lookbook',
    parent: 'collection',
    title: 'Launch lookbook',
    subtitle: '',
    mapping: { mode: 'page', database: 'Collection', location: 'auto' },
    collapsed: false,
    content: null,
    style: {}
  }
];

function cleanHex(val, fallback) {
  if (typeof val !== 'string') return fallback;
  const t = val.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(t)) return t.toLowerCase();
  return fallback;
}

function cleanSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const layout = VALID_LAYOUTS.includes(src.layout) ? src.layout : DEFAULT_SETTINGS.layout;
  const curve = VALID_CURVES.includes(src.curve) ? src.curve : DEFAULT_SETTINGS.curve;
  const pattern = VALID_PATTERNS.includes(src.pattern) ? src.pattern : DEFAULT_SETTINGS.pattern;
  const arrow = VALID_ARROWS.includes(src.arrow) ? src.arrow : DEFAULT_SETTINGS.arrow;
  const lineColor = src.lineColor === '' ? '' : cleanHex(src.lineColor, DEFAULT_SETTINGS.lineColor);
  const widthNum = Number(src.width);
  const width = Number.isFinite(widthNum) ? Math.min(6, Math.max(1, Math.round(widthNum))) : DEFAULT_SETTINGS.width;
  const canvasTheme = VALID_CANVAS_THEMES.includes(src.canvasTheme) ? src.canvasTheme : DEFAULT_SETTINGS.canvasTheme;
  const font = VALID_FONTS.includes(src.font) ? src.font : DEFAULT_SETTINGS.font;
  const sizeNum = Number(src.size);
  const size = Number.isFinite(sizeNum) ? Math.min(36, Math.max(10, Math.round(sizeNum))) : DEFAULT_SETTINGS.size;
  const rawWeight = Number(src.fontWeight);
  const hasWeight = VALID_FONT_WEIGHTS.includes(rawWeight);
  const bold = hasWeight ? rawWeight >= 600 : Boolean(src.bold);
  const fontWeight = hasWeight ? rawWeight : (bold ? 600 : 400);
  const italic = Boolean(src.italic);
  const underline = Boolean(src.underline);
  const strike = Boolean(src.strike);
  const textColor = src.textColor === '' ? '' : cleanHex(src.textColor, DEFAULT_SETTINGS.textColor);
  const letterSpacing = VALID_LETTER_SPACINGS.includes(src.letterSpacing) ? src.letterSpacing : DEFAULT_SETTINGS.letterSpacing;
  const lineHeight = VALID_LINE_HEIGHTS.includes(src.lineHeight) ? src.lineHeight : DEFAULT_SETTINGS.lineHeight;
  const textTransform = VALID_TEXT_TRANSFORMS.includes(src.textTransform) ? src.textTransform : DEFAULT_SETTINGS.textTransform;
  const cardPadding = VALID_CARD_PADDINGS.includes(src.cardPadding) ? src.cardPadding : DEFAULT_SETTINGS.cardPadding;
  const align = VALID_ALIGNS.includes(src.align) ? src.align : DEFAULT_SETTINGS.align;
  const fill = (src.fill === 'transparent' || src.fill === 'glass') ? src.fill : cleanHex(src.fill, DEFAULT_SETTINGS.fill);
  const borderColor = src.borderColor === '' ? '' : cleanHex(src.borderColor, DEFAULT_SETTINGS.borderColor);
  const borderStyle = VALID_BORDER_STYLES.includes(src.borderStyle) ? src.borderStyle : DEFAULT_SETTINGS.borderStyle;
  const leafBorderStyle = VALID_BORDER_STYLES.includes(src.leafBorderStyle) ? src.leafBorderStyle : DEFAULT_SETTINGS.leafBorderStyle;
  const bwNum = Number(src.borderWidth);
  const borderWidth = Number.isFinite(bwNum) ? Math.min(3, Math.max(1, bwNum)) : DEFAULT_SETTINGS.borderWidth;
  const shape = VALID_SHAPES.includes(src.shape) ? src.shape : DEFAULT_SETTINGS.shape;
  const leafShape = VALID_SHAPES.includes(src.leafShape) ? src.leafShape : DEFAULT_SETTINGS.leafShape;
  const edgeCut = VALID_EDGE_CUTS.includes(src.edgeCut) ? src.edgeCut : DEFAULT_SETTINGS.edgeCut;
  const leafEdgeCut = VALID_EDGE_CUTS.includes(src.leafEdgeCut) ? src.leafEdgeCut : DEFAULT_SETTINGS.leafEdgeCut;
  const paper = VALID_PAPERS.includes(src.paper) ? src.paper : DEFAULT_SETTINGS.paper;
  const leafPaper = VALID_PAPERS.includes(src.leafPaper) ? src.leafPaper : DEFAULT_SETTINGS.leafPaper;
  const paperColor = src.paperColor === '' ? '' : cleanHex(src.paperColor, DEFAULT_SETTINGS.paperColor);
  const shadow = VALID_SHADOWS.includes(src.shadow) ? src.shadow : DEFAULT_SETTINGS.shadow;
  const shadowColor = cleanHex(src.shadowColor, DEFAULT_SETTINGS.shadowColor);
  const checkStyle = VALID_CHECK_STYLES.includes(src.checkStyle) ? src.checkStyle : DEFAULT_SETTINGS.checkStyle;
  const checkEffect = VALID_CHECK_EFFECTS.includes(src.checkEffect) ? src.checkEffect : DEFAULT_SETTINGS.checkEffect;
  const checkColor = src.checkColor === '' ? '' : cleanHex(src.checkColor, DEFAULT_SETTINGS.checkColor);
  const checkAnim = VALID_CHECK_ANIMS.includes(src.checkAnim) ? src.checkAnim : DEFAULT_SETTINGS.checkAnim;
  const checkStiffness = clampCheckStiffness(src.checkStiffness, DEFAULT_SETTINGS.checkStiffness);
  const checkDamping = clampCheckDamping(src.checkDamping, DEFAULT_SETTINGS.checkDamping);
  const bulletStyle = VALID_BULLET_STYLES.includes(src.bulletStyle) ? src.bulletStyle : DEFAULT_SETTINGS.bulletStyle;
  const bulletColor = src.bulletColor === '' ? '' : cleanHex(src.bulletColor, DEFAULT_SETTINGS.bulletColor);
  const numberStyle = VALID_NUMBER_STYLES.includes(src.numberStyle) ? src.numberStyle : DEFAULT_SETTINGS.numberStyle;
  const numberBadge = ['plain', 'circle', 'sparkle'].includes(src.numberBadge) ? src.numberBadge : DEFAULT_SETTINGS.numberBadge;
  const numberColor = src.numberColor === '' ? '' : cleanHex(src.numberColor, DEFAULT_SETTINGS.numberColor);
  const listRowStyle = VALID_LIST_ROW_STYLES.includes(src.listRowStyle) ? src.listRowStyle : DEFAULT_SETTINGS.listRowStyle;
  const badgeMode = VALID_BADGE_MODES.includes(src.badgeMode) ? src.badgeMode : DEFAULT_SETTINGS.badgeMode;
  const badgeStyle = VALID_BADGE_STYLES.includes(src.badgeStyle) ? src.badgeStyle : DEFAULT_SETTINGS.badgeStyle;
  const badgePos = VALID_BADGE_POS.includes(src.badgePos) ? src.badgePos : DEFAULT_SETTINGS.badgePos;
  const badgePrefix = typeof src.badgePrefix === 'string' ? src.badgePrefix.trim().slice(0, 14).toUpperCase() : DEFAULT_SETTINGS.badgePrefix;
  const icon = VALID_ICONS.includes(src.icon) ? src.icon : DEFAULT_SETTINGS.icon;
  const iconPos = VALID_ICON_POS.includes(src.iconPos) ? src.iconPos : DEFAULT_SETTINGS.iconPos;
  const iconStyle = VALID_ICON_STYLES.includes(src.iconStyle) ? src.iconStyle : DEFAULT_SETTINGS.iconStyle;
  const textTint = VALID_TEXT_TINTS.includes(src.textTint) ? src.textTint : DEFAULT_SETTINGS.textTint;
  const headerStyle = VALID_HEADER_STYLES.includes(src.headerStyle) ? src.headerStyle : DEFAULT_SETTINGS.headerStyle;
  const headerBand = VALID_HEADER_BANDS.includes(src.headerBand) ? src.headerBand : DEFAULT_SETTINGS.headerBand;
  const headerPos = VALID_HEADER_POS.includes(src.headerPos) ? src.headerPos : DEFAULT_SETTINGS.headerPos;
  const titleHighlight = VALID_TITLE_HIGHLIGHTS.includes(src.titleHighlight) ? src.titleHighlight : DEFAULT_SETTINGS.titleHighlight;
  const progressMode = VALID_PROGRESS_MODES.includes(src.progressMode) ? src.progressMode : DEFAULT_SETTINGS.progressMode;
  const widgetColor = src.widgetColor === '' ? '' : cleanHex(src.widgetColor, DEFAULT_SETTINGS.widgetColor);
  const drawerStyle = VALID_DRAWER_STYLES.includes(src.drawerStyle) ? src.drawerStyle : DEFAULT_SETTINGS.drawerStyle;
  const stashViewMode = VALID_STASH_VIEW_MODES.includes(src.stashViewMode) ? src.stashViewMode : DEFAULT_SETTINGS.stashViewMode;
  const stashGridSize = VALID_STASH_GRID_SIZES.includes(src.stashGridSize) ? src.stashGridSize : DEFAULT_SETTINGS.stashGridSize;
  const stashViewAll = Boolean(src.stashViewAll);
  return { layout, curve, pattern, arrow, lineColor, width, canvasTheme, font, size, bold, fontWeight, italic, underline, strike, textColor, letterSpacing, lineHeight, textTransform, cardPadding, align, fill, borderColor, borderStyle, leafBorderStyle, borderWidth, shape, leafShape, edgeCut, leafEdgeCut, paper, leafPaper, paperColor, shadow, shadowColor, checkStyle, checkEffect, checkColor, checkAnim, checkStiffness, checkDamping, bulletStyle, bulletColor, numberStyle, numberBadge, numberColor, listRowStyle, badgeMode, badgeStyle, badgePos, badgePrefix, icon, iconPos, iconStyle, textTint, headerStyle, headerBand, headerPos, titleHighlight, progressMode, widgetColor, drawerStyle, stashViewMode, stashGridSize, stashViewAll };
}

function parseVideoTime(raw) {
  if (raw == null) return null;
  const s = String(raw).trim().toLowerCase();
  if (!s) return null;
  if (/^\d+(?:\.\d+)?s?$/.test(s)) {
    const n = Math.floor(Number.parseFloat(s));
    return Number.isSafeInteger(n) && n >= 0 ? n : null;
  }
  const hmsMatch = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(s);
  if (hmsMatch && (hmsMatch[1] || hmsMatch[2] || hmsMatch[3])) {
    const h = Number(hmsMatch[1] || 0);
    const m = Number(hmsMatch[2] || 0);
    const sec = Number(hmsMatch[3] || 0);
    const total = h * 3600 + m * 60 + sec;
    return Number.isSafeInteger(total) && total >= 0 ? total : null;
  }
  const colonParts = s.split(':').map(p => (/^\d+$/.test(p) ? Number(p) : NaN));
  if (colonParts.length >= 2 && colonParts.length <= 3 && colonParts.every(Number.isSafeInteger)) {
    const [a, b, c] = colonParts.length === 3 ? colonParts : [0, colonParts[0], colonParts[1]];
    if (b < 60 && c < 60) return a * 3600 + b * 60 + c;
  }
  return null;
}

function trimBoundary(which, value, start, end, duration) {
  const dur = Math.max(1, Math.floor(Number(duration) || 0));
  const raw = Number(value);
  const clamped = Number.isFinite(raw) ? Math.min(dur, Math.max(0, raw)) : 0;
  const n = Math.round(clamped);
  const safeStart = Math.max(0, Math.floor(Number(start) || 0));
  const safeEnd = end == null ? null : Math.max(safeStart + 1, Math.floor(Number(end)));
  return which === 'start'
    ? { start: Math.min(n, (safeEnd ?? dur) - 1), end: safeEnd }
    : { start: safeStart, end: Math.max(n, safeStart + 1) };
}

function appendTimeDigit(buffer, digit, duration) {
  const next = String(buffer || '') + String(digit || '');
  if (!/^\d{1,6}$/.test(next)) return null;
  const padded = next.padStart(6, '0');
  const h = Number(padded.slice(0, 2));
  const m = Number(padded.slice(2, 4));
  const s = Number(padded.slice(4));
  const value = h * 3600 + m * 60 + s;
  return m < 60 && s < 60 && value <= duration ? { digits: next, value } : null;
}

function initialTrimRange(original = {}, rawDuration) {
  const duration = Math.floor(Number(rawDuration));
  if (!Number.isSafeInteger(duration) || duration < 1) return null;
  const origStart = Math.floor(Number(original?.start) || 0);
  const start = Math.min(duration - 1, Math.max(0, origStart));
  const rawEnd = original?.end;
  const parsedEnd = rawEnd == null ? null : Math.floor(Number(rawEnd));
  const end = (parsedEnd == null || !Number.isSafeInteger(parsedEnd))
    ? null
    : Math.min(duration, Math.max(start + 1, parsedEnd));
  return { duration, start, end, position: start };
}

function resizeVideoBox(g, dx, dy, minWidth) {
  const kind = String(g.kind || 'se');
  const west = kind.endsWith('w');
  const north = kind.startsWith('n');
  const sx = west ? -1 : 1;
  const sy = north ? -1 : 1;
  const aspect = Number(g.aspect) > 0 ? Number(g.aspect) : (16 / 9);
  const delta = (sx * dx + sy * dy / aspect) / (1 + 1 / (aspect * aspect));
  let max = 1800;
  if (west && Number.isFinite(g.x) && g.freeContainerMinX !== undefined) {
    max = Math.min(max, g.w + (g.x - g.freeContainerMinX));
  }
  if (north && Number.isFinite(g.y) && g.freeContainerMinY !== undefined) {
    max = Math.min(max, g.w + (g.y - g.freeContainerMinY) * aspect);
  }
  const minW = Math.min(g.w, Math.max(120, Number(minWidth) || 200), max);
  const w = Math.round(Math.min(max, Math.max(minW, g.w + delta)));
  const h = Math.round(w / aspect);
  return {
    w,
    h,
    x: west ? Math.round(g.x + g.w - w) : Math.round(g.x),
    y: north ? Math.round(g.y + (g.h - h)) : Math.round(g.y)
  };
}

function normalizeVideoTrim(rawTrim) {
  if (!rawTrim || typeof rawTrim !== 'object') return null;
  const s = Number.isFinite(Number(rawTrim.start)) ? Math.max(0, Math.floor(Number(rawTrim.start))) : 0;
  const eRaw = rawTrim.end;
  const e = (eRaw == null || eRaw === '' || !Number.isFinite(Number(eRaw)))
    ? null
    : Math.max(s + 1, Math.floor(Number(eRaw)));
  if (s === 0 && e === null) return null;
  return { start: s, end: e };
}

function videoTrimUrl(embedUrl, trim) {
  const urlStr = String(embedUrl || '').trim();
  if (!urlStr || /^(?:data:|blob:)/i.test(urlStr)) return urlStr;
  const match = /^(https:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/[\w-]{11})(?:\?([^#]*))?(#.*)?$/i.exec(urlStr);
  if (!match) return urlStr;
  const base = match[1];
  const rawQuery = match[2] || '';
  const hash = match[3] || '';
  const params = [];
  if (rawQuery) {
    for (const part of rawQuery.split('&')) {
      if (!part) continue;
      const eq = part.indexOf('=');
      const k = eq >= 0 ? decodeURIComponent(part.slice(0, eq)) : decodeURIComponent(part);
      if (k === 'start' || k === 'end') continue;
      params.push(part);
    }
  }
  if (trim && trim.start > 0) params.push('start=' + String(Math.floor(trim.start)));
  if (trim && trim.end != null && trim.end > (trim.start || 0)) params.push('end=' + String(Math.floor(trim.end)));
  return base + (params.length ? '?' + params.join('&') : '') + hash;
}

function parseQueryParamMap(url) {
  const out = {};
  const qIdx = url.indexOf('?');
  if (qIdx < 0) return out;
  const hashIdx = url.indexOf('#', qIdx);
  const query = url.slice(qIdx + 1, hashIdx >= 0 ? hashIdx : url.length);
  for (const part of query.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const k = decodeURIComponent(eq >= 0 ? part.slice(0, eq) : part);
    const v = eq >= 0 ? decodeURIComponent(part.slice(eq + 1)) : '';
    out[k] = v;
  }
  return out;
}

function normalizeAudioSplitLinks(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const at = Math.round((Number(item.at) || 0) * 10) / 10;
    const targetId = typeof item.targetId === 'string' ? item.targetId.trim().slice(0, 64) : '';
    const side = item.side === 'left' ? 'left' : 'right';
    const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 64) : `${side}_${at}_${targetId}`;
    if (!targetId || !Number.isFinite(at) || at < 0) continue;
    const key = `${targetId}:${at}:${side}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id, at, targetId, side });
    if (out.length >= 24) break;
  }
  return out;
}

function parseVideoEmbedUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return null;
  if (/^idb:\/\/[a-zA-Z0-9_-]+$/i.test(url) || /^(?:data:video\/|blob:)/i.test(url) || /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url)) {
    return { embedUrl: url, isDirectVideo: true, trim: null, youtubeId: '' };
  }
  const ytMatch = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i.exec(url);
  if (ytMatch) {
    const qp = parseQueryParamMap(url);
    const s = parseVideoTime(qp.start ?? qp.t);
    const e = parseVideoTime(qp.end);
    const trim = normalizeVideoTrim({ start: s || 0, end: e });
    const base = `https://www.youtube.com/embed/${ytMatch[1]}`;
    return {
      embedUrl: trim ? videoTrimUrl(base, trim) : base,
      youtubeId: ytMatch[1],
      trim,
      isDirectVideo: false
    };
  }
  const vmMatch = /vimeo\.com\/(?:video\/)?(\d{6,12})/i.exec(url);
  if (vmMatch) {
    return { embedUrl: `https://player.vimeo.com/video/${vmMatch[1]}`, isDirectVideo: false, trim: null, youtubeId: '' };
  }
  if (/^https?:\/\//i.test(url)) {
    return { embedUrl: url, isDirectVideo: false, trim: null, youtubeId: '' };
  }
  return null;
}

const VALID_MEDIA_TYPES = ['image', 'video', 'audio', 'pdf', 'embed', 'gallery'];
const VALID_MEDIA_FITS = ['cover', 'contain'];
const VALID_MEDIA_RADII = ['sharp', 'soft', 'round'];
const VALID_MEDIA_ASPECTS = ['auto', '16:9', '4:3', '1:1', '4:5'];
const VALID_GALLERY_LAYOUTS = ['stack', 'grid', 'carousel', 'accordion'];
const VALID_ACCORDION_ORIENTATIONS = ['horizontal', 'vertical'];
const VALID_ACCORDION_TRIGGERS = ['hover', 'click'];
const VALID_AUDIO_NAVIGATORS = ['bar', 'waveform', 'minimal', 'editorial', 'vinyl', 'vinyl-sleeve', 'none'];
const FRAMELESS_AUDIO_NAVIGATORS = ['vinyl-sleeve'];
const VINYL_SLEEVE_BASE_W = 290;
const VINYL_SLEEVE_BASE_H = 204;
const VINYL_SLEEVE_RATIO = VINYL_SLEEVE_BASE_H / VINYL_SLEEVE_BASE_W;
function isFramelessAudioNav(nav) {
  return FRAMELESS_AUDIO_NAVIGATORS.includes(nav);
}
function clampFramelessAudioWidth(w) {
  const num = Number(w);
  if (!Number.isFinite(num) || num <= 0) return VINYL_SLEEVE_BASE_W;
  return Math.max(150, Math.min(640, Math.round(num)));
}
function framelessAudioHeightForWidth(w) {
  const cw = clampFramelessAudioWidth(w);
  return Math.max(106, Math.round(cw * VINYL_SLEEVE_RATIO));
}
const VALID_AUDIO_PLAY_STYLES = ['soft', 'circle', 'solid', 'outline', 'ghost'];
const VALID_AUDIO_COMPONENTS = ['play', 'title', 'nav'];
const VALID_AUDIO_LOOP_MODES = ['off', 'all', 'one'];

function getDeterministicCardStackRotation(index, id) {
  if (typeof id === 'string' && id.length > 0) {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = (hash << 5) - hash + id.charCodeAt(i);
      hash |= 0;
    }
    return ((Math.abs(hash) % 1000) / 100) - 5;
  }
  if (typeof id === 'number' && Number.isFinite(id)) {
    return ((Math.abs(id * 9301 + 49297) % 1000) / 100) - 5;
  }
  const presets = [2.66, -1.05, -2.8, 1.93, -0.59, 3.12, -2.4];
  return presets[((Number(index) || 0) % presets.length + presets.length) % presets.length];
}

const VALID_IMAGE_CARD_BGS = ['auto', 'white', 'dark', 'none'];

function isPngImageSrc(raw) {
  if (typeof raw !== 'string') return false;
  const s = raw.trim();
  if (!s) return false;
  if (/^data:image\/png(?:;|,)/i.test(s)) return true;
  const withoutHash = s.split('#')[0];
  const [pathPart, queryPart = ''] = withoutHash.split('?');
  if (/\.png$/i.test(pathPart)) return true;
  if (/(?:^|&)(?:fm|format|ext)=png(?:&|$)/i.test(queryPart)) return true;
  return false;
}

function normalizeImageCropMeta(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const x = Math.max(0, Math.min(0.95, Number(raw.x) || 0));
  const y = Math.max(0, Math.min(0.95, Number(raw.y) || 0));
  const w = Math.max(0.05, Math.min(1 - x, Number(raw.w) || 1));
  const h = Math.max(0.05, Math.min(1 - y, Number(raw.h) || 1));
  const zoom = Math.max(0.5, Math.min(3, Number(raw.zoom) || 1));
  const rotate = (((Math.round((Number(raw.rotate) || 0) / 90) * 90) % 360) + 360) % 360;
  const flipX = Boolean(raw.flipX);
  return {
    x: Math.round(x * 1000) / 1000,
    y: Math.round(y * 1000) / 1000,
    w: Math.round(w * 1000) / 1000,
    h: Math.round(h * 1000) / 1000,
    zoom: Math.round(zoom * 100) / 100,
    rotate,
    flipX
  };
}

function normalizeGalleryItems(rawItems, fallbackSrc = '', fallbackCaption = '') {
  const list = Array.isArray(rawItems) ? rawItems : [];
  const out = [];
  for (let i = 0; i < list.length && out.length < 24; i++) {
    const it = list[i];
    const src = typeof it === 'string' ? sanitizeImageSrc(it) : sanitizeImageSrc(it?.src || it?.image || '');
    if (!src) continue;
    const rawId = (it && typeof it === 'object' && (typeof it.id === 'string' || typeof it.id === 'number'))
      ? String(it.id).slice(0, 64)
      : `gi_${out.length}_${src.slice(-12).replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const caption = (it && typeof it === 'object' && typeof it.caption === 'string') ? it.caption.slice(0, 140) : '';
    const color = (it && typeof it === 'object' && typeof it.color === 'string' && it.color.trim())
      ? cleanHex(it.color.trim(), '#23262d')
      : '';
    const origSrc = (it && typeof it === 'object' && it.origSrc) ? sanitizeImageSrc(it.origSrc) : '';
    const cardBg = (it && typeof it === 'object' && VALID_IMAGE_CARD_BGS.includes(it.cardBg)) ? it.cardBg : 'auto';
    const rawPad = it && typeof it === 'object' && it.pad !== undefined && it.pad !== null ? Number(it.pad) : NaN;
    const pad = Number.isFinite(rawPad) ? Math.max(0, Math.min(48, Math.round(rawPad))) : undefined;
    const crop = it && typeof it === 'object' ? normalizeImageCropMeta(it.crop) : null;
    const item = { id: rawId || uid(), src, caption, color };
    if (origSrc && origSrc !== src) item.origSrc = origSrc;
    if (cardBg !== 'auto') item.cardBg = cardBg;
    if (pad !== undefined) item.pad = pad;
    if (crop) item.crop = crop;
    out.push(item);
  }
  if (!out.length && fallbackSrc) {
    const clean = sanitizeImageSrc(fallbackSrc);
    if (clean) {
      out.push({
        id: `gi_0_${clean.slice(-12).replace(/[^a-zA-Z0-9_-]/g, '') || 'cover'}`,
        src: clean,
        caption: typeof fallbackCaption === 'string' ? fallbackCaption.slice(0, 140) : '',
        color: ''
      });
    }
  }
  return out;
}

function normalizeAudioComponentOrder(raw) {
  const out = [];
  if (Array.isArray(raw)) {
    for (const k of raw) {
      if (VALID_AUDIO_COMPONENTS.includes(k) && !out.includes(k)) out.push(k);
    }
  }
  for (const k of VALID_AUDIO_COMPONENTS) {
    if (!out.includes(k)) out.push(k);
  }
  return out;
}

function normalizeAudioTracks(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (let i = 0; i < raw.length && out.length < 24; i++) {
    const t = raw[i];
    if (!t || typeof t !== 'object') continue;
    const src = typeof sanitizeAudioSrc === 'function' ? sanitizeAudioSrc(t.src || t.url || '') : (t.src || '');
    const url = typeof t.url === 'string' ? t.url.trim().slice(0, 1000) : '';
    const title = typeof t.title === 'string' ? t.title.trim().slice(0, 96) : '';
    const artist = typeof t.artist === 'string' ? t.artist.trim().slice(0, 80) : '';
    const coverSrc = typeof sanitizeImageSrc === 'function' ? sanitizeImageSrc(t.coverSrc || t.cover || '') : '';
    const rawDur = Number(t.duration);
    const duration = Number.isFinite(rawDur) && rawDur >= 0 ? Math.min(86400, Math.round(rawDur * 10) / 10) : 0;
    if (!src && !title && !coverSrc) continue;
    out.push({
      id: (typeof t.id === 'string' && t.id.trim()) ? t.id.trim().slice(0, 48) : `trk_${out.length}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      artist,
      src,
      url,
      coverSrc,
      duration
    });
  }
  return out;
}

function sanitizeDocumentUrl(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  if (!s) return '';
  if (/^idb:\/\/[a-zA-Z0-9_-]+$/i.test(s) || /^data:application\/pdf;base64,/i.test(s) || /^blob:/i.test(s) || /^https?:\/\//i.test(s) || s.startsWith('/')) {
    return s;
  }
  return '';
}

function normalizeCanvasMediaConfig(raw = {}) {
  const m = raw && typeof raw === 'object' ? raw : {};
  const mediaType = VALID_MEDIA_TYPES.includes(m.mediaType)
    ? m.mediaType
    : (m.embedUrl || m.url ? 'video' : 'image');
  const rawUrl = typeof m.url === 'string' ? m.url.trim() : '';
  const rawEmbed = typeof m.embedUrl === 'string' ? m.embedUrl.trim() : '';
  if (mediaType === 'audio') {
    const cleanAudio = typeof sanitizeAudioSrc === 'function' ? sanitizeAudioSrc(m.src || rawUrl) : (m.src || '');
    const rawDur = Number(m.duration);
    const duration = Number.isFinite(rawDur) && rawDur >= 0 ? Math.min(86400, Math.round(rawDur * 10) / 10) : 0;
    const rawTrimStart = Number(m.trimStart);
    const trimStart = Number.isFinite(rawTrimStart) && rawTrimStart >= 0
      ? (duration > 0 ? Math.min(Math.max(0, duration - 0.1), Math.round(rawTrimStart * 10) / 10) : Math.round(rawTrimStart * 10) / 10)
      : 0;
    const rawTrimEnd = m.trimEnd !== null && m.trimEnd !== undefined && m.trimEnd !== '' ? Number(m.trimEnd) : NaN;
    let trimEnd = null;
    if (Number.isFinite(rawTrimEnd) && rawTrimEnd > trimStart) {
      trimEnd = duration > 0 ? Math.min(duration, Math.round(rawTrimEnd * 10) / 10) : Math.round(rawTrimEnd * 10) / 10;
      if (trimEnd <= trimStart) trimEnd = null;
    }
    const rawCur = Number(m.currentTime);
    const currentTime = Number.isFinite(rawCur) && rawCur >= 0
      ? (duration > 0 ? Math.min(duration, Math.round(rawCur * 10) / 10) : Math.round(rawCur * 10) / 10)
      : 0;
    const navRaw = VALID_AUDIO_NAVIGATORS.includes(m.navigator) ? m.navigator : 'bar';
    const lastNavRaw = VALID_AUDIO_NAVIGATORS.includes(m.lastNavigator) && m.lastNavigator !== 'none'
      ? m.lastNavigator
      : (navRaw !== 'none' ? navRaw : 'bar');
    const navEnabled = m.navEnabled !== undefined ? Boolean(m.navEnabled) : (navRaw !== 'none');
    const cleanOptHex = (v) => (typeof v === 'string' && v.trim() ? cleanHex(v.trim(), '') : '');
    const compOrder = normalizeAudioComponentOrder(m.componentOrder);
    const loopMode = VALID_AUDIO_LOOP_MODES.includes(m.loopMode)
      ? m.loopMode
      : (m.repeat ? 'one' : 'off');
    const repeat = m.loopMode !== undefined ? (loopMode !== 'off') : Boolean(m.repeat);
    const tracks = normalizeAudioTracks(m.tracks);
    const activeTrackIndex = tracks.length
      ? Math.max(0, Math.min(tracks.length - 1, Math.round(Number(m.activeTrackIndex) || 0)))
      : 0;
    return {
      mediaType: 'audio',
      src: cleanAudio,
      url: rawUrl,
      embedUrl: '',
      youtubeId: '',
      isDirectVideo: false,
      trim: null,
      trimStart,
      trimEnd,
      title: typeof m.title === 'string' ? m.title.slice(0, 96) : '',
      artist: typeof m.artist === 'string' ? m.artist.slice(0, 80) : '',
      caption: typeof m.caption === 'string' ? m.caption.slice(0, 240) : '',
      navigator: navEnabled ? (navRaw === 'none' ? lastNavRaw : navRaw) : 'none',
      navEnabled,
      lastNavigator: lastNavRaw,
      playStyle: VALID_AUDIO_PLAY_STYLES.includes(m.playStyle) ? m.playStyle : 'soft',
      playBtnBg: cleanOptHex(m.playBtnBg),
      playBtnColor: cleanOptHex(m.playBtnColor),
      playBtnAccent: cleanOptHex(m.playBtnAccent),
      navColor: cleanOptHex(m.navColor),
      navBgColor: cleanOptHex(m.navBgColor),
      navThumbColor: cleanOptHex(m.navThumbColor),
      vinylDiscColor: cleanOptHex(m.vinylDiscColor),
      vinylLabelColor: cleanOptHex(m.vinylLabelColor),
      componentOrder: compOrder,
      splitGroupId: typeof m.splitGroupId === 'string' && m.splitGroupId.trim() ? m.splitGroupId.trim().slice(0, 64) : '',
      splitLinks: normalizeAudioSplitLinks(m.splitLinks),
      coverSrc: typeof sanitizeImageSrc === 'function' ? sanitizeImageSrc(m.coverSrc || '') : '',
      tracks,
      activeTrackIndex,
      liked: Boolean(m.liked),
      shuffle: Boolean(m.shuffle),
      loopMode,
      repeat,
      currentTime,
      duration,
      fit: 'contain',
      radius: VALID_MEDIA_RADII.includes(m.radius) ? m.radius : 'round',
      aspect: VALID_MEDIA_ASPECTS.includes(m.aspect) ? m.aspect : 'auto'
    };
  }
  if (mediaType === 'pdf' || mediaType === 'embed') {
    const docSrc = sanitizeDocumentUrl(m.src || rawEmbed || rawUrl);
    const rawPage = Number(m.pdfPage);
    const pdfPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const rawPageCnt = Number(m.pageCount);
    const pageCount = Number.isFinite(rawPageCnt) && rawPageCnt >= 1 ? Math.floor(rawPageCnt) : 0;
    const cleanThumb = typeof m.thumbSrc === 'string' && m.thumbSrc.trim() ? sanitizeImageSrc(m.thumbSrc) : '';
    const out = {
      mediaType,
      src: mediaType === 'pdf' ? docSrc : '',
      url: rawUrl,
      embedUrl: mediaType === 'embed' ? sanitizeDocumentUrl(rawEmbed || rawUrl) : docSrc,
      youtubeId: '',
      isDirectVideo: false,
      trim: null,
      title: typeof m.title === 'string' ? m.title.slice(0, 96) : '',
      caption: typeof m.caption === 'string' ? m.caption.slice(0, 240) : '',
      fit: 'contain',
      radius: VALID_MEDIA_RADII.includes(m.radius) ? m.radius : 'soft',
      aspect: VALID_MEDIA_ASPECTS.includes(m.aspect) ? m.aspect : 'auto'
    };
    if (typeof m.sourceId === 'string' && m.sourceId.trim()) out.sourceId = m.sourceId.trim().slice(0, 96);
    if (typeof m.assetBlobId === 'string' && m.assetBlobId.trim()) out.assetBlobId = m.assetBlobId.trim().slice(0, 96);
    if (cleanThumb) out.thumbSrc = cleanThumb;
    if (mediaType === 'pdf') {
      if (pdfPage > 1) out.pdfPage = pdfPage;
      if (pageCount > 0) out.pageCount = pageCount;
    }
    if (mediaType === 'embed') {
      if (m.displayMode === 'bookmark') out.displayMode = 'bookmark';
      if (typeof m.description === 'string' && m.description.trim()) out.description = m.description.trim().slice(0, 320);
      if (typeof m.domain === 'string' && m.domain.trim()) out.domain = m.domain.trim().slice(0, 120);
      const cleanCover = typeof m.coverSrc === 'string' && m.coverSrc.trim() ? sanitizeImageSrc(m.coverSrc) : '';
      if (cleanCover) out.coverSrc = cleanCover;
      const cleanFav = typeof m.favicon === 'string' && m.favicon.trim() ? sanitizeDocumentUrl(m.favicon) : '';
      if (cleanFav) out.favicon = cleanFav;
    }
    return out;
  }
  if (mediaType === 'gallery') {
    const items = normalizeGalleryItems(m.items, m.src || '', m.caption || '');
    const galleryLayout = VALID_GALLERY_LAYOUTS.includes(m.galleryLayout) ? m.galleryLayout : 'stack';
    const rawMaxVis = Number(m.maxVisible);
    const maxVisible = Number.isFinite(rawMaxVis) ? Math.max(2, Math.min(8, Math.round(rawMaxVis))) : 5;
    const rawSens = Number(m.sensitivity);
    const sensitivity = Number.isFinite(rawSens) ? Math.max(40, Math.min(300, Math.round(rawSens))) : 120;
    const rawActive = Number(m.activeIndex);
    const activeIndex = items.length && Number.isFinite(rawActive)
      ? Math.max(0, Math.min(items.length - 1, Math.round(rawActive)))
      : 0;
    const rawStackIndex = Number(m.stackIndex);
    const stackIndex = items.length && Number.isFinite(rawStackIndex)
      ? ((Math.round(rawStackIndex) % items.length) + items.length) % items.length
      : 0;
    const rawAccRatio = Number(m.accordionExpandRatio);
    const accordionExpandRatio = Number.isFinite(rawAccRatio)
      ? Math.max(0.2, Math.min(0.9, Math.round(rawAccRatio * 100) / 100))
      : 0.52;
    const rawAccTilt = Number(m.accordionTilt);
    const accordionTilt = Number.isFinite(rawAccTilt)
      ? Math.max(0, Math.min(20, Math.round(rawAccTilt * 10) / 10))
      : 8;
    const rawAccParallax = Number(m.accordionParallax);
    const accordionParallax = Number.isFinite(rawAccParallax)
      ? Math.max(0, Math.min(1.5, Math.round(rawAccParallax * 100) / 100))
      : 0.5;
    const rawAccGap = Number(m.accordionGap);
    const accordionGap = Number.isFinite(rawAccGap)
      ? Math.max(0, Math.min(28, Math.round(rawAccGap)))
      : 10;
    const rawAccRadius = Number(m.accordionRadius);
    const accordionRadius = Number.isFinite(rawAccRadius)
      ? Math.max(0, Math.min(32, Math.round(rawAccRadius)))
      : 16;
    const rawAccDur = Number(m.accordionDuration);
    const accordionDuration = Number.isFinite(rawAccDur)
      ? Math.max(0.1, Math.min(2, Math.round(rawAccDur * 100) / 100))
      : 0.6;
    const rawAccStagger = Number(m.accordionStagger);
    const accordionStagger = Number.isFinite(rawAccStagger)
      ? Math.max(0, Math.min(0.4, Math.round(rawAccStagger * 100) / 100))
      : 0.06;
    const cleanAccHex = (v, fallback) => (typeof v === 'string' && v.trim() ? cleanHex(v.trim(), fallback) : fallback);
    return {
      mediaType: 'gallery',
      galleryLayout,
      items,
      maxVisible,
      randomRotation: m.randomRotation !== undefined ? Boolean(m.randomRotation) : true,
      sendToBackOnClick: m.sendToBackOnClick !== undefined ? Boolean(m.sendToBackOnClick) : true,
      sensitivity,
      activeIndex,
      stackIndex,
      accordionOrientation: VALID_ACCORDION_ORIENTATIONS.includes(m.accordionOrientation) ? m.accordionOrientation : 'horizontal',
      accordionTrigger: VALID_ACCORDION_TRIGGERS.includes(m.accordionTrigger) ? m.accordionTrigger : 'hover',
      accordionGrayscale: m.accordionGrayscale !== undefined ? Boolean(m.accordionGrayscale) : true,
      accordionLabels: m.accordionLabels !== undefined ? Boolean(m.accordionLabels) : true,
      accordionBackdrop: m.accordionBackdrop !== undefined ? Boolean(m.accordionBackdrop) : true,
      accordionExpandRatio,
      accordionTilt,
      accordionParallax,
      accordionGap,
      accordionRadius,
      accordionDuration,
      accordionStagger,
      accordionAccent: cleanAccHex(m.accordionAccent, '#ffffff'),
      accordionOverlay: cleanAccHex(m.accordionOverlay, '#0b0b0c'),
      accordionText: cleanAccHex(m.accordionText, '#ffffff'),
      src: items[0]?.src || '',
      url: rawUrl,
      embedUrl: '',
      youtubeId: '',
      isDirectVideo: false,
      trim: null,
      caption: typeof m.caption === 'string' ? m.caption.slice(0, 240) : '',
      fit: VALID_MEDIA_FITS.includes(m.fit) ? m.fit : 'cover',
      radius: VALID_MEDIA_RADII.includes(m.radius) ? m.radius : 'round',
      aspect: VALID_MEDIA_ASPECTS.includes(m.aspect) ? m.aspect : 'auto'
    };
  }
  const src = sanitizeImageSrc(m.src || '');
  const parsed = rawEmbed ? parseVideoEmbedUrl(rawEmbed) : (rawUrl ? parseVideoEmbedUrl(rawUrl) : null);
  const trim = m.trim !== undefined ? normalizeVideoTrim(m.trim) : (parsed?.trim || null);
  const baseEmbed = parsed ? parsed.embedUrl : '';
  const embedUrl = mediaType === 'video' && baseEmbed && !parsed?.isDirectVideo
    ? (m.trim !== undefined ? videoTrimUrl(baseEmbed, trim) : baseEmbed)
    : baseEmbed;
  const origSrc = mediaType === 'image' && m.origSrc ? sanitizeImageSrc(m.origSrc) : '';
  const cardBg = mediaType === 'image' && VALID_IMAGE_CARD_BGS.includes(m.cardBg) ? m.cardBg : 'auto';
  const isImgPng = mediaType === 'image' && cardBg !== 'none' && isPngImageSrc(src);
  const rawPad = mediaType === 'image' && m.pad !== undefined && m.pad !== null ? Number(m.pad) : NaN;
  const pad = Number.isFinite(rawPad) ? Math.max(0, Math.min(48, Math.round(rawPad))) : undefined;
  const rawNatRatio = mediaType === 'image' ? Number(m.naturalRatio) : NaN;
  const naturalRatio = Number.isFinite(rawNatRatio) && rawNatRatio > 0 ? Math.max(0.1, Math.min(10, Math.round(rawNatRatio * 10000) / 10000)) : 0;
  const crop = mediaType === 'image' ? normalizeImageCropMeta(m.crop) : null;
  const cleanThumb = typeof m.thumbSrc === 'string' && m.thumbSrc.trim() ? sanitizeImageSrc(m.thumbSrc) : '';
  const res = {
    mediaType,
    src,
    url: rawUrl,
    embedUrl,
    youtubeId: parsed?.youtubeId || '',
    isDirectVideo: parsed ? Boolean(parsed.isDirectVideo) : Boolean(m.isDirectVideo),
    trim,
    caption: typeof m.caption === 'string' ? m.caption.slice(0, 240) : '',
    fit: VALID_MEDIA_FITS.includes(m.fit) ? m.fit : (isImgPng ? 'contain' : 'cover'),
    radius: VALID_MEDIA_RADII.includes(m.radius) ? m.radius : (mediaType === 'video' ? 'soft' : 'round'),
    aspect: VALID_MEDIA_ASPECTS.includes(m.aspect) ? m.aspect : 'auto'
  };
  if (typeof m.sourceId === 'string' && m.sourceId.trim()) res.sourceId = m.sourceId.trim().slice(0, 96);
  if (typeof m.assetBlobId === 'string' && m.assetBlobId.trim()) res.assetBlobId = m.assetBlobId.trim().slice(0, 96);
  if (cleanThumb) res.thumbSrc = cleanThumb;
  if (origSrc && origSrc !== src) res.origSrc = origSrc;
  if (cardBg !== 'auto') res.cardBg = cardBg;
  if (pad !== undefined) res.pad = pad;
  if (naturalRatio > 0) res.naturalRatio = naturalRatio;
  if (crop) res.crop = crop;
  return res;
}

const VALID_TABLE_CELL_ITEM_KINDS = ['image', 'video', 'audio', 'pdf', 'embed', 'gallery', 'card'];

const PRESERVED_CELL_ITEM_STYLE_KEYS = [
  'fill', 'textColor', 'borderColor', 'borderStyle', 'borderWidth',
  'shadow', 'shadowColor', 'shape', 'font', 'size', 'bold', 'italic',
  'underline', 'strike', 'fontWeight', 'align', 'cardPadding',
  'letterSpacing', 'lineHeight', 'textTransform', 'widgetColor',
  'headerStyle', 'icon', 'iconPos', 'iconStyle', 'checkStyle', 'bulletStyle',
  'numberStyle', 'listRowStyle', 'pattern', 'progressVal', 'rating',
  'customWidth', 'customHeight'
];

function sanitizeTableCellItemNodeStyle(rawStyle) {
  if (!rawStyle || typeof rawStyle !== 'object' || Array.isArray(rawStyle)) return null;
  const out = {};
  let hasAny = false;
  for (const key of PRESERVED_CELL_ITEM_STYLE_KEYS) {
    const val = rawStyle[key];
    if (val === undefined || val === null || val === '') continue;
    if (key === 'customWidth') {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0) { out[key] = Math.max(80, Math.min(960, Math.round(n))); hasAny = true; }
    } else if (key === 'customHeight') {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0) { out[key] = Math.max(48, Math.min(900, Math.round(n))); hasAny = true; }
    } else if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      out[key] = val;
      hasAny = true;
    }
  }
  return hasAny ? out : null;
}

function sanitizeTableCellCardSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const snap = {
    title: typeof raw.title === 'string' ? raw.title.slice(0, 600) : '',
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle.slice(0, 600) : ''
  };
  if (typeof raw.titleHtml === 'string' && raw.titleHtml) snap.titleHtml = raw.titleHtml;
  if (typeof raw.subtitleHtml === 'string' && raw.subtitleHtml) snap.subtitleHtml = raw.subtitleHtml;
  if (raw.content && typeof raw.content === 'object') snap.content = structuredClone(raw.content);
  if (Array.isArray(raw.blocks) && raw.blocks.length) {
    // Strip nested tables inside cell cards to prevent recursive table nesting
    snap.blocks = structuredClone(raw.blocks.filter(b => b && b.kind !== 'table'));
  }
  if (Array.isArray(raw.rows) && raw.rows.length) snap.rows = structuredClone(raw.rows);
  if (Array.isArray(raw.attachments) && raw.attachments.length) snap.attachments = structuredClone(raw.attachments);
  if (raw.pageBlock) snap.pageBlock = true;
  if (raw.pageBlockRole) snap.pageBlockRole = String(raw.pageBlockRole);
  if (raw.lineType) snap.lineType = String(raw.lineType);
  if (raw.done) snap.done = true;
  const cleanSt = sanitizeTableCellItemNodeStyle(raw.style);
  if (cleanSt) snap.style = cleanSt;
  return snap;
}

function normalizeTableCellItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawKind = raw.kind === 'photo' ? 'image' : raw.kind;
  const kind = VALID_TABLE_CELL_ITEM_KINDS.includes(rawKind) ? rawKind : '';
  if (!kind) return null;
  const id = typeof raw.id === 'string' && raw.id.trim()
    ? raw.id.trim().slice(0, 64)
    : `tci_${Math.random().toString(36).slice(2, 9)}`;
  if (kind === 'card') {
    const snap = sanitizeTableCellCardSnapshot(raw.cardSnapshot || raw);
    const cleanNodeStyle = sanitizeTableCellItemNodeStyle(raw.nodeStyle || snap?.style);
    const base = {
      id,
      kind: 'card',
      title: typeof raw.title === 'string' ? raw.title.slice(0, 300) : (snap?.title || 'Card'),
      cardSnapshot: snap || { title: typeof raw.title === 'string' ? raw.title.slice(0, 300) : 'Card', subtitle: '' }
    };
    if (raw.width !== undefined && Number.isFinite(Number(raw.width)) && Number(raw.width) > 0) {
      base.width = Math.max(88, Math.min(960, Math.round(Number(raw.width))));
    }
    if (raw.height !== undefined && Number.isFinite(Number(raw.height)) && Number(raw.height) > 0) {
      base.height = Math.max(48, Math.min(900, Math.round(Number(raw.height))));
    }
    if (cleanNodeStyle) base.nodeStyle = cleanNodeStyle;
    return base;
  }
  const cfg = normalizeCanvasMediaConfig({
    ...raw,
    mediaType: kind
  });
  const base = { ...cfg, id, kind };
  if (raw.width !== undefined && Number.isFinite(Number(raw.width)) && Number(raw.width) > 0) {
    base.width = Math.max(80, Math.min(960, Math.round(Number(raw.width))));
  }
  if (raw.height !== undefined && Number.isFinite(Number(raw.height)) && Number(raw.height) > 0) {
    base.height = Math.max(48, Math.min(900, Math.round(Number(raw.height))));
  }
  const cleanNodeStyle = sanitizeTableCellItemNodeStyle(raw.nodeStyle);
  if (cleanNodeStyle) base.nodeStyle = cleanNodeStyle;
  return base;
}

function normalizeTableCellItems(rawMap, rowCount, colCount) {
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return null;
  const out = {};
  let hasAny = false;
  for (const [k, list] of Object.entries(rawMap)) {
    const m = /^(\d+):(\d+)$/.exec(k);
    if (!m) continue;
    const r = Number(m[1]);
    const c = Number(m[2]);
    if (r < 0 || c < 0 || r >= rowCount || c >= colCount) continue;
    if (!Array.isArray(list) || !list.length) continue;
    const clean = list.map(normalizeTableCellItem).filter(Boolean).slice(0, 12);
    if (clean.length) {
      out[`${r}:${c}`] = clean;
      hasAny = true;
    }
  }
  return hasAny ? out : null;
}

function estimateTableCellItemHeight(item) {
  if (!item || typeof item !== 'object') return 0;
  if (item.height && Number.isFinite(Number(item.height)) && Number(item.height) > 0) {
    return Math.round(Number(item.height));
  }
  if (item.kind === 'card') return 92;
  if (item.kind === 'audio') {
    const nav = item.navigator || 'bar';
    if (nav === 'vinyl') return 296;
    if (nav === 'vinyl-sleeve') return 232;
    if (nav === 'editorial') return 112;
    if (nav === 'none') return 62;
    if (nav === 'minimal') return 72;
    return 96;
  }
  if (item.kind === 'video') return item.embedUrl ? (item.height || 132) : 92;
  if (item.kind === 'pdf') return item.src ? (item.height || 164) : 84;
  if (item.kind === 'embed') return (item.embedUrl || item.url) ? (item.height || 148) : 84;
  if (item.kind === 'gallery') return (Array.isArray(item.items) && item.items.length) ? (item.height || 156) : 84;
  return item.src ? (item.height || 120) : 78;
}

function tableCellItemsTotalHeight(tbl, rowIdx) {
  if (!tbl || !tbl.cellItems || typeof tbl.cellItems !== 'object') return 0;
  const colCount = Array.isArray(tbl.rows?.[0]) ? tbl.rows[0].length : 0;
  let maxH = 0;
  for (let c = 0; c < colCount; c++) {
    const items = tbl.cellItems[`${rowIdx}:${c}`];
    if (!Array.isArray(items) || !items.length) continue;
    let sum = 22; // cell top text + padding
    for (let i = 0; i < items.length; i++) {
      sum += estimateTableCellItemHeight(items[i]) + (i > 0 ? 6 : 0);
    }
    if (sum > maxH) maxH = sum;
  }
  return maxH;
}

function tableCellItemsMinWidth(tbl) {
  if (!tbl || !tbl.cellItems || typeof tbl.cellItems !== 'object') return 0;
  const colCount = Array.isArray(tbl.rows?.[0]) ? tbl.rows[0].length : 0;
  if (colCount <= 0) return 0;
  let hasAny = false;
  let total = 36;
  for (let c = 0; c < colCount; c++) {
    let colMin = 92;
    for (const [k, items] of Object.entries(tbl.cellItems)) {
      if (!Array.isArray(items) || !items.length) continue;
      const parts = k.split(':');
      if (Number(parts[1]) !== c) continue;
      hasAny = true;
      for (const it of items) {
        const savedW = it && Number.isFinite(Number(it.width)) ? Math.round(Number(it.width)) : 0;
        if (savedW > 0) colMin = Math.max(colMin, Math.min(480, savedW + 14));
        else if (it && it.kind === 'audio' && (it.navigator === 'vinyl' || it.navigator === 'vinyl-sleeve')) colMin = Math.max(colMin, 240);
        else colMin = Math.max(colMin, 186);
      }
    }
    total += colMin;
  }
  return hasAny ? Math.min(1120, total) : 0;
}

function remapTableCellItems(cellItems, rowCount, colCount, mapper) {
  if (!cellItems || typeof cellItems !== 'object') return null;
  const next = {};
  let hasAny = false;
  for (const [k, items] of Object.entries(cellItems)) {
    const m = /^(\d+):(\d+)$/.exec(k);
    if (!m || !Array.isArray(items) || !items.length) continue;
    const mapped = mapper(Number(m[1]), Number(m[2]));
    if (!mapped) continue;
    const [nr, nc] = mapped;
    if (nr < 0 || nc < 0 || nr >= rowCount || nc >= colCount) continue;
    next[`${nr}:${nc}`] = items.map(it => ({ ...it }));
    hasAny = true;
  }
  return hasAny ? next : null;
}

function normalizeTableObject(rawTbl) {
  if (!rawTbl || typeof rawTbl !== 'object' || !Array.isArray(rawTbl.rows) || !rawTbl.rows.length) return null;
  const colCount = Math.max(1, Math.min(6, Math.max(...rawTbl.rows.map(r => Array.isArray(r) ? r.length : 0))));
  const rows = rawTbl.rows.slice(0, 10).map(r => {
    const arr = Array.isArray(r) ? r.slice(0, colCount).map(c => String(c ?? '')) : [];
    while (arr.length < colCount) arr.push('');
    return arr;
  });
  const rawW = Array.isArray(rawTbl.colWidths) && rawTbl.colWidths.length === colCount
    ? rawTbl.colWidths.map(w => Math.max(12, Math.min(82, Number(w) || (100 / colCount))))
    : Array.from({ length: colCount }, () => Math.round((100 / colCount) * 10) / 10);
  const sumW = rawW.reduce((a, b) => a + b, 0) || 100;
  const colWidths = rawW.map(w => Math.round((w / sumW) * 1000) / 10);
  const rowHeights = Array.isArray(rawTbl.rowHeights)
    ? rows.map((_, i) => {
        const h = Number(rawTbl.rowHeights[i]);
        return Number.isFinite(h) && h >= 18 ? Math.min(900, Math.round(h)) : null;
      })
    : rows.map(() => null);
  const out = { rows, colWidths, rowHeights };
  if (rawTbl.style === 'schedule' || rawTbl.style === 'ledger') out.style = rawTbl.style;
  const cellItems = normalizeTableCellItems(rawTbl.cellItems, rows.length, colCount);
  if (cellItems) out.cellItems = cellItems;
  return out;
}

// List and text-box containers own the display order. The individual rows use the
// same stable block IDs, keyboard handling and drag projection as other card paragraphs.
function isListGroup(b) {
  return Boolean(b && b.kind === 'container' && (b.bulletList === true || b.listType === 'bullet' || b.listType === 'check' || b.listType === 'number'));
}
function listGroupType(b) {
  if (!b || b.kind !== 'container') return '';
  if (b.listType === 'check') return 'check';
  if (b.listType === 'number') return 'number';
  if (b.listType === 'bullet' || b.bulletList === true) return 'bullet';
  return '';
}
function bulletGroup(n,children,listType='bullet') {
  const group={
    ...createCustomBlockObj('container'),
    ...(listType==='bullet' ? {bulletList:true} : {}),
    listType,
    title:'',
    children
  };
  (n.blocks ||= []).push(group);
  return group;
}
function textBoxGroup(n,raw) {
  const para=bulletRow({type:'text',text:raw.text||'',done:false},raw.html||'');
  (n.blocks ||= []).push(para);
  const out = {
    id:raw.id,
    kind:'container',
    textBox:true,
    title:'',
    flow:'vertical',
    collapsed:false,
    placeholder:typeof raw.placeholder==='string'?raw.placeholder:'Write text…',
    height:Number.isFinite(Number(raw.height))?Math.max(24,Math.min(340,Math.round(Number(raw.height)))):48,
    overflow:raw.overflow==='scroll'?'scroll':'grow',
    children:[para.id]
  };
  if (typeof raw.blockBg === 'string' && raw.blockBg) out.blockBg = raw.blockBg;
  if (raw.blockBorder) out.blockBorder = raw.blockBorder;
  if (typeof raw.blockBorderColor === 'string' && raw.blockBorderColor) out.blockBorderColor = raw.blockBorderColor;
  if (raw.blockRadius) out.blockRadius = raw.blockRadius;
  if (raw.blockPattern) out.blockPattern = raw.blockPattern;
  if (raw.blockAlign) out.blockAlign = raw.blockAlign;
  return out;
}
function bulletRow(line,html='') {
  return {...createCustomBlockObj('textbox'),paragraph:true,placeholder:'',lineType:line.type||'text',
    done:!!line.done,text:line.text||'',html};
}
function bulletScopes(n) {
  return [...(n.blocks||[]).filter(b=>b.kind==='container' && !isListGroup(b)).map(b=>b.children),
          ...(n.rows||[]).flatMap(row=>row.cols.map(col=>col.keys)),n.blockOrder];
}
function expandBulletNote(n,lines,html) {
  if (!lines.some(l=>l.type==='bullet' || l.type==='check' || l.type==='number')) return [];
  n.blockOrder=effectiveBlockOrder(n);
  const rows=lines.map((l,i)=>bulletRow(l,html?.[i]||''));
  const scope=bulletScopes(n).find(keys=>keys.includes('note')) || n.blockOrder;
  const noteIdx=scope.indexOf('note');
  if (noteIdx>=0) scope.splice(noteIdx,1,...rows.map(b=>b.id));
  else scope.push(...rows.map(b=>b.id));
  (n.blocks ||= []).push(...rows);
  n.content=null;
  delete n.noteHtmlLines;
  return rows;
}
function organizeBullets(n) {
  if (Array.isArray(n.blocks)) {
    for (let i=0;i<n.blocks.length;i++) {
      const b=n.blocks[i];
      if (b && b.kind==='textbox' && !b.paragraph) {
        n.blocks[i]=textBoxGroup(n,b);
      }
    }
  }
  if (n.content) expandBulletNote(n,contentToNoteLines(n.content),n.noteHtmlLines);
  if (!n.blocks?.some(b=>isListGroup(b) || (b.paragraph && (b.lineType==='bullet' || b.lineType==='check' || b.lineType==='number')))) return;
  const map=new Map(n.blocks.map(b=>[b.id,b]));
  const rowListType=k=>{
    const blk=map.get(k);
    return (blk?.paragraph && (blk.lineType==='bullet' || blk.lineType==='check' || blk.lineType==='number')) ? blk.lineType : '';
  };
  const owned=new Set([...n.blocks.flatMap(b=>b.children||[]),...(n.rows||[]).flatMap(r=>r.cols.flatMap(c=>c.keys))]);
  n.blockOrder=effectiveBlockOrder(n).filter(k=>!owned.has(k));
  const removed=new Set();
  for (const keys of bulletScopes(n)) {
    const out=[];
    let group=null;
    let groupType='';
    for (const key of keys) {
      const b=map.get(key);
      if (isListGroup(b)) {
        const expectedType=listGroupType(b);
        // A blank Enter or Backspace exits the list without losing subsequent items.
        group=null;
        groupType='';
        let reusedOriginal=false;
        for (const id of [...b.children]) {
          const rType=rowListType(id);
          if (!rType) {
            if (map.has(id) || DEFAULT_BLOCK_ORDER.includes(id)) out.push(id);
            group=null; groupType=''; continue;
          }
          if (!group || groupType!==rType) {
            if (!reusedOriginal && rType===expectedType) {
              group=b;
              group.children=[];
              reusedOriginal=true;
            } else {
              group=bulletGroup(n,[],rType);
            }
            groupType=rType;
            out.push(group.id);
          }
          group.children.push(id);
        }
        if (!reusedOriginal) removed.add(key);
      } else {
        const rType=rowListType(key);
        if (rType) {
          if (!group || groupType!==rType) {
            group=bulletGroup(n,[],rType);
            groupType=rType;
            out.push(group.id);
          }
          group.children.push(key);
        } else {
          out.push(key);
          group=null;
          groupType='';
        }
      }
    }
    keys.splice(0,keys.length,...out);
  }
  for (const id of removed) {
    if (n.rows?.some(row=>row.cols.some(col=>!col.keys.length))) detachBlockFromContainersAndRows(n,id);
  }
  n.blocks=n.blocks.filter(b=>!removed.has(b.id));
  n.blockOrder=effectiveBlockOrder(n);
}
function listOf(n,id) {
  return n.blocks?.find(b=>isListGroup(b) && b.children.includes(id));
}
function textBoxOf(n,id) {
  return n.blocks?.find(b=>b.kind==='container' && b.textBox && b.children.includes(id));
}
function ancestorTextBoxOf(n,id) {
  let cur=id;
  const seen=new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const parent=n.blocks?.find(b=>b.kind==='container' && b.children.includes(cur));
    if (!parent) return null;
    if (parent.textBox) return parent;
    cur=parent.id;
  }
  return null;
}
function startBulletAt(host, offset, listType='bullet', done=false) {
  const n=node(host.closest('.node').dataset.id);
  const key=host.closest('[data-inner-block]').dataset.innerBlock;
  let focus=key;
  pushHistory();
  if (key==='note') {
    const editor=host.closest('[data-note-editor]');
    const lines=readNoteLinesFromEditor(editor);
    if (!n.content) n.blockOrder=noteAtEnd(n);
    const idx=Array.from(editor.querySelectorAll('.note-line-body')).indexOf(host);
    const rows=expandBulletNote(n,lines,lines.map(l=>l.html));
    focus=rows[idx].id;
  } else {
    const b=n.blocks.find(b=>b.id===key);
    Object.assign(b,{paragraph:true,lineType:listType,text:cardTextValue(host),html:cardInlineHTML(host),done:Boolean(done)});
  }
  organizeBullets(n);
  focusCardBlock(n,focus,offset);
}
function pasteBulletRows(n,block,parts,lines,defaultType='bullet') {
  const [left,right]=parts;
  const parsed=lines.map(raw=>{
    if (defaultType==='bullet') return {type:'bullet',text:raw.replace(/^\s*[-*•]\s+/,''),done:false};
    if (defaultType==='check') {
      const m=/^\s*\[([\s\u00A0]*|[xX])\]\s+(.*)$/.exec(raw);
      return m ? {type:'check',text:m[2],done:m[1].toLowerCase()==='x'} : {type:'check',text:raw.replace(/^\s*[-*•]\s+/,''),done:false};
    }
    return {type:'text',text:raw,done:false};
  });
  block.text=left.text+parsed[0].text;
  block.html=left.html+escapeHTML(parsed[0].text);
  if (defaultType==='check' && !left.text) block.done=parsed[0].done;
  let current=block;
  for (const item of parsed.slice(1)) current=appendParagraph(n,current.id,{type:item.type,done:item.done,text:item.text,html:escapeHTML(item.text)});
  const offset=current.text.length;
  current.text+=right.text;
  current.html+=right.html;
  return {id:current.id,offset};
}

function sanitizeImageSrc(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  if (!s) return '';
  if (/^idb:\/\/[a-zA-Z0-9_-]+$/i.test(s) || /^data:image\/[a-z0-9.+-]+;base64,/i.test(s) || /^blob:/i.test(s) || /^https?:\/\//i.test(s) || s.startsWith('/')) {
    return s;
  }
  return '';
}

function sanitizeAudioSrc(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  if (!s) return '';
  if (/^idb:\/\/[a-zA-Z0-9_-]+$/i.test(s) || /^data:audio\/[a-z0-9.+-]+;base64,/i.test(s) || /^blob:/i.test(s) || /^https?:\/\//i.test(s) || s.startsWith('/')) {
    return s;
  }
  return '';
}

function formatAudioTime(seconds) {
  const n = Number(seconds);
  if (!Number.isFinite(n) || n <= 0) return '0:00';
  const total = Math.floor(n);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function deriveAudioTitleFromFilename(name) {
  const raw = String(name || '').trim();
  if (!raw) return 'Untitled Track';
  const base = raw.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return base.slice(0, 80) || 'Untitled Track';
}

function normalizeAttachment(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const category = VALID_ATTACHMENT_CATEGORIES.includes(raw.category) ? raw.category : '';
  if (!category) return null;
  const typeSet = VALID_ATTACHMENT_TYPES[category];
  const type = typeof raw.type === 'string' && typeSet && (Array.isArray(typeSet) ? typeSet.includes(raw.type) : typeSet.has(raw.type)) ? raw.type : '';
  if (!type) return null;
  const id = typeof raw.id === 'string' && raw.id.trim()
    ? raw.id.trim().slice(0, 32)
    : `att_${Math.random().toString(36).slice(2, 9)}`;
  const defaultAnchor = category === 'badge' ? 'top-left'
    : (category === 'mount' ? (FRAME_MOUNT_TYPES.has(type) ? 'frame' : 'top-center')
      : (category === 'sticker' ? 'top-right' : 'top-left'));
  const anchor = VALID_ATTACHMENT_ANCHORS.includes(raw.anchor) ? raw.anchor : defaultAnchor;
  const color = typeof raw.color === 'string' ? (raw.color === '' ? '' : cleanHex(raw.color, '')) : '';
  const inkColor = typeof raw.inkColor === 'string' ? (raw.inkColor === '' ? '' : cleanHex(raw.inkColor, '')) : '';
  const accentColor = typeof raw.accentColor === 'string' ? (raw.accentColor === '' ? '' : cleanHex(raw.accentColor, '')) : '';
  const out = { id, category, type, anchor, color };
  if (inkColor) out.inkColor = inkColor;
  if (accentColor) out.accentColor = accentColor;
  if (category === 'badge') {
    out.text = typeof raw.text === 'string' ? raw.text.slice(0, 32) : '';
    out.auto = raw.auto === undefined ? !out.text : Boolean(raw.auto);
    out.autoFormat = ['plain', 'leading-zero', 'alpha', 'prefix'].includes(raw.autoFormat) ? raw.autoFormat : 'leading-zero';
    out.prefix = typeof raw.prefix === 'string' ? raw.prefix.trim().slice(0, 14).toUpperCase() : 'STEP';
  } else if (category === 'icon') {
    out.iconStyle = VALID_ICON_STYLES.includes(raw.iconStyle) ? raw.iconStyle : 'line';
  }
  if (typeof raw.hyperlinkId === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(raw.hyperlinkId.trim())) {
    out.hyperlinkId = raw.hyperlinkId.trim();
  }
  return out;
}

function normalizeNode(n) {
  if (!n || typeof n !== 'object') return n;
  if (n.indents && (typeof n.indents !== 'object' || Array.isArray(n.indents))) delete n.indents;
  n.id = String(n.id || uid());
  n.parent = n.parent === null || n.parent === undefined ? null : String(n.parent);
  n.title = typeof n.title === 'string' ? n.title : 'Untitled';
  n.subtitle = typeof n.subtitle === 'string' ? n.subtitle : '';
  n.collapsed = Boolean(n.collapsed);
  const m = n.mapping && typeof n.mapping === 'object' ? n.mapping : {};
  n.mapping = {
    mode: VALID_MODES.includes(m.mode) ? m.mode : 'page',
    database: typeof m.database === 'string' && m.database.trim() ? m.database.trim() : 'Brand',
    location: m.location === 'root' ? 'root' : 'auto'
  };
  if (n.content && typeof n.content === 'object') {
    if (n.content.kind === 'text') {
      n.content = { kind: 'text', text: typeof n.content.text === 'string' ? n.content.text : '' };
    } else if (n.content.kind === 'bullets') {
      const items = Array.isArray(n.content.items)
        ? n.content.items.map(it => typeof it === 'string' ? it : (it && typeof it.text === 'string' ? it.text : '')).filter(Boolean)
        : [];
      n.content = items.length ? { kind: 'bullets', items } : null;
    } else if (n.content.kind === 'check') {
      const items = Array.isArray(n.content.items)
        ? n.content.items.map(it => ({ text: typeof it === 'string' ? it : String(it.text || ''), done: Boolean(it && it.done) })).filter(it => it.text)
        : [];
      n.content = items.length ? { kind: 'check', items } : null;
    } else {
      n.content = null;
    }
  } else {
    n.content = null;
  }
  n.style = n.style && typeof n.style === 'object' ? { ...n.style } : {};
  if (typeof n.counterGroupId === 'string' && n.counterGroupId.trim()) {
    n.counterGroupId = n.counterGroupId.trim().slice(0, 80);
  } else if (typeof n.style.counterGroupId === 'string' && n.style.counterGroupId.trim()) {
    n.counterGroupId = n.style.counterGroupId.trim().slice(0, 80);
    delete n.style.counterGroupId;
  } else {
    delete n.counterGroupId;
  }
  if (n.counterStart !== undefined && n.counterStart !== null) {
    const cs = Math.round(Number(n.counterStart));
    if (Number.isFinite(cs) && cs >= 1) n.counterStart = cs;
    else delete n.counterStart;
  }
  if (typeof n.capLabel === 'string') n.capLabel = n.capLabel.slice(0, 32);
  if (n.x !== undefined && n.x !== null && Number.isFinite(Number(n.x))) n.x = Math.round(Number(n.x));
  else delete n.x;
  if (n.y !== undefined && n.y !== null && Number.isFinite(Number(n.y))) n.y = Math.round(Number(n.y));
  else delete n.y;

  if (n.table !== undefined) {
    const cleanTbl = normalizeTableObject(n.table);
    if (cleanTbl) n.table = cleanTbl;
    else delete n.table;
  }

  // Normalize optional custom blocks (image, video, textbox, heading, container, table)
  const validBlkIds = new Set();
  if (Array.isArray(n.blocks) && n.blocks.length) {
    const cleanBlocks = [];
    for (const rawBlk of n.blocks) {
      if (!rawBlk || typeof rawBlk !== 'object' || !VALID_CUSTOM_BLOCK_KINDS.includes(rawBlk.kind)) continue;
      const bid = typeof rawBlk.id === 'string' && rawBlk.id.trim() ? rawBlk.id.trim() : `blk_${Math.random().toString(36).slice(2, 8)}`;
      if (validBlkIds.has(bid)) continue;
      validBlkIds.add(bid);
      if (rawBlk.kind === 'image') {
        const cleanImg = {
          id: bid,
          kind: 'image',
          src: sanitizeImageSrc(rawBlk.src),
          height: Number.isFinite(Number(rawBlk.height)) ? Math.max(54, Math.min(340, Math.round(Number(rawBlk.height)))) : 114
        };
        if (rawBlk.fit === 'contain' || rawBlk.fit === 'cover') cleanImg.fit = rawBlk.fit;
        if (typeof rawBlk.caption === 'string' && rawBlk.caption.trim()) cleanImg.caption = rawBlk.caption.trim().slice(0, 240);
        if (typeof rawBlk.blockBg === 'string') cleanImg.blockBg = rawBlk.blockBg === '' || rawBlk.blockBg === 'glass' ? rawBlk.blockBg : cleanHex(rawBlk.blockBg, '');
        if (['none', 'subtle', 'ink', 'solid', 'dashed'].includes(rawBlk.blockBorder)) cleanImg.blockBorder = rawBlk.blockBorder;
        if (typeof rawBlk.blockBorderColor === 'string') cleanImg.blockBorderColor = rawBlk.blockBorderColor === '' ? '' : cleanHex(rawBlk.blockBorderColor, '');
        if (['sharp', 'soft', 'round', 'pill'].includes(rawBlk.blockRadius)) cleanImg.blockRadius = rawBlk.blockRadius;
        cleanBlocks.push(cleanImg);
      } else if (rawBlk.kind === 'video') {
        const parsed = rawBlk.url ? parseVideoEmbedUrl(rawBlk.url) : null;
        const rawEmbed = typeof rawBlk.embedUrl === 'string' ? rawBlk.embedUrl.trim() : '';
        const parsedEmbed = !parsed && rawEmbed ? parseVideoEmbedUrl(rawEmbed) : null;
        const baseEmbed = parsed ? parsed.embedUrl : (parsedEmbed ? parsedEmbed.embedUrl : rawEmbed);
        const isDirectVideo = parsed ? parsed.isDirectVideo : (parsedEmbed ? parsedEmbed.isDirectVideo : Boolean(rawBlk.isDirectVideo));
        const trim = rawBlk.trim !== undefined ? normalizeVideoTrim(rawBlk.trim) : (parsed?.trim || parsedEmbed?.trim || null);
        const embedUrl = (!isDirectVideo && baseEmbed && rawBlk.trim !== undefined)
          ? videoTrimUrl(baseEmbed, trim)
          : baseEmbed;
        const cleanVid = {
          id: bid,
          kind: 'video',
          url: typeof rawBlk.url === 'string' ? rawBlk.url : '',
          embedUrl,
          isDirectVideo,
          height: Number.isFinite(Number(rawBlk.height)) ? Math.max(76, Math.min(340, Math.round(Number(rawBlk.height)))) : 132
        };
        const ytId = parsed?.youtubeId || parsedEmbed?.youtubeId || (typeof rawBlk.youtubeId === 'string' ? rawBlk.youtubeId : '');
        if (ytId) cleanVid.youtubeId = ytId;
        if (trim) cleanVid.trim = trim;
        if (typeof rawBlk.caption === 'string' && rawBlk.caption.trim()) cleanVid.caption = rawBlk.caption.trim().slice(0, 240);
        cleanBlocks.push(cleanVid);
      } else if (rawBlk.kind === 'embed') {
        const cleanUrl = typeof rawBlk.url === 'string' ? rawBlk.url.trim().slice(0, 2000) : '';
        const cleanEmbedUrl = typeof rawBlk.embedUrl === 'string' && rawBlk.embedUrl.trim()
          ? rawBlk.embedUrl.trim().slice(0, 2000)
          : cleanUrl;
        const displayMode = (rawBlk.displayMode === 'bookmark' || rawBlk.displayMode === 'link-card')
          ? rawBlk.displayMode
          : 'embed';
        const coverSrc = typeof rawBlk.coverSrc === 'string' ? rawBlk.coverSrc.trim().slice(0, 2000) : '';
        const defaultH = displayMode === 'bookmark'
          ? (coverSrc ? 210 : 124)
          : (displayMode === 'link-card' ? 104 : 180);
        const cleanEmb = {
          id: bid,
          kind: 'embed',
          url: cleanUrl,
          embedUrl: cleanEmbedUrl,
          displayMode,
          title: typeof rawBlk.title === 'string' ? rawBlk.title.trim().slice(0, 160) : '',
          description: typeof rawBlk.description === 'string' ? rawBlk.description.trim().slice(0, 320) : '',
          domain: typeof rawBlk.domain === 'string' ? rawBlk.domain.trim().slice(0, 120) : '',
          coverSrc,
          favicon: typeof rawBlk.favicon === 'string' ? rawBlk.favicon.trim().slice(0, 1200) : '',
          height: Number.isFinite(Number(rawBlk.height)) ? Math.max(88, Math.min(460, Math.round(Number(rawBlk.height)))) : defaultH
        };
        if (typeof rawBlk.caption === 'string' && rawBlk.caption.trim()) cleanEmb.caption = rawBlk.caption.trim().slice(0, 240);
        cleanBlocks.push(cleanEmb);
      } else if (rawBlk.kind === 'audio') {
        const cleanSrc = sanitizeAudioSrc(rawBlk.src || '');
        const rawDur = Number(rawBlk.duration);
        const duration = Number.isFinite(rawDur) && rawDur >= 0 ? Math.min(86400, Math.round(rawDur * 10) / 10) : 0;
        const rawCur = Number(rawBlk.currentTime);
        const currentTime = Number.isFinite(rawCur) && rawCur >= 0
          ? (duration > 0 ? Math.min(duration, Math.round(rawCur * 10) / 10) : Math.round(rawCur * 10) / 10)
          : 0;
        const cleanOptHex = (v) => (typeof v === 'string' && v.trim() ? cleanHex(v.trim(), '') : '');
        const navRaw = VALID_AUDIO_NAVIGATORS.includes(rawBlk.navigator) ? rawBlk.navigator : 'editorial';
        const lastNavRaw = VALID_AUDIO_NAVIGATORS.includes(rawBlk.lastNavigator) && rawBlk.lastNavigator !== 'none'
          ? rawBlk.lastNavigator
          : (navRaw !== 'none' ? navRaw : 'editorial');
        const navEnabled = rawBlk.navEnabled !== undefined ? Boolean(rawBlk.navEnabled) : (navRaw !== 'none');
        const rawTrimStart = Number(rawBlk.trimStart);
        const trimStart = Number.isFinite(rawTrimStart) && rawTrimStart >= 0
          ? (duration > 0 ? Math.min(Math.max(0, duration - 0.1), Math.round(rawTrimStart * 10) / 10) : Math.round(rawTrimStart * 10) / 10)
          : 0;
        const rawTrimEnd = rawBlk.trimEnd !== null && rawBlk.trimEnd !== undefined && rawBlk.trimEnd !== '' ? Number(rawBlk.trimEnd) : NaN;
        let trimEnd = null;
        if (Number.isFinite(rawTrimEnd) && rawTrimEnd > trimStart) {
          trimEnd = duration > 0 ? Math.min(duration, Math.round(rawTrimEnd * 10) / 10) : Math.round(rawTrimEnd * 10) / 10;
          if (trimEnd <= trimStart) trimEnd = null;
        }
        const blkLoopMode = VALID_AUDIO_LOOP_MODES.includes(rawBlk.loopMode)
          ? rawBlk.loopMode
          : (rawBlk.repeat ? 'one' : 'off');
        const blkRepeat = rawBlk.loopMode !== undefined ? (blkLoopMode !== 'off') : Boolean(rawBlk.repeat);
        const blkTracks = normalizeAudioTracks(rawBlk.tracks);
        const blkActiveTrackIndex = blkTracks.length
          ? Math.max(0, Math.min(blkTracks.length - 1, Math.round(Number(rawBlk.activeTrackIndex) || 0)))
          : 0;
        const cleanAud = {
          id: bid,
          kind: 'audio',
          src: cleanSrc,
          url: typeof rawBlk.url === 'string' ? rawBlk.url.trim().slice(0, 1000) : '',
          title: typeof rawBlk.title === 'string' && rawBlk.title.trim() ? rawBlk.title.trim().slice(0, 96) : '',
          artist: typeof rawBlk.artist === 'string' && rawBlk.artist.trim() ? rawBlk.artist.trim().slice(0, 80) : '',
          navigator: navEnabled ? (navRaw === 'none' ? lastNavRaw : navRaw) : 'none',
          navEnabled,
          lastNavigator: lastNavRaw,
          playStyle: VALID_AUDIO_PLAY_STYLES.includes(rawBlk.playStyle) ? rawBlk.playStyle : 'soft',
          playBtnBg: cleanOptHex(rawBlk.playBtnBg),
          playBtnColor: cleanOptHex(rawBlk.playBtnColor),
          playBtnAccent: cleanOptHex(rawBlk.playBtnAccent),
          navColor: cleanOptHex(rawBlk.navColor),
          navBgColor: cleanOptHex(rawBlk.navBgColor),
          navThumbColor: cleanOptHex(rawBlk.navThumbColor),
          vinylDiscColor: cleanOptHex(rawBlk.vinylDiscColor),
          vinylLabelColor: cleanOptHex(rawBlk.vinylLabelColor),
          componentOrder: normalizeAudioComponentOrder(rawBlk.componentOrder),
          trimStart,
          trimEnd,
          coverSrc: sanitizeImageSrc(rawBlk.coverSrc || ''),
          tracks: blkTracks,
          activeTrackIndex: blkActiveTrackIndex,
          liked: Boolean(rawBlk.liked),
          shuffle: Boolean(rawBlk.shuffle),
          loopMode: blkLoopMode,
          repeat: blkRepeat,
          currentTime,
          duration,
          height: Number.isFinite(Number(rawBlk.height)) ? Math.max(88, Math.min(220, Math.round(Number(rawBlk.height)))) : 108
        };
        if (typeof rawBlk.caption === 'string' && rawBlk.caption.trim()) cleanAud.caption = rawBlk.caption.trim().slice(0, 240);
        cleanBlocks.push(cleanAud);
      } else if (rawBlk.kind === 'textbox' || rawBlk.kind === 'heading') {
        const cleanBlk = {
          id: bid,
          kind: rawBlk.kind,
          text: typeof rawBlk.text === 'string' ? rawBlk.text : '',
          html: sanitizeInlineHTML(rawBlk.html),
          ...(rawBlk.paragraph ? { paragraph: true, lineType: ['bullet', 'check', 'number'].includes(rawBlk.lineType) ? rawBlk.lineType : 'text', done: !!rawBlk.done } : {}),
          placeholder: typeof rawBlk.placeholder === 'string' ? rawBlk.placeholder : (rawBlk.kind === 'heading' ? 'Heading…' : 'Type text…'),
          height: Number.isFinite(Number(rawBlk.height)) ? Math.max(24, Math.min(260, Math.round(Number(rawBlk.height)))) : (rawBlk.kind === 'heading' ? 32 : 48),
          overflow: rawBlk.overflow === 'scroll' ? 'scroll' : 'grow'
        };
        if (VALID_CHECK_STYLES.includes(rawBlk.checkStyle)) cleanBlk.checkStyle = rawBlk.checkStyle;
        if (VALID_CHECK_EFFECTS.includes(rawBlk.checkEffect)) cleanBlk.checkEffect = rawBlk.checkEffect;
        if (typeof rawBlk.checkColor === 'string') cleanBlk.checkColor = rawBlk.checkColor === '' ? '' : cleanHex(rawBlk.checkColor, '');
        if (VALID_CHECK_ANIMS.includes(rawBlk.checkAnim)) cleanBlk.checkAnim = rawBlk.checkAnim;
        if (Number.isFinite(Number(rawBlk.checkStiffness))) cleanBlk.checkStiffness = clampCheckStiffness(rawBlk.checkStiffness);
        if (Number.isFinite(Number(rawBlk.checkDamping))) cleanBlk.checkDamping = clampCheckDamping(rawBlk.checkDamping);
        if (VALID_BULLET_STYLES.includes(rawBlk.bulletStyle)) cleanBlk.bulletStyle = rawBlk.bulletStyle;
        if (typeof rawBlk.bulletColor === 'string') cleanBlk.bulletColor = rawBlk.bulletColor === '' ? '' : cleanHex(rawBlk.bulletColor, '');
        if (VALID_NUMBER_STYLES.includes(rawBlk.numberStyle)) cleanBlk.numberStyle = rawBlk.numberStyle;
        if (['plain', 'circle', 'sparkle'].includes(rawBlk.numberBadge)) cleanBlk.numberBadge = rawBlk.numberBadge;
        if (typeof rawBlk.numberColor === 'string') cleanBlk.numberColor = rawBlk.numberColor === '' ? '' : cleanHex(rawBlk.numberColor, '');
        if (VALID_LIST_ROW_STYLES.includes(rawBlk.listRowStyle)) cleanBlk.listRowStyle = rawBlk.listRowStyle;
        if (typeof rawBlk.blockBg === 'string') cleanBlk.blockBg = rawBlk.blockBg === '' || rawBlk.blockBg === 'glass' ? rawBlk.blockBg : cleanHex(rawBlk.blockBg, '');
        if (['none', 'subtle', 'ink', 'solid', 'dashed'].includes(rawBlk.blockBorder)) cleanBlk.blockBorder = rawBlk.blockBorder;
        if (typeof rawBlk.blockBorderColor === 'string') cleanBlk.blockBorderColor = rawBlk.blockBorderColor === '' ? '' : cleanHex(rawBlk.blockBorderColor, '');
        if (['sharp', 'soft', 'round', 'pill'].includes(rawBlk.blockRadius)) cleanBlk.blockRadius = rawBlk.blockRadius;
        if (VALID_PAPERS.includes(rawBlk.blockPattern)) cleanBlk.blockPattern = rawBlk.blockPattern;
        if (VALID_ALIGNS.includes(rawBlk.blockAlign)) cleanBlk.blockAlign = rawBlk.blockAlign;
        cleanBlocks.push(cleanBlk);
      } else if (rawBlk.kind === 'container') {
        const childKeys = Array.isArray(rawBlk.children)
          ? rawBlk.children.filter(k => typeof k === 'string' && k !== bid)
          : [];
        const cleanListType = rawBlk.listType === 'check' ? 'check'
          : (rawBlk.listType === 'number' ? 'number'
          : (rawBlk.listType === 'bullet' || rawBlk.bulletList === true ? 'bullet' : ''));
        const isTb = rawBlk.textBox === true;
        const cleanCtr = {
          id: bid,
          kind: 'container',
          ...(cleanListType === 'bullet' ? { bulletList: true, listType: 'bullet' }
            : (cleanListType === 'check' ? { listType: 'check' }
            : (cleanListType === 'number' ? { listType: 'number' } : {}))),
          ...(isTb ? {
            textBox: true,
            placeholder: typeof rawBlk.placeholder === 'string' ? rawBlk.placeholder : 'Write text…',
            height: Number.isFinite(Number(rawBlk.height)) ? Math.max(24, Math.min(340, Math.round(Number(rawBlk.height)))) : 48,
            overflow: rawBlk.overflow === 'scroll' ? 'scroll' : 'grow'
          } : {}),
          title: typeof rawBlk.title === 'string' ? rawBlk.title.slice(0, 36) : '',
          flow: rawBlk.flow === 'horizontal' ? 'horizontal' : 'vertical',
          collapsed: Boolean(rawBlk.collapsed),
          children: [...new Set(childKeys)]
        };
        if (VALID_CHECK_STYLES.includes(rawBlk.checkStyle)) cleanCtr.checkStyle = rawBlk.checkStyle;
        if (VALID_CHECK_EFFECTS.includes(rawBlk.checkEffect)) cleanCtr.checkEffect = rawBlk.checkEffect;
        if (typeof rawBlk.checkColor === 'string') cleanCtr.checkColor = rawBlk.checkColor === '' ? '' : cleanHex(rawBlk.checkColor, '');
        if (VALID_CHECK_ANIMS.includes(rawBlk.checkAnim)) cleanCtr.checkAnim = rawBlk.checkAnim;
        if (Number.isFinite(Number(rawBlk.checkStiffness))) cleanCtr.checkStiffness = clampCheckStiffness(rawBlk.checkStiffness);
        if (Number.isFinite(Number(rawBlk.checkDamping))) cleanCtr.checkDamping = clampCheckDamping(rawBlk.checkDamping);
        if (VALID_BULLET_STYLES.includes(rawBlk.bulletStyle)) cleanCtr.bulletStyle = rawBlk.bulletStyle;
        if (typeof rawBlk.bulletColor === 'string') cleanCtr.bulletColor = rawBlk.bulletColor === '' ? '' : cleanHex(rawBlk.bulletColor, '');
        if (VALID_NUMBER_STYLES.includes(rawBlk.numberStyle)) cleanCtr.numberStyle = rawBlk.numberStyle;
        if (['plain', 'circle', 'sparkle'].includes(rawBlk.numberBadge)) cleanCtr.numberBadge = rawBlk.numberBadge;
        if (typeof rawBlk.numberColor === 'string') cleanCtr.numberColor = rawBlk.numberColor === '' ? '' : cleanHex(rawBlk.numberColor, '');
        if (VALID_LIST_ROW_STYLES.includes(rawBlk.listRowStyle)) cleanCtr.listRowStyle = rawBlk.listRowStyle;
        if (typeof rawBlk.blockBg === 'string') cleanCtr.blockBg = rawBlk.blockBg === '' || rawBlk.blockBg === 'glass' ? rawBlk.blockBg : cleanHex(rawBlk.blockBg, '');
        if (['none', 'subtle', 'ink', 'solid', 'dashed'].includes(rawBlk.blockBorder)) cleanCtr.blockBorder = rawBlk.blockBorder;
        if (typeof rawBlk.blockBorderColor === 'string') cleanCtr.blockBorderColor = rawBlk.blockBorderColor === '' ? '' : cleanHex(rawBlk.blockBorderColor, '');
        if (['sharp', 'soft', 'round', 'pill'].includes(rawBlk.blockRadius)) cleanCtr.blockRadius = rawBlk.blockRadius;
        if (VALID_PAPERS.includes(rawBlk.blockPattern)) cleanCtr.blockPattern = rawBlk.blockPattern;
        if (['none', 'compact', 'normal', 'spacious'].includes(rawBlk.containerPad)) cleanCtr.containerPad = rawBlk.containerPad;
        if (['default', 'hidden', 'bar', 'num-cell'].includes(rawBlk.containerHeader)) cleanCtr.containerHeader = rawBlk.containerHeader;
        if (rawBlk.containerDividers === true) cleanCtr.containerDividers = true;
        if (typeof rawBlk.containerBadge === 'string') cleanCtr.containerBadge = rawBlk.containerBadge.slice(0, 6);
        if (rawBlk.containerBadgeAuto === true) cleanCtr.containerBadgeAuto = true;
        if (typeof rawBlk.containerAccent === 'string') cleanCtr.containerAccent = rawBlk.containerAccent === '' ? '' : cleanHex(rawBlk.containerAccent, '');
        if (rawBlk.locked === true) cleanCtr.locked = true;
        if (!isTb && !cleanListType) {
          if (Number.isFinite(Number(rawBlk.height)) && Number(rawBlk.height) > 0) {
            cleanCtr.height = Math.max(44, Math.min(600, Math.round(Number(rawBlk.height))));
          }
          if (Number.isFinite(Number(rawBlk.width)) && Number(rawBlk.width) > 0) {
            cleanCtr.width = Math.max(80, Math.min(540, Math.round(Number(rawBlk.width))));
          }
        }
        cleanBlocks.push(cleanCtr);
      } else if (rawBlk.kind === 'widget') {
        const wType = [
          'monthly-30', 'weekly-pills', 'meal-plan', 'star-rating', 'time-clocks',
          'cred-fields', 'review-sheet', 'series-watch', 'top-goals', 'week-planner', 'story-card',
          'diamond-rating', 'water-cups', 'clock-face'
        ].includes(rawBlk.widgetType) ? rawBlk.widgetType : '';
        if (wType) {
          const cleanW = {
            id: bid,
            kind: 'widget',
            widgetType: wType,
            widgetColor: cleanHex(rawBlk.widgetColor, '#f59e0b')
          };
          if (wType === 'monthly-30') {
            cleanW.metaLeft = typeof rawBlk.metaLeft === 'string' ? rawBlk.metaLeft.slice(0, 40) : '';
            cleanW.metaRight = typeof rawBlk.metaRight === 'string' ? rawBlk.metaRight.slice(0, 24) : '';
            cleanW.doneDays = Array.isArray(rawBlk.doneDays) ? [...new Set(rawBlk.doneDays.map(Number).filter(d => d >= 1 && d <= 30))] : [];
          } else if (wType === 'weekly-pills') {
            cleanW.metaLeft = typeof rawBlk.metaLeft === 'string' ? rawBlk.metaLeft.slice(0, 40) : '';
            cleanW.metaRight = typeof rawBlk.metaRight === 'string' ? rawBlk.metaRight.slice(0, 24) : '';
            cleanW.doneDays = Array.isArray(rawBlk.doneDays) ? [...new Set(rawBlk.doneDays.map(Number).filter(d => d >= 0 && d <= 6))] : [];
          } else if (wType === 'meal-plan') {
            const defMeals = ['breakfast', 'lunch', 'dinner', 'snack'];
            cleanW.meals = defMeals.map((lbl, idx) => {
              const src = Array.isArray(rawBlk.meals) && rawBlk.meals[idx] ? rawBlk.meals[idx] : {};
              return {
                label: typeof src.label === 'string' && src.label.trim() ? src.label.slice(0, 18) : lbl,
                text: typeof src.text === 'string' ? src.text.slice(0, 80) : '',
                cups: Math.max(0, Math.min(4, Number(src.cups) || 0))
              };
            });
          } else if (wType === 'star-rating') {
            cleanW.variant = rawBlk.variant === 'diamond' ? 'diamond' : 'star';
            cleanW.label = typeof rawBlk.label === 'string' ? rawBlk.label.slice(0, 20) : (cleanW.variant === 'diamond' ? 'MY RATING' : 'DATE');
            cleanW.dateVal = typeof rawBlk.dateVal === 'string' ? rawBlk.dateVal.slice(0, 24) : '';
            cleanW.ratingVal = Math.max(0, Math.min(5, Number(rawBlk.ratingVal) || 0));
          } else if (wType === 'time-clocks') {
            cleanW.metaLeft = typeof rawBlk.metaLeft === 'string' ? rawBlk.metaLeft.slice(0, 32) : '';
            cleanW.metaRight = typeof rawBlk.metaRight === 'string' ? rawBlk.metaRight.slice(0, 24) : '';
            cleanW.doneDays = Array.isArray(rawBlk.doneDays) ? [...new Set(rawBlk.doneDays.map(Number).filter(d => d >= 0 && d <= 6))] : [];
            cleanW.ratingVal = Math.max(0, Math.min(5, Number(rawBlk.ratingVal) || 0));
          } else if (wType === 'cred-fields') {
            cleanW.metaLeft = typeof rawBlk.metaLeft === 'string' ? rawBlk.metaLeft.slice(0, 60) : '';
            cleanW.metaRight = typeof rawBlk.metaRight === 'string' ? rawBlk.metaRight.slice(0, 60) : '';
          } else if (wType === 'review-sheet') {
            cleanW.selectedCats = Array.isArray(rawBlk.selectedCats) ? [...new Set(rawBlk.selectedCats.map(Number).filter(i => i >= 0 && i <= 5))] : [];
            cleanW.detail = typeof rawBlk.detail === 'string' ? rawBlk.detail.slice(0, 300) : '';
            cleanW.dateVal = typeof rawBlk.dateVal === 'string' ? rawBlk.dateVal.slice(0, 24) : '';
            cleanW.ratingVal = Math.max(0, Math.min(5, Number(rawBlk.ratingVal) || 0));
          } else if (wType === 'series-watch') {
            cleanW.metaLeft = typeof rawBlk.metaLeft === 'string' ? rawBlk.metaLeft.slice(0, 48) : '';
            cleanW.metaRight = typeof rawBlk.metaRight === 'string' ? rawBlk.metaRight.slice(0, 48) : '';
            cleanW.detail = typeof rawBlk.detail === 'string' ? rawBlk.detail.slice(0, 240) : '';
            cleanW.posterSrc = sanitizeImageSrc(rawBlk.posterSrc);
            cleanW.ratingVal = Math.max(0, Math.min(5, Number(rawBlk.ratingVal) || 0));
          } else if (wType === 'top-goals') {
            cleanW.goals = [0, 1, 2].map(idx => {
              const src = Array.isArray(rawBlk.goals) && rawBlk.goals[idx] ? rawBlk.goals[idx] : {};
              return {
                title: typeof src.title === 'string' ? src.title.slice(0, 40) : '',
                notes: typeof src.notes === 'string' ? src.notes.slice(0, 140) : ''
              };
            });
          } else if (wType === 'week-planner') {
            cleanW.weekTag = typeof rawBlk.weekTag === 'string' ? rawBlk.weekTag.slice(0, 24) : '';
            const defDays = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
            cleanW.days = defDays.map((lbl, idx) => {
              const src = Array.isArray(rawBlk.days) && rawBlk.days[idx] ? rawBlk.days[idx] : {};
              return {
                label: lbl,
                margin: typeof src.margin === 'string' ? src.margin.slice(0, 16) : '',
                text: typeof src.text === 'string' ? src.text.slice(0, 120) : ''
              };
            });
          } else if (wType === 'story-card') {
            cleanW.posterSrc = sanitizeImageSrc(rawBlk.posterSrc);
            cleanW.label = typeof rawBlk.label === 'string' && rawBlk.label.trim() ? rawBlk.label.slice(0, 24) : 'STORY';
            cleanW.detail = typeof rawBlk.detail === 'string' ? rawBlk.detail.slice(0, 400) : '';
          } else if (wType === 'diamond-rating') {
            cleanW.label = typeof rawBlk.label === 'string' ? rawBlk.label.slice(0, 24) : 'RATING';
            cleanW.ratingVal = Math.max(0, Math.min(5, Number(rawBlk.ratingVal) || 0));
          } else if (wType === 'water-cups') {
            cleanW.label = typeof rawBlk.label === 'string' ? rawBlk.label.slice(0, 24) : 'WATER';
            cleanW.cups = Math.max(0, Math.min(8, Number(rawBlk.cups) || 0));
            cleanW.maxCups = Math.max(4, Math.min(8, Number(rawBlk.maxCups) || 8));
          } else if (wType === 'clock-face') {
            cleanW.label = typeof rawBlk.label === 'string' ? rawBlk.label.slice(0, 24) : '';
            cleanW.hour = Math.max(1, Math.min(12, Number(rawBlk.hour) || 9));
            cleanW.minute = Math.max(0, Math.min(59, Number(rawBlk.minute) || 0));
          }
          cleanBlocks.push(cleanW);
        } else {
          cleanBlocks.push({id:bid,kind:'widget',progressMode:['bar','ring','dots'].includes(rawBlk.progressMode)?rawBlk.progressMode:'bar',
            progressVal:Math.max(0,Math.min(100,Number(rawBlk.progressVal)||0)),
            ratingVal:Math.max(0,Math.min(5,Number(rawBlk.ratingVal)||0)),widgetColor:cleanHex(rawBlk.widgetColor,'#0f1115')});
        }
      } else if (rawBlk.kind === 'table') {
        const cleanTbl = normalizeTableObject(rawBlk.table) || { rows: [['Col 1', 'Col 2'], ['', '']], colWidths: [50, 50], rowHeights: [null, null] };
        cleanBlocks.push({ id: bid, kind: 'table', table: cleanTbl });
      } else if (rawBlk.kind === 'divider') {
        cleanBlocks.push({
          id: bid,
          kind: 'divider',
          dividerStyle: VALID_DIVIDERS.includes(rawBlk.dividerStyle) ? rawBlk.dividerStyle : 'solid',
          dividerColor: typeof rawBlk.dividerColor === 'string' ? (rawBlk.dividerColor === '' ? '' : cleanHex(rawBlk.dividerColor, '')) : ''
        });
      } else if (rawBlk.kind === 'attachment') {
        const cleanAtt = normalizeAttachment(rawBlk.attachment);
        if (cleanAtt && !FRAME_MOUNT_TYPES.has(cleanAtt.type)) {
          cleanAtt.anchor = 'inline';
          const savedAnchor = VALID_ATTACHMENT_ANCHORS.includes(rawBlk.savedAnchor) && rawBlk.savedAnchor !== 'inline'
            ? rawBlk.savedAnchor
            : (cleanAtt.category === 'sticker' ? 'top-right' : 'top-left');
          cleanBlocks.push({ id: bid, kind: 'attachment', attachment: cleanAtt, savedAnchor });
        }
      }
      if (cleanBlocks.length && cleanBlocks[cleanBlocks.length - 1].id === bid && typeof rawBlk.hyperlinkId === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(rawBlk.hyperlinkId.trim())) {
        cleanBlocks[cleanBlocks.length - 1].hyperlinkId = rawBlk.hyperlinkId.trim();
      }
    }
    if (cleanBlocks.length) n.blocks = cleanBlocks;
    else delete n.blocks;
  } else if (n.blocks !== undefined) {
    delete n.blocks;
  }

  // Normalize optional card-edge attachments[] array (omit when empty)
  if (Array.isArray(n.attachments) && n.attachments.length) {
    const seenAttIds = new Set();
    const cleanAtts = [];
    for (const rawAtt of n.attachments) {
      const a = normalizeAttachment(rawAtt);
      if (!a || seenAttIds.has(a.id)) continue;
      seenAttIds.add(a.id);
      cleanAtts.push(a);
    }
    if (cleanAtts.length) n.attachments = cleanAtts;
    else delete n.attachments;
  } else if (n.attachments !== undefined) {
    delete n.attachments;
  }

  // Normalize optional side-by-side multi-column rows
  const validRowIds = new Set();
  if (Array.isArray(n.rows) && n.rows.length) {
    const allowedKeys = new Set([...DEFAULT_BLOCK_ORDER, ...validBlkIds]);
    const cleanRows = [];
    for (const r of n.rows) {
      if (!r || typeof r !== 'object' || !Array.isArray(r.cols)) continue;
      const rid = typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `row_${Math.random().toString(36).slice(2, 8)}`;
      const cols = r.cols.map(c => ({
        keys: Array.isArray(c && c.keys) ? c.keys.filter(k => allowedKeys.has(k)) : [],
        weight: Math.max(0.25, Math.min(4, Number(c && c.weight) || 1))
      })).filter(c => c.keys.length > 0);
      if (cols.length >= 2) {
        validRowIds.add(rid);
        cleanRows.push({ id: rid, cols });
      }
    }
    if (cleanRows.length) n.rows = cleanRows;
    else delete n.rows;
  } else if (n.rows !== undefined) {
    delete n.rows;
  }

  if (Array.isArray(n.blockOrder)) {
    const allowedOrderKeys = new Set([...DEFAULT_BLOCK_ORDER, ...validBlkIds, ...validRowIds]);
    const cleanOrder = [];
    for (const k of n.blockOrder) {
      if (allowedOrderKeys.has(k) && !cleanOrder.includes(k)) cleanOrder.push(k);
    }
    DEFAULT_BLOCK_ORDER.forEach(k => { if (!cleanOrder.includes(k)) cleanOrder.push(k); });
    validBlkIds.forEach(k => { if (!cleanOrder.includes(k)) cleanOrder.push(k); });
    validRowIds.forEach(k => { if (!cleanOrder.includes(k)) cleanOrder.push(k); });
    n.blockOrder = cleanOrder;
  }
  // Normalize optional Canvas Container or Standalone Media metadata
  if (n.nodeKind === 'container') {
    n.nodeKind = 'container';
    n.container = normalizeCanvasContainerConfig(n.container || {});
    delete n.media;
  } else if (n.nodeKind === 'media') {
    n.nodeKind = 'media';
    n.media = normalizeCanvasMediaConfig(n.media || {});
    delete n.container;
  } else {
    delete n.nodeKind;
    delete n.container;
    delete n.media;
  }
  if (n.standaloneTable === true && n.table) n.standaloneTable = true;
  else delete n.standaloneTable;
  if (n.relX !== undefined && Number.isFinite(Number(n.relX))) n.relX = Math.round(Number(n.relX));
  else delete n.relX;
  if (n.relY !== undefined && Number.isFinite(Number(n.relY))) n.relY = Math.round(Number(n.relY));
  else delete n.relY;
  if (n.gridCol !== undefined && Number.isFinite(Number(n.gridCol))) n.gridCol = Math.max(0, Math.min(3, Math.floor(Number(n.gridCol))));
  else delete n.gridCol;
  if (n.gridY !== undefined && Number.isFinite(Number(n.gridY))) n.gridY = Math.max(0, Math.round(Number(n.gridY)));
  else delete n.gridY;
  if (n.gridSpan === 'full') n.gridSpan = 'full';
  else delete n.gridSpan;

  if (n.pageBlock) {
    n.pageBlock = true;
    n.pageBlockRole = n.pageBlockRole === 'title' ? 'title' : 'line';
    if (typeof n.placeholder === 'string' && n.placeholder.trim()) {
      n.placeholder = n.placeholder.trim().slice(0, 80);
    } else {
      delete n.placeholder;
    }
    if (n.pageBlockRole !== 'title' && (n.lineType === 'check' || n.lineType === 'bullet' || n.lineType === 'number')) {
      if (n.lineType === 'check') n.done = Boolean(n.done);
      else delete n.done;
    } else {
      delete n.lineType;
      delete n.done;
    }
  } else {
    delete n.pageBlock;
    delete n.pageBlockRole;
    delete n.placeholder;
    delete n.lineType;
    delete n.done;
  }

  // Optional Hyperlink Card metadata (makes any regular styled card act as an editable hyperlink card)
  const cleanNodeLinkUrl = typeof n.linkUrl === 'string' ? n.linkUrl.trim().slice(0, 2000) : '';
  if (/^https?:\/\//i.test(cleanNodeLinkUrl)) {
    n.linkUrl = cleanNodeLinkUrl;
    const rawDom = typeof n.linkDomain === 'string' ? n.linkDomain.trim().slice(0, 120) : '';
    n.linkDomain = rawDom || cleanNodeLinkUrl.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0].slice(0, 120);
    const rawFav = typeof n.linkFavicon === 'string' ? n.linkFavicon.trim().slice(0, 1200) : '';
    if (/^https?:\/\//i.test(rawFav)) n.linkFavicon = rawFav;
    else delete n.linkFavicon;
  } else {
    delete n.linkUrl;
    delete n.linkDomain;
    delete n.linkFavicon;
  }

  // Unified Hyperlink System attachment ID (cards, nodes, containers, media, page blocks)
  if (typeof n.hyperlinkId === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(n.hyperlinkId.trim())) {
    n.hyperlinkId = n.hyperlinkId.trim();
  } else {
    delete n.hyperlinkId;
  }

  if (n.dataBlock !== undefined && n.dataBlock !== null) {
    const cleanDb = typeof normalizeDataBlock === 'function'
      ? normalizeDataBlock(n.dataBlock, n.nodeKind === 'container')
      : null;
    if (cleanDb) n.dataBlock = cleanDb;
    else delete n.dataBlock;
  } else if (n.dataBlock === null) {
    delete n.dataBlock;
  }

  if (n.sourceExcerpt !== undefined && n.sourceExcerpt !== null) {
    const cleanEx = typeof normalizeNodeSourceExcerpt === 'function'
      ? normalizeNodeSourceExcerpt(n.sourceExcerpt)
      : null;
    if (cleanEx) n.sourceExcerpt = cleanEx;
    else delete n.sourceExcerpt;
  } else if (n.sourceExcerpt === null) {
    delete n.sourceExcerpt;
  }

  if (Array.isArray(n.sourceRefs) && n.sourceRefs.length) {
    const seenRefIds = new Set();
    const cleanRefs = [];
    for (const rawRef of n.sourceRefs) {
      const ref = typeof normalizeNodeSourceRef === 'function' ? normalizeNodeSourceRef(rawRef) : null;
      if (!ref || seenRefIds.has(ref.id)) continue;
      seenRefIds.add(ref.id);
      cleanRefs.push(ref);
    }
    if (cleanRefs.length) n.sourceRefs = cleanRefs;
    else delete n.sourceRefs;
  } else if (n.sourceRefs !== undefined) {
    delete n.sourceRefs;
  }

  organizeBullets(n);
  return n;
}

const VALID_CANVAS_CONTAINER_LAYOUTS = ['column', 'row', 'grid', 'split', 'free'];
const VALID_CANVAS_CONTAINER_VARIANTS = ['surface', 'section', 'dashed', 'tinted', 'minimal'];
const CONTAINER_HEADER_H = 0;

const CANVAS_CONTAINER_PRESETS = [
  {
    id: 'column',
    label: 'Stack Column',
    desc: 'Vertical stack with live drag reorder',
    title: 'Stack Column',
    container: { layout: 'column', columns: 2, gap: 12, pad: 12, variant: 'surface', dividers: false, showCount: false, minWidth: 276, minHeight: 132 }
  },
  {
    id: 'row',
    label: 'Horizontal Row',
    desc: 'Side-by-side strip with live swap',
    title: 'Horizontal Row',
    container: { layout: 'row', columns: 2, gap: 12, pad: 12, variant: 'surface', dividers: false, showCount: false, minWidth: 340, minHeight: 128 }
  },
  {
    id: 'grid',
    label: 'Card Grid',
    desc: '2–4 column grid with slot swapping',
    title: 'Card Grid',
    container: { layout: 'grid', columns: 2, gap: 12, pad: 12, variant: 'surface', dividers: false, showCount: false, minWidth: 488, minHeight: 164 }
  },
  {
    id: 'split',
    label: 'Split Board',
    desc: 'Divided columns with crisp hairline rules',
    title: 'Split Board',
    container: { layout: 'split', columns: 2, gap: 22, pad: 12, variant: 'surface', dividers: true, showCount: false, minWidth: 400, minHeight: 136 }
  },
  {
    id: 'section',
    label: 'Section Box',
    desc: 'Frameless stack that groups cards cleanly',
    title: 'Section',
    container: { layout: 'column', columns: 2, gap: 10, pad: 12, variant: 'section', dividers: false, showCount: false, minWidth: 288, minHeight: 136 }
  },
  {
    id: 'free',
    label: 'Free Frame',
    desc: 'Group cards freely inside one movable zone',
    title: 'Free Frame',
    container: { layout: 'free', columns: 2, gap: 12, pad: 14, variant: 'dashed', dividers: false, showCount: false, minWidth: 420, minHeight: 236 }
  }
];

const PAGE_SECTION_PRESETS = [
  {
    id: 'blank',
    label: '1 Column',
    desc: 'Full-width horizontal strip',
    cols: 1,
    kind: 'blank'
  },
  {
    id: 'cols2',
    label: '2 Columns',
    desc: 'Two stackable columns side by side',
    cols: 2,
    kind: 'cols'
  },
  {
    id: 'cols3',
    label: '3 Columns',
    desc: 'Three equal stackable columns',
    cols: 3,
    kind: 'cols'
  },
  {
    id: 'media-text',
    label: 'Media + Text',
    desc: 'Photo slot beside a writing column',
    cols: 2,
    kind: 'media-text'
  },
  {
    id: 'text-media',
    label: 'Text + Media',
    desc: 'Writing column beside a photo slot',
    cols: 2,
    kind: 'text-media'
  }
];

function isCanvasContainer(n) {
  return Boolean(n && n.nodeKind === 'container');
}

function isPageSection(n) {
  return Boolean(n && n.nodeKind === 'container' && !isPageRoot(n) && (n.container?.isSection === true || n.container?.variant === 'section'));
}

function isSectionColumn(n) {
  return Boolean(n && n.nodeKind === 'container' && n.container?.isSectionCol === true);
}

function isCanvasMedia(n) {
  return Boolean(n && n.nodeKind === 'media');
}

function isCanvasAudio(n) {
  return Boolean(n && n.nodeKind === 'media' && n.media && n.media.mediaType === 'audio');
}

function isFramelessAudioObject(n) {
  return Boolean(isCanvasAudio(n) && isFramelessAudioNav(n.media.navigator));
}

function isCanvasGallery(n) {
  return Boolean(n && n.nodeKind === 'media' && n.media && n.media.mediaType === 'gallery');
}

function isStandaloneTable(n) {
  return Boolean(n && n.standaloneTable === true && n.table);
}

function normalizeCanvasContainerConfig(raw = {}) {
  const layout = VALID_CANVAS_CONTAINER_LAYOUTS.includes(raw.layout) ? raw.layout : 'column';
  const isSectionCol = raw.isSectionCol === true;
  const isSection = !isSectionCol && (raw.isSection === true || raw.variant === 'section');
  const variant = VALID_CANVAS_CONTAINER_VARIANTS.includes(raw.variant)
    ? raw.variant
    : (isSectionCol ? 'minimal' : (isSection ? 'section' : (layout === 'free' ? 'dashed' : 'surface')));
  const defMinW = isSectionCol
    ? 140
    : (isSection
      ? 680
      : (layout === 'grid' ? 488 : (layout === 'free' ? 420 : (layout === 'split' ? 400 : (layout === 'row' ? 340 : 276)))));
  const defMinH = isSectionCol
    ? 104
    : (layout === 'free' ? 236 : (layout === 'grid' ? 164 : 132));
  const colsRaw = Number(raw.columns);
  const gapRaw = Number(raw.gap);
  const padRaw = Number(raw.pad);
  const minWRaw = Number(raw.minWidth);
  const minHRaw = Number(raw.minHeight);
  let colWeights = null;
  if (raw.colWeights && typeof raw.colWeights === 'object' && !Array.isArray(raw.colWeights)) {
    const cleanMap = {};
    for (const [bk, arr] of Object.entries(raw.colWeights)) {
      if (!Array.isArray(arr) || arr.length < 2 || arr.length > 6) continue;
      cleanMap[String(bk)] = arr.map(v => {
        const num = Number(v);
        return Number.isFinite(num) && num > 0.05 ? Math.round(num * 1000) / 1000 : 1;
      });
    }
    if (Object.keys(cleanMap).length) colWeights = cleanMap;
  }
  const minPad = isSectionCol ? 0 : 8;
  const defaultPad = isSectionCol ? 0 : (isSection ? 12 : (layout === 'free' ? 16 : 14));
  const minWidthFloor = isSectionCol ? 80 : 220;
  const minHeightFloor = isSectionCol ? 72 : 110;
  return {
    layout,
    columns: Number.isFinite(colsRaw) ? Math.max(2, Math.min(6, Math.round(colsRaw))) : 2,
    gap: Number.isFinite(gapRaw) ? Math.max(6, Math.min(36, Math.round(gapRaw))) : (layout === 'split' ? 22 : (isSection && layout === 'row' ? 16 : 12)),
    pad: Number.isFinite(padRaw) ? Math.max(minPad, Math.min(36, Math.round(padRaw))) : defaultPad,
    variant,
    dividers: raw.dividers === true || layout === 'split',
    showCount: raw.showCount !== false,
    minWidth: Number.isFinite(minWRaw) && minWRaw > 0 ? Math.max(minWidthFloor, Math.min(1600, Math.round(minWRaw))) : defMinW,
    minHeight: Number.isFinite(minHRaw) && minHRaw > 0 ? Math.max(minHeightFloor, Math.min(1400, Math.round(minHRaw))) : defMinH,
    ...(isSection ? { isSection: true } : {}),
    ...(isSectionCol ? { isSectionCol: true } : {}),
    ...(colWeights ? { colWeights } : {})
  };
}

function computeBentoBandWidths(cols, fullW, gap, pad, rawWeights = null) {
  const c = Math.max(2, Math.min(6, Math.round(Number(cols) || 2)));
  const availW = Math.max(c * 48, Math.round(fullW - (c - 1) * gap));
  const weights = (Array.isArray(rawWeights) && rawWeights.length === c)
    ? rawWeights.map(v => Math.max(0.08, Number(v) || 1))
    : Array(c).fill(1);
  const sumW = weights.reduce((a, b) => a + b, 0) || c;
  const minCol = Math.max(48, Math.min(148, Math.floor(availW / c)));
  const colWidths = weights.map(w => Math.max(minCol, Math.round(availW * (w / sumW))));
  let diff = availW - colWidths.reduce((a, b) => a + b, 0);
  let guard = 0;
  while (diff !== 0 && guard < 16) {
    guard++;
    let targetIdx = colWidths.length - 1;
    let bestW = -1;
    for (let i = 0; i < colWidths.length; i++) {
      if (diff < 0 && colWidths[i] <= minCol) continue;
      if (colWidths[i] > bestW) {
        bestW = colWidths[i];
        targetIdx = i;
      }
    }
    const nextVal = Math.max(minCol, colWidths[targetIdx] + diff);
    const applied = nextVal - colWidths[targetIdx];
    colWidths[targetIdx] = nextVal;
    diff -= applied;
    if (applied === 0) break;
  }
  const colXs = [];
  let curX = pad;
  for (let i = 0; i < c; i++) {
    colXs.push(Math.round(curX));
    curX += colWidths[i] + gap;
  }
  return { colWidths, colXs };
}

function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return 'n_' + crypto.randomUUID().slice(0, 8);
  return 'n_' + Math.random().toString(36).slice(2, 10);
}

// Use lexical let bindings so state variables like `history` cleanly shadow browser window.* globals
const VALID_WORKSPACE_MODES = ['mindmap', 'freeform', 'page'];
const PAGE_ROOT_ID = 'page_root';
function normalizeWorkspaceMode(mode) {
  if (mode === 'page') return 'page';
  if (mode === 'freeform') return 'freeform';
  return 'mindmap';
}

let library = { activeId: 'map_sample', maps: [] };
let workspaceMode = 'mindmap';
let pageReadingMode = false;
let nodes = structuredClone(seed).map(normalizeNode);
let stashItems = [];
let stashFolders = [];
let globalShelfItems = [];
let globalShelfFolders = [];
let projectLibraryItems = [];
let projectLibraryFolders = [];
let mediaLibraryItems = [];
let mediaLibraryFolders = [];
let settings = cleanSettings(DEFAULT_SETTINGS);
let positions = {};
let measuredHeights = {};
let previewHoverHeights = {};
let renderedPositions = {};

function isPageMode(mapObj = null) {
  if (mapObj && typeof mapObj === 'object') return normalizeWorkspaceMode(mapObj.mode) === 'page';
  return workspaceMode === 'page';
}

function isFreeformMode(mapObj = null) {
  if (mapObj && typeof mapObj === 'object') {
    const m = normalizeWorkspaceMode(mapObj.mode);
    return m === 'freeform' || m === 'page';
  }
  return workspaceMode === 'freeform' || workspaceMode === 'page';
}

function isPageRoot(n) {
  return Boolean(n && isCanvasContainer(n) && (n.id === PAGE_ROOT_ID || n.isPageRoot));
}

function getPageRoot(list = nodes) {
  return list.find(n => isPageRoot(n)) || null;
}

function makeDefaultPageRootNode(title = 'Scrollable Page') {
  const n = normalizeNode({
    id: PAGE_ROOT_ID,
    parent: null,
    nodeKind: 'container',
    x: 0,
    y: 0,
    title,
    subtitle: '',
    container: { layout: 'grid', columns: 2, variant: 'clean', pad: 28, gap: 22, minWidth: 920, minHeight: 540 },
    mapping: { mode: 'section', database: 'Workspace', location: 'root' }
  });
  n.isPageRoot = true;
  return n;
}

function isPageTextBlock(n) {
  return Boolean(n && n.pageBlock === true && !isCanvasContainer(n) && !isCanvasMedia(n));
}

// Single source of truth for vertical spacing between items in Page/Grid/Column layouts.
// MUST be shared by measureFreeformItem() (model.js) and getGridBaseBands() (interactions.js)
// — see /DRAG_PREVIEW_INVARIANTS.md.
function pageBandStepGap(itemA, itemB, baseGap, compactMode = false) {
  const gap = Number.isFinite(Number(baseGap)) ? Number(baseGap) : 12;
  if (isPageTextBlock(itemA) && itemB && isPageTextBlock(itemB)) {
    return itemA.pageBlockRole === 'title' ? (compactMode ? 8 : 10) : 4;
  }
  if (!compactMode && isPageTextBlock(itemA) && itemB) {
    return Math.min(gap, 16);
  }
  return gap;
}

const PAGE_CARRIED_STYLE_KEYS = [
  'font', 'size', 'bold', 'fontWeight', 'italic', 'underline', 'strike',
  'textColor', 'letterSpacing', 'lineHeight', 'textTransform', 'align',
  'checkStyle', 'checkEffect', 'checkColor', 'checkAnim', 'checkStiffness', 'checkDamping',
  'bulletStyle', 'bulletColor', 'numberStyle', 'numberBadge', 'numberColor', 'listRowStyle'
];

function extractCarriedPageBlockOpts(refNode, opts = {}) {
  if (!refNode || refNode.pageBlockRole === 'title') return {};
  const style = {};
  const srcSt = refNode.style || {};
  for (const k of PAGE_CARRIED_STYLE_KEYS) {
    if (srcSt[k] !== undefined && srcSt[k] !== null && srcSt[k] !== '') {
      style[k] = srcSt[k];
    } else if (srcSt[k] === '' && (k === 'textColor' || k === 'checkColor' || k === 'bulletColor' || k === 'numberColor')) {
      style[k] = '';
    }
  }
  const out = {};
  if (Object.keys(style).length) out.style = style;
  if (opts.carryLineType !== false && (refNode.lineType === 'check' || refNode.lineType === 'bullet' || refNode.lineType === 'number')) {
    out.lineType = refNode.lineType;
    if (refNode.lineType === 'check') out.done = false;
  }
  return out;
}

function findLastStyledBodyPageBlock(containerId, list = nodes) {
  if (!containerId) return null;
  const kids = children(containerId, list);
  for (let i = kids.length - 1; i >= 0; i--) {
    const k = kids[i];
    if (!isPageTextBlock(k) || k.pageBlockRole === 'title') continue;
    const hasText = Boolean((k.title && k.title.trim()) || (k.titleHtml && k.titleHtml.replace(/[\u200B\uFEFF]/g, '').trim()));
    const st = k.style || {};
    const hasStyleOverride = PAGE_CARRIED_STYLE_KEYS.some(key => st[key] !== undefined && st[key] !== null);
    if (hasText || hasStyleOverride) return k;
  }
  return null;
}

function pageBlockHasCustomBodyStyle(n) {
  if (!n || !n.style) return false;
  return PAGE_CARRIED_STYLE_KEYS.some(key => n.style[key] !== undefined && n.style[key] !== null);
}

function makePageTextBlockNode(opts = {}) {
  const role = opts.role === 'title' ? 'title' : 'line';
  const isTitle = role === 'title';
  const rawStyle = {
    fill: 'transparent',
    borderStyle: 'none',
    borderWidth: 0,
    shadow: 'none',
    cardPadding: 'compact',
    ...(isTitle ? { size: 30, fontWeight: 700 } : {}),
    ...(opts.style || {})
  };
  const lineType = !isTitle && (opts.lineType === 'check' || opts.lineType === 'bullet' || opts.lineType === 'number')
    ? opts.lineType
    : '';
  const raw = {
    id: opts.id || uid(),
    parent: opts.parent !== undefined ? opts.parent : PAGE_ROOT_ID,
    title: typeof opts.title === 'string' ? opts.title : '',
    ...(typeof opts.titleHtml === 'string' && opts.titleHtml ? { titleHtml: opts.titleHtml } : {}),
    subtitle: '',
    pageBlock: true,
    pageBlockRole: role,
    ...(lineType ? { lineType, ...(lineType === 'check' ? { done: Boolean(opts.done) } : {}) } : {}),
    ...(typeof opts.placeholder === 'string' && opts.placeholder.trim()
      ? { placeholder: opts.placeholder.trim() }
      : (isTitle ? { placeholder: 'Untitled' } : {})),
    ...(opts.gridSpan !== undefined ? { gridSpan: opts.gridSpan } : {}),
    ...(Number.isInteger(opts.gridCol) ? { gridCol: opts.gridCol } : {}),
    ...(Number.isFinite(Number(opts.x)) ? { x: Math.round(Number(opts.x)) } : {}),
    ...(Number.isFinite(Number(opts.y)) ? { y: Math.round(Number(opts.y)) } : {}),
    style: rawStyle,
    mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
  };
  return normalizeNode(raw);
}

function insertPageTextBlockAfter(refNodeId, opts = {}) {
  const ref = node(refNodeId);
  if (!ref) return null;
  const fromPositions = structuredClone(renderedPositions);
  if (opts.pushHistory !== false) pushHistory();
  const parentId = ref.parent;
  const parentCtr = parentId ? node(parentId) : null;
  const inPageRoot = Boolean(parentCtr && isPageRoot(parentCtr));
  const carried = opts.inheritStyle !== false
    ? extractCarriedPageBlockOpts(ref, { carryLineType: opts.carryLineType !== false })
    : {};
  const mergedStyle = (carried.style || opts.style)
    ? { ...(carried.style || {}), ...(opts.style || {}) }
    : undefined;
  const created = makePageTextBlockNode({
    parent: parentId,
    role: opts.role === 'title' ? 'title' : 'line',
    title: typeof opts.title === 'string' ? opts.title : '',
    ...(opts.titleHtml ? { titleHtml: opts.titleHtml } : {}),
    ...(mergedStyle ? { style: mergedStyle } : {}),
    ...(opts.lineType !== undefined ? { lineType: opts.lineType } : (carried.lineType ? { lineType: carried.lineType } : {})),
    ...(opts.done !== undefined ? { done: opts.done } : (carried.done !== undefined ? { done: carried.done } : {})),
    gridSpan: inPageRoot && ref.gridSpan === 'full' ? 'full' : (inPageRoot && !Number.isInteger(ref.gridCol) ? 'full' : undefined),
    gridCol: Number.isInteger(ref.gridCol) ? ref.gridCol : undefined
  });
  const idx = nodes.findIndex(n => n.id === ref.id);
  if (idx >= 0) nodes.splice(idx + 1, 0, created);
  else nodes.push(created);
  setSelection([created.id], created.id);
  if (opts.edit !== false) {
    editingNodeId = created.id;
    editingSubtitle = false;
    pendingEditPoint = null;
  }
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [created.id], kind: 'reflow', duration: 150 } });
  if (opts.ensureVisible !== false) ensureVisible(created.id, { smooth: true, duration: 180 });
  return created;
}

function ensurePageRoot(list = nodes) {
  let root = getPageRoot(list);
  if (!root) {
    root = makeDefaultPageRootNode();
    list.unshift(root);
  } else {
    root.isPageRoot = true;
    root.parent = null;
    root.x = 0;
    root.y = 0;
  }
  // Ensure any orphaned top-level cards belong inside page_root
  for (const item of list) {
    if (item.id !== root.id && item.parent === null) {
      item.parent = root.id;
    }
  }
  return root;
}

let workspaceUseMode = false;

function isWorkspaceUseMode() {
  return Boolean((isPageMode() && pageReadingMode) || workspaceUseMode);
}

function syncBodyModeClass() {
  if (typeof document !== 'undefined' && document.body && document.body.classList) {
    document.body.classList.toggle('is-freeform-mode', isFreeformMode());
    document.body.classList.toggle('is-page-mode', isPageMode());
    document.body.classList.toggle('is-page-reading', isPageMode() && pageReadingMode);
    document.body.classList.toggle('is-workspace-use-mode', isWorkspaceUseMode());
  }
}

function setWorkspaceUseMode(on) {
  const next = Boolean(on);
  if (isPageMode()) {
    workspaceUseMode = next;
    setPageReadingMode(next);
    return;
  }
  if (workspaceUseMode === next) return;
  if (next) {
    if (typeof commitInlineEdit === 'function' && editingNodeId) commitInlineEdit(true);
    if (typeof commitNoteEdit === 'function' && editingNoteId) commitNoteEdit(true);
    if (typeof closeOverlays === 'function') closeOverlays();
    clearSelection();
  }
  workspaceUseMode = next;
  syncBodyModeClass();
  if (typeof render === 'function') render();
  if (typeof syncToolbar === 'function') syncToolbar();
}

function setPageReadingMode(on) {
  const next = Boolean(on && isPageMode());
  if (pageReadingMode === next && workspaceUseMode === next) return;
  if (next) {
    if (typeof commitInlineEdit === 'function' && editingNodeId) commitInlineEdit(true);
    if (typeof commitNoteEdit === 'function' && editingNoteId) commitNoteEdit(true);
    if (typeof closeOverlays === 'function') closeOverlays();
    if (typeof closeStashDrawer === 'function') closeStashDrawer();
    clearSelection();
  }
  pageReadingMode = next;
  workspaceUseMode = next;
  syncBodyModeClass();
  if (typeof render === 'function') render();
  if (typeof syncPageCamera === 'function') syncPageCamera({ preserveScroll: true });
  if (typeof updatePageScrollDynamics === 'function') updatePageScrollDynamics(true);
  if (typeof syncToolbar === 'function') syncToolbar();
}
let dragAnimFrame = 0;
let branchAnimFrame = 0;
let branchAnimState = null;
let cameraPanAnimFrame = 0;
let history = [];
let future = [];
let selectedId = null;
let selectedIds = new Set();
let editScope = 'map';
let panelTargetMode = 'map'; // 'map' (Main Toolbar) | 'card' (Card Toolbar)
let cardTypoScope = 'node';  // 'node' | 'branch' for Card Typography Panel
let selectedStructTarget = null; // { nodeId, blockIds: [...], kind: 'block' | 'container' }
let appClipboard = null; // { kind: 'nodes' | 'blocks', ... }
let fontTargetContext = null; // { mode: 'selection' | 'caret' | 'card' | 'map' | 'browse', range, host, cardId }
let lastEditableCaret = null; // continuously tracks active caret/selection inside contenteditable hosts
let editingNodeId = null;
let editingSubtitle = false;
let editingNoteId = null;
let editingMediaCaptionId = null;
let editingLockedWidth = null;
let pendingEditPoint = null;
let pendingNoteSeedChar = '';
let pan = { x: 0, y: 0, scale: 1 };
let dragState = null;
let resizeState = null;
let marqueeDrag = null;

function setSelection(ids, primary = null) {
  const validIds = Array.from(ids || []).filter(id => Boolean(node(id)));
  selectedIds = new Set(validIds);
  if (primary && selectedIds.has(primary)) {
    selectedId = primary;
  } else {
    selectedId = validIds[0] || null;
  }
}

function clearSelection() {
  selectedIds.clear();
  selectedId = null;
}

function activeSelectedIds() {
  if (selectedIds.size) {
    const validIds = Array.from(selectedIds).filter(id => Boolean(node(id)));
    if (validIds.length) return validIds;
  }
  return selectedId && node(selectedId) ? [selectedId] : [];
}

function initSampleForViewport(list) {
  const cloned = structuredClone(list).map(normalizeNode);
  if (typeof innerWidth === 'number' && innerWidth < 900) {
    ['bodies', 'studio', 'collection'].forEach(id => {
      const target = cloned.find(n => n.id === id);
      if (target) target.collapsed = true;
    });
  }
  return cloned;
}

function makeBlankMap(name, mode = 'mindmap') {
  const resolvedMode = normalizeWorkspaceMode(mode);
  if (resolvedMode === 'freeform') return makeBlankFreeformMap(name);
  if (resolvedMode === 'page') return makeBlankPageMap(name);
  return {
    id: uid(),
    name: name || 'Untitled map',
    mode: 'mindmap',
    updatedAt: Date.now(),
    settings: cleanSettings(DEFAULT_SETTINGS),
    nodes: [
      normalizeNode({
        id: 'root',
        parent: null,
        title: name || 'Untitled map',
        subtitle: '',
        mapping: { mode: 'page', database: 'Workspace', location: 'root' }
      })
    ]
  };
}

function makeBlankPageMap(name) {
  const pageTitle = name || 'Untitled page';
  const root = makeDefaultPageRootNode(pageTitle);
  const titleLine = makePageTextBlockNode({
    parent: PAGE_ROOT_ID,
    role: 'title',
    gridSpan: 'full',
    title: '',
    placeholder: 'Untitled'
  });
  const bodyLines = Array.from({ length: 6 }, () => makePageTextBlockNode({
    parent: PAGE_ROOT_ID,
    role: 'line',
    gridSpan: 'full',
    title: ''
  }));
  return {
    id: uid(),
    name: pageTitle,
    mode: 'page',
    updatedAt: Date.now(),
    settings: cleanSettings({ ...DEFAULT_SETTINGS, canvasTheme: 'clean' }),
    nodes: [root, titleLine, ...bodyLines]
  };
}

function makeStarterPageMap(name) {
  const pageTitle = name || 'Interactive Monograph';
  const root = makeDefaultPageRootNode(pageTitle);
  const sec1 = normalizeNode({
    id: uid(),
    parent: PAGE_ROOT_ID,
    gridSpan: 'full',
    title: '01. Equilibrium & Restoring Forces',
    subtitle: 'Why living and mechanical systems settle — or overshoot when timing lags.',
    content: {
      kind: 'text',
      text: 'Every stable page, instrument, or ecosystem balances two opposing tendencies: a restoring pull back toward center, and momentum that carries motion past the mark. Resize any card narrower to arrange ideas side-by-side, or stretch it wide to anchor a full chapter band.'
    },
    style: { customHeight: 174 }
  });
  const colLeft = normalizeNode({
    id: uid(),
    parent: PAGE_ROOT_ID,
    gridCol: 0,
    title: '02. Damping Regimes',
    subtitle: 'Underdamped vs. critically damped',
    content: {
      kind: 'bullets',
      items: [
        'Underdamped: rings past equilibrium before settling',
        'Critically damped: locks onto target in minimum time',
        'Overdamped: approaches slowly without overshoot'
      ]
    },
    style: { customHeight: 190 }
  });
  const colRight = normalizeNode({
    id: uid(),
    parent: PAGE_ROOT_ID,
    gridCol: 1,
    title: '03. Reading Checklist',
    subtitle: 'Interactive field notes',
    content: {
      kind: 'check',
      items: [
        { text: 'Resize any card to span full width or single column', done: true },
        { text: 'Drag cards side-by-side into open column spaces', done: false },
        { text: 'Click Finish / Read to experience dynamic scroll', done: false }
      ]
    },
    style: { customHeight: 214 }
  });
  const secMid = normalizeNode({
    id: uid(),
    parent: PAGE_ROOT_ID,
    gridSpan: 'full',
    title: '04. Layered Spatial Choreography',
    subtitle: 'Smooth motion that respects content hierarchy',
    content: {
      kind: 'text',
      text: 'When you switch into Read view, each section glides into focus with spring-smoothed parallax, scroll-drawn architectural rules, and a live left spine tracker. Click any chapter index on the left rail to glide directly to that section.'
    },
    style: { customHeight: 180 }
  });
  const nestedId = uid();
  const nestedCtr = normalizeNode({
    id: nestedId,
    parent: PAGE_ROOT_ID,
    nodeKind: 'container',
    gridCol: 0,
    title: 'Principles Stack',
    container: { layout: 'column', columns: 1, variant: 'surface', pad: 12, gap: 12, minWidth: 360, minHeight: 180 }
  });
  const nestedA = normalizeNode({
    id: uid(),
    parent: nestedId,
    title: 'Signal Latency',
    subtitle: 'When feedback arrives late, small corrections amplify into waves.'
  });
  const nestedB = normalizeNode({
    id: uid(),
    parent: nestedId,
    title: 'Spatial Rhythm',
    subtitle: 'Alternate full-width editorial bands with compact side-by-side comparisons.'
  });
  const rightStudy = normalizeNode({
    id: uid(),
    parent: PAGE_ROOT_ID,
    gridCol: 1,
    title: '05. Comparative Study',
    subtitle: 'Side-by-side synthesis',
    content: {
      kind: 'text',
      text: 'Nested containers sit comfortably beside individual cards inside the same Bento band. Drag additional cards into the open space underneath this card to build rich multi-row spreads.'
    },
    style: { customHeight: 184 }
  });
  const closing = normalizeNode({
    id: uid(),
    parent: PAGE_ROOT_ID,
    gridSpan: 'full',
    title: '06. Key Principle',
    subtitle: 'End of page synthesis',
    content: {
      kind: 'text',
      text: 'Great interactive pages stay effortless to author and alive to read. Switch freely between Edit and Read at any time without losing layout structure or custom card designs.'
    },
    style: { customHeight: 172 }
  });
  return {
    id: uid(),
    name: pageTitle,
    mode: 'page',
    updatedAt: Date.now(),
    settings: cleanSettings({ ...DEFAULT_SETTINGS, canvasTheme: 'clean' }),
    nodes: [root, sec1, colLeft, colRight, secMid, nestedCtr, nestedA, nestedB, rightStudy, closing]
  };
}

function makeBlankFreeformMap(name) {
  return {
    id: uid(),
    name: name || 'Untitled board',
    mode: 'freeform',
    updatedAt: Date.now(),
    settings: cleanSettings({ ...DEFAULT_SETTINGS, canvasTheme: 'dots' }),
    nodes: []
  };
}

function makeStarterFreeformMap(name) {
  return {
    id: uid(),
    name: name || 'Studio Board',
    mode: 'freeform',
    updatedAt: Date.now(),
    settings: cleanSettings({ ...DEFAULT_SETTINGS, canvasTheme: 'dots' }),
    nodes: [
      normalizeNode({
        id: uid(),
        parent: null,
        x: -320,
        y: -150,
        title: 'Project Brief',
        subtitle: 'Goals & scope',
        content: { kind: 'text', text: 'Place cards anywhere on the open canvas. Drag freely or select multiple cards to move them together.' },
        style: { customWidth: 250 }
      }),
      normalizeNode({
        id: uid(),
        parent: null,
        x: -20,
        y: -150,
        title: 'Key Priorities',
        subtitle: 'This week',
        content: {
          kind: 'check',
          items: [
            { text: 'Outline visual direction', done: true },
            { text: 'Gather reference cards', done: false },
            { text: 'Review layout spacing', done: false }
          ]
        },
        style: { customWidth: 240 }
      }),
      normalizeNode({
        id: uid(),
        parent: null,
        x: 270,
        y: -120,
        title: 'Quick Notes',
        subtitle: 'Ideas',
        content: {
          kind: 'bullets',
          items: [
            'Double-click empty canvas to drop a card',
            'Click or drag + in the top bar anytime',
            'Resize any card from its bottom-right corner'
          ]
        },
        style: { customWidth: 250 }
      }),
      normalizeNode({
        id: uid(),
        parent: null,
        x: -170,
        y: 95,
        title: 'Visual References',
        subtitle: 'Mood & tone',
        content: { kind: 'text', text: 'Clean monochrome surfaces, crisp borders, and generous whitespace.' },
        style: { customWidth: 260 }
      })
    ]
  };
}

function makeSampleMap(name) {
  return {
    id: uid(),
    name: name || 'Dimensionelle',
    mode: 'mindmap',
    updatedAt: Date.now(),
    settings: cleanSettings(DEFAULT_SETTINGS),
    nodes: initSampleForViewport(seed)
  };
}

function loadLibrary() {
  try {
    const rawV2 = localStorage.getItem(STORAGE_V2_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && Array.isArray(parsed.maps) && parsed.maps.length) {
        const validMaps = parsed.maps.filter(m => m && valid(m.nodes, normalizeWorkspaceMode(m.mode)));
        if (validMaps.length) {
          library = {
            activeId: validMaps.some(m => m.id === parsed.activeId) ? parsed.activeId : validMaps[0].id,
            maps: validMaps.map(m => {
              const mode = normalizeWorkspaceMode(m.mode);
              const fallbackName = mode === 'page' ? 'Untitled page' : (mode === 'freeform' ? 'Untitled board' : 'Untitled map');
              return {
                id: String(m.id || uid()),
                name: String(m.name || fallbackName),
                mode,
                updatedAt: Number(m.updatedAt) || Date.now(),
                settings: cleanSettings(m.settings),
                nodes: m.nodes.map(normalizeNode),
                stashFolders: ensureStashFolders(m.stashFolders),
                stashItems: Array.isArray(m.stashItems) ? m.stashItems.map(it => normalizeStashItem(it, 'shelf')).filter(Boolean) : [],
                projectLibraryFolders: ensureMediaLibraryFolders(m.projectLibraryFolders),
                projectLibraryItems: Array.isArray(m.projectLibraryItems) ? dedupeMediaLibraryItems(m.projectLibraryItems.map(it => normalizeStashItem(it, 'project_library')).filter(it => it && it.kind === 'media')) : []
              };
            })
          };
          loadMediaLibrary();
          loadGlobalShelf();
          if (typeof loadDataBlocksStore === 'function') loadDataBlocksStore();
          activateMap(library.activeId, false);
          return;
        }
      }
    }
    const rawV1 = localStorage.getItem(STORAGE_V1_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      const v1Nodes = Array.isArray(parsedV1) ? parsedV1 : (parsedV1 && parsedV1.nodes);
      if (valid(v1Nodes, 'mindmap')) {
        const migrated = {
          id: 'map_v1_migrated',
          name: (v1Nodes.find(n => n.parent === null) || {}).title || 'Migrated map',
          mode: 'mindmap',
          updatedAt: Date.now(),
          settings: cleanSettings(parsedV1 && parsedV1.settings),
          nodes: v1Nodes.map(normalizeNode)
        };
        library = { activeId: migrated.id, maps: [migrated] };
        loadMediaLibrary();
        loadGlobalShelf();
        if (typeof loadDataBlocksStore === 'function') loadDataBlocksStore();
        activateMap(migrated.id, false);
        return;
      }
    }
  } catch (_) {}

  const initial = {
    id: 'map_sample',
    name: 'Dimensionelle',
    mode: 'mindmap',
    updatedAt: Date.now(),
    settings: cleanSettings(DEFAULT_SETTINGS),
    nodes: initSampleForViewport(seed)
  };
  library = { activeId: initial.id, maps: [initial] };
  workspaceMode = 'mindmap';
  nodes = structuredClone(initial.nodes);
  stashFolders = createDefaultStashFolders();
  stashItems = [];
  projectLibraryFolders = createDefaultMediaLibraryFolders();
  projectLibraryItems = [];
  loadMediaLibrary();
  loadGlobalShelf();
  if (typeof loadDataBlocksStore === 'function') loadDataBlocksStore();
  settings = cleanSettings(initial.settings);
  syncBodyModeClass();
}

function activeMap() {
  return library.maps.find(m => m.id === library.activeId) || library.maps[0];
}

function activateMap(mapId, shouldRender = true) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) {
    closeComponentCreator({ silent: true, skipRender: true });
  }
  if (typeof window !== 'undefined' && typeof window.closeMediaPickerSession === 'function') {
    window.closeMediaPickerSession({ silent: true });
  }
  const m = library.maps.find(item => item.id === mapId);
  if (!m) return;
  m.mode = normalizeWorkspaceMode(m.mode);
  library.activeId = m.id;
  workspaceMode = m.mode;
  pageReadingMode = false;
  workspaceUseMode = false;
  syncBodyModeClass();
  nodes = structuredClone(m.nodes).map(normalizeNode);
  stashFolders = ensureStashFolders(m.stashFolders);
  stashItems = Array.isArray(m.stashItems) ? structuredClone(m.stashItems).map(it => normalizeStashItem(it, 'shelf')).filter(Boolean) : [];
  projectLibraryFolders = ensureMediaLibraryFolders(m.projectLibraryFolders);
  projectLibraryItems = Array.isArray(m.projectLibraryItems)
    ? dedupeMediaLibraryItems(structuredClone(m.projectLibraryItems).map(it => normalizeStashItem(it, 'project_library')).filter(it => it && it.kind === 'media'))
    : [];
  if (typeof hydrateAllReferencedMediaBlobs === 'function') hydrateAllReferencedMediaBlobs();
  if (workspaceMode === 'page') ensurePageRoot(nodes);
  settings = cleanSettings(m.settings);
  if (typeof syncDrawerStyleUI === 'function') syncDrawerStyleUI(settings.drawerStyle);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  history = [];
  future = [];
  clearSelection();
  editingNodeId = null;
  editingSubtitle = false;
  editingNoteId = null;
  editingMediaCaptionId = null;
  pendingEditPoint = null;
  measuredHeights = {};
  layout();
  if (shouldRender) {
    persist();
    render();
    fitView();
  }
}

function node(id, list = nodes) {
  return list.find(n => n.id === id) || null;
}

function children(id, list = nodes) {
  return list.filter(n => n.parent === id);
}

function rootNode(list = nodes) {
  return list.find(n => n.parent === null) || list[0] || null;
}

function descendants(id, list = nodes) {
  const out = [];
  const stack = children(id, list).slice();
  while (stack.length) {
    const cur = stack.shift();
    out.push(cur);
    children(cur.id, list).forEach(c => stack.push(c));
  }
  return out;
}

function isDescendantIn(list, candidateId, ancestorId) {
  let cur = node(candidateId, list);
  const visited = new Set();
  while (cur && cur.parent !== null) {
    if (cur.parent === ancestorId) return true;
    if (visited.has(cur.id)) return false;
    visited.add(cur.id);
    cur = node(cur.parent, list);
  }
  return false;
}

function ancestors(id, list = nodes) {
  const out = [];
  let cur = node(id, list);
  const visited = new Set();
  while (cur && cur.parent !== null) {
    if (visited.has(cur.id)) break;
    visited.add(cur.id);
    const p = node(cur.parent, list);
    if (!p) break;
    out.push(p);
    cur = p;
  }
  return out;
}

function branchIndexOf(id, list = nodes) {
  const r = rootNode(list);
  if (!r || id === r.id) return -1;
  const topKids = children(r.id, list);
  let cur = node(id, list);
  while (cur && cur.parent !== r.id && cur.parent !== null) {
    cur = node(cur.parent, list);
  }
  if (!cur) return 0;
  const idx = topKids.findIndex(k => k.id === cur.id);
  return idx >= 0 ? idx % 4 : 0;
}

function validContent(content) {
  if (content === null || content === undefined) return true;
  if (typeof content !== 'object' || Array.isArray(content)) return false;
  if (content.kind === 'none') return true;
  if (content.kind === 'text') return typeof content.text === 'string';
  if (content.kind === 'bullets') {
    if (!Array.isArray(content.items)) return false;
    return content.items.every(it => typeof it === 'string' || (it && typeof it === 'object' && typeof it.text === 'string'));
  }
  if (content.kind === 'check') {
    if (!Array.isArray(content.items)) return false;
    return content.items.every(it => it && typeof it === 'object' && typeof it.text === 'string' && (it.done === undefined || typeof it.done === 'boolean'));
  }
  return false;
}

function valid(list, mode = 'mindmap') {
  const resolvedMode = normalizeWorkspaceMode(mode);
  const freeform = resolvedMode === 'freeform' || resolvedMode === 'page';
  if (!Array.isArray(list)) return false;
  if (!freeform && list.length === 0) return false;
  const byId = new Map();
  let roots = 0;
  for (const n of list) {
    if (!n || typeof n !== 'object') return false;
    if (typeof n.id !== 'string' || !n.id.trim()) return false;
    if (typeof n.title !== 'string') return false;
    if (byId.has(n.id)) return false;
    byId.set(n.id, n);
    if (n.parent === null) roots++;
    if (n.mapping !== undefined) {
      if (!n.mapping || typeof n.mapping !== 'object') return false;
      if (n.mapping.mode !== undefined && !VALID_MODES.includes(n.mapping.mode)) return false;
    }
    if (!validContent(n.content)) return false;
  }
  if (!freeform && roots !== 1) return false;
  for (const n of list) {
    if (n.parent !== null) {
      if (typeof n.parent !== 'string' || !byId.has(n.parent) || n.parent === n.id) return false;
    }
    const seen = new Set();
    let cur = n;
    while (cur && cur.parent !== null) {
      if (seen.has(cur.id)) return false;
      seen.add(cur.id);
      cur = byId.get(cur.parent);
      if (!cur) return false;
    }
  }
  return true;
}

function relativeLuminanceHex(hex) {
  if (typeof hex !== 'string' || !hex.startsWith('#')) return 1;
  let c = hex.slice(1);
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  if (c.length !== 6) return 1;
  const lin = ch => {
    const v = parseInt(ch, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(c.slice(0, 2)) + 0.7152 * lin(c.slice(2, 4)) + 0.0722 * lin(c.slice(4, 6));
}

function contrastRatioHex(hexA, hexB) {
  const l1 = relativeLuminanceHex(hexA);
  const l2 = relativeLuminanceHex(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function isDarkHex(hex) {
  if (typeof hex !== 'string' || !hex.startsWith('#')) return false;
  let c = hex.slice(1);
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  if (c.length !== 6) return false;
  return relativeLuminanceHex(hex) < 0.36;
}

function sequenceTemplateForNode(n) {
  const st = n && n.style;
  if (!st || typeof CARD_TEMPLATES === 'undefined') return null;
  if (st.templateId) {
    const exact = CARD_TEMPLATES.find(t => t.id === st.templateId);
    return exact && Array.isArray(exact.siblingPalette) && exact.siblingPalette.length ? exact : null;
  }
  let inferredId = '';
  if (st.badgeStyle === 'overhang') inferredId = 'overhang-banner';
  else if (st.badgeStyle === 'duotone') inferredId = 'duotone-step';
  else if (st.badgeStyle === 'pill-cap') inferredId = 'dotted-pill-step';
  else if (st.badgeStyle === 'arc-medal' && st.shape === 'arc-info') inferredId = 'yellow-arc-info';
  else if (st.shape === 'organic-blob' && st.headerStyle === 'quote-marks') inferredId = 'organic-quote';
  else if ((st.shape === 'memo-dotgrid' || st.shape === 'memo-graph') && st.headerStyle === 'memo-strip') inferredId = 'pastel-memo-pad';
  if (!inferredId) return null;
  const tpl = CARD_TEMPLATES.find(t => t.id === inferredId);
  return tpl && Array.isArray(tpl.siblingPalette) && tpl.siblingPalette.length ? tpl : null;
}

function isNumberedSequenceTemplate(tpl) {
  return Boolean(tpl && tpl.style && tpl.style.badgeMode && tpl.style.badgeMode !== 'none');
}

function newCounterGroupId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `cg_${crypto.randomUUID()}`;
  }
  return `cg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function isCountingCardNode(n) {
  if (!n || n._studioCard) return false;
  if (typeof isCanvasContainer === 'function' && isCanvasContainer(n)) return false;
  if (typeof isPageRoot === 'function' && isPageRoot(n)) return false;
  if (typeof isStandaloneTable === 'function' && isStandaloneTable(n)) return false;
  if (typeof isPageTextBlock === 'function' && isPageTextBlock(n)) return false;
  if (typeof isCanvasMedia === 'function' && isCanvasMedia(n)) return false;
  const st = n.style || {};
  const effBadgeMode = st.badgeMode !== undefined ? st.badgeMode : (typeof settings !== 'undefined' ? settings.badgeMode : 'none');
  if (effBadgeMode && effBadgeMode !== 'none') return true;
  if (Array.isArray(n.attachments) && n.attachments.some(a => a && a.category === 'badge' && a.auto !== false)) return true;
  const tpl = sequenceTemplateForNode(n);
  if (isNumberedSequenceTemplate(tpl)) return true;
  return false;
}

function flattenNodesVisualOrder(list = nodes) {
  if (!Array.isArray(list) || !list.length) return [];
  const byId = new Map();
  const childrenMap = new Map();
  for (const item of list) {
    if (!item || !item.id) continue;
    byId.set(item.id, item);
  }
  const roots = [];
  for (const item of list) {
    if (!item || !item.id) continue;
    const pid = (item.parent !== null && item.parent !== undefined && byId.has(item.parent) && item.parent !== item.id)
      ? item.parent
      : null;
    if (pid === null) {
      roots.push(item);
    } else {
      let arr = childrenMap.get(pid);
      if (!arr) {
        arr = [];
        childrenMap.set(pid, arr);
      }
      arr.push(item);
    }
  }
  // Visit page root first if present so top-to-bottom page flow comes before stray freeform roots
  roots.sort((a, b) => {
    const aPage = typeof PAGE_ROOT_ID !== 'undefined' && a.id === PAGE_ROOT_ID ? 0 : 1;
    const bPage = typeof PAGE_ROOT_ID !== 'undefined' && b.id === PAGE_ROOT_ID ? 0 : 1;
    return aPage - bPage;
  });
  const out = [];
  const visited = new Set();
  const visit = (item) => {
    if (!item || visited.has(item.id)) return;
    visited.add(item.id);
    out.push(item);
    const kids = childrenMap.get(item.id);
    if (kids && kids.length) {
      for (const k of kids) visit(k);
    }
  };
  for (const r of roots) visit(r);
  for (const item of list) {
    if (item && item.id && !visited.has(item.id)) visit(item);
  }
  return out;
}

function resolveCounterGroupId(n, list = nodes) {
  if (!n || n._studioCard) return '';
  if (typeof n.counterGroupId === 'string' && n.counterGroupId.trim()) {
    return n.counterGroupId.trim();
  }
  const tpl = sequenceTemplateForNode(n);
  if (tpl || isCountingCardNode(n)) {
    return `__legacy__::${n.parent === null || n.parent === undefined ? '__root__' : n.parent}::${tpl ? tpl.id : 'badge'}`;
  }
  return '';
}

function getCounterCardPosition(n, list = nodes) {
  if (!n || n._studioCard) {
    return { groupId: '', index: 0, displayNum: 1, colorIndex: 0, count: 1, members: n ? [n] : [] };
  }
  const groupId = resolveCounterGroupId(n, list);
  if (!groupId) {
    const startVal = Number.isFinite(Number(n.counterStart)) && Number(n.counterStart) >= 1 ? Math.round(Number(n.counterStart)) : 1;
    return { groupId: '', index: 0, displayNum: startVal, colorIndex: Math.max(0, startVal - 1), count: 1, members: [n] };
  }
  const flat = flattenNodesVisualOrder(list);
  const members = flat.filter(item =>
    !item._studioCard &&
    resolveCounterGroupId(item, list) === groupId &&
    (isCountingCardNode(item) || Boolean(sequenceTemplateForNode(item)))
  );
  const idx = members.findIndex(item => item.id === n.id);
  const safeIdx = idx >= 0 ? idx : 0;
  const rawStart = n.counterStart !== undefined ? n.counterStart : (members[0] && members[0].counterStart !== undefined ? members[0].counterStart : 1);
  const counterStart = Number.isFinite(Number(rawStart)) && Number(rawStart) >= 1 ? Math.round(Number(rawStart)) : 1;
  const displayNum = safeIdx + counterStart;
  const colorIndex = Math.max(0, displayNum - 1);
  return {
    groupId,
    index: safeIdx,
    displayNum,
    colorIndex,
    count: Math.max(1, members.length),
    members
  };
}

function restartCounterGroupAtNode(nodeId) {
  const target = node(nodeId);
  if (!target) return false;
  const info = getCounterCardPosition(target, nodes);
  if (!info.members.length) return false;
  const pos = info.members.findIndex(m => m.id === target.id);
  if (pos < 0) return false;
  pushHistory();
  const prevGroupId = target.counterGroupId && !String(target.counterGroupId).startsWith('__legacy__::')
    ? target.counterGroupId
    : newCounterGroupId();
  for (let i = 0; i < pos; i++) {
    const m = info.members[i];
    if (!m.counterGroupId) m.counterGroupId = prevGroupId;
  }
  const nextGroupId = newCounterGroupId();
  for (let i = pos; i < info.members.length; i++) {
    const m = info.members[i];
    m.counterGroupId = nextGroupId;
    delete m.counterStart;
    if (m.style && Array.isArray(m.style.manualSequenceKeys)) {
      delete m.style.manualSequenceKeys;
    }
    delete measuredHeights[m.id];
  }
  syncSequenceSiblingStyles();
  layout();
  persist();
  render();
  toast('Restarted numbering at 1');
  return true;
}

function getCounterContinueTarget(n, list = nodes) {
  if (!n || n._studioCard) return null;
  if (!isCountingCardNode(n) && !sequenceTemplateForNode(n)) return null;
  const curPos = getCounterCardPosition(n, list);
  if (!curPos || curPos.index !== 0) return null;
  const flat = flattenNodesVisualOrder(list);
  const myFlatIdx = flat.findIndex(item => item.id === n.id);
  if (myFlatIdx <= 0) return null;
  const myGroupId = curPos.groupId;
  const myTpl = sequenceTemplateForNode(n);
  const myBadgeStyle = (n.style && n.style.badgeStyle) || '';

  let preferredPrev = null;
  let fallbackPrev = null;
  for (let i = myFlatIdx - 1; i >= 0; i--) {
    const item = flat[i];
    if (!item || item._studioCard) continue;
    if (!isCountingCardNode(item) && !sequenceTemplateForNode(item)) continue;
    const gid = resolveCounterGroupId(item, list);
    if (!gid || gid === myGroupId) continue;
    if (!fallbackPrev) fallbackPrev = item;
    const itemTpl = sequenceTemplateForNode(item);
    const itemBadgeStyle = (item.style && item.style.badgeStyle) || '';
    const sameTpl = Boolean(myTpl && itemTpl && myTpl.id === itemTpl.id);
    const sameBadgeStyle = Boolean(myBadgeStyle && itemBadgeStyle === myBadgeStyle);
    if (sameTpl || sameBadgeStyle) {
      preferredPrev = item;
      break;
    }
  }

  const prevCard = preferredPrev || fallbackPrev;
  if (!prevCard) return null;
  const prevGroupId = resolveCounterGroupId(prevCard, list);
  if (!prevGroupId) return null;
  const priorMembers = [];
  for (let i = 0; i < myFlatIdx; i++) {
    const item = flat[i];
    if (!item || item._studioCard) continue;
    if (!isCountingCardNode(item) && !sequenceTemplateForNode(item)) continue;
    if (resolveCounterGroupId(item, list) === prevGroupId) {
      priorMembers.push(item);
    }
  }
  if (!priorMembers.length) return null;
  const rawStart = priorMembers[0].counterStart !== undefined ? priorMembers[0].counterStart : 1;
  const prevStart = Number.isFinite(Number(rawStart)) && Number(rawStart) >= 1 ? Math.round(Number(rawStart)) : 1;
  const nextNum = prevStart + priorMembers.length;
  if (nextNum === curPos.displayNum) return null;
  return {
    prevGroupId,
    nextNum,
    prevCardId: prevCard.id
  };
}

function mergeCounterGroupWithPrevious(nodeId) {
  const target = node(nodeId);
  if (!target) return false;
  const cont = getCounterContinueTarget(target, nodes);
  if (!cont) return false;
  const curInfo = getCounterCardPosition(target, nodes);
  if (!curInfo.members.length) return false;
  const pos = curInfo.members.findIndex(m => m.id === target.id);
  if (pos < 0) return false;
  const flat = flattenNodesVisualOrder(nodes);
  const prevAllMembers = flat.filter(item =>
    item &&
    !item._studioCard &&
    (isCountingCardNode(item) || Boolean(sequenceTemplateForNode(item))) &&
    resolveCounterGroupId(item, nodes) === cont.prevGroupId
  );
  if (!prevAllMembers.length) return false;

  pushHistory();
  const mergedGroupId = !String(cont.prevGroupId).startsWith('__legacy__::')
    ? cont.prevGroupId
    : newCounterGroupId();
  for (const pm of prevAllMembers) {
    if (pm.counterGroupId !== mergedGroupId) pm.counterGroupId = mergedGroupId;
    delete measuredHeights[pm.id];
  }
  for (let i = pos; i < curInfo.members.length; i++) {
    const m = curInfo.members[i];
    m.counterGroupId = mergedGroupId;
    delete m.counterStart;
    if (m.style && Array.isArray(m.style.manualSequenceKeys)) {
      delete m.style.manualSequenceKeys;
    }
    delete measuredHeights[m.id];
  }
  syncSequenceSiblingStyles();
  layout();
  persist();
  render();
  toast(`Continued sequence at ${cont.nextNum}`);
  return true;
}

function sequenceSiblingsForNode(n, tpl, list = nodes) {
  if (!n || !tpl || n._studioCard) return [];
  const gid = resolveCounterGroupId(n, list);
  if (!gid) return [];
  const flat = flattenNodesVisualOrder(list);
  const hasExplicitGroup = Boolean(n.counterGroupId);
  const out = [];
  for (const s of flat) {
    if (s._studioCard) continue;
    if (resolveCounterGroupId(s, list) !== gid) continue;
    if (!hasExplicitGroup) {
      const sTpl = sequenceTemplateForNode(s);
      if (!sTpl || sTpl.id !== tpl.id) continue;
    }
    out.push(s);
  }
  return out;
}

function sequenceIndexForNode(n, tpl, list = nodes) {
  const info = getCounterCardPosition(n, list);
  return info.colorIndex;
}

function sequenceSwatchForNode(n, list = nodes) {
  if (!n || n._studioCard) return null;
  const tpl = sequenceTemplateForNode(n);
  if (!tpl) return null;
  const same = sequenceSiblingsForNode(n, tpl, list);
  if (!isNumberedSequenceTemplate(tpl) && same.length <= 1) return null;
  const posInfo = getCounterCardPosition(n, list);
  const idx = posInfo.colorIndex;
  const swatch = tpl.siblingPalette[idx % tpl.siblingPalette.length];
  return swatch ? { tpl, idx, swatch } : null;
}

function syncSequenceSiblingStyles(parentIds = null, list = nodes) {
  const filterSet = parentIds == null ? null : new Set(Array.isArray(parentIds) ? parentIds : [parentIds]);
  const groups = new Map();
  const flat = flattenNodesVisualOrder(list);
  for (const n of flat) {
    if (n._studioCard) continue;
    const tpl = sequenceTemplateForNode(n);
    const counting = isCountingCardNode(n);
    if (!tpl && !counting) continue;
    if (filterSet && !filterSet.has(n.parent)) continue;
    const key = resolveCounterGroupId(n, list);
    if (!key) continue;
    let entry = groups.get(key);
    if (!entry) {
      entry = { items: [] };
      groups.set(key, entry);
    }
    entry.items.push(n);
  }
  for (const { items } of groups.values()) {
    const firstStartRaw = items[0] && items[0].counterStart !== undefined ? Number(items[0].counterStart) : 1;
    const baseStart = Number.isFinite(firstStartRaw) && firstStartRaw >= 1 ? Math.round(firstStartRaw) : 1;
    items.forEach((n, idx) => {
      const tpl = sequenceTemplateForNode(n);
      if (!tpl) return;
      const syncSwatches = isNumberedSequenceTemplate(tpl) || items.length > 1;
      n.style = n.style || {};
      n.style.templateId = tpl.id;
      if (!syncSwatches) return;
      const itemStartRaw = n.counterStart !== undefined ? Number(n.counterStart) : baseStart;
      const itemStart = Number.isFinite(itemStartRaw) && itemStartRaw >= 1 ? Math.round(itemStartRaw) : 1;
      const colorIdx = Math.max(0, idx + itemStart - 1);
      const swatch = tpl.siblingPalette[colorIdx % tpl.siblingPalette.length];
      if (!swatch) return;
      const manual = Array.isArray(n.style.manualSequenceKeys) ? n.style.manualSequenceKeys : [];
      for (const [k, v] of Object.entries(swatch)) {
        if (!manual.includes(k)) n.style[k] = v;
      }
    });
  }
}

function effectiveStyle(n) {
  const rawSt = (n && n.style) || {};
  const ancStyles = {};
  if (n && n.parent) {
    const chain = [];
    let curId = n.parent;
    const seen = new Set();
    while (curId && !seen.has(curId)) {
      seen.add(curId);
      const anc = node(curId);
      if (!anc) break;
      if (typeof isCanvasContainer === 'function' && isCanvasContainer(anc)) chain.unshift(anc);
      curId = anc.parent;
    }
    const skipTitleKeys = n.pageBlockRole === 'title';
    for (const anc of chain) {
      const ast = anc.style || {};
      for (const k of PAGE_CARRIED_STYLE_KEYS) {
        if (skipTitleKeys && (k === 'size' || k === 'bold' || k === 'fontWeight')) continue;
        if (ast[k] !== undefined && ast[k] !== null) ancStyles[k] = ast[k];
      }
    }
  }
  let st = Object.keys(ancStyles).length ? { ...ancStyles, ...rawSt } : rawSt;
  const seq = sequenceSwatchForNode(n);
  if (seq) {
    const manual = Array.isArray(rawSt.manualSequenceKeys) ? rawSt.manualSequenceKeys : [];
    st = { ...st };
    for (const [k, v] of Object.entries(seq.swatch)) {
      if (!manual.includes(k)) st[k] = v;
    }
  }
  const hasSize = st.size !== undefined && st.size !== null && st.size !== '' && Number.isFinite(Number(st.size));
  const hasWidth = st.width !== undefined && st.width !== null && st.width !== '' && Number.isFinite(Number(st.width));
  const hasBw = st.borderWidth !== undefined && st.borderWidth !== null && st.borderWidth !== '' && Number.isFinite(Number(st.borderWidth));
  const cwRaw = Number(st.customWidth);
  const chRaw = Number(st.customHeight);
  const pvRaw = Number(st.progressVal);
  const rvRaw = Number(st.ratingVal);
  const rawW = Number(st.fontWeight);
  const hasWeight = VALID_FONT_WEIGHTS.includes(rawW);
  const bold = hasWeight ? rawW >= 600 : (typeof st.bold === 'boolean' ? st.bold : settings.bold);
  const fontWeight = hasWeight ? rawW : (typeof st.bold === 'boolean' ? (st.bold ? 600 : 400) : (settings.fontWeight || (settings.bold ? 600 : 400)));
  const root = rootNode();
  const isLeafDepth = Boolean(n && n.parent !== null && root && n.parent !== root.id);
  const fallbackShape = (isLeafDepth && settings.leafShape && settings.leafShape !== DEFAULT_SETTINGS.leafShape) ? settings.leafShape : settings.shape;
  const fallbackEdgeCut = (isLeafDepth && settings.leafEdgeCut && settings.leafEdgeCut !== DEFAULT_SETTINGS.leafEdgeCut) ? settings.leafEdgeCut : (settings.edgeCut || 'smooth');
  const fallbackPaper = (isLeafDepth && settings.leafPaper && settings.leafPaper !== DEFAULT_SETTINGS.leafPaper) ? settings.leafPaper : (settings.paper || 'none');
  const fallbackBorderStyle = (isLeafDepth && settings.leafBorderStyle && settings.leafBorderStyle !== DEFAULT_SETTINGS.leafBorderStyle) ? settings.leafBorderStyle : settings.borderStyle;
  return {
    font: VALID_FONTS.includes(st.font) ? st.font : settings.font,
    size: hasSize ? Math.min(36, Math.max(10, Number(st.size))) : settings.size,
    bold,
    fontWeight,
    italic: typeof st.italic === 'boolean' ? st.italic : settings.italic,
    underline: typeof st.underline === 'boolean' ? st.underline : Boolean(settings.underline),
    strike: typeof st.strike === 'boolean' ? st.strike : Boolean(settings.strike),
    textColor: st.textColor === '' ? '' : cleanHex(st.textColor, settings.textColor || ''),
    letterSpacing: VALID_LETTER_SPACINGS.includes(st.letterSpacing) ? st.letterSpacing : (settings.letterSpacing || 'normal'),
    lineHeight: VALID_LINE_HEIGHTS.includes(st.lineHeight) ? st.lineHeight : (settings.lineHeight || 'normal'),
    textTransform: VALID_TEXT_TRANSFORMS.includes(st.textTransform) ? st.textTransform : (settings.textTransform || 'none'),
    cardPadding: VALID_CARD_PADDINGS.includes(st.cardPadding) ? st.cardPadding : (settings.cardPadding || 'normal'),
    align: VALID_ALIGNS.includes(st.align) ? st.align : settings.align,
    curve: VALID_CURVES.includes(st.curve) ? st.curve : settings.curve,
    pattern: VALID_PATTERNS.includes(st.pattern) ? st.pattern : settings.pattern,
    arrow: VALID_ARROWS.includes(st.arrow) ? st.arrow : settings.arrow,
    lineColor: st.lineColor === '' ? '' : cleanHex(st.lineColor, settings.lineColor),
    width: hasWidth ? Math.min(6, Math.max(1, Number(st.width))) : settings.width,
    fill: (st.fill === 'transparent' || st.fill === 'glass') ? st.fill : cleanHex(st.fill, settings.fill),
    borderColor: st.borderColor === '' ? '' : cleanHex(st.borderColor, settings.borderColor),
    borderStyle: VALID_BORDER_STYLES.includes(st.borderStyle) ? st.borderStyle : fallbackBorderStyle,
    borderWidth: hasBw ? Math.min(3, Math.max(1, Number(st.borderWidth))) : settings.borderWidth,
    shape: VALID_SHAPES.includes(st.shape) ? st.shape : fallbackShape,
    edgeCut: VALID_EDGE_CUTS.includes(st.edgeCut) ? st.edgeCut : fallbackEdgeCut,
    paper: VALID_PAPERS.includes(st.paper) ? st.paper : fallbackPaper,
    paperColor: st.paperColor === '' ? '' : cleanHex(st.paperColor, settings.paperColor || ''),
    shadow: VALID_SHADOWS.includes(st.shadow) ? st.shadow : settings.shadow,
    shadowColor: cleanHex(st.shadowColor, settings.shadowColor),
    checkStyle: VALID_CHECK_STYLES.includes(st.checkStyle) ? st.checkStyle : settings.checkStyle,
    checkEffect: VALID_CHECK_EFFECTS.includes(st.checkEffect) ? st.checkEffect : settings.checkEffect,
    checkColor: st.checkColor === '' ? '' : cleanHex(st.checkColor, settings.checkColor),
    checkAnim: VALID_CHECK_ANIMS.includes(st.checkAnim) ? st.checkAnim : (settings.checkAnim || 'none'),
    checkStiffness: Number.isFinite(Number(st.checkStiffness)) ? clampCheckStiffness(st.checkStiffness, settings.checkStiffness) : clampCheckStiffness(settings.checkStiffness, 320),
    checkDamping: Number.isFinite(Number(st.checkDamping)) ? clampCheckDamping(st.checkDamping, settings.checkDamping) : clampCheckDamping(settings.checkDamping, 26),
    bulletStyle: VALID_BULLET_STYLES.includes(st.bulletStyle) ? st.bulletStyle : (settings.bulletStyle || 'disc'),
    bulletColor: st.bulletColor === '' ? '' : cleanHex(st.bulletColor, settings.bulletColor || ''),
    numberStyle: VALID_NUMBER_STYLES.includes(st.numberStyle) ? st.numberStyle : (settings.numberStyle || 'decimal'),
    numberBadge: ['plain', 'circle', 'sparkle'].includes(st.numberBadge) ? st.numberBadge : (settings.numberBadge || 'plain'),
    numberColor: st.numberColor === '' ? '' : cleanHex(st.numberColor, settings.numberColor || ''),
    listRowStyle: VALID_LIST_ROW_STYLES.includes(st.listRowStyle) ? st.listRowStyle : (settings.listRowStyle || 'plain'),
    badgeMode: VALID_BADGE_MODES.includes(st.badgeMode) ? st.badgeMode : settings.badgeMode,
    badgeStyle: VALID_BADGE_STYLES.includes(st.badgeStyle) ? st.badgeStyle : settings.badgeStyle,
    badgePos: VALID_BADGE_POS.includes(st.badgePos) ? st.badgePos : settings.badgePos,
    badgePrefix: typeof st.badgePrefix === 'string' ? st.badgePrefix.trim().slice(0, 14).toUpperCase() : (typeof settings.badgePrefix === 'string' ? settings.badgePrefix : 'STEP'),
    icon: VALID_ICONS.includes(st.icon) ? st.icon : settings.icon,
    iconPos: VALID_ICON_POS.includes(st.iconPos) ? st.iconPos : settings.iconPos,
    iconStyle: VALID_ICON_STYLES.includes(st.iconStyle) ? st.iconStyle : settings.iconStyle,
    textTint: VALID_TEXT_TINTS.includes(st.textTint) ? st.textTint : settings.textTint,
    headerStyle: VALID_HEADER_STYLES.includes(st.headerStyle) ? st.headerStyle : settings.headerStyle,
    headerBand: VALID_HEADER_BANDS.includes(st.headerBand) ? st.headerBand : (settings.headerBand || 'none'),
    headerPos: VALID_HEADER_POS.includes(st.headerPos) ? st.headerPos : settings.headerPos,
    titleHighlight: VALID_TITLE_HIGHLIGHTS.includes(st.titleHighlight) ? st.titleHighlight : (settings.titleHighlight || 'none'),
    progressMode: VALID_PROGRESS_MODES.includes(st.progressMode) ? st.progressMode : settings.progressMode,
    widgetColor: st.widgetColor === '' ? '' : cleanHex(st.widgetColor, settings.widgetColor),
    progressVal: st.progressVal !== undefined && st.progressVal !== null && Number.isFinite(pvRaw) ? Math.min(100, Math.max(0, Math.round(pvRaw))) : null,
    ratingVal: st.ratingVal !== undefined && st.ratingVal !== null && Number.isFinite(rvRaw) ? Math.min(5, Math.max(0, Math.round(rvRaw))) : 3,
    customWidth: Number.isFinite(cwRaw) && cwRaw > 0 ? Math.min((isCanvasContainer(n) || isCanvasMedia(n)) ? 1600 : ((isStandaloneTable(n) || Boolean(n.table && n.table.cellItems)) ? 1200 : 560), Math.max(120, Math.round(cwRaw))) : null,
    customHeight: Number.isFinite(chRaw) && chRaw > 0 ? Math.min((isCanvasContainer(n) || isCanvasMedia(n)) ? 1400 : 680, Math.max(44, Math.round(chRaw))) : null
  };
}


function nodeSize(n) {
  if (!n) return { width: 170, height: 48 };
  if (isCanvasMedia(n)) {
    const stMedia = n.style || {};
    const m = n.media || normalizeCanvasMediaConfig({});
    const hasContent = Boolean(m.src || m.embedUrl);
    const capH = m.caption ? 34 : 0;
    if (m.mediaType === 'audio') {
      const nav = m.navigator || 'bar';
      if (isFramelessAudioNav(nav)) {
        const width = clampFramelessAudioWidth(stMedia.customWidth || VINYL_SLEEVE_BASE_W);
        return { width, height: framelessAudioHeightForWidth(width) };
      }
      const stAudio = effectiveStyle(n);
      const fontDelta = Math.max(0, (stAudio.size || 14) - 14);
      const baseH = nav === 'none'
        ? 66 + fontDelta
        : (nav === 'minimal'
          ? 78 + fontDelta
          : (nav === 'vinyl'
            ? 364 + Math.round(fontDelta * 0.6)
            : (nav === 'editorial'
              ? 114 + Math.round(fontDelta * 0.6)
              : (nav === 'waveform' ? 112 + fontDelta : 104 + fontDelta))));
      const emptyExtra = !hasContent ? (nav === 'vinyl' ? 0 : (nav === 'editorial' ? 40 : 44)) : 0;
      const bandExtra = (stAudio.headerBand && stAudio.headerBand !== 'none') ? 22 : 0;
      const estH = baseH + emptyExtra + bandExtra + capH;
      const domH = measuredHeights[n.id] || 0;
      const width = stMedia.customWidth || (nav === 'vinyl' ? 300 : (nav === 'editorial' ? 372 : 344));
      const height = stMedia.customHeight
        ? Math.max(58, stMedia.customHeight)
        : Math.max(estH, domH);
      return { width, height };
    }
    if (m.mediaType === 'pdf') {
      const width = stMedia.customWidth || 380;
      const height = stMedia.customHeight || ((hasContent ? 420 : 196) + capH);
      return { width, height };
    }
    if (m.mediaType === 'embed') {
      const width = stMedia.customWidth || (m.displayMode === 'bookmark' ? 320 : 380);
      const bmH = m.coverSrc ? 238 : (m.description ? 132 : 96);
      const height = stMedia.customHeight || ((m.displayMode === 'bookmark' ? bmH : (hasContent ? 240 : 184)) + capH);
      return { width, height };
    }
    if (m.mediaType === 'gallery') {
      const items = Array.isArray(m.items) ? m.items : [];
      const hasGallery = items.length > 0;
      const gLayout = VALID_GALLERY_LAYOUTS.includes(m.galleryLayout) ? m.galleryLayout : 'stack';
      const ratioMap = { '16:9': 9 / 16, '4:3': 3 / 4, '1:1': 1, '4:5': 5 / 4 };
      const isAccVertical = gLayout === 'accordion' && m.accordionOrientation === 'vertical';
      const defaultW = gLayout === 'grid' ? 372
        : (gLayout === 'carousel' ? 364
          : (gLayout === 'accordion' ? (isAccVertical ? 320 : 580) : 326));
      const width = stMedia.customWidth || defaultW;
      let defaultH;
      if (!hasGallery) {
        defaultH = gLayout === 'accordion' ? (isAccVertical ? 420 : 300) : 224;
      } else if (ratioMap[m.aspect]) {
        defaultH = Math.max(180, Math.round(width * ratioMap[m.aspect])) + (gLayout === 'carousel' ? 54 : 0);
      } else if (gLayout === 'stack') {
        defaultH = Math.max(240, Math.round(width * 0.96));
      } else if (gLayout === 'carousel') {
        defaultH = Math.max(210, Math.round(width * 0.66) + 52);
      } else if (gLayout === 'accordion') {
        defaultH = isAccVertical
          ? Math.max(300, Math.round(width * 1.35))
          : Math.max(220, Math.round(width * 0.54));
      } else {
        const rows = items.length <= 2 ? 1 : (items.length <= 6 ? 2 : 3);
        defaultH = Math.max(196, Math.min(440, rows * 124 + 28));
      }
      const height = stMedia.customHeight ? Math.max(160, stMedia.customHeight) : (defaultH + capH);
      return { width, height };
    }
    const width = stMedia.customWidth || (m.mediaType === 'video' ? 380 : 340);
    const ratioMap = { '16:9': 9 / 16, '4:3': 3 / 4, '1:1': 1, '4:5': 5 / 4 };
    const natRatio = (m.mediaType === 'image' && Number(m.naturalRatio) > 0) ? Number(m.naturalRatio) : 0;
    const ratio = ratioMap[m.aspect] || (natRatio > 0 ? natRatio : (m.mediaType === 'video' ? 9 / 16 : (hasContent ? 0.66 : 0.56)));
    const height = stMedia.customHeight || (Math.max(120, Math.round(width * ratio)) + capH);
    return { width, height };
  }
  if (isPageTextBlock(n)) {
    const stBlk = effectiveStyle(n);
    const isTitleBlk = n.pageBlockRole === 'title';
    const fontMetaBlk = FONT_MAP[stBlk.font];
    const blkSize = stBlk.size || (isTitleBlk ? 30 : 15);
    const blkCharW = blkSize * (fontMetaBlk && fontMetaBlk.wide ? 0.64 : (fontMetaBlk && fontMetaBlk.mono ? 0.62 : 0.54));
    let width = stBlk.customWidth || (editingLockedWidth && editingLockedWidth.id === n.id ? editingLockedWidth.width : 260);
    if (!stBlk.customWidth && !(editingLockedWidth && editingLockedWidth.id === n.id) && n.title) {
      width = Math.max(width, Math.min(640, Math.round(n.title.length * blkCharW + 28)));
    }
    const lhScale = stBlk.lineHeight === 'compact' ? 1.18 : (stBlk.lineHeight === 'relaxed' ? 1.54 : 1.32);
    const baseMinH = isTitleBlk ? 44 : Math.max(20, Math.round(blkSize * lhScale + 2));
    const charsPerLine = Math.max(18, Math.floor((width - 20) / Math.max(6, blkCharW)));
    const estLines = Math.max(1, Math.ceil((n.title || '').length / charsPerLine));
    const estH = (isTitleBlk ? 10 : 2) + estLines * Math.round(blkSize * (isTitleBlk ? 1.22 : lhScale));
    const domMeasured = measuredHeights[n.id] || 0;
    const height = stBlk.customHeight ? Math.max(baseMinH, stBlk.customHeight) : Math.max(baseMinH, domMeasured || estH);
    return { width, height };
  }
  const isRoot = !isFreeformMode() && n.parent === null && !n._studioCard;
  const st = effectiveStyle(n);
  const fontMeta = FONT_MAP[st.font];
  const charW = st.size * (fontMeta && fontMeta.wide ? 0.68 : (fontMeta && fontMeta.mono ? 0.64 : 0.56));
  const titleLen = Math.max(8, (n.title || '').length);
  const isCloudLike = st.shape === 'cloud' || st.shape === 'cloud-flat' || st.shape === 'cloud-fluffy' || st.shape === 'cloud-stitch' || st.shape === 'thought' || st.shape === 'wavy';
  const isBurst = st.shape === 'burst';
  const isOval = st.shape === 'oval';
  const isBlob = st.shape === 'blob';
  const isBrush = st.shape === 'brush';
  const isWideSide = st.shape === 'ribbon' || st.shape === 'hexagon' || st.shape === 'parallelogram';
  const isBanner = st.shape === 'banner';
  const isNotebook = st.shape === 'notebook';
  const isPopTicket = st.shape === 'ticket';
  const isPopFrame = st.shape === 'folder-clip' || st.shape === 'speech-pop' || st.shape === 'taped-note' || st.shape === 'browser-window' || st.shape === 'stamp';
  const isFramed = st.shape === 'quote' || st.shape === 'quote-double' || st.shape === 'offset-line' || st.shape === 'wiggle' || st.shape === 'bracket' || st.shape === 'chevron-bracket' || st.shape === 'leaf';

  const hasIcon = st.icon && st.icon !== 'none';
  const hasSideIcon = hasIcon && (st.iconPos === 'right' || st.iconPos === 'left');
  const hasInlineBadge = st.badgeMode && st.badgeMode !== 'none' && (st.badgeStyle === 'inline' || st.badgePos === 'inline');
  const hasStripBadge = st.badgeMode && st.badgeMode !== 'none' && st.badgeStyle === 'strip';
  const hasOverhangBadge = st.badgeMode && st.badgeMode !== 'none' && st.badgeStyle === 'overhang';
  const hasDuotoneBadge = st.badgeMode && st.badgeMode !== 'none' && st.badgeStyle === 'duotone';
  const overhangPos = hasOverhangBadge ? (st.badgePos && st.badgePos !== 'auto' ? st.badgePos : 'left-spine') : '';
  const duotonePos = hasDuotoneBadge ? (st.badgePos && st.badgePos !== 'auto' ? st.badgePos : 'left-spine') : '';
  const overhangSideW = (overhangPos === 'left-spine' || overhangPos === 'right-spine') ? 84
    : (['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(overhangPos) ? 54 : 0);
  const duotoneSideW = (duotonePos === 'left-spine' || duotonePos === 'right-spine') ? 86
    : (['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(duotonePos) ? 54 : 0);
  const overhangVertH = (overhangPos === 'top-center' || overhangPos === 'bottom-center') ? 46 : 0;
  const duotoneVertH = (duotonePos === 'top-center' || duotonePos === 'bottom-center') ? 48 : 0;
  const wideNumSideW = overhangSideW + duotoneSideW;
  const hasWideNumBadge = hasOverhangBadge || hasDuotoneBadge;
  const widgetExtraW = (hasSideIcon ? 56 : (hasIcon ? 24 : 0)) + (hasInlineBadge ? 34 : 0) + (hasStripBadge ? 20 : 0) + wideNumSideW;

  let width;
  if (st.customWidth) {
    width = st.customWidth;
  } else if (editingLockedWidth && editingLockedWidth.id === n.id) {
    width = editingLockedWidth.width;
  } else {
    width = Math.min(hasWideNumBadge ? 370 : 290, Math.max(wideNumSideW ? 286 : 152, titleLen * charW + 44 + widgetExtraW));
    if (n.subtitle) {
      width = Math.max(width, Math.min(340, n.subtitle.length * 6.8 + 44 + (hasStripBadge ? 20 : 0) + wideNumSideW + (hasSideIcon ? 52 : 0)));
    }
    if (n.content && n.content.kind === 'text' && n.content.text) {
      const longest = Math.max(...n.content.text.split('\n').map(l => l.length));
      width = Math.max(width, Math.min(hasWideNumBadge ? 370 : 320, longest * 7.4 + 38 + wideNumSideW + (hasSideIcon ? 52 : 0)));
    } else if (n.content && (n.content.kind === 'bullets' || n.content.kind === 'check') && Array.isArray(n.content.items) && n.content.items.length) {
      const texts = n.content.items.map(it => typeof it === 'string' ? it : String(it.text || ''));
      const longest = Math.max(...texts.map(t => t.length), 0);
      width = Math.max(width, Math.min(hasWideNumBadge ? 370 : 320, longest * 7.4 + 56 + wideNumSideW + (hasSideIcon ? 52 : 0)));
    }
    if (isCloudLike || isBurst) width += 72;
    else if (isPopTicket) width = Math.max(296, width + 66);
    else if (isPopFrame) width = Math.max(276, width + 32);
    else if (isBlob) width += 58;
    else if (isOval || isBrush) width += 52;
    else if (isWideSide) width += 42;
    else if (st.shape === 'pill' || isBanner) width += 36;
    else if (isNotebook) width += 24;
    else if (isFramed) width += 18;
    if (st.shape === 'offset-blush') width = Math.max(width, 286);
    if (['washi-box', 'scallop-box', 'double-frame', 'corner-bracket'].includes(st.shape)) width = Math.max(width, 250);
    else if (st.shape === 'sparkle-cloud') width = Math.max(width, 286);
    else if (st.shape === 'pin-banner') width = Math.max(width, 268);
    else if (['pastel-ribbon', 'bow-cloud', 'torn-clip', 'washi-curl', 'flower-stitch', 'wave-hearts', 'filmstrip', 'pastel-ticket'].includes(st.shape)) width = Math.max(width, 290);
    else if (st.shape === 'doodle-offset') width = Math.max(width, 256);
    else if (st.shape === 'idea-bulb') width = Math.max(width, 264);
    else if (st.shape === 'dotted-pill') width = Math.max(width, 326);
    else if (st.shape === 'arc-info') width = Math.max(width, 338);
    else if (st.shape === 'organic-blob') width = Math.max(width, 276);
    else if (st.shape === 'scoop-card') width = Math.max(width, 280);
    else if (st.shape === 'orbit-circle') width = Math.max(width, 236);
    else if (st.shape === 'geo-hex') width = Math.max(width, 258);
    else if (st.shape === 'geo-tri') width = Math.max(width, 276);
    else if (st.shape === 'geo-rect' || st.shape === 'geo-speech') width = Math.max(width, 268);
    else if (st.shape === 'geo-diamond' || st.shape === 'geo-diamond-back') width = Math.max(width, 268);
    else if (st.shape === 'memo-dotgrid' || st.shape === 'memo-graph') width = Math.max(width, 224);
    else if (st.shape === 'clock-card') width = Math.max(width, 210);
    else if (st.shape === 'story-note') width = Math.max(width, 218);
    if (st.badgeMode && st.badgeMode !== 'none' && st.badgeStyle === 'pill-cap') width = Math.max(width, 316);
    if (st.badgeMode && st.badgeMode !== 'none' && st.badgeStyle === 'cutout-num') width = Math.max(width, 248);
    if (st.icon && st.icon !== 'none' && st.iconPos === 'left-medallion') width = Math.max(width, 328);
    if (st.headerStyle === 'split-rule') width = Math.max(width, 268);
    if (st.headerStyle === 'notch-pill') width = Math.max(width, 264);
    if (st.headerStyle === 'band-tint') width = Math.max(width, 272);
    if (st.headerStyle === 'ink-tag') width = Math.max(width, 324);
    if (st.headerStyle === 'doodle-tab') width = Math.max(width, 252);
    if (st.headerStyle === 'retro-band') width = Math.max(width, 274);
    if (st.headerStyle === 'brush-spark') width = Math.max(width, 264);
    if (st.headerStyle === 'memo-strip') width = Math.max(width, 224);
    if (st.headerStyle === 'dashed-center') width = Math.max(width, 276);
  }

  const hasTable = Boolean(n.table && Array.isArray(n.table.rows) && n.table.rows.length);
  const hasBlocks = Array.isArray(n.blocks) && n.blocks.length > 0;
  const hasRows = Array.isArray(n.rows) && n.rows.length > 0;
  if (!st.customWidth && !(editingLockedWidth && editingLockedWidth.id === n.id)) {
    if (n.linkUrl && !isPageTextBlock(n)) {
      width = Math.max(width, 260);
    }
    if (hasTable) {
      const cols = n.table.rows[0] ? n.table.rows[0].length : 2;
      const mediaMinW = tableCellItemsMinWidth(n.table);
      const hasMediaCells = mediaMinW > 0;
      const perCol = hasMediaCells ? 184 : 86;
      const maxAutoW = hasMediaCells ? 1120 : 360;
      width = Math.max(width, Math.min(maxAutoW, Math.max(mediaMinW, cols * perCol + 44)));
    }
    if (hasRows) {
      // Short columns fit the existing card. Only grow when their contents need room.
      for (const row of n.rows) {
        const total=row.cols.reduce((sum,c)=>sum+(c.weight||1),0);
        let required=0;
        for (const col of row.cols) {
          const estimate=Math.max(42,...col.keys.map(key=>{
            const b=n.blocks?.find(item=>item.id===key);
            const blkText=b?.textBox
              ? (b.children||[]).map(cid=>n.blocks.find(item=>item.id===cid)?.text||'').join(' ')
              : b?.text;
            const text=key==='head'?n.title:key==='subtitle'?n.subtitle:key==='note'?contentToEditorText(n.content):blkText;
            return Math.min(155,((text||'').length*(key==='head'?charW:6.6))+8+blockIndent(n,key)*16);
          }));
          required=Math.max(required,estimate*total/(col.weight||1));
        }
        width=Math.max(width,Math.min(420,required+34+10*(row.cols.length-1)));
      }
    }
    if (hasBlocks) {
      for (const blk of n.blocks) {
        if (blk.kind === 'image' || blk.kind === 'video') width = Math.max(width, 240);
        else if (blk.kind === 'embed') width = Math.max(width, 280);
        else if (blk.kind === 'audio') width = Math.max(width, blk.navigator === 'vinyl-sleeve' ? 324 : (blk.src ? 336 : 240));
        else if (isListGroup(blk) || blk.textBox) continue;
        else if (blk.paragraph && (blk.lineType==='bullet' || blk.lineType==='check')) width=Math.max(width,Math.min(320,blk.text.length*7.4+56));
        else if (blk.kind === 'container') width = Math.max(width, blk.flow === 'horizontal' ? Math.max(296, Math.min(420, ((blk.children || []).length || 2) * 106)) : 230);
        else if (blk.kind === 'table' && blk.table && blk.table.rows && blk.table.rows[0]) {
          width = Math.max(width, Math.min(360, blk.table.rows[0].length * 84 + 44));
        } else if (blk.kind === 'widget' && blk.widgetType) {
          if (blk.widgetType === 'monthly-30' || blk.widgetType === 'weekly-pills') width = Math.max(width, 308);
          else if (blk.widgetType === 'time-clocks') width = Math.max(width, 326);
          else if (blk.widgetType === 'meal-plan') width = Math.max(width, 248);
          else if (blk.widgetType === 'star-rating') width = Math.max(width, 244);
          else if (blk.widgetType === 'cred-fields') width = Math.max(width, 304);
          else if (blk.widgetType === 'review-sheet') width = Math.max(width, 250);
          else if (blk.widgetType === 'series-watch') width = Math.max(width, 324);
          else if (blk.widgetType === 'top-goals') width = Math.max(width, 316);
          else if (blk.widgetType === 'week-planner') width = Math.max(width, 240);
          else if (blk.widgetType === 'story-card') width = Math.max(width, 218);
          else if (blk.widgetType === 'diamond-rating' || blk.widgetType === 'water-cups') width = Math.max(width, 224);
          else if (blk.widgetType === 'clock-face') width = Math.max(width, 196);
        }
      }
    }
    if (Array.isArray(n.attachments) && n.attachments.length) {
      for (const att of n.attachments) {
        if (att.category === 'badge' && (att.type === 'overhang' || att.type === 'big-outlined')) width = Math.max(width, 286);
        else if (att.category === 'badge' && att.type === 'big-cutout') width = Math.max(width, 248);
        else if (att.category === 'badge' && (att.type === 'side-block' || att.type === 'edge-strip')) width += 24;
        else if (att.category === 'icon' && att.iconStyle === 'medallion') width = Math.max(width, 260);
        else if (att.category === 'mount' && att.type === 'spiral-binding') width += 24;
        else if (att.category === 'mount' && att.type === 'filmstrip-frame') width += 36;
      }
    }
    if (st.shape === 'circle' || st.shape === 'diamond' || st.shape === 'triangle' || st.shape === 'heart') width = Math.max(width, 210);
    else if (st.shape === 'ribbon-folded' || st.shape === 'wave-banner' || st.shape === 'zigzag-banner') width += 34;
    else if (st.shape === 'chevron' || st.shape === 'half-round' || st.shape === 'ticket-clean') width += 24;
  }

  let contentLines = 0;
  const contentPad = (isCloudLike || isBurst) ? 88 : (isPopTicket ? 112 : (isBlob ? 76 : ((isOval || isBrush || isPopFrame) ? 72 : (isWideSide ? 66 : (st.shape === 'pill' ? 58 : (isBanner || isNotebook ? 54 : (isFramed ? 46 : 36))))))) + (hasStripBadge ? 18 : 0) + wideNumSideW + (hasSideIcon ? 54 : 0);
  if (n.content && n.content.kind === 'text' && n.content.text) {
    const charsPerLine = Math.max(10, Math.floor((width - contentPad) / (hasWideNumBadge ? 6.1 : 7.2)));
    contentLines = n.content.text.split('\n').reduce((sum, l) => sum + Math.max(1, Math.ceil(l.length / charsPerLine)), 0);
  } else if (n.content && (n.content.kind === 'bullets' || n.content.kind === 'check') && Array.isArray(n.content.items) && n.content.items.length) {
    const texts = n.content.items.map(it => typeof it === 'string' ? it : String(it.text || ''));
    const charsPerLine = Math.max(10, Math.floor((width - contentPad - 20) / 7.2));
    contentLines = texts.reduce((sum, t) => sum + Math.max(1, Math.ceil(t.length / charsPerLine)), 0);
  }
  if (editingNoteId === n.id && contentLines === 0) {
    contentLines = 1;
  }

  const shapePadX = contentPad + (!hasSideIcon && hasIcon ? 22 : 0) + (hasInlineBadge ? 32 : 0);
  const titleCharsPerLine = Math.max(8, Math.floor((width - shapePadX) / charW));
  const omitTitleHeight = isStandaloneTable(n) || isHeaderlessCard(n, editingNodeId === n.id && !editingSubtitle);
  const titleLines = omitTitleHeight ? 0 : Math.max(1, Math.ceil((n.title || '').length / titleCharsPerLine));
  let minHeight = isStandaloneTable(n)
    ? 0
    : ((omitTitleHeight ? 18 : 24) + titleLines * Math.round(st.size * 1.4) + overhangVertH + duotoneVertH);
  if (!isStandaloneTable(n) && n.subtitle) minHeight += 20;
  if (!isStandaloneTable(n) && n.linkUrl) {
    minHeight += 30;
    if (!n.subtitle) minHeight += 18;
  }
  if (!isStandaloneTable(n) && contentLines > 0) {
    minHeight += (omitTitleHeight ? 0 : 6) + contentLines * (hasWideNumBadge ? 15.5 : 19);
  }
  if (!isStandaloneTable(n)) {
    if (overhangPos === 'left-spine' || overhangPos === 'right-spine') minHeight = Math.max(minHeight, 92);
    else if (overhangSideW > 0) minHeight = Math.max(minHeight, 76);
    if (duotonePos === 'left-spine' || duotonePos === 'right-spine') minHeight = Math.max(minHeight, 102);
    else if (duotoneSideW > 0) minHeight = Math.max(minHeight, 78);
  }
  if (hasTable) {
    const rowH = n.table.rows.reduce((sum, _, idx) => {
      const baseH = (n.table.rowHeights && n.table.rowHeights[idx]) || 26;
      const itemH = tableCellItemsTotalHeight(n.table, idx);
      return sum + Math.max(baseH, itemH);
    }, 0);
    minHeight += (isStandaloneTable(n) ? 2 : (n.table.style === 'schedule' ? 2 : 28)) + rowH;
  }
  if (hasBlocks) {
    const tbOwned = new Set(n.blocks.filter(b => b.textBox).flatMap(b => b.children || []));
    const pastelOwned = new Set(n.blocks.filter(b => isListGroup(b) && (b.numberStyle === 'pastel-slots' || (listGroupType(b) === 'number' && st.numberStyle === 'pastel-slots'))).flatMap(b => b.children || []));
    const ruledOwned = new Set(n.blocks.filter(b => isListGroup(b) && (
      ['blush-dotted', 'sparkle-dashed'].includes(b.numberStyle || (listGroupType(b) === 'number' ? st.numberStyle : '')) ||
      (listGroupType(b) === 'check' && (b.checkStyle || st.checkStyle) === 'dotted-check')
    )).flatMap(b => b.children || []));
    for (const blk of n.blocks) {
      if (blk.kind === 'image') minHeight += (blk.src ? (blk.height || 114) : 84) + 12;
      else if (blk.kind === 'video') minHeight += (blk.embedUrl ? (blk.height || 132) : 96) + 12;
      else if (blk.kind === 'embed') minHeight += (blk.height || (blk.displayMode === 'bookmark' ? (blk.coverSrc ? 210 : 124) : (blk.displayMode === 'link-card' ? 104 : 180))) + 12;
      else if (blk.kind === 'audio') minHeight += (blk.navigator === 'vinyl-sleeve' ? Math.max(blk.height || 0, 224) : (blk.src ? (blk.height || 108) : 96)) + 12;
      else if (isListGroup(blk)) minHeight += 4;
      else if (blk.textBox) {
        const childH = (blk.children || []).length * 22;
        minHeight += (blk.overflow === 'scroll' ? (blk.height || 48) : Math.max(blk.height || 44, childH)) + 10;
      }
      else if (blk.paragraph && tbOwned.has(blk.id)) continue;
      else if (blk.paragraph && pastelOwned.has(blk.id)) minHeight += 48;
      else if (blk.paragraph && ruledOwned.has(blk.id)) minHeight += 36;
      else if (blk.paragraph) minHeight += 22;
      else if (blk.kind === 'textbox' || blk.kind === 'heading') minHeight += (blk.height || 44) + 10;
      else if (blk.kind === 'container') minHeight += blk.collapsed ? 36 : Math.max(74, (blk.height || 0) + 12);
      else if (blk.kind === 'table' && blk.table && blk.table.rows) {
        const blkRowH = blk.table.rows.reduce((sum, _, rIdx) => {
          const baseH = (blk.table.rowHeights && blk.table.rowHeights[rIdx]) || 26;
          const itemH = tableCellItemsTotalHeight(blk.table, rIdx);
          return sum + Math.max(baseH, itemH);
        }, 0);
        minHeight += 28 + blkRowH;
      }
      else if (blk.kind === 'widget' && blk.widgetType) {
        if (blk.widgetType === 'monthly-30') minHeight += 126;
        else if (blk.widgetType === 'weekly-pills') minHeight += 82;
        else if (blk.widgetType === 'meal-plan') minHeight += 196;
        else if (blk.widgetType === 'star-rating') minHeight += 34;
        else if (blk.widgetType === 'time-clocks') minHeight += 126;
        else if (blk.widgetType === 'cred-fields') minHeight += 88;
        else if (blk.widgetType === 'review-sheet') minHeight += 190;
        else if (blk.widgetType === 'series-watch') minHeight += 168;
        else if (blk.widgetType === 'top-goals') minHeight += 106;
        else if (blk.widgetType === 'week-planner') minHeight += 238;
        else if (blk.widgetType === 'story-card') minHeight += 224;
        else if (blk.widgetType === 'diamond-rating' || blk.widgetType === 'water-cups') minHeight += 36;
        else if (blk.widgetType === 'clock-face') minHeight += 112;
      } else if (blk.kind === 'divider') minHeight += 18;
      else if (blk.kind === 'attachment') minHeight += 34;
    }
  }
  if (st.headerBand && st.headerBand !== 'none') minHeight += (st.headerBand === 'edge-bar' ? 8 : 18);
  if (Array.isArray(n.attachments) && n.attachments.length) {
    for (const att of n.attachments) {
      if (att.category === 'mount' && att.type === 'browser-frame') minHeight += 28;
      else if (att.category === 'badge' && (att.type === 'big-cutout' || att.type === 'big-outlined' || att.type === 'overhang')) minHeight = Math.max(minHeight, 108);
    }
  }
  if (st.badgeMode && st.badgeMode !== 'none' && st.badgeStyle === 'cutout-num') minHeight = Math.max(minHeight, 152);
  if (st.headerStyle === 'banner') minHeight += 12;
  else if (st.headerStyle === 'split-rule') minHeight += 24;
  else if (st.headerStyle === 'notch-pill') minHeight += 20;
  else if (st.headerStyle === 'band-tint') minHeight += (hasTable && n.table.style === 'schedule' ? 4 : 18);
  else if (st.headerStyle === 'ink-tag') minHeight += 18;
  else if (st.headerStyle === 'doodle-tab') minHeight += 24;
  else if (st.headerStyle === 'quote-marks') minHeight += 26;
  else if (st.headerStyle === 'retro-band') minHeight += 18;
  else if (st.headerStyle === 'brush-spark') minHeight += 12;
  else if (st.headerStyle === 'memo-strip') minHeight += 18;
  else if (st.headerStyle === 'dashed-center') minHeight += 16;
  else if (['pill-rule', 'wave-rule', 'dot-rule', 'barbell-rule', 'diamond-rule'].includes(st.headerStyle)) minHeight += 16;
  else if (st.headerStyle === 'bar' || st.headerStyle === 'pill-cap' || st.headerStyle === 'underline') minHeight += 8;
  if (st.progressMode && st.progressMode !== 'none') minHeight += (st.progressMode === 'ring' ? 30 : 24);
  if (st.icon && st.icon !== 'none' && st.iconPos === 'left-medallion') minHeight = Math.max(minHeight, 102);

  if (st.shape === 'cloud' || st.shape === 'cloud-fluffy' || st.shape === 'wavy') minHeight += 38;
  else if (st.shape === 'cloud-flat') minHeight += 34;
  else if (st.shape === 'cloud-stitch') minHeight += 40;
  else if (st.shape === 'thought') minHeight += 44;
  else if (st.shape === 'burst') minHeight += 40;
  else if (st.shape === 'circle' || st.shape === 'diamond' || st.shape === 'heart') minHeight = Math.max(minHeight + 34, Math.min(width, 220));
  else if (st.shape === 'triangle') minHeight = Math.max(minHeight + 52, 180);
  else if (st.shape === 'speech-sharp') minHeight += 22;
  else if (st.shape === 'ribbon-folded' || st.shape === 'wave-banner' || st.shape === 'zigzag-banner') minHeight += 20;
  else if (st.shape === 'scoop' || st.shape === 'half-round' || st.shape === 'chevron' || st.shape === 'ticket-clean' || st.shape === 'folded-note') minHeight += 12;
  else if (st.shape === 'stamp' || st.shape === 'browser-window') minHeight = Math.max(166, minHeight + 44);
  else if (st.shape === 'folder-clip' || st.shape === 'speech-pop' || st.shape === 'taped-note') minHeight = Math.max(158, minHeight + 36);
  else if (st.shape === 'ticket') minHeight = Math.max(154, minHeight + 30);
  else if (st.shape === 'offset-blush') minHeight = Math.max(76, minHeight + 18);
  else if (['washi-box', 'scallop-box', 'double-frame', 'corner-bracket'].includes(st.shape)) minHeight = Math.max(134, minHeight + 26);
  else if (st.shape === 'sparkle-cloud') minHeight = Math.max(146, minHeight + 42);
  else if (st.shape === 'pin-banner') minHeight = Math.max(132, minHeight + 36);
  else if (['pastel-ribbon', 'bow-cloud', 'wave-hearts'].includes(st.shape)) minHeight = Math.max(82, minHeight + 24);
  else if (['torn-clip', 'washi-curl', 'flower-stitch', 'filmstrip', 'pastel-ticket'].includes(st.shape)) minHeight = Math.max(84, minHeight + 20);
  else if (st.shape === 'doodle-offset') minHeight = Math.max(176, minHeight + 34);
  else if (st.shape === 'idea-bulb') minHeight = Math.max(178, minHeight + 52);
  else if (st.shape === 'dotted-pill') minHeight = Math.max(106, minHeight + 22);
  else if (st.shape === 'arc-info') minHeight = Math.max(108, minHeight + 22);
  else if (st.shape === 'organic-blob') minHeight = Math.max(168, minHeight + 44);
  else if (st.shape === 'scoop-card') minHeight = Math.max(160, minHeight + 28);
  else if (st.shape === 'orbit-circle') minHeight = Math.max(220, Math.min(width, 256));
  else if (st.shape === 'geo-hex') minHeight = Math.max(194, minHeight + 40);
  else if (st.shape === 'geo-tri') minHeight = Math.max(222, minHeight + 82);
  else if (st.shape === 'geo-rect') minHeight = Math.max(182, minHeight + 36);
  else if (st.shape === 'geo-speech') minHeight = Math.max(198, minHeight + 52);
  else if (st.shape === 'geo-diamond' || st.shape === 'geo-diamond-back') minHeight = Math.max(246, minHeight + 84);
  else if (st.shape === 'memo-dotgrid' || st.shape === 'memo-graph') minHeight = Math.max(182, minHeight + 28);
  else if (st.shape === 'clock-card') minHeight = Math.max(210, width);
  else if (st.shape === 'story-note') minHeight = Math.max(222, minHeight + 44);
  else if (st.shape === 'blob') minHeight += 30;
  else if (st.shape === 'oval' || st.shape === 'brush') minHeight += 24;
  else if (st.shape === 'speech' || st.shape === 'folder' || st.shape === 'tab-top' || st.shape === 'wiggle') minHeight += 20;
  else if (st.shape === 'torn' || st.shape === 'hexagon' || st.shape === 'leaf') minHeight += 16;
  else if (st.shape === 'quote' || st.shape === 'quote-double' || st.shape === 'notebook') minHeight += 14;
  else if (st.shape === 'offset-line' || st.shape === 'parallelogram' || st.shape === 'ribbon' || st.shape === 'bracket' || st.shape === 'chevron-bracket') minHeight += 10;

  // Trust real measured DOM height in browser; fall back to heuristic minHeight when headless
  const domMeasured = measuredHeights[n.id] || 0;
  const hoverExpanded = previewHoverHeights[n.id] || 0;
  const baseHeight = domMeasured > 0
    ? Math.max(domMeasured, st.customHeight || 0)
    : Math.max(minHeight, st.customHeight || 0);
  const height = Math.max(baseHeight, hoverExpanded);
  return { width: Math.round(width), height: Math.round(height) };
}

function layout() {
  positions = {};
  if (isFreeformMode()) {
    const byId = new Map(nodes.map(n => [n.id, n]));
    const kidsMap = new Map();
    for (const n of nodes) {
      if (n.parent !== null && byId.has(n.parent)) {
        if (!kidsMap.has(n.parent)) kidsMap.set(n.parent, []);
        kidsMap.get(n.parent).push(n);
      }
    }

    const measuredMap = new Map();
    const measuring = new Set();

    function mediaSlotHeight(mediaNode, slotW, mode = 'col') {
      const mCfg = mediaNode.media || {};
      const hasMediaContent = Boolean(mCfg.src || mCfg.embedUrl);
      const capH = mCfg.caption ? 34 : 0;
      if (mCfg.mediaType === 'audio') {
        const nav = mCfg.navigator || 'bar';
        if (isFramelessAudioNav(nav)) {
          return framelessAudioHeightForWidth(Math.min(slotW, clampFramelessAudioWidth(mediaNode?.style?.customWidth || VINYL_SLEEVE_BASE_W)));
        }
        const stAudio = effectiveStyle(mediaNode);
        const fontDelta = Math.max(0, (stAudio.size || 14) - 14);
        const baseH = nav === 'none'
          ? 66 + fontDelta
          : (nav === 'minimal'
            ? 78 + fontDelta
            : (nav === 'vinyl'
              ? 364 + Math.round(fontDelta * 0.6)
              : (nav === 'editorial'
                ? 114 + Math.round(fontDelta * 0.6)
                : (nav === 'waveform' ? 112 + fontDelta : 104 + fontDelta))));
        const bandExtra = (stAudio.headerBand && stAudio.headerBand !== 'none') ? 22 : 0;
        const estH = baseH + bandExtra + capH;
        const domH = measuredHeights[mediaNode.id] || 0;
        return Math.max(estH, domH);
      }
      if (mCfg.mediaType === 'pdf') {
        return hasMediaContent
          ? Math.max(220, Math.min(mode === 'full' ? 580 : 480, Math.round(slotW * 1.18))) + capH
          : (Math.max(140, Math.min(200, Math.round(slotW * 0.55))) + capH);
      }
      if (mCfg.mediaType === 'embed') {
        if (mCfg.displayMode === 'bookmark') {
          return (mCfg.coverSrc ? 210 : (mCfg.description ? 124 : 92)) + capH;
        }
        return hasMediaContent
          ? Math.max(160, Math.min(mode === 'full' ? 500 : 380, Math.round(slotW * 0.62))) + capH
          : (Math.max(140, Math.min(190, Math.round(slotW * 0.5))) + capH);
      }
      if (mCfg.mediaType === 'gallery') {
        const items = Array.isArray(mCfg.items) ? mCfg.items : [];
        const hasGallery = items.length > 0;
        const gLayout = VALID_GALLERY_LAYOUTS.includes(mCfg.galleryLayout) ? mCfg.galleryLayout : 'stack';
        const ratioMap = { '16:9': 9 / 16, '4:3': 3 / 4, '1:1': 1, '4:5': 5 / 4 };
        const explicitRatio = ratioMap[mCfg.aspect];
        if (!hasGallery) {
          if (gLayout === 'accordion') {
            const customAccH = Number(mediaNode?.style?.customHeight);
            if (Number.isFinite(customAccH) && customAccH > 0) return Math.round(customAccH);
            const isAccVertical = mCfg.accordionOrientation === 'vertical';
            return (isAccVertical ? 400 : Math.max(240, Math.min(340, Math.round(slotW * 0.54)))) + capH;
          }
          return Math.max(180, Math.min(240, Math.round(slotW * 0.48))) + capH;
        }
        if (explicitRatio) {
          return Math.max(180, Math.round(slotW * explicitRatio)) + (gLayout === 'carousel' ? 54 : 0) + capH;
        }
        if (gLayout === 'stack') {
          const stackH = mode === 'full' ? Math.min(440, Math.round(slotW * 0.66)) : Math.min(380, Math.round(slotW * 0.94));
          return Math.max(240, stackH) + capH;
        }
        if (gLayout === 'carousel') {
          const heroR = mode === 'full' ? 0.5 : 0.62;
          return Math.max(210, Math.min(520, Math.round(slotW * heroR) + 54)) + capH;
        }
        if (gLayout === 'accordion') {
          const customAccH = Number(mediaNode?.style?.customHeight);
          if (Number.isFinite(customAccH) && customAccH > 0) return Math.round(customAccH);
          const isAccVertical = mCfg.accordionOrientation === 'vertical';
          const accH = isAccVertical
            ? Math.min(540, Math.round(slotW * 1.25))
            : (mode === 'full' ? Math.min(460, Math.round(slotW * 0.54)) : Math.min(340, Math.round(slotW * 0.56)));
          return Math.max(isAccVertical ? 300 : 220, accH) + capH;
        }
        const cols = slotW >= 540 ? 3 : 2;
        const rows = Math.max(1, Math.min(4, Math.ceil(items.length / cols)));
        const tileH = mode === 'full' ? 176 : 134;
        return Math.max(186, Math.min(620, rows * tileH + 28)) + capH;
      }
      const ratioMap = { '16:9': 9 / 16, '4:3': 3 / 4, '1:1': 1, '4:5': 5 / 4 };
      const explicitRatio = ratioMap[mCfg.aspect];
      if (explicitRatio) {
        const minH = mode === 'full' ? 180 : (mode === 'row' ? 140 : 120);
        return Math.max(minH, Math.round(slotW * explicitRatio)) + capH;
      }
      const natRatio = (mCfg.mediaType === 'image' && Number(mCfg.naturalRatio) > 0) ? Number(mCfg.naturalRatio) : 0;
      if (natRatio > 0) {
        const minH = mode === 'full' ? 140 : 100;
        const maxH = mode === 'full' ? 760 : 640;
        return Math.max(minH, Math.min(maxH, Math.round(slotW * natRatio))) + capH;
      }
      if (mode === 'full') {
        const autoRatio = mCfg.mediaType === 'video' ? 9 / 16 : (hasMediaContent ? 0.52 : 0.34);
        return Math.max(220, Math.min(540, Math.round(slotW * autoRatio))) + capH;
      }
      if (mode === 'row') {
        return mCfg.mediaType === 'video'
          ? Math.max(150, Math.min(480, Math.round(slotW * 9 / 16))) + capH
          : Math.max(140, Math.min(440, Math.round(slotW * (hasMediaContent ? 0.64 : 0.52)))) + capH;
      }
      if (mode === 'stack') {
        const ratio = mCfg.mediaType === 'video' ? 9 / 16 : (hasMediaContent ? 0.58 : 0.42);
        return Math.max(150, Math.round(slotW * ratio)) + capH;
      }
      const autoRatio = mCfg.mediaType === 'video' ? 9 / 16 : (hasMediaContent ? 0.64 : 0.52);
      return Math.max(140, Math.min(480, Math.round(slotW * autoRatio))) + capH;
    }

    function measureFreeformItem(id, maxWidth = null) {
      const cacheKey = `${id}::${maxWidth === null ? 'auto' : Math.round(maxWidth)}`;
      if (measuredMap.has(cacheKey)) return measuredMap.get(cacheKey);
      const n = byId.get(id);
      if (!n || measuring.has(id)) {
        return { width: maxWidth !== null ? Math.round(maxWidth) : 220, height: 64, offsets: {}, splitLines: [], childMeasures: {} };
      }
      measuring.add(id);

      let res;
      if (!isCanvasContainer(n)) {
        const sz = nodeSize(n);
        if (isFramelessAudioObject(n)) {
          const effW = maxWidth !== null ? Math.min(Math.max(150, Math.round(maxWidth)), sz.width) : sz.width;
          res = { width: effW, height: framelessAudioHeightForWidth(effW), offsets: {}, splitLines: [], childMeasures: {} };
        } else {
          const effW = maxWidth !== null ? Math.max(80, Math.round(maxWidth)) : sz.width;
          let effH = sz.height;
          if (isCanvasMedia(n) && maxWidth !== null && !(n.style && n.style.customHeight)) {
            effH = mediaSlotHeight(n, effW, 'col');
          }
          res = { width: effW, height: effH, offsets: {}, splitLines: [], childMeasures: {} };
        }
      } else {
        const cfg = n.container || normalizeCanvasContainerConfig({});
        const st = effectiveStyle(n);
        const pad = Number.isFinite(Number(cfg.pad)) ? Number(cfg.pad) : 12;
        const gap = Number.isFinite(Number(cfg.gap)) ? Number(cfg.gap) : 12;
        const emptyW = maxWidth !== null
          ? Math.max(cfg.isSectionCol ? 80 : 100, Math.round(maxWidth))
          : Math.max(cfg.minWidth || 276, st.customWidth || 0);
        const emptyH = Math.max(cfg.minHeight || (cfg.isSectionCol ? 104 : 132), st.customHeight || 0);
        const userW = st.customWidth || 0;
        const userH = st.customHeight || 0;

        const kids = kidsMap.get(id) || [];
        const offsets = {};
        const splitLines = [];
        const childMeasures = {};

        if (!kids.length) {
          res = { width: emptyW, height: emptyH, offsets, splitLines, childMeasures };
        } else {
          const childSizes = new Map();
          for (const k of kids) childSizes.set(k.id, measureFreeformItem(k.id, null));

          if (cfg.layout === 'row' || cfg.layout === 'split') {
            const effGap = cfg.layout === 'split' ? Math.max(gap, 22) : gap;
            const slotWidths = new Map();
            const isSectionRow = Boolean(cfg.isSection || cfg.variant === 'section' || kids.some(k => isSectionColumn(k)));
            const effRowMaxW = maxWidth !== null
              ? maxWidth
              : (isSectionRow ? Math.max(cfg.minWidth || 680, userW || 0) : null);
            if (effRowMaxW !== null) {
              const availW = Math.max(kids.length * 48, Math.round(effRowMaxW - pad * 2 - effGap * (kids.length - 1)));
              const rawWs = kids.map(k => {
                if (isSectionRow || isSectionColumn(k)) {
                  const cw = k.style && Number(k.style.customWidth);
                  return (Number.isFinite(cw) && cw > 0) ? Math.max(60, cw) : 240;
                }
                return Math.max(48, childSizes.get(k.id).width);
              });
              const sumRaw = rawWs.reduce((a, b) => a + b, 0) || kids.length;
              const minSlot = Math.max(48, Math.min(110, Math.floor(availW / kids.length)));
              const alloc = rawWs.map(w => Math.max(minSlot, Math.round(availW * (w / sumRaw))));
              let diff = availW - alloc.reduce((a, b) => a + b, 0);
              let guard = 0;
              while (diff !== 0 && guard < 16) {
                guard++;
                let ti = alloc.length - 1;
                let bw = -1;
                for (let ai = 0; ai < alloc.length; ai++) {
                  if (diff < 0 && alloc[ai] <= minSlot) continue;
                  if (alloc[ai] > bw) { bw = alloc[ai]; ti = ai; }
                }
                const nv = Math.max(minSlot, alloc[ti] + diff);
                const app = nv - alloc[ti];
                alloc[ti] = nv;
                diff -= app;
                if (app === 0) break;
              }
              kids.forEach((k, idx) => slotWidths.set(k.id, alloc[idx]));
            } else {
              kids.forEach(k => slotWidths.set(k.id, childSizes.get(k.id).width));
            }
            let curX = pad;
            let maxKidH = 0;
            const rowDividers = [];
            kids.forEach((k, idx) => {
              const slotW = slotWidths.get(k.id);
              const cm = (isCanvasContainer(k) || effRowMaxW !== null)
                ? measureFreeformItem(k.id, slotW)
                : childSizes.get(k.id);
              childMeasures[k.id] = cm;
              let slotH = cm.height;
              if (isCanvasMedia(k) && !(k.style && k.style.customHeight)) {
                slotH = mediaSlotHeight(k, slotW, 'row');
              }
              if (idx > 0) {
                const divX = Math.round(curX - effGap / 2);
                if (cfg.layout === 'split' || cfg.dividers) splitLines.push(divX);
                rowDividers.push({ colIdx: idx - 1, x: divX });
              }
              offsets[k.id] = { ox: Math.round(curX), oy: CONTAINER_HEADER_H + pad, width: slotW, height: slotH };
              curX += slotW + effGap;
              if (slotH > maxKidH) maxKidH = slotH;
            });
            // Keep all section columns flush with the height of their tallest sibling column so placeholders and open-write areas align cleanly
            if (isSectionRow && maxKidH > 0) {
              kids.forEach(k => {
                if (isSectionColumn(k) && offsets[k.id]) {
                  offsets[k.id].height = Math.max(offsets[k.id].height, maxKidH);
                }
              });
            }
            rowDividers.forEach(d => {
              d.topY = CONTAINER_HEADER_H + pad;
              d.height = Math.max(24, maxKidH);
            });
            const totalW = effRowMaxW !== null
              ? Math.round(effRowMaxW)
              : Math.max(userW, Math.round(curX - effGap + pad));
            const totalH = Math.max(userH, Math.round(CONTAINER_HEADER_H + pad + maxKidH + pad));
            res = { width: totalW, height: totalH, offsets, splitLines, rowDividers, childMeasures };
          } else if (cfg.layout === 'grid') {
            const baseCols = Math.max(2, Math.min(6, Number(cfg.columns) || 2));
            const fullKids = kids.filter(k => k.gridSpan === 'full');
            const maxFullNonCtrW = (!isPageRoot(n) && fullKids.length)
              ? Math.max(0, ...fullKids.filter(k => !isCanvasContainer(k)).map(k => childSizes.get(k.id).width))
              : 0;

            // Pre-partition into alternating full-width and multi-column bands to know active columns per band
            const rawBands = [];
            let bi = 0;
            while (bi < kids.length) {
              if (kids[bi].gridSpan === 'full') {
                rawBands.push({ kind: 'full', kid: kids[bi], startIdx: bi, endIdx: bi + 1 });
                bi++;
              } else {
                const startIdx = bi;
                const run = [];
                while (bi < kids.length && kids[bi].gridSpan !== 'full') {
                  run.push(kids[bi]);
                  bi++;
                }
                let maxCol = baseCols - 1;
                run.forEach((rk, rIdx) => {
                  const colVal = Number.isInteger(rk.gridCol) ? Math.max(0, Math.min(5, rk.gridCol)) : (rIdx % baseCols);
                  if (colVal > maxCol) maxCol = colVal;
                });
                const bandCols = Math.max(2, Math.min(6, maxCol + 1));
                const minBandColBase = bandCols >= 4 ? 148 : (bandCols === 3 ? 176 : 210);
                const nonCtrWidths = run.filter(k => !isCanvasContainer(k)).map(k => childSizes.get(k.id).width);
                const bandNonFullW = nonCtrWidths.length
                  ? Math.max(minBandColBase, ...nonCtrWidths)
                  : minBandColBase;
                const reqBandInnerW = bandCols * (bandCols >= 3 ? minBandColBase : bandNonFullW) + (bandCols - 1) * gap;
                rawBands.push({ kind: 'cols', run, bandCols, startIdx, endIdx: bi, reqBandInnerW, bandNonFullW });
              }
            }

            let fullW;
            if (maxWidth !== null) {
              fullW = Math.max(80, Math.round(maxWidth - pad * 2));
            } else {
              const maxBandReqW = rawBands.reduce((acc, rb) => (
                rb.kind === 'cols' ? Math.max(acc, rb.reqBandInnerW) : acc
              ), 0);
              const targetW = Math.max(cfg.minWidth || 0, userW);
              const minInnerW = Math.max(
                targetW > 0 ? (targetW - pad * 2) : 0,
                maxBandReqW,
                maxFullNonCtrW
              );
              fullW = Math.max(minInnerW, baseCols * 210 + (baseCols - 1) * gap);
            }
            const defaultColW = Math.max(48, Math.floor((fullW - gap * (baseCols - 1)) / baseCols));

            const bands = [];
            let bandTopY = CONTAINER_HEADER_H + pad;
            let lastBandGap = gap;
            let colBandCounter = 0;
            for (let rbi = 0; rbi < rawBands.length; rbi++) {
              const rb = rawBands[rbi];
              const nextRb = rawBands[rbi + 1] || null;
              if (rb.kind === 'full') {
                const k = rb.kid;
                const kCustomW = Number(k.style && k.style.customWidth) || 0;
                const kMinW = isCanvasContainer(k) ? 220 : (isCanvasMedia(k) ? 140 : 120);
                const slotW = isFramelessAudioObject(k)
                  ? Math.min(fullW, clampFramelessAudioWidth(kCustomW || VINYL_SLEEVE_BASE_W))
                  : ((kCustomW > 0)
                    ? Math.max(kMinW, Math.min(fullW, Math.round(kCustomW)))
                    : fullW);
                const cm = isCanvasContainer(k)
                  ? measureFreeformItem(k.id, slotW)
                  : childSizes.get(k.id);
                childMeasures[k.id] = cm;
                let slotH = cm.height;
                if (isFramelessAudioObject(k)) {
                  slotH = framelessAudioHeightForWidth(slotW);
                } else if (isCanvasMedia(k) && !(k.style && k.style.customHeight)) {
                  slotH = mediaSlotHeight(k, slotW, 'full');
                }
                const oy = bandTopY;
                offsets[k.id] = { ox: pad, oy, width: slotW, height: slotH };
                const nextBandNode = nextRb ? (nextRb.kind === 'full' ? nextRb.kid : nextRb.run?.[0] || null) : null;
                const stepGap = pageBandStepGap(k, nextBandNode, gap, false);
                bands.push({ kind: 'full', id: k.id, oy, height: slotH, startIdx: rb.startIdx, endIdx: rb.endIdx, gapAfter: stepGap });
                bandTopY = oy + slotH + stepGap;
                lastBandGap = stepGap;
              } else {
                const colBandIdx = colBandCounter++;
                const bandCols = rb.bandCols;
                const { colWidths, colXs } = computeBentoBandWidths(
                  bandCols,
                  fullW,
                  gap,
                  pad,
                  cfg.colWeights?.[String(colBandIdx)]
                );
                const colBuckets = Array.from({ length: bandCols }, () => []);
                rb.run.forEach((rk, rIdx) => {
                  const col = Number.isInteger(rk.gridCol)
                    ? Math.max(0, Math.min(bandCols - 1, rk.gridCol))
                    : (rIdx % bandCols);
                  colBuckets[col].push(rk);
                });
                let bandMaxBottom = bandTopY;
                const bandColsMeta = [];
                for (let c = 0; c < bandCols; c++) {
                  let curY = bandTopY;
                  let colLastGap = gap;
                  const colX = colXs[c];
                  const curColW = colWidths[c];
                  const colItemsMeta = [];
                  for (let rki = 0; rki < colBuckets[c].length; rki++) {
                    const rk = colBuckets[c][rki];
                    const nextRk = colBuckets[c][rki + 1] || null;
                    const rkCustomW = Number(rk.style && rk.style.customWidth) || 0;
                    const rkMinW = isCanvasContainer(rk) ? 200 : (isCanvasMedia(rk) ? 140 : 120);
                    const slotW = isFramelessAudioObject(rk)
                      ? Math.min(curColW, clampFramelessAudioWidth(rkCustomW || VINYL_SLEEVE_BASE_W))
                      : ((rkCustomW > 0 && rkCustomW < curColW)
                        ? Math.max(rkMinW, Math.min(curColW, Math.round(rkCustomW)))
                        : curColW);
                    const cm = isCanvasContainer(rk)
                      ? measureFreeformItem(rk.id, slotW)
                      : childSizes.get(rk.id);
                    childMeasures[rk.id] = cm;
                    let slotH = cm.height;
                    if (isFramelessAudioObject(rk)) {
                      slotH = framelessAudioHeightForWidth(slotW);
                    } else if (isCanvasMedia(rk) && !(rk.style && rk.style.customHeight)) {
                      slotH = mediaSlotHeight(rk, slotW, 'col');
                    }
                    const reqY = Number.isFinite(Number(rk.gridY)) ? Math.round(Number(rk.gridY)) : null;
                    const oy = (reqY !== null && reqY > curY) ? reqY : curY;
                    offsets[rk.id] = { ox: colX, oy, width: slotW, height: slotH };
                    colItemsMeta.push({ id: rk.id, oy, height: slotH });
                    const rkGap = pageBandStepGap(rk, nextRk, gap, true);
                    curY = oy + slotH + rkGap;
                    colLastGap = rkGap;
                  }
                  const colBottom = colBuckets[c].length ? (curY - colLastGap) : bandTopY;
                  if (colBottom > bandMaxBottom) bandMaxBottom = colBottom;
                  bandColsMeta.push(colItemsMeta);
                }
                bands.push({
                  kind: 'cols',
                  colBandIdx,
                  colCount: bandCols,
                  colWidths,
                  colXs,
                  topY: bandTopY,
                  bottomY: bandMaxBottom,
                  startIdx: rb.startIdx,
                  endIdx: rb.endIdx,
                  cols: bandColsMeta,
                  gapAfter: gap
                });
                bandTopY = bandMaxBottom + gap;
                lastBandGap = gap;
              }
            }

            const totalBottom = kids.length ? (bandTopY - lastBandGap) : (CONTAINER_HEADER_H + pad);
            const targetW = Math.max(cfg.minWidth || 0, userW);
            const totalW = maxWidth !== null
              ? Math.round(maxWidth)
              : Math.max(targetW, Math.round(pad * 2 + fullW));
            const pageBottomRoom = (isPageRoot(n) && kids.length > 0) ? 72 : 0;
            const totalH = Math.max(isPageRoot(n) ? (cfg.minHeight || 0) : 0, userH, Math.round(totalBottom + pad + pageBottomRoom));
            res = { width: totalW, height: totalH, offsets, splitLines, gridMeta: { cols: baseCols, colW: defaultColW, fullW, pad, gap, bands }, childMeasures };
          } else if (cfg.layout === 'free') {
            let maxR = 0;
            let maxB = 0;
            const innerMaxW = maxWidth !== null ? Math.max(80, Math.round(maxWidth - pad * 2)) : null;
            kids.forEach((k, idx) => {
              const rawKs = childSizes.get(k.id);
              const baseRx = Number.isFinite(Number(k.relX))
                ? Math.max(pad, Math.round(Number(k.relX)))
                : (pad + (idx % 2) * (rawKs.width + gap));
              const ry = Number.isFinite(Number(k.relY))
                ? Math.max(CONTAINER_HEADER_H + pad, Math.round(Number(k.relY)))
                : (CONTAINER_HEADER_H + pad + Math.floor(idx / 2) * 116);
              if (maxWidth === null) {
                k.relX = baseRx;
                k.relY = ry;
              }
              let slotW = rawKs.width;
              let rx = baseRx;
              if (innerMaxW !== null) {
                slotW = Math.min(rawKs.width, innerMaxW);
                rx = Math.max(pad, Math.min(Math.round(maxWidth - pad - slotW), baseRx));
              }
              const cm = (isCanvasContainer(k) && innerMaxW !== null)
                ? measureFreeformItem(k.id, slotW)
                : rawKs;
              childMeasures[k.id] = cm;
              let slotH = cm.height;
              if (isCanvasMedia(k) && innerMaxW !== null && !(k.style && k.style.customHeight)) {
                slotH = mediaSlotHeight(k, slotW, 'col');
              }
              offsets[k.id] = { ox: rx, oy: ry, width: slotW, height: slotH };
              if (rx + slotW > maxR) maxR = rx + slotW;
              if (ry + slotH > maxB) maxB = ry + slotH;
            });
            const totalW = maxWidth !== null
              ? Math.round(maxWidth)
              : Math.max(emptyW, Math.round(maxR + pad));
            const totalH = Math.max(emptyH, Math.round(maxB + pad));
            res = { width: totalW, height: totalH, offsets, splitLines, childMeasures };
          } else {
            // Default: vertical stack column
            const nonCtrMaxW = kids.filter(k => !isCanvasContainer(k)).reduce((acc, k) => Math.max(acc, childSizes.get(k.id).width), 210);
            const innerW = maxWidth !== null
              ? Math.max(80, Math.round(maxWidth - pad * 2))
              : (userW > 0 ? Math.max(userW - pad * 2, nonCtrMaxW) : Math.max(210, ...kids.map(k => childSizes.get(k.id).width)));
            let curY = CONTAINER_HEADER_H + pad;
            let lastStackGap = gap;
            for (let ki = 0; ki < kids.length; ki++) {
              const k = kids[ki];
              const nextK = kids[ki + 1] || null;
              const kCustomW = Number(k.style && k.style.customWidth) || 0;
              const slotW = isFramelessAudioObject(k)
                ? Math.min(innerW, clampFramelessAudioWidth(kCustomW || VINYL_SLEEVE_BASE_W))
                : innerW;
              const cm = isCanvasContainer(k)
                ? measureFreeformItem(k.id, slotW)
                : childSizes.get(k.id);
              childMeasures[k.id] = cm;
              let slotH = cm.height;
              if (isFramelessAudioObject(k)) {
                slotH = framelessAudioHeightForWidth(slotW);
              } else if (isCanvasMedia(k) && !(k.style && k.style.customHeight)) {
                slotH = mediaSlotHeight(k, slotW, 'stack');
              }
              offsets[k.id] = { ox: pad, oy: Math.round(curY), width: slotW, height: slotH };
              const stepGap = pageBandStepGap(k, nextK, gap, true);
              curY += slotH + stepGap;
              lastStackGap = stepGap;
            }
            const totalW = maxWidth !== null
              ? Math.round(maxWidth)
              : Math.max(userW, Math.round(innerW + pad * 2));
            const totalH = Math.max(userH, Math.round(curY - lastStackGap + pad));
            res = { width: totalW, height: totalH, offsets, splitLines, childMeasures };
          }
        }
      }

      measuring.delete(id);
      measuredMap.set(cacheKey, res);
      return res;
    }

    const placed = new Set();
    function placeFreeformItem(n, wx, wy, depth, measureRes = null, widthOverride = null, heightOverride = null) {
      if (!n || placed.has(n.id)) return;
      placed.add(n.id);
      const m = measureRes || measureFreeformItem(n.id, null);
      const x = Math.round(wx);
      const y = Math.round(wy);
      const width = widthOverride !== null ? Math.round(widthOverride) : m.width;
      const height = heightOverride !== null ? Math.round(heightOverride) : m.height;
      n.x = x;
      n.y = y;
      positions[n.id] = {
        x,
        y,
        width,
        height,
        side: 0,
        depth,
        branch: -1,
        ...(m.splitLines && m.splitLines.length ? { splitLines: m.splitLines } : {}),
        ...(m.rowDividers && m.rowDividers.length ? { rowDividers: m.rowDividers } : {}),
        ...(m.gridMeta ? { gridMeta: m.gridMeta } : {})
      };
      if (isCanvasContainer(n) && !n.collapsed) {
        const kids = kidsMap.get(n.id) || [];
        for (const k of kids) {
          const off = m.offsets[k.id];
          if (!off) continue;
          const cm = m.childMeasures ? m.childMeasures[k.id] : null;
          placeFreeformItem(k, x + off.ox, y + off.oy, depth + 1, cm || null, off.width, off.height);
        }
      }
    }

    const topLevel = nodes.filter(n => n.parent === null || !byId.has(n.parent));
    topLevel.forEach((n, idx) => {
      const nx = Number.isFinite(Number(n.x)) ? Math.round(Number(n.x)) : (idx % 3) * 260 - 260;
      const ny = Number.isFinite(Number(n.y)) ? Math.round(Number(n.y)) : Math.floor(idx / 3) * 140 - 100;
      placeFreeformItem(n, nx, ny, 0, null, null, null);
    });
    return positions;
  }
  const r = rootNode(nodes);
  if (!r) return positions;
  const mode = settings.layout || 'mindmap';
  const vGap = 18;
  const hGap = 54;

  function visibleChildren(id) {
    const n = node(id);
    if (!n || n.collapsed) return [];
    return children(id);
  }

  if (mode === 'org') {
    const orgHGap = 26;
    const orgVGap = 54;
    const subW = new Map();
    function measureOrg(id) {
      const n = node(id);
      const sz = nodeSize(n);
      const kids = visibleChildren(id);
      if (!kids.length) {
        subW.set(id, sz.width);
        return sz.width;
      }
      const total = kids.reduce((acc, k, idx) => acc + measureOrg(k.id) + (idx ? orgHGap : 0), 0);
      const w = Math.max(sz.width, total);
      subW.set(id, w);
      return w;
    }
    function placeOrg(id, centerX, topY, depth) {
      const n = node(id);
      const sz = nodeSize(n);
      positions[id] = {
        x: Math.round(centerX - sz.width / 2),
        y: Math.round(topY),
        width: sz.width,
        height: sz.height,
        side: 0,
        depth,
        branch: branchIndexOf(id)
      };
      const kids = visibleChildren(id);
      if (!kids.length) return;
      const total = kids.reduce((acc, k, idx) => acc + subW.get(k.id) + (idx ? orgHGap : 0), 0);
      let cursor = centerX - total / 2;
      const nextY = topY + sz.height + orgVGap;
      for (const k of kids) {
        const kw = subW.get(k.id);
        placeOrg(k.id, cursor + kw / 2, nextY, depth + 1);
        cursor += kw + orgHGap;
      }
    }
    measureOrg(r.id);
    placeOrg(r.id, 0, 0, 0);
    return positions;
  }

  if (mode === 'outline') {
    const indent = 42;
    const rowGap = 14;
    let cursorY = 0;
    function placeOutline(id, depth) {
      const n = node(id);
      const sz = nodeSize(n);
      positions[id] = {
        x: Math.round(depth * indent),
        y: Math.round(cursorY),
        width: sz.width,
        height: sz.height,
        side: 1,
        depth,
        branch: branchIndexOf(id)
      };
      cursorY += sz.height + rowGap;
      for (const k of visibleChildren(id)) {
        placeOutline(k.id, depth + 1);
      }
    }
    placeOutline(r.id, 0);
    return positions;
  }

  const subH = new Map();
  function measureTree(id) {
    const n = node(id);
    const sz = nodeSize(n);
    const kids = visibleChildren(id);
    if (!kids.length) {
      subH.set(id, sz.height);
      return sz.height;
    }
    const kidsTotal = kids.reduce((acc, k, idx) => acc + measureTree(k.id) + (idx ? vGap : 0), 0);
    const h = Math.max(sz.height, kidsTotal);
    subH.set(id, h);
    return h;
  }

  function placeBranch(id, anchorX, centerY, side, depth) {
    const n = node(id);
    const sz = nodeSize(n);
    const x = side >= 0 ? anchorX : anchorX - sz.width;
    const y = centerY - sz.height / 2;
    positions[id] = {
      x: Math.round(x),
      y: Math.round(y),
      width: sz.width,
      height: sz.height,
      side,
      depth,
      branch: branchIndexOf(id)
    };
    const kids = visibleChildren(id);
    if (!kids.length) return;
    const totalH = kids.reduce((acc, k, idx) => acc + subH.get(k.id) + (idx ? vGap : 0), 0);
    let cursorY = centerY - totalH / 2;
    const nextAnchorX = side >= 0 ? x + sz.width + hGap : x - hGap;
    for (const k of kids) {
      const kh = subH.get(k.id);
      placeBranch(k.id, nextAnchorX, cursorY + kh / 2, side, depth + 1);
      cursorY += kh + vGap;
    }
  }

  const rootSz = nodeSize(r);
  const topKids = visibleChildren(r.id);
  topKids.forEach(k => measureTree(k.id));

  if (mode === 'right') {
    positions[r.id] = {
      x: Math.round(-rootSz.width / 2),
      y: Math.round(-rootSz.height / 2),
      width: rootSz.width,
      height: rootSz.height,
      side: 1,
      depth: 0,
      branch: -1
    };
    const totalH = topKids.reduce((acc, k, idx) => acc + subH.get(k.id) + (idx ? vGap + 8 : 0), 0);
    let cursorY = -totalH / 2;
    const startX = positions[r.id].x + rootSz.width + hGap + 12;
    for (const k of topKids) {
      const kh = subH.get(k.id);
      placeBranch(k.id, startX, cursorY + kh / 2, 1, 1);
      cursorY += kh + vGap + 8;
    }
    return positions;
  }

  positions[r.id] = {
    x: Math.round(-rootSz.width / 2),
    y: Math.round(-rootSz.height / 2),
    width: rootSz.width,
    height: rootSz.height,
    side: 0,
    depth: 0,
    branch: -1
  };
  const leftKids = [];
  const rightKids = [];
  topKids.forEach((k, idx) => {
    if (idx < Math.ceil(topKids.length / 2)) rightKids.push(k);
    else leftKids.push(k);
  });

  function placeSide(list, side) {
    if (!list.length) return;
    const gap = vGap + 10;
    const totalH = list.reduce((acc, k, idx) => acc + subH.get(k.id) + (idx ? gap : 0), 0);
    let cursorY = -totalH / 2;
    const anchorX = side > 0
      ? positions[r.id].x + rootSz.width + hGap + 14
      : positions[r.id].x - hGap - 14;
    for (const k of list) {
      const kh = subH.get(k.id);
      placeBranch(k.id, anchorX, cursorY + kh / 2, side, 1);
      cursorY += kh + gap;
    }
  }
  placeSide(rightKids, 1);
  placeSide(leftKids, -1);
  return positions;
}

function exportCardContent(n) {
  if (!n.blocks?.some(b=>b.paragraph && !ancestorTextBoxOf(n,b.id))) return n.content ? structuredClone(n.content) : null;
  const out=[],seen=new Set();
  function visit(key) {
    if (seen.has(key)) return;
    seen.add(key);
    if (key==='note') out.push(...contentToNoteLines(n.content));
    const b=n.blocks.find(b=>b.id===key);
    if (b?.paragraph) out.push({type:b.lineType,text:b.text,done:b.done});
    if (b?.kind==='container' && !b.textBox) b.children.forEach(visit);
    n.rows?.find(r=>r.id===key)?.cols.forEach(c=>c.keys.forEach(visit));
  }
  const owned=new Set([...(n.rows||[]).flatMap(r=>r.cols.flatMap(c=>c.keys)),...n.blocks.flatMap(b=>b.children||[])]);
  effectiveBlockOrder(n).filter(k=>!owned.has(k)).forEach(visit);
  return noteLinesToContent(out);
}

function plan(list = nodes) {
  return list.map(n => {
    const ancs = ancestors(n.id, list);
    const mode = n.mapping.mode;
    const database = n.mapping.database;
    const loc = n.mapping.location;

    let parentPage = null;
    let parentItem = null;
    let container = null;
    let relationship = null;

    if (mode === 'page') {
      if (loc === 'root') {
        parentPage = 'workspace-root';
      } else {
        const anc = ancs.find(a => a.mapping.mode === 'page' || a.mapping.mode === 'item');
        parentPage = anc ? anc.id : 'workspace-root';
      }
    } else if (mode === 'item') {
      const sameDbAnc = ancs.find(a => a.mapping.mode === 'item' && a.mapping.database === database);
      parentItem = sameDbAnc ? sameDbAnc.id : null;
    } else if (mode === 'related') {
      const target = ancs.find(a => a.mapping.mode !== 'section') || null;
      if (target && (target.mapping.mode === 'item' || target.mapping.mode === 'related')) {
        relationship = {
          kind: 'database relation',
          target: target.id,
          targetTitle: target.title,
          targetDatabase: target.mapping.database
        };
      } else if (target && target.mapping.mode === 'page') {
        relationship = {
          kind: 'page link',
          target: target.id,
          targetTitle: target.title
        };
      } else {
        relationship = {
          kind: 'page link',
          target: 'workspace-page',
          targetTitle: 'Workspace landing page'
        };
      }
    } else if (mode === 'section') {
      const cont = ancs.find(a => a.mapping.mode === 'page' || a.mapping.mode === 'item');
      container = cont ? cont.id : 'workspace-page';
    }

    return {
      id: n.id,
      title: n.title,
      subtitle: n.subtitle || '',
      content: exportCardContent(n),
      conceptualParent: n.parent,
      representation: mode,
      database,
      location: loc,
      parentPage,
      parentItem,
      container,
      relationship
    };
  });
}


function pushHistory(snapshot) {
  history.push(snapshot || {
    nodes: structuredClone(nodes),
    settings: structuredClone(settings),
    stashItems: structuredClone(stashItems),
    stashFolders: structuredClone(stashFolders),
    projectLibraryItems: structuredClone(projectLibraryItems),
    projectLibraryFolders: structuredClone(projectLibraryFolders)
  });
  if (history.length > 80) history.shift();
  future = [];
}

function undo() {
  if (!history.length) return false;
  const fromPositions = structuredClone(renderedPositions);
  const prevIds = new Set(nodes.map(n => n.id));
  future.push({
    nodes: structuredClone(nodes),
    settings: structuredClone(settings),
    stashItems: structuredClone(stashItems),
    stashFolders: structuredClone(stashFolders),
    projectLibraryItems: structuredClone(projectLibraryItems),
    projectLibraryFolders: structuredClone(projectLibraryFolders)
  });
  const prev = history.pop();
  nodes = structuredClone(prev.nodes).map(normalizeNode);
  if (Array.isArray(prev.stashFolders)) stashFolders = ensureStashFolders(structuredClone(prev.stashFolders));
  if (Array.isArray(prev.stashItems)) stashItems = structuredClone(prev.stashItems).map(it => normalizeStashItem(it, 'shelf')).filter(Boolean);
  if (Array.isArray(prev.projectLibraryFolders)) projectLibraryFolders = ensureMediaLibraryFolders(structuredClone(prev.projectLibraryFolders));
  if (Array.isArray(prev.projectLibraryItems)) projectLibraryItems = structuredClone(prev.projectLibraryItems).map(it => normalizeStashItem(it, 'project_library')).filter(it => it && it.kind === 'media');
  settings = cleanSettings(prev.settings);
  setSelection(activeSelectedIds());
  measuredHeights = {};
  layout();
  persist();
  if (typeof syncDrawerStyleUI === 'function') syncDrawerStyleUI(settings.drawerStyle);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  const enteredIds = nodes.filter(n => !prevIds.has(n.id)).map(n => n.id);
  render({ branchTransition: { fromPositions, enteredIds, kind: enteredIds.length ? 'unfold' : 'reflow', duration: 290 } });
  toast('Undid last change');
  return true;
}

function redo() {
  if (!future.length) return false;
  const fromPositions = structuredClone(renderedPositions);
  const prevIds = new Set(nodes.map(n => n.id));
  history.push({
    nodes: structuredClone(nodes),
    settings: structuredClone(settings),
    stashItems: structuredClone(stashItems),
    stashFolders: structuredClone(stashFolders),
    projectLibraryItems: structuredClone(projectLibraryItems),
    projectLibraryFolders: structuredClone(projectLibraryFolders)
  });
  const next = future.pop();
  nodes = structuredClone(next.nodes).map(normalizeNode);
  if (Array.isArray(next.stashFolders)) stashFolders = ensureStashFolders(structuredClone(next.stashFolders));
  if (Array.isArray(next.stashItems)) stashItems = structuredClone(next.stashItems).map(it => normalizeStashItem(it, 'shelf')).filter(Boolean);
  if (Array.isArray(next.projectLibraryFolders)) projectLibraryFolders = ensureMediaLibraryFolders(structuredClone(next.projectLibraryFolders));
  if (Array.isArray(next.projectLibraryItems)) projectLibraryItems = structuredClone(next.projectLibraryItems).map(it => normalizeStashItem(it, 'project_library')).filter(it => it && it.kind === 'media');
  settings = cleanSettings(next.settings);
  setSelection(activeSelectedIds());
  measuredHeights = {};
  layout();
  persist();
  if (typeof syncDrawerStyleUI === 'function') syncDrawerStyleUI(settings.drawerStyle);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  const enteredIds = nodes.filter(n => !prevIds.has(n.id)).map(n => n.id);
  render({ branchTransition: { fromPositions, enteredIds, kind: enteredIds.length ? 'unfold' : 'reflow', duration: 290 } });
  toast('Redid change');
  return true;
}

function reparent(id, newParentId) {
  const moving = node(id);
  const target = node(newParentId);
  if (!moving || !target) return false;
  if (moving.parent === null || id === newParentId) return false;
  if (isDescendantIn(nodes, newParentId, id)) return false;
  if (moving.parent === newParentId) return false;
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  moving.parent = newParentId;
  target.collapsed = false;
  syncSequenceSiblingStyles();
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [], pulseId: newParentId, kind: 'reflow', duration: 300 } });
  toast(`Moved "${moving.title}" under "${target.title}"`);
  return true;
}

function applyNodeDrop(list, dragId, targetId, mode) {
  const drag = node(dragId, list);
  const target = node(targetId, list);
  if (!drag || !target) return null;
  if (drag.parent === null || dragId === targetId) return null;

  const isPromote = mode === 'promote-inside' || mode === 'promote-before' || mode === 'promote-after';
  const targetIsDesc = isDescendantIn(list, targetId, dragId);
  if (isPromote) {
    if (!targetIsDesc) return null;
  } else if (targetIsDesc) {
    return null;
  }

  const beforeJSON = JSON.stringify(list);
  let next = list.slice();
  const dragIdx = next.findIndex(n => n.id === dragId);
  const targetIdx = next.findIndex(n => n.id === targetId);
  if (dragIdx < 0 || targetIdx < 0) return null;

  if (isPromote) {
    // Promote drag's direct children up to drag's former parent in drag's slot,
    // preserving their relative order, then attach drag under/beside its former descendant.
    const oldParent = drag.parent;
    const directChildren = next.filter(n => n.parent === dragId);
    const directIds = new Set(directChildren.map(n => n.id));
    for (const ch of directChildren) ch.parent = oldParent;

    const rebuilt = [];
    for (const item of next) {
      if (item.id === dragId) {
        for (const ch of directChildren) rebuilt.push(ch);
      } else if (!directIds.has(item.id)) {
        rebuilt.push(item);
      }
    }

    drag.collapsed = false;
    if (mode === 'promote-inside') {
      drag.parent = target.id;
      target.collapsed = false;
      rebuilt.push(drag);
    } else {
      if (target.parent === null) return null;
      drag.parent = target.parent;
      const newTargetIdx = rebuilt.findIndex(n => n.id === targetId);
      if (newTargetIdx < 0) return null;
      const insertAt = mode === 'promote-before' ? newTargetIdx : newTargetIdx + 1;
      rebuilt.splice(insertAt, 0, drag);
    }
    next = rebuilt;
  } else if (mode === 'swap') {
    if (target.parent === null) return null;
    if (isDescendantIn(list, dragId, targetId)) return null;
    const tempParent = drag.parent;
    drag.parent = target.parent;
    target.parent = tempParent;
    next[dragIdx] = target;
    next[targetIdx] = drag;
  } else if (mode === 'before' || mode === 'after') {
    if (target.parent === null) return null;
    drag.parent = target.parent;
    next.splice(dragIdx, 1);
    const newTargetIdx = next.findIndex(n => n.id === targetId);
    const insertAt = mode === 'before' ? newTargetIdx : newTargetIdx + 1;
    next.splice(insertAt, 0, drag);
  } else if (mode === 'inside') {
    drag.parent = target.id;
    target.collapsed = false;
    next.splice(dragIdx, 1);
    next.push(drag);
  } else {
    return null;
  }

  if (!valid(next)) return null;
  if (JSON.stringify(next) === beforeJSON) return null;
  syncSequenceSiblingStyles(null, next);
  return next;
}

function reorderNode(dragId, targetId, mode) {
  const next = applyNodeDrop(structuredClone(nodes), dragId, targetId, mode);
  if (!next) return false;
  pushHistory();
  nodes = next;
  syncSequenceSiblingStyles();
  layout();
  persist();
  render();
  return true;
}

function cancelDragAnim() {
  if (dragAnimFrame && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(dragAnimFrame);
  }
  dragAnimFrame = 0;
}

function cancelCameraPanAnim() {
  if (cameraPanAnimFrame && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(cameraPanAnimFrame);
  }
  cameraPanAnimFrame = 0;
}

function cancelBranchAnim(snapToFinal = false) {
  if (branchAnimFrame && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(branchAnimFrame);
  }
  branchAnimFrame = 0;
  const st = branchAnimState;
  branchAnimState = null;
  if (!st) return;
  for (const [id, el] of Object.entries(st.elMap || {})) {
    if (!el || !el.isConnected) continue;
    el.classList.remove('is-branch-raf', 'is-branch-entering');
    el.style.opacity = '';
    el.style.transformOrigin = '';
    if (snapToFinal && st.targetSnapshot && st.targetSnapshot[id]) {
      const to = st.targetSnapshot[id];
      el.style.transform = `translate3d(${to.x}px, ${to.y}px, 0)`;
    }
  }
  if (snapToFinal && st.targetSnapshot) {
    renderedPositions = structuredClone(st.targetSnapshot);
    const edgesEl = $('#edges');
    if (edgesEl) edgesEl.innerHTML = edgesMarkup(st.targetSnapshot);
    positionFloatBar();
  }
}

function updateDragGhostBadge(dragInfo) {
  if (typeof document === 'undefined' || !document.querySelector) return;
  const badge = document.querySelector('.drag-ghost-badge');
  const countEl = document.querySelector('.drag-ghost-count');
  const t = dragInfo && dragInfo.previewTarget;
  const isPromote = Boolean(t && t.mode && t.mode.startsWith('promote-'));
  if (countEl && countEl.classList) {
    countEl.classList.toggle('is-detaching', isPromote);
  }
  if (!badge || !badge.classList) return;
  if (!t) {
    badge.classList.remove('visible');
    return;
  }
  const targetNode = node(t.id, dragInfo.originalNodes);
  const title = targetNode ? targetNode.title : '';
  const shortTitle = title.length > 20 ? title.slice(0, 19) + '…' : title;
  const baseMode = t.mode.replace(/^promote-/, '');
  let icon = '';
  let label = '';
  if (baseMode === 'swap') {
    icon = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 5.5h10m0 0L10.5 3M13 5.5 10.5 8M13 10.5H3m0 0L5.5 8M3 10.5 5.5 13" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    label = `Swap · ${shortTitle}`;
  } else if (baseMode === 'inside') {
    icon = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 3.5v5a2 2 0 0 0 2 2h6m0 0L9.5 8M12 10.5 9.5 13" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    label = `Add to ${shortTitle}`;
  } else if (baseMode === 'before') {
    icon = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 12.5v-9m0 0L4.8 6.7M8 3.5l3.2 3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    label = `Before ${shortTitle}`;
  } else if (baseMode === 'after') {
    icon = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 3.5v9m0 0 3.2-3.2M8 12.5 4.8 9.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    label = `After ${shortTitle}`;
  }
  badge.innerHTML = `${icon}<span>${escapeHTML(label)}</span>`;
  badge.classList.add('visible');
}

function applyPreviewTransforms(dragInfo) {
  cancelBranchAnim(false);
  if (typeof positionFloatBar === 'function') positionFloatBar();
  const edgesEl = $('#edges');
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const subtreeIds = dragInfo ? new Set(descendants(dragInfo.id).map(d => d.id)) : new Set();
  const isOrg = settings.layout === 'org';

  const elMap = {};
  for (const id of Object.keys(positions)) {
    const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id;
    const el = document.querySelector(`[data-id="${safeId}"]`);
    if (el) {
      elMap[id] = el;
      if (el.classList) {
        const isDragged = Boolean(dragInfo && dragInfo.id === id);
        const isTarget = Boolean(dragInfo && dragInfo.previewTarget && dragInfo.previewTarget.id === id);
        const rawMode = isTarget ? dragInfo.previewTarget.mode : '';
        const mode = rawMode.replace(/^promote-/, '');
        el.classList.toggle('is-drag-placeholder', isDragged);
        el.classList.toggle('is-drag-subtree', Boolean(!isDragged && subtreeIds.has(id)));
        el.classList.toggle('drop-inside', mode === 'inside');
        el.classList.toggle('drop-swap', mode === 'swap');
        el.classList.toggle('drop-before', !isOrg && mode === 'before');
        el.classList.toggle('drop-after', !isOrg && mode === 'after');
        el.classList.toggle('drop-before-x', isOrg && mode === 'before');
        el.classList.toggle('drop-after-x', isOrg && mode === 'after');
      }
    }
  }
  updateDragGhostBadge(dragInfo);
  if (dragInfo && typeof syncGhostToTargetSize === 'function' && positions[dragInfo.id]) {
    const dragNode = node(dragInfo.id);
    if (dragNode) syncGhostToTargetSize(dragInfo, dragNode, positions[dragInfo.id]);
  }

  if (reducedMotion || typeof requestAnimationFrame !== 'function') {
    cancelDragAnim();
    if (edgesEl) edgesEl.innerHTML = edgesMarkup(positions, dragInfo);
    for (const [id, pos] of Object.entries(positions)) {
      const el = elMap[id];
      if (el && el.style) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
        el.style.width = `${pos.width}px`;
        el.style.minHeight = `${pos.height}px`;
        if (typeof syncPreviewCardShape === 'function') syncPreviewCardShape(el, node(id), pos);
      }
    }
    renderedPositions = structuredClone(positions);
    return;
  }

  cancelDragAnim();
  const fromPos = {};
  for (const [id, targetPos] of Object.entries(positions)) {
    fromPos[id] = renderedPositions[id] ? { ...renderedPositions[id] } : { ...targetPos };
    const el = elMap[id];
    if (el && el.classList) el.classList.add('is-dragging-raf');
  }

  const targetSnapshot = structuredClone(positions);
  const startTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const duration = 230;

  function step(now) {
    const elapsed = (now || Date.now()) - startTime;
    const rawT = Math.min(1, Math.max(0, elapsed / duration));
    const ease = 1 - Math.pow(1 - rawT, 3.5);
    const framePos = {};

    for (const [id, to] of Object.entries(targetSnapshot)) {
      const fr = fromPos[id] || to;
      const ix = fr.x + (to.x - fr.x) * ease;
      const iy = fr.y + (to.y - fr.y) * ease;
      const iw = fr.width + (to.width - fr.width) * ease;
      const ih = fr.height + (to.height - fr.height) * ease;
      framePos[id] = { ...to, x: ix, y: iy, width: iw, height: ih };
      const el = elMap[id];
      if (el && el.style) {
        el.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0)`;
        if (Math.abs(fr.width - to.width) > 0.5) {
          el.style.width = `${iw.toFixed(1)}px`;
        }
        if (Math.abs(fr.height - to.height) > 0.5) {
          el.style.minHeight = `${ih.toFixed(1)}px`;
        }
      }
    }

    renderedPositions = framePos;
    if (edgesEl) edgesEl.innerHTML = edgesMarkup(framePos, dragInfo);

    if (rawT < 1) {
      dragAnimFrame = requestAnimationFrame(step);
    } else {
      dragAnimFrame = 0;
      renderedPositions = structuredClone(targetSnapshot);
      for (const [id, el] of Object.entries(elMap)) {
        if (el && el.classList) {
          el.classList.remove('is-dragging-raf');
          const to = targetSnapshot[id];
          if (to && typeof syncPreviewCardShape === 'function') {
            syncPreviewCardShape(el, node(id), to);
          }
          if (to && typeof foldPosStyleFor === 'function') {
            const foldEl = el.querySelector('.fold-btn');
            if (foldEl) foldEl.setAttribute('style', foldPosStyleFor(to));
          }
        }
      }
    }
  }

  dragAnimFrame = requestAnimationFrame(step);
}

function previewNodeDrop(dragInfo, target) {
  if (!dragInfo) return;
  if (!target) {
    if (dragInfo.previewKey !== '') {
      if (dragInfo.initialMeasuredHeights) measuredHeights = { ...dragInfo.initialMeasuredHeights };
      nodes = structuredClone(dragInfo.originalNodes);
      dragInfo.previewKey = '';
      dragInfo.previewTarget = null;
      layout();
      applyPreviewTransforms(dragInfo);
    }
    return;
  }
  const key = `${target.id}:${target.mode}`;
  if (key === dragInfo.previewKey) return;
  const candidate = applyNodeDrop(structuredClone(dragInfo.originalNodes), dragInfo.id, target.id, target.mode);
  if (candidate) {
    if (dragInfo.initialMeasuredHeights) measuredHeights = { ...dragInfo.initialMeasuredHeights };
    nodes = candidate;
    dragInfo.previewKey = key;
    dragInfo.previewTarget = target;
    layout();
    if (typeof syncPreviewMeasuredHeights === 'function') syncPreviewMeasuredHeights(dragInfo);
    applyPreviewTransforms(dragInfo);
  } else {
    if (dragInfo.initialMeasuredHeights) measuredHeights = { ...dragInfo.initialMeasuredHeights };
    nodes = structuredClone(dragInfo.originalNodes);
    dragInfo.previewKey = '';
    dragInfo.previewTarget = null;
    layout();
    applyPreviewTransforms(dragInfo);
  }
}

function finishNodeDrag(dragInfo, cancel = false) {
  const fromPositions = structuredClone(renderedPositions);
  const prevVisibleIds = new Set(Object.keys(dragInfo?.initialPositions || {}));
  cancelDragAnim();
  if (typeof removeFreeformMeasureProbe === 'function') removeFreeformMeasureProbe();
  if (!dragInfo) return false;
  if (cancel || !dragInfo.previewTarget) {
    if (dragInfo.initialMeasuredHeights) measuredHeights = { ...dragInfo.initialMeasuredHeights };
    nodes = structuredClone(dragInfo.originalNodes);
    dragInfo.previewKey = '';
    dragInfo.previewTarget = null;
    layout();
    render({ branchTransition: { fromPositions, enteredIds: [], skipIds: [dragInfo.id], kind: 'reflow', duration: 180 } });
    return false;
  }
  const changed = JSON.stringify(nodes) !== dragInfo.originalJSON;
  if (changed) {
    syncSequenceSiblingStyles();
    pushHistory({ nodes: structuredClone(dragInfo.originalNodes), settings: structuredClone(settings) });
    persist();
    layout();
    const enteredIds = Object.keys(positions).filter(id => id !== dragInfo.id && !prevVisibleIds.has(id));
    render({ branchTransition: { fromPositions, enteredIds, skipIds: [dragInfo.id], kind: enteredIds.length ? 'unfold' : 'reflow', originId: dragInfo.previewTarget?.id || null, duration: 185 } });
    return true;
  }
  nodes = structuredClone(dragInfo.originalNodes);
  layout();
  render({ branchTransition: { fromPositions, enteredIds: [], skipIds: [dragInfo.id], kind: 'reflow', duration: 180 } });
  return false;
}

function persist() {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return;
  if (typeof isStashFocusActive === 'function' && isStashFocusActive()) {
    if (typeof window.syncStashFocusSessionToStore === 'function') {
      window.syncStashFocusSessionToStore();
    }
    return;
  }
  try {
    const m = activeMap();
    if (m) {
      m.mode = normalizeWorkspaceMode(workspaceMode);
      m.nodes = structuredClone(nodes);
      m.stashFolders = ensureStashFolders(stashFolders);
      m.stashItems = structuredClone(stashItems);
      m.projectLibraryFolders = ensureMediaLibraryFolders(projectLibraryFolders);
      m.projectLibraryItems = structuredClone(projectLibraryItems);
      m.settings = cleanSettings(settings);
      m.updatedAt = Date.now();
    }
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.setItem === 'function') {
      localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(library));
    }
    if (typeof idbWriteStateBackup === 'function') {
      idbWriteStateBackup('library', library);
    }
    if (typeof window !== 'undefined' && window.MindspaceCloud) {
      if (m && typeof window.MindspaceCloud.scheduleSyncWorkspace === 'function') {
        window.MindspaceCloud.scheduleSyncWorkspace(m);
      }
      if (typeof window.MindspaceCloud.scheduleSyncMeta === 'function') {
        window.MindspaceCloud.scheduleSyncMeta();
      }
    }
  } catch (_) {}
}

let toastTimer = null;
function toast(message, opts = null) {
  const el = $('#toast');
  if (!el || !el.classList) return;
  const hasAction = Boolean(opts && typeof opts === 'object' && opts.actionLabel && typeof opts.onAction === 'function');
  if (hasAction && typeof document !== 'undefined' && typeof document.createElement === 'function') {
    el.innerHTML = '';
    const msgSpan = document.createElement('span');
    msgSpan.className = 'toast-msg';
    msgSpan.textContent = message;
    const actBtn = document.createElement('button');
    actBtn.type = 'button';
    actBtn.className = 'toast-action-btn';
    actBtn.textContent = String(opts.actionLabel);
    actBtn.addEventListener('click', ev => {
      ev.stopPropagation();
      try { opts.onAction(); } catch (_) {}
      el.classList.remove('show', 'has-action');
      if (typeof clearTimeout === 'function' && toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
    });
    el.appendChild(msgSpan);
    el.appendChild(actBtn);
    el.classList.add('has-action');
  } else {
    el.classList.remove('has-action');
    el.textContent = message;
  }
  el.classList.add('show');
  if (typeof clearTimeout === 'function' && toastTimer) clearTimeout(toastTimer);
  if (typeof setTimeout === 'function') {
    const ms = Number(opts && opts.duration) || (hasAction ? 5200 : 2200);
    toastTimer = setTimeout(() => {
      el.classList.remove('show', 'has-action');
      toastTimer = null;
    }, ms);
  }
}


function ensureVisible(id, opts = {}) {
  const pos = positions[id];
  const vp = $('#viewport');
  if (!pos || !vp || !vp.getBoundingClientRect) return;
  const rect = vp.getBoundingClientRect();
  const sx = pos.x * pan.scale + pan.x;
  const sy = pos.y * pan.scale + pan.y;
  const sw = pos.width * pan.scale;
  const sh = pos.height * pan.scale;
  const pad = 76;
  let targetX = pan.x;
  let targetY = pan.y;
  if (sx < pad) targetX += pad - sx;
  else if (sx + sw > rect.width - pad) targetX -= (sx + sw) - (rect.width - pad);
  if (sy < pad) targetY += pad - sy;
  else if (sy + sh > rect.height - pad) targetY -= (sy + sh) - (rect.height - pad);
  if (Math.abs(targetX - pan.x) < 0.5 && Math.abs(targetY - pan.y) < 0.5) return;

  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  cancelCameraPanAnim();
  if (!opts.smooth || reducedMotion || typeof requestAnimationFrame !== 'function') {
    pan.x = targetX;
    pan.y = targetY;
    updateStageTransform();
    return;
  }
  const startX = pan.x;
  const startY = pan.y;
  const duration = opts.duration || 340;
  const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  function panStep(now) {
    const rawT = Math.min(1, Math.max(0, ((now || Date.now()) - t0) / duration));
    const ease = 1 - Math.pow(1 - rawT, 3.2);
    pan.x = startX + (targetX - startX) * ease;
    pan.y = startY + (targetY - startY) * ease;
    updateStageTransform();
    if (rawT < 1) {
      cameraPanAnimFrame = requestAnimationFrame(panStep);
    } else {
      cameraPanAnimFrame = 0;
      pan.x = targetX;
      pan.y = targetY;
      updateStageTransform();
    }
  }
  cameraPanAnimFrame = requestAnimationFrame(panStep);
}


function hexToRgba(hex, alpha) {
  const clean = cleanHex(hex, '#facc15').slice(1);
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function sanitizeInlineHTML(raw) {
  if (typeof raw !== 'string' || !raw) return '';
  const allowedTags = new Set(['a', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'mark', 'span', 'font']);
  return raw.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (match, tagName, attrs) => {
    const tag = String(tagName || '').toLowerCase();
    if (!allowedTags.has(tag)) return '';
    if (match.startsWith('</')) return tag === 'font' ? '</span>' : `</${tag}>`;
    if (tag === 'a') {
      const hlinkMatch = /data-hlink-id\s*=\s*"([a-zA-Z0-9_-]{3,64})"/i.exec(attrs || '') || /data-hlink-id\s*=\s*'([a-zA-Z0-9_-]{3,64})'/i.exec(attrs || '');
      if (hlinkMatch) {
        const hid = hlinkMatch[1];
        return `<a href="#hlink:${hid}" data-hlink-id="${hid}" class="inline-hlink">`;
      }
      const hrefMatch = /href\s*=\s*"([^"]*)"/i.exec(attrs || '') || /href\s*=\s*'([^']*)'/i.exec(attrs || '');
      const rawHref = hrefMatch
        ? hrefMatch[1].replace(/&amp;/gi, '&').replace(/&quot;|&#0*34;|&#x0*22;/gi, '"').trim()
        : '';
      if (!/^https?:\/\//i.test(rawHref)) return '<span>';
      const safeHref = rawHref.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const clsMatch = /class\s*=\s*"([^"]*)"/i.exec(attrs || '') || /class\s*=\s*'([^']*)'/i.exec(attrs || '');
      const rawCls = clsMatch ? clsMatch[1] : '';
      const clsTokens = rawCls.split(/\s+/).filter(c => c === 'inline-web-link' || c === 'is-badge');
      if (!clsTokens.includes('inline-web-link')) clsTokens.unshift('inline-web-link');
      return `<a href="${safeHref}" class="${clsTokens.join(' ')}" target="_blank" rel="noopener noreferrer">`;
    }
    if (tag === 'span' || tag === 'font') {
      const styleParts = [];
      const styleMatch = /style\s*=\s*"([^"]*)"/i.exec(attrs || '') || /style\s*=\s*'([^']*)'/i.exec(attrs || '');
      if (styleMatch) {
        const decodedStyle = styleMatch[1]
          .replace(/&quot;|&#0*34;|&#x0*22;/gi, '"')
          .replace(/&#0*39;|&#x0*27;|&apos;/gi, "'")
          .replace(/&amp;/gi, '&');
        decodedStyle.split(';').forEach(decl => {
          const idx = decl.indexOf(':');
          if (idx < 0) return;
          const prop = decl.slice(0, idx).trim().toLowerCase();
          const val = decl.slice(idx + 1).trim();
          if (!val || /url\s*\(|expression|javascript:/i.test(val)) return;
          if (prop === 'color' || prop === 'background-color' || prop === 'font-family' || prop === 'font-weight' || prop === 'font-style' || prop === 'text-transform' || prop === 'text-decoration' || prop === 'text-decoration-line' || prop === 'text-decoration-color' || prop === 'text-decoration-thickness' || prop === 'text-underline-offset' || (prop === 'font-size' && /^\d+(?:\.\d+)?(?:px|em|rem|%)$/i.test(val))) {
            styleParts.push(`${prop}:${val}`);
          }
        });
      }
      if (tag === 'font') {
        const colM = /color\s*=\s*["']([^"']*)["']/i.exec(attrs || '');
        if (colM && /^#[0-9a-f]{3,6}$|^rgb\(/i.test(colM[1].trim())) {
          styleParts.push(`color:${colM[1].trim()}`);
        }
        const faceM = /face\s*=\s*["']([^"']*)["']/i.exec(attrs || '');
        if (faceM) styleParts.push(`font-family:${faceM[1].trim()}`);
      }
      return styleParts.length ? `<span style="${styleParts.join(';').replace(/"/g, '&quot;')}">` : '<span>';
    }
    return `<${tag}>`;
  });
}

function effectiveBlockOrder(n) {
  const customIds = Array.isArray(n && n.blocks) ? n.blocks.map(b => b.id) : [];
  const rowIds = Array.isArray(n && n.rows) ? n.rows.map(r => r.id) : [];
  const allowed = new Set([...DEFAULT_BLOCK_ORDER, ...customIds, ...rowIds]);
  const base = Array.isArray(n && n.blockOrder) ? n.blockOrder.filter(k => allowed.has(k)) : [];
  const out = [...base];
  DEFAULT_BLOCK_ORDER.forEach(k => { if (!out.includes(k)) out.push(k); });
  customIds.forEach(k => { if (!out.includes(k)) out.push(k); });
  rowIds.forEach(k => { if (!out.includes(k)) out.push(k); });
  return out;
}


function stripInlineFontFamilyHTML(raw) {
  if (typeof raw !== 'string' || !raw || !/font-family|face\s*=/i.test(raw)) return raw || '';
  const cleaned = raw
    .replace(/<font\b([^>]*)>/gi, (m, attrs) => {
      const nextAttrs = String(attrs || '').replace(/\s+face\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
      return `<font${nextAttrs}>`;
    })
    .replace(/(<[^>]+?\s)style\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, (m, prefix, dq, sq) => {
      const rawStyle = (dq !== undefined ? dq : (sq || ''))
        .replace(/&quot;|&#0*34;|&#x0*22;/gi, '"')
        .replace(/&#0*39;|&#x0*27;|&apos;/gi, "'")
        .replace(/&amp;/gi, '&');
      const kept = [];
      for (const decl of rawStyle.split(';')) {
        const idx = decl.indexOf(':');
        if (idx < 0) continue;
        const prop = decl.slice(0, idx).trim().toLowerCase();
        const val = decl.slice(idx + 1).trim();
        if (!prop || !val || prop === 'font-family') continue;
        kept.push(`${prop}:${val}`);
      }
      return kept.length ? `${prefix}style="${kept.join(';').replace(/"/g, '&quot;')}"` : prefix.trimEnd();
    });
  // Unwrap bare <span>...</span> tags that now have no attributes
  let out = cleaned;
  let prev;
  do {
    prev = out;
    out = out.replace(/<span>([\s\S]*?)<\/span>/gi, '$1');
  } while (out !== prev);
  return out;
}

function stripInlineFontFamilyFromNode(n) {
  if (!n || typeof n !== 'object') return;
  const richTagRe = /<(b|strong|i|em|u|s|strike|mark|span|font)\b/i;
  if (typeof n.titleHtml === 'string' && n.titleHtml) {
    const cleaned = stripInlineFontFamilyHTML(n.titleHtml);
    if (cleaned && richTagRe.test(cleaned)) n.titleHtml = cleaned;
    else delete n.titleHtml;
  }
  if (typeof n.subtitleHtml === 'string' && n.subtitleHtml) {
    const cleaned = stripInlineFontFamilyHTML(n.subtitleHtml);
    if (cleaned && richTagRe.test(cleaned)) n.subtitleHtml = cleaned;
    else delete n.subtitleHtml;
  }
  if (Array.isArray(n.noteHtmlLines) && n.noteHtmlLines.length) {
    const nextLines = n.noteHtmlLines.map(lineHtml => {
      if (!lineHtml) return '';
      const cleaned = stripInlineFontFamilyHTML(lineHtml);
      return cleaned && richTagRe.test(cleaned) ? cleaned : '';
    });
    if (nextLines.some(Boolean)) n.noteHtmlLines = nextLines;
    else delete n.noteHtmlLines;
  }
  if (n.content && Array.isArray(n.content.items)) {
    n.content.items.forEach(it => {
      if (it && typeof it.html === 'string' && it.html) {
        const cleaned = stripInlineFontFamilyHTML(it.html);
        if (cleaned && richTagRe.test(cleaned)) it.html = cleaned;
        else delete it.html;
      }
    });
  }
  if (Array.isArray(n.blocks)) {
    n.blocks.forEach(b => {
      if (b && typeof b.html === 'string' && b.html) {
        const cleaned = stripInlineFontFamilyHTML(b.html);
        if (cleaned && richTagRe.test(cleaned)) b.html = cleaned;
        else b.html = '';
      }
    });
  }
}

function applyStyleChange(patch, opts = {}) {
  const normalizedPatch = { ...patch };
  if (panelTargetMode === 'connector' && !opts.forceScope) {
    const connKeys = ['curve', 'pattern', 'arrow', 'width', 'lineColor'];
    const touchesConn = connKeys.some(k => k in normalizedPatch);
    if (touchesConn) {
      const next = normalizeConnectorSpec({ ...activeConnectorDraft, ...normalizedPatch });
      Object.assign(activeConnectorDraft, next);
      syncToolbar();
      return;
    }
  }
  if ('fontWeight' in normalizedPatch) {
    const w = Number(normalizedPatch.fontWeight);
    if (VALID_FONT_WEIGHTS.includes(w)) {
      normalizedPatch.fontWeight = w;
      normalizedPatch.bold = w >= 600;
    }
  } else if ('bold' in normalizedPatch) {
    normalizedPatch.fontWeight = normalizedPatch.bold ? 600 : 400;
  }

  let targetScope = opts.forceScope || (panelTargetMode === 'map' ? 'map' : editScope);
  if (!opts.forceScope) {
    const allowed = allowedScopesForSelection();
    if (!allowed.includes(targetScope)) {
      targetScope = allowed[0];
      editScope = targetScope;
    }
  }
  const selList = activeSelectedIds();
  if (targetScope !== 'map' && !selList.length) {
    targetScope = 'map';
  }
  if (!opts.skipHistory) pushHistory();
  if (normalizedPatch && normalizedPatch.font) {
    ensureGoogleFontsLoaded(normalizedPatch.font, true, () => {
      if (typeof syncMeasuredDOMLayout === 'function') syncMeasuredDOMLayout();
    });
  }
  measuredHeights = {};
  const touchesFont = 'font' in normalizedPatch;
  const touchesOutlineVisual = ('borderColor' in normalizedPatch || 'borderWidth' in normalizedPatch) && !('borderStyle' in normalizedPatch);
  if (targetScope === 'map') {
    const nextPatch = { ...normalizedPatch };
    if (touchesOutlineVisual && settings.borderStyle === 'none') {
      nextPatch.borderStyle = 'solid';
    }
    settings = cleanSettings({ ...settings, ...nextPatch });
    nodes.forEach(n => {
      if (touchesFont) stripInlineFontFamilyFromNode(n);
      if (n.style) {
        for (const k of Object.keys(nextPatch)) delete n.style[k];
        if (touchesOutlineVisual && n.style.borderStyle === 'none') {
          delete n.style.borderStyle;
        }
      }
      if (('shape' in nextPatch || 'edgeCut' in nextPatch) && typeof enforceAttachmentFrameGuardrails === 'function') {
        enforceAttachmentFrameGuardrails(n, { silent: true });
      }
    });
  } else {
    const targetMap = new Map();
    selList.forEach(id => {
      const sel = node(id);
      if (!sel) return;
      targetMap.set(sel.id, sel);
      if (targetScope === 'branch') {
        descendants(sel.id).forEach(d => targetMap.set(d.id, d));
      }
    });
    const batchBadgeGroupId = ('badgeMode' in normalizedPatch && normalizedPatch.badgeMode && normalizedPatch.badgeMode !== 'none')
      ? newCounterGroupId()
      : '';
    targetMap.forEach(t => {
      if (isFramelessAudioObject(t)) return;
      if (touchesFont) stripInlineFontFamilyFromNode(t);
      const curSt = effectiveStyle(t);
      const nodePatch = { ...normalizedPatch };
      if (touchesOutlineVisual && curSt.borderStyle === 'none') {
        nodePatch.borderStyle = 'solid';
      }
      if ('fill' in nodePatch && !('textColor' in nodePatch) && nodePatch.fill !== 'transparent' && nodePatch.fill !== 'glass' && curSt.textColor && (isDarkHex(curSt.textColor) === isDarkHex(nodePatch.fill) || contrastRatioHex(curSt.textColor, nodePatch.fill) < 2.8)) {
        nodePatch.textColor = '';
      }
      t.style = { ...(t.style || {}), ...nodePatch };
      if (batchBadgeGroupId && !t.counterGroupId && isCountingCardNode(t)) {
        t.counterGroupId = batchBadgeGroupId;
      } else if ('badgeMode' in nodePatch && nodePatch.badgeMode === 'none' && !isCountingCardNode(t)) {
        delete t.counterGroupId;
      }
      if (('shape' in nodePatch || 'edgeCut' in nodePatch) && typeof enforceAttachmentFrameGuardrails === 'function') {
        enforceAttachmentFrameGuardrails(t);
      }
      const seqTpl = sequenceTemplateForNode(t);
      if (seqTpl) {
        const swatchKeys = new Set();
        seqTpl.siblingPalette.forEach(sw => Object.keys(sw).forEach(k => swatchKeys.add(k)));
        const touched = Object.keys(nodePatch).filter(k => swatchKeys.has(k));
        if (touched.length) {
          const prevManual = Array.isArray(t.style.manualSequenceKeys) ? t.style.manualSequenceKeys : [];
          t.style.manualSequenceKeys = Array.from(new Set([...prevManual, ...touched]));
        }
      }
    });
  }
  layout();
  persist();
  render();
}

function applyMappingChange(patch, wholeBranch = false) {
  const isMapMode = panelTargetMode === 'map';
  const selIds = activeSelectedIds();
  const baseNodes = isMapMode
    ? nodes.slice()
    : (selIds.length ? selIds.map(id => node(id)).filter(Boolean) : [rootNode()].filter(Boolean));
  if (!baseNodes.length) return;
  pushHistory();
  const applyBranch = !isMapMode && (wholeBranch || editScope === 'branch');
  const targetMap = new Map();
  baseNodes.forEach(t => {
    targetMap.set(t.id, t);
    if (applyBranch) descendants(t.id).forEach(d => targetMap.set(d.id, d));
  });
  const targets = Array.from(targetMap.values());
  targets.forEach(t => {
    t.mapping = { ...t.mapping, ...patch };
  });
  persist();
  render();
  if (isMapMode) toast(`Applied storage mapping to all ${targets.length} cards`);
  else if (applyBranch || targets.length > 1) toast(`Applied storage mapping to ${targets.length} cards`);
}

function addFreeformCard(x, y, opts = {}) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return null;
  if (typeof isStashFocusActive === 'function' && isStashFocusActive() && !opts.parentId) return null;
  if (opts.pushHistory !== false) pushHistory();
  const newId = uid();
  const inPage = isPageMode();
  const pageRoot = inPage ? ensurePageRoot(nodes) : null;
  const targetParent = opts.parentId !== undefined ? opts.parentId : (pageRoot ? pageRoot.id : null);
  let nx = Math.round(Number.isFinite(Number(x)) ? Number(x) : 0);
  let ny = Math.round(Number.isFinite(Number(y)) ? Number(y) : 0);
  if (!inPage && opts.cascadeIfOverlap) {
    let guard = 0;
    while (guard < 12 && nodes.some(n => Math.abs((Number(n.x) || 0) - nx) < 18 && Math.abs((Number(n.y) || 0) - ny) < 18)) {
      nx += 26;
      ny += 26;
      guard++;
    }
  }
  const resolvedGridSpan = (inPage && targetParent === PAGE_ROOT_ID && opts.gridSpan === undefined && !Number.isInteger(opts.gridCol))
    ? 'full'
    : opts.gridSpan;
  const resolvedGridCol = Number.isInteger(opts.gridCol) ? opts.gridCol : undefined;
  const created = opts.pageBlock
    ? makePageTextBlockNode({
        id: newId,
        parent: targetParent,
        gridSpan: resolvedGridSpan,
        gridCol: resolvedGridCol,
        role: opts.role === 'title' ? 'title' : 'line',
        title: typeof opts.title === 'string' ? opts.title : '',
        ...(opts.style ? { style: opts.style } : {}),
        ...(opts.lineType ? { lineType: opts.lineType } : {}),
        ...(opts.done !== undefined ? { done: opts.done } : {}),
        x: nx,
        y: ny
      })
    : normalizeNode({
        id: newId,
        parent: targetParent,
        gridSpan: resolvedGridSpan,
        gridCol: resolvedGridCol,
        x: nx,
        y: ny,
        title: typeof opts.title === 'string' ? opts.title : 'New card',
        subtitle: typeof opts.subtitle === 'string' ? opts.subtitle : '',
        ...(opts.linkUrl ? { linkUrl: opts.linkUrl } : {}),
        ...(opts.linkDomain ? { linkDomain: opts.linkDomain } : {}),
        ...(opts.linkFavicon ? { linkFavicon: opts.linkFavicon } : {}),
        ...(opts.style && typeof opts.style === 'object' ? { style: { ...opts.style } } : {}),
        mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
      });
  if (Number.isInteger(opts.insertIndex) && opts.insertIndex >= 0 && opts.insertIndex <= nodes.length) {
    nodes.splice(opts.insertIndex, 0, created);
  } else {
    nodes.push(created);
  }
  setSelection([newId], newId);
  if (opts.edit !== false) {
    editingNodeId = newId;
    editingSubtitle = false;
    pendingEditPoint = null;
  }
  layout();
  persist();
  render();
  if (opts.ensureVisible !== false) ensureVisible(newId, { smooth: true, duration: 260 });
  return created;
}

function addFreeformCardAtCenter() {
  if (isPageMode()) {
    return addFreeformCard(0, 0, { edit: true, ensureVisible: true });
  }
  const vp = typeof $ === 'function' ? $('#viewport') : null;
  let worldX = -95;
  let worldY = -28;
  if (vp && vp.getBoundingClientRect) {
    const rect = vp.getBoundingClientRect();
    const scale = pan.scale || 1;
    worldX = Math.round((rect.width / 2 - pan.x) / scale - 95);
    worldY = Math.round((rect.height / 2 - pan.y) / scale - 28);
  }
  return addFreeformCard(worldX, worldY, { cascadeIfOverlap: true, edit: true });
}

function addFreeformContainer(presetId = 'column', x = -150, y = -90, opts = {}) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return null;
  if (typeof isStashFocusActive === 'function' && isStashFocusActive() && !opts.parentId) return null;
  const preset = CANVAS_CONTAINER_PRESETS.find(p => p.id === presetId) || CANVAS_CONTAINER_PRESETS[0];
  if (opts.pushHistory !== false) pushHistory();
  const newId = uid();
  const inPage = isPageMode();
  const pageRoot = inPage ? ensurePageRoot(nodes) : null;
  const targetParent = opts.parentId !== undefined ? opts.parentId : (pageRoot ? pageRoot.id : null);
  let nx = Math.round(Number.isFinite(Number(x)) ? Number(x) : -150);
  let ny = Math.round(Number.isFinite(Number(y)) ? Number(y) : -90);
  if (!inPage && opts.cascadeIfOverlap) {
    let guard = 0;
    while (guard < 12 && nodes.some(n => n.parent === null && Math.abs((Number(n.x) || 0) - nx) < 22 && Math.abs((Number(n.y) || 0) - ny) < 22)) {
      nx += 32;
      ny += 32;
      guard++;
    }
  }
  const created = normalizeNode({
    id: newId,
    parent: targetParent,
    gridSpan: (inPage && targetParent === PAGE_ROOT_ID && opts.gridSpan === undefined && !Number.isInteger(opts.gridCol))
      ? 'full'
      : opts.gridSpan,
    gridCol: Number.isInteger(opts.gridCol) ? opts.gridCol : undefined,
    nodeKind: 'container',
    container: { ...preset.container, ...(opts.container || {}) },
    x: nx,
    y: ny,
    title: typeof opts.title === 'string' ? opts.title : preset.title,
    subtitle: '',
    mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
  });
  if (Number.isInteger(opts.insertIndex) && opts.insertIndex >= 0 && opts.insertIndex <= nodes.length) {
    nodes.splice(opts.insertIndex, 0, created);
  } else {
    nodes.push(created);
  }
  setSelection([newId], newId);
  editingNodeId = null;
  editingNoteId = null;
  layout();
  persist();
  render();
  if (opts.ensureVisible !== false) ensureVisible(newId, { smooth: true, duration: 260 });
  toast(`Added ${preset.label}`);
  return created;
}

function makeSectionColumnNode(parentId, opts = {}) {
  const colId = opts.id || uid();
  return normalizeNode({
    id: colId,
    parent: parentId,
    nodeKind: 'container',
    container: {
      layout: 'column',
      columns: 2,
      gap: 10,
      pad: 0,
      variant: 'minimal',
      dividers: false,
      showCount: false,
      minWidth: 140,
      minHeight: 104,
      isSectionCol: true
    },
    x: 0,
    y: 0,
    title: 'Column',
    subtitle: '',
    mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
  });
}

function createPageSectionSubtree(presetId = 'cols2', opts = {}) {
  const preset = PAGE_SECTION_PRESETS.find(p => p.id === presetId) || PAGE_SECTION_PRESETS[1];
  const secId = uid();
  const isSingleCol = preset.kind === 'blank';
  const targetParent = opts.parentId !== undefined ? opts.parentId : null;
  const gridSpan = opts.gridSpan !== undefined ? opts.gridSpan : (targetParent === PAGE_ROOT_ID ? 'full' : undefined);
  const root = normalizeNode({
    id: secId,
    parent: targetParent,
    gridSpan,
    nodeKind: 'container',
    container: {
      layout: isSingleCol ? 'column' : 'row',
      columns: Math.max(2, preset.cols || 2),
      gap: preset.cols === 3 ? 14 : (preset.kind === 'media-text' || preset.kind === 'text-media' ? 18 : 16),
      pad: 12,
      variant: 'section',
      isSection: true,
      dividers: false,
      showCount: false,
      minWidth: preset.cols === 3 ? 740 : 680,
      minHeight: (preset.kind === 'media-text' || preset.kind === 'text-media') ? 164 : 124
    },
    x: Math.round(Number.isFinite(Number(opts.x)) ? Number(opts.x) : 0),
    y: Math.round(Number.isFinite(Number(opts.y)) ? Number(opts.y) : 0),
    title: 'Section',
    subtitle: '',
    mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
  });

  const extraNodes = [];
  if (preset.kind === 'cols') {
    const count = Math.max(2, Math.min(4, preset.cols || 2));
    for (let i = 0; i < count; i++) {
      extraNodes.push(makeSectionColumnNode(secId));
    }
  } else if (preset.kind === 'media-text' || preset.kind === 'text-media') {
    const mediaCol = makeSectionColumnNode(secId);
    const textCol = makeSectionColumnNode(secId);
    const mediaNode = normalizeNode({
      id: uid(),
      parent: mediaCol.id,
      nodeKind: 'media',
      media: normalizeCanvasMediaConfig({ mediaType: 'image' }),
      x: 0,
      y: 0,
      title: 'Photo',
      subtitle: '',
      mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
    });
    const textNode = makePageTextBlockNode({
      parent: textCol.id,
      role: 'line',
      x: 0,
      y: 0,
      title: '',
      placeholder: 'Type something…'
    });
    if (preset.kind === 'media-text') {
      extraNodes.push(mediaCol, mediaNode, textCol, textNode);
    } else {
      extraNodes.push(textCol, textNode, mediaCol, mediaNode);
    }
  }
  return { root, extraNodes, preset };
}

function addPageSection(presetId = 'cols2', x = -340, y = -80, opts = {}) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return null;
  const fromPositions = structuredClone(renderedPositions);
  if (opts.pushHistory !== false) pushHistory();
  const inPage = isPageMode();
  const pageRoot = inPage ? ensurePageRoot(nodes) : null;
  const targetParent = opts.parentId !== undefined ? opts.parentId : (pageRoot ? pageRoot.id : null);
  let nx = Math.round(Number.isFinite(Number(x)) ? Number(x) : -340);
  let ny = Math.round(Number.isFinite(Number(y)) ? Number(y) : -80);
  if (!inPage && targetParent === null && opts.cascadeIfOverlap) {
    let guard = 0;
    while (guard < 12 && nodes.some(n => n.parent === null && Math.abs((Number(n.x) || 0) - nx) < 22 && Math.abs((Number(n.y) || 0) - ny) < 22)) {
      nx += 28;
      ny += 28;
      guard++;
    }
  }
  const { root, extraNodes, preset } = createPageSectionSubtree(presetId, {
    parentId: targetParent,
    gridSpan: inPage && targetParent === PAGE_ROOT_ID ? 'full' : opts.gridSpan,
    x: nx,
    y: ny
  });
  const bundle = [root, ...extraNodes];
  if (Number.isInteger(opts.insertIndex) && opts.insertIndex >= 0 && opts.insertIndex <= nodes.length) {
    nodes.splice(opts.insertIndex, 0, ...bundle);
  } else {
    nodes.push(...bundle);
  }
  setSelection([root.id], root.id);
  editingNodeId = null;
  editingNoteId = null;
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: bundle.map(b => b.id), kind: 'unfold', duration: 240 } });
  if (opts.ensureVisible !== false) ensureVisible(root.id, { smooth: true, duration: 260 });
  toast(`Added ${preset.label} section`);
  return root;
}

function addPageSectionAtCenter(presetId = 'cols2', opts = {}) {
  if (isPageMode()) {
    return addPageSection(presetId, 0, 0, { ensureVisible: true, ...opts });
  }
  const preset = PAGE_SECTION_PRESETS.find(p => p.id === presetId) || PAGE_SECTION_PRESETS[1];
  const w = preset.cols === 3 ? 740 : 680;
  const h = 140;
  const vp = typeof $ === 'function' ? $('#viewport') : null;
  let worldX = Math.round(-w / 2);
  let worldY = Math.round(-h / 2);
  if (vp && vp.getBoundingClientRect) {
    const rect = vp.getBoundingClientRect();
    const scale = pan.scale || 1;
    worldX = Math.round((rect.width / 2 - pan.x) / scale - w / 2);
    worldY = Math.round((rect.height / 2 - pan.y) / scale - h / 2);
  }
  return addPageSection(presetId, worldX, worldY, { cascadeIfOverlap: true, ...opts });
}

function addColumnToSection(sectionId) {
  const ctr = node(sectionId);
  if (!ctr || !isCanvasContainer(ctr) || isPageRoot(ctr)) return null;
  const cfg = ctr.container || normalizeCanvasContainerConfig({});
  const existingKids = children(sectionId);
  if ((cfg.layout === 'row' || cfg.layout === 'split') && existingKids.length >= 4) {
    toast('Maximum 4 columns per section');
    return null;
  }
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  ctr.collapsed = false;
  let newCol = null;
  if (cfg.layout === 'column') {
    ctr.container = normalizeCanvasContainerConfig({
      ...cfg,
      layout: 'row',
      isSection: true,
      variant: cfg.variant === 'section' ? 'section' : cfg.variant,
      gap: Math.max(cfg.gap || 12, 16)
    });
    const col1 = makeSectionColumnNode(sectionId);
    const col2 = makeSectionColumnNode(sectionId);
    existingKids.forEach(k => {
      k.parent = col1.id;
      delete k.gridCol;
      delete k.gridY;
      delete k.gridSpan;
      delete k.relX;
      delete k.relY;
    });
    nodes.push(col1, col2);
    newCol = col2;
  } else {
    // Reset explicit divider weights on direct children so the new column balances cleanly
    existingKids.forEach(k => {
      if (k.style && k.style.customWidth) delete k.style.customWidth;
    });
    if (existingKids.length === 0) {
      const col1 = makeSectionColumnNode(sectionId);
      const col2 = makeSectionColumnNode(sectionId);
      nodes.push(col1, col2);
      newCol = col2;
    } else {
      newCol = makeSectionColumnNode(sectionId);
      nodes.push(newCol);
    }
  }
  setSelection([sectionId], sectionId);
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: newCol ? [newCol.id] : [], kind: 'reflow', duration: 240 } });
  toast('Added column');
  return newCol;
}

function groupSelectionIntoSection(rawIds = null) {
  const candidateIds = Array.isArray(rawIds) ? rawIds : activeSelectedIds();
  const selSet = new Set(candidateIds.filter(id => {
    const n = node(id);
    return n && !isPageRoot(n);
  }));
  // Keep only top-most selected items (skip children whose ancestor is already selected)
  const topIds = Array.from(selSet).filter(id => {
    let cur = node(id);
    while (cur && cur.parent) {
      if (selSet.has(cur.parent)) return false;
      cur = node(cur.parent);
    }
    return true;
  });
  if (!topIds.length) return null;
  if (topIds.length === 1) {
    const only = node(topIds[0]);
    if (only && isPageSection(only)) {
      toast('Already a section');
      return null;
    }
  }

  const fromPositions = structuredClone(renderedPositions);
  pushHistory();

  const items = topIds.map(id => node(id)).filter(Boolean);
  const firstParent = items[0].parent ?? null;
  const allSameParent = items.every(n => (n.parent ?? null) === firstParent);
  const targetParent = allSameParent ? firstParent : (isPageMode() ? ensurePageRoot(nodes).id : null);

  // Preserve earliest document index so the new Section stays in place on the Page
  let insertIdx = nodes.length;
  items.forEach(item => {
    const idx = nodes.indexOf(item);
    if (idx !== -1 && idx < insertIdx) insertIdx = idx;
  });

  // Cluster items spatially into columns (left-to-right; within each column top-to-bottom)
  const boxes = items.map(item => {
    const p = positions[item.id];
    const w = p ? p.width : (item.style?.customWidth || 220);
    const h = p ? p.height : (item.style?.customHeight || 64);
    const x = p ? p.x : (Number(item.x) || 0);
    const y = p ? p.y : (Number(item.y) || 0);
    return { item, x, y, w, h, cx: x + w / 2, right: x + w };
  });

  const minX = Math.min(...boxes.map(b => b.x));
  const minY = Math.min(...boxes.map(b => b.y));

  const sortedByX = boxes.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const colGroups = [];
  for (const b of sortedByX) {
    let matched = null;
    for (const g of colGroups) {
      const overlap = Math.min(b.right, g.maxRight) - Math.max(b.x, g.minX);
      const minW = Math.min(b.w, g.maxRight - g.minX);
      const centerDist = Math.abs(b.cx - (g.minX + g.maxRight) / 2);
      if (overlap >= minW * 0.35 || centerDist <= Math.max(b.w, g.maxRight - g.minX) * 0.38) {
        matched = g;
        break;
      }
    }
    if (matched) {
      matched.boxes.push(b);
      matched.minX = Math.min(matched.minX, b.x);
      matched.maxRight = Math.max(matched.maxRight, b.right);
    } else {
      colGroups.push({ boxes: [b], minX: b.x, maxRight: b.right });
    }
  }
  colGroups.sort((a, b) => a.minX - b.minX);
  // Cap at 4 columns by merging closest adjacent pair if needed
  while (colGroups.length > 4) {
    let bestI = 0;
    let bestGap = Infinity;
    for (let i = 0; i < colGroups.length - 1; i++) {
      const gap = colGroups[i + 1].minX - colGroups[i].maxRight;
      if (gap < bestGap) { bestGap = gap; bestI = i; }
    }
    colGroups[bestI].boxes.push(...colGroups[bestI + 1].boxes);
    colGroups[bestI].maxRight = Math.max(colGroups[bestI].maxRight, colGroups[bestI + 1].maxRight);
    colGroups.splice(bestI + 1, 1);
  }
  colGroups.forEach(g => g.boxes.sort((a, b) => a.y - b.y || a.x - b.x));

  const secId = uid();
  const isMultiCol = colGroups.length >= 2;
  const secNode = normalizeNode({
    id: secId,
    parent: targetParent,
    gridSpan: targetParent === PAGE_ROOT_ID ? 'full' : undefined,
    nodeKind: 'container',
    container: {
      layout: isMultiCol ? 'row' : 'column',
      columns: Math.max(2, colGroups.length),
      gap: isMultiCol ? (colGroups.length >= 3 ? 14 : 16) : 12,
      pad: 12,
      variant: 'section',
      isSection: true,
      dividers: false,
      showCount: false,
      minWidth: colGroups.length >= 3 ? 740 : 680,
      minHeight: 124
    },
    x: Math.round(minX),
    y: Math.round(minY),
    title: 'Section',
    subtitle: '',
    mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
  });

  const createdCols = [];
  const itemOrderIds = [];
  if (!isMultiCol) {
    colGroups[0].boxes.forEach(({ item }) => {
      item.parent = secId;
      delete item.gridCol;
      delete item.gridY;
      delete item.gridSpan;
      delete item.relX;
      delete item.relY;
      itemOrderIds.push(item.id);
    });
  } else {
    colGroups.forEach(g => {
      if (g.boxes.length === 1 && isSectionColumn(g.boxes[0].item)) {
        const col = g.boxes[0].item;
        col.parent = secId;
        delete col.gridCol;
        delete col.gridY;
        delete col.gridSpan;
        delete col.relX;
        delete col.relY;
        if (col.style && col.style.customWidth) delete col.style.customWidth;
        itemOrderIds.push(col.id);
      } else {
        const col = makeSectionColumnNode(secId);
        createdCols.push(col);
        g.boxes.forEach(({ item }) => {
          item.parent = col.id;
          delete item.gridCol;
          delete item.gridY;
          delete item.gridSpan;
          delete item.relX;
          delete item.relY;
          itemOrderIds.push(item.id);
        });
      }
    });
  }

  // Splice Section + created columns cleanly at insertIdx while keeping selected items ordered
  const movedSet = new Set(itemOrderIds);
  const movedNodes = itemOrderIds.map(id => node(id)).filter(Boolean);
  let removedBefore = 0;
  for (let i = 0; i < insertIdx && i < nodes.length; i++) {
    if (movedSet.has(nodes[i].id)) removedBefore++;
  }
  const remaining = nodes.filter(n => !movedSet.has(n.id));
  const finalIdx = Math.max(0, Math.min(remaining.length, insertIdx - removedBefore));
  remaining.splice(finalIdx, 0, secNode, ...createdCols, ...movedNodes);
  nodes = remaining;

  setSelection([secId], secId);
  editingNodeId = null;
  editingNoteId = null;
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [secId, ...createdCols.map(c => c.id)], kind: 'reflow', duration: 240 } });
  toast(items.length === 1 ? 'Turned into a Section' : `Grouped ${items.length} blocks into a Section`);
  return secNode;
}

function addFreeformContainerAtCenter(presetId = 'column') {
  if (isPageMode()) {
    return addFreeformContainer(presetId, 0, 0, { ensureVisible: true });
  }
  const preset = CANVAS_CONTAINER_PRESETS.find(p => p.id === presetId) || CANVAS_CONTAINER_PRESETS[0];
  const w = preset.container.minWidth || 300;
  const h = preset.container.minHeight || 170;
  const vp = typeof $ === 'function' ? $('#viewport') : null;
  let worldX = Math.round(-w / 2);
  let worldY = Math.round(-h / 2);
  if (vp && vp.getBoundingClientRect) {
    const rect = vp.getBoundingClientRect();
    const scale = pan.scale || 1;
    worldX = Math.round((rect.width / 2 - pan.x) / scale - w / 2);
    worldY = Math.round((rect.height / 2 - pan.y) / scale - h / 2);
  }
  return addFreeformContainer(presetId, worldX, worldY, { cascadeIfOverlap: true });
}

function addFreeformMedia(mediaOpts = {}, x = 0, y = 0, opts = {}) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return null;
  if (typeof isStashFocusActive === 'function' && isStashFocusActive() && !opts.parentId) return null;
  if (opts.pushHistory !== false) pushHistory();
  const newId = uid();
  const inPage = isPageMode();
  const pageRoot = inPage ? ensurePageRoot(nodes) : null;
  const targetParent = opts.parentId !== undefined ? opts.parentId : (pageRoot ? pageRoot.id : null);
  let nx = Math.round(Number.isFinite(Number(x)) ? Number(x) : 0);
  let ny = Math.round(Number.isFinite(Number(y)) ? Number(y) : 0);
  if (!inPage && targetParent === null && opts.cascadeIfOverlap) {
    let guard = 0;
    while (guard < 12 && nodes.some(n => n.parent === null && Math.abs((Number(n.x) || 0) - nx) < 22 && Math.abs((Number(n.y) || 0) - ny) < 22)) {
      nx += 28;
      ny += 28;
      guard++;
    }
  }
  const mediaCfg = normalizeCanvasMediaConfig(mediaOpts);
  const mediaLabelMap = { image: 'Photo', video: 'Video', audio: 'Audio', pdf: 'PDF', embed: 'Embed', gallery: 'Gallery' };
  const labelTitle = mediaCfg.caption || mediaCfg.title || mediaLabelMap[mediaCfg.mediaType] || 'Media';
  const raw = {
    id: newId,
    parent: targetParent,
    gridSpan: (inPage && targetParent === PAGE_ROOT_ID && opts.gridSpan === undefined && !Number.isInteger(opts.gridCol))
      ? 'full'
      : opts.gridSpan,
    gridCol: Number.isInteger(opts.gridCol) ? opts.gridCol : undefined,
    relX: Number.isFinite(Number(opts.relX)) ? Math.round(Number(opts.relX)) : undefined,
    relY: Number.isFinite(Number(opts.relY)) ? Math.round(Number(opts.relY)) : undefined,
    nodeKind: 'media',
    media: mediaCfg,
    x: nx,
    y: ny,
    title: typeof opts.title === 'string' ? opts.title : labelTitle,
    subtitle: '',
    ...(opts.style && typeof opts.style === 'object' ? { style: { ...opts.style } } : {}),
    mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
  };
  const created = normalizeNode(raw);
  if (Number.isInteger(opts.insertIndex) && opts.insertIndex >= 0 && opts.insertIndex <= nodes.length) {
    nodes.splice(opts.insertIndex, 0, created);
  } else {
    nodes.push(created);
  }
  setSelection([newId], newId);
  editingNodeId = null;
  editingNoteId = null;
  editingMediaCaptionId = null;
  layout();
  persist();
  render();
  if (opts.ensureVisible !== false) ensureVisible(newId, { smooth: true, duration: 260 });
  return created;
}

function addFreeformMediaAtCenter(mediaOpts = {}, opts = {}) {
  if (isPageMode()) {
    return addFreeformMedia(mediaOpts, 0, 0, { ensureVisible: true, ...opts });
  }
  const vp = typeof $ === 'function' ? $('#viewport') : null;
  let worldX = -170;
  let worldY = -110;
  if (vp && vp.getBoundingClientRect) {
    const rect = vp.getBoundingClientRect();
    const scale = pan.scale || 1;
    worldX = Math.round((rect.width / 2 - pan.x) / scale - 170);
    worldY = Math.round((rect.height / 2 - pan.y) / scale - 110);
  }
  return addFreeformMedia(mediaOpts, worldX, worldY, { cascadeIfOverlap: true, ...opts });
}

function buildTablePreset(presetId = 'basic') {
  if (presetId === 'schedule') {
    return {
      title: 'Weekly Schedule',
      table: {
        style: 'schedule',
        rows: [['MON', ''], ['TUE', ''], ['WED', ''], ['THU', ''], ['FRI', ''], ['SAT', ''], ['SUN', '']],
        colWidths: [24, 76],
        rowHeights: [36, 36, 36, 36, 36, 36, 36]
      }
    };
  }
  if (presetId === 'ledger') {
    return {
      title: 'Budget Table',
      table: {
        style: 'ledger',
        rows: [['ITEM', 'DATE', 'PRICE'], ['', '', ''], ['', '', ''], ['TOTAL', '', '$0.00']],
        colWidths: [50, 24, 26],
        rowHeights: [22, 22, 22, 24]
      }
    };
  }
  return {
    title: 'Table',
    table: defaultMiniTable()
  };
}

function addFreeformTable(presetId = 'basic', x = 0, y = 0, opts = {}) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return null;
  if (typeof isStashFocusActive === 'function' && isStashFocusActive() && !opts.parentId) return null;
  if (opts.pushHistory !== false) pushHistory();
  const newId = uid();
  const inPage = isPageMode();
  const pageRoot = inPage ? ensurePageRoot(nodes) : null;
  const targetParent = opts.parentId !== undefined ? opts.parentId : (pageRoot ? pageRoot.id : null);
  let nx = Math.round(Number.isFinite(Number(x)) ? Number(x) : 0);
  let ny = Math.round(Number.isFinite(Number(y)) ? Number(y) : 0);
  if (!inPage && opts.cascadeIfOverlap) {
    let guard = 0;
    while (guard < 12 && nodes.some(n => Math.abs((Number(n.x) || 0) - nx) < 18 && Math.abs((Number(n.y) || 0) - ny) < 18)) {
      nx += 26;
      ny += 26;
      guard++;
    }
  }
  const preset = buildTablePreset(presetId);
  const created = normalizeNode({
    id: newId,
    parent: targetParent,
    gridSpan: (inPage && targetParent === PAGE_ROOT_ID && opts.gridSpan === undefined && !Number.isInteger(opts.gridCol))
      ? 'full'
      : opts.gridSpan,
    gridCol: Number.isInteger(opts.gridCol) ? opts.gridCol : undefined,
    x: nx,
    y: ny,
    title: '',
    subtitle: '',
    standaloneTable: true,
    table: preset.table,
    blockOrder: ['table'],
    style: { customWidth: 340 },
    mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
  });
  if (Number.isInteger(opts.insertIndex) && opts.insertIndex >= 0 && opts.insertIndex <= nodes.length) {
    nodes.splice(opts.insertIndex, 0, created);
  } else {
    nodes.push(created);
  }
  setSelection([newId], newId);
  layout();
  persist();
  render();
  if (opts.ensureVisible !== false) ensureVisible(newId, { smooth: true, duration: 260 });
  return created;
}

function addFreeformTableAtCenter(presetId = 'basic', opts = {}) {
  if (isPageMode()) {
    return addFreeformTable(presetId, 0, 0, { ensureVisible: true, ...opts });
  }
  const vp = typeof $ === 'function' ? $('#viewport') : null;
  let worldX = -170;
  let worldY = -90;
  if (vp && vp.getBoundingClientRect) {
    const rect = vp.getBoundingClientRect();
    const scale = pan.scale || 1;
    worldX = Math.round((rect.width / 2 - pan.x) / scale - 170);
    worldY = Math.round((rect.height / 2 - pan.y) / scale - 90);
  }
  return addFreeformTable(presetId, worldX, worldY, { cascadeIfOverlap: true, ...opts });
}

function updateCanvasMedia(nodeId, patch = {}, { skipHistory = false, silent = false } = {}) {
  const target = node(nodeId);
  if (!target || !isCanvasMedia(target)) return false;
  if (!skipHistory) pushHistory();
  const nextPatch = { ...patch };
  if (nextPatch.navigator !== undefined && nextPatch.navEnabled === undefined) {
    nextPatch.navEnabled = nextPatch.navigator !== 'none';
    if (nextPatch.navigator !== 'none' && nextPatch.lastNavigator === undefined) {
      nextPatch.lastNavigator = nextPatch.navigator;
    }
  }
  const effType = nextPatch.mediaType || target.media?.mediaType || 'image';
  if (effType === 'image' && nextPatch.src !== undefined && nextPatch.fit === undefined && isPngImageSrc(nextPatch.src)) {
    nextPatch.fit = 'contain';
  }
  if (effType === 'audio') {
    const prevTracks = Array.isArray(nextPatch.tracks) ? nextPatch.tracks : (target.media?.tracks || []);
    if (prevTracks.length) {
      const nextIdx = nextPatch.activeTrackIndex !== undefined
        ? Math.max(0, Math.min(prevTracks.length - 1, Math.round(Number(nextPatch.activeTrackIndex) || 0)))
        : Math.max(0, Math.min(prevTracks.length - 1, Math.round(Number(target.media?.activeTrackIndex) || 0)));
      const cloned = prevTracks.map(t => ({ ...t }));
      const curTrk = cloned[nextIdx];
      if (nextPatch.activeTrackIndex !== undefined && nextPatch.src === undefined && curTrk) {
        nextPatch.src = curTrk.src || '';
        nextPatch.url = curTrk.url || '';
        nextPatch.title = curTrk.title || '';
        nextPatch.artist = curTrk.artist || '';
        nextPatch.coverSrc = curTrk.coverSrc || '';
        nextPatch.duration = curTrk.duration || 0;
      } else if (curTrk && (nextPatch.title !== undefined || nextPatch.artist !== undefined || nextPatch.coverSrc !== undefined || nextPatch.src !== undefined)) {
        if (nextPatch.title !== undefined) curTrk.title = nextPatch.title;
        if (nextPatch.artist !== undefined) curTrk.artist = nextPatch.artist;
        if (nextPatch.coverSrc !== undefined) curTrk.coverSrc = nextPatch.coverSrc;
        if (nextPatch.src !== undefined) curTrk.src = nextPatch.src;
        if (nextPatch.duration !== undefined) curTrk.duration = nextPatch.duration;
        nextPatch.tracks = cloned;
      }
    }
  }
  target.media = normalizeCanvasMediaConfig({ ...(target.media || {}), ...nextPatch });
  const mediaLabelMap = { image: 'Photo', video: 'Video', audio: 'Audio', pdf: 'PDF', embed: 'Embed', gallery: 'Gallery' };
  if (patch.caption !== undefined || patch.title !== undefined) {
    target.title = target.media.caption || target.media.title || mediaLabelMap[target.media.mediaType] || 'Media';
  } else if (patch.mediaType !== undefined && !target.media.caption && !target.media.title) {
    target.title = mediaLabelMap[target.media.mediaType] || 'Media';
  }
  delete measuredHeights[target.id];
  layout();
  if (!silent) persist();
  render();
  return true;
}

function applyImageCropEdit(nodeId, {
  itemId = null,
  nextSrc = undefined,
  origSrc = undefined,
  cardBg = undefined,
  pad = undefined,
  crop = undefined,
  fit = undefined,
  width = undefined,
  height = undefined,
  reset = false,
  skipHistory = false
} = {}) {
  const target = node(nodeId);
  if (!target || !isCanvasMedia(target)) return false;
  if (!skipHistory) pushHistory();
  target.style = target.style || {};
  const wNum = Number(width);
  const hNum = Number(height);
  if (Number.isFinite(wNum) && wNum >= 140 && wNum <= 1400) {
    target.style.customWidth = Math.round(wNum);
  }
  if (Number.isFinite(hNum) && hNum >= 110 && hNum <= 1400) {
    target.style.customHeight = Math.round(hNum);
  }
  if (isCanvasGallery(target)) {
    const items = Array.isArray(target.media?.items) ? target.media.items.map(it => ({ ...it })) : [];
    const idx = itemId ? items.findIndex(it => it.id === itemId) : 0;
    const targetIdx = idx >= 0 ? idx : 0;
    if (!items[targetIdx]) return false;
    const cur = { ...items[targetIdx] };
    if (reset) {
      if (cur.origSrc) cur.src = cur.origSrc;
      delete cur.origSrc;
      delete cur.crop;
      delete cur.pad;
      delete cur.cardBg;
    } else {
      if (origSrc !== undefined) cur.origSrc = sanitizeImageSrc(origSrc) || cur.origSrc;
      if (nextSrc !== undefined) {
        const cleanNext = sanitizeImageSrc(nextSrc);
        if (cleanNext) {
          if (!cur.origSrc && cur.src && cur.src !== cleanNext) cur.origSrc = cur.src;
          cur.src = cleanNext;
        }
      }
      if (cardBg !== undefined && VALID_IMAGE_CARD_BGS.includes(cardBg)) {
        if (cardBg === 'auto') delete cur.cardBg;
        else cur.cardBg = cardBg;
      }
      if (pad !== undefined && pad !== null && Number.isFinite(Number(pad))) {
        cur.pad = Math.max(0, Math.min(48, Math.round(Number(pad))));
      }
      if (crop === null) delete cur.crop;
      else if (crop !== undefined) {
        const norm = normalizeImageCropMeta(crop);
        if (norm) cur.crop = norm;
      }
    }
    items[targetIdx] = cur;
    return updateCanvasMedia(nodeId, { items }, { skipHistory: true });
  }
  if (target.media?.mediaType === 'image') {
    const patch = {};
    if (reset) {
      if (target.media.origSrc) patch.src = target.media.origSrc;
      patch.origSrc = '';
      patch.crop = null;
      patch.pad = undefined;
      patch.cardBg = 'auto';
      patch.fit = isPngImageSrc(patch.src || target.media.src) ? 'contain' : 'cover';
    } else {
      if (origSrc !== undefined) patch.origSrc = sanitizeImageSrc(origSrc);
      if (nextSrc !== undefined) {
        const cleanNext = sanitizeImageSrc(nextSrc);
        if (cleanNext) {
          if (!target.media.origSrc && target.media.src && target.media.src !== cleanNext) {
            patch.origSrc = target.media.src;
          }
          patch.src = cleanNext;
        }
      }
      if (cardBg !== undefined && VALID_IMAGE_CARD_BGS.includes(cardBg)) patch.cardBg = cardBg;
      if (pad !== undefined && pad !== null && Number.isFinite(Number(pad))) {
        patch.pad = Math.max(0, Math.min(48, Math.round(Number(pad))));
      }
      if (crop !== undefined) patch.crop = crop;
      if (fit !== undefined && VALID_MEDIA_FITS.includes(fit)) patch.fit = fit;
    }
    return updateCanvasMedia(nodeId, patch, { skipHistory: true });
  }
  return false;
}

function cycleGalleryStackCard(nodeId, targetIndex = 0, { delta = 1, skipHistory = true } = {}) {
  const target = node(nodeId);
  if (!target || !isCanvasGallery(target)) return false;
  const items = Array.isArray(target.media?.items) ? [...target.media.items] : [];
  if (items.length < 2) return false;
  const prevStackIdx = Number(target.media?.stackIndex) || 0;
  let nextStackIdx = prevStackIdx;
  if (delta < 0) {
    const last = items.pop();
    items.unshift(last);
    nextStackIdx = ((prevStackIdx - 1) % items.length + items.length) % items.length;
  } else {
    const idx = Math.max(0, Math.min(items.length - 1, Number(targetIndex) || 0));
    const [picked] = items.splice(idx, 1);
    items.push(picked);
    nextStackIdx = ((prevStackIdx + 1) % items.length + items.length) % items.length;
  }
  return updateCanvasMedia(nodeId, { items, activeIndex: 0, stackIndex: nextStackIdx }, { skipHistory });
}

function setGalleryActiveIndex(nodeId, nextIndex) {
  const target = node(nodeId);
  if (!target || !isCanvasGallery(target)) return false;
  const items = Array.isArray(target.media?.items) ? target.media.items : [];
  if (!items.length) return false;
  const idx = ((Number(nextIndex) || 0) % items.length + items.length) % items.length;
  return updateCanvasMedia(nodeId, { activeIndex: idx }, { skipHistory: true });
}

function addImagesToCanvasGallery(nodeId, rawEntries = []) {
  const target = node(nodeId);
  if (!target || !isCanvasMedia(target)) return false;
  const incoming = normalizeGalleryItems(Array.isArray(rawEntries) ? rawEntries : [rawEntries]);
  if (!incoming.length) return false;
  const existing = target.media?.mediaType === 'gallery'
    ? normalizeGalleryItems(target.media.items)
    : normalizeGalleryItems([], target.media?.src || '', target.media?.caption || '');
  const merged = [...existing];
  for (const item of incoming) {
    if (merged.length >= 24) break;
    merged.push({ ...item, id: uid() });
  }
  const prevLayout = target.media?.mediaType === 'gallery' ? target.media.galleryLayout : 'stack';
  const patch = {
    mediaType: 'gallery',
    galleryLayout: prevLayout,
    items: merged
  };
  if (prevLayout === 'accordion' && existing.length === 0 && merged.length >= 2) {
    patch.activeIndex = Math.min(2, merged.length - 1);
  }
  return updateCanvasMedia(nodeId, patch);
}

function removeGalleryItem(nodeId, itemId) {
  const target = node(nodeId);
  if (!target || !isCanvasGallery(target)) return false;
  const items = (target.media?.items || []).filter(it => it.id !== itemId);
  const nextActive = items.length ? Math.min(target.media.activeIndex || 0, items.length - 1) : 0;
  return updateCanvasMedia(nodeId, { items, src: items[0]?.src || '', activeIndex: nextActive });
}

function reorderGalleryItems(nodeId, fromIndex, toIndex) {
  const target = node(nodeId);
  if (!target || !isCanvasGallery(target)) return false;
  const srcItems = Array.isArray(target.media?.items) ? target.media.items : [];
  if (srcItems.length < 2) return false;
  const from = Math.trunc(Number(fromIndex));
  const to = Math.trunc(Number(toIndex));
  if (!Number.isFinite(from) || !Number.isFinite(to)) return false;
  if (from < 0 || from >= srcItems.length || to < 0 || to >= srcItems.length) return false;
  if (from === to) return false;
  const nextItems = srcItems.slice();
  const [moved] = nextItems.splice(from, 1);
  nextItems.splice(to, 0, moved);
  const prevActive = Math.max(0, Math.min(srcItems.length - 1, Number(target.media?.activeIndex) || 0));
  let nextActive = prevActive;
  if (prevActive === from) {
    nextActive = to;
  } else if (from < prevActive && prevActive <= to) {
    nextActive = prevActive - 1;
  } else if (to <= prevActive && prevActive < from) {
    nextActive = prevActive + 1;
  }
  return updateCanvasMedia(nodeId, { items: nextItems, activeIndex: nextActive });
}

function galleryItemToMediaConfig(item) {
  if (!item || !item.src) return null;
  return {
    mediaType: 'image',
    src: item.src,
    origSrc: item.origSrc || undefined,
    caption: typeof item.caption === 'string' ? item.caption : '',
    fit: item.fit || undefined,
    pad: item.pad !== undefined ? item.pad : undefined,
    cardBg: item.cardBg || undefined,
    crop: item.crop ? { ...item.crop } : undefined
  };
}

function extractGalleryItemToCanvas(nodeId, itemId, worldX = null, worldY = null, opts = {}) {
  if (typeof isStashFocusActive === 'function' && isStashFocusActive() && !opts.parentId) return null;
  const srcNode = node(nodeId);
  if (!srcNode || !isCanvasGallery(srcNode)) return null;
  const srcItems = Array.isArray(srcNode.media?.items) ? srcNode.media.items : [];
  const idx = srcItems.findIndex(it => it && it.id === itemId);
  if (idx < 0) return null;
  const mediaCfg = galleryItemToMediaConfig(srcItems[idx]);
  if (!mediaCfg) return null;
  if (!opts.skipHistory) pushHistory();

  if (!opts.copy) {
    const nextItems = srcItems.filter(it => it && it.id !== itemId);
    const nextActive = nextItems.length ? Math.min(srcNode.media.activeIndex || 0, nextItems.length - 1) : 0;
    srcNode.media = normalizeCanvasMediaConfig({ ...srcNode.media, items: nextItems, src: nextItems[0]?.src || '', activeIndex: nextActive });
    normalizeNode(srcNode);
    delete measuredHeights[srcNode.id];
  }

  const srcPos = positions[srcNode.id] || { x: 200, y: 160, width: 320, height: 220 };
  const tx = Number.isFinite(Number(worldX)) ? Math.round(Number(worldX)) : Math.round(srcPos.x + srcPos.width + 36);
  const ty = Number.isFinite(Number(worldY)) ? Math.round(Number(worldY)) : Math.round(srcPos.y);

  const newId = uid();
  const inPage = isPageMode();
  const pageRoot = inPage ? ensurePageRoot(nodes) : null;
  const targetParent = opts.parentId !== undefined ? opts.parentId : (pageRoot ? pageRoot.id : null);
  const normMedia = normalizeCanvasMediaConfig(mediaCfg);
  const created = normalizeNode({
    id: newId,
    parent: targetParent,
    gridSpan: (inPage && targetParent === PAGE_ROOT_ID && opts.gridSpan === undefined && !Number.isInteger(opts.gridCol))
      ? 'full'
      : opts.gridSpan,
    gridCol: Number.isInteger(opts.gridCol) ? opts.gridCol : undefined,
    nodeKind: 'media',
    media: normMedia,
    x: tx,
    y: ty,
    title: normMedia.caption || 'Photo',
    subtitle: '',
    mapping: { mode: 'section', database: 'Workspace', location: 'auto' }
  });
  nodes.push(created);
  setSelection([newId], newId);
  editingNodeId = null;
  editingNoteId = null;
  editingMediaCaptionId = null;
  layout();
  if (!opts.silent) persist();
  render();
  return created;
}

function moveGalleryItemToGallery(fromNodeId, itemId, toNodeId, opts = {}) {
  if (!fromNodeId || !toNodeId || fromNodeId === toNodeId) return false;
  const srcNode = node(fromNodeId);
  const dstNode = node(toNodeId);
  if (!srcNode || !dstNode || !isCanvasGallery(srcNode) || !isCanvasGallery(dstNode)) return false;
  const srcItems = Array.isArray(srcNode.media?.items) ? srcNode.media.items : [];
  const dstItems = Array.isArray(dstNode.media?.items) ? dstNode.media.items : [];
  const idx = srcItems.findIndex(it => it && it.id === itemId);
  if (idx < 0 || dstItems.length >= 24) return false;
  const item = srcItems[idx];
  if (!opts.skipHistory) pushHistory();

  const clonedItem = {
    ...structuredClone(item),
    id: opts.copy ? `gi_${uid()}` : item.id
  };
  const nextDstItems = [...dstItems, clonedItem];
  dstNode.media = normalizeCanvasMediaConfig({
    ...dstNode.media,
    items: nextDstItems,
    activeIndex: nextDstItems.length - 1
  });
  normalizeNode(dstNode);
  delete measuredHeights[dstNode.id];

  if (!opts.copy) {
    const nextSrcItems = srcItems.filter(it => it && it.id !== itemId);
    const nextSrcActive = nextSrcItems.length ? Math.min(srcNode.media.activeIndex || 0, nextSrcItems.length - 1) : 0;
    srcNode.media = normalizeCanvasMediaConfig({
      ...srcNode.media,
      items: nextSrcItems,
      src: nextSrcItems[0]?.src || '',
      activeIndex: nextSrcActive
    });
    normalizeNode(srcNode);
    delete measuredHeights[srcNode.id];
  }

  setSelection([dstNode.id], dstNode.id);
  layout();
  if (!opts.silent) persist();
  render();
  return true;
}

function extractGalleryItemToTableCell(fromNodeId, itemId, toNodeId, tableKey, row, col, opts = {}) {
  const srcNode = node(fromNodeId);
  if (!srcNode || !isCanvasGallery(srcNode)) return null;
  const srcItems = Array.isArray(srcNode.media?.items) ? srcNode.media.items : [];
  const idx = srcItems.findIndex(it => it && it.id === itemId);
  if (idx < 0) return null;
  const item = srcItems[idx];
  const rawCellItem = {
    kind: 'image',
    src: item.src,
    title: typeof item.caption === 'string' && item.caption.trim() ? item.caption.trim() : 'Photo'
  };
  if (!opts.skipHistory) pushHistory();
  const inserted = insertItemIntoTableCell(toNodeId, tableKey, row, col, rawCellItem, { skipHistory: true, silent: true });
  if (!inserted) return null;
  if (!opts.copy) {
    const nextSrcItems = srcItems.filter(it => it && it.id !== itemId);
    const nextSrcActive = nextSrcItems.length ? Math.min(srcNode.media.activeIndex || 0, nextSrcItems.length - 1) : 0;
    srcNode.media = normalizeCanvasMediaConfig({ ...srcNode.media, items: nextSrcItems, src: nextSrcItems[0]?.src || '', activeIndex: nextSrcActive });
    normalizeNode(srcNode);
    delete measuredHeights[srcNode.id];
  }
  layout();
  if (!opts.silent) persist();
  render();
  return inserted;
}

function convertPhotoToGallery(nodeId, galleryLayout = 'stack') {
  const target = node(nodeId);
  if (!target || !isCanvasMedia(target)) return false;
  if (target.media?.mediaType === 'gallery') {
    return updateCanvasMedia(nodeId, { galleryLayout: VALID_GALLERY_LAYOUTS.includes(galleryLayout) ? galleryLayout : 'stack' });
  }
  if (target.media?.mediaType !== 'image') return false;
  const items = normalizeGalleryItems([], target.media.src || '', target.media.caption || '');
  return updateCanvasMedia(nodeId, {
    mediaType: 'gallery',
    galleryLayout: VALID_GALLERY_LAYOUTS.includes(galleryLayout) ? galleryLayout : 'stack',
    items
  });
}

function applyImageSplitEdit(nodeId, { itemId = null, pieces = [], rowCuts = [], colCuts = [] } = {}) {
  const target = node(nodeId);
  if (!target || !isCanvasMedia(target) || !Array.isArray(pieces) || pieces.length < 2) return null;

  const validPieces = pieces.filter(p => p && typeof p.src === 'string' && p.src.trim());
  if (validPieces.length < 2) return null;

  // Splitting an image inside a gallery replaces that item inline with the sliced pieces
  if (isCanvasGallery(target)) {
    const srcItems = Array.isArray(target.media?.items) ? target.media.items : [];
    const targetIdx = itemId ? srcItems.findIndex(it => it.id === itemId) : Math.max(0, Math.min(srcItems.length - 1, Number(target.media?.activeIndex) || 0));
    if (targetIdx < 0) return null;
    const baseItem = srcItems[targetIdx];
    const room = Math.max(1, 24 - (srcItems.length - 1));
    const sliceSet = validPieces.slice(0, room).map((p, idx) => ({
      ...baseItem,
      id: uid(),
      src: p.src,
      origSrc: undefined,
      crop: null,
      caption: baseItem.caption ? `${baseItem.caption} (${idx + 1})` : ''
    }));
    const nextItems = srcItems.slice();
    nextItems.splice(targetIdx, 1, ...sliceSet);
    updateCanvasMedia(nodeId, { items: nextItems, activeIndex: targetIdx });
    return sliceSet.map(it => it.id);
  }

  // Splitting a standalone photo creates individual canvas image nodes positioned in the exact grid
  if (target.media?.mediaType !== 'image') return null;
  const pos = positions[target.id] || nodeSize(target) || { x: target.x || 120, y: target.y || 120, width: 320, height: 240 };
  const baseX = target.x !== undefined ? Number(target.x) : Number(pos.x || 120);
  const baseY = target.y !== undefined ? Number(target.y) : Number(pos.y || 120);
  const totalW = Math.max(120, Number(pos.width) || 320);
  const totalH = Math.max(90, Number(pos.height) || 240);
  const gap = 8;

  const yStops = [0, ...(Array.isArray(rowCuts) ? rowCuts : []).filter(v => v > 0.01 && v < 0.99).sort((a, b) => a - b), 1];
  const xStops = [0, ...(Array.isArray(colCuts) ? colCuts : []).filter(v => v > 0.01 && v < 0.99).sort((a, b) => a - b), 1];
  const rows = Math.max(1, yStops.length - 1);
  const cols = Math.max(1, xStops.length - 1);
  const usableW = Math.max(60, totalW - gap * (cols - 1));
  const usableH = Math.max(60, totalH - gap * (rows - 1));

  pushHistory();
  const createdIds = [];
  const origIdx = nodes.findIndex(n => n.id === target.id);
  const parentId = target.parent ?? null;
  const origMedia = target.media || normalizeCanvasMediaConfig({});
  const origStyle = target.style ? structuredClone(target.style) : {};
  const newNodes = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const pIdx = r * cols + c;
      const piece = validPieces[pIdx];
      if (!piece) continue;
      const pw = Math.max(48, Math.round((xStops[c + 1] - xStops[c]) * usableW));
      const ph = Math.max(40, Math.round((yStops[r + 1] - yStops[r]) * usableH));
      const px = Math.round(baseX + xStops[c] * usableW + c * gap);
      const py = Math.round(baseY + yStops[r] * usableH + r * gap);
      const nid = uid();
      createdIds.push(nid);
      newNodes.push(normalizeNode({
        id: nid,
        parent: parentId,
        nodeKind: 'media',
        title: '',
        subtitle: '',
        x: px,
        y: py,
        style: {
          ...origStyle,
          customWidth: pw,
          customHeight: ph
        },
        media: normalizeCanvasMediaConfig({
          ...origMedia,
          mediaType: 'image',
          src: piece.src,
          origSrc: undefined,
          crop: null,
          aspect: 'auto',
          fit: origMedia.fit || 'cover',
          caption: ''
        })
      }));
    }
  }

  if (origIdx >= 0) {
    nodes.splice(origIdx, 1, ...newNodes);
  } else {
    nodes.push(...newNodes);
  }
  delete measuredHeights[target.id];
  delete positions[target.id];
  if (typeof setSelection === 'function') {
    setSelection(createdIds, createdIds[0] || null);
  } else {
    selectedIds = new Set(createdIds);
    selectedId = createdIds[0] || null;
  }
  layout();
  persist();
  render();
  return createdIds;
}

function updateAudioTrim(nodeId, trimStart, trimEnd) {
  const target = node(nodeId);
  if (!target || !isCanvasAudio(target)) return false;
  const dur = Number(target.media?.duration) || 0;
  const s = Math.max(0, Math.round((Number(trimStart) || 0) * 10) / 10);
  const rawEnd = trimEnd !== null && trimEnd !== undefined && trimEnd !== '' ? Number(trimEnd) : NaN;
  const e = Number.isFinite(rawEnd) && rawEnd > s + 0.1
    ? (dur > 0 ? Math.min(dur, Math.round(rawEnd * 10) / 10) : Math.round(rawEnd * 10) / 10)
    : null;
  return updateCanvasMedia(nodeId, {
    trimStart: dur > 0 ? Math.min(Math.max(0, dur - 0.1), s) : s,
    trimEnd: e,
    currentTime: dur > 0 ? Math.min(dur - 0.05, Math.max(s, target.media?.currentTime || 0)) : s
  });
}

function splitAudioNode(nodeId, splitTime) {
  const srcNode = node(nodeId);
  if (!srcNode || !isCanvasAudio(srcNode)) return null;
  const m = srcNode.media || normalizeCanvasMediaConfig({ mediaType: 'audio' });
  const dur = Number(m.duration) || 0;
  const start = Number(m.trimStart) || 0;
  const end = m.trimEnd !== null && m.trimEnd !== undefined ? Number(m.trimEnd) : (dur > 0 ? dur : 60);
  const sp = Math.round(Number(splitTime) * 10) / 10;
  if (!Number.isFinite(sp) || sp <= start + 0.2 || sp >= end - 0.2) return null;

  pushHistory();
  const baseTitle = (m.title || srcNode.title || 'Audio track').replace(/\s*\(\d+\)\s*$/, '').trim() || 'Audio track';
  const clipATitle = `${baseTitle} (1)`;
  const clipBTitle = `${baseTitle} (2)`;
  const newId = uid();
  const splitGroupId = m.splitGroupId || uid();
  const cutId = uid();
  const existingLinks = normalizeAudioSplitLinks(m.splitLinks);
  const clipALinks = existingLinks.filter(l => l.at < sp);
  const clipBLinks = existingLinks.filter(l => l.at > sp);
  clipALinks.push({ id: cutId, at: sp, targetId: newId, side: 'right' });
  clipBLinks.unshift({ id: cutId, at: sp, targetId: srcNode.id, side: 'left' });

  // Repoint neighboring clips that previously linked to srcNode for cuts that now live on Clip B
  for (const link of existingLinks) {
    if (link.at > sp) {
      const neighbor = node(link.targetId);
      if (neighbor && isCanvasAudio(neighbor) && Array.isArray(neighbor.media?.splitLinks)) {
        neighbor.media.splitLinks = neighbor.media.splitLinks.map(nl =>
          nl.id === link.id && nl.targetId === srcNode.id ? { ...nl, targetId: newId } : nl
        );
      }
    }
  }

  srcNode.media = normalizeCanvasMediaConfig({
    ...m,
    title: clipATitle,
    trimStart: start,
    trimEnd: sp,
    splitGroupId,
    splitLinks: clipALinks,
    currentTime: Math.min(sp, Math.max(start, Number(m.currentTime) || start))
  });
  srcNode.title = clipATitle;

  const pos = positions[srcNode.id] || { x: srcNode.x || 120, y: srcNode.y || 120, width: 320, height: 112 };
  const cloneStyle = srcNode.style ? structuredClone(srcNode.style) : undefined;
  const newNode = normalizeNode({
    id: newId,
    parent: srcNode.parent ?? null,
    nodeKind: 'media',
    title: clipBTitle,
    subtitle: '',
    x: Math.round((srcNode.x !== undefined ? srcNode.x : pos.x)),
    y: Math.round((srcNode.y !== undefined ? srcNode.y : pos.y) + (pos.height || 112) + 20),
    ...(srcNode.relX !== undefined ? { relX: srcNode.relX } : {}),
    ...(srcNode.relY !== undefined ? { relY: srcNode.relY + (pos.height || 112) + 16 } : {}),
    media: {
      ...structuredClone(m),
      title: clipBTitle,
      trimStart: sp,
      trimEnd: m.trimEnd !== null && m.trimEnd !== undefined ? end : null,
      splitGroupId,
      splitLinks: clipBLinks,
      currentTime: sp
    },
    ...(cloneStyle ? { style: cloneStyle } : {}),
    mapping: srcNode.mapping ? structuredClone(srcNode.mapping) : { mode: 'page', database: 'Workspace', location: 'auto' }
  });

  const idx = nodes.findIndex(item => item.id === srcNode.id);
  if (idx >= 0) nodes.splice(idx + 1, 0, newNode);
  else nodes.push(newNode);

  delete measuredHeights[srcNode.id];
  delete measuredHeights[newId];
  setSelection([newId], newId);
  layout();
  persist();
  render();
  return { first: srcNode, second: newNode };
}

function addCardToContainer(containerId, opts = {}) {
  const ctr = node(containerId);
  if (!ctr || !isCanvasContainer(ctr)) return null;
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  ctr.collapsed = false;
  const cfg = ctr.container || normalizeCanvasContainerConfig({});
  const newId = uid();
  const raw = {
    id: newId,
    parent: containerId,
    title: typeof opts.title === 'string' ? opts.title : 'New card',
    subtitle: typeof opts.subtitle === 'string' ? opts.subtitle : '',
    mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
  };
  if (cfg.layout === 'free') {
    const pad = cfg.pad || 14;
    if (Number.isFinite(Number(opts.relX)) && Number.isFinite(Number(opts.relY))) {
      raw.relX = Math.max(pad, Math.round(Number(opts.relX)));
      raw.relY = Math.max(CONTAINER_HEADER_H + pad, Math.round(Number(opts.relY)));
    } else {
      const existing = children(containerId);
      raw.relX = pad + (existing.length % 2) * 212;
      raw.relY = CONTAINER_HEADER_H + pad + Math.floor(existing.length / 2) * 86;
    }
  } else if (cfg.layout === 'grid') {
    const cols = Math.max(2, Math.min(4, Number(cfg.columns) || 2));
    const existing = children(containerId);
    const ctrPos = positions[containerId];
    const meta = ctrPos && ctrPos.gridMeta;
    const pad = (meta && meta.pad) || cfg.pad || 12;
    const gap = (meta && meta.gap) || cfg.gap || 12;
    const colW = (meta && meta.colW) || Math.max(210, Math.floor(((ctrPos ? ctrPos.width : 488) - pad * 2 - gap * (cols - 1)) / cols));
    // Materialize explicit columns on existing cards so adding never shifts another column
    existing.forEach((k, idx) => {
      if (k.gridSpan !== 'full' && !Number.isInteger(k.gridCol)) k.gridCol = idx % cols;
    });
    if (Number.isFinite(Number(opts.relX))) {
      const clickX = Number(opts.relX) + 95; // undo the -95 centering offset from dblclick
      raw.gridCol = Math.max(0, Math.min(cols - 1, Math.floor((clickX - pad) / (colW + gap))));
      if (Number.isFinite(Number(opts.relY))) {
        const clickY = Math.max(pad, Math.round(Number(opts.relY)));
        const colKids = existing.filter(k => k.gridCol === raw.gridCol);
        const lastKid = colKids[colKids.length - 1];
        const lastPos = lastKid && positions[lastKid.id];
        const tightY = (lastPos && ctrPos) ? (lastPos.y - ctrPos.y + lastPos.height + gap) : pad;
        if (clickY > tightY + 28) {
          raw.gridY = Math.round((clickY - pad) / 16) * 16 + pad;
        }
      }
    } else {
      // Pick the shortest column so + fills open space naturally
      const colBottoms = Array.from({ length: cols }, () => pad);
      existing.forEach(k => {
        const p = positions[k.id];
        const c = k.gridCol % cols;
        if (p && ctrPos) {
          colBottoms[c] = Math.max(colBottoms[c], (p.y - ctrPos.y) + p.height + gap);
        } else {
          colBottoms[c] += 80;
        }
      });
      let bestCol = 0;
      for (let c = 1; c < cols; c++) {
        if (colBottoms[c] < colBottoms[bestCol]) bestCol = c;
      }
      raw.gridCol = bestCol;
    }
  }
  const usePageBlock = opts.pageBlock !== undefined
    ? Boolean(opts.pageBlock)
    : (typeof isPageMode === 'function' && isPageMode() && (isSectionColumn(ctr) || isPageSection(ctr) || isPageRoot(ctr)));
  let carriedOpts = {};
  if (usePageBlock && opts.inheritStyle !== false) {
    const refBlk = findLastStyledBodyPageBlock(containerId);
    if (refBlk) carriedOpts = extractCarriedPageBlockOpts(refBlk, { carryLineType: false });
  }
  const mergedStyle = (carriedOpts.style || opts.style)
    ? { ...(carriedOpts.style || {}), ...(opts.style || {}) }
    : undefined;
  const created = usePageBlock
    ? makePageTextBlockNode({
        ...raw,
        role: opts.role === 'title' ? 'title' : 'line',
        title: typeof opts.title === 'string' ? opts.title : '',
        ...(mergedStyle ? { style: mergedStyle } : {})
      })
    : normalizeNode(raw);
  nodes.push(created);
  if (typeof applyDataBlockContainerDrop === 'function' && ctr) {
    applyDataBlockContainerDrop(nodes, [created], ctr);
  }
  setSelection([newId], newId);
  if (opts.edit !== false) {
    editingNodeId = newId;
    editingSubtitle = false;
    pendingEditPoint = null;
  }
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [newId], kind: 'unfold', duration: 240 } });
  return created;
}

function setContainerLayout(containerId, nextLayout, opts = {}) {
  const ctr = node(containerId);
  if (!ctr || !isCanvasContainer(ctr)) return false;
  const cfg = ctr.container || normalizeCanvasContainerConfig({});
  const resolvedLayout = VALID_CANVAS_CONTAINER_LAYOUTS.includes(nextLayout) ? nextLayout : cfg.layout;
  const nextCols = opts.columns !== undefined ? Math.max(2, Math.min(4, Math.round(Number(opts.columns) || 2))) : cfg.columns;
  if (resolvedLayout === cfg.layout && nextCols === cfg.columns && opts.variant === undefined) return false;
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  // Capture current child relative positions when switching into free layout so cards don't jump
  if (resolvedLayout === 'free' && cfg.layout !== 'free') {
    const ctrPos = positions[containerId];
    if (ctrPos) {
      children(containerId).forEach(ch => {
        const cp = positions[ch.id];
        if (cp) {
          ch.relX = Math.max(cfg.pad || 14, Math.round(cp.x - ctrPos.x));
          ch.relY = Math.max(CONTAINER_HEADER_H + (cfg.pad || 14), Math.round(cp.y - ctrPos.y));
        }
      });
    }
  } else if (resolvedLayout === 'grid') {
    children(containerId).forEach((ch, idx) => {
      if (cfg.layout !== 'grid' || !Number.isInteger(ch.gridCol)) {
        ch.gridCol = idx % nextCols;
        delete ch.gridY;
      } else if (ch.gridCol >= nextCols) {
        ch.gridCol = ch.gridCol % nextCols;
        delete ch.gridY;
      }
    });
  }
  cfg.layout = resolvedLayout;
  cfg.columns = nextCols;
  cfg.dividers = resolvedLayout === 'split';
  if (resolvedLayout === 'split') cfg.gap = Math.max(cfg.gap || 12, 22);
  else if (cfg.gap > 16) cfg.gap = 12;
  if (opts.variant && VALID_CANVAS_CONTAINER_VARIANTS.includes(opts.variant)) cfg.variant = opts.variant;
  ctr.container = normalizeCanvasContainerConfig(cfg);
  ctr.collapsed = false;
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 260 } });
  return true;
}

function toggleContainerCollapse(containerId) {
  const ctr = node(containerId);
  if (!ctr || !isCanvasContainer(ctr)) return false;
  const fromPositions = structuredClone(renderedPositions);
  const prevVisibleIds = new Set(Object.keys(fromPositions));
  pushHistory();
  ctr.collapsed = !ctr.collapsed;
  layout();
  const enteredIds = ctr.collapsed ? [] : Object.keys(positions).filter(nid => !prevVisibleIds.has(nid));
  persist();
  render({ branchTransition: { fromPositions, enteredIds, kind: ctr.collapsed ? 'fold' : 'unfold', duration: 240 } });
  return true;
}

function toggleCardGridSpan(cardId) {
  const target = node(cardId);
  if (!target || target.parent === null) return false;
  const ctr = node(target.parent);
  if (!ctr || !isCanvasContainer(ctr)) return false;
  const cfg = ctr.container || normalizeCanvasContainerConfig({});
  if (cfg.layout !== 'grid' && cfg.layout !== 'column') return false;
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();

  if (cfg.layout === 'column') {
    // Upgrade column container to 2-col Bento grid: keep every OTHER child full-width, make target single-column!
    const kids = children(ctr.id);
    kids.forEach(k => {
      if (k.id === target.id) {
        delete k.gridSpan;
        k.gridCol = 0;
        delete k.gridY;
      } else {
        k.gridSpan = 'full';
        delete k.gridCol;
        delete k.gridY;
      }
    });
    cfg.layout = 'grid';
    cfg.columns = 2;
    ctr.container = normalizeCanvasContainerConfig(cfg);
    toast('Card set to single column — drag cards beside it');
  } else {
    const cols = Math.max(2, Math.min(6, Number(cfg.columns) || 2));
    const kids = children(ctr.id);
    kids.forEach((k, idx) => {
      if (k.gridSpan !== 'full' && !Number.isInteger(k.gridCol)) k.gridCol = idx % cols;
    });
    if (target.gridSpan === 'full') {
      delete target.gridSpan;
      target.gridCol = 0;
      delete target.gridY;
      toast('Card fit to single column');
    } else {
      target.gridSpan = 'full';
      delete target.gridCol;
      delete target.gridY;
      toast('Card spans full container width');
    }
  }

  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 260 } });
  return true;
}

function ungroupContainer(containerId) {
  const ctr = node(containerId);
  if (!ctr || !isCanvasContainer(ctr) || isPageRoot(ctr)) return false;
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  const directKids = children(containerId);
  const parentId = ctr.parent || null;
  const parentCtr = parentId ? node(parentId) : null;
  const parentPos = parentId ? positions[parentId] : null;
  const removeIds = new Set([containerId]);
  const released = [];
  directKids.forEach(k => {
    if (isPageSection(ctr) && isSectionColumn(k)) {
      removeIds.add(k.id);
      children(k.id).forEach(sub => released.push(sub));
    } else {
      released.push(k);
    }
  });
  released.forEach(k => {
    const kp = positions[k.id];
    k.parent = parentId;
    delete k.gridCol;
    delete k.gridY;
    if (parentId === PAGE_ROOT_ID) k.gridSpan = 'full';
    else delete k.gridSpan;
    if (kp) {
      k.x = Math.round(kp.x);
      k.y = Math.round(kp.y);
      if (parentCtr && isCanvasContainer(parentCtr) && parentCtr.container?.layout === 'free' && parentPos) {
        k.relX = Math.max(14, Math.round(kp.x - parentPos.x));
        k.relY = Math.max(CONTAINER_HEADER_H + 14, Math.round(kp.y - parentPos.y));
      } else {
        delete k.relX;
        delete k.relY;
      }
    }
  });
  nodes = nodes.filter(n => !removeIds.has(n.id));
  const releasedIds = released.map(k => k.id);
  if (releasedIds.length) setSelection(releasedIds, releasedIds[0]);
  else clearSelection();
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 240 } });
  toast(releasedIds.length ? `Released ${releasedIds.length} card${releasedIds.length === 1 ? '' : 's'}` : 'Removed container');
  return true;
}

function preserveGridColBeforeDetach(list, dragSet, targetCtr = null) {
  const touchedGridCtrs = new Set();
  for (const item of list) {
    if (dragSet.has(item.id) && item.parent !== null) {
      const srcCtr = node(item.parent, list);
      if (srcCtr && isCanvasContainer(srcCtr) && srcCtr.container?.layout === 'grid') touchedGridCtrs.add(srcCtr.id);
    }
  }
  if (targetCtr && isCanvasContainer(targetCtr) && targetCtr.container?.layout === 'grid') touchedGridCtrs.add(targetCtr.id);
  for (const gid of touchedGridCtrs) {
    const gCtr = node(gid, list);
    const cols = Math.max(2, Math.min(6, Number(gCtr?.container?.columns) || 2));
    let bandIdx = 0;
    for (const item of list) {
      if (item.parent === gid) {
        if (item.gridSpan === 'full') {
          bandIdx = 0;
        } else {
          if (!Number.isInteger(item.gridCol)) item.gridCol = bandIdx % cols;
          else item.gridCol = Math.max(0, Math.min(5, item.gridCol));
          bandIdx++;
        }
      }
    }
  }
  return touchedGridCtrs;
}

function compactGridContainerBands(arr, touchedGridCtrs) {
  for (const gid of touchedGridCtrs) {
    const gCtr = node(gid, arr);
    if (!gCtr || !isCanvasContainer(gCtr) || gCtr.container?.layout !== 'grid') continue;
    const baseCols = Math.max(2, Math.min(6, Number(gCtr.container?.columns) || 2));
    const gKids = arr.filter(it => it.parent === gid);
    let bandColIdx = 0;
    let kIdx = 0;
    while (kIdx < gKids.length) {
      if (gKids[kIdx].gridSpan === 'full') {
        kIdx++;
        continue;
      }
      const run = [];
      while (kIdx < gKids.length && gKids[kIdx].gridSpan !== 'full') {
        run.push(gKids[kIdx]);
        kIdx++;
      }
      const usedCols = [...new Set(run.map(rk => Math.max(0, Math.min(5, Number(rk.gridCol) || 0))))].sort((a, b) => a - b);
      const maxUsed = usedCols.length ? usedCols[usedCols.length - 1] : 0;
      const wKey = String(bandColIdx);
      const curWeights = gCtr.container?.colWeights?.[wKey];
      if (usedCols.length > 0 && maxUsed >= baseCols && usedCols.length <= maxUsed) {
        const remap = new Map(usedCols.map((oldC, newC) => [oldC, newC]));
        run.forEach(rk => {
          rk.gridCol = remap.get(Math.max(0, Math.min(5, Number(rk.gridCol) || 0))) ?? 0;
        });
        if (Array.isArray(curWeights)) {
          const nextW = usedCols.map(oldC => curWeights[oldC] ?? 1);
          if (nextW.length >= 2) gCtr.container.colWeights[wKey] = nextW;
          else delete gCtr.container.colWeights[wKey];
        }
      } else if (Array.isArray(curWeights)) {
        const expectedCols = Math.max(baseCols, maxUsed + 1);
        if (curWeights.length !== expectedCols) {
          delete gCtr.container.colWeights[wKey];
        }
      }
      bandColIdx++;
    }
    if (gCtr.container?.colWeights && !Object.keys(gCtr.container.colWeights).length) {
      delete gCtr.container.colWeights;
    }
  }
  return arr;
}

function mediaNodeToCardBlockSpec(mediaNode, targetCardWidth = 260) {
  if (!mediaNode || !isCanvasMedia(mediaNode)) return null;
  const m = mediaNode.media || normalizeCanvasMediaConfig({});
  if (m.mediaType === 'audio') {
    return {
      kind: 'custom-block',
      blockKind: 'audio',
      label: 'Audio',
      mediaData: {
        src: m.src || '',
        url: m.url || '',
        title: m.title || '',
        caption: m.caption || '',
        navigator: m.navigator || 'bar',
        playStyle: m.playStyle || 'soft',
        playBtnBg: m.playBtnBg || '',
        playBtnColor: m.playBtnColor || '',
        playBtnAccent: m.playBtnAccent || '',
        navColor: m.navColor || '',
        navBgColor: m.navBgColor || '',
        navThumbColor: m.navThumbColor || '',
        vinylDiscColor: m.vinylDiscColor || '',
        vinylLabelColor: m.vinylLabelColor || '',
        coverSrc: m.coverSrc || '',
        liked: Boolean(m.liked),
        shuffle: Boolean(m.shuffle),
        repeat: Boolean(m.repeat),
        currentTime: m.currentTime || 0,
        duration: m.duration || 0,
        height: 108
      }
    };
  }
  if (m.mediaType === 'pdf' || m.mediaType === 'embed') {
    const label = m.title || m.caption || (m.mediaType === 'pdf' ? 'PDF Document' : 'Embedded Link');
    return {
      kind: 'custom-block',
      blockKind: 'textbox',
      label: m.mediaType === 'pdf' ? 'PDF' : 'Embed',
      mediaData: {
        text: `${label}${m.url ? `\n${m.url}` : ''}`
      }
    };
  }
  const isVideo = m.mediaType === 'video';
  const coverSrc = m.mediaType === 'gallery' ? (m.items?.[0]?.src || m.src || '') : (m.src || '');
  const ratioMap = { '16:9': 9 / 16, '4:3': 3 / 4, '1:1': 1, '4:5': 5 / 4 };
  const ratio = ratioMap[m.aspect] || (isVideo ? 9 / 16 : 0.62);
  const innerW = Math.max(180, (Number(targetCardWidth) || 260) - 28);
  const height = isVideo
    ? Math.max(110, Math.min(240, Math.round(innerW * ratio)))
    : Math.max(96, Math.min(240, Math.round(innerW * ratio)));
  return {
    kind: 'custom-block',
    blockKind: isVideo ? 'video' : 'image',
    label: isVideo ? 'Video' : 'Photo',
    mediaData: isVideo
      ? {
          url: m.url || '',
          embedUrl: m.embedUrl || '',
          isDirectVideo: Boolean(m.isDirectVideo),
          youtubeId: m.youtubeId || '',
          trim: m.trim ? { ...m.trim } : null,
          caption: m.caption || '',
          height
        }
      : {
          src: coverSrc,
          fit: m.fit === 'contain' ? 'contain' : 'cover',
          caption: m.caption || '',
          height
        }
  };
}

function applyMediaNodeDropToCard(list, dragIds, targetCardId, dropBlockIndex = -1, opts = {}) {
  if (!Array.isArray(list) || !Array.isArray(dragIds) || dragIds.length !== 1) return null;
  const mediaId = dragIds[0];
  const srcMedia = node(mediaId, list);
  const srcTarget = node(targetCardId, list);
  if (!srcMedia || !isCanvasMedia(srcMedia)) return null;
  if (!srcTarget || isCanvasContainer(srcTarget) || isCanvasMedia(srcTarget) || isPageRoot(srcTarget) || isPageTextBlock(srcTarget)) return null;
  if (srcMedia.id === srcTarget.id) return null;

  const next = structuredClone(list);
  const clonedMedia = node(srcMedia.id, next);
  const clonedTarget = node(srcTarget.id, next);
  const spec = mediaNodeToCardBlockSpec(clonedMedia, opts.targetWidth || 260);
  if (!clonedMedia || !clonedTarget || !spec) return null;

  const touchedGridCtrs = preserveGridColBeforeDetach(next, new Set([clonedMedia.id]), null);
  insertCardItem(clonedTarget, spec, dropBlockIndex, Boolean(opts.preview));
  const out = next.filter(it => it.id !== clonedMedia.id);
  return compactGridContainerBands(out, touchedGridCtrs);
}

function pageTextNodeToCardBlockSpec(pageNode) {
  if (!pageNode || !isPageTextBlock(pageNode)) return null;
  const st = pageNode.style || {};
  const rawHtml = typeof pageNode.titleHtml === 'string' && pageNode.titleHtml.trim() ? pageNode.titleHtml : '';
  const rawText = typeof pageNode.title === 'string' ? pageNode.title : '';
  let styledHtml = rawHtml;
  if (!styledHtml && rawText) {
    const inlineParts = [];
    if (st.font && FONT_MAP[st.font]) inlineParts.push(`font-family:${FONT_MAP[st.font].stack}`);
    if (st.size) inlineParts.push(`font-size:${st.size}px`);
    if (st.fontWeight && st.fontWeight >= 600) inlineParts.push(`font-weight:${st.fontWeight}`);
    else if (st.bold) inlineParts.push('font-weight:bold');
    if (st.italic) inlineParts.push('font-style:italic');
    const deco = [];
    if (st.underline) deco.push('underline');
    if (st.strike) deco.push('line-through');
    if (deco.length) inlineParts.push(`text-decoration-line:${deco.join(' ')}`);
    if (st.textColor) inlineParts.push(`color:${st.textColor}`);
    if (inlineParts.length) {
      styledHtml = `<span style="${inlineParts.join(';')}">${escapeHTML(rawText)}</span>`;
    }
  }
  return {
    kind: 'custom-block',
    blockKind: 'paragraph',
    mediaData: {
      text: rawText,
      html: styledHtml,
      lineType: pageNode.lineType || 'text',
      done: Boolean(pageNode.done),
      blockAlign: st.align || ''
    }
  };
}

function absorbPageBlockIntoCard(list, dragIds, targetCardId, dropBlockIndex = -1, opts = {}) {
  if (!Array.isArray(list) || !Array.isArray(dragIds) || !dragIds.length) return null;
  const srcTarget = node(targetCardId, list);
  if (!srcTarget || isCanvasContainer(srcTarget) || isCanvasMedia(srcTarget) || isPageRoot(srcTarget) || isPageTextBlock(srcTarget)) return null;
  const dragNodes = dragIds.map(id => node(id, list)).filter(n => n && isPageTextBlock(n));
  if (!dragNodes.length || dragNodes.length !== dragIds.length) return null;
  if (dragIds.includes(srcTarget.id)) return null;

  const next = structuredClone(list);
  const clonedTarget = node(srcTarget.id, next);
  if (!clonedTarget) return null;

  const dragSet = new Set(dragIds);
  const touchedGridCtrs = preserveGridColBeforeDetach(next, dragSet, null);
  let anchor = dropBlockIndex;
  for (const did of dragIds) {
    const clonedPage = node(did, next);
    const spec = pageTextNodeToCardBlockSpec(clonedPage);
    if (!spec) return null;
    const insertedId = insertCardItem(clonedTarget, spec, anchor, Boolean(opts.preview));
    if (insertedId) {
      anchor = { anchorKey: insertedId, mode: 'below' };
    }
  }
  const out = next.filter(it => !dragSet.has(it.id));
  return compactGridContainerBands(out, touchedGridCtrs);
}

function canDropNodeIntoTableCell(n) {
  if (!n || typeof n !== 'object') return false;
  if (isCanvasContainer(n) || isPageRoot(n)) return false;
  if (typeof isStandaloneTable === 'function' && isStandaloneTable(n)) return false;
  return true;
}

function expandTableForCellItemWidth(targetNode, tbl, colIdx, itemWidth) {
  if (!targetNode || !tbl || !Array.isArray(tbl.rows) || !tbl.rows[0]) return;
  const colCount = tbl.rows[0].length;
  if (colCount <= 0 || colIdx < 0 || colIdx >= colCount) return;
  const reqW = Number.isFinite(Number(itemWidth)) && Number(itemWidth) > 0
    ? Math.min(740, Math.round(Number(itemWidth)) + 16)
    : 0;
  if (!reqW) return;
  const curTblW = Math.max(
    targetNode.style?.customWidth || 0,
    (typeof positions !== 'undefined' && positions[targetNode.id]?.width) || 0,
    tableCellItemsMinWidth(tbl) || 0,
    colCount * 110
  );
  const pcts = Array.isArray(tbl.colWidths) && tbl.colWidths.length === colCount
    ? tbl.colWidths.map(v => Math.max(8, Number(v) || (100 / colCount)))
    : Array.from({ length: colCount }, () => 100 / colCount);
  const pctSum = pcts.reduce((a, b) => a + b, 0) || 100;
  const colPx = pcts.map(p => (curTblW * p) / pctSum);
  if (colPx[colIdx] < reqW) {
    colPx[colIdx] = reqW;
    const totalPx = colPx.reduce((a, b) => a + b, 0);
    const clampedTotal = Math.min(1200, Math.max(curTblW, Math.round(totalPx)));
    tbl.colWidths = colPx.map(px => Math.round((px / totalPx) * 1000) / 10);
    targetNode.style = targetNode.style || {};
    targetNode.style.customWidth = clampedTotal;
  }
}

function mediaNodeToTableCellItem(mediaNode, mediaSize = null) {
  if (!mediaNode || !isCanvasMedia(mediaNode)) return null;
  const m = normalizeCanvasMediaConfig(mediaNode.media || {});
  const kind = VALID_TABLE_CELL_ITEM_KINDS.includes(m.mediaType) ? m.mediaType : 'image';
  const rawStyle = sanitizeTableCellItemNodeStyle(mediaNode.style);
  const wSrc = mediaNode.style?.customWidth || mediaSize?.width || (typeof positions !== 'undefined' && positions[mediaNode.id]?.width) || null;
  const hSrc = mediaNode.style?.customHeight || mediaSize?.height || (typeof positions !== 'undefined' && positions[mediaNode.id]?.height) || null;
  const raw = {
    ...structuredClone(m),
    id: `tci_${Math.random().toString(36).slice(2, 9)}`,
    kind,
    mediaType: kind
  };
  if (wSrc && Number.isFinite(Number(wSrc)) && Number(wSrc) > 0) raw.width = Math.round(Number(wSrc));
  if (hSrc && Number.isFinite(Number(hSrc)) && Number(hSrc) > 0) raw.height = Math.round(Number(hSrc));
  if (rawStyle) raw.nodeStyle = rawStyle;
  if (kind === 'audio' && !raw.title && mediaNode.title && mediaNode.title !== 'Audio') {
    raw.title = mediaNode.title;
  }
  if ((kind === 'pdf' || kind === 'embed') && !raw.title && mediaNode.title) {
    raw.title = mediaNode.title;
  }
  return normalizeTableCellItem(raw);
}

function cardNodeToTableCellItem(cardNode, cardSize = null) {
  if (!cardNode || !canDropNodeIntoTableCell(cardNode) || isCanvasMedia(cardNode)) return null;
  const eff = typeof effectiveStyle === 'function' ? effectiveStyle(cardNode) : (cardNode.style || {});
  const rawStyle = sanitizeTableCellItemNodeStyle({
    ...eff,
    ...(cardNode.style || {})
  });
  const wSrc = cardNode.style?.customWidth || cardSize?.width || (typeof positions !== 'undefined' && positions[cardNode.id]?.width) || 220;
  const hSrc = cardNode.style?.customHeight || cardSize?.height || (typeof positions !== 'undefined' && positions[cardNode.id]?.height) || 84;
  const snap = sanitizeTableCellCardSnapshot({
    ...cardNode,
    style: rawStyle || cardNode.style || {}
  });
  const raw = {
    id: `tci_${Math.random().toString(36).slice(2, 9)}`,
    kind: 'card',
    title: cardNode.title || 'Card',
    width: Math.round(Number(wSrc)),
    height: Math.round(Number(hSrc)),
    nodeStyle: rawStyle || undefined,
    cardSnapshot: snap
  };
  return normalizeTableCellItem(raw);
}

function nodeToTableCellItem(srcNode, nodeSizeObj = null) {
  if (!srcNode || !canDropNodeIntoTableCell(srcNode)) return null;
  if (isCanvasMedia(srcNode)) return mediaNodeToTableCellItem(srcNode, nodeSizeObj);
  return cardNodeToTableCellItem(srcNode, nodeSizeObj);
}

function tableCellItemToCanvasMedia(item) {
  if (!item || typeof item !== 'object' || item.kind === 'card') return null;
  const kind = VALID_TABLE_CELL_ITEM_KINDS.includes(item.kind) ? item.kind : (VALID_MEDIA_TYPES.includes(item.mediaType) ? item.mediaType : 'image');
  const cloned = structuredClone(item);
  delete cloned.id;
  delete cloned.kind;
  delete cloned.width;
  delete cloned.height;
  delete cloned.nodeStyle;
  return normalizeCanvasMediaConfig({ ...cloned, mediaType: kind });
}

function applyMediaNodeDropToTableCell(list, dragIds, targetNodeId, tableKey, row, col, opts = {}) {
  if (!Array.isArray(list) || !Array.isArray(dragIds) || dragIds.length !== 1) return null;
  const mediaId = dragIds[0];
  const srcMedia = node(mediaId, list);
  const srcTarget = node(targetNodeId, list);
  if (!srcMedia || !canDropNodeIntoTableCell(srcMedia) || !srcTarget || srcMedia.id === srcTarget.id) return null;
  const srcTbl = getNodeTableByKey(srcTarget, tableKey);
  if (!srcTbl || !Array.isArray(srcTbl.rows) || row < 0 || row >= srcTbl.rows.length) return null;
  const colCount = srcTbl.rows[0]?.length || 0;
  if (col < 0 || col >= colCount) return null;

  const next = structuredClone(list);
  const clonedMedia = node(srcMedia.id, next);
  const clonedTarget = node(targetNodeId, next);
  const clonedTbl = getNodeTableByKey(clonedTarget, tableKey);
  const cellItem = nodeToTableCellItem(clonedMedia, opts.mediaSize || null);
  if (!clonedMedia || !clonedTarget || !clonedTbl || !cellItem) return null;
  if (opts && opts.outMeta && typeof opts.outMeta === 'object') {
    opts.outMeta.itemId = cellItem.id;
    opts.outMeta.kind = cellItem.kind;
  }

  const touchedGridCtrs = preserveGridColBeforeDetach(next, new Set([clonedMedia.id]), null);
  clonedTbl.cellItems = clonedTbl.cellItems && typeof clonedTbl.cellItems === 'object' ? clonedTbl.cellItems : {};
  const key = `${row}:${col}`;
  clonedTbl.cellItems[key] = Array.isArray(clonedTbl.cellItems[key]) ? [...clonedTbl.cellItems[key], cellItem] : [cellItem];
  if (clonedTarget.style) {
    delete clonedTarget.style.customHeight;
  }
  expandTableForCellItemWidth(clonedTarget, clonedTbl, col, cellItem.width);
  if (clonedTarget.style) {
    const minW = tableCellItemsMinWidth(clonedTbl);
    if (minW && clonedTarget.style.customWidth && clonedTarget.style.customWidth < minW) {
      clonedTarget.style.customWidth = minW;
    }
  }
  normalizeNode(clonedTarget);
  const out = next.filter(it => it.id !== clonedMedia.id);
  return compactGridContainerBands(out, touchedGridCtrs);
}

function insertItemIntoTableCell(nodeId, tableKey, row, col, rawItem, opts = {}) {
  const target = node(nodeId);
  const tbl = getNodeTableByKey(target, tableKey);
  if (!target || !tbl || !Array.isArray(tbl.rows) || row < 0 || row >= tbl.rows.length) return null;
  const colCount = tbl.rows[0]?.length || 0;
  if (col < 0 || col >= colCount) return null;
  const item = normalizeTableCellItem(rawItem);
  if (!item) return null;
  if (!opts.skipHistory) pushHistory();
  tbl.cellItems = tbl.cellItems && typeof tbl.cellItems === 'object' ? tbl.cellItems : {};
  const key = `${row}:${col}`;
  tbl.cellItems[key] = Array.isArray(tbl.cellItems[key]) ? [...tbl.cellItems[key], item] : [item];
  if (target.style) {
    delete target.style.customHeight;
  }
  expandTableForCellItemWidth(target, tbl, col, item.width);
  if (target.style) {
    const minW = tableCellItemsMinWidth(tbl);
    if (minW && target.style.customWidth && target.style.customWidth < minW) {
      target.style.customWidth = minW;
    }
  }
  normalizeNode(target);
  delete measuredHeights[nodeId];
  layout();
  if (!opts.silent) persist();
  render();
  return item;
}

function findTableCellItemEntry(itemId) {
  if (!itemId) return null;
  for (const n of nodes) {
    if (n.table && n.table.cellItems) {
      for (const [cellKey, list] of Object.entries(n.table.cellItems)) {
        if (!Array.isArray(list)) continue;
        const idx = list.findIndex(it => it && it.id === itemId);
        if (idx >= 0) {
          const [r, c] = cellKey.split(':').map(Number);
          return { node: n, tbl: n.table, tableKey: 'table', row: r, col: c, cellKey, idx, item: list[idx] };
        }
      }
    }
    if (Array.isArray(n.blocks)) {
      for (const blk of n.blocks) {
        if (blk && blk.kind === 'table' && blk.table && blk.table.cellItems) {
          for (const [cellKey, list] of Object.entries(blk.table.cellItems)) {
            if (!Array.isArray(list)) continue;
            const idx = list.findIndex(it => it && it.id === itemId);
            if (idx >= 0) {
              const [r, c] = cellKey.split(':').map(Number);
              return { node: n, tbl: blk.table, tableKey: blk.id, row: r, col: c, cellKey, idx, item: list[idx] };
            }
          }
        }
      }
    }
  }
  return null;
}

function updateTableCellItem(itemId, patch = {}, opts = {}) {
  const entry = findTableCellItemEntry(itemId);
  if (!entry) return false;
  if (!opts.skipHistory) pushHistory();
  const nextPatch = { ...patch };
  if (entry.item.kind === 'audio') {
    if (nextPatch.navigator !== undefined && nextPatch.navEnabled === undefined) {
      nextPatch.navEnabled = nextPatch.navigator !== 'none';
      if (nextPatch.navigator !== 'none' && nextPatch.lastNavigator === undefined) {
        nextPatch.lastNavigator = nextPatch.navigator;
      }
    }
    const prevTracks = Array.isArray(nextPatch.tracks) ? nextPatch.tracks : (entry.item.tracks || []);
    if (prevTracks.length) {
      const nextIdx = nextPatch.activeTrackIndex !== undefined
        ? Math.max(0, Math.min(prevTracks.length - 1, Math.round(Number(nextPatch.activeTrackIndex) || 0)))
        : Math.max(0, Math.min(prevTracks.length - 1, Math.round(Number(entry.item.activeTrackIndex) || 0)));
      const cloned = prevTracks.map(t => ({ ...t }));
      const curTrk = cloned[nextIdx];
      if (nextPatch.activeTrackIndex !== undefined && nextPatch.src === undefined && curTrk) {
        nextPatch.src = curTrk.src || '';
        nextPatch.url = curTrk.url || '';
        nextPatch.title = curTrk.title || '';
        nextPatch.artist = curTrk.artist || '';
        nextPatch.coverSrc = curTrk.coverSrc || '';
        nextPatch.duration = curTrk.duration || 0;
      } else if (curTrk && (nextPatch.title !== undefined || nextPatch.artist !== undefined || nextPatch.coverSrc !== undefined || nextPatch.src !== undefined)) {
        if (nextPatch.title !== undefined) curTrk.title = nextPatch.title;
        if (nextPatch.artist !== undefined) curTrk.artist = nextPatch.artist;
        if (nextPatch.coverSrc !== undefined) curTrk.coverSrc = nextPatch.coverSrc;
        if (nextPatch.src !== undefined) curTrk.src = nextPatch.src;
        if (nextPatch.duration !== undefined) curTrk.duration = nextPatch.duration;
        nextPatch.tracks = cloned;
      }
    }
  }
  const updated = normalizeTableCellItem({ ...entry.item, ...nextPatch, id: entry.item.id, kind: entry.item.kind });
  if (!updated) return false;
  entry.tbl.cellItems[entry.cellKey][entry.idx] = updated;
  if (updated.width) {
    expandTableForCellItemWidth(entry.node, entry.tbl, entry.col, updated.width);
  }
  if (entry.node.style) delete entry.node.style.customHeight;
  normalizeNode(entry.node);
  delete measuredHeights[entry.node.id];
  layout();
  if (!opts.silent) persist();
  render();
  return true;
}

function removeTableCellItem(nodeId, tableKey, row, col, itemId, opts = {}) {
  const target = node(nodeId);
  const tbl = getNodeTableByKey(target, tableKey);
  if (!target || !tbl || !tbl.cellItems) return false;
  const key = `${row}:${col}`;
  const list = tbl.cellItems[key];
  if (!Array.isArray(list)) return false;
  const idx = list.findIndex(it => it && it.id === itemId);
  if (idx < 0) return false;
  if (!opts.skipHistory) pushHistory();
  list.splice(idx, 1);
  if (!list.length) delete tbl.cellItems[key];
  if (!Object.keys(tbl.cellItems).length) delete tbl.cellItems;
  if (target.style) delete target.style.customHeight;
  normalizeNode(target);
  delete measuredHeights[nodeId];
  layout();
  if (!opts.silent) persist();
  render();
  return true;
}

function moveTableCellItem(itemId, toNodeId, toTableKey, toRow, toCol, opts = {}) {
  const from = findTableCellItemEntry(itemId);
  const toNode = node(toNodeId);
  const toTbl = getNodeTableByKey(toNode, toTableKey);
  if (!from || !toNode || !toTbl || !Array.isArray(toTbl.rows)) return false;
  if (toRow < 0 || toRow >= toTbl.rows.length || toCol < 0 || toCol >= (toTbl.rows[0]?.length || 0)) return false;
  const toKey = `${toRow}:${toCol}`;
  if (from.node.id === toNodeId && from.tableKey === toTableKey && from.cellKey === toKey) return false;
  if (!opts.skipHistory) pushHistory();
  const [moved] = from.tbl.cellItems[from.cellKey].splice(from.idx, 1);
  if (!from.tbl.cellItems[from.cellKey].length) delete from.tbl.cellItems[from.cellKey];
  if (!Object.keys(from.tbl.cellItems).length) delete from.tbl.cellItems;
  toTbl.cellItems = toTbl.cellItems && typeof toTbl.cellItems === 'object' ? toTbl.cellItems : {};
  toTbl.cellItems[toKey] = Array.isArray(toTbl.cellItems[toKey]) ? [...toTbl.cellItems[toKey], moved] : [moved];
  if (from.node.style) delete from.node.style.customHeight;
  if (toNode.style) delete toNode.style.customHeight;
  expandTableForCellItemWidth(toNode, toTbl, toCol, moved.width);
  if (toNode.style) {
    const minW = tableCellItemsMinWidth(toTbl);
    if (minW && toNode.style.customWidth && toNode.style.customWidth < minW) {
      toNode.style.customWidth = minW;
    }
  }
  normalizeNode(from.node);
  if (toNode.id !== from.node.id) normalizeNode(toNode);
  delete measuredHeights[from.node.id];
  delete measuredHeights[toNode.id];
  layout();
  if (!opts.silent) persist();
  render();
  return true;
}

function popOutTableCellItem(itemId, worldX, worldY, opts = {}) {
  const from = findTableCellItemEntry(itemId);
  if (!from) return null;
  const isCardItem = from.item.kind === 'card';
  const mediaCfg = isCardItem ? null : tableCellItemToCanvasMedia(from.item);
  if (!isCardItem && !mediaCfg) return null;
  if (!opts.skipHistory) pushHistory();
  const [removed] = from.tbl.cellItems[from.cellKey].splice(from.idx, 1);
  if (!from.tbl.cellItems[from.cellKey].length) delete from.tbl.cellItems[from.cellKey];
  if (!Object.keys(from.tbl.cellItems).length) delete from.tbl.cellItems;
  if (from.node.style) delete from.node.style.customHeight;
  normalizeNode(from.node);
  delete measuredHeights[from.node.id];
  const srcPos = positions[from.node.id] || { x: 200, y: 160, width: 320, height: 180 };
  const tx = Number.isFinite(Number(worldX)) ? Math.round(Number(worldX)) : Math.round(srcPos.x + srcPos.width + 36);
  const ty = Number.isFinite(Number(worldY)) ? Math.round(Number(worldY)) : Math.round(srcPos.y);
  const restoredStyle = sanitizeTableCellItemNodeStyle(removed.nodeStyle || removed.cardSnapshot?.style) || {};
  if (removed.width) restoredStyle.customWidth = removed.width;
  if (removed.height) restoredStyle.customHeight = removed.height;
  let created = null;
  if (isCardItem) {
    const snap = removed.cardSnapshot ? structuredClone(removed.cardSnapshot) : {};
    const newId = `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    created = {
      id: newId,
      parent: null,
      title: snap.title || removed.title || 'Card',
      ...(snap.titleHtml ? { titleHtml: snap.titleHtml } : {}),
      subtitle: snap.subtitle || '',
      ...(snap.subtitleHtml ? { subtitleHtml: snap.subtitleHtml } : {}),
      ...(snap.content ? { content: snap.content } : {}),
      ...(Array.isArray(snap.blocks) && snap.blocks.length ? { blocks: snap.blocks } : {}),
      ...(Array.isArray(snap.rows) && snap.rows.length ? { rows: snap.rows } : {}),
      ...(Array.isArray(snap.attachments) && snap.attachments.length ? { attachments: snap.attachments } : {}),
      ...(snap.pageBlock ? { pageBlock: true } : {}),
      ...(snap.pageBlockRole ? { pageBlockRole: snap.pageBlockRole } : {}),
      ...(snap.lineType ? { lineType: snap.lineType } : {}),
      ...(snap.done ? { done: true } : {}),
      freePos: { x: tx, y: ty },
      style: restoredStyle
    };
    normalizeNode(created);
    nodes.push(created);
    delete measuredHeights[created.id];
  } else {
    created = addFreeformMedia(mediaCfg, tx, ty, { ensureVisible: false, style: Object.keys(restoredStyle).length ? restoredStyle : undefined });
    if (created) {
      if (removed.title) created.title = removed.title;
      if (Object.keys(restoredStyle).length) {
        created.style = { ...(created.style || {}), ...restoredStyle };
        normalizeNode(created);
      }
      delete measuredHeights[created.id];
    }
  }
  layout();
  if (!opts.silent) persist();
  render();
  return created;
}

function applyFreeformContainerDrop(list, dragIds, targetContainerId, insertIndex = -1, freeCoordsMap = null, gridTarget = null) {
  if (!Array.isArray(list) || !Array.isArray(dragIds) || !dragIds.length) return null;
  const dragSet = new Set(dragIds);
  let targetCtr = null;
  if (targetContainerId !== null) {
    targetCtr = node(targetContainerId, list);
    if (!targetCtr || !isCanvasContainer(targetCtr)) return null;
    for (const did of dragIds) {
      if (did === targetContainerId || isDescendantIn(list, targetContainerId, did)) return null;
    }
  }

  const next = list.map(item => ({ ...item, ...(item.container ? { container: { ...item.container } } : {}) }));
  targetCtr = targetContainerId !== null ? node(targetContainerId, next) : null;

  // Support promoting a column container into a 2-col Bento grid when dropping a card side-by-side next to an existing card
  if (gridTarget && gridTarget.promoteColumnToGrid && targetCtr && targetCtr.container?.layout === 'column' && !isSectionColumn(targetCtr)) {
    const partnerId = gridTarget.sidePartnerId;
    const partnerCol = gridTarget.sidePartnerCol ?? 0;
    for (const item of next) {
      if (item.parent === targetCtr.id && !dragSet.has(item.id)) {
        if (item.id === partnerId) {
          delete item.gridSpan;
          item.gridCol = partnerCol;
          delete item.gridY;
        } else {
          item.gridSpan = 'full';
          delete item.gridCol;
          delete item.gridY;
        }
      }
    }
    targetCtr.container = normalizeCanvasContainerConfig({ ...targetCtr.container, layout: 'grid', columns: 2 });
  }

  // Support splitting an existing full-width item inside a grid container into a side-by-side band
  if (gridTarget && gridTarget.makePartnerCol && targetCtr && targetCtr.container?.layout === 'grid') {
    const pNode = node(gridTarget.makePartnerCol.id, next);
    if (pNode && pNode.parent === targetCtr.id && !dragSet.has(pNode.id)) {
      delete pNode.gridSpan;
      pNode.gridCol = Math.max(0, Math.min(5, Math.floor(Number(gridTarget.makePartnerCol.col) || 0)));
      delete pNode.gridY;
    }
  }

  // Before detaching dragged items, preserve explicit gridCol on siblings of any grid containers they leave or enter
  const touchedGridCtrs = preserveGridColBeforeDetach(next, dragSet, targetCtr);

  const draggedItems = [];
  const remaining = [];
  for (const item of next) {
    if (dragSet.has(item.id)) draggedItems.push(item);
    else remaining.push(item);
  }
  if (!draggedItems.length) return null;

  const isGridDrop = Boolean(gridTarget && targetCtr && targetCtr.container?.layout === 'grid');
  if (isGridDrop && gridTarget.insertNewCol) {
    const newCol = Math.max(0, Math.min(5, Math.floor(Number(gridTarget.gridCol) || 0)));
    const sibsInTarget = remaining.filter(it => it.parent === targetContainerId);
    const bStart = Number.isInteger(gridTarget.bandStartSibIdx) ? gridTarget.bandStartSibIdx : 0;
    const bEnd = Number.isInteger(gridTarget.bandEndSibIdx) ? gridTarget.bandEndSibIdx : sibsInTarget.length;
    for (let si = Math.max(0, bStart); si < Math.min(sibsInTarget.length, bEnd); si++) {
      const sib = sibsInTarget[si];
      if (sib.gridSpan !== 'full' && Number.isInteger(sib.gridCol) && sib.gridCol >= newCol) {
        sib.gridCol = Math.min(5, sib.gridCol + 1);
      }
    }
    const colBandIdx = gridTarget.colBandIdx;
    if (Number.isInteger(colBandIdx) && targetCtr.container?.colWeights?.[String(colBandIdx)]) {
      const wArr = [...targetCtr.container.colWeights[String(colBandIdx)]];
      if (wArr.length < 6) {
        wArr.splice(Math.min(wArr.length, newCol), 0, 1);
        targetCtr.container.colWeights[String(colBandIdx)] = wArr;
      }
    }
  }

  draggedItems.forEach((item, idx) => {
    item.parent = targetContainerId;
    if (isGridDrop) {
      delete item.relX;
      delete item.relY;
      if (gridTarget.gridSpan === 'full') {
        item.gridSpan = 'full';
        delete item.gridCol;
        delete item.gridY;
      } else {
        delete item.gridSpan;
        item.gridCol = Math.max(0, Math.min(5, Math.floor(Number(gridTarget.gridCol) || 0)));
        if (idx === 0 && Number.isFinite(Number(gridTarget.gridY))) {
          item.gridY = Math.max(0, Math.round(Number(gridTarget.gridY)));
        } else {
          delete item.gridY;
        }
      }
    } else {
      delete item.gridCol;
      delete item.gridY;
      delete item.gridSpan;
      if (freeCoordsMap && freeCoordsMap[item.id]) {
        const fc = freeCoordsMap[item.id];
        if (targetContainerId === null) {
          if (Number.isFinite(fc.x)) item.x = Math.round(fc.x);
          if (Number.isFinite(fc.y)) item.y = Math.round(fc.y);
          delete item.relX;
          delete item.relY;
        } else {
          if (Number.isFinite(fc.relX)) item.relX = Math.round(fc.relX);
          if (Number.isFinite(fc.relY)) item.relY = Math.round(fc.relY);
        }
      } else if (targetContainerId !== null) {
        delete item.relX;
        delete item.relY;
      }
    }
  });

  if (typeof applyDataBlockContainerDrop === 'function' && targetCtr) {
    applyDataBlockContainerDrop(next, draggedItems, targetCtr);
  }

  function compactTouchedGridBands(arr) {
    return compactGridContainerBands(arr, touchedGridCtrs);
  }

  if (targetContainerId === null) {
    return compactTouchedGridBands([...remaining, ...draggedItems]);
  }

  if (isGridDrop) {
    const siblingIndices = [];
    remaining.forEach((item, idx) => {
      if (item.parent === targetContainerId) siblingIndices.push(idx);
    });
    if (!siblingIndices.length) {
      return compactTouchedGridBands([...remaining, ...draggedItems]);
    }
    // Band-aware insertion index into the container's ordered children list
    if (Number.isInteger(gridTarget.insertSibIdx)) {
      const clamped = Math.max(0, Math.min(siblingIndices.length, gridTarget.insertSibIdx));
      const arrayInsertAt = clamped < siblingIndices.length
        ? siblingIndices[clamped]
        : (siblingIndices[siblingIndices.length - 1] + 1);
      remaining.splice(arrayInsertAt, 0, ...draggedItems);
      return compactTouchedGridBands(remaining);
    }
    // Fallback: column-relative insertion across the whole container
    const colIndices = [];
    remaining.forEach((item, idx) => {
      if (item.parent === targetContainerId && item.gridSpan !== 'full' && item.gridCol === gridTarget.gridCol) {
        colIndices.push(idx);
      }
    });
    if (!colIndices.length) {
      remaining.splice(siblingIndices[siblingIndices.length - 1] + 1, 0, ...draggedItems);
      return compactTouchedGridBands(remaining);
    }
    const clamped = Math.max(0, Math.min(colIndices.length, gridTarget.insertColIdx ?? colIndices.length));
    const arrayInsertAt = clamped < colIndices.length
      ? colIndices[clamped]
      : (colIndices[colIndices.length - 1] + 1);
    remaining.splice(arrayInsertAt, 0, ...draggedItems);
    return compactTouchedGridBands(remaining);
  }

  if (insertIndex < 0) {
    return compactTouchedGridBands([...remaining, ...draggedItems]);
  }

  const siblingIndices = [];
  remaining.forEach((item, idx) => {
    if (item.parent === targetContainerId) siblingIndices.push(idx);
  });

  if (!siblingIndices.length) {
    return [...remaining, ...draggedItems];
  }
  const clamped = Math.max(0, Math.min(siblingIndices.length, insertIndex));
  const arrayInsertAt = clamped < siblingIndices.length
    ? siblingIndices[clamped]
    : (siblingIndices[siblingIndices.length - 1] + 1);
  remaining.splice(arrayInsertAt, 0, ...draggedItems);
  return remaining;
}

function addChild(parentId) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return;
  if (isFreeformMode()) return;
  const parent = node(parentId) || rootNode();
  if (!parent) return;
  const fromPositions = structuredClone(renderedPositions);
  const prevVisibleIds = new Set(Object.keys(fromPositions));
  pushHistory();
  parent.collapsed = false;
  const newId = uid();
  const created = normalizeNode({
    id: newId,
    parent: parent.id,
    title: 'New idea',
    mapping: { ...parent.mapping, location: 'auto' },
    ...(parent.childConnector ? { style: { ...parent.childConnector } } : {})
  });
  nodes.push(created);
  setSelection([newId], newId);
  editingNodeId = newId;
  editingSubtitle = false;
  pendingEditPoint = null;
  layout();
  const enteredIds = Object.keys(positions).filter(id => !prevVisibleIds.has(id));
  if (!enteredIds.includes(newId)) enteredIds.push(newId);
  persist();
  render({
    branchTransition: {
      fromPositions,
      enteredIds,
      originId: parent.id,
      pulseId: parent.id,
      kind: 'child',
      duration: 360
    }
  });
  ensureVisible(newId, { smooth: true, duration: 360 });
}

function addSibling(siblingId) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return;
  if (isFreeformMode()) return;
  const sib = node(siblingId);
  const r = rootNode();
  if (!sib || sib.parent === null) {
    if (sib || r) addChild(sib ? sib.id : r.id);
    return;
  }
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  const newId = uid();
  const parent = node(sib.parent);
  const created = normalizeNode({
    id: newId,
    parent: sib.parent,
    title: 'New idea',
    mapping: { ...sib.mapping },
    ...(parent && parent.childConnector ? { style: { ...parent.childConnector } } : {})
  });
  const idx = nodes.findIndex(n => n.id === sib.id);
  nodes.splice(idx + 1, 0, created);
  setSelection([newId], newId);
  editingNodeId = newId;
  editingSubtitle = false;
  pendingEditPoint = null;
  layout();
  persist();
  render({
    branchTransition: {
      fromPositions,
      enteredIds: [newId],
      originId: sib.id,
      pulseId: sib.id,
      kind: 'sibling',
      duration: 350
    }
  });
  ensureVisible(newId, { smooth: true, duration: 350 });
}

function deleteNode(id, opts = {}) {
  const freeform = isFreeformMode();
  const inPage = isPageMode();
  const pageRoot = inPage ? getPageRoot() : null;
  const archiveUnplaced = Boolean(opts && opts.archiveToUnplaced);
  const selList = activeSelectedIds();
  if (selList.length > 1 && (!id || selList.includes(id))) {
    const deletable = selList.map(nid => node(nid)).filter(n => n && !isPageRoot(n) && (freeform || n.parent !== null));
    if (!deletable.length) return;
    const fromPositions = structuredClone(renderedPositions);
    pushHistory();
    const toRemove = new Set();
    deletable.forEach(n => {
      toRemove.add(n.id);
      if (!freeform) descendants(n.id).forEach(d => toRemove.add(d.id));
    });
    if (archiveUnplaced && typeof archiveNodesToUnplaced === 'function') {
      archiveNodesToUnplaced([...toRemove], nodes, activeMap());
    }
    if (freeform) {
      // Release any surviving children of deleted containers cleanly onto the canvas (or page root in page mode)
      nodes.forEach(n => {
        if (!toRemove.has(n.id) && n.parent && toRemove.has(n.parent)) {
          const p = positions[n.id];
          n.parent = pageRoot ? pageRoot.id : null;
          if (p) { n.x = Math.round(p.x); n.y = Math.round(p.y); }
          delete n.relX;
          delete n.relY;
        }
      });
    }
    nodes = nodes.filter(n => !toRemove.has(n.id));
    if (!freeform) syncSequenceSiblingStyles();
    clearSelection();
    editingNodeId = null;
    editingNoteId = null;
    layout();
    persist();
    render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 240 } });
    if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
    toast(archiveUnplaced ? `Removed ${deletable.length} from page (kept in DB)` : `Deleted ${deletable.length} items`);
    return;
  }
  const target = node(id);
  if (!target || isPageRoot(target) || (!freeform && target.parent === null)) return;
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  const toRemove = freeform
    ? new Set([id])
    : new Set([id, ...descendants(id).map(d => d.id)]);
  if (archiveUnplaced && typeof archiveNodesToUnplaced === 'function') {
    archiveNodesToUnplaced([...toRemove], nodes, activeMap());
  }
  const fallback = target.parent || (pageRoot ? pageRoot.id : null);
  if (freeform && isCanvasContainer(target)) {
    const parentPos = fallback ? positions[fallback] : null;
    const parentCtr = fallback ? node(fallback) : null;
    nodes.forEach(n => {
      if (n.parent === id) {
        const p = positions[n.id];
        n.parent = fallback || null;
        if (p) {
          n.x = Math.round(p.x);
          n.y = Math.round(p.y);
          if (parentCtr && isCanvasContainer(parentCtr) && parentCtr.container?.layout === 'free' && parentPos) {
            n.relX = Math.max(14, Math.round(p.x - parentPos.x));
            n.relY = Math.max(CONTAINER_HEADER_H + 14, Math.round(p.y - parentPos.y));
          } else {
            delete n.relX;
            delete n.relY;
          }
        }
      }
    });
  }
  nodes = nodes.filter(n => !toRemove.has(n.id));
  if (!freeform) syncSequenceSiblingStyles();
  if (freeform) {
    clearSelection();
  } else {
    const r = rootNode();
    const nextId = node(fallback) ? fallback : (r ? r.id : null);
    setSelection(nextId ? [nextId] : [], nextId);
  }
  editingNodeId = null;
  editingNoteId = null;
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 240 } });
  if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
  const delKindLabel = isCanvasContainer(target)
    ? 'Deleted container'
    : (isCanvasMedia(target) ? (target.media?.mediaType === 'video' ? 'Deleted video' : (target.media?.mediaType === 'audio' ? 'Deleted audio' : 'Deleted photo')) : 'Deleted card');
  toast(archiveUnplaced ? 'Removed from page (kept in DB)' : (freeform ? delKindLabel : 'Deleted node'));
}

function toggleFold(id) {
  const target = node(id);
  if (!target || !children(id).length) return;
  const fromPositions = structuredClone(renderedPositions);
  const prevVisibleIds = new Set(Object.keys(fromPositions));
  pushHistory();
  target.collapsed = !target.collapsed;
  layout();
  const enteredIds = target.collapsed ? [] : Object.keys(positions).filter(nid => !prevVisibleIds.has(nid));
  persist();
  render({
    branchTransition: {
      fromPositions,
      enteredIds,
      originId: id,
      pulseId: target.collapsed ? null : id,
      kind: target.collapsed ? 'reflow' : 'unfold',
      duration: target.collapsed ? 270 : 340
    }
  });
}


function blockIndent(n,key) {
  return Math.max(0,Math.min(8,Math.trunc(Number(n.indents?.[key]))||0));
}
function indentStyle(depth) {
  return depth ? 'min('+depth*16+'px, 55%)' : '';
}
function changeIndent(n,key,delta) {
  const depth=Math.max(0,Math.min(8,blockIndent(n,key)+delta));
  if (depth===blockIndent(n,key)) return depth;
  pushHistory();
  (n.indents ||= {})[key]=depth;
  return depth;
}

function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}


function applyVisualTheme(themeId) {
  const theme = VISUAL_THEMES.find(t => t.id === themeId);
  if (!theme) return false;
  pushHistory();
  measuredHeights = {};
  settings = cleanSettings({ ...settings, ...theme.settings });

  const root = rootNode();
  const rootKids = root ? children(root.id) : [];
  const topBranchIdxById = new Map();
  rootKids.forEach((k, idx) => {
    topBranchIdxById.set(k.id, idx);
    descendants(k.id).forEach(d => topBranchIdxById.set(d.id, idx));
  });

  const freeform = isFreeformMode();
  const palette = theme.branchPalette || [];
  nodes.forEach((n, idx) => {
    const prev = n.style || {};
    const preserved = {};
    if (prev.customWidth) preserved.customWidth = prev.customWidth;
    if (prev.customHeight) preserved.customHeight = prev.customHeight;
    if (typeof prev.progressVal === 'number') preserved.progressVal = prev.progressVal;
    if (typeof prev.ratingVal === 'number') preserved.ratingVal = prev.ratingVal;
    if (prev.icon && prev.icon !== 'none') preserved.icon = prev.icon;

    if (!freeform && n.parent === null) {
      n.style = { ...preserved, ...(theme.rootStyle || {}) };
    } else if (palette.length) {
      const bIdx = freeform ? idx : (topBranchIdxById.has(n.id) ? topBranchIdxById.get(n.id) : 0);
      const pal = palette[bIdx % palette.length];
      const isDepth1 = freeform || (root && n.parent === root.id);
      if (isDepth1) {
        const nextSt = { ...preserved };
        if (pal.shape) nextSt.shape = pal.shape;
        if (pal.edgeCut) nextSt.edgeCut = pal.edgeCut;
        if (pal.paper) nextSt.paper = pal.paper;
        if (pal.borderStyle) nextSt.borderStyle = pal.borderStyle;
        if (pal.fill) nextSt.fill = pal.fill;
        if (pal.borderColor) nextSt.borderColor = pal.borderColor;
        if (pal.borderWidth) nextSt.borderWidth = pal.borderWidth;
        if (pal.shadow) nextSt.shadow = pal.shadow;
        if (pal.shadowColor) nextSt.shadowColor = pal.shadowColor;
        if (pal.widgetColor) nextSt.widgetColor = pal.widgetColor;
        n.style = nextSt;
      } else {
        const nextSt = { ...preserved };
        if (pal.leafShape) nextSt.shape = pal.leafShape;
        if (pal.leafEdgeCut) nextSt.edgeCut = pal.leafEdgeCut;
        if (pal.leafPaper) nextSt.paper = pal.leafPaper;
        if (pal.leafBorderStyle) nextSt.borderStyle = pal.leafBorderStyle;
        if (pal.leafFill) nextSt.fill = pal.leafFill;
        if (pal.leafBorder) nextSt.borderColor = pal.leafBorder;
        if (pal.leafShadow) nextSt.shadow = pal.leafShadow;
        if (pal.leafShadowColor) nextSt.shadowColor = pal.leafShadowColor;
        if (pal.widgetColor) nextSt.widgetColor = pal.widgetColor;
        n.style = nextSt;
      }
    } else {
      n.style = preserved;
    }
  });

  layout();
  persist();
  render();
  toast(`Applied "${theme.name}" theme`);
  return true;
}


function createMapFromTemplate(templateId) {
  const tpl = STARTER_TEMPLATES.find(t => t.id === templateId);
  if (!tpl) return null;
  const idMap = new Map();
  tpl.nodes.forEach(n => idMap.set(n.id, uid()));
  const newNodes = tpl.nodes.map(raw => {
    const cloned = structuredClone(raw);
    cloned.id = idMap.get(raw.id);
    cloned.parent = raw.parent === null ? null : (idMap.get(raw.parent) || null);
    return normalizeNode(cloned);
  });
  if (!valid(newNodes, 'mindmap')) return null;
  const created = {
    id: uid(),
    name: tpl.mapName || tpl.name,
    mode: 'mindmap',
    updatedAt: Date.now(),
    settings: cleanSettings(tpl.settings),
    nodes: newNodes
  };
  library.maps.unshift(created);
  activateMap(created.id, true);
  if (typeof closeOverlays === 'function') closeOverlays();
  toast(`Created "${tpl.name}" map`);
  return created;
}


function resolveNearestSnapSlot(configs, cardRect, clientX, clientY) {
  if (!configs || !configs.length || !cardRect) return null;
  let best = configs[0];
  let bestDist = Infinity;
  for (const cfg of configs) {
    const sx = cardRect.left + cardRect.width * cfg.rx;
    const sy = cardRect.top + cardRect.height * cfg.ry;
    const d = Math.hypot(clientX - sx, clientY - sy);
    if (d < bestDist) {
      bestDist = d;
      best = cfg;
    }
  }
  return best;
}

function applyBadgeSnap(nodeId, slotId) {
  const target = node(nodeId);
  const cfg = BADGE_SNAP_CONFIGS.find(c => c.id === slotId);
  if (!target || !cfg) return false;
  const st = effectiveStyle(target);
  const nextStyle = { ...(target.style || {}), badgePos: cfg.badgePos };
  const PRESERVE_STYLE_BADGES = new Set(['overhang', 'duotone', 'cutout-num', 'pill-cap', 'arc-medal', 'corner-circle']);
  if (PRESERVE_STYLE_BADGES.has(st.badgeStyle)) {
    nextStyle.badgeStyle = st.badgeStyle;
  } else if (cfg.badgeStyle) {
    nextStyle.badgeStyle = cfg.badgeStyle;
  } else if (st.badgeStyle === 'strip' || st.badgeStyle === 'inline') {
    nextStyle.badgeStyle = 'corner';
  }
  pushHistory();
  target.style = nextStyle;
  delete measuredHeights[nodeId];
  layout();
  persist();
  render();
  return true;
}

function resolveHeaderSnapKind(st) {
  if (!st) return 'bar';
  if (st.headerBand === 'edge-bar') return 'bar';
  if (st.headerBand === 'color-banner') return 'banner';
  if (st.headerStyle && HEADER_SNAP_CONFIGS[st.headerStyle]) return st.headerStyle;
  return 'bar';
}

function applyHeaderSnap(nodeId, slotId) {
  const target = node(nodeId);
  if (!target) return false;
  const st = effectiveStyle(target);
  const snapKind = resolveHeaderSnapKind(st);
  const configs = HEADER_SNAP_CONFIGS[snapKind] || HEADER_SNAP_CONFIGS.bar;
  const cfg = configs.find(c => c.id === slotId);
  if (!cfg) return false;
  pushHistory();
  target.style = { ...(target.style || {}), headerPos: cfg.headerPos };
  if (snapKind === 'banner') {
    const ord = effectiveBlockOrder(target).filter(k => k !== 'head');
    target.blockOrder = cfg.headerPos === 'bottom' ? [...ord, 'head'] : ['head', ...ord];
  }
  delete measuredHeights[nodeId];
  layout();
  persist();
  render();
  return true;
}

function defaultMiniTable() {
  return {
    rows: [
      ['Item', 'Owner', 'Notes'],
      ['Task 1', 'Team', 'Detail'],
      ['Task 2', 'Lead', 'Detail']
    ],
    colWidths: [34, 30, 36],
    rowHeights: [null, null, null]
  };
}

function createCustomBlockObj(blockKind) {
  const id = 'blk_' + Math.random().toString(36).slice(2, 8);
  if (blockKind === 'image') return { id, kind: 'image', src: '', height: 114 };
  if (blockKind === 'video') return { id, kind: 'video', url: '', embedUrl: '', isDirectVideo: false, height: 132 };
  if (blockKind === 'embed') return { id, kind: 'embed', url: '', embedUrl: '', displayMode: 'embed', title: '', description: '', domain: '', coverSrc: '', favicon: '', height: 180 };
  if (blockKind === 'audio') return {
    id,
    kind: 'audio',
    src: '',
    url: '',
    title: '',
    navigator: 'editorial',
    playStyle: 'soft',
    coverSrc: '',
    liked: false,
    shuffle: false,
    repeat: false,
    currentTime: 0,
    duration: 0,
    height: 108
  };
  if (blockKind === 'heading') return { id, kind: 'heading', text: '', placeholder: 'Heading…', height: 32, overflow: 'grow' };
  if (blockKind === 'container') return { id, kind: 'container', title: '', flow: 'vertical', collapsed: false, children: [] };
  if (blockKind === 'table') return { id, kind: 'table', table: defaultMiniTable() };
  if (blockKind === 'divider') return { id, kind: 'divider', dividerStyle: 'solid', dividerColor: '' };
  if (blockKind === 'attachment') return { id, kind: 'attachment', attachment: normalizeAttachment({ category: 'badge', type: 'pill', anchor: 'inline' }), savedAnchor: 'top-left' };
  if (blockKind === 'numlist') return { id, kind: 'container', listType: 'number', numberStyle: 'plain', title: '', flow: 'vertical', collapsed: false, children: [] };
  if (blockKind === 'diamond-rating') return { id, kind: 'widget', widgetType: 'diamond-rating', widgetColor: '#f59e0b', label: 'RATING', ratingVal: 4 };
  if (blockKind === 'water-cups') return { id, kind: 'widget', widgetType: 'water-cups', widgetColor: '#38bdf8', label: 'WATER', cups: 4, maxCups: 8 };
  if (blockKind === 'clock-face') return { id, kind: 'widget', widgetType: 'clock-face', widgetColor: '#2c2b29', label: '', hour: 9, minute: 15 };
  if (blockKind === 'monthly-30') return { id, kind: 'widget', widgetType: 'monthly-30', widgetColor: '#f3c49d', metaLeft: '', metaRight: '', doneDays: [1, 2, 3] };
  if (blockKind === 'weekly-pills') return { id, kind: 'widget', widgetType: 'weekly-pills', widgetColor: '#f5e1bf', metaLeft: '', metaRight: '', doneDays: [0, 2] };
  if (blockKind === 'meal-plan') return { id, kind: 'widget', widgetType: 'meal-plan', widgetColor: '#d4ebb4', meals: [{ label: 'breakfast', text: '', cups: 2 }, { label: 'lunch', text: '', cups: 2 }, { label: 'dinner', text: '', cups: 1 }, { label: 'snack', text: '', cups: 0 }] };
  if (blockKind === 'star-rating') return { id, kind: 'widget', widgetType: 'star-rating', widgetColor: '#f59e0b', variant: 'star', label: 'DATE', dateVal: '', ratingVal: 4 };
  if (blockKind === 'time-clocks') return { id, kind: 'widget', widgetType: 'time-clocks', widgetColor: '#fde68a', metaLeft: '', metaRight: '', doneDays: [0, 1, 3], ratingVal: 4 };
  if (blockKind === 'cred-fields') return { id, kind: 'widget', widgetType: 'cred-fields', widgetColor: '#ffffff', metaLeft: '', metaRight: '' };
  if (blockKind === 'review-sheet') return { id, kind: 'widget', widgetType: 'review-sheet', widgetColor: '#f59e0b', selectedCats: [1], detail: '', dateVal: '', ratingVal: 4 };
  if (blockKind === 'series-watch') return { id, kind: 'widget', widgetType: 'series-watch', widgetColor: '#3b6cb7', metaLeft: '', metaRight: '', detail: '', posterSrc: '', ratingVal: 4 };
  if (blockKind === 'top-goals') return { id, kind: 'widget', widgetType: 'top-goals', widgetColor: '#f09a86', goals: [{ title: '', notes: '' }, { title: '', notes: '' }, { title: '', notes: '' }] };
  if (blockKind === 'week-planner') return { id, kind: 'widget', widgetType: 'week-planner', widgetColor: '#2b2f36', weekTag: '', days: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map(label => ({ label, margin: '', text: '' })) };
  if (blockKind === 'story-card') return { id, kind: 'widget', widgetType: 'story-card', widgetColor: '#2c2b29', posterSrc: '', label: 'STORY', detail: '' };
  if (blockKind === 'dotgrid-box') return { id, kind: 'textbox', text: '', placeholder: '', height: 68, overflow: 'grow', blockBg: '#ffffff', blockBorder: 'ink', blockBorderColor: '#2b2f36', blockRadius: 'round', blockPattern: 'dotgrid' };
  if (blockKind === 'graph-box') return { id, kind: 'textbox', text: '', placeholder: '', height: 68, overflow: 'grow', blockBg: '#ffffff', blockBorder: 'ink', blockBorderColor: '#2b2f36', blockRadius: 'soft', blockPattern: 'graph' };
  if (blockKind === 'ruled-box') return { id, kind: 'textbox', text: '', placeholder: '', height: 84, overflow: 'grow', blockBorder: 'none', blockRadius: 'sharp', blockPattern: 'ruled' };
  return { id, kind: 'textbox', text: '', placeholder: 'Write text…', height: 48, overflow: 'grow' };
}

function parentContainerOf(target, blockId) {
  if (!target || !blockId || !Array.isArray(target.blocks)) return null;
  const direct = target.blocks.find(b => b.kind === 'container' && Array.isArray(b.children) && b.children.includes(blockId));
  if (direct) return direct;
  if (Array.isArray(target.rows)) {
    const hostRow = target.rows.find(r => r.cols.some(c => c.keys.includes(blockId)));
    if (hostRow) {
      return target.blocks.find(b => b.kind === 'container' && Array.isArray(b.children) && b.children.includes(hostRow.id)) || null;
    }
  }
  return null;
}

function isBlockLockedByContainer(target, key, includeSelf = true) {
  if (!target || !key || !Array.isArray(target.blocks)) return false;
  let cur = key;
  const seen = new Set();
  if (includeSelf) {
    const selfBlk = target.blocks.find(b => b.id === cur);
    if (selfBlk && selfBlk.kind === 'container' && selfBlk.locked === true) return true;
  }
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const p = parentContainerOf(target, cur);
    if (!p) return false;
    if (p.locked === true) return true;
    cur = p.id;
  }
  return false;
}

function detachBlockFromContainersAndRows(target, key) {
  if (!target || !key) return;
  if (Array.isArray(target.blocks)) {
    target.blocks.forEach(b => {
      if (b.kind === 'container' && Array.isArray(b.children)) {
        b.children = b.children.filter(k => k !== key);
      }
    });
  }
  if (Array.isArray(target.rows)) {
    const nextRows = [];
    for (const r of target.rows) {
      r.cols.forEach(c => { c.keys = c.keys.filter(k => k !== key); });
      r.cols = r.cols.filter(c => c.keys.length > 0);
      const ownerCtr = Array.isArray(target.blocks)
        ? target.blocks.find(b => b.kind === 'container' && Array.isArray(b.children) && b.children.includes(r.id))
        : null;
      if (r.cols.length >= 2) {
        nextRows.push(r);
      } else if (r.cols.length === 1) {
        // Unwrap remaining single-column row back into its owning container or top-level blockOrder
        const remaining = r.cols[0].keys;
        if (ownerCtr) {
          ownerCtr.children = ownerCtr.children.filter(k => !remaining.includes(k));
          const rIdx = ownerCtr.children.indexOf(r.id);
          if (rIdx >= 0) ownerCtr.children.splice(rIdx, 1, ...remaining);
          else ownerCtr.children.push(...remaining);
          if (Array.isArray(target.blockOrder)) target.blockOrder = target.blockOrder.filter(k => k !== r.id);
        } else if (Array.isArray(target.blockOrder)) {
          target.blockOrder = target.blockOrder.filter(k => !remaining.includes(k));
          const rIdx = target.blockOrder.indexOf(r.id);
          if (rIdx >= 0) target.blockOrder.splice(rIdx, 1, ...remaining);
          else target.blockOrder.push(...remaining);
        }
      } else {
        if (ownerCtr) ownerCtr.children = ownerCtr.children.filter(k => k !== r.id);
        if (Array.isArray(target.blockOrder)) target.blockOrder = target.blockOrder.filter(k => k !== r.id);
      }
    }
    if (nextRows.length) target.rows = nextRows;
    else delete target.rows;
  }
}

function placeBlock(target, draggedKey, targetKey, mode) {
  if (!target || !draggedKey || !targetKey || draggedKey === targetKey) return false;
  if (isBlockLockedByContainer(target, draggedKey, true)) return false;
  if ((mode === 'inside' || mode === 'into-container') && isBlockLockedByContainer(target, targetKey, true)) return false;
  if (isBlockLockedByContainer(target, targetKey, false)) return false;
  // Prevent dropping a container into itself or one of its descendants (including inside container rows)
  const dragBlk = Array.isArray(target.blocks) ? target.blocks.find(b => b.id === draggedKey) : null;
  if (dragBlk?.kind === 'container') {
    const pending = [...dragBlk.children];
    const visited = new Set();
    while (pending.length) {
      const key = pending.pop();
      if (key === targetKey) return false;
      if (visited.has(key)) continue;
      visited.add(key);
      const child = target.blocks.find(b => b.id === key);
      if (child?.kind === 'container') pending.push(...child.children);
      const childRow = Array.isArray(target.rows) ? target.rows.find(r => r.id === key) : null;
      if (childRow) childRow.cols.forEach(c => pending.push(...c.keys));
    }
  }
  // List groups, textBox containers, and horizontal-flow containers keep single-axis flow on side drops.
  // Vertical standard containers support full multi-column rows just like cards!
  if (['left', 'right'].includes(mode)) {
    const hostCtr = parentContainerOf(target, targetKey);
    if (hostCtr && (isListGroup(hostCtr) || hostCtr.textBox || hostCtr.flow === 'horizontal')) {
      mode = mode === 'left' ? 'above' : 'below';
    }
  }

  target.blockOrder = effectiveBlockOrder(target);
  // A row edge is an anchor in card or container order. If extracting a column dissolves
  // that row, anchor against the outside of the surviving stack instead.
  const edgeRow=target.rows?.find(row=>row.id===targetKey);
  const survivors=edgeRow?.cols.flatMap(c=>c.keys.filter(k=>k!==draggedKey));
  detachBlockFromContainersAndRows(target, draggedKey);
  if (edgeRow && !target.rows?.some(r=>r.id===targetKey)) {
    targetKey=mode==='above'?survivors[0]:survivors.at(-1);
    if (!targetKey) return false;
  }

  if (mode === 'into-container') {
    const ctr = Array.isArray(target.blocks) ? target.blocks.find(b => b.id === targetKey && b.kind === 'container') : null;
    if (ctr) {
      ctr.collapsed = false;
      ctr.children = ctr.children || [];
      if (!ctr.children.includes(draggedKey)) ctr.children.push(draggedKey);
    }
  } else if (mode === 'left' || mode === 'right') {
    // Place draggedKey side-by-side with targetKey in a multi-column row (on card OR inside vertical container)!
    target.rows = Array.isArray(target.rows) ? target.rows : [];
    const existingRow = target.rows.find(r => r.cols.some(c => c.keys.includes(targetKey)));
    if (existingRow) {
      const colIdx = existingRow.cols.findIndex(c => c.keys.includes(targetKey));
      if (existingRow.cols.length < 4) {
        const insertAt = mode === 'left' ? colIdx : colIdx + 1;
        existingRow.cols.splice(insertAt, 0, { keys: [draggedKey], weight: 1 });
      } else {
        existingRow.cols[colIdx].keys.push(draggedKey);
      }
    } else {
      const rowId = 'row_' + Math.random().toString(36).slice(2, 8);
      const cols = mode === 'left'
        ? [{ keys: [draggedKey], weight: 1 }, { keys: [targetKey], weight: 1 }]
        : [{ keys: [targetKey], weight: 1 }, { keys: [draggedKey], weight: 1 }];
      target.rows.push({ id: rowId, cols });
      const parentCtr = Array.isArray(target.blocks)
        ? target.blocks.find(b => b.kind === 'container' && Array.isArray(b.children) && b.children.includes(targetKey))
        : null;
      if (parentCtr) {
        parentCtr.children = parentCtr.children.filter(k => k !== draggedKey);
        const tIdx = parentCtr.children.indexOf(targetKey);
        if (tIdx >= 0) parentCtr.children.splice(tIdx, 1, rowId);
        else parentCtr.children.push(rowId);
      } else {
        const ord = target.blockOrder.filter(k => k !== draggedKey);
        const tIdx = ord.indexOf(targetKey);
        if (tIdx >= 0) ord.splice(tIdx, 1, rowId);
        else ord.push(rowId);
        target.blockOrder = ord;
      }
    }
  } else {
    // Vertical placement: above or below targetKey
    const parentCtr = Array.isArray(target.blocks)
      ? target.blocks.find(b => b.kind === 'container' && Array.isArray(b.children) && b.children.includes(targetKey))
      : null;
    if (parentCtr) {
      const idx = parentCtr.children.indexOf(targetKey);
      parentCtr.children.splice(mode === 'above' ? idx : idx + 1, 0, draggedKey);
    } else {
      const ord = target.blockOrder.filter(k => k !== draggedKey);
      // Vertical drops stack within the indicated column.
      const hostRow = Array.isArray(target.rows) ? target.rows.find(r => r.cols.some(c => c.keys.includes(targetKey))) : null;
      if (hostRow) {
        const col = hostRow.cols.find(c => c.keys.includes(targetKey));
        col.keys.splice(col.keys.indexOf(targetKey) + Number(mode === 'below'), 0, draggedKey);
      } else {
      const anchorKey = targetKey;
      const tIdx = ord.indexOf(anchorKey);
      if (tIdx >= 0) ord.splice(mode === 'above' ? tIdx : tIdx + 1, 0, draggedKey);
      else ord.push(draggedKey);
      target.blockOrder = ord;
      }
    }
  }

  // Keep banner header position synced if head moved
  const st = effectiveStyle(target);
  if (st.headerStyle === 'banner' && draggedKey === 'head') {
    const lastKey = target.blockOrder[target.blockOrder.length - 1];
    target.style = { ...(target.style || {}), headerPos: lastKey === 'head' ? 'bottom' : 'top' };
  }

  normalizeNode(target);
  return true;
}

// Use detached copies for preview and for the atomic two-card commit.
function transferDraft(from,to,key,anchor,mode) {
  if (!from || !to || from.id===to.id || !anchor) return null;
  const source=structuredClone(from), draft=structuredClone(to);
  const byId=new Map((source.blocks||[]).map(b=>[b.id,b]));
  const rowsById=new Map((source.rows||[]).map(r=>[r.id,r]));
  const taken=new Set(effectiveBlockOrder(draft));
  const moved=new Map();
  const movedRows=new Set();
  const incoming=[];
  function reserve(k) {
    let id=k;
    if (taken.has(id)) {
      id='move_'+source.id+'_'+k;
      for (let i=1;taken.has(id);i++) id='move_'+source.id+'_'+k+'_'+i;
    }
    taken.add(id);
    return id;
  }
  function collect(k) {
    if (moved.has(k)) return moved.get(k);
    if (rowsById.has(k)) {
      const srcRow = rowsById.get(k);
      const newRid = reserve(k);
      moved.set(k, newRid);
      movedRows.add(k);
      const newCols = srcRow.cols.map(c => ({ keys: c.keys.map(collect).filter(Boolean), weight: c.weight || 1 })).filter(c => c.keys.length);
      if (newCols.length >= 2) {
        (draft.rows ||= []).push({ id: newRid, cols: newCols });
        return newRid;
      }
      return newCols[0]?.keys[0] || null;
    }
    let b=byId.get(k);
    if (!b) {
      if (k==='head' || k==='subtitle') {
        const field=k==='head'?'title':'subtitle';
        b={kind:k==='head'?'heading':'textbox',text:source[field]||'',html:source[field+'Html']||'',height:32,paragraph:k!=='head'};
        source[field]='';
        delete source[field+'Html'];
      } else if (k==='table' && source.table) {
        b={kind:'table',table:source.table};delete source.table;
      } else if (k==='note' && source.content) {
        const parts=contentToNoteLines(source.content).map((line,i)=>{
          const row=bulletRow(line,source.noteHtmlLines?.[i]);
          row.id=reserve('line_'+source.id+'_'+i);return row;
        });
        if (!parts.length) return null;
        if (parts.length===1) b=parts[0];
        else {
          incoming.push(...parts);
          b={kind:'container',title:source.content.kind==='check'?'Checklist':'Notes',children:parts.map(row=>row.id),flow:'vertical'};
        }
        source.content=null;delete source.noteHtmlLines;
      } else if (k==='widget') {
        const style=effectiveStyle(source);
        b={kind:'widget',progressMode:style.progressMode,progressVal:computeNodeProgress(source,style),ratingVal:style.ratingVal,widgetColor:style.widgetColor};
        source.style={...source.style,progressMode:'none'};
      } else return null;
    }
    const id=reserve(k);
    moved.set(k,id);
    b={...b,id};
    if (b.kind==='container') b.children=b.children.map(collect).filter(Boolean);
    incoming.push(b);
    const indent=blockIndent(source,k);
    if (indent) (draft.indents ||= {})[id]=indent;
    if (source.indents) delete source.indents[k];
    return id;
  }
  const slot=collect(key);
  if (!slot) return null;
  detachBlockFromContainersAndRows(source,key);
  source.blocks=(source.blocks||[]).filter(b=>!moved.has(b.id));
  if (movedRows.size && Array.isArray(source.rows)) source.rows = source.rows.filter(r => !movedRows.has(r.id));
  source.blockOrder=effectiveBlockOrder(source).filter(k=>!moved.has(k) || k==='head');
  (draft.blocks ||= []).push(...incoming);
  if (!placeBlock(draft,slot,anchor,mode)) return null;
  normalizeNode(source);
  return {source,draft,slot};
}

function extractCardBlockDraft(list, fromCardId, blockKey, targetContainerId, insertIndex = -1, freeCoordsMap = null, gridTarget = null) {
  if (!Array.isArray(list) || !fromCardId || !blockKey) return null;
  const srcCardOrig = node(fromCardId, list);
  if (!srcCardOrig || isCanvasContainer(srcCardOrig) || isCanvasMedia(srcCardOrig) || isPageTextBlock(srcCardOrig)) return null;
  if (targetContainerId !== null) {
    const tCtr = node(targetContainerId, list);
    if (!tCtr || !isCanvasContainer(tCtr)) return null;
  }

  const next = structuredClone(list);
  const source = node(fromCardId, next);
  if (!source) return null;
  const createdNodes = [];
  let extractHeadOnly = false;

  const makeTextPageNodeFrom = (text, html, lineType = 'text', done = false, extraStyle = null) => {
    return makePageTextBlockNode({
      parent: targetContainerId,
      role: 'line',
      title: String(text || ''),
      ...(html ? { titleHtml: html } : {}),
      lineType,
      done,
      ...(extraStyle ? { style: extraStyle } : {})
    });
  };

  if (blockKey === 'head') {
    const hadSubtitle = Boolean(source.subtitle && source.subtitle.trim());
    const hadContent = Boolean(source.content);
    const hadTable = Boolean(source.table);
    const hadBlocks = Array.isArray(source.blocks) && source.blocks.length > 0;
    const hadWidget = Boolean(source.style?.progressMode && source.style.progressMode !== 'none');
    extractHeadOnly = !hadSubtitle && !hadContent && !hadTable && !hadBlocks && !hadWidget;
    createdNodes.push(makeTextPageNodeFrom(source.title || '', source.titleHtml || ''));
    source.title = '';
    delete source.titleHtml;
  } else if (blockKey === 'subtitle') {
    createdNodes.push(makeTextPageNodeFrom(source.subtitle || '', source.subtitleHtml || ''));
    source.subtitle = '';
    delete source.subtitleHtml;
    detachBlockFromContainersAndRows(source, 'subtitle');
  } else if (blockKey === 'table' && source.table) {
    const tblCopy = normalizeMiniTable(structuredClone(source.table));
    delete source.table;
    detachBlockFromContainersAndRows(source, 'table');
    createdNodes.push(normalizeNode({
      id: uid(),
      parent: targetContainerId,
      title: source.title ? `${source.title} table` : 'Table',
      subtitle: '',
      table: tblCopy,
      standaloneTable: true,
      mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
    }));
  } else if (blockKey === 'note' && source.content) {
    const lines = contentToNoteLines(source.content);
    lines.forEach((l, i) => {
      createdNodes.push(makeTextPageNodeFrom(l.text || '', source.noteHtmlLines?.[i] || '', l.type || 'text', Boolean(l.done)));
    });
    source.content = null;
    delete source.noteHtmlLines;
    detachBlockFromContainersAndRows(source, 'note');
  } else if (blockKey === 'widget') {
    const st = effectiveStyle(source);
    const wCard = normalizeNode({
      id: uid(),
      parent: targetContainerId,
      title: 'Tracker',
      subtitle: '',
      style: {
        progressMode: st.progressMode,
        progressVal: st.progressVal,
        ratingVal: st.ratingVal,
        widgetColor: st.widgetColor
      },
      mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
    });
    source.style = { ...(source.style || {}), progressMode: 'none' };
    detachBlockFromContainersAndRows(source, 'widget');
    createdNodes.push(wCard);
  } else {
    const blocks = Array.isArray(source.blocks) ? source.blocks : [];
    const rows = Array.isArray(source.rows) ? source.rows : [];
    const blk = blocks.find(b => b.id === blockKey);
    const rowObj = !blk ? rows.find(r => r.id === blockKey) : null;
    if (!blk && !rowObj) return null;

    const removedIds = new Set();
    const removedRows = new Set();
    const markRemoved = k => {
      if (removedIds.has(k)) return;
      const b = blocks.find(x => x.id === k);
      if (b) {
        removedIds.add(k);
        if (b.kind === 'container' && Array.isArray(b.children)) {
          b.children.forEach(markRemoved);
        }
      } else {
        const r = rows.find(x => x.id === k);
        if (r) {
          removedRows.add(k);
          r.cols.forEach(c => c.keys.forEach(markRemoved));
        }
      }
    };

    if (blk && (blk.kind === 'textbox' || blk.kind === 'heading')) {
      markRemoved(blk.id);
      const isHeading = blk.kind === 'heading';
      const extraSt = {};
      if (blk.blockAlign) extraSt.align = blk.blockAlign;
      if (isHeading) {
        extraSt.size = 20;
        extraSt.bold = true;
        extraSt.fontWeight = 700;
      }
      createdNodes.push(makeTextPageNodeFrom(
        blk.text || '',
        blk.html || '',
        blk.lineType || 'text',
        Boolean(blk.done),
        Object.keys(extraSt).length ? extraSt : null
      ));
    } else if (blk && blk.kind === 'container' && (blk.textBox || isListGroup(blk)) && (blk.children || []).every(cid => {
      const cb = blocks.find(x => x.id === cid);
      return cb && (cb.kind === 'textbox' || cb.kind === 'heading');
    })) {
      markRemoved(blk.id);
      (blk.children || []).forEach(cid => {
        const cb = blocks.find(x => x.id === cid);
        if (!cb) return;
        const extraSt = {};
        if (cb.blockAlign) extraSt.align = cb.blockAlign;
        if (cb.kind === 'heading') { extraSt.size = 20; extraSt.bold = true; extraSt.fontWeight = 700; }
        createdNodes.push(makeTextPageNodeFrom(
          cb.text || '',
          cb.html || '',
          cb.lineType || listGroupType(blk) || 'text',
          Boolean(cb.done),
          Object.keys(extraSt).length ? extraSt : null
        ));
      });
      if (!createdNodes.length) {
        createdNodes.push(makeTextPageNodeFrom('', ''));
      }
    } else if (blk && (blk.kind === 'image' || blk.kind === 'video' || blk.kind === 'audio' || blk.kind === 'embed')) {
      markRemoved(blk.id);
      const mCfg = { mediaType: blk.kind };
      if (blk.src) mCfg.src = blk.src;
      if (blk.url) mCfg.url = blk.url;
      if (blk.embedUrl) mCfg.embedUrl = blk.embedUrl;
      if (blk.displayMode) mCfg.displayMode = blk.displayMode;
      if (blk.description) mCfg.description = blk.description;
      if (blk.domain) mCfg.domain = blk.domain;
      if (blk.favicon) mCfg.favicon = blk.favicon;
      if (blk.isDirectVideo) mCfg.isDirectVideo = true;
      if (blk.youtubeId) mCfg.youtubeId = blk.youtubeId;
      if (blk.caption) mCfg.caption = blk.caption;
      if (blk.fit) mCfg.fit = blk.fit;
      if (blk.title) mCfg.title = blk.title;
      if (blk.artist) mCfg.artist = blk.artist;
      if (blk.coverSrc) mCfg.coverSrc = blk.coverSrc;
      if (blk.navigator) mCfg.navigator = blk.navigator;
      if (blk.playStyle) mCfg.playStyle = blk.playStyle;
      if (blk.playBtnBg) mCfg.playBtnBg = blk.playBtnBg;
      if (blk.playBtnColor) mCfg.playBtnColor = blk.playBtnColor;
      if (blk.playBtnAccent) mCfg.playBtnAccent = blk.playBtnAccent;
      if (blk.navColor) mCfg.navColor = blk.navColor;
      if (blk.navBgColor) mCfg.navBgColor = blk.navBgColor;
      if (blk.navThumbColor) mCfg.navThumbColor = blk.navThumbColor;
      if (blk.vinylDiscColor) mCfg.vinylDiscColor = blk.vinylDiscColor;
      if (blk.vinylLabelColor) mCfg.vinylLabelColor = blk.vinylLabelColor;
      if (Array.isArray(blk.tracks)) mCfg.tracks = structuredClone(blk.tracks);
      createdNodes.push(normalizeNode({
        id: uid(),
        parent: targetContainerId,
        nodeKind: 'media',
        media: normalizeCanvasMediaConfig(mCfg),
        ...(blk.kind === 'audio' && blk.navigator === 'vinyl-sleeve'
          ? { style: { shape: 'rounded', fill: 'transparent', borderStyle: 'none', borderWidth: 0, shadow: 'none' } }
          : {}),
        title: blk.title || (blk.kind === 'video' ? 'Video' : (blk.kind === 'audio' ? 'Audio' : (blk.kind === 'embed' ? 'Embed' : 'Photo'))),
        subtitle: '',
        mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
      }));
    } else if (blk && blk.kind === 'table' && blk.table) {
      markRemoved(blk.id);
      createdNodes.push(normalizeNode({
        id: uid(),
        parent: targetContainerId,
        title: 'Table',
        subtitle: '',
        table: normalizeMiniTable(structuredClone(blk.table)),
        standaloneTable: true,
        mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
      }));
    } else {
      // Other structural block (container / row / divider / widget) -> wrap into a clean standalone card
      markRemoved(blockKey);
      const clonedBlocks = blocks.filter(b => removedIds.has(b.id)).map(b => structuredClone(b));
      const clonedRows = rows.filter(r => removedRows.has(r.id)).map(r => structuredClone(r));
      createdNodes.push(normalizeNode({
        id: uid(),
        parent: targetContainerId,
        title: (blk && blk.title) || 'New card',
        subtitle: '',
        blocks: clonedBlocks,
        rows: clonedRows,
        blockOrder: ['head', blockKey],
        mapping: { mode: 'page', database: 'Workspace', location: 'auto' }
      }));
    }

    detachBlockFromContainersAndRows(source, blockKey);
    source.blocks = blocks.filter(b => !removedIds.has(b.id));
    if (removedRows.size && Array.isArray(source.rows)) {
      source.rows = source.rows.filter(r => !removedRows.has(r.id));
    }
    source.blockOrder = effectiveBlockOrder(source).filter(k => !removedIds.has(k) && !removedRows.has(k));
  }

  if (!createdNodes.length) return null;

  let nextList = next;
  if (extractHeadOnly) {
    const touched = preserveGridColBeforeDetach(nextList, new Set([source.id]), null);
    nextList = compactGridContainerBands(nextList.filter(it => it.id !== source.id), touched);
  } else {
    normalizeNode(source);
  }

  const createdIds = createdNodes.map(c => c.id);
  const combined = [...nextList, ...createdNodes];
  const inserted = applyFreeformContainerDrop(combined, createdIds, targetContainerId, insertIndex, freeCoordsMap, gridTarget);
  if (!inserted) return null;
  return { nodes: inserted, createdIds, primaryCreatedId: createdIds[0], removedSource: extractHeadOnly };
}

function transferCardBlock(fromId,toId,key,anchor,mode) {
  const result=transferDraft(node(fromId),node(toId),key,anchor,mode);
  if (!result) return false;
  pushHistory();
  nodes=nodes.map(n=>n.id===fromId?result.source:n.id===toId?result.draft:n);
  if (result.source.parent===null && activeMap()) activeMap().name=result.source.title;
  delete measuredHeights[fromId];
  delete measuredHeights[toId];
  setSelection([toId],toId);
  layout();persist();render();
  // Cross-card moves may assign a fresh id to avoid collisions.
  return result.slot;
}
function widgetForControl(control,cardId) {
  const id=control.closest('[data-extra-widget]')?.dataset.extraWidget;
  if (!id) return node(cardId);
  const block=node(cardId)?.blocks?.find(b=>b.id===id && b.kind==='widget');
  if (!block) return null;
  return {get style(){return block;},set style(next){Object.assign(block,next);},content:null};
}

function applyBlockDropPlacement(nodeId, draggedKey, targetKey, mode = 'below') {
  const target = node(nodeId);
  if (!target) return false;
  const draft = structuredClone(target);
  if (!placeBlock(draft, draggedKey, targetKey, mode)) return false;
  pushHistory();
  for (const key of Object.keys(target)) if (!(key in draft)) delete target[key];
  Object.assign(target, draft);
  delete measuredHeights[nodeId];
  layout();
  persist();
  render();
  return true;
}

function getNodeTableByKey(target, tableKey = 'table') {
  if (!target) return null;
  if (!tableKey || tableKey === 'table') return target.table || null;
  const blk = Array.isArray(target.blocks) ? target.blocks.find(b => b.id === tableKey && b.kind === 'table') : null;
  return blk ? blk.table : null;
}

function mutateCardTable(nodeId, tableKey, action, payload = {}) {
  const target = node(nodeId);
  if (!target) return false;
  const tbl = getNodeTableByKey(target, tableKey);
  if (!tbl || !Array.isArray(tbl.rows) || !tbl.rows.length) return false;
  const colCount = tbl.rows[0].length;

  pushHistory();
  if (action === 'add-row' && tbl.rows.length < 10) {
    tbl.rows.push(Array.from({ length: colCount }, () => ''));
    tbl.rowHeights = tbl.rowHeights || tbl.rows.map(() => null);
    tbl.rowHeights.push(null);
  } else if (action === 'add-col' && colCount < 6) {
    const nextCols = colCount + 1;
    tbl.rows.forEach((row, idx) => row.push(idx === 0 ? `Col ${nextCols}` : ''));
    tbl.colWidths = Array.from({ length: nextCols }, () => Math.round((100 / nextCols) * 10) / 10);
  } else if (action === 'delete-row' && tbl.rows.length > 1) {
    const rIdx = Math.max(0, Math.min(tbl.rows.length - 1, Number(payload.row)));
    tbl.rows.splice(rIdx, 1);
    if (Array.isArray(tbl.rowHeights)) tbl.rowHeights.splice(rIdx, 1);
    if (tbl.cellItems) {
      const remapped = remapTableCellItems(tbl.cellItems, tbl.rows.length, colCount, (r, c) => (r === rIdx ? null : [r > rIdx ? r - 1 : r, c]));
      if (remapped) tbl.cellItems = remapped;
      else delete tbl.cellItems;
    }
  } else if (action === 'delete-col' && colCount > 1) {
    const cIdx = Math.max(0, Math.min(colCount - 1, Number(payload.col)));
    tbl.rows.forEach(row => row.splice(cIdx, 1));
    const nextCols = colCount - 1;
    tbl.colWidths = Array.from({ length: nextCols }, () => Math.round((100 / nextCols) * 10) / 10);
    if (tbl.cellItems) {
      const remapped = remapTableCellItems(tbl.cellItems, tbl.rows.length, nextCols, (r, c) => (c === cIdx ? null : [r, c > cIdx ? c - 1 : c]));
      if (remapped) tbl.cellItems = remapped;
      else delete tbl.cellItems;
    }
  } else if (action === 'reorder-col') {
    const from = Number(payload.from);
    const to = Number(payload.to);
    if (from === to || from < 0 || to < 0 || from >= colCount || to >= colCount) { history.pop(); return false; }
    tbl.rows.forEach(row => {
      const [moved] = row.splice(from, 1);
      row.splice(to, 0, moved);
    });
    if (Array.isArray(tbl.colWidths) && tbl.colWidths.length === colCount) {
      const [mw] = tbl.colWidths.splice(from, 1);
      tbl.colWidths.splice(to, 0, mw);
    }
    if (tbl.cellItems) {
      tbl.cellItems = remapTableCellItems(tbl.cellItems, tbl.rows.length, colCount, (r, c) => {
        if (c === from) return [r, to];
        if (from < to && c > from && c <= to) return [r, c - 1];
        if (to < from && c >= to && c < from) return [r, c + 1];
        return [r, c];
      }) || undefined;
    }
  } else if (action === 'reorder-row') {
    const from = Number(payload.from);
    const to = Number(payload.to);
    if (from === to || from < 0 || to < 0 || from >= tbl.rows.length || to >= tbl.rows.length) { history.pop(); return false; }
    const [movedRow] = tbl.rows.splice(from, 1);
    tbl.rows.splice(to, 0, movedRow);
    if (Array.isArray(tbl.rowHeights) && tbl.rowHeights.length > Math.max(from, to)) {
      const [mh] = tbl.rowHeights.splice(from, 1);
      tbl.rowHeights.splice(to, 0, mh);
    }
    if (tbl.cellItems) {
      tbl.cellItems = remapTableCellItems(tbl.cellItems, tbl.rows.length, colCount, (r, c) => {
        if (r === from) return [to, c];
        if (from < to && r > from && r <= to) return [r - 1, c];
        if (to < from && r >= to && r < from) return [r + 1, c];
        return [r, c];
      }) || undefined;
    }
  } else if (action === 'swap-cells') {
    const r0 = Number(payload.r0);
    const c0 = Number(payload.c0);
    const r1 = Number(payload.r1);
    const c1 = Number(payload.c1);
    if (
      (r0 === r1 && c0 === c1) ||
      r0 < 0 || r1 < 0 || r0 >= tbl.rows.length || r1 >= tbl.rows.length ||
      c0 < 0 || c1 < 0 || c0 >= colCount || c1 >= colCount
    ) {
      history.pop();
      return false;
    }
    const tmpVal = tbl.rows[r0][c0];
    tbl.rows[r0][c0] = tbl.rows[r1][c1];
    tbl.rows[r1][c1] = tmpVal;
    if (tbl.cellItems) {
      const k0 = `${r0}:${c0}`;
      const k1 = `${r1}:${c1}`;
      const items0 = tbl.cellItems[k0];
      const items1 = tbl.cellItems[k1];
      if (items1 !== undefined) tbl.cellItems[k0] = items1;
      else delete tbl.cellItems[k0];
      if (items0 !== undefined) tbl.cellItems[k1] = items0;
      else delete tbl.cellItems[k1];
      if (!Object.keys(tbl.cellItems).length) delete tbl.cellItems;
    }
  } else if (action === 'equalize-cols') {
    tbl.colWidths = Array.from({ length: colCount }, () => Math.round((100 / colCount) * 10) / 10);
  } else if (action === 'reset-row-height') {
    tbl.rowHeights = tbl.rowHeights || tbl.rows.map(() => null);
    if (typeof payload.row === 'number') tbl.rowHeights[payload.row] = null;
    else tbl.rowHeights = tbl.rows.map(() => null);
  } else if (action === 'clear-cells' && Array.isArray(payload.cells)) {
    payload.cells.forEach(({ r, c }) => {
      if (tbl.rows[r] && tbl.rows[r][c] !== undefined) tbl.rows[r][c] = '';
      if (tbl.cellItems && tbl.cellItems[`${r}:${c}`]) delete tbl.cellItems[`${r}:${c}`];
    });
    if (tbl.cellItems && !Object.keys(tbl.cellItems).length) delete tbl.cellItems;
  } else if (action === 'remove') {
    if ((!tableKey || tableKey === 'table') && isStandaloneTable(target)) {
      history.pop();
      deleteNode(nodeId);
      return true;
    }
    if (!tableKey || tableKey === 'table') {
      delete target.table;
      detachBlockFromContainersAndRows(target, 'table');
    } else if (Array.isArray(target.blocks)) {
      target.blocks = target.blocks.filter(b => b.id !== tableKey);
      detachBlockFromContainersAndRows(target, tableKey);
      if (!target.blocks.length) delete target.blocks;
    }
  } else {
    history.pop();
    return false;
  }

  normalizeNode(target);
  delete measuredHeights[nodeId];
  layout();
  persist();
  render();
  return true;
}

function updateCardCustomBlock(nodeId, blockId, patch, skipHistory = false) {
  const target = node(nodeId);
  if (!target || !Array.isArray(target.blocks)) return false;
  const blk = target.blocks.find(b => b.id === blockId);
  if (!blk) return false;
  if (!skipHistory) pushHistory();
  Object.assign(blk, patch);
  normalizeNode(target);
  delete measuredHeights[nodeId];
  layout();
  persist();
  render();
  return true;
}

function collectBlockSubtreeIds(target, rootIds) {
  const blockIds = new Set();
  const rowIds = new Set();
  if (!target || !Array.isArray(rootIds)) return { blockIds, rowIds };
  const blocks = Array.isArray(target.blocks) ? target.blocks : [];
  const rows = Array.isArray(target.rows) ? target.rows : [];
  const byId = new Map(blocks.map(b => [b.id, b]));
  const rowById = new Map(rows.map(r => [r.id, r]));
  const pending = [...rootIds];
  while (pending.length) {
    const key = pending.pop();
    if (!key) continue;
    if (rowById.has(key)) {
      if (rowIds.has(key)) continue;
      rowIds.add(key);
      const r = rowById.get(key);
      (r.cols || []).forEach(c => (c.keys || []).forEach(ck => pending.push(ck)));
      continue;
    }
    if (blockIds.has(key)) continue;
    if (byId.has(key)) {
      blockIds.add(key);
      const blk = byId.get(key);
      if (blk.kind === 'container' && Array.isArray(blk.children)) {
        blk.children.forEach(ck => pending.push(ck));
      }
    }
  }
  return { blockIds, rowIds };
}

function removeCardCustomBlock(nodeId, blockId, opts = {}) {
  const target = node(nodeId);
  if (!target || !Array.isArray(target.blocks)) return false;
  const blk = target.blocks.find(b => b.id === blockId);
  if (!blk) return false;
  if (isBlockLockedByContainer(target, blockId, true)) {
    toast('Container is locked — unlock it to change layout');
    return false;
  }
  const deleteChildren = opts.deleteChildren === true || Boolean(blk.kind === 'container' && (blk.textBox || isListGroup(blk)));
  if (!opts.skipHistory) pushHistory();

  const toRemove = new Set([blockId]);
  const rowsToRemove = new Set();
  if (blk.kind === 'container' && deleteChildren) {
    const sub = collectBlockSubtreeIds(target, [blockId]);
    sub.blockIds.forEach(id => toRemove.add(id));
    sub.rowIds.forEach(rid => rowsToRemove.add(rid));
  } else if (blk.kind === 'container' && Array.isArray(blk.children) && blk.children.length) {
    // Ungroup: lift container's children safely back into its parent container or top-level blockOrder
    const hostCtr = target.blocks.find(b => b.kind === 'container' && Array.isArray(b.children) && b.children.includes(blockId));
    if (hostCtr) {
      const cIdx = hostCtr.children.indexOf(blockId);
      if (cIdx >= 0) hostCtr.children.splice(cIdx, 1, ...blk.children);
    } else {
      target.blockOrder = effectiveBlockOrder(target);
      const cIdx = target.blockOrder.indexOf(blockId);
      if (cIdx >= 0) target.blockOrder.splice(cIdx, 1, ...blk.children);
    }
  }

  target.blocks = target.blocks.filter(b => !toRemove.has(b.id));
  if (rowsToRemove.size && Array.isArray(target.rows)) {
    target.rows = target.rows.filter(r => !rowsToRemove.has(r.id));
    if (!target.rows.length) delete target.rows;
  }
  toRemove.forEach(id => {
    detachBlockFromContainersAndRows(target, id);
    if (target.indents) delete target.indents[id];
  });
  rowsToRemove.forEach(rid => {
    detachBlockFromContainersAndRows(target, rid);
  });
  if (Array.isArray(target.blockOrder)) {
    target.blockOrder = target.blockOrder.filter(k => !toRemove.has(k) && !rowsToRemove.has(k));
  }
  if (!target.blocks.length) delete target.blocks;
  normalizeNode(target);
  delete measuredHeights[nodeId];
  if (!opts.skipRender) {
    layout();
    persist();
    render();
  }
  return true;
}

function cardHasBodyContent(n) {
  if (!n) return false;
  if (n.subtitle && String(n.subtitle).trim()) return true;
  if (n.content && (
    (n.content.kind === 'text' && String(n.content.text || '').trim()) ||
    ((n.content.kind === 'bullets' || n.content.kind === 'check') && Array.isArray(n.content.items) && n.content.items.length > 0)
  )) return true;
  if (n.table) return true;
  if (Array.isArray(n.blocks) && n.blocks.length > 0) return true;
  const st = typeof effectiveStyle === 'function' ? effectiveStyle(n) : (n.style || {});
  if (st.progressMode && st.progressMode !== 'none') return true;
  return false;
}

function isHeaderlessCard(n, isEditingTitle = false) {
  if (!n || isEditingTitle) return false;
  if (typeof isPageTextBlock === 'function' && isPageTextBlock(n)) return false;
  if (typeof isCanvasContainer === 'function' && isCanvasContainer(n)) return false;
  if (typeof isCanvasMedia === 'function' && isCanvasMedia(n)) return false;
  if (typeof isStandaloneTable === 'function' && isStandaloneTable(n)) return false;
  const hasTitleText = Boolean(String(n.title || '').trim());
  const hasTitleHtml = Boolean(n.titleHtml && String(n.titleHtml).replace(/<[^>]+>/g, '').replace(/[\u200B\uFEFF]/g, '').trim());
  return !hasTitleText && !hasTitleHtml && cardHasBodyContent(n);
}

function deleteCardStructuralBlocks(nodeId, blockIds) {
  const target = node(nodeId);
  const rawIds = Array.from(new Set((Array.isArray(blockIds) ? blockIds : [blockIds]).filter(Boolean)));
  if (!target || !rawIds.length) return false;

  // Filter out locked custom blocks up front so we can inform the user clearly
  let hadLocked = false;
  const deletable = [];
  for (const bid of rawIds) {
    if (bid === 'head') {
      if (String(target.title || '').trim() || target.titleHtml) deletable.push('head');
      continue;
    }
    const isCustom = Array.isArray(target.blocks) && target.blocks.some(b => b.id === bid);
    if (isCustom && isBlockLockedByContainer(target, bid, true)) {
      hadLocked = true;
      continue;
    }
    deletable.push(bid);
  }
  if (!deletable.length) {
    if (hadLocked) toast('Container is locked — unlock it to delete');
    return false;
  }

  pushHistory();
  const toRemoveBlocks = new Set();
  const toRemoveRows = new Set();
  let removedCount = 0;

  for (const bid of deletable) {
    if (bid === 'head') {
      if (target.title || target.titleHtml) {
        target.title = '';
        delete target.titleHtml;
        delete measuredHeights[target.id];
        removedCount++;
      }
      continue;
    }
    if (bid === 'subtitle') {
      if (target.subtitle) {
        target.subtitle = '';
        delete target.subtitleHtml;
        detachBlockFromContainersAndRows(target, 'subtitle');
        removedCount++;
      }
      continue;
    }
    if (bid === 'note') {
      if (target.content) {
        target.content = null;
        delete target.noteHtmlLines;
        detachBlockFromContainersAndRows(target, 'note');
        removedCount++;
      }
      continue;
    }
    if (bid === 'table') {
      if (target.table) {
        delete target.table;
        detachBlockFromContainersAndRows(target, 'table');
        removedCount++;
      }
      continue;
    }
    if (bid === 'widget') {
      if (target.style && target.style.progressMode && target.style.progressMode !== 'none') {
        target.style.progressMode = 'none';
        detachBlockFromContainersAndRows(target, 'widget');
        removedCount++;
      }
      continue;
    }
    if (Array.isArray(target.blocks) && target.blocks.some(b => b.id === bid)) {
      const sub = collectBlockSubtreeIds(target, [bid]);
      sub.blockIds.forEach(id => toRemoveBlocks.add(id));
      sub.rowIds.forEach(rid => toRemoveRows.add(rid));
      removedCount++;
    }
  }

  if (!removedCount) {
    history.pop();
    return false;
  }

  if (Array.isArray(target.blocks) && toRemoveBlocks.size) {
    target.blocks = target.blocks.filter(b => !toRemoveBlocks.has(b.id));
    if (!target.blocks.length) delete target.blocks;
  }
  if (Array.isArray(target.rows) && toRemoveRows.size) {
    target.rows = target.rows.filter(r => !toRemoveRows.has(r.id));
    if (!target.rows.length) delete target.rows;
  }
  toRemoveBlocks.forEach(id => {
    detachBlockFromContainersAndRows(target, id);
    if (target.indents) delete target.indents[id];
  });
  toRemoveRows.forEach(rid => {
    detachBlockFromContainersAndRows(target, rid);
  });
  if (Array.isArray(target.blockOrder)) {
    target.blockOrder = target.blockOrder.filter(k => !toRemoveBlocks.has(k) && !toRemoveRows.has(k));
  }

  normalizeNode(target);
  delete measuredHeights[nodeId];
  layout();
  persist();
  render();
  if (hadLocked) toast('Skipped locked container — unlock it to delete');
  return true;
}

function captureBlockBundle(target, rawIds) {
  if (!target || !Array.isArray(rawIds) || !rawIds.length) return null;
  const uniqueIds = Array.from(new Set(rawIds.filter(k => k && k !== 'head')));
  if (!uniqueIds.length) return null;

  // Exclude any selected block that is already a strict descendant of another selected container
  const descendantSet = new Set();
  for (const id of uniqueIds) {
    const blk = Array.isArray(target.blocks) ? target.blocks.find(b => b.id === id) : null;
    if (blk && blk.kind === 'container' && Array.isArray(blk.children) && blk.children.length) {
      const sub = collectBlockSubtreeIds(target, blk.children);
      sub.blockIds.forEach(cid => descendantSet.add(cid));
    }
  }
  const rootIds = uniqueIds.filter(id => !descendantSet.has(id));
  if (!rootIds.length) return null;

  const { blockIds, rowIds } = collectBlockSubtreeIds(target, rootIds);
  const blocks = (Array.isArray(target.blocks) ? target.blocks : [])
    .filter(b => blockIds.has(b.id))
    .map(b => structuredClone(b));
  const rows = (Array.isArray(target.rows) ? target.rows : [])
    .filter(r => rowIds.has(r.id))
    .map(r => structuredClone(r));
  const indents = {};
  if (target.indents && typeof target.indents === 'object') {
    for (const id of [...rootIds, ...blockIds]) {
      if (target.indents[id]) indents[id] = target.indents[id];
    }
  }
  const specials = {};
  for (const id of rootIds) {
    if (id === 'table' && target.table) specials.table = structuredClone(target.table);
    else if (id === 'subtitle' && target.subtitle) specials.subtitle = { text: target.subtitle, html: target.subtitleHtml || '' };
    else if (id === 'note' && target.content) specials.note = { content: structuredClone(target.content), htmlLines: structuredClone(target.noteHtmlLines || null) };
  }
  if (!blocks.length && !Object.keys(specials).length) return null;
  return {
    kind: 'blocks',
    sourceNodeId: target.id,
    rootIds,
    blocks,
    rows,
    indents,
    specials
  };
}

function pasteBlockBundleToNode(target, bundle, placement = {}) {
  if (!target || !bundle || bundle.kind !== 'blocks') return [];
  target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
  const usedBlockIds = new Set(target.blocks.map(b => b.id));
  const usedRowIds = new Set((Array.isArray(target.rows) ? target.rows : []).map(r => r.id));

  const nextBlkId = () => {
    let id;
    do { id = 'blk_' + Math.random().toString(36).slice(2, 8); } while (usedBlockIds.has(id));
    usedBlockIds.add(id);
    return id;
  };
  const nextRowId = () => {
    let id;
    do { id = 'row_' + Math.random().toString(36).slice(2, 8); } while (usedRowIds.has(id));
    usedRowIds.add(id);
    return id;
  };

  const idMap = new Map();
  (bundle.blocks || []).forEach(b => idMap.set(b.id, nextBlkId()));
  (bundle.rows || []).forEach(r => idMap.set(r.id, nextRowId()));

  const clonedBlocks = (bundle.blocks || []).map(src => {
    const copy = structuredClone(src);
    copy.id = idMap.get(src.id);
    if (copy.kind === 'container' && Array.isArray(copy.children)) {
      copy.children = copy.children.map(ck => idMap.get(ck) || ck).filter(ck => idMap.has(ck) || Array.from(idMap.values()).includes(ck));
    }
    return copy;
  });

  const clonedRows = (bundle.rows || []).map(src => {
    const copy = structuredClone(src);
    copy.id = idMap.get(src.id);
    copy.cols = (copy.cols || []).map(c => ({
      ...c,
      keys: (c.keys || []).map(ck => idMap.get(ck) || ck)
    }));
    return copy;
  });

  const newRootIds = [];
  for (const oldRoot of bundle.rootIds || []) {
    if (idMap.has(oldRoot)) {
      newRootIds.push(idMap.get(oldRoot));
    } else if (oldRoot === 'table' && bundle.specials?.table) {
      const tblBlk = { id: nextBlkId(), kind: 'table', table: structuredClone(bundle.specials.table) };
      clonedBlocks.push(tblBlk);
      newRootIds.push(tblBlk.id);
    } else if (oldRoot === 'subtitle' && bundle.specials?.subtitle) {
      const subBlk = {
        ...createCustomBlockObj('textbox'),
        id: nextBlkId(),
        paragraph: true,
        lineType: 'text',
        text: bundle.specials.subtitle.text || '',
        html: bundle.specials.subtitle.html || ''
      };
      clonedBlocks.push(subBlk);
      newRootIds.push(subBlk.id);
    } else if (oldRoot === 'note' && bundle.specials?.note) {
      const lines = contentToNoteLines(bundle.specials.note.content);
      const htmlLines = Array.isArray(bundle.specials.note.htmlLines) ? bundle.specials.note.htmlLines : [];
      lines.forEach((line, idx) => {
        const para = {
          ...createCustomBlockObj('textbox'),
          id: nextBlkId(),
          paragraph: true,
          placeholder: '',
          lineType: line.type || 'text',
          done: Boolean(line.done),
          text: line.text || '',
          html: htmlLines[idx] || ''
        };
        clonedBlocks.push(para);
        newRootIds.push(para.id);
      });
    }
  }

  if (!newRootIds.length) return [];

  target.blocks.push(...clonedBlocks);
  if (clonedRows.length) {
    target.rows = Array.isArray(target.rows) ? target.rows : [];
    target.rows.push(...clonedRows);
  }
  if (bundle.indents) {
    for (const [oldId, depth] of Object.entries(bundle.indents)) {
      const mapped = idMap.get(oldId);
      if (mapped && depth > 0) {
        target.indents = target.indents || {};
        target.indents[mapped] = depth;
      }
    }
  }

  target.blockOrder = effectiveBlockOrder(target);
  const destCtr = placement.containerId
    ? target.blocks.find(b => b.id === placement.containerId && b.kind === 'container' && !isListGroup(b) && !b.textBox && !b.locked)
    : null;

  if (destCtr) {
    destCtr.collapsed = false;
    destCtr.children = Array.isArray(destCtr.children) ? destCtr.children : [];
    destCtr.children.push(...newRootIds);
  } else if (placement.afterKey && !isBlockLockedByContainer(target, placement.afterKey, false)) {
    let anchor = placement.afterKey;
    for (const newId of newRootIds) {
      if (placeBlock(target, newId, anchor, 'below')) {
        anchor = newId;
      } else if (!target.blockOrder.includes(newId)) {
        target.blockOrder.push(newId);
      }
    }
  } else {
    newRootIds.forEach(id => {
      if (!target.blockOrder.includes(id)) target.blockOrder.push(id);
    });
  }

  normalizeNode(target);
  return newRootIds;
}

function captureNodeBundle(rawNodeIds) {
  const validIds = Array.from(new Set((Array.isArray(rawNodeIds) ? rawNodeIds : [rawNodeIds]).filter(id => Boolean(node(id)))));
  if (!validIds.length) return null;
  const idSet = new Set(validIds);
  // Keep only top-most selected roots (avoid duplicating descendants of another selected node)
  const topIds = validIds.filter(id => {
    let cur = node(id);
    const seen = new Set();
    while (cur && cur.parent !== null && !seen.has(cur.id)) {
      seen.add(cur.id);
      if (idSet.has(cur.parent)) return false;
      cur = node(cur.parent);
    }
    return true;
  });
  const subtrees = topIds.map(rootId => {
    const src = node(rootId);
    const desc = descendants(rootId);
    return {
      rootId,
      items: [src, ...desc].map(n => structuredClone(n))
    };
  });
  return {
    kind: 'nodes',
    sourceRootIds: topIds,
    subtrees
  };
}

function ensureExplicitCounterGroupForLiveNode(origNode) {
  if (!origNode || origNode._studioCard) return '';
  if (typeof origNode.counterGroupId === 'string' && origNode.counterGroupId.trim()) {
    return origNode.counterGroupId.trim();
  }
  if (!isCountingCardNode(origNode) && !sequenceTemplateForNode(origNode)) return '';
  const legacyKey = resolveCounterGroupId(origNode, nodes);
  const nextGid = newCounterGroupId();
  if (legacyKey) {
    for (const m of nodes) {
      if (!m._studioCard && !m.counterGroupId && resolveCounterGroupId(m, nodes) === legacyKey) {
        m.counterGroupId = nextGid;
      }
    }
  } else {
    origNode.counterGroupId = nextGid;
  }
  return origNode.counterGroupId || nextGid;
}

function subtreeEndIndexInNodes(anchorId) {
  const aIdx = nodes.findIndex(n => n.id === anchorId);
  if (aIdx < 0) return nodes.length;
  const subSet = new Set([anchorId, ...descendants(anchorId).map(d => d.id)]);
  let lastIdx = aIdx;
  for (let i = aIdx; i < nodes.length; i++) {
    if (subSet.has(nodes[i].id)) lastIdx = i;
  }
  return lastIdx + 1;
}

function remapClonedSubtreeCounterGroups(sub, idMap, clones, isContainerClone) {
  if (isContainerClone) {
    const groupIdMap = new Map();
    for (let i = 0; i < sub.items.length; i++) {
      const origItem = sub.items[i];
      const copy = clones[i];
      if (!origItem || !copy) continue;
      const liveOrig = node(origItem.id);
      const oldGid = (typeof origItem.counterGroupId === 'string' && origItem.counterGroupId.trim())
        ? origItem.counterGroupId.trim()
        : ((liveOrig && liveOrig.counterGroupId)
          ? liveOrig.counterGroupId
          : resolveCounterGroupId(origItem, sub.items));
      if (oldGid && (isCountingCardNode(copy) || Boolean(sequenceTemplateForNode(copy)) || origItem.counterGroupId)) {
        if (!groupIdMap.has(oldGid)) groupIdMap.set(oldGid, newCounterGroupId());
        copy.counterGroupId = groupIdMap.get(oldGid);
      }
    }
  } else {
    for (let i = 0; i < sub.items.length; i++) {
      const origItem = sub.items[i];
      const copy = clones[i];
      if (!origItem || !copy) continue;
      const liveOrig = node(origItem.id);
      if (isCountingCardNode(copy) || Boolean(sequenceTemplateForNode(copy)) || origItem.counterGroupId) {
        let keptGid = (typeof origItem.counterGroupId === 'string' && origItem.counterGroupId.trim())
          ? origItem.counterGroupId.trim()
          : '';
        if (!keptGid && liveOrig) {
          keptGid = ensureExplicitCounterGroupForLiveNode(liveOrig);
        }
        if (keptGid) {
          copy.counterGroupId = keptGid;
        }
      }
    }
  }
}

function pasteNodeBundle(bundle, anchorNodeId = null, opts = {}) {
  if (!bundle || bundle.kind !== 'nodes' || !Array.isArray(bundle.subtrees) || !bundle.subtrees.length) return [];
  const anchor = anchorNodeId ? node(anchorNodeId) : null;
  const pastingAlongsideSource = Boolean(anchor && bundle.sourceRootIds && bundle.sourceRootIds.includes(anchor.id));

  if (isFreeformMode()) {
    const inPage = isPageMode();
    const pageRoot = inPage ? ensurePageRoot(nodes) : null;
    let destParentId = pageRoot ? pageRoot.id : null;
    let insertIndex = nodes.length;
    let inheritGridCol = undefined;
    let inheritGridSpan = undefined;

    if (anchor && !(typeof isPageRoot === 'function' && isPageRoot(anchor))) {
      const anchorIsCtr = typeof isCanvasContainer === 'function' && isCanvasContainer(anchor);
      if (anchorIsCtr && !pastingAlongsideSource && !opts.insertAfterAnchor) {
        destParentId = anchor.id;
        insertIndex = subtreeEndIndexInNodes(anchor.id);
      } else {
        destParentId = anchor.parent !== undefined ? anchor.parent : (pageRoot ? pageRoot.id : null);
        insertIndex = subtreeEndIndexInNodes(anchor.id);
        if (Number.isInteger(anchor.gridCol)) inheritGridCol = anchor.gridCol;
        if (anchor.gridSpan !== undefined) inheritGridSpan = anchor.gridSpan;
      }
    }

    const createdRoots = [];
    const allClones = [];
    let offsetIdx = 0;

    for (const sub of bundle.subtrees) {
      const idMap = new Map();
      sub.items.forEach(item => idMap.set(item.id, uid()));
      const rootItem = sub.items.find(it => it.id === sub.rootId) || sub.items[0];
      const isContainerClone = Boolean(
        (rootItem && typeof isCanvasContainer === 'function' && isCanvasContainer(rootItem)) ||
        sub.items.length > 1
      );
      const subClones = [];

      for (const item of sub.items) {
        const copy = structuredClone(item);
        const newId = idMap.get(item.id);
        const isRootItem = item.id === sub.rootId;
        copy.id = newId;
        copy.parent = isRootItem ? destParentId : (idMap.get(item.parent) ?? destParentId);
        if (isRootItem) {
          if (destParentId === null) {
            copy.x = Math.round((Number.isFinite(Number(item.x)) ? Number(item.x) : 0) + 28 + offsetIdx * 12);
            copy.y = Math.round((Number.isFinite(Number(item.y)) ? Number(item.y) : 0) + 28 + offsetIdx * 12);
          } else {
            if (inheritGridCol !== undefined) copy.gridCol = inheritGridCol;
            if (inheritGridSpan !== undefined && copy.gridSpan === undefined) copy.gridSpan = inheritGridSpan;
          }
          if (copy.mapping && copy.mapping.location === 'root') copy.mapping.location = 'auto';
        }
        const seqTpl = sequenceTemplateForNode(copy);
        if (seqTpl && copy.style) {
          copy.style.templateId = seqTpl.id;
          delete copy.style.manualSequenceKeys;
        }
        subClones.push(copy);
      }

      remapClonedSubtreeCounterGroups(sub, idMap, subClones, isContainerClone);
      subClones.forEach(c => allClones.push(normalizeNode(c)));
      createdRoots.push(idMap.get(sub.rootId));
      offsetIdx++;
    }

    nodes.splice(insertIndex, 0, ...allClones);
    syncSequenceSiblingStyles();
    return createdRoots;
  }

  const root = rootNode();
  let destParentId = root ? root.id : null;
  let insertIndex = nodes.length;

  if (anchor) {
    if ((pastingAlongsideSource || opts.insertAfterAnchor) && anchor.parent !== null) {
      destParentId = anchor.parent;
      insertIndex = subtreeEndIndexInNodes(anchor.id);
    } else {
      destParentId = anchor.id;
      anchor.collapsed = false;
      insertIndex = nodes.length;
    }
  }
  if (!destParentId) return [];

  const createdRoots = [];
  const allClones = [];
  for (const sub of bundle.subtrees) {
    const idMap = new Map();
    sub.items.forEach(item => idMap.set(item.id, uid()));
    const rootItem = sub.items.find(it => it.id === sub.rootId) || sub.items[0];
    const isContainerClone = Boolean(
      rootItem && typeof isCanvasContainer === 'function' && isCanvasContainer(rootItem)
    );
    const subClones = [];
    sub.items.forEach(item => {
      const copy = structuredClone(item);
      copy.id = idMap.get(item.id);
      copy.parent = item.id === sub.rootId ? destParentId : idMap.get(item.parent);
      if (item.id === sub.rootId && copy.mapping && copy.mapping.location === 'root') {
        copy.mapping.location = 'auto';
      }
      const seqTpl = sequenceTemplateForNode(copy);
      if (seqTpl && copy.style) {
        copy.style.templateId = seqTpl.id;
        delete copy.style.manualSequenceKeys;
      }
      subClones.push(copy);
    });
    remapClonedSubtreeCounterGroups(sub, idMap, subClones, isContainerClone);
    subClones.forEach(c => allClones.push(normalizeNode(c)));
    createdRoots.push(idMap.get(sub.rootId));
  }

  nodes.splice(insertIndex, 0, ...allClones);
  syncSequenceSiblingStyles();
  return createdRoots;
}

function resolveAutoNumber(n, item = null, context = {}) {
  const scope = context && context.scope === 'inline' ? 'inline' : 'card';
  if (item && typeof item === 'object') {
    const manualText = typeof item.text === 'string' ? item.text.trim() : '';
    if (item.auto === false) return manualText;
    if (manualText && item.auto !== true) return manualText;
  }
  let idx = Number.isFinite(Number(context?.index)) && Number(context.index) >= 1 ? Math.round(Number(context.index)) : 0;
  if (!idx && n) {
    if (scope === 'inline') {
      if (context.containerId && Array.isArray(n.blocks)) {
        const host = n.blocks.find(b => b.kind === 'container' && Array.isArray(b.children) && b.children.includes(context.containerId));
        if (host) {
          const sibCols = host.children
            .map(cid => n.blocks.find(b => b.id === cid))
            .filter(b => b && b.kind === 'container' && b.containerHeader === 'num-cell');
          const pos = sibCols.findIndex(b => b.id === context.containerId);
          idx = pos >= 0 ? pos + 1 : 1;
        }
      } else if (context.blockId && Array.isArray(n.blocks)) {
        const host = parentContainerOf(n, context.blockId);
        const keyList = host ? (host.children || []) : effectiveBlockOrder(n);
        const badgeBlocks = keyList
          .map(k => n.blocks.find(b => b.id === k))
          .filter(b => b && b.kind === 'attachment' && b.attachment && b.attachment.category === 'badge');
        const pos = badgeBlocks.findIndex(b => b.id === context.blockId);
        idx = pos >= 0 ? pos + 1 : 1;
      }
    } else if (n.counterGroupId || isCountingCardNode(n)) {
      const counterPos = getCounterCardPosition(n, nodes);
      idx = counterPos.displayNum || 1;
    } else {
      const sibs = nodes.filter(s => s.parent === n.parent && !s._studioCard);
      const pos = sibs.findIndex(s => s.id === n.id);
      idx = pos >= 0 ? pos + 1 : 1;
    }
  }
  if (!idx) idx = 1;
  const fmt = (item && item.autoFormat) || (context && context.format) || 'leading-zero';
  if (fmt === 'plain') return String(idx);
  if (fmt === 'alpha') return String.fromCharCode(64 + ((idx - 1) % 26) + 1);
  if (fmt === 'prefix') {
    const pfx = (item && item.prefix) || (context && context.prefix) || 'STEP';
    return `${pfx} ${String(idx).padStart(2, '0')}`;
  }
  return String(idx).padStart(2, '0');
}

function enforceAttachmentFrameGuardrails(target, opts = {}) {
  if (!target || !Array.isArray(target.attachments) || !target.attachments.length) return [];
  const st = effectiveStyle(target);
  const badShape = !FRAME_COMPATIBLE_SHAPES.has(st.shape);
  const badEdge = SCULPTED_EDGE_CUTS.has(st.edgeCut);
  if (!badShape && !badEdge) return [];
  const detached = [];
  target.attachments = target.attachments.filter(a => {
    if (a && a.category === 'mount' && (a.type === 'browser-frame' || a.type === 'filmstrip-frame')) {
      detached.push(a.type);
      return false;
    }
    return true;
  });
  if (!target.attachments.length) delete target.attachments;
  if (detached.length && !opts.silent && typeof toast === 'function') {
    toast('Detached frame mount incompatible with this card shape or edge');
  }
  return detached;
}

function upsertNodeAttachment(nodeOrId, attSpec, opts = {}) {
  const target = typeof nodeOrId === 'string' ? node(nodeOrId) : nodeOrId;
  if (!target || !attSpec) return null;
  const clean = normalizeAttachment(attSpec);
  if (!clean) return null;
  if (!opts.skipHistory && !opts.silent && typeof nodeOrId === 'string') pushHistory();
  target.style = target.style || {};
  target.attachments = Array.isArray(target.attachments) ? target.attachments.slice() : [];

  // Replace matching category+anchor (or existing frame mount)
  const isFrame = clean.category === 'mount' && FRAME_MOUNT_TYPES.has(clean.type);
  const matchIdx = target.attachments.findIndex(a =>
    (attSpec.id && a.id === attSpec.id) ||
    (isFrame && a.category === 'mount' && FRAME_MOUNT_TYPES.has(a.type)) ||
    (!isFrame && a.category === clean.category && a.anchor === clean.anchor)
  );
  if (matchIdx >= 0) {
    clean.id = target.attachments[matchIdx].id;
    target.attachments[matchIdx] = clean;
  } else {
    target.attachments.push(clean);
  }

  // Clear conflicting legacy singleton fields
  const curSt = effectiveStyle(target);
  if (clean.category === 'badge') {
    if (curSt.badgeMode !== 'none') target.style.badgeMode = 'none';
    if (clean.auto !== false && !target.counterGroupId) {
      target.counterGroupId = newCounterGroupId();
    }
  }
  if (clean.category === 'icon' && curSt.icon !== 'none') {
    target.style.icon = 'none';
  }
  if (clean.category === 'mount') {
    if (['top-tape', 'corner-tape', 'washi-diagonal'].includes(clean.type) && curSt.shadow === 'tape') {
      target.style.shadow = 'none';
    }
    if (['tech-corners', 'photo-corners'].includes(clean.type) && curSt.shadow === 'hud') {
      target.style.shadow = 'none';
    }
    if (clean.type === 'browser-frame' || clean.type === 'filmstrip-frame') {
      if (!FRAME_COMPATIBLE_SHAPES.has(curSt.shape)) {
        target.style.shape = 'rounded';
      }
      if (SCULPTED_EDGE_CUTS.has(curSt.edgeCut)) {
        target.style.edgeCut = 'smooth';
      }
    }
  }
  if (clean.category === 'sticker' && clean.type === 'sparkles' && curSt.shadow === 'sparkle') {
    target.style.shadow = 'none';
  }

  delete measuredHeights[target.id];
  if (!opts.silent && typeof nodeOrId === 'string') {
    layout();
    persist();
    render();
  }
  return clean;
}

function removeNodeAttachment(nodeOrId, attId, opts = {}) {
  const target = typeof nodeOrId === 'string' ? node(nodeOrId) : nodeOrId;
  if (!target || !Array.isArray(target.attachments)) return false;
  const idx = target.attachments.findIndex(a => a.id === attId);
  if (idx < 0) return false;
  if (!opts.skipHistory && !opts.silent && typeof nodeOrId === 'string') pushHistory();
  const [removed] = target.attachments.splice(idx, 1);
  if (!target.attachments.length) delete target.attachments;

  // No-ghost guardrail: clear matching legacy singleton fields when the last equivalent attachment is removed
  target.style = target.style || {};
  const remaining = target.attachments || [];
  const curSt = effectiveStyle(target);
  if (removed.category === 'badge' && !remaining.some(a => a.category === 'badge')) {
    target.style.badgeMode = 'none';
    target.capLabel = '';
    if (['pill-cap', 'notch-pill', 'doodle-tab', 'ink-tag'].includes(curSt.headerStyle)) {
      target.style.headerStyle = 'none';
    }
  }
  if (removed.category === 'icon' && !remaining.some(a => a.category === 'icon')) {
    target.style.icon = 'none';
  }
  if (removed.category === 'mount') {
    if (['top-tape', 'corner-tape', 'washi-diagonal'].includes(removed.type) && curSt.shadow === 'tape') {
      target.style.shadow = 'none';
    }
    if (['tech-corners', 'photo-corners'].includes(removed.type) && curSt.shadow === 'hud') {
      target.style.shadow = 'none';
    }
  }
  if (removed.category === 'sticker' && removed.type === 'sparkles' && curSt.shadow === 'sparkle') {
    target.style.shadow = 'none';
  }

  delete measuredHeights[target.id];
  if (!opts.silent && typeof nodeOrId === 'string') {
    layout();
    persist();
    render();
  }
  return true;
}

function updateNodeAttachmentColors(nodeOrId, attOrBlockId, patch = {}, opts = {}) {
  const target = typeof nodeOrId === 'string' ? node(nodeOrId) : nodeOrId;
  if (!target || !attOrBlockId || !patch || typeof patch !== 'object') return false;
  let attObj = null;
  if (Array.isArray(target.attachments)) {
    attObj = target.attachments.find(a => a && a.id === attOrBlockId) || null;
  }
  if (!attObj && Array.isArray(target.blocks)) {
    const blk = target.blocks.find(b => b && b.kind === 'attachment' && (b.id === attOrBlockId || b.attachment?.id === attOrBlockId));
    if (blk && blk.attachment) attObj = blk.attachment;
  }
  if (!attObj) return false;
  if (!opts.skipHistory && !opts.silent && typeof nodeOrId === 'string') pushHistory();
  ['color', 'inkColor', 'accentColor'].forEach(key => {
    if (!(key in patch)) return;
    const raw = patch[key];
    if (raw === '' || raw === null || raw === undefined) {
      if (key === 'color') attObj.color = '';
      else delete attObj[key];
    } else if (typeof raw === 'string') {
      const cleaned = cleanHex(raw, '');
      if (cleaned) attObj[key] = cleaned;
      else if (key === 'color') attObj.color = '';
      else delete attObj[key];
    }
  });
  delete measuredHeights[target.id];
  if (!opts.silent && typeof nodeOrId === 'string') { layout(); persist(); render(); }
  return true;
}

function toggleAttachmentPlacement(nodeOrId, attOrBlockId, opts = {}) {
  const target = typeof nodeOrId === 'string' ? node(nodeOrId) : nodeOrId;
  if (!target || !attOrBlockId) return null;
  const attIdx = Array.isArray(target.attachments) ? target.attachments.findIndex(a => a.id === attOrBlockId) : -1;
  if (attIdx >= 0) {
    const att = target.attachments[attIdx];
    if (att.category === 'mount' && FRAME_MOUNT_TYPES.has(att.type)) return null;
    if (!opts.skipHistory && !opts.silent && typeof nodeOrId === 'string') pushHistory();
    target.attachments.splice(attIdx, 1);
    if (!target.attachments.length) delete target.attachments;
    const savedAnchor = att.anchor && att.anchor !== 'inline' ? att.anchor : 'top-left';
    const blk = {
      id: 'blk_' + Math.random().toString(36).slice(2, 8),
      kind: 'attachment',
      attachment: { ...structuredClone(att), anchor: 'inline' },
      savedAnchor
    };
    target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
    target.blocks.push(blk);
    const ord = effectiveBlockOrder(target);
    if (!ord.includes(blk.id)) ord.push(blk.id);
    target.blockOrder = ord;
    delete measuredHeights[target.id];
    if (!opts.silent && typeof nodeOrId === 'string') { layout(); persist(); render(); }
    return blk;
  }
  const blkIdx = Array.isArray(target.blocks)
    ? target.blocks.findIndex(b => b.kind === 'attachment' && (b.id === attOrBlockId || b.attachment?.id === attOrBlockId))
    : -1;
  if (blkIdx >= 0) {
    if (!opts.skipHistory && !opts.silent && typeof nodeOrId === 'string') pushHistory();
    const [blk] = target.blocks.splice(blkIdx, 1);
    detachBlockFromContainersAndRows(target, blk.id);
    if (Array.isArray(target.blockOrder)) target.blockOrder = target.blockOrder.filter(k => k !== blk.id);
    if (!target.blocks.length) delete target.blocks;
    const restoredAnchor = VALID_ATTACHMENT_ANCHORS.includes(blk.savedAnchor) && blk.savedAnchor !== 'inline'
      ? blk.savedAnchor
      : (blk.attachment.category === 'sticker' ? 'top-right' : 'top-left');
    const restored = normalizeAttachment({ ...structuredClone(blk.attachment), anchor: restoredAnchor });
    target.attachments = Array.isArray(target.attachments) ? target.attachments : [];
    target.attachments.push(restored);
    delete measuredHeights[target.id];
    if (!opts.silent && typeof nodeOrId === 'string') { layout(); persist(); render(); }
    return restored;
  }
  return null;
}

function fillCardTemplate(n, tpl, paletteIdx = -1, opts = {}) {
    const prev = n.style || {};
    const preserved = {};
    if (prev.customWidth) preserved.customWidth = prev.customWidth;
    if (prev.customHeight) preserved.customHeight = prev.customHeight;
    const styleCopy = structuredClone(tpl.style);
    if (Array.isArray(tpl.siblingPalette) && tpl.siblingPalette.length && paletteIdx >= 0) {
      const swatch = tpl.siblingPalette[paletteIdx % tpl.siblingPalette.length];
      if (swatch) Object.assign(styleCopy, swatch);
    }
    if (isFramelessAudioObject(n) && !tpl.audioOnly && !(tpl.audioConfig && typeof tpl.audioConfig === 'object')) {
      return;
    }
    n.style = { ...preserved, ...styleCopy, templateId: tpl.id };
    delete n.style.manualSequenceKeys;
    n.attachments = structuredClone(tpl.attachments || []);
    if (tpl.capLabel) n.capLabel = tpl.capLabel;
    if (isCanvasAudio(n)) {
      if (tpl.audioConfig && typeof tpl.audioConfig === 'object') {
        const ac = { ...tpl.audioConfig };
        if (ac.navigator !== undefined && ac.navEnabled === undefined) {
          ac.navEnabled = ac.navigator !== 'none';
          if (ac.navigator !== 'none' && ac.lastNavigator === undefined) ac.lastNavigator = ac.navigator;
        }
        n.media = normalizeCanvasMediaConfig({ ...(n.media || {}), ...ac });
        if (isFramelessAudioNav(n.media.navigator)) {
          n.attachments = [];
          delete n.style.customHeight;
          delete n.style.customWidth;
        }
      }
      normalizeNode(n);
      return;
    }
    if (tpl.seedSubtitle && !n.subtitle) n.subtitle = tpl.seedSubtitle;
    if (tpl.seedContent && !n.content && !n.blocks?.some(b=>isListGroup(b))) n.content = structuredClone(tpl.seedContent);
    if (tpl.seedTable && !n.table) n.table = structuredClone(tpl.seedTable);
    if (tpl.seedBlocks) {
      // Keep user-entered blocks and reuse existing template slots on reapplication.
      n.blocks ||= [];
      const occupied = new Set(n.blocks.map(b => b.id));
      for (const block of structuredClone(tpl.seedBlocks)) {
        if (occupied.has(block.id)) continue;
        n.blocks.push(block);
      }
      for (const row of structuredClone(tpl.seedRows || [])) {
        n.rows ||= [];
        if (!n.rows.some(r => r.id === row.id) && !row.cols.some(c => c.keys.some(k => occupied.has(k)))) n.rows.push(row);
      }
    }
    if (tpl.blockOrder) n.blockOrder = [...new Set([...tpl.blockOrder, ...effectiveBlockOrder(n)])];
    const hasCounterSlot = isCountingCardNode(n);
    if (opts && opts.counterGroupId && hasCounterSlot) {
      n.counterGroupId = opts.counterGroupId;
    } else if (hasCounterSlot && (opts?.freshGroup || !n.counterGroupId)) {
      n.counterGroupId = newCounterGroupId();
    } else if (!hasCounterSlot) {
      delete n.counterGroupId;
      delete n.counterStart;
    }
    normalizeNode(n);
}

function applyCardTemplate(targetIds, templateId) {
  const tpl = CARD_TEMPLATES.find(t => t.id === templateId);
  if (!tpl) return false;
  const rawIds = (Array.isArray(targetIds) && targetIds.length ? targetIds : activeSelectedIds())
    .filter(id => Boolean(node(id)));
  const ids = tpl.audioOnly
    ? rawIds
    : rawIds.filter(id => !isFramelessAudioObject(node(id)));
  const finalIds = ids.length ? ids : (!rawIds.length && rootNode() && !isFramelessAudioObject(rootNode()) ? [rootNode().id] : []);
  if (!finalIds.length) return false;
  pushHistory();
  const isCountingTpl = Boolean(
    (tpl.style && tpl.style.badgeMode && tpl.style.badgeMode !== 'none') ||
    (Array.isArray(tpl.attachments) && tpl.attachments.some(a => a && a.category === 'badge' && a.auto !== false))
  );
  const batchGroupId = (finalIds.length > 1 && isCountingTpl) ? newCounterGroupId() : '';
  finalIds.forEach((id, selIdx) => {
    const n = node(id);
    if (!n) return;
    let palIdx = 0;
    if (Array.isArray(tpl.siblingPalette) && tpl.siblingPalette.length) {
      palIdx = finalIds.length > 1 ? selIdx : 0;
    }
    fillCardTemplate(n, tpl, palIdx, {
      counterGroupId: batchGroupId || undefined,
      freshGroup: !batchGroupId && !n.counterGroupId
    });
    delete measuredHeights[id];
  });
  syncSequenceSiblingStyles();
  layout();
  persist();
  render();
  toast(`Applied "${tpl.name}" card template`);
  return true;
}

function insertCardItem(target, spec, dropBlockIndex, preview = false) {
  if (isFramelessAudioObject(target) && spec.kind !== 'audio-nav' && spec.kind !== 'audio-play-style') {
    return null;
  }
  target.style = target.style || {};
  let insertedBlockKey = null;

  if (spec.kind === 'audio-nav' && VALID_AUDIO_NAVIGATORS.includes(spec.value)) {
    const nextEnabled = spec.value !== 'none';
    if (isCanvasAudio(target)) {
      const prev = target.media || {};
      const nextLast = nextEnabled ? spec.value : (prev.lastNavigator && prev.lastNavigator !== 'none' ? prev.lastNavigator : (prev.navigator && prev.navigator !== 'none' ? prev.navigator : 'bar'));
      target.media = normalizeCanvasMediaConfig({ ...prev, navigator: spec.value, navEnabled: nextEnabled, lastNavigator: nextLast });
      if (target.style) delete target.style.customHeight;
    } else if (Array.isArray(target.blocks)) {
      const aud = [...target.blocks].reverse().find(b => b.kind === 'audio');
      if (aud) {
        if (nextEnabled) aud.lastNavigator = spec.value;
        aud.navEnabled = nextEnabled;
        aud.navigator = spec.value;
      }
    }
    normalizeNode(target);
    return null;
  } else if (spec.kind === 'audio-play-style' && VALID_AUDIO_PLAY_STYLES.includes(spec.value)) {
    if (isCanvasAudio(target)) {
      target.media = normalizeCanvasMediaConfig({ ...(target.media || {}), playStyle: spec.value });
    } else if (Array.isArray(target.blocks)) {
      const aud = [...target.blocks].reverse().find(b => b.kind === 'audio');
      if (aud) aud.playStyle = spec.value;
    }
    normalizeNode(target);
    return null;
  } else if (spec.kind === 'progress') {
    target.style.progressMode = spec.value;
    if (spec.value === 'dots' && typeof target.style.ratingVal !== 'number') target.style.ratingVal = 3;
    if ((spec.value === 'bar' || spec.value === 'ring') && typeof target.style.progressVal !== 'number') target.style.progressVal = 65;
    insertedBlockKey = 'widget';
  } else if (spec.kind === 'table') {
    const tableObj = buildTablePreset(spec.value || 'basic').table;
    if (!target.table) {
      target.table = tableObj;
      insertedBlockKey = 'table';
    } else {
      const blk = createCustomBlockObj('table');
      blk.table = tableObj;
      target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
      target.blocks.push(blk);
      insertedBlockKey = blk.id;
    }
  } else if (spec.kind === 'custom-block' && spec.blockKind === 'numlist') {
    const seedRows = [
      bulletRow({ type: 'number', text: 'First step' }),
      bulletRow({ type: 'number', text: 'Second step' }),
      bulletRow({ type: 'number', text: 'Third step' })
    ];
    (target.blocks ||= []).push(...seedRows);
    const group = bulletGroup(target, seedRows.map(r => r.id), 'number');
    group.numberStyle = 'plain';
    insertedBlockKey = group.id;
  } else if (spec.kind === 'custom-block' && spec.blockKind) {
    if (spec.blockKind === 'gallery') {
      const nextLayout = VALID_GALLERY_LAYOUTS.includes(spec.galleryLayout) ? spec.galleryLayout : 'accordion';
      if (isCanvasGallery(target)) {
        const items = Array.isArray(target.media?.items) ? target.media.items : [];
        const patch = { galleryLayout: nextLayout };
        if (nextLayout === 'accordion' && items.length >= 2) patch.activeIndex = Math.min(2, items.length - 1);
        if (target.style) { delete target.style.customWidth; delete target.style.customHeight; }
        target.media = normalizeCanvasMediaConfig({ ...(target.media || {}), ...patch });
        normalizeNode(target);
        return null;
      }
      if (target.media?.mediaType === 'image') {
        convertPhotoToGallery(target.id, nextLayout);
        return null;
      }
      return null;
    }
    if (spec.blockKind === 'audio' && isCanvasAudio(target)) {
      const nextNav = VALID_AUDIO_NAVIGATORS.includes(spec.navigator)
        ? spec.navigator
        : (target.media?.navigator === 'editorial' ? 'bar' : 'editorial');
      target.media = normalizeCanvasMediaConfig({ ...(target.media || {}), navigator: nextNav });
      if (target.style) delete target.style.customHeight;
      normalizeNode(target);
      return null;
    }
    if (spec.blockKind === 'paragraph') {
      const md = spec.mediaData || {};
      const para = bulletRow(
        { type: md.lineType || 'text', text: md.text || '', done: Boolean(md.done) },
        md.html || ''
      );
      if (md.blockAlign) para.blockAlign = md.blockAlign;
      target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
      target.blocks.push(para);
      insertedBlockKey = para.id;
    } else {
      const blk = createCustomBlockObj(spec.blockKind);
      if (spec.blockKind === 'divider' && spec.dividerStyle && VALID_DIVIDERS.includes(spec.dividerStyle)) {
        blk.dividerStyle = spec.dividerStyle;
      }
      if (spec.blockKind === 'attachment' && spec.attachment) {
        const cleanAtt = normalizeAttachment({ ...spec.attachment, anchor: 'inline' });
        if (cleanAtt) blk.attachment = cleanAtt;
      }
      if (spec.blockKind === 'image' && spec.mediaData) {
        if (spec.mediaData.src) blk.src = sanitizeImageSrc(spec.mediaData.src);
        if (Number.isFinite(Number(spec.mediaData.height))) blk.height = Number(spec.mediaData.height);
        if (spec.mediaData.fit === 'contain' || spec.mediaData.fit === 'cover') blk.fit = spec.mediaData.fit;
        if (typeof spec.mediaData.caption === 'string' && spec.mediaData.caption.trim()) blk.caption = spec.mediaData.caption.trim().slice(0, 240);
      }
      if (spec.blockKind === 'video' && spec.mediaData) {
        if (typeof spec.mediaData.url === 'string') blk.url = spec.mediaData.url;
        if (typeof spec.mediaData.embedUrl === 'string') blk.embedUrl = spec.mediaData.embedUrl;
        if (spec.mediaData.isDirectVideo !== undefined) blk.isDirectVideo = Boolean(spec.mediaData.isDirectVideo);
        if (typeof spec.mediaData.youtubeId === 'string' && spec.mediaData.youtubeId) blk.youtubeId = spec.mediaData.youtubeId;
        if (spec.mediaData.trim !== undefined) blk.trim = normalizeVideoTrim(spec.mediaData.trim);
        if (Number.isFinite(Number(spec.mediaData.height))) blk.height = Number(spec.mediaData.height);
        if (typeof spec.mediaData.caption === 'string' && spec.mediaData.caption.trim()) blk.caption = spec.mediaData.caption.trim().slice(0, 240);
      }
      if (spec.blockKind === 'audio') {
        if (VALID_AUDIO_NAVIGATORS.includes(spec.navigator)) blk.navigator = spec.navigator;
        if (spec.mediaData) {
          if (spec.mediaData.src) blk.src = sanitizeAudioSrc(spec.mediaData.src);
          if (typeof spec.mediaData.url === 'string') blk.url = spec.mediaData.url.trim().slice(0, 1000);
          if (typeof spec.mediaData.title === 'string' && spec.mediaData.title.trim()) blk.title = spec.mediaData.title.trim().slice(0, 96);
          if (typeof spec.mediaData.artist === 'string' && spec.mediaData.artist.trim()) blk.artist = spec.mediaData.artist.trim().slice(0, 80);
          if (VALID_AUDIO_NAVIGATORS.includes(spec.mediaData.navigator)) blk.navigator = spec.mediaData.navigator;
          if (VALID_AUDIO_PLAY_STYLES.includes(spec.mediaData.playStyle)) blk.playStyle = spec.mediaData.playStyle;
          if (spec.mediaData.playBtnBg) blk.playBtnBg = spec.mediaData.playBtnBg;
          if (spec.mediaData.playBtnColor) blk.playBtnColor = spec.mediaData.playBtnColor;
          if (spec.mediaData.playBtnAccent) blk.playBtnAccent = spec.mediaData.playBtnAccent;
          if (spec.mediaData.navColor) blk.navColor = spec.mediaData.navColor;
          if (spec.mediaData.navBgColor) blk.navBgColor = spec.mediaData.navBgColor;
          if (spec.mediaData.navThumbColor) blk.navThumbColor = spec.mediaData.navThumbColor;
          if (spec.mediaData.vinylDiscColor) blk.vinylDiscColor = spec.mediaData.vinylDiscColor;
          if (spec.mediaData.vinylLabelColor) blk.vinylLabelColor = spec.mediaData.vinylLabelColor;
          if (spec.mediaData.coverSrc) blk.coverSrc = sanitizeImageSrc(spec.mediaData.coverSrc);
          if (Array.isArray(spec.mediaData.tracks)) blk.tracks = normalizeAudioTracks(spec.mediaData.tracks);
          if (spec.mediaData.liked !== undefined) blk.liked = Boolean(spec.mediaData.liked);
          if (spec.mediaData.shuffle !== undefined) blk.shuffle = Boolean(spec.mediaData.shuffle);
          if (VALID_AUDIO_LOOP_MODES.includes(spec.mediaData.loopMode)) {
            blk.loopMode = spec.mediaData.loopMode;
            blk.repeat = spec.mediaData.loopMode !== 'off';
          } else if (spec.mediaData.repeat !== undefined) {
            blk.repeat = Boolean(spec.mediaData.repeat);
            blk.loopMode = blk.repeat ? 'one' : 'off';
          }
          if (Number.isFinite(Number(spec.mediaData.currentTime))) blk.currentTime = Math.max(0, Number(spec.mediaData.currentTime));
          if (Number.isFinite(Number(spec.mediaData.duration))) blk.duration = Math.max(0, Number(spec.mediaData.duration));
          if (Number.isFinite(Number(spec.mediaData.height))) blk.height = Math.max(68, Math.min(220, Math.round(Number(spec.mediaData.height))));
          if (typeof spec.mediaData.caption === 'string' && spec.mediaData.caption.trim()) blk.caption = spec.mediaData.caption.trim().slice(0, 240);
        }
      }
      if (spec.blockKind === 'textbox' && spec.mediaData) {
        if (typeof spec.mediaData.text === 'string') blk.text = spec.mediaData.text;
      }
      target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
      target.blocks.push(blk);
      insertedBlockKey = blk.id;
    }
  } else if (spec.kind === 'divider') {
    const blk = createCustomBlockObj('divider');
    const divStyle = spec.dividerStyle || spec.style || spec.value;
    if (divStyle && VALID_DIVIDERS.includes(divStyle)) blk.dividerStyle = divStyle;
    if (spec.dividerColor) blk.dividerColor = cleanHex(spec.dividerColor, '');
    target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
    target.blocks.push(blk);
    insertedBlockKey = blk.id;
  } else if (spec.kind === 'attachment' && (spec.attachment || (spec.category && spec.type))) {
    const rawAtt = spec.attachment || {
      category: spec.category,
      type: spec.type,
      anchor: spec.anchor,
      color: spec.color,
      text: spec.text !== undefined ? spec.text : spec.label,
      auto: spec.auto !== undefined ? spec.auto : spec.autoNumber,
      autoFormat: spec.autoFormat || spec.format,
      prefix: spec.prefix,
      iconStyle: spec.iconStyle
    };
    if (spec.inlineTitle && !FRAME_MOUNT_TYPES.has(rawAtt.type)) {
      upsertNodeAttachment(target, { ...rawAtt, anchor: 'inline' }, { silent: true, skipHistory: true });
    } else if (spec.inline && !FRAME_MOUNT_TYPES.has(rawAtt.type)) {
      const blk = createCustomBlockObj('attachment');
      const cleanAtt = normalizeAttachment({ ...rawAtt, anchor: 'inline' });
      if (cleanAtt) blk.attachment = cleanAtt;
      target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
      target.blocks.push(blk);
      insertedBlockKey = blk.id;
    } else {
      upsertNodeAttachment(target, rawAtt, { silent: true, skipHistory: true });
    }
  } else if (spec.kind === 'split-grid') {
    target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
    const colIds = [];
    for (let i = 1; i <= 3; i++) {
      const tb = createCustomBlockObj('textbox');
      tb.placeholder = '';
      tb.height = 66;
      tb.blockPattern = 'dotgrid';
      tb.blockBorder = 'none';
      tb.blockRadius = 'sharp';
      const col = createCustomBlockObj('container');
      col.title = '';
      col.flow = 'vertical';
      col.blockBorder = 'none';
      col.containerPad = 'none';
      col.containerHeader = 'num-cell';
      col.containerBadge = String(i);
      col.containerAccent = '#e98a75';
      col.children = [tb.id];
      target.blocks.push(tb, col);
      colIds.push(col.id);
    }
    const outer = createCustomBlockObj('container');
    outer.title = '';
    outer.flow = 'horizontal';
    outer.blockBg = '#ffffff';
    outer.blockBorder = 'ink';
    outer.blockBorderColor = '#2b2f36';
    outer.blockRadius = 'round';
    outer.containerPad = 'none';
    outer.containerHeader = 'hidden';
    outer.containerDividers = true;
    outer.children = colIds;
    target.blocks.push(outer);
    insertedBlockKey = outer.id;
  } else if (spec.kind === 'custom-component' && spec.templateId) {
    const item = typeof getUserLibraryItem === 'function' ? getUserLibraryItem(spec.templateId) : null;
    if (item && typeof instantiateCustomComponent === 'function') {
      insertedBlockKey = instantiateCustomComponent(target, item);
    }
  } else if (spec.kind === 'row') {
    const colCount = Number(spec.cols) === 3 ? 3 : 2;
    target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
    const cols = [];
    for (let i = 1; i <= colCount; i++) {
      const blk = createCustomBlockObj('textbox');
      blk.placeholder = `Column ${i}…`;
      target.blocks.push(blk);
      cols.push({ keys: [blk.id], weight: 1 });
    }
    const rowId = 'row_' + Math.random().toString(36).slice(2, 8);
    target.rows = Array.isArray(target.rows) ? target.rows : [];
    target.rows.push({ id: rowId, cols });
    insertedBlockKey = rowId;
  } else if (spec.kind === 'content') {
    if (spec.value === 'check') {
      if (!target.content) {
        target.content = { kind: 'check', items: [{ text: 'First task', done: false }, { text: 'Second task', done: false }] };
      } else {
        const lines = contentToNoteLines(target.content).map(l => ({ ...l, type: 'check' }));
        target.content = noteLinesToContent(lines);
      }
    } else if (spec.value === 'bullets') {
      if (!target.content) {
        target.content = { kind: 'bullets', items: ['Key point', 'Supporting detail'] };
      } else {
        const lines = contentToNoteLines(target.content).map(l => ({ ...l, type: 'bullet' }));
        target.content = noteLinesToContent(lines);
      }
    }
    insertedBlockKey = 'note';
    if (spec.value === 'pastel-tasks' || spec.value === 'blush-dotted' || spec.value === 'sparkle-dashed') {
      const styleKey = spec.value === 'pastel-tasks' ? 'pastel-slots' : spec.value;
      const seedRows = [
        bulletRow({ type: 'number', text: '' }),
        bulletRow({ type: 'number', text: '' }),
        bulletRow({ type: 'number', text: '' })
      ];
      (target.blocks ||= []).push(...seedRows);
      const group = bulletGroup(target, seedRows.map(r => r.id), 'number');
      group.numberStyle = styleKey;
      target.style.numberStyle = styleKey;
      if (styleKey === 'blush-dotted' && !target.style.widgetColor) target.style.widgetColor = '#fcd8d6';
      if (styleKey === 'sparkle-dashed' && !target.style.widgetColor) target.style.widgetColor = '#181818';
      insertedBlockKey = group.id;
    } else if (spec.value === 'dotted-check' || spec.value === 'pastel-ruled') {
      const styleKey = spec.value;
      const seedRows = Array.from({ length: 4 }, () => bulletRow({ type: 'check', done: false, text: '' }));
      (target.blocks ||= []).push(...seedRows);
      const group = bulletGroup(target, seedRows.map(r => r.id), 'check');
      group.checkStyle = styleKey;
      group.checkColor = styleKey === 'pastel-ruled' ? '#5c9b8a' : '#8d906f';
      target.style.checkStyle = styleKey;
      if (!target.style.checkColor) target.style.checkColor = group.checkColor;
      insertedBlockKey = group.id;
    } else if (spec.value === 'number' || spec.value === 'numlist') {
      const seedRows = [
        bulletRow({ type: 'number', text: 'First step' }),
        bulletRow({ type: 'number', text: 'Second step' }),
        bulletRow({ type: 'number', text: 'Third step' })
      ];
      (target.blocks ||= []).push(...seedRows);
      const group = bulletGroup(target, seedRows.map(r => r.id), 'number');
      group.numberStyle = 'plain';
      insertedBlockKey = group.id;
    } else if (spec.value === 'bullets' || spec.value === 'check') {
      const listType = spec.value === 'check' ? 'check' : 'bullet';
      const lines = contentToNoteLines(target.content);
      const rows = lines.map((line, i) => bulletRow(line, target.noteHtmlLines?.[i]));
      (target.blocks ||= []).push(...rows);
      const group = bulletGroup(target, rows.map(row => row.id), listType);
      insertedBlockKey = group.id;
      target.content = null;
      delete target.noteHtmlLines;
      detachBlockFromContainersAndRows(target, 'note');
    }
  } else if (spec.kind === 'header') {
    target.style.headerStyle = spec.value;
    if (spec.value === 'pill-cap' && !target.capLabel) target.capLabel = 'LABEL';
    if (spec.value === 'bar' || spec.value === 'banner') target.style.headerPos = 'top';
    if (spec.value === 'pill-cap') target.style.headerPos = 'top-center';
    if (['pill-rule', 'wave-rule', 'dot-rule', 'barbell-rule', 'diamond-rule'].includes(spec.value) && !target.style.widgetColor) {
      target.style.widgetColor = '#ffe033';
    }
    if (spec.value === 'split-rule') {
      target.style.align = 'center';
      if (!target.style.font) target.style.font = 'bebas';
    } else if (spec.value === 'notch-pill') {
      target.style.align = 'center';
      if (!target.style.widgetColor) target.style.widgetColor = '#fcd8d6';
      if (!target.style.borderColor) target.style.borderColor = '#8d906f';
    } else if (spec.value === 'band-tint') {
      target.style.align = 'center';
      if (!target.style.widgetColor) target.style.widgetColor = '#ede6dd';
      if (!target.style.borderColor) target.style.borderColor = '#d2cbc1';
    } else if (spec.value === 'ink-tag') {
      target.style.align = 'left';
      if (!target.style.widgetColor) target.style.widgetColor = '#181818';
    } else if (spec.value === 'doodle-tab') {
      target.style.align = 'center';
      if (!target.style.widgetColor) target.style.widgetColor = '#e6d7c8';
      if (!target.style.borderColor) target.style.borderColor = '#111111';
    } else if (spec.value === 'quote-marks') {
      target.style.align = 'center';
      if (!target.style.widgetColor) target.style.widgetColor = '#c9a96e';
    } else if (spec.value === 'retro-band') {
      target.style.align = 'left';
      if (!target.style.widgetColor) target.style.widgetColor = '#ffd600';
      if (!target.style.borderColor) target.style.borderColor = '#162447';
    } else if (spec.value === 'brush-spark') {
      target.style.align = 'center';
      if (!target.style.widgetColor) target.style.widgetColor = '#fde0e4';
    } else if (spec.value === 'memo-strip') {
      target.style.align = 'left';
      if (!target.style.widgetColor) target.style.widgetColor = '#f38d8c';
    } else if (spec.value === 'dashed-center') {
      target.style.align = 'center';
      if (!target.style.widgetColor) target.style.widgetColor = '#ffffff';
    }
  } else if (spec.kind === 'badge') {
    target.style.badgeMode = spec.mode || 'num';
    if (!preview && !target.counterGroupId) {
      target.counterGroupId = newCounterGroupId();
    }
    if (spec.style) target.style.badgeStyle = spec.style;
    if (spec.pos) target.style.badgePos = spec.pos;
    if (spec.style === 'overhang' && !target.style.widgetColor) target.style.widgetColor = '#d83a52';
    if (spec.style === 'duotone' && !target.style.widgetColor) target.style.widgetColor = '#ecc62c';
    if (spec.style === 'corner-circle' && !target.style.widgetColor) target.style.widgetColor = '#c98c8d';
    if (spec.style === 'pill-cap' && !target.style.widgetColor) target.style.widgetColor = '#ffc36e';
    if (spec.style === 'arc-medal' && !target.style.widgetColor) target.style.widgetColor = '#ffd000';
    if (spec.style === 'cutout-num') {
      if (!target.style.widgetColor) target.style.widgetColor = '#ffd624';
      target.style.borderColor = '#1b1464';
      target.style.borderWidth = 3;
      target.style.borderStyle = 'solid';
      target.style.shape = 'sharp';
    }
    if (spec.badgePrefix !== undefined) {
      const sibs = preview || target.parent === null ? [target] : children(target.parent);
      sibs.forEach(s => {
        s.style = s.style || {};
        s.style.badgePrefix = spec.badgePrefix;
        s.style.badgeMode = spec.mode || 'step';
      });
    }
  } else if (spec.kind === 'shape') {
    target.style.shape = VALID_SHAPES.includes(spec.value) ? spec.value : 'rounded';
    enforceAttachmentFrameGuardrails(target, { silent: preview });
  } else if (spec.kind === 'edge-cut') {
    target.style.edgeCut = VALID_EDGE_CUTS.includes(spec.value) ? spec.value : 'smooth';
    enforceAttachmentFrameGuardrails(target, { silent: preview });
  } else if (spec.kind === 'border-style') {
    const nextBs = VALID_BORDER_STYLES.includes(spec.value) ? spec.value : 'solid';
    target.style.borderStyle = nextBs;
    if (nextBs !== 'none' && (!target.style.borderWidth || Number(target.style.borderWidth) <= 0)) {
      target.style.borderWidth = 1.5;
    }
  } else if (spec.kind === 'paper') {
    const nextPaper = VALID_PAPERS.includes(spec.value) ? spec.value : 'none';
    const blkId = spec.targetBlockId || (dropBlockIndex && typeof dropBlockIndex === 'object' ? dropBlockIndex.targetBlockId : null);
    const innerTarget = blkId && Array.isArray(target.blocks)
      ? target.blocks.find(b => b.id === blkId && (b.kind === 'textbox' || (b.kind === 'container' && !isListGroup(b))))
      : null;
    if (innerTarget) {
      innerTarget.blockPattern = nextPaper;
    } else {
      target.style.paper = nextPaper;
    }
  } else if (spec.kind === 'title-highlight') {
    const nextHl = VALID_TITLE_HIGHLIGHTS.includes(spec.value) ? spec.value : 'none';
    target.style.titleHighlight = nextHl;
    if (nextHl === 'none' && ['highlight', 'quote-marks'].includes(target.style.headerStyle)) {
      target.style.headerStyle = 'none';
    }
  } else if (spec.kind === 'header-band') {
    const nextBand = VALID_HEADER_BANDS.includes(spec.value) ? spec.value : 'none';
    const nextPos = spec.headerPos || spec.pos;
    target.style.headerBand = nextBand;
    if (nextPos && VALID_HEADER_POS.includes(nextPos)) {
      target.style.headerPos = nextPos;
    } else if (nextBand === 'edge-bar' || nextBand === 'color-banner') {
      if (!target.style.headerPos || target.style.headerPos === 'auto') target.style.headerPos = 'top';
    }
    if (nextBand === 'color-banner') {
      const ord = effectiveBlockOrder(target).filter(k => k !== 'head');
      target.blockOrder = target.style.headerPos === 'bottom' ? [...ord, 'head'] : ['head', ...ord];
    }
    if (nextBand === 'none' && ['bar', 'banner', 'band-tint', 'retro-band', 'memo-strip', 'underline'].includes(target.style.headerStyle)) {
      target.style.headerStyle = 'none';
    }
  } else if (spec.kind === 'list-row-style') {
    target.style.listRowStyle = VALID_LIST_ROW_STYLES.includes(spec.value) ? spec.value : 'plain';
  } else if (spec.kind === 'icon') {
    target.style.icon = spec.value || 'none';
    if (spec.iconPos && VALID_ICON_POS.includes(spec.iconPos)) target.style.iconPos = spec.iconPos;
    if (spec.iconStyle && VALID_ICON_STYLES.includes(spec.iconStyle)) target.style.iconStyle = spec.iconStyle;
    if (spec.iconPos === 'left-medallion' && !target.style.widgetColor) target.style.widgetColor = '#ffd000';
  } else if (spec.kind === 'widget-color') {
    target.style.widgetColor = spec.value ? cleanHex(spec.value, '') : '';
  } else if (spec.kind === 'text-tint') {
    const nextTint = VALID_TEXT_TINTS.includes(spec.value) ? spec.value : 'auto';
    target.style.textTint = nextTint;
    if (nextTint !== 'auto' && !target.style.widgetColor) {
      target.style.widgetColor = nextTint === 'title-accent' ? '#f2994a' : '#d83a52';
    }
  } else if (spec.kind === 'effect') {
    target.style.shadow = VALID_SHADOWS.includes(spec.value) ? spec.value : 'none';
    if (spec.shadowColor) target.style.shadowColor = cleanHex(spec.shadowColor, '#0f1115');
  }

  if (insertedBlockKey) {
    let order = effectiveBlockOrder(target).filter(k => k !== insertedBlockKey);
    const into = dropBlockIndex?.containerId;
    const parent = into && target.blocks?.find(b => b.kind === 'container' && b.id === into);
    if (parent && parent.id !== insertedBlockKey) {
      detachBlockFromContainersAndRows(target, insertedBlockKey);
      order = effectiveBlockOrder(target).filter(k => k !== insertedBlockKey);
      parent.collapsed = false;
      parent.children.push(insertedBlockKey);
    }
    const anchor = typeof dropBlockIndex === 'string' ? order.indexOf(dropBlockIndex) : -1;
    const insertIdx = anchor >= 0 ? anchor : Number.isInteger(dropBlockIndex) && dropBlockIndex >= 0 ? Math.min(order.length, dropBlockIndex) : order.length;
    order.splice(insertIdx, 0, insertedBlockKey);
    target.blockOrder = order;
  }

  if (insertedBlockKey && dropBlockIndex?.anchorKey) {
    placeBlock(target,insertedBlockKey,dropBlockIndex.anchorKey,dropBlockIndex.mode);
  } else if (insertedBlockKey && dropBlockIndex?.columnAnchor) {
    placeBlock(target,insertedBlockKey,dropBlockIndex.columnAnchor,dropBlockIndex.mode);
  } else if (insertedBlockKey && dropBlockIndex?.beside) {
    placeBlock(target, insertedBlockKey, dropBlockIndex.beside, dropBlockIndex.side);
  }
  normalizeNode(target);
  return insertedBlockKey;
}

function applyDroppedElement(nodeId, spec, dropBlockIndex = -1) {
  const target = node(nodeId);
  if (!target || !spec) return false;
  if (spec.kind === 'template' && spec.templateId) {
    return applyCardTemplate([nodeId], spec.templateId);
  }
  if (isFramelessAudioObject(target)) {
    return false;
  }
  if (spec.kind === 'custom-card' && spec.templateId && typeof applyCustomCardTemplate === 'function') {
    return applyCustomCardTemplate([nodeId], spec.templateId);
  }
  pushHistory();
  insertCardItem(target, spec, dropBlockIndex);
  delete measuredHeights[nodeId];
  if (spec.kind === 'badge' && spec.badgePrefix !== undefined && target.parent !== null) {
    children(target.parent).forEach(s => { delete measuredHeights[s.id]; });
  }
  setSelection([nodeId], nodeId);
  layout();
  persist();
  render();
  toast(`Added ${spec.label || 'element'} to "${target.title}"`);
  return true;
}

function applyInnerBlockReorder(nodeId, draggedKey, targetVisibleOrder) {
  const target = node(nodeId);
  if (!target || !draggedKey || !Array.isArray(targetVisibleOrder)) return false;
  const full = effectiveBlockOrder(target);
  const allowedSet = new Set(full);
  if (!allowedSet.has(draggedKey)) return false;
  const visible = targetVisibleOrder.filter(k => allowedSet.has(k));
  const visibleSet = new Set(visible);
  const hidden = full.filter(k => !visibleSet.has(k));
  const nextOrder = [...visible, ...hidden];
  if (JSON.stringify(nextOrder) === JSON.stringify(full)) return false;
  pushHistory();
  target.blockOrder = nextOrder;
  const st = effectiveStyle(target);
  if (st.headerBand === 'color-banner' || st.headerStyle === 'banner') {
    const headIdx = visible.indexOf('head');
    if (headIdx === visible.length - 1) {
      target.style = { ...(target.style || {}), headerPos: 'bottom' };
    } else if (headIdx === 0) {
      target.style = { ...(target.style || {}), headerPos: 'top' };
    }
  }
  delete measuredHeights[nodeId];
  layout();
  persist();
  render();
  return true;
}


const activeConnectorDraft = {
  curve: 'curved',
  pattern: 'solid',
  arrow: 'none',
  width: 2,
  lineColor: ''
};

function normalizeConnectorSpec(raw = {}) {
  const curve = ['curved', 'straight', 'elbow', 'wave', 'loop'].includes(raw.curve) ? raw.curve : 'curved';
  const pattern = ['solid', 'dashed', 'dotted'].includes(raw.pattern) ? raw.pattern : 'solid';
  const arrow = ['none', 'arrow', 'open-arrow', 'dot'].includes(raw.arrow) ? raw.arrow : 'none';
  const width = Math.max(1, Math.min(6, Math.round(Number(raw.width) || 2)));
  const lineColor = typeof raw.lineColor === 'string' ? raw.lineColor.trim() : '';
  return { curve, pattern, arrow, width, lineColor };
}

function normalizeConnectorPatch(raw = {}) {
  const patch = {};
  if (raw && typeof raw === 'object') {
    if ('curve' in raw && ['curved', 'straight', 'elbow', 'wave', 'loop'].includes(raw.curve)) {
      patch.curve = raw.curve;
    }
    if ('pattern' in raw && ['solid', 'dashed', 'dotted'].includes(raw.pattern)) {
      patch.pattern = raw.pattern;
    }
    if ('arrow' in raw && ['none', 'arrow', 'open-arrow', 'dot'].includes(raw.arrow)) {
      patch.arrow = raw.arrow;
    }
    if ('width' in raw && Number.isFinite(Number(raw.width))) {
      patch.width = Math.max(1, Math.min(6, Math.round(Number(raw.width))));
    }
    if ('lineColor' in raw && typeof raw.lineColor === 'string') {
      patch.lineColor = raw.lineColor.trim();
    }
  }
  return patch;
}


// =================================================================================================
// PERSONAL TEMPLATE LIBRARY & COMPONENT CREATOR PURE MODEL (above test boundary)
// =================================================================================================
const USER_LIBRARY_STORAGE_KEY = 'mindspace_user_library_v1';

const DEFAULT_USER_LIBRARY_FOLDERS = [
  { id: 'folder_general', name: 'General' },
  { id: 'folder_planners', name: 'Planners' },
  { id: 'folder_notes', name: 'Notes & Media' }
];

let userLibrary = {
  version: 1,
  folders: structuredClone(DEFAULT_USER_LIBRARY_FOLDERS),
  items: []
};

const myLibUiState = {
  kindFilter: 'all',
  folderId: 'all',
  search: '',
  creatingFolder: false,
  renamingFolderId: null
};

function normalizeUserLibrary(raw) {
  const folders = Array.isArray(raw?.folders) && raw.folders.length
    ? raw.folders
        .filter(f => f && typeof f.id === 'string' && typeof f.name === 'string' && f.name.trim())
        .map(f => ({ id: f.id, name: f.name.trim() }))
    : structuredClone(DEFAULT_USER_LIBRARY_FOLDERS);
  if (!folders.some(f => f.id === 'folder_general')) {
    folders.unshift({ id: 'folder_general', name: 'General' });
  }
  const folderIds = new Set(folders.map(f => f.id));
  const items = Array.isArray(raw?.items)
    ? raw.items
        .filter(it => it && typeof it.id === 'string' && it.data && typeof it.data === 'object')
        .map(it => ({
          id: it.id,
          kind: it.kind === 'card' ? 'card' : 'component',
          name: (typeof it.name === 'string' && it.name.trim()) ? it.name.trim() : 'Untitled Template',
          folderId: folderIds.has(it.folderId) ? it.folderId : folders[0].id,
          createdAt: typeof it.createdAt === 'number' ? it.createdAt : Date.now(),
          updatedAt: typeof it.updatedAt === 'number' ? it.updatedAt : Date.now(),
          data: structuredClone(it.data)
        }))
    : [];
  return { version: 1, folders, items };
}

function loadUserLibrary() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(USER_LIBRARY_STORAGE_KEY);
      if (raw) {
        userLibrary = normalizeUserLibrary(JSON.parse(raw));
        return userLibrary;
      }
    }
  } catch (_) {}
  userLibrary = normalizeUserLibrary(null);
  return userLibrary;
}

function saveUserLibrary() {
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
      localStorage.setItem(USER_LIBRARY_STORAGE_KEY, JSON.stringify(userLibrary));
    }
    if (typeof idbWriteStateBackup === 'function') {
      idbWriteStateBackup('templates', userLibrary);
    }
    if (typeof window !== 'undefined' && window.MindspaceCloud && typeof window.MindspaceCloud.scheduleSyncBundle === 'function') {
      window.MindspaceCloud.scheduleSyncBundle('templates');
    }
  } catch (_) {}
}

function getUserLibraryFolderName(folderId) {
  const f = userLibrary.folders.find(x => x.id === folderId);
  return f ? f.name : (userLibrary.folders[0]?.name || 'General');
}

function getUserLibraryItem(itemId) {
  return userLibrary.items.find(it => it.id === itemId) || null;
}

function getUserLibraryItems({ kind = 'all', folderId = 'all', search = '' } = {}) {
  const q = (search || '').trim().toLowerCase();
  return userLibrary.items.filter(it => {
    if (kind !== 'all' && it.kind !== kind) return false;
    if (folderId !== 'all' && it.folderId !== folderId) return false;
    if (q && !it.name.toLowerCase().includes(q) && !getUserLibraryFolderName(it.folderId).toLowerCase().includes(q)) return false;
    return true;
  });
}

function createUserLibraryFolder(name) {
  const clean = (name || '').trim();
  if (!clean) return null;
  const existing = userLibrary.folders.find(f => f.name.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;
  const folder = { id: 'folder_' + Math.random().toString(36).slice(2, 9), name: clean };
  userLibrary.folders.push(folder);
  saveUserLibrary();
  if (typeof renderElementsDrawer === 'function') renderElementsDrawer();
  if (typeof syncCcFolderSelect === 'function') syncCcFolderSelect(folder.id);
  return folder;
}

function renameUserLibraryFolder(folderId, newName) {
  const clean = (newName || '').trim();
  if (!clean) return false;
  const folder = userLibrary.folders.find(f => f.id === folderId);
  if (!folder) return false;
  folder.name = clean;
  saveUserLibrary();
  if (typeof renderElementsDrawer === 'function') renderElementsDrawer();
  if (typeof syncCcFolderSelect === 'function') syncCcFolderSelect();
  return true;
}

function deleteUserLibraryFolder(folderId) {
  if (folderId === 'folder_general') return false;
  const idx = userLibrary.folders.findIndex(f => f.id === folderId);
  if (idx < 0) return false;
  userLibrary.folders.splice(idx, 1);
  const fallbackId = userLibrary.folders[0]?.id || 'folder_general';
  userLibrary.items.forEach(it => {
    if (it.folderId === folderId) it.folderId = fallbackId;
  });
  if (myLibUiState.folderId === folderId) myLibUiState.folderId = 'all';
  saveUserLibrary();
  if (typeof renderElementsDrawer === 'function') renderElementsDrawer();
  if (typeof syncCcFolderSelect === 'function') syncCcFolderSelect();
  return true;
}

function extractDraftSnapshot(draftNode) {
  const clone = structuredClone(draftNode || {});
  normalizeNode(clone);
  return {
    title: typeof clone.title === 'string' ? clone.title : '',
    width: typeof clone.style?.customWidth === 'number' ? clone.style.customWidth : 320,
    style: structuredClone(clone.style || {}),
    attachments: structuredClone(clone.attachments || []),
    blocks: structuredClone(clone.blocks || []),
    rows: structuredClone(clone.rows || []),
    blockOrder: structuredClone(clone.blockOrder || effectiveBlockOrder(clone))
  };
}

function saveUserLibraryTemplate({ id = null, name = '', kind = 'component', folderId = 'folder_general', draft = null } = {}) {
  if (!draft) return null;
  const cleanName = (name || '').trim() || (kind === 'card' ? 'Custom Card Template' : 'Custom Component');
  const validFolderId = userLibrary.folders.some(f => f.id === folderId) ? folderId : userLibrary.folders[0].id;
  const snapshot = extractDraftSnapshot(draft);
  const now = Date.now();
  let item = id ? userLibrary.items.find(it => it.id === id) : null;
  if (item) {
    item.name = cleanName;
    item.kind = kind === 'card' ? 'card' : 'component';
    item.folderId = validFolderId;
    item.updatedAt = now;
    item.data = snapshot;
  } else {
    item = {
      id: 'utpl_' + Math.random().toString(36).slice(2, 10),
      kind: kind === 'card' ? 'card' : 'component',
      name: cleanName,
      folderId: validFolderId,
      createdAt: now,
      updatedAt: now,
      data: snapshot
    };
    userLibrary.items.unshift(item);
  }
  saveUserLibrary();
  if (typeof renderElementsDrawer === 'function') renderElementsDrawer();
  return item;
}

function moveUserLibraryItem(itemId, targetFolderId) {
  const item = getUserLibraryItem(itemId);
  if (!item || !userLibrary.folders.some(f => f.id === targetFolderId)) return false;
  item.folderId = targetFolderId;
  item.updatedAt = Date.now();
  saveUserLibrary();
  if (typeof renderElementsDrawer === 'function') renderElementsDrawer();
  return true;
}

function duplicateUserLibraryItem(itemId) {
  const item = getUserLibraryItem(itemId);
  if (!item) return null;
  const copy = {
    id: 'utpl_' + Math.random().toString(36).slice(2, 10),
    kind: item.kind,
    name: `${item.name} Copy`,
    folderId: item.folderId,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    data: structuredClone(item.data)
  };
  userLibrary.items.unshift(copy);
  saveUserLibrary();
  if (typeof renderElementsDrawer === 'function') renderElementsDrawer();
  return copy;
}

function deleteUserLibraryItem(itemId) {
  const idx = userLibrary.items.findIndex(it => it.id === itemId);
  if (idx < 0) return false;
  userLibrary.items.splice(idx, 1);
  saveUserLibrary();
  if (typeof renderElementsDrawer === 'function') renderElementsDrawer();
  return true;
}

function cloneBlocksAndRowsWithFreshIds(srcBlocks, srcRows, srcBlockOrder) {
  const blocks = structuredClone(Array.isArray(srcBlocks) ? srcBlocks : []);
  const rows = structuredClone(Array.isArray(srcRows) ? srcRows : []);
  const blockOrder = Array.isArray(srcBlockOrder) ? [...srcBlockOrder] : [];
  const idMap = new Map();

  for (const b of blocks) {
    if (!b || !b.id) continue;
    const nextId = 'blk_' + Math.random().toString(36).slice(2, 9);
    idMap.set(b.id, nextId);
    b.id = nextId;
    if (b.kind === 'attachment' && b.attachment && b.attachment.id) {
      b.attachment.id = 'att_' + Math.random().toString(36).slice(2, 9);
    }
  }
  for (const r of rows) {
    if (!r || !r.id) continue;
    const nextRowId = 'row_' + Math.random().toString(36).slice(2, 9);
    idMap.set(r.id, nextRowId);
    r.id = nextRowId;
  }
  for (const b of blocks) {
    if (Array.isArray(b.children)) {
      b.children = b.children.map(k => idMap.get(k) || k);
    }
  }
  for (const r of rows) {
    if (Array.isArray(r.cols)) {
      r.cols.forEach(c => {
        if (Array.isArray(c.keys)) c.keys = c.keys.map(k => idMap.get(k) || k);
      });
    }
  }
  const remappedOrder = blockOrder.map(k => idMap.get(k) || k);
  return { blocks, rows, blockOrder: remappedOrder, idMap };
}

function instantiateCustomComponent(target, tplItem) {
  if (!target || !tplItem || !tplItem.data) return null;
  const { blocks, rows, blockOrder } = cloneBlocksAndRowsWithFreshIds(
    tplItem.data.blocks,
    tplItem.data.rows,
    tplItem.data.blockOrder
  );
  target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
  target.rows = Array.isArray(target.rows) ? target.rows : [];

  const validIds = new Set([...blocks.map(b => b.id), ...rows.map(r => r.id)]);
  const owned = new Set();
  for (const b of blocks) {
    if (Array.isArray(b.children)) b.children.forEach(k => owned.add(k));
  }
  for (const r of rows) {
    if (Array.isArray(r.cols)) r.cols.forEach(c => (c.keys || []).forEach(k => owned.add(k)));
  }

  const orderedTop = blockOrder.filter(k => validIds.has(k) && !owned.has(k));
  for (const id of validIds) {
    if (!owned.has(id) && !orderedTop.includes(id)) orderedTop.push(id);
  }

  target.blocks.push(...blocks);
  target.rows.push(...rows);

  if (orderedTop.length === 1) {
    return orderedTop[0];
  }
  if (orderedTop.length > 1) {
    const wrapper = createCustomBlockObj('container');
    wrapper.title = '';
    wrapper.flow = 'vertical';
    wrapper.blockBorder = 'none';
    wrapper.containerPad = 'none';
    wrapper.containerHeader = 'hidden';
    wrapper.children = orderedTop;
    target.blocks.push(wrapper);
    return wrapper.id;
  }
  const fallback = createCustomBlockObj('container');
  target.blocks.push(fallback);
  return fallback.id;
}

function applySavedCardTemplateToNode(target, tplItem) {
  if (!target || !tplItem || !tplItem.data) return false;
  const d = tplItem.data;
  if (typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(target) && !(d.audioConfig && typeof d.audioConfig === 'object')) {
    return false;
  }
  target.style = { ...(target.style || {}), ...structuredClone(d.style || {}) };
  if (typeof d.width === 'number' && d.width >= 180) {
    target.style.customWidth = d.width;
  }
  target.attachments = Array.isArray(d.attachments)
    ? d.attachments.map(a => ({ ...structuredClone(a), id: 'att_' + Math.random().toString(36).slice(2, 9) }))
    : [];
  if (typeof isCanvasAudio === 'function' && isCanvasAudio(target)) {
    if (d.audioConfig && typeof d.audioConfig === 'object') {
      const nextNav = d.audioConfig.navigator || target.media?.navigator;
      const nextEnabled = d.audioConfig.navEnabled !== undefined
        ? Boolean(d.audioConfig.navEnabled)
        : (d.audioConfig.navigator !== undefined ? d.audioConfig.navigator !== 'none' : target.media?.navEnabled);
      target.media = normalizeCanvasMediaConfig({
        ...(target.media || {}),
        mediaType: 'audio',
        navigator: nextNav,
        navEnabled: nextEnabled,
        lastNavigator: (nextNav && nextNav !== 'none') ? nextNav : target.media?.lastNavigator,
        playStyle: d.audioConfig.playStyle || target.media?.playStyle
      });
    }
    normalizeNode(target);
    return true;
  }
  const { blocks, rows, blockOrder } = cloneBlocksAndRowsWithFreshIds(d.blocks, d.rows, d.blockOrder);
  if (typeof d.title === 'string' && d.title.trim()) {
    target.title = d.title;
  }
  target.blocks = blocks;
  target.rows = rows;
  const hasHead = blockOrder.includes('head');
  target.blockOrder = hasHead ? blockOrder : ['head', ...blockOrder];
  normalizeNode(target);
  return true;
}

function applyCustomCardTemplate(targetIds, templateId) {
  const item = getUserLibraryItem(templateId);
  if (!item) return false;
  const ids = (Array.isArray(targetIds) && targetIds.length ? targetIds : activeSelectedIds())
    .filter(id => Boolean(node(id)));
  const finalIds = ids.length ? ids : (rootNode() ? [rootNode().id] : []);
  if (!finalIds.length) return false;
  pushHistory();
  finalIds.forEach(id => {
    const n = node(id);
    if (!n) return;
    applySavedCardTemplateToNode(n, item);
    delete measuredHeights[id];
  });
  layout();
  persist();
  render();
  toast(`Applied "${item.name}" template`);
  return true;
}


function createComponentPresetDraft(presetId = 'split-grid') {
  const base = {
    id: '__cc_draft__',
    parent: '__cc_parent__',
    title: '',
    subtitle: '',
    content: null,
    style: {
      fill: '#ffffff',
      borderColor: '#d0d5dd',
      borderWidth: 1,
      borderStyle: 'solid',
      shape: 'rounded',
      shadow: 'soft',
      customWidth: 340
    },
    blocks: [],
    rows: [],
    blockOrder: ['head']
  };
  if (presetId === 'split-grid') {
    insertCardItem(base, { kind: 'split-grid' }, -1, false);
    const outer = base.blocks.find(b => b.kind === 'container' && b.containerDividers);
    if (outer) {
      outer.locked = true;
      (outer.children || []).forEach(cid => {
        const col = base.blocks.find(b => b.id === cid);
        if (col && col.kind === 'container') col.containerBadgeAuto = true;
      });
      const col0 = base.blocks.find(b => b.id === outer.children?.[0]);
      const col1 = base.blocks.find(b => b.id === outer.children?.[1]);
      if (col0) col0.title = 'PLAN';
      if (col1) col1.title = 'NOTES';
    }
    base.style.fill = '#fbc295';
    base.style.borderColor = '#2c2b29';
    base.style.customWidth = 380;
  } else if (presetId === 'story-card') {
    base.style.fill = '#fceee9';
    base.style.borderStyle = 'none';
    base.style.borderWidth = 0;
    base.style.customWidth = 420;
    const h = createCustomBlockObj('heading');
    h.text = 'SERIES TO WATCH';
    const meta = createCustomBlockObj('ruled-box');
    meta.text = 'NAME:\nPLATFORM:';
    meta.height = 56;
    const grid = createCustomBlockObj('graph-box');
    grid.placeholder = 'Notes…';
    grid.height = 88;
    const leftCol = createCustomBlockObj('container');
    leftCol.title = '';
    leftCol.flow = 'vertical';
    leftCol.blockBorder = 'none';
    leftCol.containerPad = 'compact';
    leftCol.children = [h.id, meta.id, grid.id];

    const img = createCustomBlockObj('image');
    img.height = 148;
    img.blockBorder = 'ink';
    img.blockBorderColor = '#18181b';
    img.blockRadius = 'sharp';
    const rating = createCustomBlockObj('textbox');
    rating.text = 'MY RATING   ◇ ◇ ◇ ◇ ◇';
    rating.blockBg = '#ffffff';
    rating.blockBorder = 'ink';
    rating.blockBorderColor = '#18181b';
    rating.blockRadius = 'pill';
    rating.height = 36;
    const rightCol = createCustomBlockObj('container');
    rightCol.title = '';
    rightCol.flow = 'vertical';
    rightCol.blockBorder = 'none';
    rightCol.containerPad = 'compact';
    rightCol.children = [img.id, rating.id];

    const outer = createCustomBlockObj('container');
    outer.title = '';
    outer.flow = 'horizontal';
    outer.blockBorder = 'none';
    outer.containerPad = 'none';
    outer.containerHeader = 'hidden';
    outer.locked = true;
    outer.children = [leftCol.id, rightCol.id];
    base.blocks.push(h, meta, grid, leftCol, img, rating, rightCol, outer);
    base.blockOrder = ['head', outer.id];
  } else if (presetId === 'two-col') {
    base.style.customWidth = 360;
    insertCardItem(base, { kind: 'row' }, -1, false);
  } else if (presetId === 'ruled-note') {
    base.style.fill = '#fef9ef';
    base.style.customWidth = 320;
    const ctr = createCustomBlockObj('container');
    ctr.title = 'DAILY NOTES';
    ctr.containerHeader = 'bar';
    ctr.containerAccent = '#e98a75';
    ctr.blockBg = '#ffffff';
    ctr.blockBorder = 'ink';
    ctr.blockBorderColor = '#2b2f36';
    ctr.blockRadius = 'round';
    ctr.containerPad = 'none';
    const tb = createCustomBlockObj('ruled-box');
    tb.placeholder = 'Write your notes…';
    tb.height = 110;
    tb.blockBorder = 'none';
    ctr.children = [tb.id];
    base.blocks.push(tb, ctr);
    base.blockOrder = ['head', ctr.id];
  } else {
    const ctr = createCustomBlockObj('container');
    base.blocks.push(ctr);
    base.blockOrder = ['head', ctr.id];
  }
  normalizeNode(base);
  return base;
}

function cloneDraftFromNode(srcNode) {
  if (!srcNode) return createComponentPresetDraft('blank');
  const clone = structuredClone(srcNode);
  clone.id = '__cc_draft__';
  clone.parent = '__cc_parent__';
  clone.style = clone.style || {};
  if (!clone.style.customWidth) {
    clone.style.customWidth = Math.max(240, Math.min(540, Math.round((positions[srcNode.id]?.width || 320))));
  }
  normalizeNode(clone);
  return clone;
}

function applyCreatorDraftToNode(target, draft) {
  if (!target || !draft) return false;
  const { blocks, rows, blockOrder } = cloneBlocksAndRowsWithFreshIds(
    draft.blocks,
    draft.rows,
    draft.blockOrder || effectiveBlockOrder(draft)
  );
  target.style = { ...(target.style || {}), ...structuredClone(draft.style || {}) };
  if (typeof draft.title === 'string' && draft.title.trim()) {
    target.title = draft.title;
  }
  target.blocks = blocks;
  target.rows = rows;
  target.attachments = Array.isArray(draft.attachments)
    ? draft.attachments.map(a => ({ ...structuredClone(a), id: 'att_' + Math.random().toString(36).slice(2, 9) }))
    : [];
  target.blockOrder = blockOrder.includes('head') ? blockOrder : ['head', ...blockOrder];
  normalizeNode(target);
  return true;
}

/* =========================================================================
   Right-Side Holding Drawer (Stash / File Sifting Shelf)
   ========================================================================= */

function detectNodeListKind(n) {
  if (!n || typeof n !== 'object') return null;
  if (n.pageBlock) {
    if (n.lineType === 'check') return 'ticklist';
    if (n.lineType === 'number') return 'numbered';
    if (n.lineType === 'bullet') return 'bullets';
  }
  if (n.content && n.content.kind === 'check') return 'ticklist';
  if (n.content && n.content.kind === 'bullets') return 'bullets';
  const scanBlocks = (list) => {
    if (!Array.isArray(list)) return null;
    let found = null;
    for (const b of list) {
      if (!b || typeof b !== 'object') continue;
      const lt = b.listType || (b.bulletList === true ? 'bullet' : '') || (b.paragraph ? b.lineType : '');
      if (lt === 'check') return 'ticklist';
      if (lt === 'number') found = found || 'numbered';
      if (lt === 'bullet') found = found || 'bullets';
      if (Array.isArray(b.children) && b.children.length) {
        const sub = scanBlocks(b.children);
        if (sub === 'ticklist') return 'ticklist';
        if (sub && !found) found = sub;
      }
    }
    return found;
  };
  return scanBlocks(n.blocks);
}

function isSourceExcerptOrDerivedNode(n) {
  if (!n || typeof n !== 'object') return false;
  if (n.sourceExcerpt) return true;
  // Adapted/paraphrased text excerpts or passage-derived references (not user containers/tables/media)
  const isStructOrMedia =
    (typeof isCanvasMedia === 'function' && isCanvasMedia(n)) ||
    (typeof isStandaloneTable === 'function' && isStandaloneTable(n)) ||
    (typeof isCanvasContainer === 'function' && isCanvasContainer(n));
  if (!isStructOrMedia && Array.isArray(n.sourceRefs) && n.sourceRefs.some(r => r && (r.fromExcerpt || r.origin === 'capture'))) {
    return true;
  }
  return false;
}

function classifyStashItemKind(n) {
  if (!n || typeof n !== 'object') return 'card';
  if (isSourceExcerptOrDerivedNode(n)) return 'excerpt';
  if (typeof isCanvasMedia === 'function' && isCanvasMedia(n)) return 'media';
  if (typeof isStandaloneTable === 'function' && isStandaloneTable(n)) return 'table';
  if (typeof isCanvasContainer === 'function' && isCanvasContainer(n)) return 'container';
  if (typeof isPageTextBlock === 'function' && isPageTextBlock(n)) return 'text';
  return 'card';
}

function classifyStashItemSubType(n) {
  if (!n || typeof n !== 'object') return null;
  const kind = classifyStashItemKind(n);
  if (kind === 'excerpt') {
    const isImgEx = Boolean(
      (n.sourceExcerpt && n.sourceExcerpt.excerptType === 'image') ||
      (typeof isCanvasMedia === 'function' && isCanvasMedia(n) && n.media?.mediaType === 'image')
    );
    return isImgEx ? 'excerpt-image' : 'excerpt-text';
  }
  if (kind === 'media') {
    return normalizeStashMediaType(n.media?.mediaType || n.media?.type) || 'image';
  }
  if (kind === 'container') {
    return (typeof isPageSection === 'function' && isPageSection(n)) ? 'section' : 'layout';
  }
  if (kind === 'text') {
    const listKind = detectNodeListKind(n);
    if (listKind) return listKind;
    const isHeading = n.pageBlockRole === 'title'
      || Number(n.style?.size) >= 22
      || (Array.isArray(n.blocks) && n.blocks.some(b => b && b.kind === 'heading'));
    if (isHeading) return 'header';
    return 'paragraph';
  }
  return null;
}

function buildStashPreviewMeta(rootNode, allNodes = []) {
  const kind = classifyStashItemKind(rootNode);
  const subType = classifyStashItemSubType(rootNode);
  const meta = { childCount: Math.max(0, allNodes.length - 1) };
  if (subType && kind !== 'media') meta.subType = subType;
  if (kind === 'excerpt') {
    const ex = rootNode.sourceExcerpt || null;
    const ref0 = !ex && Array.isArray(rootNode.sourceRefs)
      ? (rootNode.sourceRefs.find(r => r && (r.fromExcerpt || r.origin === 'capture')) || rootNode.sourceRefs[0])
      : null;
    const cite = ex || ref0;
    if (cite) {
      meta.sourceTitle = cite.sourceTitle || '';
      if (typeof formatSourcePageLabel === 'function') {
        meta.pageLabel = formatSourcePageLabel(cite.page || cite.loc?.page || 1, cite.pageEnd || cite.loc?.pageEnd);
      }
    }
    if (subType === 'excerpt-image') {
      meta.excerptRole = 'image';
      meta.mediaType = 'image';
      let imgSrc = '';
      if (rootNode.media && rootNode.media.src) {
        imgSrc = String(rootNode.media.src);
      } else if (Array.isArray(rootNode.blocks)) {
        const imgBlk = rootNode.blocks.find(b => b && b.kind === 'image' && b.src);
        if (imgBlk) imgSrc = String(imgBlk.src);
      }
      meta.src = imgSrc;
      meta.isPng = Boolean(imgSrc && typeof isPngImageSrc === 'function' && isPngImageSrc(imgSrc));
    } else {
      meta.excerptRole = ex ? 'excerpt' : 'adapted';
      meta.snippet = String(rootNode.title || cite?.quote || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      meta.blockCount = Array.isArray(rootNode.blocks) ? rootNode.blocks.length : 0;
    }
  } else if (kind === 'media' && rootNode.media) {
    const m = normalizeCanvasMediaConfig(rootNode.media);
    meta.mediaType = m.mediaType;
    meta.src = m.src || m.embedUrl || m.url || '';
    meta.caption = m.caption || '';
    meta.isPng = Boolean(m.mediaType === 'image' && m.src && typeof isPngImageSrc === 'function' && isPngImageSrc(m.src));
    if (m.mediaType === 'audio') {
      meta.navigator = m.navigator || 'bar';
      meta.artist = m.artist || '';
      meta.trackCount = Array.isArray(m.tracks) ? m.tracks.length : (m.src ? 1 : 0);
      meta.duration = m.duration || 0;
      meta.vinylColor = m.vinylLabelColor || m.vinylDiscColor || m.vinylColor || m.accentColor || '#6c5ce7';
      meta.coverSrc = m.coverSrc || '';
    } else if (m.mediaType === 'gallery') {
      meta.galleryLayout = m.galleryLayout || 'stack';
      meta.itemCount = Array.isArray(m.items) ? m.items.length : 0;
      meta.thumbs = (m.items || []).slice(0, 4).map(it => it && it.src ? String(it.src) : '').filter(Boolean);
    }
  } else if (kind === 'table' && rootNode.table && Array.isArray(rootNode.table.rows)) {
    meta.rows = rootNode.table.rows.length;
    meta.cols = Array.isArray(rootNode.table.rows[0]) ? rootNode.table.rows[0].length : 0;
    meta.mediaCount = rootNode.table.cellItems
      ? Object.values(rootNode.table.cellItems).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0)
      : 0;
    meta.headers = (rootNode.table.rows[0] || []).slice(0, 3).map(h => String(h || ''));
  } else {
    let snippet = '';
    if (rootNode.subtitle) snippet = String(rootNode.subtitle);
    else if (rootNode.content && rootNode.content.kind === 'text' && rootNode.content.text) {
      snippet = String(rootNode.content.text).replace(/\s+/g, ' ').trim();
    } else if (rootNode.content && Array.isArray(rootNode.content.items) && rootNode.content.items.length) {
      const first = rootNode.content.items[0];
      snippet = typeof first === 'string' ? first : String(first?.text || '');
    } else if (Array.isArray(rootNode.blocks)) {
      const firstText = rootNode.blocks.find(b => b && b.text);
      if (firstText) snippet = String(firstText.text);
    }
    meta.snippet = snippet.slice(0, 110);
    meta.blockCount = Array.isArray(rootNode.blocks) ? rootNode.blocks.length : 0;
  }
  return meta;
}

function sanitizeStashLayoutPositions(rawMap) {
  if (!rawMap || typeof rawMap !== 'object') return null;
  const out = {};
  let count = 0;
  for (const [id, p] of Object.entries(rawMap)) {
    if (!id || !p || typeof p !== 'object') continue;
    const width = Number(p.width);
    const height = Number(p.height);
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) continue;
    const entry = {
      x: Number.isFinite(Number(p.x)) ? Math.round(Number(p.x)) : 0,
      y: Number.isFinite(Number(p.y)) ? Math.round(Number(p.y)) : 0,
      width: Math.round(width),
      height: Math.round(height),
      depth: Number.isFinite(Number(p.depth)) ? Number(p.depth) : 0,
      branch: Number.isFinite(Number(p.branch)) ? Number(p.branch) : 0,
      side: p.side === 'left' || p.side === -1 ? 'left' : (p.side === 'right' || p.side === 1 ? 'right' : (p.side || 'right'))
    };
    if (Array.isArray(p.splitLines) && p.splitLines.length) {
      entry.splitLines = p.splitLines.filter(v => Number.isFinite(Number(v))).map(v => Math.round(Number(v)));
    }
    if (p.gridMeta && typeof p.gridMeta === 'object') {
      entry.gridMeta = structuredClone(p.gridMeta);
    }
    if (Array.isArray(p.rowDividers) && p.rowDividers.length) {
      entry.rowDividers = structuredClone(p.rowDividers);
    }
    out[id] = entry;
    count++;
  }
  return count > 0 ? out : null;
}

function sanitizeStashLayoutMeta(rawMeta) {
  if (!rawMeta || typeof rawMeta !== 'object') return null;
  const out = {};
  if (rawMeta.seqSwatches && typeof rawMeta.seqSwatches === 'object') {
    const sw = {};
    for (const [id, val] of Object.entries(rawMeta.seqSwatches)) {
      if (id && val && typeof val === 'object') sw[id] = structuredClone(val);
    }
    if (Object.keys(sw).length) out.seqSwatches = sw;
  }
  return Object.keys(out).length ? out : null;
}

function computeStashSubtreePositions(subtreeNodes) {
  if (!Array.isArray(subtreeNodes) || !subtreeNodes.length) return {};
  const prevNodes = nodes;
  const prevPositions = positions;
  const prevLayout = settings.layout;
  let computed = {};
  try {
    nodes = subtreeNodes.map(n => normalizeNode(structuredClone(n)));
    settings.layout = 'freeform';
    layout();
    const rawPos = positions || {};
    let minX = Infinity;
    let minY = Infinity;
    for (const n of nodes) {
      const p = rawPos[n.id];
      if (!p) continue;
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
    }
    if (!Number.isFinite(minX)) minX = 0;
    if (!Number.isFinite(minY)) minY = 0;
    for (const n of nodes) {
      const p = rawPos[n.id];
      if (!p) continue;
      computed[n.id] = {
        x: Math.round(p.x - minX),
        y: Math.round(p.y - minY),
        width: Math.round(p.width),
        height: Math.round(p.height),
        depth: Number(p.depth) || 0,
        branch: Number(p.branch) || 0,
        side: p.side || 'right',
        ...(Array.isArray(p.splitLines) && p.splitLines.length ? { splitLines: [...p.splitLines] } : {}),
        ...(p.gridMeta ? { gridMeta: structuredClone(p.gridMeta) } : {}),
        ...(Array.isArray(p.rowDividers) && p.rowDividers.length ? { rowDividers: structuredClone(p.rowDividers) } : {})
      };
    }
  } finally {
    nodes = prevNodes;
    positions = prevPositions;
    settings.layout = prevLayout;
  }
  return computed;
}

const VALID_DRAWER_SCOPES = ['shelf', 'global_shelf', 'project_library', 'library', 'project_sources', 'global_sources'];

function normalizeDrawerScope(scope) {
  if (
    scope === 'global_shelf' ||
    scope === 'project_library' ||
    scope === 'library' ||
    scope === 'project_sources' ||
    scope === 'global_sources'
  ) return scope;
  return 'shelf';
}

function isLibraryScope(scope) {
  const s = normalizeDrawerScope(scope);
  return s === 'library' || s === 'project_library';
}

function isSourcesScope(scope) {
  const s = normalizeDrawerScope(scope);
  return s === 'project_sources' || s === 'global_sources';
}

function isGlobalScope(scope) {
  const s = normalizeDrawerScope(scope);
  return s === 'library' || s === 'global_shelf' || s === 'global_sources';
}

function drawerScopeLabel(scope) {
  switch (normalizeDrawerScope(scope)) {
    case 'global_shelf': return 'Global Shelf';
    case 'project_library': return 'Project Library';
    case 'library': return 'Global Library';
    case 'project_sources': return 'Project Sources';
    case 'global_sources': return 'Global Sources';
    default: return 'Project Shelf';
  }
}

function saveDrawerScope(scope = 'shelf', opts = {}) {
  if (opts && opts.silent) return;
  const sc = normalizeDrawerScope(scope);
  if (sc === 'library') saveMediaLibrary();
  else if (sc === 'global_shelf') saveGlobalShelf();
  else if (sc === 'project_sources' || sc === 'global_sources') {
    if (typeof saveSourcesStore === 'function') saveSourcesStore();
  } else persist();
}

function normalizeStashItem(raw, scope = 'shelf') {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.nodes) || !raw.nodes.length) return null;
  const resolvedScope = normalizeDrawerScope(
    (typeof raw.storage === 'string' && VALID_DRAWER_SCOPES.includes(raw.storage) && scope === 'shelf')
      ? raw.storage
      : (scope !== 'shelf' ? scope : (raw.storage || 'shelf'))
  );
  const cleanNodes = raw.nodes.filter(Boolean).map(n => normalizeNode(structuredClone(n)));
  if (!cleanNodes.length) return null;
  const rootId = cleanNodes.some(n => n.id === raw.rootNodeId) ? raw.rootNodeId : cleanNodes[0].id;
  const root = cleanNodes.find(n => n.id === rootId) || cleanNodes[0];
  const validKinds = ['card', 'text', 'media', 'table', 'container', 'excerpt'];
  const inferredKind = classifyStashItemKind(root);
  const kind = (validKinds.includes(raw.kind) && !(raw.kind === 'card' && inferredKind === 'text') && !(inferredKind === 'excerpt' && raw.kind !== 'excerpt')) ? raw.kind : inferredKind;
  const meta = buildStashPreviewMeta(root, cleanNodes);
  if (typeof raw.thumbSrc === 'string' && raw.thumbSrc.trim()) {
    meta.thumbSrc = raw.thumbSrc.trim();
  }
  if (typeof raw.mimeType === 'string' && raw.mimeType.trim()) {
    meta.mimeType = raw.mimeType.trim();
    if (meta.mediaType === 'image' && meta.mimeType.toLowerCase() === 'image/png') meta.isPng = true;
  }
  if (Number.isFinite(Number(raw.byteSize)) && Number(raw.byteSize) > 0) {
    meta.byteSize = Math.round(Number(raw.byteSize));
  }
  let title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : '';
  if (!title) {
    if (kind === 'media' && root.media) {
      title = root.media.title || root.media.caption || root.title || (meta.mediaType ? meta.mediaType.toUpperCase() : 'Media');
    } else if (kind === 'table') {
      title = root.title && root.title !== 'Table' ? root.title : `Table (${meta.rows || 0}×${meta.cols || 0})`;
    } else {
      title = root.title || 'Untitled block';
    }
  }
  const fillRaw = root.style && typeof root.style.fill === 'string' ? root.style.fill : '';
  const color = (fillRaw === 'transparent' || fillRaw === 'glass') ? '#ffffff' : cleanHex(raw.color || fillRaw, '#ffffff');
  const itemSub = kind === 'excerpt' ? (meta.subType || 'excerpt-text') : (meta.mediaType || meta.subType || null);
  const rawFolderId = typeof raw.folderId === 'string' && raw.folderId.trim() ? raw.folderId.trim() : '';
  const isGroupFolder = rawFolderId && (
    ['fld_media', 'fld_media_images', 'fld_text', 'fld_containers', 'fld_excerpts', 'lib_media', 'lib_media_images'].includes(rawFolderId)
    || (typeof hasSystemSubcategories === 'function' && hasSystemSubcategories(rawFolderId, resolvedScope))
  );
  const folderId = (rawFolderId && !isGroupFolder)
    ? rawFolderId
    : inferDefaultFolderIdForKind(kind, itemSub, resolvedScope);
  const layoutPositions = sanitizeStashLayoutPositions(raw.layoutPositions);
  const layoutMeta = sanitizeStashLayoutMeta(raw.layoutMeta);
  const assetBlobId = typeof raw.assetBlobId === 'string' && raw.assetBlobId.trim()
    ? raw.assetBlobId.trim()
    : (extractIdbBlobId(meta.src) || extractIdbBlobId(root.media?.embedUrl) || '');
  const contentHash = typeof raw.contentHash === 'string' && raw.contentHash.trim()
    ? raw.contentHash.trim().toLowerCase()
    : '';
  const idPrefix = isLibraryScope(resolvedScope) ? 'lib_' : (resolvedScope === 'global_shelf' ? 'gst_' : 'st_');
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `${idPrefix}${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    kind,
    storage: resolvedScope,
    folderId,
    title: title.slice(0, 120),
    createdAt: Number(raw.createdAt) || Date.now(),
    rootNodeId: root.id,
    color,
    meta,
    ...(assetBlobId ? { assetBlobId } : {}),
    ...(contentHash ? { contentHash } : {}),
    ...(typeof raw.thumbSrc === 'string' && raw.thumbSrc.trim() ? { thumbSrc: raw.thumbSrc.trim() } : {}),
    ...(typeof raw.mimeType === 'string' && raw.mimeType.trim() ? { mimeType: raw.mimeType.trim() } : {}),
    ...(Number.isFinite(Number(raw.byteSize)) && Number(raw.byteSize) > 0 ? { byteSize: Math.round(Number(raw.byteSize)) } : {}),
    ...(layoutPositions ? { layoutPositions } : {}),
    ...(layoutMeta ? { layoutMeta } : {}),
    nodes: cleanNodes
  };
}

function collectNodeSubtreeIds(rootId, list = nodes) {
  const out = new Set();
  const stack = [rootId];
  while (stack.length) {
    const cur = stack.pop();
    if (!cur || out.has(cur)) continue;
    out.add(cur);
    for (const item of list) {
      if (item && item.parent === cur && !out.has(item.id)) stack.push(item.id);
    }
  }
  return out;
}

function stashNodesFromCanvas(nodeIds, opts = {}) {
  if (typeof isStashFocusActive === 'function' && isStashFocusActive()) return [];
  const rawScope = normalizeDrawerScope(opts.scope);
  const scope = rawScope === 'global_shelf' ? 'global_shelf' : 'shelf';
  const ids = Array.isArray(nodeIds) ? Array.from(new Set(nodeIds.filter(Boolean))) : [nodeIds].filter(Boolean);
  if (!ids.length) return [];
  const rootTargets = ids
    .map(id => node(id))
    .filter(n => {
      if (!n) return false;
      if (typeof isPageRoot === 'function' && isPageRoot(n)) return false;
      if (!isFreeformMode() && n.parent === null) return false;
      return true;
    });
  if (!rootTargets.length) return [];

  // Filter out descendants whose ancestor is already in the selection
  const allSubtreeByRoot = new Map();
  for (const rt of rootTargets) allSubtreeByRoot.set(rt.id, collectNodeSubtreeIds(rt.id, nodes));
  const topRoots = rootTargets.filter(rt => {
    for (const [otherId, sub] of allSubtreeByRoot.entries()) {
      if (otherId !== rt.id && sub.has(rt.id)) return false;
    }
    return true;
  });
  if (!topRoots.length) return [];

  if (!opts.skipHistory && (!isGlobalScope(scope) || !opts.copy)) pushHistory();
  const created = [];
  const removeIds = new Set();
  const curMapRoot = !isFreeformMode() && typeof rootNode === 'function' ? rootNode() : null;
  const targetList = getDrawerItems(scope);

  for (const rt of topRoots) {
    const subIds = collectNodeSubtreeIds(rt.id, nodes);
    const origSubNodes = nodes.filter(n => subIds.has(n.id));
    const snapshot = origSubNodes.map(n => structuredClone(n));
    const seqSwatches = {};

    // Preserve inherited Mind Map leaf shape/edge/paper/border & sequence swatches BEFORE detaching parent
    for (let i = 0; i < origSubNodes.length; i++) {
      const orig = origSubNodes[i];
      const snap = snapshot[i];
      if (!orig || !snap) continue;
      if (!snap.style || typeof snap.style !== 'object') snap.style = {};
      if (!isCanvasContainer(orig) && !isCanvasMedia(orig) && !isStandaloneTable(orig)) {
        const isLeaf = Boolean(curMapRoot && orig.parent !== null && orig.parent !== curMapRoot.id);
        if (isLeaf) {
          if (!snap.style.shape && settings.leafShape && settings.leafShape !== DEFAULT_SETTINGS.leafShape && settings.leafShape !== settings.shape) {
            snap.style.shape = settings.leafShape;
          }
          if (!snap.style.edgeCut && settings.leafEdgeCut && settings.leafEdgeCut !== DEFAULT_SETTINGS.leafEdgeCut && settings.leafEdgeCut !== settings.edgeCut) {
            snap.style.edgeCut = settings.leafEdgeCut;
          }
          if (!snap.style.paper && settings.leafPaper && settings.leafPaper !== DEFAULT_SETTINGS.leafPaper && settings.leafPaper !== settings.paper) {
            snap.style.paper = settings.leafPaper;
          }
          if (!snap.style.borderStyle && settings.leafBorderStyle && settings.leafBorderStyle !== DEFAULT_SETTINGS.leafBorderStyle && settings.leafBorderStyle !== settings.borderStyle) {
            snap.style.borderStyle = settings.leafBorderStyle;
          }
        }
        const seq = typeof sequenceSwatchForNode === 'function' ? sequenceSwatchForNode(orig) : null;
        if (seq && seq.swatch) {
          const manual = Array.isArray(orig.style?.manualSequenceKeys) ? orig.style.manualSequenceKeys : [];
          const resolvedSw = {};
          for (const [k, v] of Object.entries(seq.swatch)) {
            if (!manual.includes(k)) resolvedSw[k] = v;
          }
          if (Object.keys(resolvedSw).length) seqSwatches[orig.id] = resolvedSw;
        }
      }
    }

    // Capture exact live canvas geometry (normalized to subtree bounding box origin)
    const rawGeom = [];
    let minX = Infinity;
    let minY = Infinity;
    for (const orig of origSubNodes) {
      const p = positions && positions[orig.id] ? positions[orig.id] : null;
      let domW = 0;
      let domH = 0;
      if (typeof document !== 'undefined') {
        const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(orig.id) : orig.id;
        const domEl = document.querySelector(`#nodes .node[data-id="${safeId}"]`);
        if (domEl) {
          domW = Math.round(domEl.offsetWidth || 0);
          domH = Math.round(domEl.offsetHeight || 0);
        }
      }
      const fallbackSz = !isCanvasContainer(orig) ? nodeSize(orig) : { width: orig.container?.minWidth || 276, height: orig.container?.minHeight || 132 };
      const w = (p && Number.isFinite(p.width) && p.width > 0) ? p.width : (domW || fallbackSz.width);
      const isCtrOrMedia = isCanvasContainer(orig) || (isCanvasMedia(orig) && !isCanvasAudio(orig));
      const h = isCtrOrMedia
        ? ((p && Number.isFinite(p.height) && p.height > 0) ? p.height : (domH || fallbackSz.height))
        : Math.max((p && Number.isFinite(p.height) ? p.height : 0), domH, (measuredHeights && measuredHeights[orig.id]) || 0, fallbackSz.height);
      const gx = (p && Number.isFinite(p.x)) ? p.x : (Number.isFinite(Number(orig.x)) ? Number(orig.x) : 0);
      const gy = (p && Number.isFinite(p.y)) ? p.y : (Number.isFinite(Number(orig.y)) ? Number(orig.y) : 0);
      if (gx < minX) minX = gx;
      if (gy < minY) minY = gy;
      rawGeom.push({ orig, p, x: gx, y: gy, width: w, height: h });
    }
    if (!Number.isFinite(minX)) minX = 0;
    if (!Number.isFinite(minY)) minY = 0;
    const layoutPositions = {};
    for (const g of rawGeom) {
      layoutPositions[g.orig.id] = {
        x: Math.round(g.x - minX),
        y: Math.round(g.y - minY),
        width: Math.round(g.width),
        height: Math.round(g.height),
        depth: Number(g.p?.depth) || 0,
        branch: Number(g.p?.branch) || 0,
        side: g.p?.side || 'right',
        ...(Array.isArray(g.p?.splitLines) && g.p.splitLines.length ? { splitLines: [...g.p.splitLines] } : {}),
        ...(g.p?.gridMeta ? { gridMeta: structuredClone(g.p.gridMeta) } : {}),
        ...(Array.isArray(g.p?.rowDividers) && g.p.rowDividers.length ? { rowDividers: structuredClone(g.p.rowDividers) } : {})
      };
    }

    const rootSnap = snapshot.find(n => n.id === rt.id);
    if (rootSnap) rootSnap.parent = null;
    const rtKind = classifyStashItemKind(rt);
    const rtSubType = classifyStashItemSubType(rt);
    const requestedFolderId = (typeof opts.folderId === 'string' && opts.folderId.trim()) ? opts.folderId.trim() : '';
    const targetFolderId = (requestedFolderId && isFolderCompatibleWithKind(requestedFolderId, rtKind, rtSubType, scope))
      ? requestedFolderId
      : inferDefaultFolderIdForKind(rtKind, rtSubType, scope);
    const item = normalizeStashItem({
      rootNodeId: rt.id,
      kind: rtKind,
      storage: scope,
      folderId: targetFolderId,
      layoutPositions,
      ...(Object.keys(seqSwatches).length ? { layoutMeta: { seqSwatches } } : {}),
      nodes: snapshot,
      createdAt: Date.now()
    }, scope);
    if (item) {
      targetList.unshift(item);
      created.push(item);
      if (!opts.copy) subIds.forEach(sid => removeIds.add(sid));
    }
  }

  if (removeIds.size) {
    const touchedGridCtrs = typeof preserveGridColBeforeDetach === 'function'
      ? preserveGridColBeforeDetach(nodes, removeIds, null)
      : new Set();
    nodes = nodes.filter(n => !removeIds.has(n.id));
    if (typeof compactGridContainerBands === 'function') {
      nodes = compactGridContainerBands(nodes, touchedGridCtrs);
    }
    if (typeof clearSelection === 'function') clearSelection();
  }

  measuredHeights = {};
  layout();
  if (!opts.silent) {
    if (removeIds.size || !isGlobalScope(scope)) persist();
    if (isGlobalScope(scope)) saveDrawerScope(scope, opts);
  }
  render();
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return created;
}

function stashTableCellItem(itemId, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope) === 'global_shelf' ? 'global_shelf' : 'shelf';
  const entry = typeof findTableCellItemEntry === 'function' ? findTableCellItemEntry(itemId) : null;
  if (!entry) return null;
  const mediaCfg = tableCellItemToCanvasMedia(entry.item);
  if (!mediaCfg) return null;
  if (!opts.skipHistory && (!isGlobalScope(scope) || !opts.copy)) pushHistory();
  const tempId = uid();
  const mediaLabelMap = { image: 'Photo', video: 'Video', audio: 'Audio', pdf: 'PDF', embed: 'Embed', gallery: 'Gallery' };
  const mediaNode = normalizeNode({
    id: tempId,
    parent: null,
    x: 0,
    y: 0,
    title: mediaCfg.title || mediaCfg.caption || mediaLabelMap[mediaCfg.mediaType] || 'Media',
    subtitle: '',
    nodeKind: 'media',
    media: mediaCfg,
    collapsed: false,
    content: null,
    style: {}
  });
  const cellMediaType = normalizeStashMediaType(mediaCfg.mediaType || mediaCfg.type);
  const reqMediaFolder = (typeof opts.folderId === 'string' && opts.folderId.trim()) ? opts.folderId.trim() : '';
  const safeMediaFolder = (reqMediaFolder && isFolderCompatibleWithKind(reqMediaFolder, 'media', cellMediaType, scope))
    ? reqMediaFolder
    : inferDefaultFolderIdForKind('media', cellMediaType, scope);
  const stashed = normalizeStashItem({
    rootNodeId: tempId,
    kind: 'media',
    storage: scope,
    folderId: safeMediaFolder,
    nodes: [mediaNode],
    createdAt: Date.now()
  }, scope);
  if (!stashed) return null;
  getDrawerItems(scope).unshift(stashed);
  if (!opts.copy) {
    const list = entry.tbl.cellItems?.[entry.cellKey];
    if (Array.isArray(list)) {
      list.splice(entry.idx, 1);
      if (!list.length) delete entry.tbl.cellItems[entry.cellKey];
      if (!Object.keys(entry.tbl.cellItems).length) delete entry.tbl.cellItems;
    }
    if (entry.node.style) delete entry.node.style.customHeight;
    normalizeNode(entry.node);
    delete measuredHeights[entry.node.id];
  }
  layout();
  if (!opts.silent) {
    if (!opts.copy || !isGlobalScope(scope)) persist();
    if (isGlobalScope(scope)) saveDrawerScope(scope, opts);
  }
  render();
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return stashed;
}

function stashGalleryItem(nodeId, itemId, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope) === 'global_shelf' ? 'global_shelf' : 'shelf';
  const srcNode = node(nodeId);
  if (!srcNode || !isCanvasGallery(srcNode)) return null;
  const srcItems = Array.isArray(srcNode.media?.items) ? srcNode.media.items : [];
  const idx = srcItems.findIndex(it => it && it.id === itemId);
  if (idx < 0) return null;
  const mediaCfg = galleryItemToMediaConfig(srcItems[idx]);
  if (!mediaCfg) return null;
  if (!opts.skipHistory && (!isGlobalScope(scope) || !opts.copy)) pushHistory();
  const tempId = uid();
  const mediaNode = normalizeNode({
    id: tempId,
    parent: null,
    x: 0,
    y: 0,
    title: mediaCfg.caption || 'Photo',
    subtitle: '',
    nodeKind: 'media',
    media: mediaCfg,
    collapsed: false,
    content: null,
    style: {}
  });
  const reqFolder = (typeof opts.folderId === 'string' && opts.folderId.trim()) ? opts.folderId.trim() : '';
  const safeFolder = (reqFolder && isFolderCompatibleWithKind(reqFolder, 'media', 'image', scope))
    ? reqFolder
    : inferDefaultFolderIdForKind('media', 'image', scope);
  const stashed = normalizeStashItem({
    rootNodeId: tempId,
    kind: 'media',
    storage: scope,
    folderId: safeFolder,
    nodes: [mediaNode],
    createdAt: Date.now()
  }, scope);
  if (!stashed) return null;
  getDrawerItems(scope).unshift(stashed);
  if (!opts.copy) {
    const nextSrcItems = srcItems.filter(it => it && it.id !== itemId);
    const nextSrcActive = nextSrcItems.length ? Math.min(srcNode.media.activeIndex || 0, nextSrcItems.length - 1) : 0;
    srcNode.media = normalizeCanvasMediaConfig({ ...srcNode.media, items: nextSrcItems, src: nextSrcItems[0]?.src || '', activeIndex: nextSrcActive });
    normalizeNode(srcNode);
    delete measuredHeights[srcNode.id];
  }
  layout();
  if (!opts.silent) {
    if (!opts.copy || !isGlobalScope(scope)) persist();
    if (isGlobalScope(scope)) saveDrawerScope(scope, opts);
  }
  render();
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return stashed;
}

function restoreStashItemToCanvas(stashId, worldX = null, worldY = null, opts = {}) {
  if (typeof isStashFocusActive === 'function' && isStashFocusActive()) return null;
  const scope = normalizeDrawerScope(opts.scope);
  const list = getDrawerItems(scope);
  const idx = list.findIndex(it => it && it.id === stashId);
  if (idx < 0) return null;
  const stashed = list[idx];
  if (!stashed || !Array.isArray(stashed.nodes) || !stashed.nodes.length) return null;

  if (!opts.skipHistory) pushHistory();

  const idMap = new Map();
  for (const sn of stashed.nodes) {
    const fresh = uid();
    idMap.set(sn.id, fresh);
  }

  const inPage = typeof isPageMode === 'function' && isPageMode();
  const pageRoot = inPage ? ensurePageRoot(nodes) : null;
  const fallbackParent = opts.parentId !== undefined
    ? opts.parentId
    : (inPage && pageRoot ? pageRoot.id : (isFreeformMode() ? null : (selectedId && node(selectedId) ? selectedId : (rootNode()?.id || null))));

  const cloned = stashed.nodes.map(sn => {
    const copy = normalizeNode(structuredClone(sn));
    const oldId = sn.id;
    copy.id = idMap.get(oldId);
    if (sn.parent && idMap.has(sn.parent)) {
      copy.parent = idMap.get(sn.parent);
    } else if (oldId === stashed.rootNodeId) {
      copy.parent = fallbackParent;
    } else {
      copy.parent = fallbackParent;
    }
    // Remap internal block/row/gallery IDs safely so repeated copies are independent
    if (copy.table && Array.isArray(copy.table.rows)) {
      copy.table = normalizeTableObject(copy.table);
    }
    if (copy.media && Array.isArray(copy.media.items)) {
      copy.media.items = copy.media.items.map(gi => gi ? { ...gi, id: uid() } : gi);
    }
    if (Array.isArray(copy.blocks)) {
      copy.blocks = copy.blocks.map(b => b ? { ...b, id: uid() } : b);
    }
    return copy;
  });

  const restoredRootId = idMap.get(stashed.rootNodeId) || cloned[0].id;
  const restoredRoot = cloned.find(n => n.id === restoredRootId) || cloned[0];

  if (isFreeformMode() && restoredRoot.parent === null) {
    const savedPos = stashed.layoutPositions && stashed.layoutPositions[stashed.rootNodeId];
    const sz = (savedPos && Number.isFinite(savedPos.width) && Number.isFinite(savedPos.height))
      ? { width: savedPos.width, height: savedPos.height }
      : (typeof nodeSize === 'function' ? nodeSize(restoredRoot) : { width: 220, height: 120 });
    if (Number.isFinite(Number(worldX)) && Number.isFinite(Number(worldY))) {
      restoredRoot.x = Math.round(Number(worldX) - sz.width / 2);
      restoredRoot.y = Math.round(Number(worldY) - Math.min(80, sz.height / 2));
    } else if (typeof pan === 'object' && typeof document !== 'undefined') {
      const vp = document.getElementById('viewport');
      const rect = vp ? vp.getBoundingClientRect() : { width: 1200, height: 760 };
      const cx = (rect.width / 2 - pan.x) / (pan.scale || 1);
      const cy = (rect.height / 2 - pan.y) / (pan.scale || 1);
      restoredRoot.x = Math.round(cx - sz.width / 2);
      restoredRoot.y = Math.round(cy - sz.height / 2);
    }
  }

  for (const cn of cloned) nodes.push(cn);
  // Library (Project & Global) ALWAYS keeps master intact (1-to-many Copy); Shelf removes unless keepInDrawer
  const keepMaster = isLibraryScope(scope) || Boolean(opts.keepInDrawer);
  if (!keepMaster) {
    list.splice(idx, 1);
  }
  measuredHeights = {};
  layout();
  if (!opts.silent) {
    persist();
    if (!keepMaster && isGlobalScope(scope)) saveDrawerScope(scope, opts);
  }
  if (typeof hydrateAllReferencedMediaBlobs === 'function') hydrateAllReferencedMediaBlobs();
  render();
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return restoredRoot;
}

function removeStashItem(stashId, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope);
  const list = getDrawerItems(scope);
  const idx = list.findIndex(it => it && it.id === stashId);
  if (idx < 0) return false;
  const removed = list[idx];
  const candidateBlobIds = collectIdbBlobIdsFromValue(removed);
  if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
  list.splice(idx, 1);
  saveDrawerScope(scope, opts);
  // Safeguard #1: Only GC IndexedDB blobs that have ZERO remaining references across Library, Global Shelf, and all maps/Shelf items
  for (const bid of candidateBlobIds) {
    garbageCollectIdbBlobIfUnreferenced(bid);
  }
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return true;
}

function renameStashItem(stashId, newTitle, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope);
  const list = getDrawerItems(scope);
  const item = list.find(it => it && it.id === stashId);
  if (!item) return false;
  const clean = typeof newTitle === 'string' ? newTitle.trim().slice(0, 100) : '';
  if (!clean) return false;
  const prevTitle = item.title || '';
  if (prevTitle === clean) return false;
  if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
  item.title = clean;
  const root = Array.isArray(item.nodes)
    ? (item.nodes.find(n => n && n.id === item.rootNodeId) || item.nodes[0])
    : null;
  if (root) {
    root.title = clean;
    if (root.media && typeof root.media === 'object') {
      root.media.title = clean;
      if (root.media.mediaType === 'audio' && Array.isArray(root.media.tracks) && root.media.tracks.length === 1) {
        const t0 = root.media.tracks[0];
        if (t0 && (!t0.title || t0.title === prevTitle || t0.title === 'Audio track')) {
          t0.title = clean;
        }
      }
    }
  }
  saveDrawerScope(scope, opts);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return true;
}

function clearStashItems(opts = {}) {
  const scope = normalizeDrawerScope(opts.scope);
  const list = getDrawerItems(scope);
  if (!list.length) return false;
  const candidateBlobIds = collectIdbBlobIdsFromValue(list);
  if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
  setDrawerItems(scope, []);
  saveDrawerScope(scope, opts);
  for (const bid of candidateBlobIds) {
    garbageCollectIdbBlobIfUnreferenced(bid);
  }
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return true;
}

function moveStashItemOrder(fromId, toIndex, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope);
  const list = getDrawerItems(scope);
  const fromIdx = list.findIndex(it => it && it.id === fromId);
  if (fromIdx < 0) return false;
  const clamped = Math.max(0, Math.min(list.length - 1, Math.round(Number(toIndex) || 0)));
  if (fromIdx === clamped) return false;
  const [moved] = list.splice(fromIdx, 1);
  list.splice(clamped, 0, moved);
  saveDrawerScope(scope, opts);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return true;
}

function setProjectDrawerStyle(style, opts = {}) {
  const next = VALID_DRAWER_STYLES.includes(style) ? style : 'minimal';
  if (settings.drawerStyle === next && !opts.force) {
    if (typeof syncDrawerStyleUI === 'function') syncDrawerStyleUI(next);
    return next;
  }
  if (!opts.skipHistory) pushHistory();
  settings.drawerStyle = next;
  if (!opts.silent) persist();
  if (typeof syncDrawerStyleUI === 'function') syncDrawerStyleUI(next);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return next;
}

function setStashViewMode(mode, opts = {}) {
  const next = VALID_STASH_VIEW_MODES.includes(mode) ? mode : 'list';
  if (settings.stashViewMode === next && !opts.force) return next;
  settings.stashViewMode = next;
  if (!opts.silent) persist();
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return next;
}

function setStashGridSize(size, opts = {}) {
  const next = VALID_STASH_GRID_SIZES.includes(size) ? size : 'md';
  if (settings.stashGridSize === next && !opts.force) return next;
  settings.stashGridSize = next;
  if (!opts.silent) persist();
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return next;
}

function setStashViewAll(flag, opts = {}) {
  const next = Boolean(flag);
  if (Boolean(settings.stashViewAll) === next && !opts.force) return next;
  settings.stashViewAll = next;
  if (!opts.silent) persist();
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return next;
}

/* ---------------- Nested Paper Folders & Subfolders ---------------- */
const VALID_SYSTEM_KINDS = ['card', 'text', 'container', 'media', 'table', 'excerpt'];
const VALID_SYSTEM_MEDIA_TYPES = ['image', 'gallery', 'audio', 'video', 'pdf', 'embed'];
const VALID_SYSTEM_SUBTYPES = ['header', 'paragraph', 'ticklist', 'bullets', 'numbered', 'layout', 'section', 'excerpt-image', 'excerpt-text'];
const SYSTEM_SUBCATEGORY_IDS = [
  'fld_text_headers',
  'fld_text_paragraphs',
  'fld_text_ticklists',
  'fld_text_bullets',
  'fld_text_numbered',
  'fld_containers_layouts',
  'fld_containers_sections',
  'fld_media_images',
  'fld_media_photos',
  'fld_media_galleries',
  'fld_media_music',
  'fld_media_videos',
  'fld_media_pdfs',
  'fld_media_embeds',
  'fld_excerpts_images',
  'fld_excerpts_text'
];

function normalizeStashMediaType(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (s === 'audio' || s === 'music' || s === 'vinyl') return 'audio';
  if (s === 'video' || s === 'videos') return 'video';
  if (s === 'pdf' || s === 'pdfs') return 'pdf';
  if (s === 'embed' || s === 'embeds' || s === 'web') return 'embed';
  if (s === 'gallery' || s === 'galleries' || s === 'stack') return 'gallery';
  if (s === 'image' || s === 'images' || s === 'photo' || s === 'photos') return 'image';
  return null;
}

function normalizeStashSubType(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (s === 'excerpt-image' || s === 'image-excerpt' || s === 'excerpt_image' || s === 'image' || s === 'images') return 'excerpt-image';
  if (s === 'excerpt-text' || s === 'text-excerpt' || s === 'excerpt_text' || s === 'text' || s === 'quote' || s === 'adapted') return 'excerpt-text';
  if (s === 'header' || s === 'headers' || s === 'heading' || s === 'title') return 'header';
  if (s === 'paragraph' || s === 'paragraphs' || s === 'plain' || s === 'body' || s === 'line') return 'paragraph';
  if (s === 'ticklist' || s === 'ticklists' || s === 'checklist' || s === 'check' || s === 'todo') return 'ticklist';
  if (s === 'bullets' || s === 'bullet' || s === 'bullet-list') return 'bullets';
  if (s === 'numbered' || s === 'number' || s === 'numlist' || s === 'ordered') return 'numbered';
  if (s === 'section' || s === 'sections') return 'section';
  if (s === 'layout' || s === 'layouts' || s === 'frame' || s === 'frames' || s === 'column' || s === 'row' || s === 'grid' || s === 'split' || s === 'free') return 'layout';
  return null;
}

function createDefaultStashFolders() {
  const now = Date.now();
  return [
    { id: 'fld_cards', name: 'Cards', parentId: null, systemKind: 'card', createdAt: now },
    { id: 'fld_text', name: 'Text', parentId: null, systemKind: 'text', createdAt: now + 1 },
    { id: 'fld_containers', name: 'Containers', parentId: null, systemKind: 'container', createdAt: now + 2 },
    { id: 'fld_media', name: 'Media', parentId: null, systemKind: 'media', createdAt: now + 3 },
    { id: 'fld_tables', name: 'Tables', parentId: null, systemKind: 'table', createdAt: now + 4 },
    { id: 'fld_excerpts', name: 'Excerpts', parentId: null, systemKind: 'excerpt', createdAt: now + 5 },
    // Text subsections
    { id: 'fld_text_headers', name: 'Headers', parentId: 'fld_text', systemKind: 'text', systemSubType: 'header', createdAt: now + 6 },
    { id: 'fld_text_paragraphs', name: 'Paragraphs', parentId: 'fld_text', systemKind: 'text', systemSubType: 'paragraph', createdAt: now + 7 },
    { id: 'fld_text_ticklists', name: 'Ticklists', parentId: 'fld_text', systemKind: 'text', systemSubType: 'ticklist', createdAt: now + 8 },
    { id: 'fld_text_bullets', name: 'Bullet Lists', parentId: 'fld_text', systemKind: 'text', systemSubType: 'bullets', createdAt: now + 9 },
    { id: 'fld_text_numbered', name: 'Numbered Lists', parentId: 'fld_text', systemKind: 'text', systemSubType: 'numbered', createdAt: now + 10 },
    // Containers subsections
    { id: 'fld_containers_layouts', name: 'Layouts', parentId: 'fld_containers', systemKind: 'container', systemSubType: 'layout', createdAt: now + 11 },
    { id: 'fld_containers_sections', name: 'Sections', parentId: 'fld_containers', systemKind: 'container', systemSubType: 'section', createdAt: now + 12 },
    // Media subsections (with Images -> Photos & Galleries)
    { id: 'fld_media_images', name: 'Images', parentId: 'fld_media', systemKind: 'media', createdAt: now + 13 },
    { id: 'fld_media_photos', name: 'Photos', parentId: 'fld_media_images', systemKind: 'media', systemMediaType: 'image', createdAt: now + 14 },
    { id: 'fld_media_galleries', name: 'Galleries', parentId: 'fld_media_images', systemKind: 'media', systemMediaType: 'gallery', createdAt: now + 15 },
    { id: 'fld_media_music', name: 'Music', parentId: 'fld_media', systemKind: 'media', systemMediaType: 'audio', createdAt: now + 16 },
    { id: 'fld_media_videos', name: 'Videos', parentId: 'fld_media', systemKind: 'media', systemMediaType: 'video', createdAt: now + 17 },
    { id: 'fld_media_pdfs', name: 'PDFs', parentId: 'fld_media', systemKind: 'media', systemMediaType: 'pdf', createdAt: now + 18 },
    { id: 'fld_media_embeds', name: 'Embeds', parentId: 'fld_media', systemKind: 'media', systemMediaType: 'embed', createdAt: now + 19 },
    // Excerpts subsections
    { id: 'fld_excerpts_images', name: 'Images', parentId: 'fld_excerpts', systemKind: 'excerpt', systemSubType: 'excerpt-image', createdAt: now + 20 },
    { id: 'fld_excerpts_text', name: 'Text', parentId: 'fld_excerpts', systemKind: 'excerpt', systemSubType: 'excerpt-text', createdAt: now + 21 }
  ];
}

function normalizeStashFolder(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `fld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 48) : 'Untitled folder';
  const parentId = typeof raw.parentId === 'string' && raw.parentId.trim() && raw.parentId.trim() !== id ? raw.parentId.trim() : null;
  const systemKind = VALID_SYSTEM_KINDS.includes(raw.systemKind) ? raw.systemKind : undefined;
  const systemMediaType = VALID_SYSTEM_MEDIA_TYPES.includes(raw.systemMediaType) ? raw.systemMediaType : undefined;
  const systemSubType = VALID_SYSTEM_SUBTYPES.includes(raw.systemSubType) ? raw.systemSubType : undefined;
  const out = { id, name, parentId, createdAt: Number(raw.createdAt) || Date.now() };
  if (systemKind) out.systemKind = systemKind;
  if (systemMediaType) out.systemMediaType = systemMediaType;
  if (systemSubType) out.systemSubType = systemSubType;
  return out;
}

function ensureStashFolders(list) {
  const cleaned = Array.isArray(list) ? list.map(normalizeStashFolder).filter(Boolean) : [];
  if (!cleaned.length) return createDefaultStashFolders();
  const seen = new Set();
  const out = [];
  for (const f of cleaned) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    out.push(f);
  }
  // Backfill newly introduced system folders & migrate Photos under Images on existing workspaces
  const hasSystemRoots = out.some(f => f.id === 'fld_cards' || f.id === 'fld_media' || f.id === 'fld_tables');
  if (hasSystemRoots) {
    const defaults = createDefaultStashFolders();
    for (const def of defaults) {
      if (!seen.has(def.id)) {
        seen.add(def.id);
        if (def.id === 'fld_text') {
          const cardsIdx = out.findIndex(f => f.id === 'fld_cards');
          if (cardsIdx >= 0) out.splice(cardsIdx + 1, 0, def);
          else out.unshift(def);
        } else if (def.id === 'fld_containers') {
          const textIdx = out.findIndex(f => f.id === 'fld_text');
          const cardsIdx = out.findIndex(f => f.id === 'fld_cards');
          const afterIdx = textIdx >= 0 ? textIdx : cardsIdx;
          if (afterIdx >= 0) out.splice(afterIdx + 1, 0, def);
          else out.unshift(def);
        } else if (def.id === 'fld_media_images') {
          const musicIdx = out.findIndex(f => f.id === 'fld_media_music');
          if (musicIdx >= 0) out.splice(musicIdx, 0, def);
          else out.push(def);
        } else if (def.id === 'fld_excerpts') {
          const tablesIdx = out.findIndex(f => f.id === 'fld_tables');
          if (tablesIdx >= 0) out.splice(tablesIdx + 1, 0, def);
          else out.push(def);
        } else {
          out.push(def);
        }
      }
    }
    const photosFld = out.find(f => f.id === 'fld_media_photos');
    if (photosFld && photosFld.parentId === 'fld_media' && seen.has('fld_media_images')) {
      photosFld.parentId = 'fld_media_images';
      photosFld.systemMediaType = 'image';
      if (!photosFld.systemKind) photosFld.systemKind = 'media';
    }
  }
  // Break orphaned parentId links & cycles safely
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

function getStashCategorySystemKind(kind) {
  if (kind === 'excerpt') return 'excerpt';
  if (kind === 'table') return 'table';
  if (kind === 'container') return 'container';
  if (kind === 'text') return 'text';
  if (kind === 'media' || kind === 'audio' || kind === 'image' || kind === 'video' || kind === 'pdf' || kind === 'embed' || kind === 'gallery') return 'media';
  return 'card';
}

const SYSTEM_LIBRARY_FOLDER_IDS = [
  'lib_media_images',
  'lib_media_photos',
  'lib_media_galleries',
  'lib_media_music',
  'lib_media_videos',
  'lib_media_pdfs',
  'lib_media_embeds'
];

function getDrawerFolders(scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  if (sc === 'library') {
    if (!Array.isArray(mediaLibraryFolders) || !mediaLibraryFolders.length) {
      mediaLibraryFolders = createDefaultMediaLibraryFolders();
    }
    return mediaLibraryFolders;
  }
  if (sc === 'project_library') {
    if (!Array.isArray(projectLibraryFolders) || !projectLibraryFolders.length) {
      projectLibraryFolders = createDefaultMediaLibraryFolders();
    }
    return projectLibraryFolders;
  }
  if (sc === 'global_shelf') {
    if (!Array.isArray(globalShelfFolders) || !globalShelfFolders.length) {
      globalShelfFolders = createDefaultStashFolders();
    }
    return globalShelfFolders;
  }
  if (!Array.isArray(stashFolders) || !stashFolders.length) {
    stashFolders = createDefaultStashFolders();
  }
  return stashFolders;
}

function setDrawerFolders(scope, nextFolders) {
  const sc = normalizeDrawerScope(scope);
  const safe = Array.isArray(nextFolders) ? nextFolders : [];
  if (sc === 'library') mediaLibraryFolders = safe;
  else if (sc === 'project_library') projectLibraryFolders = safe;
  else if (sc === 'global_shelf') globalShelfFolders = safe;
  else stashFolders = safe;
}

function getDrawerItems(scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  if (sc === 'library') {
    if (!Array.isArray(mediaLibraryItems)) mediaLibraryItems = [];
    return mediaLibraryItems;
  }
  if (sc === 'project_library') {
    if (!Array.isArray(projectLibraryItems)) projectLibraryItems = [];
    return projectLibraryItems;
  }
  if (sc === 'global_shelf') {
    if (!Array.isArray(globalShelfItems)) globalShelfItems = [];
    return globalShelfItems;
  }
  if (!Array.isArray(stashItems)) stashItems = [];
  return stashItems;
}

function setDrawerItems(scope, nextItems) {
  const sc = normalizeDrawerScope(scope);
  const safe = Array.isArray(nextItems) ? nextItems : [];
  if (sc === 'library') mediaLibraryItems = safe;
  else if (sc === 'project_library') projectLibraryItems = safe;
  else if (sc === 'global_shelf') globalShelfItems = safe;
  else stashItems = safe;
}

function createDefaultMediaLibraryFolders() {
  const now = Date.now();
  return [
    { id: 'lib_media_images', name: 'Images', parentId: null, systemKind: 'media', createdAt: now },
    { id: 'lib_media_photos', name: 'Photos', parentId: 'lib_media_images', systemKind: 'media', systemMediaType: 'image', createdAt: now + 1 },
    { id: 'lib_media_galleries', name: 'Galleries', parentId: 'lib_media_images', systemKind: 'media', systemMediaType: 'gallery', createdAt: now + 2 },
    { id: 'lib_media_music', name: 'Music', parentId: null, systemKind: 'media', systemMediaType: 'audio', createdAt: now + 3 },
    { id: 'lib_media_videos', name: 'Videos', parentId: null, systemKind: 'media', systemMediaType: 'video', createdAt: now + 4 },
    { id: 'lib_media_pdfs', name: 'PDFs', parentId: null, systemKind: 'media', systemMediaType: 'pdf', createdAt: now + 5 },
    { id: 'lib_media_embeds', name: 'Embeds', parentId: null, systemKind: 'media', systemMediaType: 'embed', createdAt: now + 6 }
  ];
}

function ensureMediaLibraryFolders(list) {
  const cleaned = Array.isArray(list) ? list.map(normalizeStashFolder).filter(Boolean) : [];
  if (!cleaned.length) return createDefaultMediaLibraryFolders();
  const defaults = createDefaultMediaLibraryFolders();
  const defaultById = new Map(defaults.map(d => [d.id, d]));
  const seen = new Set();
  const out = [];
  for (const f of cleaned) {
    // Auto-migrate away from redundant root 'lib_media' wrapper folder
    if (f.id === 'lib_media') continue;
    if (f.parentId === 'lib_media') f.parentId = null;
    const def = defaultById.get(f.id);
    if (def) {
      f.parentId = def.parentId;
      if (def.systemKind && !f.systemKind) f.systemKind = def.systemKind;
      if (def.systemMediaType && !f.systemMediaType) f.systemMediaType = def.systemMediaType;
    }
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    out.push(f);
  }
  for (const def of defaults) {
    if (!seen.has(def.id)) {
      seen.add(def.id);
      out.push(def);
    }
  }
  // Canonical ordering for top-level system media categories, followed by custom & nested folders
  const rootOrder = ['lib_media_images', 'lib_media_music', 'lib_media_videos', 'lib_media_pdfs', 'lib_media_embeds'];
  const ordered = [];
  const used = new Set();
  for (const rid of rootOrder) {
    const found = out.find(f => f.id === rid);
    if (found) {
      ordered.push(found);
      used.add(found.id);
    }
  }
  for (const f of out) {
    if (!used.has(f.id)) ordered.push(f);
  }
  // Break orphaned parentId links & cycles safely
  const byId = new Map(ordered.map(f => [f.id, f]));
  for (const f of ordered) {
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
  return ordered;
}

function loadGlobalShelf() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') {
      const raw = localStorage.getItem(GLOBAL_SHELF_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          globalShelfFolders = ensureStashFolders(parsed.folders);
          globalShelfItems = Array.isArray(parsed.items)
            ? parsed.items.map(it => normalizeStashItem(it, 'global_shelf')).filter(Boolean)
            : [];
          if (typeof hydrateAllReferencedMediaBlobs === 'function') hydrateAllReferencedMediaBlobs();
          return;
        }
      }
    }
  } catch (_) {}
  globalShelfFolders = createDefaultStashFolders();
  globalShelfItems = [];
}

function saveGlobalShelf() {
  try {
    globalShelfFolders = ensureStashFolders(globalShelfFolders);
    const payload = {
      version: 1,
      updatedAt: Date.now(),
      folders: globalShelfFolders,
      items: Array.isArray(globalShelfItems) ? globalShelfItems : []
    };
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.setItem === 'function') {
      localStorage.setItem(GLOBAL_SHELF_STORAGE_KEY, JSON.stringify(payload));
    }
    if (typeof idbWriteStateBackup === 'function') {
      idbWriteStateBackup('global_shelf', payload);
    }
    if (typeof window !== 'undefined' && window.MindspaceCloud && typeof window.MindspaceCloud.scheduleSyncBundle === 'function') {
      window.MindspaceCloud.scheduleSyncBundle('global_shelf');
    }
    return true;
  } catch (_) {
    return false;
  }
}

function loadMediaLibrary() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') {
      const raw = localStorage.getItem(MEDIA_LIBRARY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          mediaLibraryFolders = ensureMediaLibraryFolders(parsed.folders);
          const loadedItems = Array.isArray(parsed.items)
            ? parsed.items.map(it => normalizeStashItem(it, 'library')).filter(it => it && it.kind === 'media')
            : [];
          mediaLibraryItems = typeof dedupeMediaLibraryItems === 'function'
            ? dedupeMediaLibraryItems(loadedItems)
            : loadedItems;
          if (typeof hydrateAllReferencedMediaBlobs === 'function') hydrateAllReferencedMediaBlobs();
          return;
        }
      }
    }
  } catch (_) {}
  mediaLibraryFolders = createDefaultMediaLibraryFolders();
  mediaLibraryItems = [];
}

function saveMediaLibrary() {
  try {
    mediaLibraryFolders = ensureMediaLibraryFolders(mediaLibraryFolders);
    const payload = {
      version: 1,
      updatedAt: Date.now(),
      folders: mediaLibraryFolders,
      items: Array.isArray(mediaLibraryItems) ? mediaLibraryItems : []
    };
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.setItem === 'function') {
      localStorage.setItem(MEDIA_LIBRARY_STORAGE_KEY, JSON.stringify(payload));
    }
    if (typeof idbWriteStateBackup === 'function') {
      idbWriteStateBackup('media_catalog', payload);
    }
    if (typeof window !== 'undefined' && window.MindspaceCloud && typeof window.MindspaceCloud.scheduleSyncBundle === 'function') {
      window.MindspaceCloud.scheduleSyncBundle('media_catalog');
    }
    return true;
  } catch (_) {
    return false;
  }
}

function isRootCategoryFolder(folderOrId, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  const f = typeof folderOrId === 'string' ? getStashFolder(folderOrId, sc) : folderOrId;
  if (!f) return false;
  if (isLibraryScope(sc)) {
    return (f.parentId || null) === null && isSystemCategoryFolder(f, sc);
  }
  return (f.parentId || null) === null && (Boolean(f.systemKind) || ['fld_cards', 'fld_text', 'fld_containers', 'fld_media', 'fld_tables', 'fld_excerpts'].includes(f.id));
}

function isSystemCategoryFolder(folderOrId, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  const f = typeof folderOrId === 'string' ? getStashFolder(folderOrId, sc) : folderOrId;
  if (!f) return false;
  if (isLibraryScope(sc)) {
    if (SYSTEM_LIBRARY_FOLDER_IDS.includes(f.id)) return true;
    return Boolean(f.systemKind || f.systemMediaType) && !f.isCustom;
  }
  if (isRootCategoryFolder(f, sc)) return true;
  return Boolean(f.systemMediaType || f.systemSubType) || SYSTEM_SUBCATEGORY_IDS.includes(f.id);
}

function isCustomLibraryFolder(folderOrId, scope = 'library') {
  const sc = normalizeDrawerScope(scope);
  const f = typeof folderOrId === 'string' ? getStashFolder(folderOrId, sc) : folderOrId;
  if (!f) return false;
  return !isSystemCategoryFolder(f, sc);
}

function hasSystemSubcategories(folderOrId, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  const id = typeof folderOrId === 'string' ? folderOrId : (folderOrId && folderOrId.id);
  if (!id) return false;
  return getDrawerFolders(sc).some(
    f => f && f.parentId === id && isSystemCategoryFolder(f, sc)
  );
}

function canCreateSubfolderIn(folderOrId, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  if (isLibraryScope(sc)) {
    // Library allows custom folders at root (null) alongside Media AND inside any category or custom folder
    if (!folderOrId) return true;
    const f = typeof folderOrId === 'string' ? getStashFolder(folderOrId, sc) : folderOrId;
    return Boolean(f);
  }
  const f = typeof folderOrId === 'string' ? getStashFolder(folderOrId, sc) : folderOrId;
  if (!f) return false;
  if (hasSystemSubcategories(f.id, sc)) return false;
  return true;
}

function getStashFolderCategoryKind(folderId, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  if (!folderId) return null;
  if (isLibraryScope(sc)) {
    return getStashFolder(folderId, sc) ? 'media' : null;
  }
  const path = getStashFolderPath(folderId, sc);
  const root = path.length ? path[0] : getStashFolder(folderId, sc);
  if (!root) return null;
  if (root.systemKind === 'excerpt' || root.id === 'fld_excerpts') return 'excerpt';
  if (root.systemKind === 'table' || root.id === 'fld_tables') return 'table';
  if (root.systemKind === 'container' || root.id === 'fld_containers') return 'container';
  if (root.systemKind === 'text' || root.id === 'fld_text') return 'text';
  if (root.systemKind === 'media' || root.id === 'fld_media') return 'media';
  if (root.systemKind === 'card' || root.id === 'fld_cards') return 'card';
  const low = String(root.name || '').toLowerCase();
  if (low.startsWith('excerpt')) return 'excerpt';
  if (low.startsWith('table')) return 'table';
  if (low.startsWith('container')) return 'container';
  if (low.startsWith('text')) return 'text';
  if (low.startsWith('media')) return 'media';
  return 'card';
}

function getStashFolderMediaType(folderId, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  if (!folderId) return null;
  const folder = getStashFolder(folderId, sc);
  if (!folder) return null;
  // In Library (Project or Global), custom folders are type-agnostic (can hold any media asset mix)
  if (isLibraryScope(sc) && !isSystemCategoryFolder(folder, sc)) return null;
  const path = getStashFolderPath(folderId, sc);
  for (let i = path.length - 1; i >= 0; i--) {
    const f = path[i];
    if (!f) continue;
    if (f.systemMediaType) return f.systemMediaType;
    if (f.id === 'fld_media_galleries' || f.id === 'lib_media_galleries') return 'gallery';
    if (f.id === 'fld_media_photos' || f.id === 'lib_media_photos') return 'image';
    if (f.id === 'fld_media_music' || f.id === 'lib_media_music') return 'audio';
    if (f.id === 'fld_media_videos' || f.id === 'lib_media_videos') return 'video';
    if (f.id === 'fld_media_pdfs' || f.id === 'lib_media_pdfs') return 'pdf';
    if (f.id === 'fld_media_embeds' || f.id === 'lib_media_embeds') return 'embed';
  }
  return null;
}

function getStashFolderSubType(folderId, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  if (!folderId || isLibraryScope(sc)) return null;
  const path = getStashFolderPath(folderId, sc);
  for (let i = path.length - 1; i >= 0; i--) {
    const f = path[i];
    if (!f) continue;
    if (f.systemSubType) return f.systemSubType;
    if (f.id === 'fld_text_headers') return 'header';
    if (f.id === 'fld_text_paragraphs') return 'paragraph';
    if (f.id === 'fld_text_ticklists') return 'ticklist';
    if (f.id === 'fld_text_bullets') return 'bullets';
    if (f.id === 'fld_text_numbered') return 'numbered';
    if (f.id === 'fld_containers_sections') return 'section';
    if (f.id === 'fld_containers_layouts') return 'layout';
    if (f.id === 'fld_excerpts_images') return 'excerpt-image';
    if (f.id === 'fld_excerpts_text') return 'excerpt-text';
  }
  return null;
}

function isFolderCompatibleWithKind(folderId, itemKind, subOrMediaType = null, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  if (!folderId) return false;
  const folder = getStashFolder(folderId, sc);
  if (!folder) return false;
  const itemCat = getStashCategorySystemKind(itemKind);
  if (isLibraryScope(sc)) {
    if (itemCat !== 'media') return false;
    // System group folders (Media, Images) route into their subcategories rather than accepting loose files directly
    if (isSystemCategoryFolder(folder, sc) && hasSystemSubcategories(folder.id, sc)) return false;
    // Custom folders in Library are media-type-agnostic
    if (!isSystemCategoryFolder(folder, sc)) return true;
    const folderMedia = getStashFolderMediaType(folder.id, sc);
    const itemMedia = normalizeStashMediaType(subOrMediaType || (itemKind !== 'media' ? itemKind : null));
    if (folderMedia && itemMedia && folderMedia !== itemMedia) return false;
    return true;
  }
  // Category group folders that hold system subcategories never accept loose items directly
  if (hasSystemSubcategories(folder.id, sc)) return false;
  const folderCat = getStashFolderCategoryKind(folder.id, sc);
  if (folderCat !== itemCat) return false;
  if (itemCat === 'media') {
    const folderMedia = getStashFolderMediaType(folder.id, sc);
    const itemMedia = normalizeStashMediaType(subOrMediaType || (itemKind !== 'media' ? itemKind : null));
    if (folderMedia && itemMedia && folderMedia !== itemMedia) return false;
  } else if (itemCat === 'excerpt') {
    const folderSub = getStashFolderSubType(folder.id, sc);
    const itemSub = normalizeStashSubType(subOrMediaType) || 'excerpt-text';
    if (folderSub && itemSub && folderSub !== itemSub) return false;
  } else if (itemCat === 'text') {
    const folderSub = getStashFolderSubType(folder.id, sc);
    const itemSub = normalizeStashSubType(subOrMediaType) || 'paragraph';
    if (folderSub && itemSub && folderSub !== itemSub) return false;
  } else if (itemCat === 'container') {
    const folderSub = getStashFolderSubType(folder.id, sc);
    const itemSub = normalizeStashSubType(subOrMediaType) || 'layout';
    if (folderSub && itemSub && folderSub !== itemSub) return false;
  }
  return true;
}

function inferDefaultFolderIdForKind(kind, subOrMediaType = null, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  const libMode = isLibraryScope(sc);
  const folders = getDrawerFolders(sc);
  const targetSys = libMode ? 'media' : getStashCategorySystemKind(kind);
  if (targetSys === 'media') {
    const normMedia = normalizeStashMediaType(subOrMediaType || (kind !== 'media' ? kind : null)) || 'image';
    const subMatch = folders.find(f => f && f.systemMediaType === normMedia);
    if (subMatch) return subMatch.id;
    const pfx = libMode ? 'lib' : 'fld';
    const idByMedia = {
      image: `${pfx}_media_photos`,
      gallery: `${pfx}_media_galleries`,
      audio: `${pfx}_media_music`,
      video: `${pfx}_media_videos`,
      pdf: `${pfx}_media_pdfs`,
      embed: `${pfx}_media_embeds`
    }[normMedia];
    if (idByMedia && folders.some(f => f && f.id === idByMedia)) return idByMedia;
    return libMode ? 'lib_media_photos' : 'fld_media_photos';
  } else if (targetSys === 'excerpt') {
    const normSub = normalizeStashSubType(subOrMediaType) || 'excerpt-text';
    const subMatch = folders.find(f => f && f.systemKind === 'excerpt' && f.systemSubType === normSub);
    if (subMatch) return subMatch.id;
    const idByEx = {
      'excerpt-image': 'fld_excerpts_images',
      'excerpt-text': 'fld_excerpts_text'
    }[normSub] || 'fld_excerpts_text';
    if (folders.some(f => f && f.id === idByEx)) return idByEx;
  } else if (targetSys === 'text') {
    const normSub = normalizeStashSubType(subOrMediaType) || 'paragraph';
    const subMatch = folders.find(f => f && f.systemKind === 'text' && f.systemSubType === normSub);
    if (subMatch) return subMatch.id;
    const idByText = {
      header: 'fld_text_headers',
      paragraph: 'fld_text_paragraphs',
      ticklist: 'fld_text_ticklists',
      bullets: 'fld_text_bullets',
      numbered: 'fld_text_numbered'
    }[normSub];
    if (idByText && folders.some(f => f && f.id === idByText)) return idByText;
  } else if (targetSys === 'container') {
    const normSub = normalizeStashSubType(subOrMediaType) || 'layout';
    const subMatch = folders.find(f => f && f.systemKind === 'container' && f.systemSubType === normSub);
    if (subMatch) return subMatch.id;
    const idByCtr = {
      layout: 'fld_containers_layouts',
      section: 'fld_containers_sections'
    }[normSub];
    if (idByCtr && folders.some(f => f && f.id === idByCtr)) return idByCtr;
  }
  const match = folders.find(f => f && f.parentId === null && f.systemKind === targetSys);
  if (match) return match.id;
  const byName = folders.find(f => f && f.parentId === null && f.name.toLowerCase().startsWith(targetSys));
  if (byName) return byName.id;
  const root = folders.find(f => f && f.parentId === null) || folders[0];
  return root ? root.id : (libMode ? 'lib_media_photos' : 'fld_cards');
}

function resolveUploadTargetFolderId(activeFolderId, mediaType, scope = 'shelf') {
  const sc = normalizeDrawerScope(scope);
  const normMedia = normalizeStashMediaType(mediaType) || 'image';
  if (activeFolderId) {
    const folder = getStashFolder(activeFolderId, sc);
    if (folder && !isSystemCategoryFolder(folder, sc)) {
      if (isLibraryScope(sc) || isFolderCompatibleWithKind(folder.id, 'media', normMedia, sc)) {
        return folder.id;
      }
    }
  }
  return inferDefaultFolderIdForKind('media', normMedia, sc);
}

function getStashFolder(folderId, scope = 'shelf') {
  return getDrawerFolders(scope).find(f => f && f.id === folderId) || null;
}

function getStashFolderChildren(parentId = null, scope = 'shelf') {
  const target = parentId || null;
  return getDrawerFolders(scope).filter(f => f && (f.parentId || null) === target);
}

function getStashFolderPath(folderId, scope = 'shelf') {
  const path = [];
  const visited = new Set();
  let cur = folderId ? getStashFolder(folderId, scope) : null;
  while (cur && !visited.has(cur.id)) {
    visited.add(cur.id);
    path.unshift(cur);
    cur = cur.parentId ? getStashFolder(cur.parentId, scope) : null;
  }
  return path;
}

function getStashFolderDescendantIds(folderId, scope = 'shelf') {
  const out = new Set();
  if (!folderId) return out;
  const folders = getDrawerFolders(scope);
  const stack = [folderId];
  while (stack.length) {
    const cur = stack.pop();
    if (!cur || out.has(cur)) continue;
    out.add(cur);
    for (const f of folders) {
      if (f && f.parentId === cur && !out.has(f.id)) stack.push(f.id);
    }
  }
  return out;
}

function countStashItemsInFolder(folderId, { recursive = true, scope = 'shelf' } = {}) {
  const sc = normalizeDrawerScope(scope);
  const items = getDrawerItems(sc);
  if (!folderId) return items.length;
  const validIds = recursive ? getStashFolderDescendantIds(folderId, sc) : new Set([folderId]);
  return items.filter(it => it && validIds.has(it.folderId || inferDefaultFolderIdForKind(it.kind, it.meta?.mediaType || it.meta?.subType || null, sc))).length;
}

function nextUntitledStashFolderName(parentId, scope = 'shelf') {
  const siblings = getStashFolderChildren(parentId, scope).map(f => String(f.name || '').trim().toLowerCase());
  const base = 'Untitled folder';
  if (!siblings.includes(base.toLowerCase())) return base;
  let n = 2;
  while (siblings.includes(`${base} ${n}`.toLowerCase())) n++;
  return `${base} ${n}`;
}

function createStashFolder(name, parentId = null, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope);
  if (isLibraryScope(scope)) {
    const folders = ensureMediaLibraryFolders(getDrawerFolders(scope));
    setDrawerFolders(scope, folders);
    const cleanParent = parentId && folders.some(f => f.id === parentId) ? parentId : null;
    const resolvedName = (typeof name === 'string' && name.trim()) ? name.trim() : nextUntitledStashFolderName(cleanParent, scope);
    const folder = normalizeStashFolder({
      id: `libfld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: resolvedName,
      parentId: cleanParent,
      createdAt: Date.now()
    });
    if (folder) folder.isCustom = true;
    if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
    folders.push(folder);
    saveDrawerScope(scope, opts);
    if (typeof renderStashDrawer === 'function') renderStashDrawer();
    return folder;
  }
  const folders = ensureStashFolders(getDrawerFolders(scope));
  setDrawerFolders(scope, folders);
  const cleanParent = parentId && folders.some(f => f.id === parentId) ? parentId : null;
  // Folders can only be added inside leaf type categories or user subfolders (never at root or inside a group folder with system subcategories)
  if (!cleanParent && !opts.allowRoot) return null;
  if (cleanParent && hasSystemSubcategories(cleanParent, scope) && !opts.allowInCategoryGroup) return null;
  const resolvedName = (typeof name === 'string' && name.trim()) ? name.trim() : nextUntitledStashFolderName(cleanParent, scope);
  const folder = normalizeStashFolder({
    id: `fld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: resolvedName,
    parentId: cleanParent,
    createdAt: Date.now()
  });
  if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
  folders.push(folder);
  saveDrawerScope(scope, opts);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return folder;
}

function renameStashFolder(folderId, newName, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope);
  const folder = getStashFolder(folderId, scope);
  if (!folder || isSystemCategoryFolder(folder, scope)) return false;
  const clean = typeof newName === 'string' ? newName.trim().slice(0, 48) : '';
  if (!clean || folder.name === clean) return false;
  if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
  folder.name = clean;
  saveDrawerScope(scope, opts);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return true;
}

function deleteStashFolder(folderId, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope);
  const folders = getDrawerFolders(scope);
  const idx = folders.findIndex(f => f && f.id === folderId);
  if (idx < 0) return false;
  const target = folders[idx];
  if (isSystemCategoryFolder(target, scope)) return false;
  if (folders.length <= 1) return false; // always keep at least one folder
  if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
  const fallbackParent = target.parentId || null;
  const remainingFolders = folders.filter(f => f.id !== folderId);
  for (const f of remainingFolders) {
    if (f.parentId === folderId) f.parentId = fallbackParent;
  }
  setDrawerFolders(scope, remainingFolders);
  if (isLibraryScope(scope)) {
    for (const it of getDrawerItems(scope)) {
      if (!it || it.folderId !== folderId) continue;
      if (fallbackParent && isFolderCompatibleWithKind(fallbackParent, it.kind, it.meta?.mediaType || null, scope)) {
        it.folderId = fallbackParent;
      } else {
        it.folderId = inferDefaultFolderIdForKind('media', it.meta?.mediaType || null, scope);
      }
    }
  } else {
    const fallbackItemFolder = fallbackParent || (remainingFolders.find(f => f.parentId === null)?.id || remainingFolders[0].id);
    for (const it of getDrawerItems(scope)) {
      if (it && it.folderId === folderId) it.folderId = fallbackItemFolder;
    }
  }
  saveDrawerScope(scope, opts);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return true;
}

function moveStashItemToFolder(itemId, folderId, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope);
  const item = getDrawerItems(scope).find(it => it && it.id === itemId);
  const folder = getStashFolder(folderId, scope);
  if (!item || !folder) return false;
  if (!isFolderCompatibleWithKind(folder.id, item.kind, item.meta?.mediaType || item.meta?.subType || null, scope)) return false;
  if (item.folderId === folder.id) return false;
  if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
  item.folderId = folder.id;
  saveDrawerScope(scope, opts);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return true;
}

function moveStashFolderOrder(fromId, toIndex, opts = {}) {
  const scope = normalizeDrawerScope(opts.scope);
  const folders = getDrawerFolders(scope);
  const fromIdx = folders.findIndex(f => f && f.id === fromId);
  if (fromIdx < 0) return false;
  const clamped = Math.max(0, Math.min(folders.length - 1, Math.round(Number(toIndex) || 0)));
  if (fromIdx === clamped) return false;
  const [moved] = folders.splice(fromIdx, 1);
  folders.splice(clamped, 0, moved);
  saveDrawerScope(scope, opts);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return true;
}

/* ---------------- IndexedDB Media Blob Store & Reference-Checked GC ---------------- */
const _mediaBlobUrlCache = new Map();
const _mediaBlobMemFallback = new Map();
const _mediaBlobPendingHydrate = new Map();
let _mediaBlobDbPromise = null;
let _mediaHydrateFlushTimer = null;

function isIdbMediaRef(raw) {
  return typeof raw === 'string' && raw.startsWith(IDB_MEDIA_PREFIX) && raw.length > IDB_MEDIA_PREFIX.length;
}

function extractIdbBlobId(raw) {
  if (!isIdbMediaRef(raw)) return '';
  return raw.slice(IDB_MEDIA_PREFIX.length).trim();
}

function toIdbMediaRef(blobId) {
  const clean = typeof blobId === 'string' ? blobId.trim() : '';
  return clean ? `${IDB_MEDIA_PREFIX}${clean}` : '';
}

let _storagePersistRequested = false;
function ensurePersistentBrowserStorage() {
  if (_storagePersistRequested) return;
  _storagePersistRequested = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }
  } catch (_) {}
}

function openMediaBlobDB(forceReopen = false) {
  if (typeof indexedDB === 'undefined' || !indexedDB || typeof indexedDB.open !== 'function') {
    return Promise.resolve(null);
  }
  if (forceReopen) _mediaBlobDbPromise = null;
  if (_mediaBlobDbPromise) return _mediaBlobDbPromise;
  _mediaBlobDbPromise = new Promise(resolve => {
    try {
      const req = indexedDB.open(MEDIA_BLOB_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MEDIA_BLOB_STORE_NAME)) {
          db.createObjectStore(MEDIA_BLOB_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        try {
          db.onversionchange = () => {
            try { db.close(); } catch (_) {}
            _mediaBlobDbPromise = null;
          };
          db.onclose = () => {
            _mediaBlobDbPromise = null;
          };
        } catch (_) {}
        resolve(db);
      };
      req.onerror = () => {
        _mediaBlobDbPromise = null;
        resolve(null);
      };
      req.onblocked = () => {
        _mediaBlobDbPromise = null;
        resolve(null);
      };
    } catch (_) {
      _mediaBlobDbPromise = null;
      resolve(null);
    }
  });
  return _mediaBlobDbPromise;
}

function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:') || typeof Blob === 'undefined') return null;
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx < 0) return null;
    const header = dataUrl.slice(5, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    const mimeType = header.split(';')[0] || 'application/octet-stream';
    const isBase64 = /;base64/i.test(header);
    if (isBase64 && typeof atob === 'function') {
      const bin = atob(body);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes], { type: mimeType });
    }
    return new Blob([decodeURIComponent(body)], { type: mimeType });
  } catch (_) {
    return null;
  }
}

function registerMediaBlobSync(blobId, resolvedUrl, meta = {}) {
  const id = typeof blobId === 'string' && blobId.trim() ? blobId.trim() : `mb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  if (resolvedUrl) _mediaBlobUrlCache.set(id, resolvedUrl);
  _mediaBlobMemFallback.set(id, {
    id,
    url: resolvedUrl || '',
    mimeType: meta.mimeType || '',
    fileName: meta.fileName || '',
    size: Number(meta.size) || 0,
    createdAt: Date.now()
  });
  return { blobId: id, ref: toIdbMediaRef(id), objectUrl: resolvedUrl || '' };
}

async function putMediaBlob(blobOrDataUrl, opts = {}) {
  const blobId = (typeof opts.blobId === 'string' && opts.blobId.trim())
    ? opts.blobId.trim()
    : `mb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  let blobObj = null;
  let mimeType = opts.mimeType || '';
  let byteSize = Number(opts.byteSize) || 0;
  let immediateUrl = '';

  if (typeof Blob !== 'undefined' && blobOrDataUrl instanceof Blob) {
    mimeType = mimeType || blobOrDataUrl.type || 'application/octet-stream';
    const rawSize = Number(blobOrDataUrl.size) || 0;
    // Materialize File/Blob bytes into a standalone ArrayBuffer-backed Blob so IndexedDB
    // never keeps a fragile OS file handle that throws NotReadableError after reload.
    if (rawSize > 0 && rawSize <= 100 * 1024 * 1024 && typeof blobOrDataUrl.arrayBuffer === 'function') {
      try {
        const buf = await blobOrDataUrl.arrayBuffer();
        if (buf && buf.byteLength) {
          blobObj = new Blob([buf], { type: mimeType });
        }
      } catch (_) {}
    }
    if (!blobObj) {
      blobObj = (blobOrDataUrl.type && blobOrDataUrl.type === mimeType)
        ? blobOrDataUrl
        : new Blob([blobOrDataUrl], { type: mimeType });
    }
    byteSize = byteSize || blobObj.size || 0;
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      immediateUrl = URL.createObjectURL(blobObj);
    }
  } else if (typeof blobOrDataUrl === 'string' && blobOrDataUrl.trim()) {
    immediateUrl = blobOrDataUrl.trim();
    const converted = dataUrlToBlob(immediateUrl);
    if (converted) {
      blobObj = converted;
      mimeType = mimeType || converted.type || '';
      byteSize = byteSize || converted.size || immediateUrl.length;
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        immediateUrl = URL.createObjectURL(converted);
      }
    } else {
      byteSize = byteSize || immediateUrl.length;
    }
  } else {
    throw new Error('Invalid media payload');
  }

  ensurePersistentBrowserStorage();

  const record = {
    id: blobId,
    blob: blobObj,
    dataUrl: blobObj ? '' : immediateUrl,
    mimeType,
    fileName: opts.fileName || '',
    size: byteSize,
    createdAt: Date.now()
  };

  _mediaBlobMemFallback.set(blobId, record);
  if (immediateUrl) _mediaBlobUrlCache.set(blobId, immediateUrl);

  const writeRecord = async (forceReopen) => {
    const db = await openMediaBlobDB(forceReopen);
    if (!db) return false;
    await new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(MEDIA_BLOB_STORE_NAME, 'readwrite');
        const store = tx.objectStore(MEDIA_BLOB_STORE_NAME);
        store.put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
        tx.onabort = () => reject(tx.error || new Error('IndexedDB quota exceeded'));
      } catch (err) {
        reject(err);
      }
    });
    return true;
  };

  try {
    await writeRecord(false);
  } catch (err) {
    if (err && (err.name === 'InvalidStateError' || /closing|closed/i.test(String(err.message || '')))) {
      await writeRecord(true);
    } else {
      throw err;
    }
  }

  return {
    blobId,
    ref: toIdbMediaRef(blobId),
    objectUrl: immediateUrl,
    mimeType,
    byteSize
  };
}

function getCachedMediaBlobUrl(raw) {
  const bid = extractIdbBlobId(raw);
  if (!bid) return '';
  return _mediaBlobUrlCache.get(bid) || '';
}

function scheduleMediaHydrationRefresh() {
  if (typeof window === 'undefined' || typeof setTimeout !== 'function') return;
  if (_mediaHydrateFlushTimer) return;
  _mediaHydrateFlushTimer = setTimeout(() => {
    _mediaHydrateFlushTimer = null;
    if (typeof window.patchHydratedMediaDOM === 'function') {
      window.patchHydratedMediaDOM();
    } else {
      if (typeof render === 'function') render();
      if (typeof renderStashDrawer === 'function') renderStashDrawer();
    }
  }, 45);
}

async function hydrateMediaBlob(blobId) {
  const cleanId = typeof blobId === 'string' ? blobId.trim() : '';
  if (!cleanId) return '';
  if (_mediaBlobUrlCache.has(cleanId)) return _mediaBlobUrlCache.get(cleanId);
  const mem = _mediaBlobMemFallback.get(cleanId);
  if (mem) {
    const url = mem.url || mem.dataUrl || (mem.blob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(mem.blob) : '');
    if (url) {
      _mediaBlobUrlCache.set(cleanId, url);
      scheduleMediaHydrationRefresh();
      return url;
    }
  }
  if (_mediaBlobPendingHydrate.has(cleanId)) return _mediaBlobPendingHydrate.get(cleanId);
  const task = (async () => {
    try {
      const db = await openMediaBlobDB();
      if (!db) return '';
      const rec = await new Promise(resolve => {
        try {
          const tx = db.transaction(MEDIA_BLOB_STORE_NAME, 'readonly');
          const req = tx.objectStore(MEDIA_BLOB_STORE_NAME).get(cleanId);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      if (!rec) return '';
      _mediaBlobMemFallback.set(cleanId, rec);
      let url = '';
      if (rec.blob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        url = URL.createObjectURL(rec.blob);
      } else if (typeof rec.dataUrl === 'string' && rec.dataUrl) {
        url = rec.dataUrl;
      }
      if (url) {
        _mediaBlobUrlCache.set(cleanId, url);
        scheduleMediaHydrationRefresh();
      }
      return url;
    } finally {
      _mediaBlobPendingHydrate.delete(cleanId);
    }
  })();
  _mediaBlobPendingHydrate.set(cleanId, task);
  return task;
}

async function getMediaBlobBinary(raw) {
  const bid = extractIdbBlobId(raw);
  if (!bid) return null;
  const toBytes = async rec => {
    if (!rec) return null;
    if (rec.blob && typeof rec.blob.arrayBuffer === 'function') {
      try {
        const buf = await rec.blob.arrayBuffer();
        if (buf && buf.byteLength) return new Uint8Array(buf);
      } catch (_) {}
    }
    if (typeof rec.dataUrl === 'string' && rec.dataUrl) {
      try {
        const b = dataUrlToBlob(rec.dataUrl);
        if (b && typeof b.arrayBuffer === 'function') {
          const buf = await b.arrayBuffer();
          if (buf && buf.byteLength) return new Uint8Array(buf);
        }
      } catch (_) {}
    }
    if (rec.url && typeof rec.url === 'string' && typeof fetch === 'function') {
      try {
        const resp = await fetch(rec.url);
        if (resp.ok) {
          const buf = await resp.arrayBuffer();
          if (buf && buf.byteLength) return new Uint8Array(buf);
        }
      } catch (_) {}
    }
    return null;
  };
  const mem = _mediaBlobMemFallback.get(bid);
  const memBytes = await toBytes(mem);
  if (memBytes && memBytes.byteLength) return memBytes;

  const readRecord = async (forceReopen) => {
    const db = await openMediaBlobDB(forceReopen);
    if (!db) return null;
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(MEDIA_BLOB_STORE_NAME, 'readonly');
        const req = tx.objectStore(MEDIA_BLOB_STORE_NAME).get(bid);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (err) {
        reject(err);
      }
    });
  };

  let rec = null;
  try {
    rec = await readRecord(false);
  } catch (err) {
    try { rec = await readRecord(true); } catch (_) { rec = null; }
  }
  if (rec) _mediaBlobMemFallback.set(bid, rec);
  return toBytes(rec);
}

function resolveMediaUrl(raw, fallbackThumb = '') {
  if (typeof raw !== 'string') return fallbackThumb || '';
  const s = raw.trim();
  if (!s) return fallbackThumb || '';
  if (!isIdbMediaRef(s)) return s;
  const bid = extractIdbBlobId(s);
  if (!bid) return fallbackThumb || '';
  const cached = _mediaBlobUrlCache.get(bid);
  if (cached) return cached;
  hydrateMediaBlob(bid);
  return fallbackThumb || '';
}

function collectIdbBlobIdsFromValue(val, out = new Set()) {
  if (!val) return out;
  if (typeof val === 'string') {
    if (val.startsWith(IDB_MEDIA_PREFIX)) {
      const bid = extractIdbBlobId(val);
      if (bid) out.add(bid);
    }
    return out;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) collectIdbBlobIdsFromValue(val[i], out);
    return out;
  }
  if (typeof val === 'object') {
    if (typeof val.assetBlobId === 'string' && val.assetBlobId.trim()) {
      out.add(val.assetBlobId.trim());
    }
    for (const key of Object.keys(val)) {
      collectIdbBlobIdsFromValue(val[key], out);
    }
  }
  return out;
}

function collectAllReferencedIdbBlobIds() {
  const refs = new Set();
  // 1. Global Media Library & Global Shelf
  collectIdbBlobIdsFromValue(mediaLibraryItems, refs);
  collectIdbBlobIdsFromValue(globalShelfItems, refs);
  // 2. Active map live canvas nodes, Project Shelf & Project Library
  collectIdbBlobIdsFromValue(nodes, refs);
  collectIdbBlobIdsFromValue(stashItems, refs);
  collectIdbBlobIdsFromValue(projectLibraryItems, refs);
  // 3. Every saved map in library.maps (canvas nodes + per-map Shelf & Project Library items)
  if (library && Array.isArray(library.maps)) {
    for (const m of library.maps) {
      if (!m) continue;
      // Avoid stale active map snapshot overriding live deletions on the active map
      if (m.id === library.activeId) continue;
      collectIdbBlobIdsFromValue(m.nodes, refs);
      collectIdbBlobIdsFromValue(m.stashItems, refs);
      collectIdbBlobIdsFromValue(m.projectLibraryItems, refs);
    }
  }
  // 4. Sources & cropped source region excerpts
  if (typeof sourcesStore !== 'undefined' && sourcesStore) {
    collectIdbBlobIdsFromValue(sourcesStore.sources, refs);
    collectIdbBlobIdsFromValue(sourcesStore.marks, refs);
  }
  return refs;
}

function isIdbBlobReferenced(blobId) {
  const cleanId = typeof blobId === 'string' ? blobId.trim() : '';
  if (!cleanId) return false;
  return collectAllReferencedIdbBlobIds().has(cleanId);
}

function deleteMediaBlobFromIdb(blobId) {
  const cleanId = typeof blobId === 'string' ? blobId.trim() : '';
  if (!cleanId) return Promise.resolve(false);
  const cached = _mediaBlobUrlCache.get(cleanId);
  if (cached && cached.startsWith('blob:') && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    try { URL.revokeObjectURL(cached); } catch (_) {}
  }
  _mediaBlobUrlCache.delete(cleanId);
  _mediaBlobMemFallback.delete(cleanId);
  return openMediaBlobDB().then(db => {
    if (!db) return true;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(MEDIA_BLOB_STORE_NAME, 'readwrite');
        tx.objectStore(MEDIA_BLOB_STORE_NAME).delete(cleanId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  });
}

// Safeguard #1: Never delete an IndexedDB blob while ANY Library item, map node/block, or Shelf item references idb://<blobId>
function garbageCollectIdbBlobIfUnreferenced(blobId) {
  const cleanId = typeof blobId === 'string' ? blobId.trim() : '';
  if (!cleanId) return { deleted: false, stillReferenced: false };
  if (isIdbBlobReferenced(cleanId)) {
    return { deleted: false, stillReferenced: true };
  }
  deleteMediaBlobFromIdb(cleanId);
  return { deleted: true, stillReferenced: false };
}

function hydrateAllReferencedMediaBlobs() {
  const refs = collectAllReferencedIdbBlobIds();
  refs.forEach(bid => {
    if (!_mediaBlobUrlCache.has(bid)) hydrateMediaBlob(bid);
  });
}

function propagateReLinkedMediaRefToAllStores({ oldRef = '', newRef = '', newBlobId = '', sourceId = '', title = '', kind = 'pdf', coverSrc = '', pageCount = 0 } = {}) {
  if (!newRef) return 0;
  let updated = 0;
  const normTitle = t => String(t || '').toLowerCase().replace(/\.pdf$/i, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const targetTitle = normTitle(title);
  const cleanOld = String(oldRef || '').trim();
  const blobId = newBlobId || extractIdbBlobId(newRef) || '';
  const isMatch = (ref, srcId, nodeTitle, nodeKind) => {
    if (sourceId && srcId && srcId === sourceId) return true;
    if (cleanOld && ref && ref === cleanOld) return true;
    if (targetTitle && nodeTitle && (!kind || nodeKind === kind || (kind === 'pdf' && nodeKind === 'textbook'))) {
      if (normTitle(nodeTitle) === targetTitle) return true;
    }
    return false;
  };
  const patchNodes = list => {
    if (!Array.isArray(list)) return false;
    let dirty = false;
    for (const n of list) {
      if (!n) continue;
      if (n.nodeKind === 'media' && n.media) {
        const mt = n.media.mediaType;
        const mRef = n.media.src || n.media.embedUrl || '';
        const mTitle = n.media.title || n.title || '';
        if (isMatch(mRef, n.media.sourceId || '', mTitle, mt)) {
          if (mt === 'pdf') {
            n.media.src = newRef;
            n.media.embedUrl = newRef;
          } else if (mt === 'video') {
            n.media.embedUrl = newRef;
          } else {
            n.media.src = newRef;
          }
          if (blobId) n.media.assetBlobId = blobId;
          if (sourceId && !n.media.sourceId) n.media.sourceId = sourceId;
          if (coverSrc && !n.media.thumbSrc) n.media.thumbSrc = coverSrc;
          if (pageCount > 0) n.media.pageCount = pageCount;
          dirty = true;
          updated++;
        }
      }
      if (n.table && Array.isArray(n.table.rows)) {
        for (const row of n.table.rows) {
          if (!Array.isArray(row)) continue;
          for (const cell of row) {
            if (!cell || !Array.isArray(cell.items)) continue;
            for (const ci of cell.items) {
              if (!ci) continue;
              const cRef = ci.src || ci.embedUrl || '';
              const cTitle = ci.title || ci.caption || '';
              if (isMatch(cRef, ci.sourceId || '', cTitle, ci.kind)) {
                if (ci.kind === 'video') ci.embedUrl = newRef;
                else ci.src = newRef;
                if (blobId) ci.assetBlobId = blobId;
                if (coverSrc && !ci.thumbSrc) ci.thumbSrc = coverSrc;
                if (pageCount > 0) ci.pageCount = pageCount;
                dirty = true;
                updated++;
              }
            }
          }
        }
      }
    }
    return dirty;
  };
  const patchDrawer = items => {
    if (!Array.isArray(items)) return false;
    let dirty = false;
    for (const it of items) {
      if (!it || it.kind !== 'media') continue;
      const root = Array.isArray(it.nodes) ? (it.nodes.find(n => n && n.id === it.rootNodeId) || it.nodes[0]) : null;
      const mRef = root?.media?.src || root?.media?.embedUrl || it.meta?.src || it.meta?.embedUrl || '';
      const mt = root?.media?.mediaType || it.meta?.mediaType || '';
      if (!isMatch(mRef, root?.media?.sourceId || '', it.title || root?.media?.title || '', mt)) continue;
      if (patchNodes(it.nodes)) dirty = true;
      if (it.meta) {
        if (mt === 'video') it.meta.embedUrl = newRef;
        else {
          it.meta.src = newRef;
          if (mt === 'pdf') it.meta.embedUrl = newRef;
        }
        if (coverSrc && !it.meta.thumbSrc) it.meta.thumbSrc = coverSrc;
      }
      if (blobId) it.assetBlobId = blobId;
      if (coverSrc && !it.thumbSrc) it.thumbSrc = coverSrc;
      dirty = true;
    }
    return dirty;
  };

  let needPersist = false;
  if (patchNodes(nodes)) needPersist = true;
  if (patchDrawer(stashItems)) {
    saveDrawerScope('shelf');
    needPersist = true;
  }
  if (patchDrawer(projectLibraryItems)) {
    saveDrawerScope('project_library');
    needPersist = true;
  }
  if (patchDrawer(mediaLibraryItems)) {
    saveDrawerScope('library');
  }
  if (patchDrawer(globalShelfItems)) {
    saveDrawerScope('global_shelf');
  }
  if (library && Array.isArray(library.maps)) {
    const activeId = library.activeId;
    for (const mp of library.maps) {
      if (!mp || mp.id === activeId) continue;
      if (patchNodes(mp.nodes)) needPersist = true;
      if (patchDrawer(mp.stashItems)) needPersist = true;
      if (patchDrawer(mp.projectLibraryItems)) needPersist = true;
    }
  }
  if (needPersist && typeof persist === 'function') persist();
  return updated;
}
if (typeof window !== 'undefined') {
  window.propagateReLinkedMediaRefToAllStores = propagateReLinkedMediaRefToAllStores;
}

/* ---------------- Media Library Deduplication & Upload Helpers ---------------- */
function extractLibraryItemSignature(itemOrSpec) {
  if (!itemOrSpec || typeof itemOrSpec !== 'object') return null;
  const root = Array.isArray(itemOrSpec.nodes)
    ? (itemOrSpec.nodes.find(n => n && n.id === itemOrSpec.rootNodeId) || itemOrSpec.nodes[0])
    : null;
  const m = root?.media || itemOrSpec.media || itemOrSpec.meta || itemOrSpec;
  const mediaType = normalizeStashMediaType(m.mediaType || itemOrSpec.mediaType || itemOrSpec.meta?.mediaType) || 'image';
  const src = typeof (m.src || itemOrSpec.src) === 'string' ? String(m.src || itemOrSpec.src).trim() : '';
  const embedUrl = typeof (m.embedUrl || itemOrSpec.embedUrl) === 'string' ? String(m.embedUrl || itemOrSpec.embedUrl).trim() : '';
  const url = typeof (m.url || itemOrSpec.url) === 'string' ? String(m.url || itemOrSpec.url).trim() : '';
  const assetBlobId = String(
    itemOrSpec.assetBlobId
    || extractIdbBlobId(src)
    || extractIdbBlobId(embedUrl)
    || ''
  ).trim();
  const contentHash = typeof itemOrSpec.contentHash === 'string' ? itemOrSpec.contentHash.trim().toLowerCase() : '';
  const mimeType = String(itemOrSpec.mimeType || itemOrSpec.meta?.mimeType || '').trim().toLowerCase();
  const byteSize = Number(itemOrSpec.byteSize || itemOrSpec.meta?.byteSize || 0) || 0;
  const title = String(itemOrSpec.title || m.title || '').trim().toLowerCase();
  const gallerySrcs = mediaType === 'gallery' && Array.isArray(m.items || itemOrSpec.items)
    ? (m.items || itemOrSpec.items).map(it => (it && typeof it.src === 'string' ? it.src.trim() : '')).filter(Boolean)
    : [];
  return { mediaType, src, embedUrl, url, assetBlobId, contentHash, mimeType, byteSize, title, gallerySrcs };
}

function areLibrarySignaturesDuplicate(a, b) {
  if (!a || !b) return false;
  if (a.contentHash && b.contentHash && a.contentHash === b.contentHash) return true;
  if (a.assetBlobId && b.assetBlobId && a.assetBlobId === b.assetBlobId) return true;
  if (a.mediaType !== b.mediaType) return false;
  if (a.mediaType === 'gallery') {
    if (a.gallerySrcs.length && a.gallerySrcs.length === b.gallerySrcs.length) {
      return a.gallerySrcs.every((s, idx) => s === b.gallerySrcs[idx]);
    }
    return false;
  }
  if (a.src && b.src && a.src === b.src) return true;
  if (a.embedUrl && b.embedUrl && a.embedUrl === b.embedUrl) return true;
  if (a.url && b.url && a.url === b.url) return true;
  // Legacy fallback for previously saved files before contentHash was recorded
  if (a.byteSize > 0 && b.byteSize > 0 && a.byteSize === b.byteSize && a.mimeType && b.mimeType && a.mimeType === b.mimeType && a.title && b.title && a.title === b.title) {
    return true;
  }
  return false;
}

function findMediaLibraryDuplicate(candidate, list = mediaLibraryItems) {
  const sig = extractLibraryItemSignature(candidate);
  if (!sig || !Array.isArray(list) || !list.length) return null;
  for (const existing of list) {
    if (!existing) continue;
    const exSig = extractLibraryItemSignature(existing);
    if (areLibrarySignaturesDuplicate(sig, exSig)) return existing;
  }
  return null;
}

function dedupeMediaLibraryItems(list) {
  if (!Array.isArray(list) || list.length <= 1) return Array.isArray(list) ? list : [];
  const kept = [];
  for (const item of list) {
    if (!item) continue;
    if (!findMediaLibraryDuplicate(item, kept)) {
      kept.push(item);
    }
  }
  return kept;
}

function getShelfItemStackKey(item) {
  if (!item || typeof item !== 'object') return '';
  if (item.kind === 'media') {
    const sig = extractLibraryItemSignature(item);
    if (sig) {
      if (sig.contentHash) return `m:h:${sig.contentHash}`;
      if (sig.assetBlobId) return `m:b:${sig.assetBlobId}`;
      if (sig.mediaType === 'gallery' && sig.gallerySrcs.length) {
        return `m:g:${sig.gallerySrcs.join('|')}`;
      }
      if (sig.src) return `m:s:${sig.mediaType}:${sig.src}`;
      if (sig.embedUrl) return `m:e:${sig.mediaType}:${sig.embedUrl}`;
      if (sig.url) return `m:u:${sig.mediaType}:${sig.url}`;
      if (sig.byteSize > 0 && sig.mimeType && sig.title) {
        return `m:f:${sig.mediaType}:${sig.mimeType}:${sig.byteSize}:${sig.title}`;
      }
    }
  }
  const root = Array.isArray(item.nodes)
    ? (item.nodes.find(n => n && n.id === item.rootNodeId) || item.nodes[0])
    : null;
  const subType = item.meta?.subType || '';
  const title = String(item.title || root?.title || '').trim().toLowerCase();
  const subtitle = String(root?.subtitle || '').trim().toLowerCase();
  const snippet = String(item.meta?.snippet || '').trim().toLowerCase();
  const color = String(item.color || '').trim().toLowerCase();
  const childCount = Array.isArray(item.nodes) ? Math.max(0, item.nodes.length - 1) : 0;
  let bodySig = '';
  if (item.kind === 'table' && root?.table && Array.isArray(root.table.rows)) {
    bodySig = JSON.stringify(root.table.rows).slice(0, 400);
  } else if (root?.content) {
    if (root.content.kind === 'text') bodySig = String(root.content.text || '').trim().toLowerCase();
    else if (Array.isArray(root.content.items)) bodySig = root.content.items.map(x => typeof x === 'string' ? x : String(x?.text || '')).join('|').toLowerCase();
  } else if (Array.isArray(root?.blocks) && root.blocks.length) {
    bodySig = root.blocks.map(b => `${b?.type || ''}:${String(b?.text || b?.title || '').trim()}`).join('|').toLowerCase().slice(0, 300);
  }
  const childSig = (childCount > 0 && Array.isArray(item.nodes))
    ? item.nodes.filter(n => n && n.id !== root?.id).map(n => String(n.title || '').trim().toLowerCase()).join('|').slice(0, 200)
    : '';
  return `n:${item.kind}:${subType}:${color}:${title}:${subtitle}:${bodySig || snippet}:${childCount}:${childSig}`;
}

function groupShelfItemsIntoStacks(items, scope = 'shelf') {
  if (!Array.isArray(items) || !items.length) return [];
  if (isLibraryScope(scope)) {
    return items.map(it => ({ key: it.id, item: it, items: [it], count: 1 }));
  }
  const stacks = [];
  const byKey = new Map();
  for (const it of items) {
    if (!it) continue;
    const key = getShelfItemStackKey(it);
    if (key && byKey.has(key)) {
      const grp = byKey.get(key);
      grp.items.push(it);
      grp.count = grp.items.length;
    } else {
      const grp = { key: key || it.id, item: it, items: [it], count: 1 };
      if (key) byKey.set(key, grp);
      stacks.push(grp);
    }
  }
  return stacks;
}

function addUploadedMediaItemToDrawer(payload, opts = {}) {
  if (!payload || typeof payload !== 'object') return null;
  const scope = normalizeDrawerScope(opts.scope);
  const mediaType = normalizeStashMediaType(payload.mediaType || payload.type) || 'image';
  const targetFolderId = opts.folderId && isFolderCompatibleWithKind(opts.folderId, 'media', mediaType, scope)
    ? opts.folderId
    : resolveUploadTargetFolderId(opts.activeFolderId || null, mediaType, scope);

  const labelFallback = {
    image: 'Photo',
    audio: 'Audio track',
    video: 'Video',
    pdf: 'PDF Document',
    embed: 'Web embed',
    gallery: 'Gallery'
  }[mediaType] || 'Media';
  const cleanTitle = (typeof payload.title === 'string' && payload.title.trim())
    ? payload.title.trim().slice(0, 100)
    : labelFallback;

  const mediaCfg = {
    mediaType,
    title: cleanTitle,
    caption: typeof payload.caption === 'string' ? payload.caption : '',
    src: '',
    embedUrl: '',
    url: payload.url || '',
    isDirectVideo: false
  };
  if (mediaType === 'image') {
    mediaCfg.src = payload.src || '';
    if (payload.fit) mediaCfg.fit = payload.fit;
  } else if (mediaType === 'audio') {
    mediaCfg.src = payload.src || '';
    if (payload.coverSrc) mediaCfg.coverSrc = payload.coverSrc;
    if (payload.artist) mediaCfg.artist = payload.artist;
    if (Number.isFinite(Number(payload.duration))) mediaCfg.duration = Number(payload.duration);
  } else if (mediaType === 'video') {
    mediaCfg.embedUrl = payload.embedUrl || payload.src || '';
    mediaCfg.isDirectVideo = payload.isDirectVideo !== false;
    if (payload.thumbSrc) mediaCfg.thumbSrc = payload.thumbSrc;
  } else if (mediaType === 'pdf') {
    mediaCfg.src = payload.src || '';
    mediaCfg.embedUrl = payload.embedUrl || payload.src || '';
    if (payload.thumbSrc) mediaCfg.thumbSrc = payload.thumbSrc;
    if (Number.isFinite(Number(payload.pdfPage)) && Number(payload.pdfPage) >= 1) mediaCfg.pdfPage = Math.floor(Number(payload.pdfPage));
    if (Number.isFinite(Number(payload.pageCount)) && Number(payload.pageCount) >= 1) mediaCfg.pageCount = Math.floor(Number(payload.pageCount));
  } else if (mediaType === 'embed') {
    mediaCfg.embedUrl = payload.embedUrl || payload.url || '';
    mediaCfg.url = payload.url || payload.embedUrl || '';
  } else if (mediaType === 'gallery') {
    mediaCfg.items = Array.isArray(payload.items) ? payload.items : [];
  }
  if (payload.sourceId) mediaCfg.sourceId = String(payload.sourceId).trim();
  const resolvedBlobId = payload.assetBlobId || extractIdbBlobId(payload.src) || extractIdbBlobId(payload.embedUrl) || '';
  if (resolvedBlobId) mediaCfg.assetBlobId = resolvedBlobId;

  const tempId = uid();
  const mediaNode = normalizeNode({
    id: tempId,
    parent: null,
    x: 0,
    y: 0,
    title: cleanTitle,
    subtitle: '',
    nodeKind: 'media',
    media: normalizeCanvasMediaConfig(mediaCfg),
    collapsed: false,
    content: null,
    style: {}
  });

  const item = normalizeStashItem({
    rootNodeId: tempId,
    kind: 'media',
    storage: scope,
    folderId: targetFolderId,
    title: cleanTitle,
    assetBlobId: payload.assetBlobId || extractIdbBlobId(payload.src) || extractIdbBlobId(payload.embedUrl) || '',
    contentHash: payload.contentHash || '',
    thumbSrc: payload.thumbSrc || '',
    mimeType: payload.mimeType || '',
    byteSize: payload.byteSize || 0,
    nodes: [mediaNode],
    createdAt: Date.now()
  }, scope);

  if (!item) return null;
  if (isLibraryScope(scope)) {
    setDrawerFolders(scope, ensureMediaLibraryFolders(getDrawerFolders(scope)));
    const targetItems = getDrawerItems(scope);
    const existingDup = findMediaLibraryDuplicate(item, targetItems);
    if (existingDup) {
      if (typeof opts.onDuplicate === 'function') opts.onDuplicate(existingDup);
      return null;
    }
    if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
    targetItems.unshift(item);
    saveDrawerScope(scope, opts);
  } else {
    setDrawerFolders(scope, ensureStashFolders(getDrawerFolders(scope)));
    if (!isGlobalScope(scope) && !opts.skipHistory) pushHistory();
    getDrawerItems(scope).unshift(item);
    saveDrawerScope(scope, opts);
  }
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return item;
}

function copyNodesToMediaLibrary(nodeIds, opts = {}) {
  const scope = isLibraryScope(opts.scope) ? normalizeDrawerScope(opts.scope) : 'library';
  const ids = Array.isArray(nodeIds) ? Array.from(new Set(nodeIds.filter(Boolean))) : [nodeIds].filter(Boolean);
  if (!ids.length) return { items: [], copied: [], duplicates: [], skippedDuplicates: 0, rejectedNonMedia: false };
  const targets = ids.map(id => node(id)).filter(Boolean);
  const mediaTargets = targets.filter(n => classifyStashItemKind(n) === 'media');
  const rejectedNonMedia = targets.length > mediaTargets.length;
  if (!mediaTargets.length) return { items: [], copied: [], duplicates: [], skippedDuplicates: 0, rejectedNonMedia: true };

  setDrawerFolders(scope, ensureMediaLibraryFolders(getDrawerFolders(scope)));
  const targetItems = getDrawerItems(scope);
  const created = [];
  const duplicates = [];
  let pushedHist = false;
  for (const rt of mediaTargets) {
    const snap = normalizeNode(structuredClone(rt));
    snap.parent = null;
    const mType = classifyStashItemSubType(snap) || 'image';
    const requestedFolderId = (typeof opts.folderId === 'string' && opts.folderId.trim()) ? opts.folderId.trim() : '';
    const targetFolderId = (requestedFolderId && isFolderCompatibleWithKind(requestedFolderId, 'media', mType, scope))
      ? requestedFolderId
      : inferDefaultFolderIdForKind('media', mType, scope);

    const rawSrc = snap.media?.src || snap.media?.embedUrl || '';
    const item = normalizeStashItem({
      rootNodeId: snap.id,
      kind: 'media',
      storage: scope,
      folderId: targetFolderId,
      title: snap.media?.title || snap.media?.caption || snap.title || 'Media',
      assetBlobId: extractIdbBlobId(rawSrc),
      nodes: [snap],
      createdAt: Date.now()
    }, scope);
    if (item) {
      const existingDup = findMediaLibraryDuplicate(item, targetItems);
      if (existingDup) {
        duplicates.push(existingDup);
        continue;
      }
      if (!isGlobalScope(scope) && !opts.skipHistory && !pushedHist) {
        pushHistory();
        pushedHist = true;
      }
      targetItems.unshift(item);
      created.push(item);
      // Upgrade inline data URLs into IndexedDB asynchronously so permanent Library never bloats localStorage
      if (typeof rawSrc === 'string' && rawSrc.startsWith('data:') && typeof indexedDB !== 'undefined') {
        const mimeMatch = /^data:([^;,]+)/i.exec(rawSrc);
        const mimeType = mimeMatch ? mimeMatch[1] : '';
        putMediaBlob(rawSrc, { mimeType, fileName: item.title }).then(saved => {
          if (!saved || !saved.ref) return;
          const liveItem = getDrawerItems(scope).find(it => it && it.id === item.id);
          if (!liveItem) return;
          const rn = liveItem.nodes?.find(n => n.id === liveItem.rootNodeId) || liveItem.nodes?.[0];
          if (rn && rn.media) {
            if (rn.media.src === rawSrc) rn.media.src = saved.ref;
            if (rn.media.embedUrl === rawSrc) rn.media.embedUrl = saved.ref;
          }
          if (liveItem.meta) {
            if (liveItem.meta.src === rawSrc) liveItem.meta.src = saved.ref;
            if (liveItem.meta.mediaType === 'image' && !liveItem.thumbSrc) liveItem.thumbSrc = rawSrc.length < 48000 ? rawSrc : '';
          }
          liveItem.assetBlobId = saved.blobId;
          liveItem.mimeType = saved.mimeType || liveItem.mimeType;
          liveItem.byteSize = saved.byteSize || liveItem.byteSize;
          saveDrawerScope(scope, {});
        }).catch(() => {});
      }
    }
  }
  if (created.length) saveDrawerScope(scope, opts);
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return { items: created, copied: created, duplicates, skippedDuplicates: duplicates.length, rejectedNonMedia };
}

function copyTableCellItemToLibrary(itemId, opts = {}) {
  const scope = isLibraryScope(opts.scope) ? normalizeDrawerScope(opts.scope) : 'library';
  const entry = typeof findTableCellItemEntry === 'function' ? findTableCellItemEntry(itemId) : null;
  if (!entry) return null;
  const mediaCfg = tableCellItemToCanvasMedia(entry.item);
  if (!mediaCfg) return null;
  return addUploadedMediaItemToDrawer({
    mediaType: mediaCfg.mediaType || 'image',
    src: mediaCfg.src || '',
    embedUrl: mediaCfg.embedUrl || '',
    url: mediaCfg.url || '',
    title: mediaCfg.title || mediaCfg.caption || 'Media',
    caption: mediaCfg.caption || '',
    isDirectVideo: Boolean(mediaCfg.isDirectVideo),
    coverSrc: mediaCfg.coverSrc || '',
    artist: mediaCfg.artist || '',
    duration: mediaCfg.duration || 0
  }, { scope, folderId: opts.folderId, activeFolderId: opts.activeFolderId, silent: opts.silent, skipHistory: opts.skipHistory, onDuplicate: opts.onDuplicate });
}

function copyGalleryItemToLibrary(nodeId, itemId, opts = {}) {
  const scope = isLibraryScope(opts.scope) ? normalizeDrawerScope(opts.scope) : 'library';
  const srcNode = node(nodeId);
  if (!srcNode || !isCanvasGallery(srcNode)) return null;
  const srcItems = Array.isArray(srcNode.media?.items) ? srcNode.media.items : [];
  const found = srcItems.find(it => it && it.id === itemId);
  if (!found) return null;
  const mediaCfg = galleryItemToMediaConfig(found);
  if (!mediaCfg) return null;
  return addUploadedMediaItemToDrawer({
    mediaType: 'image',
    src: mediaCfg.src || '',
    title: mediaCfg.caption || 'Photo',
    caption: mediaCfg.caption || ''
  }, { scope, folderId: opts.folderId, activeFolderId: opts.activeFolderId, silent: opts.silent, skipHistory: opts.skipHistory, onDuplicate: opts.onDuplicate });
}

function copyDrawerItemBetweenScopes(itemId, fromScope, toScope, opts = {}) {
  const srcScope = normalizeDrawerScope(fromScope);
  const dstScope = normalizeDrawerScope(toScope);
  if (srcScope === dstScope) return null;
  const srcList = getDrawerItems(srcScope);
  const srcItem = srcList.find(it => it && it.id === itemId);
  if (!srcItem) return null;
  if (isLibraryScope(dstScope) && srcItem.kind !== 'media') return null;
  const clonedNodes = structuredClone(srcItem.nodes || []);
  const subType = srcItem.meta?.mediaType || srcItem.meta?.subType || null;
  const reqFolder = (typeof opts.folderId === 'string' && opts.folderId.trim()) ? opts.folderId.trim() : '';
  const targetFolder = (reqFolder && isFolderCompatibleWithKind(reqFolder, srcItem.kind, subType, dstScope))
    ? reqFolder
    : inferDefaultFolderIdForKind(srcItem.kind, subType, dstScope);
  const copy = normalizeStashItem({
    ...structuredClone(srcItem),
    id: undefined,
    storage: dstScope,
    folderId: targetFolder,
    nodes: clonedNodes,
    createdAt: Date.now()
  }, dstScope);
  if (!copy) return null;
  const dstList = getDrawerItems(dstScope);
  if (isLibraryScope(dstScope)) {
    setDrawerFolders(dstScope, ensureMediaLibraryFolders(getDrawerFolders(dstScope)));
    const existingDup = findMediaLibraryDuplicate(copy, dstList);
    if (existingDup) {
      if (typeof opts.onDuplicate === 'function') opts.onDuplicate(existingDup);
      return null;
    }
    if (!isGlobalScope(dstScope) && !opts.skipHistory) pushHistory();
    dstList.unshift(copy);
    saveDrawerScope(dstScope, opts);
  } else {
    setDrawerFolders(dstScope, ensureStashFolders(getDrawerFolders(dstScope)));
    if (!isGlobalScope(dstScope) && !opts.skipHistory) pushHistory();
    dstList.unshift(copy);
    saveDrawerScope(dstScope, opts);
  }
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  return copy;
}

// =========================================================================
// Slash Command System (/table, /audio, /image, /video, /todo, /2col, ...)
// =========================================================================

const SLASH_COMMANDS = [
  // --- Media ---
  {
    id: 'audio',
    slash: 'audio',
    label: 'Audio',
    desc: 'Insert audio player placeholder',
    group: 'Media',
    icon: 'audio',
    aliases: ['music', 'sound', 'track', 'song', 'mp3', 'wav', 'voice', 'podcast', 'player'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'media', mediaType: 'audio' }
  },
  {
    id: 'image',
    slash: 'image',
    label: 'Image',
    desc: 'Insert photo or image placeholder',
    group: 'Media',
    icon: 'image',
    aliases: ['img', 'photo', 'pic', 'picture', 'png', 'jpg'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'media', mediaType: 'image' }
  },
  {
    id: 'video',
    slash: 'video',
    label: 'Video',
    desc: 'Insert video or YouTube embed',
    group: 'Media',
    icon: 'video',
    aliases: ['vid', 'youtube', 'yt', 'clip', 'movie', 'mp4'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'media', mediaType: 'video' }
  },
  {
    id: 'gallery',
    slash: 'gallery',
    label: 'Gallery',
    desc: 'Insert image gallery / card stack',
    group: 'Media',
    icon: 'gallery',
    aliases: ['gal', 'photos', 'album', 'carousel', 'stack'],
    contexts: ['page', 'global'],
    action: { type: 'media', mediaType: 'gallery' }
  },
  {
    id: 'pdf',
    slash: 'pdf',
    label: 'PDF',
    desc: 'Insert PDF document viewer',
    group: 'Media',
    icon: 'pdf',
    aliases: ['doc', 'document', 'file'],
    contexts: ['page', 'global'],
    action: { type: 'media', mediaType: 'pdf' }
  },
  {
    id: 'embed',
    slash: 'embed',
    label: 'Embed',
    desc: 'Embed a live web link or iframe',
    group: 'Media',
    icon: 'embed',
    aliases: ['link', 'url', 'iframe', 'web', 'site'],
    contexts: ['page', 'global'],
    action: { type: 'media', mediaType: 'embed' }
  },

  // --- Tables ---
  {
    id: 'table',
    slash: 'table',
    label: 'Table',
    desc: 'Insert an editable data table',
    group: 'Tables',
    icon: 'table',
    aliases: ['tbl', 'sheet', 'spreadsheet', 'data', 'rows'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'table', preset: 'basic' }
  },
  {
    id: 'schedule',
    slash: 'schedule',
    label: 'Weekly Schedule',
    desc: 'Insert Mon–Sun weekly schedule table',
    group: 'Tables',
    icon: 'schedule',
    aliases: ['timetable', 'calendar', 'weektable', 'mon'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'table', preset: 'schedule' }
  },
  {
    id: 'ledger',
    slash: 'ledger',
    label: 'Budget Table',
    desc: 'Insert item / date / price ledger',
    group: 'Tables',
    icon: 'ledger',
    aliases: ['budget', 'finance', 'expenses', 'money', 'price'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'table', preset: 'ledger' }
  },

  // --- Text & Lists ---
  {
    id: 'h1',
    slash: 'h1',
    label: 'Heading 1',
    desc: 'Large section heading',
    group: 'Text',
    icon: 'h1',
    aliases: ['heading', 'heading1', 'title', 'big'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'heading', level: 1 }
  },
  {
    id: 'h2',
    slash: 'h2',
    label: 'Heading 2',
    desc: 'Medium subheading',
    group: 'Text',
    icon: 'h2',
    aliases: ['heading2', 'subheading', 'subtitle'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'heading', level: 2 }
  },
  {
    id: 'h3',
    slash: 'h3',
    label: 'Heading 3',
    desc: 'Small heading',
    group: 'Text',
    icon: 'h3',
    aliases: ['heading3', 'smallheading'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'heading', level: 3 }
  },
  {
    id: 'todo',
    slash: 'todo',
    label: 'To-do List',
    desc: 'Track tasks with a checkbox',
    group: 'Text',
    icon: 'todo',
    aliases: ['check', 'checklist', 'checkbox', 'task', 'tasks'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'list', lineType: 'check' }
  },
  {
    id: 'bullet',
    slash: 'bullet',
    label: 'Bulleted List',
    desc: 'Simple bulleted list item',
    group: 'Text',
    icon: 'bullet',
    aliases: ['list', 'ul', 'bullets', 'dot'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'list', lineType: 'bullet' }
  },
  {
    id: 'number',
    slash: 'number',
    label: 'Numbered List',
    desc: 'Ordered numbered steps',
    group: 'Text',
    icon: 'number',
    aliases: ['numbered', 'ol', 'steps', 'numlist', '123'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'list', lineType: 'number' }
  },
  {
    id: 'text',
    slash: 'text',
    label: 'Text',
    desc: 'Plain paragraph or note box',
    group: 'Text',
    icon: 'text',
    aliases: ['p', 'paragraph', 'line', 'note', 'textbox'],
    contexts: ['page', 'card', 'global'],
    action: { type: 'text' }
  },
  {
    id: 'divider',
    slash: 'divider',
    label: 'Divider',
    desc: 'Visual separator line',
    group: 'Text',
    icon: 'divider',
    aliases: ['hr', 'separator', 'rule', 'line-break'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'divider' }
  },

  // --- Structure & Layout ---
  {
    id: 'card',
    slash: 'card',
    label: 'Card',
    desc: 'Insert a bordered content card',
    group: 'Layout',
    icon: 'card',
    aliases: ['box', 'notecard', 'sticky', 'node'],
    contexts: ['page', 'global'],
    action: { type: 'card' }
  },
  {
    id: 'cols2',
    slash: '2col',
    label: '2 Columns',
    desc: 'Two side-by-side layout columns',
    group: 'Layout',
    icon: 'cols2',
    aliases: ['cols2', '2columns', 'columns', 'two', 'split-section'],
    contexts: ['page', 'global'],
    action: { type: 'section', preset: 'cols2' }
  },
  {
    id: 'cols3',
    slash: '3col',
    label: '3 Columns',
    desc: 'Three side-by-side layout columns',
    group: 'Layout',
    icon: 'cols3',
    aliases: ['cols3', '3columns', 'three'],
    contexts: ['page', 'global'],
    action: { type: 'section', preset: 'cols3' }
  },
  {
    id: 'media-text',
    slash: 'media-text',
    label: 'Media + Text',
    desc: 'Two-column media and text section',
    group: 'Layout',
    icon: 'cols2',
    aliases: ['mediatext', 'image-text', 'side'],
    contexts: ['page', 'global'],
    action: { type: 'section', preset: 'media-text' }
  },
  {
    id: 'column',
    slash: 'column',
    label: 'Column Container',
    desc: 'Vertical container for grouping blocks',
    group: 'Layout',
    icon: 'container',
    aliases: ['col', 'container', 'group', 'stack-container'],
    contexts: ['page', 'global'],
    action: { type: 'container', preset: 'column' }
  },
  {
    id: 'row',
    slash: 'row',
    label: 'Row Container',
    desc: 'Horizontal row container',
    group: 'Layout',
    icon: 'row',
    aliases: ['horizontal', 'flex'],
    contexts: ['page', 'global'],
    action: { type: 'container', preset: 'row' }
  },
  {
    id: 'grid-container',
    slash: 'grid',
    label: 'Card Grid',
    desc: 'Multi-column Bento card grid',
    group: 'Layout',
    icon: 'grid',
    aliases: ['bento', 'cards-grid', 'masonry'],
    contexts: ['page', 'global'],
    action: { type: 'container', preset: 'grid' }
  },

  // --- Card Widgets & Stationery ---
  {
    id: 'rating',
    slash: 'rating',
    label: 'Star Rating',
    desc: 'Interactive 5-star rating bar',
    group: 'Widgets',
    icon: 'rating',
    aliases: ['stars', 'score', 'review', 'diamond'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'star-rating' }
  },
  {
    id: 'water',
    slash: 'water',
    label: 'Water Tracker',
    desc: 'Daily hydration cups tracker',
    group: 'Widgets',
    icon: 'water',
    aliases: ['hydration', 'cups', 'drink'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'water-cups' }
  },
  {
    id: 'clock',
    slash: 'clock',
    label: 'Clock Face',
    desc: 'Analog time block widget',
    group: 'Widgets',
    icon: 'clock',
    aliases: ['time', 'timer', 'watch'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'clock-face' }
  },
  {
    id: 'weekly',
    slash: 'weekly',
    label: 'Weekly Pills',
    desc: 'Mon–Sun interactive habit pills',
    group: 'Widgets',
    icon: 'weekly',
    aliases: ['pills', 'habit', 'days'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'weekly-pills' }
  },
  {
    id: 'monthly',
    slash: 'monthly',
    label: 'Monthly Tracker',
    desc: '30-day checkoff grid',
    group: 'Widgets',
    icon: 'monthly',
    aliases: ['30days', 'month'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'monthly-30' }
  },
  {
    id: 'meals',
    slash: 'meals',
    label: 'Meal Plan',
    desc: 'Breakfast, lunch, dinner & snack log',
    group: 'Widgets',
    icon: 'meals',
    aliases: ['meal', 'food', 'menu'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'meal-plan' }
  },
  {
    id: 'goals',
    slash: 'goals',
    label: 'Top Goals',
    desc: 'Three priority goal slots',
    group: 'Widgets',
    icon: 'goals',
    aliases: ['top3', 'priorities', 'goal'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'top-goals' }
  },
  {
    id: 'dotgrid',
    slash: 'dotgrid',
    label: 'Dot-Grid Box',
    desc: 'Dotted stationery note box',
    group: 'Widgets',
    icon: 'dotgrid',
    aliases: ['dots', 'dotted', 'stationery'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'dotgrid-box' }
  },
  {
    id: 'graph',
    slash: 'graph',
    label: 'Graph Box',
    desc: 'Squared graph-paper note box',
    group: 'Widgets',
    icon: 'grid',
    aliases: ['squared', 'math'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'graph-box' }
  },
  {
    id: 'ruled',
    slash: 'ruled',
    label: 'Ruled Notebook',
    desc: 'Lined notebook writing box',
    group: 'Widgets',
    icon: 'text',
    aliases: ['lined', 'notebook'],
    contexts: ['card'],
    action: { type: 'custom-block', blockKind: 'ruled-box' }
  }
];

function extractSlashQueryAtCaret(text, caretOffset) {
  const str = String(text || '').replace(/[\u200B\uFEFF]/g, '');
  const caret = Math.max(0, Math.min(str.length, Number.isFinite(caretOffset) ? caretOffset : str.length));
  const before = str.slice(0, caret);
  // Match a '/' at start of line or right after whitespace, followed by 0..28 query chars (no whitespace or slashes)
  const m = before.match(/(?:^|[\s\u00A0])(\/([^\s/]{0,28}))$/);
  if (!m) return null;
  const fullToken = m[1];
  const query = m[2] || '';
  const start = before.length - fullToken.length;
  return { start, end: caret, token: fullToken, query };
}

function filterSlashCommands(query, context = 'page') {
  const ctx = (context === 'card' || context === 'global') ? context : 'page';
  const rawQ = String(query || '').trim().toLowerCase().replace(/^\/+/, '');
  const eligible = SLASH_COMMANDS.filter(cmd => !cmd.contexts || cmd.contexts.includes(ctx));
  if (!rawQ) return eligible;
  const scored = [];
  for (let i = 0; i < eligible.length; i++) {
    const cmd = eligible[i];
    const sl = cmd.slash.toLowerCase();
    const id = cmd.id.toLowerCase();
    const lb = cmd.label.toLowerCase();
    const ds = (cmd.desc || '').toLowerCase();
    const aliases = Array.isArray(cmd.aliases) ? cmd.aliases.map(a => a.toLowerCase()) : [];
    let score = 0;
    if (sl === rawQ || id === rawQ) score = 100;
    else if (sl.startsWith(rawQ) || id.startsWith(rawQ)) score = 90;
    else if (aliases.includes(rawQ)) score = 85;
    else if (aliases.some(a => a.startsWith(rawQ))) score = 75;
    else if (lb.startsWith(rawQ)) score = 68;
    else if (lb.split(/\s+/).some(w => w.startsWith(rawQ))) score = 58;
    else if (sl.includes(rawQ) || lb.includes(rawQ) || aliases.some(a => a.includes(rawQ))) score = 45;
    else if (ds.includes(rawQ)) score = 30;
    if (score > 0) scored.push({ cmd, score, idx: i });
  }
  scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
  return scored.map(x => x.cmd);
}

function executeSlashCommandOnPageNode(refNodeId, cmdId, opts = {}) {
  const ref = node(refNodeId);
  const cmd = SLASH_COMMANDS.find(c => c.id === cmdId);
  if (!ref || !cmd || !cmd.action) return null;
  const act = cmd.action;
  const remainingText = typeof opts.remainingText === 'string' ? opts.remainingText.trim() : '';
  const remainingHtml = typeof opts.remainingHtml === 'string' ? opts.remainingHtml.trim() : '';
  const hasRich = remainingText && /<(a|b|strong|i|em|u|s|strike|mark|span)\b/i.test(remainingHtml);
  const isTitleRole = ref.pageBlockRole === 'title';

  // In-place line transformations (headings, lists, plain text) on a Page text block
  if (act.type === 'heading' || act.type === 'list' || act.type === 'text') {
    if (typeof isPageTextBlock === 'function' && isPageTextBlock(ref) && !isTitleRole) {
      pushHistory();
      ref.title = remainingText;
      if (hasRich) ref.titleHtml = remainingHtml;
      else delete ref.titleHtml;
      if (act.type === 'heading') {
        delete ref.lineType;
        delete ref.done;
        const sizeMap = { 1: 26, 2: 20, 3: 16.5 };
        ref.style = { ...(ref.style || {}), fontSize: sizeMap[act.level] || 20, bold: true };
      } else if (act.type === 'list') {
        ref.lineType = act.lineType;
        if (act.lineType === 'check') ref.done = false;
        else delete ref.done;
      } else {
        delete ref.lineType;
        delete ref.done;
        if (ref.style) {
          delete ref.style.fontSize;
          delete ref.style.bold;
        }
      }
      delete measuredHeights[ref.id];
      setSelection([ref.id], ref.id);
      editingNodeId = ref.id;
      editingSubtitle = false;
      pendingEditPoint = null;
      layout();
      persist();
      render();
      return ref;
    }
    const lineOpts = { title: remainingText, edit: true, ensureVisible: true };
    if (act.type === 'heading') {
      const sizeMap = { 1: 26, 2: 20, 3: 16.5 };
      lineOpts.style = { fontSize: sizeMap[act.level] || 20, bold: true };
    } else if (act.type === 'list') {
      lineOpts.lineType = act.lineType;
      if (act.lineType === 'check') lineOpts.done = false;
    }
    return insertPageTextBlockAfter(ref.id, lineOpts);
  }

  // Block insertion (Media, Table, Card, Section, Container)
  const canReplaceLine = Boolean(
    typeof isPageTextBlock === 'function' &&
    isPageTextBlock(ref) &&
    !isTitleRole &&
    !remainingText
  );
  pushHistory();
  const parentId = ref.parent;
  const gridCol = Number.isInteger(ref.gridCol) ? ref.gridCol : undefined;
  const gridSpan = (parentId === PAGE_ROOT_ID && !Number.isInteger(gridCol)) ? 'full' : ref.gridSpan;
  let insertIndex = nodes.findIndex(n => n.id === ref.id);
  if (canReplaceLine && insertIndex >= 0) {
    nodes.splice(insertIndex, 1);
    delete measuredHeights[ref.id];
  } else {
    ref.title = remainingText;
    if (hasRich) ref.titleHtml = remainingHtml;
    else delete ref.titleHtml;
    delete measuredHeights[ref.id];
    insertIndex = insertIndex >= 0 ? insertIndex + 1 : nodes.length;
  }

  editingNodeId = null;
  editingSubtitle = false;
  editingNoteId = null;
  editingLockedWidth = null;
  const sharedOpts = {
    parentId,
    gridSpan,
    gridCol,
    insertIndex,
    pushHistory: false,
    ensureVisible: true
  };
  let created = null;
  if (act.type === 'media') {
    created = addFreeformMedia({ mediaType: act.mediaType }, 0, 0, sharedOpts);
  } else if (act.type === 'table') {
    created = addFreeformTable(act.preset || 'basic', 0, 0, sharedOpts);
  } else if (act.type === 'card') {
    created = addFreeformCard(0, 0, { ...sharedOpts, title: 'New card', edit: true });
  } else if (act.type === 'section') {
    created = addPageSection(act.preset || 'cols2', 0, 0, sharedOpts);
  } else if (act.type === 'container') {
    created = addFreeformContainer(act.preset || 'column', 0, 0, sharedOpts);
  }
  return created;
}

function executeSlashCommandInCard(cardNodeId, cmdId, opts = {}) {
  const target = node(cardNodeId);
  const cmd = SLASH_COMMANDS.find(c => c.id === cmdId);
  if (!target || !cmd || !cmd.action) return null;
  const act = cmd.action;
  let spec = null;
  if (act.type === 'media') {
    spec = { kind: 'custom-block', blockKind: act.mediaType, label: cmd.label };
  } else if (act.type === 'table') {
    spec = { kind: 'table', value: act.preset || 'basic', label: cmd.label };
  } else if (act.type === 'heading') {
    spec = { kind: 'custom-block', blockKind: 'heading', label: cmd.label };
  } else if (act.type === 'text') {
    spec = { kind: 'custom-block', blockKind: 'textbox', label: cmd.label };
  } else if (act.type === 'list') {
    if (act.lineType === 'number') {
      spec = { kind: 'custom-block', blockKind: 'numlist', label: cmd.label };
    } else {
      spec = { kind: 'custom-block', blockKind: 'textbox', label: cmd.label };
    }
  } else if (act.type === 'custom-block') {
    spec = { kind: 'custom-block', blockKind: act.blockKind, label: cmd.label };
  }
  if (!spec) return null;
  if (opts.pushHistory !== false) pushHistory();
  const dropIdx = Number.isInteger(opts.dropBlockIndex) ? opts.dropBlockIndex : -1;
  const key = insertCardItem(target, spec, dropIdx, false);
  delete measuredHeights[target.id];
  layout();
  persist();
  render();
  return key;
}

function executeSlashCommandGlobal(cmdId) {
  const cmd = SLASH_COMMANDS.find(c => c.id === cmdId);
  if (!cmd || !cmd.action) return null;
  const act = cmd.action;
  if (act.type === 'media') return addFreeformMediaAtCenter({ mediaType: act.mediaType });
  if (act.type === 'table') return addFreeformTableAtCenter(act.preset || 'basic');
  if (act.type === 'card') return addFreeformCardAtCenter();
  if (act.type === 'section') return addPageSectionAtCenter(act.preset || 'cols2');
  if (act.type === 'container') return addFreeformContainerAtCenter(act.preset || 'column');
  if (act.type === 'heading' || act.type === 'list' || act.type === 'text') {
    if (isPageMode()) {
      const opts = { pageBlock: true, title: '', edit: true, ensureVisible: true };
      if (act.type === 'heading') {
        const sizeMap = { 1: 26, 2: 20, 3: 16.5 };
        opts.style = { fontSize: sizeMap[act.level] || 20, bold: true };
      } else if (act.type === 'list') {
        opts.lineType = act.lineType;
        if (act.lineType === 'check') opts.done = false;
      }
      return addFreeformCard(0, 0, opts);
    }
    return addFreeformCardAtCenter();
  }
  return null;
}

// ============================================================================
// SPATIAL-TO-RELATIONAL DATABASE BLOCK ENGINE (Phase 1)
// ============================================================================
const DATA_BLOCKS_STORAGE_KEY = 'dimensionelle.dataBlocks.v1';
const DATA_BLOCK_ITEM_ROLES = ['row', 'slot'];
const DATA_BLOCK_CONTAINER_ROLES = ['context', 'auto', 'record', 'slot'];
const UNNAMED_GROUP_GLYPHS = ['○', '◆', '▲', '□', '◇', '▽', '✦', '⬡'];
const DEFAULT_SLOT_FIELDS = ['Media[]', 'Receipts[]', 'Notes', 'Attachments[]'];

let dataBlocksStore = {
  version: 1,
  databases: [],
  unnamedGroups: [],
  unplacedRecords: []
};

function cleanDataBlockKeyValueMap(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const key = String(k || '').trim().slice(0, 48);
    if (!key) continue;
    const val = v === null || v === undefined ? '' : String(v).trim().slice(0, 240);
    if (!val) continue;
    out[key] = val;
  }
  return out;
}

function cleanDataBlockIdArray(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const id = typeof item === 'string' ? item.trim() : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function normalizeDataBlock(raw, isContainer = false) {
  if (!raw || typeof raw !== 'object' || !raw.enabled) return null;
  const validRoles = isContainer ? DATA_BLOCK_CONTAINER_ROLES : DATA_BLOCK_ITEM_ROLES;
  const fallbackRole = isContainer ? 'context' : 'row';
  const role = validRoles.includes(raw.role) ? raw.role : fallbackRole;
  const syncPolicy = raw.syncPolicy === 'stamp' ? 'stamp' : 'live';
  const databaseIds = cleanDataBlockIdArray(raw.databaseIds);
  const groupIds = cleanDataBlockIdArray(raw.groupIds);
  const contextTags = cleanDataBlockKeyValueMap(raw.contextTags);
  const fields = cleanDataBlockKeyValueMap(raw.fields);
  const stamped = cleanDataBlockKeyValueMap(raw.stamped);
  const slotField = typeof raw.slotField === 'string' && raw.slotField.trim()
    ? raw.slotField.trim().slice(0, 48)
    : 'Media[]';
  const slotTargetNodeId = typeof raw.slotTargetNodeId === 'string' && raw.slotTargetNodeId.trim()
    ? raw.slotTargetNodeId.trim()
    : null;
  const linkParentRelation = Boolean(raw.linkParentRelation);
  return {
    enabled: true,
    role,
    syncPolicy,
    databaseIds,
    groupIds,
    contextTags,
    fields,
    stamped,
    slotField,
    slotTargetNodeId,
    linkParentRelation
  };
}

function isDataBlockEnabled(n) {
  return Boolean(n && n.dataBlock && n.dataBlock.enabled === true);
}

function normalizeWorkspaceDatabase(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 64) : '';
  if (!name) return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `db_${uid()}`;
  const tagKeys = Array.isArray(raw.tagKeys)
    ? [...new Set(raw.tagKeys.map(k => String(k || '').trim().slice(0, 48)).filter(Boolean))]
    : [];
  return {
    id,
    name,
    tagKeys,
    createdAt: Number(raw.createdAt) || Date.now()
  };
}

function normalizeUnnamedGroup(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `grp_${uid()}`;
  const glyph = typeof raw.glyph === 'string' && raw.glyph.trim()
    ? raw.glyph.trim().slice(0, 4)
    : UNNAMED_GROUP_GLYPHS[0];
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 48) : '';
  const routedDatabaseIds = cleanDataBlockIdArray(raw.routedDatabaseIds);
  return {
    id,
    glyph,
    name,
    routedDatabaseIds,
    createdAt: Number(raw.createdAt) || Date.now()
  };
}

function normalizeUnplacedRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const recordKey = typeof raw.recordKey === 'string' && raw.recordKey.trim()
    ? raw.recordKey.trim()
    : `unplaced_${uid()}`;
  const origin = raw.origin && typeof raw.origin === 'object'
    ? {
        mapId: String(raw.origin.mapId || ''),
        mapName: String(raw.origin.mapName || 'Untitled'),
        mode: normalizeWorkspaceMode(raw.origin.mode),
        nodeId: String(raw.origin.nodeId || '')
      }
    : { mapId: '', mapName: 'Untitled', mode: 'freeform', nodeId: '' };
  return {
    recordKey,
    isUnplaced: true,
    title: typeof raw.title === 'string' ? raw.title : 'Untitled',
    body: typeof raw.body === 'string' ? raw.body : '',
    role: raw.role === 'record' ? 'record' : 'row',
    databaseIds: cleanDataBlockIdArray(raw.databaseIds),
    groupIds: cleanDataBlockIdArray(raw.groupIds),
    fields: cleanDataBlockKeyValueMap(raw.fields),
    parentRelation: raw.parentRelation && typeof raw.parentRelation === 'object'
      ? {
          nodeId: String(raw.parentRelation.nodeId || ''),
          title: String(raw.parentRelation.title || ''),
          mapId: String(raw.parentRelation.mapId || '')
        }
      : null,
    slotAttachments: raw.slotAttachments && typeof raw.slotAttachments === 'object' ? structuredClone(raw.slotAttachments) : {},
    ownMedia: Array.isArray(raw.ownMedia) ? structuredClone(raw.ownMedia) : [],
    origin,
    removedAt: Number(raw.removedAt) || Date.now()
  };
}

function resetDataBlocksStore() {
  dataBlocksStore = {
    version: 1,
    databases: [],
    unnamedGroups: [],
    unplacedRecords: []
  };
  return dataBlocksStore;
}

function loadDataBlocksStore() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') {
      const raw = localStorage.getItem(DATA_BLOCKS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          dataBlocksStore = {
            version: 1,
            databases: Array.isArray(parsed.databases) ? parsed.databases.map(normalizeWorkspaceDatabase).filter(Boolean) : [],
            unnamedGroups: Array.isArray(parsed.unnamedGroups) ? parsed.unnamedGroups.map(normalizeUnnamedGroup).filter(Boolean) : [],
            unplacedRecords: Array.isArray(parsed.unplacedRecords) ? parsed.unplacedRecords.map(normalizeUnplacedRecord).filter(Boolean) : []
          };
          return dataBlocksStore;
        }
      }
    }
  } catch (_) {}
  return resetDataBlocksStore();
}

function saveDataBlocksStore() {
  try {
    const payload = {
      version: 1,
      updatedAt: Date.now(),
      databases: Array.isArray(dataBlocksStore.databases) ? dataBlocksStore.databases : [],
      unnamedGroups: Array.isArray(dataBlocksStore.unnamedGroups) ? dataBlocksStore.unnamedGroups : [],
      unplacedRecords: Array.isArray(dataBlocksStore.unplacedRecords) ? dataBlocksStore.unplacedRecords : []
    };
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.setItem === 'function') {
      localStorage.setItem(DATA_BLOCKS_STORAGE_KEY, JSON.stringify(payload));
    }
    if (typeof idbWriteStateBackup === 'function') {
      idbWriteStateBackup('datablocks', payload);
    }
    if (typeof window !== 'undefined' && window.MindspaceCloud && typeof window.MindspaceCloud.scheduleSyncBundle === 'function') {
      window.MindspaceCloud.scheduleSyncBundle('datablocks');
    }
    return true;
  } catch (_) {
    return false;
  }
}

function getWorkspaceDatabases() {
  return Array.isArray(dataBlocksStore.databases) ? dataBlocksStore.databases : [];
}

function getWorkspaceDatabaseById(dbId) {
  return getWorkspaceDatabases().find(d => d.id === dbId) || null;
}

function createWorkspaceDatabase(name, opts = {}) {
  const cleanName = String(name || '').trim().slice(0, 64);
  if (!cleanName) return null;
  const existing = getWorkspaceDatabases().find(d => d.name.toLowerCase() === cleanName.toLowerCase());
  if (existing && opts.allowDuplicate !== true) return existing;
  const db = normalizeWorkspaceDatabase({
    id: `db_${uid()}`,
    name: cleanName,
    tagKeys: Array.isArray(opts.tagKeys) ? opts.tagKeys : [],
    createdAt: Date.now()
  });
  dataBlocksStore.databases.push(db);
  saveDataBlocksStore();
  return db;
}

function renameWorkspaceDatabase(dbId, nextName) {
  const db = getWorkspaceDatabaseById(dbId);
  const cleanName = String(nextName || '').trim().slice(0, 64);
  if (!db || !cleanName) return false;
  db.name = cleanName;
  saveDataBlocksStore();
  return true;
}

function deleteWorkspaceDatabase(dbId) {
  if (!dbId) return false;
  const prevLen = dataBlocksStore.databases.length;
  dataBlocksStore.databases = dataBlocksStore.databases.filter(d => d.id !== dbId);
  if (dataBlocksStore.databases.length === prevLen) return false;
  // Clean routed groups
  dataBlocksStore.unnamedGroups.forEach(g => {
    g.routedDatabaseIds = (g.routedDatabaseIds || []).filter(id => id !== dbId);
  });
  // Clean unplaced records
  dataBlocksStore.unplacedRecords.forEach(r => {
    r.databaseIds = (r.databaseIds || []).filter(id => id !== dbId);
  });
  // Clean nodes across active & inactive maps
  const stripDbFromList = list => {
    if (!Array.isArray(list)) return;
    list.forEach(n => {
      if (n && n.dataBlock && Array.isArray(n.dataBlock.databaseIds)) {
        n.dataBlock.databaseIds = n.dataBlock.databaseIds.filter(id => id !== dbId);
      }
    });
  };
  stripDbFromList(nodes);
  if (library && Array.isArray(library.maps)) {
    library.maps.forEach(m => stripDbFromList(m.nodes));
  }
  saveDataBlocksStore();
  persist();
  return true;
}

function getUnnamedGroups() {
  return Array.isArray(dataBlocksStore.unnamedGroups) ? dataBlocksStore.unnamedGroups : [];
}

function getUnnamedGroupById(groupId) {
  return getUnnamedGroups().find(g => g.id === groupId) || null;
}

function createUnnamedGroup(glyph = '', name = '') {
  const used = new Set(getUnnamedGroups().map(g => g.glyph));
  const pickedGlyph = (typeof glyph === 'string' && glyph.trim())
    ? glyph.trim().slice(0, 4)
    : (UNNAMED_GROUP_GLYPHS.find(g => !used.has(g)) || UNNAMED_GROUP_GLYPHS[getUnnamedGroups().length % UNNAMED_GROUP_GLYPHS.length]);
  const grp = normalizeUnnamedGroup({
    id: `grp_${uid()}`,
    glyph: pickedGlyph,
    name: typeof name === 'string' ? name : '',
    routedDatabaseIds: [],
    createdAt: Date.now()
  });
  dataBlocksStore.unnamedGroups.push(grp);
  saveDataBlocksStore();
  return grp;
}

function ensureUnnamedGroupForGlyph(glyph) {
  const existing = getUnnamedGroups().find(g => g.glyph === glyph);
  if (existing) return existing;
  return createUnnamedGroup(glyph, '');
}

function renameUnnamedGroup(groupId, nextName) {
  const grp = getUnnamedGroupById(groupId);
  if (!grp) return false;
  grp.name = String(nextName || '').trim().slice(0, 48);
  saveDataBlocksStore();
  return true;
}

function routeUnnamedGroupToDatabase(groupId, dbId, mode = 'add') {
  const grp = getUnnamedGroupById(groupId);
  if (!grp || !dbId) return false;
  const list = Array.isArray(grp.routedDatabaseIds) ? [...grp.routedDatabaseIds] : [];
  if (mode === 'set') {
    grp.routedDatabaseIds = [dbId];
  } else if (mode === 'remove') {
    grp.routedDatabaseIds = list.filter(id => id !== dbId);
  } else if (mode === 'toggle') {
    grp.routedDatabaseIds = list.includes(dbId) ? list.filter(id => id !== dbId) : [...list, dbId];
  } else {
    if (!list.includes(dbId)) list.push(dbId);
    grp.routedDatabaseIds = list;
  }
  saveDataBlocksStore();
  return true;
}

function formatUnnamedGroupLabel(grp) {
  if (!grp) return '○ _';
  return grp.name ? `${grp.glyph} ${grp.name}` : `${grp.glyph} _`;
}

function extractNodeDisplayTitle(n) {
  if (!n) return 'Untitled';
  const rawTitle = typeof n.title === 'string' ? n.title.replace(/[\u200B\uFEFF]/g, '').trim() : '';
  if (rawTitle) return rawTitle;
  if (isCanvasMedia(n)) {
    const cap = typeof n.media?.caption === 'string' ? n.media.caption.trim() : '';
    if (cap) return cap;
    const nm = typeof n.media?.audioTitle === 'string' ? n.media.audioTitle.trim() : (typeof n.media?.fileName === 'string' ? n.media.fileName.trim() : '');
    if (nm) return nm;
    return n.media?.mediaType ? `${n.media.mediaType[0].toUpperCase()}${n.media.mediaType.slice(1)}` : 'Media';
  }
  if (isStandaloneTable(n)) return 'Table';
  const sub = typeof n.subtitle === 'string' ? n.subtitle.trim() : '';
  if (sub) return sub;
  return 'Untitled';
}

function extractNodeBodyText(n) {
  if (!n) return '';
  const parts = [];
  if (typeof n.subtitle === 'string' && n.subtitle.trim()) parts.push(n.subtitle.trim());
  if (n.content && typeof n.content === 'object') {
    if (n.content.kind === 'text' && n.content.text) parts.push(n.content.text.trim());
    else if (n.content.kind === 'bullets' && Array.isArray(n.content.items)) {
      parts.push(n.content.items.map(s => `• ${s}`).join('\n'));
    } else if (n.content.kind === 'check' && Array.isArray(n.content.items)) {
      parts.push(n.content.items.map(it => `${it.done ? '[x]' : '[ ]'} ${it.text}`).join('\n'));
    }
  }
  if (Array.isArray(n.blocks)) {
    n.blocks.forEach(b => {
      if (b && (b.kind === 'textbox' || b.kind === 'heading') && typeof b.text === 'string' && b.text.trim()) {
        parts.push(b.text.trim());
      }
    });
  }
  if (isCanvasMedia(n) && typeof n.media?.caption === 'string' && n.media.caption.trim()) {
    parts.push(n.media.caption.trim());
  }
  return parts.filter(Boolean).join('\n').trim();
}

function extractNodeAttachmentItems(n) {
  if (!n) return [];
  if (isCanvasMedia(n) && n.media) {
    const m = n.media;
    if (m.mediaType === 'gallery' && Array.isArray(m.items) && m.items.length) {
      return m.items.map((it, idx) => ({
        id: `${n.id}_g_${idx}`,
        nodeId: n.id,
        kind: 'image',
        mediaType: 'image',
        src: it.src || '',
        caption: it.caption || m.caption || '',
        title: it.caption || m.caption || `Image ${idx + 1}`
      })).filter(it => it.src);
    }
    return [{
      id: n.id,
      nodeId: n.id,
      kind: m.mediaType === 'image' ? 'image' : 'media',
      mediaType: m.mediaType || 'image',
      src: m.src || m.posterSrc || '',
      url: m.url || '',
      caption: m.caption || '',
      title: extractNodeDisplayTitle(n)
    }];
  }
  const mediaBlocks = Array.isArray(n.blocks)
    ? n.blocks.filter(b => b && b.kind === 'image' && b.src).map(b => ({
        id: `${n.id}_${b.id}`,
        nodeId: n.id,
        kind: 'image',
        mediaType: 'image',
        src: b.src,
        caption: b.caption || '',
        title: b.caption || extractNodeDisplayTitle(n)
      }))
    : [];
  if (mediaBlocks.length) return mediaBlocks;
  return [{
    id: n.id,
    nodeId: n.id,
    kind: 'note',
    mediaType: 'note',
    src: '',
    title: extractNodeDisplayTitle(n),
    text: extractNodeBodyText(n)
  }];
}

function getNodeAncestorChain(n, list = nodes) {
  // Returns ancestors ordered from OUTERMOST to INNERMOST (immediate parent last)
  if (!n || !Array.isArray(list)) return [];
  const byId = new Map(list.map(it => [it.id, it]));
  const chain = [];
  const seen = new Set([n.id]);
  let curId = n.parent;
  while (curId && !seen.has(curId)) {
    seen.add(curId);
    const parentNode = byId.get(curId);
    if (!parentNode) break;
    chain.unshift(parentNode);
    curId = parentNode.parent;
  }
  return chain;
}

function getEffectiveContainerContextTags(ctr, list = nodes) {
  if (!ctr) return {};
  const chain = getNodeAncestorChain(ctr, list);
  const merged = {};
  for (const anc of chain) {
    if (!isDataBlockEnabled(anc)) continue;
    if (isCanvasContainer(anc) && anc.dataBlock.syncPolicy === 'stamp') continue;
    Object.assign(merged, anc.dataBlock.contextTags || {});
  }
  if (isDataBlockEnabled(ctr)) {
    Object.assign(merged, ctr.dataBlock.contextTags || {});
  }
  return merged;
}

function resolveSlotOwner(slotNode, list = nodes) {
  if (!slotNode || !isDataBlockEnabled(slotNode) || slotNode.dataBlock.role !== 'slot') return null;
  if (!Array.isArray(list)) return null;
  const explicitId = slotNode.dataBlock.slotTargetNodeId;
  if (explicitId) {
    const target = list.find(it => it && it.id === explicitId);
    if (target && target.id !== slotNode.id && isDataBlockEnabled(target)) {
      return target;
    }
  }
  const chain = getNodeAncestorChain(slotNode, list);
  // Walk innermost -> outermost to find nearest Record / Row container
  for (let i = chain.length - 1; i >= 0; i--) {
    const anc = chain[i];
    if (isDataBlockEnabled(anc) && (anc.dataBlock.role === 'record' || anc.dataBlock.role === 'row')) {
      return anc;
    }
  }
  return null;
}

function collectSlotAttachmentsForRecord(recordNode, list = nodes) {
  const slots = {};
  if (!recordNode || !Array.isArray(list)) return slots;
  const byId = new Map(list.map(it => [it.id, it]));

  const pushAttachment = (fieldName, item) => {
    const key = String(fieldName || 'Media[]').trim() || 'Media[]';
    if (!slots[key]) slots[key] = [];
    slots[key].push(item);
  };

  // Helper to collect all non-container descendants inside a role:'slot' container (including plain dataBlock:null items!)
  const collectPlainAndWiredInsideSlotContainer = (slotCtrId, fieldName) => {
    const queue = [slotCtrId];
    const visited = new Set([slotCtrId]);
    while (queue.length) {
      const cur = queue.shift();
      for (const item of list) {
        if (!item || item.parent !== cur || visited.has(item.id)) continue;
        visited.add(item.id);
        if (isCanvasContainer(item)) {
          // If nested container is itself a separate slot with its own field, let its own pass handle it
          if (isDataBlockEnabled(item) && item.dataBlock.role === 'slot') continue;
          queue.push(item.id);
        } else {
          // Auto-ingest plain (dataBlock:null) OR opted-in non-row items inside a slot container
          if (isDataBlockEnabled(item) && item.dataBlock.role === 'row') continue;
          extractNodeAttachmentItems(item).forEach(att => pushAttachment(fieldName, att));
        }
      }
    }
  };

  for (const candidate of list) {
    if (!candidate || candidate.id === recordNode.id) continue;
    if (!isDataBlockEnabled(candidate) || candidate.dataBlock.role !== 'slot') continue;
    const owner = resolveSlotOwner(candidate, list);
    if (!owner || owner.id !== recordNode.id) continue;
    const fieldName = candidate.dataBlock.slotField || 'Media[]';
    if (isCanvasContainer(candidate)) {
      collectPlainAndWiredInsideSlotContainer(candidate.id, fieldName);
    } else {
      extractNodeAttachmentItems(candidate).forEach(att => pushAttachment(fieldName, att));
    }
  }

  return slots;
}

function resolveNodeDataBlock(n, list = nodes, mapMeta = null) {
  if (!n || !isDataBlockEnabled(n)) return null;
  const db = n.dataBlock;
  const isCtr = isCanvasContainer(n);
  const chain = getNodeAncestorChain(n, list); // outermost -> innermost
  const mapId = mapMeta?.id || activeMap()?.id || '';
  const mapMode = mapMeta?.mode || workspaceMode || 'mindmap';

  // 1. Stamped fields (LOWEST priority: persists in open space, overridden by any Live container)
  const stampedFields = { ...(db.stamped || {}) };

  // 2. Live container & Mind Map ancestor inheritance (Outer Live -> Inner Live)
  const inheritedFields = {};
  const autoDatabaseIds = [];
  let parentRelation = null;

  for (const anc of chain) {
    if (!isDataBlockEnabled(anc)) continue;
    const ancDb = anc.dataBlock;
    const ancIsCtr = isCanvasContainer(anc);

    if (ancIsCtr) {
      // Live containers pass contextTags downward (independent of role: context, auto, record!)
      if (ancDb.syncPolicy !== 'stamp') {
        Object.assign(inheritedFields, ancDb.contextTags || {});
      }
      // ONLY role:'auto' containers propagate their databaseIds downward (Record containers NEVER leak databaseIds!)
      if (ancDb.role === 'auto' && db.role !== 'record' && db.role !== 'slot') {
        (ancDb.databaseIds || []).forEach(id => {
          if (!autoDatabaseIds.includes(id)) autoDatabaseIds.push(id);
        });
      }
      // Record container broadcasts itself as parent relation to opted-in children
      if (ancDb.role === 'record') {
        parentRelation = {
          nodeId: anc.id,
          title: extractNodeDisplayTitle(anc),
          mapId
        };
      }
    } else {
      // Mind Map parent node inheritance (live)
      Object.assign(inheritedFields, ancDb.contextTags || {}, ancDb.fields || {});
      if (anc.id === n.parent && db.linkParentRelation) {
        parentRelation = {
          nodeId: anc.id,
          title: extractNodeDisplayTitle(anc),
          mapId
        };
      }
    }
  }

  // If Mind Map mode and linkParentRelation is ON, even a plain Mind Map parent can serve as Parent Relation
  if (!parentRelation && mapMode === 'mindmap' && db.linkParentRelation && n.parent) {
    const mmParent = list.find(it => it && it.id === n.parent);
    if (mmParent) {
      parentRelation = {
        nodeId: mmParent.id,
        title: extractNodeDisplayTitle(mmParent),
        mapId
      };
    }
  }

  // 3. Own manual fields (HIGHEST priority)
  const ownFields = isCtr
    ? { ...(db.contextTags || {}), ...(db.fields || {}) }
    : { ...(db.fields || {}) };

  // Exact Precedence Cascade: Manual Fields > Inner Container (Live) > Outer / MM Parent (Live) > Stamped
  const fields = {
    ...stampedFields,
    ...inheritedFields,
    ...ownFields
  };

  // Effective Database IDs: node's own DBs + routed unnamed groups + enclosing Auto container DBs
  const validDbIds = new Set(getWorkspaceDatabases().map(d => d.id));
  const mergedDbIds = [];
  const addDb = id => {
    if (id && validDbIds.has(id) && !mergedDbIds.includes(id)) mergedDbIds.push(id);
  };
  (db.databaseIds || []).forEach(addDb);
  (db.groupIds || []).forEach(gid => {
    const grp = getUnnamedGroupById(gid);
    if (grp && Array.isArray(grp.routedDatabaseIds)) {
      grp.routedDatabaseIds.forEach(addDb);
    }
  });
  autoDatabaseIds.forEach(addDb);

  const validGroupIds = new Set(getUnnamedGroups().map(g => g.id));
  const groupIds = (db.groupIds || []).filter(gid => validGroupIds.has(gid));

  const slotOwner = db.role === 'slot' ? resolveSlotOwner(n, list) : null;
  const slotAttachments = (db.role === 'row' || db.role === 'record')
    ? collectSlotAttachmentsForRecord(n, list)
    : {};
  const ownMedia = isCanvasMedia(n)
    ? extractNodeAttachmentItems(n).filter(it => it.kind === 'image' || it.src)
    : (Array.isArray(n.blocks)
        ? n.blocks.filter(b => b && b.kind === 'image' && b.src).map(b => ({
            id: `${n.id}_${b.id}`,
            nodeId: n.id,
            kind: 'image',
            mediaType: 'image',
            src: b.src,
            caption: b.caption || '',
            title: b.caption || extractNodeDisplayTitle(n)
          }))
        : []);

  return {
    role: db.role,
    syncPolicy: db.syncPolicy,
    databaseIds: mergedDbIds,
    groupIds,
    fields,
    ownFields,
    inheritedFields,
    stampedFields,
    parentRelation,
    slotOwner: slotOwner ? { nodeId: slotOwner.id, title: extractNodeDisplayTitle(slotOwner), field: db.slotField || 'Media[]' } : null,
    slotField: db.slotField || 'Media[]',
    slotAttachments,
    ownMedia
  };
}

function applyDataBlockContainerDrop(list, draggedItems, targetCtr) {
  if (!targetCtr || !isDataBlockEnabled(targetCtr) || !Array.isArray(draggedItems) || !draggedItems.length) return;
  const ctrDb = targetCtr.dataBlock;
  const effectiveCtrTags = getEffectiveContainerContextTags(targetCtr, list);

  for (const item of draggedItems) {
    if (!item || item.id === targetCtr.id) continue;
    const itemIsCtr = isCanvasContainer(item);

    // Role 'auto': auto-enroll plain non-container items dropped inside
    if (ctrDb.role === 'auto' && !itemIsCtr) {
      if (!isDataBlockEnabled(item)) {
        item.dataBlock = normalizeDataBlock({
          enabled: true,
          role: 'row',
          databaseIds: [...(ctrDb.databaseIds || [])],
          groupIds: [...(ctrDb.groupIds || [])]
        }, false);
      }
    }

    // Stamp on Drop: freeze/overwrite container's effective contextTags onto opted-in items' stamped map
    if (ctrDb.syncPolicy === 'stamp' && isDataBlockEnabled(item) && Object.keys(effectiveCtrTags).length) {
      item.dataBlock.stamped = {
        ...(item.dataBlock.stamped || {}),
        ...effectiveCtrTags
      };
    }
  }
}

function getAllWorkspaceMapsWithLiveNodes() {
  const maps = library && Array.isArray(library.maps) ? library.maps : [];
  if (!maps.length) {
    return [{
      id: 'active',
      name: 'Workspace',
      mode: workspaceMode || 'mindmap',
      updatedAt: Date.now(),
      nodes: Array.isArray(nodes) ? nodes : []
    }];
  }
  return maps.map(m => ({
    id: m.id,
    name: m.name || 'Untitled',
    mode: normalizeWorkspaceMode(m.mode),
    updatedAt: Number(m.updatedAt) || Date.now(),
    nodes: m.id === library.activeId ? nodes : (Array.isArray(m.nodes) ? m.nodes : [])
  }));
}

function getUnnamedGroupMembers(groupId) {
  if (!groupId) return [];
  const members = [];
  for (const m of getAllWorkspaceMapsWithLiveNodes()) {
    for (const n of m.nodes) {
      if (!n || !isDataBlockEnabled(n)) continue;
      if (Array.isArray(n.dataBlock.groupIds) && n.dataBlock.groupIds.includes(groupId)) {
        members.push({
          isUnplaced: false,
          mapId: m.id,
          mapName: m.name,
          mode: m.mode,
          nodeId: n.id,
          role: n.dataBlock.role,
          title: extractNodeDisplayTitle(n)
        });
      }
    }
  }
  (dataBlocksStore.unplacedRecords || []).forEach(rec => {
    if (Array.isArray(rec.groupIds) && rec.groupIds.includes(groupId)) {
      members.push({
        isUnplaced: true,
        recordKey: rec.recordKey,
        mapId: rec.origin?.mapId || '',
        mapName: rec.origin?.mapName || 'Unplaced',
        mode: rec.origin?.mode || 'freeform',
        nodeId: rec.origin?.nodeId || '',
        role: rec.role || 'row',
        title: rec.title || 'Untitled'
      });
    }
  });
  return members;
}

function projectWorkspaceRecords() {
  const records = [];
  for (const m of getAllWorkspaceMapsWithLiveNodes()) {
    const list = m.nodes;
    for (const n of list) {
      if (!n || isPageRoot(n)) continue;
      if (isDataBlockEnabled(n) && (n.dataBlock.role === 'row' || n.dataBlock.role === 'record')) {
        const resolved = resolveNodeDataBlock(n, list, m);
        if (!resolved) continue;
        const primarySourceAnchor = n.sourceExcerpt || (Array.isArray(n.sourceRefs) && n.sourceRefs[0]) || null;
        const allNodeSourceRefs = [
          ...(n.sourceExcerpt ? [n.sourceExcerpt] : []),
          ...(Array.isArray(n.sourceRefs) ? n.sourceRefs : [])
        ];
        const sourceMarkTags = typeof getNodeHiddenSourceTags === 'function' ? getNodeHiddenSourceTags(n) : [];
        records.push({
          recordKey: `${m.id}::${n.id}`,
          isUnplaced: false,
          mapId: m.id,
          mapName: m.name,
          mode: m.mode,
          nodeId: n.id,
          blockId: null,
          role: resolved.role,
          isContainer: isCanvasContainer(n),
          title: extractNodeDisplayTitle(n),
          body: extractNodeBodyText(n),
          databaseIds: resolved.databaseIds,
          groupIds: resolved.groupIds,
          fields: resolved.fields,
          ownFields: resolved.ownFields,
          inheritedFields: resolved.inheritedFields,
          stampedFields: resolved.stampedFields,
          parentRelation: resolved.parentRelation,
          slotAttachments: resolved.slotAttachments,
          ownMedia: resolved.ownMedia,
          sourceAnchor: primarySourceAnchor ? structuredClone(primarySourceAnchor) : null,
          sourceRefs: allNodeSourceRefs.map(r => structuredClone(r)),
          sourceTags: sourceMarkTags,
          origin: { mapId: m.id, mapName: m.name, mode: m.mode, nodeId: n.id },
          updatedAt: m.updatedAt
        });
      }
    }
  }
  (dataBlocksStore.unplacedRecords || []).forEach(u => {
    const validDbIds = new Set(getWorkspaceDatabases().map(d => d.id));
    const mergedDbIds = [...(u.databaseIds || [])].filter(id => validDbIds.has(id));
    (u.groupIds || []).forEach(gid => {
      const grp = getUnnamedGroupById(gid);
      if (grp && Array.isArray(grp.routedDatabaseIds)) {
        grp.routedDatabaseIds.forEach(did => {
          if (validDbIds.has(did) && !mergedDbIds.includes(did)) mergedDbIds.push(did);
        });
      }
    });
    records.push({
      ...u,
      isUnplaced: true,
      databaseIds: mergedDbIds,
      ownFields: { ...(u.fields || {}) },
      inheritedFields: {},
      stampedFields: {},
      mapId: u.origin?.mapId || '',
      mapName: u.origin?.mapName || 'Unplaced',
      mode: u.origin?.mode || 'freeform',
      nodeId: u.origin?.nodeId || ''
    });
  });
  return records;
}

function archiveNodesToUnplaced(nodeIds, list = nodes, mapMeta = null) {
  if (!Array.isArray(nodeIds) || !nodeIds.length || !Array.isArray(list)) return 0;
  const m = mapMeta || activeMap() || { id: '', name: 'Workspace', mode: workspaceMode || 'freeform' };
  let added = 0;
  for (const nid of nodeIds) {
    const target = list.find(it => it && it.id === nid);
    if (!target || !isDataBlockEnabled(target)) continue;
    if (target.dataBlock.role !== 'row' && target.dataBlock.role !== 'record') continue;
    const resolved = resolveNodeDataBlock(target, list, m);
    if (!resolved) continue;
    const snap = normalizeUnplacedRecord({
      recordKey: `unplaced_${uid()}`,
      title: extractNodeDisplayTitle(target),
      body: extractNodeBodyText(target),
      role: resolved.role,
      databaseIds: resolved.databaseIds,
      groupIds: resolved.groupIds,
      fields: resolved.fields,
      parentRelation: resolved.parentRelation,
      slotAttachments: resolved.slotAttachments,
      ownMedia: resolved.ownMedia,
      origin: {
        mapId: m.id || '',
        mapName: m.name || 'Untitled',
        mode: m.mode || workspaceMode || 'freeform',
        nodeId: target.id
      },
      removedAt: Date.now()
    });
    dataBlocksStore.unplacedRecords.unshift(snap);
    added++;
  }
  if (added > 0) saveDataBlocksStore();
  return added;
}

function deleteUnplacedRecord(recordKey) {
  if (!recordKey) return false;
  const before = dataBlocksStore.unplacedRecords.length;
  dataBlocksStore.unplacedRecords = dataBlocksStore.unplacedRecords.filter(r => r.recordKey !== recordKey);
  if (dataBlocksStore.unplacedRecords.length !== before) {
    saveDataBlocksStore();
    return true;
  }
  return false;
}

function getSelectedDataBlockTargetsForDelete(id = null) {
  const freeform = isFreeformMode();
  const selList = activeSelectedIds();
  const candidates = [];
  if (selList.length > 1 && (!id || selList.includes(id))) {
    selList.forEach(nid => {
      const n = node(nid);
      if (n && !isPageRoot(n) && (freeform || n.parent !== null)) candidates.push(n);
    });
  } else {
    const t = node(id || selectedId);
    if (t && !isPageRoot(t) && (freeform || t.parent !== null)) candidates.push(t);
  }
  const allAffected = [];
  const seen = new Set();
  for (const c of candidates) {
    if (!seen.has(c.id)) { seen.add(c.id); allAffected.push(c); }
    if (!freeform) {
      descendants(c.id).forEach(d => {
        if (!seen.has(d.id)) { seen.add(d.id); allAffected.push(d); }
      });
    }
  }
  return allAffected.filter(n => isDataBlockEnabled(n) && (n.dataBlock.role === 'row' || n.dataBlock.role === 'record'));
}

function updateWorkspaceRecord(recordKey, patch = {}) {
  if (!recordKey || !patch || typeof patch !== 'object') return false;
  // Unplaced record update
  const unplaced = (dataBlocksStore.unplacedRecords || []).find(r => r.recordKey === recordKey);
  if (unplaced) {
    if (typeof patch.title === 'string') unplaced.title = patch.title.trim() || 'Untitled';
    if (typeof patch.body === 'string') unplaced.body = patch.body;
    if (patch.fieldKey !== undefined) {
      const fk = String(patch.fieldKey || '').trim().slice(0, 48);
      if (fk) {
        const fv = String(patch.fieldValue ?? '').trim().slice(0, 240);
        if (fv) unplaced.fields[fk] = fv;
        else delete unplaced.fields[fk];
      }
    }
    if (Array.isArray(patch.databaseIds)) unplaced.databaseIds = cleanDataBlockIdArray(patch.databaseIds);
    if (Array.isArray(patch.groupIds)) unplaced.groupIds = cleanDataBlockIdArray(patch.groupIds);
    saveDataBlocksStore();
    return true;
  }

  // Live placed record (`mapId::nodeId`)
  const parts = String(recordKey).split('::');
  if (parts.length < 2) return false;
  const mapId = parts[0];
  const nodeId = parts[1];
  const isActive = Boolean(library && mapId === library.activeId);
  const targetMap = library && Array.isArray(library.maps) ? library.maps.find(m => m.id === mapId) : null;
  const targetList = isActive ? nodes : (targetMap && Array.isArray(targetMap.nodes) ? targetMap.nodes : null);
  if (!targetList) return false;
  const target = targetList.find(n => n && n.id === nodeId);
  if (!target || !isDataBlockEnabled(target)) return false;

  if (isActive && patch.pushHistory !== false) pushHistory();

  if (typeof patch.title === 'string') {
    const cleanTitle = patch.title.trim();
    if (isCanvasMedia(target) && target.media) {
      target.media.caption = cleanTitle;
    } else {
      target.title = cleanTitle;
      delete target.titleHtml;
    }
  }
  if (typeof patch.body === 'string') {
    if (isCanvasMedia(target) && target.media) {
      target.media.caption = patch.body;
    } else {
      target.content = patch.body.trim() ? { kind: 'text', text: patch.body } : null;
    }
  }
  if (patch.fieldKey !== undefined) {
    const fk = String(patch.fieldKey || '').trim().slice(0, 48);
    if (fk) {
      const fv = String(patch.fieldValue ?? '').trim().slice(0, 240);
      const isCtr = isCanvasContainer(target);
      const bucket = isCtr ? 'contextTags' : 'fields';
      if (!target.dataBlock[bucket]) target.dataBlock[bucket] = {};
      if (fv) target.dataBlock[bucket][fk] = fv;
      else {
        delete target.dataBlock[bucket][fk];
        if (target.dataBlock.fields) delete target.dataBlock.fields[fk];
      }
    }
  }
  if (Array.isArray(patch.databaseIds)) {
    target.dataBlock.databaseIds = cleanDataBlockIdArray(patch.databaseIds);
  }
  if (Array.isArray(patch.groupIds)) {
    target.dataBlock.groupIds = cleanDataBlockIdArray(patch.groupIds);
  }

  if (isActive) {
    delete measuredHeights[target.id];
    layout();
    persist();
    if (typeof render === 'function') render();
  } else if (targetMap) {
    targetMap.updatedAt = Date.now();
    try {
      if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.setItem === 'function') {
        localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(library));
      }
    } catch (_) {}
  }
  return true;
}

function toggleNodeDataBlock(targetIds, forceState = null) {
  const ids = Array.isArray(targetIds) ? targetIds : (targetIds ? [targetIds] : activeSelectedIds());
  const targets = ids.map(id => node(id)).filter(n => n && !isPageRoot(n));
  if (!targets.length) return false;
  const allEnabled = targets.every(n => isDataBlockEnabled(n));
  const nextEnabled = forceState !== null ? Boolean(forceState) : !allEnabled;
  pushHistory();
  for (const n of targets) {
    if (nextEnabled) {
      if (!isDataBlockEnabled(n)) {
        const isCtr = isCanvasContainer(n);
        const defaultRole = isCtr ? 'context' : 'row';
        const isMMChild = !isFreeformMode() && n.parent !== null;
        n.dataBlock = normalizeDataBlock({
          enabled: true,
          role: defaultRole,
          syncPolicy: 'live',
          databaseIds: [],
          groupIds: [],
          contextTags: {},
          fields: {},
          stamped: {},
          slotField: 'Media[]',
          slotTargetNodeId: null,
          linkParentRelation: isMMChild
        }, isCtr);
      }
    } else {
      delete n.dataBlock;
    }
  }
  persist();
  if (typeof render === 'function') render();
  if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
  return nextEnabled;
}

function updateNodeDataBlockConfig(targetIds, updater) {
  const ids = Array.isArray(targetIds) ? targetIds : (targetIds ? [targetIds] : activeSelectedIds());
  const targets = ids.map(id => node(id)).filter(n => n && !isPageRoot(n));
  if (!targets.length || typeof updater !== 'function') return false;
  pushHistory();
  for (const n of targets) {
    const isCtr = isCanvasContainer(n);
    if (!isDataBlockEnabled(n)) {
      n.dataBlock = normalizeDataBlock({ enabled: true, role: isCtr ? 'context' : 'row' }, isCtr);
    }
    updater(n.dataBlock, n, isCtr);
    n.dataBlock = normalizeDataBlock(n.dataBlock, isCtr);
  }
  persist();
  if (typeof render === 'function') render();
  if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
  return true;
}

function jumpToRecordOrigin(mapId, nodeId) {
  if (!nodeId) return false;
  if (typeof closeDatabasesOverlay === 'function') closeDatabasesOverlay();
  if (mapId && library && mapId !== library.activeId) {
    const exists = Array.isArray(library.maps) && library.maps.some(m => m.id === mapId);
    if (!exists) return false;
    activateMap(mapId, true);
  }
  const target = node(nodeId);
  if (!target) {
    toast('Original block no longer exists on this page');
    return false;
  }
  setSelection([target.id], target.id);
  if (typeof render === 'function') render();
  if (typeof ensureVisible === 'function') {
    ensureVisible(target.id, { smooth: true, duration: 320 });
  }
  if (typeof document !== 'undefined') {
    setTimeout(() => {
      const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(target.id) : target.id;
      const el = document.querySelector(`.node[data-id="${safeId}"]`);
      if (el) {
        el.classList.remove('db-origin-flash');
        void el.offsetWidth;
        el.classList.add('db-origin-flash');
        setTimeout(() => el.classList.remove('db-origin-flash'), 1100);
      }
    }, 80);
  }
  return true;
}

// ---------- Resilient IndexedDB Full-State Backup & Cloud Sync Bridge ----------
const STATE_BACKUP_DB_NAME = 'dimensionelle.stateBackup.v1';
const STATE_BACKUP_STORE = 'state';
let _stateBackupDbPromise = null;

function openStateBackupDB() {
  if (typeof indexedDB === 'undefined' || !indexedDB || typeof indexedDB.open !== 'function') {
    return Promise.resolve(null);
  }
  if (_stateBackupDbPromise) return _stateBackupDbPromise;
  _stateBackupDbPromise = new Promise(resolve => {
    try {
      const req = indexedDB.open(STATE_BACKUP_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STATE_BACKUP_STORE)) {
          db.createObjectStore(STATE_BACKUP_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
  return _stateBackupDbPromise;
}

function idbWriteStateBackup(key, data) {
  if (!key || typeof indexedDB === 'undefined') return Promise.resolve(false);
  return openStateBackupDB().then(db => {
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(STATE_BACKUP_STORE, 'readwrite');
        tx.objectStore(STATE_BACKUP_STORE).put({
          key: String(key),
          updatedAt: Date.now(),
          data: structuredClone(data)
        });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  });
}

function idbReadStateBackup(key) {
  if (!key || typeof indexedDB === 'undefined') return Promise.resolve(null);
  return openStateBackupDB().then(db => {
    if (!db) return null;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(STATE_BACKUP_STORE, 'readonly');
        const req = tx.objectStore(STATE_BACKUP_STORE).get(String(key));
        req.onsuccess = () => resolve(req.result ? req.result.data : null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  });
}

function normalizeWorkspaceMapRecord(m) {
  if (!m || !Array.isArray(m.nodes)) return null;
  const mode = normalizeWorkspaceMode(m.mode);
  if (!valid(m.nodes, mode)) return null;
  const fallbackName = mode === 'page' ? 'Untitled page' : (mode === 'freeform' ? 'Untitled board' : 'Untitled map');
  return {
    id: String(m.id || uid()),
    name: String(m.name || fallbackName),
    mode,
    updatedAt: Number(m.updatedAt) || Date.now(),
    settings: cleanSettings(m.settings),
    nodes: m.nodes.map(normalizeNode),
    stashFolders: ensureStashFolders(m.stashFolders),
    stashItems: Array.isArray(m.stashItems) ? m.stashItems.map(it => normalizeStashItem(it, 'shelf')).filter(Boolean) : [],
    projectLibraryFolders: ensureMediaLibraryFolders(m.projectLibraryFolders),
    projectLibraryItems: Array.isArray(m.projectLibraryItems) ? m.projectLibraryItems.map(it => normalizeStashItem(it, 'project_library')).filter(it => it && it.kind === 'media') : []
  };
}

function isUntouchedSampleLibrary() {
  if (!library || !Array.isArray(library.maps) || library.maps.length !== 1) return false;
  const m = library.maps[0];
  if (!m || m.id !== 'map_sample') return false;
  const baseline = initSampleForViewport(seed);
  if (!Array.isArray(m.nodes) || m.nodes.length !== baseline.length) return false;
  for (let i = 0; i < baseline.length; i += 1) {
    const a = m.nodes[i];
    const b = baseline[i];
    if (!a || !b) return false;
    if (a.id !== b.id || a.title !== b.title || (a.content || '') !== (b.content || '') || (a.subtitle || '') !== (b.subtitle || '')) {
      return false;
    }
  }
  return !(Array.isArray(m.stashItems) && m.stashItems.length > 0)
    && !(Array.isArray(m.projectLibraryItems) && m.projectLibraryItems.length > 0);
}

function refreshEntireWorkspaceUI() {
  if (typeof syncDrawerStyleUI === 'function') syncDrawerStyleUI(settings.drawerStyle);
  if (typeof layout === 'function') layout();
  if (typeof render === 'function') render();
  if (typeof renderMapsPopover === 'function') renderMapsPopover();
  if (typeof renderStashDrawer === 'function') renderStashDrawer();
  if (typeof renderStudioHome === 'function' && document.getElementById('studio-home')?.classList.contains('open')) {
    renderStudioHome();
  }
  if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
  if (typeof fitView === 'function') fitView();
}

async function recoverStateBackupFromIndexedDB() {
  if (typeof indexedDB === 'undefined') return false;
  let restoredSomething = false;
  try {
    const hasLocalLib = typeof localStorage !== 'undefined' && Boolean(localStorage.getItem(STORAGE_V2_KEY));
    if (!hasLocalLib || isUntouchedSampleLibrary()) {
      const idbLib = await idbReadStateBackup('library');
      if (idbLib && Array.isArray(idbLib.maps) && idbLib.maps.length) {
        const normalizedMaps = idbLib.maps.map(normalizeWorkspaceMapRecord).filter(Boolean);
        if (normalizedMaps.length) {
          library = {
            activeId: normalizedMaps.some(m => m.id === idbLib.activeId) ? idbLib.activeId : normalizedMaps[0].id,
            maps: normalizedMaps
          };
          activateMap(library.activeId, false);
          try { localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(library)); } catch (_) {}
          restoredSomething = true;
        }
      }
    }
    if (typeof localStorage !== 'undefined' && !localStorage.getItem(USER_LIBRARY_STORAGE_KEY)) {
      const idbTpl = await idbReadStateBackup('templates');
      if (idbTpl) {
        userLibrary = normalizeUserLibrary(idbTpl);
        try { localStorage.setItem(USER_LIBRARY_STORAGE_KEY, JSON.stringify(userLibrary)); } catch (_) {}
        restoredSomething = true;
      }
    }
    if (typeof localStorage !== 'undefined' && !localStorage.getItem(MEDIA_LIBRARY_STORAGE_KEY)) {
      const idbMedia = await idbReadStateBackup('media_catalog');
      if (idbMedia && typeof idbMedia === 'object') {
        mediaLibraryFolders = ensureMediaLibraryFolders(idbMedia.folders);
        mediaLibraryItems = Array.isArray(idbMedia.items)
          ? idbMedia.items.map(it => normalizeStashItem(it, 'library')).filter(it => it && it.kind === 'media')
          : [];
        if (typeof hydrateAllReferencedMediaBlobs === 'function') hydrateAllReferencedMediaBlobs();
        try { localStorage.setItem(MEDIA_LIBRARY_STORAGE_KEY, JSON.stringify(idbMedia)); } catch (_) {}
        restoredSomething = true;
      }
    }
    if (typeof localStorage !== 'undefined' && !localStorage.getItem(GLOBAL_SHELF_STORAGE_KEY)) {
      const idbGlobalShelf = await idbReadStateBackup('global_shelf');
      if (idbGlobalShelf && typeof idbGlobalShelf === 'object') {
        globalShelfFolders = ensureStashFolders(idbGlobalShelf.folders);
        globalShelfItems = Array.isArray(idbGlobalShelf.items)
          ? idbGlobalShelf.items.map(it => normalizeStashItem(it, 'global_shelf')).filter(Boolean)
          : [];
        if (typeof hydrateAllReferencedMediaBlobs === 'function') hydrateAllReferencedMediaBlobs();
        try { localStorage.setItem(GLOBAL_SHELF_STORAGE_KEY, JSON.stringify(idbGlobalShelf)); } catch (_) {}
        restoredSomething = true;
      }
    }
    if (typeof localStorage !== 'undefined' && !localStorage.getItem(DATA_BLOCKS_STORAGE_KEY)) {
      const idbDb = await idbReadStateBackup('datablocks');
      if (idbDb && typeof idbDb === 'object') {
        dataBlocksStore = {
          version: 1,
          databases: Array.isArray(idbDb.databases) ? idbDb.databases.map(normalizeWorkspaceDatabase).filter(Boolean) : [],
          unnamedGroups: Array.isArray(idbDb.unnamedGroups) ? idbDb.unnamedGroups.map(normalizeUnnamedGroup).filter(Boolean) : [],
          unplacedRecords: Array.isArray(idbDb.unplacedRecords) ? idbDb.unplacedRecords.map(normalizeUnplacedRecord).filter(Boolean) : []
        };
        try { localStorage.setItem(DATA_BLOCKS_STORAGE_KEY, JSON.stringify(idbDb)); } catch (_) {}
        restoredSomething = true;
      }
    }
    if (typeof localStorage !== 'undefined' && !localStorage.getItem(SOURCES_STORAGE_KEY)) {
      const idbSources = await idbReadStateBackup('sources');
      if (idbSources && typeof idbSources === 'object' && typeof applySourcesStoreData === 'function') {
        applySourcesStoreData(idbSources, { skipCloudNotify: true });
        restoredSomething = true;
      }
    }
    if (typeof window !== 'undefined' && typeof window.__recoverExtrasFromIndexedDB === 'function') {
      const extraRestored = await window.__recoverExtrasFromIndexedDB(idbReadStateBackup);
      if (extraRestored) restoredSomething = true;
    }
  } catch (_) {}
  if (restoredSomething) {
    refreshEntireWorkspaceUI();
  }
  return restoredSomething;
}

if (typeof window !== 'undefined') {
  window.__mindspaceStateBridge = {
    STORAGE_V2_KEY,
    idbWriteStateBackup,
    idbReadStateBackup,
    recoverStateBackupFromIndexedDB,
    isUntouchedSampleLibrary,
    normalizeWorkspaceMapRecord,
    flushLiveWorkspaceSnapshot() {
      const m = activeMap();
      if (m) {
        m.mode = normalizeWorkspaceMode(workspaceMode);
        m.nodes = structuredClone(nodes);
        m.stashFolders = ensureStashFolders(stashFolders);
        m.stashItems = structuredClone(stashItems);
        m.projectLibraryFolders = ensureMediaLibraryFolders(projectLibraryFolders);
        m.projectLibraryItems = structuredClone(projectLibraryItems);
        m.settings = cleanSettings(settings);
      }
      return library;
    },
    getLibrary() {
      return this.flushLiveWorkspaceSnapshot();
    },
    applyLibrary(nextLib, opts = {}) {
      if (!nextLib || !Array.isArray(nextLib.maps) || !nextLib.maps.length) return false;
      const normalized = nextLib.maps.map(normalizeWorkspaceMapRecord).filter(Boolean);
      if (!normalized.length) return false;
      const chosenActiveId = normalized.some(m => m.id === nextLib.activeId) ? nextLib.activeId : normalized[0].id;
      library = { activeId: chosenActiveId, maps: normalized };
      activateMap(chosenActiveId, false);
      try {
        if (typeof localStorage !== 'undefined' && localStorage.setItem) {
          localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(library));
        }
      } catch (_) {}
      idbWriteStateBackup('library', library);
      if (!opts.silent) refreshEntireWorkspaceUI();
      return true;
    },
    getTemplatesData() {
      return userLibrary;
    },
    applyTemplatesData(data) {
      if (!data) return false;
      userLibrary = normalizeUserLibrary(data);
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(USER_LIBRARY_STORAGE_KEY, JSON.stringify(userLibrary));
        }
      } catch (_) {}
      idbWriteStateBackup('templates', userLibrary);
      return true;
    },
    getMediaCatalogData() {
      return {
        version: 1,
        updatedAt: Date.now(),
        folders: ensureMediaLibraryFolders(mediaLibraryFolders),
        items: Array.isArray(mediaLibraryItems) ? mediaLibraryItems : [],
        sourceRegistry: typeof getSourcesStoreData === 'function' ? getSourcesStoreData() : null
      };
    },
    applyMediaCatalogData(data) {
      if (!data || typeof data !== 'object') return false;
      mediaLibraryFolders = ensureMediaLibraryFolders(data.folders);
      const loadedItems = Array.isArray(data.items)
        ? data.items.map(it => normalizeStashItem(it, 'library')).filter(it => it && it.kind === 'media')
        : [];
      mediaLibraryItems = typeof dedupeMediaLibraryItems === 'function' ? dedupeMediaLibraryItems(loadedItems) : loadedItems;
      if (data.sourceRegistry && typeof applySourcesStoreData === 'function') {
        applySourcesStoreData(data.sourceRegistry, { skipCloudNotify: true });
      }
      if (typeof window.ensureHyperlinkingShowcaseLinks === 'function') {
        window.ensureHyperlinkingShowcaseLinks();
      }
      if (typeof hydrateAllReferencedMediaBlobs === 'function') hydrateAllReferencedMediaBlobs();
      const payload = this.getMediaCatalogData();
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(MEDIA_LIBRARY_STORAGE_KEY, JSON.stringify(payload));
        }
      } catch (_) {}
      idbWriteStateBackup('media_catalog', payload);
      if (typeof render === 'function') render();
      if (typeof renderStashDrawer === 'function') renderStashDrawer();
      if (typeof window.refreshSourceReaderUI === 'function') window.refreshSourceReaderUI();
      return true;
    },
    getGlobalShelfData() {
      return {
        version: 1,
        updatedAt: Date.now(),
        folders: ensureStashFolders(globalShelfFolders),
        items: Array.isArray(globalShelfItems) ? globalShelfItems : []
      };
    },
    applyGlobalShelfData(data) {
      if (!data || typeof data !== 'object') return false;
      globalShelfFolders = ensureStashFolders(data.folders);
      globalShelfItems = Array.isArray(data.items)
        ? data.items.map(it => normalizeStashItem(it, 'global_shelf')).filter(Boolean)
        : [];
      if (typeof hydrateAllReferencedMediaBlobs === 'function') hydrateAllReferencedMediaBlobs();
      const payload = this.getGlobalShelfData();
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(GLOBAL_SHELF_STORAGE_KEY, JSON.stringify(payload));
        }
      } catch (_) {}
      idbWriteStateBackup('global_shelf', payload);
      if (typeof renderStashDrawer === 'function') renderStashDrawer();
      return true;
    },
    getDataBlocksData() {
      return {
        version: 1,
        updatedAt: Date.now(),
        databases: Array.isArray(dataBlocksStore.databases) ? dataBlocksStore.databases : [],
        unnamedGroups: Array.isArray(dataBlocksStore.unnamedGroups) ? dataBlocksStore.unnamedGroups : [],
        unplacedRecords: Array.isArray(dataBlocksStore.unplacedRecords) ? dataBlocksStore.unplacedRecords : []
      };
    },
    applyDataBlocksData(data) {
      if (!data || typeof data !== 'object') return false;
      dataBlocksStore = {
        version: 1,
        databases: Array.isArray(data.databases) ? data.databases.map(normalizeWorkspaceDatabase).filter(Boolean) : [],
        unnamedGroups: Array.isArray(data.unnamedGroups) ? data.unnamedGroups.map(normalizeUnnamedGroup).filter(Boolean) : [],
        unplacedRecords: Array.isArray(data.unplacedRecords) ? data.unplacedRecords.map(normalizeUnplacedRecord).filter(Boolean) : []
      };
      const payload = this.getDataBlocksData();
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(DATA_BLOCKS_STORAGE_KEY, JSON.stringify(payload));
        }
      } catch (_) {}
      idbWriteStateBackup('datablocks', payload);
      if (typeof refreshDatabasesViewIfOpen === 'function') refreshDatabasesViewIfOpen();
      return true;
    },
    notifyToast(msg, opts) {
      if (typeof toast === 'function') toast(msg, opts);
    }
  };
}


