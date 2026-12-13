import {initializeApp} from 'firebase-admin/app';
import {FieldValue, getFirestore} from 'firebase-admin/firestore';
import {getMessaging, MulticastMessage} from 'firebase-admin/messaging';
import {
  onDocumentCreated,
  onDocumentWritten,
} from 'firebase-functions/v2/firestore';
import {onSchedule} from 'firebase-functions/v2/scheduler';

const app = initializeApp();
const DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID ||
  'ai-studio-noidoi-1f55c068-b538-4777-a7f4-d8af16bda2a3';
const db = getFirestore(app, DATABASE_ID);
const messaging = getMessaging(app);

interface PushTokenDoc {
  deviceId: string;
  partnerSlot: 0 | 1;
  fcmToken?: string;
  enabled: boolean;
  discreetMode: boolean;
  discreetAlias: string;
  discreetIcon: 'notes' | 'brand';
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  dailyChallengeTime: string;
  calendarLeadMinutes: number;
  checkInDelayMinutes: number;
  timezone: string;
  types?: Record<string, boolean>;
}

const DISCREET_TEXT: Record<string, string> = {
  secretChallenges: 'Ai primit un mesaj nou.',
  dailyChallenge: 'Ai un memento nou pentru astăzi.',
  eveningCountdown: 'Ai un memento programat.',
  coupons: 'Ai o notificare nouă.',
  calendar: 'Ai un eveniment apropiat în agendă.',
  specialDates: 'Astăzi este o zi notată în calendar.',
  afterCheckIn: 'Nu uita să îți actualizezi notițele.',
};

const NON_DISCREET_TEXT: Record<string, string> = {
  secretChallenges: 'Ai primit o provocare secretă. Deschide aplicația pentru detalii.',
  dailyChallenge: 'Provocarea zilei este pregătită.',
  eveningCountdown: 'Countdown-ul de seară se apropie de ora setată.',
  coupons: 'Există o noutate la Cupoanele voastre.',
  calendar: 'Ai o seară planificată în Calendarul intimității.',
  specialDates: 'Astăzi sărbătoriți un moment special în cuplu.',
  afterCheckIn: 'Cum a fost seara voastră? Completează un check-in.',
};

function parseHHMM(val: string, fallbackMin: number): number {
  const [h, m] = (val || '').split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallbackMin;
  return Math.min(23, Math.max(0, h)) * 60 + Math.min(59, Math.max(0, m));
}

function getLocalClock(now: Date, tz: string) {
  const safeTz = tz || 'Europe/Bucharest';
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
  const hour = Number(map.hour || '0') % 24;
  const minute = Number(map.minute || '0') % 60;
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    monthDay: `${map.month}-${map.day}`,
    minutesOfDay: hour * 60 + minute,
  };
}

function inQuietHours(doc: PushTokenDoc, now: Date): boolean {
  if (!doc.quietHoursEnabled) return false;
  const start = parseHHMM(doc.quietStart, 23 * 60);
  const end = parseHHMM(doc.quietEnd, 8 * 60);
  if (start === end) return false;
  const clock = getLocalClock(now, doc.timezone);
  return start < end
    ? clock.minutesOfDay >= start && clock.minutesOfDay < end
    : clock.minutesOfDay >= start || clock.minutesOfDay < end;
}

async function sendFcmToDocs(
  pairCode: string,
  docs: Array<{id: string; data: PushTokenDoc}>,
  notifType: string,
  targetUrl: string,
  notifId: string
) {
  const now = new Date();
  for (const item of docs) {
    const tokenDoc = item.data;
    if (!tokenDoc.enabled || !tokenDoc.fcmToken) continue;
    if (tokenDoc.types?.[notifType] === false) continue;
    if (inQuietHours(tokenDoc, now)) continue;

    const discreet = tokenDoc.discreetMode !== false;
    const title = tokenDoc.discreetAlias || 'Noi Doi';
    const body = discreet
      ? DISCREET_TEXT[notifType] || 'Ai un memento nou.'
      : NON_DISCREET_TEXT[notifType] || 'Ai o notificare nouă.';
    const icon =
      discreet && tokenDoc.discreetIcon !== 'brand'
        ? '/discreet-icon.svg'
        : '/pwa-192x192.png';

    const message: MulticastMessage = {
      tokens: [tokenDoc.fcmToken],
      notification: {title, body},
      webpush: {
        notification: {
          title,
          body,
          icon,
          badge: icon,
          tag: `noi-doi-${notifType}-${notifId}`,
        },
        fcmOptions: {link: targetUrl},
      },
      data: {
        notifType,
        notifId,
        url: targetUrl,
      },
    };

    const res = await messaging.sendEachForMulticast(message);
    for (const r of res.responses) {
      const code = r.error?.code;
      if (
        code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-registration-token'
      ) {
        await db.doc(`couples/${pairCode}/pushTokens/${item.id}`).delete();
      }
    }
  }
}

export const onSecretChallengeCreated = onDocumentCreated(
  {
    document: 'couples/{pairCode}/secretChallenges/{secretId}',
    database: DATABASE_ID,
  },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;
    const pairCode = event.params.pairCode;
    const toSlot = data.toPartnerIndex === 1 ? 1 : 0;

    const tokensSnap = await db
      .collection(`couples/${pairCode}/pushTokens`)
      .where('partnerSlot', '==', toSlot)
      .get();

    const docs = tokensSnap.docs.map((d) => ({
      id: d.id,
      data: d.data() as PushTokenDoc,
    }));

    await sendFcmToDocs(
      pairCode,
      docs,
      'secretChallenges',
      '/?tab=maimult&sub=secrete',
      event.params.secretId
    );
  }
);

