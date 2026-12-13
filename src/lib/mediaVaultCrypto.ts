// Strict local-only encrypted media vault stored exclusively in IndexedDB.
// Uses Web Crypto API (PBKDF2 SHA-256 + AES-GCM 256-bit).
// NEVER synced to Firebase, NEVER uploaded to any server, NEVER logged in localStorage.

const VAULT_DB_NAME = 'noidoi_private_vault_v1';
const VAULT_DB_VERSION = 1;
const STORE_CONFIG = 'vault_config';
const STORE_ITEMS = 'vault_items';
const CONFIG_KEY = 'primary';

export type VaultVisibility = 'mine' | 'both';

export interface VaultItemMetadata {
  id: string;
  title: string;
  album: string;
  date: string; // ISO
  favorite: boolean;
  visibility: VaultVisibility;
  kind: 'image' | 'video';
  mimeType: string;
  sizeBytes: number;
  hasThumbnail: boolean;
}

interface StoredVaultConfig {
  id: string;
  saltB64: string;
  wrappedKeyIvB64: string;
  wrappedKeyCipherB64: string;
  canaryIvB64: string;
  canaryCipherB64: string;
  albums: string[];
  biometricEnabled: boolean;
  biometricCredIdB64?: string;
  biometricWrapKey?: CryptoKey; // non-extractable local AES-GCM key
  biometricWrappedDekIvB64?: string;
  biometricWrappedDekCipherB64?: string;
  createdAt: string;
}

interface StoredVaultRecord {
  id: string;
  createdAt: string;
  metaIvB64: string;
  metaCipherB64: string;
  thumbIvB64: string;
  thumbCipherB64: string;
  blobIvB64: string;
  blobCipherB64: string;
}

export interface DecryptedVaultItem {
  meta: VaultItemMetadata;
  thumbUrl: string | null;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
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

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CONFIG)) {
        db.createObjectStore(STORE_CONFIG, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        db.createObjectStore(STORE_ITEMS, {keyPath: 'id'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error || new Error('Nu am putut deschide seiful local.'));
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | undefined> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function deriveKeyFromPin(
  pin: string,
  salt: Uint8Array,
  iterations = 150000
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt']
  );
}

async function aesEncryptBytes(
  key: CryptoKey,
  plainBytes: Uint8Array
): Promise<{ivB64: string; cipherB64: string}> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    {name: 'AES-GCM', iv: iv as unknown as BufferSource},
    key,
    plainBytes as unknown as BufferSource
  );
  return {
    ivB64: bytesToBase64(iv),
    cipherB64: bytesToBase64(new Uint8Array(cipher)),
  };
}

async function aesDecryptBytes(
  key: CryptoKey,
  ivB64: string,
  cipherB64: string
): Promise<Uint8Array> {
  const iv = base64ToBytes(ivB64);
  const cipher = base64ToBytes(cipherB64);
  const plain = await crypto.subtle.decrypt(
    {name: 'AES-GCM', iv: iv as unknown as BufferSource},
    key,
    cipher as unknown as BufferSource
  );
  return new Uint8Array(plain);
}

export async function getVaultConfigSummary(): Promise<{
  initialized: boolean;
  albums: string[];
  biometricEnabled: boolean;
}> {
  const cfg = await idbGet<StoredVaultConfig>(STORE_CONFIG, CONFIG_KEY);
  if (!cfg) {
    return {
      initialized: false,
      albums: ['Noi Doi', 'Momente speciale', 'Fantezii'],
      biometricEnabled: false,
    };
  }
  return {
    initialized: true,
    albums:
      Array.isArray(cfg.albums) && cfg.albums.length > 0
        ? cfg.albums
        : ['Noi Doi', 'Momente speciale', 'Fantezii'],
    biometricEnabled: Boolean(cfg.biometricEnabled && cfg.biometricWrapKey),
  };
}

