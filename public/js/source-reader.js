// ============================================================================
// DIMENSIONELLE — INTEGRATED SOURCE READER, EXCERPTER & ANNOTATION CONTROLLER
// Wraps /assets/aistudio/pdf-interaction-core_2a68c075.mjs (retaining V24–V29
// visual reading-order selection, crop-layer region capture, union highlights,
// adjustable boundary handles & exact reveal) and extends it with image region
// capture, direct drag-to-workspace, hierarchical tag tree, backlinks, and
// native Pages / Mind Maps / Freeform Canvases / Databases integration.
// ============================================================================

import {
  createPdfInteractionCore,
  defaultAppearance,
} from '/assets/aistudio/pdf-interaction-core_2a68c075.mjs';

const SWATCHES = [
  { color: '#f4d769', label: 'Warm yellow', style: 'highlight' },
  { color: '#b9e2c6', label: 'Soft sage', style: 'highlight' },
  { color: '#bddaf7', label: 'Mist blue', style: 'highlight' },
  { color: '#f5c6ce', label: 'Muted rose', style: 'highlight' },
  { color: '#18181b', label: 'Ink outline', style: 'outline' },
];

const SAMPLE_SOURCE_URL = '/assets/sample-source.pdf';
const SAMPLE_SOURCE_TITLE = 'Spatial Memory, Marginalia & Synthesis';

let pdfLibPromise = null;
async function loadPdfLib() {
  if (!pdfLibPromise) {
    pdfLibPromise = import('/vendor/pdfjs/pdf.min.mjs')
      .then(mod => {
        const lib = mod?.default?.getDocument ? mod.default : mod;
        if (lib?.GlobalWorkerOptions) {
          lib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
        }
        return lib;
      })
      .catch(err => {
        pdfLibPromise = null;
        throw err;
      });
  }
  return pdfLibPromise;
}

// ============================================================================
// SHARED PDF & VIDEO CANVAS PREVIEW + THUMBNAIL ENGINE
// Renders uploaded PDFs directly via PDF.js (never broken <iframe src="blob:">)
// and extracts crisp video poster thumbnails for Source Library, Shelf & Canvas.
// ============================================================================
const _pdfPreviewCache = (typeof window !== 'undefined' && window.__pdfPreviewCache instanceof Map)
  ? window.__pdfPreviewCache
  : new Map();
if (typeof window !== 'undefined') window.__pdfPreviewCache = _pdfPreviewCache;

const _pdfPreviewDocPromises = new Map();
const _pdfPreviewPagePromises = new Map();
const _pdfThumbBackfillDone = new Set();

function isPersistentMediaRef(ref) {
  const s = String(ref || '').trim();
  if (!s) return false;
  return s.startsWith('idb://') || s.startsWith('https://') || s.startsWith('http://') || s.startsWith('/');
}

function normalizeMediaMatchTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function invalidatePdfPreviewCacheForRef(rawRef) {
  const ref = String(rawRef || '').trim();
  if (!ref) return;
  _pdfPreviewDocPromises.delete(ref);
  for (const k of Array.from(_pdfPreviewCache.keys())) {
    if (k.startsWith(`${ref}::`)) _pdfPreviewCache.delete(k);
  }
}

async function resolvePdfDocParamsForPreview(srcRefOrBlob) {
  if (!srcRefOrBlob) return null;
  if (typeof Blob !== 'undefined' && srcRefOrBlob instanceof Blob) {
    try {
      const buf = await srcRefOrBlob.arrayBuffer();
      if (buf && buf.byteLength) return { data: new Uint8Array(buf) };
    } catch (_) {}
    return null;
  }
  const ref = String(srcRefOrBlob).trim();
  if (!ref) return null;
  if (typeof window.isIdbMediaRef === 'function' && window.isIdbMediaRef(ref)) {
    if (typeof window.getMediaBlobBinary === 'function') {
      const bytes = await window.getMediaBlobBinary(ref);
      if (bytes && bytes.byteLength) return { data: bytes };
    }
    const url = await resolvePlayableSourceUrl(ref);
    if (url && url.startsWith('blob:')) {
      try {
        const resp = await fetch(url);
        if (resp.ok) {
          const bytes = new Uint8Array(await resp.arrayBuffer());
          if (bytes.byteLength) return { data: bytes };
        }
      } catch (_) {}
    } else if (url && !url.startsWith('idb://')) {
      return { url };
    }
    return null;
  }
  if (ref.startsWith('blob:') || ref.startsWith('data:')) {
    try {
      const resp = await fetch(ref);
      if (resp.ok) {
        const bytes = new Uint8Array(await resp.arrayBuffer());
        if (bytes.byteLength) return { data: bytes };
      }
    } catch (_) {}
    return null;
  }
  return { url: ref };
}

async function openPdfDocWithFallback(pdfLib, params) {
  try {
    return await pdfLib.getDocument({
      ...params,
      standardFontDataUrl: '/vendor/pdfjs-fonts/',
      cMapUrl: '/vendor/pdfjs-cmaps/',
      cMapPacked: true,
    }).promise;
  } catch (firstErr) {
    const retryParams = params.data
      ? { data: params.data.slice() }
      : { ...params };
    try {
      return await pdfLib.getDocument({
        ...retryParams,
        useSystemFonts: true,
        disableFontFace: true,
      }).promise;
    } catch (secondErr) {
      console.warn('PDF preview getDocument failed:', firstErr, secondErr);
      throw secondErr || firstErr;
    }
  }
}

async function getPreviewPdfDoc(rawRef) {
  const key = String(rawRef || '').trim();
  if (!key) return null;
  if (_pdfPreviewDocPromises.has(key)) return _pdfPreviewDocPromises.get(key);
  const task = (async () => {
    const params = await resolvePdfDocParamsForPreview(key);
    if (!params) {
      const missingErr = new Error('PDF_SOURCE_MISSING');
      missingErr.code = 'PDF_SOURCE_MISSING';
      throw missingErr;
    }
    const pdfLib = await loadPdfLib();
    const doc = await openPdfDocWithFallback(pdfLib, params);
    if (_pdfPreviewDocPromises.size > 10) {
      const oldestKey = _pdfPreviewDocPromises.keys().next().value;
      if (oldestKey && oldestKey !== key) _pdfPreviewDocPromises.delete(oldestKey);
    }
    return doc;
  })().catch(err => {
    _pdfPreviewDocPromises.delete(key);
    throw err;
  });
  _pdfPreviewDocPromises.set(key, task);
  return task;
}

async function renderPdfPageToDataUrl(rawRef, pageNum = 1, targetWidth = 760) {
  const key = String(rawRef || '').trim();
  const reqPage = Math.max(1, Math.floor(Number(pageNum) || 1));
  const cacheKey = `${key}::${reqPage}`;
  const existing = _pdfPreviewCache.get(cacheKey);
  if (existing && existing.dataUrl && (!targetWidth || existing.width >= Math.min(targetWidth * 0.72, 260))) {
    return existing;
  }
  const inflightKey = `${cacheKey}::${Math.round(targetWidth || 760)}`;
  if (_pdfPreviewPagePromises.has(inflightKey)) return _pdfPreviewPagePromises.get(inflightKey);

  const task = (async () => {
    const pdfDoc = await getPreviewPdfDoc(key);
    if (!pdfDoc) return null;
    const numPages = pdfDoc.numPages || 1;
    const safePage = Math.max(1, Math.min(numPages, reqPage));
    const page = await pdfDoc.getPage(safePage);
    const baseVp = page.getViewport({ scale: 1 });
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const desiredPx = Math.max(240, Math.min(1280, Math.round((targetWidth || 760) * dpr)));
    let scale = Math.max(0.35, Math.min(2.4, desiredPx / Math.max(120, baseVp.width)));
    if (baseVp.height * scale > 1600) {
      scale = Math.max(0.25, 1600 / Math.max(120, baseVp.height));
    }
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const entry = { dataUrl, numPages, page: safePage, width: canvas.width, height: canvas.height };
    _pdfPreviewCache.set(`${key}::${safePage}`, entry);
    if (safePage !== reqPage) _pdfPreviewCache.set(cacheKey, entry);
    if (_pdfPreviewCache.size > 60) {
      const oldest = _pdfPreviewCache.keys().next().value;
      if (oldest) _pdfPreviewCache.delete(oldest);
    }
    return entry;
  })().finally(() => {
    _pdfPreviewPagePromises.delete(inflightKey);
  });
  _pdfPreviewPagePromises.set(inflightKey, task);
  return task;
}

async function generatePdfThumbnailDataUrl(fileOrRef, targetWidth = 320) {
  try {
    const params = await resolvePdfDocParamsForPreview(fileOrRef);
    if (!params) return null;
    const pdfLib = await loadPdfLib();
    const loadingTask = pdfLib.getDocument({
      ...params,
      standardFontDataUrl: '/vendor/pdfjs-fonts/',
      cMapUrl: '/vendor/pdfjs-cmaps/',
      cMapPacked: true,
    });
    const pdfDoc = await loadingTask.promise;
    const numPages = pdfDoc.numPages || 1;
    const page1 = await pdfDoc.getPage(1);
    const baseVp = page1.getViewport({ scale: 1 });
    const scale = Math.max(0.25, Math.min(1.4, targetWidth / Math.max(100, baseVp.width)));
    const vp = page1.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page1.render({ canvasContext: ctx, viewport: vp }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    try { await pdfDoc.destroy(); } catch (_) {}
    return { dataUrl, numPages };
  } catch (_) {
    return null;
  }
}

async function generateVideoThumbnailDataUrl(fileOrUrl, targetWidth = 360) {
  if (typeof document === 'undefined' || !fileOrUrl) return '';
  let objectUrl = '';
  let srcUrl = '';
  if (typeof Blob !== 'undefined' && fileOrUrl instanceof Blob) {
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      objectUrl = URL.createObjectURL(fileOrUrl);
      srcUrl = objectUrl;
    }
  } else if (typeof fileOrUrl === 'string') {
    srcUrl = await resolvePlayableSourceUrl(fileOrUrl);
  }
  if (!srcUrl) return '';

  return new Promise(resolve => {
    const vid = document.createElement('video');
    let settled = false;
    const finish = out => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        vid.pause();
        vid.removeAttribute('src');
        vid.load();
      } catch (_) {}
      if (objectUrl) {
        try { URL.revokeObjectURL(objectUrl); } catch (_) {}
      }
      resolve(out || '');
    };
    const timer = setTimeout(() => finish(''), 4500);
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';
    vid.crossOrigin = 'anonymous';

    const captureFrame = () => {
      try {
        const vw = vid.videoWidth || 0;
        const vh = vid.videoHeight || 0;
        if (!vw || !vh) { finish(''); return; }
        const scale = Math.min(1, targetWidth / vw);
        const w = Math.max(1, Math.round(vw * scale));
        const h = Math.max(1, Math.round(vh * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', { alpha: false });
        ctx.drawImage(vid, 0, 0, w, h);
        finish(c.toDataURL('image/jpeg', 0.8));
      } catch (_) {
        finish('');
      }
    };

    vid.addEventListener('error', () => finish(''), { once: true });
    vid.addEventListener('loadeddata', () => {
      const dur = Number(vid.duration);
      const seekTo = (Number.isFinite(dur) && dur > 0.6) ? Math.min(1.0, dur * 0.15) : 0;
      if (seekTo > 0.05) {
        vid.addEventListener('seeked', captureFrame, { once: true });
        try { vid.currentTime = seekTo; } catch (_) { captureFrame(); }
      } else {
        captureFrame();
      }
    }, { once: true });
    vid.src = srcUrl;
  });
}

function renderCanvasPdfPreviews(container = document) {
  if (typeof document === 'undefined' || !container || typeof container.querySelectorAll !== 'function') return;
  const stages = Array.from(container.querySelectorAll('[data-pdf-preview-src]'));
  if (!stages.length) return;
  stages.forEach(stage => {
    let rawSrc = (stage.getAttribute('data-pdf-preview-src') || '').trim();
    const reqPage = Math.max(1, Math.floor(Number(stage.getAttribute('data-pdf-page')) || 1));
    const nodeId = stage.getAttribute('data-pdf-node') || '';
    const sourceId = stage.getAttribute('data-pdf-source-id') || '';

    // Upgrade dead blob: refs immediately if a persistent idb:// copy exists on the node or linked source
    if (nodeId && typeof window.node === 'function') {
      const liveNode = window.node(nodeId);
      const blobRef = liveNode?.media?.assetBlobId && typeof window.toIdbMediaRef === 'function'
        ? window.toIdbMediaRef(liveNode.media.assetBlobId)
        : '';
      if (blobRef && (!rawSrc || rawSrc.startsWith('blob:'))) {
        rawSrc = blobRef;
        stage.setAttribute('data-pdf-preview-src', rawSrc);
      }
    }
    if (sourceId && typeof window.getSourceById === 'function' && (!rawSrc || rawSrc.startsWith('blob:'))) {
      const linked = window.getSourceById(sourceId);
      if (linked?.mediaRef && isPersistentMediaRef(linked.mediaRef)) {
        rawSrc = linked.mediaRef;
        stage.setAttribute('data-pdf-preview-src', rawSrc);
      }
    }
    if (!rawSrc) return;

    const renderKey = `${rawSrc}::${reqPage}`;
    if (stage.dataset.pdfRenderedKey === renderKey && stage.classList.contains('is-ready')) return;

    const applyEntry = entry => {
      if (!stage.isConnected) return;
      if (stage.getAttribute('data-pdf-preview-src') !== rawSrc || Number(stage.getAttribute('data-pdf-page') || 1) !== reqPage) return;
      let img = stage.querySelector('img.cm-pdf-preview-img');
      if (!img) {
        img = document.createElement('img');
        img.className = 'cm-pdf-preview-img';
        img.draggable = false;
        stage.insertBefore(img, stage.firstChild);
      }
      img.classList.remove('is-thumb-fallback');
      img.alt = `Page ${entry.page}`;
      if (img.getAttribute('src') !== entry.dataUrl) img.setAttribute('src', entry.dataUrl);
      stage.dataset.pdfRenderedKey = renderKey;
      stage.dataset.pdfPages = String(entry.numPages || 1);
      stage.classList.remove('is-loading', 'is-thumb', 'is-error');
      stage.classList.add('is-ready');

      if (nodeId) {
        const shell = stage.closest('.cm-doc-shell');
        const pager = shell?.querySelector(`[data-pdf-pager-node="${CSS.escape(nodeId)}"]`);
        const ind = shell?.querySelector(`[data-pdf-page-ind="${CSS.escape(nodeId)}"]`);
        const prevBtn = shell?.querySelector(`[data-pdf-step-node="${CSS.escape(nodeId)}"][data-pdf-step="-1"]`);
        const nextBtn = shell?.querySelector(`[data-pdf-step-node="${CSS.escape(nodeId)}"][data-pdf-step="1"]`);
        if (pager) pager.hidden = (entry.numPages || 1) <= 1;
        if (ind) ind.textContent = `${entry.page}/${entry.numPages || 1}`;
        if (prevBtn) prevBtn.disabled = entry.page <= 1;
        if (nextBtn) nextBtn.disabled = entry.page >= (entry.numPages || 1);
        const liveNode = typeof window.node === 'function' ? window.node(nodeId) : null;
        if (liveNode && liveNode.media && (!liveNode.media.pageCount || liveNode.media.pageCount !== entry.numPages)) {
          liveNode.media.pageCount = entry.numPages;
        }
      }

      // Backfill cover thumbnail for page 1 so future reloads paint instantly
      if (entry.page === 1 && entry.dataUrl && !_pdfThumbBackfillDone.has(rawSrc)) {
        _pdfThumbBackfillDone.add(rawSrc);
        const srcObj = sourceId && typeof window.getSourceById === 'function' ? window.getSourceById(sourceId) : null;
        const liveNode = nodeId && typeof window.node === 'function' ? window.node(nodeId) : null;
        const needsSrcCover = Boolean(srcObj && !srcObj.coverSrc);
        const needsNodeThumb = Boolean(liveNode?.media && !liveNode.media.thumbSrc);
        if ((needsSrcCover || needsNodeThumb) && typeof window.putMediaBlob === 'function') {
          window.putMediaBlob(entry.dataUrl, {
            mimeType: 'image/jpeg',
            fileName: `${(srcObj?.title || liveNode?.media?.title || 'pdf')}-cover.jpg`,
          }).then(saved => {
            if (!saved?.ref) return;
            if (needsSrcCover && typeof window.updateSourceMeta === 'function') {
              window.updateSourceMeta(srcObj.id, { coverSrc: saved.ref, pageCount: entry.numPages || srcObj.pageCount || 1 });
            }
            if (needsNodeThumb && liveNode?.media) {
              liveNode.media.thumbSrc = saved.ref;
              if (typeof window.persist === 'function') window.persist();
            }
          }).catch(() => {});
        }
      }
    };

    const showFailure = (err) => {
      if (!stage.isConnected) return;
      const isMissing = !err || err.code === 'PDF_SOURCE_MISSING' || rawSrc.startsWith('blob:');
      const hasThumb = Boolean(stage.querySelector('img.cm-pdf-preview-img.is-thumb-fallback'));
      if (hasThumb) {
        stage.classList.remove('is-loading');
        return;
      }
      stage.classList.remove('is-loading');
      stage.classList.add('is-error');
      const msgEl = stage.querySelector('.cm-pdf-loading');
      if (!msgEl) return;
      const escNode = esc(nodeId);
      const escSrcId = esc(sourceId);
      const escRef = esc(rawSrc);
      const titleHint = stage.closest('.cm-doc-shell')?.querySelector('.cm-doc-title')?.textContent?.trim() || 'PDF Document';
      const escTitle = esc(titleHint);
      if (isMissing) {
        msgEl.innerHTML =
          `<span>PDF needs to be re-linked once to save locally</span>` +
          `<button type="button" class="cm-pdf-action-btn" data-relink-pdf-stage="1" data-relink-node="${escNode}" data-relink-source="${escSrcId}" data-relink-ref="${escRef}" data-relink-title="${escTitle}" data-stop-cm-pick="1">Re-link PDF</button>`;
      } else {
        msgEl.innerHTML =
          `<span>Could not render PDF preview</span>` +
          `<span class="cm-pdf-action-row">` +
            `<button type="button" class="cm-pdf-action-btn" data-retry-pdf-stage="1" data-stop-cm-pick="1">Retry</button>` +
            `<button type="button" class="cm-pdf-action-btn is-secondary" data-relink-pdf-stage="1" data-relink-node="${escNode}" data-relink-source="${escSrcId}" data-relink-ref="${escRef}" data-relink-title="${escTitle}" data-stop-cm-pick="1">Re-link</button>` +
          `</span>`;
      }
    };

    const cached = _pdfPreviewCache.get(renderKey);
    if (cached && cached.dataUrl) {
      applyEntry(cached);
      return;
    }

    if (stage.dataset.pdfRenderingKey === renderKey) return;
    stage.dataset.pdfRenderingKey = renderKey;
    const isCompact = stage.classList.contains('is-compact') || Boolean(stage.closest('.stash-min-card-stage, .stash-sift-card, .tbl-doc-shell'));
    const rectW = stage.clientWidth || (isCompact ? 260 : 420);
    const targetW = isCompact ? Math.max(240, Math.min(360, rectW * 1.4)) : Math.max(480, Math.min(820, rectW * 1.5));

    renderPdfPageToDataUrl(rawSrc, reqPage, targetW)
      .then(entry => {
        if (stage.dataset.pdfRenderingKey === renderKey) delete stage.dataset.pdfRenderingKey;
        if (entry && entry.dataUrl) {
          applyEntry(entry);
        } else {
          showFailure({ code: 'PDF_SOURCE_MISSING' });
        }
      })
      .catch(err => {
        if (stage.dataset.pdfRenderingKey === renderKey) delete stage.dataset.pdfRenderingKey;
        console.warn('Canvas PDF preview failed:', rawSrc, err);
        showFailure(err);
      });
  });
}

if (typeof window !== 'undefined') {
  window.renderCanvasPdfPreviews = renderCanvasPdfPreviews;
  window.generatePdfThumbnailDataUrl = generatePdfThumbnailDataUrl;
  window.generateVideoThumbnailDataUrl = generateVideoThumbnailDataUrl;
  window.invalidatePdfPreviewCacheForRef = invalidatePdfPreviewCacheForRef;
}

const esc = s => (typeof window.escapeHTML === 'function'
  ? window.escapeHTML(s)
  : String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));

function notifyToast(msg) {
  if (typeof window.toast === 'function') window.toast(msg);
}

function getSelectedWorkspaceNode() {
  if (typeof window.activeSelectedIds === 'function' && typeof window.node === 'function') {
    const ids = window.activeSelectedIds();
    for (const id of ids) {
      const n = window.node(id);
      if (n && !(typeof window.isPageRoot === 'function' && window.isPageRoot(n))) return n;
    }
  }
  if (typeof window.selectedId === 'string' && window.selectedId && typeof window.node === 'function') {
    const n = window.node(window.selectedId);
    if (n && !(typeof window.isPageRoot === 'function' && window.isPageRoot(n))) return n;
  }
  return null;
}

function findNodeAcrossMaps(mapId, nodeId) {
  if (!nodeId) return null;
  if (typeof window.getAllWorkspaceMapsWithLiveNodes === 'function') {
    const maps = window.getAllWorkspaceMapsWithLiveNodes();
    for (const m of maps) {
      if (mapId && m.id !== mapId) continue;
      const found = (m.nodes || []).find(n => n && n.id === nodeId);
      if (found) return { map: m, node: found };
    }
    if (mapId) {
      for (const m of maps) {
        const found = (m.nodes || []).find(n => n && n.id === nodeId);
        if (found) return { map: m, node: found };
      }
    }
  }
  if (typeof window.node === 'function') {
    const local = window.node(nodeId);
    if (local) return { map: typeof window.activeMap === 'function' ? window.activeMap() : null, node: local };
  }
  return null;
}

function jumpToWorkspaceTarget(mapId, nodeId) {
  if (!nodeId) return;
  if (typeof window.jumpToRecordOrigin === 'function' && mapId) {
    window.jumpToRecordOrigin(mapId, nodeId);
    return;
  }
  const active = typeof window.activeMap === 'function' ? window.activeMap() : null;
  if (mapId && active && active.id !== mapId && typeof window.activateMap === 'function') {
    window.activateMap(mapId, true);
  }
  if (typeof window.ancestors === 'function') {
    window.ancestors(nodeId).forEach(a => { a.collapsed = false; });
  }
  if (typeof window.setSelection === 'function') window.setSelection([nodeId], nodeId);
  if (typeof window.layout === 'function') window.layout();
  if (typeof window.render === 'function') window.render();
  if (typeof window.ensureVisible === 'function') setTimeout(() => window.ensureVisible(nodeId), 50);
}

async function resolvePlayableSourceUrl(mediaRef) {
  if (!mediaRef) return '';
  if (typeof window.isIdbMediaRef === 'function' && window.isIdbMediaRef(mediaRef)) {
    const cached = typeof window.getCachedMediaBlobUrl === 'function' ? window.getCachedMediaBlobUrl(mediaRef) : '';
    if (cached) return cached;
    const bid = typeof window.extractIdbBlobId === 'function' ? window.extractIdbBlobId(mediaRef) : '';
    if (bid && typeof window.hydrateMediaBlob === 'function') {
      const hydrated = await window.hydrateMediaBlob(bid);
      if (hydrated) return hydrated;
    }
    return '';
  }
  return mediaRef;
}

async function persistCroppedImageToBlob(dataUrl, label = 'Diagram excerpt') {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  if (dataUrl.startsWith('idb://') || !dataUrl.startsWith('data:')) return dataUrl;
  if (typeof window.putMediaBlob === 'function') {
    try {
      const saved = await window.putMediaBlob(dataUrl, { mimeType: 'image/png', fileName: `${label}.png` });
      if (saved?.ref) return saved.ref;
    } catch (_) {}
  }
  return dataUrl;
}

