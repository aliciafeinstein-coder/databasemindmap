// ============================================================================
// DIMENSIONELLE — HOMEPAGE SOURCE / RESOURCE LIBRARY & RESOURCE DETAIL MODAL
// Independent organization across nested folders, zero-duplication multi-project
// association, unified search (sources + excerpts + annotations + tags),
// dynamic grouping/sorting/filtering, and 7 complementary visual views:
//   1. Folder   2. Media   3. Bookshelf   4. Gallery
//   5. List     6. Table   7. Project
// ============================================================================

(function initHomeSourceLibrary() {
  const rootEl = document.getElementById('home-sources-view');
  const modalEl = document.getElementById('source-lib-modal');
  if (!rootEl) return;

  const esc = s => (typeof escapeHTML === 'function'
    ? escapeHTML(String(s ?? ''))
    : String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));

  const VIEWS = [
    { id: 'folders', label: 'Folders' },
    { id: 'media', label: 'Media' },
    { id: 'bookshelf', label: 'Bookshelf' },
    { id: 'gallery', label: 'Gallery' },
    { id: 'list', label: 'List' },
    { id: 'table', label: 'Table' },
    { id: 'projects', label: 'Projects' },
  ];

  const TABLE_COL_DEFS = [
    { key: 'kind', label: 'Media' },
    { key: 'author', label: 'Author / Creator' },
    { key: 'year', label: 'Year' },
    { key: 'folder', label: 'Folder' },
    { key: 'projects', label: 'Projects' },
    { key: 'excerpts', label: 'Excerpts' },
    { key: 'tags', label: 'Tags' },
    { key: 'domain', label: 'Domain / Source' },
    { key: 'added', label: 'Updated' },
  ];

  const sl = {
    view: 'folders',
    folderId: '',
    projectId: '',
    kind: 'all',
    tagPath: '',
    query: '',
    groupBy: 'none',
    sortBy: 'recent',
    sortDir: 'desc',
    collapsedFolders: new Set(),
    renamingFolderId: null,
    tableColPickerOpen: false,
    tableCols: {
      kind: true,
      author: true,
      year: true,
      folder: true,
      projects: true,
      excerpts: true,
      tags: false,
      domain: false,
      added: false,
    },
    dragSourceId: '',
    linkProjectPickerId: '', // active project ID showing inline "+ Link source" picker
  };

  let uploadInputEl = null;
  function ensureUploadInput() {
    if (uploadInputEl) return uploadInputEl;
    uploadInputEl = document.createElement('input');
    uploadInputEl.type = 'file';
    uploadInputEl.multiple = true;
    uploadInputEl.accept = '.pdf,application/pdf,image/*,video/*,.txt,.md,text/plain,text/markdown';
    uploadInputEl.hidden = true;
    document.body.appendChild(uploadInputEl);
    uploadInputEl.addEventListener('change', async () => {
      const files = Array.from(uploadInputEl.files || []);
      uploadInputEl.value = '';
      if (!files.length || typeof window.importFileAsSource !== 'function') return;
      const pids = (sl.projectId && sl.projectId !== '__unassigned__') ? [sl.projectId] : [];
      for (const file of files) {
        await window.importFileAsSource(file, {
          folderId: sl.folderId || '',
          projectIds: pids,
          openAfter: false,
        });
      }
      renderHomeSourceLibrary();
    });
    return uploadInputEl;
  }

  function getProjectsList() {
    return (typeof library !== 'undefined' && Array.isArray(library?.maps)) ? library.maps : [];
  }

  function getProjectNameById(pid) {
    const m = getProjectsList().find(x => x && x.id === pid);
    return m?.name || 'Workspace';
  }

  function formatShortDate(ts) {
    if (!ts) return '—';
    try {
      return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return '—';
    }
  }

  function resolveCoverImgAttrs(rawUrl) {
    const raw = String(rawUrl || '');
    if (!raw) return '';
    const isIdb = typeof isIdbMediaRef === 'function' && isIdbMediaRef(raw);
    const resolved = typeof resolveMediaUrl === 'function' ? resolveMediaUrl(raw, '') : raw;
    const idbAttr = isIdb ? ` data-idb-src="${esc(raw)}"` : '';
    if (isIdb && !resolved) return idbAttr.trim();
    return `src="${esc(resolved)}"${idbAttr}`;
  }

  function renderKindIcon(kind) {
    if (kind === 'textbook') return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 4.4h4.8c1.2 0 2 .8 2 1.8v9.8c0-.9-.8-1.4-1.8-1.4H3.2V4.4Z"/><path d="M16.8 4.4H12c-1.2 0-2 .8-2 1.8v9.8c0-.9.8-1.4 1.8-1.4h5V4.4Z"/></svg>';
    if (kind === 'website') return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="M3.2 10h13.6M10 3a11 11 0 0 1 0 14M10 3a11 11 0 0 0 0 14"/></svg>';
    if (kind === 'video') return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2.6" y="4.2" width="14.8" height="11.6" rx="2.4"/><path d="m8.4 7.5 4.4 2.5-4.4 2.5v-5Z" fill="currentColor" stroke="none"/></svg>';
    if (kind === 'image') return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.8" y="3.8" width="14.4" height="12.4" rx="2.2"/><circle cx="7.2" cy="8" r="1.3"/><path d="m17.2 13-3.8-3.8-7.4 7"/></svg>';
    if (kind === 'document') return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.4 3h6.2L15.4 6.8V16a1.2 1.2 0 0 1-1.2 1.2H5.4A1.2 1.2 0 0 1 4.2 16V4.2A1.2 1.2 0 0 1 5.4 3Z"/><path d="M11.6 3v3.8h3.8M7 10.6h6M7 13.6h4"/></svg>';
    return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.4 3h6.2L15.4 6.8V16a1.2 1.2 0 0 1-1.2 1.2H5.4A1.2 1.2 0 0 1 4.2 16V4.2A1.2 1.2 0 0 1 5.4 3Z"/><path d="M11.6 3v3.8h3.8M7 12.6h6"/></svg>';
  }

  function folderPathLabel(folderId) {
    if (!folderId || typeof getSourceFolderPath !== 'function') return 'Unfiled';
    const path = getSourceFolderPath(folderId);
    return path.length ? path.map(f => f.name).join(' / ') : 'Unfiled';
  }

  function renderFolderTreeOptions(parentId = null, depth = 0, selectedId = '') {
    if (typeof getSourceFolderChildren !== 'function') return '';
    const kids = getSourceFolderChildren(parentId);
    let html = '';
    for (const f of kids) {
      const indent = '\u00A0\u00A0'.repeat(depth * 2);
      html += `<option value="${esc(f.id)}" ${f.id === selectedId ? 'selected' : ''}>${indent}${depth ? '↳ ' : ''}${esc(f.name)}</option>`;
      html += renderFolderTreeOptions(f.id, depth + 1, selectedId);
    }
    return html;
  }

  // --------------------------------------------------------------------------
  // LEFT RAIL: ALL RESOURCES, NESTED FOLDER TREE, PROJECTS, TAG HIERARCHY
  // --------------------------------------------------------------------------
  function renderRailFolderBranch(parentId = null, depth = 0) {
    if (typeof getSourceFolderChildren !== 'function') return '';
    const kids = getSourceFolderChildren(parentId);
    if (!kids.length) return '';
    return kids.map(f => {
      const subKids = getSourceFolderChildren(f.id);
      const hasKids = subKids.length > 0;
      const isCollapsed = sl.collapsedFolders.has(f.id);
      const isActive = sl.folderId === f.id;
      const cnt = typeof countSourcesInFolder === 'function' ? countSourcesInFolder(f.id, { recursive: true }) : 0;
      const nameNode = sl.renamingFolderId === f.id
        ? `<input type="text" class="sl-rail-rename-input" data-sl-rename-folder="${esc(f.id)}" value="${esc(f.name)}" maxlength="48" autocomplete="off" />`
        : `<span class="sl-rail-lbl">${esc(f.name)}</span>`;
      return `
        <div class="sl-tree-node" style="--sl-depth:${depth};">
          <div class="sl-rail-row ${isActive ? 'active' : ''}" data-sl-drop-folder="${esc(f.id)}">
            ${hasKids
              ? `<button type="button" class="sl-tree-exp ${isCollapsed ? 'is-collapsed' : ''}" data-sl-toggle-folder="${esc(f.id)}" aria-label="${isCollapsed ? 'Expand' : 'Collapse'}">▾</button>`
              : '<span class="sl-tree-exp-gap" aria-hidden="true"></span>'}
            <button type="button" class="sl-rail-btn" data-sl-pick-folder="${esc(f.id)}">
              <svg class="sl-rail-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4.2A1.2 1.2 0 0 1 3.2 3h2.8l1.3 1.5h5.5A1.2 1.2 0 0 1 14 5.7v6.1A1.2 1.2 0 0 1 12.8 13H3.2A1.2 1.2 0 0 1 2 11.8V4.2Z"/></svg>
              ${nameNode}
              ${cnt ? `<span class="sl-rail-cnt">${cnt}</span>` : ''}
            </button>
            <span class="sl-rail-acts">
              <button type="button" class="sl-mini-ico" data-sl-folder-act="new-sub" data-sl-folder-id="${esc(f.id)}" title="New subfolder" aria-label="New subfolder">+</button>
              <button type="button" class="sl-mini-ico" data-sl-folder-act="rename" data-sl-folder-id="${esc(f.id)}" title="Rename folder" aria-label="Rename">✎</button>
              <button type="button" class="sl-mini-ico" data-sl-folder-act="delete" data-sl-folder-id="${esc(f.id)}" title="Delete folder" aria-label="Delete">×</button>
            </span>
          </div>
          ${hasKids && !isCollapsed ? `<div class="sl-tree-children">${renderRailFolderBranch(f.id, depth + 1)}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderRailTagBranch(nodes, depth = 0) {
    if (!nodes || !nodes.length) return '';
    return nodes.map(tn => {
      const isAct = sl.tagPath.toLowerCase() === tn.fullPath.toLowerCase();
      return `
        <div class="sl-tree-node" style="--sl-depth:${depth};">
          <button type="button" class="sl-rail-btn sl-tag-rail-btn ${isAct ? 'active' : ''}" data-sl-pick-tag="${esc(tn.fullPath)}">
            <span class="sl-rail-lbl">${esc(tn.segment)}</span>
            <span class="sl-rail-cnt">${tn.totalCount}</span>
          </button>
          ${tn.children.length ? `<div class="sl-tree-children">${renderRailTagBranch(tn.children, depth + 1)}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderLeftRail() {
    const allSources = typeof getSources === 'function' ? getSources() : [];
    const projects = getProjectsList();
    const unassignedCnt = allSources.filter(s => !s.projectIds || s.projectIds.length === 0).length;
    const tagCounts = typeof getAllSourceAndMarkTagsWithCounts === 'function' ? getAllSourceAndMarkTagsWithCounts() : [];
    const tagTree = typeof buildTagHierarchyTree === 'function' ? buildTagHierarchyTree(tagCounts) : [];
    const isAllActive = !sl.folderId && !sl.projectId && !sl.tagPath;

    return `
      <aside class="sl-rail" aria-label="Source Library navigation">
        <div class="sl-rail-section">
          <button type="button" class="sl-rail-btn is-all ${isAllActive ? 'active' : ''}" data-sl-clear-scope="1" data-sl-drop-folder="">
            <svg class="sl-rail-ico" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.2h4.4c1.1 0 1.6.6 1.6 1.6v8.8c0-.7-.6-1.2-1.4-1.2H3V4.2Z"/><path d="M15 4.2h-4.4c-1.1 0-1.6.6-1.6 1.6v8.8c0-.7.6-1.2 1.4-1.2H15V4.2Z"/></svg>
            <span class="sl-rail-lbl">All Resources</span>
            <span class="sl-rail-cnt">${allSources.length}</span>
          </button>
        </div>

        <div class="sl-rail-section">
          <div class="sl-rail-head">
            <span class="sl-rail-heading">Folders</span>
            <button type="button" class="sl-rail-add" data-sl-folder-act="new-root" title="New root folder" aria-label="New root folder">+</button>
          </div>
          <div class="sl-tree-root">
            ${renderRailFolderBranch(null, 0) || '<div class="sl-rail-empty">No folders yet. Create subjects like Academics → Biology.</div>'}
          </div>
        </div>

        <div class="sl-rail-section">
          <div class="sl-rail-head">
            <span class="sl-rail-heading">Projects</span>
          </div>
          <div class="sl-rail-list">
            ${projects.map(p => {
              const cnt = allSources.filter(s => Array.isArray(s.projectIds) && s.projectIds.includes(p.id)).length;
              const isAct = sl.projectId === p.id;
              return `
                <button type="button" class="sl-rail-btn ${isAct ? 'active' : ''}" data-sl-pick-project="${esc(p.id)}">
                  <svg class="sl-rail-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" aria-hidden="true"><rect x="2.4" y="2.8" width="11.2" height="10.4" rx="2"/><path d="M2.4 6.2h11.2"/></svg>
                  <span class="sl-rail-lbl">${esc(p.name || 'Workspace')}</span>
                  ${cnt ? `<span class="sl-rail-cnt">${cnt}</span>` : ''}
                </button>
              `;
            }).join('')}
            <button type="button" class="sl-rail-btn ${sl.projectId === '__unassigned__' ? 'active' : ''}" data-sl-pick-project="__unassigned__">
              <svg class="sl-rail-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="5.2" stroke-dasharray="2.4 2"/></svg>
              <span class="sl-rail-lbl">Unassigned</span>
              ${unassignedCnt ? `<span class="sl-rail-cnt">${unassignedCnt}</span>` : ''}
            </button>
          </div>
        </div>

        ${tagTree.length ? `
          <div class="sl-rail-section">
            <div class="sl-rail-head">
              <span class="sl-rail-heading">Tags</span>
              ${sl.tagPath ? '<button type="button" class="sl-rail-clear" data-sl-pick-tag="">Clear</button>' : ''}
            </div>
            <div class="sl-tree-root">${renderRailTagBranch(tagTree, 0)}</div>
          </div>
        ` : ''}
      </aside>
    `;
  }

  // --------------------------------------------------------------------------
  // CARD & ROW RENDERERS FOR THE 8 COMPLEMENTARY VIEWS
  // --------------------------------------------------------------------------
  function renderSourceQuickActions(src, extraHtml = '') {
    return `
      <div class="sl-card-acts">
        <button type="button" class="sl-ico-act" data-sl-place-canvas="${esc(src.id)}" title="Place preview on canvas" aria-label="Place preview on canvas">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.2" y="2.6" width="11.6" height="10.8" rx="1.8"/><path d="M8 5.6v4.8M5.6 8h4.8"/></svg>
        </button>
        <button type="button" class="sl-ico-act" data-sl-open="${esc(src.id)}" data-sl-mode="sidebar" title="Open in sidebar" aria-label="Open in sidebar">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2" y="2.5" width="12" height="11" rx="1.6"/><path d="M6.4 2.5v11"/></svg>
        </button>
        <button type="button" class="sl-ico-act" data-sl-open="${esc(src.id)}" data-sl-mode="window" title="Open in floating window" aria-label="Open in floating window">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2.4" y="3" width="11.2" height="10" rx="1.8"/><path d="M2.4 6h11.2"/></svg>
        </button>
        <button type="button" class="sl-ico-act" data-sl-open="${esc(src.id)}" data-sl-mode="full" title="Open full page" aria-label="Open full page">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.6h3.4V6M6 13.4H2.6V10M13.4 2.6 9.2 6.8M2.6 13.4l4.2-4.2"/></svg>
        </button>
        <button type="button" class="sl-ico-act" data-sl-edit="${esc(src.id)}" title="Edit details, folder &amp; projects" aria-label="Edit details">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11.2 2.4 13.6 4.8 5.6 12.8H3.2v-2.4l8-8Z"/></svg>
        </button>
        ${extraHtml}
      </div>
    `;
  }

  function renderGalleryCard(src, opts = {}) {
    const kindLbl = (typeof SOURCE_KIND_SINGULAR !== 'undefined' && SOURCE_KIND_SINGULAR[src.kind]) || 'Source';
    const mkCnt = typeof getSourceMarks === 'function' ? getSourceMarks(src.id).length : 0;
    const coverRaw = src.coverSrc || (src.kind === 'image' ? src.mediaRef : '');
    const projCount = Array.isArray(src.projectIds) ? src.projectIds.length : 0;
    const metaParts = [kindLbl];
    if (src.author) metaParts.push(src.author);
    else if (src.domain) metaParts.push(src.domain);
    if (src.year) metaParts.push(src.year);
    if (mkCnt) metaParts.push(`${mkCnt} ${mkCnt === 1 ? 'mark' : 'marks'}`);
    if (projCount && !opts.hideProjCount) metaParts.push(`${projCount} ${projCount === 1 ? 'project' : 'projects'}`);

    const unlinkBtn = opts.unlinkProjectId
      ? `<button type="button" class="sl-ico-act is-danger" data-sl-unlink-proj="${esc(opts.unlinkProjectId)}" data-sl-source-id="${esc(src.id)}" title="Unlink from project (keeps original file)" aria-label="Unlink from project">×</button>`
      : '';

    const mediaPreview = coverRaw
      ? `<img class="sl-gal-img" ${resolveCoverImgAttrs(coverRaw)} alt="${esc(src.title)}" draggable="false" />`
      : `
        <div class="sl-gal-placeholder" style="--sl-cover:${esc(src.coverColor || '#334155')};">
          <span class="sl-gal-kind-ico">${renderKindIcon(src.kind)}</span>
          ${src.domain ? `<span class="sl-gal-domain">${esc(src.domain)}</span>` : `<span class="sl-gal-domain">${esc(kindLbl)}</span>`}
        </div>
      `;

    return `
      <article class="sl-gal-card" data-sl-source-card="${esc(src.id)}" draggable="true">
        <div class="sl-gal-media" data-sl-open="${esc(src.id)}" data-sl-mode="window">
          ${mediaPreview}
          ${renderSourceQuickActions(src, unlinkBtn)}
        </div>
        <div class="sl-gal-body" data-sl-open="${esc(src.id)}" data-sl-mode="window">
          <div class="sl-gal-title" title="${esc(src.title)}">${esc(src.title)}</div>
          <div class="sl-gal-meta">${esc(metaParts.join(' · '))}</div>
        </div>
      </article>
    `;
  }

  function renderBookCard(src) {
    const kindLbl = (typeof SOURCE_KIND_SINGULAR !== 'undefined' && SOURCE_KIND_SINGULAR[src.kind]) || 'Book';
    const coverRaw = src.coverSrc || (src.kind === 'image' ? src.mediaRef : '');
    const mkCnt = typeof getSourceMarks === 'function' ? getSourceMarks(src.id).length : 0;
    const accent = src.coverColor || '#1e3a5f';
    return `
      <article class="sl-book-item" data-sl-source-card="${esc(src.id)}" draggable="true">
        <div class="sl-book-cover ${coverRaw ? 'has-img' : 'is-cloth'}" style="--book-color:${esc(accent)};" data-sl-open="${esc(src.id)}" data-sl-mode="window">
          <span class="sl-book-spine" aria-hidden="true"></span>
          ${coverRaw
            ? `<img class="sl-book-img" ${resolveCoverImgAttrs(coverRaw)} alt="${esc(src.title)}" draggable="false" />`
            : `
              <div class="sl-book-cloth-face">
                <div class="sl-book-cloth-kind">${esc(kindLbl)}</div>
                <div class="sl-book-cloth-title">${esc(src.title)}</div>
                <div class="sl-book-cloth-author">${esc(src.author || src.domain || '')}</div>
              </div>
            `}
          ${renderSourceQuickActions(src)}
        </div>
        <div class="sl-book-caption" data-sl-open="${esc(src.id)}" data-sl-mode="window">
          <div class="sl-book-title" title="${esc(src.title)}">${esc(src.title)}</div>
          <div class="sl-book-meta">${esc([src.author || src.domain || kindLbl, src.year, mkCnt ? `${mkCnt}m` : ''].filter(Boolean).join(' · '))}</div>
        </div>
      </article>
    `;
  }

  function renderListRow(src) {
    const kindLbl = (typeof SOURCE_KIND_SINGULAR !== 'undefined' && SOURCE_KIND_SINGULAR[src.kind]) || 'Source';
    const mkCnt = typeof getSourceMarks === 'function' ? getSourceMarks(src.id).length : 0;
    const coverRaw = src.coverSrc || (src.kind === 'image' ? src.mediaRef : '');
    const fldName = folderPathLabel(src.folderId);
    const projNames = (src.projectIds || []).map(getProjectNameById);
    const subParts = [kindLbl];
    if (src.author) subParts.push(src.author);
    if (src.year) subParts.push(src.year);
    if (src.domain) subParts.push(src.domain);
    if (fldName !== 'Unfiled') subParts.push(fldName);

    return `
      <div class="sl-list-row" data-sl-source-card="${esc(src.id)}" draggable="true">
        <button type="button" class="sl-list-main" data-sl-open="${esc(src.id)}" data-sl-mode="window">
          <span class="sl-list-thumb">
            ${coverRaw
              ? `<img ${resolveCoverImgAttrs(coverRaw)} alt="" draggable="false" />`
              : `<span class="sl-list-ico" style="--sl-cover:${esc(src.coverColor || '#334155')};">${renderKindIcon(src.kind)}</span>`}
          </span>
          <span class="sl-list-copy">
            <span class="sl-list-title">${esc(src.title)}</span>
            <span class="sl-list-meta">${esc(subParts.join(' · '))}</span>
          </span>
        </button>
        <div class="sl-list-right">
          ${projNames.length ? `<span class="sl-list-proj">${esc(projNames.slice(0, 2).join(', '))}${projNames.length > 2 ? ` +${projNames.length - 2}` : ''}</span>` : ''}
          <span class="sl-list-marks">${mkCnt ? `${mkCnt} ${mkCnt === 1 ? 'mark' : 'marks'}` : '—'}</span>
          ${renderSourceQuickActions(src)}
        </div>
      </div>
    `;
  }

  function renderTableHTML(items) {
    const visibleCols = TABLE_COL_DEFS.filter(c => sl.tableCols[c.key]);
    const sortArrow = colKey => {
      const map = { kind: 'media', author: 'author', year: 'year', excerpts: 'excerpts', added: 'recent', title: 'title' };
      const target = map[colKey];
      if (!target || sl.sortBy !== target) return '';
      return sl.sortDir === 'asc' ? ' ↑' : ' ↓';
    };

    return `
      <div class="sl-table-wrap">
        <table class="sl-table">
          <thead>
            <tr>
              <th class="is-sortable" data-sl-sort-col="title">Title${sortArrow('title')}</th>
              ${visibleCols.map(c => {
                const sortable = ['kind', 'author', 'year', 'excerpts', 'added'].includes(c.key);
                return `<th class="${sortable ? 'is-sortable' : ''} ${c.key === 'year' || c.key === 'excerpts' ? 'is-num' : ''}" ${sortable ? `data-sl-sort-col="${esc(c.key)}"` : ''}>${esc(c.label)}${sortArrow(c.key)}</th>`;
              }).join('')}
              <th class="is-acts">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(src => {
              const kindLbl = (typeof SOURCE_KIND_SINGULAR !== 'undefined' && SOURCE_KIND_SINGULAR[src.kind]) || 'Source';
              const mkCnt = typeof getSourceMarks === 'function' ? getSourceMarks(src.id).length : 0;
              const projNames = (src.projectIds || []).map(getProjectNameById);
              const coverRaw = src.coverSrc || (src.kind === 'image' ? src.mediaRef : '');
              return `
                <tr class="sl-table-row" data-sl-source-card="${esc(src.id)}" draggable="true">
                  <td class="sl-td-title">
                    <button type="button" class="sl-td-title-btn" data-sl-open="${esc(src.id)}" data-sl-mode="window">
                      <span class="sl-td-mini-ico">
                        ${coverRaw ? `<img ${resolveCoverImgAttrs(coverRaw)} alt="" draggable="false" />` : renderKindIcon(src.kind)}
                      </span>
                      <span class="sl-td-title-txt">${esc(src.title)}</span>
                    </button>
                  </td>
                  ${visibleCols.map(c => {
                    if (c.key === 'kind') return `<td>${esc(kindLbl)}</td>`;
                    if (c.key === 'author') return `<td>${esc(src.author || '—')}</td>`;
                    if (c.key === 'year') return `<td class="is-num">${esc(src.year || '—')}</td>`;
                    if (c.key === 'folder') return `<td>${esc(folderPathLabel(src.folderId))}</td>`;
                    if (c.key === 'projects') return `<td>${esc(projNames.length ? projNames.join(', ') : '—')}</td>`;
                    if (c.key === 'excerpts') return `<td class="is-num">${mkCnt}</td>`;
                    if (c.key === 'tags') return `<td>${esc((src.tags || []).join(', ') || '—')}</td>`;
                    if (c.key === 'domain') return `<td>${esc(src.domain || src.publisher || '—')}</td>`;
                    if (c.key === 'added') return `<td class="is-num">${esc(formatShortDate(src.updatedAt || src.createdAt))}</td>`;
                    return '<td>—</td>';
                  }).join('')}
                  <td class="sl-td-acts">${renderSourceQuickActions(src)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderGroupedItems(groups, renderer, wrapClass) {
    if (groups.length === 1 && groups[0].key === 'all') {
      return `<div class="${wrapClass}">${groups[0].items.map(renderer).join('')}</div>`;
    }
    return groups.map(g => `
      <section class="sl-group-sec">
        <div class="sl-group-head">
          <h3 class="sl-group-title">${esc(g.label)}</h3>
          <span class="sl-group-cnt">${g.items.length}</span>
        </div>
        <div class="${wrapClass}">${g.items.map(renderer).join('')}</div>
      </section>
    `).join('');
  }

  function renderBookshelfGrouped(groups) {
    const chunkRow = items => {
      const shelves = [];
      for (let i = 0; i < items.length; i += 6) {
        shelves.push(items.slice(i, i + 6));
      }
      return shelves.map(row => `
        <div class="sl-shelf-tier">
          <div class="sl-shelf-books">${row.map(renderBookCard).join('')}</div>
          <div class="sl-shelf-ledge" aria-hidden="true"></div>
        </div>
      `).join('');
    };
    if (groups.length === 1 && groups[0].key === 'all') {
      return `<div class="sl-bookshelf">${chunkRow(groups[0].items)}</div>`;
    }
    return groups.map(g => `
      <section class="sl-group-sec">
        <div class="sl-group-head">
          <h3 class="sl-group-title">${esc(g.label)}</h3>
          <span class="sl-group-cnt">${g.items.length}</span>
        </div>
        <div class="sl-bookshelf">${chunkRow(g.items)}</div>
      </section>
    `).join('');
  }

  function renderEmptyView(hasFilters) {
    return `
      <div class="sl-empty">
        <div class="sl-empty-title">${hasFilters ? 'No matching resources' : 'Build your Source Library'}</div>
        <p class="sl-empty-desc">${hasFilters
          ? 'Try clearing a filter, switching folders, or broadening your search across titles, passages, and tags.'
          : 'Upload textbooks, PDFs, images, videos, or add websites and articles. Organise them into nested folders and link them across multiple projects without duplicating files.'}</p>
        <div class="sl-empty-acts">
          ${hasFilters
            ? '<button type="button" class="sl-btn-primary" data-sl-reset-filters="1">Clear filters</button>'
            : `
              <button type="button" class="sl-btn-primary" data-sl-act="upload">Upload files</button>
              <button type="button" class="sl-btn-quiet" data-sl-act="add-url">Add website / video</button>
              <button type="button" class="sl-btn-quiet" data-sl-act="sample">Add sample monograph</button>
            `}
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // MAIN STAGE RENDERER (DISPATCHES ALL 8 COMPLEMENTARY VIEWS)
  // --------------------------------------------------------------------------
  function renderMainContent() {
    const projects = getProjectsList();
    const projectMap = Object.fromEntries(projects.map(p => [p.id, p.name || 'Workspace']));
    const hasFilters = Boolean(sl.query.trim() || sl.kind !== 'all' || sl.tagPath || sl.projectId);

    // 7. PROJECT VIEW
    if (sl.view === 'projects') {
      const allRes = typeof querySourceLibrary === 'function'
        ? querySourceLibrary({
            query: sl.query,
            folderId: sl.folderId,
            includeSubfolders: true,
            projectId: sl.projectId,
            kind: sl.kind,
            tagPath: sl.tagPath,
            groupBy: 'none',
            sortBy: sl.sortBy,
            sortDir: sl.sortDir,
          })
        : { items: [], total: 0 };
      const allCatalog = typeof getSources === 'function' ? getSources() : [];
      const targetProjects = sl.projectId && sl.projectId !== '__unassigned__'
        ? projects.filter(p => p.id === sl.projectId)
        : projects;

      const sections = targetProjects.map(p => {
        const linked = allRes.items.filter(s => Array.isArray(s.projectIds) && s.projectIds.includes(p.id));
        const unlinkedCandidates = allCatalog.filter(s => !Array.isArray(s.projectIds) || !s.projectIds.includes(p.id));
        const isPickerOpen = sl.linkProjectPickerId === p.id;
        return `
          <section class="sl-project-sec">
            <div class="sl-group-head">
              <div class="sl-project-head-left">
                <h3 class="sl-group-title">${esc(p.name || 'Workspace')}</h3>
                <span class="sl-group-cnt">${linked.length}</span>
              </div>
              <div class="sl-project-head-right">
                ${unlinkedCandidates.length ? `
                  <button type="button" class="sl-btn-quiet is-sm" data-sl-toggle-link-picker="${esc(p.id)}">${isPickerOpen ? 'Done' : '+ Link existing source'}</button>
                ` : ''}
              </div>
            </div>
            ${isPickerOpen && unlinkedCandidates.length ? `
              <div class="sl-link-picker">
                <div class="sl-link-picker-hint">Associate existing sources with “${esc(p.name || 'Workspace')}” without duplicating files:</div>
                <div class="sl-link-picker-list">
                  ${unlinkedCandidates.slice(0, 12).map(c => `
                    <button type="button" class="sl-link-pick-row" data-sl-link-source="${esc(c.id)}" data-sl-link-project="${esc(p.id)}">
                      <span>${esc(c.title)}</span>
                      <span class="sl-link-pick-meta">${esc((typeof SOURCE_KIND_SINGULAR !== 'undefined' && SOURCE_KIND_SINGULAR[c.kind]) || 'Source')} · + Link</span>
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            ${linked.length
              ? `<div class="sl-gallery-grid">${linked.map(s => renderGalleryCard(s, { unlinkProjectId: p.id, hideProjCount: true })).join('')}</div>`
              : '<div class="sl-project-empty">No resources linked to this project yet.</div>'}
          </section>
        `;
      });

      const unassigned = allRes.items.filter(s => !s.projectIds || s.projectIds.length === 0);
      if (!sl.projectId || sl.projectId === '__unassigned__') {
        if (unassigned.length || sl.projectId === '__unassigned__') {
          sections.push(`
            <section class="sl-project-sec">
              <div class="sl-group-head">
                <div class="sl-project-head-left">
                  <h3 class="sl-group-title">Unassigned to any project</h3>
                  <span class="sl-group-cnt">${unassigned.length}</span>
                </div>
              </div>
              ${unassigned.length
                ? `<div class="sl-gallery-grid">${unassigned.map(s => renderGalleryCard(s)).join('')}</div>`
                : '<div class="sl-project-empty">Every resource is linked to at least one project.</div>'}
            </section>
          `);
        }
      }
      return sections.join('') || renderEmptyView(hasFilters);
    }

    // 1. FOLDER VIEW (with optional dynamic grouping by media type / author / year / etc. inside ANY folder!)
    if (sl.view === 'folders') {
      const childFolders = (!sl.query.trim() && typeof getSourceFolderChildren === 'function')
        ? getSourceFolderChildren(sl.folderId || null)
        : [];
      const dynamicGrouping = sl.groupBy !== 'none';
      const folderQueryOpts = {
        query: sl.query,
        folderId: sl.query.trim()
          ? sl.folderId
          : (dynamicGrouping ? sl.folderId : (sl.folderId || '__root__')),
        includeSubfolders: Boolean(sl.query.trim() || dynamicGrouping),
        projectId: sl.projectId,
        kind: sl.kind,
        tagPath: sl.tagPath,
        groupBy: sl.groupBy,
        sortBy: sl.sortBy,
        sortDir: sl.sortDir,
        projectMap,
      };
      const res = typeof querySourceLibrary === 'function' ? querySourceLibrary(folderQueryOpts) : { items: [], groups: [], total: 0 };

      const foldersGridHTML = childFolders.length ? `
        <section class="sl-group-sec">
          <div class="sl-group-head">
            <h3 class="sl-group-title">${sl.folderId ? 'Subfolders' : 'Folders'}</h3>
            <span class="sl-group-cnt">${childFolders.length}</span>
          </div>
          <div class="sl-folder-grid">
            ${childFolders.map(f => {
              const cnt = typeof countSourcesInFolder === 'function'
                ? countSourcesInFolder(f.id, { recursive: true, projectId: sl.projectId })
                : 0;
              const subCnt = typeof getSourceFolderChildren === 'function' ? getSourceFolderChildren(f.id).length : 0;
              const meta = [cnt ? `${cnt} ${cnt === 1 ? 'resource' : 'resources'}` : 'Empty', subCnt ? `${subCnt} ${subCnt === 1 ? 'subfolder' : 'subfolders'}` : ''].filter(Boolean).join(' · ');
              return `
                <div class="sl-folder-card" data-sl-pick-folder="${esc(f.id)}" data-sl-drop-folder="${esc(f.id)}">
                  <div class="sl-folder-card-top">
                    <svg class="sl-folder-card-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2A2.2 2.2 0 0 1 5.2 4h4.4l2.1 2.4h7.1A2.2 2.2 0 0 1 21 8.6v9.2A2.2 2.2 0 0 1 18.8 20H5.2A2.2 2.2 0 0 1 3 17.8V6.2Z"/></svg>
                    <div class="sl-folder-card-acts">
                      <button type="button" class="sl-ico-act" data-sl-folder-act="new-sub" data-sl-folder-id="${esc(f.id)}" title="New subfolder" aria-label="New subfolder">+</button>
                      <button type="button" class="sl-ico-act" data-sl-folder-act="rename" data-sl-folder-id="${esc(f.id)}" title="Rename folder" aria-label="Rename">✎</button>
                      <button type="button" class="sl-ico-act is-danger" data-sl-folder-act="delete" data-sl-folder-id="${esc(f.id)}" title="Delete folder" aria-label="Delete">×</button>
                    </div>
                  </div>
                  <div class="sl-folder-card-name">${esc(f.name)}</div>
                  <div class="sl-folder-card-meta">${esc(meta)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : '';

      if (!childFolders.length && !res.items.length) {
        return renderEmptyView(hasFilters || Boolean(sl.folderId));
      }

      const itemsBlockHTML = res.items.length
        ? (dynamicGrouping
            ? renderGroupedItems(res.groups, s => renderGalleryCard(s), 'sl-gallery-grid')
            : `
              <section class="sl-group-sec">
                ${childFolders.length ? `<div class="sl-group-head"><h3 class="sl-group-title">${sl.folderId ? 'Resources in this folder' : 'Unfiled resources'}</h3><span class="sl-group-cnt">${res.items.length}</span></div>` : ''}
                <div class="sl-gallery-grid">${res.items.map(s => renderGalleryCard(s)).join('')}</div>
              </section>
            `)
        : '';

      return `${foldersGridHTML}${itemsBlockHTML}`;
    }

    // 2. MEDIA VIEW, 3. BOOKSHELF, 4. GALLERY, 5. LIST, 6. TABLE
    const effectiveGroupBy = sl.view === 'media' ? 'media' : sl.groupBy;
    const res = typeof querySourceLibrary === 'function'
      ? querySourceLibrary({
          query: sl.query,
          folderId: sl.folderId,
          includeSubfolders: true,
          projectId: sl.projectId,
          kind: sl.kind,
          tagPath: sl.tagPath,
          groupBy: effectiveGroupBy,
          sortBy: sl.sortBy,
          sortDir: sl.sortDir,
          projectMap,
        })
      : { items: [], groups: [], total: 0 };

    if (!res.items.length) return renderEmptyView(hasFilters || Boolean(sl.folderId));

    if (sl.view === 'media') {
      return renderGroupedItems(res.groups, s => renderGalleryCard(s), 'sl-gallery-grid');
    }
    if (sl.view === 'bookshelf') {
      return renderBookshelfGrouped(res.groups);
    }
    if (sl.view === 'gallery') {
      return renderGroupedItems(res.groups, s => renderGalleryCard(s), 'sl-gallery-grid');
    }
    if (sl.view === 'list') {
      return renderGroupedItems(res.groups, renderListRow, 'sl-list-stack');
    }
    if (sl.view === 'table') {
      if (effectiveGroupBy !== 'none' && res.groups.length > 1) {
        return res.groups.map(g => `
          <section class="sl-group-sec">
            <div class="sl-group-head">
              <h3 class="sl-group-title">${esc(g.label)}</h3>
              <span class="sl-group-cnt">${g.items.length}</span>
            </div>
            ${renderTableHTML(g.items)}
          </section>
        `).join('');
      }
      return renderTableHTML(res.items);
    }
    return '';
  }

  function renderBreadcrumbHeader() {
    if (sl.folderId && typeof getSourceFolderPath === 'function') {
      const path = getSourceFolderPath(sl.folderId);
      if (path.length) {
        return `
          <div class="sl-crumbs">
            <button type="button" class="sl-crumb" data-sl-pick-folder="" data-sl-drop-folder="">All Resources</button>
            ${path.map((f, idx) => `
              <span class="sl-crumb-sep" aria-hidden="true">/</span>
              <button type="button" class="sl-crumb ${idx === path.length - 1 ? 'is-current' : ''}" data-sl-pick-folder="${esc(f.id)}" data-sl-drop-folder="${esc(f.id)}">${esc(f.name)}</button>
            `).join('')}
          </div>
        `;
      }
    }
    if (sl.projectId === '__unassigned__') {
      return '<h1 class="sl-stage-title">Unassigned Resources</h1>';
    }
    if (sl.projectId) {
      return `<h1 class="sl-stage-title">${esc(getProjectNameById(sl.projectId))}</h1>`;
    }
    if (sl.tagPath) {
      return `<h1 class="sl-stage-title">Tag: ${esc(sl.tagPath)}</h1>`;
    }
    return '<h1 class="sl-stage-title">Source Library</h1>';
  }

  function renderHomeSourceLibrary() {
    if (!rootEl) return;
    const showGroupSelect = sl.view !== 'media' && sl.view !== 'projects';
    const hasActiveFilter = Boolean(sl.query.trim() || sl.kind !== 'all' || sl.tagPath || sl.projectId || sl.groupBy !== 'none');

    const colPickerHTML = (sl.view === 'table' && sl.tableColPickerOpen) ? `
      <div class="sl-col-popover" role="dialog" aria-label="Customize table columns">
        <div class="sl-col-pop-title">Visible columns</div>
        ${TABLE_COL_DEFS.map(c => `
          <label class="sl-col-opt">
            <input type="checkbox" data-sl-toggle-col="${esc(c.key)}" ${sl.tableCols[c.key] ? 'checked' : ''} />
            <span>${esc(c.label)}</span>
          </label>
        `).join('')}
      </div>
    ` : '';

    rootEl.innerHTML = `
      <div class="sl-layout">
        ${renderLeftRail()}
        <main class="sl-main">
          <div class="sl-stage-head">
            <div class="sl-stage-head-left">
              ${renderBreadcrumbHeader()}
            </div>
            <div class="sl-stage-actions">
              <button type="button" class="sl-btn-quiet" data-sl-folder-act="${sl.folderId ? 'new-sub-cur' : 'new-root'}">+ Folder</button>
              <button type="button" class="sl-btn-quiet" data-sl-act="add-url">+ Add URL</button>
              <button type="button" class="sl-btn-primary" data-sl-act="upload">+ Upload files</button>
            </div>
          </div>

          <div class="sl-views-bar" role="tablist" aria-label="Source library views">
            ${VIEWS.map(v => `
              <button type="button" class="sl-view-tab ${sl.view === v.id ? 'active' : ''}" role="tab" aria-selected="${sl.view === v.id}" data-sl-view="${esc(v.id)}">${esc(v.label)}</button>
            `).join('')}
          </div>

          <div class="sl-controls-bar">
            <div class="sl-search-box">
              <svg class="sl-search-ico" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="4.8"/><path d="m11.6 11.6 3.4 3.4"/></svg>
              <input type="search" class="sl-search-input" data-sl-search value="${esc(sl.query)}" placeholder="Search sources, passages, notes &amp; tags…" autocomplete="off" aria-label="Search sources, excerpts, annotations and tags" />
            </div>

            <div class="sl-controls-right">
              <select class="sl-select" data-sl-filter-kind aria-label="Filter by media type">
                <option value="all" ${sl.kind === 'all' ? 'selected' : ''}>All media</option>
                <option value="textbook" ${sl.kind === 'textbook' ? 'selected' : ''}>Textbooks</option>
                <option value="pdf" ${sl.kind === 'pdf' ? 'selected' : ''}>PDFs</option>
                <option value="website" ${sl.kind === 'website' ? 'selected' : ''}>Websites</option>
                <option value="video" ${sl.kind === 'video' ? 'selected' : ''}>Videos</option>
                <option value="image" ${sl.kind === 'image' ? 'selected' : ''}>Images</option>
                <option value="document" ${sl.kind === 'document' ? 'selected' : ''}>Documents</option>
              </select>

              ${showGroupSelect ? `
                <select class="sl-select" data-sl-group-by aria-label="Group sources by">
                  <option value="none" ${sl.groupBy === 'none' ? 'selected' : ''}>Group: None</option>
                  <option value="media" ${sl.groupBy === 'media' ? 'selected' : ''}>Group: Media type</option>
                  <option value="folder" ${sl.groupBy === 'folder' ? 'selected' : ''}>Group: Folder</option>
                  <option value="project" ${sl.groupBy === 'project' ? 'selected' : ''}>Group: Project</option>
                  <option value="author" ${sl.groupBy === 'author' ? 'selected' : ''}>Group: Author</option>
                  <option value="year" ${sl.groupBy === 'year' ? 'selected' : ''}>Group: Year</option>
                  <option value="tag" ${sl.groupBy === 'tag' ? 'selected' : ''}>Group: Tag</option>
                </select>
              ` : ''}

              <div class="sl-sort-pair">
                <select class="sl-select" data-sl-sort-by aria-label="Sort sources by">
                  <option value="recent" ${sl.sortBy === 'recent' ? 'selected' : ''}>Sort: Recent</option>
                  <option value="title" ${sl.sortBy === 'title' ? 'selected' : ''}>Sort: Title</option>
                  <option value="author" ${sl.sortBy === 'author' ? 'selected' : ''}>Sort: Author</option>
                  <option value="year" ${sl.sortBy === 'year' ? 'selected' : ''}>Sort: Year</option>
                  <option value="excerpts" ${sl.sortBy === 'excerpts' ? 'selected' : ''}>Sort: Excerpts</option>
                  <option value="media" ${sl.sortBy === 'media' ? 'selected' : ''}>Sort: Media type</option>
                </select>
                <button type="button" class="sl-sort-dir" data-sl-sort-dir="1" title="Toggle sort order" aria-label="Toggle sort order">${sl.sortDir === 'asc' ? '↑' : '↓'}</button>
              </div>

              ${sl.view === 'table' ? `
                <div class="sl-col-picker-wrap">
                  <button type="button" class="sl-btn-quiet is-sm ${sl.tableColPickerOpen ? 'active' : ''}" data-sl-toggle-col-picker="1">Columns</button>
                  ${colPickerHTML}
                </div>
              ` : ''}

              ${hasActiveFilter ? '<button type="button" class="sl-txt-btn" data-sl-reset-filters="1">Reset</button>' : ''}
            </div>
          </div>

          <div class="sl-stage-body">
            ${renderMainContent()}
          </div>
        </main>
      </div>
    `;

    if (typeof hydrateIdbImagesInContainer === 'function') {
      hydrateIdbImagesInContainer(rootEl);
    }
    if (sl.renamingFolderId) {
      const inp = rootEl.querySelector(`[data-sl-rename-folder="${CSS.escape(sl.renamingFolderId)}"]`);
      if (inp) { inp.focus(); inp.select(); }
    }
  }

  // --------------------------------------------------------------------------
  // RESOURCE ADD URL / EDIT METADATA & MULTI-PROJECT ASSOCIATION MODAL
  // --------------------------------------------------------------------------
  let modalState = null; // { mode: 'add-url' | 'edit', sourceId, defaults }

  function closeSourceModal() {
    modalState = null;
    if (modalEl) {
      modalEl.hidden = true;
      modalEl.innerHTML = '';
    }
  }

  function renderSourceModal() {
    if (!modalEl || !modalState) return;
    const isEdit = modalState.mode === 'edit';
    const src = isEdit && typeof getSourceById === 'function' ? getSourceById(modalState.sourceId) : null;
    if (isEdit && !src) { closeSourceModal(); return; }

    const def = modalState.defaults || {};
    const title = isEdit ? src.title : (def.title || '');
    const kind = isEdit ? src.kind : (def.kind || 'website');
    const url = isEdit ? (src.url || '') : (def.url || '');
    const author = isEdit ? (src.author || '') : (def.author || '');
    const year = isEdit ? (src.year || '') : (def.year || '');
    const publisher = isEdit ? (src.publisher || '') : (def.publisher || '');
    const folderId = isEdit ? (src.folderId || '') : (def.folderId || sl.folderId || '');
    const tagsStr = isEdit ? (src.tags || []).join(', ') : '';
    const notes = isEdit ? (src.notes || src.description || '') : '';
    const contentText = isEdit ? (src.contentText || '') : '';
    const coverColor = isEdit ? (src.coverColor || '#1e3a5f') : (typeof pickSourceCoverColor === 'function' ? pickSourceCoverColor(title || url) : '#1e3a5f');
    const linkedIds = new Set(isEdit ? (src.projectIds || []) : (Array.isArray(def.projectIds) ? def.projectIds : []));
    const projects = getProjectsList();
    const palettes = (typeof SOURCE_COVER_PALETTES !== 'undefined' && Array.isArray(SOURCE_COVER_PALETTES))
      ? SOURCE_COVER_PALETTES
      : ['#1e3a5f', '#2d4a3e', '#5c2d3c', '#4a3b5c', '#5b4636', '#2c3e50', '#3d4f3d', '#334155'];

    modalEl.innerHTML = `
      <div class="sl-modal-backdrop" data-slm-close="1"></div>
      <div class="sl-modal-card">
        <div class="sl-modal-head">
          <h2 class="sl-modal-title">${isEdit ? 'Resource Details' : 'Add Website, Video or External Resource'}</h2>
          <button type="button" class="sl-modal-x" data-slm-close="1" aria-label="Close">×</button>
        </div>
        <form id="sl-modal-form" class="sl-modal-form">
          <div class="sl-form-row">
            <label class="sl-form-label" for="slm-url">URL ${isEdit ? '(optional)' : ''}</label>
            <input id="slm-url" name="url" type="url" class="sl-form-input" value="${esc(url)}" placeholder="https://example.com/article or https://youtube.com/watch?v=…" ${isEdit ? '' : 'autofocus'} />
          </div>
          <div class="sl-form-grid-2">
            <div class="sl-form-row">
              <label class="sl-form-label" for="slm-title">Title</label>
              <input id="slm-title" name="title" type="text" class="sl-form-input" value="${esc(title)}" placeholder="e.g. Campbell Biology, Cell Respiration Lecture" />
            </div>
            <div class="sl-form-row">
              <label class="sl-form-label" for="slm-kind">Media type</label>
              <select id="slm-kind" name="kind" class="sl-form-input">
                <option value="textbook" ${kind === 'textbook' ? 'selected' : ''}>Textbook</option>
                <option value="pdf" ${kind === 'pdf' ? 'selected' : ''}>PDF</option>
                <option value="website" ${kind === 'website' ? 'selected' : ''}>Website / Article</option>
                <option value="video" ${kind === 'video' ? 'selected' : ''}>Video</option>
                <option value="image" ${kind === 'image' ? 'selected' : ''}>Image / Diagram</option>
                <option value="document" ${kind === 'document' ? 'selected' : ''}>Document / Notes</option>
              </select>
            </div>
          </div>
          <div class="sl-form-grid-3">
            <div class="sl-form-row">
              <label class="sl-form-label" for="slm-author">Author / Creator</label>
              <input id="slm-author" name="author" type="text" class="sl-form-input" value="${esc(author)}" placeholder="Author or channel" />
            </div>
            <div class="sl-form-row">
              <label class="sl-form-label" for="slm-year">Year</label>
              <input id="slm-year" name="year" type="text" class="sl-form-input" value="${esc(year)}" placeholder="2026" maxlength="10" />
            </div>
            <div class="sl-form-row">
              <label class="sl-form-label" for="slm-folder">Folder</label>
              <select id="slm-folder" name="folderId" class="sl-form-input">
                <option value="">Unfiled (Root)</option>
                ${renderFolderTreeOptions(null, 0, folderId)}
              </select>
            </div>
          </div>
          <div class="sl-form-grid-2">
            <div class="sl-form-row">
              <label class="sl-form-label" for="slm-publisher">Publisher / Publication</label>
              <input id="slm-publisher" name="publisher" type="text" class="sl-form-input" value="${esc(publisher)}" placeholder="Journal, press, or website" />
            </div>
            <div class="sl-form-row">
              <label class="sl-form-label" for="slm-tags">Hierarchical tags (comma-separated)</label>
              <input id="slm-tags" name="tags" type="text" class="sl-form-input" value="${esc(tagsStr)}" placeholder="Biology/Cell/Mitochondria, Exam" />
            </div>
          </div>

          <div class="sl-form-row">
            <span class="sl-form-label">Associated projects (shared without duplicating files)</span>
            <div class="sl-proj-checks">
              ${projects.length ? projects.map(p => `
                <label class="sl-proj-check">
                  <input type="checkbox" name="projectIds" value="${esc(p.id)}" ${linkedIds.has(p.id) ? 'checked' : ''} />
                  <span>${esc(p.name || 'Workspace')}</span>
                </label>
              `).join('') : '<span class="sl-form-hint">No workspaces created yet.</span>'}
            </div>
          </div>

          <div class="sl-form-row">
            <span class="sl-form-label">Bookshelf cover color</span>
            <div class="sl-cover-swatches">
              ${palettes.map(col => `
                <button type="button" class="sl-cover-sw ${col === coverColor ? 'active' : ''}" data-slm-color="${esc(col)}" style="--sw:${esc(col)};" aria-label="Cover color ${esc(col)}"></button>
              `).join('')}
              <input type="hidden" id="slm-cover-color" name="coverColor" value="${esc(coverColor)}" />
            </div>
          </div>

          <div class="sl-form-row">
            <label class="sl-form-label" for="slm-notes">Notes / Summary</label>
            <textarea id="slm-notes" name="notes" rows="2" class="sl-form-input" placeholder="Key themes, edition notes, or reading goals…">${esc(notes)}</textarea>
          </div>

          ${(!isEdit || src.kind === 'website' || src.kind === 'document' || src.kind === 'video') ? `
            <div class="sl-form-row">
              <label class="sl-form-label" for="slm-content-text">Reader text / Transcript (optional — lets you highlight &amp; excerpt passages)</label>
              <textarea id="slm-content-text" name="contentText" rows="3" class="sl-form-input" placeholder="Paste article text or lecture transcript here…">${esc(contentText)}</textarea>
            </div>
          ` : ''}

          <div class="sl-modal-foot">
            <div class="sl-modal-foot-left">
              ${isEdit ? `
                <button type="button" class="sl-btn-danger" data-slm-delete="${esc(src.id)}">Delete</button>
                <button type="button" class="sl-btn-quiet" data-slm-open-mode="sidebar">Sidebar</button>
                <button type="button" class="sl-btn-quiet" data-slm-open-mode="window">Window</button>
                <button type="button" class="sl-btn-quiet" data-slm-open-mode="full">Full page</button>
              ` : ''}
            </div>
            <div class="sl-modal-foot-right">
              <button type="button" class="sl-btn-quiet" data-slm-close="1">Cancel</button>
              <button type="submit" class="sl-btn-primary">${isEdit ? 'Save changes' : 'Add resource'}</button>
            </div>
          </div>
        </form>
      </div>
    `;
    modalEl.hidden = false;
  }

  function openAddSourceUrlModal(defaults = {}) {
    modalState = { mode: 'add-url', sourceId: null, defaults };
    renderSourceModal();
  }

  function openSourceDetailModal(sourceId) {
    if (!sourceId) return;
    modalState = { mode: 'edit', sourceId, defaults: {} };
    renderSourceModal();
  }

  // Modal event wiring
  modalEl?.addEventListener('click', e => {
    if (e.target.closest('[data-slm-close]')) {
      closeSourceModal();
      return;
    }
    const sw = e.target.closest('[data-slm-color]');
    if (sw) {
      const col = sw.dataset.slmColor;
      const hidden = modalEl.querySelector('#slm-cover-color');
      if (hidden) hidden.value = col;
      modalEl.querySelectorAll('[data-slm-color]').forEach(b => b.classList.toggle('active', b === sw));
      return;
    }
    const delBtn = e.target.closest('[data-slm-delete]');
    if (delBtn) {
      const sid = delBtn.dataset.slmDelete;
      if (typeof deleteSourceRecord === 'function') deleteSourceRecord(sid);
      closeSourceModal();
      renderHomeSourceLibrary();
      if (typeof toast === 'function') toast('Resource removed');
      return;
    }
    const openBtn = e.target.closest('[data-slm-open-mode]');
    if (openBtn && modalState?.sourceId) {
      const sid = modalState.sourceId;
      const mode = openBtn.dataset.slmOpenMode;
      closeSourceModal();
      if (typeof window.openSourceReader === 'function') {
        window.openSourceReader(sid, { displayMode: mode });
      }
    }
  });

  modalEl?.addEventListener('input', e => {
    if (e.target.id === 'slm-url' && modalState?.mode === 'add-url') {
      const rawUrl = e.target.value.trim();
      const kindEl = modalEl.querySelector('#slm-kind');
      const titleEl = modalEl.querySelector('#slm-title');
      if (rawUrl && kindEl && typeof inferSourceKindFromUrl === 'function') {
        kindEl.value = inferSourceKindFromUrl(rawUrl);
      }
      if (rawUrl && titleEl && !titleEl.dataset.userEdited && typeof parseSourceDomain === 'function') {
        const dom = parseSourceDomain(rawUrl);
        if (dom) titleEl.placeholder = dom;
      }
    }
    if (e.target.id === 'slm-title') {
      e.target.dataset.userEdited = '1';
    }
  });

  modalEl?.addEventListener('submit', e => {
    if (e.target.id !== 'sl-modal-form' || !modalState) return;
    e.preventDefault();
    const form = e.target;
    const fd = new FormData(form);
    const url = String(fd.get('url') || '').trim();
    const rawTitle = String(fd.get('title') || '').trim();
    const kind = String(fd.get('kind') || 'website');
    const author = String(fd.get('author') || '').trim();
    const year = String(fd.get('year') || '').trim();
    const publisher = String(fd.get('publisher') || '').trim();
    const folderId = String(fd.get('folderId') || '');
    const coverColor = String(fd.get('coverColor') || '#1e3a5f');
    const notes = String(fd.get('notes') || '').trim();
    const contentText = fd.has('contentText') ? String(fd.get('contentText') || '') : undefined;
    const tags = String(fd.get('tags') || '').split(',').map(s => s.trim()).filter(Boolean);
    const projectIds = fd.getAll('projectIds').map(String).filter(Boolean);

    if (modalState.mode === 'add-url') {
      if (!url && !rawTitle && !contentText) {
        if (typeof toast === 'function') toast('Enter a URL or title to add a resource');
        return;
      }
      const created = typeof createExternalSource === 'function'
        ? createExternalSource({
            url,
            title: rawTitle || (typeof parseSourceDomain === 'function' ? parseSourceDomain(url) : '') || 'Untitled Resource',
            kind,
            author,
            year,
            publisher,
            folderId,
            projectIds,
            tags,
            notes,
            description: notes,
            contentText: contentText || '',
            coverColor,
          })
        : null;
      closeSourceModal();
      renderHomeSourceLibrary();
      if (created && typeof toast === 'function') toast(`Added “${created.title}”`);
    } else if (modalState.mode === 'edit' && modalState.sourceId) {
      const patch = {
        url,
        domain: typeof parseSourceDomain === 'function' ? parseSourceDomain(url) : '',
        title: rawTitle || 'Untitled Resource',
        kind,
        author,
        year,
        publisher,
        folderId,
        projectIds,
        tags,
        notes,
        description: notes,
        coverColor,
      };
      if (contentText !== undefined) patch.contentText = contentText;
      if (typeof updateSourceMeta === 'function') updateSourceMeta(modalState.sourceId, patch);
      closeSourceModal();
      renderHomeSourceLibrary();
      if (typeof window.refreshSourceReaderUI === 'function') window.refreshSourceReaderUI();
      if (typeof toast === 'function') toast('Resource updated');
    }
  });

  // --------------------------------------------------------------------------
  // MAIN VIEW EVENT WIRING
  // --------------------------------------------------------------------------
  rootEl.addEventListener('click', async e => {
    if (e.target.closest('.sl-rail-rename-input')) {
      e.stopPropagation();
      return;
    }

    const viewBtn = e.target.closest('[data-sl-view]');
    if (viewBtn) {
      sl.view = viewBtn.dataset.slView || 'folders';
      sl.tableColPickerOpen = false;
      renderHomeSourceLibrary();
      return;
    }

    if (e.target.closest('[data-sl-clear-scope]')) {
      sl.folderId = '';
      sl.projectId = '';
      sl.tagPath = '';
      renderHomeSourceLibrary();
      return;
    }

    if (e.target.closest('[data-sl-reset-filters]')) {
      sl.query = '';
      sl.kind = 'all';
      sl.tagPath = '';
      sl.projectId = '';
      sl.groupBy = 'none';
      renderHomeSourceLibrary();
      return;
    }

    const toggleFld = e.target.closest('[data-sl-toggle-folder]');
    if (toggleFld) {
      e.stopPropagation();
      const fid = toggleFld.dataset.slToggleFolder;
      if (sl.collapsedFolders.has(fid)) sl.collapsedFolders.delete(fid);
      else sl.collapsedFolders.add(fid);
      renderHomeSourceLibrary();
      return;
    }

    const fldAct = e.target.closest('[data-sl-folder-act]');
    if (fldAct) {
      e.stopPropagation();
      const act = fldAct.dataset.slFolderAct;
      const fid = fldAct.dataset.slFolderId || null;
      if ((act === 'new-root' || act === 'new-sub' || act === 'new-sub-cur') && typeof createSourceFolder === 'function') {
        const parentId = act === 'new-root' ? null : (act === 'new-sub-cur' ? (sl.folderId || null) : fid);
        const created = createSourceFolder('New Folder', parentId);
        if (created) {
          if (parentId) sl.collapsedFolders.delete(parentId);
          sl.renamingFolderId = created.id;
          renderHomeSourceLibrary();
        }
      } else if (act === 'rename' && fid) {
        sl.renamingFolderId = fid;
        renderHomeSourceLibrary();
      } else if (act === 'delete' && fid && typeof deleteSourceFolder === 'function') {
        deleteSourceFolder(fid);
        if (sl.folderId === fid) sl.folderId = '';
        renderHomeSourceLibrary();
      }
      return;
    }

    const pickFld = e.target.closest('[data-sl-pick-folder]');
    if (pickFld) {
      sl.folderId = pickFld.dataset.slPickFolder || '';
      sl.projectId = '';
      renderHomeSourceLibrary();
      return;
    }

    const pickProj = e.target.closest('[data-sl-pick-project]');
    if (pickProj) {
      const next = pickProj.dataset.slPickProject || '';
      sl.projectId = sl.projectId === next ? '' : next;
      renderHomeSourceLibrary();
      return;
    }

    const pickTag = e.target.closest('[data-sl-pick-tag]');
    if (pickTag) {
      const next = pickTag.dataset.slPickTag || '';
      sl.tagPath = sl.tagPath === next ? '' : next;
      renderHomeSourceLibrary();
      return;
    }

    const actBtn = e.target.closest('[data-sl-act]');
    if (actBtn) {
      const act = actBtn.dataset.slAct;
      if (act === 'upload') {
        const inp = ensureUploadInput();
        inp.value = '';
        inp.click();
      } else if (act === 'add-url') {
        openAddSourceUrlModal({
          folderId: sl.folderId || '',
          projectIds: (sl.projectId && sl.projectId !== '__unassigned__') ? [sl.projectId] : [],
        });
      } else if (act === 'sample' && typeof window.openSampleSource === 'function') {
        await window.openSampleSource({
          folderId: sl.folderId || '',
          projectIds: (sl.projectId && sl.projectId !== '__unassigned__') ? [sl.projectId] : [],
          openAfter: false,
        });
        renderHomeSourceLibrary();
      }
      return;
    }

    if (e.target.closest('[data-sl-sort-dir]')) {
      sl.sortDir = sl.sortDir === 'asc' ? 'desc' : 'asc';
      renderHomeSourceLibrary();
      return;
    }

    const sortCol = e.target.closest('[data-sl-sort-col]');
    if (sortCol) {
      const map = { title: 'title', kind: 'media', author: 'author', year: 'year', excerpts: 'excerpts', added: 'recent' };
      const target = map[sortCol.dataset.slSortCol] || 'title';
      if (sl.sortBy === target) sl.sortDir = sl.sortDir === 'asc' ? 'desc' : 'asc';
      else { sl.sortBy = target; sl.sortDir = (target === 'recent' || target === 'excerpts' || target === 'year') ? 'desc' : 'asc'; }
      renderHomeSourceLibrary();
      return;
    }

    if (e.target.closest('[data-sl-toggle-col-picker]')) {
      sl.tableColPickerOpen = !sl.tableColPickerOpen;
      renderHomeSourceLibrary();
      return;
    }

    const toggleLinkPicker = e.target.closest('[data-sl-toggle-link-picker]');
    if (toggleLinkPicker) {
      const pid = toggleLinkPicker.dataset.slToggleLinkPicker;
      sl.linkProjectPickerId = sl.linkProjectPickerId === pid ? '' : pid;
      renderHomeSourceLibrary();
      return;
    }

    const linkSrcBtn = e.target.closest('[data-sl-link-source]');
    if (linkSrcBtn) {
      const sid = linkSrcBtn.dataset.slLinkSource;
      const pid = linkSrcBtn.dataset.slLinkProject;
      if (typeof associateSourceWithProject === 'function') associateSourceWithProject(sid, pid);
      renderHomeSourceLibrary();
      if (typeof toast === 'function') toast('Linked resource to project');
      return;
    }

    const unlinkBtn = e.target.closest('[data-sl-unlink-proj]');
    if (unlinkBtn) {
      e.stopPropagation();
      const pid = unlinkBtn.dataset.slUnlinkProj;
      const sid = unlinkBtn.dataset.slSourceId;
      if (typeof dissociateSourceFromProject === 'function') dissociateSourceFromProject(sid, pid);
      renderHomeSourceLibrary();
      if (typeof toast === 'function') toast('Unlinked from project');
      return;
    }

    const placeBtn = e.target.closest('[data-sl-place-canvas]');
    if (placeBtn) {
      e.stopPropagation();
      const sid = placeBtn.dataset.slPlaceCanvas;
      if (sid && typeof window.placeSourceOnCanvas === 'function') {
        if (typeof window.closeStudioHome === 'function') window.closeStudioHome();
        window.placeSourceOnCanvas(sid);
      }
      return;
    }

    const editBtn = e.target.closest('[data-sl-edit]');
    if (editBtn) {
      e.stopPropagation();
      openSourceDetailModal(editBtn.dataset.slEdit);
      return;
    }

    const openBtn = e.target.closest('[data-sl-open]');
    if (openBtn) {
      const sid = openBtn.dataset.slOpen;
      const mode = openBtn.dataset.slMode || 'window';
      if (sid && typeof window.openSourceReader === 'function') {
        if (mode === 'sidebar' && typeof window.closeStudioHome === 'function') {
          window.closeStudioHome();
        }
        await window.openSourceReader(sid, { displayMode: mode });
      }
    }
  });

  rootEl.addEventListener('change', e => {
    if (e.target.matches('[data-sl-filter-kind]')) {
      sl.kind = e.target.value || 'all';
      renderHomeSourceLibrary();
    } else if (e.target.matches('[data-sl-group-by]')) {
      sl.groupBy = e.target.value || 'none';
      renderHomeSourceLibrary();
    } else if (e.target.matches('[data-sl-sort-by]')) {
      sl.sortBy = e.target.value || 'recent';
      sl.sortDir = (sl.sortBy === 'recent' || sl.sortBy === 'excerpts' || sl.sortBy === 'year') ? 'desc' : 'asc';
      renderHomeSourceLibrary();
    } else if (e.target.matches('[data-sl-toggle-col]')) {
      const k = e.target.dataset.slToggleCol;
      sl.tableCols[k] = e.target.checked;
      renderHomeSourceLibrary();
    }
  });

  rootEl.addEventListener('input', e => {
    if (e.target.matches('[data-sl-search]')) {
      sl.query = e.target.value || '';
      const pos = e.target.selectionStart;
      renderHomeSourceLibrary();
      const fresh = rootEl.querySelector('[data-sl-search]');
      if (fresh) {
        fresh.focus();
        try { fresh.setSelectionRange(pos, pos); } catch (_) {}
      }
    }
  });

  // Inline folder rename
  rootEl.addEventListener('keydown', e => {
    const ren = e.target.closest('[data-sl-rename-folder]');
    if (!ren) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      const fid = ren.dataset.slRenameFolder;
      const val = ren.value;
      sl.renamingFolderId = null;
      if (typeof renameSourceFolder === 'function') renameSourceFolder(fid, val);
      renderHomeSourceLibrary();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      sl.renamingFolderId = null;
      renderHomeSourceLibrary();
    }
  });

  rootEl.addEventListener('focusout', e => {
    const ren = e.target.closest('[data-sl-rename-folder]');
    if (!ren) return;
    const fid = ren.dataset.slRenameFolder;
    if (sl.renamingFolderId === fid) {
      const val = ren.value;
      sl.renamingFolderId = null;
      if (typeof renameSourceFolder === 'function') renameSourceFolder(fid, val);
      renderHomeSourceLibrary();
    }
  });

  // Drag & drop sources onto folders
  rootEl.addEventListener('dragstart', e => {
    const card = e.target.closest('[data-sl-source-card]');
    if (!card) return;
    sl.dragSourceId = card.dataset.slSourceCard || '';
    e.dataTransfer?.setData('text/plain', sl.dragSourceId);
    card.classList.add('is-dragging');
  });
  rootEl.addEventListener('dragend', () => {
    sl.dragSourceId = '';
    rootEl.querySelectorAll('.is-dragging, .is-sl-drop-over').forEach(el => {
      el.classList.remove('is-dragging', 'is-sl-drop-over');
    });
  });
  rootEl.addEventListener('dragover', e => {
    if (!sl.dragSourceId) return;
    const target = e.target.closest('[data-sl-drop-folder]');
    if (!target) return;
    e.preventDefault();
    rootEl.querySelectorAll('.is-sl-drop-over').forEach(el => { if (el !== target) el.classList.remove('is-sl-drop-over'); });
    target.classList.add('is-sl-drop-over');
  });
  rootEl.addEventListener('drop', e => {
    if (!sl.dragSourceId) return;
    const target = e.target.closest('[data-sl-drop-folder]');
    if (!target) return;
    e.preventDefault();
    const fid = target.dataset.slDropFolder || '';
    if (typeof moveSourceToFolder === 'function') {
      moveSourceToFolder(sl.dragSourceId, fid);
      if (typeof toast === 'function') toast(fid ? 'Moved resource to folder' : 'Moved resource to root');
    }
    sl.dragSourceId = '';
    rootEl.querySelectorAll('.is-sl-drop-over').forEach(el => el.classList.remove('is-sl-drop-over'));
    renderHomeSourceLibrary();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modalEl && !modalEl.hidden) {
      e.stopPropagation();
      closeSourceModal();
    }
  });

  window.addEventListener('dimensionelle:sources-changed', () => {
    if (!rootEl.hidden) renderHomeSourceLibrary();
  });

  window.renderHomeSourceLibrary = renderHomeSourceLibrary;
  window.openAddSourceUrlModal = openAddSourceUrlModal;
  window.openSourceDetailModal = openSourceDetailModal;
})();
