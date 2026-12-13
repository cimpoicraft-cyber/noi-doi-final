import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  AfterCheckIn,
  AppState,
  BoardGameState,
  BucketListItem,
  CalendarEveningEvent,
  CategoryId,
  Challenge,
  CoupleCoupon,
  CustomPlaylistTrack,
  DailyRouletteState,
  EroticStory,
  EveningCountdown,
  FantasyChoice,
  FantasyCombo,
  GenieCoupleState,
  HistoryEntry,
  IntensityLevel,
  JournalEntry,
  NeverAnswer,
  NeverStatement,
  NotificationPreferences,
  PartnerBodyMap,
  PartnerProfile,
  PushSubscriptionData,
  RewardState,
  SecretChallenge,
  SensateFocusState,
  SmartRecommendation,
  SpecialDatesConfig,
  VacationTeaserState,
  WishlistItem,
} from '../types';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export const SHARED_SECTION_IDS = [
  'profile',
  'lists',
  'journal',
  'stories',
  'bucket',
  'wishlist',
  'calendar',
  'extras',
  'quiz_p1',
  'quiz_p2',
  'never_p1',
  'never_p2',
  'never_custom',
  'bodymap_p1',
  'bodymap_p2',
  'board_game',
] as const;

export type SharedSectionId = (typeof SHARED_SECTION_IDS)[number];

export interface SharedProfilePayload {
  partners: [PartnerProfile, PartnerProfile];
  activePartnerIndex: 0 | 1;
  currentTurnCount: number;
  sessionsCount: number;
  lastSessionDate: string;
  dailyChallengeId: string;
  dailyChallengeDate: string;
  dailyChallengeStatus: 'pending' | 'accepted' | 'later';
  distanceMode: boolean;
  eveningCountdown: EveningCountdown;
  rewards: RewardState;
  specialDates: SpecialDatesConfig;
  pushSubs?: {
    p1?: PushSubscriptionData;
    p2?: PushSubscriptionData;
    p1Extra?: PushSubscriptionData;
    p2Extra?: PushSubscriptionData;
  };
  slotDevices?: {
    p1?: string;
    p2?: string;
  };
  updatedAtMs: number;
}

export interface SharedListsPayload {
  dismissedIds: string[];
  laterIds: string[];
  favoriteIds: string[];
  customAIChallenges: Challenge[];
  savedCombos: FantasyCombo[];
  updatedAtMs: number;
}

export interface SharedJournalPayload {
  items: JournalEntry[];
  updatedAtMs: number;
}

export interface SharedStoriesPayload {
  items: EroticStory[];
  updatedAtMs: number;
}

export interface SharedBucketPayload {
  items: BucketListItem[];
  updatedAtMs: number;
}

export interface SharedWishlistPayload {
  items: WishlistItem[];
  updatedAtMs: number;
}

export interface SharedCalendarPayload {
  events: CalendarEveningEvent[];
  updatedAtMs: number;
}

export interface SharedExtrasPayload {
  customTracks: CustomPlaylistTrack[];
  afterCheckIns: AfterCheckIn[];
  smartRecommendations: SmartRecommendation[];
  genie?: GenieCoupleState;
  dailyRoulette?: DailyRouletteState;
  vacationTeaser?: VacationTeaserState;
  sensateFocus?: SensateFocusState;
  updatedAtMs: number;
}

export interface SharedQuizPartnerPayload {
  answers: Record<string, string>;
  guesses: Record<string, string>;
  updatedAtMs: number;
}

export interface SharedNeverPartnerPayload {
  answers: Record<string, NeverAnswer>;
  updatedAtMs: number;
}

export interface SharedNeverCustomPayload {
  customStatements: NeverStatement[];
  dismissedIds: string[];
  updatedAtMs: number;
}

export interface SharedBodyMapPartnerPayload {
  map: PartnerBodyMap;
  updatedAtMs: number;
}

export interface SharedBoardGamePayload {
  boardGame: BoardGameState;
  updatedAtMs: number;
}

export type SharedSectionPayloadMap = {
  profile: SharedProfilePayload;
  lists: SharedListsPayload;
  journal: SharedJournalPayload;
  stories: SharedStoriesPayload;
  bucket: SharedBucketPayload;
  wishlist: SharedWishlistPayload;
  calendar: SharedCalendarPayload;
  extras: SharedExtrasPayload;
  quiz_p1: SharedQuizPartnerPayload;
  quiz_p2: SharedQuizPartnerPayload;
  never_p1: SharedNeverPartnerPayload;
  never_p2: SharedNeverPartnerPayload;
  never_custom: SharedNeverCustomPayload;
  bodymap_p1: SharedBodyMapPartnerPayload;
  bodymap_p2: SharedBodyMapPartnerPayload;
  board_game: SharedBoardGamePayload;
};

const DEVICE_CLIENT_KEY = 'noi_doi_device_id_v1';

export function getDeviceClientId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_CLIENT_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_CLIENT_KEY, created);
    return created;
  } catch {
    return 'dev-ephemeral';
  }
}

export function sanitizePairCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

export function generatePairCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `ND-${suffix}`;
}

function getFirebaseCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as {code?: string}).code || '');
  }
  return '';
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

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function extractSharedSection<K extends SharedSectionId>(
  state: AppState,
  sectionId: K,
  updatedAtMs = 0
): SharedSectionPayloadMap[K] {
  switch (sectionId) {
    case 'profile':
      return {
        partners: state.partners,
        activePartnerIndex: state.activePartnerIndex,
        currentTurnCount: state.currentTurnCount,
        sessionsCount: state.sessionsCount,
        lastSessionDate: state.lastSessionDate,
        dailyChallengeId: state.dailyChallengeId,
        dailyChallengeDate: state.dailyChallengeDate,
        dailyChallengeStatus: state.dailyChallengeStatus,
        distanceMode: state.distanceMode,
        eveningCountdown: state.eveningCountdown,
        rewards: state.rewards,
        specialDates: state.specialDates,
        ...(state.pushSubs ? {pushSubs: state.pushSubs} : {}),
        ...(state.slotDevices ? {slotDevices: state.slotDevices} : {}),
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'lists':
      return {
        dismissedIds: state.dismissedIds.slice(0, 300),
        laterIds: state.laterIds.slice(0, 100),
        favoriteIds: state.favoriteIds.slice(0, 200),
        customAIChallenges: state.customAIChallenges.slice(0, 60),
        savedCombos: state.savedCombos.slice(0, 20),
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'journal':
      return {
        items: state.journal.slice(0, 80),
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'stories':
      return {
        items: state.savedStories.slice(0, 25),
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'bucket':
      return {
        items: state.bucketList.slice(0, 120),
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'wishlist':
      return {
        items: state.wishlist.slice(0, 120),
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'calendar':
      return {
        events: state.calendarEvents.slice(0, 100),
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'extras':
      return {
        customTracks: state.customTracks.slice(0, 80),
        afterCheckIns: state.afterCheckIns.slice(0, 80),
        smartRecommendations: state.smartRecommendations.slice(0, 20),
        genie: {
          ...state.genie,
          wishes: state.genie.wishes.slice(0, 60),
        },
        dailyRoulette: {
          ...state.dailyRoulette,
          history: state.dailyRoulette.history.slice(0, 30),
        },
        vacationTeaser: {
          trips: state.vacationTeaser.trips.slice(0, 8).map((t) => ({
            ...t,
            // Do not upload large raw audio blobs via Firestore extras if > 60KB
            customPartnerTeasers: t.customPartnerTeasers.map((ct) =>
              ct.audioDataUrl && ct.audioDataUrl.length > 60000
                ? {...ct, audioDataUrl: undefined}
                : ct
            ),
          })),
        },
        sensateFocus: {
          ...state.sensateFocus,
          completedSessions: state.sensateFocus.completedSessions.slice(0, 60),
        },
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'quiz_p1':
      return {
        answers: state.quiz.p1Answers,
        guesses: state.quiz.p1GuessesForP2,
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'quiz_p2':
      return {
        answers: state.quiz.p2Answers,
        guesses: state.quiz.p2GuessesForP1,
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'never_p1':
      return {
        answers: state.neverHaveIEver.p1Answers,
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'never_p2':
      return {
        answers: state.neverHaveIEver.p2Answers,
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'never_custom':
      return {
        customStatements: state.neverHaveIEver.customStatements.slice(0, 120),
        dismissedIds: state.neverHaveIEver.dismissedIds.slice(0, 300),
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'bodymap_p1':
      return {
        map: {
          ...state.bodyMap.p1,
          history: state.bodyMap.p1.history.slice(0, 30),
        },
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'bodymap_p2':
      return {
        map: {
          ...state.bodyMap.p2,
          history: state.bodyMap.p2.history.slice(0, 30),
        },
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
    case 'board_game':
      return {
        boardGame: {
          ...state.boardGame,
          usedPromptIds: state.boardGame.usedPromptIds.slice(-200),
        },
        updatedAtMs,
      } as SharedSectionPayloadMap[K];
  }
}

export async function createCoupleRoom(
  rawCode: string,
  p1Name: string,
  p2Name: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Autentifică-te mai întâi cu Google (sau Anonim).');
  }
  const pairCode = sanitizePairCode(rawCode);
  if (pairCode.length < 4) {
    throw new Error('Codul de asociere trebuie să aibă minim 4 caractere.');
  }

  const roomPath = `couples/${pairCode}`;
  const roomRef = doc(db, 'couples', pairCode);

  try {
    const existing = await getDoc(roomRef);
    if (existing.exists()) {
      const data = existing.data();
      if (data.ownerUid === uid || data.partnerUid === uid) {
        return pairCode;
      }
      throw new Error(
        'Acest cod există deja. Folosește „Conectează” cu acest cod sau generează altul.'
      );
    }
  } catch (err) {
    const code = getFirebaseCode(err);
    if (code === 'permission-denied') {
      throw new Error(
        'Acest cod este deja rezervat de un alt cuplu. Generează un cod nou.'
      );
    }
    if (err instanceof Error && !code) {
      throw err;
    }
  }

  try {
    await setDoc(roomRef, {
      pairCode,
      ownerUid: uid,
      partnerUid: '',
      p1Name: (p1Name || 'Partener 1').slice(0, 40),
      p2Name: (p2Name || 'Partener 2').slice(0, 40),
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return pairCode;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, roomPath);
  }
}

export async function joinCoupleRoom(
  rawCode: string
): Promise<{pairCode: string; role: 'owner' | 'partner'}> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Autentifică-te mai întâi cu Google (sau Anonim).');
  }
  const pairCode = sanitizePairCode(rawCode);
  if (pairCode.length < 4) {
    throw new Error('Codul de asociere trebuie să aibă minim 4 caractere.');
  }

  const roomPath = `couples/${pairCode}`;
  const roomRef = doc(db, 'couples', pairCode);

  try {
    const snap = await getDoc(roomRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        pairCode,
        role: data.ownerUid === uid ? 'owner' : 'partner',
      };
    }
    throw new Error(
      `Nu există nicio cameră cu codul ${pairCode}. Verifică literele sau creeaz-o pe primul telefon.`
    );
  } catch (err) {
    const code = getFirebaseCode(err);
    if (code !== 'permission-denied') {
      if (err instanceof Error && !code) throw err;
      handleFirestoreError(err, OperationType.GET, roomPath);
    }
  }

  try {
    await updateDoc(roomRef, {
      partnerUid: uid,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return {pairCode, role: 'partner'};
  } catch (err) {
    const code = getFirebaseCode(err);
    if (code === 'not-found') {
      throw new Error(`Nu există nicio cameră cu codul ${pairCode}.`);
    }
    if (code === 'permission-denied') {
      throw new Error(
        'Camera are deja un alt cont conectat pe al doilea slot. Proprietarul camerei poate apăsa „Permite reconectarea partenerului” pentru a elibera slotul.'
      );
    }
    handleFirestoreError(err, OperationType.UPDATE, roomPath);
  }
}

type PushSubsMap = NonNullable<SharedProfilePayload['pushSubs']>;

function pickNewerPushSub(
  a?: PushSubscriptionData,
  b?: PushSubscriptionData
): PushSubscriptionData | undefined {
  if (!a || !a.endpoint) return b && b.endpoint ? b : undefined;
  if (!b || !b.endpoint) return a;
  return (b.updatedAtMs || 0) > (a.updatedAtMs || 0) ? b : a;
}

export function mergePushSubsMaps(
  cloudSubs?: PushSubsMap | null,
  localSubs?: PushSubsMap | null
): PushSubsMap | undefined {
  const keys = ['p1', 'p2', 'p1Extra', 'p2Extra'] as const;
  const merged: PushSubsMap = {};
  for (const k of keys) {
    const chosen = pickNewerPushSub(cloudSubs?.[k], localSubs?.[k]);
    if (chosen) merged[k] = chosen;
  }
  if (merged.p1Extra && merged.p1Extra.endpoint === merged.p1?.endpoint) {
    delete merged.p1Extra;
  }
  if (merged.p2Extra && merged.p2Extra.endpoint === merged.p2?.endpoint) {
    delete merged.p2Extra;
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}

export async function fetchRoomProfileSlotMeta(pairCode: string): Promise<{
  slotDevices?: {p1?: string; p2?: string};
  pushSubs?: PushSubsMap;
  updatedByDevice?: string;
} | null> {
  if (!pairCode) return null;
  try {
    const ref = doc(db, 'couples', pairCode, 'sharedSections', 'profile');
    let snap;
    try {
      snap = await getDocFromServer(ref);
    } catch {
      snap = await getDoc(ref);
    }
    if (!snap.exists()) return null;
    const data = snap.data();
    const payload =
      data?.payload && typeof data.payload === 'object'
        ? (data.payload as Record<string, unknown>)
        : null;
    if (!payload) return null;
    const slotDevices =
      payload.slotDevices && typeof payload.slotDevices === 'object'
        ? (payload.slotDevices as {p1?: string; p2?: string})
        : undefined;
    const pushSubs =
      payload.pushSubs && typeof payload.pushSubs === 'object'
        ? (payload.pushSubs as PushSubsMap)
        : undefined;
    const updatedByDevice =
      typeof payload.updatedByDevice === 'string'
        ? payload.updatedByDevice
        : undefined;
    return {slotDevices, pushSubs, updatedByDevice};
  } catch {
    return null;
  }
}

export async function pushMyDeviceProfileMeta(
  pairCode: string,
  partnerSlot: 0 | 1,
  pushSub?: PushSubscriptionData | null
): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return false;
  try {
    const ref = doc(db, 'couples', pairCode, 'sharedSections', 'profile');
    let snap;
    try {
      snap = await getDocFromServer(ref);
    } catch {
      snap = await getDoc(ref);
    }
    if (!snap.exists()) return false;
    const data = snap.data();
    const cloudPayload =
      data?.payload && typeof data.payload === 'object'
        ? (data.payload as Record<string, unknown>)
        : null;
    if (!cloudPayload) return false;

    const myKey: 'p1' | 'p2' = partnerSlot === 0 ? 'p1' : 'p2';
    const myExtraKey: 'p1Extra' | 'p2Extra' =
      partnerSlot === 0 ? 'p1Extra' : 'p2Extra';
    const otherKey: 'p1' | 'p2' = myKey === 'p1' ? 'p2' : 'p1';
    const otherExtraKey: 'p1Extra' | 'p2Extra' =
      myKey === 'p1' ? 'p2Extra' : 'p1Extra';
    const myDeviceId = getDeviceClientId();

    const cloudSlotDevices =
      cloudPayload.slotDevices && typeof cloudPayload.slotDevices === 'object'
        ? ({...(cloudPayload.slotDevices as Record<string, string>)})
        : {};
    const cloudPushSubs =
      cloudPayload.pushSubs && typeof cloudPayload.pushSubs === 'object'
        ? ({...(cloudPayload.pushSubs as Record<string, PushSubscriptionData>)})
        : {};

    const deviceAlreadyMatches = cloudSlotDevices[myKey] === myDeviceId;
    const existingSub = cloudPushSubs[myKey];
    const subAlreadyMatches =
      !pushSub ||
      (existingSub?.endpoint === pushSub.endpoint &&
        existingSub?.keys?.p256dh === pushSub.keys.p256dh &&
        existingSub?.keys?.auth === pushSub.keys.auth);

    if (
      deviceAlreadyMatches &&
      subAlreadyMatches &&
      cloudSlotDevices[otherKey] !== myDeviceId &&
      (!pushSub || cloudPushSubs[otherKey]?.endpoint !== pushSub.endpoint)
    ) {
      return true;
    }

    if (cloudSlotDevices[otherKey] === myDeviceId) {
      delete cloudSlotDevices[otherKey];
    }
    cloudSlotDevices[myKey] = myDeviceId;

    if (pushSub) {
      // Preserve a previous secondary endpoint on the same slot (e.g. Chrome tab + installed PWA)
      if (
        existingSub &&
        existingSub.endpoint &&
        existingSub.endpoint !== pushSub.endpoint &&
        cloudPushSubs[otherKey]?.endpoint !== existingSub.endpoint
      ) {
        cloudPushSubs[myExtraKey] = existingSub;
      }
      cloudPushSubs[myKey] = pushSub;
      if (cloudPushSubs[myExtraKey]?.endpoint === pushSub.endpoint) {
        delete cloudPushSubs[myExtraKey];
      }
      if (cloudPushSubs[otherKey]?.endpoint === pushSub.endpoint) {
        delete cloudPushSubs[otherKey];
      }
      if (cloudPushSubs[otherExtraKey]?.endpoint === pushSub.endpoint) {
        delete cloudPushSubs[otherExtraKey];
      }
    }

    const nextPayload = stripUndefinedDeep({
      ...cloudPayload,
      slotDevices: cloudSlotDevices,
      ...(Object.keys(cloudPushSubs).length > 0 ? {pushSubs: cloudPushSubs} : {}),
      updatedAtMs: Date.now(),
      updatedByDevice: myDeviceId,
    });

    await updateDoc(ref, {
      payload: nextPayload,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function resetPartnerSlotInCloud(pairCode: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) {
    throw new Error('Trebuie să fii autentificat și conectat la o cameră.');
  }
  const roomPath = `couples/${pairCode}`;
  try {
    await updateDoc(doc(db, 'couples', pairCode), {
      partnerUid: '',
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const code = getFirebaseCode(err);
    if (code === 'permission-denied') {
      throw new Error(
        'Doar proprietarul care a creat codul poate elibera slotul partenerului.'
      );
    }
    handleFirestoreError(err, OperationType.UPDATE, roomPath);
  }
}

export async function pushSharedSectionToCloud<K extends SharedSectionId>(
  pairCode: string,
  sectionId: K,
  payload: SharedSectionPayloadMap[K]
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;
  const path = `couples/${pairCode}/sharedSections/${sectionId}`;
  const ref = doc(db, 'couples', pairCode, 'sharedSections', sectionId);
  try {
    let payloadToSave: Record<string, unknown> = {
      ...(payload as unknown as Record<string, unknown>),
      updatedAtMs: Date.now(),
      updatedByDevice: getDeviceClientId(),
    };

    // Never allow a 'profile' write to clobber the partner's pushSubs or slotDevices in Firestore
    if (sectionId === 'profile') {
      try {
        let existingSnap;
        try {
          existingSnap = await getDocFromServer(ref);
        } catch {
          existingSnap = await getDoc(ref);
        }
        if (existingSnap.exists()) {
          const cloudPayload = existingSnap.data()?.payload as
            | Partial<SharedProfilePayload>
            | undefined;
          if (cloudPayload && typeof cloudPayload === 'object') {
            const localProf = payloadToSave as Partial<SharedProfilePayload>;
            const mergedSubs = mergePushSubsMaps(
              cloudPayload.pushSubs,
              localProf.pushSubs
            );
            const mergedDevices = {
              ...(cloudPayload.slotDevices || {}),
              ...(localProf.slotDevices || {}),
            };
            payloadToSave = {
              ...payloadToSave,
              ...(mergedSubs ? {pushSubs: mergedSubs} : {}),
              ...(Object.keys(mergedDevices).length > 0
                ? {slotDevices: mergedDevices}
                : {}),
            };
          }
        }
      } catch {
        // Non-fatal: proceed with local payload if server read fails
      }
    }

    const sanitizedPayload = stripUndefinedDeep(payloadToSave);
    await setDoc(ref, {
      sectionId,
      updatedBy: uid,
      payload: sanitizedPayload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function pushSecretChallengeToCloud(
  pairCode: string,
  secret: SecretChallenge
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;
  const path = `couples/${pairCode}/secretChallenges/${secret.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: secret.id,
      authorUid: uid,
      fromPartnerIndex: secret.fromPartnerIndex,
      toPartnerIndex: secret.toPartnerIndex,
      teaserMessage: (secret.teaserMessage || 'Mesaj secret').slice(0, 300),
      title: (secret.title || 'Provocare secretă').slice(0, 200),
      description: (secret.description || 'Surpriză pentru diseară').slice(0, 1500),
      intensity: Math.min(5, Math.max(1, Math.round(secret.intensity))),
      status: secret.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (secret.presetId) {
      payload.presetId = secret.presetId.slice(0, 64);
    }
    await setDoc(
      doc(db, 'couples', pairCode, 'secretChallenges', secret.id),
      payload
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateSecretStatusInCloud(
  pairCode: string,
  secretId: string,
  status: SecretChallenge['status']
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;
  const path = `couples/${pairCode}/secretChallenges/${secretId}`;
  try {
    await updateDoc(doc(db, 'couples', pairCode, 'secretChallenges', secretId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function pushCouponToCloud(
  pairCode: string,
  coupon: CoupleCoupon
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;
  const path = `couples/${pairCode}/coupons/${coupon.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: coupon.id,
      authorUid: uid,
      title: (coupon.title || 'Cupon special').slice(0, 200),
      description: (coupon.description || 'Valabil în cuplu').slice(0, 1000),
      intensity: Math.min(5, Math.max(1, Math.round(coupon.intensity))),
      fromPartnerIndex: coupon.fromPartnerIndex,
      toPartnerIndex: coupon.toPartnerIndex,
      status: coupon.status,
      isCustom: Boolean(coupon.isCustom),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (coupon.presetId) {
      payload.presetId = coupon.presetId.slice(0, 64);
    }
    await setDoc(doc(db, 'couples', pairCode, 'coupons', coupon.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function redeemCouponInCloud(
  pairCode: string,
  couponId: string,
  redeemedAt: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;
  const path = `couples/${pairCode}/coupons/${couponId}`;
  try {
    await updateDoc(doc(db, 'couples', pairCode, 'coupons', couponId), {
      status: 'redeemed',
      redeemedAt: redeemedAt.slice(0, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function pushHistoryToCloud(
  pairCode: string,
  entry: HistoryEntry
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;
  const path = `couples/${pairCode}/history/${entry.id}`;
  try {
    await setDoc(doc(db, 'couples', pairCode, 'history', entry.id), {
      id: entry.id,
      authorUid: uid,
      challengeId: entry.challengeId.slice(0, 128),
      title: entry.title.slice(0, 240),
      description: entry.description.slice(0, 1500),
      category: entry.category.slice(0, 64),
      intensity: Math.min(5, Math.max(1, Math.round(entry.intensity))),
      activePartner: entry.activePartner.slice(0, 64),
      targetPartner: entry.targetPartner.slice(0, 64),
      status: entry.status,
      completedAtIso: entry.completedAt.slice(0, 64),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function pushFantasyVotesToCloud(
  pairCode: string,
  partnerKey: 'p1' | 'p2',
  votes: Record<string, FantasyChoice>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) return;
  const path = `couples/${pairCode}/fantasyVotes/${partnerKey}`;
  try {
    await setDoc(doc(db, 'couples', pairCode, 'fantasyVotes', partnerKey), {
      partnerKey,
      updatedBy: uid,
      votes,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncAllCoupleData(
  pairCode: string,
  state: AppState,
  mode: 'create' | 'join' | 'manual'
): Promise<{pushedCount: number}> {
  const uid = auth.currentUser?.uid;
  if (!uid || !pairCode) {
    throw new Error('Autentifică-te și conectează-te la o cameră mai întâi.');
  }

  const [secretsSnap, couponsSnap, historySnap, sectionsSnap, votesSnap] =
    await Promise.all([
      getDocs(query(collection(db, `couples/${pairCode}/secretChallenges`), limit(100))),
      getDocs(query(collection(db, `couples/${pairCode}/coupons`), limit(100))),
      getDocs(query(collection(db, `couples/${pairCode}/history`), limit(100))),
      getDocs(query(collection(db, `couples/${pairCode}/sharedSections`), limit(30))),
      getDocs(query(collection(db, `couples/${pairCode}/fantasyVotes`), limit(4))),
    ]).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, `couples/${pairCode}`);
    });

  const existingSecrets = new Map<string, string>();
  secretsSnap.docs.forEach((d) => {
    existingSecrets.set(d.id, String(d.data().status || 'pending'));
  });

  const existingCoupons = new Map<string, string>();
  couponsSnap.docs.forEach((d) => {
    existingCoupons.set(d.id, String(d.data().status || 'available'));
  });

  const existingHistoryIds = new Set<string>(historySnap.docs.map((d) => d.id));
  const existingSections = new Map<string, Record<string, unknown>>();
  sectionsSnap.docs.forEach((d) => {
    const data = d.data();
    if (data.payload && typeof data.payload === 'object') {
      existingSections.set(d.id, data.payload as Record<string, unknown>);
    }
  });

  const existingVotes = new Map<string, Record<string, FantasyChoice>>();
  votesSnap.docs.forEach((d) => {
    const data = d.data();
    const key = data.partnerKey === 'p2' ? 'p2' : 'p1';
    if (data.votes && typeof data.votes === 'object') {
      existingVotes.set(key, data.votes as Record<string, FantasyChoice>);
    }
  });

  const tasks: Promise<unknown>[] = [];

  for (const sec of state.secretChallenges.slice(0, 30)) {
    const cloudStatus = existingSecrets.get(sec.id);
    if (!cloudStatus) {
      tasks.push(pushSecretChallengeToCloud(pairCode, sec));
    } else if (cloudStatus !== 'dismissed' && cloudStatus !== sec.status) {
      tasks.push(updateSecretStatusInCloud(pairCode, sec.id, sec.status));
    }
  }

  for (const cp of state.coupons.slice(0, 40)) {
    const cloudStatus = existingCoupons.get(cp.id);
    if (!cloudStatus) {
      if (cp.status === 'available') {
        tasks.push(pushCouponToCloud(pairCode, cp));
      } else {
        // Create as available first, then redeem to satisfy terminal status invariant
        tasks.push(
          pushCouponToCloud(pairCode, {...cp, status: 'available'}).then(() =>
            redeemCouponInCloud(
              pairCode,
              cp.id,
              cp.redeemedAt || new Date().toISOString()
            )
          )
        );
      }
    } else if (cloudStatus !== 'redeemed' && cp.status === 'redeemed') {
      tasks.push(
        redeemCouponInCloud(
          pairCode,
          cp.id,
          cp.redeemedAt || new Date().toISOString()
        )
      );
    }
  }

  for (const entry of state.history.slice(0, 40)) {
    if (!existingHistoryIds.has(entry.id)) {
      tasks.push(pushHistoryToCloud(pairCode, entry));
    }
  }

  // Merge local + cloud fantasy votes so neither partner loses votes on join
  const mergedP1Votes = {
    ...(existingVotes.get('p1') || {}),
    ...state.fantasyVotes.p1,
  };
  const mergedP2Votes = {
    ...(existingVotes.get('p2') || {}),
    ...state.fantasyVotes.p2,
  };
  if (Object.keys(mergedP1Votes).length > 0) {
    if (
      mode !== 'join' ||
      state.sync.partnerSlot === 0 ||
      !existingVotes.has('p1')
    ) {
      tasks.push(pushFantasyVotesToCloud(pairCode, 'p1', mergedP1Votes));
    }
  }
  if (Object.keys(mergedP2Votes).length > 0) {
    if (
      mode !== 'join' ||
      state.sync.partnerSlot === 1 ||
      !existingVotes.has('p2')
    ) {
      tasks.push(pushFantasyVotesToCloud(pairCode, 'p2', mergedP2Votes));
    }
  }

  // Push sharedSections
  const mergeUniqueById = <T extends {id: string}>(
    cloudArr: T[] = [],
    localArr: T[] = []
  ): T[] => {
    const map = new Map<string, T>();
    cloudArr.forEach((item) => map.set(item.id, item));
    localArr.forEach((item) => {
      if (!map.has(item.id)) map.set(item.id, item);
    });
    return Array.from(map.values());
  };

  for (const sectionId of SHARED_SECTION_IDS) {
    if (mode === 'join' && existingSections.has(sectionId)) {
      // On initial join, do not overwrite existing room profile/bucket/wishlist presets;
      // merge Phone 2's own answers AND any unique local creations (journal, stories, custom never, lists, calendar).
      const isSlot0 = state.sync.partnerSlot === 0;
      const myQuizSection = isSlot0 ? 'quiz_p1' : 'quiz_p2';
      const myNeverSection = isSlot0 ? 'never_p1' : 'never_p2';
      const myBodyMapSection = isSlot0 ? 'bodymap_p1' : 'bodymap_p2';

      if (sectionId === myQuizSection) {
        const localQuiz = extractSharedSection(state, myQuizSection);
        if (
          Object.keys(localQuiz.answers).length > 0 ||
          Object.keys(localQuiz.guesses).length > 0
        ) {
          const cloudQuiz = existingSections.get(sectionId) as
            | Partial<SharedQuizPartnerPayload>
            | undefined;
          tasks.push(
            pushSharedSectionToCloud(pairCode, myQuizSection, {
              answers: {...(cloudQuiz?.answers || {}), ...localQuiz.answers},
              guesses: {...(cloudQuiz?.guesses || {}), ...localQuiz.guesses},
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === myNeverSection) {
        const localNever = extractSharedSection(state, myNeverSection);
        if (Object.keys(localNever.answers).length > 0) {
          const cloudNever = existingSections.get(sectionId) as
            | Partial<SharedNeverPartnerPayload>
            | undefined;
          tasks.push(
            pushSharedSectionToCloud(pairCode, myNeverSection, {
              answers: {...(cloudNever?.answers || {}), ...localNever.answers},
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === myBodyMapSection) {
        const localMap = extractSharedSection(state, myBodyMapSection);
        if (
          localMap.map.completed ||
          Object.keys(localMap.map.zones).length > 0
        ) {
          tasks.push(
            pushSharedSectionToCloud(pairCode, myBodyMapSection, {
              ...localMap,
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === 'never_custom') {
        const cloudCustom = existingSections.get('never_custom') as
          | Partial<SharedNeverCustomPayload>
          | undefined;
        const localCustom = extractSharedSection(state, 'never_custom');
        const cloudStatements = cloudCustom?.customStatements || [];
        const hasNewLocal = localCustom.customStatements.some(
          (st) => !cloudStatements.some((cs) => cs.id === st.id)
        );
        if (hasNewLocal) {
          tasks.push(
            pushSharedSectionToCloud(pairCode, 'never_custom', {
              customStatements: mergeUniqueById(
                cloudStatements,
                localCustom.customStatements
              ).slice(0, 120),
              dismissedIds: Array.from(
                new Set([
                  ...(cloudCustom?.dismissedIds || []),
                  ...localCustom.dismissedIds,
                ])
              ).slice(0, 300),
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === 'journal') {
        const cloudJournal = (
          existingSections.get('journal') as Partial<SharedJournalPayload> | undefined
        )?.items || [];
        const hasNewLocal = state.journal.some(
          (j) => !cloudJournal.some((cj) => cj.id === j.id)
        );
        if (hasNewLocal) {
          tasks.push(
            pushSharedSectionToCloud(pairCode, 'journal', {
              items: mergeUniqueById(cloudJournal, state.journal).slice(0, 80),
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === 'stories') {
        const cloudStories = (
          existingSections.get('stories') as Partial<SharedStoriesPayload> | undefined
        )?.items || [];
        const hasNewLocal = state.savedStories.some(
          (s) => !cloudStories.some((cs) => cs.id === s.id)
        );
        if (hasNewLocal) {
          tasks.push(
            pushSharedSectionToCloud(pairCode, 'stories', {
              items: mergeUniqueById(cloudStories, state.savedStories).slice(0, 25),
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === 'calendar') {
        const cloudEvents = (
          existingSections.get('calendar') as Partial<SharedCalendarPayload> | undefined
        )?.events || [];
        const hasNewLocal = state.calendarEvents.some(
          (ev) => !cloudEvents.some((ce) => ce.id === ev.id)
        );
        if (hasNewLocal) {
          tasks.push(
            pushSharedSectionToCloud(pairCode, 'calendar', {
              events: mergeUniqueById(cloudEvents, state.calendarEvents).slice(0, 100),
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === 'lists') {
        const cloudLists = existingSections.get('lists') as
          | Partial<SharedListsPayload>
          | undefined;
        const cloudAI = cloudLists?.customAIChallenges || [];
        const cloudCombos = cloudLists?.savedCombos || [];
        const cloudFavs = cloudLists?.favoriteIds || [];
        const hasNewLocal =
          state.customAIChallenges.some((c) => !cloudAI.some((cc) => cc.id === c.id)) ||
          state.savedCombos.some((c) => !cloudCombos.some((cc) => cc.title === c.title)) ||
          state.favoriteIds.some((id) => !cloudFavs.includes(id));
        if (hasNewLocal) {
          const comboMap = new Map<string, FantasyCombo>();
          cloudCombos.forEach((c) => comboMap.set(c.title, c));
          state.savedCombos.forEach((c) => {
            if (!comboMap.has(c.title)) comboMap.set(c.title, c);
          });
          tasks.push(
            pushSharedSectionToCloud(pairCode, 'lists', {
              dismissedIds: Array.from(
                new Set([...(cloudLists?.dismissedIds || []), ...state.dismissedIds])
              ).slice(0, 300),
              laterIds: Array.from(
                new Set([...(cloudLists?.laterIds || []), ...state.laterIds])
              ).slice(0, 100),
              favoriteIds: Array.from(
                new Set([...cloudFavs, ...state.favoriteIds])
              ).slice(0, 200),
              customAIChallenges: mergeUniqueById(
                cloudAI,
                state.customAIChallenges
              ).slice(0, 60),
              savedCombos: Array.from(comboMap.values()).slice(0, 20),
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === 'extras') {
        const cloudExtras = existingSections.get('extras') as
          | Partial<SharedExtrasPayload>
          | undefined;
        const cloudTracks = cloudExtras?.customTracks || [];
        const cloudCheckIns = cloudExtras?.afterCheckIns || [];
        const hasNewLocal =
          state.customTracks.some((t) => !cloudTracks.some((ct) => ct.id === t.id)) ||
          state.afterCheckIns.some((c) => !cloudCheckIns.some((cc) => cc.id === c.id)) ||
          (!cloudExtras?.genie && state.genie.wishes.length > 0) ||
          (!cloudExtras?.vacationTeaser && state.vacationTeaser.trips.length > 0);
        if (hasNewLocal) {
          tasks.push(
            pushSharedSectionToCloud(pairCode, 'extras', {
              customTracks: mergeUniqueById(cloudTracks, state.customTracks).slice(0, 80),
              afterCheckIns: mergeUniqueById(
                cloudCheckIns,
                state.afterCheckIns
              ).slice(0, 80),
              smartRecommendations:
                (cloudExtras?.smartRecommendations?.length || 0) > 0
                  ? cloudExtras!.smartRecommendations!
                  : state.smartRecommendations.slice(0, 20),
              genie: cloudExtras?.genie ?? state.genie,
              dailyRoulette: cloudExtras?.dailyRoulette ?? state.dailyRoulette,
              vacationTeaser: cloudExtras?.vacationTeaser ?? state.vacationTeaser,
              sensateFocus: cloudExtras?.sensateFocus ?? state.sensateFocus,
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === 'profile') {
        const cloudProfile = existingSections.get('profile') as
          | Partial<SharedProfilePayload>
          | undefined;
        if (cloudProfile) {
          const myKey: 'p1' | 'p2' = state.sync.partnerSlot === 0 ? 'p1' : 'p2';
          const myDeviceId = getDeviceClientId();
          const mergedSlotDevices = {
            ...(cloudProfile.slotDevices || {}),
            [myKey]: state.slotDevices?.[myKey] || myDeviceId,
          };
          const mergedPushSubs = {
            ...(cloudProfile.pushSubs || {}),
            ...(state.pushSubs?.[myKey] ? {[myKey]: state.pushSubs[myKey]} : {}),
          };
          tasks.push(
            pushSharedSectionToCloud(pairCode, 'profile', {
              ...(cloudProfile as SharedProfilePayload),
              slotDevices: mergedSlotDevices,
              ...(Object.keys(mergedPushSubs).length > 0
                ? {pushSubs: mergedPushSubs}
                : {}),
              updatedAtMs: Date.now(),
            })
          );
        }
      } else if (sectionId === 'board_game') {
        const cloudBoard = existingSections.get('board_game') as
          | Partial<SharedBoardGamePayload>
          | undefined;
        if (
          (!cloudBoard?.boardGame || cloudBoard.boardGame.phase === 'title') &&
          state.boardGame.phase !== 'title'
        ) {
          const localBoard = extractSharedSection(state, 'board_game', Date.now());
          tasks.push(pushSharedSectionToCloud(pairCode, 'board_game', localBoard));
        }
      }
      continue;
    }

    if (sectionId === 'profile' && existingSections.has('profile')) {
      const cloudProfile = existingSections.get('profile') as
        | Partial<SharedProfilePayload>
        | undefined;
      const myKey: 'p1' | 'p2' = state.sync.partnerSlot === 0 ? 'p1' : 'p2';
      const partnerKey: 'p1' | 'p2' = myKey === 'p1' ? 'p2' : 'p1';
      const myDeviceId = getDeviceClientId();
      const basePayload = extractSharedSection(state, 'profile', Date.now());
      const mergedPushSubs = {
        ...(cloudProfile?.pushSubs || {}),
        ...(basePayload.pushSubs || {}),
      };
      const mergedSlotDevices = {
        ...(cloudProfile?.slotDevices || {}),
        ...(basePayload.slotDevices || {}),
        [myKey]: basePayload.slotDevices?.[myKey] || myDeviceId,
      };
      if (
        cloudProfile?.pushSubs?.[partnerKey] &&
        !basePayload.pushSubs?.[partnerKey]
      ) {
        mergedPushSubs[partnerKey] = cloudProfile.pushSubs[partnerKey];
      }
      tasks.push(
        pushSharedSectionToCloud(pairCode, 'profile', {
          ...basePayload,
          slotDevices: mergedSlotDevices,
          ...(Object.keys(mergedPushSubs).length > 0
            ? {pushSubs: mergedPushSubs}
            : {}),
        })
      );
      continue;
    }

    const payload = extractSharedSection(state, sectionId, Date.now());
    tasks.push(pushSharedSectionToCloud(pairCode, sectionId, payload));
  }

  const results = await Promise.allSettled(tasks);
  const failed = results.filter(
    (r): r is PromiseRejectedResult => r.status === 'rejected'
  );
  if (failed.length > 0) {
    const firstReason = failed[0].reason;
    const msg =
      firstReason instanceof Error
        ? firstReason.message
        : String(firstReason || 'Eroare necunoscută la sincronizare.');
    throw new Error(
      `Sincronizare parțială (${tasks.length - failed.length}/${tasks.length} reușite): ${msg}`
    );
  }

  return {pushedCount: tasks.length};
}

export interface CoupleSyncCallbacks {
  onSecrets: (secrets: SecretChallenge[]) => void;
  onCoupons: (coupons: CoupleCoupon[]) => void;
  onHistory: (entries: HistoryEntry[]) => void;
  onFantasyVotes: (
    partnerKey: 'p1' | 'p2',
    votes: Record<string, FantasyChoice>
  ) => void;
  onSharedSection: <K extends SharedSectionId>(
    sectionId: K,
    payload: SharedSectionPayloadMap[K],
    updatedBy: string
  ) => void;
  onInitialSynced?: () => void;
  onError?: (err: Error) => void;
}

export function subscribeToCoupleRoom(
  pairCode: string,
  callbacks: CoupleSyncCallbacks
): () => void {
  const secretsPath = `couples/${pairCode}/secretChallenges`;
  const couponsPath = `couples/${pairCode}/coupons`;
  const historyPath = `couples/${pairCode}/history`;
  const votesPath = `couples/${pairCode}/fantasyVotes`;
  const sectionsPath = `couples/${pairCode}/sharedSections`;

  const readyFlags = {
    secrets: false,
    coupons: false,
    history: false,
    votes: false,
    sections: false,
  };
  let initialNotified = false;
  const checkAllReady = () => {
    if (
      !initialNotified &&
      readyFlags.secrets &&
      readyFlags.coupons &&
      readyFlags.history &&
      readyFlags.votes &&
      readyFlags.sections
    ) {
      initialNotified = true;
      callbacks.onInitialSynced?.();
    }
  };

  const unsubSecrets = onSnapshot(
    query(collection(db, secretsPath), limit(100)),
    (snap) => {
      const items: SecretChallenge[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          fromPartnerIndex: data.fromPartnerIndex === 1 ? 1 : 0,
          toPartnerIndex: data.toPartnerIndex === 1 ? 1 : 0,
          teaserMessage: String(data.teaserMessage || ''),
          title: String(data.title || ''),
          description: String(data.description || ''),
          intensity: Math.min(
            5,
            Math.max(1, Number(data.intensity) || 3)
          ) as IntensityLevel,
          status:
            data.status === 'accepted' ||
            data.status === 'later' ||
            data.status === 'dismissed'
              ? data.status
              : 'pending',
          createdAt: timestampToIso(data.createdAt),
          presetId:
            typeof data.presetId === 'string' ? data.presetId : undefined,
        };
      });
      callbacks.onSecrets(items);
      readyFlags.secrets = true;
      checkAllReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, secretsPath);
      } catch (wrapped) {
        callbacks.onError?.(wrapped as Error);
      }
    }
  );

  const unsubCoupons = onSnapshot(
    query(collection(db, couponsPath), limit(100)),
    (snap) => {
      const items: CoupleCoupon[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          presetId:
            typeof data.presetId === 'string' ? data.presetId : undefined,
          title: String(data.title || ''),
          description: String(data.description || ''),
          intensity: Math.min(
            5,
            Math.max(1, Number(data.intensity) || 2)
          ) as IntensityLevel,
          fromPartnerIndex: data.fromPartnerIndex === 1 ? 1 : 0,
          toPartnerIndex: data.toPartnerIndex === 1 ? 1 : 0,
          status: data.status === 'redeemed' ? 'redeemed' : 'available',
          createdAt: timestampToIso(data.createdAt),
          redeemedAt:
            typeof data.redeemedAt === 'string' ? data.redeemedAt : undefined,
          isCustom: Boolean(data.isCustom),
        };
      });
      callbacks.onCoupons(items);
      readyFlags.coupons = true;
      checkAllReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, couponsPath);
      } catch (wrapped) {
        callbacks.onError?.(wrapped as Error);
      }
    }
  );

  const unsubHistory = onSnapshot(
    query(collection(db, historyPath), limit(100)),
    (snap) => {
      const items: HistoryEntry[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          challengeId: String(data.challengeId || ''),
          title: String(data.title || ''),
          description: String(data.description || ''),
          category: (data.category || 'seara-weekend') as CategoryId,
          intensity: Math.min(
            5,
            Math.max(1, Number(data.intensity) || 3)
          ) as IntensityLevel,
          activePartner: String(data.activePartner || 'Partener 1'),
          targetPartner: String(data.targetPartner || 'Partener 2'),
          completedAt: String(
            data.completedAtIso || timestampToIso(data.createdAt)
          ),
          status:
            data.status === 'skipped' || data.status === 'later'
              ? data.status
              : 'completed',
        };
      });
      callbacks.onHistory(items);
      readyFlags.history = true;
      checkAllReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, historyPath);
      } catch (wrapped) {
        callbacks.onError?.(wrapped as Error);
      }
    }
  );

  const unsubVotes = onSnapshot(
    query(collection(db, votesPath), limit(4)),
    (snap) => {
      snap.docs.forEach((d) => {
        const data = d.data();
        const key = data.partnerKey === 'p2' ? 'p2' : 'p1';
        if (data.votes && typeof data.votes === 'object') {
          callbacks.onFantasyVotes(
            key,
            data.votes as Record<string, FantasyChoice>
          );
        }
      });
      readyFlags.votes = true;
      checkAllReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, votesPath);
      } catch (wrapped) {
        callbacks.onError?.(wrapped as Error);
      }
    }
  );

  const unsubSections = onSnapshot(
    query(collection(db, sectionsPath), limit(30)),
    (snap) => {
      snap.docs.forEach((d) => {
        const data = d.data();
        const sectionId = String(data.sectionId || d.id) as SharedSectionId;
        if (
          SHARED_SECTION_IDS.includes(sectionId) &&
          data.payload &&
          typeof data.payload === 'object'
        ) {
          callbacks.onSharedSection(
            sectionId,
            data.payload as SharedSectionPayloadMap[typeof sectionId],
            String(data.updatedBy || '')
          );
        }
      });
      readyFlags.sections = true;
      checkAllReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, sectionsPath);
      } catch (wrapped) {
        callbacks.onError?.(wrapped as Error);
      }
    }
  );

  return () => {
    unsubSecrets();
    unsubCoupons();
    unsubHistory();
    unsubVotes();
    unsubSections();
  };
}

export async function savePushTokenToFirestore(opts: {
  pairCode: string;
  partnerSlot: 0 | 1;
  subscription?: PushSubscriptionData | null;
  fcmToken?: string;
  enabled: boolean;
  prefs: NotificationPreferences;
}): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  const cleanCode = sanitizePairCode(opts.pairCode);
  if (!uid || cleanCode.length < 4) return false;
  const deviceId = getDeviceClientId().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (!deviceId) return false;

  const ref = doc(db, 'couples', cleanCode, 'pushTokens', deviceId);
  try {
    await setDoc(ref, {
      deviceId,
      uid,
      partnerSlot: opts.partnerSlot === 1 ? 1 : 0,
      endpoint: (opts.subscription?.endpoint || '').slice(0, 1024),
      subscriptionKeys: opts.subscription?.keys
        ? {
            p256dh: String(opts.subscription.keys.p256dh || '').slice(0, 256),
            auth: String(opts.subscription.keys.auth || '').slice(0, 128),
          }
        : {},
      fcmToken: String(opts.fcmToken || '').slice(0, 512),
      enabled: Boolean(opts.enabled),
      discreetMode: Boolean(opts.prefs.discreetMode),
      discreetAlias: (opts.prefs.discreetAlias || 'Noi Doi').trim().slice(0, 32) || 'Noi Doi',
      discreetIcon: opts.prefs.discreetIcon === 'brand' ? 'brand' : 'notes',
      quietHoursEnabled: Boolean(opts.prefs.quietHoursEnabled),
      quietStart: /^\d{2}:\d{2}$/.test(opts.prefs.quietStart) ? opts.prefs.quietStart : '23:00',
      quietEnd: /^\d{2}:\d{2}$/.test(opts.prefs.quietEnd) ? opts.prefs.quietEnd : '08:00',
      dailyChallengeTime: /^\d{2}:\d{2}$/.test(opts.prefs.dailyChallengeTime)
        ? opts.prefs.dailyChallengeTime
        : '20:00',
      calendarLeadMinutes: Math.min(720, Math.max(5, Math.round(opts.prefs.calendarLeadMinutes || 60))),
      checkInDelayMinutes: Math.min(1440, Math.max(30, Math.round(opts.prefs.checkInDelayMinutes || 120))),
      timezone: (opts.prefs.timezone || 'Europe/Bucharest').slice(0, 64) || 'Europe/Bucharest',
      types: {
        secretChallenges: Boolean(opts.prefs.types?.secretChallenges),
        dailyChallenge: Boolean(opts.prefs.types?.dailyChallenge),
        eveningCountdown: Boolean(opts.prefs.types?.eveningCountdown),
        coupons: Boolean(opts.prefs.types?.coupons),
        calendar: Boolean(opts.prefs.types?.calendar),
        specialDates: Boolean(opts.prefs.types?.specialDates),
        afterCheckIn: Boolean(opts.prefs.types?.afterCheckIn),
        partnerActivity: Boolean(opts.prefs.types?.partnerActivity),
        dailyRoulette: opts.prefs.types?.dailyRoulette !== false,
        vacationTeaser: opts.prefs.types?.vacationTeaser !== false,
      },
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function deletePushTokenFromFirestore(
  pairCode: string
): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  const cleanCode = sanitizePairCode(pairCode);
  if (!uid || cleanCode.length < 4) return false;
  const deviceId = getDeviceClientId().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (!deviceId) return false;
  try {
    await deleteDoc(doc(db, 'couples', cleanCode, 'pushTokens', deviceId));
    return true;
  } catch {
    return false;
  }
}

export async function clearMyPushSubFromProfileMeta(
  pairCode: string,
  partnerSlot: 0 | 1,
  endpointToRemove?: string
): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  const cleanCode = sanitizePairCode(pairCode);
  if (!uid || cleanCode.length < 4) return false;
  try {
    const ref = doc(db, 'couples', cleanCode, 'sharedSections', 'profile');
    const snap = await getDoc(ref);
    if (!snap.exists()) return false;
    const cloudPayload = snap.data()?.payload as Record<string, unknown> | undefined;
    if (!cloudPayload || typeof cloudPayload !== 'object') return false;
    const myKey: 'p1' | 'p2' = partnerSlot === 0 ? 'p1' : 'p2';
    const myExtraKey: 'p1Extra' | 'p2Extra' =
      partnerSlot === 0 ? 'p1Extra' : 'p2Extra';
    const pushSubs =
      cloudPayload.pushSubs && typeof cloudPayload.pushSubs === 'object'
        ? ({...(cloudPayload.pushSubs as Record<string, PushSubscriptionData>)})
        : {};
    if (!endpointToRemove || pushSubs[myKey]?.endpoint === endpointToRemove) {
      delete pushSubs[myKey];
    }
    if (!endpointToRemove || pushSubs[myExtraKey]?.endpoint === endpointToRemove) {
      delete pushSubs[myExtraKey];
    }
    const nextPayload = stripUndefinedDeep({
      ...cloudPayload,
      pushSubs: Object.keys(pushSubs).length > 0 ? pushSubs : undefined,
      updatedAtMs: Date.now(),
      updatedByDevice: getDeviceClientId(),
    });
    if (!nextPayload.pushSubs) {
      delete nextPayload.pushSubs;
    }
    await updateDoc(ref, {
      payload: nextPayload,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}
