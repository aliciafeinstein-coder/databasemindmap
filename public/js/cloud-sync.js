import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  setPersistence,
  browserLocalPersistence,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const ALLOWED_STATE_KEYS = new Set([
  'meta',
  'datablocks',
  'templates',
  'fonts',
  'palette_studio',
  'media_catalog',
  'global_shelf',
]);

let app = null;
let auth = null;
let db = null;
let googleProvider = null;
let currentUser = null;
let authReady = false;
let isHydrating = false;
let quotaPaused = false;
let initPromise = null;

const knownCloudWorkspaces = new Set();
const knownCloudBundles = new Set();
const lastSyncedHashes = new Map();
const pendingWorkspaceIds = new Set();
const pendingBundleKeys = new Set();
let flushTimer = null;

function bridge() {
  return window.__mindspaceStateBridge || null;
}

function showToast(msg, opts) {
  const b = bridge();
  if (b && typeof b.notifyToast === 'function') {
    b.notifyToast(msg, opts);
  }
}

function toSafeDocId(raw, fallback = 'ws_default') {
  const cleaned = String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return VALID_ID_RE.test(cleaned) ? cleaned : fallback;
}

function handleFirestoreError(error, operationType, path) {
  const errMsg = error instanceof Error ? error.message : String(error);
  const errInfo = {
    error: errMsg,
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: (auth?.currentUser?.providerData || []).map((provider) => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL,
      })),
    },
    operationType,
    path,
  };
  if (
    /quota exceeded|resource-exhausted/i.test(errMsg) &&
    !quotaPaused
  ) {
    quotaPaused = true;
    showToast('Cloud backup daily quota reached — local saves stay active until midnight PT.');
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isPlainObject(val) {
  if (!val || typeof val !== 'object') return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

function encodeForFirestore(val, inArray = false, stripLargeDataUrls = false) {
  if (val === undefined || typeof val === 'function' || typeof val === 'symbol') {
    return inArray ? null : undefined;
  }
  if (val === null) return null;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string') {
    if (stripLargeDataUrls && val.startsWith('data:') && val.length > 32768) {
      return '';
    }
    return val;
  }
  if (Array.isArray(val)) {
    const outArr = [];
    for (let i = 0; i < val.length; i += 1) {
      const item = encodeForFirestore(val[i], true, stripLargeDataUrls);
      outArr.push(item === undefined ? null : item);
    }
    return inArray ? { __lsArr: outArr } : outArr;
  }
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'object') {
    const outObj = {};
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i += 1) {
      const k = keys[i];
      if (!k) continue;
      const encoded = encodeForFirestore(val[k], false, stripLargeDataUrls);
      if (encoded !== undefined) {
        outObj[k] = encoded;
      }
    }
    return outObj;
  }
  return String(val);
}

function decodeFromFirestore(val) {
  if (val === null || val === undefined || typeof val !== 'object') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => decodeFromFirestore(item));
  }
  if (isPlainObject(val) && Object.keys(val).length === 1 && Array.isArray(val.__lsArr)) {
    return val.__lsArr.map((item) => decodeFromFirestore(item));
  }
  const out = {};
  const keys = Object.keys(val);
  for (let i = 0; i < keys.length; i += 1) {
    const k = keys[i];
    out[k] = decodeFromFirestore(val[k]);
  }
  return out;
}

function fastContentHash(obj) {
  try {
    return JSON.stringify(obj);
  } catch {
    return String(Date.now());
  }
}

