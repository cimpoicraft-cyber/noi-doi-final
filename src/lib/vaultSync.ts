import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {auth, db, handleFirestoreError, OperationType} from './firebase';
import {VaultItemMetadata} from './mediaVaultCrypto';

export const MAX_VAULT_CLOUD_BYTES = 12 * 1024 * 1024; // 12 MB (< 32 chunks * 400KB)
const CHUNK_RAW_BYTES = 400 * 1024;
const VAULT_SECRET_PREFIX = 'noidoi_vault_sync_secret_v1_';
const VAULT_SYNCED_IDS_PREFIX = 'noidoi_vault_synced_ids_v1_';

export interface CloudVaultHeader {
  id: string;
  authorUid: string;
  ownerSlot: 0 | 1;
  kind: 'photo' | 'video';
  chunkCount: number;
  meta?: VaultItemMetadata;
  thumbBytes?: Uint8Array | null;
  decryptionError?: boolean;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function getLocalVaultSyncSecret(pairCode: string): string {
  if (!pairCode) return '';
  try {
    return localStorage.getItem(`${VAULT_SECRET_PREFIX}${pairCode}`) || '';
  } catch {
    return '';
  }
}

export function setLocalVaultSyncSecret(pairCode: string, secret: string): void {
  if (!pairCode) return;
  try {
    const clean = secret.trim();
    if (!clean) {
      localStorage.removeItem(`${VAULT_SECRET_PREFIX}${pairCode}`);
    } else {
      localStorage.setItem(`${VAULT_SECRET_PREFIX}${pairCode}`, clean);
    }
  } catch {
    // Ignore storage error
  }
}

export function getSyncedVaultIdSet(pairCode: string): Set<string> {
  if (!pairCode) return new Set();
  try {
    const raw = localStorage.getItem(`${VAULT_SYNCED_IDS_PREFIX}${pairCode}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function markVaultIdSynced(pairCode: string, itemId: string): void {
  if (!pairCode || !itemId) return;
  const set = getSyncedVaultIdSet(pairCode);
  set.add(itemId);
  try {
    localStorage.setItem(
      `${VAULT_SYNCED_IDS_PREFIX}${pairCode}`,
      JSON.stringify(Array.from(set))
    );
  } catch {
    // Ignore
  }
}

export function unmarkVaultIdSynced(pairCode: string, itemId: string): void {
  if (!pairCode || !itemId) return;
  const set = getSyncedVaultIdSet(pairCode);
  if (!set.has(itemId)) return;
  set.delete(itemId);
  try {
    localStorage.setItem(
      `${VAULT_SYNCED_IDS_PREFIX}${pairCode}`,
      JSON.stringify(Array.from(set))
    );
  } catch {
    // Ignore
  }
}

export function clearSyncedVaultIds(pairCode: string): void {
  if (!pairCode) return;
  try {
    localStorage.removeItem(`${VAULT_SYNCED_IDS_PREFIX}${pairCode}`);
  } catch {
    // Ignore
  }
}

export async function deriveCoupleVaultKey(
  pairCode: string,
  customSecret?: string
): Promise<CryptoKey> {
  const secretInput = customSecret?.trim()
    ? `VAULT_CUSTOM:${customSecret.trim()}`
    : `VAULT:${pairCode}:noidoi-vault-e2ee-v1`;

  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(secretInput),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(`noidoi-e2ee-vault-salt:${pairCode}`) as unknown as BufferSource,
      iterations: 120000,
      hash: 'SHA-256',
    },
    baseKey,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptBytes(
  key: CryptoKey,
  plain: Uint8Array
): Promise<{ivB64: string; cipherB64: string}> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const buf = await crypto.subtle.encrypt(
    {name: 'AES-GCM', iv: iv as unknown as BufferSource},
    key,
    plain as unknown as BufferSource
  );
  return {
    ivB64: bytesToBase64(iv),
    cipherB64: bytesToBase64(new Uint8Array(buf)),
  };
}

async function decryptBytes(
  key: CryptoKey,
  ivB64: string,
  cipherB64: string
): Promise<Uint8Array> {
  const iv = base64ToBytes(ivB64);
  const cipher = base64ToBytes(cipherB64);
  const plainBuf = await crypto.subtle.decrypt(
    {name: 'AES-GCM', iv: iv as unknown as BufferSource},
    key,
    cipher as unknown as BufferSource
  );
  return new Uint8Array(plainBuf);
}

function sanitizeVaultItemId(id: string): string {
  const clean = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return clean || `mv_${Date.now()}`;
}

export async function pushVaultItemToCloud(
  pairCode: string,
  vaultKey: CryptoKey,
  ownerSlot: 0 | 1,
  record: {
    meta: VaultItemMetadata;
    thumbBytes: Uint8Array | null;
    blobBytes: Uint8Array;
  }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) {
    throw new Error('Autentifică-te și conectează-te la o cameră mai întâi.');
  }
  if (record.meta.visibility !== 'both') return;

  if (record.blobBytes.byteLength > MAX_VAULT_CLOUD_BYTES) {
    throw new Error(
      `„${record.meta.title}” depășește 12 MB pentru sincronizare în cloud (rămâne salvat local).`
    );
  }

  const itemId = sanitizeVaultItemId(record.meta.id);
  const normalizedMeta: VaultItemMetadata = {...record.meta, id: itemId};

  const encMeta = await encryptBytes(
    vaultKey,
    new TextEncoder().encode(JSON.stringify(normalizedMeta))
  );

  // Ensure encrypted thumbnail fits within 240k Firestore cap
  let thumbIv = '';
  let thumbCipher = '';
  if (record.thumbBytes && record.thumbBytes.byteLength > 0) {
    const encThumb = await encryptBytes(vaultKey, record.thumbBytes);
    if (encThumb.cipherB64.length <= 235000) {
      thumbIv = encThumb.ivB64;
      thumbCipher = encThumb.cipherB64;
    }
  }

  const chunkCount = Math.max(
    1,
    Math.ceil(record.blobBytes.byteLength / CHUNK_RAW_BYTES)
  );
  if (chunkCount > 32) {
    throw new Error('Fișierul este prea mare pentru sincronizare (maxim ~12 MB).');
  }

  // Write chunks first so partner never gets an incomplete envelope
  for (let i = 0; i < chunkCount; i++) {
    const slice = record.blobBytes.subarray(
      i * CHUNK_RAW_BYTES,
      (i + 1) * CHUNK_RAW_BYTES
    );
    const encChunk = await encryptBytes(vaultKey, slice);
    const chunkPath = `couples/${pairCode}/vaultItems/${itemId}/chunks/c_${i}`;
    try {
      await setDoc(
        doc(db, 'couples', pairCode, 'vaultItems', itemId, 'chunks', `c_${i}`),
        {
          authorUid: uid,
          chunkIndex: i,
          iv: encChunk.ivB64,
          data: encChunk.cipherB64,
          createdAt: serverTimestamp(),
        }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, chunkPath);
    }
  }

  const itemPath = `couples/${pairCode}/vaultItems/${itemId}`;
  try {
    await setDoc(doc(db, 'couples', pairCode, 'vaultItems', itemId), {
      id: itemId,
      authorUid: uid,
      ownerSlot,
      kind: record.meta.kind === 'video' ? 'video' : 'photo',
      metaIv: encMeta.ivB64,
      metaCipher: encMeta.cipherB64,
      thumbIv,
      thumbCipher,
      chunkCount,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    markVaultIdSynced(pairCode, itemId);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, itemPath);
  }
}

export async function updateSyncedVaultMeta(
  pairCode: string,
  vaultKey: CryptoKey,
  meta: VaultItemMetadata
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;
  const itemId = sanitizeVaultItemId(meta.id);
  const encMeta = await encryptBytes(
    vaultKey,
    new TextEncoder().encode(JSON.stringify({...meta, id: itemId}))
  );
  const path = `couples/${pairCode}/vaultItems/${itemId}`;
  try {
    await updateDoc(doc(db, 'couples', pairCode, 'vaultItems', itemId), {
      metaIv: encMeta.ivB64,
      metaCipher: encMeta.cipherB64,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    // Item might not be in cloud yet (e.g. local-only or deleted)
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as {code?: string}).code)
        : '';
    if (code === 'not-found') return;
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSyncedVaultItem(
  pairCode: string,
  itemId: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;
  const cleanId = sanitizeVaultItemId(itemId);
  unmarkVaultIdSynced(pairCode, cleanId);
  const itemPath = `couples/${pairCode}/vaultItems/${cleanId}`;
  try {
    const chunksSnap = await getDocs(
      query(
        collection(db, 'couples', pairCode, 'vaultItems', cleanId, 'chunks'),
        limit(40)
      )
    );
    await deleteDoc(doc(db, 'couples', pairCode, 'vaultItems', cleanId));
    await Promise.all(chunksSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as {code?: string}).code)
        : '';
    if (code === 'not-found') return;
    handleFirestoreError(err, OperationType.DELETE, itemPath);
  }
}

export async function fetchDecryptedCloudVaultMedia(
  pairCode: string,
  vaultKey: CryptoKey,
  itemId: string
): Promise<Uint8Array> {
  const cleanId = sanitizeVaultItemId(itemId);
  const chunksPath = `couples/${pairCode}/vaultItems/${cleanId}/chunks`;
  try {
    const snap = await getDocs(
      query(
        collection(db, chunksPath),
        orderBy('chunkIndex', 'asc'),
        limit(40)
      )
    );
    const decryptedParts: Uint8Array[] = [];
    let totalLen = 0;
    for (const d of snap.docs) {
      const data = d.data();
      const part = await decryptBytes(
        vaultKey,
        String(data.iv || ''),
        String(data.data || '')
      );
      decryptedParts.push(part);
      totalLen += part.byteLength;
    }
    const merged = new Uint8Array(totalLen);
    let offset = 0;
    for (const part of decryptedParts) {
      merged.set(part, offset);
      offset += part.byteLength;
    }
    return merged;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, chunksPath);
  }
}

export function subscribeSyncedVaultItems(
  pairCode: string,
  vaultKey: CryptoKey,
  callbacks: {
    onHeaders: (headers: CloudVaultHeader[]) => void;
    onError?: (err: Error) => void;
  }
): () => void {
  const colPath = `couples/${pairCode}/vaultItems`;
  const q = query(
    collection(db, colPath),
    orderBy('createdAt', 'desc'),
    limit(150)
  );

  return onSnapshot(
    q,
    async (snap) => {
      const headers: CloudVaultHeader[] = await Promise.all(
        snap.docs.map(async (d) => {
          const data = d.data();
          const base: CloudVaultHeader = {
            id: String(data.id || d.id),
            authorUid: String(data.authorUid || ''),
            ownerSlot: data.ownerSlot === 1 ? 1 : 0,
            kind: data.kind === 'video' ? 'video' : 'photo',
            chunkCount: Number(data.chunkCount || 1),
          };
          try {
            const metaBytes = await decryptBytes(
              vaultKey,
              String(data.metaIv || ''),
              String(data.metaCipher || '')
            );
            const meta = JSON.parse(
              new TextDecoder().decode(metaBytes)
            ) as VaultItemMetadata;
            let thumbBytes: Uint8Array | null = null;
            if (data.thumbIv && data.thumbCipher) {
              thumbBytes = await decryptBytes(
                vaultKey,
                String(data.thumbIv),
                String(data.thumbCipher)
              );
            }
            return {...base, meta: {...meta, id: base.id}, thumbBytes};
          } catch {
            return {...base, decryptionError: true};
          }
        })
      );
      callbacks.onHeaders(headers);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, colPath);
      } catch (wrapped) {
        callbacks.onError?.(wrapped as Error);
      }
    }
  );
}

export function subscribePartnerVaultAlerts(
  pairCode: string,
  mySlot: 0 | 1,
  onNewPartnerVaultItem: (item: {id: string; kind: 'photo' | 'video'}) => void
): () => void {
  const colPath = `couples/${pairCode}/vaultItems`;
  const seenIds = new Set<string>();
  let firstLoaded = false;
  let cancelled = false;
  let retryAttempt = 0;
  let retryTimer: number | null = null;
  let currentUnsub: (() => void) | null = null;
  let checkingServer = false;

  const processDocs = (docs: Array<{id: string; data: () => Record<string, unknown>}>) => {
    if (!firstLoaded) {
      docs.forEach((d) => seenIds.add(d.id));
      firstLoaded = true;
      return;
    }
    docs.forEach((d) => {
      if (seenIds.has(d.id)) return;
      seenIds.add(d.id);
      const data = d.data();
      const ownerSlot: 0 | 1 = data.ownerSlot === 1 ? 1 : 0;
      if (ownerSlot !== mySlot) {
        onNewPartnerVaultItem({
          id: String(data.id || d.id),
          kind: data.kind === 'video' ? 'video' : 'photo',
        });
      }
    });
  };

  const attach = () => {
    if (cancelled) return;
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (currentUnsub) {
      try {
        currentUnsub();
      } catch {
        // ignore
      }
      currentUnsub = null;
    }

    const q = query(
      collection(db, colPath),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    currentUnsub = onSnapshot(
      q,
      (snap) => {
        retryAttempt = 0;
        processDocs(snap.docs);
      },
      () => {
        if (cancelled) return;
        const delayMs = Math.min(20000, 2000 * Math.pow(2, retryAttempt));
        retryAttempt += 1;
        retryTimer = window.setTimeout(attach, delayMs);
      }
    );
  };

  const handleWake = async () => {
    if (cancelled || !firstLoaded || checkingServer) return;
    checkingServer = true;
    try {
      const snap = await getDocsFromServer(
        query(collection(db, colPath), orderBy('createdAt', 'desc'), limit(5))
      );
      if (!cancelled) {
        const hadNew = snap.docs.some((d) => !seenIds.has(d.id));
        processDocs(snap.docs);
        if (hadNew) {
          attach();
        }
      }
    } catch {
      // ignore
    } finally {
      checkingServer = false;
    }
  };

  const onVis = () => {
    if (document.visibilityState === 'visible') {
      void handleWake();
    }
  };

  attach();
  window.addEventListener('online', handleWake);
  window.addEventListener('focus', handleWake);
  window.addEventListener('pageshow', handleWake);
  document.addEventListener('visibilitychange', onVis);

  return () => {
    cancelled = true;
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (currentUnsub) {
      try {
        currentUnsub();
      } catch {
        // ignore
      }
      currentUnsub = null;
    }
    window.removeEventListener('online', handleWake);
    window.removeEventListener('focus', handleWake);
    window.removeEventListener('pageshow', handleWake);
    document.removeEventListener('visibilitychange', onVis);
  };
}

