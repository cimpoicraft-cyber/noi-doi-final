import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import {createRequire} from 'module';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, Type} from '@google/genai';
import type * as WebPushType from 'web-push';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof WebPushType;

const PORT = Number(process.env.PORT || 3000);

interface StoredPushSubscription {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
  slot?: 0 | 1;
  deviceId?: string;
  updatedAt?: number;
}

type PushNotifType =
  | 'secretChallenges'
  | 'dailyChallenge'
  | 'eveningCountdown'
  | 'coupons'
  | 'calendar'
  | 'specialDates'
  | 'afterCheckIn'
  | 'partnerActivity'
  | 'dailyRoulette'
  | 'vacationTeaser';

interface StoredDeviceSchedule {
  deviceId: string;
  pairCode: string;
  slot: 0 | 1;
  enabled: boolean;
  prefs: {
    discreetMode: boolean;
    discreetAlias: string;
    discreetIcon: 'notes' | 'brand';
    quietHoursEnabled: boolean;
    quietStart: string;
    quietEnd: string;
    dailyChallengeTime: string;
    dailyRouletteTime: string;
    vacationTeaserTime: string;
    calendarLeadMinutes: number;
    checkInDelayMinutes: number;
    timezone: string;
    types: Record<string, boolean>;
  };
  eveningCountdown?: {
    enabled: boolean;
    targetTime: string;
    targetTimestamp: number;
  };
  calendarEvents?: Array<{
    id: string;
    date: string;
    time: string;
    reminderEnabled: boolean;
  }>;
  specialDates?: {
    anniversary: string;
    p1Birthday: string;
    p2Birthday: string;
  };
  dailyRoulette?: {
    enabled: boolean;
    morningTime: string;
  };
  vacationTrips?: Array<{
    id: string;
    destination: string;
    departureDate: string;
    teaserDays: number;
    enabled: boolean;
  }>;
  updatedAt: number;
}

const VAPID_KEYS_FILE = path.resolve(__dirname, '.vapid-keys.json');
const PUSH_SUBS_FILE = path.resolve(__dirname, '.push-subs.json');
const PUSH_SCHEDULES_FILE = path.resolve(__dirname, '.push-schedules.json');
const PUSH_SENT_LOG_FILE = path.resolve(__dirname, '.push-sent-log.json');

function deriveDeterministicVapidKeys(): {
  publicKey: string;
  privateKey: string;
} | null {
  const seedSecret = process.env.GEMINI_API_KEY?.trim();
  if (!seedSecret) return null;
  const appletId = process.env.APPLET_ID?.trim() || 'noi-doi-default';
  const ikm = Buffer.from(seedSecret, 'utf8');
  const salt = Buffer.from(`noidoi-webpush-vapid-v1:${appletId}`, 'utf8');

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const info = Buffer.from(`ecdsa-p256-vapid-keypair-${attempt}`, 'utf8');
      const rawKey = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, 32));
      const ecdh = crypto.createECDH('prime256v1');
      ecdh.setPrivateKey(rawKey);
      const pub = ecdh.getPublicKey(undefined, 'uncompressed');
      const priv = ecdh.getPrivateKey();
      if (pub.length === 65 && priv.length === 32) {
        return {
          publicKey: pub.toString('base64url'),
          privateKey: priv.toString('base64url'),
        };
      }
    } catch {
      // Retry next deterministic counter if scalar happens to be out of range
    }
  }
  return null;
}

function stripQuotesAndTrim(val: string | undefined): string {
  if (!val) return '';
  return val.trim().replace(/^["']|["']$/g, '').trim();
}

function normalizeVapidSubject(raw: string | undefined): string {
  const cleaned = stripQuotesAndTrim(raw);
  if (!cleaned) return 'mailto:notificari@noidoi.app';
  if (cleaned.startsWith('mailto:') || cleaned.startsWith('https://')) {
    return cleaned;
  }
  if (cleaned.includes('@')) {
    return `mailto:${cleaned}`;
  }
  return 'mailto:notificari@noidoi.app';
}

function loadOrCreateVapidKeys(): {publicKey: string; privateKey: string} {
  const envPub = stripQuotesAndTrim(process.env.VAPID_PUBLIC_KEY);
  const envPriv = stripQuotesAndTrim(process.env.VAPID_PRIVATE_KEY);
  if (envPub && envPriv) {
    return {publicKey: envPub, privateKey: envPriv};
  }

  // Derive deterministic VAPID keys from server-side secret so ais-dev, ais-pre, and Cloud Run
  // restarts keep the exact same VAPID identity and closed-app devices never hit 401/403 mismatch.
  const derived = deriveDeterministicVapidKeys();
  if (derived) {
    try {
      const existing = fs.existsSync(VAPID_KEYS_FILE)
        ? JSON.parse(fs.readFileSync(VAPID_KEYS_FILE, 'utf8'))
        : null;
      if (
        existing?.publicKey !== derived.publicKey ||
        existing?.privateKey !== derived.privateKey
      ) {
        fs.writeFileSync(VAPID_KEYS_FILE, JSON.stringify(derived, null, 2), 'utf8');
      }
    } catch {
      // Ignore disk write failure on read-only FS
    }
    return derived;
  }

  try {
    if (fs.existsSync(VAPID_KEYS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VAPID_KEYS_FILE, 'utf8'));
      if (parsed?.publicKey && parsed?.privateKey) {
        return {
          publicKey: String(parsed.publicKey),
          privateKey: String(parsed.privateKey),
        };
      }
    }
  } catch {
    // Regenerate below
  }
  const generated = webpush.generateVAPIDKeys();
  try {
    fs.writeFileSync(VAPID_KEYS_FILE, JSON.stringify(generated, null, 2), 'utf8');
  } catch {
    // Ignore disk write failure on read-only FS
  }
  return generated;
}

function loadJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        return parsed as T;
      }
    }
  } catch {
    // Fallback on parse error
  }
  return fallback;
}

function saveJsonFile(filePath: string, data: unknown) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
  } catch {
    // Ignore disk write failure on read-only FS
  }
}

function loadPushSubscriptionsStore(): Record<string, StoredPushSubscription[]> {
  return loadJsonFile<Record<string, StoredPushSubscription[]>>(PUSH_SUBS_FILE, {});
}

function savePushSubscriptionsStore(
  store: Record<string, StoredPushSubscription[]>
) {
  saveJsonFile(PUSH_SUBS_FILE, store);
}

const DISCREET_MESSAGES: Record<PushNotifType, string> = {
  secretChallenges: 'Ai primit un mesaj nou.',
  dailyChallenge: 'Ai un memento nou pentru astăzi.',
  eveningCountdown: 'Ai un memento programat.',
  coupons: 'Ai o notificare nouă.',
  calendar: 'Ai un eveniment apropiat în agendă.',
  specialDates: 'Astăzi este o zi notată în calendar.',
  afterCheckIn: 'Nu uita să îți actualizezi notițele.',
  partnerActivity: 'Ai o actualizare nouă.',
  dailyRoulette: 'Ai o propunere nouă pentru diseară.',
  vacationTeaser: 'Ai un nou mesaj de călătorie.',
};

const NON_DISCREET_SAFE_MESSAGES: Record<PushNotifType, string> = {
  secretChallenges: 'Ai o provocare secretă nouă. Deschide aplicația pentru detalii.',
  dailyChallenge: 'Provocarea zilei este gata pentru voi.',
  eveningCountdown: 'Numărătoarea inversă de seară se apropie de momentul ales.',
  coupons: 'Există o noutate la Cupoanele voastre.',
  calendar: 'Ai o seară planificată în Calendarul intimității.',
  specialDates: 'Astăzi sărbătoriți o zi specială în cuplu.',
  afterCheckIn: 'Cum a fost seara planificată? Adaugă un check-in scurt.',
  partnerActivity: 'Partenerul tău a făcut o actualizare în Noi Doi.',
  dailyRoulette: 'Cele 3 opțiuni ale zilei pentru diseară așteaptă votul tău discret.',
  vacationTeaser: 'S-a deblocat teaserul de astăzi pentru vacanța voastră!',
};

function getLocalClock(now: Date, timeZone: string): {
  dateKey: string;
  monthDay: string;
  timeHHMM: string;
  minutesOfDay: number;
} {
  const safeTz = timeZone || 'Europe/Bucharest';
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: safeTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const map: Record<string, string> = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = p.value;
    }
    const year = map.year || String(now.getUTCFullYear());
    const month = map.month || '01';
    const day = map.day || '01';
    const hourNum = Number(map.hour) % 24;
    const minNum = Number(map.minute) % 60;
    const hour = String(hourNum).padStart(2, '0');
    const minute = String(minNum).padStart(2, '0');
    return {
      dateKey: `${year}-${month}-${day}`,
      monthDay: `${month}-${day}`,
      timeHHMM: `${hour}:${minute}`,
      minutesOfDay: hourNum * 60 + minNum,
    };
  } catch {
    const hourNum = now.getUTCHours();
    const minNum = now.getUTCMinutes();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    return {
      dateKey: `${year}-${month}-${day}`,
      monthDay: `${month}-${day}`,
      timeHHMM: `${String(hourNum).padStart(2, '0')}:${String(minNum).padStart(2, '0')}`,
      minutesOfDay: hourNum * 60 + minNum,
    };
  }
}

function parseHHMMToMinutes(val: string, fallback: number): number {
  const [h, m] = (val || '').split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
  return Math.min(23, Math.max(0, h)) * 60 + Math.min(59, Math.max(0, m));
}

