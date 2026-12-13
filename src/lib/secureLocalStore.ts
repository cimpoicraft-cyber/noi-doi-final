// Local AES-GCM 256-bit encrypted IndexedDB storage for private feature secrets:
// - Genie unsubmitted drafts & local private notes
// - Pending blind Roulette vote before reveal
// - Partner allergy & avoided food profiles
// - Private Sensate Focus partner reflections
// - Vacation voice memo teasers (audio blobs)

const SECURE_DB_NAME = 'noidoi_secure_features_v1';
const SECURE_DB_VERSION = 1;
const STORE_KEYS = 'crypto_keys';
const STORE_RECORDS = 'encrypted_records';
const MASTER_KEY_ID = 'local_master_aes_key';

let cachedKeyPromise: Promise<CryptoKey | null> | null = null;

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

function openSecureDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponibil'));
      return;
    }
    const req = indexedDB.open(SECURE_DB_NAME, SECURE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KEYS)) {
        db.createObjectStore(STORE_KEYS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        db.createObjectStore(STORE_RECORDS, {keyPath: 'id'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error || new Error('Nu am putut deschide stocarea securizată.'));
  });
}

async function getOrCreateLocalKey(): Promise<CryptoKey | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  if (cachedKeyPromise) return cachedKeyPromise;

  cachedKeyPromise = (async () => {
    try {
      const db = await openSecureDb();
      const existing = await new Promise<{id: string; key: CryptoKey} | undefined>(
        (resolve, reject) => {
          const tx = db.transaction(STORE_KEYS, 'readonly');
          const req = tx.objectStore(STORE_KEYS).get(MASTER_KEY_ID);
          req.onsuccess = () =>
            resolve(req.result as {id: string; key: CryptoKey} | undefined);
          req.onerror = () => reject(req.error);
        }
      );
      if (existing?.key) return existing.key;

      const generated = await crypto.subtle.generateKey(
        {name: 'AES-GCM', length: 256},
        false, // non-extractable key stored in IDB
        ['encrypt', 'decrypt']
      );
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_KEYS, 'readwrite');
        const req = tx.objectStore(STORE_KEYS).put({
          id: MASTER_KEY_ID,
          key: generated,
        });
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      return generated;
    } catch {
      return null;
    }
  })();

  return cachedKeyPromise;
}

interface EncryptedRecordRow {
  id: string;
  ivB64: string;
  cipherB64: string;
  updatedAt: number;
}

export async function setSecureItem<T>(id: string, value: T): Promise<void> {
  try {
    const key = await getOrCreateLocalKey();
    const db = await openSecureDb();
    const jsonBytes = new TextEncoder().encode(JSON.stringify(value));

    if (!key) {
      return;
    }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipherBuf = await crypto.subtle.encrypt(
      {name: 'AES-GCM', iv: iv as unknown as BufferSource},
      key,
      jsonBytes as unknown as BufferSource
    );
    const row: EncryptedRecordRow = {
      id,
      ivB64: bytesToBase64(iv),
      cipherB64: bytesToBase64(new Uint8Array(cipherBuf)),
      updatedAt: Date.now(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RECORDS, 'readwrite');
      const req = tx.objectStore(STORE_RECORDS).put(row);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Gracefully ignore when browser privacy mode restricts IDB
  }
}

export async function getSecureItem<T>(id: string, fallback: T): Promise<T> {
  try {
    const key = await getOrCreateLocalKey();
    if (!key) return fallback;
    const db = await openSecureDb();
    const row = await new Promise<EncryptedRecordRow | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_RECORDS, 'readonly');
        const req = tx.objectStore(STORE_RECORDS).get(id);
        req.onsuccess = () => resolve(req.result as EncryptedRecordRow | undefined);
        req.onerror = () => reject(req.error);
      }
    );
    if (!row || !row.ivB64 || !row.cipherB64) return fallback;

    const plainBuf = await crypto.subtle.decrypt(
      {name: 'AES-GCM', iv: base64ToBytes(row.ivB64) as unknown as BufferSource},
      key,
      base64ToBytes(row.cipherB64) as unknown as BufferSource
    );
    const decoded = new TextDecoder().decode(new Uint8Array(plainBuf));
    return JSON.parse(decoded) as T;
  } catch {
    return fallback;
  }
}

export async function deleteSecureItem(id: string): Promise<void> {
  try {
    const db = await openSecureDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RECORDS, 'readwrite');
      const req = tx.objectStore(STORE_RECORDS).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore IDB errors
  }
}

export async function wipeSecureFeaturesDb(): Promise<void> {
  cachedKeyPromise = null;
  try {
    const db = await openSecureDb();
    db.close();
  } catch {
    // Ignore
  }
  if (typeof indexedDB === 'undefined') return;
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(SECURE_DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}
