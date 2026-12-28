const STORAGE_V1_KEY = 'dimensionelle.mindspace.v1';
const STORAGE_V2_KEY = 'dimensionelle.mindspace.library.v2';
const DEFAULT_DATABASES = ['Brand', 'Bodies', 'Prototypes', 'Collection', 'Research', 'Materials'];
const VALID_MODES = ['page', 'item', 'related', 'section'];
const VALID_LAYOUTS = ['mindmap', 'right', 'org', 'outline'];
const VALID_CURVES = ['curved', 'straight', 'elbow', 'wave', 'loop'];
const VALID_PATTERNS = ['solid', 'dashed', 'dotted'];
const VALID_ARROWS = ['none', 'arrow', 'open-arrow', 'dot'];
const VALID_CANVAS_THEMES = ['dots', 'grid', 'ruled', 'cream', 'sky', 'clean', 'chalk', 'midnight'];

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
  borderWidth: 1.5,
  shape: 'rounded',
  shadow: 'none',
  shadowColor: '#0f1115',
  checkStyle: 'square',
  checkEffect: 'none',
  checkColor: '',
  bulletStyle: 'disc',
  bulletColor: '',
  numberStyle: 'decimal',
  numberColor: '',
  badgeMode: 'none',
  badgeStyle: 'corner',
  badgePos: 'auto',
  badgePrefix: 'STEP',
  icon: 'none',
  iconPos: 'inline',
  iconStyle: 'line',
  textTint: 'auto',
  headerStyle: 'none',
  headerPos: 'auto',
  progressMode: 'none',
  widgetColor: ''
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
  const fill = cleanHex(src.fill, DEFAULT_SETTINGS.fill);
  const borderColor = src.borderColor === '' ? '' : cleanHex(src.borderColor, DEFAULT_SETTINGS.borderColor);
  const borderStyle = VALID_BORDER_STYLES.includes(src.borderStyle) ? src.borderStyle : DEFAULT_SETTINGS.borderStyle;
  const bwNum = Number(src.borderWidth);
  const borderWidth = Number.isFinite(bwNum) ? Math.min(3, Math.max(1, bwNum)) : DEFAULT_SETTINGS.borderWidth;
  const shape = VALID_SHAPES.includes(src.shape) ? src.shape : DEFAULT_SETTINGS.shape;
  const shadow = VALID_SHADOWS.includes(src.shadow) ? src.shadow : DEFAULT_SETTINGS.shadow;
  const shadowColor = cleanHex(src.shadowColor, DEFAULT_SETTINGS.shadowColor);
  const checkStyle = VALID_CHECK_STYLES.includes(src.checkStyle) ? src.checkStyle : DEFAULT_SETTINGS.checkStyle;
  const checkEffect = VALID_CHECK_EFFECTS.includes(src.checkEffect) ? src.checkEffect : DEFAULT_SETTINGS.checkEffect;
  const checkColor = src.checkColor === '' ? '' : cleanHex(src.checkColor, DEFAULT_SETTINGS.checkColor);
  const bulletStyle = VALID_BULLET_STYLES.includes(src.bulletStyle) ? src.bulletStyle : DEFAULT_SETTINGS.bulletStyle;
  const bulletColor = src.bulletColor === '' ? '' : cleanHex(src.bulletColor, DEFAULT_SETTINGS.bulletColor);
  const numberStyle = VALID_NUMBER_STYLES.includes(src.numberStyle) ? src.numberStyle : DEFAULT_SETTINGS.numberStyle;
  const numberColor = src.numberColor === '' ? '' : cleanHex(src.numberColor, DEFAULT_SETTINGS.numberColor);
  const badgeMode = VALID_BADGE_MODES.includes(src.badgeMode) ? src.badgeMode : DEFAULT_SETTINGS.badgeMode;
  const badgeStyle = VALID_BADGE_STYLES.includes(src.badgeStyle) ? src.badgeStyle : DEFAULT_SETTINGS.badgeStyle;
  const badgePos = VALID_BADGE_POS.includes(src.badgePos) ? src.badgePos : DEFAULT_SETTINGS.badgePos;
  const badgePrefix = typeof src.badgePrefix === 'string' ? src.badgePrefix.trim().slice(0, 14).toUpperCase() : DEFAULT_SETTINGS.badgePrefix;
  const icon = VALID_ICONS.includes(src.icon) ? src.icon : DEFAULT_SETTINGS.icon;
  const iconPos = VALID_ICON_POS.includes(src.iconPos) ? src.iconPos : DEFAULT_SETTINGS.iconPos;
  const iconStyle = VALID_ICON_STYLES.includes(src.iconStyle) ? src.iconStyle : DEFAULT_SETTINGS.iconStyle;
  const textTint = VALID_TEXT_TINTS.includes(src.textTint) ? src.textTint : DEFAULT_SETTINGS.textTint;
  const headerStyle = VALID_HEADER_STYLES.includes(src.headerStyle) ? src.headerStyle : DEFAULT_SETTINGS.headerStyle;
  const headerPos = VALID_HEADER_POS.includes(src.headerPos) ? src.headerPos : DEFAULT_SETTINGS.headerPos;
  const progressMode = VALID_PROGRESS_MODES.includes(src.progressMode) ? src.progressMode : DEFAULT_SETTINGS.progressMode;
  const widgetColor = src.widgetColor === '' ? '' : cleanHex(src.widgetColor, DEFAULT_SETTINGS.widgetColor);
  return { layout, curve, pattern, arrow, lineColor, width, canvasTheme, font, size, bold, fontWeight, italic, underline, strike, textColor, letterSpacing, lineHeight, textTransform, cardPadding, align, fill, borderColor, borderStyle, borderWidth, shape, shadow, shadowColor, checkStyle, checkEffect, checkColor, bulletStyle, bulletColor, numberStyle, numberColor, badgeMode, badgeStyle, badgePos, badgePrefix, icon, iconPos, iconStyle, textTint, headerStyle, headerPos, progressMode, widgetColor };
}

function parseVideoEmbedUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return null;
  if (/^data:video\//i.test(url) || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)) {
    return { embedUrl: url, isDirectVideo: true };
  }
  const ytMatch = /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i.exec(url);
  if (ytMatch) {
    return { embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`, isDirectVideo: false };
  }
  const vmMatch = /vimeo\.com\/(?:video\/)?(\d{6,12})/i.exec(url);
  if (vmMatch) {
    return { embedUrl: `https://player.vimeo.com/video/${vmMatch[1]}`, isDirectVideo: false };
  }
  if (/^https?:\/\//i.test(url)) {
    return { embedUrl: url, isDirectVideo: false };
  }
  return null;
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
        return Number.isFinite(h) && h >= 18 ? Math.min(180, Math.round(h)) : null;
      })
    : rows.map(() => null);
  const out = { rows, colWidths, rowHeights };
  if (rawTbl.style === 'schedule' || rawTbl.style === 'ledger') out.style = rawTbl.style;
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
  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(s) || /^https?:\/\//i.test(s) || s.startsWith('/')) {
    return s;
  }
  return '';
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
  if (typeof n.capLabel === 'string') n.capLabel = n.capLabel.slice(0, 32);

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
        if (typeof rawBlk.blockBg === 'string') cleanImg.blockBg = rawBlk.blockBg === '' || rawBlk.blockBg === 'glass' ? rawBlk.blockBg : cleanHex(rawBlk.blockBg, '');
        if (['none', 'subtle', 'ink', 'solid', 'dashed'].includes(rawBlk.blockBorder)) cleanImg.blockBorder = rawBlk.blockBorder;
        if (typeof rawBlk.blockBorderColor === 'string') cleanImg.blockBorderColor = rawBlk.blockBorderColor === '' ? '' : cleanHex(rawBlk.blockBorderColor, '');
        if (['sharp', 'soft', 'round', 'pill'].includes(rawBlk.blockRadius)) cleanImg.blockRadius = rawBlk.blockRadius;
        cleanBlocks.push(cleanImg);
      } else if (rawBlk.kind === 'video') {
        const parsed = rawBlk.url ? parseVideoEmbedUrl(rawBlk.url) : null;
        cleanBlocks.push({
          id: bid,
          kind: 'video',
          url: typeof rawBlk.url === 'string' ? rawBlk.url : '',
          embedUrl: parsed ? parsed.embedUrl : (typeof rawBlk.embedUrl === 'string' ? rawBlk.embedUrl : ''),
          isDirectVideo: parsed ? parsed.isDirectVideo : Boolean(rawBlk.isDirectVideo),
          height: Number.isFinite(Number(rawBlk.height)) ? Math.max(76, Math.min(340, Math.round(Number(rawBlk.height)))) : 132
        });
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
        if (VALID_BULLET_STYLES.includes(rawBlk.bulletStyle)) cleanBlk.bulletStyle = rawBlk.bulletStyle;
        if (typeof rawBlk.bulletColor === 'string') cleanBlk.bulletColor = rawBlk.bulletColor === '' ? '' : cleanHex(rawBlk.bulletColor, '');
        if (VALID_NUMBER_STYLES.includes(rawBlk.numberStyle)) cleanBlk.numberStyle = rawBlk.numberStyle;
        if (typeof rawBlk.numberColor === 'string') cleanBlk.numberColor = rawBlk.numberColor === '' ? '' : cleanHex(rawBlk.numberColor, '');
        if (typeof rawBlk.blockBg === 'string') cleanBlk.blockBg = rawBlk.blockBg === '' || rawBlk.blockBg === 'glass' ? rawBlk.blockBg : cleanHex(rawBlk.blockBg, '');
        if (['none', 'subtle', 'ink', 'solid', 'dashed'].includes(rawBlk.blockBorder)) cleanBlk.blockBorder = rawBlk.blockBorder;
        if (typeof rawBlk.blockBorderColor === 'string') cleanBlk.blockBorderColor = rawBlk.blockBorderColor === '' ? '' : cleanHex(rawBlk.blockBorderColor, '');
        if (['sharp', 'soft', 'round', 'pill'].includes(rawBlk.blockRadius)) cleanBlk.blockRadius = rawBlk.blockRadius;
        if (['none', 'dotgrid', 'graph', 'ruled'].includes(rawBlk.blockPattern)) cleanBlk.blockPattern = rawBlk.blockPattern;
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
        if (VALID_BULLET_STYLES.includes(rawBlk.bulletStyle)) cleanCtr.bulletStyle = rawBlk.bulletStyle;
        if (typeof rawBlk.bulletColor === 'string') cleanCtr.bulletColor = rawBlk.bulletColor === '' ? '' : cleanHex(rawBlk.bulletColor, '');
        if (VALID_NUMBER_STYLES.includes(rawBlk.numberStyle)) cleanCtr.numberStyle = rawBlk.numberStyle;
        if (typeof rawBlk.numberColor === 'string') cleanCtr.numberColor = rawBlk.numberColor === '' ? '' : cleanHex(rawBlk.numberColor, '');
        if (typeof rawBlk.blockBg === 'string') cleanCtr.blockBg = rawBlk.blockBg === '' || rawBlk.blockBg === 'glass' ? rawBlk.blockBg : cleanHex(rawBlk.blockBg, '');
        if (['none', 'subtle', 'ink', 'solid', 'dashed'].includes(rawBlk.blockBorder)) cleanCtr.blockBorder = rawBlk.blockBorder;
        if (typeof rawBlk.blockBorderColor === 'string') cleanCtr.blockBorderColor = rawBlk.blockBorderColor === '' ? '' : cleanHex(rawBlk.blockBorderColor, '');
        if (['sharp', 'soft', 'round', 'pill'].includes(rawBlk.blockRadius)) cleanCtr.blockRadius = rawBlk.blockRadius;
        if (['none', 'dotgrid', 'graph', 'ruled'].includes(rawBlk.blockPattern)) cleanCtr.blockPattern = rawBlk.blockPattern;
        if (['none', 'compact', 'normal', 'spacious'].includes(rawBlk.containerPad)) cleanCtr.containerPad = rawBlk.containerPad;
        if (['default', 'hidden', 'bar', 'num-cell'].includes(rawBlk.containerHeader)) cleanCtr.containerHeader = rawBlk.containerHeader;
        if (rawBlk.containerDividers === true) cleanCtr.containerDividers = true;
        if (typeof rawBlk.containerBadge === 'string') cleanCtr.containerBadge = rawBlk.containerBadge.slice(0, 6);
        if (typeof rawBlk.containerAccent === 'string') cleanCtr.containerAccent = rawBlk.containerAccent === '' ? '' : cleanHex(rawBlk.containerAccent, '');
        if (rawBlk.locked === true) cleanCtr.locked = true;
        cleanBlocks.push(cleanCtr);
      } else if (rawBlk.kind === 'widget') {
        const wType = [
          'monthly-30', 'weekly-pills', 'meal-plan', 'star-rating', 'time-clocks',
          'cred-fields', 'review-sheet', 'series-watch', 'top-goals', 'week-planner', 'story-card'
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
      }
    }
    if (cleanBlocks.length) n.blocks = cleanBlocks;
    else delete n.blocks;
  } else if (n.blocks !== undefined) {
    delete n.blocks;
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
  organizeBullets(n);
  return n;
}

