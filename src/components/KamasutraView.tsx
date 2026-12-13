import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {motion} from 'motion/react';
import {formatChallengeText} from '../data/challenges';
import {
  KAMASUTRA_MOOD_LABELS,
  KAMASUTRA_POSES,
  KamasutraMood,
  KamasutraPose,
} from '../data/kamasutra';
import {playTimerCompleteSound, unlockAudio} from '../lib/sound';
import {Challenge} from '../types';
import {KamasutraArtwork, PoseThumbSvg} from './KamasutraArtwork';

interface Props {
  activePartner: string;
  targetPartner: string;
  favoriteIds: string[];
  initialPoseId?: string;
  onToggleFavorite: (id: string) => void;
  onSwapTurn: () => void;
  onCompletePose: (challenge: Challenge) => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const KamasutraView: React.FC<Props> = ({
  activePartner,
  targetPartner,
  favoriteIds,
  initialPoseId,
  onToggleFavorite,
  onSwapTurn,
  onCompletePose,
}) => {
  const [moodFilter, setMoodFilter] = useState<KamasutraMood | 'all'>('all');
  const [selectedPoseId, setSelectedPoseId] = useState<string>(
    initialPoseId ?? KAMASUTRA_POSES[0].id
  );
  const [justLogged, setJustLogged] = useState(false);

  useEffect(() => {
    if (initialPoseId) {
      setMoodFilter('all');
      setSelectedPoseId(initialPoseId);
    }
  }, [initialPoseId]);

  const filteredPoses = useMemo(() => {
    if (moodFilter === 'all') return KAMASUTRA_POSES;
    return KAMASUTRA_POSES.filter((p) => p.mood === moodFilter);
  }, [moodFilter]);

  const currentPose: KamasutraPose = useMemo(() => {
    const found = filteredPoses.find((p) => p.id === selectedPoseId);
    return found ?? filteredPoses[0] ?? KAMASUTRA_POSES[0];
  }, [filteredPoses, selectedPoseId]);

  const currentIndex = filteredPoses.findIndex((p) => p.id === currentPose.id);

  // Integrated timer with completion chime
  const [remaining, setRemaining] = useState(currentPose.durationSeconds);
  const [running, setRunning] = useState(false);
  const [timerExpired, setTimerExpired] = useState(false);

  useEffect(() => {
    setRemaining(currentPose.durationSeconds);
    setRunning(false);
    setTimerExpired(false);
    setJustLogged(false);
  }, [currentPose.id, currentPose.durationSeconds]);

  useEffect(() => {
    if (!running) return;
    if (remaining <= 0) {
      setRunning(false);
      setTimerExpired(true);
      playTimerCompleteSound();
      return;
    }
    const timer = window.setInterval(() => {
      setRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, remaining]);

  const pickSurprisePose = () => {
    if (filteredPoses.length === 0) return;
    const candidates =
      filteredPoses.length > 1
        ? filteredPoses.filter((p) => p.id !== currentPose.id)
        : filteredPoses;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    setSelectedPoseId(pick.id);
  };

  const stepPose = (delta: -1 | 1) => {
    if (filteredPoses.length === 0) return;
    const idx = currentIndex >= 0 ? currentIndex : 0;
    const nextIdx =
      (idx + delta + filteredPoses.length) % filteredPoses.length;
    setSelectedPoseId(filteredPoses[nextIdx].id);
  };

  const handleLogPose = () => {
    onCompletePose({
      id: currentPose.id,
      category: 'pozitii',
      intensity: currentPose.intensity,
      title: `Kamasutra: ${currentPose.name}`,
      description: currentPose.setup,
      ruleOrTimer: `${Math.round(currentPose.durationSeconds / 60)} minute`,
      durationSeconds: currentPose.durationSeconds,
    });
    setJustLogged(true);
  };

  const isFavorite = favoriteIds.includes(currentPose.id);

  return (
    <div className="space-y-5">
      {/* Header + Quick Controls */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#D4AF37]">
            GHID VIZUAL INTERACTIV · {KAMASUTRA_POSES.length} POZIȚII
          </p>
          <h2 className="font-display text-2xl font-semibold text-white mt-0.5">
            Kamasutra Ilustrat
          </h2>
          <p className="text-xs text-rose-200/75 mt-1">
            Figurile sunt codate pe culori: <strong className="text-[#FDE68A]">{activePartner}</strong> (auriu) și{' '}
            <strong className="text-[#FB7185]">{targetPartner}</strong> (roșu aprins).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSwapTurn}
            className="min-h-[44px] px-3.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-rose-100 flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#FB7185]" />
            <span>Schimbă rolurile</span>
          </button>
          <button
            type="button"
            onClick={pickSurprisePose}
            className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-[#E11D48]/25 active:scale-95 transition-transform whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Poziție surpriză</span>
          </button>
        </div>
      </div>

      {/* Mood Filter Strip (single-line horizontal scroll on mobile) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {(Object.keys(KAMASUTRA_MOOD_LABELS) as (KamasutraMood | 'all')[]).map(
          (mood) => {
            const active = moodFilter === mood;
            return (
              <button
                key={mood}
                type="button"
                onClick={() => setMoodFilter(mood)}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
                  active
                    ? 'bg-[#E11D48] border-[#E11D48] text-white'
                    : 'bg-[#12090D] border-white/10 text-rose-200/75 hover:text-white'
                }`}
              >
                {KAMASUTRA_MOOD_LABELS[mood]}
              </button>
            );
          }
        )}
      </div>

      {/* Main Split Layout: Spotlight Pose + Visual Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Spotlight Pose Card */}
        <motion.article
          key={currentPose.id}
          initial={{opacity: 0.7, y: 6}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.2}}
          className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#12090D] p-5 sm:p-6 space-y-5 shadow-xl"
        >
          {/* Top Metadata & Favorite */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-rose-200/75">
              <span className="font-medium text-[#D4AF37]">
                {currentPose.sanskritName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">
                Nivel {currentPose.intensity}/5
              </span>
              <span aria-hidden="true">·</span>
              <span>{KAMASUTRA_MOOD_LABELS[currentPose.mood]}</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => stepPose(-1)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/5 text-rose-200/80 hover:text-white active:scale-95"
                aria-label="Poziția anterioară"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => stepPose(1)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/5 text-rose-200/80 hover:text-white active:scale-95"
                aria-label="Poziția următoare"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggleFavorite(currentPose.id)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-white/5 active:scale-90 transition-transform"
                aria-label={
                  isFavorite ? 'Scoate de la favorite' : 'Adaugă la favorite'
                }
              >
                <Heart
                  className={`w-5 h-5 ${
                    isFavorite
                      ? 'fill-[#E11D48] text-[#E11D48]'
                      : 'text-rose-200/60'
                  }`}
                />
              </button>
            </div>
          </div>

          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {currentPose.name}
          </h3>

          {/* Interactive SVG Pose Illustration */}
          <KamasutraArtwork
            poseId={currentPose.id}
            activeName={activePartner}
            targetName={targetPartner}
          />

          {/* Step-by-step Interpretation Guide */}
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#1A0B12] border border-white/10 p-4">
              <span className="text-[11px] font-semibold tracking-wide text-[#D4AF37]">
                CUM VĂ AȘEZAȚI
              </span>
              <p className="mt-1 text-sm text-rose-50/95 leading-relaxed">
                {formatChallengeText(
                  currentPose.setup,
                  activePartner,
                  targetPartner
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#170910] border border-white/10 p-4">
                <span className="text-[11px] font-semibold tracking-wide text-[#FB7185]">
                  DE CE FUNCȚIONEAZĂ
                </span>
                <p className="mt-1 text-xs text-rose-100/85 leading-relaxed">
                  {formatChallengeText(
                    currentPose.pleasurePoint,
                    activePartner,
                    targetPartner
                  )}
                </p>
              </div>

              <div className="rounded-2xl bg-[#170910] border border-[#D4AF37]/25 p-4">
                <span className="text-[11px] font-semibold tracking-wide text-[#FDE68A] inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  SFAT DE INTERPRETARE
                </span>
                <p className="mt-1 text-xs text-rose-100/85 leading-relaxed">
                  {formatChallengeText(
                    currentPose.interpretationTip,
                    activePartner,
                    targetPartner
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Integrated Timer with Sound */}
          <div className="rounded-2xl bg-[#0B0608] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#D4AF37]" />
              <span
                className={`font-mono-nums text-xl font-semibold ${
                  timerExpired ? 'text-[#FDE68A]' : 'text-white'
                }`}
              >
                {formatSeconds(remaining)}
              </span>
              {timerExpired && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FDE68A]">
                  <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" />
                  <span>Timp expirat!</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  if (!running && remaining === 0) {
                    setRemaining(currentPose.durationSeconds);
                  }
                  setTimerExpired(false);
                  setRunning((r) => !r);
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#2A0E19] border border-[#E11D48]/40 text-white text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                {running ? (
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
                  setTimerExpired(false);
                  setRemaining((r) => r + 60);
                }}
                className="min-h-[44px] px-3 rounded-xl bg-white/5 text-rose-200/85 hover:text-white text-xs font-medium flex items-center gap-1 active:scale-95"
                aria-label="Adaugă 1 minut"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>1 min</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setTimerExpired(false);
                  setRemaining(currentPose.durationSeconds);
                }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/5 text-rose-200/75 hover:text-white active:scale-95"
                aria-label="Resetează cronometrul"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Complete Action */}
          <button
            type="button"
            onClick={handleLogPose}
            className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 hover:brightness-110 active:scale-[0.98] transition-all"
          >
            <Check className="w-4 h-4" />
            <span>
              {justLogged
                ? 'Salvat în istoric! · Schimbă rolurile'
                : 'Am încercat-o · Salvează în istoric'}
            </span>
          </button>
        </motion.article>

        {/* Visual Pose Gallery Picker */}
        <section className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-display text-lg font-semibold text-white">
              Galeria pozițiilor
            </h3>
            <span className="font-mono-nums text-xs text-rose-200/65">
              {filteredPoses.length} ilustrații
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 max-h-[620px] overflow-y-auto pr-1">
            {filteredPoses.map((pose) => {
              const selected = pose.id === currentPose.id;
              return (
                <button
                  key={pose.id}
                  type="button"
                  onClick={() => setSelectedPoseId(pose.id)}
                  className={`group rounded-2xl border p-2.5 text-left transition-all active:scale-[0.98] ${
                    selected
                      ? 'border-[#E11D48] bg-[#240B15] shadow-md shadow-[#E11D48]/15'
                      : 'border-white/10 bg-[#0B0609] hover:border-white/25 hover:bg-[#170B11]'
                  }`}
                >
                  <div className="aspect-[16/10] w-full rounded-xl bg-[#070406] overflow-hidden mb-2 border border-white/5">
                    <PoseThumbSvg poseId={pose.id} />
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10px] text-rose-200/60">
                    <span className="truncate text-[#D4AF37]">
                      {pose.sanskritName}
                    </span>
                    <span className="font-mono-nums shrink-0">
                      N{pose.intensity}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-white mt-0.5 line-clamp-1">
                    {pose.name}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