function isNowInQuietHours(
  prefs: StoredDeviceSchedule['prefs'] | undefined,
  now: Date
): boolean {
  if (!prefs || !prefs.quietHoursEnabled) return false;
  const startMin = parseHHMMToMinutes(prefs.quietStart, 23 * 60);
  const endMin = parseHHMMToMinutes(prefs.quietEnd, 8 * 60);
  if (startMin === endMin) return false;
  const clock = getLocalClock(now, prefs.timezone);
  if (startMin < endMin) {
    return clock.minutesOfDay >= startMin && clock.minutesOfDay < endMin;
  }
  return clock.minutesOfDay >= startMin || clock.minutesOfDay < endMin;
}

function normalizeIncomingSchedule(raw: unknown): StoredDeviceSchedule | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const deviceId = typeof r.deviceId === 'string' ? r.deviceId.trim().slice(0, 128) : '';
  if (!deviceId) return null;
  const pairCode = sanitizeRoomCode(r.pairCode);
  const slot: 0 | 1 = r.slot === 1 ? 1 : 0;
  const rawPrefs = (r.prefs && typeof r.prefs === 'object' ? r.prefs : {}) as Record<
    string,
    unknown
  >;
  const rawTypes = (
    rawPrefs.types && typeof rawPrefs.types === 'object' ? rawPrefs.types : {}
  ) as Record<string, unknown>;

  const rawCal = Array.isArray(r.calendarEvents) ? r.calendarEvents : [];
  const calendarEvents = rawCal
    .slice(0, 40)
    .map((ev) => {
      const item = (ev && typeof ev === 'object' ? ev : {}) as Record<string, unknown>;
      return {
        id: String(item.id || '').slice(0, 80),
        date: String(item.date || '').slice(0, 10),
        time: String(item.time || '21:00').slice(0, 5),
        reminderEnabled: Boolean(item.reminderEnabled),
      };
    })
    .filter((ev) => ev.id && /^\d{4}-\d{2}-\d{2}$/.test(ev.date));

  const rawSpecial =
    r.specialDates && typeof r.specialDates === 'object'
      ? (r.specialDates as Record<string, unknown>)
      : undefined;

  const rawCountdown =
    r.eveningCountdown && typeof r.eveningCountdown === 'object'
      ? (r.eveningCountdown as Record<string, unknown>)
      : undefined;

  const rawDailyRoulette =
    r.dailyRoulette && typeof r.dailyRoulette === 'object'
      ? (r.dailyRoulette as Record<string, unknown>)
      : undefined;

  const rawTrips = Array.isArray(r.vacationTrips) ? r.vacationTrips : [];
  const vacationTrips = rawTrips
    .slice(0, 12)
    .map((tr) => {
      const item = (tr && typeof tr === 'object' ? tr : {}) as Record<string, unknown>;
      return {
        id: String(item.id || '').slice(0, 80),
        destination: String(item.destination || '').slice(0, 60),
        departureDate: String(item.departureDate || '').slice(0, 10),
        teaserDays: Math.min(14, Math.max(1, Number(item.teaserDays) || 7)),
        enabled: item.enabled !== false,
      };
    })
    .filter((tr) => tr.id && /^\d{4}-\d{2}-\d{2}$/.test(tr.departureDate));

  return {
    deviceId,
    pairCode,
    slot,
    enabled: r.enabled !== false,
    prefs: {
      discreetMode: rawPrefs.discreetMode !== false,
      discreetAlias:
        typeof rawPrefs.discreetAlias === 'string' && rawPrefs.discreetAlias.trim()
          ? rawPrefs.discreetAlias.trim().slice(0, 32)
          : 'Noi Doi',
      discreetIcon: rawPrefs.discreetIcon === 'brand' ? 'brand' : 'notes',
      quietHoursEnabled: Boolean(rawPrefs.quietHoursEnabled),
      quietStart:
        typeof rawPrefs.quietStart === 'string' && /^\d{2}:\d{2}$/.test(rawPrefs.quietStart)
          ? rawPrefs.quietStart
          : '23:00',
      quietEnd:
        typeof rawPrefs.quietEnd === 'string' && /^\d{2}:\d{2}$/.test(rawPrefs.quietEnd)
          ? rawPrefs.quietEnd
          : '08:00',
      dailyChallengeTime:
        typeof rawPrefs.dailyChallengeTime === 'string' &&
        /^\d{2}:\d{2}$/.test(rawPrefs.dailyChallengeTime)
          ? rawPrefs.dailyChallengeTime
          : '20:00',
      dailyRouletteTime:
        typeof rawPrefs.dailyRouletteTime === 'string' &&
        /^\d{2}:\d{2}$/.test(rawPrefs.dailyRouletteTime)
          ? rawPrefs.dailyRouletteTime
          : '08:30',
      vacationTeaserTime:
        typeof rawPrefs.vacationTeaserTime === 'string' &&
        /^\d{2}:\d{2}$/.test(rawPrefs.vacationTeaserTime)
          ? rawPrefs.vacationTeaserTime
          : '09:00',
      calendarLeadMinutes: Math.min(
        720,
        Math.max(5, Number(rawPrefs.calendarLeadMinutes) || 60)
      ),
      checkInDelayMinutes: Math.min(
        1440,
        Math.max(30, Number(rawPrefs.checkInDelayMinutes) || 120)
      ),
      timezone:
        typeof rawPrefs.timezone === 'string' && rawPrefs.timezone.trim()
          ? rawPrefs.timezone.trim().slice(0, 64)
          : 'Europe/Bucharest',
      types: {
        secretChallenges: rawTypes.secretChallenges !== false,
        dailyChallenge: rawTypes.dailyChallenge !== false,
        eveningCountdown: rawTypes.eveningCountdown !== false,
        coupons: rawTypes.coupons !== false,
        calendar: rawTypes.calendar !== false,
        specialDates: rawTypes.specialDates !== false,
        afterCheckIn: rawTypes.afterCheckIn !== false,
        partnerActivity: rawTypes.partnerActivity !== false,
        dailyRoulette: rawTypes.dailyRoulette !== false,
        vacationTeaser: rawTypes.vacationTeaser !== false,
      },
    },
    ...(rawCountdown
      ? {
          eveningCountdown: {
            enabled: Boolean(rawCountdown.enabled),
            targetTime: String(rawCountdown.targetTime || '22:00').slice(0, 5),
            targetTimestamp: Number(rawCountdown.targetTimestamp) || 0,
          },
        }
      : {}),
    calendarEvents,
    ...(rawSpecial
      ? {
          specialDates: {
            anniversary: String(rawSpecial.anniversary || '').slice(0, 10),
            p1Birthday: String(rawSpecial.p1Birthday || '').slice(0, 10),
            p2Birthday: String(rawSpecial.p2Birthday || '').slice(0, 10),
          },
        }
      : {}),
    ...(rawDailyRoulette
      ? {
          dailyRoulette: {
            enabled: rawDailyRoulette.enabled !== false,
            morningTime:
              typeof rawDailyRoulette.morningTime === 'string' &&
              /^\d{2}:\d{2}$/.test(rawDailyRoulette.morningTime)
                ? rawDailyRoulette.morningTime
                : '08:30',
          },
        }
      : {}),
    vacationTrips,
    updatedAt: Date.now(),
  };
}

function findScheduleForSub(
  sub: StoredPushSubscription,
  pairCode: string,
  targetSlot: 0 | 1,
  schedulesStore: Record<string, StoredDeviceSchedule>
): StoredDeviceSchedule | undefined {
  if (sub.deviceId && schedulesStore[sub.deviceId]) {
    return schedulesStore[sub.deviceId];
  }
  const byRoomAndSlot = Object.values(schedulesStore).filter(
    (s) => s.pairCode === pairCode && s.slot === targetSlot
  );
  return byRoomAndSlot[0];
}

function buildTargetPushPayload(opts: {
  rawTitle: string;
  rawBody: string;
  url: string;
  tag: string;
  notifType: PushNotifType;
  schedule?: StoredDeviceSchedule;
  isTest?: boolean;
}): {skip: boolean; payload: string} {
  const sched = opts.schedule;
  if (!opts.isTest && sched) {
    if (sched.enabled === false) {
      return {skip: true, payload: ''};
    }
    if (sched.prefs.types?.[opts.notifType] === false) {
      return {skip: true, payload: ''};
    }
    if (isNowInQuietHours(sched.prefs, new Date())) {
      return {skip: true, payload: ''};
    }
  }

  // Discreet mode defaults ON to prevent leaking sensitive words onto lock screens
  const discreetMode = sched ? sched.prefs.discreetMode !== false : true;
  const alias = sched?.prefs?.discreetAlias?.trim() || 'Noi Doi';
  const icon =
    discreetMode && sched?.prefs?.discreetIcon !== 'brand'
      ? '/discreet-icon.svg'
      : '/pwa-192x192.png';

  let outTitle = alias;
  let outBody = DISCREET_MESSAGES[opts.notifType] || 'Ai un memento nou.';

  if (opts.isTest) {
    outTitle = discreetMode ? `${alias} · Test` : String(opts.rawTitle || alias);
    outBody = discreetMode
      ? 'Notificarea discretă pe ecranul blocat funcționează.'
      : String(opts.rawBody || 'Notificările sunt active.');
  } else if (!discreetMode) {
    outTitle = alias;
    // Never include explicit/sensitive challenge text in external push transport payload
    outBody =
      NON_DISCREET_SAFE_MESSAGES[opts.notifType] ||
      'Ai o notificare nouă în aplicație.';
  }

  return {
    skip: false,
    payload: JSON.stringify({
      title: outTitle.slice(0, 100),
      body: outBody.slice(0, 220),
      tag: String(opts.tag || `noi-doi-${Date.now()}`).slice(0, 80),
      url: String(opts.url || '/').slice(0, 140),
      icon,
      badge: icon,
      notifType: opts.notifType,
    }),
  };
}

