import {AppState, Challenge, NotificationPreferences} from '../types';
import {PREDEFINED_CHALLENGES} from '../data/challenges';
import {REWARD_TIERS, RewardTier} from '../data/couponsAndRewards';
import {BUCKET_LIST_PRESETS, WISHLIST_PRESETS} from '../data/stage2Content';
import {wipeSecureFeaturesDb} from './secureLocalStore';

const STORAGE_KEY = 'noi_doi_state_v1';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getDefaultDailyChallengeId(
  dismissedIds: string[],
  maxIntensity: number
): string {
  const available = PREDEFINED_CHALLENGES.filter(
    (c) => !dismissedIds.includes(c.id) && c.intensity <= maxIntensity
  );
  const pool = available.length > 0 ? available : PREDEFINED_CHALLENGES;
  const today = getTodayKey();
  let hash = 0;
  for (let i = 0; i < today.length; i++) {
    hash = (hash * 31 + today.charCodeAt(i)) % 100000;
  }
  return pool[hash % pool.length].id;
}

export function computeTargetTimestamp(timeStr: string): number {
  const [hStr, mStr] = (timeStr || '22:00').split(':');
  const h = Math.min(23, Math.max(0, Number(hStr) || 22));
  const m = Math.min(59, Math.max(0, Number(mStr) || 0));
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    h,
    m,
    0,
    0
  );
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

function detectBrowserTimezone(): string {
  try {
    if (typeof Intl !== 'undefined') {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz && typeof tz === 'string') return tz;
    }
  } catch {
    // Ignore Intl errors
  }
  return 'Europe/Bucharest';
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  discreetMode: true,
  discreetAlias: 'Noi Doi',
  discreetIcon: 'notes',
  quietHoursEnabled: false,
  quietStart: '23:00',
  quietEnd: '08:00',
  dailyChallengeTime: '20:00',
  dailyRouletteTime: '09:00',
  vacationTeaserTime: '09:30',
  calendarLeadMinutes: 60,
  checkInDelayMinutes: 120,
  timezone: detectBrowserTimezone(),
  types: {
    secretChallenges: true,
    dailyChallenge: true,
    eveningCountdown: true,
    coupons: true,
    calendar: true,
    specialDates: true,
    afterCheckIn: true,
    partnerActivity: true,
    dailyRoulette: true,
    vacationTeaser: true,
  },
};