export async function initializeVaultWithPin(
  pin: string
): Promise<{dek: CryptoKey; albums: string[]}> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const kek = await deriveKeyFromPin(pin, salt);

  // Random 256-bit Data Encryption Key
  const rawDek = crypto.getRandomValues(new Uint8Array(32));
  const dek = await crypto.subtle.importKey(
    'raw',
    rawDek as unknown as BufferSource,
    {name: 'AES-GCM', length: 256},
    true,
    ['encrypt', 'decrypt']
  );

  const wrapped = await aesEncryptBytes(kek, rawDek);
  const canary = await aesEncryptBytes(
    dek,
    new TextEncoder().encode('NOIDOI_VAULT_OK')
  );

  const defaultAlbums = ['Noi Doi', 'Momente speciale', 'Fantezii'];
  const config: StoredVaultConfig = {
    id: CONFIG_KEY,
    saltB64: bytesToBase64(salt),
    wrappedKeyIvB64: wrapped.ivB64,
    wrappedKeyCipherB64: wrapped.cipherB64,
    canaryIvB64: canary.ivB64,
    canaryCipherB64: canary.cipherB64,
    albums: defaultAlbums,
    biometricEnabled: false,
    createdAt: new Date().toISOString(),
  };

  await idbPut(STORE_CONFIG, config);
  return {dek, albums: defaultAlbums};
}

export async function unlockVaultWithPin(pin: string): Promise<{
  dek: CryptoKey;
  albums: string[];
  biometricEnabled: boolean;
}> {
  const cfg = await idbGet<StoredVaultConfig>(STORE_CONFIG, CONFIG_KEY);
  if (!cfg) {
    throw new Error('Seiful nu este configurat încă.');
  }
  const salt = base64ToBytes(cfg.saltB64);
  const kek = await deriveKeyFromPin(pin, salt);

  let rawDek: Uint8Array;
  try {
    rawDek = await aesDecryptBytes(
      kek,
      cfg.wrappedKeyIvB64,
      cfg.wrappedKeyCipherB64
    );
  } catch {
    throw new Error('PIN incorect pentru seif.');
  }

  const dek = await crypto.subtle.importKey(
    'raw',
    rawDek as unknown as BufferSource,
    {name: 'AES-GCM', length: 256},
    true,
    ['encrypt', 'decrypt']
  );

  try {
    const canaryPlain = await aesDecryptBytes(
      dek,
      cfg.canaryIvB64,
      cfg.canaryCipherB64
    );
    const decoded = new TextDecoder().decode(canaryPlain);
    if (decoded !== 'NOIDOI_VAULT_OK') {
      throw new Error('Verificare cheie eșuată.');
    }
  } catch {
    throw new Error('PIN incorect pentru seif.');
  }

  return {
    dek,
    albums: cfg.albums || ['Noi Doi'],
    biometricEnabled: Boolean(cfg.biometricEnabled && cfg.biometricWrapKey),
  };
}

export async function enableVaultBiometrics(dek: CryptoKey): Promise<void> {
  if (!window.PublicKeyCredential) {
    throw new Error('Browserul nu suportă autentificare biometrică WebAuthn.');
  }
  const available =
    await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  if (!available) {
    throw new Error('Dispozitivul nu are un senzor biometric disponibil.');
  }

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {name: 'Noi Doi Seif'},
      user: {
        id: new Uint8Array([9, 1, 8, 2]),
        name: 'noi-doi-vault',
        displayName: 'Seif Noi Doi',
      },
      pubKeyCredParams: [{alg: -7, type: 'public-key'}],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
      },
      timeout: 30000,
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error('Înregistrarea biometrică a fost anulată.');
  }

  const cfg = await idbGet<StoredVaultConfig>(STORE_CONFIG, CONFIG_KEY);
  if (!cfg) throw new Error('Seif neinițializat.');

  const wrapKey = await crypto.subtle.generateKey(
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt']
  );
  const rawDek = new Uint8Array(await crypto.subtle.exportKey('raw', dek));
  const wrappedForBio = await aesEncryptBytes(wrapKey, rawDek);

  cfg.biometricEnabled = true;
  cfg.biometricCredIdB64 = bytesToBase64(new Uint8Array(credential.rawId));
  cfg.biometricWrapKey = wrapKey;
  cfg.biometricWrappedDekIvB64 = wrappedForBio.ivB64;
  cfg.biometricWrappedDekCipherB64 = wrappedForBio.cipherB64;

  await idbPut(STORE_CONFIG, cfg);
}