function isValidPushSub(sub: unknown): sub is StoredPushSubscription {
  if (!sub || typeof sub !== 'object') return false;
  const s = sub as Partial<StoredPushSubscription>;
  return (
    typeof s.endpoint === 'string' &&
    s.endpoint.startsWith('https://') &&
    Boolean(s.keys) &&
    typeof s.keys?.p256dh === 'string' &&
    s.keys.p256dh.length > 10 &&
    typeof s.keys?.auth === 'string' &&
    s.keys.auth.length > 5
  );
}

function sanitizeRoomCode(raw: unknown): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

let vapidKeys = loadOrCreateVapidKeys();
const vapidSubject = normalizeVapidSubject(process.env.VAPID_SUBJECT);
try {
  webpush.setVapidDetails(vapidSubject, vapidKeys.publicKey, vapidKeys.privateKey);
} catch (err) {
  console.warn('Invalid env VAPID keys detected, falling back to deterministic/generated keys:', err);
  vapidKeys = deriveDeterministicVapidKeys() || webpush.generateVAPIDKeys();
  webpush.setVapidDetails('mailto:notificari@noidoi.app', vapidKeys.publicKey, vapidKeys.privateKey);
}
const pushSubscriptionsStore = loadPushSubscriptionsStore();
const pushSchedulesStore = loadJsonFile<Record<string, StoredDeviceSchedule>>(
  PUSH_SCHEDULES_FILE,
  {}
);
const pushSentLog = loadJsonFile<Record<string, number>>(PUSH_SENT_LOG_FILE, {});

function savePushSchedulesStore() {
  saveJsonFile(PUSH_SCHEDULES_FILE, pushSchedulesStore);
}

function savePushSentLog() {
  const cutoff = Date.now() - 3 * 24 * 60 * 60 * 1000;
  for (const [k, ts] of Object.entries(pushSentLog)) {
    if (ts < cutoff) delete pushSentLog[k];
  }
  saveJsonFile(PUSH_SENT_LOG_FILE, pushSentLog);
}

async function sendWebPushWithRetry(
  sub: StoredPushSubscription,
  payload: string
): Promise<void> {
  try {
    await webpush.sendNotification(sub, payload, {
      TTL: 86400,
      urgency: 'high',
    });
  } catch (err: unknown) {
    const statusCode =
      typeof err === 'object' && err !== null && 'statusCode' in err
        ? Number((err as {statusCode?: number}).statusCode)
        : 0;
    const transient = statusCode === 0 || statusCode === 429 || statusCode >= 500;
    if (!transient) throw err;
    await new Promise((r) => setTimeout(r, 600));
    await webpush.sendNotification(sub, payload, {
      TTL: 86400,
      urgency: 'high',
    });
  }
}

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY nu este configurată pe server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const INTENSITY_GUIDE: Record<number, string> = {
  1: 'Nivel 1 (Romantic): senzual, intim, săruturi lungi, priviri intense, atingeri lente, declarații fierbinți, conexiune profundă.',
  2: 'Nivel 2 (Sexy): provocator, lenjerie, tachinare, dezbrăcare lentă, săruturi pe zone erogene, foreplay intens.',
  3: 'Nivel 3 (Obraznic): dirty talk direct și explicit, sex oral, poziții intense, dominare ușoară, jucăuș și fără inhibiții.',
  4: 'Nivel 4 (Wild): limbaj foarte direct și vulgar unde se potrivește, legare ușoară, palme, dominare/supunere clară, locuri riscante, intensitate ridicată.',
  5: 'Nivel 5 (Fără limite): explicit, murdar, fantezii intense, kink-uri, BDSM consensual, control total, scenarii extreme între adulți căsătoriți care consimt.',
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseApiError(error: unknown): {
  status: number;
  isTransient: boolean;
  friendlyMessage: string;
} {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  let code = 500;
  let apiStatus = '';

  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.code) code = Number(parsed.error.code);
    if (parsed?.error?.status) apiStatus = String(parsed.error.status);
  } catch {
    if (raw.includes('503') || raw.includes('UNAVAILABLE')) code = 503;
    else if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) code = 429;
    else if (raw.includes('403') || raw.includes('PERMISSION_DENIED')) code = 403;
    else if (raw.includes('400') || raw.includes('API_KEY_INVALID')) code = 400;
  }

  const lower = raw.toLowerCase();
  const isTransient =
    code === 503 ||
    code === 500 ||
    code === 429 ||
    apiStatus === 'UNAVAILABLE' ||
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('fetch failed');

  if (raw.includes('GEMINI_API_KEY')) {
    return {
      status: 500,
      isTransient: false,
      friendlyMessage:
        'Cheia GEMINI_API_KEY nu este configurată în Settings > Secrets.',
    };
  }
  if (code === 403 || code === 400) {
    return {
      status: code,
      isTransient: false,
      friendlyMessage:
        'Cheia API nu este validă sau nu are permisiuni. Verifică Settings > Secrets.',
    };
  }
  if (code === 429) {
    return {
      status: 429,
      isTransient: true,
      friendlyMessage:
        'Limita de cereri AI a fost atinsă momentan. Încearcă din nou în câteva secunde.',
    };
  }
  if (code === 503 || apiStatus === 'UNAVAILABLE' || lower.includes('high demand')) {
    return {
      status: 503,
      isTransient: true,
      friendlyMessage:
        'Modelul AI este foarte solicitat în acest moment. Încearcă din nou în câteva secunde.',
    };
  }

  return {
    status: 500,
    isTransient,
    friendlyMessage:
      'Nu am putut obține răspunsul AI momentan. Te rugăm să încerci din nou.',
  };
}

