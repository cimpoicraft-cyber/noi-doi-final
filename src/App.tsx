import {useEffect, useRef, useState} from 'react';
import {onAuthStateChanged, User} from 'firebase/auth';
import {
  Bell,
  BookOpen,
  EyeOff,
  Flame,
  HeartHandshake,
  Home,
  Settings,
  ShieldAlert,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {DisguiseScreen} from './components/DisguiseScreen';
import {FantasyMatchView} from './components/FantasyMatchView';
import {HomeView} from './components/HomeView';
import {JournalStatsView} from './components/JournalStatsView';
import {MoreSubTab, MoreView} from './components/MoreView';
import {PinLockScreen} from './components/PinLockScreen';
import {PlaySubMode, PlayView} from './components/PlayView';
import {SettingsView} from './components/SettingsView';
import {WelcomeScreen} from './components/WelcomeScreen';
import {formatChallengeText} from './data/challenges';
import {inferPartnerGender} from './lib/gender';
import {REWARD_TIERS} from './data/couponsAndRewards';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {
  extractSharedSection,
  getDeviceClientId,
  mergePushSubsMaps,
  pushCouponToCloud,
  pushFantasyVotesToCloud,
  pushHistoryToCloud,
  pushMyDeviceProfileMeta,
  pushSecretChallengeToCloud,
  pushSharedSectionToCloud,
  redeemCouponInCloud,
  resetPartnerSlotInCloud,
  SHARED_SECTION_IDS,
  SharedBoardGamePayload,
  SharedBodyMapPartnerPayload,
  SharedBucketPayload,
  SharedCalendarPayload,
  SharedExtrasPayload,
  SharedJournalPayload,
  SharedListsPayload,
  SharedNeverCustomPayload,
  SharedNeverPartnerPayload,
  SharedProfilePayload,
  SharedSectionId,
  SharedQuizPartnerPayload,
  SharedStoriesPayload,
  SharedWishlistPayload,
  subscribeToCoupleRoom,
  syncAllCoupleData,
  updateSecretStatusInCloud,
} from './lib/coupleSync';
import {subscribePartnerChatAlerts} from './lib/distanceChat';
import {auth, signOutFirebase} from './lib/firebase';
import {
  getCachedDevicePushEndpoint,
  primeRoomPushSubsCache,
  sendPartnerWebPush,
  showAppNotification,
  syncPushScheduleToServer,
  syncWebPushSubscription,
  unsubscribeAppNotifications,
} from './lib/notifications';
import {subscribePartnerVaultAlerts} from './lib/vaultSync';
import {
  clearAllAppStorage,
  getAllChallenges,
  getDefaultDailyChallengeId,
  getEffectiveMaxIntensity,
  getTodayKey,
  INITIAL_STATE,
  loadAppState,
  normalizeNotificationPreferences,
  saveAppState,
} from './lib/storage';
import {
  AppSettings,
  AppState,
  Challenge,
  CoupleCoupon,
  FantasyChoice,
  FantasyCombo,
  HistoryEntry,
  JournalEntry,
  NavTab,
  NotificationTypeKey,
  PartnerProfile,
  PushSubscriptionData,
  SecretChallenge,
  SyncConfig,
} from './types';

function mergeById<T extends {id: string}>(
  localItems: T[],
  cloudItems: T[]
): T[] {
  const map = new Map<string, T>();
  localItems.forEach((item) => map.set(item.id, item));
  cloudItems.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}

function mergeCoupons(
  localItems: CoupleCoupon[],
  cloudItems: CoupleCoupon[]
): CoupleCoupon[] {
  const map = new Map<string, CoupleCoupon>();
  localItems.forEach((item) => map.set(item.id, item));
  cloudItems.forEach((cloud) => {
    const existing = map.get(cloud.id);
    if (existing && existing.status === 'redeemed' && cloud.status !== 'redeemed') {
      map.set(cloud.id, existing);
    } else {
      map.set(cloud.id, cloud);
    }
  });
  return Array.from(map.values());
}

function formatSyncError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Eroare de sincronizare.');
  try {
    const parsed = JSON.parse(raw) as {error?: string; path?: string};
    if (parsed?.error) {
      if (parsed.error.toLowerCase().includes('permission')) {
        return `Acces refuzat la sincronizare (${parsed.path || 'cloud'}). Reconectează contul sau cere partenerului să elibereze slotul.`;
      }
      return parsed.error;
    }
  } catch {
    // Plain message
  }
  return raw;
}

const VALID_NAV_TABS: NavTab[] = [
  'acasa',
  'joaca',
  'fantezii',
  'maimult',
  'jurnal',
  'setari',
];
const VALID_MORE_SUBS: MoreSubTab[] = [
  'overview',
  'geniu',
  'ruletazilei',
  'vacanta',
  'cartonase',
  'sensate',
  'secrete',
  'countdown',
  'cupoane',
  'recompense',
  'distanta',
  'povesti',
  'roleplay',
  'bucket',
  'playlist',
  'wishlist',
  'chestionar',
  'checkin',
  'pentruvoi',
  'calendar',
  'speciale',
  'bodymap',
  'massage',
  'confident',
  'vault',
  'sincronizare',
];
const VALID_PLAY_MODES: PlaySubMode[] = [
  'tabla',
  'heat',
  'deck',
  'kamasutra',
  'ruleta',
  'comenzi',
  'never',
  'gusturi',
  'ai',
];

function parseDeepLinkTarget(rawUrl?: string): {
  tab?: NavTab;
  sub?: MoreSubTab;
  mode?: PlaySubMode;
  cardId?: string;
} {
  if (!rawUrl || typeof window === 'undefined') return {};
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    const tabParam = parsed.searchParams.get('tab') as NavTab | null;
    const subParam = parsed.searchParams.get('sub') as MoreSubTab | null;
    const modeParam = parsed.searchParams.get('mode') as PlaySubMode | null;
    const cardParam = parsed.searchParams.get('card')?.trim() || undefined;
    const result: {
      tab?: NavTab;
      sub?: MoreSubTab;
      mode?: PlaySubMode;
      cardId?: string;
    } = {};
    if (tabParam && VALID_NAV_TABS.includes(tabParam)) {
      result.tab = tabParam;
    }
    if (subParam && VALID_MORE_SUBS.includes(subParam)) {
      result.sub = subParam;
      if (!result.tab) result.tab = 'maimult';
    }
    if (modeParam && VALID_PLAY_MODES.includes(modeParam)) {
      result.mode = modeParam;
      if (!result.tab) result.tab = 'joaca';
    }
    if (cardParam) {
      result.cardId = cardParam;
      if (!result.tab) result.tab = 'joaca';
      if (!result.mode) result.mode = 'deck';
    }
    return result;
  } catch {
    return {};
  }
}