function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return 'n_' + crypto.randomUUID().slice(0, 8);
  return 'n_' + Math.random().toString(36).slice(2, 10);
}

// Use lexical let bindings so state variables like `history` cleanly shadow browser window.* globals
let library = { activeId: 'map_sample', maps: [] };
let nodes = structuredClone(seed).map(normalizeNode);
let settings = cleanSettings(DEFAULT_SETTINGS);
let positions = {};
let measuredHeights = {};
let previewHoverHeights = {};
let renderedPositions = {};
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
let fontTargetContext = null; // { mode: 'selection' | 'caret' | 'card' | 'map' | 'browse', range, host, cardId }
let lastEditableCaret = null; // continuously tracks active caret/selection inside contenteditable hosts
let editingNodeId = null;
let editingSubtitle = false;
let editingNoteId = null;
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

function makeBlankMap(name) {
  return {
    id: uid(),
    name: name || 'Untitled map',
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

function makeSampleMap(name) {
  return {
    id: uid(),
    name: name || 'Dimensionelle',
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
        const validMaps = parsed.maps.filter(m => m && valid(m.nodes));
        if (validMaps.length) {
          library = {
            activeId: validMaps.some(m => m.id === parsed.activeId) ? parsed.activeId : validMaps[0].id,
            maps: validMaps.map(m => ({
              id: String(m.id || uid()),
              name: String(m.name || 'Untitled map'),
              updatedAt: Number(m.updatedAt) || Date.now(),
              settings: cleanSettings(m.settings),
              nodes: m.nodes.map(normalizeNode)
            }))
          };
          activateMap(library.activeId, false);
          return;
        }
      }
    }
    const rawV1 = localStorage.getItem(STORAGE_V1_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      const v1Nodes = Array.isArray(parsedV1) ? parsedV1 : (parsedV1 && parsedV1.nodes);
      if (valid(v1Nodes)) {
        const migrated = {
          id: 'map_v1_migrated',
          name: (v1Nodes.find(n => n.parent === null) || {}).title || 'Migrated map',
          updatedAt: Date.now(),
          settings: cleanSettings(parsedV1 && parsedV1.settings),
          nodes: v1Nodes.map(normalizeNode)
        };
        library = { activeId: migrated.id, maps: [migrated] };
        activateMap(migrated.id, false);
        return;
      }
    }
  } catch (_) {}

  const initial = {
    id: 'map_sample',
    name: 'Dimensionelle',
    updatedAt: Date.now(),
    settings: cleanSettings(DEFAULT_SETTINGS),
    nodes: initSampleForViewport(seed)
  };
  library = { activeId: initial.id, maps: [initial] };
  nodes = structuredClone(initial.nodes);
  settings = cleanSettings(initial.settings);
}

function activeMap() {
  return library.maps.find(m => m.id === library.activeId) || library.maps[0];
}

function activateMap(mapId, shouldRender = true) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) {
    closeComponentCreator({ silent: true, skipRender: true });
  }
  const m = library.maps.find(item => item.id === mapId);
  if (!m) return;
  library.activeId = m.id;
  nodes = structuredClone(m.nodes).map(normalizeNode);
  settings = cleanSettings(m.settings);
  history = [];
  future = [];
  clearSelection();
  editingNodeId = null;
  editingSubtitle = false;
  editingNoteId = null;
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