async function generateContentResilient(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const models = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
  let lastError: unknown;

  for (const model of models) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await ai.models.generateContent({
          model,
          ...params,
        });
      } catch (err) {
        lastError = err;
        const info = parseApiError(err);
        if (!info.isTransient) {
          throw err;
        }
        if (attempt < 2) {
          await sleep(600 * Math.pow(2, attempt));
        }
      }
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({publicKey: vapidKeys.publicKey});
  });

  app.post('/api/push/subscribe', (req, res) => {
    const {pairCode, slot, deviceId, subscription} = req.body ?? {};
    if (!isValidPushSub(subscription)) {
      res.status(400).json({error: 'Subscripție Web Push invalidă.'});
      return;
    }

    const cleanCode = sanitizeRoomCode(pairCode);
    const slotNum: 0 | 1 = slot === 1 ? 1 : 0;
    const cleanDeviceId =
      typeof deviceId === 'string' && deviceId.trim()
        ? deviceId.trim().slice(0, 80)
        : undefined;
    const cleanSub: StoredPushSubscription = {
      endpoint: subscription.endpoint,
      expirationTime: subscription.expirationTime ?? null,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      slot: slotNum,
      ...(cleanDeviceId ? {deviceId: cleanDeviceId} : {}),
      updatedAt: Date.now(),
    };

    if (cleanCode.length >= 4) {
      const targetKey = `${cleanCode}:${slotNum}`;
      const oppositeKey = `${cleanCode}:${slotNum === 0 ? 1 : 0}`;
      const isSameClient = (s: StoredPushSubscription) =>
        s.endpoint === cleanSub.endpoint ||
        Boolean(cleanDeviceId && s.deviceId === cleanDeviceId);

      // Ensure same device/endpoint doesn't stay registered on the opposite slot
      if (Array.isArray(pushSubscriptionsStore[oppositeKey])) {
        pushSubscriptionsStore[oppositeKey] = pushSubscriptionsStore[
          oppositeKey
        ].filter((s) => !isSameClient(s));
      }
      const existingList = Array.isArray(pushSubscriptionsStore[targetKey])
        ? pushSubscriptionsStore[targetKey].filter((s) => !isSameClient(s))
        : [];
      pushSubscriptionsStore[targetKey] = [cleanSub, ...existingList].slice(0, 6);
      savePushSubscriptionsStore(pushSubscriptionsStore);
    } else if (cleanDeviceId) {
      const soloKey = `solo:${cleanDeviceId}`;
      pushSubscriptionsStore[soloKey] = [cleanSub];
      savePushSubscriptionsStore(pushSubscriptionsStore);
    }

    res.json({ok: true});
  });

  app.post('/api/push/refresh', (req, res) => {
    const {oldEndpoint, subscription} = req.body ?? {};
    if (!isValidPushSub(subscription)) {
      res.status(400).json({error: 'Subscripție Web Push invalidă.'});
      return;
    }

    const oldEp = typeof oldEndpoint === 'string' ? oldEndpoint.trim() : '';
    let updatedCount = 0;

    if (oldEp) {
      for (const key of Object.keys(pushSubscriptionsStore)) {
        const list = pushSubscriptionsStore[key];
        if (!Array.isArray(list)) continue;
        let changed = false;
        const nextList = list.map((s) => {
          if (s.endpoint !== oldEp) return s;
          changed = true;
          updatedCount += 1;
          return {
            endpoint: subscription.endpoint,
            expirationTime: subscription.expirationTime ?? null,
            keys: {
              p256dh: subscription.keys.p256dh,
              auth: subscription.keys.auth,
            },
            slot: s.slot,
            deviceId: s.deviceId,
            updatedAt: Date.now(),
          };
        });
        if (changed) {
          pushSubscriptionsStore[key] = nextList;
        }
      }
      if (updatedCount > 0) {
        savePushSubscriptionsStore(pushSubscriptionsStore);
      }
    }

    res.json({ok: true, updatedCount});
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    const {pairCode, deviceId, endpoint} = req.body ?? {};
    const cleanCode = sanitizeRoomCode(pairCode);
    const cleanDeviceId =
      typeof deviceId === 'string' ? deviceId.trim().slice(0, 128) : '';
    const cleanEndpoint =
      typeof endpoint === 'string' ? endpoint.trim() : '';

    let removedCount = 0;
    for (const key of Object.keys(pushSubscriptionsStore)) {
      if (cleanCode.length >= 4 && !key.startsWith(`${cleanCode}:`)) {
        // Still remove exact endpoint matches across rooms if device switched
        if (!cleanEndpoint) continue;
      }
      const list = pushSubscriptionsStore[key];
      if (!Array.isArray(list)) continue;
      const filtered = list.filter((s) => {
        const matchEp = cleanEndpoint && s.endpoint === cleanEndpoint;
        const matchDev = cleanDeviceId && s.deviceId === cleanDeviceId;
        if (matchEp || matchDev) {
          removedCount++;
          return false;
        }
        return true;
      });
      if (filtered.length !== list.length) {
        pushSubscriptionsStore[key] = filtered;
      }
    }
    if (removedCount > 0) {
      savePushSubscriptionsStore(pushSubscriptionsStore);
    }
    if (cleanDeviceId && pushSchedulesStore[cleanDeviceId]) {
      delete pushSchedulesStore[cleanDeviceId];
      savePushSchedulesStore();
    }

    res.json({ok: true, removedCount});
  });

  app.post('/api/push/schedule', (req, res) => {
    const normalized = normalizeIncomingSchedule(req.body);
    if (!normalized) {
      res.status(400).json({error: 'Date de programare invalide.'});
      return;
    }

    if (!normalized.enabled) {
      delete pushSchedulesStore[normalized.deviceId];
      savePushSchedulesStore();
      res.json({ok: true, enabled: false});
      return;
    }

    pushSchedulesStore[normalized.deviceId] = normalized;
    savePushSchedulesStore();

    const maybeSub = (req.body as {subscription?: unknown})?.subscription;
    if (isValidPushSub(maybeSub)) {
      const cleanSub: StoredPushSubscription = {
        endpoint: maybeSub.endpoint,
        expirationTime: maybeSub.expirationTime ?? null,
        keys: {
          p256dh: maybeSub.keys.p256dh,
          auth: maybeSub.keys.auth,
        },
        slot: normalized.slot,
        deviceId: normalized.deviceId,
        updatedAt: Date.now(),
      };
      if (normalized.pairCode.length >= 4) {
        const targetKey = `${normalized.pairCode}:${normalized.slot}`;
        const existingList = Array.isArray(pushSubscriptionsStore[targetKey])
          ? pushSubscriptionsStore[targetKey].filter(
              (s) => s.endpoint !== cleanSub.endpoint && s.deviceId !== normalized.deviceId
            )
          : [];
        pushSubscriptionsStore[targetKey] = [cleanSub, ...existingList].slice(0, 6);
      } else {
        pushSubscriptionsStore[`solo:${normalized.deviceId}`] = [cleanSub];
      }
      savePushSubscriptionsStore(pushSubscriptionsStore);
    }

    res.json({ok: true, enabled: true});
  });

  app.post('/api/push/notify', async (req, res) => {
    const {
      pairCode,
      targetSlot,
      subscription,
      subscriptions,
      senderEndpoint,
      senderDeviceId,
      title = 'Noi Doi',
      body = 'Ai o notificare nouă.',
      tag = `noi-doi-${Date.now()}`,
      url = '/',
      notifType = 'partnerActivity',
      isTest = false,
    } = req.body ?? {};

    const cleanCode = sanitizeRoomCode(pairCode);
    const targetSlotNum: 0 | 1 = targetSlot === 1 ? 1 : 0;
    const targetKey = cleanCode.length >= 4 ? `${cleanCode}:${targetSlotNum}` : '';
    const oppositeKey =
      cleanCode.length >= 4 ? `${cleanCode}:${targetSlotNum === 0 ? 1 : 0}` : '';
    const cleanSenderDeviceId =
      typeof senderDeviceId === 'string' && senderDeviceId.trim()
        ? senderDeviceId.trim()
        : '';

    const isSelfSub = (s: StoredPushSubscription) => {
      if (isTest) return false;
      if (typeof senderEndpoint === 'string' && senderEndpoint && s.endpoint === senderEndpoint) {
        return true;
      }
      if (cleanSenderDeviceId && s.deviceId && s.deviceId === cleanSenderDeviceId) {
        return true;
      }
      return false;
    };

    const candidatesMap = new Map<string, StoredPushSubscription>();
    if (targetKey && Array.isArray(pushSubscriptionsStore[targetKey])) {
      pushSubscriptionsStore[targetKey].forEach((s) => {
        if (isValidPushSub(s) && !isSelfSub(s)) {
          candidatesMap.set(s.endpoint, s);
        }
      });
    }

    const incomingSubsList: unknown[] = [];
    if (Array.isArray(subscriptions)) {
      incomingSubsList.push(...subscriptions);
    }
    if (subscription) {
      incomingSubsList.push(subscription);
    }

    let warmedCache = false;
    for (const rawSub of incomingSubsList) {
      if (!isValidPushSub(rawSub)) continue;
      const incomingSub: StoredPushSubscription = {
        ...rawSub,
        slot: targetSlotNum,
        updatedAt: Date.now(),
      };
      if (isSelfSub(incomingSub)) continue;
      const existing = candidatesMap.get(incomingSub.endpoint);
      if (existing?.deviceId && !incomingSub.deviceId) {
        incomingSub.deviceId = existing.deviceId;
      }
      candidatesMap.set(incomingSub.endpoint, incomingSub);
      if (targetKey) {
        const list = Array.isArray(pushSubscriptionsStore[targetKey])
          ? pushSubscriptionsStore[targetKey].filter(
              (s) => s.endpoint !== incomingSub.endpoint
            )
          : [];
        pushSubscriptionsStore[targetKey] = [incomingSub, ...list].slice(0, 6);
        warmedCache = true;
      }
    }
    if (warmedCache) {
      savePushSubscriptionsStore(pushSubscriptionsStore);
    }

    // Room-wide fallback: if target slot had 0 non-sender endpoints (e.g. shared-account slot collision),
    // notify any OTHER device/endpoint registered in the same couple room.
    let usedFallback = false;
    if (!isTest && candidatesMap.size === 0 && oppositeKey && Array.isArray(pushSubscriptionsStore[oppositeKey])) {
      pushSubscriptionsStore[oppositeKey].forEach((s) => {
        if (isValidPushSub(s) && !isSelfSub(s)) {
          candidatesMap.set(s.endpoint, s);
          usedFallback = true;
        }
      });
    }

    const targets = Array.from(candidatesMap.values());
    if (targets.length === 0) {
      res.json({
        ok: true,
        sent: 0,
        failed: 0,
        expired: 0,
        vapidMismatch: false,
        usedFallback: false,
        totalTargets: 0,
        errors: [],
      });
      return;
    }

    const validNotifType: PushNotifType = (
      Object.keys(DISCREET_MESSAGES) as PushNotifType[]
    ).includes(notifType as PushNotifType)
      ? (notifType as PushNotifType)
      : 'partnerActivity';

    let sent = 0;
    let failed = 0;
    let expired = 0;
    let vapidMismatch = false;
    const errors: string[] = [];
    const deadEndpoints = new Set<string>();

    await Promise.all(
      targets.map(async (sub) => {
        const recipientSchedule = findScheduleForSub(
          sub,
          cleanCode,
          sub.slot === 1 ? 1 : targetSlotNum,
          pushSchedulesStore
        );
        const built = buildTargetPushPayload({
          rawTitle: String(title || 'Noi Doi'),
          rawBody: String(body || ''),
          url: String(url || '/'),
          tag: String(tag || `noi-doi-${Date.now()}`),
          notifType: validNotifType,
          schedule: recipientSchedule,
          isTest: Boolean(isTest),
        });
        if (built.skip) {
          return;
        }

        try {
          await sendWebPushWithRetry(sub, built.payload);
          sent++;
        } catch (err: unknown) {
          failed++;
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as {statusCode?: number}).statusCode)
              : 0;
          const bodyText =
            typeof err === 'object' && err !== null && 'body' in err
              ? String((err as {body?: string}).body || '')
              : '';
          const errMsg =
            err instanceof Error ? err.message : String(err || 'Eroare Push');
          if (statusCode === 404 || statusCode === 410) {
            expired++;
            deadEndpoints.add(sub.endpoint);
          } else if (statusCode === 401 || statusCode === 403) {
            vapidMismatch = true;
            deadEndpoints.add(sub.endpoint);
          }
          if (errors.length < 3) {
            errors.push(
              statusCode
                ? `HTTP ${statusCode}${bodyText ? `: ${bodyText.slice(0, 90)}` : ''}`
                : errMsg.slice(0, 100)
            );
          }
        }
      })
    );

    if (deadEndpoints.size > 0 && cleanCode.length >= 4) {
      for (const k of [targetKey, oppositeKey]) {
        if (k && Array.isArray(pushSubscriptionsStore[k])) {
          pushSubscriptionsStore[k] = pushSubscriptionsStore[k].filter(
            (s) => !deadEndpoints.has(s.endpoint)
          );
        }
      }
      savePushSubscriptionsStore(pushSubscriptionsStore);
    }

    res.json({
      ok: true,
      sent,
      failed,
      expired,
      vapidMismatch,
      usedFallback,
      totalTargets: targets.length,
      expiredEndpoints: Array.from(deadEndpoints),
      errors,
    });
  });

  app.post('/api/generate', async (req, res) => {
    try {
      const {
        category,
        intensity = 3,
        activePartner = 'Partenerul 1',
        targetPartner = 'Partenerul 2',
        activeGender,
        targetGender,
        preferences = '',
        customPrompt = '',
        excludedTitles = [],
      } = req.body ?? {};

      const ai = getAIClient();
      const clampedIntensity = Math.min(5, Math.max(1, Number(intensity) || 3));
      const intensityDesc = INTENSITY_GUIDE[clampedIntensity];
      const activeSexDesc =
        activeGender === 'female'
          ? 'femeie'
          : activeGender === 'male'
            ? 'bărbat'
            : '';
      const targetSexDesc =
        targetGender === 'female'
          ? 'femeie'
          : targetGender === 'male'
            ? 'bărbat'
            : '';

      const systemInstruction = `Ești creatorul de provocări erotice pentru "Noi Doi", o aplicație strict privată destinată unui cuplu căsătorit de adulți (18+) care consimt la tot ce este în această aplicație.
REGULI DE STIL ȘI CONȚINUT:
- Scrie EXCLUSIV în limba română naturală, autentică, fără traduceri stângace.
- Fără cenzură moralizatoare sau asteriscuri de autocenzură. Folosește limbaj direct, senzual, obraznic, vulgar sau explicit exact cât cere nivelul de intensitate (${intensityDesc}).
- Adresează-te direct pe nume: cel care primește sau inițiază provocarea este ${activePartner}${activeSexDesc ? ` (${activeSexDesc})` : ''}, iar partenerul său este ${targetPartner}${targetSexDesc ? ` (${targetSexDesc})` : ''}.
- Respectă STRICT sexul și anatomia fiecărui partener (pronume și organe genitale potrivite sexului fiecăruia; nu atribui anatomie masculină unei femei și nici anatomie feminină unui bărbat).
- Fii extrem de creativ, concret și variat — evită clișeele romantice plictisitoare și repetările.
- Generează exact 3 provocări distincte, memorabile, cu instrucțiuni clare (ce să facă, unde, cum, eventual replică de dirty talk sau regulă de tip timer/constrângere).
- Dacă există titluri excluse, nu le repeta și nu propune variații identice.`;

      const userPrompt = `Generează 3 provocări noi în categoria "${category || 'Surpriză fierbinte'}", la intensitatea ${clampedIntensity}/5.
Partener activ (cel care acționează sau conduce): ${activePartner}${activeSexDesc ? ` (${activeSexDesc})` : ''}.
Partener țintă: ${targetPartner}${targetSexDesc ? ` (${targetSexDesc})` : ''}.
${preferences ? `Preferințe / kink-uri ale cuplului: ${preferences}` : ''}
${customPrompt ? `Cerință specială de la cuplu pentru această seară: ${customPrompt}` : ''}
${Array.isArray(excludedTitles) && excludedTitles.length > 0 ? `Evită aceste idei deja văzute: ${excludedTitles.slice(0, 15).join(', ')}` : ''}`;

      const response = await generateContentResilient(ai, {
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: 'Titlu scurt, provocator și incitant (2-5 cuvinte).',
                },
                description: {
                  type: Type.STRING,
                  description: 'Descrierea completă, explicită și concretă a provocării, adresată pe nume.',
                },
                ruleOrTimer: {
                  type: Type.STRING,
                  description: 'Regulă opțională scurtă sau durată, ex: "10 minute, fără mâini" sau "Fără cuvinte, doar gemete".',
                },
                durationSeconds: {
                  type: Type.INTEGER,
                  description: 'Durata sugerată în secunde pentru timer (ex: 300, 600, 0 dacă nu are timer).',
                },
              },
              required: ['title', 'description', 'ruleOrTimer', 'durationSeconds'],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      const parsed = JSON.parse(rawText);
      res.json({challenges: Array.isArray(parsed) ? parsed : []});
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/generate:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  app.post('/api/fantasy-combo', async (req, res) => {
    try {
      const {
        partner1 = 'Partener 1',
        partner2 = 'Partener 2',
        matches = [],
        maxIntensity = 4,
      } = req.body ?? {};

      const ai = getAIClient();

      const systemInstruction = `Ești regizorul de scenarii intime al aplicației private 18+ "Noi Doi", pentru un cuplu căsătorit.
Primești o listă de fantezii și practici pe care AMÂNDOI partenerii le-au aprobat în secret.
Creează 3 scenarii originale care combină creativ 2-3 dintre aceste fantezii într-o seară coerentă, intensă și extrem de fierbinte.
Scrie în română directă, explicită, fără cenzură, adaptată intensității maxime ${maxIntensity}/5, folosind numele ${partner1} și ${partner2}.`;

      const userPrompt = `Fantezii aprobate de amândoi: ${Array.isArray(matches) ? matches.join(', ') : ''}.
Propune 3 combinații de scenarii pe care să le pună în aplicare în această seară.`;

      const response = await generateContentResilient(ai, {
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: {type: Type.STRING},
                scenario: {type: Type.STRING},
                rule: {type: Type.STRING},
                usedFantasies: {
                  type: Type.ARRAY,
                  items: {type: Type.STRING},
                },
              },
              required: ['title', 'scenario', 'rule', 'usedFantasies'],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      const parsed = JSON.parse(rawText);
      res.json({combos: Array.isArray(parsed) ? parsed : []});
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/fantasy-combo:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  app.post('/api/story', async (req, res) => {
    try {
      const {
        mode = 'start',
        partner1 = 'Partener 1',
        partner2 = 'Partener 2',
        initiator = 'Partener 1',
        setting = 'Dormitor la lumina lumânărilor',
        scenario = 'Seară spontană de pasiune',
        intensity = 3,
        chapterNumber = 1,
        previousSummary = '',
        directionPrompt = '',
      } = req.body ?? {};

      const ai = getAIClient();
      const clampedIntensity = Math.min(5, Math.max(1, Number(intensity) || 3));
      const intensityDesc = INTENSITY_GUIDE[clampedIntensity];

      const modeInstructions: Record<string, string> = {
        start:
          'Scrie Capitolul 1 al poveștii: construiește atmosfera, tensiunea fizică, replicile fierbinți și primele atingeri explicite potrivite nivelului de intensitate.',
        continue:
          'Continuă povestea exact de unde a rămas capitolul anterior, ridicând plăcerea, detaliile senzoriale și chimia dintre personaje.',
        redirect: `Schimbă brusc direcția sau adaugă o răsturnare de situație excitantă: ${
          directionPrompt || 'un element surpriză de dominare sau loc nou'
        }.`,
        softer:
          'Continuă povestea într-un ritm mai lent, mai tandru, senzual și emoțional, concentrându-te pe preludiu, priviri și respirație.',
        hotter:
          'Continuă povestea mult mai intens, explicit, direct și fierbinte, fără rețineri, potrivit nivelului maxim permis.',
      };

      const systemInstruction = `Ești autorul de literatură erotică privată pentru aplicația 18+ "Noi Doi", destinată unui cuplu căsătorit de adulți care consimt.
REGULI OBLIGATORII:
- Scrie EXCLUSIV în limba română naturală, literară dar fierbinte, directă și lipsită de cenzură sau asteriscuri artificiale.
- Adaptează nivelul de explicitare la: ${intensityDesc}.
- Personajele principale sunt ${partner1} și ${partner2}, iar cel care inițiază acțiunea este ${initiator}.
- Lungime ideală pentru un capitol: 220–360 de cuvinte, împărțită în 3–4 paragrafe cursive, ușor de citit pe telefon împreună sau pe rând.`;

      const userPrompt = `Decor / Loc: ${setting}.
Scenariu: ${scenario}.
Capitol curent: ${Number(chapterNumber) || 1}.
Mod cerut: ${modeInstructions[String(mode)] || modeInstructions.start}
${previousSummary ? `Rezumat / finalul capitolului precedent:\n${previousSummary}` : ''}`;

      const response = await generateContentResilient(ai, {
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              storyTitle: {
                type: Type.STRING,
                description: 'Titlul poveștii (3-6 cuvinte).',
              },
              chapterTitle: {
                type: Type.STRING,
                description: 'Titlul acestui capitol (2-6 cuvinte).',
              },
              content: {
                type: Type.STRING,
                description: 'Textul complet al capitolului, cu paragrafe separate prin linie nouă.',
              },
            },
            required: ['storyTitle', 'chapterTitle', 'content'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({
        storyTitle: parsed.storyTitle || 'Noaptea noastră secretă',
        chapterTitle: parsed.chapterTitle || `Capitolul ${chapterNumber}`,
        content: parsed.content || '',
      });
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/story:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  app.post('/api/recommendations', async (req, res) => {
    try {
      const {
        partner1 = 'Partener 1',
        partner2 = 'Partener 2',
        maxIntensity = 4,
        favoriteTitles = [],
        recentHistoryTitles = [],
        fantasyMatches = [],
        recentCheckIns = [],
        quizHighlights = [],
      } = req.body ?? {};

      const ai = getAIClient();
      const clampedIntensity = Math.min(5, Math.max(1, Number(maxIntensity) || 3));
      const intensityDesc = INTENSITY_GUIDE[clampedIntensity];

      const systemInstruction = `Ești consilierul intim inteligent al aplicației private 18+ "Noi Doi", pentru un cuplu căsătorit de adulți care consimt.
Primești profilul real al cuplului: favorite, istoric recent, fantezii comune ("DA"), răspunsuri de chestionar și feedback din check-in-urile de după seri.
Generează EXACT 4 recomandări ultra-personalizate pentru ei, în română autentică, fără cenzură moralizatoare, respectând strict intensitatea maximă ${clampedIntensity}/5 (${intensityDesc}).
Pentru fiecare recomandare explică concret în câmpul "reason" DE CE li se potrivește bazat pe semnalele primite (ex: "Pentru că v-a plăcut X în check-in" sau "Combină fantezia voastră comună Y").`;

      const userPrompt = `Cuplu: ${partner1} și ${partner2}. Intensitate maximă comună permisă: ${clampedIntensity}/5.
Provocări favorite: ${Array.isArray(favoriteTitles) && favoriteTitles.length ? favoriteTitles.slice(0, 8).join('; ') : 'încă nu au salvat favorite'}.
Istoric recent jucat: ${Array.isArray(recentHistoryTitles) && recentHistoryTitles.length ? recentHistoryTitles.slice(0, 8).join('; ') : 'încă la început'}.
Fantezii aprobate de amândoi (Match): ${Array.isArray(fantasyMatches) && fantasyMatches.length ? fantasyMatches.slice(0, 10).join('; ') : 'diverse'}.
Check-in-uri după seri: ${
        Array.isArray(recentCheckIns) && recentCheckIns.length
          ? recentCheckIns
              .slice(0, 4)
              .map(
                (c: {rating?: number; likedMost?: string; repeatNext?: string; changeNext?: string}) =>
                  `Notă ${c.rating}/5 (A plăcut: ${c.likedMost || '-'}; De repetat: ${c.repeatNext || '-'}; De schimbat: ${c.changeNext || '-'})`
              )
              .join(' | ')
          : 'fără check-in încă'
      }.
Indicii din chestionar: ${Array.isArray(quizHighlights) && quizHighlights.length ? quizHighlights.slice(0, 6).join('; ') : 'nespecificate'}.`;

      const response = await generateContentResilient(ai, {
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: {type: Type.STRING},
                description: {type: Type.STRING},
                reason: {type: Type.STRING},
                category: {type: Type.STRING},
                intensity: {type: Type.INTEGER},
                ruleOrTimer: {type: Type.STRING},
                durationSeconds: {type: Type.INTEGER},
              },
              required: [
                'title',
                'description',
                'reason',
                'category',
                'intensity',
                'ruleOrTimer',
                'durationSeconds',
              ],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      const parsed = JSON.parse(rawText);
      res.json({recommendations: Array.isArray(parsed) ? parsed : []});
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/recommendations:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  app.post('/api/never-have-i-ever', async (req, res) => {
    try {
      const {
        category = 'situații îndrăznețe',
        intensity = 3,
        partner1 = 'Partener 1',
        partner2 = 'Partener 2',
        customTopic = '',
        existingTexts = [],
      } = req.body ?? {};

      const ai = getAIClient();
      const clampedIntensity = Math.min(5, Math.max(1, Number(intensity) || 3));
      const intensityDesc = INTENSITY_GUIDE[clampedIntensity];

      const systemInstruction = `Ești creatorul afirmațiilor pentru jocul de cuplu 18+ „Nu am făcut niciodată” din aplicația privată „Noi Doi” (destinată unui cuplu de adulți care consimt).
REGULI OBLIGATORII:
- Scrie EXCLUSIV în limba română naturală, directă, fără cenzură moralizatoare sau asteriscuri.
- Generează EXACT 5 afirmații noi, distincte, care încep obligatoriu cu „Nu am ” (ex: „Nu am făcut niciodată...” sau „Nu am încercat niciodată...”).
- Adaptează nivelul de îndrăzneală strict la: ${intensityDesc}.
- Nu judeca niciodată și nu include situații neconsensuale sau ilegale.
- Evită să repeți afirmațiile deja existente.`;

      const userPrompt = `Categorie aleasă: ${category}.
Intensitate: ${clampedIntensity}/5.
Cuplu: ${partner1} și ${partner2}.
${customTopic ? `Temă sau context dorit: ${customTopic}.` : ''}
${Array.isArray(existingTexts) && existingTexts.length > 0 ? `Evită aceste afirmații deja existente:\n${existingTexts.slice(0, 20).join('\n')}` : ''}`;

      const response = await generateContentResilient(ai, {
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: {
                  type: Type.STRING,
                  description: 'Afirmație completă în română care începe cu „Nu am ...”.',
                },
              },
              required: ['text'],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      const parsed = JSON.parse(rawText);
      res.json({statements: Array.isArray(parsed) ? parsed : []});
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/never-have-i-ever:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  app.post('/api/private-coach', async (req, res) => {
    try {
      const {
        partnerName = 'Partener',
        otherPartnerName = 'Partenerul tău',
        partnerPreferences = '',
        maxIntensity = 4,
        messages = [],
      } = req.body ?? {};

      const cleanMessages = Array.isArray(messages)
        ? messages
            .filter(
              (m: unknown): m is {role: 'user' | 'model'; text: string} =>
                Boolean(m) &&
                typeof m === 'object' &&
                ((m as {role?: string}).role === 'user' ||
                  (m as {role?: string}).role === 'model') &&
                typeof (m as {text?: string}).text === 'string' &&
                (m as {text: string}).text.trim().length > 0
            )
            .slice(-16)
        : [];

      if (cleanMessages.length === 0) {
        res.status(400).json({error: 'Mesajul nu poate fi gol.'});
        return;
      }

      const ai = getAIClient();
      const clampedIntensity = Math.min(5, Math.max(1, Number(maxIntensity) || 3));
      const intensityDesc = INTENSITY_GUIDE[clampedIntensity];

      const systemInstruction = `Ești confidentul și consilierul intim privat al lui ${partnerName} în aplicația privată 18+ „Noi Doi”.
REGULI ESENȚIALE DE CONFIDENȚIALITATE ȘI STIL:
- Aceasta este o conversație 100% privată doar cu ${partnerName} (partenerul său, ${otherPartnerName}, NU vede această conversație și nu primește notificări despre ea).
- Vorbește EXCLUSIV în limba română naturală, caldă, empatică, directă, fără judecată moralizatoare și fără cenzură artificială (adulți 18+ care consimt).
- Ajută-l pe ${partnerName} să își exploreze dorințele, fanteziile, întrebările despre sex, tehnicile, blocajele sau emoțiile, și oferă sfaturi practice despre cum să comunice sau să propună lucruri noi lui ${otherPartnerName} cu tact și excitare.
- Dacă ${partnerName} vrea să pregătească o surpriză, o replică sau o provocare secretă pentru ${otherPartnerName}, oferă variante concrete gata de folosit.
- Respectă nivelul de intensitate confortabil (${clampedIntensity}/5 — ${intensityDesc}), dar ascultă deschis dacă utilizatorul vrea să exploreze ceva mai blând sau mai intens.
- Răspunde concis, structurat ușor de citit pe telefon (2–4 paragrafe scurte sau puncte clare), fără predici.`;

      const contents = cleanMessages.map((m) => ({
        role: m.role,
        parts: [{text: m.text.slice(0, 2000)}],
      }));

      const extraContext = partnerPreferences
        ? `\n[Context profil ${partnerName}: preferințe notate: ${String(partnerPreferences).slice(0, 300)}]`
        : '';

      const response = await generateContentResilient(ai, {
        contents,
        config: {
          systemInstruction: `${systemInstruction}${extraContext}`,
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        throw new Error('Răspuns gol de la AI.');
      }
      res.json({reply});
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/private-coach:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  app.post('/api/genie-check', async (req, res) => {
    try {
      const {
        title = '',
        description = '',
        category = 'tip-seara',
        requestedIntensity = 3,
        maxIntensity = 3,
        allowedCategories = [],
        excludedItems = [],
        avoidedZoneLabels = [],
      } = req.body ?? {};

      const cleanDesc = String(description || title || '').trim().slice(0, 600);
      if (!cleanDesc) {
        res.status(400).json({error: 'Descrierea dorinței nu poate fi goală.'});
        return;
      }

      const ai = getAIClient();
      const cap = Math.min(5, Math.max(1, Number(maxIntensity) || 3));
      const reqInt = Math.min(5, Math.max(1, Number(requestedIntensity) || cap));

      const systemInstruction = `Ești validatorul de limite pentru funcția „Geniul din sticlă” din aplicația privată 18+ „Noi Doi” (cuplu de adulți care consimt).
Rolul tău este să verifici STRICT dacă o dorință propusă se încadrează în limitele stabilite de comun acord de cei doi parteneri.
REGULI STRICTE:
1. Dacă dorința atinge ORICE lucru din lista de lucruri excluse sau zonele „Nu, evit” din Harta corpului, răspunde cu allowed = false.
2. Dacă categoria cerută nu este printre categoriile permise, răspunde cu allowed = false.
3. Dacă intensitatea dorinței depășește intensitatea maximă permisă (${cap}/5 — ${INTENSITY_GUIDE[cap]}), răspunde cu allowed = false.
4. Dacă este respinsă, oferă un motiv clar și calm în română și o „suggestedAlternative” concretă care păstrează spiritul dorinței, dar respectă 100% limitele.
5. Dacă este permisă, confirmă scurt și natural în română și setează adaptedIntensity <= ${cap}.`;

      const userPrompt = `Dorință propusă:
Titlu: ${String(title).slice(0, 120)}
Descriere: ${cleanDesc}
Categorie aleasă: ${String(category)}
Intensitate dorită: ${reqInt}/5

Limite comune stabilite de cuplu:
- Intensitate maximă permisă: ${cap}/5
- Categorii permise: ${Array.isArray(allowedCategories) && allowedCategories.length ? allowedCategories.join(', ') : 'toate'}
- Lucruri excluse explicit: ${Array.isArray(excludedItems) && excludedItems.length ? excludedItems.join(', ') : 'niciunul specificat'}
- Zone ale corpului marcate „Nu, evit”: ${Array.isArray(avoidedZoneLabels) && avoidedZoneLabels.length ? avoidedZoneLabels.join(', ') : 'niciuna'}`;

      const response = await generateContentResilient(ai, {
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              allowed: {type: Type.BOOLEAN},
              reason: {type: Type.STRING},
              suggestedAlternative: {type: Type.STRING},
              adaptedIntensity: {type: Type.INTEGER},
            },
            required: ['allowed', 'reason'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        allowed?: boolean;
        reason?: string;
        suggestedAlternative?: string;
        adaptedIntensity?: number;
      };
      res.json({
        allowed: Boolean(parsed.allowed),
        reason:
          typeof parsed.reason === 'string' && parsed.reason.trim()
            ? parsed.reason.trim()
            : parsed.allowed
              ? 'Dorința se încadrează în limitele voastre.'
              : 'Dorința depășește una dintre limitele stabilite împreună.',
        suggestedAlternative:
          typeof parsed.suggestedAlternative === 'string'
            ? parsed.suggestedAlternative.trim()
            : undefined,
        adaptedIntensity: Math.min(
          cap,
          Math.max(1, Number(parsed.adaptedIntensity) || Math.min(reqInt, cap))
        ),
      });
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/genie-check:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  app.post('/api/daily-roulette', async (req, res) => {
    try {
      const {
        partner1 = 'Partener 1',
        partner2 = 'Partener 2',
        maxIntensity = 3,
        preferredCategories = [],
        avoidedZoneLabels = [],
      } = req.body ?? {};

      const ai = getAIClient();
      const cap = Math.min(5, Math.max(1, Number(maxIntensity) || 3));

      const systemInstruction = `Ești curatorul funcției „Ruleta zilei” din aplicația privată 18+ „Noi Doi” (cuplu de adulți care consimt).
Generează EXACT 3 propuneri pentru seara de azi ale lui ${partner1} și ${partner2}, cu ton natural, direct în limba română:
1) tier = "linistita" (intensitate 1 sau 2, maxim ${Math.min(2, cap)}) — apropiere calmă, masaj, conectare, fără presiune.
2) tier = "jucausa" (intensitate între 2 și ${Math.min(3, cap)}) — tachinare, joc, surpriză lejeră sau senzorială.
3) tier = "indrazneata" (intensitate între ${Math.min(3, cap)} și ${cap}) — pasiune intensă, explicită sau fantezie potrivită plafonului ${cap}/5.
REGULĂ ABSOLUTĂ: Nu menționa și nu implica niciuna dintre zonele corporale marcate „Nu, evit”: ${
        Array.isArray(avoidedZoneLabels) && avoidedZoneLabels.length
          ? avoidedZoneLabels.join(', ')
          : 'niciuna'
      }.`;

      const userPrompt = `Cuplu: ${partner1} și ${partner2}.
Nivel maxim comun permis: ${cap}/5 (${INTENSITY_GUIDE[cap]}).
Categorii preferate ale amândurora: ${
        Array.isArray(preferredCategories) && preferredCategories.length
          ? preferredCategories.join(', ')
          : 'romantic, preludiu, senzual, jucăuș'
      }.`;

      const response = await generateContentResilient(ai, {
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                tier: {type: Type.STRING},
                label: {type: Type.STRING},
                title: {type: Type.STRING},
                description: {type: Type.STRING},
                intensity: {type: Type.INTEGER},
              },
              required: ['tier', 'label', 'title', 'description', 'intensity'],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '[]').trim());
      res.json({options: Array.isArray(parsed) ? parsed : []});
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/daily-roulette:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  app.post('/api/daily-roulette/resolve', async (req, res) => {
    try {
      const {
        optionA,
        optionB,
        maxIntensity = 3,
        avoidedZoneLabels = [],
      } = req.body ?? {};

      const ai = getAIClient();
      const cap = Math.min(5, Math.max(1, Number(maxIntensity) || 3));

      const systemInstruction = `Ești mediatorul discret al funcției „Ruleta zilei” în „Noi Doi” (18+).
Cei doi parteneri au votat opțiuni diferite pentru diseară (nu menționa cine ce a votat!).
Creează o propunere de mijloc echilibrată, caldă și excitantă, care îmbină ritmul mai blând cu un strop de joacă din varianta mai intensă, respectând intensitatea maximă ${cap}/5 și evitând strict zonele: ${
        Array.isArray(avoidedZoneLabels) && avoidedZoneLabels.length
          ? avoidedZoneLabels.join(', ')
          : 'niciuna'
      }.`;

      const userPrompt = `Opțiunea 1 votată: ${optionA?.title || 'Seară liniștită'} — ${optionA?.description || ''}
Opțiunea 2 votată: ${optionB?.title || 'Seară jucăușă'} — ${optionB?.description || ''}`;

      const response = await generateContentResilient(ai, {
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {type: Type.STRING},
              description: {type: Type.STRING},
              note: {type: Type.STRING},
            },
            required: ['title', 'description', 'note'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        title?: string;
        description?: string;
        note?: string;
      };
      res.json({
        title: parsed.title || 'Propunere de mijloc pentru diseară',
        description:
          parsed.description ||
          'Începeți cu ritmul liniștit pentru 15 minute și continuați jucăuș doar dacă amândoi vreți.',
        note: parsed.note || 'Variantă de mijloc adaptată pentru amândoi.',
      });
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/daily-roulette/resolve:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  app.post('/api/vacation-teaser', async (req, res) => {
    try {
      const {
        kind = 'vacanta',
        destination = 'Escapadă romantică',
        accommodation = '',
        teaserDays = 7,
        partner1 = 'Partener 1',
        partner2 = 'Partener 2',
        maxIntensity = 3,
        preferences = '',
        avoidedZoneLabels = [],
      } = req.body ?? {};

      const ai = getAIClient();
      const cap = Math.min(5, Math.max(1, Number(maxIntensity) || 3));
      const cleanDays = Math.min(10, Math.max(1, Number(teaserDays) || 7));
      const kindLabel =
        kind === 'weekend'
          ? 'Escapadă de weekend (2-3 zile)'
          : kind === 'seara'
            ? 'Seară specială în oraș'
            : `Vacanță (${cleanDays} zile de pregătire)`;

      const systemInstruction = `Ești regizorul intim al funcției „Teaser de vacanță” din aplicația privată 18+ „Noi Doi” (cuplu de adulți care consimt).
Creează un plan complet pentru ${partner1} și ${partner2} în română naturală, directă, fără cenzură moralizatoare:
1. dailyTeasers: EXACT ${cleanDays + 1} elemente (de la ziua -${cleanDays} până la ziua 0 = ziua plecării/evenimentului). Alternează kind între "indiciu", "provocare" și "promisiune", crescând intensitatea treptat de la 1 până la maxim ${cap}/5 (${INTENSITY_GUIDE[cap]}). Adaptează atmosfera la destinație și cazare (${destination}${accommodation ? `, cazare: ${accommodation}` : ''}).
2. packingChecklist: 8-10 obiecte practice și erotice împărțite pe categoriile: "lenjerie", "ulei", "jucarii", "haine", "muzica".
3. plannedEvenings: 2-4 seri tematice potrivite locului și tipului de escapadă (${kindLabel}).
4. locationChallenges: 3-4 provocări concrete potrivite locului ales, la intensitate <= ${cap}/5.
REGULĂ STRICTĂ: Respectă nivelul maxim ${cap}/5 și NU implica zonele corporale marcate „Nu, evit”: ${
        Array.isArray(avoidedZoneLabels) && avoidedZoneLabels.length
          ? avoidedZoneLabels.join(', ')
          : 'niciuna'
      }.`;

      const userPrompt = `Tip: ${kindLabel}
Destinație: ${String(destination).slice(0, 120)}
Loc de cazare / decor: ${String(accommodation || 'nespecificat').slice(0, 120)}
Zile de teaser înainte de plecare: ${cleanDays}
Preferințe cuplu: ${String(preferences || 'mix romantic și pasional').slice(0, 300)}`;

      const response = await generateContentResilient(ai, {
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dailyTeasers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayOffset: {type: Type.INTEGER},
                    kind: {type: Type.STRING},
                    title: {type: Type.STRING},
                    text: {type: Type.STRING},
                    intensity: {type: Type.INTEGER},
                  },
                  required: ['dayOffset', 'kind', 'title', 'text', 'intensity'],
                },
              },
              packingChecklist: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: {type: Type.STRING},
                    label: {type: Type.STRING},
                  },
                  required: ['category', 'label'],
                },
              },
              plannedEvenings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayLabel: {type: Type.STRING},
                    title: {type: Type.STRING},
                    description: {type: Type.STRING},
                  },
                  required: ['dayLabel', 'title', 'description'],
                },
              },
              locationChallenges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: {type: Type.STRING},
                    description: {type: Type.STRING},
                    intensity: {type: Type.INTEGER},
                  },
                  required: ['title', 'description', 'intensity'],
                },
              },
            },
            required: [
              'dailyTeasers',
              'packingChecklist',
              'plannedEvenings',
              'locationChallenges',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<
        string,
        unknown
      >;
      res.json(parsed);
    } catch (error: unknown) {
      const info = parseApiError(error);
      console.error('Error in /api/vacation-teaser:', error);
      res.status(info.status).json({error: info.friendlyMessage});
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: {server: httpServer},
        ws: {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (
            base === 'sw.js' ||
            base === 'sw-notifications.js' ||
            base === 'index.html' ||
            base === 'manifest.webmanifest'
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  async function runScheduledNotificationsTick() {
    const now = new Date();
    const schedules = Object.values(pushSchedulesStore);
    if (schedules.length === 0) return;

    let sentLogDirty = false;
    let subsDirty = false;

    for (const sched of schedules) {
      if (!sched.enabled) continue;
      if (isNowInQuietHours(sched.prefs, now)) continue;

      const roomKey =
        sched.pairCode.length >= 4
          ? `${sched.pairCode}:${sched.slot}`
          : `solo:${sched.deviceId}`;
      const roomSubs = pushSubscriptionsStore[roomKey] || [];
      const deviceSubs = roomSubs.filter(
        (s) => isValidPushSub(s) && (!s.deviceId || s.deviceId === sched.deviceId)
      );
      if (deviceSubs.length === 0) continue;

      const clock = getLocalClock(now, sched.prefs.timezone);
      const pendingJobs: Array<{
        jobKey: string;
        notifType: PushNotifType;
        url: string;
        tag: string;
      }> = [];

      // 1. Daily challenge reminder
      if (sched.prefs.types?.dailyChallenge !== false) {
        const targetMin = parseHHMMToMinutes(sched.prefs.dailyChallengeTime, 20 * 60);
        const diff = clock.minutesOfDay - targetMin;
        if (diff >= 0 && diff <= 2) {
          pendingJobs.push({
            jobKey: `daily:${clock.dateKey}:${sched.prefs.dailyChallengeTime}`,
            notifType: 'dailyChallenge',
            url: '/?tab=acasa',
            tag: `noi-doi-daily-${clock.dateKey}`,
          });
        }
      }

      // 2. Evening countdown reminder (15 min before target)
      if (
        sched.prefs.types?.eveningCountdown !== false &&
        sched.eveningCountdown?.enabled &&
        sched.eveningCountdown.targetTime
      ) {
        const targetMin = parseHHMMToMinutes(sched.eveningCountdown.targetTime, 22 * 60);
        const minsLeft = targetMin - clock.minutesOfDay;
        if ((minsLeft >= 13 && minsLeft <= 15) || (minsLeft >= 0 && minsLeft <= 1)) {
          const phase = minsLeft <= 1 ? 'now' : 'soon';
          pendingJobs.push({
            jobKey: `countdown:${clock.dateKey}:${sched.eveningCountdown.targetTime}:${phase}`,
            notifType: 'eveningCountdown',
            url: '/?tab=maimult&sub=countdown',
            tag: `noi-doi-countdown-${clock.dateKey}`,
          });
        }
      }

      // 3. Calendar planned evening + post-evening check-in reminder
      for (const ev of sched.calendarEvents || []) {
        if (!ev.reminderEnabled) continue;
        const evMin = parseHHMMToMinutes(ev.time, 21 * 60);

        if (sched.prefs.types?.calendar !== false && ev.date === clock.dateKey) {
          const lead = Math.max(5, sched.prefs.calendarLeadMinutes || 60);
          const minsUntil = evMin - clock.minutesOfDay;
          if (minsUntil >= lead - 2 && minsUntil <= lead) {
            pendingJobs.push({
              jobKey: `cal:${ev.id}:${ev.date}:${lead}`,
              notifType: 'calendar',
              url: '/?tab=maimult&sub=calendar',
              tag: `noi-doi-cal-${ev.id}`,
            });
          }
        }

        if (sched.prefs.types?.afterCheckIn !== false) {
          const delay = Math.max(30, sched.prefs.checkInDelayMinutes || 120);
          // Compute exact local day/minute delta cleanly using UTC-neutral calendar arithmetic
          const [y, m, d] = ev.date.split('-').map(Number);
          const [cy, cm, cd] = clock.dateKey.split('-').map(Number);
          if (y && m && d && cy && cm && cd) {
            const evDaySerial = Date.UTC(y, m - 1, d) / 86400000;
            const curDaySerial = Date.UTC(cy, cm - 1, cd) / 86400000;
            const minsSinceEvent =
              (curDaySerial - evDaySerial) * 1440 + (clock.minutesOfDay - evMin);
            if (minsSinceEvent >= delay && minsSinceEvent <= delay + 5) {
              pendingJobs.push({
                jobKey: `checkin:${ev.id}:${ev.date}`,
                notifType: 'afterCheckIn',
                url: '/?tab=maimult&sub=checkin',
                tag: `noi-doi-checkin-${ev.id}`,
              });
            }
          }
        }
      }

      // 4. Special occasions (09:30 local)
      if (
        sched.prefs.types?.specialDates !== false &&
        clock.minutesOfDay >= 9 * 60 + 30 &&
        clock.minutesOfDay <= 9 * 60 + 33
      ) {
        const md = clock.monthDay;
        const annivMd = sched.specialDates?.anniversary?.slice(5, 10) || '';
        const p1Md = sched.specialDates?.p1Birthday?.slice(5, 10) || '';
        const p2Md = sched.specialDates?.p2Birthday?.slice(5, 10) || '';
        const isSpecialDay =
          md === '02-14' ||
          md === '02-24' ||
          (annivMd && md === annivMd) ||
          (p1Md && md === p1Md) ||
          (p2Md && md === p2Md);
        if (isSpecialDay) {
          pendingJobs.push({
            jobKey: `special:${clock.dateKey}`,
            notifType: 'specialDates',
            url: '/?tab=maimult&sub=speciale',
            tag: `noi-doi-special-${clock.dateKey}`,
          });
        }
      }

      // 5. Daily Roulette morning prompt
      if (
        sched.prefs.types?.dailyRoulette !== false &&
        sched.dailyRoulette?.enabled !== false
      ) {
        const rouletteTime =
          sched.dailyRoulette?.morningTime ||
          sched.prefs.dailyRouletteTime ||
          '08:30';
        const targetMin = parseHHMMToMinutes(rouletteTime, 8 * 60 + 30);
        const diff = clock.minutesOfDay - targetMin;
        if (diff >= 0 && diff <= 2) {
          pendingJobs.push({
            jobKey: `roulette:${clock.dateKey}:${rouletteTime}`,
            notifType: 'dailyRoulette',
            url: '/?tab=maimult&sub=ruletazilei',
            tag: `noi-doi-roulette-${clock.dateKey}`,
          });
        }
      }

      // 6. Vacation Teaser daily unlock
      if (
        sched.prefs.types?.vacationTeaser !== false &&
        Array.isArray(sched.vacationTrips) &&
        sched.vacationTrips.length > 0
      ) {
        const teaserTime = sched.prefs.vacationTeaserTime || '09:00';
        const targetMin = parseHHMMToMinutes(teaserTime, 9 * 60);
        const diff = clock.minutesOfDay - targetMin;
        if (diff >= 0 && diff <= 2) {
          const [cy, cm, cd] = clock.dateKey.split('-').map(Number);
          const curDaySerial =
            cy && cm && cd ? Date.UTC(cy, cm - 1, cd) / 86400000 : null;
          if (curDaySerial !== null) {
            for (const trip of sched.vacationTrips) {
              if (!trip.enabled) continue;
              const [dy, dm, dd] = trip.departureDate.split('-').map(Number);
              if (!dy || !dm || !dd) continue;
              const depSerial = Date.UTC(dy, dm - 1, dd) / 86400000;
              const daysUntil = Math.round(depSerial - curDaySerial);
              if (daysUntil >= 0 && daysUntil <= (trip.teaserDays || 7)) {
                pendingJobs.push({
                  jobKey: `vacation:${trip.id}:${clock.dateKey}`,
                  notifType: 'vacationTeaser',
                  url: '/?tab=maimult&sub=vacanta',
                  tag: `noi-doi-vacation-${trip.id}-${clock.dateKey}`,
                });
                break;
              }
            }
          }
        }
      }

      for (const job of pendingJobs) {
        const logKey = `${sched.deviceId}:${job.jobKey}`;
        if (pushSentLog[logKey]) continue;

        const built = buildTargetPushPayload({
          rawTitle: sched.prefs.discreetAlias || 'Noi Doi',
          rawBody: '',
          url: job.url,
          tag: job.tag,
          notifType: job.notifType,
          schedule: sched,
          isTest: false,
        });
        if (built.skip) continue;

        pushSentLog[logKey] = Date.now();
        sentLogDirty = true;

        for (const sub of deviceSubs) {
          try {
            await sendWebPushWithRetry(sub, built.payload);
          } catch (err: unknown) {
            const statusCode =
              typeof err === 'object' && err !== null && 'statusCode' in err
                ? Number((err as {statusCode?: number}).statusCode)
                : 0;
            if (
              statusCode === 404 ||
              statusCode === 410 ||
              statusCode === 401 ||
              statusCode === 403
            ) {
              pushSubscriptionsStore[roomKey] = (
                pushSubscriptionsStore[roomKey] || []
              ).filter((item) => item.endpoint !== sub.endpoint);
              subsDirty = true;
            }
          }
        }
      }
    }

    if (sentLogDirty) savePushSentLog();
    if (subsDirty) savePushSubscriptionsStore(pushSubscriptionsStore);
  }

  setTimeout(() => {
    void runScheduledNotificationsTick();
  }, 8000);
  setInterval(() => {
    void runScheduledNotificationsTick();
  }, 60_000);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Noi Doi server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
