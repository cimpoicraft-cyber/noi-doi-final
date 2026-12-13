export type CategoryId =
  | 'dirty-talk'
  | 'preludiu'
  | 'pozitii'
  | 'roleplay'
  | 'dominare'
  | 'senzorial'
  | 'locuri-riscante'
  | 'zaruri-pedepse'
  | 'adevar-provocare'
  | 'seara-weekend';

export type IntensityLevel = 1 | 2 | 3 | 4 | 5;

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  tone: string;
}

export interface Challenge {
  id: string;
  category: CategoryId;
  intensity: IntensityLevel;
  title: string;
  description: string; // Supports {active} and {target} placeholders
  ruleOrTimer?: string;
  durationSeconds?: number;
  kamasutraPoseId?: string;
  isAI?: boolean;
  createdAt?: string;
}

export type FantasyChoice = 'da' | 'poate' | 'nu';

export interface FantasyItem {
  id: string;
  title: string;
  description: string;
  intensity: IntensityLevel;
  group: string;
}

export interface FantasyCombo {
  title: string;
  scenario: string;
  rule: string;
  usedFantasies: string[];
}

export interface HistoryEntry {
  id: string;
  challengeId: string;
  title: string;
  description: string;
  category: CategoryId;
  intensity: IntensityLevel;
  activePartner: string;
  targetPartner: string;
  completedAt: string;
  status: 'completed' | 'skipped' | 'later';
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  content: string;
  rating: number; // 1 to 5 flames
  tags: string[];
  author: string;
}

export interface PartnerProfile {
  name: string;
  maxIntensity: IntensityLevel;
  preferences: string;
  gender?: 'male' | 'female';
}

export type NotificationTypeKey =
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

export interface NotificationPreferences {
  discreetMode: boolean;
  discreetAlias: string;
  discreetIcon: 'notes' | 'brand';
  quietHoursEnabled: boolean;
  quietStart: string; // HH:MM
  quietEnd: string; // HH:MM
  dailyChallengeTime: string; // HH:MM
  dailyRouletteTime?: string; // HH:MM
  vacationTeaserTime?: string; // HH:MM
  calendarLeadMinutes: number;
  checkInDelayMinutes: number;
  timezone: string;
  types: Record<NotificationTypeKey, boolean>;
}

export interface AppSettings {
  pinEnabled: boolean;
  pinCode: string;
  biometricEnabled: boolean;
  biometricCredentialId?: string;
  safeword: string;
  disguiseMode: boolean;
  hasSeenWelcome: boolean;
  notificationsEnabled?: boolean;
  notifications?: NotificationPreferences;
}

export interface SecretChallenge {
  id: string;
  fromPartnerIndex: 0 | 1;
  toPartnerIndex: 0 | 1;
  teaserMessage: string;
  title: string;
  description: string;
  intensity: IntensityLevel;
  status: 'pending' | 'accepted' | 'later' | 'dismissed';
  createdAt: string;
  presetId?: string;
}

export interface EveningCountdown {
  enabled: boolean;
  targetTime: string; // HH:MM
  targetTimestamp: number;
  customNote?: string;
}

export interface CoupleCoupon {
  id: string;
  presetId?: string;
  title: string;
  description: string;
  intensity: IntensityLevel;
  fromPartnerIndex: 0 | 1;
  toPartnerIndex: 0 | 1;
  status: 'available' | 'redeemed';
  createdAt: string;
  redeemedAt?: string;
  isCustom?: boolean;
}

export interface RewardState {
  points: number;
  lastDailyCheckInDate: string;
  claimedSurpriseIds: string[];
}

export interface StoryChapter {
  chapterNumber: number;
  title: string;
  content: string;
  intensity: IntensityLevel;
  directionNote?: string;
}

export interface EroticStory {
  id: string;
  title: string;
  setting: string;
  scenario: string;
  initiator: string;
  intensity: IntensityLevel;
  chapters: StoryChapter[];
  createdAt: string;
  updatedAt: string;
}

