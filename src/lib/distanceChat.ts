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
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {auth, db, handleFirestoreError, OperationType} from './firebase';

export type DistanceChatKind = 'text' | 'image' | 'video' | 'audio' | 'mission';

export interface DecryptedChatPayload {
  text?: string;
  caption?: string;
  missionTitle?: string;
  missionDescription?: string;
  missionIntensity?: number;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  durationSec?: number;
  thumbDataUrl?: string;
  replyToId?: string;
  replyPreview?: string;
  sentAtMs: number;
}

export interface DistanceChatMessageView {
  id: string;
  authorUid: string;
  senderSlot: 0 | 1;
  kind: DistanceChatKind;
  chunkCount: number;
  viewOnce: boolean;
  viewOnceConsumed: boolean;
  reactions: Record<string, string>;
  createdAtIso: string;
  decryptionError?: boolean;
  payload?: DecryptedChatPayload;
}

export const MAX_CHAT_MEDIA_BYTES = 12 * 1024 * 1024; // 12 MB
const CHUNK_RAW_BYTES = 400 * 1024; // 400 KB raw -> ~546 KB base64 < 600k rule limit, max 31 chunks <= 32
const CHAT_KEY_STORAGE_PREFIX = 'noidoi_chat_passphrase_v1_';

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

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as {toDate: () => Date}).toDate === 'function'
  ) {
    return (value as {toDate: () => Date}).toDate().toISOString();
  }
  if (typeof value === 'string' && value) {
    return value;
  }
  return new Date().toISOString();
}

export function getLocalChatPassphrase(pairCode: string): string {
  if (!pairCode) return '';
  try {
    return localStorage.getItem(`${CHAT_KEY_STORAGE_PREFIX}${pairCode}`) || '';
  } catch {
    return '';
  }
}

export function setLocalChatPassphrase(pairCode: string, passphrase: string): void {
  if (!pairCode) return;
  try {
    const clean = passphrase.trim();
    if (!clean) {
      localStorage.removeItem(`${CHAT_KEY_STORAGE_PREFIX}${pairCode}`);
    } else {
      localStorage.setItem(`${CHAT_KEY_STORAGE_PREFIX}${pairCode}`, clean);
    }
  } catch {
    // Ignore storage error
  }
}

