import React from 'react';
import {User} from 'firebase/auth';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Calendar as CalendarIcon,
  Clock,
  Drama,
  Gift,
  HeartHandshake,
  HelpCircle,
  Image as ImageIcon,
  ListChecks,
  Lock,
  Luggage,
  MessageSquareHeart,
  Music,
  Plane,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trophy,
  UserCheck,
} from 'lucide-react';
import {
  detectActiveSpecialOccasions,
  PREFERENCE_QUIZ_QUESTIONS,
} from '../data/stage3Content';
import {ROLEPLAY_SCENARIOS} from '../data/stage2Content';
import {
  getCurrentRewardTier,
  getEffectiveMaxIntensity,
  getTodayKey,
} from '../lib/storage';
import {
  AfterCheckIn,
  AppState,
  BucketListItem,
  CalendarEveningEvent,
  Challenge,
  CoupleCoupon,
  CustomPlaylistTrack,
  DailyRouletteState,
  EroticStory,
  EveningCountdown,
  GenieCoupleState,
  JournalEntry,
  NotificationPreferences,
  PartnerBodyMap,
  QuizState,
  SecretChallenge,
  SensateFocusState,
  SmartRecommendation,
  SpecialDatesConfig,
  SyncConfig,
  VacationTeaserState,
  WishlistItem,
} from '../types';
import {BodyMapView} from './BodyMapView';
import {CalendarSpecialPanel} from './CalendarSpecialPanel';
import {CountdownAndDistancePanel} from './CountdownAndDistancePanel';
import {CouponsAndRewardsPanel} from './CouponsAndRewardsPanel';
import {DailyRouletteView} from './DailyRouletteView';
import {GenieLampView} from './GenieLampView';
import {LifestyleExtrasView} from './LifestyleExtrasView';
import {MassageGuideView} from './MassageGuideView';
import {MediaVaultView} from './MediaVaultView';
import {PrivateAICoachView} from './PrivateAICoachView';
import {PrintableCardsView} from './PrintableCardsView';
import {QuizCheckInPanel} from './QuizCheckInPanel';
import {RoleplayView} from './RoleplayView';
import {SecretChallengesPanel} from './SecretChallengesPanel';
import {SensateFocusView} from './SensateFocusView';
import {SmartForYouPanel} from './SmartForYouPanel';
import {StoriesAIView} from './StoriesAIView';
import {SyncAndSecurityPanel} from './SyncAndSecurityPanel';
import {VacationTeaserView} from './VacationTeaserView';

export type MoreSubTab =
  | 'overview'
  | 'geniu'
  | 'ruletazilei'
  | 'vacanta'
  | 'cartonase'
  | 'sensate'
  | 'secrete'
  | 'countdown'
  | 'cupoane'
  | 'recompense'
  | 'distanta'
  | 'povesti'
  | 'roleplay'
  | 'bucket'
  | 'playlist'
  | 'wishlist'
  | 'chestionar'
  | 'checkin'
  | 'pentruvoi'
  | 'calendar'
  | 'speciale'
  | 'bodymap'
  | 'massage'
  | 'confident'
  | 'vault'
  | 'sincronizare';