export default function App() {
  const initialDeepLink = parseDeepLinkTarget(
    typeof window !== 'undefined' ? window.location.href : ''
  );
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [isUnlocked, setIsUnlocked] = useState<boolean>(
    () => !loadAppState().settings.pinEnabled
  );
  const [activeTab, setActiveTab] = useState<NavTab>(
    () => initialDeepLink.tab || 'acasa'
  );
  const [playSubMode, setPlaySubMode] = useState<PlaySubMode>(
    () => initialDeepLink.mode || 'deck'
  );
  const [moreSubTab, setMoreSubTab] = useState<MoreSubTab>(
    () => initialDeepLink.sub || 'overview'
  );
  const [focusedChallenge, setFocusedChallenge] = useState<Challenge | null>(
    null
  );
  const [focusedPoseId, setFocusedPoseId] = useState<string | null>(null);
  const [safewordTriggered, setSafewordTriggered] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncError, setSyncError] = useState<string>('');
  const [syncReconnectTick, setSyncReconnectTick] = useState(0);
  const [cloudSyncReadyTick, setCloudSyncReadyTick] = useState(0);
  const [activityToast, setActivityToast] = useState<{
    id: string;
    title: string;
    body: string;
    url?: string;
  } | null>(null);

  const initialCloudReadyRef = useRef<boolean>(false);
  const lastSectionJsonRef = useRef<Record<string, string>>({});
  const stateRef = useRef<AppState>(state);
  stateRef.current = state;
  const activeNavRef = useRef<{tab: NavTab; moreSub: MoreSubTab}>({
    tab: activeTab,
    moreSub: moreSubTab,
  });
  activeNavRef.current = {tab: activeTab, moreSub: moreSubTab};

  // Partner activity deduplication & baseline tracking across reconnects
  const seededRoomKeyRef = useRef<string>('');
  const notifiedKeysRef = useRef<Set<string>>(new Set());
  const throttleMapRef = useRef<Record<string, number>>({});
  const localCreatedIdsRef = useRef<Set<string>>(new Set());
  const localRedeemedIdsRef = useRef<Set<string>>(new Set());
  const seenSecretStatusRef = useRef<Map<string, SecretChallenge['status']>>(
    new Map()
  );
  const seenCouponStatusRef = useRef<Map<string, CoupleCoupon['status']>>(
    new Map()
  );
  const seenHistoryIdsRef = useRef<Set<string>>(new Set());
  const seenPartnerFantasyVotesRef = useRef<Record<string, FantasyChoice>>({});
  const toastTimerRef = useRef<number | null>(null);
  const cloudProfileMetaRef = useRef<{
    loaded: boolean;
    p1Endpoint?: string;
    p2Endpoint?: string;
    p1Device?: string;
    p2Device?: string;
  }>({loaded: false});

  const isOnline = useOnlineStatus();

  const notifyPartnerActivity = useRef(
    (opts: {
      key: string;
      title: string;
      body: string;
      tag?: string;
      notifType?: NotificationTypeKey;
      url?: string;
      throttleKey?: string;
      throttleMs?: number;
      skipIfViewingChat?: boolean;
    }) => {
      if (notifiedKeysRef.current.has(opts.key)) return;
      if (opts.throttleKey && opts.throttleMs) {
        const now = Date.now();
        const prevAt = throttleMapRef.current[opts.throttleKey] || 0;
        if (now - prevAt < opts.throttleMs) {
          notifiedKeysRef.current.add(opts.key);
          return;
        }
        throttleMapRef.current[opts.throttleKey] = now;
      }
      notifiedKeysRef.current.add(opts.key);
      if (notifiedKeysRef.current.size > 400) {
        const first = notifiedKeysRef.current.values().next().value;
        if (first) notifiedKeysRef.current.delete(first);
      }

      const currentState = stateRef.current;
      if (currentState.settings.notificationsEnabled === false) return;
      const prefs = normalizeNotificationPreferences(
        currentState.settings.notifications
      );
      if (opts.notifType && prefs.types[opts.notifType] === false) {
        return;
      }

      const isVisible =
        typeof document !== 'undefined' && document.visibilityState === 'visible';
      const isViewingChat =
        activeNavRef.current.tab === 'maimult' &&
        activeNavRef.current.moreSub === 'distanta' &&
        currentState.distanceMode &&
        isVisible;

      if (opts.skipIfViewingChat && isViewingChat) {
        return;
      }

      if (isVisible) {
        setActivityToast({
          id: opts.key,
          title: opts.title,
          body: opts.body,
          url: opts.url,
        });
        if (toastTimerRef.current) {
          window.clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = window.setTimeout(() => {
          setActivityToast(null);
        }, 5500);
      }

      void showAppNotification(opts.title, opts.body, opts.tag || opts.key, {
        prefs,
        notifType: opts.notifType || 'partnerActivity',
        url: opts.url || '/',
      });
    }
  ).current;

  const pushThrottleMapRef = useRef<Record<string, number>>({});

  const pushNotifyPartner = useRef(
    (opts: {
      title: string;
      body: string;
      tag: string;
      notifType?: NotificationTypeKey;
      url?: string;
      targetSlot?: 0 | 1;
      throttleKey?: string;
      throttleMs?: number;
    }) => {
      const current = stateRef.current;
      if (!current.sync.enabled || !current.sync.pairCode) return;
      if (opts.throttleKey && opts.throttleMs) {
        const now = Date.now();
        const prevAt = pushThrottleMapRef.current[opts.throttleKey] || 0;
        if (now - prevAt < opts.throttleMs) return;
        pushThrottleMapRef.current[opts.throttleKey] = now;
      }
      const targetSlot: 0 | 1 =
        opts.targetSlot !== undefined
          ? opts.targetSlot
          : current.sync.partnerSlot === 0
            ? 1
            : 0;
      const targetKey: 'p1' | 'p2' = targetSlot === 0 ? 'p1' : 'p2';
      const targetExtraKey: 'p1Extra' | 'p2Extra' =
        targetSlot === 0 ? 'p1Extra' : 'p2Extra';
      void sendPartnerWebPush({
        pairCode: current.sync.pairCode,
        targetSlot,
        partnerSubscription:
          current.pushSubs?.[targetKey] || current.pushSubs?.[targetExtraKey],
        title: opts.title,
        body: opts.body,
        tag: opts.tag,
        url: opts.url || '/',
        notifType: opts.notifType || 'partnerActivity',
      });
    }
  ).current;

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Handle deep-link URLs (?tab=...&sub=...&mode=...) on initial load and SW notificationclick
  useEffect(() => {
    const applyTarget = (rawUrl?: string) => {
      const target = parseDeepLinkTarget(rawUrl);
      if (target.tab) setActiveTab(target.tab);
      if (target.sub) setMoreSubTab(target.sub);
      if (target.mode) setPlaySubMode(target.mode);
      if (target.cardId) {
        const found = getAllChallenges(stateRef.current).find(
          (c) => c.id === target.cardId
        );
        if (found) {
          setFocusedChallenge(found);
          setActiveTab('joaca');
          setPlaySubMode('deck');
        }
      }
      if (
        typeof window !== 'undefined' &&
        window.location.search &&
        (target.tab || target.sub || target.mode || target.cardId)
      ) {
        window.history.replaceState({}, '', window.location.pathname || '/');
      }
    };

    if (typeof window !== 'undefined' && window.location.search) {
      applyTarget(window.location.href);
    }

    const onPopState = () => {
      if (window.location.search) applyTarget(window.location.href);
    };

    const onSwMessage = (ev: MessageEvent) => {
      const data = ev.data as {type?: string; url?: string} | null;
      if (data?.type === 'NOI_DOI_NAVIGATE' && data.url) {
        applyTarget(data.url);
      }
    };

    window.addEventListener('popstate', onPopState);
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, []);

  // Sync discreet preferences, quiet hours & scheduled reminders to backend & Firestore
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      Notification.permission !== 'granted' ||
      state.settings.notificationsEnabled === false
    ) {
      return;
    }
    const myKey: 'p1' | 'p2' = state.sync.partnerSlot === 0 ? 'p1' : 'p2';
    const mySub = state.pushSubs?.[myKey];
    const prefs = normalizeNotificationPreferences(state.settings.notifications);
    const timer = window.setTimeout(() => {
      void (async () => {
        let activeSub = mySub || null;
        if (!activeSub && !state.sync.enabled) {
          const soloRes = await syncWebPushSubscription(
            '',
            state.sync.partnerSlot,
            false,
            prefs
          );
          if (soloRes.ok && soloRes.subscription) {
            activeSub = soloRes.subscription;
          }
        }
        await syncPushScheduleToServer({
          pairCode: state.sync.enabled ? state.sync.pairCode : '',
          partnerSlot: state.sync.partnerSlot,
          enabled: true,
          prefs,
          subscription: activeSub,
          eveningCountdown: state.eveningCountdown,
          calendarEvents: state.calendarEvents,
          specialDates: state.specialDates,
          dailyRoulette: {
            enabled: state.dailyRoulette.enabled,
            morningTime:
              prefs.dailyRouletteTime || state.dailyRoulette.morningTime || '08:30',
          },
          vacationTrips: state.vacationTeaser.trips.map((t) => ({
            id: t.id,
            destination: t.destination,
            departureDate: t.departureDate,
            teaserDays: t.teaserDays,
            enabled: t.enabled,
          })),
        });
      })();
    }, 550);
    return () => window.clearTimeout(timer);
  }, [
    state.settings.notificationsEnabled,
    state.settings.notifications,
    state.eveningCountdown,
    state.calendarEvents,
    state.specialDates,
    state.dailyRoulette.enabled,
    state.dailyRoulette.morningTime,
    state.vacationTeaser.trips,
    state.sync.enabled,
    state.sync.pairCode,
    state.sync.partnerSlot,
    state.pushSubs,
  ]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Keep Web Push subscription synced whenever notifications are granted and room is paired
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !state.sync.enabled ||
      !state.sync.pairCode ||
      state.settings.notificationsEnabled === false
    ) {
      return;
    }

    let cancelled = false;

    const saveSubIfChanged = (sub: PushSubscriptionData | null | undefined) => {
      if (cancelled || !sub || !sub.endpoint) return;
      const cur = stateRef.current;
      if (!cur.sync.enabled || !cur.sync.pairCode) return;
      const myKey: 'p1' | 'p2' = cur.sync.partnerSlot === 0 ? 'p1' : 'p2';
      const otherKey: 'p1' | 'p2' = myKey === 'p1' ? 'p2' : 'p1';
      const myDeviceId = getDeviceClientId();
      const existing = cur.pushSubs?.[myKey];
      const subMatches =
        existing?.endpoint === sub.endpoint &&
        existing?.keys?.p256dh === sub.keys.p256dh &&
        existing?.keys?.auth === sub.keys.auth;
      const deviceMatches =
        cur.slotDevices?.[myKey] === myDeviceId &&
        cur.slotDevices?.[otherKey] !== myDeviceId &&
        cur.pushSubs?.[otherKey]?.endpoint !== sub.endpoint;

      if (!subMatches || !deviceMatches) {
        setState((prev) => {
          const nextSlotDevices = {...(prev.slotDevices || {})};
          if (nextSlotDevices[otherKey] === myDeviceId) {
            delete nextSlotDevices[otherKey];
          }
          nextSlotDevices[myKey] = myDeviceId;
          const nextPushSubs = {...(prev.pushSubs || {}), [myKey]: sub};
          if (nextPushSubs[otherKey]?.endpoint === sub.endpoint) {
            delete nextPushSubs[otherKey];
          }
          primeRoomPushSubsCache(cur.sync.pairCode, nextPushSubs);
          return {
            ...prev,
            pushSubs: nextPushSubs,
            slotDevices: nextSlotDevices,
          };
        });
      } else {
        primeRoomPushSubsCache(cur.sync.pairCode, cur.pushSubs);
      }

      // Push directly to Firestore if cloud profile lacks our latest subscription/deviceId
      // so the partner receives push notifications immediately without pressing Sync.
      const cloudMeta = cloudProfileMetaRef.current;
      const cloudEndpoint =
        myKey === 'p1' ? cloudMeta.p1Endpoint : cloudMeta.p2Endpoint;
      const cloudOtherEndpoint =
        myKey === 'p1' ? cloudMeta.p2Endpoint : cloudMeta.p1Endpoint;
      const cloudDevice =
        myKey === 'p1' ? cloudMeta.p1Device : cloudMeta.p2Device;
      const cloudOtherDevice =
        myKey === 'p1' ? cloudMeta.p2Device : cloudMeta.p1Device;

      const needsCloudPush =
        !cloudMeta.loaded ||
        cloudEndpoint !== sub.endpoint ||
        cloudDevice !== myDeviceId ||
        cloudOtherDevice === myDeviceId ||
        cloudOtherEndpoint === sub.endpoint;

      if (needsCloudPush) {
        void pushMyDeviceProfileMeta(
          cur.sync.pairCode,
          cur.sync.partnerSlot,
          sub
        ).then((ok) => {
          if (cancelled) return;
          if (!ok) {
            // Retry shortly in case sharedSections/profile was just being initialized
            const retryDelays = [2500, 6500];
            retryDelays.forEach((delay) => {
              window.setTimeout(() => {
                if (cancelled) return;
                const retryCur = stateRef.current;
                if (retryCur.sync.enabled && retryCur.sync.pairCode) {
                  void pushMyDeviceProfileMeta(
                    retryCur.sync.pairCode,
                    retryCur.sync.partnerSlot,
                    sub
                  );
                }
              }, delay);
            });
            return;
          }
          const nextMeta = {...cloudProfileMetaRef.current, loaded: true};
          if (myKey === 'p1') {
            nextMeta.p1Endpoint = sub.endpoint;
            nextMeta.p1Device = myDeviceId;
            if (nextMeta.p2Device === myDeviceId) nextMeta.p2Device = undefined;
            if (nextMeta.p2Endpoint === sub.endpoint) nextMeta.p2Endpoint = undefined;
          } else {
            nextMeta.p2Endpoint = sub.endpoint;
            nextMeta.p2Device = myDeviceId;
            if (nextMeta.p1Device === myDeviceId) nextMeta.p1Device = undefined;
            if (nextMeta.p1Endpoint === sub.endpoint) nextMeta.p1Endpoint = undefined;
          }
          cloudProfileMetaRef.current = nextMeta;
        });
      }
    };

    const registerPush = () => {
      if (
        cancelled ||
        typeof window === 'undefined' ||
        !('Notification' in window) ||
        Notification.permission !== 'granted'
      ) {
        return;
      }
      const latest = stateRef.current;
      if (!latest.sync.enabled || !latest.sync.pairCode) return;
      void syncWebPushSubscription(
        latest.sync.pairCode,
        latest.sync.partnerSlot,
        false,
        normalizeNotificationPreferences(latest.settings.notifications)
      ).then((res) => {
        if (!cancelled && res.ok && res.subscription) {
          saveSubIfChanged(res.subscription);
        }
      });
    };

    registerPush();

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => {
          if (!cancelled) registerPush();
        })
        .catch(() => {});
    }

    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled && !getCachedDevicePushEndpoint()) {
        registerPush();
      }
    }, 3500);

    const onCustomSub = (ev: Event) => {
      const detail = (ev as CustomEvent<PushSubscriptionData>).detail;
      saveSubIfChanged(detail);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        registerPush();
      }
    };

    window.addEventListener('focus', registerPush);
    window.addEventListener('noi-doi-notif-activated', registerPush);
    window.addEventListener('noi-doi-push-sub', onCustomSub);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      window.removeEventListener('focus', registerPush);
      window.removeEventListener('noi-doi-notif-activated', registerPush);
      window.removeEventListener('noi-doi-push-sub', onCustomSub);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    authReady,
    firebaseUser,
    state.sync.enabled,
    state.sync.pairCode,
    state.sync.partnerSlot,
    state.settings.notificationsEnabled,
    cloudSyncReadyTick,
  ]);

  useEffect(() => {
    if (!state.sync.enabled || !state.sync.pairCode) return;
    let hiddenAt = 0;
    const onOnline = () => setSyncReconnectTick((t) => t + 1);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
      } else if (
        document.visibilityState === 'visible' &&
        hiddenAt > 0 &&
        Date.now() - hiddenAt > 12000
      ) {
        hiddenAt = 0;
        setSyncReconnectTick((t) => t + 1);
      }
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [state.sync.enabled, state.sync.pairCode]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !state.sync.enabled || !state.sync.pairCode) {
      initialCloudReadyRef.current = false;
      lastSectionJsonRef.current = {};
      seededRoomKeyRef.current = '';
      cloudProfileMetaRef.current = {loaded: false};
      return;
    }

    const roomKey = `${state.sync.pairCode}:${firebaseUser.uid}`;
    if (seededRoomKeyRef.current !== roomKey) {
      seededRoomKeyRef.current = '';
      seenSecretStatusRef.current.clear();
      seenCouponStatusRef.current.clear();
      seenHistoryIdsRef.current.clear();
      seenPartnerFantasyVotesRef.current = {};
      notifiedKeysRef.current.clear();
    }

    initialCloudReadyRef.current = false;
    lastSectionJsonRef.current = {};
    setSyncError('');

    const unsubscribe = subscribeToCoupleRoom(state.sync.pairCode, {
      onSecrets: (cloudSecrets) => {
        setSyncError('');
        const current = stateRef.current;
        const mySlot = current.sync.partnerSlot;
        const partnerName = current.partners[mySlot === 0 ? 1 : 0].name;

        if (seededRoomKeyRef.current === roomKey) {
          for (const s of cloudSecrets) {
            const prevStatus = seenSecretStatusRef.current.get(s.id);
            if (!prevStatus) {
              if (
                s.toPartnerIndex === mySlot &&
                s.status === 'pending' &&
                !localCreatedIdsRef.current.has(s.id)
              ) {
                notifyPartnerActivity({
                  key: `secret-new-${s.id}`,
                  title: `Noi Doi · Provocare secretă de la ${partnerName}`,
                  body: s.teaserMessage || 'Ai primit o surpriză secretă!',
                  tag: `secret-${s.id}`,
                  notifType: 'secretChallenges',
                  url: '/?tab=maimult&sub=secrete',
                });
              }
            } else if (
              prevStatus !== s.status &&
              s.fromPartnerIndex === mySlot &&
              (s.status === 'accepted' || s.status === 'later')
            ) {
              notifyPartnerActivity({
                key: `secret-resp-${s.id}-${s.status}`,
                title: `Noi Doi · ${partnerName}`,
                body:
                  s.status === 'accepted'
                    ? `A acceptat provocarea ta secretă: „${s.title}”!`
                    : `A salvat provocarea ta secretă pentru mai târziu.`,
                tag: `secret-resp-${s.id}`,
                notifType: 'secretChallenges',
                url: '/?tab=maimult&sub=secrete',
              });
            }
          }
        }

        cloudSecrets.forEach((s) => seenSecretStatusRef.current.set(s.id, s.status));

        setState((prev) => ({
          ...prev,
          secretChallenges: mergeById(prev.secretChallenges, cloudSecrets),
        }));
      },
      onCoupons: (cloudCoupons) => {
        setSyncError('');
        const current = stateRef.current;
        const mySlot = current.sync.partnerSlot;
        const partnerName = current.partners[mySlot === 0 ? 1 : 0].name;

        if (seededRoomKeyRef.current === roomKey) {
          for (const c of cloudCoupons) {
            const prevStatus = seenCouponStatusRef.current.get(c.id);
            if (!prevStatus) {
              if (
                c.toPartnerIndex === mySlot &&
                c.status === 'available' &&
                !localCreatedIdsRef.current.has(c.id)
              ) {
                notifyPartnerActivity({
                  key: `coupon-new-${c.id}`,
                  title: `Noi Doi · Cupon nou de la ${partnerName}`,
                  body: c.title,
                  tag: `coupon-${c.id}`,
                  notifType: 'coupons',
                  url: '/?tab=maimult&sub=cupoane',
                });
              }
            } else if (
              prevStatus === 'available' &&
              c.status === 'redeemed' &&
              c.fromPartnerIndex === mySlot &&
              !localRedeemedIdsRef.current.has(c.id)
            ) {
              notifyPartnerActivity({
                key: `coupon-redeem-${c.id}`,
                title: `Noi Doi · ${partnerName} a revendicat un cupon`,
                body: c.title,
                tag: `coupon-redeem-${c.id}`,
                notifType: 'coupons',
                url: '/?tab=maimult&sub=cupoane',
              });
            }
          }
        }

        cloudCoupons.forEach((c) => seenCouponStatusRef.current.set(c.id, c.status));

        setState((prev) => ({
          ...prev,
          coupons: mergeCoupons(prev.coupons, cloudCoupons),
        }));
      },
      onHistory: (cloudHistory) => {
        setSyncError('');
        const current = stateRef.current;
        const mySlot = current.sync.partnerSlot;
        const partnerName = current.partners[mySlot === 0 ? 1 : 0].name;

        if (seededRoomKeyRef.current === roomKey) {
          for (const entry of cloudHistory) {
            if (
              !seenHistoryIdsRef.current.has(entry.id) &&
              !localCreatedIdsRef.current.has(entry.id)
            ) {
              notifyPartnerActivity({
                key: `history-${entry.id}`,
                title: `Noi Doi · ${partnerName}`,
                body: `A marcat o activitate finalizată: ${entry.title}`,
                tag: 'noi-doi-history',
                throttleKey: 'history',
                throttleMs: 8000,
              });
            }
          }
        }

        cloudHistory.forEach((h) => seenHistoryIdsRef.current.add(h.id));

        setState((prev) => {
          const merged = mergeById(prev.history, cloudHistory).sort((a, b) =>
            b.completedAt.localeCompare(a.completedAt)
          );
          return {
            ...prev,
            history: merged,
          };
        });
      },
      onFantasyVotes: (partnerKey, votes) => {
        setSyncError('');
        const current = stateRef.current;
        const mySlot = current.sync.partnerSlot;
        const myPartnerKey: 'p1' | 'p2' = mySlot === 0 ? 'p1' : 'p2';
        const partnerName = current.partners[mySlot === 0 ? 1 : 0].name;

        if (partnerKey !== myPartnerKey) {
          if (seededRoomKeyRef.current === roomKey) {
            const changedIds = Object.keys(votes).filter(
              (fid) => seenPartnerFantasyVotesRef.current[fid] !== votes[fid]
            );
            if (changedIds.length > 0) {
              const myVotes = current.fantasyVotes[myPartnerKey] || {};
              const hasNewMatch = changedIds.some((fid) => {
                const pChoice = votes[fid];
                const mChoice = myVotes[fid];
                return (
                  (pChoice === 'da' || pChoice === 'poate') &&
                  (mChoice === 'da' || mChoice === 'poate')
                );
              });
              if (hasNewMatch) {
                notifyPartnerActivity({
                  key: `fantasy-match-${changedIds.join(',')}-${Date.now()}`,
                  title: `Noi Doi · Match nou la Fantezii!`,
                  body: `Tu și ${partnerName} v-ați potrivit la o fantezie comună.`,
                  tag: 'noi-doi-fantasy-match',
                  throttleKey: 'fantasy-match',
                  throttleMs: 12000,
                });
              } else {
                notifyPartnerActivity({
                  key: `fantasy-vote-${changedIds[0]}-${votes[changedIds[0]]}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A votat fantezii noi în secțiunea Fantezii.',
                  tag: 'noi-doi-fantasy-vote',
                  throttleKey: 'fantasy-vote',
                  throttleMs: 25000,
                });
              }
            }
          }
          seenPartnerFantasyVotesRef.current = {
            ...seenPartnerFantasyVotesRef.current,
            ...votes,
          };
        }

        setState((prev) => ({
          ...prev,
          fantasyVotes: {
            ...prev.fantasyVotes,
            [partnerKey]: {
              ...prev.fantasyVotes[partnerKey],
              ...votes,
            },
          },
        }));
      },
      onSharedSection: (sectionId, payload) => {
        setSyncError('');
        if (sectionId === 'profile' && payload && typeof payload === 'object') {
          const prof = payload as Partial<SharedProfilePayload>;
          primeRoomPushSubsCache(stateRef.current.sync.pairCode, prof.pushSubs);
          cloudProfileMetaRef.current = {
            loaded: true,
            p1Endpoint: prof.pushSubs?.p1?.endpoint,
            p2Endpoint: prof.pushSubs?.p2?.endpoint,
            p1Device: prof.slotDevices?.p1,
            p2Device: prof.slotDevices?.p2,
          };
        }
        const senderDevice =
          typeof payload === 'object' &&
          payload !== null &&
          'updatedByDevice' in payload
            ? String((payload as {updatedByDevice?: string}).updatedByDevice || '')
            : '';
        if (
          initialCloudReadyRef.current &&
          senderDevice &&
          senderDevice === getDeviceClientId()
        ) {
          return;
        }
        const currentBefore = stateRef.current;
        const mySlot = currentBefore.sync.partnerSlot;
        const partnerName = currentBefore.partners[mySlot === 0 ? 1 : 0].name;
        const partnerNeverSec = mySlot === 0 ? 'never_p2' : 'never_p1';
        const partnerBodySec = mySlot === 0 ? 'bodymap_p2' : 'bodymap_p1';
        const partnerQuizSec = mySlot === 0 ? 'quiz_p2' : 'quiz_p1';

        if (seededRoomKeyRef.current === roomKey) {
          switch (sectionId) {
            case 'board_game': {
              const p = payload as Partial<SharedBoardGamePayload>;
              const nextBg = p.boardGame;
              const prevBg = currentBefore.boardGame;
              if (nextBg && nextBg.updatedAtMs !== prevBg.updatedAtMs) {
                if (nextBg.phase === 'finished' && prevBg.phase !== 'finished') {
                  notifyPartnerActivity({
                    key: `bg-fin-${nextBg.updatedAtMs}`,
                    title: 'Traseul Pasiunii · Partidă încheiată!',
                    body: `${partnerName} a ajuns la finalul tablei de joc.`,
                    tag: 'noi-doi-board',
                    notifType: 'partnerActivity',
                    url: '/?tab=joaca&mode=tabla',
                  });
                } else if (nextBg.turnIndex === mySlot && nextBg.stage === 'idle') {
                  notifyPartnerActivity({
                    key: `bg-turn-${nextBg.updatedAtMs}`,
                    title: 'Traseul Pasiunii · Este rândul tău!',
                    body: `${partnerName} a terminat tura. Intră și aruncă zarul.`,
                    tag: 'noi-doi-board',
                    notifType: 'partnerActivity',
                    url: '/?tab=joaca&mode=tabla',
                  });
                } else if (
                  nextBg.phase === 'playing' &&
                  prevBg.phase !== 'playing'
                ) {
                  notifyPartnerActivity({
                    key: `bg-start-${nextBg.updatedAtMs}`,
                    title: 'Traseul Pasiunii · Partidă nouă!',
                    body: `${partnerName} a început o partidă pe tablă.`,
                    tag: 'noi-doi-board',
                    notifType: 'partnerActivity',
                    url: '/?tab=joaca&mode=tabla',
                  });
                } else if (nextBg.turnsPlayed > prevBg.turnsPlayed) {
                  notifyPartnerActivity({
                    key: `bg-roll-${nextBg.updatedAtMs}`,
                    title: `Traseul Pasiunii · ${partnerName}`,
                    body: nextBg.activeCard
                      ? `A căzut pe „${nextBg.activeCard.title}”.`
                      : 'A aruncat zarul pe tablă.',
                    tag: 'noi-doi-board',
                    notifType: 'partnerActivity',
                    url: '/?tab=joaca&mode=tabla',
                    throttleKey: 'board-roll',
                    throttleMs: 8000,
                  });
                }
              }
              break;
            }
            case 'never_p1':
            case 'never_p2': {
              if (sectionId === partnerNeverSec) {
                const p = payload as Partial<SharedNeverPartnerPayload>;
                const incomingAns = p.answers || {};
                const prevPartnerAns =
                  mySlot === 0
                    ? currentBefore.neverHaveIEver.p2Answers
                    : currentBefore.neverHaveIEver.p1Answers;
                const myAns =
                  mySlot === 0
                    ? currentBefore.neverHaveIEver.p1Answers
                    : currentBefore.neverHaveIEver.p2Answers;
                const changed = Object.keys(incomingAns).filter(
                  (id) => prevPartnerAns[id] !== incomingAns[id]
                );
                if (changed.length > 0) {
                  const mutualDesire = changed.some(
                    (id) => incomingAns[id] === 'vreau' && myAns[id] === 'vreau'
                  );
                  notifyPartnerActivity({
                    key: `never-${changed[0]}-${incomingAns[changed[0]]}`,
                    title: mutualDesire
                      ? 'Noi Doi · Dorință comună nouă!'
                      : `Noi Doi · ${partnerName}`,
                    body: mutualDesire
                      ? `Amândoi ați ales „Aș vrea să încerc” la „Nu am făcut niciodată”!`
                      : 'A răspuns la afirmații noi în „Nu am făcut niciodată”.',
                    tag: 'noi-doi-never',
                    notifType: 'partnerActivity',
                    url: '/?tab=joaca&mode=never',
                    throttleKey: mutualDesire ? 'never-match' : 'never-vote',
                    throttleMs: mutualDesire ? 10000 : 25000,
                  });
                }
              }
              break;
            }
            case 'never_custom': {
              const p = payload as Partial<SharedNeverCustomPayload>;
              if (
                Array.isArray(p.customStatements) &&
                p.customStatements.length >
                  currentBefore.neverHaveIEver.customStatements.length
              ) {
                notifyPartnerActivity({
                  key: `never-custom-${p.customStatements[0]?.id || p.customStatements.length}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A adăugat o afirmație nouă în „Nu am făcut niciodată”.',
                  tag: 'noi-doi-never-custom',
                  notifType: 'partnerActivity',
                  url: '/?tab=joaca&mode=never',
                });
              }
              break;
            }
            case 'bodymap_p1':
            case 'bodymap_p2': {
              if (sectionId === partnerBodySec) {
                const p = payload as Partial<SharedBodyMapPartnerPayload>;
                const prevMap =
                  mySlot === 0
                    ? currentBefore.bodyMap.p2
                    : currentBefore.bodyMap.p1;
                if (p.map && p.map.updatedAt && p.map.updatedAt !== prevMap.updatedAt) {
                  notifyPartnerActivity({
                    key: `bodymap-${p.map.updatedAt}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'Și-a actualizat Harta Corpului.',
                    tag: 'noi-doi-bodymap',
                    notifType: 'partnerActivity',
                    url: '/?tab=maimult&sub=bodymap',
                    throttleKey: 'bodymap',
                    throttleMs: 25000,
                  });
                }
              }
              break;
            }
            case 'quiz_p1':
            case 'quiz_p2': {
              if (sectionId === partnerQuizSec) {
                const p = payload as Partial<SharedQuizPartnerPayload>;
                const prevAns =
                  mySlot === 0
                    ? currentBefore.quiz.p2Answers
                    : currentBefore.quiz.p1Answers;
                const prevGuesses =
                  mySlot === 0
                    ? currentBefore.quiz.p2GuessesForP1
                    : currentBefore.quiz.p1GuessesForP2;
                const hasNew =
                  Object.keys(p.answers || {}).some(
                    (k) => p.answers?.[k] !== prevAns[k]
                  ) ||
                  Object.keys(p.guesses || {}).some(
                    (k) => p.guesses?.[k] !== prevGuesses[k]
                  );
                if (hasNew) {
                  notifyPartnerActivity({
                    key: `quiz-${Date.now()}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A completat răspunsuri în Chestionarul de cuplu.',
                    tag: 'noi-doi-quiz',
                    notifType: 'partnerActivity',
                    url: '/?tab=maimult&sub=chestionar',
                    throttleKey: 'quiz',
                    throttleMs: 25000,
                  });
                }
              }
              break;
            }
            case 'journal': {
              const p = payload as Partial<SharedJournalPayload>;
              if (Array.isArray(p.items)) {
                if (p.items.length > currentBefore.journal.length) {
                  notifyPartnerActivity({
                    key: `journal-${p.items[0]?.id || p.items.length}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A adăugat o notă nouă în Jurnal.',
                    tag: 'noi-doi-journal',
                    notifType: 'partnerActivity',
                    url: '/?tab=jurnal',
                  });
                } else if (
                  JSON.stringify(p.items) !== JSON.stringify(currentBefore.journal)
                ) {
                  notifyPartnerActivity({
                    key: `journal-upd-${p.updatedAtMs || Date.now()}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A actualizat Jurnalul vostru.',
                    tag: 'noi-doi-journal',
                    notifType: 'partnerActivity',
                    url: '/?tab=jurnal',
                  });
                }
              }
              break;
            }
            case 'stories': {
              const p = payload as Partial<SharedStoriesPayload>;
              if (Array.isArray(p.items)) {
                const prevCh = currentBefore.savedStories.reduce(
                  (acc, s) => acc + s.chapters.length,
                  0
                );
                const nextCh = p.items.reduce(
                  (acc, s) => acc + (Array.isArray(s.chapters) ? s.chapters.length : 0),
                  0
                );
                if (p.items.length > currentBefore.savedStories.length) {
                  notifyPartnerActivity({
                    key: `stories-${p.items[0]?.id || p.items.length}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A salvat o poveste nouă în Bibliotecă.',
                    tag: 'noi-doi-stories',
                    notifType: 'partnerActivity',
                    url: '/?tab=maimult&sub=povesti',
                  });
                } else if (nextCh > prevCh) {
                  notifyPartnerActivity({
                    key: `stories-ch-${nextCh}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A continuat o poveste cu un capitol nou!',
                    tag: 'noi-doi-stories',
                    notifType: 'partnerActivity',
                    url: '/?tab=maimult&sub=povesti',
                  });
                }
              }
              break;
            }
            case 'bucket': {
              const p = payload as Partial<SharedBucketPayload>;
              if (Array.isArray(p.items)) {
                const prevDone = currentBefore.bucketList.filter((b) => b.completed).length;
                const nextDone = p.items.filter((b) => b.completed).length;
                if (p.items.length > currentBefore.bucketList.length) {
                  notifyPartnerActivity({
                    key: `bucket-add-${p.items[0]?.id || p.items.length}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A adăugat o idee nouă în Bucket List.',
                    tag: 'noi-doi-bucket',
                    notifType: 'partnerActivity',
                    url: '/?tab=maimult&sub=bucket',
                  });
                } else if (nextDone > prevDone) {
                  notifyPartnerActivity({
                    key: `bucket-done-${nextDone}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A bifat o dorință îndeplinită în Bucket List!',
                    tag: 'noi-doi-bucket',
                    notifType: 'partnerActivity',
                    url: '/?tab=maimult&sub=bucket',
                  });
                }
              }
              break;
            }
            case 'wishlist': {
              const p = payload as Partial<SharedWishlistPayload>;
              if (Array.isArray(p.items)) {
                const prevTried = currentBefore.wishlist.filter(
                  (w) => w.status === 'incercat'
                ).length;
                const nextTried = p.items.filter(
                  (w) => w.status === 'incercat'
                ).length;
                if (p.items.length > currentBefore.wishlist.length) {
                  notifyPartnerActivity({
                    key: `wish-add-${p.items[0]?.id || p.items.length}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A adăugat un articol nou în Wishlist.',
                    tag: 'noi-doi-wishlist',
                    notifType: 'partnerActivity',
                    url: '/?tab=maimult&sub=wishlist',
                  });
                } else if (nextTried > prevTried) {
                  notifyPartnerActivity({
                    key: `wish-tried-${nextTried}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A marcat un articol din Wishlist ca încercat!',
                    tag: 'noi-doi-wishlist',
                    notifType: 'partnerActivity',
                    url: '/?tab=maimult&sub=wishlist',
                  });
                } else if (
                  JSON.stringify(p.items) !== JSON.stringify(currentBefore.wishlist)
                ) {
                  notifyPartnerActivity({
                    key: `wish-upd-${p.updatedAtMs || Date.now()}`,
                    title: `Noi Doi · ${partnerName}`,
                    body: 'A actualizat Wishlist-ul vostru.',
                    tag: 'noi-doi-wishlist',
                    notifType: 'partnerActivity',
                    url: '/?tab=maimult&sub=wishlist',
                    throttleKey: 'wishlist',
                    throttleMs: 12000,
                  });
                }
              }
              break;
            }
            case 'calendar': {
              const p = payload as Partial<SharedCalendarPayload>;
              if (
                Array.isArray(p.events) &&
                p.events.length > currentBefore.calendarEvents.length
              ) {
                notifyPartnerActivity({
                  key: `cal-${p.events[0]?.id || p.events.length}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A programat o seară specială în Calendar.',
                  tag: 'noi-doi-calendar',
                  notifType: 'calendar',
                  url: '/?tab=maimult&sub=calendar',
                });
              }
              break;
            }
            case 'extras': {
              const p = payload as Partial<SharedExtrasPayload>;
              if (
                Array.isArray(p.afterCheckIns) &&
                p.afterCheckIns.length > currentBefore.afterCheckIns.length
              ) {
                notifyPartnerActivity({
                  key: `checkin-${p.afterCheckIns[0]?.id || p.afterCheckIns.length}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A adăugat un check-in nou.',
                  tag: 'noi-doi-checkin',
                  notifType: 'afterCheckIn',
                  url: '/?tab=maimult&sub=checkin',
                });
              } else if (
                Array.isArray(p.customTracks) &&
                p.customTracks.length > currentBefore.customTracks.length
              ) {
                notifyPartnerActivity({
                  key: `track-${p.customTracks[0]?.id || p.customTracks.length}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A adăugat o melodie nouă în Playlist-ul de seară.',
                  tag: 'noi-doi-extras',
                  notifType: 'partnerActivity',
                  url: '/?tab=maimult&sub=playlist',
                });
              } else if (
                Array.isArray(p.smartRecommendations) &&
                JSON.stringify(p.smartRecommendations) !==
                  JSON.stringify(currentBefore.smartRecommendations)
              ) {
                notifyPartnerActivity({
                  key: `recs-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A generat recomandări noi pentru voi.',
                  tag: 'noi-doi-extras',
                  notifType: 'partnerActivity',
                  url: '/?tab=maimult&sub=pentruvoi',
                });
              } else if (
                p.genie &&
                JSON.stringify(p.genie.wishes) !==
                  JSON.stringify(currentBefore.genie.wishes)
              ) {
                notifyPartnerActivity({
                  key: `genie-${p.genie.wishes.length}-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · Geniul din sticlă`,
                  body: `${partnerName} a actualizat o dorință din lampă.`,
                  tag: 'noi-doi-genie',
                  notifType: 'partnerActivity',
                  url: '/?tab=maimult&sub=geniu',
                  throttleKey: 'genie',
                  throttleMs: 6000,
                });
              } else if (
                p.dailyRoulette &&
                (JSON.stringify(p.dailyRoulette.votes) !==
                  JSON.stringify(currentBefore.dailyRoulette.votes) ||
                  Boolean(p.dailyRoulette.resolution) !==
                    Boolean(currentBefore.dailyRoulette.resolution))
              ) {
                const hasResolution =
                  Boolean(p.dailyRoulette.resolution) &&
                  !currentBefore.dailyRoulette.resolution;
                notifyPartnerActivity({
                  key: `roulette-${p.dailyRoulette.todayDate}-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · Ruleta zilei`,
                  body: hasResolution
                    ? 'Rezultatul de astăzi pentru seară a fost dezvăluit!'
                    : `${partnerName} a votat discret pentru diseară.`,
                  tag: 'noi-doi-daily-roulette',
                  notifType: 'dailyRoulette',
                  url: '/?tab=maimult&sub=ruletazilei',
                  throttleKey: 'daily-roulette',
                  throttleMs: 6000,
                });
              } else if (
                p.vacationTeaser &&
                JSON.stringify(p.vacationTeaser.trips) !==
                  JSON.stringify(currentBefore.vacationTeaser.trips)
              ) {
                notifyPartnerActivity({
                  key: `vacation-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · Teaser de vacanță`,
                  body: `${partnerName} a actualizat călătoria sau a lăsat un teaser nou.`,
                  tag: 'noi-doi-vacation',
                  notifType: 'vacationTeaser',
                  url: '/?tab=maimult&sub=vacanta',
                  throttleKey: 'vacation-teaser',
                  throttleMs: 8000,
                });
              } else if (
                p.sensateFocus &&
                JSON.stringify(p.sensateFocus) !==
                  JSON.stringify(currentBefore.sensateFocus)
              ) {
                notifyPartnerActivity({
                  key: `sensate-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · Atingere conștientă`,
                  body: `${partnerName} a actualizat progresul programului Sensate Focus.`,
                  tag: 'noi-doi-sensate',
                  notifType: 'partnerActivity',
                  url: '/?tab=maimult&sub=sensate',
                  throttleKey: 'sensate-focus',
                  throttleMs: 10000,
                });
              }
              break;
            }
            case 'lists': {
              const p = payload as Partial<SharedListsPayload>;
              if (
                Array.isArray(p.customAIChallenges) &&
                p.customAIChallenges.length > currentBefore.customAIChallenges.length
              ) {
                notifyPartnerActivity({
                  key: `ai-ch-${p.customAIChallenges[0]?.id || p.customAIChallenges.length}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A creat o provocare nouă pentru voi!',
                  tag: 'noi-doi-lists',
                  notifType: 'partnerActivity',
                  url: '/?tab=joaca&mode=ai',
                });
              } else if (
                Array.isArray(p.savedCombos) &&
                p.savedCombos.length > currentBefore.savedCombos.length
              ) {
                notifyPartnerActivity({
                  key: `combo-${p.savedCombos.length}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A salvat un scenariu nou din Fantezii comune.',
                  tag: 'noi-doi-lists',
                  notifType: 'partnerActivity',
                  url: '/?tab=fantezii',
                });
              } else if (
                Array.isArray(p.favoriteIds) &&
                p.favoriteIds.length > currentBefore.favoriteIds.length
              ) {
                notifyPartnerActivity({
                  key: `fav-${p.favoriteIds.length}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A adăugat o provocare la Favorite.',
                  tag: 'noi-doi-lists',
                  notifType: 'partnerActivity',
                  url: '/?tab=jurnal',
                  throttleKey: 'lists',
                  throttleMs: 15000,
                });
              } else if (
                Array.isArray(p.laterIds) &&
                p.laterIds.length > currentBefore.laterIds.length
              ) {
                notifyPartnerActivity({
                  key: `later-${p.laterIds.length}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A păstrat o provocare pentru mai târziu.',
                  tag: 'noi-doi-lists',
                  notifType: 'partnerActivity',
                  url: '/?tab=acasa',
                  throttleKey: 'lists',
                  throttleMs: 15000,
                });
              }
              break;
            }
            case 'profile': {
              const p = payload as Partial<SharedProfilePayload>;
              if (
                typeof p.distanceMode === 'boolean' &&
                p.distanceMode !== currentBefore.distanceMode
              ) {
                notifyPartnerActivity({
                  key: `dist-mode-${p.distanceMode}-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: p.distanceMode
                    ? 'A activat Modul la distanță.'
                    : 'A dezactivat Modul la distanță.',
                  tag: 'noi-doi-distance',
                  notifType: 'partnerActivity',
                  url: '/?tab=maimult&sub=distanta',
                });
              } else if (
                p.eveningCountdown?.enabled &&
                (!currentBefore.eveningCountdown.enabled ||
                  p.eveningCountdown.targetTime !==
                    currentBefore.eveningCountdown.targetTime)
              ) {
                notifyPartnerActivity({
                  key: `countdown-${p.eveningCountdown.targetTime}-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · Countdown de seară`,
                  body: `${partnerName} a pornit numărătoarea spre ora ${p.eveningCountdown.targetTime}.`,
                  tag: 'noi-doi-countdown',
                  notifType: 'eveningCountdown',
                  url: '/?tab=maimult&sub=countdown',
                });
              } else if (
                p.dailyChallengeStatus === 'accepted' &&
                currentBefore.dailyChallengeStatus !== 'accepted'
              ) {
                notifyPartnerActivity({
                  key: `daily-acc-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A acceptat Provocarea zilei!',
                  tag: 'noi-doi-daily',
                  notifType: 'dailyChallenge',
                  url: '/?tab=acasa',
                });
              } else if (
                p.dailyChallengeId &&
                p.dailyChallengeId !== currentBefore.dailyChallengeId
              ) {
                notifyPartnerActivity({
                  key: `daily-chg-${p.dailyChallengeId}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A ales o nouă Provocare a zilei.',
                  tag: 'noi-doi-daily',
                  notifType: 'dailyChallenge',
                  url: '/?tab=acasa',
                  throttleKey: 'daily',
                  throttleMs: 12000,
                });
              } else if (
                typeof p.activePartnerIndex === 'number' &&
                p.activePartnerIndex !== currentBefore.activePartnerIndex
              ) {
                const nextActiveName =
                  (p.partners?.[p.activePartnerIndex] ||
                    currentBefore.partners[p.activePartnerIndex])?.name ||
                  'Partener';
                notifyPartnerActivity({
                  key: `turn-${p.activePartnerIndex}-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · Schimbare de rând`,
                  body: `Acum conduce ${nextActiveName}.`,
                  tag: 'noi-doi-turn',
                  notifType: 'partnerActivity',
                  url: '/?tab=acasa',
                  throttleKey: 'turn',
                  throttleMs: 10000,
                });
              } else if (
                Array.isArray(p.rewards?.claimedSurpriseIds) &&
                p.rewards.claimedSurpriseIds.length >
                  currentBefore.rewards.claimedSurpriseIds.length
              ) {
                notifyPartnerActivity({
                  key: `surprise-${p.rewards.claimedSurpriseIds.length}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A deblocat o surpriză nouă în Recompense!',
                  tag: 'noi-doi-rewards',
                  notifType: 'partnerActivity',
                  url: '/?tab=maimult&sub=recompense',
                });
              } else if (
                (p.partners &&
                  JSON.stringify(p.partners) !==
                    JSON.stringify(currentBefore.partners)) ||
                (p.specialDates &&
                  JSON.stringify(p.specialDates) !==
                    JSON.stringify(currentBefore.specialDates))
              ) {
                notifyPartnerActivity({
                  key: `prof-edit-${p.updatedAtMs || Date.now()}`,
                  title: `Noi Doi · ${partnerName}`,
                  body: 'A actualizat profilul sau datele speciale.',
                  tag: 'noi-doi-profile',
                  notifType: 'specialDates',
                  url: '/?tab=maimult&sub=speciale',
                  throttleKey: 'profile-edit',
                  throttleMs: 15000,
                });
              }
              break;
            }
          }
        }

        setState((prev) => {
          let next: AppState = prev;
          let cloudBaselineProfileJson: string | null = null;
          switch (sectionId) {
            case 'profile': {
              const p = payload as Partial<SharedProfilePayload>;
              const myDeviceId = getDeviceClientId();
              let effectiveSlot: 0 | 1 = prev.sync.partnerSlot;
              // Auto-heal slot collision when both phones signed into the same Google account
              if (
                prev.sync.enabled &&
                prev.sync.pairCode &&
                prev.sync.partnerSlot === 0 &&
                p.slotDevices?.p1 &&
                p.slotDevices.p1 !== myDeviceId &&
                (!p.slotDevices.p2 || p.slotDevices.p2 === myDeviceId)
              ) {
                effectiveSlot = 1;
              } else if (
                prev.sync.enabled &&
                prev.sync.pairCode &&
                prev.sync.partnerSlot === 1 &&
                p.slotDevices?.p2 &&
                p.slotDevices.p2 !== myDeviceId &&
                (!p.slotDevices.p1 || p.slotDevices.p1 === myDeviceId)
              ) {
                effectiveSlot = 0;
              }
              const myKey: 'p1' | 'p2' = effectiveSlot === 0 ? 'p1' : 'p2';
              const otherKey: 'p1' | 'p2' = myKey === 'p1' ? 'p2' : 'p1';
              const otherExtraKey: 'p1Extra' | 'p2Extra' =
                otherKey === 'p1' ? 'p1Extra' : 'p2Extra';
              const mergedSubsObj = {...(mergePushSubsMaps(p.pushSubs, prev.pushSubs) || {})};
              if (p.pushSubs?.[otherKey]?.endpoint) {
                const prevOther = prev.pushSubs?.[otherKey];
                mergedSubsObj[otherKey] = p.pushSubs[otherKey];
                if (
                  prevOther?.endpoint &&
                  prevOther.endpoint !== p.pushSubs[otherKey]!.endpoint &&
                  !p.pushSubs?.[otherExtraKey]?.endpoint &&
                  !mergedSubsObj[otherExtraKey]?.endpoint
                ) {
                  mergedSubsObj[otherExtraKey] = prevOther;
                }
              }
              if (p.pushSubs?.[otherExtraKey]?.endpoint) {
                mergedSubsObj[otherExtraKey] = p.pushSubs[otherExtraKey];
              }
              const mergedPushSubs =
                Object.keys(mergedSubsObj).length > 0 ? mergedSubsObj : undefined;
              const mergedSlotDevices = {
                ...(prev.slotDevices || {}),
                ...(p.slotDevices || {}),
                ...(!p.slotDevices?.[myKey] ? {[myKey]: myDeviceId} : {}),
              };
              next = {
                ...prev,
                sync:
                  effectiveSlot !== prev.sync.partnerSlot
                    ? {...prev.sync, partnerSlot: effectiveSlot}
                    : prev.sync,
                partners:
                  Array.isArray(p.partners) && p.partners.length === 2
                    ? [
                        {...prev.partners[0], ...p.partners[0]},
                        {...prev.partners[1], ...p.partners[1]},
                      ]
                    : prev.partners,
                activePartnerIndex:
                  p.activePartnerIndex === 1
                    ? 1
                    : p.activePartnerIndex === 0
                      ? 0
                      : prev.activePartnerIndex,
                currentTurnCount:
                  typeof p.currentTurnCount === 'number'
                    ? p.currentTurnCount
                    : prev.currentTurnCount,
                sessionsCount:
                  typeof p.sessionsCount === 'number'
                    ? p.sessionsCount
                    : prev.sessionsCount,
                lastSessionDate:
                  typeof p.lastSessionDate === 'string'
                    ? p.lastSessionDate
                    : prev.lastSessionDate,
                dailyChallengeId:
                  typeof p.dailyChallengeId === 'string' && p.dailyChallengeId
                    ? p.dailyChallengeId
                    : prev.dailyChallengeId,
                dailyChallengeDate:
                  typeof p.dailyChallengeDate === 'string' && p.dailyChallengeDate
                    ? p.dailyChallengeDate
                    : prev.dailyChallengeDate,
                dailyChallengeStatus:
                  p.dailyChallengeStatus === 'accepted' ||
                  p.dailyChallengeStatus === 'later' ||
                  p.dailyChallengeStatus === 'pending'
                    ? p.dailyChallengeStatus
                    : prev.dailyChallengeStatus,
                distanceMode:
                  typeof p.distanceMode === 'boolean'
                    ? p.distanceMode
                    : prev.distanceMode,
                eveningCountdown: p.eveningCountdown
                  ? {...prev.eveningCountdown, ...p.eveningCountdown}
                  : prev.eveningCountdown,
                rewards: p.rewards
                  ? {
                      ...prev.rewards,
                      ...p.rewards,
                      claimedSurpriseIds: Array.isArray(
                        p.rewards.claimedSurpriseIds
                      )
                        ? p.rewards.claimedSurpriseIds
                        : prev.rewards.claimedSurpriseIds,
                    }
                  : prev.rewards,
                specialDates: p.specialDates
                  ? {...prev.specialDates, ...p.specialDates}
                  : prev.specialDates,
                pushSubs: mergedPushSubs,
                slotDevices: mergedSlotDevices,
              };
              if (mergedPushSubs) {
                primeRoomPushSubsCache(prev.sync.pairCode, mergedPushSubs);
              }
              cloudBaselineProfileJson = JSON.stringify(
                extractSharedSection(next, 'profile', 0)
              );
              break;
            }
            case 'lists': {
              const p = payload as Partial<SharedListsPayload>;
              next = {
                ...prev,
                dismissedIds: Array.isArray(p.dismissedIds)
                  ? p.dismissedIds
                  : prev.dismissedIds,
                laterIds: Array.isArray(p.laterIds) ? p.laterIds : prev.laterIds,
                favoriteIds: Array.isArray(p.favoriteIds)
                  ? p.favoriteIds
                  : prev.favoriteIds,
                customAIChallenges: Array.isArray(p.customAIChallenges)
                  ? p.customAIChallenges
                  : prev.customAIChallenges,
                savedCombos: Array.isArray(p.savedCombos)
                  ? p.savedCombos
                  : prev.savedCombos,
              };
              break;
            }
            case 'journal': {
              const p = payload as Partial<SharedJournalPayload>;
              if (Array.isArray(p.items)) {
                next = {...prev, journal: p.items};
              }
              break;
            }
            case 'stories': {
              const p = payload as Partial<SharedStoriesPayload>;
              if (Array.isArray(p.items)) {
                next = {...prev, savedStories: p.items};
              }
              break;
            }
            case 'bucket': {
              const p = payload as Partial<SharedBucketPayload>;
              if (Array.isArray(p.items)) {
                next = {...prev, bucketList: p.items};
              }
              break;
            }
            case 'wishlist': {
              const p = payload as Partial<SharedWishlistPayload>;
              if (Array.isArray(p.items)) {
                next = {...prev, wishlist: p.items};
              }
              break;
            }
            case 'calendar': {
              const p = payload as Partial<SharedCalendarPayload>;
              if (Array.isArray(p.events)) {
                next = {...prev, calendarEvents: p.events};
              }
              break;
            }
            case 'extras': {
              const p = payload as Partial<SharedExtrasPayload>;
              next = {
                ...prev,
                customTracks: Array.isArray(p.customTracks)
                  ? p.customTracks
                  : prev.customTracks,
                afterCheckIns: Array.isArray(p.afterCheckIns)
                  ? p.afterCheckIns
                  : prev.afterCheckIns,
                smartRecommendations: Array.isArray(p.smartRecommendations)
                  ? p.smartRecommendations
                  : prev.smartRecommendations,
                genie: p.genie ? {...prev.genie, ...p.genie} : prev.genie,
                dailyRoulette: p.dailyRoulette
                  ? {...prev.dailyRoulette, ...p.dailyRoulette}
                  : prev.dailyRoulette,
                vacationTeaser: p.vacationTeaser
                  ? {
                      ...prev.vacationTeaser,
                      trips: Array.isArray(p.vacationTeaser.trips)
                        ? p.vacationTeaser.trips
                        : prev.vacationTeaser.trips,
                    }
                  : prev.vacationTeaser,
                sensateFocus: p.sensateFocus
                  ? {...prev.sensateFocus, ...p.sensateFocus}
                  : prev.sensateFocus,
              };
              break;
            }
            case 'quiz_p1': {
              const p = payload as Partial<SharedQuizPartnerPayload>;
              next = {
                ...prev,
                quiz: {
                  ...prev.quiz,
                  p1Answers: p.answers
                    ? {...prev.quiz.p1Answers, ...p.answers}
                    : prev.quiz.p1Answers,
                  p1GuessesForP2: p.guesses
                    ? {...prev.quiz.p1GuessesForP2, ...p.guesses}
                    : prev.quiz.p1GuessesForP2,
                },
              };
              break;
            }
            case 'quiz_p2': {
              const p = payload as Partial<SharedQuizPartnerPayload>;
              next = {
                ...prev,
                quiz: {
                  ...prev.quiz,
                  p2Answers: p.answers
                    ? {...prev.quiz.p2Answers, ...p.answers}
                    : prev.quiz.p2Answers,
                  p2GuessesForP1: p.guesses
                    ? {...prev.quiz.p2GuessesForP1, ...p.guesses}
                    : prev.quiz.p2GuessesForP1,
                },
              };
              break;
            }
            case 'never_p1': {
              const p = payload as Partial<SharedNeverPartnerPayload>;
              next = {
                ...prev,
                neverHaveIEver: {
                  ...prev.neverHaveIEver,
                  p1Answers: p.answers
                    ? {...prev.neverHaveIEver.p1Answers, ...p.answers}
                    : prev.neverHaveIEver.p1Answers,
                },
              };
              break;
            }
            case 'never_p2': {
              const p = payload as Partial<SharedNeverPartnerPayload>;
              next = {
                ...prev,
                neverHaveIEver: {
                  ...prev.neverHaveIEver,
                  p2Answers: p.answers
                    ? {...prev.neverHaveIEver.p2Answers, ...p.answers}
                    : prev.neverHaveIEver.p2Answers,
                },
              };
              break;
            }
            case 'never_custom': {
              const p = payload as Partial<SharedNeverCustomPayload>;
              next = {
                ...prev,
                neverHaveIEver: {
                  ...prev.neverHaveIEver,
                  customStatements: Array.isArray(p.customStatements)
                    ? mergeById(prev.neverHaveIEver.customStatements, p.customStatements)
                    : prev.neverHaveIEver.customStatements,
                  dismissedIds: Array.isArray(p.dismissedIds)
                    ? Array.from(
                        new Set([
                          ...prev.neverHaveIEver.dismissedIds,
                          ...p.dismissedIds,
                        ])
                      )
                    : prev.neverHaveIEver.dismissedIds,
                },
              };
              break;
            }
            case 'bodymap_p1': {
              const p = payload as Partial<SharedBodyMapPartnerPayload>;
              if (p.map) {
                next = {
                  ...prev,
                  bodyMap: {
                    ...prev.bodyMap,
                    p1: {
                      ...prev.bodyMap.p1,
                      ...p.map,
                      zones: p.map.zones ?? prev.bodyMap.p1.zones,
                      history: Array.isArray(p.map.history)
                        ? p.map.history
                        : prev.bodyMap.p1.history,
                    },
                  },
                };
              }
              break;
            }
            case 'bodymap_p2': {
              const p = payload as Partial<SharedBodyMapPartnerPayload>;
              if (p.map) {
                next = {
                  ...prev,
                  bodyMap: {
                    ...prev.bodyMap,
                    p2: {
                      ...prev.bodyMap.p2,
                      ...p.map,
                      zones: p.map.zones ?? prev.bodyMap.p2.zones,
                      history: Array.isArray(p.map.history)
                        ? p.map.history
                        : prev.bodyMap.p2.history,
                    },
                  },
                };
              }
              break;
            }
            case 'board_game': {
              const p = payload as Partial<SharedBoardGamePayload>;
              if (p.boardGame) {
                next = {
                  ...prev,
                  boardGame: {
                    ...prev.boardGame,
                    ...p.boardGame,
                  },
                };
              }
              break;
            }
          }
          lastSectionJsonRef.current[sectionId] =
            cloudBaselineProfileJson ??
            JSON.stringify(extractSharedSection(next, sectionId, 0));
          return next;
        });
      },
      onInitialSynced: () => {
        window.setTimeout(() => {
          const snapshotState = stateRef.current;
          for (const sectionId of SHARED_SECTION_IDS) {
            if (lastSectionJsonRef.current[sectionId] === undefined) {
              lastSectionJsonRef.current[sectionId] = JSON.stringify(
                extractSharedSection(snapshotState, sectionId, 0)
              );
            }
          }
          if (seededRoomKeyRef.current !== roomKey) {
            snapshotState.secretChallenges.forEach((s) =>
              seenSecretStatusRef.current.set(s.id, s.status)
            );
            snapshotState.coupons.forEach((c) =>
              seenCouponStatusRef.current.set(c.id, c.status)
            );
            snapshotState.history.forEach((h) =>
              seenHistoryIdsRef.current.add(h.id)
            );
            const partnerKey: 'p1' | 'p2' =
              snapshotState.sync.partnerSlot === 0 ? 'p2' : 'p1';
            seenPartnerFantasyVotesRef.current = {
              ...(snapshotState.fantasyVotes[partnerKey] || {}),
            };
            seededRoomKeyRef.current = roomKey;
          }
          initialCloudReadyRef.current = true;
          setCloudSyncReadyTick((t) => t + 1);
        }, 50);
      },
      onError: (err) => {
        setSyncError(formatSyncError(err));
      },
    });
    return unsubscribe;
  }, [
    authReady,
    firebaseUser,
    state.sync.enabled,
    state.sync.pairCode,
    syncReconnectTick,
    notifyPartnerActivity,
  ]);

  // Global partner alerts for encrypted Distance Chat & synced Vault items
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !state.sync.enabled ||
      !state.sync.pairCode
    ) {
      return;
    }

    const pairCode = state.sync.pairCode;
    const mySlot = state.sync.partnerSlot;

    const unsubChatAlerts = subscribePartnerChatAlerts(
      pairCode,
      mySlot,
      (alert) => {
        const current = stateRef.current;
        const senderName = current.partners[alert.senderSlot].name;
        const bodyByKind: Record<string, string> = {
          text: 'Ți-a trimis un mesaj nou în chatul criptat.',
          image: 'Ți-a trimis o fotografie privată în chat.',
          video: 'Ți-a trimis un videoclip privat în chat.',
          audio: 'Ți-a trimis un mesaj vocal.',
          mission: 'Ți-a trimis o misiune nouă la distanță!',
        };
        notifyPartnerActivity({
          key: `chat-${alert.id}`,
          title: `Noi Doi · Mesaj de la ${senderName}`,
          body: bodyByKind[alert.kind] || bodyByKind.text,
          tag: `chat-${alert.id}`,
          notifType: 'partnerActivity',
          url: '/?tab=maimult&sub=distanta',
          skipIfViewingChat: true,
        });
      }
    );

    const unsubVaultAlerts = subscribePartnerVaultAlerts(
      pairCode,
      mySlot,
      (item) => {
        const current = stateRef.current;
        const partnerName = current.partners[mySlot === 0 ? 1 : 0].name;
        notifyPartnerActivity({
          key: `vault-${item.id}`,
          title: `Noi Doi · Seif privat`,
          body: `${partnerName} a adăugat ${item.kind === 'video' ? 'un video nou' : 'o poză nouă'} pentru amândoi.`,
          tag: `vault-${item.id}`,
          notifType: 'partnerActivity',
          url: '/?tab=maimult&sub=vault',
        });
      }
    );

    return () => {
      unsubChatAlerts();
      unsubVaultAlerts();
    };
  }, [
    authReady,
    firebaseUser,
    state.sync.enabled,
    state.sync.pairCode,
    state.sync.partnerSlot,
    notifyPartnerActivity,
  ]);

  const flushPendingSyncRef = useRef<(immediatePush?: boolean) => void>(
    () => {}
  );

  flushPendingSyncRef.current = (immediatePush = false) => {
    if (
      !authReady ||
      !firebaseUser ||
      !initialCloudReadyRef.current
    ) {
      return;
    }
    const latestState = stateRef.current;
    if (!latestState.sync.enabled || !latestState.sync.pairCode) return;

    const pairCode = latestState.sync.pairCode;
    const mySlot = latestState.sync.partnerSlot;
    const myName = latestState.partners[mySlot].name;

    const changedSections: SharedSectionId[] = [];
    for (const sectionId of SHARED_SECTION_IDS) {
      const json = JSON.stringify(extractSharedSection(latestState, sectionId, 0));
      if (
        lastSectionJsonRef.current[sectionId] !== undefined &&
        lastSectionJsonRef.current[sectionId] !== json
      ) {
        changedSections.push(sectionId);
      }
    }
    if (changedSections.length === 0) return;

    const emitPushForSection = (
      sectionId: SharedSectionId,
      prevJson: string | undefined
    ) => {
      if (!prevJson) return;
      try {
        const prevObj = JSON.parse(prevJson) as Record<string, unknown>;
        switch (sectionId) {
          case 'board_game': {
            const prevBg = prevObj.boardGame as Partial<typeof latestState.boardGame> | undefined;
            const nextBg = latestState.boardGame;
            if (nextBg.phase === 'finished' && prevBg?.phase !== 'finished') {
              pushNotifyPartner({
                title: 'Traseul Pasiunii · Partidă încheiată!',
                body: `${myName} a ajuns la finalul tablei de joc.`,
                tag: `bg-fin-${nextBg.updatedAtMs}`,
                notifType: 'partnerActivity',
                url: '/?tab=joaca&mode=tabla',
              });
            } else if (nextBg.turnIndex !== mySlot && nextBg.stage === 'idle') {
              pushNotifyPartner({
                title: 'Traseul Pasiunii · Este rândul tău!',
                body: `${myName} a terminat tura. Intră și aruncă zarul.`,
                tag: `bg-turn-${nextBg.updatedAtMs}`,
                notifType: 'partnerActivity',
                url: '/?tab=joaca&mode=tabla',
              });
            } else if (nextBg.phase === 'playing' && prevBg?.phase !== 'playing') {
              pushNotifyPartner({
                title: 'Traseul Pasiunii · Partidă nouă!',
                body: `${myName} a început o partidă pe tablă.`,
                tag: `bg-start-${nextBg.updatedAtMs}`,
                notifType: 'partnerActivity',
                url: '/?tab=joaca&mode=tabla',
              });
            } else if (
              nextBg.turnsPlayed > (prevBg?.turnsPlayed ?? 0) ||
              (nextBg.stage !== prevBg?.stage && nextBg.stage !== 'idle')
            ) {
              pushNotifyPartner({
                title: `Traseul Pasiunii · ${myName}`,
                body: 'A făcut o mutare pe tabla de joc.',
                tag: `bg-roll-${nextBg.updatedAtMs}`,
                notifType: 'partnerActivity',
                url: '/?tab=joaca&mode=tabla',
                throttleKey: 'push-board-roll',
                throttleMs: 10000,
              });
            }
            break;
          }
          case 'never_p1':
          case 'never_p2': {
            const myNeverSec = mySlot === 0 ? 'never_p1' : 'never_p2';
            if (sectionId === myNeverSec) {
              const prevAns = (prevObj.answers || {}) as Record<string, string>;
              const myAns =
                mySlot === 0
                  ? latestState.neverHaveIEver.p1Answers
                  : latestState.neverHaveIEver.p2Answers;
              const partnerAns =
                mySlot === 0
                  ? latestState.neverHaveIEver.p2Answers
                  : latestState.neverHaveIEver.p1Answers;
              const changedIds = Object.keys(myAns).filter(
                (id) => prevAns[id] !== myAns[id]
              );
              if (changedIds.length > 0) {
                const mutualDesire = changedIds.some(
                  (id) => myAns[id] === 'vreau' && partnerAns[id] === 'vreau'
                );
                pushNotifyPartner({
                  title: mutualDesire
                    ? 'Noi Doi · Dorință comună nouă!'
                    : `Noi Doi · ${myName}`,
                  body: mutualDesire
                    ? 'Aveți o potrivire nouă în aplicație.'
                    : 'A adăugat răspunsuri noi în aplicație.',
                  tag: `never-${changedIds[0]}`,
                  notifType: 'partnerActivity',
                  url: '/?tab=joaca&mode=never',
                  throttleKey: mutualDesire ? 'push-never-match' : 'push-never-vote',
                  throttleMs: mutualDesire ? 8000 : 25000,
                });
              }
            }
            break;
          }
          case 'never_custom': {
            const prevStatements = Array.isArray(prevObj.customStatements)
              ? prevObj.customStatements
              : [];
            if (
              latestState.neverHaveIEver.customStatements.length >
              prevStatements.length
            ) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A adăugat o idee nouă în aplicație.',
                tag: `never-custom-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=joaca&mode=never',
              });
            }
            break;
          }
          case 'bodymap_p1':
          case 'bodymap_p2': {
            const myBodySec = mySlot === 0 ? 'bodymap_p1' : 'bodymap_p2';
            if (sectionId === myBodySec) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A actualizat Harta Corpului.',
                tag: 'noi-doi-bodymap',
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=bodymap',
                throttleKey: 'push-bodymap',
                throttleMs: 25000,
              });
            }
            break;
          }
          case 'quiz_p1':
          case 'quiz_p2': {
            const myQuizSec = mySlot === 0 ? 'quiz_p1' : 'quiz_p2';
            if (sectionId === myQuizSec) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A completat răspunsuri în Chestionar.',
                tag: 'noi-doi-quiz',
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=chestionar',
                throttleKey: 'push-quiz',
                throttleMs: 25000,
              });
            }
            break;
          }
          case 'journal': {
            const prevItems = Array.isArray(prevObj.items) ? prevObj.items : [];
            if (latestState.journal.length > prevItems.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A adăugat o notă nouă în Jurnal.',
                tag: `journal-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=jurnal',
              });
            } else {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A actualizat Jurnalul vostru.',
                tag: `journal-upd-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=jurnal',
                throttleKey: 'push-journal-upd',
                throttleMs: 12000,
              });
            }
            break;
          }
          case 'stories': {
            const prevItems = Array.isArray(prevObj.items)
              ? (prevObj.items as Array<{chapters?: unknown[]}>)
              : [];
            const prevCh = prevItems.reduce(
              (acc, s) => acc + (Array.isArray(s.chapters) ? s.chapters.length : 0),
              0
            );
            const nextCh = latestState.savedStories.reduce(
              (acc, s) => acc + s.chapters.length,
              0
            );
            if (latestState.savedStories.length > prevItems.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A salvat o poveste nouă în Bibliotecă.',
                tag: `stories-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=povesti',
              });
            } else if (nextCh > prevCh) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A continuat o poveste cu un capitol nou!',
                tag: `stories-ch-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=povesti',
              });
            }
            break;
          }
          case 'bucket': {
            const prevItems = Array.isArray(prevObj.items)
              ? (prevObj.items as Array<{completed?: boolean}>)
              : [];
            const prevDone = prevItems.filter((b) => b.completed).length;
            const nextDone = latestState.bucketList.filter((b) => b.completed).length;
            if (latestState.bucketList.length > prevItems.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A adăugat o idee nouă în Bucket List.',
                tag: `bucket-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=bucket',
              });
            } else if (nextDone > prevDone) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A bifat o dorință îndeplinită în Bucket List!',
                tag: `bucket-done-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=bucket',
              });
            } else {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A actualizat Bucket List-ul vostru.',
                tag: `bucket-upd-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=bucket',
                throttleKey: 'push-bucket-upd',
                throttleMs: 12000,
              });
            }
            break;
          }
          case 'wishlist': {
            const prevItems = Array.isArray(prevObj.items)
              ? (prevObj.items as Array<{status?: string}>)
              : [];
            const prevTried = prevItems.filter((w) => w.status === 'incercat').length;
            const nextTried = latestState.wishlist.filter(
              (w) => w.status === 'incercat'
            ).length;
            if (latestState.wishlist.length > prevItems.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A adăugat un articol nou în Wishlist.',
                tag: `wish-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=wishlist',
              });
            } else if (nextTried > prevTried) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A actualizat starea unui articol din Wishlist.',
                tag: `wish-tried-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=wishlist',
              });
            } else {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A actualizat Wishlist-ul vostru.',
                tag: `wish-upd-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=wishlist',
                throttleKey: 'push-wish-upd',
                throttleMs: 12000,
              });
            }
            break;
          }
          case 'calendar': {
            const prevEvents = Array.isArray(prevObj.events) ? prevObj.events : [];
            if (latestState.calendarEvents.length > prevEvents.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A programat un eveniment nou în Calendar.',
                tag: `cal-${Date.now()}`,
                notifType: 'calendar',
                url: '/?tab=maimult&sub=calendar',
              });
            } else {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A actualizat Calendarul vostru.',
                tag: `cal-upd-${Date.now()}`,
                notifType: 'calendar',
                url: '/?tab=maimult&sub=calendar',
                throttleKey: 'push-cal-upd',
                throttleMs: 12000,
              });
            }
            break;
          }
          case 'extras': {
            const prevCheckIns = Array.isArray(prevObj.afterCheckIns)
              ? prevObj.afterCheckIns
              : [];
            const prevTracks = Array.isArray(prevObj.customTracks)
              ? prevObj.customTracks
              : [];
            if (latestState.afterCheckIns.length > prevCheckIns.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A adăugat un check-in nou.',
                tag: `checkin-${Date.now()}`,
                notifType: 'afterCheckIn',
                url: '/?tab=maimult&sub=checkin',
              });
            } else if (latestState.customTracks.length > prevTracks.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A adăugat o melodie nouă în Playlist.',
                tag: `track-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=playlist',
              });
            } else if (
              JSON.stringify(prevObj.smartRecommendations || []) !==
              JSON.stringify(latestState.smartRecommendations)
            ) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A generat recomandări noi pentru voi.',
                tag: `recs-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=pentruvoi',
                throttleKey: 'push-recs',
                throttleMs: 12000,
              });
            } else if (
              JSON.stringify(prevObj.genie || {}) !==
              JSON.stringify(latestState.genie)
            ) {
              pushNotifyPartner({
                title: `Noi Doi · Geniul din sticlă`,
                body: `${myName} a actualizat o dorință sau limitele din lampă.`,
                tag: `genie-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=geniu',
                throttleKey: 'push-genie',
                throttleMs: 6000,
              });
            } else if (
              JSON.stringify(prevObj.dailyRoulette || {}) !==
              JSON.stringify(latestState.dailyRoulette)
            ) {
              pushNotifyPartner({
                title: `Noi Doi · Ruleta zilei`,
                body: latestState.dailyRoulette.resolution
                  ? 'Rezultatul pentru seara aceasta este gata!'
                  : `${myName} a votat discret pentru diseară.`,
                tag: `roulette-${Date.now()}`,
                notifType: 'dailyRoulette',
                url: '/?tab=maimult&sub=ruletazilei',
                throttleKey: 'push-roulette',
                throttleMs: 6000,
              });
            } else if (
              JSON.stringify(prevObj.vacationTeaser || {}) !==
              JSON.stringify(latestState.vacationTeaser)
            ) {
              pushNotifyPartner({
                title: `Noi Doi · Teaser de vacanță`,
                body: `${myName} a actualizat pregătirile de vacanță.`,
                tag: `vacation-${Date.now()}`,
                notifType: 'vacationTeaser',
                url: '/?tab=maimult&sub=vacanta',
                throttleKey: 'push-vacation',
                throttleMs: 8000,
              });
            } else if (
              JSON.stringify(prevObj.sensateFocus || {}) !==
              JSON.stringify(latestState.sensateFocus)
            ) {
              pushNotifyPartner({
                title: `Noi Doi · Atingere conștientă`,
                body: `${myName} a actualizat etapa Sensate Focus.`,
                tag: `sensate-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=sensate',
                throttleKey: 'push-sensate',
                throttleMs: 10000,
              });
            }
            break;
          }
          case 'lists': {
            const prevAI = Array.isArray(prevObj.customAIChallenges)
              ? prevObj.customAIChallenges
              : [];
            const prevCombos = Array.isArray(prevObj.savedCombos)
              ? prevObj.savedCombos
              : [];
            const prevFavs = Array.isArray(prevObj.favoriteIds)
              ? prevObj.favoriteIds
              : [];
            const prevLater = Array.isArray(prevObj.laterIds)
              ? prevObj.laterIds
              : [];
            if (latestState.customAIChallenges.length > prevAI.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A creat o propunere nouă pentru voi!',
                tag: `ai-ch-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=joaca&mode=ai',
              });
            } else if (latestState.savedCombos.length > prevCombos.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A salvat un scenariu nou.',
                tag: `combo-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=fantezii',
              });
            } else if (latestState.favoriteIds.length > prevFavs.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A adăugat o notă la Favorite.',
                tag: `fav-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=jurnal',
                throttleKey: 'push-fav',
                throttleMs: 15000,
              });
            } else if (latestState.laterIds.length > prevLater.length) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A păstrat ceva pentru mai târziu.',
                tag: `later-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=acasa',
                throttleKey: 'push-later',
                throttleMs: 15000,
              });
            }
            break;
          }
          case 'profile': {
            const prevCountdown = prevObj.eveningCountdown as
              | {enabled?: boolean; targetTime?: string}
              | undefined;
            const prevRewards = prevObj.rewards as
              | {claimedSurpriseIds?: string[]}
              | undefined;
            if (
              typeof prevObj.distanceMode === 'boolean' &&
              prevObj.distanceMode !== latestState.distanceMode
            ) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: latestState.distanceMode
                  ? 'A activat Modul la distanță.'
                  : 'A dezactivat Modul la distanță.',
                tag: `dist-mode-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=distanta',
              });
            } else if (
              latestState.eveningCountdown.enabled &&
              (!prevCountdown?.enabled ||
                latestState.eveningCountdown.targetTime !==
                  prevCountdown?.targetTime)
            ) {
              pushNotifyPartner({
                title: 'Noi Doi · Countdown de seară',
                body: `${myName} a setat numărătoarea spre ora ${latestState.eveningCountdown.targetTime}.`,
                tag: `countdown-${Date.now()}`,
                notifType: 'eveningCountdown',
                url: '/?tab=maimult&sub=countdown',
              });
            } else if (
              latestState.dailyChallengeStatus === 'accepted' &&
              prevObj.dailyChallengeStatus !== 'accepted'
            ) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A acceptat Provocarea zilei!',
                tag: `daily-acc-${Date.now()}`,
                notifType: 'dailyChallenge',
                url: '/?tab=acasa',
              });
            } else if (
              prevObj.dailyChallengeId &&
              prevObj.dailyChallengeId !== latestState.dailyChallengeId
            ) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A ales o nouă Provocare a zilei.',
                tag: `daily-chg-${Date.now()}`,
                notifType: 'dailyChallenge',
                url: '/?tab=acasa',
                throttleKey: 'push-daily-chg',
                throttleMs: 12000,
              });
            } else if (
              typeof prevObj.activePartnerIndex === 'number' &&
              prevObj.activePartnerIndex !== latestState.activePartnerIndex
            ) {
              const nextActiveName =
                latestState.partners[latestState.activePartnerIndex]?.name ||
                'Partener';
              pushNotifyPartner({
                title: 'Noi Doi · Schimbare de rând',
                body: `Acum conduce ${nextActiveName}.`,
                tag: `turn-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=acasa',
                throttleKey: 'push-turn',
                throttleMs: 10000,
              });
            } else if (
              latestState.rewards.claimedSurpriseIds.length >
              (prevRewards?.claimedSurpriseIds?.length ?? 0)
            ) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A deblocat o surpriză nouă în Recompense!',
                tag: `surprise-${Date.now()}`,
                notifType: 'partnerActivity',
                url: '/?tab=maimult&sub=recompense',
              });
            } else if (
              JSON.stringify(prevObj.partners || []) !==
                JSON.stringify(latestState.partners) ||
              JSON.stringify(prevObj.specialDates || {}) !==
                JSON.stringify(latestState.specialDates)
            ) {
              pushNotifyPartner({
                title: `Noi Doi · ${myName}`,
                body: 'A actualizat datele din profil.',
                tag: `prof-edit-${Date.now()}`,
                notifType: 'specialDates',
                url: '/?tab=maimult&sub=speciale',
                throttleKey: 'push-profile-edit',
                throttleMs: 15000,
              });
            }
            break;
          }
        }
      } catch {
        // Ignore push diff error
      }
    };

    changedSections.forEach((sectionId) => {
      const prevJson = lastSectionJsonRef.current[sectionId];
      const freshJson = JSON.stringify(
        extractSharedSection(latestState, sectionId, 0)
      );
      lastSectionJsonRef.current[sectionId] = freshJson;
      const payload = extractSharedSection(latestState, sectionId, Date.now());
      if (immediatePush) {
        emitPushForSection(sectionId, prevJson);
      }
      pushSharedSectionToCloud(pairCode, sectionId, payload)
        .then(() => {
          setSyncError('');
          if (!immediatePush) {
            emitPushForSection(sectionId, prevJson);
          }
        })
        .catch((err) => {
          setSyncError(formatSyncError(err));
        });
    });
  };

  // Debounced auto-sync for all shared couple sections on local edits
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !state.sync.enabled ||
      !state.sync.pairCode ||
      !initialCloudReadyRef.current
    ) {
      return;
    }

    const hasChanged = SHARED_SECTION_IDS.some((sectionId) => {
      const json = JSON.stringify(extractSharedSection(state, sectionId, 0));
      return (
        lastSectionJsonRef.current[sectionId] !== undefined &&
        lastSectionJsonRef.current[sectionId] !== json
      );
    });
    if (!hasChanged) return;

    const timer = window.setTimeout(() => {
      flushPendingSyncRef.current(false);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [authReady, firebaseUser, state, cloudSyncReadyTick, pushNotifyPartner]);

  // Flush pending edits + Web Push immediately if the user locks the screen or closes the app
  useEffect(() => {
    const flushNow = () => {
      flushPendingSyncRef.current(true);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushNow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushNow);
    };
  }, []);

  // Quick Disguise Mode overrides everything
  if (state.settings.disguiseMode) {
    return (
      <DisguiseScreen
        onExitDisguise={() =>
          setState((prev) => ({
            ...prev,
            settings: {...prev.settings, disguiseMode: false},
          }))
        }
      />
    );
  }

  // PIN Lock Gate
  if (state.settings.pinEnabled && !isUnlocked) {
    return (
      <PinLockScreen
        expectedPin={state.settings.pinCode}
        biometricEnabled={state.settings.biometricEnabled}
        onUnlock={() => setIsUnlocked(true)}
        onDisguise={() =>
          setState((prev) => ({
            ...prev,
            settings: {...prev.settings, disguiseMode: true},
          }))
        }
        onResetPin={() => {
          setState((prev) => ({
            ...prev,
            settings: {...prev.settings, pinEnabled: false, pinCode: '0000'},
          }));
          setIsUnlocked(true);
        }}
      />
    );
  }

  // Welcome / Start Screen
  if (!state.settings.hasSeenWelcome) {
    return (
      <WelcomeScreen
        partners={state.partners}
        onStart={(name1, name2, gender1, gender2) =>
          setState((prev) => ({
            ...prev,
            partners: [
              {...prev.partners[0], name: name1, gender: gender1 ?? prev.partners[0].gender},
              {...prev.partners[1], name: name2, gender: gender2 ?? prev.partners[1].gender},
            ],
            settings: {...prev.settings, hasSeenWelcome: true},
          }))
        }
      />
    );
  }

  const canCloudSync = Boolean(
    firebaseUser && state.sync.enabled && state.sync.pairCode
  );

  const recordChallengeCompletion = (challenge: Challenge) => {
    const today = getTodayKey();
    const activeIdx = state.activePartnerIndex;
    const targetIdx: 0 | 1 = activeIdx === 0 ? 1 : 0;
    const activeP = state.partners[activeIdx];
    const targetP = state.partners[targetIdx];
    const activeG = inferPartnerGender(activeP, activeIdx, state.partners);
    const targetG = inferPartnerGender(targetP, targetIdx, state.partners);
    const entry: HistoryEntry = {
      id: `h-${Date.now()}`,
      challengeId: challenge.id,
      title: formatChallengeText(
        challenge.title,
        activeP.name,
        targetP.name,
        activeG,
        targetG
      ),
      description: formatChallengeText(
        challenge.description,
        activeP.name,
        targetP.name,
        activeG,
        targetG
      ),
      category: challenge.category,
      intensity: challenge.intensity,
      activePartner: activeP.name,
      targetPartner: targetP.name,
      completedAt: new Date().toISOString(),
      status: 'completed',
    };
    localCreatedIdsRef.current.add(entry.id);

    setState((prev) => {
      const isNewSessionDay = prev.lastSessionDate !== today;
      return {
        ...prev,
        activePartnerIndex: prev.activePartnerIndex === 0 ? 1 : 0,
        currentTurnCount: prev.currentTurnCount + 1,
        sessionsCount: isNewSessionDay
          ? prev.sessionsCount + 1
          : prev.sessionsCount,
        lastSessionDate: today,
        laterIds: prev.laterIds.filter((id) => id !== challenge.id),
        rewards: {
          ...prev.rewards,
          points: prev.rewards.points + 20,
        },
        dailyChallengeStatus:
          challenge.id === prev.dailyChallengeId
            ? 'accepted'
            : prev.dailyChallengeStatus,
        history: [entry, ...prev.history],
      };
    });

    if (canCloudSync) {
      pushHistoryToCloud(state.sync.pairCode, entry)
        .then(() => {
          setSyncError('');
          const myName = state.partners[state.sync.partnerSlot].name;
          pushNotifyPartner({
            title: `Noi Doi · ${myName}`,
            body: 'A marcat o activitate finalizată.',
            tag: 'noi-doi-history',
            notifType: 'partnerActivity',
            url: '/?tab=jurnal',
            throttleKey: 'push-history',
            throttleMs: 8000,
          });
        })
        .catch((err) => setSyncError(formatSyncError(err)));
    }
  };

  const handleToggleFavorite = (id: string) => {
    setState((prev) => ({
      ...prev,
      favoriteIds: prev.favoriteIds.includes(id)
        ? prev.favoriteIds.filter((fid) => fid !== id)
        : [id, ...prev.favoriteIds],
    }));
  };

  const handleDismissPermanent = (id: string) => {
    setState((prev) => ({
      ...prev,
      dismissedIds: prev.dismissedIds.includes(id)
        ? prev.dismissedIds
        : [...prev.dismissedIds, id],
      laterIds: prev.laterIds.filter((lid) => lid !== id),
      favoriteIds: prev.favoriteIds.filter((fid) => fid !== id),
    }));
  };

  const handleSaveLater = (id: string) => {
    setState((prev) => ({
      ...prev,
      laterIds: prev.laterIds.includes(id)
        ? prev.laterIds
        : [id, ...prev.laterIds],
    }));
  };

  const handleChangeDaily = () => {
    setState((prev) => {
      const all = getAllChallenges(prev);
      const cap = getEffectiveMaxIntensity(prev);
      const pool = all.filter(
        (c) =>
          !prev.dismissedIds.includes(c.id) &&
          c.intensity <= cap &&
          c.id !== prev.dailyChallengeId
      );
      const pick =
        pool.length > 0
          ? pool[Math.floor(Math.random() * pool.length)].id
          : getDefaultDailyChallengeId(prev.dismissedIds, cap);
      return {
        ...prev,
        dailyChallengeId: pick,
        dailyChallengeStatus: 'pending',
      };
    });
  };

  const handleSwapTurn = () => {
    setState((prev) => ({
      ...prev,
      activePartnerIndex: prev.activePartnerIndex === 0 ? 1 : 0,
    }));
  };

  const handleSafewordStop = () => {
    setFocusedChallenge(null);
    setFocusedPoseId(null);
    setActiveTab('acasa');
    setSafewordTriggered(true);
  };

  const handleOpenKamasutraPose = (poseId: string) => {
    setFocusedChallenge(null);
    setFocusedPoseId(poseId);
    setPlaySubMode('kamasutra');
    setActiveTab('joaca');
  };

  const navItems: {id: NavTab; label: string; icon: typeof Home}[] = [
    {id: 'acasa', label: 'Acasă', icon: Home},
    {id: 'joaca', label: 'Joacă', icon: Flame},
    {id: 'fantezii', label: 'Fantezii', icon: HeartHandshake},
    {id: 'maimult', label: 'Mai mult', icon: Sparkles},
    {id: 'jurnal', label: 'Jurnal', icon: BookOpen},
    {id: 'setari', label: 'Setări', icon: Settings},
  ];

  return (
    <div className="min-h-dvh bg-[#070507] text-[#F7F1F3] flex flex-col">
      {/* Compact Sticky Top Header (48px mobile) */}
      <header className="sticky top-0 z-30 h-12 sm:h-14 bg-[#070507]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('acasa')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Noi Doi
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-rose-200/75">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                  activeTab === item.id
                    ? 'text-white border-[#E11D48]'
                    : 'border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Emergency Safeword & Quick Disguise */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSafewordStop}
              className="min-h-[40px] px-3 rounded-xl border border-[#E11D48]/40 bg-[#250A13] text-rose-100 text-xs font-semibold flex items-center gap-1.5 hover:bg-[#3A0E1D] active:scale-95 transition-all whitespace-nowrap shrink-0"
              title="Oprește imediat sesiunea curentă"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#E11D48]" />
              <span>{state.settings.safeword || 'OPRIRE'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  settings: {...prev.settings, disguiseMode: true},
                }))
              }
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-white/10 bg-[#12090D] text-rose-200/75 hover:text-white active:scale-95 transition-all"
              aria-label="Ascunde rapid aplicația"
              title="Ascundere rapidă"
            >
              <EyeOff className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {activeTab === 'acasa' && (
          <HomeView
            state={state}
            authReady={authReady}
            firebaseSignedIn={Boolean(firebaseUser)}
            onSwapTurn={handleSwapTurn}
            onAcceptDaily={(ch) => {
              recordChallengeCompletion(ch);
              setFocusedChallenge(ch);
              setPlaySubMode('deck');
              setActiveTab('joaca');
            }}
            onChangeDaily={handleChangeDaily}
            onLaterDaily={handleSaveLater}
            onToggleFavorite={handleToggleFavorite}
            onDismissPermanent={handleDismissPermanent}
            onOpenPlayMode={(mode) => {
              setFocusedChallenge(null);
              setFocusedPoseId(null);
              setPlaySubMode(mode);
              setActiveTab('joaca');
            }}
            onOpenKamasutraPose={handleOpenKamasutraPose}
            onResumeLater={(ch) => {
              setFocusedChallenge(ch);
              setFocusedPoseId(null);
              setPlaySubMode('deck');
              setActiveTab('joaca');
            }}
            onRemoveLater={(id) =>
              setState((prev) => ({
                ...prev,
                laterIds: prev.laterIds.filter((lid) => lid !== id),
              }))
            }
            onOpenMoreTab={(subTab) => {
              setMoreSubTab(subTab);
              setActiveTab('maimult');
            }}
            onSetNotificationsEnabled={(enabled) =>
              setState((prev) => ({
                ...prev,
                settings: {...prev.settings, notificationsEnabled: enabled},
              }))
            }
            onOpenNotificationSettings={() => {
              setActiveTab('setari');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
          />
        )}

        {activeTab === 'joaca' && (
          <PlayView
            state={state}
            subMode={playSubMode}
            onChangeSubMode={(mode) => {
              if (mode !== 'kamasutra') {
                setFocusedPoseId(null);
              }
              setPlaySubMode(mode);
            }}
            focusedChallenge={focusedChallenge}
            focusedPoseId={focusedPoseId}
            onClearFocused={() => {
              setFocusedChallenge(null);
              setFocusedPoseId(null);
            }}
            onOpenKamasutraPose={handleOpenKamasutraPose}
            onCompleteChallenge={recordChallengeCompletion}
            onToggleFavorite={handleToggleFavorite}
            onDismissPermanent={handleDismissPermanent}
            onSaveLater={handleSaveLater}
            onSaveAIChallenges={(newChallenges) =>
              setState((prev) => ({
                ...prev,
                customAIChallenges: [
                  ...newChallenges,
                  ...prev.customAIChallenges,
                ].slice(0, 60),
              }))
            }
            onSwapTurn={handleSwapTurn}
            onNeverAnswer={(partnerKey, statementId, answer) =>
              setState((prev) => ({
                ...prev,
                neverHaveIEver: {
                  ...prev.neverHaveIEver,
                  [partnerKey === 'p1' ? 'p1Answers' : 'p2Answers']: {
                    ...(partnerKey === 'p1'
                      ? prev.neverHaveIEver.p1Answers
                      : prev.neverHaveIEver.p2Answers),
                    [statementId]: answer,
                  },
                },
              }))
            }
            onNeverDismiss={(statementId) =>
              setState((prev) => ({
                ...prev,
                neverHaveIEver: {
                  ...prev.neverHaveIEver,
                  dismissedIds: prev.neverHaveIEver.dismissedIds.includes(
                    statementId
                  )
                    ? prev.neverHaveIEver.dismissedIds
                    : [...prev.neverHaveIEver.dismissedIds, statementId],
                },
              }))
            }
            onNeverAddCustom={(statements) =>
              setState((prev) => ({
                ...prev,
                neverHaveIEver: {
                  ...prev.neverHaveIEver,
                  customStatements: [
                    ...statements,
                    ...prev.neverHaveIEver.customStatements,
                  ].slice(0, 120),
                },
              }))
            }
            onAddToBucketList={(item) =>
              setState((prev) => ({
                ...prev,
                bucketList: [
                  {
                    ...item,
                    id: `bl-nh-${Date.now()}`,
                    completed: false,
                  },
                  ...prev.bucketList,
                ],
              }))
            }
            onConvertNeverToChallenge={(challenge, launchNow) => {
              setState((prev) => ({
                ...prev,
                customAIChallenges: [
                  challenge,
                  ...prev.customAIChallenges,
                ].slice(0, 60),
              }));
              if (launchNow) {
                setFocusedChallenge(challenge);
                setPlaySubMode('deck');
              }
            }}
            onUpdateBoardGame={(nextBoardGame) =>
              setState((prev) => ({
                ...prev,
                boardGame: nextBoardGame,
              }))
            }
            onUpdatePartnerGender={(idx, gender) =>
              setState((prev) => {
                const nextPartners: [PartnerProfile, PartnerProfile] = [
                  idx === 0 ? {...prev.partners[0], gender} : prev.partners[0],
                  idx === 1 ? {...prev.partners[1], gender} : prev.partners[1],
                ];
                return {
                  ...prev,
                  partners: nextPartners,
                };
              })
            }
            onUpdateTasteProfile={(nextTasteTest) =>
              setState((prev) => ({
                ...prev,
                tasteTest: nextTasteTest,
              }))
            }
            onAddJournal={(entry) =>
              setState((prev) => ({
                ...prev,
                journal: [
                  {
                    ...entry,
                    id: `j-${Date.now()}`,
                    date: new Date().toISOString(),
                  },
                  ...prev.journal,
                ],
              }))
            }
            onAddPoints={(pts) =>
              setState((prev) => ({
                ...prev,
                rewards: {
                  ...prev.rewards,
                  points: prev.rewards.points + pts,
                },
              }))
            }
          />
        )}

        {activeTab === 'fantezii' && (
          <FantasyMatchView
            state={state}
            onVoteFantasy={(
              partnerKey: 'p1' | 'p2',
              fantasyId: string,
              choice: FantasyChoice
            ) => {
              const nextVotes = {
                ...state.fantasyVotes[partnerKey],
                [fantasyId]: choice,
              };
              setState((prev) => ({
                ...prev,
                fantasyVotes: {
                  ...prev.fantasyVotes,
                  [partnerKey]: nextVotes,
                },
              }));
              if (canCloudSync) {
                pushFantasyVotesToCloud(
                  state.sync.pairCode,
                  partnerKey,
                  nextVotes
                )
                  .then(() => {
                    setSyncError('');
                    const otherKey: 'p1' | 'p2' =
                      partnerKey === 'p1' ? 'p2' : 'p1';
                    const otherChoice = state.fantasyVotes[otherKey]?.[fantasyId];
                    const isMatch =
                      (choice === 'da' || choice === 'poate') &&
                      (otherChoice === 'da' || otherChoice === 'poate');
                    const myName = state.partners[state.sync.partnerSlot].name;
                    pushNotifyPartner({
                      title: isMatch
                        ? 'Noi Doi · Match nou la Fantezii!'
                        : `Noi Doi · ${myName}`,
                      body: isMatch
                        ? 'Aveți o potrivire nouă în aplicație!'
                        : 'A votat în secțiunea Fantezii.',
                      tag: isMatch ? 'noi-doi-fantasy-match' : 'noi-doi-fantasy-vote',
                      notifType: 'partnerActivity',
                      url: '/?tab=fantezii',
                      throttleKey: isMatch ? 'push-fantasy-match' : 'push-fantasy-vote',
                      throttleMs: isMatch ? 10000 : 25000,
                    });
                  })
                  .catch((err) => setSyncError(formatSyncError(err)));
              }
            }}
            onSaveCombos={(combos: FantasyCombo[]) =>
              setState((prev) => ({
                ...prev,
                savedCombos: combos,
              }))
            }
          />
        )}

        {activeTab === 'maimult' && (
          <MoreView
            state={state}
            subTab={moreSubTab}
            firebaseUser={firebaseUser}
            authReady={authReady}
            syncError={syncError}
            onChangeSubTab={setMoreSubTab}
            onCreateSecret={(secret) => {
              const created: SecretChallenge = {
                ...secret,
                id: `sec-${Date.now()}`,
                status: 'pending',
                createdAt: new Date().toISOString(),
              };
              localCreatedIdsRef.current.add(created.id);
              setState((prev) => ({
                ...prev,
                secretChallenges: [created, ...prev.secretChallenges],
              }));
              if (canCloudSync) {
                pushSecretChallengeToCloud(state.sync.pairCode, created)
                  .then(() => {
                    setSyncError('');
                    const senderName =
                      state.partners[created.fromPartnerIndex].name;
                    pushNotifyPartner({
                      targetSlot: created.toPartnerIndex,
                      title: `Noi Doi · Provocare secretă de la ${senderName}`,
                      body: 'Ai primit o provocare secretă nouă. Deschide aplicația pentru detalii.',
                      tag: `secret-${created.id}`,
                      notifType: 'secretChallenges',
                      url: '/?tab=maimult&sub=secrete',
                    });
                  })
                  .catch((err) => setSyncError(formatSyncError(err)));
              }
            }}
            onRespondSecret={(id, action, presetId) => {
              const targetSecret = state.secretChallenges.find(
                (s) => s.id === id
              );
              setState((prev) => ({
                ...prev,
                secretChallenges: prev.secretChallenges.map((s) =>
                  s.id === id ? {...s, status: action} : s
                ),
                dismissedIds:
                  action === 'dismissed' && presetId
                    ? prev.dismissedIds.includes(presetId)
                      ? prev.dismissedIds
                      : [...prev.dismissedIds, presetId]
                    : prev.dismissedIds,
                rewards:
                  action === 'accepted'
                    ? {...prev.rewards, points: prev.rewards.points + 15}
                    : prev.rewards,
              }));
              if (canCloudSync) {
                updateSecretStatusInCloud(state.sync.pairCode, id, action)
                  .then(() => {
                    setSyncError('');
                    if (
                      targetSecret &&
                      (action === 'accepted' || action === 'later')
                    ) {
                      const responderName =
                        state.partners[state.sync.partnerSlot].name;
                      pushNotifyPartner({
                        targetSlot: targetSecret.fromPartnerIndex,
                        title: `Noi Doi · ${responderName}`,
                        body:
                          action === 'accepted'
                            ? 'A acceptat provocarea ta secretă!'
                            : 'A salvat provocarea ta secretă pentru mai târziu.',
                        tag: `secret-resp-${id}`,
                        notifType: 'secretChallenges',
                        url: '/?tab=maimult&sub=secrete',
                      });
                    }
                  })
                  .catch((err) => setSyncError(formatSyncError(err)));
              }
            }}
            onUpdateCountdown={(patch) =>
              setState((prev) => ({
                ...prev,
                eveningCountdown: {...prev.eveningCountdown, ...patch},
              }))
            }
            onToggleDistanceMode={(enabled) =>
              setState((prev) => ({
                ...prev,
                distanceMode: enabled,
              }))
            }
            onCompleteChallenge={recordChallengeCompletion}
            onOfferCoupon={(coupon) => {
              const created: CoupleCoupon = {
                ...coupon,
                id: `cp-${Date.now()}`,
                status: 'available',
                createdAt: new Date().toISOString(),
              };
              localCreatedIdsRef.current.add(created.id);
              setState((prev) => ({
                ...prev,
                coupons: [created, ...prev.coupons],
                rewards: {
                  ...prev.rewards,
                  points: prev.rewards.points + 10,
                },
              }));
              if (canCloudSync) {
                pushCouponToCloud(state.sync.pairCode, created)
                  .then(() => {
                    setSyncError('');
                    const senderName =
                      state.partners[created.fromPartnerIndex].name;
                    pushNotifyPartner({
                      targetSlot: created.toPartnerIndex,
                      title: `Noi Doi · Cupon nou de la ${senderName}`,
                      body: 'Ai primit un cupon nou în portofel.',
                      tag: `coupon-${created.id}`,
                      notifType: 'coupons',
                      url: '/?tab=maimult&sub=cupoane',
                    });
                  })
                  .catch((err) => setSyncError(formatSyncError(err)));
              }
            }}
            onRedeemCoupon={(id) => {
              const targetCoupon = state.coupons.find((c) => c.id === id);
              const redeemedAt = new Date().toISOString();
              localRedeemedIdsRef.current.add(id);
              setState((prev) => ({
                ...prev,
                coupons: prev.coupons.map((c) =>
                  c.id === id
                    ? {
                        ...c,
                        status: 'redeemed',
                        redeemedAt,
                      }
                    : c
                ),
                rewards: {
                  ...prev.rewards,
                  points: prev.rewards.points + 25,
                },
              }));
              if (canCloudSync) {
                redeemCouponInCloud(state.sync.pairCode, id, redeemedAt)
                  .then(() => {
                    setSyncError('');
                    if (targetCoupon) {
                      const redeemerName =
                        state.partners[state.sync.partnerSlot].name;
                      pushNotifyPartner({
                        targetSlot: targetCoupon.fromPartnerIndex,
                        title: `Noi Doi · ${redeemerName} a revendicat un cupon`,
                        body: 'Un cupon oferit de tine a fost revendicat.',
                        tag: `coupon-redeem-${id}`,
                        notifType: 'coupons',
                        url: '/?tab=maimult&sub=cupoane',
                      });
                    }
                  })
                  .catch((err) => setSyncError(formatSyncError(err)));
              }
            }}
            onDailyCheckIn={() =>
              setState((prev) => {
                const today = getTodayKey();
                if (prev.rewards.lastDailyCheckInDate === today) return prev;
                return {
                  ...prev,
                  rewards: {
                    ...prev.rewards,
                    lastDailyCheckInDate: today,
                    points: prev.rewards.points + 15,
                  },
                };
              })
            }
            onClaimSurprise={(tierId) => {
              const tier = REWARD_TIERS.find((t) => t.id === tierId);
              if (!tier) return;
              recordChallengeCompletion({
                id: tier.id,
                category: 'seara-weekend',
                intensity: tier.intensity,
                title: `Surpriză deblocată: ${tier.surpriseTitle}`,
                description: tier.surpriseDescription,
              });
              setState((prev) => ({
                ...prev,
                rewards: {
                  ...prev.rewards,
                  claimedSurpriseIds: prev.rewards.claimedSurpriseIds.includes(
                    tierId
                  )
                    ? prev.rewards.claimedSurpriseIds
                    : [...prev.rewards.claimedSurpriseIds, tierId],
                },
              }));
            }}
            onSaveStory={(story) =>
              setState((prev) => {
                const exists = prev.savedStories.some((s) => s.id === story.id);
                return {
                  ...prev,
                  savedStories: exists
                    ? prev.savedStories.map((s) =>
                        s.id === story.id ? story : s
                      )
                    : [story, ...prev.savedStories],
                  rewards: {
                    ...prev.rewards,
                    points: prev.rewards.points + (exists ? 5 : 15),
                  },
                };
              })
            }
            onDeleteStory={(id) =>
              setState((prev) => ({
                ...prev,
                savedStories: prev.savedStories.filter((s) => s.id !== id),
              }))
            }
            onToggleBucketItem={(id, completedDate) =>
              setState((prev) => {
                let delta = 0;
                const nextBucket = prev.bucketList.map((b) => {
                  if (b.id !== id) return b;
                  const nextDone = !b.completed;
                  delta = nextDone ? 25 : 0;
                  return {
                    ...b,
                    completed: nextDone,
                    completedDate: nextDone ? completedDate : undefined,
                  };
                });
                return {
                  ...prev,
                  bucketList: nextBucket,
                  rewards: {
                    ...prev.rewards,
                    points: prev.rewards.points + delta,
                  },
                };
              })
            }
            onAddBucketItem={(item) =>
              setState((prev) => ({
                ...prev,
                bucketList: [
                  {
                    ...item,
                    id: `bl-c-${Date.now()}`,
                    completed: false,
                  },
                  ...prev.bucketList,
                ],
              }))
            }
            onAddCustomTrack={(track) =>
              setState((prev) => ({
                ...prev,
                customTracks: [
                  {
                    ...track,
                    id: `tr-c-${Date.now()}`,
                  },
                  ...prev.customTracks,
                ],
              }))
            }
            onUpdateWishlistStatus={(id, status, note) =>
              setState((prev) => {
                const target = prev.wishlist.find((w) => w.id === id);
                const earnedPoint =
                  target && target.status !== 'incercat' && status === 'incercat'
                    ? 20
                    : 0;
                return {
                  ...prev,
                  wishlist: prev.wishlist.map((w) =>
                    w.id === id
                      ? {
                          ...w,
                          status,
                          note: note !== undefined ? note : w.note,
                          updatedAt: new Date().toISOString(),
                        }
                      : w
                  ),
                  rewards: {
                    ...prev.rewards,
                    points: prev.rewards.points + earnedPoint,
                  },
                };
              })
            }
            onAddWishlistItem={(item) =>
              setState((prev) => ({
                ...prev,
                wishlist: [
                  {
                    ...item,
                    id: `wl-c-${Date.now()}`,
                    status: 'dorim',
                    updatedAt: new Date().toISOString(),
                  },
                  ...prev.wishlist,
                ],
              }))
            }
            onToggleFavorite={handleToggleFavorite}
            onDismissPermanent={handleDismissPermanent}
            onSwapTurn={handleSwapTurn}
            onOpenKamasutraPose={handleOpenKamasutraPose}
            onSaveQuiz={(nextQuiz, pointsEarned) =>
              setState((prev) => ({
                ...prev,
                quiz: nextQuiz,
                rewards: {
                  ...prev.rewards,
                  points: prev.rewards.points + pointsEarned,
                },
              }))
            }
            onAddCheckIn={(entry) =>
              setState((prev) => ({
                ...prev,
                afterCheckIns: [
                  {
                    ...entry,
                    id: `ci-${Date.now()}`,
                    date: new Date().toISOString(),
                  },
                  ...prev.afterCheckIns,
                ],
                rewards: {
                  ...prev.rewards,
                  points: prev.rewards.points + 15,
                },
              }))
            }
            onDeleteCheckIn={(id) =>
              setState((prev) => ({
                ...prev,
                afterCheckIns: prev.afterCheckIns.filter((c) => c.id !== id),
              }))
            }
            onSaveRecommendations={(recs) =>
              setState((prev) => ({
                ...prev,
                smartRecommendations: recs,
              }))
            }
            onAddCalendarEvent={(ev) =>
              setState((prev) => ({
                ...prev,
                calendarEvents: [
                  {
                    ...ev,
                    id: `cal-${Date.now()}`,
                  },
                  ...prev.calendarEvents,
                ],
              }))
            }
            onDeleteCalendarEvent={(id) =>
              setState((prev) => ({
                ...prev,
                calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
              }))
            }
            onUpdateSpecialDates={(dates) =>
              setState((prev) => ({
                ...prev,
                specialDates: dates,
              }))
            }
            onUpdateSync={(patch) =>
              setState((prev) => {
                const nextSync = {...prev.sync, ...patch};
                const myDeviceId = getDeviceClientId();
                const myKey: 'p1' | 'p2' =
                  nextSync.partnerSlot === 0 ? 'p1' : 'p2';
                const otherKey: 'p1' | 'p2' = myKey === 'p1' ? 'p2' : 'p1';
                const nextSlotDevices = {...(prev.slotDevices || {})};
                if (nextSync.enabled && nextSync.pairCode) {
                  if (nextSlotDevices[otherKey] === myDeviceId) {
                    delete nextSlotDevices[otherKey];
                  }
                  nextSlotDevices[myKey] = myDeviceId;
                }
                return {
                  ...prev,
                  sync: nextSync,
                  slotDevices: nextSlotDevices,
                };
              })
            }
            onPushAllNow={async (
              pairCode,
              mode = 'manual',
              syncOverride?: Partial<SyncConfig>
            ) => {
              setSyncError('');
              try {
                const baseState = syncOverride
                  ? {
                      ...stateRef.current,
                      sync: {...stateRef.current.sync, ...syncOverride},
                    }
                  : stateRef.current;
                const myKey: 'p1' | 'p2' =
                  baseState.sync.partnerSlot === 0 ? 'p1' : 'p2';
                const otherKey: 'p1' | 'p2' = myKey === 'p1' ? 'p2' : 'p1';
                const myDeviceId = getDeviceClientId();
                const nextSlotDevices = {...(baseState.slotDevices || {})};
                if (nextSlotDevices[otherKey] === myDeviceId) {
                  delete nextSlotDevices[otherKey];
                }
                nextSlotDevices[myKey] = myDeviceId;
                const effectiveState: AppState = {
                  ...baseState,
                  slotDevices: nextSlotDevices,
                };
                await syncAllCoupleData(pairCode, effectiveState, mode);
                for (const sectionId of SHARED_SECTION_IDS) {
                  lastSectionJsonRef.current[sectionId] = JSON.stringify(
                    extractSharedSection(effectiveState, sectionId, 0)
                  );
                }
                setState((prev) => ({
                  ...prev,
                  sync: {
                    ...prev.sync,
                    ...(syncOverride ?? {}),
                    lastSyncedAt: new Date().toISOString(),
                  },
                  slotDevices: nextSlotDevices,
                }));
              } catch (err) {
                const msg = formatSyncError(err);
                setSyncError(msg);
                throw new Error(msg);
              }
            }}
            onResetPartnerSlot={async () => {
              if (!stateRef.current.sync.pairCode) return;
              setSyncError('');
              try {
                await resetPartnerSlotInCloud(stateRef.current.sync.pairCode);
              } catch (err) {
                const msg = formatSyncError(err);
                setSyncError(msg);
                throw new Error(msg);
              }
            }}
            onRestoreBackup={(restored) => {
              setState(restored);
              setMoreSubTab('overview');
              setActiveTab('acasa');
            }}
            onQuickWipeAll={() => {
              clearAllAppStorage();
              signOutFirebase().catch(() => {});
              setState({
                ...INITIAL_STATE,
                settings: {...INITIAL_STATE.settings, hasSeenWelcome: true},
              });
              setMoreSubTab('overview');
              setActiveTab('acasa');
            }}
            onUpdateBodyMap={(partnerKey, nextMap) =>
              setState((prev) => ({
                ...prev,
                bodyMap: {
                  ...prev.bodyMap,
                  [partnerKey]: nextMap,
                },
              }))
            }
            onTriggerDisguise={() =>
              setState((prev) => ({
                ...prev,
                settings: {...prev.settings, disguiseMode: true},
              }))
            }
            onSetNotificationsEnabled={(enabled) =>
              setState((prev) => ({
                ...prev,
                settings: {...prev.settings, notificationsEnabled: enabled},
              }))
            }
            onOpenNotificationSettings={() => {
              setActiveTab('setari');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            onUpdateGenie={(nextGenie) =>
              setState((prev) => ({
                ...prev,
                genie: nextGenie,
              }))
            }
            onAddPoints={(pts) =>
              setState((prev) => ({
                ...prev,
                rewards: {
                  ...prev.rewards,
                  points: prev.rewards.points + pts,
                },
              }))
            }
            onUpdateDailyRoulette={(nextRoulette) =>
              setState((prev) => ({
                ...prev,
                dailyRoulette: nextRoulette,
              }))
            }
            onUpdateNotificationPrefs={(patch) =>
              setState((prev) => {
                const currentNotif = normalizeNotificationPreferences(
                  prev.settings.notifications
                );
                return {
                  ...prev,
                  settings: {
                    ...prev.settings,
                    notifications: {
                      ...currentNotif,
                      ...patch,
                      types: {
                        ...currentNotif.types,
                        ...(patch.types || {}),
                      },
                    },
                  },
                };
              })
            }
            onUpdateVacationTeaser={(nextVacation) =>
              setState((prev) => ({
                ...prev,
                vacationTeaser: nextVacation,
              }))
            }
            onUpdateSensateFocus={(nextSensate) =>
              setState((prev) => ({
                ...prev,
                sensateFocus: nextSensate,
              }))
            }
            onAddJournal={(entry) =>
              setState((prev) => ({
                ...prev,
                journal: [
                  {
                    ...entry,
                    id: `j-${Date.now()}`,
                    date: new Date().toISOString(),
                  },
                  ...prev.journal,
                ],
              }))
            }
          />
        )}

        {activeTab === 'jurnal' && (
          <JournalStatsView
            state={state}
            onAddJournal={(entry: Omit<JournalEntry, 'id' | 'date'>) =>
              setState((prev) => ({
                ...prev,
                journal: [
                  {
                    ...entry,
                    id: `j-${Date.now()}`,
                    date: new Date().toISOString(),
                  },
                  ...prev.journal,
                ],
              }))
            }
            onDeleteJournal={(id: string) =>
              setState((prev) => ({
                ...prev,
                journal: prev.journal.filter((j) => j.id !== id),
              }))
            }
            onToggleFavorite={handleToggleFavorite}
            onPlayFavorite={(ch) => {
              setFocusedChallenge(ch);
              setPlaySubMode(ch.id.startsWith('km-') ? 'kamasutra' : 'deck');
              setActiveTab('joaca');
            }}
          />
        )}

        {activeTab === 'setari' && (
          <SettingsView
            state={state}
            authReady={authReady}
            firebaseSignedIn={Boolean(firebaseUser)}
            onUpdatePartner={(idx: 0 | 1, patch: Partial<PartnerProfile>) =>
              setState((prev) => {
                const nextPartners: [PartnerProfile, PartnerProfile] = [
                  idx === 0 ? {...prev.partners[0], ...patch} : prev.partners[0],
                  idx === 1 ? {...prev.partners[1], ...patch} : prev.partners[1],
                ];
                return {
                  ...prev,
                  partners: nextPartners,
                };
              })
            }
            onUpdateSettings={(patch: Partial<AppSettings>) =>
              setState((prev) => ({
                ...prev,
                settings: {...prev.settings, ...patch},
              }))
            }
            onResetDismissed={() =>
              setState((prev) => ({
                ...prev,
                dismissedIds: [],
              }))
            }
            onResetAll={() => {
              clearAllAppStorage();
              signOutFirebase().catch(() => {});
              setState({
                ...INITIAL_STATE,
                settings: {...INITIAL_STATE.settings, hasSeenWelcome: true},
              });
            }}
            onOpenSecuritySync={() => {
              setMoreSubTab('sincronizare');
              setActiveTab('maimult');
            }}
            onDisableNotifications={async () => {
              const current = stateRef.current;
              const myKey: 'p1' | 'p2' =
                current.sync.partnerSlot === 0 ? 'p1' : 'p2';
              await unsubscribeAppNotifications(
                current.sync.enabled ? current.sync.pairCode : '',
                current.sync.partnerSlot
              );
              setState((prev) => {
                const nextPushSubs = {...(prev.pushSubs || {})};
                delete nextPushSubs[myKey];
                return {
                  ...prev,
                  settings: {...prev.settings, notificationsEnabled: false},
                  pushSubs:
                    Object.keys(nextPushSubs).length > 0
                      ? nextPushSubs
                      : undefined,
                };
              });
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (64px height, natural thumb zone) */}
      <nav
        aria-label="Navigare principală"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0608]/95 backdrop-blur-md border-t border-white/10 pb-safe"
      >
        <div className="grid grid-cols-6 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#E11D48]' : 'text-rose-200/60'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`}
                />
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Live Partner Activity Toast (in-app) */}
      {activityToast && (
        <div className="fixed top-14 sm:top-16 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-2xl border border-[#D4AF37]/45 bg-[#1B0A12]/95 backdrop-blur-md p-3.5 shadow-2xl flex items-start gap-3">
          <button
            type="button"
            onClick={() => {
              if (activityToast.url) {
                const parsed = parseDeepLinkTarget(activityToast.url);
                if (parsed.tab) setActiveTab(parsed.tab);
                if (parsed.sub) setMoreSubTab(parsed.sub);
                if (parsed.mode) setPlaySubMode(parsed.mode);
              }
              setActivityToast(null);
            }}
            className="flex items-start gap-3 min-w-0 flex-1 text-left"
          >
            <div className="w-8 h-8 rounded-xl bg-[#E11D48]/20 border border-[#E11D48]/40 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-[#FDE68A]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {activityToast.title}
              </div>
              <p className="text-[11px] text-rose-100/80 mt-0.5 leading-snug">
                {activityToast.body}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setActivityToast(null)}
            aria-label="Închide alerta"
            className="p-1 text-rose-200/70 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Non-intrusive Offline Indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-[#1B1206]/95 px-3 py-2 text-xs text-amber-200 shadow-lg">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Mod offline · Provocările predefinite funcționează</span>
        </div>
      )}

      {/* Safeword Pause Modal */}
      {safewordTriggered && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-5">
          <div className="w-full max-w-sm rounded-3xl border border-[#E11D48]/40 bg-[#12090D] p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#2A0B15] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6 text-[#E11D48]" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Sesiune oprită imediat
            </h2>
            <p className="text-sm text-rose-100/80 leading-relaxed">
              Cuvântul de oprire (<strong>{state.settings.safeword}</strong>) a fost activat. Orice provocare și cronometru s-au închis. Luați-vă timp să respirați și să vorbiți.
            </p>
            <button
              type="button"
              onClick={() => setSafewordTriggered(false)}
              className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] text-white text-sm font-semibold"
            >
              Suntem bine · Înapoi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