export async function deriveChatRoomKey(
  pairCode: string,
  customPassphrase?: string
): Promise<CryptoKey> {
  const secretInput = customPassphrase?.trim()
    ? `CUSTOM:${customPassphrase.trim()}`
    : `ROOM:${pairCode}:noidoi-e2ee-default-v1`;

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
      salt: enc.encode(`noidoi-e2ee-chat-salt:${pairCode}`) as unknown as BufferSource,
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

async function encryptPayload(
  key: CryptoKey,
  payload: DecryptedChatPayload
): Promise<{ivB64: string; cipherB64: string}> {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  return encryptBytes(key, jsonBytes);
}

async function decryptPayload(
  key: CryptoKey,
  ivB64: string,
  cipherB64: string
): Promise<DecryptedChatPayload> {
  const plainBytes = await decryptBytes(key, ivB64, cipherB64);
  const jsonText = new TextDecoder().decode(plainBytes);
  return JSON.parse(jsonText) as DecryptedChatPayload;
}

function generateMsgId(): string {
  const rand = crypto.getRandomValues(new Uint8Array(6));
  const hex = Array.from(rand)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `msg_${Date.now()}_${hex}`;
}

export async function prepareImageForChat(file: File): Promise<{
  bytes: Uint8Array;
  mimeType: string;
  thumbDataUrl?: string;
}> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Nu am putut citi imaginea selectată.'));
      el.src = url;
    });

    // Generate compact encrypted preview thumbnail (260px max)
    const thumbScale = Math.min(1, 260 / Math.max(img.width, img.height));
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = Math.max(1, Math.round(img.width * thumbScale));
    thumbCanvas.height = Math.max(1, Math.round(img.height * thumbScale));
    const thumbCtx = thumbCanvas.getContext('2d');
    let thumbDataUrl: string | undefined;
    if (thumbCtx) {
      thumbCtx.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
      thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.6);
    }

    // Keep GIFs untouched if within limit
    if (file.type === 'image/gif' && file.size <= MAX_CHAT_MEDIA_BYTES) {
      return {
        bytes: new Uint8Array(await file.arrayBuffer()),
        mimeType: file.type,
        thumbDataUrl,
      };
    }

    // Compress large camera/gallery photos cleanly while keeping sharp detail
    const maxDim = 1600;
    const needsResize =
      Math.max(img.width, img.height) > maxDim || file.size > 900 * 1024;
    if (!needsResize) {
      return {
        bytes: new Uint8Array(await file.arrayBuffer()),
        mimeType: file.type || 'image/jpeg',
        thumbDataUrl,
      };
    }

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        bytes: new Uint8Array(await file.arrayBuffer()),
        mimeType: file.type || 'image/jpeg',
        thumbDataUrl,
      };
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const compressedBlob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, 'image/jpeg', 0.84)
    );
    if (!compressedBlob) {
      return {
        bytes: new Uint8Array(await file.arrayBuffer()),
        mimeType: file.type || 'image/jpeg',
        thumbDataUrl,
      };
    }
    return {
      bytes: new Uint8Array(await compressedBlob.arrayBuffer()),
      mimeType: 'image/jpeg',
      thumbDataUrl,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function generateVideoThumbDataUrl(
  file: Blob
): Promise<{thumbDataUrl?: string; durationSec?: number}> {
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.src = url;

    await new Promise<void>((resolve, reject) => {
      const t = window.setTimeout(() => reject(new Error('Timeout video')), 4000);
      video.onloadeddata = () => {
        window.clearTimeout(t);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(t);
        reject(new Error('Video error'));
      };
    });

    const durationSec = Number.isFinite(video.duration)
      ? Math.round(video.duration)
      : undefined;

    const vw = video.videoWidth || 320;
    const vh = video.videoHeight || 240;
    const scale = Math.min(1, 280 / Math.max(vw, vh));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vw * scale));
    canvas.height = Math.max(1, Math.round(vh * scale));
    const ctx = canvas.getContext('2d');
    let thumbDataUrl: string | undefined;
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      thumbDataUrl = canvas.toDataURL('image/jpeg', 0.62);
    }

    return {thumbDataUrl, durationSec};
  } catch {
    return {};
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function sendDistanceChatMessage(options: {
  pairCode: string;
  aesKey: CryptoKey;
  senderSlot: 0 | 1;
  kind: DistanceChatKind;
  payload: Omit<DecryptedChatPayload, 'sentAtMs'>;
  mediaBytes?: Uint8Array;
  viewOnce?: boolean;
  onProgress?: (percent: number) => void;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid || !options.pairCode) {
    throw new Error('Conectează-te și asociază camera cuplului pentru a trimite mesaje.');
  }

  const msgId = generateMsgId();
  const basePath = `couples/${options.pairCode}/distanceChat/${msgId}`;

  let chunkCount = 0;
  if (options.mediaBytes && options.mediaBytes.length > 0) {
    if (options.mediaBytes.length > MAX_CHAT_MEDIA_BYTES) {
      throw new Error(
        'Fișierul depășește limita de 12 MB pentru trimiterea criptată prin chat.'
      );
    }

    const totalChunks = Math.ceil(options.mediaBytes.length / CHUNK_RAW_BYTES);
    if (totalChunks > 32) {
      throw new Error('Fișierul are prea multe fragmente pentru chat.');
    }

    chunkCount = totalChunks;
    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_RAW_BYTES;
      const end = Math.min(options.mediaBytes.length, start + CHUNK_RAW_BYTES);
      const slice = options.mediaBytes.subarray(start, end);
      const {ivB64, cipherB64} = await encryptBytes(options.aesKey, slice);
      const chunkId = `c${i}`;
      const chunkPath = `${basePath}/chunks/${chunkId}`;
      try {
        await setDoc(
          doc(
            db,
            'couples',
            options.pairCode,
            'distanceChat',
            msgId,
            'chunks',
            chunkId
          ),
          {
            authorUid: uid,
            chunkIndex: i,
            iv: ivB64,
            data: cipherB64,
            createdAt: serverTimestamp(),
          }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, chunkPath);
      }
      options.onProgress?.(Math.round(((i + 1) / (totalChunks + 1)) * 100));
    }
  }

  const fullPayload: DecryptedChatPayload = {
    ...options.payload,
    sentAtMs: Date.now(),
  };

  // Enforce payload encrypted string under 260,000 limit
  let encrypted = await encryptPayload(options.aesKey, fullPayload);
  if (encrypted.cipherB64.length > 255000 && fullPayload.thumbDataUrl) {
    // Strip thumbnail if unusually large
    const fallbackPayload: DecryptedChatPayload = {
      ...fullPayload,
      thumbDataUrl: undefined,
    };
    encrypted = await encryptPayload(options.aesKey, fallbackPayload);
  }

  if (encrypted.cipherB64.length > 259000) {
    throw new Error('Mesajul text este prea lung pentru un singur mesaj.');
  }

  try {
    await setDoc(doc(db, 'couples', options.pairCode, 'distanceChat', msgId), {
      id: msgId,
      authorUid: uid,
      senderSlot: options.senderSlot,
      kind: options.kind,
      iv: encrypted.ivB64,
      ciphertext: encrypted.cipherB64,
      chunkCount,
      viewOnce: Boolean(options.viewOnce),
      viewOnceConsumed: false,
      reactions: {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    options.onProgress?.(100);
    return msgId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, basePath);
  }
}

export async function loadDecryptedChatMedia(options: {
  pairCode: string;
  msgId: string;
  aesKey: CryptoKey;
  mimeType: string;
}): Promise<Blob> {
  const chunksPath = `couples/${options.pairCode}/distanceChat/${options.msgId}/chunks`;
  let snap;
  try {
    snap = await getDocs(
      query(
        collection(
          db,
          'couples',
          options.pairCode,
          'distanceChat',
          options.msgId,
          'chunks'
        ),
        orderBy('chunkIndex', 'asc'),
        limit(32)
      )
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, chunksPath);
  }

  if (snap.empty) {
    throw new Error('Conținutul media nu mai este disponibil sau a fost șters.');
  }

  const parts: Uint8Array[] = [];
  let totalLen = 0;

  for (const d of snap.docs) {
    const data = d.data();
    const ivB64 = String(data.iv || '');
    const cipherB64 = String(data.data || '');
    const plainChunk = await decryptBytes(options.aesKey, ivB64, cipherB64);
    parts.push(plainChunk);
    totalLen += plainChunk.length;
  }

  const combined = new Uint8Array(totalLen);
  let offset = 0;
  for (const p of parts) {
    combined.set(p, offset);
    offset += p.length;
  }

  return new Blob([combined], {
    type: options.mimeType || 'application/octet-stream',
  });
}

export async function consumeViewOnceMessage(
  pairCode: string,
  msgId: string,
  aesKey: CryptoKey
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;

  // Delete all media chunks permanently from Firestore
  try {
    const chunksSnap = await getDocs(
      query(
        collection(db, 'couples', pairCode, 'distanceChat', msgId, 'chunks'),
        limit(32)
      )
    );
    await Promise.allSettled(chunksSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // Continue marking parent consumed
  }

  const encrypted = await encryptPayload(aesKey, {
    text: 'Conținutul cu vizualizare unică a fost deschis și șters.',
    sentAtMs: Date.now(),
  });

  const msgPath = `couples/${pairCode}/distanceChat/${msgId}`;
  try {
    await updateDoc(doc(db, 'couples', pairCode, 'distanceChat', msgId), {
      viewOnceConsumed: true,
      iv: encrypted.ivB64,
      ciphertext: encrypted.cipherB64,
      chunkCount: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, msgPath);
  }
}

export async function toggleChatReaction(
  pairCode: string,
  msgId: string,
  partnerKey: 'p1' | 'p2',
  currentReactions: Record<string, string>,
  emoji: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;

  const nextReactions: Record<string, string> = {};
  for (const [k, v] of Object.entries(currentReactions || {})) {
    if ((k === 'p1' || k === 'p2') && typeof v === 'string' && v.length <= 16) {
      nextReactions[k] = v;
    }
  }

  if (nextReactions[partnerKey] === emoji) {
    delete nextReactions[partnerKey];
  } else {
    nextReactions[partnerKey] = emoji.slice(0, 16);
  }

  const msgPath = `couples/${pairCode}/distanceChat/${msgId}`;
  try {
    await updateDoc(doc(db, 'couples', pairCode, 'distanceChat', msgId), {
      reactions: nextReactions,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, msgPath);
  }
}

export async function deleteDistanceChatMessage(
  pairCode: string,
  msgId: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;

  try {
    const chunksSnap = await getDocs(
      query(
        collection(db, 'couples', pairCode, 'distanceChat', msgId, 'chunks'),
        limit(32)
      )
    );
    await Promise.allSettled(chunksSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // Ignore chunk cleanup failures if none
  }

  const msgPath = `couples/${pairCode}/distanceChat/${msgId}`;
  try {
    await deleteDoc(doc(db, 'couples', pairCode, 'distanceChat', msgId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, msgPath);
  }
}

export async function wipeDistanceChat(pairCode: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;

  const chatPath = `couples/${pairCode}/distanceChat`;
  let snap;
  try {
    snap = await getDocs(query(collection(db, chatPath), limit(150)));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, chatPath);
  }

  for (const msgDoc of snap.docs) {
    await deleteDistanceChatMessage(pairCode, msgDoc.id);
  }
}

async function decryptChatDocs(
  docs: QueryDocumentSnapshot[],
  aesKey: CryptoKey,
  cache?: Map<string, {iv: string; ciphertext: string; payload: DecryptedChatPayload}>
): Promise<DistanceChatMessageView[]> {
  const orderedDocs = [...docs].reverse();
  const decryptedList = await Promise.all(
    orderedDocs.map(async (d) => {
      const data = d.data();
      const reactionsRaw =
        data.reactions && typeof data.reactions === 'object'
          ? (data.reactions as Record<string, string>)
          : {};

      const base: DistanceChatMessageView = {
        id: String(data.id || d.id),
        authorUid: String(data.authorUid || ''),
        senderSlot: data.senderSlot === 1 ? 1 : 0,
        kind: (data.kind || 'text') as DistanceChatKind,
        chunkCount: Number(data.chunkCount) || 0,
        viewOnce: Boolean(data.viewOnce),
        viewOnceConsumed: Boolean(data.viewOnceConsumed),
        reactions: reactionsRaw,
        createdAtIso: data.createdAt ? timestampToIso(data.createdAt) : '',
      };

      const iv = String(data.iv || '');
      const ciphertext = String(data.ciphertext || '');

      try {
        const cached = cache?.get(base.id);
        let payload: DecryptedChatPayload;
        if (cached && cached.iv === iv && cached.ciphertext === ciphertext) {
          payload = cached.payload;
        } else {
          payload = await decryptPayload(aesKey, iv, ciphertext);
          cache?.set(base.id, {iv, ciphertext, payload});
        }
        const fallbackIso =
          base.createdAtIso ||
          (payload.sentAtMs
            ? new Date(payload.sentAtMs).toISOString()
            : new Date().toISOString());
        return {...base, createdAtIso: fallbackIso, payload};
      } catch {
        return {
          ...base,
          createdAtIso: base.createdAtIso || new Date().toISOString(),
          decryptionError: true,
        };
      }
    })
  );

  decryptedList.sort((a, b) => {
    const tA = a.payload?.sentAtMs || Date.parse(a.createdAtIso) || 0;
    const tB = b.payload?.sentAtMs || Date.parse(b.createdAtIso) || 0;
    return tA - tB;
  });

  return decryptedList;
}

export async function fetchDistanceChatNow(
  pairCode: string,
  aesKey: CryptoKey
): Promise<DistanceChatMessageView[]> {
  const chatPath = `couples/${pairCode}/distanceChat`;
  const q = query(collection(db, chatPath), orderBy('createdAt', 'desc'), limit(100));
  let snap;
  try {
    snap = await getDocsFromServer(q);
  } catch {
    try {
      snap = await getDocs(q);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, chatPath);
    }
  }
  return decryptChatDocs(snap.docs, aesKey);
}

function getChatHeadSignature(docs: QueryDocumentSnapshot[]): string {
  if (!docs.length) return 'empty';
  const d = docs[0];
  const data = d.data();
  const reactionsKey = JSON.stringify(data.reactions || {});
  return `${docs.length}:${d.id}:${Boolean(data.viewOnceConsumed)}:${reactionsKey}`;
}

export function subscribeDistanceChat(
  pairCode: string,
  aesKey: CryptoKey,
  onMessages: (messages: DistanceChatMessageView[]) => void,
  onError?: (err: Error) => void
): () => void {
  const chatPath = `couples/${pairCode}/distanceChat`;
  const decryptCache = new Map<
    string,
    {iv: string; ciphertext: string; payload: DecryptedChatPayload}
  >();

  let cancelled = false;
  let seq = 0;
  let retryAttempt = 0;
  let retryTimer: number | null = null;
  let currentUnsub: (() => void) | null = null;
  let lastWakeAt = Date.now();
  let lastSnapshotAt = 0;
  let lastSignature = '';
  let checkingServer = false;

  const attachListener = () => {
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
      collection(db, chatPath),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    currentUnsub = onSnapshot(
      q,
      async (snap) => {
        retryAttempt = 0;
        lastSnapshotAt = Date.now();
        lastSignature = getChatHeadSignature(snap.docs);
        const mySeq = ++seq;
        const decryptedList = await decryptChatDocs(
          snap.docs,
          aesKey,
          decryptCache
        );
        if (!cancelled && mySeq === seq) {
          onMessages(decryptedList);
        }
      },
      (error) => {
        if (cancelled) return;
        const delayMs = Math.min(15000, 1500 * Math.pow(2, retryAttempt));
        retryAttempt += 1;
        retryTimer = window.setTimeout(() => {
          attachListener();
        }, delayMs);

        try {
          handleFirestoreError(error, OperationType.LIST, chatPath);
        } catch (wrapped) {
          if (!cancelled) {
            onError?.(wrapped as Error);
          }
        }
      }
    );
  };

  const handleResume = () => {
    if (cancelled) return;
    const now = Date.now();
    // Avoid double-reattaching if focus + visibilitychange fire together within 800ms
    if (now - lastWakeAt < 800) return;
    lastWakeAt = now;

    // Re-attach stream and force a server read so backgrounded mobile PWAs catch up immediately
    attachListener();
    fetchDistanceChatNow(pairCode, aesKey)
      .then((list) => {
        if (!cancelled) {
          seq += 1;
          onMessages(list);
        }
      })
      .catch(() => {
        // Live listener retry already handles errors
      });
  };

  // Lightweight 1-doc server heartbeat while chat is open & visible so stalled long-polling still delivers instantly
  const heartbeatTimer = window.setInterval(async () => {
    if (
      cancelled ||
      checkingServer ||
      typeof document === 'undefined' ||
      document.visibilityState !== 'visible' ||
      (typeof navigator !== 'undefined' && navigator.onLine === false)
    ) {
      return;
    }
    if (Date.now() - lastSnapshotAt < 4500) return;
    checkingServer = true;
    try {
      const headSnap = await getDocsFromServer(
        query(collection(db, chatPath), orderBy('createdAt', 'desc'), limit(1))
      );
      if (cancelled) return;
      const headDoc = headSnap.docs[0];
      const headPrefix = headDoc
        ? `${headDoc.id}:${Boolean(headDoc.data().viewOnceConsumed)}:${JSON.stringify(headDoc.data().reactions || {})}`
        : 'empty';
      const currentPrefix = lastSignature.includes(':')
        ? lastSignature.slice(lastSignature.indexOf(':') + 1)
        : lastSignature;
      if (headPrefix !== currentPrefix) {
        const fresh = await fetchDistanceChatNow(pairCode, aesKey);
        if (!cancelled) {
          lastSnapshotAt = Date.now();
          lastSignature = `${fresh.length}:${headPrefix}`;
          seq += 1;
          onMessages(fresh);
        }
        attachListener();
      }
    } catch {
      // Ignore transient network check errors
    } finally {
      checkingServer = false;
    }
  }, 5000);

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      handleResume();
    }
  };

  attachListener();

  window.addEventListener('online', handleResume);
  window.addEventListener('focus', handleResume);
  window.addEventListener('pageshow', handleResume);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    cancelled = true;
    window.clearInterval(heartbeatTimer);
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
    window.removeEventListener('online', handleResume);
    window.removeEventListener('focus', handleResume);
    window.removeEventListener('pageshow', handleResume);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

export interface IncomingChatAlert {
  id: string;
  kind: DistanceChatKind;
  senderSlot: 0 | 1;
}

export function subscribePartnerChatAlerts(
  pairCode: string,
  mySlot: 0 | 1,
  onNewPartnerMessage: (alert: IncomingChatAlert) => void
): () => void {
  const chatPath = `couples/${pairCode}/distanceChat`;
  const seenIds = new Set<string>();
  let firstLoaded = false;
  let cancelled = false;
  let retryAttempt = 0;
  let retryTimer: number | null = null;
  let currentUnsub: (() => void) | null = null;
  let lastSnapshotAt = 0;
  let checkingServer = false;

  const processDocs = (docs: QueryDocumentSnapshot[]) => {
    if (!firstLoaded) {
      docs.forEach((d) => seenIds.add(d.id));
      firstLoaded = true;
      return;
    }
    docs.forEach((d) => {
      if (seenIds.has(d.id)) return;
      seenIds.add(d.id);
      const data = d.data();
      const senderSlot: 0 | 1 = data.senderSlot === 1 ? 1 : 0;
      if (senderSlot !== mySlot) {
        onNewPartnerMessage({
          id: String(data.id || d.id),
          kind: (data.kind || 'text') as DistanceChatKind,
          senderSlot,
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
      collection(db, chatPath),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    currentUnsub = onSnapshot(
      q,
      (snap) => {
        retryAttempt = 0;
        lastSnapshotAt = Date.now();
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
        query(collection(db, chatPath), orderBy('createdAt', 'desc'), limit(5))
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

  // Visible-only 1-doc heartbeat check every 8s if onSnapshot hasn't pulsed recently
  const heartbeatTimer = window.setInterval(async () => {
    if (
      cancelled ||
      !firstLoaded ||
      checkingServer ||
      typeof document === 'undefined' ||
      document.visibilityState !== 'visible' ||
      (typeof navigator !== 'undefined' && navigator.onLine === false)
    ) {
      return;
    }
    if (Date.now() - lastSnapshotAt < 7500) return;
    checkingServer = true;
    try {
      const snap = await getDocsFromServer(
        query(collection(db, chatPath), orderBy('createdAt', 'desc'), limit(1))
      );
      if (!cancelled) {
        const hadNew = snap.docs.some((d) => !seenIds.has(d.id));
        if (hadNew) {
          processDocs(snap.docs);
          attach();
        }
      }
    } catch {
      // ignore
    } finally {
      checkingServer = false;
    }
  }, 8000);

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
    window.clearInterval(heartbeatTimer);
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