export const onCouponWritten = onDocumentWritten(
  {
    document: 'couples/{pairCode}/coupons/{couponId}',
    database: DATABASE_ID,
  },
  async (event) => {
    const after = event.data?.after?.data();
    const before = event.data?.before?.data();
    if (!after) return;

    const pairCode = event.params.pairCode;
    let targetSlot: 0 | 1 | null = null;
    if (!before) {
      targetSlot = after.toPartnerIndex === 1 ? 1 : 0;
    } else if (before.status !== 'redeemed' && after.status === 'redeemed') {
      targetSlot = after.fromPartnerIndex === 1 ? 1 : 0;
    }
    if (targetSlot === null) return;

    const tokensSnap = await db
      .collection(`couples/${pairCode}/pushTokens`)
      .where('partnerSlot', '==', targetSlot)
      .get();

    const docs = tokensSnap.docs.map((d) => ({
      id: d.id,
      data: d.data() as PushTokenDoc,
    }));

    await sendFcmToDocs(
      pairCode,
      docs,
      'coupons',
      '/?tab=maimult&sub=cupoane',
      event.params.couponId
    );
  }
);

export const scheduledCoupleReminders = onSchedule(
  {schedule: 'every 5 minutes', timeZone: 'Europe/Bucharest'},
  async () => {
    const now = new Date();
    const tokensSnap = await db
      .collectionGroup('pushTokens')
      .where('enabled', '==', true)
      .get();

    for (const tokenDocSnap of tokensSnap.docs) {
      const tokenData = tokenDocSnap.data() as PushTokenDoc;
      if (!tokenData.fcmToken || inQuietHours(tokenData, now)) continue;
      const coupleRef = tokenDocSnap.ref.parent.parent;
      if (!coupleRef) continue;
      const pairCode = coupleRef.id;
      const clock = getLocalClock(now, tokenData.timezone);

      const jobs: Array<{key: string; type: string; url: string}> = [];

      if (tokenData.types?.dailyChallenge !== false) {
        const target = parseHHMM(tokenData.dailyChallengeTime, 20 * 60);
        const diff = clock.minutesOfDay - target;
        if (diff >= 0 && diff < 5) {
          jobs.push({
            key: `daily_${clock.dateKey}`,
            type: 'dailyChallenge',
            url: '/?tab=acasa',
          });
        }
      }

      if (
        tokenData.types?.specialDates !== false &&
        clock.minutesOfDay >= 9 * 60 + 30 &&
        clock.minutesOfDay < 9 * 60 + 35
      ) {
        const profileSnap = await db
          .doc(`couples/${pairCode}/sharedSections/profile`)
          .get();
        const special = profileSnap.data()?.payload?.specialDates as
          | {anniversary?: string; p1Birthday?: string; p2Birthday?: string}
          | undefined;
        const md = clock.monthDay;
        if (
          md === '02-14' ||
          md === '02-24' ||
          special?.anniversary?.slice(5, 10) === md ||
          special?.p1Birthday?.slice(5, 10) === md ||
          special?.p2Birthday?.slice(5, 10) === md
        ) {
          jobs.push({
            key: `special_${clock.dateKey}`,
            type: 'specialDates',
            url: '/?tab=maimult&sub=speciale',
          });
        }
      }

      if (
        tokenData.types?.calendar !== false ||
        tokenData.types?.afterCheckIn !== false
      ) {
        const calSnap = await db
          .doc(`couples/${pairCode}/sharedSections/calendar`)
          .get();
        const events = (calSnap.data()?.payload?.events || []) as Array<{
          id: string;
          date: string;
          time: string;
          reminderEnabled?: boolean;
        }>;
        for (const ev of events) {
          if (!ev.reminderEnabled || !ev.date) continue;
          const evMin = parseHHMM(ev.time, 21 * 60);
          if (tokenData.types?.calendar !== false && ev.date === clock.dateKey) {
            const lead = tokenData.calendarLeadMinutes || 60;
            const until = evMin - clock.minutesOfDay;
            if (until >= lead - 4 && until <= lead) {
              jobs.push({
                key: `cal_${ev.id}_${clock.dateKey}`,
                type: 'calendar',
                url: '/?tab=maimult&sub=calendar',
              });
            }
          }
          if (tokenData.types?.afterCheckIn !== false) {
            const delay = tokenData.checkInDelayMinutes || 120;
            const [y, m, d] = ev.date.split('-').map(Number);
            const [cy, cm, cd] = clock.dateKey.split('-').map(Number);
            if (y && m && d && cy && cm && cd) {
              const deltaDays =
                (Date.UTC(cy, cm - 1, cd) - Date.UTC(y, m - 1, d)) / 86400000;
              const since = deltaDays * 1440 + (clock.minutesOfDay - evMin);
              if (since >= delay && since < delay + 5) {
                jobs.push({
                  key: `checkin_${ev.id}`,
                  type: 'afterCheckIn',
                  url: '/?tab=maimult&sub=checkin',
                });
              }
            }
          }
        }
      }

      for (const job of jobs) {
        const logRef = db.doc(
          `couples/${pairCode}/pushDispatchLog/${tokenDocSnap.id}_${job.key}`
        );
        const existing = await logRef.get();
        if (existing.exists) continue;
        await logRef.set({sentAt: FieldValue.serverTimestamp()});
        await sendFcmToDocs(
          pairCode,
          [{id: tokenDocSnap.id, data: tokenData}],
          job.type,
          job.url,
          job.key
        );
      }
    }
  }
);