function valid(list) {
  if (!Array.isArray(list) || list.length === 0) return false;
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
  if (roots !== 1) return false;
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

function effectiveStyle(n) {
  const st = (n && n.style) || {};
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
    fill: cleanHex(st.fill, settings.fill),
    borderColor: st.borderColor === '' ? '' : cleanHex(st.borderColor, settings.borderColor),
    borderStyle: VALID_BORDER_STYLES.includes(st.borderStyle) ? st.borderStyle : settings.borderStyle,
    borderWidth: hasBw ? Math.min(3, Math.max(1, Number(st.borderWidth))) : settings.borderWidth,
    shape: VALID_SHAPES.includes(st.shape) ? st.shape : settings.shape,
    shadow: VALID_SHADOWS.includes(st.shadow) ? st.shadow : settings.shadow,
    shadowColor: cleanHex(st.shadowColor, settings.shadowColor),
    checkStyle: VALID_CHECK_STYLES.includes(st.checkStyle) ? st.checkStyle : settings.checkStyle,
    checkEffect: VALID_CHECK_EFFECTS.includes(st.checkEffect) ? st.checkEffect : settings.checkEffect,
    checkColor: st.checkColor === '' ? '' : cleanHex(st.checkColor, settings.checkColor),
    bulletStyle: VALID_BULLET_STYLES.includes(st.bulletStyle) ? st.bulletStyle : (settings.bulletStyle || 'disc'),
    bulletColor: st.bulletColor === '' ? '' : cleanHex(st.bulletColor, settings.bulletColor || ''),
    numberStyle: VALID_NUMBER_STYLES.includes(st.numberStyle) ? st.numberStyle : (settings.numberStyle || 'decimal'),
    numberColor: st.numberColor === '' ? '' : cleanHex(st.numberColor, settings.numberColor || ''),
    badgeMode: VALID_BADGE_MODES.includes(st.badgeMode) ? st.badgeMode : settings.badgeMode,
    badgeStyle: VALID_BADGE_STYLES.includes(st.badgeStyle) ? st.badgeStyle : settings.badgeStyle,
    badgePos: VALID_BADGE_POS.includes(st.badgePos) ? st.badgePos : settings.badgePos,
    badgePrefix: typeof st.badgePrefix === 'string' ? st.badgePrefix.trim().slice(0, 14).toUpperCase() : (typeof settings.badgePrefix === 'string' ? settings.badgePrefix : 'STEP'),
    icon: VALID_ICONS.includes(st.icon) ? st.icon : settings.icon,
    iconPos: VALID_ICON_POS.includes(st.iconPos) ? st.iconPos : settings.iconPos,
    iconStyle: VALID_ICON_STYLES.includes(st.iconStyle) ? st.iconStyle : settings.iconStyle,
    textTint: VALID_TEXT_TINTS.includes(st.textTint) ? st.textTint : settings.textTint,
    headerStyle: VALID_HEADER_STYLES.includes(st.headerStyle) ? st.headerStyle : settings.headerStyle,
    headerPos: VALID_HEADER_POS.includes(st.headerPos) ? st.headerPos : settings.headerPos,
    progressMode: VALID_PROGRESS_MODES.includes(st.progressMode) ? st.progressMode : settings.progressMode,
    widgetColor: st.widgetColor === '' ? '' : cleanHex(st.widgetColor, settings.widgetColor),
    progressVal: st.progressVal !== undefined && st.progressVal !== null && Number.isFinite(pvRaw) ? Math.min(100, Math.max(0, Math.round(pvRaw))) : null,
    ratingVal: st.ratingVal !== undefined && st.ratingVal !== null && Number.isFinite(rvRaw) ? Math.min(5, Math.max(0, Math.round(rvRaw))) : 3,
    customWidth: Number.isFinite(cwRaw) && cwRaw > 0 ? Math.min(560, Math.max(120, Math.round(cwRaw))) : null,
    customHeight: Number.isFinite(chRaw) && chRaw > 0 ? Math.min(680, Math.max(44, Math.round(chRaw))) : null
  };
}


function nodeSize(n) {
  if (!n) return { width: 170, height: 48 };
  const isRoot = n.parent === null && !n._studioCard;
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
    if (hasTable) {
      const cols = n.table.rows[0] ? n.table.rows[0].length : 2;
      width = Math.max(width, Math.min(360, cols * 86 + 44));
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
        }
      }
    }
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
  const titleLines = Math.max(1, Math.ceil((n.title || '').length / titleCharsPerLine));
  let minHeight = 24 + titleLines * Math.round(st.size * 1.4) + overhangVertH + duotoneVertH;
  if (n.subtitle) minHeight += 20;
  if (contentLines > 0) {
    minHeight += 6 + contentLines * (hasWideNumBadge ? 15.5 : 19);
  }
  if (overhangPos === 'left-spine' || overhangPos === 'right-spine') minHeight = Math.max(minHeight, 92);
  else if (overhangSideW > 0) minHeight = Math.max(minHeight, 76);
  if (duotonePos === 'left-spine' || duotonePos === 'right-spine') minHeight = Math.max(minHeight, 102);
  else if (duotoneSideW > 0) minHeight = Math.max(minHeight, 78);
  if (hasTable) {
    const rowH = n.table.rows.reduce((sum, _, idx) => sum + ((n.table.rowHeights && n.table.rowHeights[idx]) || 26), 0);
    minHeight += (n.table.style === 'schedule' ? 2 : 28) + rowH;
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
      else if (blk.kind === 'container') minHeight += blk.collapsed ? 36 : 74;
      else if (blk.kind === 'table' && blk.table && blk.table.rows) minHeight += 28 + blk.table.rows.length * 26;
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
      }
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
  history.push(snapshot || { nodes: structuredClone(nodes), settings: structuredClone(settings) });
  if (history.length > 80) history.shift();
  future = [];
}

function undo() {
  if (!history.length) return false;
  const fromPositions = structuredClone(renderedPositions);
  const prevIds = new Set(nodes.map(n => n.id));
  future.push({ nodes: structuredClone(nodes), settings: structuredClone(settings) });
  const prev = history.pop();
  nodes = structuredClone(prev.nodes).map(normalizeNode);
  settings = cleanSettings(prev.settings);
  setSelection(activeSelectedIds());
  measuredHeights = {};
  layout();
  persist();
  const enteredIds = nodes.filter(n => !prevIds.has(n.id)).map(n => n.id);
  render({ branchTransition: { fromPositions, enteredIds, kind: enteredIds.length ? 'unfold' : 'reflow', duration: 290 } });
  toast('Undid last change');
  return true;
}

function redo() {
  if (!future.length) return false;
  const fromPositions = structuredClone(renderedPositions);
  const prevIds = new Set(nodes.map(n => n.id));
  history.push({ nodes: structuredClone(nodes), settings: structuredClone(settings) });
  const next = future.pop();
  nodes = structuredClone(next.nodes).map(normalizeNode);
  settings = cleanSettings(next.settings);
  setSelection(activeSelectedIds());
  measuredHeights = {};
  layout();
  persist();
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
  return next;
}