export interface BucketListItem {
  id: string;
  title: string;
  description: string;
  intensity: IntensityLevel;
  completed: boolean;
  completedDate?: string;
  note?: string;
  isCustom?: boolean;
}

export type WishlistCategory =
  | 'lenjerie'
  | 'costume'
  | 'jucarii'
  | 'accesorii';

export interface WishlistItem {
  id: string;
  category: WishlistCategory;
  title: string;
  description: string;
  intensity: IntensityLevel;
  note: string;
  addedBy: string;
  status: 'dorim' | 'cumparat' | 'incercat';
  updatedAt?: string;
  isCustom?: boolean;
}

export type PlaylistMood = 'romantic' | 'obraznic' | 'wild' | 'relaxare';

export interface CustomPlaylistTrack {
  id: string;
  mood: PlaylistMood;
  artist: string;
  title: string;
}

export interface QuizQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
  intensity: IntensityLevel;
  hotReaction: string;
}

export interface QuizState {
  p1Answers: Record<string, string>;
  p2Answers: Record<string, string>;
  p1GuessesForP2: Record<string, string>;
  p2GuessesForP1: Record<string, string>;
}

export interface AfterCheckIn {
  id: string;
  date: string;
  author: string;
  rating: number; // 1..5
  likedMost: string;
  repeatNext: string;
  changeNext: string;
}

export interface SmartRecommendation {
  id: string;
  title: string;
  description: string;
  reason: string;
  category: CategoryId;
  intensity: IntensityLevel;
  ruleOrTimer?: string;
  durationSeconds?: number;
  createdAt: string;
}

export interface CalendarEveningEvent {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  title: string;
  note: string;
  suggestedIdea: string;
  intensity: IntensityLevel;
  reminderEnabled: boolean;
}

export interface SpecialDatesConfig {
  anniversary: string;
  p1Birthday: string;
  p2Birthday: string;
}

export interface SyncConfig {
  pairCode: string;
  role: 'owner' | 'partner' | '';
  partnerSlot: 0 | 1;
  enabled: boolean;
  lastSyncedAt: string;
}

export type NeverCategoryId =
  | 'locuri'
  | 'pozitii'
  | 'roleplay'
  | 'dirty-talk'
  | 'jucarii'
  | 'indraznete'
  | 'trecut-fantezii';

export type NeverAnswer = 'facut' | 'nu' | 'vreau' | 'prefer_nu';

export interface NeverStatement {
  id: string;
  category: NeverCategoryId;
  intensity: IntensityLevel;
  text: string;
  isCustom?: boolean;
  isAI?: boolean;
}

export interface NeverHaveIEverState {
  customStatements: NeverStatement[];
  dismissedIds: string[];
  p1Answers: Record<string, NeverAnswer>;
  p2Answers: Record<string, NeverAnswer>;
}

export type BodySilhouette = 'female' | 'male';

export type BodyZoneRating = 'ador' | 'place' | 'neutru' | 'evit';

export interface BodyZoneMarking {
  rating: BodyZoneRating;
  touches: string[];
  note: string;
}

export interface BodyMapHistoryEntry {
  id: string;
  timestamp: string;
  summary: string;
}

export interface PartnerBodyMap {
  silhouette: BodySilhouette;
  completed: boolean;
  updatedAt: string;
  zones: Record<string, BodyZoneMarking>;
  history: BodyMapHistoryEntry[];
}

export interface BodyMapState {
  p1: PartnerBodyMap;
  p2: PartnerBodyMap;
}

export type BoardTileKind =
  | 'start'
  | 'question'
  | 'challenge'
  | 'kamasutra'
  | 'massage'
  | 'roleplay'
  | 'never'
  | 'bonus'
  | 'finale';

export interface BoardCardData {
  tileIndex: number;
  level: 1 | 2 | 3;
  kind: BoardTileKind;
  title: string;
  prompt: string;
  questionCategory?: string;
  questionOptions?: string[];
  followUpId?: string;
  followUpTitle?: string;
  followUpAction?: string;
  durationSeconds?: number;
  kamasutraPoseId?: string;
  intensity: IntensityLevel;
}

