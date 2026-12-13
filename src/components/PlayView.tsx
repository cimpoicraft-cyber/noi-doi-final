import React, {useEffect, useMemo, useState} from 'react';
import {
  Check,
  Clock,
  Crown,
  Dices,
  Flame,
  Gamepad2,
  Heart,
  HelpCircle,
  Loader2,
  Pause,
  Play,
  RotateCw,
  Shuffle,
  Sparkles,
  Thermometer,
  Utensils,
  Volume2,
  WifiOff,
} from 'lucide-react';
import {motion} from 'motion/react';
import {CATEGORIES, CATEGORY_MAP, INTENSITY_LABELS} from '../data/categories';
import {
  formatChallengeText,
  getPoseForChallenge,
  getRecommendedPoseForChallenge,
} from '../data/challenges';
import {
  getKamasutraPoseById,
  KAMASUTRA_POSES,
  KamasutraPose,
  pickKamasutraPose,
} from '../data/kamasutra';
import {
  COMMAND_EVENING_CHALLENGES,
  DICE_MISSIONS,
  KAMASUTRA_WHEEL_WEDGES,
  ROULETTE_ACTIONS,
  ROULETTE_DURATIONS,
  ROULETTE_TWISTS,
  ROULETTE_ZONES,
  WHEEL_WEDGES,
  WheelWedge,
} from '../data/roulette';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {
  inferPartnerGender,
  isPromptCompatibleWithTargetGender,
} from '../lib/gender';
import {playTimerCompleteSound, unlockAudio} from '../lib/sound';
import {getAllChallenges, getEffectiveMaxIntensity} from '../lib/storage';
import {
  AppState,
  BoardGameState,
  BucketListItem,
  CategoryId,
  Challenge,
  IntensityLevel,
  JournalEntry,
  NeverAnswer,
  NeverStatement,
  TasteTestProfile,
} from '../types';
import {BoardGameView} from './BoardGameView';
import {ChallengeCard} from './ChallengeCard';
import {HeatMeterGameView} from './HeatMeterGameView';
import {KamasutraArtwork, PoseThumbSvg} from './KamasutraArtwork';
import {KamasutraView} from './KamasutraView';
import {NeverHaveIEverView} from './NeverHaveIEverView';
import {RouletteWheel} from './RouletteWheel';
import {TasteTestView} from './TasteTestView';

export type PlaySubMode =
  | 'tabla'
  | 'heat'
  | 'deck'
  | 'kamasutra'
  | 'ruleta'
  | 'comenzi'
  | 'never'
  | 'gusturi'
  | 'ai';