function reorderNode(dragId, targetId, mode) {
  const next = applyNodeDrop(structuredClone(nodes), dragId, targetId, mode);
  if (!next) return false;
  pushHistory();
  nodes = next;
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

  if (reducedMotion || typeof requestAnimationFrame !== 'function') {
    cancelDragAnim();
    if (edgesEl) edgesEl.innerHTML = edgesMarkup(positions, dragInfo);
    for (const [id, pos] of Object.entries(positions)) {
      const el = elMap[id];
      if (el && el.style) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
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
      }
    }

    renderedPositions = framePos;
    if (edgesEl) edgesEl.innerHTML = edgesMarkup(framePos, dragInfo);

    if (rawT < 1) {
      dragAnimFrame = requestAnimationFrame(step);
    } else {
      dragAnimFrame = 0;
      renderedPositions = structuredClone(targetSnapshot);
      for (const el of Object.values(elMap)) {
        if (el && el.classList) el.classList.remove('is-dragging-raf');
      }
    }
  }

  dragAnimFrame = requestAnimationFrame(step);
}

function previewNodeDrop(dragInfo, target) {
  if (!dragInfo) return;
  if (!target) {
    if (dragInfo.previewKey !== '') {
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
    nodes = candidate;
    dragInfo.previewKey = key;
    dragInfo.previewTarget = target;
    layout();
    applyPreviewTransforms(dragInfo);
  } else {
    nodes = structuredClone(dragInfo.originalNodes);
    dragInfo.previewKey = '';
    dragInfo.previewTarget = null;
    layout();
    applyPreviewTransforms(dragInfo);
  }
}

function finishNodeDrag(dragInfo, cancel = false) {
  cancelDragAnim();
  if (!dragInfo) return false;
  if (cancel || !dragInfo.previewTarget) {
    nodes = structuredClone(dragInfo.originalNodes);
    dragInfo.previewKey = '';
    dragInfo.previewTarget = null;
    layout();
    render();
    return false;
  }
  const changed = JSON.stringify(nodes) !== dragInfo.originalJSON;
  if (changed) {
    pushHistory({ nodes: structuredClone(dragInfo.originalNodes), settings: structuredClone(settings) });
    persist();
    layout();
    render();
    return true;
  }
  nodes = structuredClone(dragInfo.originalNodes);
  layout();
  render();
  return false;
}

function persist() {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return;
  try {
    const m = activeMap();
    if (m) {
      m.nodes = structuredClone(nodes);
      m.settings = cleanSettings(settings);
      m.updatedAt = Date.now();
    }
    if (localStorage && typeof localStorage.setItem === 'function') {
      localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(library));
    }
  } catch (_) {}
}

