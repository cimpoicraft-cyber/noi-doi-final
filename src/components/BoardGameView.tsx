import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  Crown,
  Dices,
  Flame,
  Gift,
  Heart,
  HelpCircle,
  MessageSquareHeart,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Theater,
  Trophy,
  Volume2,
} from 'lucide-react';
import {motion} from 'motion/react';
import {
  BOARD_TILE_META,
  buildBoardTrack,
  drawBoardCard,
  getGenderRoleLabel,
  getGenderRoleShort,
  inferPartnerGender,
  PLAYABLE_TILE_KINDS,
  romanianDativeLui,
} from '../data/boardGameData';
import {getKamasutraPoseById} from '../data/kamasutra';
import {playTimerCompleteSound, unlockAudio} from '../lib/sound';
import {
  AppState,
  BoardGameState,
  BoardTileKind,
  BucketListItem,
  Challenge,
} from '../types';
import {PoseThumbSvg} from './KamasutraArtwork';

interface Props {
  state: AppState;
  onUpdateBoardGame: (next: BoardGameState) => void;
  onUpdatePartnerGender?: (idx: 0 | 1, gender: 'male' | 'female') => void;
  onCompleteBoardChallenge: (challenge: Challenge) => void;
  onOpenKamasutraPose: (poseId: string) => void;
  onAddToBucketList: (item: Omit<BucketListItem, 'id' | 'completed'>) => void;
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function getTileIcon(kind: BoardTileKind) {
  switch (kind) {
    case 'start':
      return Sparkles;
    case 'question':
      return MessageSquareHeart;
    case 'challenge':
      return Flame;
    case 'kamasutra':
      return Heart;
    case 'massage':
      return Sparkles;
    case 'roleplay':
      return Theater;
    case 'never':
      return HelpCircle;
    case 'bonus':
      return Gift;
    case 'finale':
      return Crown;
  }
}

const TactileDie: React.FC<{
  value: number;
  rolling: boolean;
  onClick?: () => void;
  disabled?: boolean;
}> = ({value, rolling, onClick, disabled}) => {
  const pips = PIP_POSITIONS[value] ?? [4];
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      animate={
        rolling
          ? {rotate: [0, -20, 24, -14, 0], scale: [1, 1.1, 0.94, 1]}
          : {rotate: 0, scale: 1}
      }
      transition={{duration: 0.45}}
      aria-label="Aruncă zarul"
      className="w-20 h-20 rounded-2xl border border-[#D4AF37]/60 bg-gradient-to-br from-[#2B0C18] to-[#12070B] p-3 grid grid-cols-3 grid-rows-3 gap-1 shadow-lg active:scale-95 disabled:opacity-60 shrink-0"
    >
      {Array.from({length: 9}).map((_, idx) => (
        <div key={idx} className="flex items-center justify-center">
          {pips.includes(idx) && (
            <span className="w-2.5 h-2.5 rounded-full bg-[#FDE68A] shadow-[0_0_6px_rgba(253,230,138,0.65)]" />
          )}
        </div>
      ))}
    </motion.button>
  );
};

