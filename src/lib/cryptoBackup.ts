import {AppState} from '../types';
import {INITIAL_STATE} from './storage';

interface EncryptedEnvelope {
  format: 'noidoi-encrypted-v1';
  salt: string;
  iv: string;
  ciphertext: string;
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

async function deriveAesKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptAppBackup(
  state: AppState,
  password: string
): Promise<string> {
  if (!password || password.length < 4) {
    throw new Error('Parola de criptare trebuie să aibă cel puțin 4 caractere.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(password, salt);

  const payload = JSON.stringify({
    app: 'NoiDoi',
    version: 1,
    exportedAt: new Date().toISOString(),
    state,
  });

  const encrypted = await crypto.subtle.encrypt(
    {name: 'AES-GCM', iv: iv as unknown as BufferSource},
    key,
    new TextEncoder().encode(payload)
  );

  const envelope: EncryptedEnvelope = {
    format: 'noidoi-encrypted-v1',
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
  };
  return JSON.stringify(envelope, null, 2);
}

export async function decryptAppBackup(
  rawFileText: string,
  password: string
): Promise<AppState> {
  if (!password) {
    throw new Error('Introdu parola cu care a fost criptat fișierul.');
  }

  let parsedEnvelope: Partial<EncryptedEnvelope>;
  try {
    parsedEnvelope = JSON.parse(rawFileText);
  } catch {
    throw new Error('Fișierul selectat nu este un backup valid Noi Doi.');
  }

  if (
    parsedEnvelope.format !== 'noidoi-encrypted-v1' ||
    !parsedEnvelope.salt ||
    !parsedEnvelope.iv ||
    !parsedEnvelope.ciphertext
  ) {
    throw new Error('Format de backup nerecunoscut sau corupt.');
  }

  const salt = base64ToBytes(parsedEnvelope.salt);
  const iv = base64ToBytes(parsedEnvelope.iv);
  const cipherBytes = base64ToBytes(parsedEnvelope.ciphertext);
  const key = await deriveAesKey(password, salt);

  let plainBuffer: ArrayBuffer;
  try {
    plainBuffer = await crypto.subtle.decrypt(
      {name: 'AES-GCM', iv: iv as unknown as BufferSource},
      key,
      cipherBytes as unknown as BufferSource
    );
  } catch {
    throw new Error('Parolă incorectă sau fișier deteriorat.');
  }

  const decoded = JSON.parse(new TextDecoder().decode(plainBuffer)) as {
    app?: string;
    state?: Partial<AppState>;
  };

  if (decoded.app !== 'NoiDoi' || !decoded.state) {
    throw new Error('Conținutul decriptat nu aparține aplicației Noi Doi.');
  }

  const imported = decoded.state;
  return {
    ...INITIAL_STATE,
    ...imported,
    partners:
      Array.isArray(imported.partners) && imported.partners.length === 2
        ? [
            {...INITIAL_STATE.partners[0], ...imported.partners[0]},
            {...INITIAL_STATE.partners[1], ...imported.partners[1]},
          ]
        : INITIAL_STATE.partners,
    settings: {
      ...INITIAL_STATE.settings,
      ...(imported.settings ?? {}),
      hasSeenWelcome: true,
    },
    fantasyVotes: {
      p1: imported.fantasyVotes?.p1 ?? {},
      p2: imported.fantasyVotes?.p2 ?? {},
    },
    quiz: {
      p1Answers: imported.quiz?.p1Answers ?? {},
      p2Answers: imported.quiz?.p2Answers ?? {},
      p1GuessesForP2: imported.quiz?.p1GuessesForP2 ?? {},
      p2GuessesForP1: imported.quiz?.p2GuessesForP1 ?? {},
    },
    specialDates: {
      ...INITIAL_STATE.specialDates,
      ...(imported.specialDates ?? {}),
    },
    rewards: {
      ...INITIAL_STATE.rewards,
      ...(imported.rewards ?? {}),
      claimedSurpriseIds: Array.isArray(imported.rewards?.claimedSurpriseIds)
        ? imported.rewards.claimedSurpriseIds
        : [],
    },
    eveningCountdown: {
      ...INITIAL_STATE.eveningCountdown,
      ...(imported.eveningCountdown ?? {}),
    },
    neverHaveIEver: {
      customStatements: Array.isArray(imported.neverHaveIEver?.customStatements)
        ? imported.neverHaveIEver.customStatements
        : [],
      dismissedIds: Array.isArray(imported.neverHaveIEver?.dismissedIds)
        ? imported.neverHaveIEver.dismissedIds
        : [],
      p1Answers: imported.neverHaveIEver?.p1Answers ?? {},
      p2Answers: imported.neverHaveIEver?.p2Answers ?? {},
    },
    bodyMap: {
      p1: {
        ...INITIAL_STATE.bodyMap.p1,
        ...(imported.bodyMap?.p1 ?? {}),
        zones: imported.bodyMap?.p1?.zones ?? {},
        history: Array.isArray(imported.bodyMap?.p1?.history)
          ? imported.bodyMap.p1.history
          : [],
      },
      p2: {
        ...INITIAL_STATE.bodyMap.p2,
        ...(imported.bodyMap?.p2 ?? {}),
        zones: imported.bodyMap?.p2?.zones ?? {},
        history: Array.isArray(imported.bodyMap?.p2?.history)
          ? imported.bodyMap.p2.history
          : [],
      },
    },
    sync: INITIAL_STATE.sync,
  };
}