function buildWorkspacePayload(mapObj, uid) {
  const safeId = toSafeDocId(mapObj.id, 'ws_' + Date.now());
  if (mapObj.id !== safeId) {
    const lib = bridge()?.getLibrary?.();
    if (lib && lib.activeId === mapObj.id) lib.activeId = safeId;
    mapObj.id = safeId;
  }
  const mode = ['mindmap', 'freeform', 'page'].includes(mapObj.mode) ? mapObj.mode : 'mindmap';
  const name = String(mapObj.name || 'Untitled').slice(0, 160);
  const clientUpdatedAt = Math.max(0, Number(mapObj.updatedAt) || Date.now());

  const makeEncoded = (stripLarge) => ({
    id: safeId,
    ownerId: uid,
    name,
    mode,
    clientUpdatedAt,
    settings: encodeForFirestore(mapObj.settings || {}, false, stripLarge),
    nodes: encodeForFirestore(Array.isArray(mapObj.nodes) ? mapObj.nodes.slice(0, 2500) : [], false, stripLarge),
    stashFolders: encodeForFirestore(Array.isArray(mapObj.stashFolders) ? mapObj.stashFolders.slice(0, 300) : [], false, stripLarge),
    stashItems: encodeForFirestore(Array.isArray(mapObj.stashItems) ? mapObj.stashItems.slice(0, 800) : [], false, stripLarge),
    projectLibraryFolders: encodeForFirestore(Array.isArray(mapObj.projectLibraryFolders) ? mapObj.projectLibraryFolders.slice(0, 300) : [], false, stripLarge),
    projectLibraryItems: encodeForFirestore(Array.isArray(mapObj.projectLibraryItems) ? mapObj.projectLibraryItems.slice(0, 800) : [], false, stripLarge),
  });

  let payload = makeEncoded(false);
  let serialized = fastContentHash(payload);
  if (serialized.length > 860000) {
    payload = makeEncoded(true);
    serialized = fastContentHash(payload);
  }
  if (serialized.length > 940000) {
    payload.stashItems = [];
    payload.projectLibraryItems = [];
    serialized = fastContentHash(payload);
  }
  return { safeId, payload, hash: serialized };
}

function readBundleRaw(key) {
  const b = bridge();
  if (!b) return null;
  switch (key) {
    case 'meta': {
      const lib = b.getLibrary();
      return {
        activeId: lib?.activeId || 'map_sample',
        mapOrder: Array.isArray(lib?.maps) ? lib.maps.map((m) => m.id) : [],
      };
    }
    case 'datablocks':
      return b.getDataBlocksData?.() || null;
    case 'templates':
      return b.getTemplatesData?.() || null;
    case 'media_catalog':
      return b.getMediaCatalogData?.() || null;
    case 'global_shelf':
      return b.getGlobalShelfData?.() || null;
    case 'fonts':
      return typeof window.__getFontLibData === 'function' ? window.__getFontLibData() : null;
    case 'palette_studio':
      return typeof window.__getStudioData === 'function' ? window.__getStudioData() : null;
    default:
      return null;
  }
}