export function normalizeNotificationPreferences(
  raw?: Partial<NotificationPreferences> | null
): NotificationPreferences {
  const base = DEFAULT_NOTIFICATION_PREFERENCES;
  return {
    discreetMode:
      typeof raw?.discreetMode === 'boolean' ? raw.discreetMode : base.discreetMode,
    discreetAlias:
      typeof raw?.discreetAlias === 'string' && raw.discreetAlias.trim()
        ? raw.discreetAlias.trim().slice(0, 32)
        : base.discreetAlias,
    discreetIcon: raw?.discreetIcon === 'brand' ? 'brand' : 'notes',
    quietHoursEnabled: Boolean(raw?.quietHoursEnabled),
    quietStart:
      typeof raw?.quietStart === 'string' && /^\d{2}:\d{2}$/.test(raw.quietStart)
        ? raw.quietStart
        : base.quietStart,
    quietEnd:
      typeof raw?.quietEnd === 'string' && /^\d{2}:\d{2}$/.test(raw.quietEnd)
        ? raw.quietEnd
        : base.quietEnd,
    dailyChallengeTime:
      typeof raw?.dailyChallengeTime === 'string' &&
      /^\d{2}:\d{2}$/.test(raw.dailyChallengeTime)
        ? raw.dailyChallengeTime
        : base.dailyChallengeTime,
    dailyRouletteTime:
      typeof raw?.dailyRouletteTime === 'string' &&
      /^\d{2}:\d{2}$/.test(raw.dailyRouletteTime)
        ? raw.dailyRouletteTime
        : base.dailyRouletteTime,
    vacationTeaserTime:
      typeof raw?.vacationTeaserTime === 'string' &&
      /^\d{2}:\d{2}$/.test(raw.vacationTeaserTime)
        ? raw.vacationTeaserTime
        : base.vacationTeaserTime,
    calendarLeadMinutes:
      typeof raw?.calendarLeadMinutes === 'number' &&
      raw.calendarLeadMinutes >= 5 &&
      raw.calendarLeadMinutes <= 720
        ? Math.round(raw.calendarLeadMinutes)
        : base.calendarLeadMinutes,
    checkInDelayMinutes:
      typeof raw?.checkInDelayMinutes === 'number' &&
      raw.checkInDelayMinutes >= 30 &&
      raw.checkInDelayMinutes <= 1440
        ? Math.round(raw.checkInDelayMinutes)
        : base.checkInDelayMinutes,
    timezone:
      typeof raw?.timezone === 'string' && raw.timezone.trim()
        ? raw.timezone.trim().slice(0, 64)
        : detectBrowserTimezone(),
    types: {
      secretChallenges:
        raw?.types?.secretChallenges !== undefined
          ? Boolean(raw.types.secretChallenges)
          : base.types.secretChallenges,
      dailyChallenge:
        raw?.types?.dailyChallenge !== undefined
          ? Boolean(raw.types.dailyChallenge)
          : base.types.dailyChallenge,
      eveningCountdown:
        raw?.types?.eveningCountdown !== undefined
          ? Boolean(raw.types.eveningCountdown)
          : base.types.eveningCountdown,
      coupons:
        raw?.types?.coupons !== undefined
          ? Boolean(raw.types.coupons)
          : base.types.coupons,
      calendar:
        raw?.types?.calendar !== undefined
          ? Boolean(raw.types.calendar)
          : base.types.calendar,
      specialDates:
        raw?.types?.specialDates !== undefined
          ? Boolean(raw.types.specialDates)
          : base.types.specialDates,
      afterCheckIn:
        raw?.types?.afterCheckIn !== undefined
          ? Boolean(raw.types.afterCheckIn)
          : base.types.afterCheckIn,
      partnerActivity:
        raw?.types?.partnerActivity !== undefined
          ? Boolean(raw.types.partnerActivity)
          : base.types.partnerActivity,
      dailyRoulette:
        raw?.types?.dailyRoulette !== undefined
          ? Boolean(raw.types.dailyRoulette)
          : base.types.dailyRoulette,
      vacationTeaser:
        raw?.types?.vacationTeaser !== undefined
          ? Boolean(raw.types.vacationTeaser)
          : base.types.vacationTeaser,
    },
  };
}