export interface BoardGameState {
  phase: 'title' | 'playing' | 'finished';
  boardLength: 24 | 36;
  positions: [number, number];
  scores: [number, number];
  turnIndex: 0 | 1;
  lastRoll: number | null;
  turnsPlayed: number;
  questionsAnswered: number;
  stage: 'idle' | 'question' | 'followup' | 'action' | 'finale';
  selectedAnswer: string;
  customAnswerNote: string;
  activeCard: BoardCardData | null;
  usedPromptIds: string[];
  visitedTileKinds?: BoardTileKind[];
  updatedAtMs: number;
}

export interface PushSubscriptionData {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
  updatedAtMs?: number;
}

export type GenieCategoryId =
  | 'masaj'
  | 'rol'
  | 'loc'
  | 'tip-seara'
  | 'sarcina'
  | 'senzorial';

export type GenieWishStatus =
  | 'ceruta'
  | 'negociere'
  | 'acceptata'
  | 'refuzata'
  | 'indeplinita';

export interface GenieWishNegotiationStep {
  byPartnerIndex: 0 | 1;
  text: string;
  createdAt: string;
}

export interface GenieWish {
  id: string;
  monthKey: string;
  fromPartnerIndex: 0 | 1;
  toPartnerIndex: 0 | 1;
  category: GenieCategoryId;
  title: string;
  description: string;
  intensity: IntensityLevel;
  deadlineDays: number;
  expiresAt: string;
  status: GenieWishStatus;
  negotiationSteps: GenieWishNegotiationStep[];
  rating?: number; // 1..5
  createdAt: string;
  acceptedAt?: string;
  completedAt?: string;
}

export interface GenieBoundaries {
  configured: boolean;
  allowedCategories: GenieCategoryId[];
  maxIntensity: IntensityLevel;
  excludedItems: string[];
  allowRollover: boolean;
  soundEnabled: boolean;
}

export interface GenieCoupleState {
  boundaries: GenieBoundaries;
  monthKey: string;
  p1Remaining: number;
  p2Remaining: number;
  p1RolledFromPrev: number;
  p2RolledFromPrev: number;
  wishes: GenieWish[];
}

export type RouletteMoodChoice = 'linistita' | 'jucausa' | 'indrazneata';
export type RouletteVoteValue = RouletteMoodChoice | 'nu_azi';

export interface DailyRouletteOption {
  tier: RouletteMoodChoice;
  label: string;
  title: string;
  description: string;
  intensity: IntensityLevel;
}

export interface DailyRouletteResolution {
  kind: 'match' | 'compromise' | 'nu_azi';
  chosenTier?: RouletteMoodChoice;
  title: string;
  description: string;
  note: string;
  resolvedAt: string;
}

export interface DailyRouletteState {
  enabled: boolean;
  morningTime: string; // HH:MM
  anonymousVotes: boolean;
  todayDate: string; // YYYY-MM-DD
  options: DailyRouletteOption[];
  votes: {
    p1?: RouletteVoteValue;
    p2?: RouletteVoteValue;
  };
  resolution?: DailyRouletteResolution | null;
  history: Array<{
    date: string;
    title: string;
    kind: 'match' | 'compromise' | 'nu_azi';
  }>;
}

export type VacationTripKind = 'vacanta' | 'weekend' | 'seara';

export interface VacationDailyTeaser {
  dayOffset: number; // e.g. -7..-1, 0 = departure day
  unlockDate: string; // YYYY-MM-DD
  kind: 'indiciu' | 'provocare' | 'promisiune';
  title: string;
  text: string;
  intensity: IntensityLevel;
}

export interface VacationCustomTeaser {
  id: string;
  fromPartnerIndex: 0 | 1;
  toPartnerIndex: 0 | 1;
  unlockDate: string; // YYYY-MM-DD
  message: string;
  audioDataUrl?: string; // stored encrypted locally or shared if short
  createdAt: string;
}

