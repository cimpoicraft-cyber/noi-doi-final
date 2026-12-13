import React, {useEffect, useMemo, useState} from 'react';
import {
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Thermometer,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import {motion} from 'motion/react';
import {formatChallengeText} from '../data/challenges';
import {
  HEAT_CARDS,
  HEAT_PENALTIES,
  HEAT_ROUND_META,
  HeatCard,
  HeatCardKind,
  HeatPenalty,
  HeatRound,
} from '../data/heatGameData';
import {
  getGenderRoleShort,
  inferPartnerGender,
  isPromptCompatibleWithTargetGender,
  PartnerGender,
} from '../lib/gender';
import {playTimerCompleteSound, unlockAudio} from '../lib/sound';
import {getEffectiveMaxIntensity} from '../lib/storage';
import {AppState, Challenge} from '../types';

interface Props {
  state: AppState;
  onCompleteHeatChallenge: (challenge: Challenge) => void;
  onSwapTurn: () => void;
}

interface HeatSessionState {
  phase: 'setup' | 'playing' | 'finished';
  turnsPerRound: 4 | 6 | 8;
  round: HeatRound;
  turnInRound: number;
  heat: number; // 0..100
  activeIndex: 0 | 1;
  selectedKind: HeatCardKind | 'random';
  respectCap: boolean;
  currentCardId: string | null;
  activePenaltyId: string | null;
  usedCardIds: string[];
  completedCount: number;
  penaltiesCount: number;
}

const HEAT_STORAGE_KEY = 'noi_doi_heat_game_v1';

const DEFAULT_HEAT_SESSION: HeatSessionState = {
  phase: 'setup',
  turnsPerRound: 4,
  round: 1,
  turnInRound: 1,
  heat: 10,
  activeIndex: 0,
  selectedKind: 'random',
  respectCap: true,
  currentCardId: null,
  activePenaltyId: null,
  usedCardIds: [],
  completedCount: 0,
  penaltiesCount: 0,
};

function loadHeatSession(): HeatSessionState {
  try {
    const raw = localStorage.getItem(HEAT_STORAGE_KEY);
    if (!raw) return DEFAULT_HEAT_SESSION;
    const parsed = JSON.parse(raw) as Partial<HeatSessionState>;
    return {
      ...DEFAULT_HEAT_SESSION,
      ...parsed,
      usedCardIds: Array.isArray(parsed.usedCardIds) ? parsed.usedCardIds : [],
    };
  } catch {
    return DEFAULT_HEAT_SESSION;
  }
}

const KIND_LABELS: Record<HeatCardKind, {label: string; badgeClass: string}> = {
  adevar: {
    label: 'Adevăr',
    badgeClass: 'bg-sky-500/15 border-sky-400/35 text-sky-200',
  },
  provocare: {
    label: 'Provocare',
    badgeClass: 'bg-[#E11D48]/20 border-[#E11D48]/45 text-rose-200',
  },
  fantezie: {
    label: 'Fantezie',
    badgeClass: 'bg-[#D4AF37]/20 border-[#D4AF37]/45 text-[#FDE68A]',
  },
};

export const HeatMeterGameView: React.FC<Props> = ({
  state,
  onCompleteHeatChallenge,
  onSwapTurn,
}) => {
  const effectiveMax = getEffectiveMaxIntensity(state);
  const [session, setSession] = useState<HeatSessionState>(() => loadHeatSession());

  // Timer for cards or penalties that have durationSeconds
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerInitial, setTimerInitial] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(HEAT_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage error
    }
  }, [session]);

  const currentCard: HeatCard | null = useMemo(
    () => HEAT_CARDS.find((c) => c.id === session.currentCardId) || null,
    [session.currentCardId]
  );

  const currentPenalty: HeatPenalty | null = useMemo(
    () => HEAT_PENALTIES.find((p) => p.id === session.activePenaltyId) || null,
    [session.activePenaltyId]
  );

  // Sync timer when active card or penalty changes
  useEffect(() => {
    const dur = currentPenalty?.durationSeconds ?? currentCard?.durationSeconds ?? 0;
    setTimerInitial(dur);
    setTimerSeconds(dur);
    setTimerRunning(false);
    setTimerFinished(false);
  }, [currentCard?.id, currentPenalty?.id, currentCard?.durationSeconds, currentPenalty?.durationSeconds]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerFinished(true);
          playTimerCompleteSound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const targetIndex: 0 | 1 = session.activeIndex === 0 ? 1 : 0;
  const activePartner = state.partners[session.activeIndex];
  const targetPartner = state.partners[targetIndex];
  const activeGender = inferPartnerGender(
    activePartner,
    session.activeIndex,
    state.partners
  );
  const targetGender = inferPartnerGender(
    targetPartner,
    targetIndex,
    state.partners
  );
  const roundMeta = HEAT_ROUND_META[session.round];

  const getGendersForActiveIndex = (
    idx: 0 | 1
  ): {aGender: PartnerGender; tGender: PartnerGender} => {
    const tIdx: 0 | 1 = idx === 0 ? 1 : 0;
    return {
      aGender: inferPartnerGender(state.partners[idx], idx, state.partners),
      tGender: inferPartnerGender(state.partners[tIdx], tIdx, state.partners),
    };
  };

  const pickCardForRound = (
    round: HeatRound,
    kind: HeatCardKind | 'random',
    usedIds: string[],
    respectCap: boolean,
    excludeId?: string | null,
    forActiveIdx: 0 | 1 = session.activeIndex
  ): HeatCard => {
    const {aGender, tGender} = getGendersForActiveIndex(forActiveIdx);
    const roundPool = HEAT_CARDS.filter((c) => {
      if (c.round !== round) return false;
      if (kind !== 'random' && c.kind !== kind) return false;
      if (respectCap && c.intensity > effectiveMax) return false;
      return isPromptCompatibleWithTargetGender(
        `${c.title} ${c.prompt}`,
        tGender,
        aGender
      );
    });
    const fallbackPool = HEAT_CARDS.filter(
      (c) =>
        c.round === round &&
        (kind === 'random' || c.kind === kind) &&
        isPromptCompatibleWithTargetGender(
          `${c.title} ${c.prompt}`,
          tGender,
          aGender
        )
    );
    const basePool =
      roundPool.length > 0
        ? roundPool
        : fallbackPool.length > 0
          ? fallbackPool
          : HEAT_CARDS.filter((c) => c.round === round);

    const unused = basePool.filter(
      (c) => !usedIds.includes(c.id) && c.id !== excludeId
    );
    const finalPool =
      unused.length > 0
        ? unused
        : basePool.filter((c) => c.id !== excludeId);
    const candidates = finalPool.length > 0 ? finalPool : basePool;
    return candidates[Math.floor(Math.random() * candidates.length)];
  };

  const pickPenaltyForRound = (
    round: HeatRound,
    excludeId?: string | null
  ): HeatPenalty => {
    const pool = HEAT_PENALTIES.filter(
      (p) =>
        p.minRound <= round &&
        p.id !== excludeId &&
        isPromptCompatibleWithTargetGender(
          `${p.title} ${p.description}`,
          targetGender,
          activeGender
        )
    );
    const candidates = pool.length > 0 ? pool : HEAT_PENALTIES;
    return candidates[Math.floor(Math.random() * candidates.length)];
  };

  const startNewGame = (turnsPerRound: 4 | 6 | 8, startIdx: 0 | 1) => {
    const firstCard = pickCardForRound(
      1,
      session.selectedKind,
      [],
      session.respectCap,
      null,
      startIdx
    );
    setSession({
      phase: 'playing',
      turnsPerRound,
      round: 1,
      turnInRound: 1,
      heat: 12,
      activeIndex: startIdx,
      selectedKind: session.selectedKind,
      respectCap: session.respectCap,
      currentCardId: firstCard.id,
      activePenaltyId: null,
      usedCardIds: [firstCard.id],
      completedCount: 0,
      penaltiesCount: 0,
    });
  };

  const advanceTurn = (opts: {
    wasPenalty: boolean;
    nextKind?: HeatCardKind | 'random';
  }) => {
    const meta = HEAT_ROUND_META[session.round];
    const delta = opts.wasPenalty ? meta.heatGainPenalty : meta.heatGainSuccess;
    const nextCompleted = opts.wasPenalty
      ? session.completedCount
      : session.completedCount + 1;
    const nextPenalties = opts.wasPenalty
      ? session.penaltiesCount + 1
      : session.penaltiesCount;

    if (session.turnInRound >= session.turnsPerRound) {
      if (session.round === 3) {
        setSession((prev) => ({
          ...prev,
          phase: 'finished',
          heat: Math.min(100, Math.max(prev.heat + delta, 96)),
          activePenaltyId: null,
          completedCount: nextCompleted,
          penaltiesCount: nextPenalties,
        }));
        onCompleteHeatChallenge({
          id: `heat-finale-${Date.now()}`,
          category: 'adevar-provocare',
          intensity: Math.min(5, Math.max(3, effectiveMax)) as Challenge['intensity'],
          title: 'Heat Meter · Sesiune în 3 runde completă',
          description: `Joc progresiv finalizat (${nextCompleted} provocări, ${nextPenalties} penalizări erotice).`,
        });
        return;
      }

      const nextRound = (session.round + 1) as HeatRound;
      const nextRoundMeta = HEAT_ROUND_META[nextRound];
      const nextHeat = Math.min(
        100,
        Math.max(nextRoundMeta.minHeat, session.heat + delta)
      );
      const nextKind = opts.nextKind ?? session.selectedKind;
      const nextIdx: 0 | 1 = session.activeIndex === 0 ? 1 : 0;
      const card = pickCardForRound(
        nextRound,
        nextKind,
        session.usedCardIds,
        session.respectCap,
        null,
        nextIdx
      );
      setSession((prev) => ({
        ...prev,
        round: nextRound,
        turnInRound: 1,
        heat: nextHeat,
        activeIndex: nextIdx,
        selectedKind: nextKind,
        currentCardId: card.id,
        activePenaltyId: null,
        usedCardIds: [...prev.usedCardIds, card.id],
        completedCount: nextCompleted,
        penaltiesCount: nextPenalties,
      }));
      onSwapTurn();
      return;
    }

    const nextHeat = Math.min(meta.maxHeat, session.heat + delta);
    const nextKind = opts.nextKind ?? session.selectedKind;
    const nextIdx: 0 | 1 = session.activeIndex === 0 ? 1 : 0;
    const card = pickCardForRound(
      session.round,
      nextKind,
      session.usedCardIds,
      session.respectCap,
      session.currentCardId,
      nextIdx
    );
    setSession((prev) => ({
      ...prev,
      turnInRound: prev.turnInRound + 1,
      heat: nextHeat,
      activeIndex: nextIdx,
      selectedKind: nextKind,
      currentCardId: card.id,
      activePenaltyId: null,
      usedCardIds: [...prev.usedCardIds, card.id],
      completedCount: nextCompleted,
      penaltiesCount: nextPenalties,
    }));
    onSwapTurn();
  };

  const handleDrawAnother = (kindOverride?: HeatCardKind | 'random') => {
    const kind = kindOverride ?? session.selectedKind;
    const card = pickCardForRound(
      session.round,
      kind,
      session.usedCardIds,
      session.respectCap,
      session.currentCardId
    );
    setSession((prev) => ({
      ...prev,
      selectedKind: kind,
      currentCardId: card.id,
      activePenaltyId: null,
      usedCardIds: prev.usedCardIds.includes(card.id)
        ? prev.usedCardIds
        : [...prev.usedCardIds, card.id],
    }));
  };

  const handleRefuseTriggerPenalty = () => {
    const penalty = pickPenaltyForRound(session.round, session.activePenaltyId);
    setSession((prev) => ({
      ...prev,
      activePenaltyId: penalty.id,
    }));
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const heatColor =
    session.heat >= 67
      ? 'from-[#E11D48] via-rose-500 to-amber-400'
      : session.heat >= 34
        ? 'from-orange-500 via-[#E11D48] to-amber-300'
        : 'from-rose-400 to-[#D4AF37]';

  if (session.phase === 'setup') {
    return (
      <div className="rounded-3xl border border-[#E11D48]/35 bg-gradient-to-br from-[#1B0911] via-[#12090D] to-[#0B0608] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FDE68A]">
              <Thermometer className="w-4 h-4 text-[#E11D48]" />
              <span>Joc progresiv în 3 runde</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Heat Meter · Adevăr, Provocare sau Fantezie
            </h2>
            <p className="text-sm text-rose-100/80 max-w-2xl leading-relaxed">
              Intensitatea urcă automat cu fiecare rundă (Încălzire → Tachinare → Fără Inhibiții). Cine refuză o carte primește automat o{' '}
              <strong className="text-white">penalizare erotică jucăușă</strong> cu cronometru.
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-[#2A0E19] border border-[#E11D48]/40 flex items-center justify-center shrink-0">
            <Flame className="w-7 h-7 text-[#E11D48]" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {([1, 2, 3] as HeatRound[]).map((r) => {
            const m = HEAT_ROUND_META[r];
            return (
              <div
                key={r}
                className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[#FDE68A]">
                  <span>{m.name}</span>
                  <span>{m.intensityLabel}</span>
                </div>
                <p className="text-xs text-rose-200/70 leading-relaxed">
                  {m.subtitle}
                </p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-3">
            <div className="text-xs font-semibold text-white">
              Durata partidei (ture per rundă)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([4, 6, 8] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() =>
                    setSession((prev) => ({...prev, turnsPerRound: cnt}))
                  }
                  className={`min-h-[44px] rounded-xl text-xs font-semibold transition-all ${
                    session.turnsPerRound === cnt
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-[#170C12] border border-white/10 text-rose-100/80'
                  }`}
                >
                  {cnt} / rundă ({cnt * 3} total)
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-3">
            <div className="text-xs font-semibold text-white">
              Cine începe prima tură?
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([0, 1] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setSession((prev) => ({...prev, activeIndex: idx}))
                  }
                  className={`min-h-[44px] rounded-xl text-xs font-semibold transition-all ${
                    session.activeIndex === idx
                      ? 'bg-[#D4AF37] text-[#070507]'
                      : 'bg-[#170C12] border border-white/10 text-rose-100/80'
                  }`}
                >
                  {state.partners[idx].name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0A0608] p-4">
          <div>
            <div className="text-xs font-semibold text-white">
              Respectă limita de cuplu (Nivel {effectiveMax}/5) în Runda 3?
            </div>
            <p className="text-[11px] text-rose-200/70 mt-0.5">
              Dacă oprești această opțiune, Runda 3 deblochează automat și cărțile de nivel 5/5.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setSession((prev) => ({...prev, respectCap: !prev.respectCap}))
            }
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
              session.respectCap
                ? 'bg-white/10 text-rose-100 border border-white/15'
                : 'bg-[#E11D48] text-white'
            }`}
          >
            {session.respectCap ? `Limitat la ${effectiveMax}/5` : 'Fără limite în Runda 3'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => startNewGame(session.turnsPerRound, session.activeIndex)}
          className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98] transition-all"
        >
          <Flame className="w-4 h-4" />
          <span>Începe Runda 1 · Aprinde Heat Meter-ul</span>
        </button>
      </div>
    );
  }

  if (session.phase === 'finished') {
    return (
      <div className="rounded-3xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#230B14] via-[#12090D] to-[#0A0608] p-6 sm:p-8 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center mx-auto">
          <Trophy className="w-8 h-8 text-[#FDE68A]" />
        </div>
        <div className="space-y-2">
          <div className="text-xs font-mono-nums uppercase tracking-wider text-[#FDE68A]">
            Heat Meter: {session.heat}% · Nivel Maxim Atins
          </div>
          <h2 className="font-display text-3xl font-semibold text-white">
            Seară incendiară completă!
          </h2>
          <p className="text-sm text-rose-100/80 max-w-md mx-auto">
            {state.partners[0].name} și {state.partners[1].name}, ați trecut prin toate cele 3 runde progresive și ați primit +20 puncte în recompense.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3">
            <div className="text-xl font-mono-nums font-bold text-[#FDE68A]">
              {session.heat}%
            </div>
            <div className="text-[11px] text-rose-200/70">Heat maxim</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3">
            <div className="text-xl font-mono-nums font-bold text-white">
              {session.completedCount}
            </div>
            <div className="text-[11px] text-rose-200/70">Provocări</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3">
            <div className="text-xl font-mono-nums font-bold text-[#FB7185]">
              {session.penaltiesCount}
            </div>
            <div className="text-[11px] text-rose-200/70">Penalizări</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => startNewGame(session.turnsPerRound, session.activeIndex)}
            className="min-h-[48px] px-6 rounded-2xl bg-[#E11D48] text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Flame className="w-4 h-4" />
            <span>Joacă o partidă nouă</span>
          </button>
          <button
            type="button"
            onClick={() => setSession(DEFAULT_HEAT_SESSION)}
            className="min-h-[48px] px-6 rounded-2xl border border-white/15 bg-white/5 text-rose-100 text-sm font-medium"
          >
            Schimbă setările
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Heat Meter Header Card */}
      <div className="rounded-3xl border border-[#E11D48]/35 bg-[#12090D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FDE68A]">
              <Flame className="w-4 h-4 text-[#E11D48]" />
              <span>{roundMeta.name}</span>
            </div>
            <p className="text-xs text-rose-200/70 mt-0.5">
              Tura {session.turnInRound} din {session.turnsPerRound} ·{' '}
              {roundMeta.intensityLabel}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono-nums text-sm font-bold text-[#FDE68A] px-3 py-1 rounded-xl bg-[#240B15] border border-[#D4AF37]/35">
              HEAT {session.heat}%
            </span>
            <button
              type="button"
              onClick={() => setSession(DEFAULT_HEAT_SESSION)}
              title="Resetează jocul"
              className="min-h-[38px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-200/80 hover:text-white flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Animated Heat Progress Bar */}
        <div className="space-y-1.5">
          <div className="h-4 w-full rounded-full bg-[#070507] border border-white/10 overflow-hidden p-0.5">
            <motion.div
              animate={{width: `${Math.max(8, session.heat)}%`}}
              transition={{type: 'spring', stiffness: 120, damping: 20}}
              className={`h-full rounded-full bg-gradient-to-r ${heatColor} shadow-[0_0_16px_rgba(225,29,72,0.55)]`}
            />
          </div>
          <div className="flex justify-between text-[11px] text-rose-200/60 font-medium">
            <span className={session.round === 1 ? 'text-[#FDE68A]' : ''}>
              1. Încălzire
            </span>
            <span className={session.round === 2 ? 'text-[#FDE68A]' : ''}>
              2. Tachinare
            </span>
            <span className={session.round === 3 ? 'text-[#FB7185]' : ''}>
              3. Fără Inhibiții
            </span>
          </div>
        </div>

        {/* Turn + Type Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10">
          <div className="text-xs text-rose-100/85">
            Rândul:{' '}
            <strong className="text-white">
              {activePartner.name} ({getGenderRoleShort(activeGender)})
            </strong>{' '}
            <span className="text-rose-200/60">
              → către {targetPartner.name} ({getGenderRoleShort(targetGender)})
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                {id: 'random', label: 'Surpriză'},
                {id: 'adevar', label: 'Adevăr'},
                {id: 'provocare', label: 'Provocare'},
                {id: 'fantezie', label: 'Fantezie'},
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleDrawAnother(opt.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                  session.selectedKind === opt.id
                    ? 'bg-[#E11D48] text-white'
                    : 'bg-[#0A0608] border border-white/10 text-rose-200/75 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Penalty Card OR Active Challenge Card */}
      {currentPenalty ? (
        <motion.div
          key={currentPenalty.id}
          initial={{opacity: 0, scale: 0.97}}
          animate={{opacity: 1, scale: 1}}
          className="rounded-3xl border-2 border-amber-400/60 bg-gradient-to-br from-[#2B120C] via-[#1B0B12] to-[#0D0609] p-6 space-y-5 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-[#FDE68A]">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Penalizare Erotică</span>
            </span>
            <button
              type="button"
              onClick={handleRefuseTriggerPenalty}
              className="text-xs text-amber-200/80 hover:text-white flex items-center gap-1"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Altă penalizare</span>
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-2xl font-semibold text-white">
              {currentPenalty.title}
            </h3>
            <p className="text-base text-rose-50/90 leading-relaxed">
              {formatChallengeText(
                currentPenalty.description,
                activePartner.name,
                targetPartner.name,
                activeGender,
                targetGender
              )}
            </p>
          </div>

          {timerInitial > 0 && (
            <div className="rounded-2xl border border-amber-400/35 bg-[#0A0608] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Timer className="w-5 h-5 text-[#FDE68A]" />
                <div>
                  <div className="text-2xl font-mono-nums font-bold text-white">
                    {formatTimer(timerSeconds)}
                  </div>
                  <div className="text-[11px] text-amber-200/75">
                    {timerFinished
                      ? 'Timpul penalizării a expirat!'
                      : 'Cronometru penalizare'}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    if (timerSeconds === 0) {
                      setTimerSeconds(timerInitial);
                      setTimerFinished(false);
                    }
                    setTimerRunning((r) => !r);
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold flex items-center gap-1.5"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pauză</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>{timerSeconds === 0 ? 'Reia' : 'Pornește'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(timerInitial);
                    setTimerFinished(false);
                  }}
                  className="min-h-[42px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100"
                >
                  Reset
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => advanceTurn({wasPenalty: true})}
            className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-amber-500 to-[#E11D48] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg active:scale-[0.98]"
          >
            <Zap className="w-4 h-4" />
            <span>
              Penalizare executată · Continuă (+{roundMeta.heatGainPenalty}% Heat)
            </span>
          </button>
        </motion.div>
      ) : currentCard ? (
        <motion.div
          key={currentCard.id}
          initial={{opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#230B14] via-[#13090E] to-[#0A0608] p-6 space-y-5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-xl border px-3 py-1 text-xs font-semibold ${KIND_LABELS[currentCard.kind].badgeClass}`}
              >
                {KIND_LABELS[currentCard.kind].label}
              </span>
              <span className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-mono-nums text-rose-200/80">
                Nivel {currentCard.intensity}/5
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleDrawAnother()}
              className="min-h-[36px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100 hover:bg-white/10 flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Altă carte</span>
            </button>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-display text-2xl font-semibold text-white">
              {currentCard.title}
            </h3>
            <p className="text-base text-rose-50/90 leading-relaxed">
              {formatChallengeText(
                currentCard.prompt,
                activePartner.name,
                targetPartner.name,
                activeGender,
                targetGender
              )}
            </p>
          </div>

          {timerInitial > 0 && (
            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Timer className="w-5 h-5 text-[#E11D48]" />
                <div>
                  <div className="text-2xl font-mono-nums font-bold text-white">
                    {formatTimer(timerSeconds)}
                  </div>
                  <div className="text-[11px] text-rose-200/70">
                    {timerFinished
                      ? 'Gata! Poți marca tura completă.'
                      : 'Cronometru integrat'}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    if (timerSeconds === 0) {
                      setTimerSeconds(timerInitial);
                      setTimerFinished(false);
                    }
                    setTimerRunning((r) => !r);
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  {timerRunning ? (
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
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(timerInitial);
                    setTimerFinished(false);
                  }}
                  className="min-h-[42px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100"
                >
                  Reset
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => advanceTurn({wasPenalty: false})}
              className="min-h-[50px] px-5 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98]"
            >
              <Heart className="w-4 h-4" />
              <span>
                Am făcut-o · +{roundMeta.heatGainSuccess}% Heat
              </span>
            </button>

            <button
              type="button"
              onClick={handleRefuseTriggerPenalty}
              className="min-h-[50px] px-5 rounded-2xl border border-amber-400/45 bg-amber-500/10 hover:bg-amber-500/20 text-[#FDE68A] text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4" />
              <span>Refuz → Primește Penalizare</span>
            </button>
          </div>
        </motion.div>
      ) : null}
    </div>
  );
};