export async function disableVaultBiometrics(): Promise<void> {
  const cfg = await idbGet<StoredVaultConfig>(STORE_CONFIG, CONFIG_KEY);
  if (!cfg) return;
  cfg.biometricEnabled = false;
  delete cfg.biometricCredIdB64;
  delete cfg.biometricWrapKey;
  delete cfg.biometricWrappedDekIvB64;
  delete cfg.biometricWrappedDekCipherB64;
  await idbPut(STORE_CONFIG, cfg);
}

export async function unlockVaultWithBiometrics(): Promise<{
  dek: CryptoKey;
  albums: string[];
}> {
  const cfg = await idbGet<StoredVaultConfig>(STORE_CONFIG, CONFIG_KEY);
  if (
    !cfg ||
    !cfg.biometricEnabled ||
    !cfg.biometricWrapKey ||
    !cfg.biometricWrappedDekIvB64 ||
    !cfg.biometricWrappedDekCipherB64 ||
    !cfg.biometricCredIdB64
  ) {
    throw new Error('Biometria nu este configurată pentru seif.');
  }

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const credId = base64ToBytes(cfg.biometricCredIdB64);

  await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [
        {
          id: credId as unknown as BufferSource,
          type: 'public-key',
        },
      ],
      userVerification: 'required',
      timeout: 30000,
    },
  });

  const rawDek = await aesDecryptBytes(
    cfg.biometricWrapKey,
    cfg.biometricWrappedDekIvB64,
    cfg.biometricWrappedDekCipherB64
  );
  const dek = await crypto.subtle.importKey(
    'raw',
    rawDek as unknown as BufferSource,
    {name: 'AES-GCM', length: 256},
    true,
    ['encrypt', 'decrypt']
  );

  return {
    dek,
    albums: cfg.albums || ['Noi Doi'],
  };
}

export async function saveVaultAlbums(albums: string[]): Promise<void> {
  const cfg = await idbGet<StoredVaultConfig>(STORE_CONFIG, CONFIG_KEY);
  if (!cfg) return;
  cfg.albums = albums;
  await idbPut(STORE_CONFIG, cfg);
}