interface Props {
  state: AppState;
  subTab: MoreSubTab;
  firebaseUser: User | null;
  authReady: boolean;
  syncError?: string;
  onChangeSubTab: (tab: MoreSubTab) => void;
  onCreateSecret: (
    secret: Omit<SecretChallenge, 'id' | 'createdAt' | 'status'>
  ) => void;
  onRespondSecret: (
    id: string,
    action: 'accepted' | 'later' | 'dismissed',
    presetId?: string
  ) => void;
  onUpdateCountdown: (patch: Partial<EveningCountdown>) => void;
  onToggleDistanceMode: (enabled: boolean) => void;
  onCompleteChallenge: (challenge: Challenge) => void;
  onOfferCoupon: (
    coupon: Omit<CoupleCoupon, 'id' | 'createdAt' | 'status'>
  ) => void;
  onRedeemCoupon: (id: string) => void;
  onDailyCheckIn: () => void;
  onClaimSurprise: (tierId: string) => void;
  onSaveStory: (story: EroticStory) => void;
  onDeleteStory: (id: string) => void;
  onToggleBucketItem: (id: string, completedDate?: string) => void;
  onAddBucketItem: (item: Omit<BucketListItem, 'id' | 'completed'>) => void;
  onAddCustomTrack: (track: Omit<CustomPlaylistTrack, 'id'>) => void;
  onUpdateWishlistStatus: (
    id: string,
    status: WishlistItem['status'],
    note?: string
  ) => void;
  onAddWishlistItem: (
    item: Omit<WishlistItem, 'id' | 'status' | 'updatedAt'>
  ) => void;
  onToggleFavorite: (id: string) => void;
  onDismissPermanent: (id: string) => void;
  onSwapTurn: () => void;
  onOpenKamasutraPose?: (poseId: string) => void;
  // Etapa 3 & 4 callbacks
  onSaveQuiz: (nextQuiz: QuizState, pointsEarned: number) => void;
  onAddCheckIn: (entry: Omit<AfterCheckIn, 'id' | 'date'>) => void;
  onDeleteCheckIn: (id: string) => void;
  onSaveRecommendations: (recs: SmartRecommendation[]) => void;
  onAddCalendarEvent: (ev: Omit<CalendarEveningEvent, 'id'>) => void;
  onDeleteCalendarEvent: (id: string) => void;
  onUpdateSpecialDates: (dates: SpecialDatesConfig) => void;
  onUpdateSync: (patch: Partial<SyncConfig>) => void;
  onPushAllNow: (
    pairCode: string,
    mode?: 'create' | 'join' | 'manual',
    syncOverride?: Partial<SyncConfig>
  ) => Promise<void>;
  onResetPartnerSlot: () => Promise<void>;
  onRestoreBackup: (restoredState: AppState) => void;
  onQuickWipeAll: () => void;
  onUpdateBodyMap: (
    partnerKey: 'p1' | 'p2',
    nextMap: PartnerBodyMap
  ) => void;
  onTriggerDisguise: () => void;
  onSetNotificationsEnabled: (enabled: boolean) => void;
  onOpenNotificationSettings: () => void;
  onUpdateGenie: (next: GenieCoupleState) => void;
  onAddPoints?: (points: number) => void;
  onUpdateDailyRoulette: (next: DailyRouletteState) => void;
  onUpdateNotificationPrefs: (patch: Partial<NotificationPreferences>) => void;
  onUpdateVacationTeaser: (next: VacationTeaserState) => void;
  onUpdateSensateFocus: (next: SensateFocusState) => void;
  onAddJournal: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
}