export const INITIAL_STATE: AppState = {
  partners: [
    {
      name: 'Andrei',
      maxIntensity: 4,
      preferences: 'Preludiu intens, dirty talk, control',
    },
    {
      name: 'Elena',
      maxIntensity: 4,
      preferences: 'Senzorial, dominare, jocuri de rol',
    },
  ],
  activePartnerIndex: 0,
  currentTurnCount: 0,
  sessionsCount: 0,
  lastSessionDate: '',
  dailyChallengeId: getDefaultDailyChallengeId([], 4),
  dailyChallengeDate: getTodayKey(),
  dailyChallengeStatus: 'pending',
  dismissedIds: [],
  laterIds: [],
  favoriteIds: [],
  customAIChallenges: [],
  history: [],
  journal: [],
  fantasyVotes: {
    p1: {},
    p2: {},
  },
  savedCombos: [],
  settings: {
    pinEnabled: false,
    pinCode: '0000',
    biometricEnabled: false,
    safeword: 'OPRIRE',
    disguiseMode: false,
    hasSeenWelcome: false,
    notificationsEnabled: true,
    notifications: {
      discreetMode: true,
      discreetAlias: 'Noi Doi',
      discreetIcon: 'notes',
      quietHoursEnabled: false,
      quietStart: '23:00',
      quietEnd: '08:00',
      dailyChallengeTime: '20:00',
      calendarLeadMinutes: 60,
      checkInDelayMinutes: 120,
      timezone:
        typeof Intl !== 'undefined'
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Bucharest'
          : 'Europe/Bucharest',
      types: {
        secretChallenges: true,
        dailyChallenge: true,
        eveningCountdown: true,
        coupons: true,
        calendar: true,
        specialDates: true,
        afterCheckIn: true,
        partnerActivity: true,
        dailyRoulette: true,
        vacationTeaser: true,
      },
      dailyRouletteTime: '09:00',
      vacationTeaserTime: '09:30',
    },
  },
  distanceMode: false,
  secretChallenges: [],
  eveningCountdown: {
    enabled: false,
    targetTime: '22:00',
    targetTimestamp: computeTargetTimestamp('22:00'),
    customNote: '',
  },
  coupons: [
    {
      id: 'init-cp-1',
      presetId: 'cp-1',
      title: 'Bon pentru un masaj erotic complet',
      description:
        'Masaj lent cu ulei cald pe tot corpul, fără grabă, care alunecă inevitabil spre zonele cele mai sensibile.',
      intensity: 2,
      fromPartnerIndex: 0,
      toPartnerIndex: 1,
      status: 'available',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'init-cp-2',
      presetId: 'cp-2',
      title: 'Tu alegi scenariul diseară',
      description:
        'Cel care răscumpără acest cupon decide locul, ținuta, pozițiile și ritmul întregii seri fără comentarii.',
      intensity: 3,
      fromPartnerIndex: 1,
      toPartnerIndex: 0,
      status: 'available',
      createdAt: new Date().toISOString(),
    },
  ],
  rewards: {
    points: 0,
    lastDailyCheckInDate: '',
    claimedSurpriseIds: [],
  },
  savedStories: [],
  bucketList: BUCKET_LIST_PRESETS.map((b) => ({
    ...b,
    completed: false,
  })),
    wishlist: WISHLIST_PRESETS.map((w) => ({
    ...w,
    note: '',
    addedBy: 'Amândoi',
    status: 'dorim',
  })),
  customTracks: [],
  quiz: {
    p1Answers: {},
    p2Answers: {},
    p1GuessesForP2: {},
    p2GuessesForP1: {},
  },
  afterCheckIns: [],
  smartRecommendations: [],
  calendarEvents: [],
  specialDates: {
    anniversary: '',
    p1Birthday: '',
    p2Birthday: '',
  },
  sync: {
    pairCode: '',
    role: '',
    partnerSlot: 0,
    enabled: false,
    lastSyncedAt: '',
  },
  neverHaveIEver: {
    customStatements: [],
    dismissedIds: [],
    p1Answers: {},
    p2Answers: {},
  },
  bodyMap: {
    p1: {
      silhouette: 'male',
      completed: false,
      updatedAt: '',
      zones: {},
      history: [],
    },
    p2: {
      silhouette: 'female',
      completed: false,
      updatedAt: '',
      zones: {},
      history: [],
    },
  },
  boardGame: {
    phase: 'title',
    boardLength: 24,
    positions: [0, 0],
    scores: [0, 0],
    turnIndex: 0,
    lastRoll: null,
    turnsPlayed: 0,
    questionsAnswered: 0,
    stage: 'idle',
    selectedAnswer: '',
    customAnswerNote: '',
    activeCard: null,
    usedPromptIds: [],
    updatedAtMs: 0,
  },
  genie: {
    boundaries: {
      configured: false,
      allowedCategories: ['masaj', 'rol', 'loc', 'tip-seara', 'sarcina', 'senzorial'],
      maxIntensity: 4,
      excludedItems: [],
      allowRollover: false,
      soundEnabled: true,
    },
    monthKey: getCurrentMonthKey(),
    p1Remaining: 3,
    p2Remaining: 3,
    p1RolledFromPrev: 0,
    p2RolledFromPrev: 0,
    wishes: [],
  },
  dailyRoulette: {
    enabled: true,
    morningTime: '09:00',
    anonymousVotes: false,
    todayDate: '',
    options: [],
    votes: {},
    resolution: null,
    history: [],
  },
  vacationTeaser: {
    trips: [],
  },
  tasteTest: {
    p1Allergies: [],
    p2Allergies: [],
    p1AvoidedFoods: [],
    p2AvoidedFoods: [],
  },
  sensateFocus: {
    configured: false,
    totalWeeks: 5,
    sessionsPerWeek: 2,
    currentStage: 1,
    paused: false,
    stageConfirmations: {
      '1': {p1: false, p2: false},
      '2': {p1: false, p2: false},
      '3': {p1: false, p2: false},
      '4': {p1: false, p2: false},
      '5': {p1: false, p2: false},
    },
    completedSessions: [],
  },
};

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const today = getTodayKey();

    const partners: AppState['partners'] =
      Array.isArray(parsed.partners) && parsed.partners.length === 2
        ? [
            {...INITIAL_STATE.partners[0], ...parsed.partners[0]},
            {...INITIAL_STATE.partners[1], ...parsed.partners[1]},
          ]
        : INITIAL_STATE.partners;

    const effectiveMax = Math.min(
      partners[0].maxIntensity,
      partners[1].maxIntensity
    );
    const dismissedIds = Array.isArray(parsed.dismissedIds)
      ? parsed.dismissedIds
      : [];

    const needsNewDaily = parsed.dailyChallengeDate !== today;

    return {
      ...INITIAL_STATE,
      ...parsed,
      partners,
      dismissedIds,
      laterIds: Array.isArray(parsed.laterIds) ? parsed.laterIds : [],
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : [],
      customAIChallenges: Array.isArray(parsed.customAIChallenges)
        ? parsed.customAIChallenges
        : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      journal: Array.isArray(parsed.journal) ? parsed.journal : [],
      fantasyVotes: {
        p1: parsed.fantasyVotes?.p1 ?? {},
        p2: parsed.fantasyVotes?.p2 ?? {},
      },
      savedCombos: Array.isArray(parsed.savedCombos) ? parsed.savedCombos : [],
      settings: {
        ...INITIAL_STATE.settings,
        ...(parsed.settings ?? {}),
        notifications: normalizeNotificationPreferences(
          parsed.settings?.notifications
        ),
      },
      distanceMode: Boolean(parsed.distanceMode),
      secretChallenges: Array.isArray(parsed.secretChallenges)
        ? parsed.secretChallenges
        : [],
      eveningCountdown: {
        ...INITIAL_STATE.eveningCountdown,
        ...(parsed.eveningCountdown ?? {}),
      },
      coupons: Array.isArray(parsed.coupons)
        ? parsed.coupons
        : INITIAL_STATE.coupons,
      rewards: {
        ...INITIAL_STATE.rewards,
        ...(parsed.rewards ?? {}),
        claimedSurpriseIds: Array.isArray(parsed.rewards?.claimedSurpriseIds)
          ? parsed.rewards.claimedSurpriseIds
          : [],
      },
      savedStories: Array.isArray(parsed.savedStories)
        ? parsed.savedStories
        : [],
      bucketList: Array.isArray(parsed.bucketList)
        ? parsed.bucketList
        : INITIAL_STATE.bucketList,
      wishlist: Array.isArray(parsed.wishlist)
        ? parsed.wishlist
        : INITIAL_STATE.wishlist,
      customTracks: Array.isArray(parsed.customTracks)
        ? parsed.customTracks
        : [],
      quiz: {
        p1Answers: parsed.quiz?.p1Answers ?? {},
        p2Answers: parsed.quiz?.p2Answers ?? {},
        p1GuessesForP2: parsed.quiz?.p1GuessesForP2 ?? {},
        p2GuessesForP1: parsed.quiz?.p2GuessesForP1 ?? {},
      },
      afterCheckIns: Array.isArray(parsed.afterCheckIns)
        ? parsed.afterCheckIns
        : [],
      smartRecommendations: Array.isArray(parsed.smartRecommendations)
        ? parsed.smartRecommendations
        : [],
      calendarEvents: Array.isArray(parsed.calendarEvents)
        ? parsed.calendarEvents
        : [],
      specialDates: {
        ...INITIAL_STATE.specialDates,
        ...(parsed.specialDates ?? {}),
      },
      sync: {
        ...INITIAL_STATE.sync,
        ...(parsed.sync ?? {}),
      },
      neverHaveIEver: {
        customStatements: Array.isArray(parsed.neverHaveIEver?.customStatements)
          ? parsed.neverHaveIEver.customStatements
          : [],
        dismissedIds: Array.isArray(parsed.neverHaveIEver?.dismissedIds)
          ? parsed.neverHaveIEver.dismissedIds
          : [],
        p1Answers: parsed.neverHaveIEver?.p1Answers ?? {},
        p2Answers: parsed.neverHaveIEver?.p2Answers ?? {},
      },
      bodyMap: {
        p1: {
          ...INITIAL_STATE.bodyMap.p1,
          ...(parsed.bodyMap?.p1 ?? {}),
          zones: parsed.bodyMap?.p1?.zones ?? {},
          history: Array.isArray(parsed.bodyMap?.p1?.history)
            ? parsed.bodyMap.p1.history
            : [],
        },
        p2: {
          ...INITIAL_STATE.bodyMap.p2,
          ...(parsed.bodyMap?.p2 ?? {}),
          zones: parsed.bodyMap?.p2?.zones ?? {},
          history: Array.isArray(parsed.bodyMap?.p2?.history)
            ? parsed.bodyMap.p2.history
            : [],
        },
      },
      boardGame: {
        ...INITIAL_STATE.boardGame,
        ...(parsed.boardGame ?? {}),
        positions:
          Array.isArray(parsed.boardGame?.positions) &&
          parsed.boardGame.positions.length === 2
            ? [
                Number(parsed.boardGame.positions[0]) || 0,
                Number(parsed.boardGame.positions[1]) || 0,
              ]
            : INITIAL_STATE.boardGame.positions,
        scores:
          Array.isArray(parsed.boardGame?.scores) &&
          parsed.boardGame.scores.length === 2
            ? [
                Number(parsed.boardGame.scores[0]) || 0,
                Number(parsed.boardGame.scores[1]) || 0,
              ]
            : INITIAL_STATE.boardGame.scores,
        usedPromptIds: Array.isArray(parsed.boardGame?.usedPromptIds)
          ? parsed.boardGame.usedPromptIds
          : [],
      },
      genie: (() => {
        const curMonth = getCurrentMonthKey();
        const rawG = parsed.genie;
        if (!rawG) return {...INITIAL_STATE.genie, monthKey: curMonth};
        const boundaries = {
          ...INITIAL_STATE.genie.boundaries,
          ...(rawG.boundaries ?? {}),
          allowedCategories: Array.isArray(rawG.boundaries?.allowedCategories)
            ? rawG.boundaries.allowedCategories
            : INITIAL_STATE.genie.boundaries.allowedCategories,
          excludedItems: Array.isArray(rawG.boundaries?.excludedItems)
            ? rawG.boundaries.excludedItems
            : [],
        };
        const wishes = Array.isArray(rawG.wishes) ? rawG.wishes : [];
        if (rawG.monthKey !== curMonth) {
          const p1Roll = boundaries.allowRollover
            ? Math.min(3, Math.max(0, Number(rawG.p1Remaining) || 0))
            : 0;
          const p2Roll = boundaries.allowRollover
            ? Math.min(3, Math.max(0, Number(rawG.p2Remaining) || 0))
            : 0;
          return {
            boundaries,
            monthKey: curMonth,
            p1Remaining: 3 + p1Roll,
            p2Remaining: 3 + p2Roll,
            p1RolledFromPrev: p1Roll,
            p2RolledFromPrev: p2Roll,
            wishes,
          };
        }
        return {
          boundaries,
          monthKey: curMonth,
          p1Remaining:
            typeof rawG.p1Remaining === 'number' ? rawG.p1Remaining : 3,
          p2Remaining:
            typeof rawG.p2Remaining === 'number' ? rawG.p2Remaining : 3,
          p1RolledFromPrev: Number(rawG.p1RolledFromPrev) || 0,
          p2RolledFromPrev: Number(rawG.p2RolledFromPrev) || 0,
          wishes,
        };
      })(),
      dailyRoulette: {
        ...INITIAL_STATE.dailyRoulette,
        ...(parsed.dailyRoulette ?? {}),
        options: Array.isArray(parsed.dailyRoulette?.options)
          ? parsed.dailyRoulette.options
          : [],
        votes: parsed.dailyRoulette?.votes ?? {},
        history: Array.isArray(parsed.dailyRoulette?.history)
          ? parsed.dailyRoulette.history
          : [],
      },
      vacationTeaser: {
        trips: Array.isArray(parsed.vacationTeaser?.trips)
          ? parsed.vacationTeaser.trips
          : [],
      },
      tasteTest: {
        ...INITIAL_STATE.tasteTest,
        ...(parsed.tasteTest ?? {}),
        p1Allergies: Array.isArray(parsed.tasteTest?.p1Allergies)
          ? parsed.tasteTest.p1Allergies
          : [],
        p2Allergies: Array.isArray(parsed.tasteTest?.p2Allergies)
          ? parsed.tasteTest.p2Allergies
          : [],
        p1AvoidedFoods: Array.isArray(parsed.tasteTest?.p1AvoidedFoods)
          ? parsed.tasteTest.p1AvoidedFoods
          : [],
        p2AvoidedFoods: Array.isArray(parsed.tasteTest?.p2AvoidedFoods)
          ? parsed.tasteTest.p2AvoidedFoods
          : [],
      },
      sensateFocus: {
        ...INITIAL_STATE.sensateFocus,
        ...(parsed.sensateFocus ?? {}),
        stageConfirmations: {
          ...INITIAL_STATE.sensateFocus.stageConfirmations,
          ...(parsed.sensateFocus?.stageConfirmations ?? {}),
        },
        completedSessions: Array.isArray(parsed.sensateFocus?.completedSessions)
          ? parsed.sensateFocus.completedSessions
          : [],
      },
      dailyChallengeDate: today,
      dailyChallengeId: needsNewDaily
        ? getDefaultDailyChallengeId(dismissedIds, effectiveMax)
        : parsed.dailyChallengeId ||
          getDefaultDailyChallengeId(dismissedIds, effectiveMax),
      dailyChallengeStatus: needsNewDaily
        ? 'pending'
        : parsed.dailyChallengeStatus ?? 'pending',
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearAllAppStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('noi_doi_heat_game_v1');
    localStorage.removeItem('noi_doi_private_coach_p1_v1');
    localStorage.removeItem('noi_doi_private_coach_p2_v1');
    sessionStorage.clear();
    void wipeSecureFeaturesDb();
  } catch {
    // Ignore storage errors
  }
}

export function getAllChallenges(state: AppState): Challenge[] {
  return [...state.customAIChallenges, ...PREDEFINED_CHALLENGES];
}

export function getEffectiveMaxIntensity(state: AppState): number {
  return Math.min(
    state.partners[0].maxIntensity,
    state.partners[1].maxIntensity
  );
}

export function getCurrentRewardTier(points: number): {
  current: RewardTier;
  next: RewardTier | null;
} {
  let current = REWARD_TIERS[0];
  let next: RewardTier | null = REWARD_TIERS[1] ?? null;
  for (let i = 0; i < REWARD_TIERS.length; i++) {
    if (points >= REWARD_TIERS[i].pointsRequired) {
      current = REWARD_TIERS[i];
      next = REWARD_TIERS[i + 1] ?? null;
    }
  }
  return {current, next};
}