function buildBundlePayload(key, rawObj, uid) {
  if (!ALLOWED_STATE_KEYS.has(key) || !rawObj || typeof rawObj !== 'object') return null;
  const clientUpdatedAt = Math.max(0, Number(rawObj.updatedAt) || Date.now());
  let payloadMap = encodeForFirestore(rawObj, false, false);
  let hash = fastContentHash({ key, payload: payloadMap });
  if (hash.length > 860000) {
    payloadMap = encodeForFirestore(rawObj, false, true);
    hash = fastContentHash({ key, payload: payloadMap });
  }
  if (!isPlainObject(payloadMap)) payloadMap = {};
  return {
    docData: {
      key,
      ownerId: uid,
      clientUpdatedAt,
      payload: payloadMap,
    },
    hash,
  };
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

async function ensureUserProfileDoc(user) {
  if (!db || !user || !user.uid || !user.emailVerified) return;
  const uid = user.uid;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const profileFields = {};
  if (typeof user.displayName === 'string' && user.displayName.trim()) {
    profileFields.displayName = user.displayName.trim().slice(0, 120);
  }
  if (typeof user.email === 'string' && user.email.trim()) {
    profileFields.email = user.email.trim().slice(0, 254);
  }
  if (typeof user.photoURL === 'string' && user.photoURL.trim()) {
    profileFields.photoURL = user.photoURL.trim().slice(0, 512);
  }

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid,
        ...profileFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  const prev = snap.data() || {};
  const updates = {};
  let changed = false;
  if (profileFields.displayName && profileFields.displayName !== prev.displayName) {
    updates.displayName = profileFields.displayName;
    changed = true;
  }
  if (profileFields.email && profileFields.email !== prev.email) {
    updates.email = profileFields.email;
    changed = true;
  }
  if (profileFields.photoURL && profileFields.photoURL !== prev.photoURL) {
    updates.photoURL = profileFields.photoURL;
    changed = true;
  }
  if (changed) {
    updates.updatedAt = serverTimestamp();
    try {
      await updateDoc(ref, updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

async function writeWorkspaceToCloud(mapObj) {
  if (!db || !currentUser || !currentUser.emailVerified || quotaPaused || !mapObj) return;
  const uid = currentUser.uid;
  const { safeId, payload, hash } = buildWorkspacePayload(mapObj, uid);
  const hashKey = `ws:${safeId}`;
  if (lastSyncedHashes.get(hashKey) === hash) return;

  const path = `users/${uid}/workspaces/${safeId}`;
  const ref = doc(db, 'users', uid, 'workspaces', safeId);

  if (knownCloudWorkspaces.has(safeId)) {
    try {
      await updateDoc(ref, {
        name: payload.name,
        mode: payload.mode,
        clientUpdatedAt: payload.clientUpdatedAt,
        settings: payload.settings,
        nodes: payload.nodes,
        stashFolders: payload.stashFolders,
        stashItems: payload.stashItems,
        projectLibraryFolders: payload.projectLibraryFolders,
        projectLibraryItems: payload.projectLibraryItems,
        updatedAt: serverTimestamp(),
      });
      lastSyncedHashes.set(hashKey, hash);
      return;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (!/not-found|no document to update/i.test(msg)) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
      knownCloudWorkspaces.delete(safeId);
    }
  }

  try {
    await setDoc(ref, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    knownCloudWorkspaces.add(safeId);
    lastSyncedHashes.set(hashKey, hash);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function writeBundleToCloud(key) {
  if (!db || !currentUser || !currentUser.emailVerified || quotaPaused || !ALLOWED_STATE_KEYS.has(key)) return;
  const rawObj = readBundleRaw(key);
  if (!rawObj) return;
  const uid = currentUser.uid;
  const built = buildBundlePayload(key, rawObj, uid);
  if (!built) return;
  const { docData, hash } = built;
  const hashKey = `state:${key}`;
  // Compare stable content without timestamp-only churn for meta/datablocks
  if (lastSyncedHashes.get(hashKey) === hash) return;

  const path = `users/${uid}/state/${key}`;
  const ref = doc(db, 'users', uid, 'state', key);

  if (knownCloudBundles.has(key)) {
    try {
      await updateDoc(ref, {
        clientUpdatedAt: docData.clientUpdatedAt,
        payload: docData.payload,
        updatedAt: serverTimestamp(),
      });
      lastSyncedHashes.set(hashKey, hash);
      return;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (!/not-found|no document to update/i.test(msg)) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
      knownCloudBundles.delete(key);
    }
  }

  try {
    await setDoc(ref, {
      ...docData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    knownCloudBundles.add(key);
    lastSyncedHashes.set(hashKey, hash);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function flushPendingSync() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!currentUser || !currentUser.emailVerified || !db || quotaPaused || isHydrating) return;

  if (typeof window.__flushActiveInlineEditsToModel === 'function') {
    window.__flushActiveInlineEditsToModel();
  }
  const b = bridge();
  const lib = b?.getLibrary?.();

  const wsIds = Array.from(pendingWorkspaceIds);
  pendingWorkspaceIds.clear();
  for (const id of wsIds) {
    const m = lib?.maps?.find((item) => item.id === id);
    if (m) {
      try {
        await writeWorkspaceToCloud(m);
      } catch (_) {}
    }
  }

  const bundleKeys = Array.from(pendingBundleKeys);
  pendingBundleKeys.clear();
  for (const key of bundleKeys) {
    try {
      await writeBundleToCloud(key);
    } catch (_) {}
  }
}

function scheduleFlush() {
  if (!currentUser || !currentUser.emailVerified || isHydrating || quotaPaused) return;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushPendingSync().catch(() => {});
  }, 1150);
}

function isNonEmptyDataBlocks(d) {
  return Boolean(
    d &&
      ((Array.isArray(d.databases) && d.databases.length > 0) ||
        (Array.isArray(d.unnamedGroups) && d.unnamedGroups.length > 0) ||
        (Array.isArray(d.unplacedRecords) && d.unplacedRecords.length > 0))
  );
}

function isNonEmptyTemplates(t) {
  return Boolean(t && Array.isArray(t.items) && t.items.length > 0);
}

function isNonEmptyFonts(f) {
  return Boolean(
    f &&
      ((Array.isArray(f.favorites) && f.favorites.length > 0) ||
        (Array.isArray(f.saved) && f.saved.length > 0) ||
        (Array.isArray(f.custom) && f.custom.length > 0))
  );
}

function isNonEmptyMediaCatalog(m) {
  return Boolean(m && Array.isArray(m.items) && m.items.length > 0);
}

function isNonEmptyGlobalShelf(g) {
  return Boolean(g && Array.isArray(g.items) && g.items.length > 0);
}

function isNonEmptyPaletteStudio(s) {
  return Boolean(s && Array.isArray(s.customPalettes) && s.customPalettes.length > 0);
}

async function hydrateUserFromCloud(user) {
  const b = bridge();
  if (!b || !db || !user || !user.uid || !user.emailVerified) return;
  const uid = user.uid;
  isHydrating = true;
  knownCloudWorkspaces.clear();
  knownCloudBundles.clear();
  lastSyncedHashes.clear();
  pendingWorkspaceIds.clear();
  pendingBundleKeys.clear();

  try {
    await ensureUserProfileDoc(user);

    const wsPath = `users/${uid}/workspaces`;
    let wsSnap;
    try {
      wsSnap = await getDocs(query(collection(db, wsPath), where('ownerId', '==', uid), limit(100)));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, wsPath);
    }

    const statePath = `users/${uid}/state`;
    let stateSnap;
    try {
      stateSnap = await getDocs(query(collection(db, statePath), where('ownerId', '==', uid), limit(20)));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, statePath);
    }

    const cloudMaps = [];
    for (const d of wsSnap.docs) {
      knownCloudWorkspaces.add(d.id);
      const raw = decodeFromFirestore(d.data());
      const norm = b.normalizeWorkspaceMapRecord({
        id: d.id,
        name: raw.name,
        mode: raw.mode,
        updatedAt: Number(raw.clientUpdatedAt) || Date.now(),
        settings: raw.settings,
        nodes: raw.nodes,
        stashFolders: raw.stashFolders,
        stashItems: raw.stashItems,
        projectLibraryFolders: raw.projectLibraryFolders,
        projectLibraryItems: raw.projectLibraryItems,
      });
      if (norm) {
        cloudMaps.push(norm);
        const { hash } = buildWorkspacePayload(norm, uid);
        lastSyncedHashes.set(`ws:${norm.id}`, hash);
      }
    }

    const cloudBundles = new Map();
    for (const d of stateSnap.docs) {
      if (!ALLOWED_STATE_KEYS.has(d.id)) continue;
      knownCloudBundles.add(d.id);
      const raw = decodeFromFirestore(d.data());
      if (raw && raw.payload && typeof raw.payload === 'object') {
        cloudBundles.set(d.id, {
          updatedAt: Number(raw.clientUpdatedAt) || 0,
          payload: raw.payload,
        });
        const built = buildBundlePayload(d.id, raw.payload, uid);
        if (built) lastSyncedHashes.set(`state:${d.id}`, built.hash);
      }
    }

    // Flush any live DOM draft before comparing local state
    if (typeof window.__flushActiveInlineEditsToModel === 'function') {
      window.__flushActiveInlineEditsToModel();
    }
    const localLib = b.getLibrary();
    const localUntouched = b.isUntouchedSampleLibrary();
    const cloudMeta = cloudBundles.get('meta')?.payload || null;

    let finalMaps = [];
    let nextActiveId = localLib.activeId;
    const mapsNeedingPush = [];

    if (!cloudMaps.length) {
      finalMaps = Array.isArray(localLib.maps) ? localLib.maps : [];
      mapsNeedingPush.push(...finalMaps);
    } else if (localUntouched) {
      finalMaps = cloudMaps;
      if (cloudMeta?.activeId && finalMaps.some((m) => m.id === cloudMeta.activeId)) {
        nextActiveId = cloudMeta.activeId;
      } else {
        nextActiveId = finalMaps[0].id;
      }
    } else {
      const mergedById = new Map();
      for (const cm of cloudMaps) {
        mergedById.set(cm.id, { map: cm, source: 'cloud' });
      }
      for (const lm of localLib.maps || []) {
        const safeId = toSafeDocId(lm.id, lm.id);
        const existing = mergedById.get(safeId);
        if (!existing) {
          mergedById.set(safeId, { map: { ...lm, id: safeId }, source: 'local' });
          mapsNeedingPush.push(lm);
        } else if ((Number(lm.updatedAt) || 0) > (Number(existing.map.updatedAt) || 0) + 500) {
          mergedById.set(safeId, { map: { ...lm, id: safeId }, source: 'local' });
          mapsNeedingPush.push(lm);
        }
      }
      finalMaps = Array.from(mergedById.values()).map((x) => x.map);
      if (cloudMeta?.activeId && localUntouched && finalMaps.some((m) => m.id === cloudMeta.activeId)) {
        nextActiveId = cloudMeta.activeId;
      } else if (!finalMaps.some((m) => m.id === nextActiveId)) {
        nextActiveId = finalMaps[0]?.id || 'map_sample';
      }
    }

    // Preserve cloud order if available
    if (Array.isArray(cloudMeta?.mapOrder) && cloudMeta.mapOrder.length && finalMaps.length > 1) {
      const orderRank = new Map(cloudMeta.mapOrder.map((id, idx) => [id, idx]));
      finalMaps.sort((a, b2) => {
        const ra = orderRank.has(a.id) ? orderRank.get(a.id) : 10000;
        const rb = orderRank.has(b2.id) ? orderRank.get(b2.id) : 10000;
        return ra - rb;
      });
    }

    if (finalMaps.length) {
      b.applyLibrary({ activeId: nextActiveId, maps: finalMaps }, { silent: true });
    }

    // Sync shared state partitions (templates, datablocks, media_catalog, fonts, palette_studio)
    const bundlesToPush = [];
    const syncPartition = (key, getLocal, applyLocal, isNonEmptyFn) => {
      const localData = getLocal?.() || null;
      const cloudEntry = cloudBundles.get(key);
      if (!cloudEntry) {
        if (isNonEmptyFn(localData)) bundlesToPush.push(key);
        return;
      }
      const localHas = isNonEmptyFn(localData);
      const cloudHas = isNonEmptyFn(cloudEntry.payload);
      const localTs = Number(localData?.updatedAt) || 0;
      const cloudTs = Number(cloudEntry.updatedAt) || 0;
      if (!localHas && cloudHas) {
        applyLocal?.(cloudEntry.payload);
      } else if (cloudTs > localTs && cloudHas) {
        applyLocal?.(cloudEntry.payload);
      } else if (localHas && (!cloudHas || localTs > cloudTs)) {
        bundlesToPush.push(key);
      }
    };

    syncPartition('datablocks', () => b.getDataBlocksData(), (d) => b.applyDataBlocksData(d), isNonEmptyDataBlocks);
    syncPartition('templates', () => b.getTemplatesData(), (d) => b.applyTemplatesData(d), isNonEmptyTemplates);
    syncPartition('media_catalog', () => b.getMediaCatalogData(), (d) => b.applyMediaCatalogData(d), isNonEmptyMediaCatalog);
    syncPartition('global_shelf', () => b.getGlobalShelfData(), (d) => b.applyGlobalShelfData(d), isNonEmptyGlobalShelf);
    syncPartition('fonts', () => window.__getFontLibData?.(), (d) => window.__applyFontLibData?.(d), isNonEmptyFonts);
    syncPartition('palette_studio', () => window.__getStudioData?.(), (d) => window.__applyStudioData?.(d), isNonEmptyPaletteStudio);

    if (typeof b.applyLibrary === 'function') {
      b.applyLibrary({ activeId: nextActiveId, maps: finalMaps }, { silent: false });
    }

    isHydrating = false;

    for (const m of mapsNeedingPush) {
      await writeWorkspaceToCloud(m);
    }
    if (!cloudMeta || mapsNeedingPush.length > 0) {
      await writeBundleToCloud('meta');
    }
    for (const key of bundlesToPush) {
      await writeBundleToCloud(key);
    }
  } catch (_) {
    isHydrating = false;
  } finally {
    isHydrating = false;
  }
}

function updateAuthUI() {
  const helpBtn = document.getElementById('btn-help-cloud-auth');
  const helpDesc = document.getElementById('help-cloud-desc');

  const signedIn = Boolean(currentUser);
  const fullName = currentUser?.displayName || currentUser?.email || 'Account';

  if (helpDesc) {
    helpDesc.textContent = signedIn
      ? `Automatic cloud backup active for ${currentUser?.email || fullName}. Also stored locally and exportable as JSON.`
      : 'Saved locally in your browser. Sign in with Google so maps persist across rebuilds and devices.';
  }
  if (helpBtn) {
    helpBtn.textContent = signedIn ? 'Sign out of Google' : 'Sign in with Google';
  }
  if (typeof window !== 'undefined' && typeof window.syncTopToolbarPosition === 'function') {
    window.syncTopToolbarPosition();
  }
}

async function signInWithGoogle() {
  await ensureInitialized();
  if (!auth || !googleProvider) {
    showToast('Cloud sign-in is still initializing — try again in a second.');
    return null;
  }
  try {
    const res = await signInWithPopup(auth, googleProvider);
    if (res?.user) {
      showToast(`Cloud backup connected for ${res.user.email || res.user.displayName || 'Google account'}`);
    }
    return res;
  } catch (err) {
    const code = err && typeof err === 'object' ? err.code : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return null;
    }
    if (code === 'auth/popup-blocked') {
      showToast('Pop-up blocked — please allow pop-ups for Google sign-in.');
      return null;
    }
    showToast('Could not complete Google sign-in.');
    return null;
  }
}

async function signOutUser() {
  await ensureInitialized();
  if (!auth) return;
  try {
    await flushPendingSync();
  } catch (_) {}
  try {
    await signOut(auth);
    knownCloudWorkspaces.clear();
    knownCloudBundles.clear();
    lastSyncedHashes.clear();
    pendingWorkspaceIds.clear();
    pendingBundleKeys.clear();
    quotaPaused = false;
    showToast('Signed out — local saves remain on this browser');
  } catch (_) {}
}

function wireAuthButtons() {
  document.getElementById('btn-help-cloud-auth')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!currentUser) signInWithGoogle();
    else signOutUser();
  });
}

async function ensureInitialized() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      const resp = await fetch('/firebase-applet-config.json', { cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const cfg = await resp.json();
      if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.firestoreDatabaseId) {
        throw new Error('Incomplete Firebase config');
      }
      app = getApps().length ? getApp() : initializeApp(cfg);
      auth = getAuth(app);
      try {
        await setPersistence(auth, browserLocalPersistence);
      } catch (_) {}
      googleProvider = new GoogleAuthProvider();
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      db = getFirestore(app, cfg.firestoreDatabaseId);

      testConnection();

      onAuthStateChanged(auth, async (user) => {
        authReady = true;
        currentUser = user || null;
        quotaPaused = false;
        updateAuthUI();
        if (currentUser && currentUser.emailVerified) {
          await hydrateUserFromCloud(currentUser);
        }
      });
    } catch (err) {
      console.error('Firebase init failed:', err);
    }
  })();
  return initPromise;
}

