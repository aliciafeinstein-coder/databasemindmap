/* =========================================================================
   Universal Colour Editing System
   1. Compact Two-Group Hover-Carousel Accordion Pill + Fan-Out Paint-Chip Deck
   2. Instant Eyedropper + Wheel / Spectrum Grid / Sliders Drop-Down Pickers
   3. Compact Multi-Part Simulator + Direct Live-Canvas Swatch Drag-and-Drop
   4. Movable, Resizable PALETTES Window (Browser, Library & Palette Creator)
   5. Movable, Resizable DIGITAL PAINT PALETTE Window (Flexible Snap-to-Grid)
   ========================================================================= */
(() => {
  'use strict';

  const STUDIO_STORAGE_KEY = 'mindmap_color_studio_v1';

  const BUILTIN_PALETTES = [
    {
      id: 'pal_rocky_road',
      name: 'Rocky Road',
      builtin: true,
      colors: ['#f0e8e6', '#f8d5de', '#ebaec0', '#c48a9c', '#bc9c98', '#8e6e68', '#6d5250']
    },
    {
      id: 'pal_pastel_playful',
      name: 'Pastel Playful',
      builtin: true,
      colors: ['#fbd4df', '#f7b7ca', '#c8bbf5', '#adc8f8', '#a6ddf9', '#c2e5be', '#e6da94', '#ecc9a3', '#f3b3a2', '#fa989a']
    },
    {
      id: 'pal_twilight',
      name: 'Twilight',
      builtin: true,
      colors: ['#4d4b52', '#6e6f73', '#8b8e93', '#aebfe6', '#98b3c9', '#85b7d9', '#7b8df7', '#968cb2', '#b8b1bd']
    },
    {
      id: 'pal_class',
      name: 'Class',
      builtin: true,
      colors: ['#4d4b52', '#ffffff', '#c6bec2']
    },
    {
      id: 'pal_matcha',
      name: 'Matcha Studio',
      builtin: true,
      colors: ['#f4f7f1', '#d8e6ce', '#b5cf9d', '#7da26c', '#4f7048', '#2a3d27']
    },
    {
      id: 'pal_terracotta',
      name: 'Terracotta',
      builtin: true,
      colors: ['#f7efe8', '#ecd2be', '#d89b72', '#c06c4b', '#8e4532', '#3f2822']
    },
    {
      id: 'pal_nordic',
      name: 'Nordic Mist',
      builtin: true,
      colors: ['#f4f6f9', '#d6dde6', '#9fb1c7', '#5a7697', '#2c415c', '#151f2e']
    },
    {
      id: 'pal_editorial',
      name: 'Midnight Editorial',
      builtin: true,
      colors: ['#0f1115', '#2b2f3a', '#64748b', '#e2e8f0', '#f8fafc', '#f59e0b']
    }
  ];

  // Smooth curated 12 × 8 colour matrix
  const GRID_ROWS = [
    ['#f8fafc','#e2e8f0','#cbd5e1','#94a3b8','#64748b','#475569','#334155','#1e293b','#0f172a','#18181b','#0a0a0c','#000000'],
    ['#fee2e2','#fecaca','#fca5a5','#f87171','#ef4444','#dc2626','#b91c1c','#991b1b','#7f1d1d','#5c1515','#450a0a','#2b0606'],
    ['#ffedd5','#fed7aa','#fdba74','#fb923c','#f97316','#ea580c','#c2410c','#9a3412','#7c2d12','#5c210e','#431407','#2a0d04'],
    ['#fef9c3','#fef08a','#fde047','#facc15','#eab308','#ca8a04','#a16207','#854d0e','#713f12','#56310e','#422006','#281303'],
    ['#dcfce7','#bbf7d0','#86efac','#4ade80','#22c55e','#16a34a','#15803d','#166534','#14532d','#0e3d21','#052e16','#031d0e'],
    ['#cffafe','#a5f3fc','#67e8f9','#22d3ee','#06b6d4','#0891b2','#0e7490','#155e75','#164e63','#103a4b','#083344','#04202b'],
    ['#dbeafe','#bfdbfe','#93c5fd','#60a5fa','#3b82f6','#2563eb','#1d4ed8','#1e40af','#1e3a8a','#192d6a','#172554','#0d1636'],
    ['#f3e8ff','#e9d5ff','#d8b4fe','#c084fc','#a855f7','#9333ea','#7e22ce','#6b21a8','#581c87','#431466','#3b0764','#24043d']
  ];

  const DEFAULT_PAINT_BOARD_ITEMS = [
    { id: 'pb_wells_1', kind: 'wells', span: 1, colors: ['#5b413d', '#8e6e68', '#c8a696', '#e6d8ce', '#e4e7ec'] },
    { id: 'pb_pal_1', kind: 'palette', span: 3, paletteId: 'pal_rocky_road' },
    { id: 'pb_pal_2', kind: 'palette', span: 3, paletteId: 'pal_pastel_playful' },
    { id: 'pb_pick_1', kind: 'picker', span: 3, pickerType: 'grid' },
    { id: 'pb_favs_1', kind: 'favorites', span: 4 }
  ];

  const DEFAULT_STUDIO_STATE = {
    customPalettes: [],
    favPaletteIds: ['pal_rocky_road', 'pal_pastel_playful', 'pal_class'],
    favColors: ['#8e6e68', '#c48a9c', '#f0e8e6', '#4d4b52', '#7b8df7'],
    recentColors: ['#6d5250', '#c48a9c', '#ebaec0', '#f8d5de'],
    activePaletteId: 'pal_rocky_road',
    stripStyle: 'flush',       // 'flush' | 'spaced' | 'soft'
    group1Mode: 'palettes',    // 'palettes' | 'favourites' | 'recents'
    group2Tool: 'wheel',       // 'eyedropper' | 'wheel' | 'grid' | 'sliders'
    pickerMode: 'wheel',
    tab: 'simulator',
    paintBoardItems: DEFAULT_PAINT_BOARD_ITEMS.map(it => ({ ...it, colors: it.colors ? [...it.colors] : undefined })),
    windows: {
      palettes: { open: false, x: null, y: null, w: 344, h: 468, z: 1330, view: 'browser', libFilter: 'favs' },
      paintBoard: { open: false, x: null, y: null, w: 332, h: null, customW: false, customH: false, z: 1334 }
    }
  };

  let studioData = loadStudioData();
  let topWindowZ = Math.max(1340, studioData.windows.palettes.z || 1330, studioData.windows.paintBoard.z || 1334);

  // DOM Hosts
  let popEl = null;           // #color-studio-popover (Contextual Accordion Pill + In-Place Fan + Picker DD + Part Simulator)
  let palettesWinEl = null;   // #cs-palettes-window (Movable/Resizable Browser + Library + Creator)
  let paintBoardWinEl = null; // #cs-paint-board-window (Movable/Resizable Auto-Sizing Snap-to-Grid Board)

  // Live Accordion & Target State
  let activeTarget = null;
  let activePartKey = '';
  let activeColorHex = '#8e6e68';
  let activeAlpha = 1;
  let activeHsv = hexToHsv('#8e6e68');
  let activeAnchorEl = null;
  let accordionExpanded = false;
  let fanDeckOpen = false;
  let fanDeckIndex = 0;
  let pickerDropdownOpen = false;
  let fanCloseTimer = null;
  let swatchScrollOffset = 0;

  // Vertical 3D Spring Carousel State (mirrors .sel-carousel-drawer physics rotated vertically)
  const vcarStates = new WeakMap();
  const vcarCloseTimers = new WeakMap();
  const vcarOpenTimers = new WeakMap();

  // Palettes Window State
  let paletteSearch = '';
  let creatorDraft = null; // { id, name, colors, editIdx }

  // Paint Board Add-Menu State
  let pbAddMenuOpen = false;

  // Drag Engine State
  let dragBead = null;
  let moduleDrag = null;

  // ---------- Colour Math & Persistence ----------
  function normHex(v, fallback = '') {
    if (typeof v !== 'string') return fallback;
    let s = v.trim().toLowerCase();
    if (/^#[0-9a-f]{3}$/.test(s)) {
      s = `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
    }
    return /^#[0-9a-f]{6}$/.test(s) ? s : fallback;
  }

  function hexToRgb(hex) {
    const h = normHex(hex, '#0f1115').slice(1);
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function rgbToHex(r, g, b) {
    const clamp = n => Math.max(0, Math.min(255, Math.round(n)));
    return '#' + [clamp(r), clamp(g), clamp(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  function hexToHsv(hex) {
    const { r, g, b } = hexToRgb(hex);
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }
    const s = max === 0 ? 0 : d / max;
    return { h, s, v: max };
  }

  function hsvToHex(h, s, v) {
    const hh = ((h % 360) + 360) % 360;
    const ss = Math.max(0, Math.min(1, s));
    const vv = Math.max(0, Math.min(1, v));
    const c = vv * ss;
    const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
    const m = vv - c;
    let r = 0, g = 0, b = 0;
    if (hh < 60) { r = c; g = x; b = 0; }
    else if (hh < 120) { r = x; g = c; b = 0; }
    else if (hh < 180) { r = 0; g = c; b = x; }
    else if (hh < 240) { r = 0; g = x; b = c; }
    else if (hh < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }

  function isLightHex(hex) {
    const { r, g, b } = hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 176;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadStudioData() {
    try {
      const raw = localStorage.getItem(STUDIO_STORAGE_KEY);
      if (!raw) return cloneDefaultState();
      const parsed = JSON.parse(raw);
      const customPalettes = Array.isArray(parsed.customPalettes)
        ? parsed.customPalettes
            .filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.colors))
            .map(p => ({
              id: p.id,
              name: p.name.trim().slice(0, 40) || 'Custom Palette',
              builtin: false,
              colors: p.colors.map(c => normHex(c)).filter(Boolean).slice(0, 14)
            }))
            .filter(p => p.colors.length > 0)
        : [];
      const favPaletteIds = Array.isArray(parsed.favPaletteIds)
        ? parsed.favPaletteIds.filter(id => typeof id === 'string')
        : [...DEFAULT_STUDIO_STATE.favPaletteIds];
      const favColors = Array.isArray(parsed.favColors)
        ? parsed.favColors.map(c => normHex(c)).filter(Boolean).slice(0, 32)
        : [...DEFAULT_STUDIO_STATE.favColors];
      const recentColors = Array.isArray(parsed.recentColors)
        ? parsed.recentColors.map(c => normHex(c)).filter(Boolean).slice(0, 24)
        : [...DEFAULT_STUDIO_STATE.recentColors];
      const paintBoardItems = Array.isArray(parsed.paintBoardItems)
        ? parsed.paintBoardItems
            .filter(it => it && typeof it.id === 'string' && ['wells', 'palette', 'picker', 'favorites'].includes(it.kind))
            .map(it => ({
              id: it.id,
              kind: it.kind,
              span: Math.max(1, Math.min(4, Number(it.span) || (it.kind === 'wells' ? 1 : 3))),
              paletteId: typeof it.paletteId === 'string' ? it.paletteId : undefined,
              pickerType: ['grid', 'wheel', 'sliders'].includes(it.pickerType) ? it.pickerType : undefined,
              colors: Array.isArray(it.colors) ? it.colors.map(c => normHex(c)).filter(Boolean).slice(0, 14) : undefined
            }))
        : DEFAULT_PAINT_BOARD_ITEMS.map(it => ({ ...it, colors: it.colors ? [...it.colors] : undefined }));
      const pw = parsed.windows && parsed.windows.palettes ? parsed.windows.palettes : {};
      const pbw = parsed.windows && parsed.windows.paintBoard ? parsed.windows.paintBoard : {};
      return {
        customPalettes,
        favPaletteIds,
        favColors,
        recentColors,
        activePaletteId: typeof parsed.activePaletteId === 'string' ? parsed.activePaletteId : DEFAULT_STUDIO_STATE.activePaletteId,
        stripStyle: ['flush', 'spaced', 'soft'].includes(parsed.stripStyle) ? parsed.stripStyle : 'flush',
        group1Mode: ['palettes', 'favourites', 'recents'].includes(parsed.group1Mode) ? parsed.group1Mode : 'palettes',
        group2Tool: ['eyedropper', 'wheel', 'grid', 'sliders'].includes(parsed.group2Tool) ? parsed.group2Tool : 'wheel',
        pickerMode: ['grid', 'wheel', 'sliders'].includes(parsed.pickerMode) ? parsed.pickerMode : 'wheel',
        tab: ['simulator', 'palettes', 'picker', 'saved'].includes(parsed.tab) ? parsed.tab : 'simulator',
        paintBoardItems,
        windows: {
          palettes: {
            open: false,
            x: Number.isFinite(pw.x) ? pw.x : null,
            y: Number.isFinite(pw.y) ? pw.y : null,
            w: Math.max(280, Math.min(540, Number(pw.w) || 344)),
            h: Math.max(320, Math.min(680, Number(pw.h) || 468)),
            z: 1330,
            view: ['browser', 'library'].includes(pw.view) ? pw.view : 'browser',
            libFilter: ['favs', 'all'].includes(pw.libFilter) ? pw.libFilter : 'favs'
          },
          paintBoard: {
            open: false,
            x: Number.isFinite(pbw.x) ? pbw.x : null,
            y: Number.isFinite(pbw.y) ? pbw.y : null,
            w: Math.max(244, Math.min(560, Number(pbw.w) || 332)),
            h: pbw.customH && Number.isFinite(pbw.h) ? Math.max(150, Math.min(680, Number(pbw.h))) : null,
            customW: Boolean(pbw.customW),
            customH: Boolean(pbw.customH),
            z: 1334
          }
        }
      };
    } catch {
      return cloneDefaultState();
    }
  }

  function cloneDefaultState() {
    return {
      ...DEFAULT_STUDIO_STATE,
      customPalettes: [],
      favPaletteIds: [...DEFAULT_STUDIO_STATE.favPaletteIds],
      favColors: [...DEFAULT_STUDIO_STATE.favColors],
      recentColors: [...DEFAULT_STUDIO_STATE.recentColors],
      paintBoardItems: DEFAULT_PAINT_BOARD_ITEMS.map(it => ({ ...it, colors: it.colors ? [...it.colors] : undefined })),
      windows: {
        palettes: { ...DEFAULT_STUDIO_STATE.windows.palettes },
        paintBoard: { ...DEFAULT_STUDIO_STATE.windows.paintBoard }
      }
    };
  }

  function saveStudioData() {
    try {
      studioData.updatedAt = Date.now();
      localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(studioData));
    } catch {}
    if (typeof window !== 'undefined') {
      if (window.__mindspaceStateBridge && typeof window.__mindspaceStateBridge.idbWriteStateBackup === 'function') {
        window.__mindspaceStateBridge.idbWriteStateBackup('palette_studio', studioData);
      }
      if (window.MindspaceCloud && typeof window.MindspaceCloud.scheduleSyncBundle === 'function') {
        window.MindspaceCloud.scheduleSyncBundle('palette_studio');
      }
    }
  }

  function getAllPalettes() {
    return [...studioData.customPalettes, ...BUILTIN_PALETTES];
  }

  function getPaletteById(id) {
    return getAllPalettes().find(p => p.id === id) || BUILTIN_PALETTES[0];
  }

  function isFavPalette(id) {
    return studioData.favPaletteIds.includes(id);
  }

  function toggleFavPalette(id) {
    const idx = studioData.favPaletteIds.indexOf(id);
    if (idx >= 0) studioData.favPaletteIds.splice(idx, 1);
    else studioData.favPaletteIds.unshift(id);
    saveStudioData();
  }

  function recordRecent(hex) {
    const h = normHex(hex);
    if (!h) return;
    studioData.recentColors = [h, ...studioData.recentColors.filter(c => c !== h)].slice(0, 20);
    saveStudioData();
  }

  function toggleFavColor(hex) {
    const h = normHex(hex);
    if (!h) return false;
    const idx = studioData.favColors.indexOf(h);
    let added = false;
    if (idx >= 0) studioData.favColors.splice(idx, 1);
    else {
      studioData.favColors.unshift(h);
      studioData.favColors = studioData.favColors.slice(0, 32);
      added = true;
    }
    saveStudioData();
    return added;
  }

  function isFavColor(hex) {
    const h = normHex(hex);
    return Boolean(h && studioData.favColors.includes(h));
  }

  function createPalette(name, colors) {
    const cleanColors = (Array.isArray(colors) ? colors : []).map(c => normHex(c)).filter(Boolean).slice(0, 14);
    if (!cleanColors.length) return null;
    const pal = {
      id: `pal_custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(name || 'Untitled Palette').trim().slice(0, 40) || 'Untitled Palette',
      builtin: false,
      colors: cleanColors
    };
    studioData.customPalettes.unshift(pal);
    studioData.activePaletteId = pal.id;
    if (!studioData.favPaletteIds.includes(pal.id)) studioData.favPaletteIds.unshift(pal.id);
    saveStudioData();
    return pal;
  }

  function updatePalette(id, name, colors) {
    const pal = studioData.customPalettes.find(p => p.id === id);
    if (!pal) return null;
    const cleanColors = (Array.isArray(colors) ? colors : []).map(c => normHex(c)).filter(Boolean).slice(0, 14);
    if (cleanColors.length) pal.colors = cleanColors;
    if (typeof name === 'string' && name.trim()) pal.name = name.trim().slice(0, 40);
    saveStudioData();
    return pal;
  }

  function deletePalette(id) {
    studioData.customPalettes = studioData.customPalettes.filter(p => p.id !== id);
    studioData.favPaletteIds = studioData.favPaletteIds.filter(fid => fid !== id);
    studioData.paintBoardItems = studioData.paintBoardItems.filter(it => !(it.kind === 'palette' && it.paletteId === id));
    if (studioData.activePaletteId === id) studioData.activePaletteId = BUILTIN_PALETTES[0].id;
    saveStudioData();
  }

  // ---------- Crisp Studio Icons (Icon-Only Chrome) ----------
  const ICONS = {
    palettes: `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fill-rule="evenodd" clip-rule="evenodd" d="M3.2 2.8A1.2 1.2 0 0 1 4.4 1.6h2.8a1.2 1.2 0 0 1 1.2 1.2v11.6a2.6 2.6 0 1 1-5.2 0V2.8Zm2.6 10.7a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"/>
      <path d="M9.7 7.6 13.4 4a1 1 0 0 1 1.4 0l2.1 2.1a1 1 0 0 1 0 1.4l-4.9 4.9-2.3-2.3V7.6Z"/>
      <path d="M13.3 12.6h3.9a1 1 0 0 1 1 1v2.6a1 1 0 0 1-1 1h-7.8l3.9-4.6Z"/>
    </svg>`,
    favourites: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M10 16.2s-5.8-3.6-6.9-7.1C2.3 6.5 4 4.2 6.4 4.2c1.5 0 2.8.8 3.6 2 .8-1.2 2.1-2 3.6-2 2.4 0 4.1 2.3 3.3 4.9-1.1 3.5-6.9 7.1-6.9 7.1Z"/>
    </svg>`,
    favouritesFilled: `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 16.5s-5.9-3.7-7-7.2C2.1 6.6 3.9 4 6.4 4c1.5 0 2.8.8 3.6 2 .8-1.2 2.1-2 3.6-2 2.5 0 4.3 2.6 3.4 5.3-1.1 3.5-7 7.2-7 7.2Z"/>
    </svg>`,
    recents: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4.2 10a5.8 5.8 0 1 0 1.7-4.1L3.6 8"/>
      <path d="M3.6 4.8V8h3.2"/>
      <path d="M10 6.8V10l2.3 1.5"/>
    </svg>`,
    eyedropper: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m14.8 3.2 2 2a1.4 1.4 0 0 1 0 2l-2.1 2.1-4-4 2.1-2.1a1.4 1.4 0 0 1 2 0Z"/>
      <path d="m10 6.2 3.8 3.8-6.4 6.4H4.2v-3.2L10 6.2Z"/>
      <path d="M3.5 16.5h2.2"/>
    </svg>`,
    wheel: `<span class="cs-ico-wheel-ring" aria-hidden="true"></span>`,
    grid: `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="2.6" y="2.6" width="6.9" height="6.9" rx="1.4" fill="#c084fc"/>
      <rect x="10.5" y="2.6" width="6.9" height="6.9" rx="1.4" fill="#f43f5e"/>
      <rect x="2.6" y="10.5" width="6.9" height="6.9" rx="1.4" fill="#a855f7"/>
      <rect x="10.5" y="10.5" width="6.9" height="6.9" rx="1.4" fill="#fb7185"/>
    </svg>`,
    sliders: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true">
      <path d="M4 5.5h12M4 10h12M4 14.5h12"/>
      <circle cx="7.5" cy="5.5" r="1.8" fill="var(--surface,#fff)"/>
      <circle cx="13" cy="10" r="1.8" fill="var(--surface,#fff)"/>
      <circle cx="9" cy="14.5" r="1.8" fill="var(--surface,#fff)"/>
    </svg>`,
    paintPalette: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M10 2.6a7.4 7.4 0 1 0 0 14.8h.9a1.8 1.8 0 0 0 1.4-2.9 1.6 1.6 0 0 1 1.2-2.6h1.3A2.6 2.6 0 0 0 17.4 9.3 7.3 7.3 0 0 0 10 2.6Z"/>
      <circle cx="6.8" cy="8.2" r="1.1" fill="currentColor" stroke="none"/>
      <circle cx="10" cy="6.2" r="1.1" fill="currentColor" stroke="none"/>
      <circle cx="13.2" cy="8.2" r="1.1" fill="currentColor" stroke="none"/>
      <circle cx="7.2" cy="12" r="1.1" fill="currentColor" stroke="none"/>
    </svg>`,
    search: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
      <circle cx="8.8" cy="8.8" r="5.2"/><path d="m12.8 12.8 3.6 3.6"/>
    </svg>`,
    folder: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2.8 6.2a1.7 1.7 0 0 1 1.7-1.7h3.2l1.6 1.7h6.2a1.7 1.7 0 0 1 1.7 1.7v6.6a1.7 1.7 0 0 1-1.7 1.7h-11a1.7 1.7 0 0 1-1.7-1.7V6.2Z"/>
    </svg>`,
    folderSolid: `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M2.8 6.2A1.8 1.8 0 0 1 4.6 4.4h3.2l1.6 1.7h6A1.8 1.8 0 0 1 17.2 7.9v6.6a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8V6.2Z"/>
    </svg>`,
    chevLeft: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5"/></svg>`,
    chevRight: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>`,
    chevUp: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10 8 5.5 12.5 10"/></svg>`,
    chevDown: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6"/></svg>`,
    plus: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>`,
    close: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>`,
    grip: `<svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
      <circle cx="4.5" cy="4" r="1.05"/><circle cx="9.5" cy="4" r="1.05"/>
      <circle cx="4.5" cy="7" r="1.05"/><circle cx="9.5" cy="7" r="1.05"/>
      <circle cx="4.5" cy="10" r="1.05"/><circle cx="9.5" cy="10" r="1.05"/>
    </svg>`,
    paper: `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
      <rect x="2.5" y="2.5" width="13" height="13" rx="2.4"/>
      <path d="M2.5 6.8h13M2.5 11.2h13M6.8 2.5v13M11.2 2.5v13" stroke-opacity="0.45"/>
    </svg>`
  };

  // ---------- Unified Workspace Target Adapters ----------
  function makeAudioPlayTarget(nodeId) {
    return {
      kind: 'audio-play',
      label: 'Play Button',
      multiPart: true,
      nodeId,
      getStyleSig() {
        const mn = typeof node === 'function' ? node(nodeId) : null;
        return (mn && mn.media && mn.media.playStyle) || 'soft';
      },
      getParts() {
        const mn = typeof node === 'function' ? node(nodeId) : null;
        const m = (mn && mn.media) || {};
        const style = m.playStyle || 'soft';
        if (style === 'ghost') {
          return [
            { key: 'playBtnColor', label: 'Icon', color: normHex(m.playBtnColor, '#18181b') }
          ];
        }
        if (style === 'outline') {
          return [
            { key: 'playBtnAccent', label: 'Ring', color: normHex(m.playBtnAccent || m.playBtnColor, '#18181b') },
            { key: 'playBtnColor', label: 'Icon', color: normHex(m.playBtnColor, '#18181b') }
          ];
        }
        if (style === 'solid') {
          return [
            { key: 'playBtnBg', label: 'Fill', color: normHex(m.playBtnBg, '#18181b') },
            { key: 'playBtnColor', label: 'Icon', color: normHex(m.playBtnColor, '#ffffff') }
          ];
        }
        return [
          { key: 'playBtnBg', label: 'Fill', color: normHex(m.playBtnBg, '#f1f3f6') },
          { key: 'playBtnColor', label: 'Icon', color: normHex(m.playBtnColor, '#18181b') }
        ];
      },
      applyColor(partKey, hex, opts = {}) {
        if (typeof updateCanvasMedia !== 'function') return;
        updateCanvasMedia(nodeId, { [partKey]: hex }, opts);
        const mn = typeof node === 'function' ? node(nodeId) : null;
        if (mn && typeof syncAudioSubToolbars === 'function') syncAudioSubToolbars(mn);
      },
      renderPreviewSVG(parts, activeKey) {
        const mn = typeof node === 'function' ? node(nodeId) : null;
        const style = (mn && mn.media && mn.media.playStyle) || 'soft';
        const byKey = Object.fromEntries(parts.map(p => [p.key, p.color]));
        const bg = byKey.playBtnBg || (style === 'solid' ? '#18181b' : '#f1f3f6');
        const fg = byKey.playBtnColor || (style === 'solid' ? '#ffffff' : '#18181b');
        const ring = byKey.playBtnAccent || fg;

        if (style === 'ghost') {
          return `
            <svg class="cs-sim-svg" viewBox="0 0 120 120" fill="none" aria-label="Play button preview">
              <g class="cs-sim-part ${activeKey === 'playBtnColor' ? 'is-selected' : ''}" data-cs-part="playBtnColor" data-cs-drop-part="playBtnColor">
                <path data-cs-sim-fill="playBtnColor" d="M46 34 86 60 46 86V34Z" fill="${esc(fg)}"/>
                <circle cx="60" cy="60" r="34" fill="transparent"/>
              </g>
            </svg>`;
        }

        if (style === 'outline') {
          return `
            <svg class="cs-sim-svg" viewBox="0 0 120 120" fill="none" aria-label="Play button preview">
              <g class="cs-sim-part ${activeKey === 'playBtnAccent' ? 'is-selected' : ''}" data-cs-part="playBtnAccent" data-cs-drop-part="playBtnAccent">
                <circle data-cs-sim-stroke="playBtnAccent" cx="60" cy="60" r="36" fill="transparent" stroke="${esc(ring)}" stroke-width="4.5"/>
                <circle cx="60" cy="60" r="36" fill="none" stroke="transparent" stroke-width="14"/>
              </g>
              <g class="cs-sim-part ${activeKey === 'playBtnColor' ? 'is-selected' : ''}" data-cs-part="playBtnColor" data-cs-drop-part="playBtnColor">
                <path data-cs-sim-fill="playBtnColor" d="M51 43 79 60 51 77V43Z" fill="${esc(fg)}"/>
                <circle cx="60" cy="60" r="22" fill="transparent"/>
              </g>
            </svg>`;
        }

        const rx = style === 'soft' ? 18 : 36;
        return `
          <svg class="cs-sim-svg" viewBox="0 0 120 120" fill="none" aria-label="Play button preview">
            <g class="cs-sim-part ${activeKey === 'playBtnBg' ? 'is-selected' : ''}" data-cs-part="playBtnBg" data-cs-drop-part="playBtnBg">
              <rect data-cs-sim-fill="playBtnBg" x="22" y="22" width="76" height="76" rx="${rx}" fill="${esc(bg)}" stroke="rgba(15,17,21,0.10)" stroke-width="1"/>
            </g>
            <g class="cs-sim-part ${activeKey === 'playBtnColor' ? 'is-selected' : ''}" data-cs-part="playBtnColor" data-cs-drop-part="playBtnColor">
              <path data-cs-sim-fill="playBtnColor" d="M51 42.5 79 60 51 77.5V42.5Z" fill="${esc(fg)}"/>
              <circle cx="61" cy="60" r="21" fill="transparent"/>
            </g>
          </svg>`;
      }
    };
  }

  function makeAudioNavTarget(nodeId) {
    return {
      kind: 'audio-nav',
      label: 'Navigator',
      multiPart: true,
      nodeId,
      getStyleSig() {
        const mn = typeof node === 'function' ? node(nodeId) : null;
        return (mn && mn.media && mn.media.navigator) || 'bar';
      },
      getParts() {
        const mn = typeof node === 'function' ? node(nodeId) : null;
        const m = (mn && mn.media) || {};
        return [
          { key: 'navBgColor', label: 'Track', color: normHex(m.navBgColor, '#e2e8f0') },
          { key: 'navColor', label: 'Progress', color: normHex(m.navColor, '#18181b') },
          { key: 'navThumbColor', label: 'Knob', color: normHex(m.navThumbColor, '#18181b') }
        ];
      },
      applyColor(partKey, hex, opts = {}) {
        if (typeof updateCanvasMedia !== 'function') return;
        updateCanvasMedia(nodeId, { [partKey]: hex }, opts);
        const mn = typeof node === 'function' ? node(nodeId) : null;
        if (mn && typeof syncAudioSubToolbars === 'function') syncAudioSubToolbars(mn);
      },
      renderPreviewSVG(parts, activeKey) {
        const mn = typeof node === 'function' ? node(nodeId) : null;
        const navType = (mn && mn.media && mn.media.navigator) || 'bar';
        const byKey = Object.fromEntries(parts.map(p => [p.key, p.color]));
        const track = byKey.navBgColor || '#e2e8f0';
        const prog = byKey.navColor || '#18181b';
        const knob = byKey.navThumbColor || '#18181b';
        if (navType === 'waveform') {
          const bars = [14, 24, 34, 20, 40, 28, 18, 36, 26, 30, 16, 22, 14];
          const barsSvg = bars.map((h, i) => {
            const x = 16 + i * 9.5;
            const y = 44 - h / 2;
            const isPlayed = i < 7;
            const part = isPlayed ? 'navColor' : 'navBgColor';
            const fill = isPlayed ? prog : track;
            return `<rect x="${x}" y="${y}" width="5.5" height="${h}" rx="2.75" data-cs-sim-fill="${part}" fill="${esc(fill)}" class="cs-sim-part ${activeKey === part ? 'is-selected' : ''}" data-cs-part="${part}" data-cs-drop-part="${part}"/>`;
          }).join('');
          return `
            <svg class="cs-sim-svg cs-sim-svg-wide" viewBox="0 0 156 88" fill="none" aria-label="Waveform navigator preview">
              ${barsSvg}
              <g class="cs-sim-part ${activeKey === 'navThumbColor' ? 'is-selected' : ''}" data-cs-part="navThumbColor" data-cs-drop-part="navThumbColor">
                <line data-cs-sim-stroke="navThumbColor" x1="80" y1="16" x2="80" y2="72" stroke="${esc(knob)}" stroke-width="3.2" stroke-linecap="round"/>
                <circle data-cs-sim-fill="navThumbColor" cx="80" cy="44" r="7.5" fill="${esc(knob)}" stroke="#ffffff" stroke-width="2"/>
                <circle cx="80" cy="44" r="14" fill="transparent"/>
              </g>
            </svg>`;
        }
        return `
          <svg class="cs-sim-svg cs-sim-svg-wide" viewBox="0 0 156 88" fill="none" aria-label="Progress navigator preview">
            <g class="cs-sim-part ${activeKey === 'navBgColor' ? 'is-selected' : ''}" data-cs-part="navBgColor" data-cs-drop-part="navBgColor">
              <rect data-cs-sim-fill="navBgColor" x="14" y="38" width="128" height="12" rx="6" fill="${esc(track)}"/>
              <rect x="12" y="28" width="132" height="32" rx="10" fill="transparent"/>
            </g>
            <g class="cs-sim-part ${activeKey === 'navColor' ? 'is-selected' : ''}" data-cs-part="navColor" data-cs-drop-part="navColor">
              <rect data-cs-sim-fill="navColor" x="14" y="38" width="74" height="12" rx="6" fill="${esc(prog)}"/>
              <rect x="12" y="30" width="76" height="28" rx="8" fill="transparent"/>
            </g>
            <g class="cs-sim-part ${activeKey === 'navThumbColor' ? 'is-selected' : ''}" data-cs-part="navThumbColor" data-cs-drop-part="navThumbColor">
              <circle data-cs-sim-fill="navThumbColor" cx="88" cy="44" r="11" fill="${esc(knob)}" stroke="#ffffff" stroke-width="2.5"/>
              <circle cx="88" cy="44" r="17" fill="transparent"/>
            </g>
          </svg>`;
      }
    };
  }

  function makeVinylSleeveTarget(nodeId) {
    return {
      kind: 'vinyl-sleeve',
      label: 'Vinyl Sleeve',
      multiPart: true,
      nodeId,
      getStyleSig() {
        return 'vinyl-sleeve';
      },
      getParts() {
        const mn = typeof node === 'function' ? node(nodeId) : null;
        const m = (mn && mn.media) || {};
        return [
          { key: 'vinylDiscColor', label: 'Vinyl Disc', color: normHex(m.vinylDiscColor, '#121316') },
          { key: 'vinylLabelColor', label: 'Label', color: normHex(m.vinylLabelColor, '#F0A700') },
          { key: 'playBtnColor', label: 'Play Icon', color: normHex(m.playBtnColor, '#ffffff') }
        ];
      },
      applyColor(partKey, hex, opts = {}) {
        if (typeof updateCanvasMedia !== 'function') return;
        updateCanvasMedia(nodeId, { [partKey]: hex }, opts);
      },
      renderPreviewSVG(parts, activeKey) {
        const byKey = Object.fromEntries(parts.map(p => [p.key, p.color]));
        const disc = byKey.vinylDiscColor || '#121316';
        const label = byKey.vinylLabelColor || '#F0A700';
        const playCol = byKey.playBtnColor || '#ffffff';
        return `
          <svg class="cs-sim-svg cs-sim-svg-wide" viewBox="0 0 168 108" fill="none" aria-label="Vinyl sleeve colour preview">
            <g class="cs-sim-part ${activeKey === 'vinylDiscColor' ? 'is-selected' : ''}" data-cs-part="vinylDiscColor" data-cs-drop-part="vinylDiscColor">
              <circle data-cs-sim-fill="vinylDiscColor" cx="110" cy="54" r="42" fill="${esc(disc)}" stroke="rgba(15,17,21,0.28)" stroke-width="1.2"/>
              <circle cx="110" cy="54" r="34" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
              <circle cx="110" cy="54" r="26" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
            </g>
            <g class="cs-sim-part ${activeKey === 'vinylLabelColor' ? 'is-selected' : ''}" data-cs-part="vinylLabelColor" data-cs-drop-part="vinylLabelColor">
              <circle data-cs-sim-fill="vinylLabelColor" cx="110" cy="54" r="16" fill="${esc(label)}" stroke="rgba(15,17,21,0.22)" stroke-width="1.4"/>
              <circle cx="110" cy="54" r="3.4" fill="#ffffff" stroke="rgba(15,17,21,0.35)" stroke-width="0.9"/>
            </g>
            <rect x="16" y="10" width="88" height="88" rx="4" fill="#8f8980" stroke="rgba(15,17,21,0.14)" stroke-width="1"/>
            <rect x="16" y="10" width="88" height="88" rx="4" fill="url(#csVsSheen)" opacity="0.24"/>
            <defs>
              <linearGradient id="csVsSheen" x1="16" y1="10" x2="104" y2="98" gradientUnits="userSpaceOnUse">
                <stop stop-color="#ffffff" stop-opacity="0.7"/>
                <stop offset="1" stop-color="#000000" stop-opacity="0.5"/>
              </linearGradient>
            </defs>
            <g class="cs-sim-part ${activeKey === 'playBtnColor' ? 'is-selected' : ''}" data-cs-part="playBtnColor" data-cs-drop-part="playBtnColor">
              <path data-cs-sim-fill="playBtnColor" d="M51 39.5 76 54 51 68.5V39.5Z" fill="${esc(playCol)}" stroke="rgba(15,17,21,0.18)" stroke-width="0.8"/>
              <circle cx="60" cy="54" r="24" fill="transparent"/>
            </g>
          </svg>`;
      }
    };
  }

  function makeAttachmentTarget(nodeId, attId, blockId, isInlineBlock) {
    const getAtt = () => {
      const n = typeof node === 'function' ? node(nodeId) : null;
      if (!n) return null;
      if (isInlineBlock && blockId && Array.isArray(n.blocks)) {
        const blk = n.blocks.find(b => b.id === blockId);
        return blk && blk.attachment ? blk.attachment : null;
      }
      if (Array.isArray(n.attachments)) {
        return n.attachments.find(a => a.id === attId) || null;
      }
      return null;
    };
    return {
      kind: 'attachment',
      label: 'Sticker / Icon',
      multiPart: true,
      nodeId,
      attId,
      blockId,
      isInlineBlock,
      getParts() {
        const att = getAtt();
        if (!att) return [{ key: 'color', label: 'Primary', color: '#ebaec0' }];
        if (att.category === 'sticker') {
          return [
            { key: 'color', label: 'Fill', color: normHex(att.color, '#ebaec0') },
            { key: 'inkColor', label: 'Outline', color: normHex(att.inkColor, '#18181b') },
            { key: 'accentColor', label: 'Accent', color: normHex(att.accentColor, '#ffffff') }
          ];
        }
        return [
          { key: 'color', label: 'Primary', color: normHex(att.color, '#0f1115') },
          { key: 'accentColor', label: 'Fill / Accent', color: normHex(att.accentColor, '#f8d5de') }
        ];
      },
      applyColor(partKey, hex, opts = {}) {
        if (typeof updateNodeAttachmentColors !== 'function') return;
        updateNodeAttachmentColors(nodeId, isInlineBlock ? blockId : attId, { [partKey]: hex }, { isInlineBlock, ...opts });
      },
      renderPreviewSVG(parts, activeKey) {
        const att = getAtt();
        if (!att) return '';
        const byKey = Object.fromEntries(parts.map(p => [p.key, p.color]));
        let inner = '';
        if (att.category === 'sticker' && typeof renderStickerSVG === 'function') {
          inner = renderStickerSVG(att.type, byKey.color, byKey.inkColor, byKey.accentColor);
        } else if (typeof cardIconSVG === 'function') {
          inner = cardIconSVG(att.type, att.category === 'badge' ? 'filled' : 'line', {
            stroke: byKey.color,
            fill: byKey.accentColor
          });
        }
        const hitBoxes = parts.map((p, idx) => {
          const w = Math.floor(110 / parts.length);
          const x = 5 + idx * w;
          return `<rect x="${x}" y="8" width="${w}" height="96" rx="10" fill="transparent" class="cs-sim-part cs-sim-zone ${activeKey === p.key ? 'is-selected' : ''}" data-cs-part="${esc(p.key)}" data-cs-drop-part="${esc(p.key)}"/>`;
        }).join('');
        return `
          <div class="cs-sim-att-wrap">
            <div class="cs-sim-att-art">${inner}</div>
            <svg class="cs-sim-att-overlay" viewBox="0 0 120 112" fill="none">${hitBoxes}</svg>
          </div>`;
      }
    };
  }

  function makeNodeSurfaceTarget(surfaceKind = 'fill') {
    const surfaceMap = {
      fill: {
        label: 'Card Fill',
        key: 'fill',
        extras: [
          { kind: 'transparent', label: 'Transparent', value: 'transparent' },
          { kind: 'glass', label: 'Glass', value: 'glass' },
          { kind: 'paper', label: 'Paper Pattern' }
        ],
        readColor: () => {
          const n = typeof selectedId !== 'undefined' && typeof node === 'function' ? node(selectedId) : null;
          return normHex(n && n.style && n.style.fill, '#ffffff');
        }
      },
      border: {
        label: 'Border Color',
        key: 'borderColor',
        extras: [],
        readColor: () => {
          const n = typeof selectedId !== 'undefined' && typeof node === 'function' ? node(selectedId) : null;
          return normHex(n && n.style && n.style.borderColor, '#0f1115');
        }
      },
      shadow: {
        label: 'Effect Color',
        key: 'shadowColor',
        extras: [],
        readColor: () => {
          const n = typeof selectedId !== 'undefined' && typeof node === 'function' ? node(selectedId) : null;
          return normHex(n && n.style && n.style.shadowColor, '#0f1115');
        }
      },
      line: {
        label: 'Line Color',
        key: 'lineColor',
        extras: [{ kind: 'auto', label: 'Auto', value: '' }],
        readColor: () => '#0f1115'
      },
      cardText: {
        label: 'Text Color',
        key: 'textColor',
        extras: [{ kind: 'auto', label: 'Auto ink', value: '' }],
        readColor: () => {
          const n = typeof selectedId !== 'undefined' && typeof node === 'function' ? node(selectedId) : null;
          return normHex(n && n.style && n.style.textColor, '#0f1115');
        }
      }
    };
    const spec = surfaceMap[surfaceKind] || surfaceMap.fill;
    return {
      kind: `node-${surfaceKind}`,
      label: spec.label,
      multiPart: false,
      extras: spec.extras,
      getParts() {
        return [{ key: spec.key, label: spec.label, color: spec.readColor() }];
      },
      applyColor(_partKey, hex, opts = {}) {
        if (typeof applyStyleChange !== 'function') return;
        const patch = { [spec.key]: hex };
        if (surfaceKind === 'cardText' && typeof panelTargetMode !== 'undefined') {
          const forceScope = panelTargetMode === 'map' ? 'map' : (typeof cardTypoScope !== 'undefined' ? cardTypoScope : 'node');
          applyStyleChange(patch, { forceScope, ...opts });
        } else {
          applyStyleChange(patch, opts);
        }
      },
      renderPreviewSVG() { return ''; }
    };
  }

  function makeSelectionTextTarget(mode = 'forecolor') {
    const labelMap = { forecolor: 'Text Color', hilite: 'Highlight', underline: 'Underline Color' };
    const extras = mode === 'forecolor'
      ? []
      : [{ kind: 'none', label: mode === 'hilite' ? 'No highlight' : 'No underline', value: mode === 'hilite' ? 'transparent' : '' }];
    return {
      kind: `sel-${mode}`,
      label: labelMap[mode] || 'Text Color',
      multiPart: false,
      extras,
      getParts() {
        const cur = typeof window._getSelColorForStudio === 'function'
          ? window._getSelColorForStudio(mode)
          : '#0f1115';
        return [{ key: mode, label: labelMap[mode] || 'Color', color: normHex(cur, '#0f1115') }];
      },
      applyColor(_partKey, hex) {
        if (typeof window._applySelColorFromStudio === 'function') {
          window._applySelColorFromStudio(mode, hex);
        }
      },
      renderPreviewSVG() { return ''; }
    };
  }

  function resolveFallbackTarget() {
    if (activeTarget) return activeTarget;
    const mn = typeof selectedId !== 'undefined' && typeof node === 'function' ? node(selectedId) : null;
    if (mn && typeof isFramelessAudioObject === 'function' && isFramelessAudioObject(mn)) {
      return makeVinylSleeveTarget(mn.id);
    }
    if (mn && typeof isCanvasAudio === 'function' && isCanvasAudio(mn)) {
      return makeAudioPlayTarget(mn.id);
    }
    if (mn) return makeNodeSurfaceTarget('fill');
    return null;
  }

  function applyColorToActiveTarget(hex, opts = {}) {
    const clean = hex === 'transparent' || hex === 'glass' || hex === '' ? hex : normHex(hex);
    if (clean === null || clean === undefined) return;
    if (clean && clean.startsWith('#')) {
      activeColorHex = clean;
      activeHsv = hexToHsv(clean);
      if (!opts.skipRecent) recordRecent(clean);
    }
    const target = resolveFallbackTarget();
    if (target) {
      const parts = target.getParts();
      const key = (activePartKey && parts.some(p => p.key === activePartKey))
        ? activePartKey
        : (parts[0] ? parts[0].key : 'fill');
      activePartKey = key;
      target.applyColor(key, clean, opts);
    }
    if (!opts.skipRender) {
      syncActiveVisualsInPlace();
    } else {
      syncSimulatorLiveInPlace();
    }
  }

  // ---------- Eyedropper Instant Tool ----------
  async function runEyedropper() {
    if (typeof window.EyeDropper === 'function') {
      try {
        const dropper = new window.EyeDropper();
        const res = await dropper.open();
        const hex = normHex(res && res.sRGBHex);
        if (hex) applyColorToActiveTarget(hex);
        return;
      } catch {
        return;
      }
    }
    if (typeof showToast === 'function') {
      showToast('Eyedropper is not supported in this browser — pick from Wheel, Grid, or Sliders.');
    }
  }

  // ---------- Floating Movable / Resizable Window Infrastructure ----------
  function computePaintBoardAutoWidth(items) {
    if (!Array.isArray(items) || items.length === 0) return 248;
    const hasPicker = items.some(it => it.kind === 'picker');
    const hasVerticalWells = items.some(it => it.kind === 'wells' && it.span === 1);
    const hasWide = items.some(it => (it.span || 3) >= 3);
    if (items.length === 1) {
      const only = items[0];
      if (only.kind === 'wells' && only.span === 1) return 220;
      if (only.kind === 'picker') return 296;
      return 286;
    }
    if (hasVerticalWells && (hasPicker || hasWide)) return 336;
    if (hasPicker) return 324;
    if (hasWide) return 312;
    return 278;
  }

  function clampWinBounds(winState, { autoHeight = false, measuredH = null } = {}) {
    const margin = 12;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const w = Math.max(216, Math.min(vw - margin * 2, winState.w || 330));
    const effH = autoHeight
      ? Math.min(vh - margin * 2, Math.max(120, measuredH || 240))
      : Math.max(150, Math.min(vh - margin * 2, winState.h || 440));
    let x = Number.isFinite(winState.x) ? winState.x : (vw - w - 28);
    let y = Number.isFinite(winState.y) ? winState.y : 88;
    x = Math.max(margin, Math.min(vw - w - margin, x));
    y = Math.max(margin, Math.min(vh - effH - margin, y));
    winState.x = Math.round(x);
    winState.y = Math.round(y);
    winState.w = Math.round(w);
    if (!autoHeight) winState.h = Math.round(effH);
    return winState;
  }

  function applyWinBoundsToEl(el, winState, { autoHeight = false } = {}) {
    if (!el) return;
    if (autoHeight) {
      el.style.width = `${Math.round(winState.w || 332)}px`;
      el.style.height = 'auto';
      el.style.maxHeight = `${Math.max(220, (window.innerHeight || 800) - 28)}px`;
      const measuredH = el.offsetHeight || 220;
      clampWinBounds(winState, { autoHeight: true, measuredH });
      el.style.left = `${winState.x}px`;
      el.style.top = `${winState.y}px`;
      el.style.width = `${winState.w}px`;
      el.style.zIndex = String(winState.z || 1330);
      return;
    }
    clampWinBounds(winState);
    el.style.left = `${winState.x}px`;
    el.style.top = `${winState.y}px`;
    el.style.width = `${winState.w}px`;
    el.style.height = `${winState.h}px`;
    el.style.maxHeight = '';
    el.style.zIndex = String(winState.z || 1330);
  }

  function applyPaintBoardAutoBounds() {
    if (!paintBoardWinEl) return;
    const st = studioData.windows.paintBoard;
    if (!st.customW) {
      st.w = computePaintBoardAutoWidth(studioData.paintBoardItems);
    }
    const useAutoH = !st.customH;
    applyWinBoundsToEl(paintBoardWinEl, st, { autoHeight: useAutoH });
    if (useAutoH) {
      requestAnimationFrame(() => {
        if (!paintBoardWinEl || !st.open) return;
        const measuredH = paintBoardWinEl.offsetHeight || 200;
        clampWinBounds(st, { autoHeight: true, measuredH });
        paintBoardWinEl.style.left = `${st.x}px`;
        paintBoardWinEl.style.top = `${st.y}px`;
      });
    }
  }

  function resetPaintBoardAutoSize() {
    const st = studioData.windows.paintBoard;
    st.customW = false;
    st.customH = false;
    st.h = null;
  }

  function bringWindowToFront(winKey, el) {
    topWindowZ += 2;
    studioData.windows[winKey].z = topWindowZ;
    if (el) el.style.zIndex = String(topWindowZ);
  }

  function bindFloatingWindowChrome(winEl, winKey, { minW = 240, minH = 160, maxW = 580, maxH = 720, autoHeightSupported = false, onResizeDone = null } = {}) {
    if (!winEl || winEl._csWinBound) return;
    winEl._csWinBound = true;
    winEl.addEventListener('pointerdown', () => {
      bringWindowToFront(winKey, winEl);
    });
    winEl.addEventListener('pointerdown', e => {
      const head = e.target.closest('.cs-win-head');
      if (head && !e.target.closest('button, input, a')) {
        e.preventDefault();
        e.stopPropagation();
        bringWindowToFront(winKey, winEl);
        const st = studioData.windows[winKey];
        const useAutoH = autoHeightSupported && !st.customH;
        clampWinBounds(st, { autoHeight: useAutoH, measuredH: winEl.offsetHeight });
        const sx = e.clientX, sy = e.clientY;
        const ox = st.x, oy = st.y;
        winEl.classList.add('is-dragging-win');
        const onMove = ev => {
          st.x = ox + (ev.clientX - sx);
          st.y = oy + (ev.clientY - sy);
          applyWinBoundsToEl(winEl, st, { autoHeight: useAutoH });
        };
        const onUp = () => {
          winEl.classList.remove('is-dragging-win');
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          saveStudioData();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }
      const resizer = e.target.closest('.cs-win-resize');
      if (resizer) {
        e.preventDefault();
        e.stopPropagation();
        bringWindowToFront(winKey, winEl);
        const st = studioData.windows[winKey];
        const rect = winEl.getBoundingClientRect();
        const sx = e.clientX, sy = e.clientY;
        const ow = Math.round(rect.width || st.w || 330);
        const oh = Math.round(rect.height || st.h || 320);
        st.w = ow;
        st.h = oh;
        if (autoHeightSupported) {
          st.customW = true;
          st.customH = true;
        }
        winEl.classList.add('is-resizing-win');
        const onMove = ev => {
          st.w = Math.max(minW, Math.min(maxW, ow + (ev.clientX - sx)));
          st.h = Math.max(minH, Math.min(maxH, oh + (ev.clientY - sy)));
          applyWinBoundsToEl(winEl, st, { autoHeight: false });
        };
        const onUp = () => {
          winEl.classList.remove('is-resizing-win');
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          saveStudioData();
          if (typeof onResizeDone === 'function') onResizeDone();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      }
    });
    if (autoHeightSupported) {
      winEl.addEventListener('dblclick', e => {
        if (!e.target.closest('.cs-win-resize')) return;
        resetPaintBoardAutoSize();
        saveStudioData();
        applyPaintBoardAutoBounds();
      });
    }
  }

  // ---------- High-DPI Wheel & Sliders Canvas Painting ----------
  function drawWheelCanvas(canvas) {
    if (!canvas) return;
    const cssSize = Math.max(64, Math.round(canvas.clientWidth || Number(canvas.getAttribute('width')) || 164));
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const pxSize = Math.round(cssSize * dpr);
    canvas.width = pxSize;
    canvas.height = pxSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // putImageData writes directly in device pixels (ignoring ctx.scale), so paint at full pxSize × pxSize
    const r = pxSize / 2;
    const cx = r;
    const cy = r;
    const img = ctx.createImageData(pxSize, pxSize);
    const data = img.data;
    const val = Math.max(0.15, activeHsv.v);
    const feather = Math.max(1.25, dpr);
    for (let y = 0; y < pxSize; y++) {
      const dy = (y + 0.5) - cy;
      for (let x = 0; x < pxSize; x++) {
        const dx = (x + 0.5) - cx;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= r) {
          const sat = Math.min(1, dist / r);
          let ang = Math.atan2(dy, dx) * (180 / Math.PI);
          if (ang < 0) ang += 360;
          const { r: cr, g: cg, b: cb } = hexToRgb(hsvToHex(ang, sat, val));
          const idx = (y * pxSize + x) * 4;
          data[idx] = cr;
          data[idx + 1] = cg;
          data[idx + 2] = cb;
          data[idx + 3] = dist > r - feather ? Math.max(0, Math.min(255, Math.round(((r - dist) / feather) * 255))) : 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function drawSvCanvas(canvas) {
    if (!canvas) return;
    const w = canvas.clientWidth || 200;
    const h = canvas.clientHeight || 112;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = hsvToHex(activeHsv.h, 1, 1);
    ctx.fillRect(0, 0, w, h);
    const whiteGrad = ctx.createLinearGradient(0, 0, w, 0);
    whiteGrad.addColorStop(0, '#ffffff');
    whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(0, 0, w, h);
    const blackGrad = ctx.createLinearGradient(0, 0, 0, h);
    blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
    blackGrad.addColorStop(1, '#000000');
    ctx.fillStyle = blackGrad;
    ctx.fillRect(0, 0, w, h);
  }

  function renderPickerWidgetHTML(mode, { compact = false, idPrefix = 'dd' } = {}) {
    const rgb = hexToRgb(activeColorHex);
    const favActive = isFavColor(activeColorHex);
    const footerHtml = `
      <div class="cs-picker-foot">
        <span class="cs-picker-preview-dot" style="background:${esc(activeColorHex)};"></span>
        <input type="text" class="cs-hex-inp" data-cs-hex-input="1" value="${esc(activeColorHex.toUpperCase())}" maxlength="7" aria-label="Hex color" spellcheck="false"/>
        ${!compact ? `<span class="cs-rgb-readout">${rgb.r} · ${rgb.g} · ${rgb.b}</span>` : ''}
        <button type="button" class="cs-icon-mini ${favActive ? 'is-fav' : ''}" data-cs-toggle-fav-color="${esc(activeColorHex)}" aria-label="Favourite colour" title="Favourite colour">
          ${favActive ? ICONS.favouritesFilled : ICONS.favourites}
        </button>
      </div>`;

    if (mode === 'grid') {
      const cells = GRID_ROWS.flat().map(hex => {
        const sel = hex.toLowerCase() === activeColorHex.toLowerCase();
        return `<button type="button" class="cs-grid-cell ${sel ? 'active' : ''}" data-cs-apply-color="${hex}" data-cs-drag-color="${hex}" style="background:${hex};" aria-label="${hex}" title="${hex}"></button>`;
      }).join('');
      return `
        <div class="cs-picker-body cs-picker-grid-body ${compact ? 'is-compact' : ''}">
          <div class="cs-spec-grid">${cells}</div>
          ${footerHtml}
        </div>`;
    }

    if (mode === 'wheel') {
      const size = compact ? 136 : 164;
      const r = size / 2;
      const rad = (activeHsv.h * Math.PI) / 180;
      const wx = r + Math.cos(rad) * activeHsv.s * (r - 5);
      const wy = r + Math.sin(rad) * activeHsv.s * (r - 5);
      return `
        <div class="cs-picker-body cs-picker-wheel-body ${compact ? 'is-compact' : ''}">
          <div class="cs-wheel-wrap" style="width:${size}px;height:${size}px;">
            <canvas class="cs-wheel-canvas" data-cs-wheel-canvas="${idPrefix}" width="${size}" height="${size}"></canvas>
            <span class="cs-wheel-cursor" style="left:${wx.toFixed(1)}px;top:${wy.toFixed(1)}px;background:${esc(activeColorHex)};"></span>
          </div>
          <div class="cs-slider-row">
            <span class="cs-slider-lbl">Bright</span>
            <input type="range" class="cs-range cs-val-range" data-cs-val-range="1" min="5" max="100" value="${Math.round(activeHsv.v * 100)}" aria-label="Brightness"/>
            <span class="cs-slider-num">${Math.round(activeHsv.v * 100)}%</span>
          </div>
          ${footerHtml}
        </div>`;
    }

    // Sliders mode (SV canvas + Hue + Alpha)
    const svX = Math.round(activeHsv.s * 100);
    const svY = Math.round((1 - activeHsv.v) * 100);
    return `
      <div class="cs-picker-body cs-picker-sliders-body ${compact ? 'is-compact' : ''}">
        <div class="cs-sv-wrap ${compact ? 'is-compact' : ''}">
          <canvas class="cs-sv-canvas" data-cs-sv-canvas="${idPrefix}"></canvas>
          <span class="cs-sv-cursor" style="left:${svX}%;top:${svY}%;background:${esc(activeColorHex)};"></span>
        </div>
        <div class="cs-slider-row">
          <span class="cs-slider-lbl">Hue</span>
          <input type="range" class="cs-range cs-hue-range" data-cs-hue-range="1" min="0" max="360" value="${Math.round(activeHsv.h)}" aria-label="Hue"/>
          <span class="cs-slider-num">${Math.round(activeHsv.h)}°</span>
        </div>
        <div class="cs-slider-row">
          <span class="cs-slider-lbl">Alpha</span>
          <input type="range" class="cs-range cs-alpha-range" data-cs-alpha-range="1" min="10" max="100" value="${Math.round(activeAlpha * 100)}" aria-label="Opacity"/>
          <span class="cs-slider-num">${Math.round(activeAlpha * 100)}%</span>
        </div>
        ${footerHtml}
      </div>`;
  }

  function hydratePickerCanvases(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('.cs-wheel-canvas').forEach(c => {
      drawWheelCanvas(c);
      if (c._csBound) return;
      c._csBound = true;
      const pick = (ev, finalCommit) => {
        const rect = c.getBoundingClientRect();
        const r = rect.width / 2;
        const dx = ev.clientX - (rect.left + r);
        const dy = ev.clientY - (rect.top + r);
        const dist = Math.min(r, Math.sqrt(dx * dx + dy * dy));
        let ang = Math.atan2(dy, dx) * (180 / Math.PI);
        if (ang < 0) ang += 360;
        activeHsv = { h: ang, s: dist / r, v: Math.max(0.15, activeHsv.v) };
        const hex = hsvToHex(activeHsv.h, activeHsv.s, activeHsv.v);
        applyColorToActiveTarget(hex, { skipHistory: !finalCommit, skipRecent: !finalCommit, skipRender: !finalCommit });
        const cur = c.parentElement && c.parentElement.querySelector('.cs-wheel-cursor');
        if (cur) {
          const rad = (ang * Math.PI) / 180;
          cur.style.left = `${(r + Math.cos(rad) * (dist / r) * (r - 5)).toFixed(1)}px`;
          cur.style.top = `${(r + Math.sin(rad) * (dist / r) * (r - 5)).toFixed(1)}px`;
          cur.style.background = hex;
        }
        syncLiveHexInputs(hex);
      };
      c.addEventListener('pointerdown', e => {
        e.preventDefault();
        e.stopPropagation();
        pick(e, false);
        const onMove = ev => pick(ev, false);
        const onUp = ev => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          pick(ev, true);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    rootEl.querySelectorAll('.cs-sv-canvas').forEach(c => {
      drawSvCanvas(c);
      if (c._csBound) return;
      c._csBound = true;
      const pick = (ev, finalCommit) => {
        const rect = c.getBoundingClientRect();
        const s = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
        const v = Math.max(0, Math.min(1, 1 - (ev.clientY - rect.top) / rect.height));
        activeHsv = { h: activeHsv.h, s, v };
        const hex = hsvToHex(activeHsv.h, s, v);
        applyColorToActiveTarget(hex, { skipHistory: !finalCommit, skipRecent: !finalCommit, skipRender: !finalCommit });
        const cur = c.parentElement && c.parentElement.querySelector('.cs-sv-cursor');
        if (cur) {
          cur.style.left = `${Math.round(s * 100)}%`;
          cur.style.top = `${Math.round((1 - v) * 100)}%`;
          cur.style.background = hex;
        }
        syncLiveHexInputs(hex);
      };
      c.addEventListener('pointerdown', e => {
        e.preventDefault();
        e.stopPropagation();
        pick(e, false);
        const onMove = ev => pick(ev, false);
        const onUp = ev => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          pick(ev, true);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    rootEl.querySelectorAll('[data-cs-val-range]').forEach(inp => {
      if (inp._csBound) return;
      inp._csBound = true;
      const update = (finalCommit) => {
        activeHsv.v = Math.max(0.05, Math.min(1, Number(inp.value) / 100));
        const hex = hsvToHex(activeHsv.h, activeHsv.s, activeHsv.v);
        applyColorToActiveTarget(hex, { skipHistory: !finalCommit, skipRecent: !finalCommit, skipRender: finalCommit });
        const num = inp.parentElement && inp.parentElement.querySelector('.cs-slider-num');
        if (num) num.textContent = `${Math.round(activeHsv.v * 100)}%`;
        rootEl.querySelectorAll('.cs-wheel-canvas').forEach(drawWheelCanvas);
        syncLiveHexInputs(hex);
      };
      inp.addEventListener('input', () => update(false));
      inp.addEventListener('change', () => update(true));
    });

    rootEl.querySelectorAll('[data-cs-hue-range]').forEach(inp => {
      if (inp._csBound) return;
      inp._csBound = true;
      const update = (finalCommit) => {
        activeHsv.h = Number(inp.value) % 360;
        const hex = hsvToHex(activeHsv.h, activeHsv.s, activeHsv.v);
        applyColorToActiveTarget(hex, { skipHistory: !finalCommit, skipRecent: !finalCommit, skipRender: finalCommit });
        const num = inp.parentElement && inp.parentElement.querySelector('.cs-slider-num');
        if (num) num.textContent = `${Math.round(activeHsv.h)}°`;
        rootEl.querySelectorAll('.cs-sv-canvas').forEach(drawSvCanvas);
        syncLiveHexInputs(hex);
      };
      inp.addEventListener('input', () => update(false));
      inp.addEventListener('change', () => update(true));
    });

    rootEl.querySelectorAll('[data-cs-alpha-range]').forEach(inp => {
      if (inp._csBound) return;
      inp._csBound = true;
      inp.addEventListener('input', () => {
        activeAlpha = Math.max(0.1, Math.min(1, Number(inp.value) / 100));
        const num = inp.parentElement && inp.parentElement.querySelector('.cs-slider-num');
        if (num) num.textContent = `${Math.round(activeAlpha * 100)}%`;
      });
    });

    rootEl.querySelectorAll('[data-cs-hex-input]').forEach(inp => {
      if (inp._csBound) return;
      inp._csBound = true;
      inp.addEventListener('change', () => {
        const val = inp.value.trim();
        const hex = normHex(val.startsWith('#') ? val : `#${val}`);
        if (hex) applyColorToActiveTarget(hex);
        else inp.value = activeColorHex.toUpperCase();
      });
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') inp.blur();
      });
    });
  }

  function syncLiveHexInputs(hex) {
    const rgb = hexToRgb(hex);
    document.querySelectorAll('[data-cs-hex-input]').forEach(el => {
      if (document.activeElement !== el) el.value = hex.toUpperCase();
    });
    document.querySelectorAll('.cs-picker-preview-dot').forEach(el => {
      el.style.background = hex;
    });
    document.querySelectorAll('.cs-rgb-readout').forEach(el => {
      el.textContent = `${rgb.r} · ${rgb.g} · ${rgb.b}`;
    });
  }

  // ---------- Global Swatch Drag-and-Drop Engine ----------
  function startSwatchDrag(e, color) {
    const hex = normHex(color);
    if (!hex) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let started = false;
    let beadEl = null;
    let hoveredZone = null;

    const clearHover = () => {
      if (hoveredZone) {
        hoveredZone.classList.remove('is-drop-hover');
        hoveredZone = null;
      }
      if (paintBoardWinEl) paintBoardWinEl.classList.remove('is-swatch-drop-over');
    };

    const resolveDropZone = (x, y) => {
      const hit = document.elementFromPoint(x, y);
      if (!hit || !hit.closest) return null;
      const simPart = hit.closest('[data-cs-drop-part]');
      if (simPart) return { kind: 'sim-part', el: simPart, partKey: simPart.dataset.csDropPart };
      const pbWells = hit.closest('.cs-pb-module[data-pb-kind="wells"]');
      if (pbWells) return { kind: 'pb-wells', el: pbWells, modId: pbWells.dataset.pbId };
      const pbFavs = hit.closest('.cs-pb-module[data-pb-kind="favorites"]');
      if (pbFavs) return { kind: 'pb-favs', el: pbFavs };
      const pbWin = hit.closest('#cs-paint-board-window');
      if (pbWin) return { kind: 'pb-board', el: pbWin };
      // Live canvas objects directly!
      const livePlay = hit.closest('.canvas-audio-play-btn');
      if (livePlay) {
        const card = livePlay.closest('[data-id]');
        if (card) return { kind: 'live-audio-play', el: livePlay, nodeId: card.dataset.id };
      }
      const liveNav = hit.closest('.canvas-audio-nav, .canvas-audio-progress-wrap, .canvas-audio-wave-wrap');
      if (liveNav) {
        const card = liveNav.closest('[data-id]');
        if (card) return { kind: 'live-audio-nav', el: liveNav, nodeId: card.dataset.id };
      }
      const liveAtt = hit.closest('.node-attachment[data-att-id], .cc-inline-att[data-block-id]');
      if (liveAtt) {
        const card = liveAtt.closest('[data-id]');
        if (card) {
          return {
            kind: 'live-att',
            el: liveAtt,
            nodeId: card.dataset.id,
            attId: liveAtt.dataset.attId || '',
            blockId: liveAtt.dataset.blockId || '',
            isInlineBlock: Boolean(liveAtt.dataset.blockId)
          };
        }
      }
      const liveCard = hit.closest('.node[data-id], .node-card[data-id]');
      if (liveCard && !hit.closest('#color-studio-popover, #cs-palettes-window, #cs-paint-board-window')) {
        return { kind: 'live-card', el: liveCard, nodeId: liveCard.dataset.id };
      }
      return null;
    };

    const onMove = ev => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!started && dist < 6) return;
      if (!started) {
        started = true;
        beadEl = document.createElement('div');
        beadEl.className = 'cs-drag-bead';
        beadEl.style.background = hex;
        document.body.appendChild(beadEl);
        dragBead = { hex, el: beadEl };
        document.body.classList.add('cs-dragging-swatch');
      }
      beadEl.style.transform = `translate3d(${ev.clientX}px, ${ev.clientY}px, 0)`;
      clearHover();
      const target = resolveDropZone(ev.clientX, ev.clientY);
      if (target && target.el) {
        hoveredZone = target.el;
        hoveredZone.classList.add('is-drop-hover');
        if (target.kind.startsWith('pb-') && paintBoardWinEl) {
          paintBoardWinEl.classList.add('is-swatch-drop-over');
        }
      }
    };

    const onUp = ev => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!started) return;
      ev.preventDefault();
      const target = resolveDropZone(ev.clientX, ev.clientY);
      clearHover();
      if (beadEl) beadEl.remove();
      dragBead = null;
      document.body.classList.remove('cs-dragging-swatch');

      if (!target) return;
      recordRecent(hex);
      if (target.kind === 'sim-part' && activeTarget) {
        activePartKey = target.partKey;
        activeColorHex = hex;
        activeHsv = hexToHsv(hex);
        activeTarget.applyColor(target.partKey, hex);
        renderAccordion();
      } else if (target.kind === 'pb-wells') {
        addColorToPaintBoardWells(hex, target.modId);
      } else if (target.kind === 'pb-favs') {
        if (!isFavColor(hex)) toggleFavColor(hex);
        renderPaintBoardWindow();
        renderAccordion();
      } else if (target.kind === 'pb-board') {
        addColorToPaintBoardWells(hex);
      } else if (target.kind === 'live-audio-play' && typeof updateCanvasMedia === 'function') {
        updateCanvasMedia(target.nodeId, { playBtnBg: hex });
        const mn = typeof node === 'function' ? node(target.nodeId) : null;
        if (mn && typeof syncAudioSubToolbars === 'function') syncAudioSubToolbars(mn);
        renderAccordion();
      } else if (target.kind === 'live-audio-nav' && typeof updateCanvasMedia === 'function') {
        updateCanvasMedia(target.nodeId, { navColor: hex, navThumbColor: hex });
        const mn = typeof node === 'function' ? node(target.nodeId) : null;
        if (mn && typeof syncAudioSubToolbars === 'function') syncAudioSubToolbars(mn);
        renderAccordion();
      } else if (target.kind === 'live-att' && typeof updateNodeAttachmentColors === 'function') {
        updateNodeAttachmentColors(target.nodeId, target.isInlineBlock ? target.blockId : target.attId, { color: hex }, { isInlineBlock: target.isInlineBlock });
        renderAccordion();
      } else if (target.kind === 'live-card' && typeof applyStyleChange === 'function') {
        if (typeof selectNode === 'function') selectNode(target.nodeId);
        applyStyleChange({ fill: hex }, { forceScope: 'node' });
        renderAccordion();
      }
      // Suppress synthetic click after drag
      window._csSuppressNextClickUntil = performance.now() + 180;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // ---------- Digital Paint Palette FLIP Animation + Direct Block Drag & Corner Resize ----------
  function capturePaintBoardRects() {
    const map = new Map();
    if (!paintBoardWinEl) return map;
    paintBoardWinEl.querySelectorAll('.cs-pb-module[data-pb-id]').forEach(el => {
      map.set(el.dataset.pbId, el.getBoundingClientRect());
    });
    return map;
  }

  function animatePaintBoardFlip(beforeRects, skipId = null) {
    if (!paintBoardWinEl || !beforeRects || !beforeRects.size) return;
    paintBoardWinEl.querySelectorAll('.cs-pb-module[data-pb-id]').forEach(el => {
      const id = el.dataset.pbId;
      if (id === skipId) return;
      const before = beforeRects.get(id);
      if (!before) return;
      const after = el.getBoundingClientRect();
      const dx = before.left - after.left;
      const dy = before.top - after.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      el.style.transition = 'none';
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      el.getBoundingClientRect();
      el.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = 'translate3d(0, 0, 0)';
      const clear = () => {
        el.style.transition = '';
        el.style.transform = '';
      };
      el.addEventListener('transitionend', clear, { once: true });
      setTimeout(clear, 270);
    });
  }

  function applyPaintBoardSpanClass(el, mod, allItems) {
    if (!el || !mod) return;
    const span = Math.max(1, Math.min(4, Number(mod.span) || 2));
    mod.span = span;
    el.classList.remove('cs-pb-span-1', 'cs-pb-span-2', 'cs-pb-span-3', 'cs-pb-span-4');
    el.classList.add(`cs-pb-span-${span}`);
    if (mod.kind === 'wells') {
      const isCol = span === 1;
      el.classList.toggle('is-vertical', isCol);
      el.classList.toggle('is-horizontal', !isCol);
      el.classList.remove('is-rows-1', 'is-rows-2', 'is-rows-3');
      if (isCol) {
        const sideItems = (allItems || studioData.paintBoardItems || []).filter(it => it.id !== mod.id && (it.span || 3) <= 3).length;
        el.classList.add(`is-rows-${Math.max(1, Math.min(3, sideItems))}`);
      }
    }
  }

  function startPaintBoardBlockDrag(e, modId) {
    if (!paintBoardWinEl) return;
    const modEl = paintBoardWinEl.querySelector(`.cs-pb-module[data-pb-id="${CSS.escape(modId)}"]`);
    if (!modEl) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origRect = modEl.getBoundingClientRect();
    const grabOffsetX = startX - origRect.left;
    const grabOffsetY = startY - origRect.top;
    let started = false;
    let cloneEl = null;
    let lastDropSig = '';

    const clearSideHints = () => {
      if (!paintBoardWinEl) return;
      paintBoardWinEl.querySelectorAll('.cs-pb-module.is-drop-side-left, .cs-pb-module.is-drop-side-right').forEach(el => {
        el.classList.remove('is-drop-side-left', 'is-drop-side-right');
      });
    };

    const onMove = ev => {
      if (!started && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 5) return;
      if (!started) {
        started = true;
        cloneEl = modEl.cloneNode(true);
        cloneEl.classList.add('cs-pb-drag-clone');
        cloneEl.style.width = `${origRect.width}px`;
        cloneEl.style.height = `${origRect.height}px`;
        cloneEl.style.left = '0px';
        cloneEl.style.top = '0px';
        cloneEl.style.transform = `translate3d(${ev.clientX - grabOffsetX}px, ${ev.clientY - grabOffsetY}px, 0) scale(1.03)`;
        document.body.appendChild(cloneEl);
        modEl.classList.add('is-drag-source');
        moduleDrag = { source: 'board-reorder', modId, ghostEl: cloneEl };
        document.body.classList.add('cs-dragging-module');
      }
      cloneEl.style.transform = `translate3d(${ev.clientX - grabOffsetX}px, ${ev.clientY - grabOffsetY}px, 0) scale(1.03)`;

      const grid = paintBoardWinEl.querySelector('.cs-pb-grid');
      if (!grid) return;
      const siblings = Array.from(grid.querySelectorAll('.cs-pb-module[data-pb-id]'));
      let targetEl = null;
      let targetRect = null;
      for (let i = 0; i < siblings.length; i++) {
        const sib = siblings[i];
        if (sib.dataset.pbId === modId) continue;
        const r = sib.getBoundingClientRect();
        if (ev.clientX >= r.left - 8 && ev.clientX <= r.right + 8 && ev.clientY >= r.top - 4 && ev.clientY <= r.bottom + 4) {
          targetEl = sib;
          targetRect = r;
          break;
        }
      }
      clearSideHints();
      if (!targetEl || !targetRect) return;

      const targetId = targetEl.dataset.pbId;
      const relX = (ev.clientX - targetRect.left) / Math.max(1, targetRect.width);
      const relY = (ev.clientY - targetRect.top) / Math.max(1, targetRect.height);
      let zone = 'after';
      if (relX <= 0.30) zone = 'left';
      else if (relX >= 0.70) zone = 'right';
      else zone = relY < 0.5 ? 'before' : 'after';

      if (zone === 'left') targetEl.classList.add('is-drop-side-left');
      else if (zone === 'right') targetEl.classList.add('is-drop-side-right');

      const dropSig = `${targetId}:${zone}`;
      if (dropSig === lastDropSig) return;
      lastDropSig = dropSig;

      const items = studioData.paintBoardItems;
      const fromIdx = items.findIndex(it => it.id === modId);
      const targetIdx = items.findIndex(it => it.id === targetId);
      if (fromIdx < 0 || targetIdx < 0) return;

      const draggedMod = items[fromIdx];
      const targetMod = items[targetIdx];
      const beforeRects = capturePaintBoardRects();

      if (zone === 'left' || zone === 'right') {
        // Auto-split row spans so ANY two modules can sit cleanly side-by-side (e.g. 1+3 for wells, 2+2 for palettes/pickers)
        const dSpan = draggedMod.span || 3;
        const tSpan = targetMod.span || 3;
        if (dSpan + tSpan > 4) {
          if (draggedMod.kind === 'wells') {
            draggedMod.span = 1;
            targetMod.span = 3;
          } else if (targetMod.kind === 'wells') {
            targetMod.span = 1;
            draggedMod.span = 3;
          } else {
            draggedMod.span = 2;
            targetMod.span = 2;
          }
          applyPaintBoardSpanClass(modEl, draggedMod, items);
          applyPaintBoardSpanClass(targetEl, targetMod, items);
        }
      }

      const insertBefore = zone === 'left' || zone === 'before';
      const [moved] = items.splice(fromIdx, 1);
      const newTargetIdx = items.findIndex(it => it.id === targetId);
      const insertIdx = insertBefore ? newTargetIdx : newTargetIdx + 1;
      items.splice(insertIdx, 0, moved);

      if (insertBefore) {
        grid.insertBefore(modEl, targetEl);
      } else {
        grid.insertBefore(modEl, targetEl.nextSibling);
      }
      animatePaintBoardFlip(beforeRects, modId);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      clearSideHints();
      if (!started) return;
      if (cloneEl) cloneEl.remove();
      modEl.classList.remove('is-drag-source');
      moduleDrag = null;
      document.body.classList.remove('cs-dragging-module');
      window._csSuppressNextClickUntil = performance.now() + 180;
      resetPaintBoardAutoSize();
      saveStudioData();
      renderPaintBoardWindow();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function startPaintBoardBlockResize(e, modId) {
    if (!paintBoardWinEl) return;
    const mod = studioData.paintBoardItems.find(it => it.id === modId);
    const grid = paintBoardWinEl.querySelector('.cs-pb-grid');
    const modEl = paintBoardWinEl.querySelector(`.cs-pb-module[data-pb-id="${CSS.escape(modId)}"]`);
    if (!mod || !grid || !modEl) return;
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const startSpan = mod.span || 3;
    const minSpan = mod.kind === 'picker' ? 2 : 1;
    const gridRect = grid.getBoundingClientRect();
    const colW = Math.max(44, gridRect.width / 4);
    let moved = false;

    modEl.classList.add('is-resizing-block');
    document.body.classList.add('cs-dragging-module');

    const onMove = ev => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      const deltaCols = Math.round(dx / (colW * 0.72));
      const nextSpan = Math.max(minSpan, Math.min(4, startSpan + deltaCols));
      if (nextSpan !== mod.span) {
        const beforeRects = capturePaintBoardRects();
        mod.span = nextSpan;
        applyPaintBoardSpanClass(modEl, mod, studioData.paintBoardItems);
        animatePaintBoardFlip(beforeRects);
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      modEl.classList.remove('is-resizing-block');
      document.body.classList.remove('cs-dragging-module');
      if (moved) {
        window._csSuppressNextClickUntil = performance.now() + 180;
        resetPaintBoardAutoSize();
        saveStudioData();
        renderPaintBoardWindow();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // ---------- External Palette / Picker / Board-Slot Drag Engine ----------
  function startModuleDrag(e, payload) {
    const startX = e.clientX;
    const startY = e.clientY;
    let started = false;
    let ghostEl = null;
    let hoverIdx = -1;

    const computeDropSlot = (x, y) => {
      if (!paintBoardWinEl || !paintBoardWinEl.classList.contains('open')) return -1;
      const winRect = paintBoardWinEl.getBoundingClientRect();
      if (x < winRect.left || x > winRect.right || y < winRect.top || y > winRect.bottom) return -1;
      const mods = Array.from(paintBoardWinEl.querySelectorAll('.cs-pb-module'));
      for (let i = 0; i < mods.length; i++) {
        const r = mods[i].getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
          return i;
        }
      }
      return mods.length;
    };

    const clearDropMarks = () => {
      if (!paintBoardWinEl) return;
      paintBoardWinEl.classList.remove('is-module-drop-over');
      paintBoardWinEl.querySelectorAll('.cs-pb-module.is-slot-target').forEach(el => el.classList.remove('is-slot-target'));
    };

    const onMove = ev => {
      if (!started && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
      if (!started) {
        started = true;
        if ((payload.source === 'palettes-win' || payload.source === 'group2-tool') && !studioData.windows.paintBoard.open) {
          openPaintBoardWindow();
        }
        ghostEl = document.createElement('div');
        ghostEl.className = 'cs-module-drag-ghost';
        ghostEl.innerHTML = payload.ghostHtml || `<span>${esc(payload.label || 'Module')}</span>`;
        document.body.appendChild(ghostEl);
        moduleDrag = { payload, ghostEl };
        document.body.classList.add('cs-dragging-module');
      }
      ghostEl.style.transform = `translate3d(${ev.clientX + 12}px, ${ev.clientY + 12}px, 0)`;
      clearDropMarks();
      hoverIdx = computeDropSlot(ev.clientX, ev.clientY);
      if (hoverIdx >= 0 && paintBoardWinEl) {
        paintBoardWinEl.classList.add('is-module-drop-over');
        const mods = paintBoardWinEl.querySelectorAll('.cs-pb-module');
        if (mods[hoverIdx]) mods[hoverIdx].classList.add('is-slot-target');
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!started) return;
      clearDropMarks();
      if (ghostEl) ghostEl.remove();
      moduleDrag = null;
      document.body.classList.remove('cs-dragging-module');
      window._csSuppressNextClickUntil = performance.now() + 180;

      if (hoverIdx < 0) return;
      if (payload.source === 'board-reorder' && payload.modId) {
        const fromIdx = studioData.paintBoardItems.findIndex(it => it.id === payload.modId);
        if (fromIdx >= 0 && hoverIdx !== fromIdx) {
          const [moved] = studioData.paintBoardItems.splice(fromIdx, 1);
          const toIdx = Math.min(studioData.paintBoardItems.length, hoverIdx);
          studioData.paintBoardItems.splice(toIdx, 0, moved);
          saveStudioData();
          renderPaintBoardWindow();
        }
      } else if (payload.source === 'palettes-win' && payload.paletteId) {
        addPaletteToPaintBoard(payload.paletteId, hoverIdx);
      } else if (payload.source === 'group2-tool' && payload.pickerType) {
        addPickerToPaintBoard(payload.pickerType, hoverIdx);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // ---------- Digital Paint Palette Board Mutations ----------
  function addPaletteToPaintBoard(paletteId, insertAt = -1) {
    const pal = getPaletteById(paletteId);
    if (!pal) return;
    const item = {
      id: `pb_pal_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      kind: 'palette',
      span: 3,
      paletteId: pal.id
    };
    if (insertAt >= 0 && insertAt <= studioData.paintBoardItems.length) {
      studioData.paintBoardItems.splice(insertAt, 0, item);
    } else {
      studioData.paintBoardItems.push(item);
    }
    resetPaintBoardAutoSize();
    saveStudioData();
    renderPaintBoardWindow();
  }

  function addPickerToPaintBoard(pickerType, insertAt = -1) {
    if (!['grid', 'wheel', 'sliders'].includes(pickerType)) return;
    const item = {
      id: `pb_pick_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      kind: 'picker',
      span: 3,
      pickerType
    };
    if (insertAt >= 0 && insertAt <= studioData.paintBoardItems.length) {
      studioData.paintBoardItems.splice(insertAt, 0, item);
    } else {
      studioData.paintBoardItems.push(item);
    }
    resetPaintBoardAutoSize();
    saveStudioData();
    renderPaintBoardWindow();
  }

  function addColorToPaintBoardWells(hex, targetModId = null) {
    const clean = normHex(hex);
    if (!clean) return;
    let wellsMod = targetModId
      ? studioData.paintBoardItems.find(it => it.id === targetModId && it.kind === 'wells')
      : studioData.paintBoardItems.find(it => it.kind === 'wells');
    if (!wellsMod) {
      wellsMod = {
        id: `pb_wells_${Date.now().toString(36)}`,
        kind: 'wells',
        span: 1,
        colors: []
      };
      studioData.paintBoardItems.unshift(wellsMod);
    }
    if (!Array.isArray(wellsMod.colors)) wellsMod.colors = [];
    if (!wellsMod.colors.includes(clean)) {
      wellsMod.colors.push(clean);
      wellsMod.colors = wellsMod.colors.slice(0, 12);
    }
    resetPaintBoardAutoSize();
    saveStudioData();
    renderPaintBoardWindow();
  }

  function addPaintBoardModule(kind, opts = {}) {
    if (kind === 'palette') {
      addPaletteToPaintBoard(opts.paletteId || studioData.activePaletteId);
      return;
    }
    if (kind === 'picker') {
      addPickerToPaintBoard(opts.pickerType || 'grid');
      return;
    }
    if (kind === 'wells') {
      studioData.paintBoardItems.unshift({
        id: `pb_wells_${Date.now().toString(36)}`,
        kind: 'wells',
        span: 1,
        colors: [activeColorHex, '#f0e8e6', '#c48a9c', '#4d4b52']
      });
    } else if (kind === 'favorites') {
      studioData.paintBoardItems.push({
        id: `pb_favs_${Date.now().toString(36)}`,
        kind: 'favorites',
        span: 4
      });
    }
    resetPaintBoardAutoSize();
    saveStudioData();
    renderPaintBoardWindow();
  }

  function cyclePaintBoardSpan(modId) {
    const mod = studioData.paintBoardItems.find(it => it.id === modId);
    if (!mod) return;
    const cycle = mod.kind === 'wells'
      ? [1, 2, 4]
      : (mod.kind === 'favorites' ? [2, 4] : [2, 3, 4]);
    const idx = cycle.indexOf(mod.span);
    mod.span = cycle[(idx + 1) % cycle.length];
    resetPaintBoardAutoSize();
    saveStudioData();
    renderPaintBoardWindow();
  }

  function removePaintBoardModule(modId) {
    studioData.paintBoardItems = studioData.paintBoardItems.filter(it => it.id !== modId);
    resetPaintBoardAutoSize();
    saveStudioData();
    renderPaintBoardWindow();
  }

  // ---------- Surface 1: Contextual Colour Accordion Pill + Vertical 3D Hover Carousels + In-Place Palette Fan ----------
  const G1_ITEMS = [
    { key: 'recents', title: 'Recent colours' },
    { key: 'palettes', title: 'Palettes (click to expand; click again for library)' },
    { key: 'favourites', title: 'Favourite colours' }
  ];
  const G2_ITEMS = [
    { key: 'eyedropper', title: 'Eyedropper (instant)' },
    { key: 'wheel', title: 'Colour wheel' },
    { key: 'grid', title: 'Spectrum grid' },
    { key: 'sliders', title: 'Sliders' }
  ];

  function wrapVCarDelta(d, n) {
    if (!n) return d;
    let w = d % n;
    if (w > n / 2) w -= n;
    if (w < -n / 2) w += n;
    return w;
  }

  function getVCarSlots(drawer) {
    return drawer ? Array.from(drawer.querySelectorAll('.cs-vcar-slot')) : [];
  }

  function getVCarAnchorIndex(drawer) {
    const slots = getVCarSlots(drawer);
    const kind = drawer ? drawer.dataset.csVcar : '';
    const activeVal = kind === 'g1' ? (studioData.group1Mode || 'palettes') : (studioData.group2Tool || 'wheel');
    const idx = slots.findIndex(s => s.dataset.vcarVal === activeVal);
    return idx >= 0 ? idx : 0;
  }

  function getVCarState(drawer) {
    let st = vcarStates.get(drawer);
    if (!st) {
      const anchor = getVCarAnchorIndex(drawer);
      st = {
        idx: anchor,
        pos: anchor,
        target: anchor,
        vel: 0,
        openT: 0,
        openTarget: 0,
        mode: 'snap',
        rafId: null,
        lastFrameTs: 0,
        rearmRequired: false,
        rearmFromHandoff: false,
        snapDir: 0,
        snapY: null,
        snappedAt: 0,
        openedAt: 0,
        openClientY: null,
        lastHoverY: null,
        dwellTimer: null,
        repeatTimer: null,
        wheelAt: 0,
        pointerDown: false
      };
      vcarStates.set(drawer, st);
    }
    return st;
  }

  function clearVCarTimers(drawer) {
    const st = vcarStates.get(drawer);
    if (st) {
      if (st.dwellTimer) { clearTimeout(st.dwellTimer); st.dwellTimer = null; }
      if (st.repeatTimer) { clearTimeout(st.repeatTimer); st.repeatTimer = null; }
    }
    const ot = vcarOpenTimers.get(drawer);
    if (ot) { clearTimeout(ot); vcarOpenTimers.delete(drawer); }
    const ct = vcarCloseTimers.get(drawer);
    if (ct) { clearTimeout(ct); vcarCloseTimers.delete(drawer); }
  }

  function renderVCarFrame(drawer, st) {
    const slots = getVCarSlots(drawer);
    const n = slots.length;
    if (!n) return;
    const openT = Math.max(0, Math.min(1, st.openT));
    const circular = n >= 3;
    drawer.dataset.vcarIdx = String(((st.idx % n) + n) % n);
    for (let i = 0; i < n; i++) {
      const slot = slots[i];
      const d = circular ? wrapVCarDelta(i - st.pos, n) : (i - st.pos);
      const a = Math.abs(d);
      const s = Math.sign(d);

      // Vertical cylindrical 3D arc — exact twin of .sel-carousel-drawer rotated 90° vertically
      const yOpen = Math.sin(Math.min(1.5, a) * 1.48) * 26.5 * s;
      const zOpen = 26 - Math.min(1.5, a) * 14;
      const rotXOpen = Math.max(-1.4, Math.min(1.4, d)) * 22;
      const scOpen = 1.06 - Math.min(1.6, a) * 0.28;
      const opOpen = a <= 1
        ? (1 - a * 0.22)
        : Math.max(0, 0.78 * (1 - (a - 1) * 1.2));

      const zClosed = 2 + (1 - Math.min(1, a)) * 4;
      const scClosed = a < 0.05 ? 1 : 0.55;
      const opClosed = Math.max(0, 1 - a * 3);

      const y = yOpen * openT;
      const z = zClosed * (1 - openT) + zOpen * openT;
      const rotX = rotXOpen * openT;
      const sc = scClosed * (1 - openT) + scOpen * openT;
      const op = opClosed * (1 - openT) + opOpen * openT;

      slot.style.transform = `translate3d(0px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      slot.style.opacity = op.toFixed(3);
      slot.style.zIndex = String(Math.max(1, Math.round(20 - a * 8)));
      slot.style.pointerEvents = openT > 0.2
        ? (op > 0.08 ? 'auto' : 'none')
        : (a < 0.35 ? 'auto' : 'none');
      slot.dataset.cFocus = a < 0.45 ? '1' : '0';
      slot.dataset.cOffset = String(Math.max(-2, Math.min(2, Math.round(d))));
    }
  }

  function ensureVCarLoop(drawer) {
    if (!drawer || !drawer.isConnected) return;
    const st = getVCarState(drawer);
    if (st.rafId) return;
    st.lastFrameTs = performance.now();
    const tick = ts => {
      if (!drawer.isConnected) {
        st.rafId = null;
        return;
      }
      const dt = Math.min(0.032, Math.max(0.001, (ts - st.lastFrameTs) / 1000));
      st.lastFrameTs = ts;
      const n = getVCarSlots(drawer).length;

      const openRate = st.openTarget > st.openT ? 11.0 : 14.0;
      st.openT += (st.openTarget - st.openT) * (1 - Math.exp(-openRate * dt));

      if (st.pointerDown) {
        st.vel = 0;
      } else {
        const stiffness = st.mode === 'pull' ? 180 : (st.mode === 'fast-snap' ? 520 : 285);
        const damping = st.mode === 'pull' ? 25 : (st.mode === 'fast-snap' ? 34 : 27);
        const acc = (st.target - st.pos) * stiffness - st.vel * damping;
        st.vel += acc * dt;
        st.pos += st.vel * dt;
        if (n > 0 && n < 3) {
          st.pos = Math.max(-0.12, Math.min(n - 1 + 0.12, st.pos));
        }
      }

      renderVCarFrame(drawer, st);

      const posDone = !st.pointerDown && Math.abs(st.target - st.pos) < 0.0015 && Math.abs(st.vel) < 0.004;
      const openDone = Math.abs(st.openTarget - st.openT) < 0.002;
      if (posDone && openDone) {
        if (n >= 3) {
          const norm = ((Math.round(st.target) % n) + n) % n;
          st.idx = norm;
          st.pos = norm;
          st.target = norm;
        } else {
          st.pos = st.target;
        }
        st.vel = 0;
        st.openT = st.openTarget;
        renderVCarFrame(drawer, st);
        st.rafId = null;
        return;
      }
      st.rafId = requestAnimationFrame(tick);
    };
    st.rafId = requestAnimationFrame(tick);
  }

  function syncVCarDrawer(drawer, { immediate = false } = {}) {
    if (!drawer) return;
    const st = getVCarState(drawer);
    const isOpen = drawer.classList.contains('is-open');
    const anchor = getVCarAnchorIndex(drawer);
    const n = getVCarSlots(drawer).length;
    st.openTarget = isOpen ? 1 : 0;
    if (immediate) {
      st.idx = anchor;
      st.pos = anchor;
      st.target = anchor;
      st.vel = 0;
      st.openT = st.openTarget;
      renderVCarFrame(drawer, st);
      return;
    }
    if (!isOpen) {
      st.idx = anchor;
      st.target = n >= 3 ? (st.pos + wrapVCarDelta(anchor - st.pos, n)) : anchor;
      st.mode = 'snap';
    }
    ensureVCarLoop(drawer);
  }

  function openVCarDrawer(drawer) {
    if (!drawer || !popEl) return;
    clearVCarTimers(drawer);
    // Close sibling vertical carousel cleanly
    popEl.querySelectorAll('.cs-vcar-drawer.is-open').forEach(other => {
      if (other !== drawer) collapseVCarDrawer(other);
    });
    const wasClosed = !drawer.classList.contains('is-open');
    const st = getVCarState(drawer);
    if (wasClosed) {
      const anchor = getVCarAnchorIndex(drawer);
      st.idx = anchor;
      st.pos = anchor;
      st.target = anchor;
      st.vel = 0;
      st.mode = 'snap';
      st.openTarget = 1;
      st.openedAt = performance.now();
      st.openClientY = st.lastHoverY;
      st.rearmRequired = false;
      st.rearmFromHandoff = false;
      st.snapDir = 0;
      st.snapY = null;
    } else {
      st.openTarget = 1;
    }
    drawer.classList.add('is-open');
    ensureVCarLoop(drawer);
  }

  function collapseVCarDrawer(drawer) {
    if (!drawer) return;
    clearVCarTimers(drawer);
    drawer.classList.remove('is-open');
    const st = getVCarState(drawer);
    st.rearmRequired = false;
    st.rearmFromHandoff = false;
    st.snapDir = 0;
    st.snapY = null;
    st.openTarget = 0;
    const anchor = getVCarAnchorIndex(drawer);
    const n = getVCarSlots(drawer).length;
    st.idx = anchor;
    st.target = n >= 3 ? (st.pos + wrapVCarDelta(anchor - st.pos, n)) : anchor;
    st.mode = 'snap';
    ensureVCarLoop(drawer);
  }

  function scheduleVCarClose(drawer, delayMs = 220) {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    const prev = vcarCloseTimers.get(drawer);
    if (prev) clearTimeout(prev);
    const t = setTimeout(() => {
      vcarCloseTimers.delete(drawer);
      if (drawer.matches(':hover')) return;
      collapseVCarDrawer(drawer);
    }, delayMs);
    vcarCloseTimers.set(drawer, t);
  }

  function commitVCarSnap(drawer, nextIdx, { boost = true, fast = false, clientY = null, fromClick = false } = {}) {
    if (!drawer) return;
    const slots = getVCarSlots(drawer);
    const n = slots.length;
    if (n < 2) return;
    const st = getVCarState(drawer);
    const circular = n >= 3;
    const next = circular ? (((nextIdx % n) + n) % n) : Math.max(0, Math.min(n - 1, nextIdx));
    const delta = circular ? wrapVCarDelta(next - st.pos, n) : (next - st.pos);
    const dir = Math.sign(delta) || (circular ? Math.sign(wrapVCarDelta(next - st.idx, n)) : Math.sign(next - st.idx));
    if (st.dwellTimer) { clearTimeout(st.dwellTimer); st.dwellTimer = null; }
    if (st.repeatTimer) { clearTimeout(st.repeatTimer); st.repeatTimer = null; }
    st.idx = next;
    st.target = circular ? (st.pos + delta) : next;
    st.mode = fast ? 'fast-snap' : 'snap';
    if (boost && dir !== 0) {
      st.vel += dir * (fast ? 5.2 : 3.2);
    }
    st.rearmRequired = true;
    st.rearmFromHandoff = fromClick;
    st.snapDir = dir;
    st.snapY = typeof clientY === 'number' ? clientY : st.lastHoverY;
    st.snappedAt = performance.now();
    ensureVCarLoop(drawer);

    // Live-sync active mode/tool while gliding vertically (without destroying the carousel DOM!)
    const val = slots[next] ? slots[next].dataset.vcarVal : '';
    if (!val) return;
    const kind = drawer.dataset.csVcar;
    if (kind === 'g1' && studioData.group1Mode !== val) {
      studioData.group1Mode = val;
      swatchScrollOffset = 0;
      if (val !== 'palettes') fanDeckOpen = false;
      saveStudioData();
      updateAccordionDynamicParts();
    } else if (kind === 'g2' && studioData.group2Tool !== val) {
      studioData.group2Tool = val;
      if (val !== 'eyedropper') {
        studioData.pickerMode = val;
      } else {
        pickerDropdownOpen = false;
      }
      saveStudioData();
      updateAccordionDynamicParts();
    }
  }

  function bindVCarDrawer(drawer) {
    if (!drawer || drawer._csVCarBound) return;
    drawer._csVCarBound = true;

    drawer.addEventListener('pointerdown', e => {
      clearVCarTimers(drawer);
      const st = getVCarState(drawer);
      st.pointerDown = true;
      st.vel = 0;
      const release = () => {
        st.pointerDown = false;
        ensureVCarLoop(drawer);
      };
      window.addEventListener('pointerup', release, { once: true, capture: true });
      window.addEventListener('pointercancel', release, { once: true, capture: true });
    });

    drawer.addEventListener('mouseenter', e => {
      const ct = vcarCloseTimers.get(drawer);
      if (ct) { clearTimeout(ct); vcarCloseTimers.delete(drawer); }
      const st = getVCarState(drawer);
      st.lastHoverY = e.clientY;
      if (drawer.classList.contains('is-open')) return;
      const prev = vcarOpenTimers.get(drawer);
      if (prev) clearTimeout(prev);
      const t = setTimeout(() => {
        vcarOpenTimers.delete(drawer);
        if (popEl && popEl.classList.contains('open') && drawer.matches(':hover')) {
          openVCarDrawer(drawer);
        }
      }, 125);
      vcarOpenTimers.set(drawer, t);
    });

    drawer.addEventListener('mouseleave', () => {
      const ot = vcarOpenTimers.get(drawer);
      if (ot) { clearTimeout(ot); vcarOpenTimers.delete(drawer); }
      scheduleVCarClose(drawer, 210);
    });

    drawer.addEventListener('mousemove', e => {
      const st = getVCarState(drawer);
      st.lastHoverY = e.clientY;
      if (!drawer.classList.contains('is-open') || st.pointerDown) return;
      const slots = getVCarSlots(drawer);
      const n = slots.length;
      if (n < 2) return;

      const now = performance.now();
      if (now - st.openedAt < 160 && st.openClientY !== null && Math.abs(e.clientY - st.openClientY) < 5) {
        return;
      }

      const r = drawer.getBoundingClientRect();
      const cy = r.top + r.height / 2;
      const halfH = 44; // symmetrical vertical glide span matching 3D peeking cards
      const u = Math.max(-1, Math.min(1, (e.clientY - cy) / halfH));
      const au = Math.abs(u);
      const dir = u < 0 ? -1 : (u > 0 ? 1 : 0);

      const hoveredSlot = e.target && e.target.closest ? e.target.closest('.cs-vcar-slot') : null;
      const hoveredIdx = hoveredSlot ? slots.indexOf(hoveredSlot) : -1;

      if (st.rearmRequired) {
        if (au < 0.34) {
          st.rearmRequired = false;
          st.rearmFromHandoff = false;
          if (st.dwellTimer) { clearTimeout(st.dwellTimer); st.dwellTimer = null; }
          if (st.repeatTimer) { clearTimeout(st.repeatTimer); st.repeatTimer = null; }
          st.target = st.idx;
          st.mode = 'snap';
          ensureVCarLoop(drawer);
          return;
        }
        if (dir !== 0 && dir === -st.snapDir && au > 0.22) {
          st.rearmRequired = false;
          st.rearmFromHandoff = false;
        } else if (dir === st.snapDir && st.snapY !== null && (now - st.snappedAt) > 190) {
          const pushed = dir > 0 ? (e.clientY >= st.snapY + 6) : (e.clientY <= st.snapY - 6);
          if (pushed) {
            st.rearmRequired = false;
            st.rearmFromHandoff = false;
          }
        }
        if (st.rearmRequired) {
          if (!st.rearmFromHandoff && au > 0.82 && !st.repeatTimer) {
            st.repeatTimer = setTimeout(() => {
              st.repeatTimer = null;
              if (!drawer.classList.contains('is-open') || !drawer.matches(':hover')) return;
              st.rearmRequired = false;
              st.target = st.idx + dir * 0.4;
              st.mode = 'pull';
              ensureVCarLoop(drawer);
              st.dwellTimer = setTimeout(() => {
                st.dwellTimer = null;
                if (!drawer.classList.contains('is-open') || !drawer.matches(':hover')) return;
                commitVCarSnap(drawer, st.idx + dir, { boost: true, clientY: st.lastHoverY });
              }, 130);
            }, 340);
          } else if (au <= 0.82 && st.repeatTimer) {
            clearTimeout(st.repeatTimer);
            st.repeatTimer = null;
          }
          return;
        }
      }

      if (au <= 0.16 || (hoveredIdx === st.idx && au < 0.26)) {
        if (st.dwellTimer) { clearTimeout(st.dwellTimer); st.dwellTimer = null; }
        st.target = st.idx;
        st.mode = 'snap';
        ensureVCarLoop(drawer);
        return;
      }

      if (au >= 0.78) {
        commitVCarSnap(drawer, st.idx + dir, { boost: true, clientY: e.clientY });
        return;
      }

      const t = Math.max(0, Math.min(1, (au - 0.22) / (0.78 - 0.22)));
      const pull = Math.pow(t, 1.35) * 0.22;
      st.target = st.idx + dir * pull;
      st.mode = 'pull';
      ensureVCarLoop(drawer);

      const isAdjacentHover = hoveredIdx >= 0 && wrapVCarDelta(hoveredIdx - st.idx, n) === dir;
      if (isAdjacentHover && au >= 0.42) {
        if (!st.dwellTimer) {
          st.dwellTimer = setTimeout(() => {
            st.dwellTimer = null;
            if (!drawer.classList.contains('is-open') || !drawer.matches(':hover') || st.pointerDown) return;
            commitVCarSnap(drawer, st.idx + dir, { boost: true, clientY: st.lastHoverY });
          }, 270);
        }
      } else if (st.dwellTimer) {
        clearTimeout(st.dwellTimer);
        st.dwellTimer = null;
      }
    });

    drawer.addEventListener('wheel', e => {
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 2) return;
      e.preventDefault();
      e.stopPropagation();
      if (!drawer.classList.contains('is-open')) openVCarDrawer(drawer);
      const st = getVCarState(drawer);
      const now = performance.now();
      if (now - st.wheelAt < 155) return;
      st.wheelAt = now;
      commitVCarSnap(drawer, st.idx + (delta > 0 ? 1 : -1), { boost: true });
    }, { passive: false });
  }

  function ensurePopover() {
    if (popEl && popEl.isConnected) return popEl;
    popEl = document.createElement('div');
    popEl.id = 'color-studio-popover';
    popEl.className = 'dd-panel dd-sub cs-popover cs-accordion-host';
    popEl.setAttribute('role', 'dialog');
    popEl.setAttribute('aria-label', 'Colour controls');
    document.body.appendChild(popEl);
    ensureAccordionShell();
    bindAccordionEvents();
    return popEl;
  }

  function ensureAccordionShell() {
    if (!popEl || popEl.querySelector('#color-accordion-pill')) return;
    const g1Slots = G1_ITEMS.map(item => `
      <span class="cs-vcar-slot" data-vcar-val="${item.key}">
        <button type="button" class="cs-vcar-btn" data-cs-g1-opt="${item.key}" title="${esc(item.title)}" aria-label="${esc(item.title)}">
          ${ICONS[item.key]}
        </button>
      </span>`).join('');

    const g2Slots = G2_ITEMS.map(item => `
      <span class="cs-vcar-slot" data-vcar-val="${item.key}">
        <button type="button" class="cs-vcar-btn" data-cs-g2-opt="${item.key}" ${item.key !== 'eyedropper' ? `data-cs-drag-picker="${item.key}"` : ''} title="${esc(item.title)}${item.key !== 'eyedropper' ? ' · Drag to Paint Palette' : ''}" aria-label="${esc(item.title)}">
          ${ICONS[item.key]}
        </button>
      </span>`).join('');

    popEl.innerHTML = `
      <div class="cs-acc-top-row">
        <div class="cs-acc-pill" id="color-accordion-pill" role="toolbar" aria-label="Colour accordion">
          <div class="cs-g1-slot cs-vcar-drawer cs-vcarousel-g1" id="cs-vcar-g1" data-cs-vcar="g1" data-cs-g1-slot="1" role="menu" aria-label="Colour source carousel">
            ${g1Slots}
          </div>
          <div class="cs-acc-strip" data-cs-acc-strip="1"></div>
          <div class="cs-g2-slot cs-vcar-drawer cs-vcarousel-g2" id="cs-vcar-g2" data-cs-vcar="g2" data-cs-g2-slot="1" role="menu" aria-label="Colour picker tool carousel">
            ${g2Slots}
          </div>
        </div>
        <button type="button" id="btn-ca-paint-palette" class="cs-paint-pal-btn" data-cs-toggle-paintboard="1" title="Digital Paint Palette Window" aria-label="Digital Paint Palette Window" aria-pressed="false">
          ${ICONS.paintPalette}
        </button>
      </div>
      <div class="cs-picker-dd-host" data-cs-picker-host="1"></div>
      <div class="cs-sim-host" data-cs-sim-host="1"></div>
    `;

    const g1Drawer = popEl.querySelector('#cs-vcar-g1');
    const g2Drawer = popEl.querySelector('#cs-vcar-g2');
    bindVCarDrawer(g1Drawer);
    bindVCarDrawer(g2Drawer);
    syncVCarDrawer(g1Drawer, { immediate: true });
    syncVCarDrawer(g2Drawer, { immediate: true });
  }

  function renderPaletteStripSwatches(colors) {
    return colors.map(hex => {
      const active = hex.toLowerCase() === activeColorHex.toLowerCase();
      return `<button type="button" class="cs-acc-sw cs-strip-cell ${active ? 'active' : ''}" data-cs-apply-color="${esc(hex)}" data-cs-drag-color="${esc(hex)}" style="background:${esc(hex)};" title="${esc(hex.toUpperCase())}" aria-label="${esc(hex)}"></button>`;
    }).join('');
  }

  // In-place vertical angled palette browser carousel behind the active palette strip
  function renderFanDeckHTML(pal) {
    const all = getAllPalettes();
    if (!all.length) return '';
    const activeIdx = Math.max(0, all.findIndex(p => p.id === (pal ? pal.id : studioData.activePaletteId)));
    fanDeckIndex = activeIdx;
    const prevPal = all[(activeIdx - 1 + all.length) % all.length];
    const nextPal = all[(activeIdx + 1) % all.length];
    const curPal = all[activeIdx] || all[0];
    const stripCls = `cs-acc-pal-strip is-${studioData.stripStyle || 'flush'}`;
    const prevBars = prevPal.colors.slice(0, 9).map(c => `<span style="background:${esc(c)};"></span>`).join('');
    const nextBars = nextPal.colors.slice(0, 9).map(c => `<span style="background:${esc(c)};"></span>`).join('');

    return `
      <div class="cs-pal-browser-wrap cs-fan-deck ${fanDeckOpen ? 'open is-fanned' : ''}" data-cs-pal-browser="1" data-cs-fan-deck="1">
        <div class="cs-pal-hover-band is-top" data-cs-pal-edge="top" aria-hidden="true"></div>
        <button type="button" class="cs-pal-fan-nav is-up" data-cs-fan-step="-1" title="Previous palette (${esc(prevPal.name)})" aria-label="Previous palette">${ICONS.chevUp}</button>
        <button type="button" class="cs-pal-fan-card is-prev cs-fan-chip" data-cs-fan-select="${esc(prevPal.id)}" title="${esc(prevPal.name)}" aria-label="${esc(prevPal.name)}">
          <span class="cs-fan-chip-bars">${prevBars}</span>
        </button>
        <button type="button" class="cs-pal-fan-card is-next cs-fan-chip" data-cs-fan-select="${esc(nextPal.id)}" title="${esc(nextPal.name)}" aria-label="${esc(nextPal.name)}">
          <span class="cs-fan-chip-bars">${nextBars}</span>
        </button>
        <div class="${stripCls}" data-cs-sift-strip="h" data-cs-palette-hover-zone="1" title="${esc(curPal.name)} · Glide to sift colours · Hover above or below to switch palettes">
          ${renderPaletteStripSwatches(curPal.colors)}
        </div>
        <button type="button" class="cs-pal-fan-nav is-down" data-cs-fan-step="1" title="Next palette (${esc(nextPal.name)})" aria-label="Next palette">${ICONS.chevDown}</button>
        <div class="cs-pal-hover-band is-bottom" data-cs-pal-edge="bottom" aria-hidden="true"></div>
      </div>`;
  }

  // ===========================================================================
  // PALETTE SWATCH SIFT-THROUGH ENGINE (Fixed Total Width + Layered Card Riffle)
  // ===========================================================================
  function getSiftStripCells(strip) {
    if (!strip) return [];
    return Array.from(strip.children).filter(el => el.nodeType === 1);
  }

  function applyPaletteSiftAtIndex(strip, u, nearestIdx) {
    const cells = getSiftStripCells(strip);
    const n = cells.length;
    if (n < 2) return;
    const isVertical = strip.dataset.csSiftStrip === 'v';
    strip.classList.add('is-sifting');
    for (let i = 0; i < n; i++) {
      const cell = cells[i];
      const delta = i - u; // negative = before pointer, positive = after pointer
      const absD = Math.abs(delta);
      const proximity = Math.exp(-(absD * absD) / 1.05);
      // Physical cardstock riffle: focused card rises out of the deck while left/right neighbors part & fan smoothly
      const lift = -(6.8 * proximity);
      const partMag = absD < 0.15 ? 0 : Math.sign(delta) * (3.6 * Math.exp(-Math.pow(absD - 0.85, 2) / 1.4));
      const tiltDeg = absD < 0.18
        ? (-delta * 4.5)
        : Math.sign(delta) * (2.6 * Math.exp(-Math.pow(absD - 0.75, 2) / 1.35));
      const sc = 1 + 0.065 * proximity;
      const z = Math.round(12 - Math.min(10, absD * 2.4));

      if (isVertical) {
        cell.style.setProperty('--sift-tx', `${(-lift * 0.85).toFixed(2)}px`);
        cell.style.setProperty('--sift-ty', `${partMag.toFixed(2)}px`);
      } else {
        cell.style.setProperty('--sift-tx', `${partMag.toFixed(2)}px`);
        cell.style.setProperty('--sift-ty', `${lift.toFixed(2)}px`);
      }
      cell.style.setProperty('--sift-rot', `${tiltDeg.toFixed(2)}deg`);
      cell.style.setProperty('--sift-sc', sc.toFixed(3));
      cell.style.zIndex = String(i === nearestIdx ? 14 : Math.max(1, z));

      if (i === nearestIdx) {
        cell.setAttribute('data-sift-focus', '1');
        cell.removeAttribute('data-sift-near');
      } else if (Math.abs(i - nearestIdx) === 1) {
        cell.removeAttribute('data-sift-focus');
        cell.setAttribute('data-sift-near', '1');
      } else {
        cell.removeAttribute('data-sift-focus');
        cell.removeAttribute('data-sift-near');
      }
    }
  }

  function applyPaletteSift(strip, clientX, clientY) {
    if (!strip) return;
    const cells = getSiftStripCells(strip);
    const n = cells.length;
    if (n < 2) return;
    const rect = strip.getBoundingClientRect();
    const isVertical = strip.dataset.csSiftStrip === 'v';
    const size = isVertical ? rect.height : rect.width;
    if (size <= 0) return;
    const raw = isVertical ? (clientY - rect.top) / size : (clientX - rect.left) / size;
    const t = Math.max(0, Math.min(1, raw));
    const u = Math.max(0, Math.min(n - 1, t * n - 0.5));
    const nearestIdx = Math.max(0, Math.min(n - 1, Math.floor(t * n)));
    applyPaletteSiftAtIndex(strip, u, nearestIdx);
  }

  function clearPaletteSift(strip) {
    if (!strip) return;
    strip.classList.remove('is-sifting');
    const cells = getSiftStripCells(strip);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      c.style.removeProperty('--sift-tx');
      c.style.removeProperty('--sift-ty');
      c.style.removeProperty('--sift-rot');
      c.style.removeProperty('--sift-sc');
      c.style.zIndex = '';
      c.removeAttribute('data-sift-focus');
      c.removeAttribute('data-sift-near');
    }
  }

  function bindPaletteSiftEvents(rootEl) {
    if (!rootEl || rootEl._csSiftBound) return;
    rootEl._csSiftBound = true;
    let activeStrip = null;

    rootEl.addEventListener('pointermove', e => {
      if (dragBead || moduleDrag) {
        if (activeStrip) {
          clearPaletteSift(activeStrip);
          activeStrip = null;
        }
        return;
      }
      const strip = e.target.closest('[data-cs-sift-strip]');
      if (activeStrip && activeStrip !== strip) {
        clearPaletteSift(activeStrip);
      }
      activeStrip = strip || null;
      if (strip) {
        applyPaletteSift(strip, e.clientX, e.clientY);
      }
    });

    rootEl.addEventListener('pointerout', e => {
      const strip = e.target.closest('[data-cs-sift-strip]');
      if (!strip) return;
      const to = e.relatedTarget;
      if (!to || !strip.contains(to)) {
        clearPaletteSift(strip);
        if (activeStrip === strip) activeStrip = null;
      }
    });

    rootEl.addEventListener('focusin', e => {
      const strip = e.target.closest('[data-cs-sift-strip]');
      if (!strip) return;
      const cells = getSiftStripCells(strip);
      const idx = cells.indexOf(e.target);
      if (idx >= 0) {
        activeStrip = strip;
        applyPaletteSiftAtIndex(strip, idx, idx);
      }
    });

    rootEl.addEventListener('focusout', e => {
      const strip = e.target.closest('[data-cs-sift-strip]');
      if (!strip) return;
      const to = e.relatedTarget;
      if (!to || !strip.contains(to)) {
        clearPaletteSift(strip);
        if (activeStrip === strip) activeStrip = null;
      }
    });
  }

  function renderSurfaceExtrasHTML() {
    const extras = activeTarget && Array.isArray(activeTarget.extras) ? activeTarget.extras : [];
    if (!extras.length) return '';
    return `<div class="cs-acc-extras">${extras.map(ex => {
      if (ex.kind === 'transparent') {
        return `<button type="button" class="cs-extra-chip swatch-auto" data-cs-extra-val="transparent" title="Transparent" aria-label="Transparent"></button>`;
      }
      if (ex.kind === 'glass') {
        return `<button type="button" class="cs-extra-chip swatch-glass" data-cs-extra-val="glass" title="Glass" aria-label="Glass"></button>`;
      }
      if (ex.kind === 'none') {
        return `<button type="button" class="cs-extra-chip cs-extra-none" data-cs-extra-val="${esc(ex.value)}" title="${esc(ex.label)}" aria-label="${esc(ex.label)}"></button>`;
      }
      if (ex.kind === 'auto') {
        return `<button type="button" class="cs-extra-chip swatch-auto" data-cs-extra-val="" title="${esc(ex.label)}" aria-label="${esc(ex.label)}"></button>`;
      }
      if (ex.kind === 'paper') {
        return `<button type="button" class="cs-extra-icon" data-cs-open-paper="1" title="Paper patterns" aria-label="Paper patterns">${ICONS.paper}</button>`;
      }
      return '';
    }).join('')}</div>`;
  }

  function renderAccordionStripHTML() {
    const mode = studioData.group1Mode || 'palettes';
    const extrasHtml = renderSurfaceExtrasHTML();

    if (mode === 'palettes') {
      const pal = getPaletteById(studioData.activePaletteId);
      return `
        <div class="cs-acc-strip-inner" data-cs-strip-mode="palettes">
          ${extrasHtml}
          ${renderFanDeckHTML(pal)}
        </div>`;
    }

    const list = mode === 'favourites' ? studioData.favColors : studioData.recentColors;
    const perPage = 5;
    const maxOffset = Math.max(0, list.length - perPage);
    swatchScrollOffset = Math.max(0, Math.min(maxOffset, swatchScrollOffset));
    const visible = list.slice(swatchScrollOffset, swatchScrollOffset + perPage);
    const favActive = isFavColor(activeColorHex);

    return `
      <div class="cs-acc-strip-inner" data-cs-strip-mode="${mode}">
        ${extrasHtml}
        <button type="button" class="cs-strip-nav" data-cs-strip-step="-1" ${swatchScrollOffset <= 0 ? 'disabled' : ''} aria-label="Previous colours">${ICONS.chevLeft}</button>
        <div class="cs-acc-squircle-row">
          ${visible.length
            ? visible.map(hex => {
                const active = hex.toLowerCase() === activeColorHex.toLowerCase();
                return `<button type="button" class="cs-squircle-sw ${active ? 'active' : ''}" data-cs-apply-color="${esc(hex)}" data-cs-drag-color="${esc(hex)}" style="background:${esc(hex)};" title="${esc(hex.toUpperCase())}" aria-label="${esc(hex)}"></button>`;
              }).join('')
            : `<span class="cs-strip-empty">${mode === 'favourites' ? 'Heart a colour' : 'No recents'}</span>`}
        </div>
        <button type="button" class="cs-strip-nav" data-cs-strip-step="1" ${swatchScrollOffset >= maxOffset ? 'disabled' : ''} aria-label="Next colours">${ICONS.chevRight}</button>
        ${mode === 'favourites'
          ? `<button type="button" class="cs-strip-fav-pin ${favActive ? 'is-fav' : ''}" data-cs-toggle-fav-color="${esc(activeColorHex)}" title="${favActive ? 'Remove active colour from favourites' : 'Add active colour to favourites'}" aria-label="Toggle favourite">${favActive ? ICONS.favouritesFilled : ICONS.plus}</button>`
          : ''}
      </div>`;
  }

  function renderPartSimulatorHTML() {
    if (!activeTarget || !activeTarget.multiPart) return '';
    const parts = activeTarget.getParts();
    // Single-part targets (e.g. Minimal play button) need no simulator preview card
    if (!parts || parts.length <= 1) return '';
    if (!parts.some(p => p.key === activePartKey)) activePartKey = parts[0].key;
    return `
      <div class="cs-sim-card" data-cs-sim-card="1">
        <div class="cs-sim-stage">
          ${activeTarget.renderPreviewSVG(parts, activePartKey)}
        </div>
      </div>`;
  }

  function syncSimulatorLiveInPlace() {
    if (!popEl || !activeTarget || !activeTarget.multiPart) return;
    const simHost = popEl.querySelector('[data-cs-sim-host]');
    if (!simHost) return;
    const parts = activeTarget.getParts();
    if (!parts || parts.length <= 1) {
      if (simHost.innerHTML) simHost.innerHTML = '';
      simHost.dataset.csSimSig = '';
      return;
    }
    if (!parts.some(p => p.key === activePartKey)) activePartKey = parts[0].key;
    const styleSig = typeof activeTarget.getStyleSig === 'function' ? activeTarget.getStyleSig() : '';
    const nextSimSig = `${activeTarget.kind}:${activeTarget.nodeId || ''}:${activeTarget.attId || ''}:${activeTarget.blockId || ''}:${styleSig}`;
    if (simHost.dataset.csSimSig !== nextSimSig || !simHost.querySelector('.cs-sim-card')) {
      simHost.innerHTML = renderPartSimulatorHTML();
      simHost.dataset.csSimSig = nextSimSig;
      return;
    }
    const byKey = Object.fromEntries(parts.map(p => [p.key, p.color]));
    if (activeTarget.kind === 'attachment') {
      const stage = simHost.querySelector('.cs-sim-stage');
      if (stage) stage.innerHTML = activeTarget.renderPreviewSVG(parts, activePartKey);
      return;
    }
    simHost.querySelectorAll('[data-cs-sim-fill]').forEach(el => {
      const k = el.dataset.csSimFill;
      if (byKey[k]) el.setAttribute('fill', byKey[k]);
    });
    simHost.querySelectorAll('[data-cs-sim-stroke]').forEach(el => {
      const k = el.dataset.csSimStroke;
      if (byKey[k]) el.setAttribute('stroke', byKey[k]);
    });
    simHost.querySelectorAll('[data-cs-part]').forEach(el => {
      el.classList.toggle('is-selected', el.dataset.csPart === activePartKey);
    });
  }

  function syncActiveVisualsInPlace() {
    const targetHex = (activeColorHex || '').toLowerCase();
    const roots = [popEl, palettesWinEl, paintBoardWinEl].filter(Boolean);
    roots.forEach(root => {
      root.querySelectorAll('[data-cs-apply-color]').forEach(el => {
        const c = (el.dataset.csApplyColor || '').toLowerCase();
        el.classList.toggle('active', Boolean(targetHex && c === targetHex));
      });
    });
    syncLiveHexInputs(activeColorHex);
    syncSimulatorLiveInPlace();
    if (popEl && studioData.group1Mode === 'recents' && accordionExpanded) {
      const stripEl = popEl.querySelector('[data-cs-acc-strip]');
      if (stripEl) {
        stripEl.innerHTML = renderAccordionStripHTML();
        stripEl.dataset.csStripSig = '';
      }
    }
  }

  function updateAccordionDynamicParts({ forceStrip = false, forcePicker = false, forceSim = false } = {}) {
    if (!popEl) return;
    ensureAccordionShell();
    const pill = popEl.querySelector('#color-accordion-pill');
    const stripEl = popEl.querySelector('[data-cs-acc-strip]');
    const pickerHost = popEl.querySelector('[data-cs-picker-host]');
    const simHost = popEl.querySelector('[data-cs-sim-host]');
    const pbBtn = popEl.querySelector('#btn-ca-paint-palette');
    const g1 = studioData.group1Mode || 'palettes';
    const g2 = studioData.group2Tool || 'wheel';
    const pbOpen = Boolean(studioData.windows.paintBoard.open);

    if (pill) {
      pill.classList.toggle('is-expanded', Boolean(accordionExpanded));
      pill.classList.toggle('is-pal-fanned', Boolean(accordionExpanded && fanDeckOpen && g1 === 'palettes'));
    }
    if (pbBtn) {
      pbBtn.classList.toggle('active', pbOpen);
      pbBtn.setAttribute('aria-pressed', pbOpen ? 'true' : 'false');
    }
    popEl.querySelectorAll('[data-cs-g1-opt]').forEach(btn => {
      const isAct = btn.dataset.csG1Opt === g1;
      btn.classList.toggle('active', isAct);
      if (btn.dataset.csG1Opt === 'favourites') {
        btn.innerHTML = isAct && accordionExpanded ? ICONS.favouritesFilled : ICONS.favourites;
      }
    });
    popEl.querySelectorAll('[data-cs-g2-opt]').forEach(btn => {
      const isAct = btn.dataset.csG2Opt === g2;
      btn.classList.toggle('active', isAct);
      btn.classList.toggle('is-dd-open', isAct && pickerDropdownOpen);
    });
    if (stripEl) {
      const extrasSig = activeTarget && Array.isArray(activeTarget.extras) ? activeTarget.extras.map(e => e.kind).join(',') : '';
      const listLen = g1 === 'favourites' ? studioData.favColors.length : (g1 === 'recents' ? studioData.recentColors.length : 0);
      const nextStripSig = `${g1}|${studioData.activePaletteId}|${studioData.stripStyle}|${swatchScrollOffset}|${listLen}|${extrasSig}|${g1 === 'favourites' ? isFavColor(activeColorHex) : ''}`;
      if (forceStrip || stripEl.dataset.csStripSig !== nextStripSig || !stripEl.firstElementChild) {
        stripEl.innerHTML = renderAccordionStripHTML();
        stripEl.dataset.csStripSig = nextStripSig;
      }
    }
    if (pickerHost) {
      const nextPickerSig = pickerDropdownOpen && g2 !== 'eyedropper' ? `open:${g2}` : 'closed';
      if (forcePicker || pickerHost.dataset.csPickerSig !== nextPickerSig) {
        pickerHost.innerHTML = pickerDropdownOpen && g2 !== 'eyedropper'
          ? `<div class="cs-picker-dd" data-cs-picker-dd="1">${renderPickerWidgetHTML(g2, { compact: false, idPrefix: 'acc' })}</div>`
          : '';
        pickerHost.dataset.csPickerSig = nextPickerSig;
        hydratePickerCanvases(pickerHost);
      }
    }
    if (simHost) {
      if (!activeTarget || !activeTarget.multiPart) {
        if (simHost.dataset.csSimSig !== 'none') {
          simHost.innerHTML = '';
          simHost.dataset.csSimSig = 'none';
        }
      } else {
        const styleSig = typeof activeTarget.getStyleSig === 'function' ? activeTarget.getStyleSig() : '';
        const nextSimSig = `${activeTarget.kind}:${activeTarget.nodeId || ''}:${activeTarget.attId || ''}:${activeTarget.blockId || ''}:${styleSig}`;
        if (forceSim || simHost.dataset.csSimSig !== nextSimSig || !simHost.querySelector('.cs-sim-card')) {
          simHost.innerHTML = renderPartSimulatorHTML();
          simHost.dataset.csSimSig = nextSimSig;
        } else {
          syncSimulatorLiveInPlace();
        }
      }
    }
    syncActiveVisualsInPlace();
  }

  function renderAccordion({ syncCarousels = false, immediateCarousels = false } = {}) {
    if (!popEl) return;
    updateAccordionDynamicParts();
    if (syncCarousels) {
      const g1Drawer = popEl.querySelector('#cs-vcar-g1');
      const g2Drawer = popEl.querySelector('#cs-vcar-g2');
      if (g1Drawer) syncVCarDrawer(g1Drawer, { immediate: immediateCarousels });
      if (g2Drawer) syncVCarDrawer(g2Drawer, { immediate: immediateCarousels });
    }
  }

  function setPaletteFanOpen(openState) {
    if (fanDeckOpen === openState) return;
    fanDeckOpen = openState;
    const wrap = popEl && popEl.querySelector('[data-cs-pal-browser]');
    const pill = popEl && popEl.querySelector('#color-accordion-pill');
    if (wrap) {
      wrap.classList.toggle('open', openState);
      wrap.classList.toggle('is-fanned', openState);
    }
    if (pill) {
      pill.classList.toggle('is-pal-fanned', Boolean(accordionExpanded && openState));
    }
  }

  function bindAccordionEvents() {
    if (!popEl || popEl._csAccBound) return;
    popEl._csAccBound = true;
    bindPaletteSiftEvents(popEl);

    popEl.addEventListener('pointerdown', e => {
      const sw = e.target.closest('[data-cs-drag-color]');
      if (sw && e.button === 0) {
        startSwatchDrag(e, sw.dataset.csDragColor);
        return;
      }
      const pickDrag = e.target.closest('[data-cs-drag-picker]');
      if (pickDrag && e.button === 0) {
        const pt = pickDrag.dataset.csDragPicker;
        const labels = { wheel: 'Colour Wheel', grid: 'Spectrum Grid', sliders: 'Sliders Picker' };
        startModuleDrag(e, {
          source: 'group2-tool',
          pickerType: pt,
          label: labels[pt] || 'Picker',
          ghostHtml: `<span class="cs-ghost-ico">${ICONS[pt] || ''}</span><span>${labels[pt] || 'Picker'}</span>`
        });
      }
    });

    // In-place top/bottom edge hover trigger for the Palette Browser Fan
    popEl.addEventListener('pointermove', e => {
      if (!accordionExpanded || studioData.group1Mode !== 'palettes' || pickerDropdownOpen) return;
      const wrap = e.target.closest('[data-cs-pal-browser]');
      if (!wrap) return;
      clearTimeout(fanCloseTimer);
      if (fanDeckOpen) return;
      if (e.target.closest('[data-cs-pal-edge], .cs-pal-fan-nav, .cs-pal-fan-card')) {
        setPaletteFanOpen(true);
        return;
      }
      const strip = wrap.querySelector('[data-cs-palette-hover-zone]');
      if (strip) {
        const r = strip.getBoundingClientRect();
        const relY = (e.clientY - r.top) / Math.max(1, r.height);
        if (relY <= 0.16 || relY >= 0.84) {
          setPaletteFanOpen(true);
        }
      }
    });

    popEl.addEventListener('pointerover', e => {
      if (!accordionExpanded || studioData.group1Mode !== 'palettes' || pickerDropdownOpen) return;
      if (e.target.closest('[data-cs-pal-edge], .cs-pal-fan-nav, .cs-pal-fan-card')) {
        clearTimeout(fanCloseTimer);
        setPaletteFanOpen(true);
      } else if (fanDeckOpen && e.target.closest('[data-cs-pal-browser]')) {
        clearTimeout(fanCloseTimer);
      }
    });

    popEl.addEventListener('pointerout', e => {
      const to = e.relatedTarget;
      const leftPalBrowser = e.target.closest('[data-cs-pal-browser]') && (!to || !to.closest || !to.closest('[data-cs-pal-browser]'));
      if (leftPalBrowser) {
        clearTimeout(fanCloseTimer);
        fanCloseTimer = setTimeout(() => {
          setPaletteFanOpen(false);
        }, 210);
      }
    });

    // Mouse-wheel palette sifting on the in-place palette browser strip
    popEl.addEventListener('wheel', e => {
      if (e.target.closest('[data-cs-pal-browser]')) {
        if (!accordionExpanded || studioData.group1Mode !== 'palettes') return;
        e.preventDefault();
        const dir = (e.deltaY || e.deltaX) > 0 ? 1 : -1;
        const all = getAllPalettes();
        if (!all.length) return;
        const curIdx = Math.max(0, all.findIndex(p => p.id === studioData.activePaletteId));
        const nextIdx = (curIdx + dir + all.length) % all.length;
        fanDeckIndex = nextIdx;
        studioData.activePaletteId = all[nextIdx].id;
        fanDeckOpen = true;
        saveStudioData();
        updateAccordionDynamicParts();
      }
    }, { passive: false });

    popEl.addEventListener('click', e => {
      e.stopPropagation();
      if (window._csSuppressNextClickUntil && performance.now() < window._csSuppressNextClickUntil) return;

      // Toggle Digital Paint Palette window
      if (e.target.closest('[data-cs-toggle-paintboard]')) {
        togglePaintBoardWindow();
        updateAccordionDynamicParts();
        return;
      }

      // Group 1 vertical carousel option click:
      // 1) If accordion is collapsed -> ONLY expand accordion horizontally (never jump straight to Palettes window!)
      // 2) If accordion is ALREADY expanded & Palettes is clicked -> open Palettes Browser/Library window!
      const g1Opt = e.target.closest('[data-cs-g1-opt]');
      if (g1Opt) {
        const mode = g1Opt.dataset.csG1Opt;
        const g1Drawer = popEl.querySelector('#cs-vcar-g1');
        const wasExpanded = accordionExpanded;
        const wasSame = studioData.group1Mode === mode;
        const slots = getVCarSlots(g1Drawer);
        const targetIdx = slots.findIndex(s => s.dataset.vcarVal === mode);
        studioData.group1Mode = mode;
        swatchScrollOffset = 0;
        pickerDropdownOpen = false;
        if (mode !== 'palettes') fanDeckOpen = false;

        if (!wasExpanded) {
          accordionExpanded = true;
        } else if (mode === 'palettes' && wasSame) {
          openPalettesWindow({ view: 'browser' });
        }
        saveStudioData();
        if (g1Drawer && targetIdx >= 0) {
          commitVCarSnap(g1Drawer, targetIdx, { boost: true, fast: true, clientY: e.clientY, fromClick: true });
          collapseVCarDrawer(g1Drawer);
        }
        updateAccordionDynamicParts();
        return;
      }

      // Group 2 vertical carousel option click:
      // If accordion is expanded -> smoothly collapse accordion back to compact two-icon pill!
      // Then trigger instant Eyedropper OR open/toggle the relevant picker dropdown.
      const g2Opt = e.target.closest('[data-cs-g2-opt]');
      if (g2Opt) {
        const tool = g2Opt.dataset.csG2Opt;
        const g2Drawer = popEl.querySelector('#cs-vcar-g2');
        const slots = getVCarSlots(g2Drawer);
        const targetIdx = slots.findIndex(s => s.dataset.vcarVal === tool);
        const wasExpanded = accordionExpanded;
        const wasSame = studioData.group2Tool === tool;
        studioData.group2Tool = tool;
        if (tool !== 'eyedropper') studioData.pickerMode = tool;

        if (wasExpanded) {
          accordionExpanded = false;
          fanDeckOpen = false;
          if (tool === 'eyedropper') {
            pickerDropdownOpen = false;
          } else {
            pickerDropdownOpen = true;
          }
        } else {
          if (tool === 'eyedropper') {
            pickerDropdownOpen = false;
          } else {
            pickerDropdownOpen = wasSame ? !pickerDropdownOpen : true;
          }
        }
        saveStudioData();
        if (g2Drawer && targetIdx >= 0) {
          commitVCarSnap(g2Drawer, targetIdx, { boost: true, fast: true, clientY: e.clientY, fromClick: true });
          collapseVCarDrawer(g2Drawer);
        }
        updateAccordionDynamicParts();
        if (tool === 'eyedropper') {
          runEyedropper();
        }
        return;
      }

      // In-place palette browser step arrows (^ / v)
      const fanStep = e.target.closest('[data-cs-fan-step]');
      if (fanStep) {
        const all = getAllPalettes();
        if (!all.length) return;
        const dir = Number(fanStep.dataset.csFanStep) || 1;
        const curIdx = Math.max(0, all.findIndex(p => p.id === studioData.activePaletteId));
        const nextIdx = (curIdx + dir + all.length) % all.length;
        fanDeckIndex = nextIdx;
        studioData.activePaletteId = all[nextIdx].id;
        fanDeckOpen = true;
        saveStudioData();
        updateAccordionDynamicParts();
        return;
      }

      // Clicking a peeking upper/lower palette card selects it immediately in-place
      const fanSel = e.target.closest('[data-cs-fan-select]');
      if (fanSel) {
        const pid = fanSel.dataset.csFanSelect;
        const all = getAllPalettes();
        studioData.activePaletteId = pid;
        fanDeckIndex = Math.max(0, all.findIndex(p => p.id === pid));
        fanDeckOpen = true;
        saveStudioData();
        updateAccordionDynamicParts();
        return;
      }

      // Favourites / Recents strip arrows
      const stripStep = e.target.closest('[data-cs-strip-step]');
      if (stripStep) {
        swatchScrollOffset += Number(stripStep.dataset.csStripStep) || 0;
        updateAccordionDynamicParts();
        return;
      }

      // Surface extras (Transparent, Glass, No colour, Auto)
      const extraVal = e.target.closest('[data-cs-extra-val]');
      if (extraVal) {
        applyColorToActiveTarget(extraVal.dataset.csExtraVal);
        return;
      }

      // Paper patterns shortcut
      if (e.target.closest('[data-cs-open-paper]')) {
        const fillMenu = document.getElementById('fill-submenu');
        if (fillMenu && typeof openSubDropdownAnchored === 'function') {
          close();
          const btn = document.getElementById('btn-fill-trigger') || activeAnchorEl;
          openSubDropdownAnchored('fill-submenu', btn);
        }
        return;
      }

      // Simulator part click — update selection cleanly in place (zero DOM rebuild or dropdown jump)
      const partEl = e.target.closest('[data-cs-part]');
      if (partEl && activeTarget) {
        activePartKey = partEl.dataset.csPart;
        const parts = activeTarget.getParts();
        const found = parts.find(p => p.key === activePartKey);
        if (found && normHex(found.color)) {
          activeColorHex = normHex(found.color);
          activeHsv = hexToHsv(activeColorHex);
        }
        syncActiveVisualsInPlace();
        return;
      }

      // Favourite colour toggle
      const favBtn = e.target.closest('[data-cs-toggle-fav-color]');
      if (favBtn) {
        toggleFavColor(favBtn.dataset.csToggleFavColor);
        updateAccordionDynamicParts();
        if (studioData.windows.paintBoard.open) renderPaintBoardWindow();
        return;
      }

      // Apply swatch colour
      const sw = e.target.closest('[data-cs-apply-color]');
      if (sw) {
        applyColorToActiveTarget(sw.dataset.csApplyColor);
      }
    });
  }

  // ---------- Surface 2: Movable, Resizable PALETTES Window (Browser + Library + Creator) ----------
  function ensurePalettesWindow() {
    if (palettesWinEl && palettesWinEl.isConnected) return palettesWinEl;
    palettesWinEl = document.createElement('div');
    palettesWinEl.id = 'cs-palettes-window';
    palettesWinEl.className = 'cs-float-win cs-palettes-win';
    palettesWinEl.setAttribute('role', 'dialog');
    palettesWinEl.setAttribute('aria-label', 'Palettes Browser and Library');
    document.body.appendChild(palettesWinEl);
    bindFloatingWindowChrome(palettesWinEl, 'palettes', { minW: 290, minH: 330, maxW: 560, maxH: 720 });
    bindPalettesWindowEvents();
    return palettesWinEl;
  }

  function renderPaletteRowHTML(pal, { showManage = false } = {}) {
    const isFav = isFavPalette(pal.id);
    const isActive = pal.id === studioData.activePaletteId;
    const stripCls = `cs-win-pal-strip is-${studioData.stripStyle || 'flush'}`;
    const swatches = pal.colors.map(hex => {
      const sel = hex.toLowerCase() === activeColorHex.toLowerCase();
      return `<button type="button" class="cs-win-sw ${sel ? 'active' : ''}" data-cs-apply-color="${esc(hex)}" data-cs-drag-color="${esc(hex)}" style="background:${esc(hex)};" title="${esc(hex.toUpperCase())}" aria-label="${esc(hex)}"></button>`;
    }).join('');
    return `
      <div class="cs-win-pal-card ${isActive ? 'is-active' : ''}" data-cs-pal-row="${esc(pal.id)}">
        <div class="cs-win-pal-main">
          <div class="${stripCls}" data-cs-sift-strip="h">${swatches}</div>
          <div class="cs-win-pal-meta">
            <button type="button" class="cs-win-pal-name" data-cs-select-pal="${esc(pal.id)}" title="Set active in accordion">${esc(pal.name)}</button>
            <div class="cs-win-pal-acts">
              ${showManage && !pal.builtin ? `
                <button type="button" class="cs-win-txt-act" data-cs-edit-pal="${esc(pal.id)}">Edit</button>
                <button type="button" class="cs-win-txt-act is-danger" data-cs-del-pal="${esc(pal.id)}">Delete</button>
              ` : ''}
              <button type="button" class="cs-win-ico-act" data-cs-drag-palette="${esc(pal.id)}" title="Drag palette to Digital Paint Palette" aria-label="Drag palette">${ICONS.grip}</button>
            </div>
          </div>
        </div>
        <button type="button" class="cs-win-heart ${isFav ? 'is-fav' : ''}" data-cs-fav-pal="${esc(pal.id)}" title="${isFav ? 'Unfavourite palette' : 'Favourite palette'}" aria-label="Toggle favourite palette">
          ${isFav ? ICONS.favouritesFilled : ICONS.favourites}
        </button>
      </div>`;
  }

  function renderPalettesCreatorHTML() {
    if (!creatorDraft) {
      creatorDraft = {
        id: null,
        name: 'My Palette',
        colors: ['#f0e8e6', '#ebaec0', '#8e6e68', '#4d4b52'],
        editIdx: 0
      };
    }
    const idx = Math.max(0, Math.min(creatorDraft.colors.length - 1, creatorDraft.editIdx || 0));
    creatorDraft.editIdx = idx;
    const curStop = creatorDraft.colors[idx] || '#8e6e68';
    const stopsHtml = creatorDraft.colors.map((c, i) => `
      <div class="cs-creator-stop ${i === idx ? 'is-selected' : ''}" data-cs-creator-stop="${i}">
        <span class="cs-creator-stop-swatch" style="background:${esc(c)};"></span>
        ${creatorDraft.colors.length > 2 ? `<button type="button" class="cs-creator-stop-rm" data-cs-creator-rm="${i}" aria-label="Remove colour">×</button>` : ''}
      </div>`).join('');

    return `
      <div class="cs-creator-pane">
        <div class="cs-creator-head">
          <span class="cs-creator-title">${creatorDraft.id ? 'Edit Palette' : 'Create Colour Palette'}</span>
          <button type="button" class="cs-win-txt-act" data-cs-creator-cancel="1">Back</button>
        </div>
        <input type="text" class="cs-creator-name-inp" data-cs-creator-name="1" value="${esc(creatorDraft.name)}" placeholder="Palette name..." maxlength="40"/>
        <div class="cs-creator-preview-strip" data-cs-sift-strip="h">
          ${creatorDraft.colors.map(c => `<span style="background:${esc(c)};"></span>`).join('')}
        </div>
        <div class="cs-creator-stops-row">
          ${stopsHtml}
          ${creatorDraft.colors.length < 12 ? `<button type="button" class="cs-creator-add-btn" data-cs-creator-add="1" title="Add colour stop">${ICONS.plus}</button>` : ''}
        </div>
        <div class="cs-creator-stop-editor">
          <input type="color" class="cs-creator-native-color" data-cs-creator-color-inp="1" value="${esc(curStop)}" aria-label="Pick stop colour"/>
          <input type="text" class="cs-hex-inp" data-cs-creator-hex-inp="1" value="${esc(curStop.toUpperCase())}" maxlength="7" aria-label="Stop hex"/>
          <button type="button" class="cs-win-txt-act" data-cs-creator-use-active="1" title="Use current active colour">Use active</button>
        </div>
        <div class="cs-creator-foot">
          <button type="button" class="cs-btn-ghost" data-cs-creator-cancel="1">Cancel</button>
          <button type="button" class="cs-btn-primary" data-cs-creator-save="1">Save Palette</button>
        </div>
      </div>`;
  }

  function renderPalettesWindow() {
    if (!palettesWinEl) return;
    const st = studioData.windows.palettes;
    const view = creatorDraft ? 'creator' : (st.view || 'browser');
    const isLib = view === 'library';

    let bodyHtml = '';
    if (view === 'creator') {
      bodyHtml = renderPalettesCreatorHTML();
    } else if (view === 'browser') {
      const q = paletteSearch.trim().toLowerCase();
      const filtered = getAllPalettes().filter(p => !q || p.name.toLowerCase().includes(q));
      bodyHtml = `
        <div class="cs-win-search-row">
          <span class="cs-win-search-ico">${ICONS.search}</span>
          <input type="search" class="cs-win-search-inp" data-cs-pal-search="1" value="${esc(paletteSearch)}" placeholder="Search palettes..." aria-label="Search palettes"/>
        </div>
        <div class="cs-win-scroll">
          ${filtered.length
            ? filtered.map(p => renderPaletteRowHTML(p, { showManage: false })).join('')
            : `<div class="cs-empty-state">
                <p>No palettes match "${esc(paletteSearch)}".</p>
                <button type="button" class="cs-btn-primary" data-cs-open-creator="1">Create Palette</button>
              </div>`}
        </div>`;
    } else {
      const all = getAllPalettes();
      const favPals = all.filter(p => isFavPalette(p.id));
      const shown = st.libFilter === 'all' ? all : favPals;
      const favStackHtml = st.libFilter === 'favs' && favPals.length
        ? `<div class="cs-fave-pals-stack" aria-label="Favourite palette paper strips">
            ${favPals.slice(0, 4).map(p => `
              <button type="button" class="cs-paper-strip-col ${p.id === studioData.activePaletteId ? 'is-active' : ''}" data-cs-sift-strip="v" data-cs-select-pal="${esc(p.id)}" data-cs-drag-palette="${esc(p.id)}" title="${esc(p.name)} · Click to activate or drag to Paint Palette">
                ${p.colors.map(c => `<span class="cs-paper-layer" style="background:${esc(c)};"></span>`).join('')}
              </button>`).join('')}
          </div>`
        : '';
      bodyHtml = `
        <div class="cs-lib-bar">
          <div class="cs-seg" role="tablist">
            <button type="button" class="cs-seg-btn ${st.libFilter === 'favs' ? 'active' : ''}" data-cs-lib-filter="favs">Favourites</button>
            <button type="button" class="cs-seg-btn ${st.libFilter === 'all' ? 'active' : ''}" data-cs-lib-filter="all">All</button>
          </div>
          <div class="cs-strip-style-group" role="group" aria-label="Strip style">
            <button type="button" class="cs-style-dot ${studioData.stripStyle === 'flush' ? 'active' : ''}" data-cs-strip-style="flush" title="Flush strip"><span></span><span></span><span></span></button>
            <button type="button" class="cs-style-dot is-spaced ${studioData.stripStyle === 'spaced' ? 'active' : ''}" data-cs-strip-style="spaced" title="Spaced tiles"><span></span><span></span><span></span></button>
            <button type="button" class="cs-style-dot is-soft ${studioData.stripStyle === 'soft' ? 'active' : ''}" data-cs-strip-style="soft" title="Soft rounded"><span></span><span></span><span></span></button>
          </div>
        </div>
        <div class="cs-win-scroll">
          ${favStackHtml}
          ${shown.length
            ? shown.map(p => renderPaletteRowHTML(p, { showManage: true })).join('')
            : `<div class="cs-empty-state">
                <p>No favourite palettes yet. Heart any palette in the Browser or create your own.</p>
                <button type="button" class="cs-btn-primary" data-cs-open-creator="1">Create Palette</button>
              </div>`}
        </div>
        <button type="button" class="cs-lib-fab" data-cs-open-creator="1" title="Create colour palette" aria-label="Create colour palette">${ICONS.plus}</button>`;
    }

    palettesWinEl.innerHTML = `
      <div class="cs-win-head">
        <button type="button" class="cs-win-nav-ico ${!isLib && !creatorDraft ? 'active' : ''}" data-cs-pal-view="browser" title="Palette Browser" aria-label="Palette Browser">
          ${isLib ? ICONS.paintPalette : ICONS.search}
        </button>
        <span class="cs-win-title">Palettes</span>
        <div class="cs-win-head-right">
          <button type="button" class="cs-win-nav-ico ${isLib ? 'active' : ''}" data-cs-pal-view="library" title="Palette Library" aria-label="Palette Library">
            ${isLib ? ICONS.folderSolid : ICONS.folder}
          </button>
          <button type="button" class="cs-win-close" data-cs-close-pal-win="1" title="Close" aria-label="Close Palettes window">${ICONS.close}</button>
        </div>
      </div>
      <div class="cs-win-body">${bodyHtml}</div>
      <div class="cs-win-resize" aria-hidden="true"></div>
    `;

    applyWinBoundsToEl(palettesWinEl, st);
  }

  function bindPalettesWindowEvents() {
    if (!palettesWinEl || palettesWinEl._csEvBound) return;
    palettesWinEl._csEvBound = true;
    bindPaletteSiftEvents(palettesWinEl);

    palettesWinEl.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const sw = e.target.closest('[data-cs-drag-color]');
      if (sw) {
        startSwatchDrag(e, sw.dataset.csDragColor);
        return;
      }
      const palDrag = e.target.closest('[data-cs-drag-palette]');
      if (palDrag) {
        const pal = getPaletteById(palDrag.dataset.csDragPalette);
        if (!pal) return;
        startModuleDrag(e, {
          source: 'palettes-win',
          paletteId: pal.id,
          label: pal.name,
          ghostHtml: `<span class="cs-ghost-strip">${pal.colors.slice(0, 6).map(c => `<i style="background:${esc(c)};"></i>`).join('')}</span><span>${esc(pal.name)}</span>`
        });
      }
    });

    palettesWinEl.addEventListener('input', e => {
      if (e.target.matches('[data-cs-pal-search]')) {
        paletteSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderPalettesWindow();
        const inp = palettesWinEl.querySelector('[data-cs-pal-search]');
        if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }
        return;
      }
      if (creatorDraft && e.target.matches('[data-cs-creator-name]')) {
        creatorDraft.name = e.target.value;
        return;
      }
      if (creatorDraft && e.target.matches('[data-cs-creator-color-inp]')) {
        const hex = normHex(e.target.value);
        if (hex) {
          creatorDraft.colors[creatorDraft.editIdx] = hex;
          renderPalettesWindow();
        }
      }
    });

    palettesWinEl.addEventListener('change', e => {
      if (creatorDraft && e.target.matches('[data-cs-creator-hex-inp]')) {
        const v = e.target.value.trim();
        const hex = normHex(v.startsWith('#') ? v : `#${v}`);
        if (hex) {
          creatorDraft.colors[creatorDraft.editIdx] = hex;
          renderPalettesWindow();
        }
      }
    });

    palettesWinEl.addEventListener('click', e => {
      e.stopPropagation();
      if (window._csSuppressNextClickUntil && performance.now() < window._csSuppressNextClickUntil) return;

      if (e.target.closest('[data-cs-close-pal-win]')) {
        closePalettesWindow();
        return;
      }
      const viewBtn = e.target.closest('[data-cs-pal-view]');
      if (viewBtn) {
        creatorDraft = null;
        studioData.windows.palettes.view = viewBtn.dataset.csPalView;
        saveStudioData();
        renderPalettesWindow();
        return;
      }
      const libFilter = e.target.closest('[data-cs-lib-filter]');
      if (libFilter) {
        studioData.windows.palettes.libFilter = libFilter.dataset.csLibFilter;
        saveStudioData();
        renderPalettesWindow();
        return;
      }
      const styleBtn = e.target.closest('[data-cs-strip-style]');
      if (styleBtn) {
        studioData.stripStyle = styleBtn.dataset.csStripStyle;
        saveStudioData();
        renderPalettesWindow();
        renderAccordion();
        if (studioData.windows.paintBoard.open) renderPaintBoardWindow();
        return;
      }
      if (e.target.closest('[data-cs-open-creator]')) {
        creatorDraft = {
          id: null,
          name: paletteSearch.trim() || 'My Palette',
          colors: ['#f0e8e6', '#f8d5de', '#c48a9c', '#6d5250'],
          editIdx: 0
        };
        renderPalettesWindow();
        return;
      }
      const editPal = e.target.closest('[data-cs-edit-pal]');
      if (editPal) {
        const pal = studioData.customPalettes.find(p => p.id === editPal.dataset.csEditPal);
        if (pal) {
          creatorDraft = { id: pal.id, name: pal.name, colors: [...pal.colors], editIdx: 0 };
          renderPalettesWindow();
        }
        return;
      }
      const delPal = e.target.closest('[data-cs-del-pal]');
      if (delPal) {
        deletePalette(delPal.dataset.csDelPal);
        renderPalettesWindow();
        renderAccordion();
        if (studioData.windows.paintBoard.open) renderPaintBoardWindow();
        return;
      }
      if (creatorDraft) {
        if (e.target.closest('[data-cs-creator-cancel]')) {
          creatorDraft = null;
          renderPalettesWindow();
          return;
        }
        const rmStop = e.target.closest('[data-cs-creator-rm]');
        if (rmStop) {
          const idx = Number(rmStop.dataset.csCreatorRm);
          if (creatorDraft.colors.length > 2) {
            creatorDraft.colors.splice(idx, 1);
            creatorDraft.editIdx = Math.max(0, Math.min(creatorDraft.colors.length - 1, creatorDraft.editIdx));
            renderPalettesWindow();
          }
          return;
        }
        const selStop = e.target.closest('[data-cs-creator-stop]');
        if (selStop) {
          creatorDraft.editIdx = Number(selStop.dataset.csCreatorStop) || 0;
          renderPalettesWindow();
          return;
        }
        if (e.target.closest('[data-cs-creator-add]')) {
          creatorDraft.colors.push(activeColorHex || '#8e6e68');
          creatorDraft.editIdx = creatorDraft.colors.length - 1;
          renderPalettesWindow();
          return;
        }
        if (e.target.closest('[data-cs-creator-use-active]')) {
          creatorDraft.colors[creatorDraft.editIdx] = activeColorHex || '#8e6e68';
          renderPalettesWindow();
          return;
        }
        if (e.target.closest('[data-cs-creator-save]')) {
          if (creatorDraft.id) updatePalette(creatorDraft.id, creatorDraft.name, creatorDraft.colors);
          else createPalette(creatorDraft.name, creatorDraft.colors);
          creatorDraft = null;
          studioData.windows.palettes.view = 'library';
          renderPalettesWindow();
          renderAccordion();
          return;
        }
      }
      const favPal = e.target.closest('[data-cs-fav-pal]');
      if (favPal) {
        toggleFavPalette(favPal.dataset.csFavPal);
        renderPalettesWindow();
        return;
      }
      const selPal = e.target.closest('[data-cs-select-pal]');
      if (selPal) {
        studioData.activePaletteId = selPal.dataset.csSelectPal;
        studioData.group1Mode = 'palettes';
        saveStudioData();
        renderPalettesWindow();
        renderAccordion({ syncCarousels: true });
        return;
      }
      const sw = e.target.closest('[data-cs-apply-color]');
      if (sw) {
        applyColorToActiveTarget(sw.dataset.csApplyColor);
      }
    });
  }

  function openPalettesWindow({ view = null } = {}) {
    ensurePalettesWindow();
    const st = studioData.windows.palettes;
    if (view) st.view = view;
    st.open = true;
    if (!Number.isFinite(st.x)) {
      st.x = Math.max(16, (window.innerWidth || 1280) - st.w - 360);
      st.y = 92;
    }
    bringWindowToFront('palettes', palettesWinEl);
    renderPalettesWindow();
    palettesWinEl.classList.add('open');
    saveStudioData();
  }

  function closePalettesWindow() {
    studioData.windows.palettes.open = false;
    creatorDraft = null;
    if (palettesWinEl) palettesWinEl.classList.remove('open');
    saveStudioData();
  }

  // ---------- Surface 3: Movable, Resizable Auto-Sizing DIGITAL PAINT PALETTE Window (Snap-to-Grid) ----------
  function ensurePaintBoardWindow() {
    if (paintBoardWinEl && paintBoardWinEl.isConnected) return paintBoardWinEl;
    paintBoardWinEl = document.createElement('div');
    paintBoardWinEl.id = 'cs-paint-board-window';
    paintBoardWinEl.className = 'cs-float-win cs-paint-board-win';
    paintBoardWinEl.setAttribute('role', 'dialog');
    paintBoardWinEl.setAttribute('aria-label', 'Digital Paint Palette');
    document.body.appendChild(paintBoardWinEl);
    bindFloatingWindowChrome(paintBoardWinEl, 'paintBoard', {
      minW: 224,
      minH: 150,
      maxW: 580,
      maxH: 720,
      autoHeightSupported: true,
      onResizeDone: () => hydratePickerCanvases(paintBoardWinEl)
    });
    bindPaintBoardEvents();
    return paintBoardWinEl;
  }

  function renderPaintBoardModuleHTML(mod, allItems) {
    const spanCls = `cs-pb-span-${mod.span || 3}`;
    const blockControls = `
      <span class="cs-pb-blk-drag" data-pb-drag-mod="${esc(mod.id)}" title="Drag to rearrange or place side-by-side" aria-hidden="true">${ICONS.grip}</span>
      <button type="button" class="cs-pb-blk-rm" data-pb-rm-mod="${esc(mod.id)}" title="Remove" aria-label="Remove">${ICONS.close}</button>
      <div class="cs-pb-blk-resize" data-pb-resize-mod="${esc(mod.id)}" title="Drag to resize · Double-click to cycle width" aria-hidden="true"></div>`;

    if (mod.kind === 'wells') {
      const cols = Array.isArray(mod.colors) ? mod.colors : [];
      const isCol = mod.span === 1;
      const sideItems = (allItems || []).filter(it => it.id !== mod.id && (it.span || 3) <= 3).length;
      const rowSpanCls = isCol ? `is-rows-${Math.max(1, Math.min(3, sideItems))}` : '';
      return `
        <div class="cs-pb-module cs-pb-wells ${spanCls} ${isCol ? 'is-vertical' : 'is-horizontal'} ${rowSpanCls}" data-pb-id="${esc(mod.id)}" data-pb-kind="wells">
          ${blockControls}
          <div class="cs-pb-wells-list">
            ${cols.map((hex, idx) => `
              <div class="cs-pb-well-wrap">
                <button type="button" class="cs-pb-well ${hex.toLowerCase() === activeColorHex.toLowerCase() ? 'active' : ''}" data-cs-apply-color="${esc(hex)}" data-cs-drag-color="${esc(hex)}" style="background:${esc(hex)};" title="${esc(hex.toUpperCase())}" aria-label="${esc(hex)}"></button>
                <button type="button" class="cs-pb-well-rm" data-pb-rm-well="${esc(mod.id)}" data-pb-well-idx="${idx}" aria-label="Remove colour well">×</button>
              </div>`).join('')}
            <button type="button" class="cs-pb-well-add" data-pb-add-well="${esc(mod.id)}" title="Pin active colour" aria-label="Pin active colour">${ICONS.plus}</button>
          </div>
        </div>`;
    }

    if (mod.kind === 'palette') {
      const pal = getPaletteById(mod.paletteId);
      const stripCls = `cs-pb-pal-strip is-${studioData.stripStyle || 'flush'}`;
      return `
        <div class="cs-pb-module cs-pb-palette ${spanCls}" data-pb-id="${esc(mod.id)}" data-pb-kind="palette" title="${esc(pal.name)} · Drag edge to rearrange">
          ${blockControls}
          <div class="${stripCls}" data-cs-sift-strip="h">
            ${pal.colors.map(hex => `
              <button type="button" class="cs-win-sw ${hex.toLowerCase() === activeColorHex.toLowerCase() ? 'active' : ''}" data-cs-apply-color="${esc(hex)}" data-cs-drag-color="${esc(hex)}" style="background:${esc(hex)};" title="${esc(pal.name)} · ${esc(hex.toUpperCase())}" aria-label="${esc(hex)}"></button>
            `).join('')}
          </div>
        </div>`;
    }

    if (mod.kind === 'picker') {
      const pType = mod.pickerType || 'grid';
      return `
        <div class="cs-pb-module cs-pb-picker ${spanCls}" data-pb-id="${esc(mod.id)}" data-pb-kind="picker">
          ${blockControls}
          ${renderPickerWidgetHTML(pType, { compact: true, idPrefix: mod.id })}
        </div>`;
    }

    // favorites row
    const favs = studioData.favColors.slice(0, 10);
    return `
      <div class="cs-pb-module cs-pb-favorites ${spanCls}" data-pb-id="${esc(mod.id)}" data-pb-kind="favorites">
        ${blockControls}
        <div class="cs-pb-fav-row">
          <span class="cs-pb-fav-ico">${ICONS.favourites}</span>
          <div class="cs-pb-fav-swatches">
            ${favs.length
              ? favs.map(hex => `<button type="button" class="cs-squircle-sw ${hex.toLowerCase() === activeColorHex.toLowerCase() ? 'active' : ''}" data-cs-apply-color="${esc(hex)}" data-cs-drag-color="${esc(hex)}" style="background:${esc(hex)};" title="${esc(hex.toUpperCase())}" aria-label="${esc(hex)}"></button>`).join('')
              : `<span class="cs-strip-empty">Drop or heart colours</span>`}
            <button type="button" class="cs-pb-well-add is-squircle" data-cs-toggle-fav-color="${esc(activeColorHex)}" title="Add active colour to favourites" aria-label="Add active colour">${ICONS.plus}</button>
          </div>
        </div>
      </div>`;
  }

  function renderPaintBoardWindow() {
    if (!paintBoardWinEl) return;
    const items = studioData.paintBoardItems || [];

    const addMenuHtml = pbAddMenuOpen ? `
      <div class="cs-pb-add-menu" data-pb-add-menu="1">
        <button type="button" data-pb-add-kind="palette">Active Palette Strip</button>
        <button type="button" data-pb-add-kind="picker" data-pb-picker-type="grid">Spectrum Grid Picker</button>
        <button type="button" data-pb-add-kind="picker" data-pb-picker-type="wheel">Colour Wheel Picker</button>
        <button type="button" data-pb-add-kind="picker" data-pb-picker-type="sliders">Sliders Picker</button>
        <button type="button" data-pb-add-kind="wells">Paint Wells Column</button>
        <button type="button" data-pb-add-kind="favorites">Favourites Row</button>
        <div class="cs-pb-add-sep"></div>
        <button type="button" data-pb-open-palettes="1">Browse Palettes to Drag...</button>
        <button type="button" data-pb-reset="1">Reset Default Board</button>
      </div>` : '';

    paintBoardWinEl.classList.toggle('is-empty-board', items.length === 0);
    paintBoardWinEl.innerHTML = `
      <div class="cs-win-head">
        <span class="cs-win-head-ico">${ICONS.paintPalette}</span>
        <span class="cs-win-title">Digital Paint Palette</span>
        <div class="cs-win-head-right">
          <button type="button" class="cs-win-nav-ico ${pbAddMenuOpen ? 'active' : ''}" data-pb-toggle-add="1" title="Add module to board" aria-label="Add module">${ICONS.plus}</button>
          <button type="button" class="cs-win-close" data-cs-close-pb-win="1" title="Close" aria-label="Close Digital Paint Palette">${ICONS.close}</button>
        </div>
      </div>
      ${addMenuHtml}
      <div class="cs-win-body cs-pb-body">
        ${items.length
          ? `<div class="cs-pb-grid">${items.map(mod => renderPaintBoardModuleHTML(mod, items)).join('')}</div>`
          : `<div class="cs-empty-state cs-pb-empty">
              <p>Drag palettes, pickers, or colours here to build your custom palette.</p>
              <button type="button" class="cs-btn-primary" data-pb-reset="1">Load Starter Board</button>
            </div>`}
      </div>
      <div class="cs-win-resize" title="Drag to resize · Double-click to auto-fit" aria-hidden="true"></div>
    `;

    applyPaintBoardAutoBounds();
    hydratePickerCanvases(paintBoardWinEl);
  }

  function bindPaintBoardEvents() {
    if (!paintBoardWinEl || paintBoardWinEl._csEvBound) return;
    paintBoardWinEl._csEvBound = true;
    bindPaletteSiftEvents(paintBoardWinEl);

    paintBoardWinEl.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const resizeHandle = e.target.closest('[data-pb-resize-mod]');
      if (resizeHandle) {
        startPaintBoardBlockResize(e, resizeHandle.dataset.pbResizeMod);
        return;
      }
      const dragHandle = e.target.closest('[data-pb-drag-mod]');
      if (dragHandle) {
        startPaintBoardBlockDrag(e, dragHandle.dataset.pbDragMod);
        return;
      }
      const sw = e.target.closest('[data-cs-drag-color]');
      if (sw) {
        startSwatchDrag(e, sw.dataset.csDragColor);
        return;
      }
      if (e.target.closest('button, input, canvas, .cs-spec-cell, [data-pb-rm-mod], [data-pb-rm-well], [data-pb-add-well]')) {
        return;
      }
      const modEl = e.target.closest('.cs-pb-module[data-pb-id]');
      if (modEl) {
        startPaintBoardBlockDrag(e, modEl.dataset.pbId);
      }
    });

    paintBoardWinEl.addEventListener('dblclick', e => {
      const resizeHandle = e.target.closest('[data-pb-resize-mod]');
      if (resizeHandle) {
        e.stopPropagation();
        cyclePaintBoardSpan(resizeHandle.dataset.pbResizeMod);
      }
    });

    paintBoardWinEl.addEventListener('click', e => {
      e.stopPropagation();
      if (window._csSuppressNextClickUntil && performance.now() < window._csSuppressNextClickUntil) return;

      if (e.target.closest('[data-cs-close-pb-win]')) {
        closePaintBoardWindow();
        renderAccordion();
        return;
      }
      if (e.target.closest('[data-pb-toggle-add]')) {
        pbAddMenuOpen = !pbAddMenuOpen;
        renderPaintBoardWindow();
        return;
      }
      const addKind = e.target.closest('[data-pb-add-kind]');
      if (addKind) {
        pbAddMenuOpen = false;
        addPaintBoardModule(addKind.dataset.pbAddKind, { pickerType: addKind.dataset.pbPickerType });
        return;
      }
      if (e.target.closest('[data-pb-open-palettes]')) {
        pbAddMenuOpen = false;
        renderPaintBoardWindow();
        openPalettesWindow({ view: 'browser' });
        return;
      }
      if (e.target.closest('[data-pb-reset]')) {
        pbAddMenuOpen = false;
        studioData.paintBoardItems = DEFAULT_PAINT_BOARD_ITEMS.map(it => ({ ...it, colors: it.colors ? [...it.colors] : undefined }));
        resetPaintBoardAutoSize();
        saveStudioData();
        renderPaintBoardWindow();
        return;
      }
      const spanBtn = e.target.closest('[data-pb-cycle-span]');
      if (spanBtn) {
        cyclePaintBoardSpan(spanBtn.dataset.pbCycleSpan);
        return;
      }
      const rmBtn = e.target.closest('[data-pb-rm-mod]');
      if (rmBtn) {
        removePaintBoardModule(rmBtn.dataset.pbRmMod);
        return;
      }
      const addWell = e.target.closest('[data-pb-add-well]');
      if (addWell) {
        addColorToPaintBoardWells(activeColorHex, addWell.dataset.pbAddWell);
        return;
      }
      const rmWell = e.target.closest('[data-pb-rm-well]');
      if (rmWell) {
        const mod = studioData.paintBoardItems.find(it => it.id === rmWell.dataset.pbRmWell);
        const idx = Number(rmWell.dataset.pbWellIdx);
        if (mod && Array.isArray(mod.colors) && idx >= 0) {
          mod.colors.splice(idx, 1);
          resetPaintBoardAutoSize();
          saveStudioData();
          renderPaintBoardWindow();
        }
        return;
      }
      const favBtn = e.target.closest('[data-cs-toggle-fav-color]');
      if (favBtn) {
        toggleFavColor(favBtn.dataset.csToggleFavColor);
        renderPaintBoardWindow();
        renderAccordion();
        return;
      }
      const sw = e.target.closest('[data-cs-apply-color]');
      if (sw) {
        applyColorToActiveTarget(sw.dataset.csApplyColor);
        return;
      }
      if (pbAddMenuOpen && !e.target.closest('[data-pb-add-menu]')) {
        pbAddMenuOpen = false;
        renderPaintBoardWindow();
      }
    });
  }

  function openPaintBoardWindow() {
    ensurePaintBoardWindow();
    const st = studioData.windows.paintBoard;
    st.open = true;
    if (!Number.isFinite(st.x)) {
      const targetW = st.customW ? st.w : computePaintBoardAutoWidth(studioData.paintBoardItems);
      st.x = Math.max(16, (window.innerWidth || 1280) - targetW - 24);
      st.y = 92;
    }
    bringWindowToFront('paintBoard', paintBoardWinEl);
    paintBoardWinEl.classList.add('open');
    renderPaintBoardWindow();
    saveStudioData();
  }

  function closePaintBoardWindow() {
    studioData.windows.paintBoard.open = false;
    pbAddMenuOpen = false;
    if (paintBoardWinEl) paintBoardWinEl.classList.remove('open');
    saveStudioData();
  }

  function togglePaintBoardWindow() {
    if (studioData.windows.paintBoard.open) closePaintBoardWindow();
    else openPaintBoardWindow();
  }

  // ---------- Open / Close / Public API ----------
  function open(target, anchorEl, { tab = null, openPalettes = false } = {}) {
    ensurePopover();
    activeTarget = target || null;
    activeAnchorEl = anchorEl || activeAnchorEl;
    if (activeTarget) {
      const parts = activeTarget.getParts();
      if (parts.length) {
        activePartKey = parts[0].key;
        const hex = normHex(parts[0].color);
        if (hex) {
          activeColorHex = hex;
          activeHsv = hexToHsv(hex);
        }
      }
    }
    // Always open in compact collapsed resting pill ([SwatchBook] [Wheel]) + squircle Paint Palette button
    accordionExpanded = false;
    fanDeckOpen = false;
    pickerDropdownOpen = false;
    swatchScrollOffset = 0;

    if (tab === 'palettes' || openPalettes) {
      studioData.group1Mode = 'palettes';
    }
    if (popEl) {
      popEl.querySelectorAll('.cs-vcar-drawer').forEach(d => {
        clearVCarTimers(d);
        d.classList.remove('is-open');
      });
    }
    renderAccordion({ syncCarousels: true, immediateCarousels: true });
    popEl.classList.add('open');
    if (anchorEl && typeof positionPopoverClamped === 'function') {
      positionPopoverClamped(popEl, anchorEl, { gap: 10, preferAbove: false });
    }
    if (openPalettes) {
      openPalettesWindow({ view: 'browser' });
    }
  }

  function close() {
    if (popEl) {
      popEl.classList.remove('open');
      popEl.querySelectorAll('.cs-vcar-drawer').forEach(collapseVCarDrawer);
    }
    clearTimeout(fanCloseTimer);
    accordionExpanded = false;
    fanDeckOpen = false;
    pickerDropdownOpen = false;
    document.querySelectorAll('#btn-audio-play-pill-color, #btn-audio-nav-pill-color, #float-btn-vinyl-color, #btn-fill-trigger, #btn-card-text-color, #btn-map-text-color').forEach(b => {
      if (b.id === 'btn-audio-play-pill-color' || b.id === 'btn-audio-nav-pill-color' || b.id === 'float-btn-vinyl-color') {
        b.classList.remove('active');
        b.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function isOpen() {
    return Boolean(popEl && popEl.classList.contains('open'));
  }

  function refreshIfOpen() {
    if (popEl && popEl.classList.contains('open')) updateAccordionDynamicParts({ forceSim: true });
    if (studioData.windows.paintBoard.open) renderPaintBoardWindow();
  }

  // Click-outside closes ONLY the contextual accordion pill (NOT the pinned floating Palettes or Paint Palette windows!)
  document.addEventListener('pointerdown', e => {
    if (!popEl || !popEl.classList.contains('open')) return;
    if (popEl.contains(e.target)) return;
    if (palettesWinEl && palettesWinEl.contains(e.target)) return;
    if (paintBoardWinEl && paintBoardWinEl.contains(e.target)) return;
    if (e.target.closest && e.target.closest(
      '[data-cs-open-trigger], #btn-audio-play-pill-color, #btn-audio-nav-pill-color, #float-btn-vinyl-color, #btn-audio-play-sim, #btn-audio-nav-sim, #btn-fill-palettes, #btn-fill-trigger, #btn-att-color-sim, #btn-card-text-color, #btn-map-text-color, #btn-line-color-trigger, #sel-color-drawer, #sel-color-submenu'
    )) return;
    close();
  });

  window.addEventListener('resize', () => {
    if (studioData.windows.palettes.open && palettesWinEl) applyWinBoundsToEl(palettesWinEl, studioData.windows.palettes);
    if (studioData.windows.paintBoard.open && paintBoardWinEl) applyPaintBoardAutoBounds();
  });

  window.ColorStudio = {
    open,
    close,
    isOpen,
    refreshIfOpen,
    openForAudioPlay(mn, anchorEl) {
      if (!mn) return;
      open(makeAudioPlayTarget(mn.id), anchorEl, { tab: 'simulator' });
    },
    openForAudioNav(mn, anchorEl) {
      if (!mn) return;
      open(makeAudioNavTarget(mn.id), anchorEl, { tab: 'simulator' });
    },
    openForVinylSleeve(mn, anchorEl) {
      if (!mn) return;
      open(makeVinylSleeveTarget(mn.id), anchorEl, { tab: 'simulator' });
    },
    openForAttachment(nodeId, attId, blockId, isInlineBlock, anchorEl) {
      open(makeAttachmentTarget(nodeId, attId, blockId, isInlineBlock), anchorEl, { tab: 'simulator' });
    },
    openForNodeSurface(anchorEl, opts = {}) {
      const kind = opts.surfaceKind || 'fill';
      open(makeNodeSurfaceTarget(kind), anchorEl, { tab: opts.tab || 'palettes', openPalettes: Boolean(opts.openPalettes) });
    },
    openForSelectionText(mode, anchorEl) {
      open(makeSelectionTextTarget(mode || 'forecolor'), anchorEl, { tab: 'palettes' });
    },
    openPaletteBrowser(anchorEl) {
      if (anchorEl && !activeTarget) {
        open(makeNodeSurfaceTarget('fill'), anchorEl, { openPalettes: true });
      } else {
        openPalettesWindow({ view: 'browser' });
      }
    },
    openPalettesWindow,
    closePalettesWindow,
    openPaintBoardWindow,
    closePaintBoardWindow,
    togglePaintBoardWindow,
    getLibrary() {
      return {
        builtin: BUILTIN_PALETTES,
        custom: studioData.customPalettes,
        favPaletteIds: studioData.favPaletteIds,
        favColors: studioData.favColors,
        recentColors: studioData.recentColors,
        paintBoardItems: studioData.paintBoardItems
      };
    },
    createPalette,
    updatePalette,
    deletePalette,
    toggleFavPalette,
    toggleFavColor,
    recordRecent,
    addPaletteToPaintBoard,
    addPickerToPaintBoard,
    addColorToPaintBoardWells
  };

  if (typeof window !== 'undefined') {
    window.__getStudioData = () => structuredClone(studioData);
    window.__applyStudioData = (incoming) => {
      if (!incoming || typeof incoming !== 'object') return false;
      try {
        localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(incoming));
      } catch {}
      studioData = loadStudioData();
      if (window.__mindspaceStateBridge && typeof window.__mindspaceStateBridge.idbWriteStateBackup === 'function') {
        window.__mindspaceStateBridge.idbWriteStateBackup('palette_studio', studioData);
      }
      if (typeof renderAll === 'function') renderAll();
      return true;
    };
    window.__recoverExtrasFromIndexedDB = async (readFn) => {
      if (typeof readFn !== 'function') return false;
      let changed = false;
      try {
        if (!localStorage.getItem(STUDIO_STORAGE_KEY)) {
          const idbStudio = await readFn('palette_studio');
          if (idbStudio && typeof idbStudio === 'object') {
            window.__applyStudioData(idbStudio);
            changed = true;
          }
        }
        if (!localStorage.getItem('dimensionelle.fontLibrary.v1')) {
          const idbFonts = await readFn('fonts');
          if (idbFonts && typeof idbFonts === 'object' && typeof window.__applyFontLibData === 'function') {
            window.__applyFontLibData(idbFonts);
            changed = true;
          }
        }
      } catch {}
      return changed;
    };
  }
})();