export const MoreView: React.FC<Props> = ({
  state,
  subTab,
  firebaseUser,
  authReady,
  syncError,
  onChangeSubTab,
  onCreateSecret,
  onRespondSecret,
  onUpdateCountdown,
  onToggleDistanceMode,
  onCompleteChallenge,
  onOfferCoupon,
  onRedeemCoupon,
  onDailyCheckIn,
  onClaimSurprise,
  onSaveStory,
  onDeleteStory,
  onToggleBucketItem,
  onAddBucketItem,
  onAddCustomTrack,
  onUpdateWishlistStatus,
  onAddWishlistItem,
  onToggleFavorite,
  onDismissPermanent,
  onSwapTurn,
  onOpenKamasutraPose,
  onSaveQuiz,
  onAddCheckIn,
  onDeleteCheckIn,
  onSaveRecommendations,
  onAddCalendarEvent,
  onDeleteCalendarEvent,
  onUpdateSpecialDates,
  onUpdateSync,
  onPushAllNow,
  onResetPartnerSlot,
  onRestoreBackup,
  onQuickWipeAll,
  onUpdateBodyMap,
  onTriggerDisguise,
  onSetNotificationsEnabled,
  onOpenNotificationSettings,
  onUpdateGenie,
  onAddPoints,
  onUpdateDailyRoulette,
  onUpdateNotificationPrefs,
  onUpdateVacationTeaser,
  onUpdateSensateFocus,
  onAddJournal,
}) => {
  const effectiveMax = getEffectiveMaxIntensity(state);
  const todayKey = getTodayKey();
  const activeSpecialsToday = detectActiveSpecialOccasions(
    todayKey,
    state.specialDates
  );
  const pendingSecrets = state.secretChallenges.filter(
    (s) => s.status === 'pending' || s.status === 'later'
  ).length;
  const availableCoupons = state.coupons.filter(
    (c) => c.status === 'available' && !state.dismissedIds.includes(c.id)
  ).length;
  const {current: currentTier} = getCurrentRewardTier(state.rewards.points);

  const visibleRoleplaysCount = ROLEPLAY_SCENARIOS.filter(
    (r) => !state.dismissedIds.includes(r.id) && r.intensity <= effectiveMax
  ).length;
  const visibleBucket = state.bucketList.filter(
    (b) => !state.dismissedIds.includes(b.id) && b.intensity <= effectiveMax
  );
  const bucketDone = visibleBucket.filter((b) => b.completed).length;
  const visibleWish = state.wishlist.filter(
    (w) => !state.dismissedIds.includes(w.id) && w.intensity <= effectiveMax
  ).length;

  const pendingGenieWishes = state.genie.wishes.filter(
    (w) => w.status === 'ceruta' || w.status === 'negociere'
  ).length;

  const stage1Cards: {
    id: MoreSubTab;
    title: string;
    subtitle: string;
    meta: string;
    icon: typeof Lock;
    highlight?: boolean;
  }[] = [
    {
      id: 'geniu',
      title: 'Geniul din sticlă',
      subtitle:
        '3 dorințe pe lună în limite stabilite împreună, negociere și termen.',
      meta:
        pendingGenieWishes > 0
          ? `${pendingGenieWishes} în așteptare`
          : `${state.genie.p1Remaining}/${state.genie.p2Remaining} dorințe`,
      icon: Sparkles,
      highlight: pendingGenieWishes > 0,
    },
    {
      id: 'ruletazilei',
      title: 'Ruleta zilei',
      subtitle:
        '3 opțiuni zilnice (liniștită, jucăușă, îndrăzneață) votate discret.',
      meta: state.dailyRoulette.resolution
        ? 'Rezultat confirmat azi'
        : `Zilnic · ${state.dailyRoulette.morningTime || '08:30'}`,
      icon: Clock,
      highlight: Boolean(state.dailyRoulette.resolution),
    },
    {
      id: 'vacanta',
      title: 'Teaser de vacanță',
      subtitle:
        'Indiciu zilnic înainte de plecare, mesaje vocale și pachet de vacanță.',
      meta:
        state.vacationTeaser.trips.length > 0
          ? `${state.vacationTeaser.trips.length} călătorie activă`
          : 'Vacanță, weekend, seară',
      icon: Luggage,
      highlight: state.vacationTeaser.trips.some((t) => t.enabled),
    },
    {
      id: 'secrete',
      title: 'Provocări secrete',
      subtitle: 'Trimite mesaje ascunse pe parcursul zilei pentru diseară.',
      meta:
        pendingSecrets > 0
          ? `${pendingSecrets} nedeschise`
          : '12 idei + personalizat',
      icon: Lock,
      highlight: pendingSecrets > 0,
    },
    {
      id: 'countdown',
      title: 'Countdown de seară',
      subtitle: 'Numărătoare inversă spre ora voastră cu mesaje provocatoare.',
      meta: state.eveningCountdown.enabled
        ? `Activ · ${state.eveningCountdown.targetTime}`
        : 'Oprit acum',
      icon: Clock,
      highlight: state.eveningCountdown.enabled,
    },
    {
      id: 'cupoane',
      title: 'Cuponașe',
      subtitle: '30 de cupoane predefinite + cupoane create de voi.',
      meta: `${availableCoupons} active în portofel`,
      icon: Ticket,
    },
    {
      id: 'recompense',
      title: 'Puncte & Recompense',
      subtitle: 'Titluri de cuplu, praguri și provocări surpriză deblocate.',
      meta: `${state.rewards.points} pct · ${currentTier.title}`,
      icon: Trophy,
    },
    {
      id: 'distanta',
      title: 'Mod la distanță & Chat criptat',
      subtitle:
        'Chat criptat cu mesaje, poze, video și audio + 24 misiuni când sunteți departe.',
      meta: state.distanceMode ? 'Mod departe ACTIV' : 'Chat criptat + misiuni',
      icon: Plane,
      highlight: state.distanceMode,
    },
  ];

  const stage2Cards: {
    id: MoreSubTab;
    title: string;
    subtitle: string;
    meta: string;
    icon: typeof BookOpen;
  }[] = [
    {
      id: 'povesti',
      title: 'Povești erotice AI',
      subtitle:
        'Capitole personalizate cu numele voastre: Continuă, Schimbă direcția, Mai intens.',
      meta: `${state.savedStories.length} salvate offline`,
      icon: BookOpen,
    },
    {
      id: 'roleplay',
      title: 'Scenarii de rol',
      subtitle:
        'Personaje, decor și replici sugerate (profesor, bar, polițist, maseur...).',
      meta: `${visibleRoleplaysCount} scenarii disponibile`,
      icon: Drama,
    },
    {
      id: 'bucket',
      title: 'Bucket list în doi',
      subtitle: 'Lista voastră pe un an cu bife, date și idei proprii.',
      meta: `${bucketDone}/${visibleBucket.length} bifate`,
      icon: ListChecks,
    },
    {
      id: 'playlist',
      title: 'Playlist-uri tematice',
      subtitle:
        'Selecții Romantic, Obraznic, Wild și Relaxare cu linkuri Spotify & YouTube.',
      meta: '4 atmosfere muzicale',
      icon: Music,
    },
    {
      id: 'wishlist',
      title: 'Wishlist comun',
      subtitle:
        'Lenjerie, costume, jucării și accesorii cu notițe și bifă Cumpărat / Încercat.',
      meta: `${visibleWish} idei în listă`,
      icon: ShoppingBag,
    },
    {
      id: 'cartonase',
      title: 'Cartonașe printabile A4',
      subtitle:
        'Generează PDF A4 gata de tăiat cu cupoane, provocări, bilețele ascunse și cod QR.',
      meta: 'PDF A4 · Linii de tăiere',
      icon: Printer,
    },
  ];

  const quizDoneCount =
    Object.keys(state.quiz.p1Answers).length +
    Object.keys(state.quiz.p2Answers).length;

  const stage3Cards: {
    id: MoreSubTab;
    title: string;
    subtitle: string;
    meta: string;
    icon: typeof HelpCircle;
    highlight?: boolean;
  }[] = [
    {
      id: 'chestionar',
      title: 'Chestionar „Ce îți place mie”',
      subtitle:
        '42 întrebări în secret + mod de ghicit cu scor și reacții amuzante.',
      meta: `${quizDoneCount} răspunsuri · ${PREFERENCE_QUIZ_QUESTIONS.length} întrebări`,
      icon: HelpCircle,
    },
    {
      id: 'checkin',
      title: 'Check-in după seară',
      subtitle:
        'Notă 1-5 și ce repetăm / schimbăm — alimentează recomandările AI.',
      meta: `${state.afterCheckIns.length} check-in-uri`,
      icon: MessageSquareHeart,
    },
    {
      id: 'pentruvoi',
      title: 'Pentru voi (AI)',
      subtitle:
        'Recomandări inteligente din favorite, istoric, check-in și Fantasy Match.',
      meta: `${state.smartRecommendations.length} propuneri active`,
      icon: Sparkles,
      highlight: state.smartRecommendations.length > 0,
    },
    {
      id: 'calendar',
      title: 'Calendar al intimității',
      subtitle:
        'Planificați seri speciale, activați amintiri și primiți idei automate.',
      meta: `${state.calendarEvents.length} seri planificate`,
      icon: CalendarIcon,
    },
    {
      id: 'speciale',
      title: 'Momente speciale',
      subtitle:
        'Aniversări, Sf. Valentin, Dragobete, Revelion, vacanțe și zile de naștere.',
      meta:
        activeSpecialsToday.length > 0
          ? 'Activ azi!'
          : 'Auto-activare pe date',
      icon: Gift,
      highlight: activeSpecialsToday.length > 0,
    },
    {
      id: 'bodymap',
      title: 'Harta Corpului',
      subtitle:
        'Marchează în secret zonele preferate și tipul de atingere. Heatmap după completarea ambilor.',
      meta:
        state.bodyMap.p1.completed && state.bodyMap.p2.completed
          ? 'Amândoi completat ✓'
          : `${(state.bodyMap.p1.completed ? 1 : 0) + (state.bodyMap.p2.completed ? 1 : 0)}/2 hărți`,
      icon: UserCheck,
      highlight: Boolean(
        state.bodyMap.p1.completed && state.bodyMap.p2.completed
      ),
    },
    {
      id: 'massage',
      title: 'Ghid de Masaj',
      subtitle:
        'Etape cronometrate adaptate după Harta Corpului, Mod Masaj nocturn, muzică și siguranță.',
      meta: '10 / 20 / 30 / 60 min',
      icon: HeartHandshake,
    },
    ...(!state.dismissedIds.includes('sensate-focus-program')
      ? [
          {
            id: 'sensate' as MoreSubTab,
            title: 'Atingere conștientă (Sensate)',
            subtitle:
              'Program ghidat în 5 etape fără presiunea orgasmului, cu cronometru pe ture.',
            meta: `Etapa ${state.sensateFocus.currentStage}/5 · ${state.sensateFocus.totalWeeks} săpt.`,
            icon: HeartHandshake,
            highlight: state.sensateFocus.configured && !state.sensateFocus.paused,
          },
        ]
      : []),
  ];

  const stage4Cards: {
    id: MoreSubTab;
    title: string;
    subtitle: string;
    meta: string;
    icon: typeof ShieldCheck;
    highlight?: boolean;
  }[] = [
    {
      id: 'confident',
      title: 'Confident AI Separat',
      subtitle:
        'Fiecare partener vorbește separat cu AI-ul despre dorințe, fantezii și sfaturi — 100% privat, fără să știe celălalt.',
      meta: 'Izolat · Opțiune PIN',
      icon: Bot,
      highlight: true,
    },
    {
      id: 'vault',
      title: 'Seif Privat Poze & Video',
      subtitle:
        'Criptat AES-256 cu PIN separat, auto-blocare 30s și sincronizare E2EE pentru „Pentru amândoi”.',
      meta: state.sync.enabled ? 'E2EE Sincronizat' : 'Criptat AES-256',
      icon: ImageIcon,
    },
    {
      id: 'sincronizare',
      title: 'Sincronizare, Backup & Ștergere',
      subtitle:
        'Asociază două telefoane în timp real, exportă backup criptat cu parolă sau șterge tot rapid.',
      meta:
        state.sync.enabled && state.sync.pairCode
          ? `Sincronizat · ${state.sync.pairCode}`
          : 'Backup AES-256 & Cloud',
      icon: ShieldCheck,
      highlight: Boolean(state.sync.enabled && state.sync.pairCode),
    },
  ];

  if (subTab === 'overview') {
    return (
      <div className="space-y-7">
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold text-white">
              Mai mult pentru Noi Doi
            </h1>
            <p className="text-xs text-rose-200/70 mt-1">
              Jocuri, surprize, povești, comunicare și sincronizare · Limită activă: Nivel{' '}
              {effectiveMax}/5.
            </p>
          </div>
          <div className="text-xs font-mono-nums text-[#FDE68A] shrink-0">
            {state.rewards.points} puncte · {currentTier.title}
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-white px-1">
            Joc și surprize
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {stage1Cards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onChangeSubTab(card.id)}
                  className={`min-h-[124px] rounded-3xl border p-5 text-left flex flex-col justify-between gap-3 active:scale-[0.98] transition-all ${
                    card.highlight
                      ? 'border-[#E11D48]/50 bg-gradient-to-br from-[#230B14] to-[#12090D]'
                      : 'border-white/10 bg-[#12090D] hover:bg-[#190B12]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="w-10 h-10 rounded-xl bg-[#E11D48]/15 border border-[#E11D48]/30 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#E11D48]" />
                    </div>
                    <span className="text-[11px] font-medium text-[#D4AF37]">
                      {card.meta}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs text-rose-200/70 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-white px-1">
            Conținut și scenarii
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {stage2Cards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onChangeSubTab(card.id)}
                  className="min-h-[124px] rounded-3xl border border-white/10 bg-[#12090D] hover:bg-[#190B12] p-5 text-left flex flex-col justify-between gap-3 active:scale-[0.98] transition-all"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#D4AF37]" />
                    </div>
                    <span className="text-[11px] font-medium text-[#D4AF37]">
                      {card.meta}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs text-rose-200/70 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-white px-1">
            Conectare și comunicare
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {stage3Cards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onChangeSubTab(card.id)}
                  className={`min-h-[124px] rounded-3xl border p-5 text-left flex flex-col justify-between gap-3 active:scale-[0.98] transition-all ${
                    card.highlight
                      ? 'border-[#E11D48]/50 bg-gradient-to-br from-[#230B14] to-[#12090D]'
                      : 'border-white/10 bg-[#12090D] hover:bg-[#190B12]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="w-10 h-10 rounded-xl bg-[#E11D48]/15 border border-[#E11D48]/30 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#FB7185]" />
                    </div>
                    <span className="text-[11px] font-medium text-[#FDE68A]">
                      {card.meta}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs text-rose-200/70 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-white px-1">
            Siguranță și sincronizare
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {stage4Cards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onChangeSubTab(card.id)}
                  className={`min-h-[116px] rounded-3xl border p-5 text-left flex flex-col justify-between gap-3 active:scale-[0.98] transition-all ${
                    card.highlight
                      ? 'border-emerald-500/40 bg-gradient-to-br from-[#0F1F18] to-[#12090D]'
                      : 'border-white/10 bg-[#12090D] hover:bg-[#190B12]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#FDE68A]" />
                    </div>
                    <span className="text-[11px] font-medium text-[#FDE68A]">
                      {card.meta}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs text-rose-200/70 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onChangeSubTab('overview')}
          className="min-h-[44px] px-3.5 rounded-xl border border-white/10 bg-[#12090D] text-xs font-medium text-rose-100 flex items-center gap-1.5 hover:bg-[#1B0C13]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Înapoi la Mai mult</span>
        </button>

        <span className="text-xs text-[#D4AF37]">
          Limită comună: Nivel {effectiveMax}/5
        </span>
      </div>

      {subTab === 'geniu' && (
        <GenieLampView
          state={state}
          onUpdateGenie={onUpdateGenie}
          onDismissPermanent={onDismissPermanent}
          onAddPoints={onAddPoints}
        />
      )}

      {subTab === 'ruletazilei' && (
        <DailyRouletteView
          state={state}
          onUpdateDailyRoulette={onUpdateDailyRoulette}
          onUpdateNotificationPrefs={onUpdateNotificationPrefs}
          onCompleteChallenge={onCompleteChallenge}
          onDismissPermanent={onDismissPermanent}
        />
      )}

      {subTab === 'vacanta' && (
        <VacationTeaserView
          state={state}
          onUpdateVacationTeaser={onUpdateVacationTeaser}
          onCompleteChallenge={onCompleteChallenge}
          onDismissPermanent={onDismissPermanent}
        />
      )}

      {subTab === 'cartonase' && (
        <PrintableCardsView
          state={state}
          onDismissPermanent={onDismissPermanent}
        />
      )}

      {subTab === 'secrete' && (
        <SecretChallengesPanel
          state={state}
          onCreateSecret={onCreateSecret}
          onRespondSecret={onRespondSecret}
          onOpenNotificationSettings={onOpenNotificationSettings}
          onEnableNotifications={() => onSetNotificationsEnabled(true)}
        />
      )}

      {subTab === 'countdown' && (
        <CountdownAndDistancePanel
          state={state}
          mode="countdown"
          onUpdateCountdown={onUpdateCountdown}
          onToggleDistanceMode={onToggleDistanceMode}
          onCompleteDistanceChallenge={onCompleteChallenge}
          onToggleFavorite={onToggleFavorite}
          onDismissPermanent={onDismissPermanent}
          onSwapTurn={onSwapTurn}
        />
      )}

      {subTab === 'distanta' && (
        <CountdownAndDistancePanel
          state={state}
          mode="distance"
          firebaseUser={firebaseUser}
          authReady={authReady}
          onOpenSync={() => onChangeSubTab('sincronizare')}
          onUpdateCountdown={onUpdateCountdown}
          onToggleDistanceMode={onToggleDistanceMode}
          onCompleteDistanceChallenge={onCompleteChallenge}
          onToggleFavorite={onToggleFavorite}
          onDismissPermanent={onDismissPermanent}
          onSwapTurn={onSwapTurn}
        />
      )}

      {subTab === 'cupoane' && (
        <CouponsAndRewardsPanel
          state={state}
          mode="coupons"
          onOfferCoupon={onOfferCoupon}
          onRedeemCoupon={onRedeemCoupon}
          onDismissPermanent={onDismissPermanent}
          onDailyCheckIn={onDailyCheckIn}
          onClaimSurprise={onClaimSurprise}
        />
      )}

      {subTab === 'recompense' && (
        <CouponsAndRewardsPanel
          state={state}
          mode="rewards"
          onOfferCoupon={onOfferCoupon}
          onRedeemCoupon={onRedeemCoupon}
          onDismissPermanent={onDismissPermanent}
          onDailyCheckIn={onDailyCheckIn}
          onClaimSurprise={onClaimSurprise}
        />
      )}

      {subTab === 'povesti' && (
        <StoriesAIView
          state={state}
          onSaveStory={onSaveStory}
          onDeleteStory={onDeleteStory}
        />
      )}

      {subTab === 'roleplay' && (
        <RoleplayView
          state={state}
          onCompleteRoleplay={onCompleteChallenge}
          onDismissPermanent={onDismissPermanent}
          onSwapTurn={onSwapTurn}
        />
      )}

      {(subTab === 'bucket' ||
        subTab === 'playlist' ||
        subTab === 'wishlist') && (
        <LifestyleExtrasView
          state={state}
          mode={subTab === 'playlist' ? 'playlists' : subTab}
          onToggleBucketItem={onToggleBucketItem}
          onAddBucketItem={onAddBucketItem}
          onAddCustomTrack={onAddCustomTrack}
          onUpdateWishlistStatus={onUpdateWishlistStatus}
          onAddWishlistItem={onAddWishlistItem}
          onDismissPermanent={onDismissPermanent}
        />
      )}

      {(subTab === 'chestionar' || subTab === 'checkin') && (
        <QuizCheckInPanel
          state={state}
          mode={subTab === 'chestionar' ? 'quiz' : 'checkin'}
          onSaveQuiz={onSaveQuiz}
          onDismissPermanent={onDismissPermanent}
          onAddCheckIn={onAddCheckIn}
          onDeleteCheckIn={onDeleteCheckIn}
        />
      )}

      {subTab === 'pentruvoi' && (
        <SmartForYouPanel
          state={state}
          onSaveRecommendations={onSaveRecommendations}
          onCompleteChallenge={onCompleteChallenge}
          onToggleFavorite={onToggleFavorite}
          onDismissPermanent={onDismissPermanent}
          onOpenKamasutraPose={onOpenKamasutraPose}
        />
      )}

      {(subTab === 'calendar' || subTab === 'speciale') && (
        <CalendarSpecialPanel
          state={state}
          mode={subTab === 'calendar' ? 'calendar' : 'special'}
          onAddCalendarEvent={onAddCalendarEvent}
          onDeleteCalendarEvent={onDeleteCalendarEvent}
          onUpdateSpecialDates={onUpdateSpecialDates}
          onCompleteChallenge={onCompleteChallenge}
          onToggleFavorite={onToggleFavorite}
          onDismissPermanent={onDismissPermanent}
          onOpenKamasutraPose={onOpenKamasutraPose}
        />
      )}

      {subTab === 'bodymap' && (
        <BodyMapView state={state} onUpdateBodyMap={onUpdateBodyMap} />
      )}

      {subTab === 'massage' && (
        <MassageGuideView state={state} onSwapTurn={onSwapTurn} />
      )}

      {subTab === 'sensate' && (
        <SensateFocusView
          state={state}
          onUpdateSensateFocus={onUpdateSensateFocus}
          onAddJournal={onAddJournal}
          onDismissPermanent={onDismissPermanent}
          onBackOverview={() => onChangeSubTab('overview')}
        />
      )}

      {subTab === 'confident' && <PrivateAICoachView state={state} />}

      {subTab === 'vault' && (
        <MediaVaultView
          appPinCode={state.settings.pinCode}
          appPinEnabled={state.settings.pinEnabled}
          onTriggerDisguise={onTriggerDisguise}
          pairCode={state.sync.pairCode}
          isPaired={Boolean(
            authReady && firebaseUser && state.sync.enabled && state.sync.pairCode
          )}
          partnerSlot={state.sync.partnerSlot}
          partnerPushSub={
            state.pushSubs?.[state.sync.partnerSlot === 0 ? 'p2' : 'p1']
          }
        />
      )}

      {subTab === 'sincronizare' && (
        <SyncAndSecurityPanel
          state={state}
          firebaseUser={firebaseUser}
          authReady={authReady}
          syncError={syncError}
          onUpdateSync={onUpdateSync}
          onPushAllNow={onPushAllNow}
          onResetPartnerSlot={onResetPartnerSlot}
          onRestoreBackup={onRestoreBackup}
          onQuickWipeAll={onQuickWipeAll}
          onSetNotificationsEnabled={onSetNotificationsEnabled}
          onOpenNotificationSettings={onOpenNotificationSettings}
        />
      )}
    </div>
  );
};