function clampFloatingRect(el, anchor, opts = {}) {
  if (!el) return;
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 800;
  const rect = el.getBoundingClientRect();
  const w = rect.width || opts.fallbackWidth || 320;
  const h = rect.height || opts.fallbackHeight || 120;
  const gap = opts.gap ?? 10;
  const fallback = anchor || { left: 160, right: 260, top: 180, bottom: 204 };

  let left = fallback.left + (fallback.right - fallback.left) / 2 - w / 2;
  let top = fallback.bottom + gap;
  if (opts.preferAbove) {
    top = fallback.top - h - gap;
    if (top < 12) top = fallback.bottom + gap;
  } else if (top + h > vh - 12) {
    const above = fallback.top - h - gap;
    top = above >= 12 ? above : Math.max(12, vh - h - 12);
  }
  if (left + w > vw - 12) left = vw - w - 12;
  if (left < 12) left = 12;
  if (top < 12) top = 12;
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

function initSourceReaderSystem() {
  const sidebarEl = document.getElementById('source-reader-sidebar');
  const headEl = document.getElementById('sr-head');
  const toggleBtn = document.getElementById('btn-sources-sidebar');
  const sourceTriggerBtn = document.getElementById('sr-source-trigger');
  const sourceTitleEl = document.getElementById('sr-source-title');
  const sourceMenuEl = document.getElementById('sr-source-menu');
  const indexToggleBtn = document.getElementById('sr-btn-index');
  const indexCountEl = document.getElementById('sr-index-count');
  const expandBtn = document.getElementById('sr-btn-expand');
  const modeBtns = sidebarEl ? Array.from(sidebarEl.querySelectorAll('[data-sr-display-mode]')) : [];
  const closeBtn = document.getElementById('sr-btn-close');
  const docBarEl = document.getElementById('sr-doc-bar');
  const pageGroupEl = document.getElementById('sr-page-group');
  const prevPageBtn = document.getElementById('sr-prev-page');
  const nextPageBtn = document.getElementById('sr-next-page');
  const pageInputEl = document.getElementById('sr-page-input');
  const pageTotalEl = document.getElementById('sr-page-total');
  const zoomOutBtn = document.getElementById('sr-zoom-out');
  const zoomFitBtn = document.getElementById('sr-zoom-fit');
  const zoomInBtn = document.getElementById('sr-zoom-in');
  const toolSelectBtn = document.getElementById('sr-tool-select');
  const toolRegionBtn = document.getElementById('sr-tool-region');
  const linkBannerEl = document.getElementById('sr-link-banner');
  const linkBannerTextEl = document.getElementById('sr-link-banner-text');
  const linkBannerCancelBtn = document.getElementById('sr-link-banner-cancel');
  const createLinkBtn = document.getElementById('sr-btn-create-link');
  const viewBannerEl = document.getElementById('sr-view-banner');
  const srLinkPopoverEl = document.getElementById('sr-link-popover');
  const readViewEl = document.getElementById('sr-read-view');
  const emptyStateEl = document.getElementById('sr-empty-state');
  const docViewportEl = document.getElementById('sr-doc-viewport');
  const pdfRootEl = document.getElementById('sr-pdf-root');
  const imgRootEl = document.getElementById('sr-img-root');
  const richRootEl = document.getElementById('sr-rich-root');
  const indexViewEl = document.getElementById('sr-index-view');
  const fileInputEl = document.getElementById('sr-file-input');
  const resizeHandleEl = document.getElementById('sr-resize-handle');
  const windowResizeEl = document.getElementById('sr-window-resize');
  const captureBarEl = document.getElementById('sr-capture-bar');
  const inspectorEl = document.getElementById('sr-mark-inspector');
  const refPopoverEl = document.getElementById('source-ref-popover');
  const floatRefBtn = document.getElementById('float-btn-source-ref');

  if (!sidebarEl) return;

  const state = {
    open: false,
    displayMode: 'sidebar', // 'sidebar' | 'window' | 'full'
    width: 470,
    windowRect: { x: 84, y: 64, w: 680, h: 660 },
    expanded: false,
    activeView: 'read', // 'read' | 'index'
    activeSourceId: null,
    pdfCore: null,
    pdfDoc: null,
    scale: 1.12,
    currentPage: 1,
    totalPages: 1,
    renderedPages: new Set(),
    renderingPages: new Set(),
    selectedPagesFilter: null,   // null or sorted array of page numbers for Selected-Page View
    savedViewNotice: '',         // active Saved View banner text
    hyperlinkPickOrigin: null,   // originSpec when picking hyperlink destination in reader
    hyperlinkPickMode: '',       // 'auto' | 'text' | 'position' | 'saved-view' | 'timestamp'
    positionPickMode: false,     // interactive horizontal position guide mode
    positionPickCallback: null,
    cachedOutlines: new Map(),
    regionMode: false,
    tempAltRegion: false,
    draft: null,          // active selection/region capture awaiting action
    draftPane: null,      // null | 'style' | 'note' | 'tags' | 'db' (only 1 at a time)
    draftComment: '',
    draftTags: [],
    draftDbId: '',
    draftAppearance: { ...defaultAppearance },
    inspectingMarkId: null,
    inspPane: null,       // null | 'style' | 'note' | 'tags' | 'links' | 'db'
    editingBoundsMarkId: null,
    linkingNodeId: null,
    indexScope: 'source', // 'source' | 'all'
    indexOutcome: 'all',  // 'all' | 'excerpt' | 'reference' | 'annotation'
    indexTag: '',
    indexSearch: '',
    refPopoverNodeId: null,
    imgZoom: 1,
    imgMeta: null,        // { naturalWidth, naturalHeight, url }
    imgEditingMarkId: null,
    richWebTab: 'preview', // 'preview' | 'reader'
    richEditDoc: false,
    webSourceId: null,
    webHistory: [],
    webHistoryIdx: -1,
    webCurrentUrl: '',
    webLoading: false,
    lastDirectDragEndTs: 0,
    relinkSourceId: null,
  };

  function clampWindowRect() {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const w = Math.max(420, Math.min(vw - 32, state.windowRect.w || 680));
    const h = Math.max(380, Math.min(vh - 32, state.windowRect.h || 660));
    const x = Math.max(16, Math.min(vw - w - 16, state.windowRect.x ?? Math.round((vw - w) / 2)));
    const y = Math.max(16, Math.min(vh - h - 16, state.windowRect.y ?? Math.round((vh - h) / 2)));
    state.windowRect = { x, y, w, h };
  }

  function syncBodyLayoutMetrics() {
    const mode = state.displayMode || 'sidebar';
    const w = Math.max(360, Math.min(state.width, Math.round((window.innerWidth || 1280) * 0.72)));
    document.documentElement.style.setProperty('--sr-width', `${w}px`);
    sidebarEl.dataset.srMode = mode;
    document.body.classList.toggle('is-source-sidebar-open', state.open && mode === 'sidebar');
    document.body.classList.toggle('is-source-reader-active', state.open);
    sidebarEl.classList.toggle('open', state.open);
    sidebarEl.classList.toggle('is-expanded', mode === 'full');
    sidebarEl.setAttribute('aria-hidden', String(!state.open));

    if (mode === 'window') {
      clampWindowRect();
      sidebarEl.style.left = `${Math.round(state.windowRect.x)}px`;
      sidebarEl.style.top = `${Math.round(state.windowRect.y)}px`;
      sidebarEl.style.width = `${Math.round(state.windowRect.w)}px`;
      sidebarEl.style.height = `${Math.round(state.windowRect.h)}px`;
    } else {
      sidebarEl.style.left = '';
      sidebarEl.style.top = '';
      sidebarEl.style.width = '';
      sidebarEl.style.height = '';
    }

    modeBtns.forEach(btn => {
      const isAct = btn.dataset.srDisplayMode === mode;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });

    if (toggleBtn) {
      toggleBtn.classList.toggle('active', state.open);
      toggleBtn.setAttribute('aria-pressed', String(state.open));
    }
    if (typeof window.syncTopToolbarPosition === 'function') {
      requestAnimationFrame(() => window.syncTopToolbarPosition());
    }
  }

  function setSourceReaderMode(mode) {
    const next = mode === 'window' || mode === 'full' ? mode : 'sidebar';
    if (next === 'window' && state.displayMode !== 'window') {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      if (!state.windowRect._placed) {
        const w = Math.min(720, Math.max(480, Math.round(vw * 0.52)));
        const h = Math.min(740, Math.max(460, Math.round(vh * 0.82)));
        state.windowRect = {
          x: Math.round((vw - w) / 2),
          y: Math.round((vh - h) / 2),
          w,
          h,
          _placed: true,
        };
      }
    }
    state.displayMode = next;
    state.expanded = next === 'full';
    syncBodyLayoutMetrics();
    if (state.pdfCore) {
      setTimeout(() => { try { state.pdfCore.resetGeometry(); } catch (_) {} }, 240);
    }
  }

  function syncIndexBadge() {
    if (!indexCountEl || typeof window.getSourceMarks !== 'function') return;
    const count = state.activeSourceId
      ? window.getSourceMarks(state.activeSourceId).length
      : window.getSourceMarks().length;
    indexCountEl.textContent = String(count);
    indexCountEl.hidden = count <= 0;
  }

  function syncLinkBanner() {
    if (!linkBannerEl) return;
    const extraActs = linkBannerEl.querySelector('.sr-hlink-pick-acts');
    if (extraActs) extraActs.remove();

    if (state.positionPickMode) {
      if (linkBannerTextEl) {
        linkBannerTextEl.textContent = 'Click anywhere on the page to set an exact link position';
      }
      linkBannerEl.hidden = false;
      return;
    }

    if (state.hyperlinkPickOrigin) {
      const src = state.activeSourceId ? window.getSourceById(state.activeSourceId) : null;
      const isPdf = isPdfLikeSource(src);
      const isVid = src?.kind === 'video';
      if (linkBannerTextEl) {
        linkBannerTextEl.textContent = state.hyperlinkPickMode === 'saved-view'
          ? 'Zoom & scroll to frame the exact view, then save:'
          : (isVid
            ? 'Seek to a moment or link this video:'
            : 'Select text to link its start, or pick:');
      }
      const acts = document.createElement('span');
      acts.className = 'sr-hlink-pick-acts';
      acts.innerHTML = `
        ${isPdf ? `<button type="button" class="sr-banner-chip" data-sr-hpick="page">Link p. ${state.currentPage}</button>` : ''}
        ${!isVid ? `<button type="button" class="sr-banner-chip" data-sr-hpick="position">Exact position</button>` : ''}
        ${!isVid ? `<button type="button" class="sr-banner-chip" data-sr-hpick="saved-view">Save this view</button>` : ''}
        ${isVid ? `<button type="button" class="sr-banner-chip" data-sr-hpick="timestamp">Link current timestamp</button>` : ''}
      `;
      if (linkBannerCancelBtn) linkBannerEl.insertBefore(acts, linkBannerCancelBtn);
      else linkBannerEl.appendChild(acts);
      linkBannerEl.hidden = false;
      return;
    }

    if (!state.linkingNodeId) {
      linkBannerEl.hidden = true;
      return;
    }
    const target = typeof window.node === 'function' ? window.node(state.linkingNodeId) : null;
    if (!target) {
      state.linkingNodeId = null;
      linkBannerEl.hidden = true;
      return;
    }
    const label = (target.title || 'selected card').slice(0, 42);
    if (linkBannerTextEl) {
      linkBannerTextEl.textContent = `Select passage or region for “${label}”`;
    }
    linkBannerEl.hidden = false;
  }

  function syncViewBanner() {
    if (!viewBannerEl) return;
    if (Array.isArray(state.selectedPagesFilter) && state.selectedPagesFilter.length) {
      const spec = typeof window.formatPageSelectionSpec === 'function'
        ? window.formatPageSelectionSpec(state.selectedPagesFilter)
        : state.selectedPagesFilter.join(', ');
      viewBannerEl.innerHTML = `
        <span class="sr-view-banner-label">Selected pages <strong>(${esc(spec)})</strong> · ${state.selectedPagesFilter.length} of ${state.totalPages}</span>
        <button type="button" class="sr-view-banner-btn" data-sr-view-action="open-full-doc">Open full document</button>
      `;
      viewBannerEl.hidden = false;
      return;
    }
    if (state.savedViewNotice) {
      viewBannerEl.innerHTML = `
        <span class="sr-view-banner-label">${esc(state.savedViewNotice)}</span>
        <button type="button" class="sr-view-banner-btn" data-sr-view-action="reset-saved-view">Fit width</button>
      `;
      viewBannerEl.hidden = false;
      return;
    }
    viewBannerEl.hidden = true;
    viewBannerEl.innerHTML = '';
  }

  function closeCaptureBar(clearCore = false) {
    state.draft = null;
    state.draftPane = null;
    state.draftComment = '';
    state.draftTags = [];
    if (captureBarEl) {
      captureBarEl.hidden = true;
      captureBarEl.innerHTML = '';
    }
    if (clearCore && state.pdfCore) {
      try { state.pdfCore.cancel(); } catch (_) {}
    }
    clearImageTempBox();
  }

  function closeMarkInspector(endEdit = true) {
    if (endEdit && state.editingBoundsMarkId) {
      if (state.pdfCore) {
        try { state.pdfCore.endEdit(); } catch (_) {}
      }
      state.editingBoundsMarkId = null;
      state.imgEditingMarkId = null;
      renderImageMarksOverlay();
    }
    state.inspectingMarkId = null;
    state.inspPane = null;
    if (inspectorEl) {
      inspectorEl.hidden = true;
      inspectorEl.innerHTML = '';
    }
  }

  function closeSourceMenu() {
    if (sourceMenuEl) sourceMenuEl.hidden = true;
    sourceTriggerBtn?.setAttribute('aria-expanded', 'false');
  }

  function isPdfLikeSource(src) {
    return Boolean(src && (src.kind === 'pdf' || src.kind === 'textbook') && src.mediaRef);
  }

  function setSidebarView(view) {
    state.activeView = view === 'index' ? 'index' : 'read';
    const isRead = state.activeView === 'read';
    if (indexToggleBtn) {
      indexToggleBtn.classList.toggle('active', !isRead);
      indexToggleBtn.setAttribute('aria-pressed', String(!isRead));
      indexToggleBtn.setAttribute('data-tip', isRead ? 'Annotations & tags' : 'Back to source');
    }
    if (readViewEl) readViewEl.hidden = !isRead;
    if (indexViewEl) indexViewEl.hidden = isRead;
    const src = state.activeSourceId ? window.getSourceById(state.activeSourceId) : null;
    const showDocBar = isRead && src && (isPdfLikeSource(src) || src.kind === 'image');
    if (docBarEl) docBarEl.hidden = !showDocBar;
    if (!isRead) {
      closeCaptureBar(false);
      closeMarkInspector(true);
      renderIndexView();
    }
  }

  function syncSelectionToolUI() {
    const src = state.activeSourceId ? window.getSourceById(state.activeSourceId) : null;
    const isImg = src?.kind === 'image';
    const isRegion = isImg || state.regionMode;
    if (toolSelectBtn) {
      toolSelectBtn.disabled = Boolean(isImg);
      toolSelectBtn.classList.toggle('active', !isRegion);
      toolSelectBtn.setAttribute('aria-pressed', String(!isRegion));
    }
    if (toolRegionBtn) {
      toolRegionBtn.classList.toggle('active', isRegion);
      toolRegionBtn.setAttribute('aria-pressed', String(isRegion));
    }
    if (pdfRootEl) {
      pdfRootEl.dataset.tool = isRegion ? 'region' : 'select';
    }
  }

  function setRegionMode(next) {
    state.regionMode = Boolean(next);
    syncSelectionToolUI();
    if (state.pdfCore) {
      try { state.pdfCore.setTool(state.regionMode ? 'region' : 'select'); } catch (_) {}
    }
  }

  // --------------------------------------------------------------------------
  // LIBRARY DISCOVERY (ZERO DUPLICATE IMPORTS)
  // --------------------------------------------------------------------------
  function discoverAvailableLibraryMedia() {
    const found = [];
    const seen = new Set();
    const pushCandidate = (mediaRef, meta = {}, originLabel = '') => {
      const idbFallback = meta.assetBlobId && typeof window.toIdbMediaRef === 'function'
        ? window.toIdbMediaRef(meta.assetBlobId)
        : '';
      const rawRef = String(mediaRef || '').trim();
      const ref = (idbFallback && (!rawRef || rawRef.startsWith('blob:'))) ? idbFallback : (rawRef || idbFallback);
      if (!ref || seen.has(ref)) return;
      seen.add(ref);
      found.push({
        libraryItemId: meta.libraryItemId || '',
        sourceId: meta.sourceId || '',
        assetBlobId: meta.assetBlobId || (typeof window.extractIdbBlobId === 'function' ? window.extractIdbBlobId(ref) : ''),
        mediaRef: ref,
        title: meta.title || (meta.kind === 'pdf' ? 'PDF Document' : (meta.kind === 'video' ? 'Video' : 'Image')),
        kind: meta.kind || 'pdf',
        originLabel,
      });
    };
    const pushDrawerItem = (item, originLabel) => {
      if (!item || item.kind !== 'media') return;
      const root = Array.isArray(item.nodes)
        ? (item.nodes.find(n => n && n.id === item.rootNodeId) || item.nodes[0])
        : null;
      const m = root?.media || item.media || item.meta || {};
      const mt = m.mediaType || item.meta?.mediaType || '';
      if (mt !== 'pdf' && mt !== 'image' && mt !== 'video') return;
      const blobId = item.assetBlobId || m.assetBlobId || '';
      const rawRef = m.src || m.embedUrl || item.meta?.src || item.meta?.embedUrl || '';
      pushCandidate(rawRef, {
        libraryItemId: item.id || '',
        sourceId: m.sourceId || '',
        assetBlobId: blobId,
        title: item.title || m.title || (mt === 'pdf' ? 'PDF Document' : (mt === 'video' ? 'Video' : 'Image')),
        kind: mt === 'pdf' ? 'pdf' : (mt === 'video' ? 'video' : 'image'),
      }, originLabel);
    };
    const pushCanvasNode = (n, originLabel) => {
      if (!n) return;
      if (n.nodeKind === 'media' && n.media) {
        const mt = n.media.mediaType;
        if (mt === 'pdf' || mt === 'image' || mt === 'video') {
          pushCandidate(n.media.src || n.media.embedUrl || '', {
            sourceId: n.media.sourceId || '',
            assetBlobId: n.media.assetBlobId || '',
            title: n.media.title || n.title || (mt === 'pdf' ? 'PDF on Canvas' : (mt === 'video' ? 'Video on Canvas' : 'Image on Canvas')),
            kind: mt === 'pdf' ? 'pdf' : (mt === 'video' ? 'video' : 'image'),
          }, originLabel);
        }
      }
      if (n.table && Array.isArray(n.table.rows)) {
        n.table.rows.forEach(row => {
          if (!Array.isArray(row)) return;
          row.forEach(cell => {
            if (!cell || !Array.isArray(cell.items)) return;
            cell.items.forEach(ci => {
              if (!ci || !['pdf', 'image', 'video'].includes(ci.kind)) return;
              pushCandidate(ci.src || ci.embedUrl || '', {
                assetBlobId: ci.assetBlobId || '',
                title: ci.title || ci.caption || '',
                kind: ci.kind,
              }, originLabel);
            });
          });
        });
      }
    };
    if (typeof window.getSources === 'function') {
      window.getSources().forEach(s => {
        if (!s || !s.mediaRef) return;
        const k = (s.kind === 'textbook' || s.kind === 'pdf') ? 'pdf' : s.kind;
        if (k !== 'pdf' && k !== 'image' && k !== 'video') return;
        pushCandidate(s.mediaRef, {
          sourceId: s.id,
          libraryItemId: s.libraryItemId || '',
          title: s.title || '',
          kind: k,
        }, 'Source Library');
      });
    }
    const mData = window.__mindspaceStateBridge?.getMediaCatalogData?.();
    if (mData && Array.isArray(mData.items)) {
      mData.items.forEach(it => pushDrawerItem(it, 'Global Library'));
    }
    const gData = window.__mindspaceStateBridge?.getGlobalShelfData?.();
    if (gData && Array.isArray(gData.items)) {
      gData.items.forEach(it => pushDrawerItem(it, 'Global Shelf'));
    }
    const lib = window.__mindspaceStateBridge?.getLibrary?.();
    const maps = Array.isArray(lib?.maps) ? lib.maps : [];
    const active = typeof window.activeMap === 'function' ? window.activeMap() : null;
    if (active) {
      if (Array.isArray(active.projectLibraryItems)) active.projectLibraryItems.forEach(it => pushDrawerItem(it, 'Project Library'));
      if (Array.isArray(active.stashItems)) active.stashItems.forEach(it => pushDrawerItem(it, 'Project Shelf'));
      if (Array.isArray(active.nodes)) active.nodes.forEach(n => pushCanvasNode(n, 'This Workspace'));
    }
    maps.forEach(mp => {
      if (!mp || (active && mp.id === active.id)) return;
      if (Array.isArray(mp.projectLibraryItems)) mp.projectLibraryItems.forEach(it => pushDrawerItem(it, mp.name || 'Workspace'));
      if (Array.isArray(mp.stashItems)) mp.stashItems.forEach(it => pushDrawerItem(it, mp.name || 'Workspace'));
      if (Array.isArray(mp.nodes)) mp.nodes.forEach(n => pushCanvasNode(n, mp.name || 'Workspace'));
    });
    return found;
  }

  function tryHealExpiredMediaRef(src) {
    if (!src) return '';
    const curRef = String(src.mediaRef || '').trim();
    if (curRef && isPersistentMediaRef(curRef) && !curRef.startsWith('blob:')) return '';
    const candidates = discoverAvailableLibraryMedia();
    const targetTitle = normalizeMediaMatchTitle(src.title);
    const targetKind = (src.kind === 'textbook' || src.kind === 'pdf') ? 'pdf' : src.kind;
    const isGood = c => c && c.mediaRef && isPersistentMediaRef(c.mediaRef) && !c.mediaRef.startsWith('blob:');

    const bySource = src.id
      ? candidates.find(c => c.sourceId === src.id && isGood(c))
      : null;
    const byLib = (!bySource && src.libraryItemId)
      ? candidates.find(c => c.libraryItemId === src.libraryItemId && isGood(c))
      : null;
    const byTitle = (!bySource && !byLib && targetTitle)
      ? candidates.find(c => c.kind === targetKind && normalizeMediaMatchTitle(c.title) === targetTitle && isGood(c))
      : null;
    const healed = bySource?.mediaRef || byLib?.mediaRef || byTitle?.mediaRef || '';
    if (healed && src.id && typeof window.updateSourceMeta === 'function') {
      window.updateSourceMeta(src.id, { mediaRef: healed });
    }
    return healed;
  }

  function propagateReLinkedMediaRef({ oldRef = '', newRef = '', newBlobId = '', sourceId = '', title = '', kind = 'pdf', coverSrc = '', pageCount = 0 } = {}) {
    if (!newRef) return 0;
    const targetTitle = normalizeMediaMatchTitle(title);
    const cleanOld = String(oldRef || '').trim();
    const isSrcMatch = (s) => {
      if (!s) return false;
      if (sourceId && s.id === sourceId) return true;
      if (cleanOld && s.mediaRef === cleanOld) return true;
      if (targetTitle && s.title && (s.kind === kind || (kind === 'pdf' && s.kind === 'textbook'))) {
        if (normalizeMediaMatchTitle(s.title) === targetTitle) return true;
      }
      return false;
    };
    if (typeof window.getSources === 'function' && typeof window.updateSourceMeta === 'function') {
      window.getSources().forEach(s => {
        if (!isSrcMatch(s)) return;
        const patch = { mediaRef: newRef };
        if (coverSrc && !s.coverSrc) patch.coverSrc = coverSrc;
        if (pageCount > 0) patch.pageCount = pageCount;
        window.updateSourceMeta(s.id, patch);
      });
    }
    let updated = 0;
    if (typeof window.propagateReLinkedMediaRefToAllStores === 'function') {
      updated = window.propagateReLinkedMediaRefToAllStores({ oldRef, newRef, newBlobId, sourceId, title, kind, coverSrc, pageCount });
    }
    if (cleanOld && cleanOld !== newRef) invalidatePdfPreviewCacheForRef(cleanOld);
    if (typeof window.render === 'function') window.render();
    if (typeof window.renderStashDrawer === 'function') window.renderStashDrawer();
    if (typeof window.renderSourceLibrary === 'function') window.renderSourceLibrary();
    return updated;
  }

  let _stageRelinkCtx = null;

  async function importFileAsSource(file, opts = {}) {
    if (!file) return null;
    const name = file.name || 'Resource';
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(name);
    const isImg = /^image\//i.test(file.type || '') || /\.(png|jpe?g|webp|gif|svg)$/i.test(name);
    const isVideo = /^video\//i.test(file.type || '') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(name);
    const isTextDoc = /^text\//i.test(file.type || '') || /\.(txt|md|markdown|csv|json)$/i.test(name);
    if (!isPdf && !isImg && !isVideo && !isTextDoc) {
      notifyToast('Supported resources: PDF, textbook, image, video, or text/markdown.');
      return null;
    }
    const inferredKind = isPdf ? (opts.kind === 'textbook' ? 'textbook' : 'pdf')
      : (isImg ? 'image' : (isVideo ? 'video' : 'document'));
    const kind = opts.kind ? window.normalizeSourceKind(opts.kind, inferredKind) : inferredKind;
    const cleanTitle = (opts.title || name.replace(/\.[^.]+$/, '') || 'Untitled Resource').trim();
    let mediaRef = '';
    let mediaBlobId = '';
    let contentText = '';

    if (isTextDoc) {
      try {
        contentText = await file.text();
      } catch (_) {
        contentText = '';
      }
    } else if (typeof window.putMediaBlob === 'function') {
      const saved = await window.putMediaBlob(file, {
        mimeType: file.type || (isPdf ? 'application/pdf' : (isVideo ? 'video/mp4' : 'image/png')),
        fileName: name,
      });
      mediaRef = saved.ref;
      mediaBlobId = saved.blobId || '';
    } else {
      mediaRef = URL.createObjectURL(file);
    }

    if (_stageRelinkCtx) {
      const ctx = _stageRelinkCtx;
      _stageRelinkCtx = null;
      let coverRef = '';
      let numPages = 0;
      if (isPdf) {
        const thumbInfo = await generatePdfThumbnailDataUrl(file, 320).catch(() => null);
        if (thumbInfo?.dataUrl) {
          coverRef = thumbInfo.dataUrl;
          numPages = thumbInfo.numPages || 0;
          if (typeof window.putMediaBlob === 'function') {
            try {
              const savedCover = await window.putMediaBlob(thumbInfo.dataUrl, {
                mimeType: 'image/jpeg',
                fileName: `${cleanTitle}-cover.jpg`,
              });
              if (savedCover?.ref) coverRef = savedCover.ref;
            } catch (_) {}
          }
        }
      }
      let targetSrc = ctx.sourceId && typeof window.getSourceById === 'function' ? window.getSourceById(ctx.sourceId) : null;
      if (!targetSrc && mediaRef) {
        targetSrc = window.ensureSourceForMedia({
          mediaRef,
          title: ctx.title || cleanTitle,
          kind: isPdf ? 'pdf' : kind,
          coverSrc: coverRef,
          pageCount: numPages || 1,
          fileSize: file.size || 0,
          mimeType: file.type || (isPdf ? 'application/pdf' : ''),
        });
      }
      propagateReLinkedMediaRef({
        oldRef: ctx.oldRef,
        newRef: mediaRef,
        newBlobId: mediaBlobId,
        sourceId: targetSrc?.id || ctx.sourceId || '',
        title: ctx.title || cleanTitle,
        kind: isPdf ? 'pdf' : kind,
        coverSrc: coverRef,
        pageCount: numPages,
      });
      if (ctx.nodeId && typeof window.node === 'function') {
        const n = window.node(ctx.nodeId);
        if (n && n.media) {
          n.media.src = mediaRef;
          n.media.embedUrl = mediaRef;
          if (mediaBlobId) n.media.assetBlobId = mediaBlobId;
          if (targetSrc?.id) n.media.sourceId = targetSrc.id;
          if (coverRef) n.media.thumbSrc = coverRef;
          if (numPages > 0) n.media.pageCount = numPages;
          if (typeof window.persist === 'function') window.persist();
          if (typeof window.render === 'function') window.render();
        }
      }
      setTimeout(() => renderCanvasPdfPreviews(document), 30);
      notifyToast(`Re-linked “${ctx.title || cleanTitle}” — saved permanently`);
      return targetSrc;
    }

    if (state.relinkSourceId) {
      const targetId = state.relinkSourceId;
      state.relinkSourceId = null;
      const existing = window.getSourceById(targetId);
      if (existing) {
        const oldRef = existing.mediaRef || '';
        window.updateSourceMeta(existing.id, {
          mediaRef: mediaRef || existing.mediaRef,
          contentText: contentText || existing.contentText,
          fileSize: file.size || existing.fileSize || 0,
        });
        propagateReLinkedMediaRef({
          oldRef,
          newRef: mediaRef || existing.mediaRef,
          newBlobId: mediaBlobId,
          sourceId: existing.id,
          title: existing.title || cleanTitle,
          kind: existing.kind || kind,
        });
        await openSourceById(existing.id);
        notifyToast(`Re-linked “${existing.title}” — saved permanently`);
        return existing;
      }
    }

    const src = isTextDoc
      ? window.createExternalSource({
          title: cleanTitle,
          kind: 'document',
          contentText,
          folderId: opts.folderId || '',
          projectIds: Array.isArray(opts.projectIds) ? opts.projectIds : [],
          tags: Array.isArray(opts.tags) ? opts.tags : [],
          fileSize: file.size || 0,
          mimeType: file.type || 'text/plain',
        })
      : window.ensureSourceForMedia({
          mediaRef,
          title: cleanTitle,
          kind,
          folderId: opts.folderId || '',
          projectIds: Array.isArray(opts.projectIds) ? opts.projectIds : [],
          tags: Array.isArray(opts.tags) ? opts.tags : [],
          fileSize: file.size || 0,
          mimeType: file.type || '',
          coverSrc: isImg ? mediaRef : '',
        });

    // Generate crisp cover thumbnails immediately in background for PDFs and videos
    // so Source Library, Sources Drawer, and canvas previews show real covers even when not opened yet!
    if (src && !src.coverSrc) {
      if (isPdf) {
        generatePdfThumbnailDataUrl(file, 320).then(async thumbInfo => {
          if (!thumbInfo || !thumbInfo.dataUrl) return;
          let coverRef = thumbInfo.dataUrl;
          if (typeof window.putMediaBlob === 'function') {
            try {
              const savedCover = await window.putMediaBlob(thumbInfo.dataUrl, {
                mimeType: 'image/jpeg',
                fileName: `${cleanTitle}-cover.jpg`,
              });
              if (savedCover?.ref) coverRef = savedCover.ref;
            } catch (_) {}
          }
          const latest = typeof window.getSourceById === 'function' ? window.getSourceById(src.id) : null;
          if (latest) {
            const patch = {};
            if (!latest.coverSrc) patch.coverSrc = coverRef;
            if (thumbInfo.numPages > 0) patch.pageCount = thumbInfo.numPages;
            if (Object.keys(patch).length && typeof window.updateSourceMeta === 'function') {
              window.updateSourceMeta(src.id, patch);
            }
          }
        }).catch(() => {});
      } else if (isVideo) {
        generateVideoThumbnailDataUrl(file, 360).then(async thumbData => {
          if (!thumbData) return;
          let coverRef = thumbData;
          if (typeof window.putMediaBlob === 'function') {
            try {
              const savedCover = await window.putMediaBlob(thumbData, {
                mimeType: 'image/jpeg',
                fileName: `${cleanTitle}-poster.jpg`,
              });
              if (savedCover?.ref) coverRef = savedCover.ref;
            } catch (_) {}
          }
          const latest = typeof window.getSourceById === 'function' ? window.getSourceById(src.id) : null;
          if (latest && !latest.coverSrc && typeof window.updateSourceMeta === 'function') {
            window.updateSourceMeta(src.id, { coverSrc: coverRef });
          }
        }).catch(() => {});
      }
    }

    if (src && opts.openAfter !== false) {
      if (opts.displayMode) setSourceReaderMode(opts.displayMode);
      state.open = true;
      syncBodyLayoutMetrics();
      await openSourceById(src.id);
      notifyToast(`Opened “${src.title}”`);
    } else if (src) {
      notifyToast(`Added “${src.title}” to Resource Library`);
    }
    return src;
  }

  async function openSampleSource(opts = {}) {
    const src = window.ensureSourceForMedia({
      mediaRef: SAMPLE_SOURCE_URL,
      title: SAMPLE_SOURCE_TITLE,
      kind: 'textbook',
      author: 'Dimensionelle Research Press',
      year: '2026',
      pageCount: 2,
      folderId: opts.folderId || '',
      projectIds: Array.isArray(opts.projectIds) ? opts.projectIds : [],
    });
    if (src && opts.openAfter !== false) {
      state.open = true;
      syncBodyLayoutMetrics();
      await openSourceById(src.id);
    }
    return src;
  }

  function formatSourceRowMeta(s) {
    const kindLbl = window.SOURCE_KIND_SINGULAR?.[s.kind] || 'Source';
    const mkCount = window.getSourceMarks(s.id).length;
    const parts = [kindLbl];
    if ((s.kind === 'pdf' || s.kind === 'textbook') && s.pageCount) {
      parts.push(`${s.pageCount} ${s.pageCount === 1 ? 'page' : 'pages'}`);
    } else if (s.domain) {
      parts.push(s.domain);
    } else if (s.author) {
      parts.push(s.author);
    }
    if (mkCount) parts.push(`${mkCount} ${mkCount === 1 ? 'mark' : 'marks'}`);
    return parts.join(' · ');
  }

  // --------------------------------------------------------------------------
  // EMPTY STATE & SOURCE SWITCHER MENU
  // --------------------------------------------------------------------------
  function renderEmptyState() {
    if (!emptyStateEl) return;
    const sources = typeof window.getSources === 'function' ? window.getSources() : [];
    const libMedia = discoverAvailableLibraryMedia();
    const unregistered = libMedia.filter(lm => !sources.some(s => s.mediaRef === lm.mediaRef));

    emptyStateEl.innerHTML = `
      <div class="sr-empty-card" id="sr-drop-zone">
        <div class="sr-empty-eyebrow">Source Reader</div>
        <h3 class="sr-empty-title">Read, excerpt &amp; reference without losing provenance</h3>
        <p class="sr-empty-desc">Open PDFs, textbooks, websites, videos, images, or documents to select passages, capture regions, annotate, and link directly into your workspace.</p>
        <div class="sr-empty-actions">
          <button type="button" class="sr-btn-primary" data-sr-action="upload">Upload file</button>
          <button type="button" class="sr-btn-quiet" data-sr-action="add-url">Add website / video</button>
          <button type="button" class="sr-btn-quiet" data-sr-action="sample">Sample monograph</button>
        </div>
      </div>
      ${sources.length ? `
        <div class="sr-empty-section">
          <div class="sr-section-label">Recent resources</div>
          <div class="sr-source-list">
            ${sources.map(s => `
              <button type="button" class="sr-source-row" data-sr-open-id="${esc(s.id)}">
                <span class="sr-source-row-main">
                  <span class="sr-source-row-title">${esc(s.title)}</span>
                  <span class="sr-source-row-meta">${esc(formatSourceRowMeta(s))}</span>
                </span>
                <span class="sr-source-row-arrow" aria-hidden="true">→</span>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}
      ${unregistered.length ? `
        <div class="sr-empty-section">
          <div class="sr-section-label">From your Media Library</div>
          <div class="sr-source-list">
            ${unregistered.slice(0, 8).map((lm, idx) => `
              <button type="button" class="sr-source-row" data-sr-open-lib="${idx}">
                <span class="sr-source-row-main">
                  <span class="sr-source-row-title">${esc(lm.title)}</span>
                  <span class="sr-source-row-meta">${lm.kind === 'image' ? 'Image' : 'PDF'} · ${esc(lm.originLabel)}</span>
                </span>
                <span class="sr-source-row-arrow" aria-hidden="true">→</span>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;

    emptyStateEl._libCandidates = unregistered;
  }

  function renderSourceMenu() {
    if (!sourceMenuEl) return;
    const sources = typeof window.getSources === 'function' ? window.getSources() : [];
    const libMedia = discoverAvailableLibraryMedia();
    const unregistered = libMedia.filter(lm => !sources.some(s => s.mediaRef === lm.mediaRef));
    sourceMenuEl._libCandidates = unregistered;

    sourceMenuEl.innerHTML = `
      <div class="sr-menu-actions">
        <button type="button" class="sr-menu-item is-accent" data-sr-action="upload">+ Upload PDF, image, video or doc</button>
        <button type="button" class="sr-menu-item" data-sr-action="add-url">+ Add website or video URL</button>
        <button type="button" class="sr-menu-item" data-sr-action="open-lib">Open full Source Library ↗</button>
        <button type="button" class="sr-menu-item" data-sr-action="sample">Open sample monograph</button>
      </div>
      ${sources.length ? `
        <div class="sr-menu-sep"></div>
        <div class="sr-menu-heading">Resources</div>
        ${sources.map(s => {
          const active = s.id === state.activeSourceId;
          const cnt = window.getSourceMarks(s.id).length;
          const shortKind = window.SOURCE_KIND_SINGULAR?.[s.kind] || 'Source';
          return `<div class="sr-menu-row ${active ? 'active' : ''}">
            <button type="button" class="sr-menu-item ${active ? 'active' : ''}" data-sr-open-id="${esc(s.id)}">
              <span class="sr-menu-item-title">${esc(s.title)}</span>
              <span class="sr-menu-item-meta">${esc(shortKind)}${cnt ? ` · ${cnt}` : ''}</span>
            </button>
            <button type="button" class="sr-menu-del" data-sr-del-source="${esc(s.id)}" title="Remove from resources" aria-label="Remove source">×</button>
          </div>`;
        }).join('')}
      ` : ''}
      ${unregistered.length ? `
        <div class="sr-menu-sep"></div>
        <div class="sr-menu-heading">In Media Library</div>
        ${unregistered.slice(0, 6).map((lm, idx) => `
          <button type="button" class="sr-menu-item" data-sr-open-lib="${idx}">
            <span class="sr-menu-item-title">${esc(lm.title)}</span>
            <span class="sr-menu-item-meta">${lm.kind === 'image' ? 'Img' : 'PDF'}</span>
          </button>
        `).join('')}
      ` : ''}
    `;
  }

  // --------------------------------------------------------------------------
  // PDF RENDERING ENGINE (WRAPPING pdf-interaction-core_2a68c075.mjs)
  // --------------------------------------------------------------------------
  function destroyPdfCore() {
    if (state.pdfCore) {
      try { state.pdfCore.destroy(); } catch (_) {}
      state.pdfCore = null;
    }
    state.pdfDoc = null;
    state.renderedPages.clear();
    state.renderingPages.clear();
    if (pdfRootEl) pdfRootEl.innerHTML = '';
  }

  function syncMarksIntoPdfCore(sourceId) {
    if (!state.pdfCore || !sourceId || typeof window.getSourceMarks !== 'function') return;
    const existing = state.pdfCore.getMarks();
    existing.forEach(m => state.pdfCore.removeMark(m.id));
    const list = window.getSourceMarks(sourceId);
    for (const mk of list) {
      try {
        state.pdfCore.registerMark({
          ...mk,
          original: sourceId,
        });
      } catch (_) {}
    }
  }

  async function ensurePdfPageRendered(pageNum) {
    if (!state.pdfCore || !state.pdfDoc) return null;
    const n = Math.max(1, Math.min(state.totalPages, Math.floor(Number(pageNum) || 1)));
    if (state.renderedPages.has(n)) return pdfRootEl.querySelector(`.p13-slot[data-page="${n}"]`);
    if (state.renderingPages.has(n)) return null;
    state.renderingPages.add(n);
    try {
      const placeholder = pdfRootEl.querySelector(`.sr-page-shell[data-page-shell="${n}"]`);
      const mount = placeholder || pdfRootEl;
      if (placeholder) placeholder.innerHTML = '';
      const slot = await state.pdfCore.renderPage(n, state.scale, mount);
      if (slot) {
        state.renderedPages.add(n);
        if (placeholder) placeholder.classList.add('is-rendered');
      }
      return slot;
    } catch (err) {
      console.warn('PDF page render failed:', err);
      return null;
    } finally {
      state.renderingPages.delete(n);
    }
  }

  async function renderPdfPageShellsAndInitialPages(targetPage = 1) {
    if (!state.pdfDoc || !pdfRootEl) return;
    state.renderedPages.clear();
    state.renderingPages.clear();
    pdfRootEl.innerHTML = '';

    const activePages = Array.isArray(state.selectedPagesFilter) && state.selectedPagesFilter.length
      ? state.selectedPagesFilter.filter(p => p >= 1 && p <= state.totalPages)
      : null;
    const pagesToMount = activePages && activePages.length
      ? activePages
      : Array.from({ length: state.totalPages }, (_, idx) => idx + 1);

    // Estimate first mounted page aspect so shells have accurate scroll geometry before lazy render
    const p1 = await state.pdfDoc.getPage(pagesToMount[0] || 1);
    const vp1 = p1.getViewport({ scale: state.scale });
    const estW = Math.round(vp1.width);
    const estH = Math.round(vp1.height);

    for (const pgNum of pagesToMount) {
      const shell = document.createElement('div');
      shell.className = 'sr-page-shell';
      shell.dataset.pageShell = String(pgNum);
      shell.style.minWidth = `${estW}px`;
      shell.style.minHeight = `${estH}px`;
      shell.innerHTML = `<div class="sr-page-loading">Page ${pgNum}</div>`;
      pdfRootEl.appendChild(shell);
    }

    // Mount all pages immediately when <= 16 mounted pages; otherwise mount a window around targetPage.
    if (pagesToMount.length <= 16) {
      for (const pgNum of pagesToMount) {
        await ensurePdfPageRendered(pgNum);
      }
    } else {
      const idx = Math.max(0, pagesToMount.indexOf(targetPage));
      const lo = Math.max(0, idx - 2);
      const hi = Math.min(pagesToMount.length - 1, idx + 3);
      for (let k = lo; k <= hi; k++) {
        await ensurePdfPageRendered(pagesToMount[k]);
      }
    }
    syncViewBanner();
  }

  function computeFitWidthScale(pageWidthAt1) {
    const availW = Math.max(280, (docViewportEl?.clientWidth || state.width || 460) - 36);
    const raw = availW / Math.max(200, pageWidthAt1 || 612);
    return Math.max(0.6, Math.min(2.2, Math.round(raw * 20) / 20));
  }

  function syncDocBarUI() {
    const src = state.activeSourceId ? window.getSourceById(state.activeSourceId) : null;
    if (!src || (!isPdfLikeSource(src) && src.kind !== 'image')) {
      if (docBarEl) docBarEl.hidden = true;
      return;
    }
    if (docBarEl) docBarEl.hidden = state.activeView !== 'read';
    const isImg = src.kind === 'image';
    if (pageGroupEl) pageGroupEl.hidden = isImg;
    if (pageInputEl) pageInputEl.value = String(state.currentPage);
    if (pageTotalEl) pageTotalEl.textContent = String(state.totalPages);
    if (zoomFitBtn) {
      const pct = Math.round((isImg ? state.imgZoom : state.scale) * 100);
      zoomFitBtn.textContent = `${pct}%`;
    }
    syncSelectionToolUI();
  }

  async function capturePdfCoverThumbnail(pdfDoc, src) {
    if (!pdfDoc || !src || src.coverSrc) return;
    try {
      const page1 = await pdfDoc.getPage(1);
      const baseVp = page1.getViewport({ scale: 1 });
      const targetW = 280;
      const thumbScale = Math.min(1.2, Math.max(0.25, targetW / Math.max(100, baseVp.width)));
      const vp = page1.getViewport({ scale: thumbScale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(vp.width));
      canvas.height = Math.max(1, Math.round(vp.height));
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page1.render({ canvasContext: ctx, viewport: vp }).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      let ref = dataUrl;
      if (typeof window.putMediaBlob === 'function') {
        try {
          const saved = await window.putMediaBlob(dataUrl, { mimeType: 'image/jpeg', fileName: `${src.title || 'cover'}-cover.jpg` });
          if (saved?.ref) ref = saved.ref;
        } catch (_) {}
      }
      window.updateSourceMeta(src.id, { coverSrc: ref });
    } catch (_) {}
  }

  async function loadPdfSource(src, opts = {}) {
    destroyPdfCore();
    if (imgRootEl) { imgRootEl.hidden = true; imgRootEl.innerHTML = ''; }
    if (richRootEl) { richRootEl.hidden = true; richRootEl.innerHTML = ''; }
    if (pdfRootEl) {
      pdfRootEl.hidden = false;
      pdfRootEl.innerHTML = '<div class="sr-loading-state">Loading document…</div>';
    }
    if (emptyStateEl) emptyStateEl.hidden = true;
    if (docViewportEl) docViewportEl.hidden = false;

    const renderPdfUnavailable = (msg = 'This PDF needs to be re-linked once so it stays saved permanently in local storage (all highlights and references are preserved).') => {
      if (!pdfRootEl) return;
      pdfRootEl.innerHTML = `
        <div class="sr-loading-state sr-unavailable-state">
          <div>${esc(msg)}</div>
          <button type="button" class="sr-btn-primary" data-sr-relink-source="${esc(src.id)}">Re-link PDF</button>
        </div>
      `;
      syncDocBarUI();
      syncIndexBadge();
    };

    let activeRef = src.mediaRef || '';
    if (!activeRef || activeRef.startsWith('blob:')) {
      const healed = tryHealExpiredMediaRef(src);
      if (healed) activeRef = healed;
    }

    const resolveDocParamsForRef = async (ref) => {
      if (!ref) return null;
      if (typeof window.isIdbMediaRef === 'function' && window.isIdbMediaRef(ref)) {
        if (typeof window.getMediaBlobBinary === 'function') {
          const bytes = await window.getMediaBlobBinary(ref);
          if (bytes && bytes.byteLength) return { data: bytes };
        }
        const url = await resolvePlayableSourceUrl(ref);
        if (url && !url.startsWith('blob:') && !url.startsWith('idb://')) return { url };
        if (url && url.startsWith('blob:')) {
          try {
            const resp = await fetch(url);
            if (resp.ok) {
              const bytes = new Uint8Array(await resp.arrayBuffer());
              if (bytes.byteLength) return { data: bytes };
            }
          } catch (_) {}
        }
        return null;
      }
      if (ref.startsWith('blob:') || ref.startsWith('data:')) {
        try {
          const resp = await fetch(ref);
          if (resp.ok) {
            const bytes = new Uint8Array(await resp.arrayBuffer());
            if (bytes.byteLength) return { data: bytes };
          }
        } catch (_) {}
        return null;
      }
      return { url: ref };
    };

    let docParams = await resolveDocParamsForRef(activeRef);
    if (!docParams) {
      const healed = tryHealExpiredMediaRef({ ...src, mediaRef: '' });
      if (healed && healed !== activeRef) {
        activeRef = healed;
        docParams = await resolveDocParamsForRef(activeRef);
      }
    }

    if (!docParams) {
      renderPdfUnavailable();
      return false;
    }

    let pdfLib = null;
    let pdfDoc = null;
    try {
      pdfLib = await loadPdfLib();
      pdfDoc = await openPdfDocWithFallback(pdfLib, docParams);
    } catch (err) {
      console.warn('Source PDF load failed:', err);
      renderPdfUnavailable('Could not load this PDF file. Re-link the PDF to restore viewing while keeping your highlights.');
      return false;
    }
    state.pdfDoc = pdfDoc;
    state.totalPages = pdfDoc.numPages || 1;
    state.currentPage = Math.max(1, Math.min(state.totalPages, opts.page || src.lastPage || 1));

    const firstPage = await pdfDoc.getPage(1);
    const vp1 = firstPage.getViewport({ scale: 1 });
    state.scale = opts.scale || src.lastScale || computeFitWidthScale(vp1.width);
    window.updateSourceMeta(src.id, { pageCount: state.totalPages, lastScale: state.scale });
    if (!src.coverSrc) {
      capturePdfCoverThumbnail(pdfDoc, src);
    }

    pdfRootEl.innerHTML = '';
    state.pdfCore = createPdfInteractionCore({
      root: pdfRootEl,
      pdfLib,
      sourceId: src.id,
      installStyles: true,
      onSelection({ selection }) {
        if (!selection) {
          if (!state.draft || state.draft.type === 'text') closeCaptureBar(false);
          return;
        }
        // Pure navigational hyperlink pick mode: do NOT create an excerpt or highlight mark
        if (state.hyperlinkPickOrigin) {
          const origin = state.hyperlinkPickOrigin;
          const dest = {
            kind: 'source',
            sourceId: src.id,
            targetType: 'text',
            page: selection.loc?.page || state.currentPage || 1,
            quote: String(selection.text || '').replace(/\s+/g, ' ').trim().slice(0, 480),
            lines18: selection.loc?.lines18 || undefined
          };
          state.hyperlinkPickOrigin = null;
          state.hyperlinkPickMode = '';
          try { state.pdfCore?.cancel(); } catch (_) {}
          syncLinkBanner();
          if (typeof window.completeSourcePickForOrigin === 'function') {
            window.completeSourcePickForOrigin(origin, dest, { mode: 'normal' });
          }
          return;
        }
        closeMarkInspector(true);
        openCaptureBarForDraft({
          sourceId: src.id,
          type: 'text',
          text: selection.text,
          image: null,
          loc: selection.loc,
          title: selection.text.replace(/\s+/g, ' ').slice(0, 72),
          anchor: selection.anchor,
          isPendingCoreCapture: false,
        });
      },
      onCapture({ capture, anchor }) {
        if (!capture) return;
        closeMarkInspector(true);
        if (state.tempAltRegion) {
          state.tempAltRegion = false;
          setRegionMode(false);
        }
        openCaptureBarForDraft({
          sourceId: src.id,
          type: capture.type || 'image',
          text: capture.text || '',
          image: capture.image || null,
          loc: capture.loc,
          title: capture.title || `Diagram · p. ${capture.loc?.page || 1}`,
          anchor,
          isPendingCoreCapture: true,
        });
      },
      onMarkChange(updatedMark) {
        if (!updatedMark || !updatedMark.id) return;
        const persistUpdated = async () => {
          let imgRef = updatedMark.image || null;
          if (updatedMark.excerptType === 'image' && imgRef && imgRef.startsWith('data:')) {
            imgRef = await persistCroppedImageToBlob(imgRef, updatedMark.title || 'Diagram');
          }
          window.updateSourceMark(updatedMark.id, {
            loc: updatedMark.loc,
            text: updatedMark.text || '',
            image: imgRef,
            title: updatedMark.text ? updatedMark.text.replace(/\s+/g, ' ').slice(0, 72) : updatedMark.title,
          });
          syncIndexBadge();
          if (state.inspectingMarkId === updatedMark.id) {
            renderMarkInspector(updatedMark.id);
          }
        };
        persistUpdated();
      },
      onMarkFocus({ mark, anchor }) {
        if (!mark) return;
        closeCaptureBar(false);
        openMarkInspector(mark.id, anchor);
      },
      onError(err) {
        console.warn('PDF interaction core:', err);
      },
    });

    await state.pdfCore.setDocument(pdfDoc, src.id);
    syncMarksIntoPdfCore(src.id);
    state.pdfCore.setTool(state.regionMode ? 'region' : 'select');
    await renderPdfPageShellsAndInitialPages(state.currentPage);
    syncDocBarUI();
    syncIndexBadge();
    return true;
  }

  // --------------------------------------------------------------------------
  // IMAGE / DIAGRAM SOURCE VIEWER (REGION CAPTURE, OVERLAYS & HANDLES)
  // --------------------------------------------------------------------------
  function clearImageTempBox() {
    imgRootEl?.querySelector('.sr-img-crop-box')?.remove();
  }

  function cropImageRegionToDataUrl(imgEl, rect) {
    if (!imgEl || !rect) return null;
    const nw = imgEl.naturalWidth || imgEl.width;
    const nh = imgEl.naturalHeight || imgEl.height;
    if (!nw || !nh) return null;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(nw * rect.w));
    c.height = Math.max(1, Math.round(nh * rect.h));
    const ctx = c.getContext('2d');
    ctx.drawImage(imgEl, nw * rect.x, nh * rect.y, nw * rect.w, nh * rect.h, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  }

  function renderImageMarksOverlay() {
    const surf = imgRootEl?.querySelector('.sr-img-surface');
    if (!surf || !state.activeSourceId) return;
    surf.querySelector('.sr-img-marks')?.remove();
    surf.querySelectorAll('.v18-handle').forEach(h => h.remove());
    const src = window.getSourceById(state.activeSourceId);
    if (!src || src.kind !== 'image') return;

    const marks = window.getSourceMarks(src.id).filter(m => !m.hideHighlight18 && m.loc?.rect);
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'sr-img-marks');
    svg.setAttribute('viewBox', '0 0 1000 1000');
    svg.setAttribute('preserveAspectRatio', 'none');

    for (const mk of marks) {
      const q = mk.loc.rect;
      const ap = { ...defaultAppearance, ...(mk.appearance18 || {}) };
      const rEl = document.createElementNS(svgNS, 'rect');
      rEl.setAttribute('x', String(q.x * 1000));
      rEl.setAttribute('y', String(q.y * 1000));
      rEl.setAttribute('width', String(q.w * 1000));
      rEl.setAttribute('height', String(q.h * 1000));
      rEl.setAttribute('fill', ap.style === 'highlight' ? ap.color : (ap.style === 'glass' ? 'rgba(255,255,255,0.12)' : 'transparent'));
      rEl.setAttribute('fill-opacity', ap.style === 'highlight' ? String(ap.opacity) : '1');
      rEl.setAttribute('stroke', ap.style === 'outline' ? ap.color : (ap.style === 'glass' ? '#ffffff' : ap.color));
      rEl.setAttribute('stroke-width', ap.style === 'outline' ? '3' : '1.8');
      rEl.setAttribute('vector-effect', 'non-scaling-stroke');
      rEl.dataset.imgMarkId = mk.id;
      rEl.style.pointerEvents = 'all';
      rEl.style.cursor = 'grab';
      if (mk.id === state.inspectingMarkId) rEl.classList.add('is-focused');
      svg.appendChild(rEl);
    }
    surf.appendChild(svg);

    // 8-point adjustable handles when editing an image region mark
    if (state.imgEditingMarkId) {
      const ed = marks.find(m => m.id === state.imgEditingMarkId);
      if (ed && ed.loc?.rect) {
        const q = ed.loc.rect;
        const pts = [['nw', 0, 0], ['n', 0.5, 0], ['ne', 1, 0], ['e', 1, 0.5], ['se', 1, 1], ['s', 0.5, 1], ['sw', 0, 1], ['w', 0, 0.5]];
        for (const [k, hx, hy] of pts) {
          const h = document.createElement('div');
          h.className = 'v18-handle';
          h.dataset.imgHandle = k;
          h.style.left = `${(q.x + q.w * hx) * 100}%`;
          h.style.top = `${(q.y + q.h * hy) * 100}%`;
          surf.appendChild(h);
        }
      }
    }
  }

  async function loadImageSource(src) {
    destroyPdfCore();
    if (pdfRootEl) pdfRootEl.hidden = true;
    if (richRootEl) { richRootEl.hidden = true; richRootEl.innerHTML = ''; }
    if (emptyStateEl) emptyStateEl.hidden = true;
    if (docViewportEl) docViewportEl.hidden = false;
    if (!imgRootEl) return false;
    imgRootEl.hidden = false;
    imgRootEl.innerHTML = '<div class="sr-loading-state">Loading image…</div>';

    let activeRef = src.mediaRef || '';
    if (!activeRef || activeRef.startsWith('blob:')) {
      const healed = tryHealExpiredMediaRef(src);
      if (healed) activeRef = healed;
    }
    let url = await resolvePlayableSourceUrl(activeRef);
    if (!url) {
      const healed = tryHealExpiredMediaRef({ ...src, mediaRef: '' });
      if (healed && healed !== activeRef) url = await resolvePlayableSourceUrl(healed);
    }
    if (!url) {
      imgRootEl.innerHTML = `
        <div class="sr-loading-state sr-unavailable-state">
          <div>This image file could not be loaded locally. Re-link it to keep all marks and references.</div>
          <button type="button" class="sr-btn-primary" data-sr-relink-source="${esc(src.id)}">Re-link image</button>
        </div>
      `;
      syncDocBarUI();
      syncIndexBadge();
      return false;
    }

    state.imgZoom = 1;
    state.totalPages = 1;
    state.currentPage = 1;
    imgRootEl.innerHTML = `
      <div class="sr-img-hint">Drag across any region of the image to excerpt, reference, or annotate.</div>
      <div class="sr-img-surface">
        <img class="sr-img-el" src="${esc(url)}" alt="${esc(src.title)}" draggable="false" />
        <div class="sr-img-crop-layer"></div>
      </div>
    `;
    const surf = imgRootEl.querySelector('.sr-img-surface');
    const imgEl = imgRootEl.querySelector('.sr-img-el');
    const cropLayer = imgRootEl.querySelector('.sr-img-crop-layer');

    imgEl.onload = () => {
      state.imgMeta = { naturalWidth: imgEl.naturalWidth, naturalHeight: imgEl.naturalHeight, url };
      renderImageMarksOverlay();
    };

    let dragStart = null;
    let tempBox = null;
    let resizeSession = null;

    surf.addEventListener('pointerdown', e => {
      const handle = e.target.closest('[data-img-handle]');
      if (handle && state.imgEditingMarkId) {
        const mk = window.getSourceMarkById(state.imgEditingMarkId);
        if (!mk?.loc?.rect) return;
        e.preventDefault();
        e.stopPropagation();
        resizeSession = {
          id: mk.id,
          k: handle.dataset.imgHandle,
          orig: { ...mk.loc.rect },
          x: e.clientX,
          y: e.clientY,
          pointerId: e.pointerId,
        };
        return;
      }
      const readyBox = e.target.closest('.sr-img-crop-box.is-ready');
      if (readyBox && e.button === 0 && state.draft?.type === 'image') {
        e.preventDefault();
        e.stopPropagation();
        armDirectSourceDrag(e, {
          fromDraft: true,
          onClick() {
            closeCaptureBar(false);
          },
        });
        return;
      }
      const hitMark = e.target.closest('[data-img-mark-id]');
      if (hitMark && e.button === 0 && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        const mkId = hitMark.dataset.imgMarkId;
        const anchorRect = hitMark.getBoundingClientRect();
        armDirectSourceDrag(e, {
          fromDraft: false,
          markId: mkId,
          onClick() {
            closeCaptureBar(false);
            openMarkInspector(mkId, anchorRect);
          },
        });
        return;
      }
      if (e.button !== 0 || !cropLayer) return;
      e.preventDefault();
      closeCaptureBar(false);
      closeMarkInspector(true);
      clearImageTempBox();
      const b = surf.getBoundingClientRect();
      dragStart = {
        x: Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)),
        y: Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)),
      };
      tempBox = document.createElement('div');
      tempBox.className = 'sr-img-crop-box';
      surf.appendChild(tempBox);
    });

    const onImgMove = e => {
      if (resizeSession && e.pointerId === resizeSession.pointerId) {
        const b = surf.getBoundingClientRect();
        const dx = (e.clientX - resizeSession.x) / Math.max(1, b.width);
        const dy = (e.clientY - resizeSession.y) / Math.max(1, b.height);
        const q = resizeSession.orig;
        let l = q.x, t = q.y, r = q.x + q.w, bot = q.y + q.h;
        if (resizeSession.k.includes('w')) l = Math.max(0, Math.min(r - 0.015, l + dx));
        if (resizeSession.k.includes('e')) r = Math.min(1, Math.max(l + 0.015, r + dx));
        if (resizeSession.k.includes('n')) t = Math.max(0, Math.min(bot - 0.015, t + dy));
        if (resizeSession.k.includes('s')) bot = Math.min(1, Math.max(t + 0.015, bot + dy));
        const mk = window.getSourceMarkById(resizeSession.id);
        if (mk) {
          mk.loc.rect = { x: l, y: t, w: r - l, h: bot - t };
          renderImageMarksOverlay();
        }
        return;
      }
      if (!dragStart || !tempBox) return;
      const b = surf.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width));
      const py = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
      const box = { x: Math.min(dragStart.x, px), y: Math.min(dragStart.y, py), w: Math.abs(dragStart.x - px), h: Math.abs(dragStart.y - py) };
      Object.assign(tempBox.style, { left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` });
    };

    const onImgUp = async e => {
      if (resizeSession && e.pointerId === resizeSession.pointerId) {
        const mk = window.getSourceMarkById(resizeSession.id);
        resizeSession = null;
        if (mk && mk.loc?.rect) {
          const cropped = cropImageRegionToDataUrl(imgEl, mk.loc.rect);
          const ref = cropped ? await persistCroppedImageToBlob(cropped, mk.title) : mk.image;
          window.updateSourceMark(mk.id, { loc: mk.loc, image: ref });
          renderImageMarksOverlay();
        }
        return;
      }
      if (!dragStart || !tempBox) return;
      const b = surf.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width));
      const py = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
      const rect = { x: Math.min(dragStart.x, px), y: Math.min(dragStart.y, py), w: Math.abs(dragStart.x - px), h: Math.abs(dragStart.y - py) };
      const anchor = tempBox.getBoundingClientRect();
      dragStart = null;
      if (rect.w < 0.015 || rect.h < 0.015) {
        clearImageTempBox();
        return;
      }
      tempBox.classList.add('is-ready');
      const dataUrl = cropImageRegionToDataUrl(imgEl, rect);
      openCaptureBarForDraft({
        sourceId: src.id,
        type: 'image',
        text: '',
        image: dataUrl,
        loc: { page: 1, pageEnd: 1, rect },
        title: `${src.title} · Region`,
        anchor,
        isPendingCoreCapture: false,
      });
    };

    window.addEventListener('pointermove', onImgMove);
    window.addEventListener('pointerup', onImgUp);
    imgRootEl._cleanup = () => {
      window.removeEventListener('pointermove', onImgMove);
      window.removeEventListener('pointerup', onImgUp);
    };

    syncDocBarUI();
    syncIndexBadge();
    return true;
  }

  // --------------------------------------------------------------------------
  // RICH SOURCE VIEWERS: WEBSITE / ARTICLE, VIDEO (WITH TIMESTAMPS) & DOCUMENT
  // --------------------------------------------------------------------------
  function parseTimecodeToSec(str) {
    const raw = String(str || '').trim();
    if (!raw) return 0;
    const parts = raw.split(':').map(n => Number(n));
    if (parts.some(n => !Number.isFinite(n) || n < 0)) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  }

  function bindRichTextSelection(container, src, sectionLabel = '') {
    if (!container || !src) return;
    const onMouseUp = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) return;
      const text = sel.toString().trim();
      if (text.length < 2) return;
      const range = sel.rangeCount ? sel.getRangeAt(0) : null;
      if (!range || !container.contains(range.commonAncestorContainer)) return;
      const anchor = range.getBoundingClientRect();
      if (state.hyperlinkPickOrigin) {
        const origin = state.hyperlinkPickOrigin;
        state.hyperlinkPickOrigin = null;
        state.hyperlinkPickMode = '';
        sel.removeAllRanges();
        syncLinkBanner();
        if (typeof window.completeSourcePickForOrigin === 'function') {
          window.completeSourcePickForOrigin(origin, {
            kind: 'source',
            sourceId: src.id,
            targetType: 'text',
            page: 1,
            quote: text.replace(/\s+/g, ' ').slice(0, 480)
          }, { mode: 'normal' });
        }
        return;
      }
      closeMarkInspector(true);
      openCaptureBarForDraft({
        sourceId: src.id,
        type: 'text',
        text,
        image: null,
        loc: { page: 1, pageEnd: 1, section: sectionLabel || src.domain || '' },
        title: text.replace(/\s+/g, ' ').slice(0, 72),
        anchor: anchor && anchor.width ? anchor : container.getBoundingClientRect(),
        isPendingCoreCapture: false,
      });
    };
    container.addEventListener('mouseup', onMouseUp);
  }

  function renderRichMarksStrip(src) {
    const marks = window.getSourceMarks(src.id);
    if (!marks.length) return '';
    return `
      <div class="sr-rich-marks">
        <div class="sr-section-label">Saved excerpts &amp; annotations (${marks.length})</div>
        <div class="sr-rich-marks-list">
          ${marks.map(mk => {
            const locLbl = window.formatSourcePageLabel(mk.loc?.page, mk.loc?.pageEnd, src.kind, mk.loc);
            return `
              <div class="sr-rich-mark-row" data-sr-rich-mark="${esc(mk.id)}">
                <div class="sr-rich-mark-head">
                  <button type="button" class="sr-rich-mark-loc" ${mk.loc?.timeSec != null ? `data-sr-seek-sec="${Number(mk.loc.timeSec)}"` : `data-sr-inspect-mark="${esc(mk.id)}"`}>${esc(locLbl)}</button>
                  <div class="sr-rich-mark-acts">
                    <button type="button" class="sr-mini-text-btn" data-sr-rich-send="${esc(mk.id)}">Send to workspace</button>
                    <button type="button" class="sr-mini-text-btn" data-sr-inspect-mark="${esc(mk.id)}">Edit</button>
                  </div>
                </div>
                ${mk.text ? `<div class="sr-rich-mark-quote">“${esc(mk.text.slice(0, 220))}${mk.text.length > 220 ? '…' : ''}”</div>` : ''}
                ${mk.comment ? `<div class="sr-rich-mark-note">${esc(mk.comment)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function toWebProxyUrl(rawUrl) {
    return `/api/web-proxy?url=${encodeURIComponent(String(rawUrl || '').trim())}`;
  }

  function syncWebBrowserChrome() {
    if (!richRootEl) return;
    const backBtn = richRootEl.querySelector('[data-sr-web-back]');
    const fwdBtn = richRootEl.querySelector('[data-sr-web-fwd]');
    const urlInp = richRootEl.querySelector('.sr-web-url-input');
    const extLink = richRootEl.querySelector('[data-sr-web-ext]');
    const reloadBtn = richRootEl.querySelector('[data-sr-web-reload]');
    if (backBtn) backBtn.disabled = state.webHistoryIdx <= 0;
    if (fwdBtn) fwdBtn.disabled = state.webHistoryIdx >= state.webHistory.length - 1;
    if (urlInp && document.activeElement !== urlInp) urlInp.value = state.webCurrentUrl || '';
    if (extLink && state.webCurrentUrl) extLink.setAttribute('href', state.webCurrentUrl);
    if (reloadBtn) reloadBtn.classList.toggle('is-loading', Boolean(state.webLoading));
  }

  function navigateSidebarBrowser(nextUrl, opts = {}) {
    const clean = String(nextUrl || '').trim();
    if (!/^https?:\/\//i.test(clean)) return;
    if (opts.historyMode === 'replace') {
      if (state.webHistoryIdx >= 0) state.webHistory[state.webHistoryIdx] = clean;
      else { state.webHistory = [clean]; state.webHistoryIdx = 0; }
    } else if (opts.historyMode === 'none') {
      // back/forward already updated webHistoryIdx
    } else {
      if (state.webHistory[state.webHistoryIdx] !== clean) {
        state.webHistory = state.webHistory.slice(0, state.webHistoryIdx + 1);
        state.webHistory.push(clean);
        state.webHistoryIdx = state.webHistory.length - 1;
      }
    }
    state.webCurrentUrl = clean;
    state.webLoading = true;
    const iframe = richRootEl?.querySelector('#sr-web-iframe');
    if (iframe) {
      iframe.src = toWebProxyUrl(clean);
      syncWebBrowserChrome();
    }
  }

  async function loadWebsiteSource(src, opts = {}) {
    destroyPdfCore();
    if (pdfRootEl) pdfRootEl.hidden = true;
    if (imgRootEl) { imgRootEl.hidden = true; imgRootEl.innerHTML = ''; }
    if (emptyStateEl) emptyStateEl.hidden = true;
    if (docViewportEl) docViewportEl.hidden = false;
    if (!richRootEl) return false;
    richRootEl.hidden = false;

    const baseUrl = src.url || '';
    if (state.webSourceId !== src.id) {
      state.webSourceId = src.id;
      state.webHistory = baseUrl ? [baseUrl] : [];
      state.webHistoryIdx = baseUrl ? 0 : -1;
      state.webCurrentUrl = baseUrl;
      state.webLoading = Boolean(baseUrl);
    } else if (opts.navUrl && /^https?:\/\//i.test(opts.navUrl)) {
      state.webCurrentUrl = opts.navUrl;
    } else if (!state.webCurrentUrl && baseUrl) {
      state.webHistory = [baseUrl];
      state.webHistoryIdx = 0;
      state.webCurrentUrl = baseUrl;
    }

    const activeUrl = state.webCurrentUrl || baseUrl;
    const hasReaderText = Boolean((src.contentText || '').trim());
    const tab = state.richWebTab === 'reader' || (!activeUrl && hasReaderText) ? 'reader' : 'preview';
    const domain = src.domain || (typeof window.parseSourceDomain === 'function' ? window.parseSourceDomain(activeUrl) : '');

    richRootEl.innerHTML = `
      <div class="sr-rich-wrap is-web">
        <div class="sr-rich-bar">
          <div class="sr-rich-bar-left">
            <div class="sr-seg-mini" role="tablist">
              <button type="button" class="sr-seg-mini-btn ${tab === 'preview' ? 'active' : ''}" data-sr-web-tab="preview">Browser</button>
              <button type="button" class="sr-seg-mini-btn ${tab === 'reader' ? 'active' : ''}" data-sr-web-tab="reader">Reader</button>
            </div>
            ${domain ? `<span class="sr-rich-domain">${esc(domain)}</span>` : ''}
          </div>
          <div class="sr-rich-bar-right">
            <button type="button" class="sr-mini-text-btn" data-sr-capture-whole="1">Reference page</button>
            <button type="button" class="sr-mini-text-btn" data-sr-edit-meta="${esc(src.id)}">Details</button>
            ${activeUrl ? `<a class="sr-mini-text-btn" data-sr-web-ext="1" href="${esc(activeUrl)}" target="_blank" rel="noopener noreferrer">Open ↗</a>` : ''}
          </div>
        </div>
        ${tab === 'preview' ? `
          <div class="sr-web-browser-bar">
            <button type="button" class="sr-web-nav-btn" data-sr-web-back="1" title="Back" aria-label="Back" ${state.webHistoryIdx <= 0 ? 'disabled' : ''}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5 5.5 8 10 12.5"/></svg>
            </button>
            <button type="button" class="sr-web-nav-btn" data-sr-web-fwd="1" title="Forward" aria-label="Forward" ${state.webHistoryIdx >= state.webHistory.length - 1 ? 'disabled' : ''}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5"/></svg>
            </button>
            <button type="button" class="sr-web-nav-btn ${state.webLoading ? 'is-loading' : ''}" data-sr-web-reload="1" title="Reload" aria-label="Reload">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8a5 5 0 1 1-1.35-3.42"/><path d="M13 3.2v2.9h-2.9"/></svg>
            </button>
            <form class="sr-web-url-form" data-sr-web-url-form="1">
              <input type="text" class="sr-web-url-input" value="${esc(activeUrl)}" placeholder="Enter website URL…" spellcheck="false" autocomplete="off" aria-label="Website URL" />
            </form>
          </div>
          <div class="sr-web-frame-wrap">
            ${activeUrl ? `
              <iframe id="sr-web-iframe" class="sr-web-iframe" src="${esc(toWebProxyUrl(activeUrl))}" title="${esc(src.title)}" sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer"></iframe>
            ` : '<div class="sr-loading-state">No URL set for this web resource. Click Details to add a URL.</div>'}
          </div>
        ` : `
          <div class="sr-rich-reader-body">
            <div class="sr-rich-doc-head">
              <h2 class="sr-rich-doc-title">${esc(src.title)}</h2>
              <div class="sr-rich-doc-sub">${[src.author, src.year, domain].filter(Boolean).map(esc).join(' · ') || 'Web article'}</div>
            </div>
            ${hasReaderText && !state.richEditDoc ? `
              <div class="sr-rich-prose-bar">
                <span class="sr-rich-hint">Select any text below to excerpt, reference, highlight, or tag.</span>
                <div class="sr-rich-bar-right">
                  ${activeUrl ? `<button type="button" class="sr-mini-text-btn" data-sr-fetch-web-text="1">Refresh text</button>` : ''}
                  <button type="button" class="sr-mini-text-btn" data-sr-toggle-doc-edit="1">Edit text</button>
                </div>
              </div>
              <div class="sr-rich-prose">${src.contentText.split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>
            ` : `
              <div class="sr-rich-paste-box">
                <label class="sr-section-label" for="sr-rich-content-input">Paste article text or fetch automatically to enable passage excerpting</label>
                <textarea id="sr-rich-content-input" class="sr-rich-textarea" rows="10" placeholder="Paste article passages here so you can highlight, tag, reference, and excerpt directly into your workspace…">${esc(src.contentText || '')}</textarea>
                <div class="sr-rich-paste-actions">
                  ${activeUrl ? `<button type="button" class="sr-btn-primary" data-sr-fetch-web-text="1">Fetch reader text</button>` : ''}
                  <button type="button" class="${activeUrl ? 'sr-btn-quiet' : 'sr-btn-primary'}" data-sr-save-doc-text="1">Save reader text</button>
                  ${hasReaderText ? `<button type="button" class="sr-btn-quiet" data-sr-toggle-doc-edit="0">Cancel</button>` : ''}
                </div>
              </div>
            `}
            ${renderRichMarksStrip(src)}
          </div>
        `}
      </div>
    `;

    const iframeEl = richRootEl.querySelector('#sr-web-iframe');
    if (iframeEl) {
      iframeEl.addEventListener('load', () => {
        state.webLoading = false;
        syncWebBrowserChrome();
      });
    }
    const prose = richRootEl.querySelector('.sr-rich-prose');
    if (prose) bindRichTextSelection(prose, src, domain || 'Web');
    syncDocBarUI();
    syncIndexBadge();
    if (tab === 'reader' && activeUrl && !hasReaderText && !state.richEditDoc && !src._autoFetchedWeb && typeof window.fetchUrlMetadata === 'function') {
      src._autoFetchedWeb = true;
      window.fetchUrlMetadata(activeUrl).then(meta => {
        if (!meta || !meta.ok || !meta.contentText) return;
        const latest = window.getSourceById(src.id);
        if (!latest || (latest.contentText || '').trim()) return;
        const patch = { contentText: meta.contentText };
        if (!latest.description && meta.description) patch.description = meta.description;
        if (!latest.author && meta.author) patch.author = meta.author;
        if (!latest.year && meta.year) patch.year = meta.year;
        if (!latest.coverSrc && meta.image) patch.coverSrc = meta.image;
        window.updateSourceMeta(src.id, patch);
        if (state.open && state.activeSourceId === src.id && state.richWebTab === 'reader') {
          loadWebsiteSource(window.getSourceById(src.id));
        }
      });
    }
    return true;
  }

  async function loadVideoSource(src, opts = {}) {
    destroyPdfCore();
    if (pdfRootEl) pdfRootEl.hidden = true;
    if (imgRootEl) { imgRootEl.hidden = true; imgRootEl.innerHTML = ''; }
    if (emptyStateEl) emptyStateEl.hidden = true;
    if (docViewportEl) docViewportEl.hidden = false;
    if (!richRootEl) return false;
    richRootEl.hidden = false;

    const startSec = Math.max(0, Math.floor(Number(opts.timeSec ?? 0) || 0));
    const embedInfo = src.url && typeof window.extractVideoEmbedInfo === 'function'
      ? window.extractVideoEmbedInfo(src.url)
      : null;
    let localVideoUrl = '';
    if (src.mediaRef) {
      let activeRef = src.mediaRef;
      if (!activeRef || activeRef.startsWith('blob:')) {
        const healed = tryHealExpiredMediaRef(src);
        if (healed) activeRef = healed;
      }
      localVideoUrl = await resolvePlayableSourceUrl(activeRef);
      if (!localVideoUrl) {
        const healed = tryHealExpiredMediaRef({ ...src, mediaRef: '' });
        if (healed && healed !== activeRef) localVideoUrl = await resolvePlayableSourceUrl(healed);
      }
    }

    let playerHTML = '';
    if (localVideoUrl) {
      const posterUrl = src.coverSrc ? await resolvePlayableSourceUrl(src.coverSrc) : '';
      playerHTML = `<video id="sr-video-player" class="sr-video-el" controls playsinline preload="metadata"${posterUrl ? ` poster="${esc(posterUrl)}"` : ''} src="${esc(localVideoUrl)}"></video>`;
    } else if (embedInfo) {
      const startParam = startSec > 0
        ? (embedInfo.provider === 'youtube' ? `?start=${startSec}&autoplay=0` : `#t=${startSec}s`)
        : '';
      playerHTML = `<iframe id="sr-video-embed" class="sr-video-iframe" src="${esc(embedInfo.embedUrl + startParam)}" title="${esc(src.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    } else if (src.url) {
      playerHTML = `<video id="sr-video-player" class="sr-video-el" controls playsinline preload="metadata" src="${esc(src.url)}"></video>`;
    } else {
      playerHTML = `
        <div class="sr-loading-state sr-unavailable-state">
          <div>This video file could not be loaded locally. Re-link it to restore playback.</div>
          <button type="button" class="sr-btn-primary" data-sr-relink-source="${esc(src.id)}">Re-link video</button>
        </div>
      `;
    }

    const fmtSec = typeof window.formatSourceTimeSec === 'function' ? window.formatSourceTimeSec(startSec) : '0:00';
    richRootEl.innerHTML = `
      <div class="sr-rich-wrap is-video">
        <div class="sr-rich-bar">
          <div class="sr-rich-bar-left">
            <span class="sr-rich-domain">${esc(src.domain || (embedInfo ? embedInfo.provider : 'Video'))}${src.author ? ` · ${esc(src.author)}` : ''}</span>
          </div>
          <div class="sr-rich-bar-right">
            <button type="button" class="sr-mini-text-btn" data-sr-edit-meta="${esc(src.id)}">Details</button>
            ${src.url ? `<a class="sr-mini-text-btn" href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a>` : ''}
          </div>
        </div>
        <div class="sr-video-stage">${playerHTML}</div>
        <div class="sr-video-capture">
          <div class="sr-video-cap-row">
            <label class="sr-video-time-lbl" for="sr-video-time-input">Timestamp</label>
            <input id="sr-video-time-input" type="text" class="sr-video-time-input" value="${esc(fmtSec)}" placeholder="0:00" aria-label="Video timestamp" />
            <input id="sr-video-quote-input" type="text" class="sr-video-quote-input" placeholder="Key quote or moment at this timestamp…" aria-label="Timestamp excerpt note" />
            <button type="button" class="sr-btn-primary sr-video-cap-btn" data-sr-video-capture="1">Capture</button>
            <button type="button" class="sr-btn-quiet sr-video-link-btn" data-sr-video-link="1" title="Create hyperlink to this timestamp">Link</button>
          </div>
        </div>
        ${src.contentText ? `
          <div class="sr-rich-reader-body is-compact">
            <div class="sr-section-label">Transcript / Notes (select text to excerpt)</div>
            <div class="sr-rich-prose">${src.contentText.split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>
          </div>
        ` : ''}
        <div class="sr-rich-reader-body is-compact">
          ${renderRichMarksStrip(src)}
        </div>
      </div>
    `;

    const videoEl = richRootEl.querySelector('#sr-video-player');
    const timeInput = richRootEl.querySelector('#sr-video-time-input');
    if (videoEl) {
      if (startSec > 0) {
        videoEl.addEventListener('loadedmetadata', () => {
          try { videoEl.currentTime = startSec; } catch (_) {}
        }, { once: true });
      }
      videoEl.addEventListener('timeupdate', () => {
        if (timeInput && document.activeElement !== timeInput && typeof window.formatSourceTimeSec === 'function') {
          timeInput.value = window.formatSourceTimeSec(videoEl.currentTime);
        }
      });
    }
    const prose = richRootEl.querySelector('.sr-rich-prose');
    if (prose) bindRichTextSelection(prose, src, 'Transcript');

    syncDocBarUI();
    syncIndexBadge();
    return true;
  }

  async function loadDocumentSource(src) {
    destroyPdfCore();
    if (pdfRootEl) pdfRootEl.hidden = true;
    if (imgRootEl) { imgRootEl.hidden = true; imgRootEl.innerHTML = ''; }
    if (emptyStateEl) emptyStateEl.hidden = true;
    if (docViewportEl) docViewportEl.hidden = false;
    if (!richRootEl) return false;
    richRootEl.hidden = false;

    const text = (src.contentText || src.notes || src.description || '').trim();
    richRootEl.innerHTML = `
      <div class="sr-rich-wrap is-doc">
        <div class="sr-rich-bar">
          <div class="sr-rich-bar-left">
            <span class="sr-rich-domain">${esc(window.SOURCE_KIND_SINGULAR?.[src.kind] || 'Document')}${src.author ? ` · ${esc(src.author)}` : ''}${src.year ? ` · ${esc(src.year)}` : ''}</span>
          </div>
          <div class="sr-rich-bar-right">
            <button type="button" class="sr-mini-text-btn" data-sr-toggle-doc-edit="${state.richEditDoc ? '0' : '1'}">${state.richEditDoc ? 'Read' : 'Edit text'}</button>
            <button type="button" class="sr-mini-text-btn" data-sr-edit-meta="${esc(src.id)}">Details</button>
          </div>
        </div>
        <div class="sr-rich-reader-body">
          <div class="sr-rich-doc-head">
            <h2 class="sr-rich-doc-title">${esc(src.title)}</h2>
            ${src.publisher || src.isbn ? `<div class="sr-rich-doc-sub">${[src.publisher, src.isbn ? `ISBN ${src.isbn}` : ''].filter(Boolean).map(esc).join(' · ')}</div>` : ''}
          </div>
          ${text && !state.richEditDoc ? `
            <div class="sr-rich-prose-bar">
              <span class="sr-rich-hint">Select any passage below to excerpt, reference, highlight, or tag.</span>
            </div>
            <div class="sr-rich-prose">${text.split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>
          ` : `
            <div class="sr-rich-paste-box">
              <label class="sr-section-label" for="sr-rich-content-input">Document text</label>
              <textarea id="sr-rich-content-input" class="sr-rich-textarea" rows="12" placeholder="Paste or type source text here to read, annotate, and excerpt…">${esc(src.contentText || '')}</textarea>
              <div class="sr-rich-paste-actions">
                <button type="button" class="sr-btn-primary" data-sr-save-doc-text="1">Save text</button>
                ${text ? `<button type="button" class="sr-btn-quiet" data-sr-toggle-doc-edit="0">Cancel</button>` : ''}
              </div>
            </div>
          `}
          ${renderRichMarksStrip(src)}
        </div>
      </div>
    `;

    const prose = richRootEl.querySelector('.sr-rich-prose');
    if (prose) bindRichTextSelection(prose, src, src.title);
    syncDocBarUI();
    syncIndexBadge();
    return true;
  }

  async function openSourceById(sourceId, opts = {}) {
    if (imgRootEl?._cleanup) {
      imgRootEl._cleanup();
      imgRootEl._cleanup = null;
    }
    const src = window.getSourceById(sourceId);
    if (!src) return false;
    state.activeSourceId = src.id;
    state.richEditDoc = false;
    if (!opts.preserveFilter) state.selectedPagesFilter = null;
    if (!opts.preserveSavedView) state.savedViewNotice = '';
    if (opts.webTab === 'reader' || opts.webTab === 'preview') {
      state.richWebTab = opts.webTab;
    }
    if (sourceTitleEl) sourceTitleEl.textContent = src.title;
    closeSourceMenu();
    closeCaptureBar(true);
    closeMarkInspector(true);
    setSidebarView(opts.view || 'read');
    syncViewBanner();
    if (isPdfLikeSource(src)) {
      await loadPdfSource(src, opts);
    } else if (src.kind === 'image') {
      await loadImageSource(src);
    } else if (src.kind === 'video') {
      await loadVideoSource(src, opts);
    } else if (src.kind === 'website') {
      await loadWebsiteSource(src);
    } else {
      await loadDocumentSource(src);
    }
    return true;
  }

  // --------------------------------------------------------------------------
  // COMMIT DRAFT CAPTURE -> MARK + WORKSPACE ACTION
  // --------------------------------------------------------------------------
  function isOutsideProjectContext() {
    const homeEl = document.getElementById('studio-home');
    return Boolean((homeEl && homeEl.classList.contains('open')) || document.body?.classList.contains('is-home-open'));
  }

  function getCurrentProjectIdForExcerpt() {
    if (isOutsideProjectContext()) return '';
    if (typeof window.activeMap === 'function') return window.activeMap()?.id || '';
    return '';
  }

  async function commitDraftCapture({ outcome = 'excerpt', appearance = null, targetNodeId = null, databaseId = '', worldX = undefined, worldY = undefined, skipWorkspace = false, projectIds = null, inGlobalShelf = true } = {}) {
    const draft = state.draft;
    if (!draft) return null;
    if (draft.type === 'image' && (outcome === 'reference' || outcome === 'link')) {
      outcome = 'excerpt';
      targetNodeId = null;
    }

    const outsideProject = isOutsideProjectContext();
    const activeProjId = getCurrentProjectIdForExcerpt();
    const resolvedProjectIds = Array.isArray(projectIds)
      ? projectIds.filter(Boolean)
      : (!outsideProject && activeProjId ? [activeProjId] : []);

    const ap = { ...defaultAppearance, ...(appearance || state.draftAppearance) };
    const tags = [...state.draftTags];
    const comment = (state.draftComment || '').trim();
    const imgRef = (draft.type === 'image' && draft.image)
      ? await persistCroppedImageToBlob(draft.image, draft.title || 'Diagram')
      : null;

    let mark = null;
    if (state.pdfCore && draft.isPendingCoreCapture) {
      try {
        const coreMark = state.pdfCore.commit({
          outcome,
          comment,
          tags,
          targetId: targetNodeId || null,
          appearance: ap,
        });
        mark = window.upsertSourceMark({
          ...coreMark,
          sourceId: draft.sourceId,
          image: imgRef || coreMark.image,
          projectIds: resolvedProjectIds,
          inGlobalShelf: inGlobalShelf !== false,
        });
        if (imgRef && mark) {
          state.pdfCore.registerMark({ ...mark, original: draft.sourceId });
        }
      } catch (_) {}
    }
    if (!mark) {
      mark = window.upsertSourceMark({
        sourceId: draft.sourceId,
        excerptType: draft.type,
        outcome,
        title: draft.title,
        loc: draft.loc,
        text: draft.text || '',
        image: imgRef,
        comment,
        tags,
        projectIds: resolvedProjectIds,
        inGlobalShelf: inGlobalShelf !== false,
        appearance18: ap,
      });
      if (state.pdfCore && mark) {
        state.pdfCore.registerMark({ ...mark, original: draft.sourceId });
      }
    }

    closeCaptureBar(true);
    renderImageMarksOverlay();
    syncIndexBadge();
    if (!mark) return null;
    if (skipWorkspace) {
      if (typeof window.renderStashDrawer === 'function') window.renderStashDrawer();
      return mark;
    }

    if (outsideProject) {
      if (typeof window.renderStashDrawer === 'function') window.renderStashDrawer();
      if (outcome === 'highlight' || outcome === 'comment' || outcome === 'note') {
        notifyToast(comment ? 'Annotation saved on source' : 'Highlight saved on source');
      } else {
        notifyToast(mark.excerptType === 'image' ? 'Image excerpt saved to Global Shelf' : 'Excerpt saved to Global Shelf');
      }
      return mark;
    }

    const src = window.getSourceById(mark.sourceId);

    // Execute workspace integration based on outcome
    if (outcome === 'link' && targetNodeId) {
      window.attachSourceRefToNode(targetNodeId, {
        markId: mark.id,
        sourceId: mark.sourceId,
        sourceTitle: src?.title || 'Source',
        page: mark.loc.page,
        pageEnd: mark.loc.pageEnd,
        excerptType: mark.excerptType,
        quote: mark.text,
        comment: mark.comment,
        loc: mark.loc,
        tags: mark.tags,
      });
      const tNode = typeof window.node === 'function' ? window.node(targetNodeId) : null;
      notifyToast(`Linked reference to “${(tNode?.title || 'card').slice(0, 36)}”`);
      if (state.linkingNodeId === targetNodeId) {
        state.linkingNodeId = null;
        syncLinkBanner();
      }
      if (state.refPopoverNodeId === targetNodeId) renderSourceRefPopover();
    } else if (outcome === 'excerpt' || outcome === 'both') {
      window.createWorkspaceNodeFromSourceCapture(mark, {
        mode: 'excerpt',
        databaseId: databaseId || state.draftDbId || '',
        worldX,
        worldY,
      });
      notifyToast(mark.excerptType === 'image' ? 'Diagram excerpt added to workspace' : 'Excerpt added to workspace');
    } else if (outcome === 'reference') {
      window.createWorkspaceNodeFromSourceCapture(mark, {
        mode: 'reference',
        noteText: comment,
        databaseId: databaseId || state.draftDbId || '',
        worldX,
        worldY,
      });
      notifyToast('Referenced note created in workspace');
    } else {
      notifyToast(comment ? 'Annotation saved on source' : 'Highlight saved on source');
    }

    if (typeof window.renderStashDrawer === 'function') window.renderStashDrawer();
    return mark;
  }

  // --------------------------------------------------------------------------
  // FLOATING CONTEXTUAL CAPTURE BAR (PROGRESSIVE DISCLOSURE)
  // --------------------------------------------------------------------------
  function renderTagAutocompleteItems(inputVal, excludeList) {
    const all = typeof window.getAllSourceTagsWithCounts === 'function' ? window.getAllSourceTagsWithCounts() : [];
    const q = String(inputVal || '').trim().toLowerCase();
    const exclude = new Set((excludeList || []).map(t => t.toLowerCase()));
    const matches = all
      .filter(it => !exclude.has(it.tag.toLowerCase()) && (!q || it.tag.toLowerCase().includes(q)))
      .slice(0, 6);
    const normNew = typeof window.normalizeHierarchicalTag === 'function' ? window.normalizeHierarchicalTag(inputVal) : '';
    const showCreate = normNew && !exclude.has(normNew.toLowerCase()) && !matches.some(m => m.tag.toLowerCase() === normNew.toLowerCase());
    if (!matches.length && !showCreate) return '';
    return `
      <div class="sr-tag-suggest">
        ${showCreate ? `<button type="button" class="sr-tag-opt is-create" data-sr-pick-tag="${esc(normNew)}">Create tag “${esc(normNew)}”</button>` : ''}
        ${matches.map(m => `<button type="button" class="sr-tag-opt" data-sr-pick-tag="${esc(m.tag)}"><span>${esc(m.tag)}</span><span class="sr-tag-opt-n">${m.count}</span></button>`).join('')}
      </div>
    `;
  }

  function renderCaptureBar() {
    if (!captureBarEl || !state.draft) return;
    const draft = state.draft;
    const linkTarget = state.linkingNodeId && typeof window.node === 'function' ? window.node(state.linkingNodeId) : null;
    const selNode = !linkTarget ? getSelectedWorkspaceNode() : null;
    const dbs = typeof window.getWorkspaceDatabases === 'function' ? window.getWorkspaceDatabases() : [];
    const ap = { ...defaultAppearance, ...state.draftAppearance };
    const pane = state.draftPane;

    const isImageDraft = draft.type === 'image';
    const refTarget = isImageDraft ? null : (linkTarget || selNode);
    const refTip = refTarget
      ? `Reference on “${(refTarget.title || 'Card').slice(0, 26)}”`
      : 'Create referenced note';
    const refCommitAct = refTarget ? 'link' : 'reference-note';

    let drawerHTML = '';
    if (pane === 'style') {
      drawerHTML = `
        <div class="sr-pill-drawer is-row">
          <div class="sr-swatch-row" role="group" aria-label="Highlight color">
            ${SWATCHES.map(sw => `
              <button type="button" class="sr-swatch ${sw.style === 'outline' ? 'is-outline' : ''} ${ap.color.toLowerCase() === sw.color.toLowerCase() ? 'active' : ''}" data-sr-pick-sw="${esc(sw.color)}" data-sr-pick-sw-style="${esc(sw.style)}" aria-label="${esc(sw.label)}" data-tip="${esc(sw.label)}" style="--sw:${esc(sw.color)}"></button>
            `).join('')}
          </div>
          <span class="sr-pill-sep" aria-hidden="true"></span>
          <div class="sr-style-icons" role="group" aria-label="Mark style">
            <button type="button" class="sr-pill-btn is-sm ${ap.style === 'highlight' ? 'active' : ''}" data-sr-draft-style="highlight" aria-label="Highlight fill" data-tip="Fill">
              <svg viewBox="0 0 16 16" fill="none"><rect x="2.5" y="4" width="11" height="8" rx="2" fill="currentColor" opacity="0.28" stroke="currentColor" stroke-width="1.3"/></svg>
            </button>
            <button type="button" class="sr-pill-btn is-sm ${ap.style === 'outline' ? 'active' : ''}" data-sr-draft-style="outline" aria-label="Outline box" data-tip="Outline">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2.5" y="4" width="11" height="8" rx="2"/></svg>
            </button>
            <button type="button" class="sr-pill-btn is-sm ${ap.style === 'glass' ? 'active' : ''}" data-sr-draft-style="glass" aria-label="Glass tint" data-tip="Glass">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><rect x="2.5" y="4" width="11" height="8" rx="2" stroke-dasharray="2.4 1.8"/><path d="M5.5 10.2 9.5 5.8" stroke-linecap="round"/></svg>
            </button>
          </div>
          <span class="sr-pill-sep" aria-hidden="true"></span>
          <button type="button" class="sr-pill-btn is-sm is-accent" data-sr-commit="highlight" aria-label="Apply highlight" data-tip="Apply">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.3 3 3 6-6.5"/></svg>
          </button>
        </div>
      `;
    } else if (pane === 'note') {
      drawerHTML = `
        <div class="sr-pill-drawer is-panel">
          <textarea class="sr-textarea" data-sr-draft-comment rows="2" placeholder="${refTarget ? 'Add commentary…' : 'Write note or synthesis…'}">${esc(state.draftComment)}</textarea>
          <div class="sr-drawer-icon-foot">
            <button type="button" class="sr-pill-btn is-sm" data-sr-commit="comment" aria-label="Save note on source" data-tip="Save on source">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2.8h8a.9.9 0 0 1 .9.9v9.8L8 10.7l-4.9 2.8V3.7a.9.9 0 0 1 .9-.9Z"/></svg>
            </button>
            ${!isImageDraft ? `
              <button type="button" class="sr-pill-btn is-sm" data-sr-commit="${refTarget ? 'link' : 'reference'}" ${refTarget ? `data-sr-target="${esc(refTarget.id)}"` : ''} aria-label="${esc(refTip)}" data-tip="${esc(refTip)}">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.7 9.3a3 3 0 0 0 4.2 0l1.7-1.7a3 3 0 0 0-4.2-4.2l-.9.9"/><path d="M9.3 6.7a3 3 0 0 0-4.2 0L3.4 8.4a3 3 0 0 0 4.2 4.2l.9-.9"/></svg>
              </button>
            ` : ''}
            <button type="button" class="sr-pill-btn is-sm is-accent" data-sr-commit="${state.draftComment.trim() ? 'both' : 'excerpt'}" aria-label="Excerpt to workspace" data-tip="Excerpt with note">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9.2 3.2h3.6v3.6M12.8 3.2 7.6 8.4"/><path d="M11.6 9.6v2.2a1.2 1.2 0 0 1-1.2 1.2H4.2A1.2 1.2 0 0 1 3 11.8V5.6a1.2 1.2 0 0 1 1.2-1.2h2.2"/></svg>
            </button>
          </div>
        </div>
      `;
    } else if (pane === 'tags') {
      drawerHTML = `
        <div class="sr-pill-drawer is-panel">
          <div class="sr-tag-editor">
            <div class="sr-tag-line">
              ${state.draftTags.map(t => `<span class="sr-tag-item"><span>${esc(t)}</span><button type="button" class="sr-tag-rm" data-sr-draft-rm-tag="${esc(t)}" aria-label="Remove tag">×</button></span>`).join('')}
              <input type="text" class="sr-tag-input" data-sr-draft-tag-input placeholder="Topic/Subtopic…" autocomplete="off" />
            </div>
            <div class="sr-tag-suggest-slot" data-sr-draft-tag-suggest></div>
          </div>
        </div>
      `;
    } else if (pane === 'db' && dbs.length) {
      drawerHTML = `
        <div class="sr-pill-drawer is-list">
          ${dbs.map(d => `
            <button type="button" class="sr-drawer-list-row ${state.draftDbId === d.id ? 'active' : ''}" data-sr-pick-db="${esc(d.id)}">
              <span class="sr-drawer-list-title">${esc(d.name)}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    captureBarEl.innerHTML = `
      <div class="sr-pill-row">
        <button type="button" class="sr-pill-btn ${(!linkTarget || isImageDraft) ? 'is-primary-ico' : ''}" data-sr-commit="${state.draftComment.trim() ? 'both' : 'excerpt'}" aria-label="Excerpt to workspace" data-tip="Excerpt">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9.2 3.2h3.6v3.6M12.8 3.2 7.6 8.4"/><path d="M11.6 9.6v2.2a1.2 1.2 0 0 1-1.2 1.2H4.2A1.2 1.2 0 0 1 3 11.8V5.6a1.2 1.2 0 0 1 1.2-1.2h2.2"/></svg>
        </button>
        ${!isImageDraft ? `
          <button type="button" class="sr-pill-btn ${linkTarget ? 'is-primary-ico' : (selNode ? 'has-val' : '')}" data-sr-commit="${refCommitAct}" ${refTarget ? `data-sr-target="${esc(refTarget.id)}"` : ''} aria-label="${esc(refTip)}" data-tip="${esc(refTip)}">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6.7 9.3a3 3 0 0 0 4.2 0l1.7-1.7a3 3 0 0 0-4.2-4.2l-.9.9"/><path d="M9.3 6.7a3 3 0 0 0-4.2 0L3.4 8.4a3 3 0 0 0 4.2 4.2l.9-.9"/></svg>
          </button>
          <button type="button" class="sr-pill-btn" data-sr-commit="hyperlink" aria-label="Create navigational hyperlink (no excerpt)" data-tip="Hyperlink">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3.5h3v3"/><path d="M12.5 3.5 7.5 8.5"/><path d="M6.5 4.8H4.6a2.3 2.3 0 0 0 0 4.6h1.4"/><path d="M9.5 11.2h1.9a2.3 2.3 0 0 0 0-4.6"/></svg>
          </button>
        ` : ''}
        <span class="sr-pill-sep" aria-hidden="true"></span>
        <button type="button" class="sr-pill-btn" data-sr-commit="highlight" aria-label="Highlight" data-tip="Highlight">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="m10.8 2.8 2.4 2.4-6.3 6.3-2.9.6.6-2.9 6.2-6.4Z"/><path d="M3 13.6h10" stroke="${esc(ap.color)}" stroke-width="2.2"/></svg>
        </button>
        <button type="button" class="sr-pill-btn ${pane === 'style' ? 'active' : ''}" data-sr-pane="style" aria-expanded="${pane === 'style'}" aria-label="Color and style" data-tip="Color & style">
          <span class="sr-pill-dot ${ap.style === 'outline' ? 'is-outline' : ''}" style="--sw:${esc(ap.color)}"></span>
        </button>
        <button type="button" class="sr-pill-btn ${pane === 'note' ? 'active' : ''} ${state.draftComment.trim() ? 'has-val' : ''}" data-sr-pane="note" aria-expanded="${pane === 'note'}" aria-label="Add note" data-tip="Note">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 3.4h9.6a1.1 1.1 0 0 1 1.1 1.1v6.2a1.1 1.1 0 0 1-1.1 1.1H6.4L3.2 14V4.5a1.1 1.1 0 0 1 1.1-1.1Z"/></svg>
        </button>
        <button type="button" class="sr-pill-btn ${pane === 'tags' ? 'active' : ''} ${state.draftTags.length ? 'has-val' : ''}" data-sr-pane="tags" aria-expanded="${pane === 'tags'}" aria-label="Add tags" data-tip="Tags">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 7.8V3.6a.8.8 0 0 1 .8-.8h4.2l5.4 5.4a1.1 1.1 0 0 1 0 1.6l-3.4 3.4a1.1 1.1 0 0 1-1.6 0L2.8 7.8Z"/><circle cx="5.8" cy="5.8" r="0.9" fill="currentColor" stroke="none"/></svg>
        </button>
        ${dbs.length ? `
          <button type="button" class="sr-pill-btn ${pane === 'db' ? 'active' : ''} ${state.draftDbId ? 'has-val' : ''}" data-sr-pane="db" aria-expanded="${pane === 'db'}" aria-label="Add to database" data-tip="Database">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="8" cy="4.2" rx="4.4" ry="1.7"/><path d="M3.6 4.2v7.6c0 .95 2 1.7 4.4 1.7s4.4-.75 4.4-1.7V4.2"/><path d="M3.6 8c0 .95 2 1.7 4.4 1.7s4.4-.75 4.4-1.7"/></svg>
          </button>
        ` : ''}
      </div>
      ${drawerHTML}
    `;

    captureBarEl.hidden = false;
    clampFloatingRect(captureBarEl, draft.anchor, {
      preferAbove: !pane,
      fallbackWidth: pane ? 276 : 248,
      fallbackHeight: pane ? 128 : 40,
    });
  }

  function openCaptureBarForDraft(draft) {
    state.draft = draft;
    state.draftPane = null;
    state.draftComment = '';
    state.draftTags = [];
    renderCaptureBar();
  }

  // --------------------------------------------------------------------------
  // FLOATING MARK INSPECTOR PILL (ICON-ONLY + SINGLE MICRO-DRAWER)
  // --------------------------------------------------------------------------
  function renderMarkInspector(markId, anchor = null) {
    if (!inspectorEl) return;
    const mk = window.getSourceMarkById(markId);
    if (!mk) {
      closeMarkInspector(true);
      return;
    }
    if (state.inspectingMarkId !== mk.id) state.inspPane = null;
    state.inspectingMarkId = mk.id;
    const isEditingBounds = state.editingBoundsMarkId === mk.id || state.imgEditingMarkId === mk.id;
    const ap = { ...defaultAppearance, ...(mk.appearance18 || {}) };
    const selNode = getSelectedWorkspaceNode();
    const dbs = typeof window.getWorkspaceDatabases === 'function' ? window.getWorkspaceDatabases() : [];
    const pane = state.inspPane;

    const backlinks = (mk.targets || [])
      .map(t => {
        const hit = findNodeAcrossMaps(t.mapId, t.nodeId);
        return hit ? { ...t, mapName: hit.map?.name || 'Workspace', nodeTitle: hit.node.title || 'Untitled' } : null;
      })
      .filter(Boolean);

    const refTip = selNode
      ? `Reference on “${(selNode.title || 'Card').slice(0, 24)}”`
      : 'Create referenced note';

    let drawerHTML = '';
    if (pane === 'style') {
      drawerHTML = `
        <div class="sr-pill-drawer is-row">
          <div class="sr-swatch-row" role="group" aria-label="Color">
            ${SWATCHES.map(sw => `
              <button type="button" class="sr-swatch ${sw.style === 'outline' ? 'is-outline' : ''} ${ap.color.toLowerCase() === sw.color.toLowerCase() ? 'active' : ''}" data-sr-insp-color="${esc(sw.color)}" style="--sw:${esc(sw.color)}" aria-label="${esc(sw.label)}" data-tip="${esc(sw.label)}"></button>
            `).join('')}
          </div>
          <span class="sr-pill-sep" aria-hidden="true"></span>
          <div class="sr-style-icons" role="group" aria-label="Mark style">
            <button type="button" class="sr-pill-btn is-sm ${ap.style === 'highlight' ? 'active' : ''}" data-sr-insp-style="highlight" aria-label="Highlight fill" data-tip="Fill">
              <svg viewBox="0 0 16 16" fill="none"><rect x="2.5" y="4" width="11" height="8" rx="2" fill="currentColor" opacity="0.28" stroke="currentColor" stroke-width="1.3"/></svg>
            </button>
            <button type="button" class="sr-pill-btn is-sm ${ap.style === 'outline' ? 'active' : ''}" data-sr-insp-style="outline" aria-label="Outline" data-tip="Outline">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2.5" y="4" width="11" height="8" rx="2"/></svg>
            </button>
            <button type="button" class="sr-pill-btn is-sm ${ap.style === 'glass' ? 'active' : ''}" data-sr-insp-style="glass" aria-label="Glass" data-tip="Glass">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><rect x="2.5" y="4" width="11" height="8" rx="2" stroke-dasharray="2.4 1.8"/><path d="M5.5 10.2 9.5 5.8" stroke-linecap="round"/></svg>
            </button>
          </div>
          ${mk.excerptType === 'text' ? `
            <span class="sr-pill-sep" aria-hidden="true"></span>
            <button type="button" class="sr-pill-btn is-sm ${Number(ap.gap) === 0 ? 'active' : ''}" data-sr-insp-gap="${Number(ap.gap) === 0 ? 2 : 0}" aria-label="Toggle unified silhouette" data-tip="${Number(ap.gap) === 0 ? 'Separate lines' : 'Unified block'}">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 4.5h10M3 8h10M3 11.5h7"/></svg>
            </button>
          ` : ''}
        </div>
      `;
    } else if (pane === 'note') {
      drawerHTML = `
        <div class="sr-pill-drawer is-panel">
          <textarea class="sr-textarea" data-sr-insp-comment rows="2" placeholder="Add marginalia…">${esc(mk.comment || '')}</textarea>
        </div>
      `;
    } else if (pane === 'tags') {
      drawerHTML = `
        <div class="sr-pill-drawer is-panel">
          <div class="sr-tag-editor">
            <div class="sr-tag-line">
              ${(mk.tags || []).map(t => `<span class="sr-tag-item"><span>${esc(t)}</span><button type="button" class="sr-tag-rm" data-sr-insp-rm-tag="${esc(t)}" aria-label="Remove tag">×</button></span>`).join('')}
              <input type="text" class="sr-tag-input" data-sr-insp-tag-input placeholder="Topic/Subtopic…" autocomplete="off" />
            </div>
            <div class="sr-tag-suggest-slot" data-sr-insp-tag-suggest></div>
          </div>
        </div>
      `;
    } else if (pane === 'links' && backlinks.length) {
      drawerHTML = `
        <div class="sr-pill-drawer is-list">
          ${backlinks.map(bl => `
            <button type="button" class="sr-backlink-row" data-sr-jump-map="${esc(bl.mapId)}" data-sr-jump-node="${esc(bl.nodeId)}">
              <span class="sr-backlink-title">${esc(bl.nodeTitle)}</span>
              <span class="sr-backlink-meta">${esc(bl.mapName)} ↗</span>
            </button>
          `).join('')}
        </div>
      `;
    } else if (pane === 'db' && dbs.length) {
      drawerHTML = `
        <div class="sr-pill-drawer is-list">
          ${dbs.map(d => `
            <button type="button" class="sr-drawer-list-row" data-sr-insp-send-db="${esc(d.id)}">
              <span class="sr-drawer-list-title">${esc(d.name)}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    const isImageMark = mk.excerptType === 'image';
    inspectorEl.innerHTML = `
      <div class="sr-pill-row">
        <button type="button" class="sr-pill-btn" data-sr-insp-send="excerpt" aria-label="Send excerpt" data-tip="Excerpt">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9.2 3.2h3.6v3.6M12.8 3.2 7.6 8.4"/><path d="M11.6 9.6v2.2a1.2 1.2 0 0 1-1.2 1.2H4.2A1.2 1.2 0 0 1 3 11.8V5.6a1.2 1.2 0 0 1 1.2-1.2h2.2"/></svg>
        </button>
        ${!isImageMark ? `
          <button type="button" class="sr-pill-btn ${selNode ? 'has-val' : ''}" ${selNode ? `data-sr-insp-link="${esc(selNode.id)}"` : 'data-sr-insp-send="reference"'} aria-label="${esc(refTip)}" data-tip="${esc(refTip)}">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6.7 9.3a3 3 0 0 0 4.2 0l1.7-1.7a3 3 0 0 0-4.2-4.2l-.9.9"/><path d="M9.3 6.7a3 3 0 0 0-4.2 0L3.4 8.4a3 3 0 0 0 4.2 4.2l.9-.9"/></svg>
          </button>
        ` : ''}
        <span class="sr-pill-sep" aria-hidden="true"></span>
        <button type="button" class="sr-pill-btn ${pane === 'style' ? 'active' : ''}" data-sr-insp-pane="style" aria-expanded="${pane === 'style'}" aria-label="Color and style" data-tip="Color & style">
          <span class="sr-pill-dot ${ap.style === 'outline' ? 'is-outline' : ''}" style="--sw:${esc(ap.color)}"></span>
        </button>
        <button type="button" class="sr-pill-btn ${isEditingBounds ? 'active' : ''}" data-sr-insp-bounds="${esc(mk.id)}" aria-pressed="${isEditingBounds}" aria-label="Adjust bounds" data-tip="${isEditingBounds ? 'Finish bounds' : 'Adjust bounds'}">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 5.5v-2a1 1 0 0 1 1-1h2M10.5 2.5h2a1 1 0 0 1 1 1v2M13.5 10.5v2a1 1 0 0 1-1 1h-2M5.5 13.5h-2a1 1 0 0 1-1-1v-2"/></svg>
        </button>
        <button type="button" class="sr-pill-btn ${pane === 'note' ? 'active' : ''} ${(mk.comment || '').trim() ? 'has-val' : ''}" data-sr-insp-pane="note" aria-expanded="${pane === 'note'}" aria-label="Note" data-tip="Note">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 3.4h9.6a1.1 1.1 0 0 1 1.1 1.1v6.2a1.1 1.1 0 0 1-1.1 1.1H6.4L3.2 14V4.5a1.1 1.1 0 0 1 1.1-1.1Z"/></svg>
        </button>
        <button type="button" class="sr-pill-btn ${pane === 'tags' ? 'active' : ''} ${(mk.tags || []).length ? 'has-val' : ''}" data-sr-insp-pane="tags" aria-expanded="${pane === 'tags'}" aria-label="Tags" data-tip="Tags">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 7.8V3.6a.8.8 0 0 1 .8-.8h4.2l5.4 5.4a1.1 1.1 0 0 1 0 1.6l-3.4 3.4a1.1 1.1 0 0 1-1.6 0L2.8 7.8Z"/><circle cx="5.8" cy="5.8" r="0.9" fill="currentColor" stroke="none"/></svg>
        </button>
        ${backlinks.length ? `
          <button type="button" class="sr-pill-btn ${pane === 'links' ? 'active' : ''} has-val" data-sr-insp-pane="links" aria-expanded="${pane === 'links'}" aria-label="Used in workspace" data-tip="Used in workspace (${backlinks.length})">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.8 8 3.2l4.5 2.6L8 8.4 3.5 5.8Z"/><path d="M3.5 8.8 8 11.4l4.5-2.6M3.5 11.4 8 14l4.5-2.6"/></svg>
          </button>
        ` : ''}
        ${dbs.length ? `
          <button type="button" class="sr-pill-btn ${pane === 'db' ? 'active' : ''}" data-sr-insp-pane="db" aria-expanded="${pane === 'db'}" aria-label="Add to database" data-tip="Database">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="8" cy="4.2" rx="4.4" ry="1.7"/><path d="M3.6 4.2v7.6c0 .95 2 1.7 4.4 1.7s4.4-.75 4.4-1.7V4.2"/><path d="M3.6 8c0 .95 2 1.7 4.4 1.7s4.4-.75 4.4-1.7"/></svg>
          </button>
        ` : ''}
        <span class="sr-pill-sep" aria-hidden="true"></span>
        <button type="button" class="sr-pill-btn is-danger" data-sr-insp-delete="${esc(mk.id)}" aria-label="Delete" data-tip="Delete">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 4.6h9.6M6.2 4.6V3.4a.8.8 0 0 1 .8-.8h2a.8.8 0 0 1 .8.8v1.2M4.6 4.6l.6 8a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.6-8"/></svg>
        </button>
      </div>
      ${drawerHTML}
    `;

    inspectorEl.hidden = false;
    if (anchor) {
      inspectorEl._lastAnchor = anchor;
    }
    clampFloatingRect(inspectorEl, anchor || inspectorEl._lastAnchor, {
      preferAbove: !pane,
      fallbackWidth: pane ? 286 : 284,
      fallbackHeight: pane ? 124 : 40,
    });
  }

  function openMarkInspector(markId, anchor) {
    renderMarkInspector(markId, anchor);
  }

  // --------------------------------------------------------------------------
  // NOTEBOOK & HIERARCHICAL TAG INDEX VIEW
  // --------------------------------------------------------------------------
  function renderTagTreeHTML(nodes, depth = 0) {
    if (!nodes || !nodes.length) return '';
    return nodes.map(tn => {
      const active = state.indexTag.toLowerCase() === tn.fullPath.toLowerCase();
      return `
        <div class="sr-tree-branch" style="--depth:${depth}">
          <button type="button" class="sr-tree-btn ${active ? 'active' : ''}" data-sr-filter-tag="${esc(tn.fullPath)}">
            <span class="sr-tree-seg">${esc(tn.segment)}</span>
            <span class="sr-tree-cnt">${tn.totalCount}</span>
          </button>
          ${tn.children.length ? renderTagTreeHTML(tn.children, depth + 1) : ''}
        </div>
      `;
    }).join('');
  }

  function renderIndexView() {
    if (!indexViewEl) return;
    const scopeSourceId = state.indexScope === 'source' ? state.activeSourceId : null;
    const marks = window.searchSourceMarks(state.indexSearch, {
      sourceId: scopeSourceId,
      tagPath: state.indexTag,
      outcome: state.indexOutcome,
    });
    const tagCounts = window.getAllSourceTagsWithCounts(scopeSourceId);
    const tagTree = window.buildTagHierarchyTree(tagCounts);

    indexViewEl.innerHTML = `
      <div class="sr-idx-controls">
        <input type="search" class="sr-idx-search" data-sr-idx-search value="${esc(state.indexSearch)}" placeholder="Search passages, notes & hidden tags…" autocomplete="off" />
        <div class="sr-idx-filter-row">
          <div class="sr-seg-mini">
            <button type="button" class="sr-seg-mini-btn ${state.indexScope === 'source' ? 'active' : ''}" data-sr-idx-scope="source">This source</button>
            <button type="button" class="sr-seg-mini-btn ${state.indexScope === 'all' ? 'active' : ''}" data-sr-idx-scope="all">All sources</button>
          </div>
          <div class="sr-seg-mini">
            ${[['all', 'All'], ['excerpt', 'Excerpts'], ['reference', 'Refs'], ['annotation', 'Notes']].map(([k, lbl]) => `
              <button type="button" class="sr-seg-mini-btn ${state.indexOutcome === k ? 'active' : ''}" data-sr-idx-outcome="${k}">${lbl}</button>
            `).join('')}
          </div>
        </div>
      </div>

      ${tagTree.length ? `
        <div class="sr-idx-tags-panel">
          <div class="sr-idx-tags-head">
            <span class="sr-section-label">Tags</span>
            ${state.indexTag ? `<button type="button" class="sr-mini-text-btn" data-sr-filter-tag="">Clear filter</button>` : ''}
          </div>
          <div class="sr-tree-list">${renderTagTreeHTML(tagTree)}</div>
        </div>
      ` : ''}

      <div class="sr-idx-list">
        ${marks.length ? marks.map(mk => {
          const src = window.getSourceById(mk.sourceId);
          const pageLbl = window.formatSourcePageLabel(mk.loc?.page, mk.loc?.pageEnd, src?.kind, mk.loc);
          const imgUrl = mk.image && typeof window.resolveMediaUrl === 'function' ? window.resolveMediaUrl(mk.image) : (mk.image || '');
          const linkCount = (mk.targets || []).length;
          return `
            <article class="sr-idx-item" data-sr-idx-mark="${esc(mk.id)}">
              <div class="sr-idx-item-head">
                <span class="sr-idx-item-meta">${esc(src?.title || 'Source')} · ${esc(pageLbl)}${linkCount ? ` · ${linkCount} linked` : ''}</span>
                <div class="sr-idx-item-acts">
                  <button type="button" class="sr-drag-grip is-inline" data-sr-drag-mark="${esc(mk.id)}" title="Drag to workspace">
                    <svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="4" r="1.2"/><circle cx="8.5" cy="4" r="1.2"/><circle cx="3.5" cy="8" r="1.2"/><circle cx="8.5" cy="8" r="1.2"/><circle cx="3.5" cy="12" r="1.2"/><circle cx="8.5" cy="12" r="1.2"/></svg>
                  </button>
                  <button type="button" class="sr-mini-text-btn" data-sr-reveal-mark="${esc(mk.id)}">Open source ↗</button>
                </div>
              </div>
              ${mk.excerptType === 'image' && imgUrl ? `<img class="sr-idx-thumb" src="${esc(imgUrl)}" alt="${esc(mk.title)}" />` : ''}
              ${mk.text ? `<div class="sr-idx-quote">“${esc(mk.text.slice(0, 260))}${mk.text.length > 260 ? '…' : ''}”</div>` : ''}
              ${mk.comment ? `<div class="sr-idx-comment">${esc(mk.comment)}</div>` : ''}
              ${mk.tags?.length ? `<div class="sr-idx-tags-line">${mk.tags.map(t => `<button type="button" class="sr-inline-tag-link" data-sr-filter-tag="${esc(t)}">${esc(t)}</button>`).join('<span class="sr-dot" aria-hidden="true">·</span>')}</div>` : ''}
            </article>
          `;
        }).join('') : `
          <div class="sr-idx-empty">
            ${state.indexSearch || state.indexTag || state.indexOutcome !== 'all'
              ? 'No matching excerpts, references, or annotations.'
              : 'Select any passage or region in Read view to create your first excerpt, reference, or annotation.'}
          </div>
        `}
      </div>

      ${(() => {
        if (!state.activeSourceId || typeof window.getHyperlinksFromSource !== 'function') return '';
        const outLinks = window.getHyperlinksFromSource(state.activeSourceId);
        const inLinks = typeof window.getHyperlinksToSource === 'function' ? window.getHyperlinksToSource(state.activeSourceId) : [];
        return `
          <div class="sr-idx-hlinks">
            <div class="sr-idx-tags-head">
              <span class="sr-section-label">Hyperlinks (${outLinks.length + inLinks.length})</span>
              <button type="button" class="sr-mini-text-btn" data-sr-add-source-link="1">+ Link source</button>
            </div>
            ${outLinks.length ? outLinks.map(hl => {
              const sum = typeof window.formatHyperlinkSummary === 'function' ? window.formatHyperlinkSummary(hl) : { title: 'Link', subtitle: '' };
              const pgNote = hl.origin?.sourceLoc?.page ? `From p. ${hl.origin.sourceLoc.page} → ` : 'To ';
              return `
                <div class="sr-idx-hlink-row">
                  <button type="button" class="sr-idx-hlink-main" data-sr-open-hlink="${esc(hl.id)}">
                    <span class="sr-idx-hlink-title">${esc(pgNote)}${esc(sum.title)}</span>
                    ${sum.subtitle ? `<span class="sr-idx-hlink-sub">${esc(sum.subtitle)}</span>` : ''}
                  </button>
                  <button type="button" class="sr-mini-text-btn" data-sr-del-hlink="${esc(hl.id)}" aria-label="Remove hyperlink">×</button>
                </div>`;
            }).join('') : ''}
            ${inLinks.length ? inLinks.map(hl => {
              const sum = typeof window.formatHyperlinkSummary === 'function' ? window.formatHyperlinkSummary(hl) : { title: 'Incoming link', subtitle: '' };
              const fromNode = hl.origin?.nodeId ? findNodeAcrossMaps(hl.origin.mapId, hl.origin.nodeId) : null;
              const fromLabel = fromNode ? (fromNode.node.title || 'Workspace object') : (hl.origin?.type === 'source' ? 'Another source' : 'Workspace');
              return `
                <div class="sr-idx-hlink-row is-inbound">
                  <button type="button" class="sr-idx-hlink-main" data-sr-open-hlink="${esc(hl.id)}">
                    <span class="sr-idx-hlink-title">← ${esc(fromLabel)}</span>
                    <span class="sr-idx-hlink-sub">${esc(sum.subtitle)}${sum.presentationTag ? ` · ${esc(sum.presentationTag)}` : ''}</span>
                  </button>
                </div>`;
            }).join('') : ''}
          </div>`;
      })()}
    `;
  }

  // --------------------------------------------------------------------------
  // DIRECT DRAG-TO-WORKSPACE (DRAG HIGHLIGHTED AREA / REGION / INDEX ITEM)
  // --------------------------------------------------------------------------
  function armDirectSourceDrag(downEvent, { fromDraft = false, markId = null, onClick = null } = {}) {
    const startX = downEvent.clientX;
    const startY = downEvent.clientY;
    const pointerId = downEvent.pointerId;
    let moved = false;

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
    const onMove = ev => {
      if (ev.pointerId !== pointerId) return;
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) >= 6) {
        moved = true;
        cleanup();
        startSourceDragToWorkspace(ev, { fromDraft, markId });
      }
    };
    const onUp = ev => {
      if (ev.pointerId !== pointerId) return;
      cleanup();
      if (!moved && typeof onClick === 'function') onClick(ev);
    };
    const onCancel = ev => {
      if (ev.pointerId !== pointerId) return;
      cleanup();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  }

  function findPdfSurfaceAt(clientX, clientY) {
    if (!pdfRootEl || pdfRootEl.hidden) return null;
    const slots = pdfRootEl.querySelectorAll('.p13-slot[data-page]');
    for (const slot of slots) {
      const s = slot.querySelector('.pdf-surface');
      if (!s) continue;
      const b = s.getBoundingClientRect();
      if (clientX >= b.left && clientX <= b.right && clientY >= b.top && clientY <= b.bottom) {
        return { surf: s, rect: b, page: Number(slot.dataset.page) || 1 };
      }
    }
    return null;
  }

  function normRectToClientAnchor(surfRect, r) {
    return {
      left: surfRect.left + r.x * surfRect.width,
      top: surfRect.top + r.y * surfRect.height,
      right: surfRect.left + (r.x + r.w) * surfRect.width,
      bottom: surfRect.top + (r.y + r.h) * surfRect.height,
      width: r.w * surfRect.width,
      height: r.h * surfRect.height,
    };
  }

  function unionNormRows(rows) {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const q of rows) {
      if (q.x < l) l = q.x;
      if (q.y < t) t = q.y;
      if (q.x + q.w > r) r = q.x + q.w;
      if (q.y + q.h > b) b = q.y + q.h;
    }
    return { x: l, y: t, w: Math.max(0, r - l), h: Math.max(0, b - t) };
  }

  function pointInNormBox(nx, ny, q, padX, padY) {
    return nx >= q.x - padX && nx <= q.x + q.w + padX && ny >= q.y - padY && ny <= q.y + q.h + padY;
  }

  function pointInClientRect(cx, cy, r, padX = 4, padY = 6) {
    return cx >= r.left - padX && cx <= r.right + padX && cy >= r.top - padY && cy <= r.bottom + padY;
  }

  function hitTestPdfDragTarget(clientX, clientY) {
    const found = findPdfSurfaceAt(clientX, clientY);
    if (!found) return null;
    const { surf, rect: b, page } = found;
    if (!b.width || !b.height) return null;
    const nx = (clientX - b.left) / b.width;
    const ny = (clientY - b.top) / b.height;
    const padX = 4 / b.width;
    const padY = 6 / b.height;

    // 1. Active uncommitted selection or region capture
    const draft = state.draft;
    if (draft && draft.sourceId === state.activeSourceId) {
      if (draft.type === 'text') {
        const hasLiveSel = Boolean(state.pdfCore?.getSelection?.()) && Boolean(pdfRootEl?.querySelector('.v24-selection'));
        if (!hasLiveSel) {
          closeCaptureBar(false);
        } else {
          const draftRows = draft.loc?.lines18?.[page]?.rows;
          const hitNorm = Array.isArray(draftRows) && draftRows.some(q => pointInNormBox(nx, ny, q, padX, padY));
          const selBars = !hitNorm ? surf.querySelectorAll('.v24-selection > div') : [];
          let hitDom = false;
          for (const bar of selBars) {
            if (pointInClientRect(clientX, clientY, bar.getBoundingClientRect(), 4, 6)) {
              hitDom = true;
              break;
            }
          }
          if (hitNorm || hitDom) {
            return {
              fromDraft: true,
              markId: null,
              surf,
              anchorRect: draft.anchor || (draftRows?.length ? normRectToClientAnchor(b, unionNormRows(draftRows)) : b),
            };
          }
        }
      } else if (draft.type === 'image') {
        const hasLiveCrop = Boolean(state.pdfCore?.getPending?.() || pdfRootEl?.querySelector('.crop-box'));
        if (!hasLiveCrop) {
          closeCaptureBar(false);
        } else {
          const hitNorm = draft.loc?.rect && Number(draft.loc.page) === page && pointInNormBox(nx, ny, draft.loc.rect, padX, padY);
          const cropBox = !hitNorm ? surf.querySelector('.crop-box') : null;
          const hitDom = Boolean(cropBox && pointInClientRect(clientX, clientY, cropBox.getBoundingClientRect(), 4, 4));
          if (hitNorm || hitDom) {
            return {
              fromDraft: true,
              markId: null,
              surf,
              anchorRect: draft.loc?.rect ? normRectToClientAnchor(b, draft.loc.rect) : (cropBox?.getBoundingClientRect() || b),
            };
          }
        }
      }
    }

    // 2. Existing saved highlights & region marks (when not actively drawing a new region)
    if (!state.regionMode && state.activeSourceId && typeof window.getSourceMarks === 'function') {
      const marks = window.getSourceMarks(state.activeSourceId);
      const hits = [];
      for (const mk of marks) {
        if (!mk || mk.hideHighlight18 || !mk.loc) continue;
        const rows = mk.loc.lines18?.[page]?.rows;
        if (Array.isArray(rows) && rows.length) {
          if (rows.some(q => pointInNormBox(nx, ny, q, 3 / b.width, 4 / b.height))) {
            const area = rows.reduce((s, q) => s + q.w * q.h, 0);
            hits.push({ mk, area, anchorRect: normRectToClientAnchor(b, unionNormRows(rows)) });
          }
        } else if (mk.loc.rect && Number(mk.loc.page) === page) {
          if (pointInNormBox(nx, ny, mk.loc.rect, 3 / b.width, 4 / b.height)) {
            hits.push({
              mk,
              area: mk.loc.rect.w * mk.loc.rect.h,
              anchorRect: normRectToClientAnchor(b, mk.loc.rect),
            });
          }
        }
      }
      if (hits.length) {
        hits.sort((a, z) => a.area - z.area);
        return {
          fromDraft: false,
          markId: hits[0].mk.id,
          surf,
          anchorRect: hits[0].anchorRect,
        };
      }
    }

    return null;
  }

  function startSourceDragToWorkspace(e, { fromDraft = false, markId = null }) {
    if (e.type === 'pointerdown' && e.button !== 0) return;
    const payload = fromDraft ? state.draft : window.getSourceMarkById(markId);
    if (!payload) return;
    e.preventDefault();
    e.stopPropagation();

    document.body.classList.add('is-sr-dragging-source');
    const hidCapture = Boolean(captureBarEl && !captureBarEl.hidden);
    const hidInspector = Boolean(inspectorEl && !inspectorEl.hidden);
    if (hidCapture) captureBarEl.classList.add('is-drag-hidden');
    if (hidInspector) inspectorEl.classList.add('is-drag-hidden');

    const isImageDrag = payload.type === 'image' || payload.excerptType === 'image';
    const ghost = document.createElement('div');
    ghost.className = 'sr-drag-ghost';
    const snippet = isImageDrag
      ? (payload.title || 'Image excerpt')
      : `“${String(payload.text || payload.comment || payload.title || 'Excerpt').slice(0, 88)}”`;
    ghost.innerHTML = `<div class="sr-drag-ghost-text">${esc(snippet)}</div><div class="sr-drag-ghost-hint">${isImageDrag ? 'Drop on workspace or Shelf' : 'Drop on workspace to excerpt · drop on card to reference'}</div>`;
    document.body.appendChild(ghost);

    let hoveredNodeEl = null;
    let hoveredShelfEl = null;
    const stashDrawerEl = document.getElementById('stash-drawer');
    const updatePos = (cx, cy) => {
      ghost.style.transform = `translate3d(${Math.round(cx + 14)}px, ${Math.round(cy - 18)}px, 0)`;
      const elAt = document.elementFromPoint(cx, cy);
      const overSidebar = Boolean(elAt && sidebarEl.contains(elAt));
      const overShelf = Boolean(!overSidebar && elAt && stashDrawerEl && stashDrawerEl.classList.contains('open') && stashDrawerEl.contains(elAt));
      let nextNodeEl = null;
      if (!overSidebar && !overShelf && !isImageDrag && elAt) {
        const card = elAt.closest?.('.node[data-id]');
        if (card) {
          const nid = card.dataset.id;
          const nObj = typeof window.node === 'function' ? window.node(nid) : null;
          if (nObj && !(typeof window.isPageRoot === 'function' && window.isPageRoot(nObj)) && !(typeof window.isCanvasContainer === 'function' && window.isCanvasContainer(nObj))) {
            nextNodeEl = card;
          }
        }
      }
      if (hoveredNodeEl && hoveredNodeEl !== nextNodeEl) {
        hoveredNodeEl.classList.remove('is-source-ref-drop');
      }
      hoveredNodeEl = nextNodeEl;
      hoveredShelfEl = overShelf ? stashDrawerEl : null;
      const hintEl = ghost.querySelector('.sr-drag-ghost-hint');
      if (hoveredShelfEl) {
        if (hintEl) hintEl.textContent = isImageDrag ? 'Drop to save in Excerpts → Images' : 'Drop to save in Excerpts → Text';
      } else if (hoveredNodeEl) {
        hoveredNodeEl.classList.add('is-source-ref-drop');
        const nObj = typeof window.node === 'function' ? window.node(hoveredNodeEl.dataset.id) : null;
        if (hintEl) hintEl.textContent = `Attach reference to “${(nObj?.title || 'Card').slice(0, 28)}”`;
      } else if (overSidebar) {
        if (hintEl) hintEl.textContent = 'Drag out onto workspace or Shelf…';
      } else {
        if (hintEl) hintEl.textContent = isImageDrag ? 'Drop to place image excerpt' : 'Drop to create excerpt';
      }
    };

    updatePos(e.clientX, e.clientY);

    const finishDragChrome = () => {
      state.lastDirectDragEndTs = performance.now();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      document.body.classList.remove('is-sr-dragging-source');
      if (captureBarEl) captureBarEl.classList.remove('is-drag-hidden');
      if (inspectorEl) inspectorEl.classList.remove('is-drag-hidden');
      if (hoveredNodeEl) hoveredNodeEl.classList.remove('is-source-ref-drop');
      ghost.remove();
    };

    const onMove = ev => updatePos(ev.clientX, ev.clientY);
    const onCancel = () => {
      finishDragChrome();
    };
    const onUp = async ev => {
      const targetCardEl = hoveredNodeEl;
      const droppedOnShelf = Boolean(hoveredShelfEl);
      finishDragChrome();

      const elAt = document.elementFromPoint(ev.clientX, ev.clientY);
      const overSidebar = Boolean(elAt && sidebarEl.contains(elAt));
      if (overSidebar) return;

      if (droppedOnShelf) {
        const rawScope = typeof window.getActiveDrawerScope === 'function' ? window.getActiveDrawerScope() : 'shelf';
        const shelfScope = rawScope === 'global_shelf' ? 'global_shelf' : 'shelf';
        const activeProjId = getCurrentProjectIdForExcerpt();
        if (fromDraft) {
          const mk = await commitDraftCapture({
            outcome: state.draftComment.trim() ? 'both' : 'excerpt',
            skipWorkspace: true,
            inGlobalShelf: true,
            projectIds: (shelfScope === 'shelf' && activeProjId) ? [activeProjId] : []
          });
          if (mk) {
            if (typeof window.renderStashDrawer === 'function') window.renderStashDrawer();
            notifyToast(shelfScope === 'global_shelf' ? 'Saved to Global Shelf → Excerpts' : 'Saved to Project Shelf → Excerpts');
          }
        } else {
          const mk = window.getSourceMarkById(markId);
          if (mk) {
            if (shelfScope === 'shelf' && activeProjId && typeof window.associateExcerptWithProject === 'function') {
              window.associateExcerptWithProject(mk.id, activeProjId);
            } else if (shelfScope === 'global_shelf' && mk.inGlobalShelf === false && typeof window.updateSourceMark === 'function') {
              window.updateSourceMark(mk.id, { inGlobalShelf: true });
            }
            if (typeof window.renderStashDrawer === 'function') window.renderStashDrawer();
            notifyToast(shelfScope === 'global_shelf' ? 'Available in Global Shelf → Excerpts' : 'Associated with Project Shelf → Excerpts');
          }
        }
        return;
      }

      const world = typeof window.screenToWorld === 'function'
        ? window.screenToWorld(ev.clientX, ev.clientY)
        : { x: 0, y: 0 };

      if (targetCardEl && !isImageDrag) {
        const targetId = targetCardEl.dataset.id;
        if (fromDraft) {
          await commitDraftCapture({ outcome: 'link', targetNodeId: targetId });
        } else {
          const mk = window.getSourceMarkById(markId);
          if (mk) {
            const src = window.getSourceById(mk.sourceId);
            window.attachSourceRefToNode(targetId, {
              markId: mk.id,
              sourceId: mk.sourceId,
              sourceTitle: src?.title || 'Source',
              page: mk.loc.page,
              pageEnd: mk.loc.pageEnd,
              excerptType: mk.excerptType,
              quote: mk.text,
              comment: mk.comment,
              loc: mk.loc,
              tags: mk.tags,
            });
            notifyToast('Source reference attached');
          }
        }
      } else {
        if (fromDraft) {
          await commitDraftCapture({ outcome: state.draftComment.trim() ? 'both' : 'excerpt', worldX: Math.round(world.x - 130), worldY: Math.round(world.y - 40) });
        } else {
          const mk = window.getSourceMarkById(markId);
          if (mk) {
            window.createWorkspaceNodeFromSourceCapture(mk, {
              mode: 'excerpt',
              worldX: Math.round(world.x - 130),
              worldY: Math.round(world.y - 40),
            });
            notifyToast(isImageDrag ? 'Image excerpt placed in workspace' : 'Excerpt placed in workspace');
          }
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  }

  // --------------------------------------------------------------------------
  // CARD SOURCE REFERENCES POPOVER (ATTACH / INSPECT / OPEN SOURCE)
  // --------------------------------------------------------------------------
  function closeSourceRefPopover() {
    state.refPopoverNodeId = null;
    if (refPopoverEl) {
      refPopoverEl.hidden = true;
      refPopoverEl.classList.remove('open');
    }
    if (floatRefBtn) floatRefBtn.setAttribute('aria-expanded', 'false');
  }

  function syncFloatSourceRefButton() {
    if (!floatRefBtn) return;
    const sel = getSelectedWorkspaceNode();
    const citations = sel && typeof window.getNodeSourceCitations === 'function' ? window.getNodeSourceCitations(sel) : [];
    floatRefBtn.classList.toggle('active', citations.length > 0 || state.refPopoverNodeId !== null);
    floatRefBtn.setAttribute('aria-pressed', String(citations.length > 0));
  }

  function renderSourceRefPopover(anchorEl = null) {
    if (!refPopoverEl || !state.refPopoverNodeId) return;
    const n = typeof window.node === 'function' ? window.node(state.refPopoverNodeId) : null;
    if (!n) {
      closeSourceRefPopover();
      return;
    }
    const citations = window.getNodeSourceCitations(n);
    const hiddenTags = window.getNodeHiddenSourceTags(n);
    const hasDraft = Boolean(state.open && state.draft && state.draft.type !== 'image');

    const isLockedExcerpt = typeof window.isImmutableTextExcerpt === 'function' && window.isImmutableTextExcerpt(n);
    const isImageExcerpt = Boolean(n.sourceExcerpt && n.sourceExcerpt.excerptType === 'image');
    refPopoverEl.innerHTML = `
      ${citations.length ? `
        <div class="sref-list">
          ${citations.map(c => {
            const pLbl = window.formatSourcePageLabel(c.page, c.pageEnd, c.sourceKind, c.loc);
            return `
              <div class="sref-row">
                <button type="button" class="sref-row-main" data-sref-open-source="${esc(c.sourceId)}" data-sref-mark-id="${esc(c.markId)}" data-sref-page="${c.page}" title="Open source">
                  <svg class="sref-row-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.6 3.6h4c.9 0 1.4.5 1.4 1.3v8.1c0-.6-.5-1-1.3-1H2.6V3.6Z"/><path d="M13.4 3.6h-4c-.9 0-1.4.5-1.4 1.3v8.1c0-.6.5-1 1.3-1h4.1V3.6Z"/></svg>
                  <span class="sref-row-title">${esc(c.sourceTitle)}</span>
                  <span class="sref-row-pg">${esc(pLbl)}</span>
                </button>
                ${c.role === 'reference' ? `
                  <button type="button" class="sref-row-del" data-sref-unlink="${esc(c.id)}" aria-label="Remove reference" data-tip="Unlink">
                    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><path d="m3.8 3.8 6.4 6.4M10.2 3.8l-6.4 6.4"/></svg>
                  </button>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="sref-empty">No linked sources</div>
      `}
      <div class="sref-foot-bar">
        ${isLockedExcerpt ? `
          <button type="button" class="sref-attach-row" data-sref-convert-ref="1" title="Convert verbatim excerpt into an editable reference">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M11.3 2.7a1.5 1.5 0 0 1 2.1 2.1L6.2 12l-3 .8.8-3 7.3-7.1Z"/></svg>
            <span>Edit as reference</span>
          </button>
        ` : (!isImageExcerpt ? `
          <button type="button" class="sref-attach-row" ${hasDraft ? 'data-sref-attach-draft="1"' : 'data-sref-pick="1"'}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><path d="M8 3.5v9M3.5 8h9"/></svg>
            <span>${hasDraft ? 'Attach selection' : 'Link source'}</span>
          </button>
        ` : '')}
        ${hiddenTags.length && n.sourceExcerpt ? `
          <button type="button" class="sr-pill-btn is-sm ${n.sourceExcerpt.showTags ? 'active' : ''}" data-sref-toggle-tags="1" aria-pressed="${Boolean(n.sourceExcerpt.showTags)}" aria-label="Toggle tags on card" data-tip="${n.sourceExcerpt.showTags ? 'Hide tags on card' : `Show ${hiddenTags.length} hidden tags`}">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 7.8V3.6a.8.8 0 0 1 .8-.8h4.2l5.4 5.4a1.1 1.1 0 0 1 0 1.6l-3.4 3.4a1.1 1.1 0 0 1-1.6 0L2.8 7.8Z"/><circle cx="5.8" cy="5.8" r="0.9" fill="currentColor" stroke="none"/></svg>
          </button>
        ` : ''}
      </div>
    `;

    refPopoverEl.hidden = false;
    refPopoverEl.classList.add('open');
    if (floatRefBtn) floatRefBtn.setAttribute('aria-expanded', 'true');
    const anchorRect = (anchorEl || floatRefBtn)?.getBoundingClientRect();
    clampFloatingRect(refPopoverEl, anchorRect, { fallbackWidth: 244, fallbackHeight: 112 });
  }

  function openNodeSourceRefPopover(nodeId, anchorEl = null) {
    if (!nodeId) return;
    if (state.refPopoverNodeId === nodeId && refPopoverEl && !refPopoverEl.hidden) {
      closeSourceRefPopover();
      return;
    }
    if (typeof window.closeDataBlockVisualiser === 'function') window.closeDataBlockVisualiser();
    state.refPopoverNodeId = nodeId;
    renderSourceRefPopover(anchorEl);
  }

  // --------------------------------------------------------------------------
  // JUMP TO EXACT SOURCE LOCATION ("Open source")
  // --------------------------------------------------------------------------
  async function openSourceAtLocation({ sourceId = '', markId = '', loc = null, mediaRef = '', title = '', kind = 'pdf', displayMode = '', webTab = '' } = {}) {
    let targetMark = markId ? window.getSourceMarkById(markId) : null;
    let targetSourceId = sourceId || targetMark?.sourceId || '';
    if (!targetSourceId && mediaRef) {
      const ensured = window.ensureSourceForMedia({ mediaRef, title, kind });
      if (ensured) targetSourceId = ensured.id;
    }
    const targetLoc = loc || targetMark?.loc || null;

    if (displayMode) setSourceReaderMode(displayMode);
    if (webTab === 'reader' || webTab === 'preview') state.richWebTab = webTab;
    state.open = true;
    syncBodyLayoutMetrics();

    if (!targetSourceId) {
      renderEmptyState();
      return false;
    }

    const src = window.getSourceById(targetSourceId);
    if (!src) {
      notifyToast('Source document not found.');
      return false;
    }

    const targetPage = targetLoc?.page || 1;
    const targetTime = targetLoc?.timeSec != null ? Number(targetLoc.timeSec) : null;
    const needsReload = state.activeSourceId !== src.id
      || (isPdfLikeSource(src) && !state.pdfDoc)
      || (src.kind === 'video' && targetTime != null)
      || (src.kind === 'website' && Boolean(webTab));

    if (needsReload) {
      await openSourceById(src.id, { page: targetPage, timeSec: targetTime, view: 'read', webTab });
    } else {
      setSidebarView('read');
    }

    if (isPdfLikeSource(src) && state.pdfCore && targetLoc) {
      await ensurePdfPageRendered(targetPage);
      await state.pdfCore.reveal(targetLoc, { scale: state.scale });
      state.currentPage = targetPage;
      syncDocBarUI();

      // Scroll docViewportEl smoothly to the exact slot/mark coordinates
      const slot = pdfRootEl.querySelector(`.p13-slot[data-page="${targetPage}"]`);
      const surf = slot?.querySelector('.pdf-surface');
      if (surf && docViewportEl) {
        const q = targetLoc.lines18?.[targetPage]?.rows?.[0] || targetLoc.rect;
        const sb = surf.getBoundingClientRect();
        const vb = docViewportEl.getBoundingClientRect();
        const offsetY = q ? q.y * sb.height : 0;
        docViewportEl.scrollTo({
          top: Math.max(0, docViewportEl.scrollTop + (sb.top - vb.top) + offsetY - docViewportEl.clientHeight * 0.32),
          behavior: 'smooth',
        });
      }

      // Flash pulse on exact mark
      if (targetMark) {
        setTimeout(() => {
          const g = pdfRootEl.querySelector(`.v18-mark[data-mark18="${CSS.escape(targetMark.id)}"]`);
          if (g) {
            g.classList.add('sr-pulse-mark');
            setTimeout(() => g.classList.remove('sr-pulse-mark'), 1600);
          }
        }, 120);
      }
    } else if (src.kind === 'image' && targetLoc?.rect && imgRootEl) {
      renderImageMarksOverlay();
      const hit = imgRootEl.querySelector(`[data-img-mark-id="${CSS.escape(targetMark?.id || '')}"]`);
      if (hit) {
        hit.scrollIntoView({ behavior: 'smooth', block: 'center' });
        hit.classList.add('sr-pulse-mark');
        setTimeout(() => hit.classList.remove('sr-pulse-mark'), 1600);
      }
    } else if (src.kind === 'video' && targetTime != null) {
      const videoEl = richRootEl?.querySelector('#sr-video-player');
      if (videoEl) {
        try { videoEl.currentTime = targetTime; } catch (_) {}
      }
      if (targetMark) {
        const row = richRootEl?.querySelector(`[data-sr-rich-mark="${CSS.escape(targetMark.id)}"]`);
        if (row) {
          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          row.classList.add('sr-pulse-mark');
          setTimeout(() => row.classList.remove('sr-pulse-mark'), 1600);
        }
      }
    } else if (targetMark && richRootEl) {
      const row = richRootEl.querySelector(`[data-sr-rich-mark="${CSS.escape(targetMark.id)}"]`);
      if (row) {
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        row.classList.add('sr-pulse-mark');
        setTimeout(() => row.classList.remove('sr-pulse-mark'), 1600);
      }
    }

    return true;
  }

  // --------------------------------------------------------------------------
  // FLEXIBLE HYPERLINKING SUPPORT: VIEWS, EXACT POSITION, SECTIONS & NAVIGATION
  // --------------------------------------------------------------------------
  function captureCurrentSourceView() {
    if (!state.activeSourceId || !docViewportEl) return null;
    const src = window.getSourceById(state.activeSourceId);
    if (!src) return null;
    const isImg = src.kind === 'image';
    const maxScrollX = Math.max(1, docViewportEl.scrollWidth - docViewportEl.clientWidth);
    const maxScrollY = Math.max(1, docViewportEl.scrollHeight - docViewportEl.clientHeight);
    let scrollXRatio = Math.max(0, Math.min(1, docViewportEl.scrollLeft / maxScrollX));
    let scrollYRatio = Math.max(0, Math.min(1, docViewportEl.scrollTop / maxScrollY));
    if (isPdfLikeSource(src) && pdfRootEl) {
      const slot = pdfRootEl.querySelector(`.p13-slot[data-page="${state.currentPage}"]`);
      const surf = slot?.querySelector('.pdf-surface');
      if (surf) {
        const sb = surf.getBoundingClientRect();
        const vb = docViewportEl.getBoundingClientRect();
        scrollYRatio = Math.max(0, Math.min(1, (vb.top - sb.top) / Math.max(1, sb.height)));
        scrollXRatio = Math.max(0, Math.min(1, (vb.left - sb.left) / Math.max(1, sb.width)));
      }
    }
    return {
      sourceId: src.id,
      page: state.currentPage || 1,
      zoom: Math.round((isImg ? state.imgZoom : state.scale) * 100) / 100,
      scrollXRatio: Math.round(scrollXRatio * 1000) / 1000,
      scrollYRatio: Math.round(scrollYRatio * 1000) / 1000,
    };
  }

  async function getSourceSections(sourceId) {
    const src = window.getSourceById(sourceId);
    if (!src) return [];
    if (state.cachedOutlines.has(sourceId)) return state.cachedOutlines.get(sourceId);

    const out = [];
    if (isPdfLikeSource(src)) {
      try {
        let doc = (state.activeSourceId === sourceId && state.pdfDoc) ? state.pdfDoc : null;
        if (!doc) {
          const playableUrl = await resolvePlayableSourceUrl(src.mediaRef || src.url);
          if (playableUrl) {
            const pdfLib = await loadPdfLib();
            doc = await pdfLib.getDocument(playableUrl).promise;
          }
        }
        if (doc) {
          const outline = await doc.getOutline();
          const walk = async (items, level) => {
            if (!Array.isArray(items)) return;
            for (const item of items) {
              if (!item || !item.title) continue;
              let pg = null;
              try {
                let dest = item.dest;
                if (typeof dest === 'string') dest = await doc.getDestination(dest);
                if (Array.isArray(dest) && dest[0]) {
                  const pageIdx = await doc.getPageIndex(dest[0]);
                  if (Number.isInteger(pageIdx) && pageIdx >= 0) pg = pageIdx + 1;
                }
              } catch (_) {}
              out.push({ title: String(item.title).trim().slice(0, 140), page: pg, level });
              if (Array.isArray(item.items) && item.items.length && out.length < 60) {
                await walk(item.items, level + 1);
              }
            }
          };
          await walk(outline, 0);
        }
      } catch (_) {}
    } else if (src.contentText) {
      const lines = String(src.contentText).split('\n');
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.length > 100) continue;
        const mdMatch = /^(#{1,4})\s+(.+)$/.exec(line);
        if (mdMatch) {
          out.push({ title: mdMatch[2].trim(), page: null, level: mdMatch[1].length - 1 });
        } else if (line.length >= 4 && line.length <= 64 && !/[.?!,;]$/.test(line) && /^[A-Z0-9]/.test(line)) {
          out.push({ title: line, page: null, level: 0 });
        }
        if (out.length >= 30) break;
      }
    }

    state.cachedOutlines.set(sourceId, out);
    return out;
  }

  let posPickGuideEl = null;
  function clearPositionPickMode() {
    state.positionPickMode = false;
    state.positionPickCallback = null;
    if (posPickGuideEl) {
      posPickGuideEl.remove();
      posPickGuideEl = null;
    }
    docViewportEl?.classList.remove('is-position-pick-mode');
    syncLinkBanner();
  }

  function startPositionPickMode(onPicked) {
    clearPositionPickMode();
    state.positionPickMode = true;
    state.positionPickCallback = onPicked;
    docViewportEl?.classList.add('is-position-pick-mode');
    syncLinkBanner();
  }

  function flashPositionArrivalLine(containerEl, posY = 0.35) {
    if (!containerEl) return;
    containerEl.querySelectorAll('.sr-pos-arrival-line').forEach(el => el.remove());
    const line = document.createElement('div');
    line.className = 'sr-pos-arrival-line';
    line.style.top = `${Math.max(0, Math.min(1, Number(posY) || 0)) * 100}%`;
    containerEl.appendChild(line);
    window.setTimeout(() => line.remove(), 2400);
  }

  function scrollToTextQuoteInContainer(containerEl, quote) {
    if (!containerEl || !quote) return false;
    const needle = String(quote).replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 64);
    if (!needle) return false;
    const shortNeedle = needle.slice(0, 28);
    const walker = document.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT);
    let node;
    let bestEl = null;
    while ((node = walker.nextNode())) {
      const txt = (node.nodeValue || '').replace(/\s+/g, ' ').toLowerCase();
      if (!txt) continue;
      if (txt.includes(needle) || (shortNeedle.length >= 6 && txt.includes(shortNeedle))) {
        bestEl = node.parentElement;
        break;
      }
    }
    if (!bestEl) return false;
    bestEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    bestEl.classList.add('sr-hlink-text-pulse');
    window.setTimeout(() => bestEl.classList.remove('sr-hlink-text-pulse'), 1800);
    return true;
  }

  // --------------------------------------------------------------------------
  // FRAMELESS MODERN RESIZABLE PDF / DOCUMENT FOCUS POPUP (ZERO CHROME)
  // --------------------------------------------------------------------------
  const FOCUS_READER_MODES = new Set(['focus-popup', 'focus-peek', 'focus-dropdown', 'focus-sidebar']);

  const focusPopup = {
    el: null,
    scrollEl: null,
    bodyEl: null,
    pdfDoc: null,
    sourceId: '',
    hlink: null,
    mode: 'focus-popup',
    triggerEl: null,
    detached: false,
    anchorRaf: 0,
    lastAnchorKey: '',
    renderToken: 0,
    lastRenderWidth: 0,
    userZoom: 1,
    zoomTimer: 0,
    resizeTimer: 0,
    resizeObserver: null,
    rect: null,          // active viewport-clamped { left, top, width, height }
    desiredSize: null,   // user/initial { width, height } preserved across anchor scroll tracking
    floatingRect: null,  // persisted { left, top, width, height } for floating focus-popup
    sidebarWidth: 0,     // persisted width for minimalistic focus-sidebar
  };

  function stopFocusAnchorTracking() {
    if (focusPopup.anchorRaf) {
      cancelAnimationFrame(focusPopup.anchorRaf);
      focusPopup.anchorRaf = 0;
    }
    focusPopup.lastAnchorKey = '';
  }

  function clearFocusTriggerHighlight() {
    if (focusPopup.triggerEl && focusPopup.triggerEl.classList) {
      focusPopup.triggerEl.classList.remove('is-hlink-reader-open');
    }
    focusPopup.triggerEl = null;
  }

  function closeFocusPdfPopup() {
    stopFocusAnchorTracking();
    clearFocusTriggerHighlight();
    focusPopup.renderToken += 1;
    window.clearTimeout(focusPopup.resizeTimer);
    if (focusPopup.pdfDoc) {
      try { focusPopup.pdfDoc.destroy(); } catch (_) {}
      focusPopup.pdfDoc = null;
    }
    if (focusPopup.el) {
      focusPopup.el.classList.remove('is-open', 'is-dragging', 'is-resizing', 'is-detached');
      focusPopup.el.hidden = true;
    }
    if (focusPopup.bodyEl) focusPopup.bodyEl.innerHTML = '';
    focusPopup.sourceId = '';
    focusPopup.hlink = null;
    focusPopup.detached = false;
  }

  function applyFocusPopupRect(r, { persistFloating = false } = {}) {
    if (!focusPopup.el || !r) return;
    if (focusPopup.mode === 'focus-sidebar' && !focusPopup.detached) {
      const minW = 360;
      const maxW = Math.max(minW, Math.round(window.innerWidth * 0.72));
      const width = Math.round(Math.max(minW, Math.min(maxW, r.width)));
      const height = Math.max(240, window.innerHeight - 24);
      const left = window.innerWidth - width - 12;
      const top = 12;
      focusPopup.sidebarWidth = width;
      focusPopup.rect = { left, top, width, height };
      focusPopup.el.style.left = `${left}px`;
      focusPopup.el.style.top = `${top}px`;
      focusPopup.el.style.width = `${width}px`;
      focusPopup.el.style.height = `${height}px`;
      return;
    }
    const isDropdown = focusPopup.mode === 'focus-dropdown' && !focusPopup.detached;
    const minW = isDropdown ? 340 : 360;
    const minH = isDropdown ? 220 : 260;
    const pad = 12;
    const maxW = Math.max(minW, window.innerWidth - pad * 2);
    const maxH = Math.max(minH, window.innerHeight - pad * 2);
    const width = Math.round(Math.max(minW, Math.min(maxW, r.width)));
    const height = Math.round(Math.max(minH, Math.min(maxH, r.height)));
    const left = Math.round(Math.max(pad, Math.min(window.innerWidth - width - pad, r.left)));
    const top = Math.round(Math.max(pad, Math.min(window.innerHeight - height - pad, r.top)));
    focusPopup.rect = { left, top, width, height };
    if (persistFloating || focusPopup.mode === 'focus-popup') {
      focusPopup.floatingRect = { left, top, width, height };
    }
    focusPopup.el.style.left = `${left}px`;
    focusPopup.el.style.top = `${top}px`;
    focusPopup.el.style.width = `${width}px`;
    focusPopup.el.style.height = `${height}px`;
  }

  function computeAnchoredGeometry(mode, triggerEl, curSize = null) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 14;
    const hasTrigger = triggerEl && typeof triggerEl.getBoundingClientRect === 'function' && triggerEl.isConnected;
    const tr = hasTrigger ? triggerEl.getBoundingClientRect() : null;
    const validTr = tr && (tr.width > 0 || tr.height > 0);

    if (mode === 'focus-sidebar') {
      const w = focusPopup.sidebarWidth
        || Math.min(640, Math.max(440, Math.round(vw * 0.42)));
      const h = Math.max(260, vh - 24);
      return {
        rect: { left: vw - w - 12, top: 12, width: w, height: h },
        anchorDir: 'sidebar',
      };
    }

    if (mode === 'focus-dropdown') {
      const targetW = curSize?.width
        ? curSize.width
        : validTr
          ? Math.max(Math.min(560, vw - pad * 2), Math.min(760, Math.round(tr.width)))
          : Math.min(660, Math.max(440, Math.round(vw * 0.50)));
      const targetH = curSize?.height
        ? curSize.height
        : Math.min(520, Math.max(320, Math.round(vh * 0.58)));

      if (!validTr) {
        return {
          rect: { left: Math.round((vw - targetW) / 2), top: Math.round((vh - targetH) * 0.30), width: targetW, height: targetH },
          anchorDir: 'down',
        };
      }
      const gap = 8;
      const spaceBelow = vh - tr.bottom - pad - gap;
      const spaceAbove = tr.top - pad - gap;
      let dir = 'down';
      let top = tr.bottom + gap;
      let height = targetH;
      if (spaceBelow < 240 && spaceAbove > spaceBelow) {
        dir = 'up';
        height = Math.min(targetH, Math.max(240, Math.floor(spaceAbove)));
        top = tr.top - gap - height;
      } else {
        height = Math.min(targetH, Math.max(240, Math.floor(Math.max(240, spaceBelow))));
        if (top + height > vh - pad) top = vh - pad - height;
      }
      const left = Math.max(pad, Math.min(vw - targetW - pad, Math.round(tr.left + (tr.width - targetW) / 2)));
      return {
        rect: { left, top: Math.round(top), width: Math.round(targetW), height: Math.round(height) },
        anchorDir: dir,
      };
    }

    if (mode === 'focus-peek') {
      const targetW = curSize?.width
        ? curSize.width
        : Math.min(580, Math.max(430, Math.round(vw * 0.43)));
      const targetH = curSize?.height
        ? curSize.height
        : Math.min(640, Math.max(380, Math.round(vh * 0.72)));

      if (!validTr) {
        return {
          rect: { left: Math.round((vw - targetW) * 0.6), top: Math.round((vh - targetH) * 0.42), width: targetW, height: targetH },
          anchorDir: 'right',
        };
      }
      const gap = 14;
      const spaceRight = vw - tr.right - pad - gap;
      const spaceLeft = tr.left - pad - gap;
      let side = 'right';
      let left = tr.right + gap;
      let top = Math.max(pad, Math.min(vh - targetH - pad, Math.round(tr.top - 12)));
      let width = targetW;
      let height = targetH;

      if (spaceRight >= 380 && (spaceRight >= spaceLeft || spaceRight >= targetW)) {
        side = 'right';
        width = Math.min(targetW, Math.floor(spaceRight));
        left = tr.right + gap;
      } else if (spaceLeft >= 380) {
        side = 'left';
        width = Math.min(targetW, Math.floor(spaceLeft));
        left = tr.left - gap - width;
      } else if (spaceRight >= 320) {
        side = 'right';
        width = Math.floor(spaceRight);
        left = tr.right + gap;
      } else if (spaceLeft >= 320) {
        side = 'left';
        width = Math.floor(spaceLeft);
        left = tr.left - gap - width;
      } else {
        // Full-width button fallback: pop cleanly just below & aligned
        side = 'bottom';
        width = Math.min(620, Math.max(360, Math.round(Math.min(tr.width, vw - pad * 2))));
        height = Math.min(480, Math.max(280, Math.floor(vh - tr.bottom - pad - gap)));
        left = Math.max(pad, Math.min(vw - width - pad, Math.round(tr.left + (tr.width - width) / 2)));
        top = Math.min(vh - height - pad, Math.round(tr.bottom + gap));
      }
      return {
        rect: { left: Math.round(left), top: Math.round(top), width: Math.round(width), height: Math.round(height) },
        anchorDir: side,
      };
    }

    // Default floating 'focus-popup'
    if (focusPopup.floatingRect) {
      return { rect: { ...focusPopup.floatingRect }, anchorDir: 'float' };
    }
    const w = Math.min(700, Math.max(460, Math.round(vw * 0.50)));
    const h = Math.min(760, Math.max(420, Math.round(vh * 0.80)));
    let left = Math.round(Math.max(24, (vw - w) * 0.54));
    let top = Math.round(Math.max(24, (vh - h) * 0.46));
    if (validTr) {
      const spaceRight = vw - tr.right - 20;
      const spaceLeft = tr.left - 20;
      if (spaceRight >= w) {
        left = Math.round(tr.right + 14);
        top = Math.max(20, Math.min(vh - h - 20, Math.round(tr.top - 24)));
      } else if (spaceLeft >= w) {
        left = Math.round(tr.left - w - 14);
        top = Math.max(20, Math.min(vh - h - 20, Math.round(tr.top - 24)));
      }
    }
    return { rect: { left, top, width: w, height: h }, anchorDir: 'float' };
  }

  function startFocusAnchorTracking() {
    stopFocusAnchorTracking();
    if ((focusPopup.mode !== 'focus-peek' && focusPopup.mode !== 'focus-dropdown') || focusPopup.detached) return;
    const tick = () => {
      if (!focusPopup.el || focusPopup.el.hidden || focusPopup.detached || !focusPopup.triggerEl) {
        stopFocusAnchorTracking();
        return;
      }
      if (!focusPopup.triggerEl.isConnected) {
        closeFocusPdfPopup();
        return;
      }
      const tr = focusPopup.triggerEl.getBoundingClientRect();
      const key = `${Math.round(tr.left)},${Math.round(tr.top)},${Math.round(tr.width)},${Math.round(tr.height)},${window.innerWidth},${window.innerHeight}`;
      if (key !== focusPopup.lastAnchorKey) {
        focusPopup.lastAnchorKey = key;
        const geom = computeAnchoredGeometry(focusPopup.mode, focusPopup.triggerEl, focusPopup.desiredSize);
        focusPopup.el.setAttribute('data-anchor-dir', geom.anchorDir);
        applyFocusPopupRect(geom.rect);
      }
      focusPopup.anchorRaf = requestAnimationFrame(tick);
    };
    focusPopup.anchorRaf = requestAnimationFrame(tick);
  }

  function ensureFocusPopupEl() {
    if (focusPopup.el) return focusPopup.el;
    const el = document.createElement('div');
    el.id = 'hlink-pdf-popup';
    el.className = 'hlink-pdf-popup';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Focused reading view');
    el.setAttribute('data-focus-mode', 'focus-popup');
    el.hidden = true;
    el.innerHTML = `
      <div class="hlink-popup-drag-edge" data-popup-drag="1" aria-hidden="true"></div>
      <button type="button" class="hlink-popup-close" data-popup-close="1" aria-label="Close">
        <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3.2 3.2 10.8 10.8M10.8 3.2 3.2 10.8"/></svg>
      </button>
      <div class="hlink-popup-scroll">
        <div class="hlink-popup-body"></div>
      </div>
      <div class="hlink-popup-resize is-n" data-popup-resize="n"></div>
      <div class="hlink-popup-resize is-s" data-popup-resize="s"></div>
      <div class="hlink-popup-resize is-e" data-popup-resize="e"></div>
      <div class="hlink-popup-resize is-w" data-popup-resize="w"></div>
      <div class="hlink-popup-resize is-ne" data-popup-resize="ne"></div>
      <div class="hlink-popup-resize is-nw" data-popup-resize="nw"></div>
      <div class="hlink-popup-resize is-se" data-popup-resize="se"></div>
      <div class="hlink-popup-resize is-sw" data-popup-resize="sw"></div>
    `;
    document.body.appendChild(el);
    focusPopup.el = el;
    focusPopup.scrollEl = el.querySelector('.hlink-popup-scroll');
    focusPopup.bodyEl = el.querySelector('.hlink-popup-body');

    // Isolate scroll/wheel; allow pinch or Ctrl/Cmd+wheel to zoom text smoothly without extra UI buttons
    el.addEventListener('wheel', (e) => {
      e.stopPropagation();
      if ((e.ctrlKey || e.metaKey) && focusPopup.pdfDoc) {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.08 : 0.92;
        const nextZoom = Math.max(0.85, Math.min(2.2, Math.round(focusPopup.userZoom * factor * 100) / 100));
        if (nextZoom !== focusPopup.userZoom) {
          focusPopup.userZoom = nextZoom;
          window.clearTimeout(focusPopup.zoomTimer);
          focusPopup.zoomTimer = window.setTimeout(() => {
            renderFocusPopupPdfPages({ preserveScroll: true });
          }, 90);
        }
      }
    }, { passive: false });

    window.addEventListener('resize', () => {
      if (!focusPopup.el || focusPopup.el.hidden) return;
      if (focusPopup.mode === 'focus-sidebar' && !focusPopup.detached) {
        applyFocusPopupRect({ width: focusPopup.sidebarWidth || Math.round(window.innerWidth * 0.42) });
      }
    });

    // Close button (the sole UI control)
    el.querySelector('[data-popup-close]')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeFocusPdfPopup();
    });

    // Click outside dismisses un-detached anchored peek/dropdown panels cleanly
    document.addEventListener('pointerdown', (e) => {
      if (!focusPopup.el || focusPopup.el.hidden) return;
      if (focusPopup.mode !== 'focus-peek' && focusPopup.mode !== 'focus-dropdown') return;
      if (focusPopup.detached) return;
      if (focusPopup.el.contains(e.target)) return;
      if (focusPopup.triggerEl && focusPopup.triggerEl.contains(e.target)) return;
      // If clicking another linked button, let that button replace/open smoothly without race flicker
      if (e.target.closest?.('[data-hlink-id]')) return;
      closeFocusPdfPopup();
    }, true);

    // Invisible top-edge drag to reposition (pulling an anchored peek/dropdown detaches it smoothly)
    const dragEdge = el.querySelector('[data-popup-drag]');
    dragEdge?.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !focusPopup.rect) return;
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const orig = { ...focusPopup.rect };
      if (!focusPopup.detached && (focusPopup.mode === 'focus-peek' || focusPopup.mode === 'focus-dropdown')) {
        focusPopup.detached = true;
        stopFocusAnchorTracking();
        el.classList.add('is-detached');
      }
      el.classList.add('is-dragging');
      const onMove = (ev) => {
        applyFocusPopupRect({
          ...orig,
          left: orig.left + (ev.clientX - startX),
          top: orig.top + (ev.clientY - startY),
        }, { persistFloating: focusPopup.mode === 'focus-popup' });
      };
      const onUp = () => {
        el.classList.remove('is-dragging');
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onUp, true);
      };
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onUp, true);
    });

    // Edge & corner smooth resize handles
    el.querySelectorAll('[data-popup-resize]').forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !focusPopup.rect) return;
        e.preventDefault();
        e.stopPropagation();
        const dir = handle.getAttribute('data-popup-resize') || 'se';
        const startX = e.clientX;
        const startY = e.clientY;
        const orig = { ...focusPopup.rect };
        el.classList.add('is-resizing');
        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          let { left, top, width, height } = orig;
          if (dir.includes('e')) width = orig.width + dx;
          if (dir.includes('s')) height = orig.height + dy;
          if (dir.includes('w')) {
            const nextW = Math.max(300, orig.width - dx);
            left = orig.left + (orig.width - nextW);
            width = nextW;
          }
          if (dir.includes('n')) {
            const nextH = Math.max(200, orig.height - dy);
            top = orig.top + (orig.height - nextH);
            height = nextH;
          }
          applyFocusPopupRect({ left, top, width, height }, { persistFloating: focusPopup.mode === 'focus-popup' });
          if (focusPopup.rect) {
            focusPopup.desiredSize = { width: focusPopup.rect.width, height: focusPopup.rect.height };
          }
        };
        const onUp = () => {
          el.classList.remove('is-resizing');
          window.removeEventListener('pointermove', onMove, true);
          window.removeEventListener('pointerup', onUp, true);
          window.removeEventListener('pointercancel', onUp, true);
        };
        window.addEventListener('pointermove', onMove, true);
        window.addEventListener('pointerup', onUp, true);
        window.addEventListener('pointercancel', onUp, true);
      });
    });

    // Keep PDF canvases razor-sharp when resized horizontally
    if (typeof ResizeObserver === 'function') {
      focusPopup.resizeObserver = new ResizeObserver(() => {
        if (!focusPopup.el || focusPopup.el.hidden || !focusPopup.pdfDoc || !focusPopup.scrollEl) return;
        const cw = Math.round(focusPopup.scrollEl.clientWidth);
        if (!cw || Math.abs(cw - focusPopup.lastRenderWidth) < 20) return;
        window.clearTimeout(focusPopup.resizeTimer);
        focusPopup.resizeTimer = window.setTimeout(() => {
          renderFocusPopupPdfPages({ preserveScroll: true });
        }, 140);
      });
      focusPopup.resizeObserver.observe(focusPopup.scrollEl);
    }

    return el;
  }

  async function resolvePdfDocParamsForSource(src) {
    let activeRef = src?.mediaRef || src?.url || '';
    if (!activeRef || activeRef.startsWith('blob:')) {
      const healed = tryHealExpiredMediaRef(src);
      if (healed) activeRef = healed;
    }
    if (typeof window.isIdbMediaRef === 'function' && window.isIdbMediaRef(activeRef)) {
      if (typeof window.getMediaBlobBinary === 'function') {
        const bytes = await window.getMediaBlobBinary(activeRef);
        if (bytes && bytes.byteLength) return { data: bytes };
      }
      const url = await resolvePlayableSourceUrl(activeRef);
      if (url && !url.startsWith('blob:')) return { url };
      if (url && url.startsWith('blob:')) {
        try {
          const resp = await fetch(url);
          if (resp.ok) {
            const bytes = new Uint8Array(await resp.arrayBuffer());
            if (bytes.byteLength) return { data: bytes };
          }
        } catch (_) {}
      }
      return null;
    }
    if (activeRef.startsWith('blob:') || activeRef.startsWith('data:')) {
      try {
        const resp = await fetch(activeRef);
        if (resp.ok) {
          const bytes = new Uint8Array(await resp.arrayBuffer());
          if (bytes.byteLength) return { data: bytes };
        }
      } catch (_) {}
      return null;
    }
    return activeRef ? { url: activeRef } : null;
  }

  async function renderFocusPopupPdfPages({ preserveScroll = false } = {}) {
    if (!focusPopup.pdfDoc || !focusPopup.bodyEl || !focusPopup.scrollEl) return;
    const token = ++focusPopup.renderToken;
    const pdfDoc = focusPopup.pdfDoc;
    const hlink = focusPopup.hlink;
    const d = hlink?.destination || {};
    const pres = hlink?.presentation || {};
    const scrollEl = focusPopup.scrollEl;
    const bodyEl = focusPopup.bodyEl;

    const prevScrollTopRatio = preserveScroll && scrollEl.scrollHeight > scrollEl.clientHeight
      ? scrollEl.scrollTop / Math.max(1, scrollEl.scrollHeight - scrollEl.clientHeight)
      : null;
    const prevScrollLeftRatio = preserveScroll && scrollEl.scrollWidth > scrollEl.clientWidth
      ? scrollEl.scrollLeft / Math.max(1, scrollEl.scrollWidth - scrollEl.clientWidth)
      : null;

    const availW = Math.max(300, scrollEl.clientWidth - 16);
    focusPopup.lastRenderWidth = Math.round(scrollEl.clientWidth);

    const total = pdfDoc.numPages || 1;
    const pageNums = (Array.isArray(pres.selectedPages) && pres.selectedPages.length)
      ? pres.selectedPages.filter(p => p >= 1 && p <= total)
      : Array.from({ length: total }, (_, i) => i + 1);

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const frag = document.createDocumentFragment();
    const pageWraps = new Map();

    for (const pgNum of pageNums) {
      if (token !== focusPopup.renderToken) return;
      const page = await pdfDoc.getPage(pgNum);
      if (token !== focusPopup.renderToken) return;
      const baseVp = page.getViewport({ scale: 1 });
      const fitScale = availW / Math.max(1, baseVp.width);
      // Keep body text crisp & comfortably readable even inside compact side-peek blocks
      const readableFloor = baseVp.width >= 480 ? 1.14 : 1.0;
      const scale = Math.max(readableFloor, Math.min(2.6, fitScale)) * (focusPopup.userZoom || 1);
      const vp = page.getViewport({ scale });

      const wrap = document.createElement('div');
      wrap.className = 'hlink-popup-page';
      wrap.dataset.page = String(pgNum);
      wrap.style.width = `${Math.round(vp.width)}px`;
      wrap.style.height = `${Math.round(vp.height)}px`;

      const canvas = document.createElement('canvas');
      canvas.className = 'hlink-popup-canvas';
      canvas.width = Math.max(1, Math.round(vp.width * dpr));
      canvas.height = Math.max(1, Math.round(vp.height * dpr));
      canvas.style.width = `${Math.round(vp.width)}px`;
      canvas.style.height = `${Math.round(vp.height)}px`;
      wrap.appendChild(canvas);

      const textLayer = document.createElement('div');
      textLayer.className = 'hlink-popup-text-layer';
      wrap.appendChild(textLayer);

      frag.appendChild(wrap);
      pageWraps.set(pgNum, { wrap, canvas, textLayer, page, vp, scale });
    }

    if (token !== focusPopup.renderToken) return;
    bodyEl.innerHTML = '';
    bodyEl.appendChild(frag);

    // Render canvases + lightweight aligned text runs so text is selectable and passage-searchable
    for (const [pgNum, info] of pageWraps.entries()) {
      if (token !== focusPopup.renderToken) return;
      const ctx = info.canvas.getContext('2d', { alpha: false });
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        await info.page.render({ canvasContext: ctx, viewport: info.vp }).promise;
        ctx.restore();
      }
      if (token !== focusPopup.renderToken) return;
      try {
        const tc = await info.page.getTextContent();
        if (token !== focusPopup.renderToken) return;
        const tFrag = document.createDocumentFragment();
        for (const item of (tc.items || [])) {
          if (!item || !item.str) continue;
          const tx = info.vp.transform;
          const m = item.transform;
          const x = tx[0] * m[4] + tx[2] * m[5] + tx[4];
          const y = tx[1] * m[4] + tx[3] * m[5] + tx[5];
          const fontH = Math.hypot(tx[1] * m[2] + tx[3] * m[3], tx[0] * m[2] + tx[2] * m[3]) || (12 * info.scale);
          const span = document.createElement('span');
          span.textContent = item.str;
          span.style.left = `${x.toFixed(1)}px`;
          span.style.top = `${(y - fontH * 0.88).toFixed(1)}px`;
          span.style.fontSize = `${Math.max(6, fontH).toFixed(1)}px`;
          if (item.width > 0) {
            span.style.minWidth = `${(item.width * info.scale).toFixed(1)}px`;
          }
          tFrag.appendChild(span);
        }
        info.textLayer.appendChild(tFrag);
      } catch (_) {}
    }

    if (token !== focusPopup.renderToken) return;

    if (preserveScroll) {
      if (prevScrollTopRatio !== null) {
        scrollEl.scrollTop = Math.round(prevScrollTopRatio * Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight));
      }
      if (prevScrollLeftRatio !== null) {
        scrollEl.scrollLeft = Math.round(prevScrollLeftRatio * Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth));
      }
      return;
    }

    // Scroll cleanly (both vertically and horizontally for multi-column PDFs) to target passage/position/page
    const targetPg = (d.page && pageWraps.has(d.page)) ? d.page : pageNums[0];
    const targetWrap = pageWraps.get(targetPg)?.wrap || null;

    if (targetWrap) {
      const topOfPage = targetWrap.offsetTop;
      const maxScrollX = Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth);
      if (d.targetType === 'position' && Number.isFinite(Number(d.posY))) {
        const yInPage = Number(d.posY) * targetWrap.offsetHeight;
        scrollEl.scrollTop = Math.max(0, Math.round(topOfPage + yInPage - scrollEl.clientHeight * 0.24));
        if (maxScrollX > 0 && Number.isFinite(Number(d.posX))) {
          const xInPage = targetWrap.offsetLeft + Number(d.posX) * targetWrap.offsetWidth;
          scrollEl.scrollLeft = Math.max(0, Math.min(maxScrollX, Math.round(xInPage - scrollEl.clientWidth * 0.35)));
        } else {
          scrollEl.scrollLeft = 0;
        }
        flashPositionArrivalLine(targetWrap, Number(d.posY));
        return;
      }
      if ((d.targetType === 'text' && d.quote) || (d.targetType === 'section' && d.section)) {
        const needle = String(d.quote || d.section || '').replace(/\s+/g, ' ').trim().toLowerCase();
        const shortNeedle = needle.slice(0, 26);
        const searchRoot = d.page ? targetWrap : bodyEl;
        const spans = Array.from(searchRoot.querySelectorAll('.hlink-popup-text-layer span'));
        let hitSpan = spans.find(sp => {
          const t = (sp.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
          return t && (t.includes(needle) || (shortNeedle.length >= 6 && t.includes(shortNeedle)));
        });
        if (!hitSpan && shortNeedle.length >= 6) {
          for (let i = 0; i < spans.length; i++) {
            const joined = spans.slice(i, i + 4).map(s => s.textContent || '').join(' ').replace(/\s+/g, ' ').toLowerCase();
            if (joined.includes(shortNeedle)) { hitSpan = spans[i]; break; }
          }
        }
        if (hitSpan) {
          const parentPage = hitSpan.closest('.hlink-popup-page');
          const absTop = (parentPage ? parentPage.offsetTop : 0) + hitSpan.offsetTop;
          const absLeft = (parentPage ? parentPage.offsetLeft : 0) + hitSpan.offsetLeft;
          scrollEl.scrollTop = Math.max(0, Math.round(absTop - scrollEl.clientHeight * 0.18));
          if (maxScrollX > 0) {
            scrollEl.scrollLeft = Math.max(0, Math.min(maxScrollX, Math.round(absLeft - 28)));
          } else {
            scrollEl.scrollLeft = 0;
          }
          hitSpan.classList.add('is-popup-focus-pulse');
          window.setTimeout(() => hitSpan.classList.remove('is-popup-focus-pulse'), 2200);
          return;
        }
      }
      scrollEl.scrollTop = Math.max(0, topOfPage - 8);
      scrollEl.scrollLeft = 0;
    }
  }

  async function openFocusPdfPopup(hlink, src, opts = {}) {
    const mode = FOCUS_READER_MODES.has(hlink?.presentation?.mode) ? hlink.presentation.mode : 'focus-popup';
    const triggerEl = opts?.triggerEl || null;

    // Toggle shut when re-pressing the exact same button for an open anchored peek, dropdown, or clean sidebar
    if (focusPopup.el && !focusPopup.el.hidden
      && (mode === 'focus-peek' || mode === 'focus-dropdown' || mode === 'focus-sidebar')
      && focusPopup.hlink?.id && hlink?.id && focusPopup.hlink.id === hlink.id
      && (!triggerEl || !focusPopup.triggerEl || focusPopup.triggerEl === triggerEl)) {
      closeFocusPdfPopup();
      return true;
    }

    const el = ensureFocusPopupEl();
    stopFocusAnchorTracking();
    clearFocusTriggerHighlight();

    focusPopup.hlink = hlink;
    focusPopup.sourceId = src.id;
    focusPopup.mode = mode;
    focusPopup.userZoom = 1;
    focusPopup.detached = false;
    focusPopup.triggerEl = triggerEl;
    if (triggerEl && triggerEl.classList && (mode === 'focus-peek' || mode === 'focus-dropdown')) {
      triggerEl.classList.add('is-hlink-reader-open');
    }

    const d = hlink.destination || {};
    const geom = computeAnchoredGeometry(mode, triggerEl, null);

    // Reset open class briefly so directional reveal animates cleanly on mode/target switch
    el.classList.remove('is-open', 'is-detached');
    el.setAttribute('data-focus-mode', mode);
    el.setAttribute('data-anchor-dir', geom.anchorDir);
    applyFocusPopupRect(geom.rect, { persistFloating: mode === 'focus-popup' && !focusPopup.floatingRect });
    focusPopup.desiredSize = focusPopup.rect ? { width: focusPopup.rect.width, height: focusPopup.rect.height } : null;

    el.hidden = false;
    void el.offsetWidth;
    requestAnimationFrame(() => {
      el.classList.add('is-open');
      if (mode === 'focus-peek' || mode === 'focus-dropdown') {
        startFocusAnchorTracking();
      }
    });

    // Document source clean view (zero chrome, pure scrollable text)
    if (!isPdfLikeSource(src)) {
      if (focusPopup.pdfDoc) {
        try { focusPopup.pdfDoc.destroy(); } catch (_) {}
        focusPopup.pdfDoc = null;
      }
      const rawText = (src.contentText || src.notes || src.description || '').trim();
      const blocks = rawText
        ? rawText.split(/\n{2,}/).map(chunk => {
            const trimmed = chunk.trim();
            if (/^#{1,3}\s+/.test(trimmed)) {
              const lvl = trimmed.match(/^(#{1,3})/)[1].length;
              const txt = trimmed.replace(/^#{1,3}\s+/, '');
              return `<h${Math.min(4, lvl + 1)} class="hlink-popup-doc-h">${esc(txt)}</h${Math.min(4, lvl + 1)}>`;
            }
            return `<p class="hlink-popup-doc-p">${esc(trimmed).replace(/\n/g, '<br>')}</p>`;
          }).join('')
        : `<p class="hlink-popup-doc-p">${esc(src.title || 'Empty document')}</p>`;
      focusPopup.bodyEl.innerHTML = `<article class="hlink-popup-doc">${blocks}</article>`;
      focusPopup.scrollEl.scrollTop = 0;
      if ((d.targetType === 'text' && d.quote) || (d.targetType === 'section' && d.section)) {
        requestAnimationFrame(() => scrollToTextQuoteInContainer(focusPopup.bodyEl, d.quote || d.section));
      }
      return true;
    }

    // PDF source clean view
    focusPopup.bodyEl.innerHTML = '<div class="hlink-popup-loading" aria-hidden="true"></div>';
    if (focusPopup.pdfDoc) {
      try { focusPopup.pdfDoc.destroy(); } catch (_) {}
      focusPopup.pdfDoc = null;
    }

    const docParams = await resolvePdfDocParamsForSource(src);
    if (!docParams) {
      focusPopup.bodyEl.innerHTML = '<div class="hlink-popup-empty">PDF file unavailable.</div>';
      return false;
    }

    try {
      const pdfLib = await loadPdfLib();
      const loadingTask = pdfLib.getDocument({
        ...docParams,
        standardFontDataUrl: '/vendor/pdfjs-fonts/',
        cMapUrl: '/vendor/pdfjs-cmaps/',
        cMapPacked: true,
      });
      focusPopup.pdfDoc = await loadingTask.promise;
    } catch (err) {
      console.warn('Focus PDF popup load failed:', err);
      focusPopup.bodyEl.innerHTML = '<div class="hlink-popup-empty">Could not load PDF.</div>';
      return false;
    }

    await renderFocusPopupPdfPages({ preserveScroll: false });
    return true;
  }

  async function openSourceWithHyperlink(hlink, opts = {}) {
    if (!hlink || !hlink.destination || hlink.destination.kind !== 'source') return false;
    const d = hlink.destination;
    const pres = hlink.presentation || { mode: 'normal' };
    const src = window.getSourceById(d.sourceId);
    if (!src) {
      notifyToast('Linked source document not found.');
      return false;
    }

    // Presentation: Frameless pure-reading modes (Clean Popup, Pop-up Beside, Reading Dropdown)
    if (FOCUS_READER_MODES.has(pres.mode) && (isPdfLikeSource(src) || src.kind === 'document')) {
      return openFocusPdfPopup(hlink, src, opts);
    }

    if (pres.openIn) setSourceReaderMode(pres.openIn);
    state.open = true;
    syncBodyLayoutMetrics();

    // Presentation: Selected-Page View vs Normal
    const isPdf = isPdfLikeSource(src);
    let nextFilter = null;
    if (isPdf && pres.mode === 'selected-pages' && Array.isArray(pres.selectedPages) && pres.selectedPages.length) {
      nextFilter = pres.selectedPages.slice();
    }
    const filterChanged = JSON.stringify(state.selectedPagesFilter) !== JSON.stringify(nextFilter);
    state.selectedPagesFilter = nextFilter;

    // Presentation: Saved View notice & scale
    let targetScale = undefined;
    if (pres.mode === 'saved-view' && Number.isFinite(Number(pres.zoom))) {
      targetScale = Number(pres.zoom);
      const pct = Math.round(targetScale * 100);
      state.savedViewNotice = isPdf && pres.page
        ? `Saved view · p. ${pres.page} · ${pct}%`
        : `Saved view · ${pct}%`;
    } else {
      state.savedViewNotice = '';
    }

    const targetPage = (pres.mode === 'saved-view' && pres.page)
      || (nextFilter && nextFilter.length ? (nextFilter.includes(d.page) ? d.page : nextFilter[0]) : d.page)
      || 1;
    const targetTime = d.targetType === 'timestamp' && d.timeSec != null ? Number(d.timeSec) : null;

    const needsReload = state.activeSourceId !== src.id
      || (isPdf && (!state.pdfDoc || filterChanged || (targetScale && Math.abs(state.scale - targetScale) > 0.02)))
      || (src.kind === 'video' && targetTime != null)
      || (src.kind === 'website' && (d.targetType === 'text' || d.targetType === 'section') && state.richWebTab !== 'reader');

    if (needsReload) {
      await openSourceById(src.id, {
        page: targetPage,
        scale: targetScale,
        timeSec: targetTime,
        view: 'read',
        webTab: (src.kind === 'website' && (d.targetType === 'text' || d.targetType === 'section')) ? 'reader' : undefined,
        preserveFilter: true,
        preserveSavedView: true,
      });
    } else {
      setSidebarView('read');
      syncViewBanner();
    }

    // Apply Saved View magnification & exact scroll position
    if (pres.mode === 'saved-view') {
      if (src.kind === 'image' && imgRootEl && Number.isFinite(Number(pres.zoom))) {
        state.imgZoom = Math.max(0.4, Math.min(3.5, Number(pres.zoom)));
        const surf = imgRootEl.querySelector('.sr-img-surface');
        if (surf && state.imgMeta?.naturalWidth) {
          surf.style.width = `${Math.round(state.imgMeta.naturalWidth * state.imgZoom)}px`;
        }
        syncDocBarUI();
      }
      if (isPdf && pdfRootEl) {
        await ensurePdfPageRendered(targetPage);
        state.currentPage = targetPage;
        syncDocBarUI();
        requestAnimationFrame(() => {
          const slot = pdfRootEl.querySelector(`.p13-slot[data-page="${targetPage}"]`);
          const surf = slot?.querySelector('.pdf-surface');
          if (surf && docViewportEl) {
            const sb = surf.getBoundingClientRect();
            const vb = docViewportEl.getBoundingClientRect();
            const top = Math.max(0, docViewportEl.scrollTop + (sb.top - vb.top) + (pres.scrollYRatio || 0) * sb.height);
            const left = Math.max(0, docViewportEl.scrollLeft + (sb.left - vb.left) + (pres.scrollXRatio || 0) * sb.width);
            docViewportEl.scrollTo({ top, left, behavior: 'smooth' });
          }
        });
      } else if (docViewportEl) {
        requestAnimationFrame(() => {
          const maxX = Math.max(0, docViewportEl.scrollWidth - docViewportEl.clientWidth);
          const maxY = Math.max(0, docViewportEl.scrollHeight - docViewportEl.clientHeight);
          docViewportEl.scrollTo({
            left: Math.round((pres.scrollXRatio || 0) * maxX),
            top: Math.round((pres.scrollYRatio || 0) * maxY),
            behavior: 'smooth',
          });
        });
      }
      return true;
    }

    // Normal or Selected-Page Navigation to specific destination type
    if (isPdf && pdfRootEl) {
      let resolvedPage = targetPage;
      if (d.targetType === 'section' && d.section && !d.page) {
        const secs = await getSourceSections(src.id);
        const match = secs.find(s => s.title.toLowerCase().includes(d.section.toLowerCase()));
        if (match?.page) resolvedPage = match.page;
      }
      await ensurePdfPageRendered(resolvedPage);
      state.currentPage = resolvedPage;
      syncDocBarUI();

      const slot = pdfRootEl.querySelector(`.p13-slot[data-page="${resolvedPage}"]`)
        || pdfRootEl.querySelector(`.sr-page-shell[data-page-shell="${resolvedPage}"]`);
      const surf = slot?.querySelector('.pdf-surface');
      if (surf && docViewportEl) {
        let offsetY = 0;
        if (d.targetType === 'position' && Number.isFinite(Number(d.posY))) {
          offsetY = Number(d.posY) * surf.getBoundingClientRect().height;
          flashPositionArrivalLine(surf, Number(d.posY));
        } else if (d.targetType === 'text' && d.lines18?.[resolvedPage]?.rows?.[0]) {
          const row0 = d.lines18[resolvedPage].rows[0];
          offsetY = row0.y * surf.getBoundingClientRect().height;
          flashPositionArrivalLine(surf, row0.y);
        }
        const sb = surf.getBoundingClientRect();
        const vb = docViewportEl.getBoundingClientRect();
        docViewportEl.scrollTo({
          top: Math.max(0, docViewportEl.scrollTop + (sb.top - vb.top) + offsetY - docViewportEl.clientHeight * 0.25),
          behavior: 'smooth',
        });
        if (d.targetType === 'text' && d.quote && !d.lines18) {
          setTimeout(() => scrollToTextQuoteInContainer(surf, d.quote), 120);
        } else if (d.targetType === 'section' && d.section) {
          setTimeout(() => scrollToTextQuoteInContainer(surf, d.section), 120);
        }
      }
      return true;
    }

    if (src.kind === 'image' && imgRootEl && d.targetType === 'position') {
      const surf = imgRootEl.querySelector('.sr-img-surface');
      if (surf && docViewportEl) {
        const y = Number(d.posY) || 0.35;
        flashPositionArrivalLine(surf, y);
        const sb = surf.getBoundingClientRect();
        const vb = docViewportEl.getBoundingClientRect();
        docViewportEl.scrollTo({
          top: Math.max(0, docViewportEl.scrollTop + (sb.top - vb.top) + y * sb.height - docViewportEl.clientHeight * 0.3),
          behavior: 'smooth',
        });
      }
      return true;
    }

    if (src.kind === 'video' && targetTime != null) {
      const videoEl = richRootEl?.querySelector('#sr-video-player');
      if (videoEl) {
        try {
          videoEl.currentTime = targetTime;
          videoEl.play?.().catch(() => {});
        } catch (_) {}
      }
      return true;
    }

    if (richRootEl) {
      if (d.targetType === 'text' && d.quote) {
        scrollToTextQuoteInContainer(richRootEl, d.quote);
      } else if (d.targetType === 'section' && d.section) {
        scrollToTextQuoteInContainer(richRootEl, d.section);
      } else if (d.targetType === 'position' && docViewportEl) {
        const y = Number(d.posY) || 0.35;
        const maxY = Math.max(0, docViewportEl.scrollHeight - docViewportEl.clientHeight);
        docViewportEl.scrollTo({ top: Math.round(y * maxY), behavior: 'smooth' });
      }
    }
    return true;
  }

  async function startHyperlinkPickFromSource(originSpec, opts = {}) {
    state.hyperlinkPickOrigin = originSpec;
    state.hyperlinkPickMode = opts.pickMode || 'auto';
    state.open = true;
    syncBodyLayoutMetrics();
    const sources = window.getSources();
    if (opts.sourceId) {
      if (state.activeSourceId !== opts.sourceId) {
        await openSourceById(opts.sourceId, { view: 'read' });
      } else {
        setSidebarView('read');
      }
    } else if (!state.activeSourceId && sources.length) {
      await openSourceById(sources[0].id, { view: 'read' });
    } else {
      setSidebarView('read');
    }
    syncLinkBanner();
    if (opts.pickMode === 'position') {
      startPositionPickMode(({ page, posX, posY }) => {
        const orig = state.hyperlinkPickOrigin;
        state.hyperlinkPickOrigin = null;
        state.hyperlinkPickMode = '';
        syncLinkBanner();
        if (orig && typeof window.completeSourcePickForOrigin === 'function') {
          window.completeSourcePickForOrigin(orig, {
            kind: 'source',
            sourceId: state.activeSourceId,
            targetType: 'position',
            page,
            posX,
            posY
          }, { mode: 'normal' });
        }
      });
    }
  }

  // Quick "Link from source" popover (#sr-link-popover)
  function closeSrLinkPopover() {
    if (srLinkPopoverEl) {
      srLinkPopoverEl.hidden = true;
      srLinkPopoverEl.innerHTML = '';
    }
  }

  function renderSrLinkPopover() {
    if (!srLinkPopoverEl || !state.activeSourceId) return;
    const src = window.getSourceById(state.activeSourceId);
    if (!src) return;
    const isPdf = isPdfLikeSource(src);
    const isVid = src.kind === 'video';
    const pct = Math.round((src.kind === 'image' ? state.imgZoom : state.scale) * 100);

    srLinkPopoverEl.innerHTML = `
      <div class="sr-lp-head">
        <span>Create hyperlink from source</span>
        <button type="button" class="sr-lp-close" data-sr-lp="close" aria-label="Close">×</button>
      </div>
      <div class="sr-lp-list">
        <button type="button" class="sr-lp-item" data-sr-lp="whole">
          <span class="sr-lp-title">Entire source</span>
          <span class="sr-lp-sub">${esc(src.title.slice(0, 38))}</span>
        </button>
        ${isPdf ? `
          <button type="button" class="sr-lp-item" data-sr-lp="page">
            <span class="sr-lp-title">Current page (p. ${state.currentPage})</span>
            <span class="sr-lp-sub">Opens full PDF at p. ${state.currentPage}</span>
          </button>
          <button type="button" class="sr-lp-item" data-sr-lp="focus-popup">
            <span class="sr-lp-title">Clean popup (p. ${state.currentPage})</span>
            <span class="sr-lp-sub">Frameless, resizable floating PDF window</span>
          </button>
          <button type="button" class="sr-lp-item" data-sr-lp="focus-peek">
            <span class="sr-lp-title">Pop-up beside button (p. ${state.currentPage})</span>
            <span class="sr-lp-sub">Sleek reading block right next to the button</span>
          </button>
          <button type="button" class="sr-lp-item" data-sr-lp="focus-dropdown">
            <span class="sr-lp-title">Reading dropdown (p. ${state.currentPage})</span>
            <span class="sr-lp-sub">Unfolds scrollable PDF right below the button</span>
          </button>
          <button type="button" class="sr-lp-item" data-sr-lp="focus-sidebar">
            <span class="sr-lp-title">Clean sidebar (p. ${state.currentPage})</span>
            <span class="sr-lp-sub">Minimalistic right-edge scrollable PDF sheet</span>
          </button>
          <div class="sr-lp-inline-box">
            <div class="sr-lp-inline-title">Selected-pages view (PDF)</div>
            <div class="sr-lp-inline-row">
              <input type="text" class="sr-lp-input" id="sr-lp-pages-input" placeholder="e.g. ${state.currentPage}, ${Math.min(state.totalPages, state.currentPage + 2)}-${Math.min(state.totalPages, state.currentPage + 4)}" value="${state.currentPage}">
              <button type="button" class="sr-lp-go" data-sr-lp="selected-pages">Link</button>
            </div>
          </div>
        ` : ''}
        ${!isVid ? `
          <button type="button" class="sr-lp-item" data-sr-lp="saved-view">
            <span class="sr-lp-title">Saved view (${isPdf ? `p. ${state.currentPage} · ` : ''}${pct}%)</span>
            <span class="sr-lp-sub">Restores exact zoom &amp; scroll position</span>
          </button>
          <button type="button" class="sr-lp-item" data-sr-lp="position">
            <span class="sr-lp-title">Exact position on page</span>
            <span class="sr-lp-sub">Click anywhere to place a horizontal guide</span>
          </button>
        ` : `
          <button type="button" class="sr-lp-item" data-sr-lp="timestamp">
            <span class="sr-lp-title">Current video timestamp</span>
            <span class="sr-lp-sub">Jumps video directly to this moment</span>
          </button>
        `}
        <div class="sr-lp-sep"></div>
        <button type="button" class="sr-lp-item" data-sr-lp="source-to-source">
          <span class="sr-lp-title">Link this source to another source →</span>
          <span class="sr-lp-sub">Create cross-document hyperlink</span>
        </button>
      </div>
    `;
    srLinkPopoverEl.hidden = false;
    if (createLinkBtn) {
      positionFloatingPopover(srLinkPopoverEl, createLinkBtn.getBoundingClientRect(), { fallbackWidth: 280, fallbackHeight: 280, gap: 6 });
    }
  }

  // --------------------------------------------------------------------------
  // EVENT WIRING
  // --------------------------------------------------------------------------
  toggleBtn?.addEventListener('click', async e => {
    e.stopPropagation();
    state.open = !state.open;
    syncBodyLayoutMetrics();
    if (state.open) {
      const sources = window.getSources();
      if (!state.activeSourceId && sources.length) {
        await openSourceById(sources[0].id);
      } else if (!state.activeSourceId) {
        renderEmptyState();
      }
      syncIndexBadge();
      syncLinkBanner();
    } else {
      closeCaptureBar(false);
      closeMarkInspector(true);
      closeSourceMenu();
    }
  });

  closeBtn?.addEventListener('click', () => {
    state.open = false;
    state.linkingNodeId = null;
    syncLinkBanner();
    closeCaptureBar(false);
    closeMarkInspector(true);
    closeSourceMenu();
    syncBodyLayoutMetrics();
  });

  modeBtns.forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const targetMode = btn.dataset.srDisplayMode || 'sidebar';
      setSourceReaderMode(targetMode);
    });
  });

  // Draggable header in floating window mode
  headEl?.addEventListener('pointerdown', e => {
    if (state.displayMode !== 'window' || e.button !== 0) return;
    if (e.target.closest('button, a, input, select, .sr-source-menu')) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = state.windowRect.x;
    const origY = state.windowRect.y;
    document.body.classList.add('is-sr-resizing');
    const onMove = ev => {
      state.windowRect.x = origX + (ev.clientX - startX);
      state.windowRect.y = origY + (ev.clientY - startY);
      syncBodyLayoutMetrics();
    };
    const onUp = () => {
      document.body.classList.remove('is-sr-resizing');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });

  // Bottom-right corner resize in floating window mode
  windowResizeEl?.addEventListener('pointerdown', e => {
    if (state.displayMode !== 'window' || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = state.windowRect.w;
    const origH = state.windowRect.h;
    document.body.classList.add('is-sr-resizing');
    const onMove = ev => {
      state.windowRect.w = origW + (ev.clientX - startX);
      state.windowRect.h = origH + (ev.clientY - startY);
      syncBodyLayoutMetrics();
    };
    const onUp = () => {
      document.body.classList.remove('is-sr-resizing');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (state.pdfCore) state.pdfCore.resetGeometry();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });

  // Rich Source Reader interactions (Web browser nav, Document edit/save, Video timestamp capture & seek)
  window.addEventListener('message', e => {
    const data = e?.data;
    if (!data || data.__srWeb !== true) return;
    const iframe = richRootEl?.querySelector('#sr-web-iframe');
    if (!iframe || e.source !== iframe.contentWindow) return;
    const src = state.activeSourceId ? window.getSourceById(state.activeSourceId) : null;
    if (!src || src.kind !== 'website') return;
    if (data.type === 'loaded') {
      state.webLoading = false;
      syncWebBrowserChrome();
      return;
    }
    if (data.type === 'nav' && typeof data.url === 'string' && /^https?:\/\//i.test(data.url)) {
      closeCaptureBar(true);
      navigateSidebarBrowser(data.url);
      return;
    }
    if (data.type === 'select-clear') {
      if (captureBarEl && !captureBarEl.hidden && state.draft?.fromWebIframe) {
        closeCaptureBar(true);
      }
      return;
    }
    if (data.type === 'select' && typeof data.text === 'string' && data.text.trim().length >= 3) {
      const fRect = iframe.getBoundingClientRect();
      const lr = data.rect || { left: 24, top: 24, width: 80, height: 20 };
      const anchorRect = {
        left: fRect.left + Math.max(8, lr.left || 0),
        top: fRect.top + Math.max(8, lr.top || 0),
        right: fRect.left + Math.min(fRect.width - 8, lr.right || (lr.left || 0) + 80),
        bottom: fRect.top + Math.min(fRect.height - 8, lr.bottom || (lr.top || 0) + 20),
        width: Math.max(16, lr.width || 80),
        height: Math.max(16, lr.height || 20),
      };
      const domDomain = typeof window.parseSourceDomain === 'function' ? window.parseSourceDomain(state.webCurrentUrl || src.url) : (src.domain || 'Web');
      openCaptureBarForDraft({
        sourceId: src.id,
        type: 'text',
        text: data.text.trim(),
        image: null,
        loc: { page: 1, pageEnd: 1, section: domDomain || 'Web', url: data.url || state.webCurrentUrl || src.url },
        title: src.title,
        anchor: anchorRect,
        isPendingCoreCapture: false,
        fromWebIframe: true,
      });
    }
  });

  richRootEl?.addEventListener('submit', e => {
    const form = e.target.closest('[data-sr-web-url-form]');
    if (!form) return;
    e.preventDefault();
    const inp = form.querySelector('.sr-web-url-input');
    let next = String(inp?.value || '').trim();
    if (!next) return;
    if (!/^https?:\/\//i.test(next)) next = 'https://' + next;
    navigateSidebarBrowser(next);
  });

  richRootEl?.addEventListener('click', async e => {
    const src = state.activeSourceId ? window.getSourceById(state.activeSourceId) : null;
    if (!src) return;
    if (e.target.closest('[data-sr-web-back]')) {
      if (state.webHistoryIdx > 0) {
        state.webHistoryIdx -= 1;
        navigateSidebarBrowser(state.webHistory[state.webHistoryIdx], { historyMode: 'none' });
      }
      return;
    }
    if (e.target.closest('[data-sr-web-fwd]')) {
      if (state.webHistoryIdx < state.webHistory.length - 1) {
        state.webHistoryIdx += 1;
        navigateSidebarBrowser(state.webHistory[state.webHistoryIdx], { historyMode: 'none' });
      }
      return;
    }
    if (e.target.closest('[data-sr-web-reload]')) {
      if (state.webCurrentUrl) navigateSidebarBrowser(state.webCurrentUrl, { historyMode: 'none' });
      return;
    }
    const webTabBtn = e.target.closest('[data-sr-web-tab]');
    if (webTabBtn) {
      state.richWebTab = webTabBtn.dataset.srWebTab === 'reader' ? 'reader' : 'preview';
      await loadWebsiteSource(src);
      return;
    }
    const editDocBtn = e.target.closest('[data-sr-toggle-doc-edit]');
    if (editDocBtn) {
      state.richEditDoc = editDocBtn.dataset.srToggleDocEdit === '1';
      if (src.kind === 'website') await loadWebsiteSource(src);
      else await loadDocumentSource(src);
      return;
    }
    if (e.target.closest('[data-sr-fetch-web-text]')) {
      if (!src.url || typeof window.fetchUrlMetadata !== 'function') return;
      const btn = e.target.closest('[data-sr-fetch-web-text]');
      const prevLbl = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Fetching…';
      const meta = await window.fetchUrlMetadata(src.url, { force: true });
      if (meta && meta.ok && meta.contentText) {
        const patch = { contentText: meta.contentText };
        if (meta.description && !src.description) patch.description = meta.description;
        if (meta.author && !src.author) patch.author = meta.author;
        if (meta.year && !src.year) patch.year = meta.year;
        if (meta.image && !src.coverSrc) patch.coverSrc = meta.image;
        window.updateSourceMeta(src.id, patch);
        state.richEditDoc = false;
        await loadWebsiteSource(window.getSourceById(src.id));
        notifyToast('Reader text loaded');
      } else {
        btn.disabled = false;
        btn.textContent = prevLbl;
        notifyToast('Could not extract article text — you can paste it manually.');
      }
      return;
    }
    if (e.target.closest('[data-sr-save-doc-text]')) {
      const ta = richRootEl.querySelector('#sr-rich-content-input');
      const nextText = ta ? ta.value : '';
      window.updateSourceMeta(src.id, { contentText: nextText });
      state.richEditDoc = false;
      const updated = window.getSourceById(src.id);
      if (src.kind === 'website') await loadWebsiteSource(updated);
      else await loadDocumentSource(updated);
      notifyToast('Reader text saved');
      return;
    }
    const editMetaBtn = e.target.closest('[data-sr-edit-meta]');
    if (editMetaBtn && typeof window.openSourceDetailModal === 'function') {
      window.openSourceDetailModal(editMetaBtn.dataset.srEditMeta);
      return;
    }
    if (e.target.closest('[data-sr-capture-whole]')) {
      const rect = e.target.getBoundingClientRect();
      openCaptureBarForDraft({
        sourceId: src.id,
        type: 'text',
        text: src.description || src.title || src.url,
        image: null,
        loc: { page: 1, pageEnd: 1, section: src.domain || 'Web' },
        title: src.title,
        anchor: rect,
        isPendingCoreCapture: false,
      });
      return;
    }
    if (e.target.closest('[data-sr-video-capture]')) {
      const videoEl = richRootEl.querySelector('#sr-video-player');
      const timeInput = richRootEl.querySelector('#sr-video-time-input');
      const quoteInput = richRootEl.querySelector('#sr-video-quote-input');
      const sec = videoEl && Number.isFinite(videoEl.currentTime) && document.activeElement !== timeInput
        ? Math.floor(videoEl.currentTime)
        : Math.floor(parseTimecodeToSec(timeInput?.value || '0'));
      const fmt = typeof window.formatSourceTimeSec === 'function' ? window.formatSourceTimeSec(sec) : `${sec}s`;
      const txt = (quoteInput?.value || '').trim() || `${src.title} @ ${fmt}`;
      if (quoteInput) quoteInput.value = '';
      openCaptureBarForDraft({
        sourceId: src.id,
        type: 'text',
        text: txt,
        image: null,
        loc: { page: 1, pageEnd: 1, timeSec: sec },
        title: `${src.title} @ ${fmt}`,
        anchor: e.target.getBoundingClientRect(),
        isPendingCoreCapture: false,
      });
      return;
    }
    if (e.target.closest('[data-sr-video-link]')) {
      const videoEl = richRootEl.querySelector('#sr-video-player');
      const timeInput = richRootEl.querySelector('#sr-video-time-input');
      const sec = videoEl && Number.isFinite(videoEl.currentTime) && document.activeElement !== timeInput
        ? Math.floor(videoEl.currentTime)
        : Math.floor(parseTimecodeToSec(timeInput?.value || '0'));
      const dest = { kind: 'source', sourceId: src.id, targetType: 'timestamp', timeSec: sec };
      if (state.hyperlinkPickOrigin) {
        const orig = state.hyperlinkPickOrigin;
        state.hyperlinkPickOrigin = null;
        state.hyperlinkPickMode = '';
        syncLinkBanner();
        window.completeSourcePickForOrigin?.(orig, dest, { mode: 'normal' });
      } else {
        window.startPendingSourceHyperlink?.({ destination: dest, presentation: { mode: 'normal' } });
      }
      return;
    }
    const seekBtn = e.target.closest('[data-sr-seek-sec]');
    if (seekBtn) {
      const sec = Number(seekBtn.dataset.srSeekSec) || 0;
      const videoEl = richRootEl.querySelector('#sr-video-player');
      if (videoEl) {
        try { videoEl.currentTime = sec; videoEl.play?.().catch(() => {}); } catch (_) {}
      } else {
        await loadVideoSource(src, { timeSec: sec });
      }
      return;
    }
    const sendMkBtn = e.target.closest('[data-sr-rich-send]');
    if (sendMkBtn) {
      const mk = window.getSourceMarkById(sendMkBtn.dataset.srRichSend);
      if (mk) {
        if (isOutsideProjectContext()) {
          if (mk.inGlobalShelf === false && typeof window.updateSourceMark === 'function') {
            window.updateSourceMark(mk.id, { inGlobalShelf: true });
          }
          notifyToast('Saved to Global Shelf → Excerpts');
        } else if (typeof window.createWorkspaceNodeFromSourceCapture === 'function') {
          window.createWorkspaceNodeFromSourceCapture(mk, { mode: 'excerpt' });
          notifyToast('Excerpt added to workspace');
        }
      }
      return;
    }
    const inspBtn = e.target.closest('[data-sr-inspect-mark]');
    if (inspBtn) {
      openMarkInspector(inspBtn.dataset.srInspectMark, inspBtn.getBoundingClientRect());
    }
  });

  indexToggleBtn?.addEventListener('click', () => {
    setSidebarView(state.activeView === 'index' ? 'read' : 'index');
  });

  sourceTriggerBtn?.addEventListener('click', e => {
    e.stopPropagation();
    const isHidden = sourceMenuEl.hidden;
    if (isHidden) {
      renderSourceMenu();
      sourceMenuEl.hidden = false;
      sourceTriggerBtn.setAttribute('aria-expanded', 'true');
    } else {
      closeSourceMenu();
    }
  });

  fileInputEl?.addEventListener('cancel', () => {
    state.relinkSourceId = null;
    _stageRelinkCtx = null;
  });

  fileInputEl?.addEventListener('change', async () => {
    const file = fileInputEl.files?.[0];
    fileInputEl.value = '';
    if (file) {
      await importFileAsSource(file);
    } else {
      state.relinkSourceId = null;
      _stageRelinkCtx = null;
    }
  });

  pdfRootEl?.addEventListener('click', e => {
    const relinkBtn = e.target.closest('[data-sr-relink-source]');
    if (relinkBtn) {
      e.stopPropagation();
      _stageRelinkCtx = null;
      state.relinkSourceId = relinkBtn.dataset.srRelinkSource || null;
      if (fileInputEl) {
        fileInputEl.accept = 'application/pdf,.pdf';
        fileInputEl.value = '';
        fileInputEl.click();
      }
    }
  });

  // Shared click handler for empty state & source switcher menu
  const handleSourceActionClick = async (e, container) => {
    const delBtn = e.target.closest('[data-sr-del-source]');
    if (delBtn) {
      e.stopPropagation();
      const sid = delBtn.dataset.srDelSource;
      window.deleteSourceRecord(sid);
      if (state.activeSourceId === sid) {
        destroyPdfCore();
        state.activeSourceId = null;
        if (sourceTitleEl) sourceTitleEl.textContent = 'Sources';
        if (docViewportEl) docViewportEl.hidden = true;
        if (emptyStateEl) emptyStateEl.hidden = false;
        if (docBarEl) docBarEl.hidden = true;
        renderEmptyState();
      }
      renderSourceMenu();
      syncIndexBadge();
      return;
    }
    const act = e.target.closest('[data-sr-action]')?.dataset.srAction;
    if (act === 'upload') {
      closeSourceMenu();
      state.relinkSourceId = null;
      _stageRelinkCtx = null;
      if (fileInputEl) {
        fileInputEl.accept = 'application/pdf,.pdf,image/*,video/*,.txt,.md,.markdown,.csv,.json';
        fileInputEl.value = '';
        fileInputEl.click();
      }
      return;
    }
    if (act === 'add-url') {
      closeSourceMenu();
      if (typeof window.openAddSourceUrlModal === 'function') window.openAddSourceUrlModal();
      return;
    }
    if (act === 'open-lib') {
      closeSourceMenu();
      if (typeof window.openStudioHome === 'function') window.openStudioHome('sources');
      return;
    }
    if (act === 'sample') {
      closeSourceMenu();
      await openSampleSource();
      return;
    }
    const openId = e.target.closest('[data-sr-open-id]')?.dataset.srOpenId;
    if (openId) {
      await openSourceById(openId);
      return;
    }
    const openLibIdx = e.target.closest('[data-sr-open-lib]')?.dataset.srOpenLib;
    if (openLibIdx !== undefined) {
      const candidate = container?._libCandidates?.[Number(openLibIdx)];
      if (candidate) {
        const ensured = window.ensureSourceForMedia(candidate);
        if (ensured) await openSourceById(ensured.id);
      }
    }
  };
  emptyStateEl?.addEventListener('click', e => handleSourceActionClick(e, emptyStateEl));
  sourceMenuEl?.addEventListener('click', e => handleSourceActionClick(e, sourceMenuEl));

  // Drag & drop PDF/Image file onto sidebar
  sidebarEl.addEventListener('dragover', e => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      sidebarEl.classList.add('is-file-dragover');
    }
  });
  sidebarEl.addEventListener('dragleave', e => {
    if (!sidebarEl.contains(e.relatedTarget)) sidebarEl.classList.remove('is-file-dragover');
  });
  sidebarEl.addEventListener('drop', async e => {
    sidebarEl.classList.remove('is-file-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      e.preventDefault();
      await importFileAsSource(file);
    }
  });

  // Page & Zoom navigation
  const jumpToPage = async num => {
    if (!state.pdfDoc) return;
    const p = Math.max(1, Math.min(state.totalPages, Math.floor(Number(num) || 1)));
    state.currentPage = p;
    await ensurePdfPageRendered(p);
    const shell = pdfRootEl.querySelector(`.sr-page-shell[data-page-shell="${p}"]`);
    if (shell && docViewportEl) {
      const sb = shell.getBoundingClientRect();
      const vb = docViewportEl.getBoundingClientRect();
      docViewportEl.scrollTo({ top: Math.max(0, docViewportEl.scrollTop + (sb.top - vb.top) - 12), behavior: 'smooth' });
    }
    if (state.activeSourceId) window.updateSourceMeta(state.activeSourceId, { lastPage: p });
    syncDocBarUI();
  };

  prevPageBtn?.addEventListener('click', () => jumpToPage(state.currentPage - 1));
  nextPageBtn?.addEventListener('click', () => jumpToPage(state.currentPage + 1));
  pageInputEl?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      jumpToPage(pageInputEl.value);
      pageInputEl.blur();
    }
  });

  const applyZoom = async nextScale => {
    const src = state.activeSourceId ? window.getSourceById(state.activeSourceId) : null;
    if (!src) return;
    if (src.kind === 'image') {
      state.imgZoom = Math.max(0.5, Math.min(2.6, Math.round(nextScale * 20) / 20));
      const surf = imgRootEl?.querySelector('.sr-img-surface');
      if (surf) surf.style.width = `${Math.round(state.imgZoom * 100)}%`;
      syncDocBarUI();
      return;
    }
    if (!state.pdfDoc) return;
    state.scale = Math.max(0.6, Math.min(2.4, Math.round(nextScale * 20) / 20));
    window.updateSourceMeta(src.id, { lastScale: state.scale });
    closeCaptureBar(true);
    await renderPdfPageShellsAndInitialPages(state.currentPage);
    syncDocBarUI();
  };

  zoomOutBtn?.addEventListener('click', () => applyZoom((window.getSourceById(state.activeSourceId)?.kind === 'image' ? state.imgZoom : state.scale) - 0.15));
  zoomInBtn?.addEventListener('click', () => applyZoom((window.getSourceById(state.activeSourceId)?.kind === 'image' ? state.imgZoom : state.scale) + 0.15));
  zoomFitBtn?.addEventListener('click', async () => {
    const src = state.activeSourceId ? window.getSourceById(state.activeSourceId) : null;
    if (!src) return;
    if (src.kind === 'image') {
      await applyZoom(1);
    } else if (state.pdfDoc) {
      const p1 = await state.pdfDoc.getPage(1);
      const vp = p1.getViewport({ scale: 1 });
      await applyZoom(computeFitWidthScale(vp.width));
    }
  });

  toolSelectBtn?.addEventListener('click', () => setRegionMode(false));
  toolRegionBtn?.addEventListener('click', () => setRegionMode(true));

  // Direct drag-and-drop from highlighted PDF text selections, region boxes, and saved marks.
  // Registered on docViewportEl in capture phase so it runs ahead of pdf-interaction-core's
  // root capture handler and .crop-layer's bubble handler.
  let hoveredGrabSurface = null;
  const clearGrabHover = () => {
    if (hoveredGrabSurface) {
      hoveredGrabSurface.classList.remove('is-sr-grab-hover');
      hoveredGrabSurface = null;
    }
  };

  docViewportEl?.addEventListener('pointermove', e => {
    if (e.buttons || document.body.classList.contains('is-sr-dragging-source')) {
      clearGrabHover();
      return;
    }
    if (e.altKey || e.shiftKey || e.target.closest('.v18-handle, .sr-capture-bar, .sr-mark-inspector')) {
      clearGrabHover();
      return;
    }
    if (!e.target.closest('.pdf-surface')) {
      clearGrabHover();
      return;
    }
    const hit = hitTestPdfDragTarget(e.clientX, e.clientY);
    const nextSurf = hit?.surf || null;
    if (hoveredGrabSurface && hoveredGrabSurface !== nextSurf) {
      hoveredGrabSurface.classList.remove('is-sr-grab-hover');
    }
    hoveredGrabSurface = nextSurf;
    if (hoveredGrabSurface) hoveredGrabSurface.classList.add('is-sr-grab-hover');
  });

  docViewportEl?.addEventListener('pointerleave', clearGrabHover);

  docViewportEl?.addEventListener('click', e => {
    if (performance.now() - state.lastDirectDragEndTs < 180) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, { capture: true });

  docViewportEl?.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.altKey || e.shiftKey) return;
    if (e.target.closest('.v18-handle, .sr-capture-bar, .sr-mark-inspector')) return;
    if (!e.target.closest('.pdf-surface')) return;
    const hit = hitTestPdfDragTarget(e.clientX, e.clientY);
    if (!hit) {
      // Pressing outside an active selection or saved mark clears any open draft/inspector
      // immediately so pdf-interaction-core's v24Clear() never leaves a stale draft behind.
      if (state.draft) closeCaptureBar(false);
      if (state.inspectingMarkId) closeMarkInspector(true);
      clearGrabHover();
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    clearGrabHover();
    armDirectSourceDrag(e, {
      fromDraft: hit.fromDraft,
      markId: hit.markId,
      onClick() {
        if (hit.fromDraft) {
          closeCaptureBar(true);
          clearGrabHover();
        } else if (hit.markId) {
          closeCaptureBar(false);
          openMarkInspector(hit.markId, hit.anchorRect);
        }
      },
    });
  }, { capture: true });

  // Alt-drag shortcut for instant region capture without switching tools,
  // and clean dismissal of any previous capture pill when drawing a new region
  pdfRootEl?.addEventListener('pointerdown', e => {
    if (e.altKey && !state.regionMode && state.pdfCore) {
      state.tempAltRegion = true;
      setRegionMode(true);
    } else if (state.regionMode && state.draft && e.target.closest('.crop-layer')) {
      closeCaptureBar(false);
    }
  }, { capture: true });

  // Lazy-render visible pages & track active page on scroll
  let scrollRaf = 0;
  docViewportEl?.addEventListener('scroll', () => {
    if (scrollRaf || !state.pdfDoc) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      const vb = docViewportEl.getBoundingClientRect();
      const midY = vb.top + vb.height * 0.35;
      let bestPage = state.currentPage;
      let bestDist = Infinity;
      const shells = pdfRootEl.querySelectorAll('.sr-page-shell[data-page-shell]');
      shells.forEach(sh => {
        const b = sh.getBoundingClientRect();
        const p = Number(sh.dataset.pageShell);
        if (b.bottom >= vb.top - 400 && b.top <= vb.bottom + 400 && !state.renderedPages.has(p)) {
          ensurePdfPageRendered(p);
        }
        const dist = Math.abs((b.top + b.bottom) / 2 - midY);
        if (dist < bestDist) { bestDist = dist; bestPage = p; }
      });
      if (bestPage !== state.currentPage) {
        state.currentPage = bestPage;
        if (pageInputEl && document.activeElement !== pageInputEl) pageInputEl.value = String(bestPage);
      }
    });
  }, { passive: true });

  linkBannerCancelBtn?.addEventListener('click', () => {
    state.linkingNodeId = null;
    state.hyperlinkPickOrigin = null;
    state.hyperlinkPickMode = '';
    clearPositionPickMode();
    syncLinkBanner();
    if (state.draft) renderCaptureBar();
  });

  // Quick actions inside #sr-link-banner when in Hyperlink Pick Mode
  linkBannerEl?.addEventListener('click', e => {
    const pickBtn = e.target.closest('[data-sr-hpick]');
    if (!pickBtn || !state.hyperlinkPickOrigin || !state.activeSourceId) return;
    const mode = pickBtn.dataset.srHpick;
    const orig = state.hyperlinkPickOrigin;
    if (mode === 'page') {
      state.hyperlinkPickOrigin = null;
      state.hyperlinkPickMode = '';
      syncLinkBanner();
      window.completeSourcePickForOrigin?.(orig, {
        kind: 'source',
        sourceId: state.activeSourceId,
        targetType: 'page',
        page: state.currentPage || 1
      }, { mode: 'normal' });
    } else if (mode === 'saved-view') {
      const sv = captureCurrentSourceView();
      state.hyperlinkPickOrigin = null;
      state.hyperlinkPickMode = '';
      syncLinkBanner();
      if (sv) {
        window.completeSourcePickForOrigin?.(orig, {
          kind: 'source',
          sourceId: state.activeSourceId,
          targetType: 'page',
          page: sv.page || 1
        }, {
          mode: 'saved-view',
          page: sv.page || 1,
          zoom: sv.zoom || 1,
          scrollXRatio: sv.scrollXRatio || 0,
          scrollYRatio: sv.scrollYRatio || 0
        });
      }
    } else if (mode === 'position') {
      startPositionPickMode(({ page, posX, posY }) => {
        state.hyperlinkPickOrigin = null;
        state.hyperlinkPickMode = '';
        syncLinkBanner();
        window.completeSourcePickForOrigin?.(orig, {
          kind: 'source',
          sourceId: state.activeSourceId,
          targetType: 'position',
          page,
          posX,
          posY
        }, { mode: 'normal' });
      });
    } else if (mode === 'timestamp') {
      const videoEl = richRootEl?.querySelector('#sr-video-player');
      const timeInput = richRootEl?.querySelector('#sr-video-time-input');
      const sec = videoEl && Number.isFinite(videoEl.currentTime)
        ? Math.floor(videoEl.currentTime)
        : Math.floor(parseTimecodeToSec(timeInput?.value || '0'));
      state.hyperlinkPickOrigin = null;
      state.hyperlinkPickMode = '';
      syncLinkBanner();
      window.completeSourcePickForOrigin?.(orig, {
        kind: 'source',
        sourceId: state.activeSourceId,
        targetType: 'timestamp',
        timeSec: sec
      }, { mode: 'normal' });
    }
  });

  // View Banner actions (Open full document / Reset saved view zoom)
  viewBannerEl?.addEventListener('click', async e => {
    const btn = e.target.closest('[data-sr-view-action]');
    if (!btn) return;
    const act = btn.dataset.srViewAction;
    if (act === 'open-full-doc') {
      const curPg = state.currentPage || 1;
      state.selectedPagesFilter = null;
      syncViewBanner();
      if (state.pdfDoc) {
        await renderPdfPageShellsAndInitialPages(curPg);
        await ensurePdfPageRendered(curPg);
        const slot = pdfRootEl?.querySelector(`.p13-slot[data-page="${curPg}"]`);
        if (slot) slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      notifyToast('Showing full document');
    } else if (act === 'reset-saved-view') {
      state.savedViewNotice = '';
      syncViewBanner();
      zoomFitBtn?.click();
    }
  });

  // Header "Create hyperlink" button & #sr-link-popover actions
  createLinkBtn?.addEventListener('click', e => {
    e.stopPropagation();
    if (!state.activeSourceId) {
      notifyToast('Open a source first to create a hyperlink');
      return;
    }
    if (srLinkPopoverEl && !srLinkPopoverEl.hidden) {
      closeSrLinkPopover();
    } else {
      renderSrLinkPopover();
    }
  });

  srLinkPopoverEl?.addEventListener('click', e => {
    e.stopPropagation();
    const actEl = e.target.closest('[data-sr-lp]');
    if (!actEl || !state.activeSourceId) return;
    const act = actEl.dataset.srLp;
    const srcId = state.activeSourceId;
    if (act === 'close') {
      closeSrLinkPopover();
      return;
    }
    if (act === 'whole') {
      closeSrLinkPopover();
      window.startPendingSourceHyperlink?.({
        destination: { kind: 'source', sourceId: srcId, targetType: 'whole' },
        presentation: { mode: 'normal' }
      });
    } else if (act === 'page') {
      closeSrLinkPopover();
      window.startPendingSourceHyperlink?.({
        destination: { kind: 'source', sourceId: srcId, targetType: 'page', page: state.currentPage || 1 },
        presentation: { mode: 'normal' }
      });
    } else if (act === 'focus-popup' || act === 'focus-peek' || act === 'focus-dropdown' || act === 'focus-sidebar') {
      closeSrLinkPopover();
      window.startPendingSourceHyperlink?.({
        destination: { kind: 'source', sourceId: srcId, targetType: 'page', page: state.currentPage || 1 },
        presentation: { mode: act }
      });
    } else if (act === 'selected-pages') {
      const inp = srLinkPopoverEl.querySelector('#sr-lp-pages-input');
      const pages = typeof window.parsePageSelectionSpec === 'function'
        ? window.parsePageSelectionSpec(inp?.value || String(state.currentPage || 1), state.totalPages || 9999)
        : [state.currentPage || 1];
      if (!pages.length) {
        notifyToast('Enter one or more page numbers (e.g. 2, 5-7)');
        return;
      }
      closeSrLinkPopover();
      window.startPendingSourceHyperlink?.({
        destination: { kind: 'source', sourceId: srcId, targetType: 'page', page: pages[0] },
        presentation: { mode: 'selected-pages', selectedPages: pages }
      });
    } else if (act === 'saved-view') {
      const sv = captureCurrentSourceView();
      closeSrLinkPopover();
      if (sv) {
        window.startPendingSourceHyperlink?.({
          destination: { kind: 'source', sourceId: srcId, targetType: 'page', page: sv.page || 1 },
          presentation: {
            mode: 'saved-view',
            page: sv.page || 1,
            zoom: sv.zoom || 1,
            scrollXRatio: sv.scrollXRatio || 0,
            scrollYRatio: sv.scrollYRatio || 0
          }
        });
      }
    } else if (act === 'position') {
      closeSrLinkPopover();
      startPositionPickMode(({ page, posX, posY }) => {
        window.startPendingSourceHyperlink?.({
          destination: { kind: 'source', sourceId: srcId, targetType: 'position', page, posX, posY },
          presentation: { mode: 'normal' }
        });
      });
    } else if (act === 'timestamp') {
      const videoEl = richRootEl?.querySelector('#sr-video-player');
      const timeInput = richRootEl?.querySelector('#sr-video-time-input');
      const sec = videoEl && Number.isFinite(videoEl.currentTime)
        ? Math.floor(videoEl.currentTime)
        : Math.floor(parseTimecodeToSec(timeInput?.value || '0'));
      closeSrLinkPopover();
      window.startPendingSourceHyperlink?.({
        destination: { kind: 'source', sourceId: srcId, targetType: 'timestamp', timeSec: sec },
        presentation: { mode: 'normal' }
      });
    } else if (act === 'source-to-source') {
      closeSrLinkPopover();
      window.openHyperlinkPopover?.({
        type: 'source',
        sourceId: srcId,
        sourceLoc: { page: state.currentPage || 1 }
      }, createLinkBtn);
    }
  });

  // Interactive horizontal guide line for Exact Position Pick Mode
  docViewportEl?.addEventListener('pointermove', e => {
    if (!state.positionPickMode) return;
    const hit = findPdfSurfaceAt(e.clientX, e.clientY);
    const surf = hit?.surf || imgRootEl?.querySelector('.sr-img-surface') || richRootEl;
    if (!surf) return;
    const rect = surf.getBoundingClientRect();
    if (e.clientY < rect.top || e.clientY > rect.bottom) return;
    const yRatio = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    if (!posPickGuideEl || posPickGuideEl.parentElement !== surf) {
      if (posPickGuideEl) posPickGuideEl.remove();
      posPickGuideEl = document.createElement('div');
      posPickGuideEl.className = 'sr-pos-pick-line';
      surf.appendChild(posPickGuideEl);
    }
    posPickGuideEl.style.top = `${yRatio * 100}%`;
  });

  docViewportEl?.addEventListener('click', e => {
    if (!state.positionPickMode) return;
    e.preventDefault();
    e.stopPropagation();
    const hit = findPdfSurfaceAt(e.clientX, e.clientY);
    const surf = hit?.surf || imgRootEl?.querySelector('.sr-img-surface') || richRootEl;
    if (!surf) return;
    const rect = surf.getBoundingClientRect();
    const posX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const posY = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const page = hit?.page || state.currentPage || 1;
    const cb = state.positionPickCallback;
    flashPositionArrivalLine(surf, posY);
    clearPositionPickMode();
    if (typeof cb === 'function') cb({ page, posX: Math.round(posX * 1000) / 1000, posY: Math.round(posY * 1000) / 1000 });
  }, true);

  // Resizable left sidebar handle
  resizeHandleEl?.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    state.expanded = false;
    const startX = e.clientX;
    const startW = sidebarEl.getBoundingClientRect().width || state.width;
    document.body.classList.add('is-sr-resizing');
    const onMove = ev => {
      state.width = Math.max(360, Math.min(Math.round((window.innerWidth || 1280) * 0.72), Math.round(startW + (ev.clientX - startX))));
      syncBodyLayoutMetrics();
    };
    const onUp = () => {
      document.body.classList.remove('is-sr-resizing');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (state.pdfCore) state.pdfCore.resetGeometry();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });

  // Capture Bar interactions
  captureBarEl?.addEventListener('click', async e => {
    e.stopPropagation();
    const paneBtn = e.target.closest('[data-sr-pane]');
    if (paneBtn) {
      const next = paneBtn.dataset.srPane;
      state.draftPane = state.draftPane === next ? null : next;
      renderCaptureBar();
      if (state.draftPane === 'note') captureBarEl.querySelector('[data-sr-draft-comment]')?.focus();
      if (state.draftPane === 'tags') captureBarEl.querySelector('[data-sr-draft-tag-input]')?.focus();
      return;
    }
    const pickSw = e.target.closest('[data-sr-pick-sw]');
    if (pickSw) {
      const color = pickSw.dataset.srPickSw;
      const style = pickSw.dataset.srPickSwStyle || state.draftAppearance.style || 'highlight';
      state.draftAppearance = { ...state.draftAppearance, color, style };
      renderCaptureBar();
      return;
    }
    const styleBtn = e.target.closest('[data-sr-draft-style]');
    if (styleBtn) {
      state.draftAppearance = { ...state.draftAppearance, style: styleBtn.dataset.srDraftStyle };
      renderCaptureBar();
      return;
    }
    const pickDb = e.target.closest('[data-sr-pick-db]');
    if (pickDb) {
      const dbId = pickDb.dataset.srPickDb;
      state.draftDbId = dbId;
      await commitDraftCapture({ outcome: state.draftComment.trim() ? 'both' : 'excerpt', databaseId: dbId });
      return;
    }
    const commitBtn = e.target.closest('[data-sr-commit]');
    if (commitBtn) {
      const act = commitBtn.dataset.srCommit;
      if (act === 'hyperlink' && state.draft) {
        const draft = state.draft;
        const dest = {
          kind: 'source',
          sourceId: draft.sourceId || state.activeSourceId,
          targetType: 'text',
          page: draft.loc?.page || state.currentPage || 1,
          quote: String(draft.text || '').replace(/\s+/g, ' ').trim().slice(0, 480),
          lines18: draft.loc?.lines18 || undefined
        };
        closeCaptureBar(true);
        if (state.hyperlinkPickOrigin) {
          const orig = state.hyperlinkPickOrigin;
          state.hyperlinkPickOrigin = null;
          state.hyperlinkPickMode = '';
          syncLinkBanner();
          window.completeSourcePickForOrigin?.(orig, dest, { mode: 'normal' });
        } else {
          window.startPendingSourceHyperlink?.({ destination: dest, presentation: { mode: 'normal' } });
        }
        return;
      }
      if (act === 'reference-note') {
        await commitDraftCapture({ outcome: 'reference', databaseId: state.draftDbId });
        return;
      }
      await commitDraftCapture({
        outcome: act,
        targetNodeId: commitBtn.dataset.srTarget || null,
        databaseId: state.draftDbId,
      });
      return;
    }
    const rmTag = e.target.closest('[data-sr-draft-rm-tag]');
    if (rmTag) {
      const t = rmTag.dataset.srDraftRmTag;
      state.draftTags = state.draftTags.filter(x => x !== t);
      renderCaptureBar();
      return;
    }
    const pickTag = e.target.closest('[data-sr-pick-tag]');
    if (pickTag) {
      const t = window.normalizeHierarchicalTag(pickTag.dataset.srPickTag);
      if (t && !state.draftTags.some(x => x.toLowerCase() === t.toLowerCase())) {
        state.draftTags.push(t);
      }
      renderCaptureBar();
      captureBarEl.querySelector('[data-sr-draft-tag-input]')?.focus();
    }
  });

  captureBarEl?.addEventListener('input', e => {
    if (e.target.matches('[data-sr-draft-comment]')) {
      state.draftComment = e.target.value;
    } else if (e.target.matches('[data-sr-draft-tag-input]')) {
      const slot = captureBarEl.querySelector('[data-sr-draft-tag-suggest]');
      if (slot) slot.innerHTML = renderTagAutocompleteItems(e.target.value, state.draftTags);
    }
  });

  captureBarEl?.addEventListener('keydown', e => {
    if (e.target.matches('[data-sr-draft-tag-input]') && (e.key === 'Enter' || e.key === ',')) {
      e.preventDefault();
      const t = window.normalizeHierarchicalTag(e.target.value.replace(/,$/, ''));
      if (t && !state.draftTags.some(x => x.toLowerCase() === t.toLowerCase())) {
        state.draftTags.push(t);
      }
      renderCaptureBar();
      captureBarEl.querySelector('[data-sr-draft-tag-input]')?.focus();
    }
  });

  // Mark Inspector interactions
  inspectorEl?.addEventListener('click', e => {
    e.stopPropagation();
    const mkId = state.inspectingMarkId;
    const mk = mkId ? window.getSourceMarkById(mkId) : null;
    if (!mk) return;

    const paneBtn = e.target.closest('[data-sr-insp-pane]');
    if (paneBtn) {
      const next = paneBtn.dataset.srInspPane;
      state.inspPane = state.inspPane === next ? null : next;
      renderMarkInspector(mk.id);
      if (state.inspPane === 'note') inspectorEl.querySelector('[data-sr-insp-comment]')?.focus();
      if (state.inspPane === 'tags') inspectorEl.querySelector('[data-sr-insp-tag-input]')?.focus();
      return;
    }

    const boundsBtn = e.target.closest('[data-sr-insp-bounds]');
    if (boundsBtn) {
      state.inspPane = null;
      const src = window.getSourceById(mk.sourceId);
      if (src?.kind === 'image') {
        state.imgEditingMarkId = state.imgEditingMarkId === mk.id ? null : mk.id;
        renderImageMarksOverlay();
      } else if (state.pdfCore) {
        if (state.editingBoundsMarkId === mk.id) {
          state.pdfCore.endEdit();
          state.editingBoundsMarkId = null;
        } else {
          state.pdfCore.beginEdit(mk.id);
          state.editingBoundsMarkId = mk.id;
        }
      }
      renderMarkInspector(mk.id);
      return;
    }

    const delBtn = e.target.closest('[data-sr-insp-delete]');
    if (delBtn) {
      if (state.pdfCore) state.pdfCore.removeMark(mk.id);
      window.deleteSourceMark(mk.id);
      closeMarkInspector(true);
      renderImageMarksOverlay();
      syncIndexBadge();
      notifyToast('Annotation deleted');
      return;
    }

    const styleBtn = e.target.closest('[data-sr-insp-style]');
    if (styleBtn) {
      const next = window.updateSourceMark(mk.id, { appearance18: { style: styleBtn.dataset.srInspStyle } });
      if (state.pdfCore && next) state.pdfCore.updateMark(mk.id, { appearance18: next.appearance18 });
      renderImageMarksOverlay();
      renderMarkInspector(mk.id);
      return;
    }

    const colorBtn = e.target.closest('[data-sr-insp-color]');
    if (colorBtn) {
      const next = window.updateSourceMark(mk.id, { appearance18: { color: colorBtn.dataset.srInspColor } });
      if (state.pdfCore && next) state.pdfCore.updateMark(mk.id, { appearance18: next.appearance18 });
      renderImageMarksOverlay();
      renderMarkInspector(mk.id);
      return;
    }

    const gapBtn = e.target.closest('[data-sr-insp-gap]');
    if (gapBtn) {
      const next = window.updateSourceMark(mk.id, { appearance18: { gap: Number(gapBtn.dataset.srInspGap) } });
      if (state.pdfCore && next) state.pdfCore.updateMark(mk.id, { appearance18: next.appearance18 });
      renderMarkInspector(mk.id);
      return;
    }

    const rmTag = e.target.closest('[data-sr-insp-rm-tag]');
    if (rmTag) {
      const nextTags = (mk.tags || []).filter(t => t !== rmTag.dataset.srInspRmTag);
      window.updateSourceMark(mk.id, { tags: nextTags });
      renderMarkInspector(mk.id);
      return;
    }

    const pickTag = e.target.closest('[data-sr-pick-tag]');
    if (pickTag) {
      const t = window.normalizeHierarchicalTag(pickTag.dataset.srPickTag);
      if (t) {
        const nextTags = window.normalizeTagList([...(mk.tags || []), t]);
        window.updateSourceMark(mk.id, { tags: nextTags });
        renderMarkInspector(mk.id);
        inspectorEl.querySelector('[data-sr-insp-tag-input]')?.focus();
      }
      return;
    }

    const sendDbBtn = e.target.closest('[data-sr-insp-send-db]');
    if (sendDbBtn) {
      window.createWorkspaceNodeFromSourceCapture(mk, {
        mode: 'excerpt',
        databaseId: sendDbBtn.dataset.srInspSendDb,
      });
      state.inspPane = null;
      renderMarkInspector(mk.id);
      notifyToast('Excerpt added to database');
      return;
    }

    const sendBtn = e.target.closest('[data-sr-insp-send]');
    if (sendBtn) {
      const act = sendBtn.dataset.srInspSend;
      window.createWorkspaceNodeFromSourceCapture(mk, {
        mode: act === 'reference' ? 'reference' : 'excerpt',
        noteText: mk.comment || '',
      });
      renderMarkInspector(mk.id);
      notifyToast(act === 'reference' ? 'Referenced note created' : 'Excerpt added to workspace');
      return;
    }

    const linkBtn = e.target.closest('[data-sr-insp-link]');
    if (linkBtn) {
      const src = window.getSourceById(mk.sourceId);
      window.attachSourceRefToNode(linkBtn.dataset.srInspLink, {
        markId: mk.id,
        sourceId: mk.sourceId,
        sourceTitle: src?.title || 'Source',
        page: mk.loc.page,
        pageEnd: mk.loc.pageEnd,
        excerptType: mk.excerptType,
        quote: mk.text,
        comment: mk.comment,
        loc: mk.loc,
        tags: mk.tags,
      });
      renderMarkInspector(mk.id);
      notifyToast('Source reference attached');
      return;
    }

    const jumpBtn = e.target.closest('[data-sr-jump-node]');
    if (jumpBtn) {
      jumpToWorkspaceTarget(jumpBtn.dataset.srJumpMap, jumpBtn.dataset.srJumpNode);
    }
  });

  inspectorEl?.addEventListener('input', e => {
    const mkId = state.inspectingMarkId;
    if (!mkId) return;
    if (e.target.matches('[data-sr-insp-comment]')) {
      window.updateSourceMark(mkId, { comment: e.target.value });
    } else if (e.target.matches('[data-sr-insp-tag-input]')) {
      const mk = window.getSourceMarkById(mkId);
      const slot = inspectorEl.querySelector('[data-sr-insp-tag-suggest]');
      if (slot && mk) slot.innerHTML = renderTagAutocompleteItems(e.target.value, mk.tags || []);
    }
  });

  inspectorEl?.addEventListener('keydown', e => {
    if (e.target.matches('[data-sr-insp-tag-input]') && (e.key === 'Enter' || e.key === ',')) {
      e.preventDefault();
      const mkId = state.inspectingMarkId;
      const mk = mkId ? window.getSourceMarkById(mkId) : null;
      const t = window.normalizeHierarchicalTag(e.target.value.replace(/,$/, ''));
      if (mk && t) {
        window.updateSourceMark(mkId, { tags: window.normalizeTagList([...(mk.tags || []), t]) });
        renderMarkInspector(mkId);
        inspectorEl.querySelector('[data-sr-insp-tag-input]')?.focus();
      }
    }
  });

  // Index View interactions
  indexViewEl?.addEventListener('pointerdown', e => {
    const grip = e.target.closest('[data-sr-drag-mark]');
    if (grip) startSourceDragToWorkspace(e, { fromDraft: false, markId: grip.dataset.srDragMark });
  });

  indexViewEl?.addEventListener('click', e => {
    const scopeBtn = e.target.closest('[data-sr-idx-scope]');
    if (scopeBtn) { state.indexScope = scopeBtn.dataset.srIdxScope; renderIndexView(); return; }
    const outBtn = e.target.closest('[data-sr-idx-outcome]');
    if (outBtn) { state.indexOutcome = outBtn.dataset.srIdxOutcome; renderIndexView(); return; }
    const tagBtn = e.target.closest('[data-sr-filter-tag]');
    if (tagBtn) {
      const next = tagBtn.dataset.srFilterTag;
      state.indexTag = state.indexTag === next ? '' : next;
      renderIndexView();
      return;
    }
    const revealBtn = e.target.closest('[data-sr-reveal-mark]');
    if (revealBtn) {
      const mk = window.getSourceMarkById(revealBtn.dataset.srRevealMark);
      if (mk) openSourceAtLocation({ sourceId: mk.sourceId, markId: mk.id, loc: mk.loc });
      return;
    }
    const addSrcLinkBtn = e.target.closest('[data-sr-add-source-link]');
    if (addSrcLinkBtn && state.activeSourceId) {
      window.openHyperlinkPopover?.({
        type: 'source',
        sourceId: state.activeSourceId,
        sourceLoc: { page: state.currentPage || 1 }
      }, addSrcLinkBtn);
      return;
    }
    const openHlinkBtn = e.target.closest('[data-sr-open-hlink]');
    if (openHlinkBtn) {
      const hid = openHlinkBtn.dataset.srOpenHlink;
      const hl = typeof window.getHyperlinkById === 'function' ? window.getHyperlinkById(hid) : null;
      if (hl && hl.origin?.type !== 'source' && hl.origin?.nodeId && hl.destination?.sourceId === state.activeSourceId) {
        jumpToWorkspaceTarget(hl.origin.mapId, hl.origin.nodeId);
      } else {
        window.activateHyperlink?.(hid);
      }
      return;
    }
    const delHlinkBtn = e.target.closest('[data-sr-del-hlink]');
    if (delHlinkBtn) {
      window.deleteHyperlink?.(delHlinkBtn.dataset.srDelHlink);
      renderIndexView();
      notifyToast('Hyperlink removed');
    }
  });

  indexViewEl?.addEventListener('input', e => {
    if (e.target.matches('[data-sr-idx-search]')) {
      state.indexSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderIndexView();
      const fresh = indexViewEl.querySelector('[data-sr-idx-search]');
      if (fresh) {
        fresh.focus();
        try { fresh.setSelectionRange(pos, pos); } catch (_) {}
      }
    }
  });

  // Floating Card Toolbar Source Reference Button & Popover
  floatRefBtn?.addEventListener('click', e => {
    e.stopPropagation();
    const sel = getSelectedWorkspaceNode();
    if (!sel) return;
    openNodeSourceRefPopover(sel.id, floatRefBtn);
  });

  refPopoverEl?.addEventListener('click', async e => {
    e.stopPropagation();
    if (e.target.closest('[data-sref-close]')) {
      closeSourceRefPopover();
      return;
    }
    const openSrc = e.target.closest('[data-sref-open-source]');
    if (openSrc) {
      const sid = openSrc.dataset.srefOpenSource;
      const mid = openSrc.dataset.srefMarkId;
      const p = Number(openSrc.dataset.srefPage) || 1;
      closeSourceRefPopover();
      await openSourceAtLocation({ sourceId: sid, markId: mid, loc: mid ? null : { page: p, pageEnd: p } });
      return;
    }
    const unlinkBtn = e.target.closest('[data-sref-unlink]');
    if (unlinkBtn && state.refPopoverNodeId) {
      window.detachSourceRefFromNode(state.refPopoverNodeId, unlinkBtn.dataset.srefUnlink);
      renderSourceRefPopover();
      syncFloatSourceRefButton();
      return;
    }
    if (e.target.closest('[data-sref-convert-ref]') && state.refPopoverNodeId) {
      const targetId = state.refPopoverNodeId;
      if (typeof window.convertExcerptToReference === 'function' && window.convertExcerptToReference(targetId)) {
        closeSourceRefPopover();
        if (typeof window.beginTitleEdit === 'function') window.beginTitleEdit(targetId, false);
        notifyToast('Converted to editable reference');
      }
      return;
    }
    if (e.target.closest('[data-sref-toggle-tags]') && state.refPopoverNodeId) {
      window.toggleNodeSourceTagsVisible(state.refPopoverNodeId);
      renderSourceRefPopover();
      return;
    }
    if (e.target.closest('[data-sref-attach-draft]') && state.refPopoverNodeId && state.draft) {
      await commitDraftCapture({ outcome: 'link', targetNodeId: state.refPopoverNodeId });
      renderSourceRefPopover();
      syncFloatSourceRefButton();
      return;
    }
    if (e.target.closest('[data-sref-pick]') && state.refPopoverNodeId) {
      const targetId = state.refPopoverNodeId;
      closeSourceRefPopover();
      startSourceLinkingForNode(targetId);
    }
  });

  // Delegated click handler on workspace cards for inline citation footer ("Open source") & PDF cards ("Read & Excerpt")
  document.addEventListener('click', async e => {
    const openCitation = e.target.closest('[data-open-source-citation]');
    if (openCitation) {
      e.preventDefault();
      e.stopPropagation();
      const sourceId = openCitation.dataset.sourceId || '';
      const markId = openCitation.dataset.markId || '';
      const page = Number(openCitation.dataset.sourcePage) || 1;
      await openSourceAtLocation({ sourceId, markId, loc: markId ? null : { page, pageEnd: page } });
      return;
    }
    const stepPdfBtn = e.target.closest('[data-pdf-step-node]');
    if (stepPdfBtn) {
      e.preventDefault();
      e.stopPropagation();
      const nodeId = stepPdfBtn.dataset.pdfStepNode;
      const delta = Number(stepPdfBtn.dataset.pdfStep) || 0;
      const n = typeof window.node === 'function' ? window.node(nodeId) : null;
      if (n && n.media && n.media.mediaType === 'pdf' && delta) {
        const curPg = Math.max(1, Math.floor(Number(n.media.pdfPage) || 1));
        const maxPg = Math.max(1, Math.floor(Number(n.media.pageCount) || 9999));
        const nextPg = Math.max(1, Math.min(maxPg, curPg + delta));
        if (nextPg !== curPg) {
          if (typeof window.updateCanvasMedia === 'function') {
            window.updateCanvasMedia(n.id, { pdfPage: nextPg });
          } else {
            n.media.pdfPage = nextPg;
            if (typeof window.persist === 'function') window.persist();
            if (typeof window.render === 'function') window.render();
          }
        }
      }
      return;
    }
    const relinkStageBtn = e.target.closest('[data-relink-pdf-stage]');
    if (relinkStageBtn) {
      e.preventDefault();
      e.stopPropagation();
      _stageRelinkCtx = {
        nodeId: relinkStageBtn.dataset.relinkNode || '',
        sourceId: relinkStageBtn.dataset.relinkSource || '',
        oldRef: relinkStageBtn.dataset.relinkRef || '',
        title: relinkStageBtn.dataset.relinkTitle || '',
      };
      if (fileInputEl) {
        fileInputEl.accept = 'application/pdf,.pdf';
        fileInputEl.value = '';
        fileInputEl.click();
      }
      return;
    }
    const retryStageBtn = e.target.closest('[data-retry-pdf-stage]');
    if (retryStageBtn) {
      e.preventDefault();
      e.stopPropagation();
      const stage = retryStageBtn.closest('[data-pdf-preview-src]');
      if (stage) {
        const srcRef = stage.getAttribute('data-pdf-preview-src') || '';
        invalidatePdfPreviewCacheForRef(srcRef);
        delete stage.dataset.pdfRenderedKey;
        delete stage.dataset.pdfRenderingKey;
        stage.classList.remove('is-error');
        stage.classList.add('is-loading');
        const msgEl = stage.querySelector('.cm-pdf-loading');
        if (msgEl) msgEl.innerHTML = '<span class="cm-pdf-spinner"></span><span>Rendering page…</span>';
        renderCanvasPdfPreviews(stage.parentElement || document);
      }
      return;
    }
    const openPdfCard = e.target.closest('[data-open-pdf-in-reader]');
    if (openPdfCard) {
      e.preventDefault();
      e.stopPropagation();
      const nodeId = openPdfCard.dataset.openPdfInReader;
      const n = typeof window.node === 'function' ? window.node(nodeId) : null;
      if (n && n.media) {
        const blobFallback = (n.media.assetBlobId && typeof window.toIdbMediaRef === 'function')
          ? window.toIdbMediaRef(n.media.assetBlobId)
          : '';
        const rawSrc = String(n.media.src || '').trim();
        const linkedSrc = (n.media.sourceId && typeof window.getSourceById === 'function')
          ? window.getSourceById(n.media.sourceId)
          : null;
        const pdfRef = (rawSrc && !rawSrc.startsWith('blob:'))
          ? rawSrc
          : (blobFallback || (linkedSrc?.mediaRef && !linkedSrc.mediaRef.startsWith('blob:') ? linkedSrc.mediaRef : (rawSrc || linkedSrc?.mediaRef || '')));
        const page = Math.max(1, Math.floor(Number(n.media.pdfPage) || 1));
        if (linkedSrc) {
          if (pdfRef && isPersistentMediaRef(pdfRef) && (!linkedSrc.mediaRef || linkedSrc.mediaRef.startsWith('blob:'))) {
            window.updateSourceMeta(linkedSrc.id, { mediaRef: pdfRef });
          }
          await openSourceAtLocation({ sourceId: linkedSrc.id, loc: { page, pageEnd: page } });
        } else if (pdfRef) {
          await openSourceAtLocation({
            mediaRef: pdfRef,
            title: n.media.title || n.title || 'PDF Document',
            kind: 'pdf',
            loc: { page, pageEnd: page },
          });
        }
      }
      return;
    }
    const openPdfSrcBtn = e.target.closest('[data-open-pdf-src]');
    if (openPdfSrcBtn) {
      e.preventDefault();
      e.stopPropagation();
      const pdfRef = openPdfSrcBtn.dataset.openPdfSrc || '';
      const pdfTitle = openPdfSrcBtn.dataset.openPdfTitle || 'PDF Document';
      if (pdfRef) {
        await openSourceAtLocation({ mediaRef: pdfRef, title: pdfTitle, kind: 'pdf' });
      }
      return;
    }
    const openWebCard = e.target.closest('[data-open-web-in-reader]');
    if (openWebCard) {
      e.preventDefault();
      e.stopPropagation();
      const nodeId = openWebCard.dataset.openWebInReader;
      const n = typeof window.node === 'function' ? window.node(nodeId) : null;
      const url = openWebCard.dataset.openWebUrl || n?.media?.embedUrl || n?.media?.url || '';
      if (url) {
        const title = openWebCard.dataset.openWebTitle || n?.media?.title || n?.title || n?.media?.domain || url;
        await openSourceAtLocation({
          mediaRef: url,
          title,
          kind: 'website',
          webTab: 'preview',
        });
      }
      return;
    }
    const openMoreRefs = e.target.closest('[data-open-node-refs]');
    if (openMoreRefs) {
      e.preventDefault();
      e.stopPropagation();
      openNodeSourceRefPopover(openMoreRefs.dataset.openNodeRefs, openMoreRefs);
      return;
    }
    // Dismiss popovers on outside click
    if (!sourceMenuEl.hidden && !sourceMenuEl.contains(e.target) && !sourceTriggerBtn.contains(e.target)) {
      closeSourceMenu();
    }
    if (!refPopoverEl.hidden && !refPopoverEl.contains(e.target) && !floatRefBtn?.contains(e.target)) {
      closeSourceRefPopover();
    }
    if (!captureBarEl.hidden && !captureBarEl.contains(e.target) && !e.target.closest('.pdf-surface, .sr-img-surface, .sr-rich-root')) {
      closeCaptureBar(true);
    }
    if (srLinkPopoverEl && !srLinkPopoverEl.hidden && !srLinkPopoverEl.contains(e.target) && !createLinkBtn?.contains(e.target)) {
      closeSrLinkPopover();
    }
    if (!inspectorEl.hidden && !inspectorEl.contains(e.target) && !e.target.closest('.pdf-surface, .sr-img-surface, .sr-rich-root')) {
      closeMarkInspector(true);
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (focusPopup.el && !focusPopup.el.hidden) closeFocusPdfPopup();
      else if (srLinkPopoverEl && !srLinkPopoverEl.hidden) closeSrLinkPopover();
      else if (state.positionPickMode) clearPositionPickMode();
      else if (state.hyperlinkPickOrigin) { state.hyperlinkPickOrigin = null; state.hyperlinkPickMode = ''; syncLinkBanner(); }
      else if (!sourceMenuEl.hidden) closeSourceMenu();
      else if (!refPopoverEl.hidden) closeSourceRefPopover();
      else if (!captureBarEl.hidden) closeCaptureBar(true);
      else if (!inspectorEl.hidden) closeMarkInspector(true);
      else if (state.regionMode) setRegionMode(false);
    }
  });

  async function startSourceLinkingForNode(nodeId, opts = {}) {
    state.linkingNodeId = nodeId;
    state.open = true;
    if (opts.webTab === 'reader' || opts.webTab === 'preview') state.richWebTab = opts.webTab;
    syncBodyLayoutMetrics();
    syncLinkBanner();
    const sources = window.getSources();
    if (opts.sourceId) {
      await openSourceById(opts.sourceId, { view: 'read', webTab: opts.webTab });
    } else if (!state.activeSourceId && sources.length) {
      await openSourceById(sources[0].id);
    } else if (!state.activeSourceId) {
      renderEmptyState();
    } else {
      setSidebarView('read');
    }
  }

  // Expose clean integration hooks for toolbars, render, search, library & databases
  window.setSourceReaderMode = setSourceReaderMode;
  window.importFileAsSource = importFileAsSource;
  window.openSampleSource = openSampleSource;
  window.openSourceReader = async (sourceId = null, opts = {}) => {
    if (opts && opts.displayMode) setSourceReaderMode(opts.displayMode);
    state.open = true;
    syncBodyLayoutMetrics();
    if (sourceId) await openSourceById(sourceId, opts);
    else if (!state.activeSourceId) {
      const sources = window.getSources();
      if (sources.length) await openSourceById(sources[0].id, opts);
      else renderEmptyState();
    }
    syncIndexBadge();
  };
  window.openSourceAtLocation = openSourceAtLocation;
  window.openSourceWithHyperlink = openSourceWithHyperlink;
  window.closeFocusPdfPopup = closeFocusPdfPopup;
  window.captureCurrentSourceView = captureCurrentSourceView;
  window.getSourceSections = getSourceSections;
  window.startHyperlinkPickFromSource = startHyperlinkPickFromSource;
  window.getActiveReaderSourceId = () => state.activeSourceId || '';
  window.refreshSourceReaderIndex = () => { if (state.open && state.activeView === 'index') renderIndexView(); };
  window.openSourceFromMedia = async ({ mediaRef, title, kind = 'pdf', libraryItemId = '', displayMode = '' } = {}) => {
    if (!mediaRef) return false;
    const ensured = window.ensureSourceForMedia({ mediaRef, title, kind, libraryItemId });
    if (!ensured) return false;
    return openSourceAtLocation({ sourceId: ensured.id, displayMode });
  };
  window.openNodeSourceRefPopover = openNodeSourceRefPopover;
  window.closeSourceRefPopover = closeSourceRefPopover;
  window.startSourceLinkingForNode = startSourceLinkingForNode;
  window.syncFloatSourceRefButton = syncFloatSourceRefButton;
  window.isSourceReaderOpen = () => state.open;
  window.refreshSourceReaderUI = () => {
    syncIndexBadge();
    syncFloatSourceRefButton();
    if (state.open && state.activeSourceId) {
      const src = window.getSourceById(state.activeSourceId);
      if (src && sourceTitleEl) sourceTitleEl.textContent = src.title;
      if (state.pdfCore) syncMarksIntoPdfCore(state.activeSourceId);
      else if (src && (src.kind === 'website' || src.kind === 'video' || src.kind === 'document')) {
        if (src.kind === 'website') loadWebsiteSource(src);
        else if (src.kind === 'video') loadVideoSource(src);
        else loadDocumentSource(src);
      }
    }
    if (state.open && state.activeView === 'index') renderIndexView();
    if (state.open && !state.activeSourceId) renderEmptyState();
    if (state.refPopoverNodeId) renderSourceRefPopover();
  };
  renderCanvasPdfPreviews(document);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSourceReaderSystem);
} else {
  initSourceReaderSystem();
}