let toastTimer = null;
function toast(message) {
  const el = $('#toast');
  if (!el || !el.classList) return;
  el.textContent = message;
  el.classList.add('show');
  if (typeof clearTimeout === 'function' && toastTimer) clearTimeout(toastTimer);
  if (typeof setTimeout === 'function') {
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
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
  const allowedTags = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'mark', 'span', 'font']);
  return raw.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (match, tagName, attrs) => {
    const tag = String(tagName || '').toLowerCase();
    if (!allowedTags.has(tag)) return '';
    if (match.startsWith('</')) return tag === 'font' ? '</span>' : `</${tag}>`;
    if (tag === 'span' || tag === 'font') {
      const styleParts = [];
      const styleMatch = /style\s*=\s*"([^"]*)"/i.exec(attrs || '') || /style\s*=\s*'([^']*)'/i.exec(attrs || '');
      if (styleMatch) {
        styleMatch[1].split(';').forEach(decl => {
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
  const touchesOutlineVisual = ('borderColor' in normalizedPatch || 'borderWidth' in normalizedPatch) && !('borderStyle' in normalizedPatch);
  if (targetScope === 'map') {
    const nextPatch = { ...normalizedPatch };
    if (touchesOutlineVisual && settings.borderStyle === 'none') {
      nextPatch.borderStyle = 'solid';
    }
    settings = cleanSettings({ ...settings, ...nextPatch });
    nodes.forEach(n => {
      if (!n.style) return;
      for (const k of Object.keys(nextPatch)) delete n.style[k];
      if (touchesOutlineVisual && n.style.borderStyle === 'none') {
        delete n.style.borderStyle;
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
    targetMap.forEach(t => {
      const curSt = effectiveStyle(t);
      const nodePatch = { ...normalizedPatch };
      if (touchesOutlineVisual && curSt.borderStyle === 'none') {
        nodePatch.borderStyle = 'solid';
      }
      if ('fill' in nodePatch && !('textColor' in nodePatch) && curSt.textColor && (isDarkHex(curSt.textColor) === isDarkHex(nodePatch.fill) || contrastRatioHex(curSt.textColor, nodePatch.fill) < 2.8)) {
        nodePatch.textColor = '';
      }
      t.style = { ...(t.style || {}), ...nodePatch };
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

function addChild(parentId) {
  if (typeof isComponentCreatorOpen === 'function' && isComponentCreatorOpen()) return;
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
  const sib = node(siblingId);
  if (!sib || sib.parent === null) {
    addChild(sib ? sib.id : rootNode().id);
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

function deleteNode(id) {
  const selList = activeSelectedIds();
  if (selList.length > 1 && (!id || selList.includes(id))) {
    const deletable = selList.map(nid => node(nid)).filter(n => n && n.parent !== null);
    if (!deletable.length) return;
    const fromPositions = structuredClone(renderedPositions);
    pushHistory();
    const toRemove = new Set();
    deletable.forEach(n => {
      toRemove.add(n.id);
      descendants(n.id).forEach(d => toRemove.add(d.id));
    });
    nodes = nodes.filter(n => !toRemove.has(n.id));
    clearSelection();
    editingNodeId = null;
    editingNoteId = null;
    layout();
    persist();
    render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 280 } });
    toast(`Deleted ${deletable.length} cards`);
    return;
  }
  const target = node(id);
  if (!target || target.parent === null) return;
  const fromPositions = structuredClone(renderedPositions);
  pushHistory();
  const toRemove = new Set([id, ...descendants(id).map(d => d.id)]);
  const fallback = target.parent;
  nodes = nodes.filter(n => !toRemove.has(n.id));
  const nextId = node(fallback) ? fallback : rootNode().id;
  setSelection(nextId ? [nextId] : [], nextId);
  editingNodeId = null;
  editingNoteId = null;
  layout();
  persist();
  render({ branchTransition: { fromPositions, enteredIds: [], kind: 'reflow', duration: 280 } });
  toast('Deleted node');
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

  const palette = theme.branchPalette || [];
  nodes.forEach(n => {
    const prev = n.style || {};
    const preserved = {};
    if (prev.customWidth) preserved.customWidth = prev.customWidth;
    if (prev.customHeight) preserved.customHeight = prev.customHeight;
    if (typeof prev.progressVal === 'number') preserved.progressVal = prev.progressVal;
    if (typeof prev.ratingVal === 'number') preserved.ratingVal = prev.ratingVal;
    if (prev.icon && prev.icon !== 'none') preserved.icon = prev.icon;

    if (n.parent === null) {
      n.style = { ...preserved, ...(theme.rootStyle || {}) };
    } else if (palette.length) {
      const bIdx = topBranchIdxById.has(n.id) ? topBranchIdxById.get(n.id) : 0;
      const pal = palette[bIdx % palette.length];
      const isDepth1 = root && n.parent === root.id;
      if (isDepth1) {
        const nextSt = { ...preserved };
        if (pal.shape) nextSt.shape = pal.shape;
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
  if (!valid(newNodes)) return null;
  const created = {
    id: uid(),
    name: tpl.mapName || tpl.name,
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
  if (st.badgeStyle === 'overhang') {
    nextStyle.badgeStyle = 'overhang';
  } else if (st.badgeStyle === 'duotone') {
    nextStyle.badgeStyle = 'duotone';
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

function applyHeaderSnap(nodeId, slotId) {
  const target = node(nodeId);
  if (!target) return false;
  const st = effectiveStyle(target);
  const configs = HEADER_SNAP_CONFIGS[st.headerStyle] || HEADER_SNAP_CONFIGS.bar;
  const cfg = configs.find(c => c.id === slotId);
  if (!cfg) return false;
  pushHistory();
  target.style = { ...(target.style || {}), headerPos: cfg.headerPos };
  if (st.headerStyle === 'banner') {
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
  if (blockKind === 'heading') return { id, kind: 'heading', text: '', placeholder: 'Heading…', height: 32, overflow: 'grow' };
  if (blockKind === 'container') return { id, kind: 'container', title: '', flow: 'vertical', collapsed: false, children: [] };
  if (blockKind === 'table') return { id, kind: 'table', table: defaultMiniTable() };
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
        source[field]=k==='head'?'New idea':'';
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
  } else if (action === 'delete-col' && colCount > 1) {
    const cIdx = Math.max(0, Math.min(colCount - 1, Number(payload.col)));
    tbl.rows.forEach(row => row.splice(cIdx, 1));
    const nextCols = colCount - 1;
    tbl.colWidths = Array.from({ length: nextCols }, () => Math.round((100 / nextCols) * 10) / 10);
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
  } else if (action === 'equalize-cols') {
    tbl.colWidths = Array.from({ length: colCount }, () => Math.round((100 / colCount) * 10) / 10);
  } else if (action === 'reset-row-height') {
    tbl.rowHeights = tbl.rowHeights || tbl.rows.map(() => null);
    if (typeof payload.row === 'number') tbl.rowHeights[payload.row] = null;
    else tbl.rowHeights = tbl.rows.map(() => null);
  } else if (action === 'clear-cells' && Array.isArray(payload.cells)) {
    payload.cells.forEach(({ r, c }) => {
      if (tbl.rows[r] && tbl.rows[r][c] !== undefined) tbl.rows[r][c] = '';
    });
  } else if (action === 'remove') {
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

function removeCardCustomBlock(nodeId, blockId) {
  const target = node(nodeId);
  if (!target || !Array.isArray(target.blocks)) return false;
  const blk = target.blocks.find(b => b.id === blockId);
  if (!blk) return false;
  if (isBlockLockedByContainer(target, blockId, true)) {
    toast('Container is locked — unlock it to change layout');
    return false;
  }
  pushHistory();
  const toRemove = new Set([blockId]);
  if (blk.kind === 'container' && blk.textBox) {
    const pending = [...(blk.children || [])];
    while (pending.length) {
      const cid = pending.pop();
      if (toRemove.has(cid)) continue;
      toRemove.add(cid);
      const child = target.blocks.find(b => b.id === cid);
      if (child?.kind === 'container' && Array.isArray(child.children)) pending.push(...child.children);
    }
  } else if (blk.kind === 'container' && Array.isArray(blk.children) && blk.children.length) {
    // If removing a standard container, lift its children safely back to top-level
    target.blockOrder = effectiveBlockOrder(target);
    const cIdx = target.blockOrder.indexOf(blockId);
    if (cIdx >= 0) target.blockOrder.splice(cIdx, 1, ...blk.children);
  }
  target.blocks = target.blocks.filter(b => !toRemove.has(b.id));
  toRemove.forEach(id => {
    detachBlockFromContainersAndRows(target, id);
    if (target.indents) delete target.indents[id];
  });
  if (Array.isArray(target.blockOrder)) target.blockOrder = target.blockOrder.filter(k => !toRemove.has(k));
  if (!target.blocks.length) delete target.blocks;
  normalizeNode(target);
  delete measuredHeights[nodeId];
  layout();
  persist();
  render();
  return true;
}

function fillCardTemplate(n, tpl, paletteIdx = -1) {
    const prev = n.style || {};
    const preserved = {};
    if (prev.customWidth) preserved.customWidth = prev.customWidth;
    if (prev.customHeight) preserved.customHeight = prev.customHeight;
    const styleCopy = structuredClone(tpl.style);
    if (Array.isArray(tpl.siblingPalette) && tpl.siblingPalette.length && paletteIdx >= 0) {
      const swatch = tpl.siblingPalette[paletteIdx % tpl.siblingPalette.length];
      if (swatch) Object.assign(styleCopy, swatch);
    }
    n.style = { ...preserved, ...styleCopy };
    if (tpl.capLabel) n.capLabel = tpl.capLabel;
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
    normalizeNode(n);
}

function applyCardTemplate(targetIds, templateId) {
  const tpl = CARD_TEMPLATES.find(t => t.id === templateId);
  if (!tpl) return false;
  const ids = (Array.isArray(targetIds) && targetIds.length ? targetIds : activeSelectedIds())
    .filter(id => Boolean(node(id)));
  const finalIds = ids.length ? ids : (rootNode() ? [rootNode().id] : []);
  if (!finalIds.length) return false;
  pushHistory();
  finalIds.forEach((id, selIdx) => {
    const n = node(id);
    if (!n) return;
    let palIdx = -1;
    if (Array.isArray(tpl.siblingPalette) && tpl.siblingPalette.length) {
      if (finalIds.length > 1) {
        palIdx = selIdx;
      } else if (n.parent !== null) {
        const sibs = children(n.parent);
        const hasStyledSib = sibs.some(s => s.id !== n.id && s.style && s.style.badgeStyle === tpl.style.badgeStyle);
        palIdx = hasStyledSib ? Math.max(0, sibs.findIndex(s => s.id === n.id)) : 0;
      } else {
        palIdx = 0;
      }
    }
    fillCardTemplate(n, tpl, palIdx);
    delete measuredHeights[id];
  });
  layout();
  persist();
  render();
  toast(`Applied "${tpl.name}" card template`);
  return true;
}

function insertCardItem(target, spec, dropBlockIndex, preview = false) {
  target.style = target.style || {};
  let insertedBlockKey = null;

  if (spec.kind === 'progress') {
    target.style.progressMode = spec.value;
    if (spec.value === 'dots' && typeof target.style.ratingVal !== 'number') target.style.ratingVal = 3;
    if ((spec.value === 'bar' || spec.value === 'ring') && typeof target.style.progressVal !== 'number') target.style.progressVal = 65;
    insertedBlockKey = 'widget';
  } else if (spec.kind === 'table') {
    const tableObj = spec.value === 'schedule'
      ? {
          style: 'schedule',
          rows: [['MON', ''], ['TUE', ''], ['WED', ''], ['THU', ''], ['FRI', ''], ['SAT', ''], ['SUN', '']],
          colWidths: [24, 76],
          rowHeights: [36, 36, 36, 36, 36, 36, 36]
        }
      : (spec.value === 'ledger'
        ? {
            style: 'ledger',
            rows: [['ITEM', 'DATE', 'PRICE'], ['', '', ''], ['', '', ''], ['TOTAL', '', '$0.00']],
            colWidths: [50, 24, 26],
            rowHeights: [22, 22, 22, 24]
          }
        : defaultMiniTable());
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
  } else if (spec.kind === 'custom-block' && spec.blockKind) {
    const blk = createCustomBlockObj(spec.blockKind);
    target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
    target.blocks.push(blk);
    insertedBlockKey = blk.id;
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
    const leftBlk = createCustomBlockObj('textbox');
    leftBlk.placeholder = 'Column 1…';
    const rightBlk = createCustomBlockObj('textbox');
    rightBlk.placeholder = 'Column 2…';
    target.blocks = Array.isArray(target.blocks) ? target.blocks : [];
    target.blocks.push(leftBlk, rightBlk);
    const rowId = 'row_' + Math.random().toString(36).slice(2, 8);
    target.rows = Array.isArray(target.rows) ? target.rows : [];
    target.rows.push({ id: rowId, cols: [{ keys: [leftBlk.id], weight: 1 }, { keys: [rightBlk.id], weight: 1 }] });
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
    if (spec.value === 'chevron-bracket' && !target.style.borderColor) {
      target.style.borderColor = '#2b2f36';
      target.style.borderWidth = 1.5;
      target.style.borderStyle = 'solid';
    } else if (spec.value === 'offset-blush') {
      if (!target.style.fill || target.style.fill === '#ffffff') target.style.fill = '#f2d8ce';
      if (!target.style.borderColor) target.style.borderColor = '#574c48';
      if (!target.style.borderWidth) target.style.borderWidth = 1.25;
      target.style.borderStyle = 'solid';
      target.style.shadow = 'none';
    } else if (['ticket', 'folder-clip', 'speech-pop', 'taped-note', 'browser-window', 'stamp'].includes(spec.value)) {
      if (!target.style.borderColor) target.style.borderColor = '#111111';
      if (!target.style.borderWidth) target.style.borderWidth = 2;
      target.style.borderStyle = 'solid';
      if (!target.style.widgetColor) target.style.widgetColor = '#ffe033';
      if (spec.value !== 'taped-note' && (!target.style.shadow || target.style.shadow === 'none')) {
        target.style.shadow = 'offset';
        target.style.shadowColor = spec.value === 'browser-window' ? '#111111' : '#ffe033';
      }
    } else if (['washi-box', 'sparkle-cloud', 'scallop-box', 'double-frame', 'pin-banner', 'corner-bracket'].includes(spec.value)) {
      if (!target.style.borderColor) target.style.borderColor = '#262522';
      if (!target.style.borderWidth) target.style.borderWidth = 1.7;
      target.style.borderStyle = 'solid';
      target.style.shadow = 'none';
      if (!target.style.widgetColor) target.style.widgetColor = spec.value === 'sparkle-cloud' ? '#ffe08a' : (spec.value === 'double-frame' ? '#d7dce2' : '#f9b8c8');
    } else if (['pastel-ribbon', 'bow-cloud', 'torn-clip', 'washi-curl', 'flower-stitch', 'wave-hearts', 'filmstrip', 'pastel-ticket'].includes(spec.value)) {
      if (!target.style.borderColor) target.style.borderColor = '#2b2525';
      if (!target.style.borderWidth) target.style.borderWidth = 1.5;
      target.style.borderStyle = 'solid';
      target.style.shadow = 'none';
      if (spec.value === 'pastel-ribbon' && (!target.style.fill || target.style.fill === '#ffffff')) target.style.fill = '#fce3ea';
      if (!target.style.widgetColor) target.style.widgetColor = spec.value === 'washi-curl' ? '#cbbbe8' : '#f8b4c9';
    } else if (spec.value === 'doodle-offset') {
      if (!target.style.borderColor) target.style.borderColor = '#111111';
      target.style.borderWidth = 2.3;
      target.style.borderStyle = 'solid';
      target.style.shadow = 'none';
      if (!target.style.widgetColor) target.style.widgetColor = '#e6d7c8';
    } else if (spec.value === 'idea-bulb') {
      if (!target.style.borderColor) target.style.borderColor = '#111111';
      target.style.borderWidth = 2;
      target.style.borderStyle = 'solid';
      target.style.shadow = 'none';
    } else if (spec.value === 'dotted-pill') {
      if (!target.style.borderColor) target.style.borderColor = '#111111';
      target.style.borderWidth = 2.2;
      target.style.borderStyle = 'solid';
      target.style.shadow = 'none';
      if (!target.style.widgetColor) target.style.widgetColor = '#ffc36e';
    } else if (spec.value === 'arc-info') {
      if (!target.style.borderColor) target.style.borderColor = '#161616';
      target.style.borderWidth = 1.5;
      target.style.borderStyle = 'solid';
      target.style.shadow = 'none';
      if (!target.style.widgetColor) target.style.widgetColor = '#ffd000';
    } else if (spec.value === 'organic-blob') {
      if (!target.style.fill || target.style.fill === '#ffffff') {
        target.style.fill = '#9c6b3b';
        target.style.textColor = '#ffffff';
      }
      target.style.borderColor = '#c9a96e';
      target.style.borderWidth = 1.4;
      target.style.borderStyle = 'solid';
      target.style.shadow = 'none';
    } else if (spec.value === 'scoop-card' || spec.value === 'orbit-circle') {
      target.style.borderColor = '#162447';
      target.style.borderWidth = 1.5;
      target.style.borderStyle = 'solid';
      target.style.shadow = 'none';
      if (!target.style.widgetColor) target.style.widgetColor = '#ffd600';
      if (spec.value === 'scoop-card' && (!target.style.fill || target.style.fill === '#ffffff')) target.style.fill = '#f9f6f0';
    } else if (['geo-hex', 'geo-rect', 'geo-speech'].includes(spec.value)) {
      if (!target.style.fill || target.style.fill === '#ffffff') {
        target.style.fill = '#251842';
        target.style.textColor = '#ffffff';
      }
      target.style.borderStyle = 'none';
      target.style.borderWidth = 0;
      target.style.shadow = 'none';
      if (!target.style.widgetColor) target.style.widgetColor = '#f59e0b';
      target.style.align = 'center';
    } else if (['geo-tri', 'geo-diamond', 'geo-diamond-back'].includes(spec.value)) {
      if (!target.style.fill || target.style.fill === '#ffffff') {
        target.style.fill = '#f6e54a';
        target.style.textColor = '#251842';
      }
      target.style.borderColor = '#251842';
      target.style.borderStyle = 'none';
      target.style.borderWidth = 0;
      target.style.shadow = 'none';
      if (!target.style.widgetColor) target.style.widgetColor = '#251842';
      target.style.align = 'center';
    } else if (spec.value === 'memo-dotgrid' || spec.value === 'memo-graph') {
      target.style.fill = '#f8f9fb';
      target.style.borderColor = '#e2e6ec';
      target.style.borderWidth = 1;
      target.style.borderStyle = 'solid';
      target.style.headerStyle = 'memo-strip';
      target.style.widgetColor = spec.value === 'memo-graph' ? '#6ab499' : '#f38d8c';
    } else if (spec.value === 'clock-card') {
      if (!target.style.fill || target.style.fill === '#ffffff') target.style.fill = '#e4dfd2';
      target.style.borderColor = '#2c2b29';
      target.style.align = 'center';
    } else if (spec.value === 'story-note') {
      if (!target.style.fill || target.style.fill === '#ffffff') target.style.fill = '#fbc295';
      target.style.borderColor = '#2c2b29';
    } else if (spec.value === 'series-spread') {
      target.style.fill = '#fceee9';
      target.style.borderColor = '#2b2b2b';
      target.style.borderStyle = 'none';
      target.style.borderWidth = 0;
      target.style.shadow = 'soft';
    }
  } else if (spec.kind === 'icon') {
    target.style.icon = spec.value || 'none';
    if (spec.iconPos) target.style.iconPos = spec.iconPos;
    if (spec.iconStyle) target.style.iconStyle = spec.iconStyle;
    if (spec.iconPos === 'left-medallion' && !target.style.widgetColor) target.style.widgetColor = '#ffd000';
  } else if (spec.kind === 'text-tint') {
    target.style.textTint = VALID_TEXT_TINTS.includes(spec.value) ? spec.value : 'accent';
    if (!target.style.widgetColor) target.style.widgetColor = spec.value === 'title-accent' ? '#f2994a' : '#d83a52';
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
  if (spec.kind === 'custom-card' && spec.templateId && typeof applyCustomCardTemplate === 'function') {
    return applyCustomCardTemplate([nodeId], spec.templateId);
  }
  pushHistory();
  insertCardItem(target, spec, dropBlockIndex);
  delete measuredHeights[nodeId];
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
  if (st.headerStyle === 'banner') {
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
  const { blocks, rows, blockOrder } = cloneBlocksAndRowsWithFreshIds(d.blocks, d.rows, d.blockOrder);
  target.style = { ...(target.style || {}), ...structuredClone(d.style || {}) };
  if (typeof d.width === 'number' && d.width >= 180) {
    target.style.customWidth = d.width;
  }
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
  target.blockOrder = blockOrder.includes('head') ? blockOrder : ['head', ...blockOrder];
  normalizeNode(target);
  return true;
}