async function generateEncryptedThumbnail(
  file: File
): Promise<Uint8Array | null> {
  try {
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Imagine invalidă'));
          el.src = url;
        });
        const maxDim = 320;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(img, 0, 0, w, h);
        const blob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, 'image/jpeg', 0.72)
        );
        if (!blob) return null;
        return new Uint8Array(await blob.arrayBuffer());
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      try {
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.preload = 'metadata';
        video.src = url;

        await new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(
            () => reject(new Error('Timeout thumbnail video')),
            3500
          );
          video.onloadeddata = () => {
            window.clearTimeout(timer);
            resolve();
          };
          video.onerror = () => {
            window.clearTimeout(timer);
            reject(new Error('Video error'));
          };
        });

        const maxDim = 320;
        const vw = video.videoWidth || 320;
        const vh = video.videoHeight || 240;
        const scale = Math.min(1, maxDim / Math.max(vw, vh));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vw * scale));
        canvas.height = Math.max(1, Math.round(vh * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, 'image/jpeg', 0.7)
        );
        if (!blob) return null;
        return new Uint8Array(await blob.arrayBuffer());
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function addMediaFileToVault(
  dek: CryptoKey,
  file: File,
  options: {
    title: string;
    album: string;
    visibility: VaultVisibility;
  }
): Promise<DecryptedVaultItem> {
  const kind: 'image' | 'video' = file.type.startsWith('video/')
    ? 'video'
    : 'image';
  const id = `mv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const thumbBytes = await generateEncryptedThumbnail(file);
  const rawMediaBytes = new Uint8Array(await file.arrayBuffer());

  const meta: VaultItemMetadata = {
    id,
    title: options.title.trim() || file.name.replace(/\.[^.]+$/, '') || 'Fără titlu',
    album: options.album || 'Noi Doi',
    date: new Date().toISOString(),
    favorite: false,
    visibility: options.visibility,
    kind,
    mimeType: file.type || (kind === 'video' ? 'video/mp4' : 'image/jpeg'),
    sizeBytes: file.size,
    hasThumbnail: Boolean(thumbBytes),
  };

  const encMeta = await aesEncryptBytes(
    dek,
    new TextEncoder().encode(JSON.stringify(meta))
  );
  const encThumb = thumbBytes
    ? await aesEncryptBytes(dek, thumbBytes)
    : {ivB64: '', cipherB64: ''};
  const encBlob = await aesEncryptBytes(dek, rawMediaBytes);

  const record: StoredVaultRecord = {
    id,
    createdAt: meta.date,
    metaIvB64: encMeta.ivB64,
    metaCipherB64: encMeta.cipherB64,
    thumbIvB64: encThumb.ivB64,
    thumbCipherB64: encThumb.cipherB64,
    blobIvB64: encBlob.ivB64,
    blobCipherB64: encBlob.cipherB64,
  };

  await idbPut(STORE_ITEMS, record);

  const thumbUrl = thumbBytes
    ? URL.createObjectURL(new Blob([thumbBytes as unknown as BlobPart], {type: 'image/jpeg'}))
    : null;

  return {meta, thumbUrl};
}

export async function loadDecryptedVaultItems(
  dek: CryptoKey
): Promise<DecryptedVaultItem[]> {
  const records = await idbGetAll<StoredVaultRecord>(STORE_ITEMS);
  records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const items: DecryptedVaultItem[] = [];
  for (const rec of records) {
    try {
      const metaBytes = await aesDecryptBytes(dek, rec.metaIvB64, rec.metaCipherB64);
      const meta = JSON.parse(
        new TextDecoder().decode(metaBytes)
      ) as VaultItemMetadata;

      let thumbUrl: string | null = null;
      if (rec.thumbIvB64 && rec.thumbCipherB64) {
        const thumbBytes = await aesDecryptBytes(
          dek,
          rec.thumbIvB64,
          rec.thumbCipherB64
        );
        thumbUrl = URL.createObjectURL(
          new Blob([thumbBytes as unknown as BlobPart], {type: 'image/jpeg'})
        );
      }

      items.push({meta, thumbUrl});
    } catch {
      // Skip corrupted item
    }
  }
  return items;
}

export async function updateVaultItemMetadata(
  dek: CryptoKey,
  nextMeta: VaultItemMetadata
): Promise<void> {
  const rec = await idbGet<StoredVaultRecord>(STORE_ITEMS, nextMeta.id);
  if (!rec) return;
  const encMeta = await aesEncryptBytes(
    dek,
    new TextEncoder().encode(JSON.stringify(nextMeta))
  );
  rec.metaIvB64 = encMeta.ivB64;
  rec.metaCipherB64 = encMeta.cipherB64;
  await idbPut(STORE_ITEMS, rec);
}

export async function decryptFullVaultMediaUrl(
  dek: CryptoKey,
  itemId: string,
  mimeType: string
): Promise<string> {
  const rec = await idbGet<StoredVaultRecord>(STORE_ITEMS, itemId);
  if (!rec) throw new Error('Elementul nu mai există în seif.');
  const plainBytes = await aesDecryptBytes(
    dek,
    rec.blobIvB64,
    rec.blobCipherB64
  );
  return URL.createObjectURL(
    new Blob([plainBytes as unknown as BlobPart], {type: mimeType})
  );
}

export async function deleteVaultItem(itemId: string): Promise<void> {
  await idbDelete(STORE_ITEMS, itemId);
}

export async function wipeEntireVaultDb(): Promise<void> {
  try {
    const db = await openVaultDb();
    db.close();
  } catch {
    // Ignore
  }
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(VAULT_DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () =>
      reject(req.error || new Error('Nu am putut șterge baza de date a seifului.'));
    req.onblocked = () => resolve();
  });
}

// Optional password-protected encrypted backup export/import
interface VaultBackupEnvelope {
  format: 'noidoi-vault-backup-v1';
  saltB64: string;
  ivB64: string;
  cipherB64: string;
}

interface VaultExportEntry {
  meta: VaultItemMetadata;
  thumbB64: string;
  blobB64: string;
}

export async function exportEncryptedVaultBackup(
  dek: CryptoKey,
  backupPassword: string
): Promise<string> {
  if (!backupPassword || backupPassword.length < 6) {
    throw new Error('Parola de backup trebuie să aibă cel puțin 6 caractere.');
  }
  const records = await idbGetAll<StoredVaultRecord>(STORE_ITEMS);
  const cfg = await idbGet<StoredVaultConfig>(STORE_CONFIG, CONFIG_KEY);

  const plainEntries: VaultExportEntry[] = [];
  for (const rec of records) {
    const metaBytes = await aesDecryptBytes(dek, rec.metaIvB64, rec.metaCipherB64);
    const meta = JSON.parse(
      new TextDecoder().decode(metaBytes)
    ) as VaultItemMetadata;
    const thumbBytes =
      rec.thumbIvB64 && rec.thumbCipherB64
        ? await aesDecryptBytes(dek, rec.thumbIvB64, rec.thumbCipherB64)
        : new Uint8Array(0);
    const blobBytes = await aesDecryptBytes(
      dek,
      rec.blobIvB64,
      rec.blobCipherB64
    );
    plainEntries.push({
      meta,
      thumbB64: bytesToBase64(thumbBytes),
      blobB64: bytesToBase64(blobBytes),
    });
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const backupKey = await deriveKeyFromPin(backupPassword, salt);
  const payload = JSON.stringify({
    app: 'NoiDoiVault',
    version: 1,
    exportedAt: new Date().toISOString(),
    albums: cfg?.albums || ['Noi Doi'],
    entries: plainEntries,
  });

  const enc = await aesEncryptBytes(
    backupKey,
    new TextEncoder().encode(payload)
  );
  const envelope: VaultBackupEnvelope = {
    format: 'noidoi-vault-backup-v1',
    saltB64: bytesToBase64(salt),
    ivB64: enc.ivB64,
    cipherB64: enc.cipherB64,
  };
  return JSON.stringify(envelope);
}

export async function importEncryptedVaultBackup(
  dek: CryptoKey,
  rawText: string,
  backupPassword: string
): Promise<number> {
  const envelope = JSON.parse(rawText) as Partial<VaultBackupEnvelope>;
  if (
    envelope.format !== 'noidoi-vault-backup-v1' ||
    !envelope.saltB64 ||
    !envelope.ivB64 ||
    !envelope.cipherB64
  ) {
    throw new Error('Fișierul nu este un backup valid de seif Noi Doi.');
  }

  const salt = base64ToBytes(envelope.saltB64);
  const backupKey = await deriveKeyFromPin(backupPassword, salt);
  let plainBytes: Uint8Array;
  try {
    plainBytes = await aesDecryptBytes(
      backupKey,
      envelope.ivB64,
      envelope.cipherB64
    );
  } catch {
    throw new Error('Parolă de backup incorectă sau fișier corupt.');
  }

  const parsed = JSON.parse(new TextDecoder().decode(plainBytes)) as {
    app?: string;
    albums?: string[];
    entries?: VaultExportEntry[];
  };
  if (parsed.app !== 'NoiDoiVault' || !Array.isArray(parsed.entries)) {
    throw new Error('Structura backup-ului nu este recunoscută.');
  }

  const cfg = await idbGet<StoredVaultConfig>(STORE_CONFIG, CONFIG_KEY);
  if (cfg && Array.isArray(parsed.albums)) {
    cfg.albums = Array.from(new Set([...cfg.albums, ...parsed.albums]));
    await idbPut(STORE_CONFIG, cfg);
  }

  let count = 0;
  for (const entry of parsed.entries) {
    const thumbBytes = entry.thumbB64 ? base64ToBytes(entry.thumbB64) : null;
    const blobBytes = base64ToBytes(entry.blobB64);

    const encMeta = await aesEncryptBytes(
      dek,
      new TextEncoder().encode(JSON.stringify(entry.meta))
    );
    const encThumb =
      thumbBytes && thumbBytes.length > 0
        ? await aesEncryptBytes(dek, thumbBytes)
        : {ivB64: '', cipherB64: ''};
    const encBlob = await aesEncryptBytes(dek, blobBytes);

    const record: StoredVaultRecord = {
      id: entry.meta.id,
      createdAt: entry.meta.date,
      metaIvB64: encMeta.ivB64,
      metaCipherB64: encMeta.cipherB64,
      thumbIvB64: encThumb.ivB64,
      thumbCipherB64: encThumb.cipherB64,
      blobIvB64: encBlob.ivB64,
      blobCipherB64: encBlob.cipherB64,
    };
    await idbPut(STORE_ITEMS, record);
    count++;
  }
  return count;
}

export async function readDecryptedVaultRecord(
  dek: CryptoKey,
  itemId: string
): Promise<{
  meta: VaultItemMetadata;
  thumbBytes: Uint8Array | null;
  blobBytes: Uint8Array;
} | null> {
  const rec = await idbGet<StoredVaultRecord>(STORE_ITEMS, itemId);
  if (!rec) return null;
  const metaBytes = await aesDecryptBytes(dek, rec.metaIvB64, rec.metaCipherB64);
  const meta = JSON.parse(
    new TextDecoder().decode(metaBytes)
  ) as VaultItemMetadata;
  const thumbBytes =
    rec.thumbIvB64 && rec.thumbCipherB64
      ? await aesDecryptBytes(dek, rec.thumbIvB64, rec.thumbCipherB64)
      : null;
  const blobBytes = await aesDecryptBytes(dek, rec.blobIvB64, rec.blobCipherB64);
  return {meta, thumbBytes, blobBytes};
}

export async function upsertVaultItemFromSync(
  dek: CryptoKey,
  meta: VaultItemMetadata,
  thumbBytes: Uint8Array | null,
  blobBytes: Uint8Array
): Promise<DecryptedVaultItem> {
  const encMeta = await aesEncryptBytes(
    dek,
    new TextEncoder().encode(JSON.stringify(meta))
  );
  const encThumb =
    thumbBytes && thumbBytes.length > 0
      ? await aesEncryptBytes(dek, thumbBytes)
      : {ivB64: '', cipherB64: ''};
  const encBlob = await aesEncryptBytes(dek, blobBytes);

  const record: StoredVaultRecord = {
    id: meta.id,
    createdAt: meta.date,
    metaIvB64: encMeta.ivB64,
    metaCipherB64: encMeta.cipherB64,
    thumbIvB64: encThumb.ivB64,
    thumbCipherB64: encThumb.cipherB64,
    blobIvB64: encBlob.ivB64,
    blobCipherB64: encBlob.cipherB64,
  };
  await idbPut(STORE_ITEMS, record);

  const cfg = await idbGet<StoredVaultConfig>(STORE_CONFIG, CONFIG_KEY);
  if (cfg && meta.album && !cfg.albums.includes(meta.album)) {
    cfg.albums = [...cfg.albums, meta.album];
    await idbPut(STORE_CONFIG, cfg);
  }

  const thumbUrl =
    thumbBytes && thumbBytes.length > 0
      ? URL.createObjectURL(
          new Blob([thumbBytes as unknown as BlobPart], {type: 'image/jpeg'})
        )
      : null;

  return {meta, thumbUrl};
}