export interface VacationPackingItem {
  id: string;
  category: 'lenjerie' | 'ulei' | 'jucarii' | 'haine' | 'muzica';
  label: string;
  checked: boolean;
}

export interface VacationTrip {
  id: string;
  kind: VacationTripKind;
  destination: string;
  accommodation: string;
  departureDate: string; // YYYY-MM-DD
  teaserDays: number; // 7..10 for vacanta, 2..3 for weekend, 1 for seara
  enabled: boolean;
  createdAt: string;
  dailyTeasers: VacationDailyTeaser[];
  customPartnerTeasers: VacationCustomTeaser[];
  packingChecklist: VacationPackingItem[];
  plannedEvenings: Array<{
    dayLabel: string;
    title: string;
    description: string;
  }>;
  locationChallenges: Array<{
    title: string;
    description: string;
    intensity: IntensityLevel;
  }>;
}

export interface VacationTeaserState {
  trips: VacationTrip[];
}

export type TasteThemeId =
  | 'dulce'
  | 'exotic'
  | 'picant'
  | 'rece-cald'
  | 'intima';

export interface TasteTestProfile {
  p1Allergies: string[];
  p2Allergies: string[];
  p1AvoidedFoods: string[];
  p2AvoidedFoods: string[];
  includeSexualIntimate?: boolean;
  lastCompletedAt?: string;
}

export interface SensateSessionLog {
  id: string;
  stage: 1 | 2 | 3 | 4 | 5;
  sessionNumber: number;
  date: string;
  durationMinutes: number;
  giverIndex: 0 | 1;
  sharedNote?: string;
}

export interface SensateFocusState {
  configured: boolean;
  totalWeeks: 4 | 5 | 6;
  sessionsPerWeek: 2 | 3;
  currentStage: 1 | 2 | 3 | 4 | 5;
  paused: boolean;
  stageConfirmations: Record<string, {p1: boolean; p2: boolean}>;
  completedSessions: SensateSessionLog[];
}

export interface AppState {
  partners: [PartnerProfile, PartnerProfile];
  activePartnerIndex: 0 | 1;
  currentTurnCount: number;
  sessionsCount: number;
  lastSessionDate: string;
  dailyChallengeId: string;
  dailyChallengeDate: string;
  dailyChallengeStatus: 'pending' | 'accepted' | 'later';
  dismissedIds: string[];
  laterIds: string[];
  favoriteIds: string[];
  customAIChallenges: Challenge[];
  history: HistoryEntry[];
  journal: JournalEntry[];
  fantasyVotes: {
    p1: Record<string, FantasyChoice>;
    p2: Record<string, FantasyChoice>;
  };
  savedCombos: FantasyCombo[];
  settings: AppSettings;
  // Etapa 1 & Etapa 2 extensions
  distanceMode: boolean;
  secretChallenges: SecretChallenge[];
  eveningCountdown: EveningCountdown;
  coupons: CoupleCoupon[];
  rewards: RewardState;
  savedStories: EroticStory[];
  bucketList: BucketListItem[];
  wishlist: WishlistItem[];
  customTracks: CustomPlaylistTrack[];
  // Etapa 3 & Etapa 4 extensions
  quiz: QuizState;
  afterCheckIns: AfterCheckIn[];
  smartRecommendations: SmartRecommendation[];
  calendarEvents: CalendarEveningEvent[];
  specialDates: SpecialDatesConfig;
  sync: SyncConfig;
  // Noi Doi — extensii noi
  neverHaveIEver: NeverHaveIEverState;
  bodyMap: BodyMapState;
  boardGame: BoardGameState;
  // Cele 6 funcții noi
  genie: GenieCoupleState;
  dailyRoulette: DailyRouletteState;
  vacationTeaser: VacationTeaserState;
  tasteTest: TasteTestProfile;
  sensateFocus: SensateFocusState;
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
}

export type NavTab =
  | 'acasa'
  | 'joaca'
  | 'fantezii'
  | 'maimult'
  | 'jurnal'
  | 'setari';