window.MindspaceCloud = {
  getUser() {
    return currentUser;
  },
  isReady() {
    return authReady;
  },
  signInWithGoogle,
  signOutUser,
  scheduleSyncWorkspace(mapObj) {
    if (!currentUser || !currentUser.emailVerified || isHydrating || !mapObj) return;
    const id = toSafeDocId(mapObj.id, mapObj.id);
    if (!id) return;
    pendingWorkspaceIds.add(id);
    scheduleFlush();
  },
  scheduleSyncMeta() {
    if (!currentUser || !currentUser.emailVerified || isHydrating) return;
    pendingBundleKeys.add('meta');
    scheduleFlush();
  },
  scheduleSyncBundle(key) {
    if (!currentUser || !currentUser.emailVerified || isHydrating || !ALLOWED_STATE_KEYS.has(key)) return;
    pendingBundleKeys.add(key);
    scheduleFlush();
  },
  async deleteWorkspace(workspaceId) {
    if (!db || !currentUser || !currentUser.emailVerified || !workspaceId) return;
    const safeId = toSafeDocId(workspaceId, '');
    if (!safeId) return;
    pendingWorkspaceIds.delete(safeId);
    lastSyncedHashes.delete(`ws:${safeId}`);
    if (!knownCloudWorkspaces.has(safeId)) return;
    const path = `users/${currentUser.uid}/workspaces/${safeId}`;
    try {
      await deleteDoc(doc(db, 'users', currentUser.uid, 'workspaces', safeId));
      knownCloudWorkspaces.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
  flushPendingNow() {
    if (!currentUser || !currentUser.emailVerified || !db || isHydrating) return;
    const lib = bridge()?.getLibrary?.();
    const active = lib?.maps?.find((m) => m.id === lib?.activeId);
    if (active) pendingWorkspaceIds.add(active.id);
    pendingBundleKeys.add('meta');
    flushPendingSync().catch(() => {});
  },
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    wireAuthButtons();
    updateAuthUI();
    ensureInitialized();
  });
} else {
  wireAuthButtons();
  updateAuthUI();
  ensureInitialized();
}