export const BoardGameView: React.FC<Props> = ({
  state,
  onUpdateBoardGame,
  onUpdatePartnerGender,
  onCompleteBoardChallenge,
  onOpenKamasutraPose,
  onAddToBucketList,
}) => {
  const bg = state.boardGame;
  const p1 = state.partners[0];
  const p2 = state.partners[1];
  const p1Gender = inferPartnerGender(p1, 0, state.partners);
  const p2Gender = inferPartnerGender(p2, 1, state.partners);
  const activePartner = state.partners[bg.turnIndex];
  const nextPartner = state.partners[bg.turnIndex === 0 ? 1 : 0];
  const activeGender = bg.turnIndex === 0 ? p1Gender : p2Gender;
  const nextGender = bg.turnIndex === 0 ? p2Gender : p1Gender;

  const [selectedLength, setSelectedLength] = useState<24 | 36>(bg.boardLength);
  const [rolling, setRolling] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [bucketNotice, setBucketNotice] = useState('');

  // Local countdown timer for active card
  const [timerSec, setTimerSec] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);

  const track = useMemo(() => buildBoardTrack(bg.boardLength), [bg.boardLength]);

  useEffect(() => {
    const dur = bg.activeCard?.durationSeconds || 0;
    setTimerSec(dur);
    setTimerRunning(false);
    setTimerDone(false);
  }, [bg.activeCard?.tileIndex, bg.activeCard?.title, bg.stage]);

  useEffect(() => {
    if (!timerRunning) return;
    if (timerSec <= 0) {
      setTimerRunning(false);
      setTimerDone(true);
      playTimerCompleteSound();
      return;
    }
    const id = window.setInterval(() => {
      setTimerSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSec]);

  const startNewGame = (length: 24 | 36) => {
    unlockAudio();
    setBucketNotice('');
    setConfirmReset(false);
    onUpdateBoardGame({
      phase: 'playing',
      boardLength: length,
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
      visitedTileKinds: [],
      updatedAtMs: Date.now(),
    });
  };

  const handleRollDice = () => {
    if (rolling || bg.stage !== 'idle') return;
    unlockAudio();
    setRolling(true);
    setBucketNotice('');

    window.setTimeout(() => {
      const currentPos = bg.positions[bg.turnIndex];
      const visitedSet = new Set<BoardTileKind>(bg.visitedTileKinds ?? []);
      const missingKinds = PLAYABLE_TILE_KINDS.filter(
        (k) => !visitedSet.has(k)
      );

      const candidateRolls = [1, 2, 3, 4, 5, 6];
      let roll: number;

      if (missingKinds.length > 0) {
        const directHits = candidateRolls.filter((d) => {
          const target = currentPos + d;
          return (
            target < bg.boardLength &&
            missingKinds.includes(track[target]?.kind)
          );
        });

        if (directHits.length > 0) {
          roll = directHits[Math.floor(Math.random() * directHits.length)];
        } else {
          const nonFinaleRolls = candidateRolls.filter(
            (d) => currentPos + d < bg.boardLength
          );
          if (nonFinaleRolls.length > 0) {
            // Prefer steps that put an unvisited option within [1..6] on the following roll
            const setupRolls = nonFinaleRolls.filter((d) =>
              candidateRolls.some((d2) => {
                const target2 = currentPos + d + d2;
                return (
                  target2 < bg.boardLength &&
                  missingKinds.includes(track[target2]?.kind)
                );
              })
            );
            const pool = setupRolls.length > 0 ? setupRolls : nonFinaleRolls;
            roll = pool[Math.floor(Math.random() * pool.length)];
          } else {
            roll = Math.floor(Math.random() * 6) + 1;
          }
        }
      } else {
        roll = Math.floor(Math.random() * 6) + 1;
      }

      const nextPos = Math.min(bg.boardLength, currentPos + roll);
      const nextPositions: [number, number] = [...bg.positions] as [
        number,
        number,
      ];
      nextPositions[bg.turnIndex] = nextPos;

      const landedTileKind = track[nextPos]?.kind;
      if (landedTileKind && PLAYABLE_TILE_KINDS.includes(landedTileKind)) {
        visitedSet.add(landedTileKind);
      }

      const {card, promptId} = drawBoardCard(
        nextPos,
        bg.boardLength,
        state,
        bg.usedPromptIds
      );

      const nextStage: BoardGameState['stage'] =
        card.kind === 'finale'
          ? 'finale'
          : card.kind === 'question'
            ? 'question'
            : 'action';

      const nextUsed = [
        ...bg.usedPromptIds,
        promptId,
        ...(card.followUpId ? [card.followUpId] : []),
      ].slice(-200);

      setRolling(false);
      onUpdateBoardGame({
        ...bg,
        positions: nextPositions,
        lastRoll: roll,
        turnsPlayed: bg.turnsPlayed + 1,
        stage: nextStage,
        selectedAnswer: '',
        customAnswerNote: '',
        activeCard: card,
        usedPromptIds: nextUsed,
        visitedTileKinds: Array.from(visitedSet),
        updatedAtMs: Date.now(),
      });
    }, 450);
  };

  const handleConfirmQuestionAnswer = () => {
    const answerText =
      bg.customAnswerNote.trim() || bg.selectedAnswer.trim();
    if (!answerText || !bg.activeCard) return;
    onUpdateBoardGame({
      ...bg,
      stage: 'followup',
      questionsAnswered: bg.questionsAnswered + 1,
      updatedAtMs: Date.now(),
    });
  };

  const handleRedrawCard = () => {
    if (!bg.activeCard) return;
    const {card, promptId} = drawBoardCard(
      bg.activeCard.tileIndex,
      bg.boardLength,
      state,
      bg.usedPromptIds
    );
    const nextStage: BoardGameState['stage'] =
      card.kind === 'finale'
        ? 'finale'
        : card.kind === 'question'
          ? 'question'
          : 'action';
    const nextUsed = [
      ...bg.usedPromptIds,
      promptId,
      ...(card.followUpId ? [card.followUpId] : []),
    ].slice(-200);

    onUpdateBoardGame({
      ...bg,
      stage: nextStage,
      selectedAnswer: '',
      customAnswerNote: '',
      activeCard: card,
      usedPromptIds: nextUsed,
      updatedAtMs: Date.now(),
    });
  };

  const handleCompleteTurn = () => {
    if (!bg.activeCard) return;
    const card = bg.activeCard;
    const pointsGain =
      card.kind === 'finale'
        ? 50
        : bg.stage === 'followup'
          ? 25
          : card.kind === 'bonus'
            ? 30
            : 20;

    const nextScores: [number, number] = [...bg.scores] as [number, number];
    nextScores[bg.turnIndex] += pointsGain;

    onCompleteBoardChallenge({
      id: `board-${card.tileIndex}-${Date.now()}`,
      category: 'seara-weekend',
      intensity: card.intensity,
      title: `Tabla Noi Doi: ${card.followUpTitle || card.title}`,
      description:
        bg.stage === 'followup'
          ? `${activePartner.name} a răspuns: „${bg.customAnswerNote.trim() || bg.selectedAnswer}” · Provocare: ${card.followUpAction}`
          : card.prompt,
      kamasutraPoseId: card.kamasutraPoseId,
      durationSeconds: card.durationSeconds,
    });

    if (card.kind === 'finale') {
      onUpdateBoardGame({
        ...bg,
        phase: 'finished',
        scores: nextScores,
        stage: 'idle',
        updatedAtMs: Date.now(),
      });
      return;
    }

    onUpdateBoardGame({
      ...bg,
      scores: nextScores,
      turnIndex: bg.turnIndex === 0 ? 1 : 0,
      stage: 'idle',
      selectedAnswer: '',
      customAnswerNote: '',
      activeCard: null,
      updatedAtMs: Date.now(),
    });
  };

  const activePose = bg.activeCard?.kamasutraPoseId
    ? getKamasutraPoseById(bg.activeCard.kamasutraPoseId)
    : undefined;

  // =========================================================================
  // 1. TITLE SCREEN
  // =========================================================================
  if (bg.phase === 'title') {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#2A0B18] via-[#15080E] to-[#0C0609] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FDE68A]">
                Joc complet de cuplu · Stil Monogamy
              </p>
              <h2 className="font-display text-3xl font-semibold text-white mt-1">
                Traseul Pasiunii
              </h2>
              <p className="text-sm text-rose-100/80 mt-2 leading-relaxed max-w-xl">
                Aruncați zarul pe rând și lăsați tabla să vă poarte prin toate jocurile și fanteziile aplicației, de la preludiu până la finalul fără limite.
              </p>
            </div>
            <div className="w-16 h-16 rounded-2xl border border-[#D4AF37]/50 bg-[#1B0911] flex items-center justify-center shrink-0">
              <Dices className="w-8 h-8 text-[#FDE68A]" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/10 bg-[#0D0609]/80 p-4 space-y-1">
              <div className="text-xs font-semibold text-[#FB7185]">
                1 · 3 Nivele de Intensitate
              </div>
              <p className="text-xs text-rose-200/70 leading-relaxed">
                Nivel 1 (Preludiu), Nivel 2 (Joc & Tensiune), Nivel 3 (Pasiune maximă), adaptate automat la limita voastră comună.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0D0609]/80 p-4 space-y-1">
              <div className="text-xs font-semibold text-[#FDE68A]">
                2 · Întrebare → Provocare
              </div>
              <p className="text-xs text-rose-200/70 leading-relaxed">
                Când cazi pe o întrebare despre fantezii sau dorințe, răspunzi sincer și se deblochează automat provocarea de continuare!
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0D0609]/80 p-4 space-y-1">
              <div className="text-xs font-semibold text-emerald-300">
                3 · Toată aplicația pe tablă
              </div>
              <p className="text-xs text-rose-200/70 leading-relaxed">
                Kamasutra ilustrat, Harta Corpului, Masaj, Roleplay, Nu am făcut niciodată, Bonus Fantezii și sincronizare live pe ambele telefoane.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-medium text-rose-200/80">
              Alege lungimea partidei
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    len: 24 as const,
                    title: 'Partidă Rapidă · 24 căsuțe',
                    sub: '3 nivele × 8 căsuțe (~25–35 minute)',
                  },
                  {
                    len: 36 as const,
                    title: 'Seară Completă · 36 căsuțe',
                    sub: '3 nivele × 12 căsuțe (~45–60 minute)',
                  },
                ]
              ).map((opt) => (
                <button
                  key={opt.len}
                  type="button"
                  onClick={() => setSelectedLength(opt.len)}
                  className={`min-h-[68px] rounded-2xl border p-4 text-left transition-all ${
                    selectedLength === opt.len
                      ? 'border-[#E11D48] bg-[#2D0D1A] text-white'
                      : 'border-white/10 bg-[#0D0609] text-rose-100/80 hover:border-white/25'
                  }`}
                >
                  <div className="text-sm font-semibold">{opt.title}</div>
                  <div className="text-xs text-rose-200/65 mt-0.5">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-3 text-xs text-rose-100/85">
              {(
                [
                  {idx: 0 as const, partner: p1, gender: p1Gender, dotClass: 'rotate-45 bg-[#E11D48]'},
                  {idx: 1 as const, partner: p2, gender: p2Gender, dotClass: 'rounded-full bg-[#D4AF37]'},
                ]
              ).map(({idx, partner, gender, dotClass}) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0D0609] px-3 py-2"
                >
                  <span
                    className={`w-3 h-3 border border-white/70 inline-block shrink-0 ${dotClass}`}
                  />
                  <span className="font-semibold text-white">{partner.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePartnerGender?.(
                        idx,
                        gender === 'female' ? 'male' : 'female'
                      )
                    }
                    title="Apasă pentru a schimba rolul Fată / Băiat"
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                      gender === 'female'
                        ? 'border-[#E11D48]/50 bg-[#E11D48]/20 text-rose-200'
                        : 'border-sky-400/45 bg-sky-500/15 text-sky-200'
                    }`}
                  >
                    {getGenderRoleLabel(gender)}
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => startNewGame(selectedLength)}
              className="min-h-[52px] px-7 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/30 active:scale-[0.98] transition-all"
            >
              <Dices className="w-5 h-5" />
              <span>Începe Traseul Pasiunii</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. VICTORY / FINALE SCREEN
  // =========================================================================
  if (bg.phase === 'finished') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="rounded-3xl border border-[#D4AF37]/50 bg-gradient-to-br from-[#2B0C18] to-[#12090D] p-6 sm:p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 flex items-center justify-center mx-auto">
            <Trophy className="w-8 h-8 text-[#FDE68A]" />
          </div>

          <div>
            <h2 className="font-display text-3xl font-semibold text-white">
              Traseu completat împreună!
            </h2>
            <p className="text-sm text-rose-100/80 mt-2 leading-relaxed">
              Ați parcurs toate nivelele și ați ajuns la Marea Fantezie Finală. Restul nopții vă aparține complet.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5">
              <div className="text-[11px] text-rose-200/65">{p1.name}</div>
              <div className="font-mono-nums text-xl font-bold text-[#FB7185] mt-0.5">
                {bg.scores[0]} pct
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5">
              <div className="text-[11px] text-rose-200/65">{p2.name}</div>
              <div className="font-mono-nums text-xl font-bold text-[#FDE68A] mt-0.5">
                {bg.scores[1]} pct
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5">
              <div className="text-[11px] text-rose-200/65">Runde jucate</div>
              <div className="font-mono-nums text-xl font-bold text-white mt-0.5">
                {bg.turnsPlayed}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5">
              <div className="text-[11px] text-rose-200/65">Întrebări intime</div>
              <div className="font-mono-nums text-xl font-bold text-emerald-300 mt-0.5">
                {bg.questionsAnswered}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => startNewGame(bg.boardLength)}
              className="min-h-[50px] px-6 rounded-2xl bg-[#E11D48] text-white text-sm font-semibold flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Joacă din nou</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateBoardGame({
                  ...bg,
                  phase: 'title',
                  updatedAtMs: Date.now(),
                })
              }
              className="min-h-[50px] px-5 rounded-2xl border border-white/15 bg-white/5 text-sm text-rose-100"
            >
              Schimbă lungimea tablei
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. ACTIVE BOARD GAME LOOP
  // =========================================================================
  const levelGroups: Array<{level: 1 | 2 | 3; title: string; subtitle: string}> = [
    {
      level: 1,
      title: 'Nivel 1 · Preludiu & Apropiere',
      subtitle: 'Încălzire senzorială, atingeri și întrebări de chimie',
    },
    {
      level: 2,
      title: 'Nivel 2 · Joc, Roluri & Tensiune',
      subtitle: 'Fantezii secrete, Kamasutra, Masaj și Roleplay',
    },
    {
      level: 3,
      title: 'Nivel 3 · Pasiune & Fără Limite',
      subtitle: 'Intensitate maximă până la Marea Fantezie Finală',
    },
  ];

  const activeLevel =
    bg.activeCard?.level ??
    track[bg.positions[bg.turnIndex]]?.level ??
    1;

  return (
    <div className="space-y-5">
      {/* Compact Scoreboard & Active Turn Header */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="grid grid-cols-2 gap-3 flex-1">
          {([0, 1] as const).map((idx) => {
            const isTurn = bg.turnIndex === idx;
            const pos = bg.positions[idx];
            const pGender = idx === 0 ? p1Gender : p2Gender;
            return (
              <div
                key={idx}
                className={`rounded-2xl border p-3.5 transition-all ${
                  isTurn
                    ? idx === 0
                      ? 'border-[#E11D48] bg-[#240B14]'
                      : 'border-[#D4AF37] bg-[#1E1409]'
                    : 'border-white/10 bg-[#0A0608]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {idx === 0 ? (
                      <span className="w-3.5 h-3.5 rotate-45 bg-[#E11D48] border border-white/80 shrink-0" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full bg-[#D4AF37] border border-white/80 shrink-0" />
                    )}
                    <span className="text-sm font-semibold text-white truncate">
                      {state.partners[idx].name}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border shrink-0 ${
                        pGender === 'female'
                          ? 'border-[#E11D48]/45 bg-[#E11D48]/15 text-rose-200'
                          : 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                      }`}
                    >
                      {getGenderRoleShort(pGender)}
                    </span>
                  </div>
                  {isTurn && (
                    <span className="text-[11px] font-semibold text-[#FDE68A] shrink-0">
                      Rândul acum
                    </span>
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between text-xs text-rose-200/75 font-mono-nums">
                  <span>
                    Căsuța {String(pos).padStart(2, '0')}/{bg.boardLength}
                  </span>
                  <span className="font-semibold text-white">
                    {bg.scores[idx]} pct
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-[#0A0608] text-xs text-rose-200/85 hover:text-white flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Joc nou</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateBoardGame({
                    ...bg,
                    phase: 'title',
                    updatedAtMs: Date.now(),
                  })
                }
                className="min-h-[44px] px-3.5 rounded-xl bg-rose-700 text-xs font-semibold text-white"
              >
                Confirmă reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-3 rounded-xl border border-white/15 bg-[#0A0608] text-xs text-rose-100"
              >
                Anulează
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Play Stage: Die Roll OR Drawn Card (Question -> Follow-up / Action) */}
      <div className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#1C0A13] to-[#10070B] p-5 sm:p-6">
        {bg.stage === 'idle' && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <TactileDie
                value={bg.lastRoll ?? 4}
                rolling={rolling}
                onClick={handleRollDice}
                disabled={rolling}
              />
              <div>
                <div className="text-xs font-semibold text-[#FDE68A]">
                  Nivel activ: {activeLevel}/3 · Runda #{bg.turnsPlayed + 1} ·{' '}
                  {getGenderRoleLabel(activeGender)} · Opțiuni atinse:{' '}
                  {(bg.visitedTileKinds ?? []).length}/{PLAYABLE_TILE_KINDS.length}
                </div>
                <h3 className="font-display text-2xl font-semibold text-white mt-0.5">
                  Aruncă zarul, {activePartner.name}!
                </h3>
                <p className="text-xs text-rose-200/75 mt-1 leading-relaxed">
                  {bg.lastRoll !== null
                    ? `Ultima aruncare a fost ${bg.lastRoll}. Acum e rândul ${romanianDativeLui(activePartner.name, activeGender)} (${getGenderRoleShort(activeGender)}) să avanseze de la căsuța ${bg.positions[bg.turnIndex]}.`
                    : `Apasă pe zar sau pe buton pentru a face prima mutare pe tabla cu ${bg.boardLength} căsuțe.`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRollDice}
              disabled={rolling}
              className="w-full sm:w-auto min-h-[52px] px-6 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] disabled:opacity-55 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98] transition-all shrink-0"
            >
              <Dices className="w-5 h-5" />
              <span>{rolling ? 'Se rostogolește...' : 'Aruncă zarul'}</span>
            </button>
          </div>
        )}

        {/* DRAWN CARD: QUESTION -> FOLLOW-UP OR DIRECT ACTION */}
        {bg.stage !== 'idle' && bg.activeCard && (
          <div className="space-y-5">
            {/* Card header strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-lg bg-[#2B0E1A] border border-[#E11D48]/40 font-mono-nums text-xs font-semibold text-white">
                  Căsuța {String(bg.activeCard.tileIndex).padStart(2, '0')}
                </span>
                <span className="text-xs font-semibold text-[#FDE68A]">
                  Nivel {bg.activeCard.level} ·{' '}
                  {BOARD_TILE_META[bg.activeCard.kind].label}
                </span>
                {bg.lastRoll && (
                  <span className="text-xs text-rose-200/70 font-mono-nums">
                    (Zar: {bg.lastRoll})
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleRedrawCard}
                className="min-h-[38px] px-3 rounded-xl border border-white/15 bg-[#0A0608] text-xs text-rose-200/85 hover:text-white flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Schimbă cartonașul</span>
              </button>
            </div>

            {/* STAGE A: QUESTION (Monogamy Step 1) */}
            {bg.stage === 'question' && (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-[#FDE68A]">
                    Pasul 1/2 · Răspunde sincer înainte de provocare
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-white mt-1 leading-snug">
                    {bg.activeCard.prompt}
                  </h3>
                </div>

                {bg.activeCard.questionOptions &&
                  bg.activeCard.questionOptions.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {bg.activeCard.questionOptions.map((opt) => {
                        const selected = bg.selectedAnswer === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              onUpdateBoardGame({
                                ...bg,
                                selectedAnswer: opt,
                                updatedAtMs: Date.now(),
                              })
                            }
                            className={`min-h-[48px] rounded-2xl border px-4 py-2.5 text-left text-xs font-medium transition-all ${
                              selected
                                ? 'border-[#E11D48] bg-[#E11D48] text-white'
                                : 'border-white/15 bg-[#0A0608] text-rose-100/85 hover:border-white/30'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}

                <div>
                  <label className="block text-xs text-rose-200/70 mb-1.5">
                    Sau scrie propriul răspuns / detaliu (opțional)
                  </label>
                  <input
                    type="text"
                    value={bg.customAnswerNote}
                    onChange={(e) =>
                      onUpdateBoardGame({
                        ...bg,
                        customAnswerNote: e.target.value,
                        updatedAtMs: Date.now(),
                      })
                    }
                    placeholder="Scrie sincer ce îți trece prin minte..."
                    className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateBoardGame({
                        ...bg,
                        selectedAnswer: 'Prefer să sărim la atingere directă',
                        stage: 'followup',
                        updatedAtMs: Date.now(),
                      });
                    }}
                    className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-[#0A0608] text-xs text-rose-200/80"
                  >
                    Treci direct la provocare
                  </button>

                  <button
                    type="button"
                    disabled={
                      !bg.selectedAnswer.trim() && !bg.customAnswerNote.trim()
                    }
                    onClick={handleConfirmQuestionAnswer}
                    className="min-h-[50px] px-6 rounded-2xl bg-gradient-to-r from-[#D4AF37] to-[#B45309] disabled:opacity-45 text-[#070507] text-sm font-bold flex items-center gap-2"
                  >
                    <span>Confirmă răspunsul & Vezi provocarea</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STAGE B: FOLLOW-UP CHALLENGE (UNLOCKED AFTER QUESTION) OR DIRECT MODULE CARD */}
            {(bg.stage === 'followup' ||
              bg.stage === 'action' ||
              bg.stage === 'finale') && (
              <div className="space-y-4">
                {bg.stage === 'followup' && (
                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#1B1209] p-4 space-y-1">
                    <div className="text-[11px] font-semibold text-[#FDE68A]">
                      Răspunsul {romanianDativeLui(activePartner.name, activeGender)} ({getGenderRoleLabel(activeGender)})
                    </div>
                    <p className="text-sm text-white">
                      „{bg.customAnswerNote.trim() || bg.selectedAnswer}”
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="text-xs font-semibold text-[#FB7185]">
                      {bg.stage === 'followup'
                        ? `Pasul 2/2 · Continuă cu provocarea: ${bg.activeCard.followUpTitle || ''}`
                        : bg.activeCard.title}
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-white leading-snug">
                      {bg.stage === 'followup'
                        ? bg.activeCard.followUpAction
                        : bg.activeCard.prompt}
                    </h3>
                    {bg.stage === 'finale' && bg.activeCard.followUpAction && (
                      <p className="text-xs text-[#FDE68A] leading-relaxed">
                        {bg.activeCard.followUpAction}
                      </p>
                    )}
                  </div>

                  {activePose && (
                    <div className="sm:w-44 rounded-2xl border border-white/15 bg-[#0A0608] p-3 text-center space-y-2 shrink-0">
                      <PoseThumbSvg poseId={activePose.id} />
                      <div className="text-xs font-medium text-white truncate">
                        {activePose.name}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenKamasutraPose(activePose.id)}
                        className="w-full min-h-[36px] rounded-xl bg-white/10 text-[11px] font-medium text-[#FDE68A]"
                      >
                        Vezi ghid poziție →
                      </button>
                    </div>
                  )}
                </div>

                {/* Built-in Timer when card has duration */}
                {bg.activeCard.durationSeconds &&
                  bg.activeCard.durationSeconds > 0 && (
                    <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono-nums text-2xl font-bold text-white">
                          {String(Math.floor(timerSec / 60)).padStart(2, '0')}:
                          {String(timerSec % 60).padStart(2, '0')}
                        </span>
                        {timerDone && (
                          <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1">
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Timp expirat!</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            unlockAudio();
                            setTimerDone(false);
                            setTimerRunning((r) => !r);
                          }}
                          className="min-h-[40px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          {timerRunning ? (
                            <>
                              <Pause className="w-3.5 h-3.5" />
                              <span>Pauză</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              <span>Pornește cronometrul</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTimerRunning(false);
                            setTimerDone(false);
                            setTimerSec(bg.activeCard?.durationSeconds || 60);
                          }}
                          className="min-h-[40px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100"
                        >
                          Reset
                        </button>
                      </div>
                    </div>
                  )}

                {bucketNotice && (
                  <p className="text-xs text-emerald-300">{bucketNotice}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onAddToBucketList({
                        title: bg.activeCard!.title,
                        description:
                          bg.stage === 'followup'
                            ? bg.activeCard!.followUpAction || bg.activeCard!.prompt
                            : bg.activeCard!.prompt,
                        intensity: bg.activeCard!.intensity,
                        isCustom: true,
                      });
                      setBucketNotice('Salvat în Bucket List pentru o altă seară!');
                    }}
                    className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-[#0A0608] text-xs text-rose-100 flex items-center gap-1.5"
                  >
                    <BookmarkPlus className="w-4 h-4 text-[#D4AF37]" />
                    <span>Salvează în Bucket List</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCompleteTurn}
                    className="min-h-[50px] px-6 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98] transition-all"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {bg.stage === 'finale'
                        ? 'Finalizat · Încheie jocul victorios!'
                        : `Îndeplinit · Rândul ${romanianDativeLui(nextPartner.name, nextGender)} (${getGenderRoleShort(nextGender)})`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Serpentine Multi-Level Board Map */}
      <div className="space-y-4">
        {levelGroups.map((group) => {
          const tiles = track.filter((t) =>
            group.level === 1
              ? t.level === 1
              : group.level === 2
                ? t.level === 2
                : t.level === 3
          );
          return (
            <section
              key={group.level}
              className="rounded-3xl border border-white/10 bg-[#12090D] p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-display text-lg font-semibold text-white">
                  {group.title}
                </h4>
                <span className="text-xs text-rose-200/65">
                  {group.subtitle}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {tiles.map((tile) => {
                  const meta = BOARD_TILE_META[tile.kind];
                  const Icon = getTileIcon(tile.kind);
                  const hasP1 = bg.positions[0] === tile.index;
                  const hasP2 = bg.positions[1] === tile.index;
                  const isActiveTarget =
                    bg.activeCard?.tileIndex === tile.index;

                  return (
                    <div
                      key={tile.index}
                      className={`relative min-h-[76px] rounded-2xl border p-2.5 flex flex-col justify-between transition-all ${
                        meta.bg
                      } ${
                        isActiveTarget
                          ? 'ring-2 ring-[#FDE68A] shadow-lg'
                          : hasP1 || hasP2
                            ? 'ring-1 ring-white/40'
                            : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-nums text-[11px] font-bold text-white/75">
                          {String(tile.index).padStart(2, '0')}
                        </span>
                        <Icon className={`w-3.5 h-3.5 ${meta.accent}`} />
                      </div>

                      <div className={`text-[11px] font-semibold leading-tight ${meta.accent}`}>
                        {tile.shortLabel}
                      </div>

                      {(hasP1 || hasP2) && (
                        <div className="flex items-center gap-1 pt-1">
                          {hasP1 && (
                            <span
                              title={p1.name}
                              className="w-4 h-4 rotate-45 bg-[#E11D48] border border-white shadow-md inline-flex items-center justify-center text-[8px] font-bold text-white"
                            />
                          )}
                          {hasP2 && (
                            <span
                              title={p2.name}
                              className="w-4 h-4 rounded-full bg-[#D4AF37] border border-white shadow-md inline-flex items-center justify-center text-[8px] font-bold text-[#070507]"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