interface Props {
  state: AppState;
  subMode: PlaySubMode;
  onChangeSubMode: (mode: PlaySubMode) => void;
  focusedChallenge: Challenge | null;
  focusedPoseId?: string | null;
  onClearFocused: () => void;
  onOpenKamasutraPose: (poseId: string) => void;
  onCompleteChallenge: (challenge: Challenge) => void;
  onToggleFavorite: (id: string) => void;
  onDismissPermanent: (id: string) => void;
  onSaveLater: (id: string) => void;
  onSaveAIChallenges: (challenges: Challenge[]) => void;
  onSwapTurn: () => void;
  onNeverAnswer: (
    partnerKey: 'p1' | 'p2',
    statementId: string,
    answer: NeverAnswer
  ) => void;
  onNeverDismiss: (statementId: string) => void;
  onNeverAddCustom: (statements: NeverStatement[]) => void;
  onAddToBucketList: (item: Omit<BucketListItem, 'id' | 'completed'>) => void;
  onConvertNeverToChallenge: (challenge: Challenge, launchNow?: boolean) => void;
  onUpdateBoardGame: (next: BoardGameState) => void;
  onUpdatePartnerGender?: (idx: 0 | 1, gender: 'male' | 'female') => void;
  onUpdateTasteProfile: (next: TasteTestProfile) => void;
  onAddJournal: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onAddPoints?: (points: number) => void;
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const DieFace: React.FC<{value: number; rolling: boolean}> = ({
  value,
  rolling,
}) => {
  const pips = PIP_POSITIONS[value] ?? [4];
  return (
    <motion.div
      animate={
        rolling
          ? {rotate: [0, -18, 22, -12, 0], scale: [1, 1.08, 0.94, 1]}
          : {rotate: 0, scale: 1}
      }
      transition={{duration: 0.45}}
      className="w-20 h-20 rounded-2xl border border-[#D4AF37]/50 bg-gradient-to-br from-[#240B15] to-[#12070B] p-3 grid grid-cols-3 grid-rows-3 gap-1 shadow-lg"
    >
      {Array.from({length: 9}).map((_, idx) => (
        <div key={idx} className="flex items-center justify-center">
          {pips.includes(idx) && (
            <span className="w-2.5 h-2.5 rounded-full bg-[#FDE68A] shadow-[0_0_6px_rgba(253,230,138,0.65)]" />
          )}
        </div>
      ))}
    </motion.div>
  );
};

export const PlayView: React.FC<Props> = ({
  state,
  subMode,
  onChangeSubMode,
  focusedChallenge,
  focusedPoseId,
  onClearFocused,
  onOpenKamasutraPose,
  onCompleteChallenge,
  onToggleFavorite,
  onDismissPermanent,
  onSaveLater,
  onSaveAIChallenges,
  onSwapTurn,
  onNeverAnswer,
  onNeverDismiss,
  onNeverAddCustom,
  onAddToBucketList,
  onConvertNeverToChallenge,
  onUpdateBoardGame,
  onUpdatePartnerGender,
  onUpdateTasteProfile,
  onAddJournal,
  onAddPoints,
}) => {
  const isOnline = useOnlineStatus();
  const effectiveMax = getEffectiveMaxIntensity(state);
  const activePartner = state.partners[state.activePartnerIndex];
  const targetIdx: 0 | 1 = state.activePartnerIndex === 0 ? 1 : 0;
  const targetPartner = state.partners[targetIdx];
  const activeGender = inferPartnerGender(
    activePartner,
    state.activePartnerIndex,
    state.partners
  );
  const targetGender = inferPartnerGender(
    targetPartner,
    targetIdx,
    state.partners
  );
  const allChallenges = getAllChallenges(state);

  // Deck state
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>(
    'all'
  );
  const [maxLevelFilter, setMaxLevelFilter] = useState<number>(effectiveMax);
  const [respectCoupleCap, setRespectCoupleCap] = useState(true);
  const [currentDeckChallenge, setCurrentDeckChallenge] =
    useState<Challenge | null>(focusedChallenge);

  useEffect(() => {
    setMaxLevelFilter(effectiveMax);
  }, [effectiveMax]);

  useEffect(() => {
    if (focusedChallenge) {
      setCurrentDeckChallenge(focusedChallenge);
    }
  }, [focusedChallenge]);

  const filteredPool = useMemo(() => {
    const cap = respectCoupleCap
      ? Math.min(effectiveMax, maxLevelFilter)
      : maxLevelFilter;
    return allChallenges.filter(
      (c) =>
        !state.dismissedIds.includes(c.id) &&
        (selectedCategory === 'all' || c.category === selectedCategory) &&
        c.intensity <= cap &&
        isPromptCompatibleWithTargetGender(
          `${c.title} ${c.description}`,
          targetGender,
          activeGender
        )
    );
  }, [
    allChallenges,
    state.dismissedIds,
    selectedCategory,
    respectCoupleCap,
    effectiveMax,
    maxLevelFilter,
    targetGender,
    activeGender,
  ]);

  const drawRandomChallenge = (excludeId?: string) => {
    onClearFocused();
    if (filteredPool.length === 0) {
      setCurrentDeckChallenge(null);
      return;
    }
    const candidates =
      filteredPool.length > 1 && excludeId
        ? filteredPool.filter((c) => c.id !== excludeId)
        : filteredPool;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    setCurrentDeckChallenge(pick);
  };

  useEffect(() => {
    if (filteredPool.length === 0) return;
    const incompatible =
      currentDeckChallenge &&
      !isPromptCompatibleWithTargetGender(
        `${currentDeckChallenge.title} ${currentDeckChallenge.description}`,
        targetGender,
        activeGender
      );
    if (!currentDeckChallenge || incompatible) {
      setCurrentDeckChallenge(
        filteredPool[Math.floor(Math.random() * filteredPool.length)]
      );
    }
  }, [filteredPool, currentDeckChallenge, targetGender, activeGender]);

  // Visual Spinning Wheel + Surprise Challenge / Kamasutra state
  const [rouletteMode, setRouletteMode] = useState<'mixta' | 'kamasutra'>(
    'mixta'
  );
  const [wheelRotation, setWheelRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [landedWedge, setLandedWedge] = useState<WheelWedge | null>(null);
  const [landedChallenge, setLandedChallenge] = useState<Challenge | null>(null);
  const [landedPose, setLandedPose] = useState<KamasutraPose | null>(null);
  const [rouletteResult, setRouletteResult] = useState<{
    action: string;
    zone: string;
    duration: {label: string; seconds: number};
    twist: string;
  } | null>(null);
  const [rouletteTimer, setRouletteTimer] = useState(120);
  const [rouletteInitialTimer, setRouletteInitialTimer] = useState(120);
  const [rouletteRunning, setRouletteRunning] = useState(false);
  const [rouletteExpired, setRouletteExpired] = useState(false);

  // Dice state with mission & timer
  const [diceValues, setDiceValues] = useState<[number, number]>([4, 3]);
  const [diceRolling, setDiceRolling] = useState(false);
  const [hasRolledDice, setHasRolledDice] = useState(false);
  const [diceTimer, setDiceTimer] = useState(180);
  const [diceInitialTimer, setDiceInitialTimer] = useState(180);
  const [diceTimerRunning, setDiceTimerRunning] = useState(false);
  const [diceExpired, setDiceExpired] = useState(false);

  useEffect(() => {
    if (!rouletteRunning) return;
    if (rouletteTimer <= 0) {
      setRouletteRunning(false);
      setRouletteExpired(true);
      playTimerCompleteSound();
      return;
    }
    const id = window.setInterval(
      () => setRouletteTimer((t) => (t > 0 ? t - 1 : 0)),
      1000
    );
    return () => window.clearInterval(id);
  }, [rouletteRunning, rouletteTimer]);

  useEffect(() => {
    if (!diceTimerRunning) return;
    if (diceTimer <= 0) {
      setDiceTimerRunning(false);
      setDiceExpired(true);
      playTimerCompleteSound();
      return;
    }
    const id = window.setInterval(
      () => setDiceTimer((t) => (t > 0 ? t - 1 : 0)),
      1000
    );
    return () => window.clearInterval(id);
  }, [diceTimerRunning, diceTimer]);

  const activeWheelWedges =
    rouletteMode === 'kamasutra' ? KAMASUTRA_WHEEL_WEDGES : WHEEL_WEDGES;

  const spinRoulette = () => {
    if (spinning) return;
    setSpinning(true);
    setRouletteRunning(false);
    setRouletteExpired(false);

    const wedges = activeWheelWedges;
    const wedgeIndex = Math.floor(Math.random() * wedges.length);
    const chosenWedge = wedges[wedgeIndex];
    const step = 360 / wedges.length;
    // Target angle so chosen wedge center sits right under the top 12-o'clock pointer
    const wedgeCenter = wedgeIndex * step + step / 2;
    const jitter = (Math.random() - 0.5) * (step * 0.45);
    const targetMod = (360 - wedgeCenter + jitter + 360) % 360;
    const currentMod = wheelRotation % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRotation = wheelRotation + 5 * 360 + delta;

    setWheelRotation(nextRotation);

    window.setTimeout(() => {
      const action =
        ROULETTE_ACTIONS[Math.floor(Math.random() * ROULETTE_ACTIONS.length)];
      const zone =
        ROULETTE_ZONES[Math.floor(Math.random() * ROULETTE_ZONES.length)];
      const duration =
        ROULETTE_DURATIONS[
          Math.floor(Math.random() * ROULETTE_DURATIONS.length)
        ];
      const twist =
        ROULETTE_TWISTS[Math.floor(Math.random() * ROULETTE_TWISTS.length)];

      if (rouletteMode === 'kamasutra') {
        let pickedPose: KamasutraPose | undefined;
        if (chosenWedge.poseIds && chosenWedge.poseIds.length > 0) {
          const candidates = chosenWedge.poseIds
            .map((id) => getKamasutraPoseById(id))
            .filter((p): p is KamasutraPose => Boolean(p));
          const capped = candidates.filter((p) => p.intensity <= effectiveMax);
          const pool = capped.length > 0 ? capped : candidates;
          if (pool.length > 0) {
            pickedPose = pool[Math.floor(Math.random() * pool.length)];
          }
        }
        if (!pickedPose) {
          pickedPose = pickKamasutraPose({
            mood: chosenWedge.kamasutraMood,
            maxIntensity: effectiveMax,
            excludeId: landedPose?.id,
          });
        }
        const poseChallenge: Challenge = {
          id: pickedPose.id,
          category: 'pozitii',
          intensity: pickedPose.intensity,
          title: `Ruleta Kamasutra: ${pickedPose.name}`,
          description: pickedPose.setup,
          ruleOrTimer: `${Math.round(pickedPose.durationSeconds / 60)} minute · ${pickedPose.sanskritName}`,
          durationSeconds: pickedPose.durationSeconds,
          kamasutraPoseId: pickedPose.id,
        };
        setLandedWedge(chosenWedge);
        setLandedPose(pickedPose);
        setLandedChallenge(poseChallenge);
        setRouletteResult({action, zone, duration, twist});
        setRouletteInitialTimer(pickedPose.durationSeconds);
        setRouletteTimer(pickedPose.durationSeconds);
        setRouletteExpired(false);
        setSpinning(false);
        return;
      }

      // Draw a matching challenge from the landed wedge's category
      const matchingPool = allChallenges.filter(
        (c) =>
          !state.dismissedIds.includes(c.id) &&
          c.category === chosenWedge.category &&
          c.intensity <= effectiveMax &&
          isPromptCompatibleWithTargetGender(
            `${c.title} ${c.description}`,
            targetGender,
            activeGender
          )
      );
      const fallbackPool = allChallenges.filter(
        (c) =>
          !state.dismissedIds.includes(c.id) &&
          c.category === chosenWedge.category &&
          isPromptCompatibleWithTargetGender(
            `${c.title} ${c.description}`,
            targetGender,
            activeGender
          )
      );
      const pool = matchingPool.length > 0 ? matchingPool : fallbackPool;
      const pickedChallenge =
        pool.length > 0
          ? pool[Math.floor(Math.random() * pool.length)]
          : null;

      const resolvedPose = pickedChallenge
        ? getPoseForChallenge(pickedChallenge) ??
          getRecommendedPoseForChallenge(pickedChallenge)
        : pickKamasutraPose({maxIntensity: effectiveMax});

      const nextDuration =
        pickedChallenge?.durationSeconds && pickedChallenge.durationSeconds > 0
          ? pickedChallenge.durationSeconds
          : duration.seconds;
      setLandedWedge(chosenWedge);
      setLandedChallenge(pickedChallenge);
      setLandedPose(resolvedPose);
      setRouletteResult({action, zone, duration, twist});
      setRouletteInitialTimer(nextDuration);
      setRouletteTimer(nextDuration);
      setRouletteExpired(false);
      setSpinning(false);
    }, 3250);
  };

  const rollDice = () => {
    if (diceRolling) return;
    setDiceRolling(true);
    setDiceTimerRunning(false);
    setDiceExpired(false);
    window.setTimeout(() => {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      setDiceValues([d1, d2]);
      setHasRolledDice(true);
      const mission = DICE_MISSIONS[d1 + d2];
      const nextDur = mission?.durationSeconds ?? 120;
      setDiceInitialTimer(nextDur);
      setDiceTimer(nextDur);
      setDiceRolling(false);
    }, 450);
  };

  const diceTotal = diceValues[0] + diceValues[1];
  const isDoubles = diceValues[0] === diceValues[1];
  const currentDiceMission = DICE_MISSIONS[diceTotal];

  // Take Turns ("Tu comanzi / Eu ascult") state
  const [commandIndex, setCommandIndex] = useState(0);
  const [commanderPartnerIdx, setCommanderPartnerIdx] = useState<0 | 1>(
    state.activePartnerIndex
  );
  const listenerIdx: 0 | 1 = commanderPartnerIdx === 0 ? 1 : 0;
  const commander = state.partners[commanderPartnerIdx];
  const listener = state.partners[listenerIdx];
  const commanderGender = inferPartnerGender(
    commander,
    commanderPartnerIdx,
    state.partners
  );
  const listenerGender = inferPartnerGender(
    listener,
    listenerIdx,
    state.partners
  );
  const currentCommand = COMMAND_EVENING_CHALLENGES[commandIndex];

  // AI Generator state
  const [aiCategory, setAiCategory] = useState<CategoryId>('dominare');
  const [aiIntensity, setAiIntensity] = useState<IntensityLevel>(
    Math.min(5, Math.max(1, effectiveMax)) as IntensityLevel
  );
  const [aiCustomPrompt, setAiCustomPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResults, setAiResults] = useState<Challenge[]>([]);

  const handleGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnline) {
      setAiError('Ești offline. Conectează-te la internet pentru generatorul AI.');
      return;
    }
    setAiLoading(true);
    setAiError('');
    try {
      const categoryObj = CATEGORY_MAP[aiCategory];
      const excluded = [
        ...state.dismissedIds,
        ...allChallenges.slice(0, 12).map((c) => c.title),
      ];
      const resp = await fetch('/api/generate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          category: categoryObj?.name ?? aiCategory,
          intensity: aiIntensity,
          activePartner: activePartner.name,
          targetPartner: targetPartner.name,
          activeGender,
          targetGender,
          preferences: `${activePartner.name}: ${activePartner.preferences}; ${targetPartner.name}: ${targetPartner.preferences}`,
          customPrompt: aiCustomPrompt.trim(),
          excludedTitles: excluded,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data.error || 'Nu am putut genera provocări.');
      }
      const created: Challenge[] = (data.challenges ?? []).map(
        (
          item: {
            title: string;
            description: string;
            ruleOrTimer?: string;
            durationSeconds?: number;
          },
          i: number
        ) => ({
          id: `ai-${Date.now()}-${i}`,
          category: aiCategory,
          intensity: aiIntensity,
          title: item.title,
          description: item.description,
          ruleOrTimer: item.ruleOrTimer || undefined,
          durationSeconds: item.durationSeconds || 0,
          isAI: true,
          createdAt: new Date().toISOString(),
        })
      );
      setAiResults(created);
      onSaveAIChallenges(created);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? err.message : 'Eroare neașteptată la generare.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-mode segmented tabs */}
      <div className="flex sm:grid sm:grid-cols-5 lg:grid-cols-9 gap-1 p-1 rounded-2xl bg-[#12090D] border border-white/10 overflow-x-auto no-scrollbar">
        {(
          [
            {id: 'tabla', label: 'Tablă', icon: Gamepad2},
            {id: 'heat', label: 'Heat 3 Runde', icon: Thermometer},
            {id: 'deck', label: 'Provocări', icon: Flame},
            {id: 'kamasutra', label: 'Kamasutra', icon: Heart},
            {id: 'ruleta', label: 'Ruletă', icon: Dices},
            {id: 'comenzi', label: 'Comenzi', icon: Crown},
            {id: 'never', label: 'Nu am făcut', icon: HelpCircle},
            {id: 'gusturi', label: 'Gusturi', icon: Utensils},
            {id: 'ai', label: 'AI Infinit', icon: Sparkles},
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSubMode(tab.id)}
              className={`min-h-[44px] px-3 sm:px-2 flex-1 shrink-0 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#E11D48] text-white shadow-sm'
                  : 'text-rose-200/70 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* MODE BOARD GAME (MONOGAMY STYLE) */}
      {subMode === 'tabla' && (
        <BoardGameView
          state={state}
          onUpdateBoardGame={onUpdateBoardGame}
          onUpdatePartnerGender={onUpdatePartnerGender}
          onCompleteBoardChallenge={onCompleteChallenge}
          onOpenKamasutraPose={onOpenKamasutraPose}
          onAddToBucketList={onAddToBucketList}
        />
      )}

      {/* MODE HEAT METER 3 ROUNDS */}
      {subMode === 'heat' && (
        <HeatMeterGameView
          state={state}
          onCompleteHeatChallenge={onCompleteChallenge}
          onSwapTurn={onSwapTurn}
        />
      )}

      {/* MODE NEVER HAVE I EVER */}
      {subMode === 'never' && (
        <NeverHaveIEverView
          state={state}
          onAnswer={onNeverAnswer}
          onDismissStatement={onNeverDismiss}
          onAddCustomStatements={onNeverAddCustom}
          onAddToBucketList={onAddToBucketList}
          onConvertToChallenge={onConvertNeverToChallenge}
        />
      )}

      {/* MODE TASTE & SCENT TEST */}
      {subMode === 'gusturi' && (
        <TasteTestView
          state={state}
          onUpdateTasteProfile={onUpdateTasteProfile}
          onUpdatePartnerGender={onUpdatePartnerGender}
          onAddJournal={onAddJournal}
          onDismissPermanent={onDismissPermanent}
          onAddPoints={onAddPoints}
        />
      )}

      {/* MODE KAMASUTRA */}
      {subMode === 'kamasutra' && (
        <KamasutraView
          activePartner={activePartner.name}
          targetPartner={targetPartner.name}
          favoriteIds={state.favoriteIds}
          initialPoseId={
            focusedPoseId ??
            (focusedChallenge?.id.startsWith('km-')
              ? focusedChallenge.id
              : focusedChallenge?.kamasutraPoseId)
          }
          onToggleFavorite={onToggleFavorite}
          onSwapTurn={onSwapTurn}
          onCompletePose={onCompleteChallenge}
        />
      )}

      {/* MODE 1: DECK */}
      {subMode === 'deck' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Filters */}
          <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                Filtrează pachetul
              </h2>
              <span className="font-mono-nums text-xs text-rose-200/65">
                {filteredPool.length} disponibile
              </span>
            </div>

            <div>
              <label
                htmlFor="cat-select"
                className="block text-xs text-rose-200/70 mb-1.5"
              >
                Categorie
              </label>
              <select
                id="cat-select"
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value as CategoryId | 'all');
                  setCurrentDeckChallenge(null);
                }}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              >
                <option value="all">Toate cele 10 categorii</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-rose-200/70">Intensitate maximă</span>
                <span className="text-[#D4AF37] font-medium">
                  Nivel {maxLevelFilter}/5 —{' '}
                  {INTENSITY_LABELS[maxLevelFilter]?.name}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((lvl) => {
                  const locked = respectCoupleCap && lvl > effectiveMax;
                  const active = maxLevelFilter === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        setMaxLevelFilter(lvl);
                        setCurrentDeckChallenge(null);
                      }}
                      className={`min-h-[44px] rounded-xl text-sm font-mono-nums font-semibold transition-all ${
                        locked
                          ? 'bg-white/[0.03] text-white/20 cursor-not-allowed'
                          : active
                            ? 'bg-[#E11D48] text-white'
                            : 'bg-[#1D0C14] text-rose-100/80 hover:bg-[#2A111D]'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
              <label className="mt-3 flex items-center gap-2.5 text-xs text-rose-200/75 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={respectCoupleCap}
                  onChange={(e) => {
                    setRespectCoupleCap(e.target.checked);
                    if (e.target.checked && maxLevelFilter > effectiveMax) {
                      setMaxLevelFilter(effectiveMax);
                    }
                    setCurrentDeckChallenge(null);
                  }}
                  className="accent-[#E11D48] w-4 h-4"
                />
                <span>
                  Respectă limita comună a cuplului (Nivel {effectiveMax})
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={() => drawRandomChallenge(currentDeckChallenge?.id)}
              className="w-full min-h-[46px] rounded-2xl border border-[#D4AF37]/40 bg-[#1B0B11] text-[#FDE68A] text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#271018] active:scale-[0.98] transition-all"
            >
              <Shuffle className="w-4 h-4" />
              <span>Extrage altă provocare</span>
            </button>
          </div>

          {/* Active Challenge Card */}
          <div className="lg:col-span-7">
            {currentDeckChallenge ? (
              <ChallengeCard
                challenge={currentDeckChallenge}
                activePartner={activePartner.name}
                targetPartner={targetPartner.name}
                activeGender={activeGender}
                targetGender={targetGender}
                isFavorite={state.favoriteIds.includes(currentDeckChallenge.id)}
                onToggleFavorite={onToggleFavorite}
                onDismissPermanent={(id) => {
                  onDismissPermanent(id);
                  drawRandomChallenge(id);
                }}
                onSaveLater={(id) => {
                  onSaveLater(id);
                  drawRandomChallenge(id);
                }}
                onOpenKamasutraPose={onOpenKamasutraPose}
                primaryAction={{
                  label: `Am făcut-o · Următorul (${targetPartner.name})`,
                  onClick: () => {
                    onCompleteChallenge(currentDeckChallenge);
                    drawRandomChallenge(currentDeckChallenge.id);
                  },
                }}
                secondaryAction={{
                  label: 'Sari peste',
                  onClick: () => drawRandomChallenge(currentDeckChallenge.id),
                }}
              />
            ) : (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center">
                <p className="text-sm text-rose-200/80">
                  Nu mai sunt provocări disponibile pentru filtrul ales. Mărește nivelul sau schimbă categoria.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: VISUAL SPINNING WHEEL & DICE MISSIONS */}
      {subMode === 'ruleta' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Spinning Wheel Card */}
          <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#12090D] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Ruleta provocărilor
                </h2>
                <p className="text-xs text-rose-200/70 mt-1">
                  {activePartner.name} execută asupra lui {targetPartner.name}
                </p>
              </div>
              <button
                type="button"
                onClick={onSwapTurn}
                className="min-h-[44px] px-3 rounded-xl border border-white/10 bg-white/5 text-xs text-rose-100 whitespace-nowrap"
              >
                Schimbă rândul
              </button>
            </div>

            {/* Wheel Mode Selector: Provocări vs Kamasutra */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#0A0608] border border-white/10">
              <button
                type="button"
                disabled={spinning}
                onClick={() => {
                  setRouletteMode('mixta');
                  setLandedWedge(null);
                  setLandedChallenge(null);
                  setLandedPose(null);
                }}
                className={`min-h-[42px] rounded-xl text-xs font-medium transition-colors ${
                  rouletteMode === 'mixta'
                    ? 'bg-[#E11D48] text-white'
                    : 'text-rose-200/75 hover:text-white'
                }`}
              >
                Ruletă Provocări → Poziție
              </button>
              <button
                type="button"
                disabled={spinning}
                onClick={() => {
                  setRouletteMode('kamasutra');
                  setLandedWedge(null);
                  setLandedChallenge(null);
                  setLandedPose(null);
                }}
                className={`min-h-[42px] rounded-xl text-xs font-medium transition-colors ${
                  rouletteMode === 'kamasutra'
                    ? 'bg-[#E11D48] text-white'
                    : 'text-rose-200/75 hover:text-white'
                }`}
              >
                Ruletă Kamasutra ({KAMASUTRA_POSES.length})
              </button>
            </div>

            {/* Real Visual Spinning Wheel */}
            <RouletteWheel
              rotation={wheelRotation}
              spinning={spinning}
              landedWedge={landedWedge}
              wedges={activeWheelWedges}
              onSpin={spinRoulette}
            />

            {!landedWedge && !spinning && (
              <p className="text-center text-xs text-rose-200/65">
                {rouletteMode === 'kamasutra'
                  ? `Învârte roata ca să extragi direct una dintre cele ${KAMASUTRA_POSES.length} de poziții ilustrate Kamasutra.`
                  : 'Apasă pe roată ca să extragi o provocare și poziția Kamasutra recomandată pentru finalul rundei.'}
              </p>
            )}

            {spinning && (
              <p className="text-center text-sm font-medium text-[#FDE68A] animate-pulse">
                Ruleta se învârte... pregătește-te!
              </p>
            )}

            {/* Landed Wedge + Challenge + Illustrated Kamasutra Pose */}
            {!spinning && landedWedge && rouletteResult && (
              <motion.div
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                className="space-y-4 pt-2 border-t border-white/10"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-medium text-[#D4AF37]">
                      {rouletteMode === 'kamasutra'
                        ? 'STIL KAMASUTRA EXTRAS'
                        : 'RULETA A PICAT PE'}
                    </span>
                    <h3 className="font-display text-xl font-semibold text-white">
                      {landedWedge.label}
                    </h3>
                  </div>
                  {landedChallenge && (
                    <span className="text-xs text-rose-200/75 font-mono-nums">
                      Nivel {landedChallenge.intensity}/5
                    </span>
                  )}
                </div>

                {rouletteMode === 'mixta' && landedChallenge && (
                  <div className="rounded-2xl border border-[#E11D48]/35 bg-[#1C0A12] p-4 space-y-2">
                    <h4 className="font-semibold text-base text-white">
                      {formatChallengeText(
                        landedChallenge.title,
                        activePartner.name,
                        targetPartner.name,
                        activeGender,
                        targetGender
                      )}
                    </h4>
                    <p className="text-sm text-rose-50/90 leading-relaxed">
                      {formatChallengeText(
                        landedChallenge.description,
                        activePartner.name,
                        targetPartner.name,
                        activeGender,
                        targetGender
                      )}
                    </p>
                    {landedChallenge.ruleOrTimer && (
                      <p className="text-xs text-[#FDE68A] flex items-center gap-1.5 pt-1">
                        <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>{landedChallenge.ruleOrTimer}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* Direct Illustrated Kamasutra Pose Result or Finale Recommendation */}
                {landedPose && (
                  <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#170910] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-semibold tracking-wide text-[#D4AF37]">
                          {rouletteMode === 'kamasutra' ||
                          landedWedge.category === 'pozitii'
                            ? 'POZIȚIA KAMASUTRA EXTRAȘĂ'
                            : 'POZIȚIA FINALĂ RECOMANDATĂ'}
                        </span>
                        <h4 className="font-display text-lg font-semibold text-white">
                          {landedPose.name}{' '}
                          <span className="text-xs font-normal text-rose-200/65">
                            · {landedPose.sanskritName}
                          </span>
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenKamasutraPose(landedPose.id)}
                        className="min-h-[38px] px-3 rounded-xl border border-[#D4AF37]/35 bg-[#240B15] text-[11px] font-semibold text-[#FDE68A] whitespace-nowrap"
                      >
                        Deschide ghidul →
                      </button>
                    </div>

                    <KamasutraArtwork
                      poseId={landedPose.id}
                      activeName={activePartner.name}
                      targetName={targetPartner.name}
                    />

                    <p className="text-xs text-rose-100/85 leading-relaxed">
                      {formatChallengeText(
                        landedPose.setup,
                        activePartner.name,
                        targetPartner.name,
                        activeGender,
                        targetGender
                      )}
                    </p>
                  </div>
                )}

                {/* Bonus Combination */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#1A0C12] border border-white/10 p-3">
                    <span className="text-[10px] text-[#D4AF37] font-medium">
                      ACȚIUNE EXTRA
                    </span>
                    <p className="mt-0.5 text-xs font-semibold text-white">
                      {rouletteResult.action} · {rouletteResult.zone}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#1A0C12] border border-white/10 p-3">
                    <span className="text-[10px] text-[#D4AF37] font-medium">
                      REGULĂ SURPRIZĂ
                    </span>
                    <p className="mt-0.5 text-xs font-semibold text-white">
                      {rouletteResult.twist} ({rouletteResult.duration.label})
                    </p>
                  </div>
                </div>

                {/* Timer + Complete Action */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#0B0608] border border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono-nums text-xl font-semibold ${
                        rouletteExpired ? 'text-[#FDE68A]' : 'text-white'
                      }`}
                    >
                      {String(Math.floor(rouletteTimer / 60)).padStart(2, '0')}:
                      {String(rouletteTimer % 60).padStart(2, '0')}
                    </span>
                    {rouletteExpired && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FDE68A]">
                        <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" />
                        <span>Timp expirat!</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        if (!rouletteRunning && rouletteTimer === 0) {
                          setRouletteTimer(rouletteInitialTimer);
                        }
                        setRouletteExpired(false);
                        setRouletteRunning((r) => !r);
                      }}
                      className="min-h-[42px] px-3.5 rounded-xl bg-[#2A0E19] border border-[#E11D48]/40 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      {rouletteRunning ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pauză</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Timer</span>
                        </>
                      )}
                    </button>
                    {landedChallenge && (
                      <button
                        type="button"
                        onClick={() => {
                          onCompleteChallenge(landedChallenge);
                          spinRoulette();
                        }}
                        className="min-h-[42px] px-3.5 rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Am făcut-o</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            <button
              type="button"
              onClick={spinRoulette}
              disabled={spinning}
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98] transition-all disabled:opacity-70"
            >
              <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
              <span>{spinning ? 'Se învârte...' : 'Învârte ruleta'}</span>
            </button>
          </div>

          {/* Dice Roller with Missions per Number */}
          <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="font-display text-xl font-semibold text-white">
                Zarurile plăcerii
              </h3>
              <p className="text-xs text-rose-200/70 mt-1">
                Fiecare total între 2 și 12 declanșează o misiune concretă pentru{' '}
                {activePartner.name} și {targetPartner.name}.
              </p>
            </div>

            <div className="flex items-center justify-center gap-5 py-2">
              <DieFace value={diceValues[0]} rolling={diceRolling} />
              <DieFace value={diceValues[1]} rolling={diceRolling} />
            </div>

            <div className="text-center">
              <span className="text-xs text-rose-200/70">Total aruncat: </span>
              <span className="font-mono-nums text-lg font-bold text-[#FDE68A]">
                {diceTotal}
              </span>
              {isDoubles && hasRolledDice && (
                <p className="mt-1 text-xs font-semibold text-[#E11D48]">
                  DUBLĂ ({diceValues[0]}+{diceValues[1]})! {activePartner.name}{' '}
                  alege o cerere bonus fără refuz!
                </p>
              )}
            </div>

            {/* Dice Mission Card */}
            {currentDiceMission && (
              <motion.div
                key={`${diceValues[0]}-${diceValues[1]}-${hasRolledDice}`}
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                className="rounded-2xl border border-[#D4AF37]/35 bg-[#1B0B11] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#D4AF37]">
                    MISIUNEA PENTRU {diceTotal}
                  </span>
                  <span className="text-[11px] text-rose-200/70">
                    {activePartner.name} → {targetPartner.name}
                  </span>
                </div>

                <h4 className="font-display text-lg font-semibold text-white">
                  {currentDiceMission.title}
                </h4>

                <p className="text-sm text-rose-50/90 leading-relaxed">
                  {formatChallengeText(
                    currentDiceMission.description,
                    activePartner.name,
                    targetPartner.name,
                    activeGender,
                    targetGender
                  )}
                </p>

                <p className="text-xs text-[#FDE68A] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>
                    {formatChallengeText(
                      currentDiceMission.ruleOrTimer,
                      activePartner.name,
                      targetPartner.name,
                      activeGender,
                      targetGender
                    )}
                  </span>
                </p>

                {(() => {
                  const dicePose = getKamasutraPoseById(
                    currentDiceMission.kamasutraPoseId
                  );
                  if (!dicePose) return null;
                  return (
                    <div className="rounded-xl border border-white/10 bg-[#12070B] p-2.5 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-14 h-9 rounded-lg bg-[#070406] border border-white/10 overflow-hidden shrink-0">
                          <PoseThumbSvg poseId={dicePose.id} />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-[10px] text-[#D4AF37] font-medium">
                            POZIȚIE ASOCIATĂ
                          </span>
                          <span className="block text-xs font-semibold text-white truncate">
                            {dicePose.name}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenKamasutraPose(dicePose.id)}
                        className="min-h-[36px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-[#FDE68A] shrink-0"
                      >
                        Vezi →
                      </button>
                    </div>
                  );
                })()}

                {currentDiceMission.durationSeconds && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono-nums text-base font-semibold ${
                          diceExpired ? 'text-[#FDE68A]' : 'text-white'
                        }`}
                      >
                        {String(Math.floor(diceTimer / 60)).padStart(2, '0')}:
                        {String(diceTimer % 60).padStart(2, '0')}
                      </span>
                      {diceExpired && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FDE68A]">
                          <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" />
                          <span>Timp expirat!</span>
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        if (!diceTimerRunning && diceTimer === 0) {
                          setDiceTimer(diceInitialTimer);
                        }
                        setDiceExpired(false);
                        setDiceTimerRunning((r) => !r);
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-[#2A0E19] border border-[#E11D48]/40 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      {diceTimerRunning ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pauză</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Start</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onCompleteChallenge({
                      id: `dice-${diceTotal}-${Date.now()}`,
                      category: 'zaruri-pedepse',
                      intensity: diceTotal >= 10 ? 5 : diceTotal >= 6 ? 4 : 3,
                      title: `Zaruri (${diceTotal}): ${currentDiceMission.title}`,
                      description: currentDiceMission.description,
                      ruleOrTimer: currentDiceMission.ruleOrTimer,
                      durationSeconds: currentDiceMission.durationSeconds,
                    });
                    rollDice();
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Executat · Schimbă rândul & Aruncă din nou</span>
                </button>
              </motion.div>
            )}

            <button
              type="button"
              onClick={rollDice}
              disabled={diceRolling}
              className="w-full min-h-[48px] rounded-2xl border border-[#D4AF37]/40 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <Dices className="w-4 h-4 text-[#D4AF37]" />
              <span>{diceRolling ? 'Se aruncă...' : 'Aruncă zarurile'}</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE 3: TU COMANZI / EU ASCULT */}
      {subMode === 'comenzi' && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs text-[#D4AF37] font-medium">
                JOC PE RÂND · DOMINARE
              </span>
              <h2 className="font-display text-2xl font-semibold text-white mt-0.5">
                {commander.name} comandă, {listener.name} ascultă
              </h2>
            </div>
            <div className="flex items-center gap-1.5 bg-[#0A0608] p-1 rounded-xl border border-white/10">
              {[0, 1].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCommanderPartnerIdx(idx as 0 | 1)}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors ${
                    commanderPartnerIdx === idx
                      ? 'bg-[#E11D48] text-white'
                      : 'text-rose-200/70'
                  }`}
                >
                  {state.partners[idx].name}
                </button>
              ))}
            </div>
          </div>

          <ChallengeCard
            challenge={{
              id: `cmd-${commandIndex}`,
              category: 'dominare',
              intensity: 4,
              title: currentCommand.title,
              description: formatChallengeText(
                currentCommand.instruction,
                commander.name,
                listener.name,
                commanderGender,
                listenerGender
              ),
              ruleOrTimer: `${Math.round(currentCommand.duration / 60)} minute · Respectă safeword-ul "${state.settings.safeword}"`,
              durationSeconds: currentCommand.duration,
            }}
            activePartner={commander.name}
            targetPartner={listener.name}
            activeGender={commanderGender}
            targetGender={listenerGender}
            isFavorite={false}
            onToggleFavorite={() => {}}
            onDismissPermanent={() =>
              setCommandIndex((i) => (i + 1) % COMMAND_EVENING_CHALLENGES.length)
            }
            onOpenKamasutraPose={onOpenKamasutraPose}
            primaryAction={{
              label: `Comandă îndeplinită · Schimbă rolurile (${listener.name} comandă)`,
              onClick: () => {
                setCommanderPartnerIdx((prev) => (prev === 0 ? 1 : 0));
                setCommandIndex(
                  (i) => (i + 1) % COMMAND_EVENING_CHALLENGES.length
                );
              },
            }}
            secondaryAction={{
              label: 'Altă comandă pentru același partener',
              onClick: () =>
                setCommandIndex(
                  (i) => (i + 1) % COMMAND_EVENING_CHALLENGES.length
                ),
            }}
          />
        </div>
      )}

      {/* MODE 4: AI GENERATOR */}
      {subMode === 'ai' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleGenerateAI}
            className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Generator AI fără cenzură
              </h2>
              <p className="text-xs text-rose-200/70 mt-1">
                Creează 3 provocări unice pe numele lui {activePartner.name} și{' '}
                {targetPartner.name}.
              </p>
            </div>

            {!isOnline && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-center gap-2 text-xs text-amber-200">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>
                  Ești offline. Generatorul AI necesită conexiune la internet.
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="ai-cat"
                className="block text-xs text-rose-200/70 mb-1.5"
              >
                Categorie
              </label>
              <select
                id="ai-cat"
                value={aiCategory}
                onChange={(e) => setAiCategory(e.target.value as CategoryId)}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-rose-200/70">Intensitate dorită</span>
                <span className="text-[#D4AF37] font-medium">
                  {aiIntensity}/5 — {INTENSITY_LABELS[aiIntensity]?.name}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setAiIntensity(lvl)}
                    className={`min-h-[44px] rounded-xl text-sm font-mono-nums font-semibold transition-all ${
                      aiIntensity === lvl
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-[#1D0C14] text-rose-100/80'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="ai-custom"
                className="block text-xs text-rose-200/70 mb-1.5"
              >
                Detalii sau scenă pentru diseară (opțional)
              </label>
              <textarea
                id="ai-custom"
                rows={3}
                value={aiCustomPrompt}
                onChange={(e) => setAiCustomPrompt(e.target.value)}
                placeholder="Ex: suntem la hotel, avem ulei de masaj și o eșarfă..."
                className="w-full rounded-xl border border-white/15 bg-[#0A0608] p-3 text-sm text-white placeholder:text-rose-200/35 focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            {aiError && (
              <p className="text-xs text-rose-400 bg-rose-950/50 border border-rose-500/30 rounded-xl p-3">
                {aiError}
              </p>
            )}

            <button
              type="submit"
              disabled={aiLoading || !isOnline}
              className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98] transition-all"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Se creează scenariile...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generează 3 provocări noi</span>
                </>
              )}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {aiResults.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center">
                <Sparkles className="w-8 h-8 text-[#D4AF37] mx-auto mb-3 opacity-80" />
                <h3 className="font-display text-lg font-semibold text-white">
                  Pregătit pentru idei noi
                </h3>
                <p className="mt-1.5 text-xs text-rose-200/65 max-w-md mx-auto leading-relaxed">
                  Alege categoria și intensitatea, apoi apasă „Generează”. Provocările create se salvează automat și în pachetul vostru local pentru a le putea folosi și offline.
                </p>
              </div>
            ) : (
              aiResults.map((ch) => (
                <ChallengeCard
                  key={ch.id}
                  challenge={ch}
                  activePartner={activePartner.name}
                  targetPartner={targetPartner.name}
                  activeGender={activeGender}
                  targetGender={targetGender}
                  isFavorite={state.favoriteIds.includes(ch.id)}
                  onToggleFavorite={onToggleFavorite}
                  onDismissPermanent={(id) => {
                    onDismissPermanent(id);
                    setAiResults((prev) => prev.filter((item) => item.id !== id));
                  }}
                  onSaveLater={onSaveLater}
                  onOpenKamasutraPose={onOpenKamasutraPose}
                  primaryAction={{
                    label: 'Am făcut-o · Salvează în istoric',
                    onClick: () => onCompleteChallenge(ch),
                  }}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
