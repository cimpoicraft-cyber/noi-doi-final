import React, {useEffect, useMemo, useState} from 'react';
import {User} from 'firebase/auth';
import {
  Ban,
  Check,
  Clock,
  Flame,
  Heart,
  Lock,
  MessageCircle,
  Pause,
  Plane,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {formatChallengeText} from '../data/challenges';
import {
  DISTANCE_CATEGORY_LABELS,
  DISTANCE_CHALLENGES,
  DistanceCategory,
  DistanceChallenge,
  getCountdownTeaser,
} from '../data/couponsAndRewards';
import {playTimerCompleteSound, unlockAudio} from '../lib/sound';
import {computeTargetTimestamp, getEffectiveMaxIntensity} from '../lib/storage';
import {AppState, Challenge, EveningCountdown} from '../types';
import {DistanceChatPanel} from './DistanceChatPanel';

interface Props {
  state: AppState;
  mode: 'countdown' | 'distance';
  firebaseUser?: User | null;
  authReady?: boolean;
  onOpenSync?: () => void;
  onUpdateCountdown: (patch: Partial<EveningCountdown>) => void;
  onToggleDistanceMode: (enabled: boolean) => void;
  onCompleteDistanceChallenge: (challenge: Challenge) => void;
  onToggleFavorite: (id: string) => void;
  onDismissPermanent: (id: string) => void;
  onSwapTurn: () => void;
}

function formatHms(ms: number): string {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const CountdownAndDistancePanel: React.FC<Props> = ({
  state,
  mode,
  firebaseUser = null,
  authReady = false,
  onOpenSync,
  onUpdateCountdown,
  onToggleDistanceMode,
  onCompleteDistanceChallenge,
  onToggleFavorite,
  onDismissPermanent,
  onSwapTurn,
}) => {
  const effectiveMax = getEffectiveMaxIntensity(state);
  const activePartner = state.partners[state.activePartnerIndex];
  const targetPartner = state.partners[state.activePartnerIndex === 0 ? 1 : 0];
  const [distSubView, setDistSubView] = useState<'chat' | 'challenges'>(() =>
    state.sync.enabled && state.sync.pairCode ? 'chat' : 'chat'
  );

  // Live ticker for evening countdown
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soundPlayedForZero, setSoundPlayedForZero] = useState(false);

  useEffect(() => {
    if (!state.eveningCountdown.enabled) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.eveningCountdown.enabled]);

  const remainingMs = state.eveningCountdown.enabled
    ? Math.max(0, state.eveningCountdown.targetTimestamp - nowMs)
    : 0;

  useEffect(() => {
    if (
      state.eveningCountdown.enabled &&
      remainingMs === 0 &&
      !soundPlayedForZero
    ) {
      setSoundPlayedForZero(true);
      playTimerCompleteSound();
    }
  }, [state.eveningCountdown.enabled, remainingMs, soundPlayedForZero]);

  // Distance mode state
  const [distCategory, setDistCategory] = useState<DistanceCategory | 'all'>(
    'all'
  );
  const availableDistance = useMemo(
    () =>
      DISTANCE_CHALLENGES.filter(
        (d) =>
          !state.dismissedIds.includes(d.id) &&
          d.intensity <= effectiveMax &&
          (distCategory === 'all' || d.type === distCategory)
      ),
    [state.dismissedIds, effectiveMax, distCategory]
  );

  const [selectedDist, setSelectedDist] = useState<DistanceChallenge | null>(
    () => availableDistance[0] ?? null
  );

  useEffect(() => {
    if (
      !selectedDist ||
      !availableDistance.some((d) => d.id === selectedDist.id)
    ) {
      setSelectedDist(availableDistance[0] ?? null);
    }
  }, [availableDistance, selectedDist]);

  const [distRemaining, setDistRemaining] = useState(
    selectedDist?.durationSeconds ?? 0
  );
  const [distRunning, setDistRunning] = useState(false);
  const [distExpired, setDistExpired] = useState(false);

  useEffect(() => {
    setDistRemaining(selectedDist?.durationSeconds ?? 0);
    setDistRunning(false);
    setDistExpired(false);
  }, [selectedDist?.id]);

  useEffect(() => {
    if (!distRunning) return;
    if (distRemaining <= 0) {
      setDistRunning(false);
      setDistExpired(true);
      playTimerCompleteSound();
      return;
    }
    const t = window.setInterval(() => {
      setDistRemaining((r) => (r > 0 ? r - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [distRunning, distRemaining]);

  if (mode === 'countdown') {
    const teaser = getCountdownTeaser(
      remainingMs,
      effectiveMax,
      activePartner.name,
      targetPartner.name
    );

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
          <h2 className="font-display text-xl font-semibold text-white">
            Setează ora de diseară
          </h2>
          <p className="text-xs text-rose-200/70 leading-relaxed">
            Alege ora întâlnirii voastre. Aplicația numără invers și trimite mesaje tot mai fierbinți pe măsură ce vă apropiați (Nivel {effectiveMax}/5).
          </p>

          <div>
            <label
              htmlFor="evening-time"
              className="block text-xs text-rose-200/70 mb-1.5"
            >
              Ora stabilită
            </label>
            <input
              id="evening-time"
              type="time"
              value={state.eveningCountdown.targetTime}
              onChange={(e) => {
                const nextTime = e.target.value || '22:00';
                setSoundPlayedForZero(false);
                onUpdateCountdown({
                  targetTime: nextTime,
                  targetTimestamp: computeTargetTimestamp(nextTime),
                });
              }}
              className="w-full min-h-[48px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-base font-mono-nums text-white focus:outline-none focus:border-[#E11D48]"
            />
          </div>

          <div>
            <label
              htmlFor="evening-note"
              className="block text-xs text-rose-200/70 mb-1.5"
            >
              Indiciu personal opțional pentru diseară
            </label>
            <input
              id="evening-note"
              type="text"
              value={state.eveningCountdown.customNote ?? ''}
              onChange={(e) => onUpdateCountdown({customNote: e.target.value})}
              placeholder="Ex: Pregătește uleiul cald și eșarfa neagră"
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              unlockAudio();
              setSoundPlayedForZero(false);
              onUpdateCountdown({
                enabled: !state.eveningCountdown.enabled,
                targetTimestamp: computeTargetTimestamp(
                  state.eveningCountdown.targetTime
                ),
              });
            }}
            className={`w-full min-h-[50px] rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
              state.eveningCountdown.enabled
                ? 'bg-white/10 text-white border border-white/15'
                : 'bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white shadow-lg shadow-[#E11D48]/25'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>
              {state.eveningCountdown.enabled
                ? 'Oprește numărătoarea'
                : 'Pornește countdown-ul de seară'}
            </span>
          </button>
        </div>

        <div className="lg:col-span-7 rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#1C0A12] via-[#12090D] to-[#0B0608] p-6 sm:p-8 space-y-5 text-center">
          <div className="text-xs font-medium text-[#D4AF37]">
            COUNTDOWN DE SEARĂ · ORA {state.eveningCountdown.targetTime}
          </div>

          <div className="font-mono-nums text-5xl sm:text-6xl font-bold tracking-tight text-white">
            {state.eveningCountdown.enabled ? formatHms(remainingMs) : '--:--:--'}
          </div>

          <p className="text-base sm:text-lg font-display text-rose-50/95 leading-relaxed max-w-xl mx-auto">
            {state.eveningCountdown.enabled
              ? teaser
              : 'Pornește numărătoarea inversă ca să apară pe ecranul principal și să urce temperatura până la ora aleasă.'}
          </p>

          {state.eveningCountdown.customNote && (
            <p className="text-xs text-[#FDE68A]">
              Notă pentru voi: „{state.eveningCountdown.customNote}”
            </p>
          )}

          {state.eveningCountdown.enabled && remainingMs === 0 && (
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FDE68A]">
              <Volume2 className="w-4 h-4 text-[#E11D48]" />
              <span>Sunet de start redat · Puteți începe!</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // DISTANCE MODE
  const drawRandomDistance = () => {
    if (availableDistance.length === 0) return;
    const pool =
      availableDistance.length > 1 && selectedDist
        ? availableDistance.filter((d) => d.id !== selectedDist.id)
        : availableDistance;
    setSelectedDist(pool[Math.floor(Math.random() * pool.length)]);
  };

  return (
    <div className="space-y-5">
      {/* Distance Mode Toggle Banner */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E11D48]/15 border border-[#E11D48]/30 flex items-center justify-center shrink-0">
            <Plane className="w-5 h-5 text-[#E11D48]" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Mod la distanță / în călătorie
            </h2>
            <p className="text-xs text-rose-200/75 mt-0.5">
              Chat privat criptat cap-la-cap (text, poze, video, vocal) și 24 de provocări la distanță, filtrate la Nivel {effectiveMax}/5 ({INTENSITY_LABELS[effectiveMax]?.name}).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleDistanceMode(!state.distanceMode)}
          className={`min-h-[46px] px-4 rounded-2xl text-xs font-semibold transition-all shrink-0 ${
            state.distanceMode
              ? 'bg-[#E11D48] text-white shadow-lg shadow-[#E11D48]/25'
              : 'border border-white/15 bg-white/5 text-rose-100'
          }`}
        >
          {state.distanceMode ? 'Suntem departe: ACTIV' : 'Activează „Suntem departe”'}
        </button>
      </div>

      {/* Sub-tabs: Encrypted Chat vs Distance Challenges */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl border border-white/10 bg-[#12090D]">
        <button
          type="button"
          onClick={() => setDistSubView('chat')}
          className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
            distSubView === 'chat'
              ? 'bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white shadow-md shadow-[#E11D48]/20'
              : 'text-rose-200/75 hover:text-white'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Chat privat criptat</span>
        </button>
        <button
          type="button"
          onClick={() => setDistSubView('challenges')}
          className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
            distSubView === 'challenges'
              ? 'bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white shadow-md shadow-[#E11D48]/20'
              : 'text-rose-200/75 hover:text-white'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Provocări la distanță</span>
        </button>
      </div>

      {distSubView === 'chat' ? (
        <DistanceChatPanel
          state={state}
          firebaseUser={firebaseUser}
          authReady={authReady}
          onOpenSync={onOpenSync}
        />
      ) : (
        <>
          {/* Category Filter */}
          <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setDistCategory('all')}
          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium transition-colors ${
            distCategory === 'all'
              ? 'bg-[#E11D48] text-white'
              : 'bg-[#12090D] border border-white/10 text-rose-200/75'
          }`}
        >
          Toate ({DISTANCE_CHALLENGES.filter((d) => !state.dismissedIds.includes(d.id) && d.intensity <= effectiveMax).length})
        </button>
        {(Object.keys(DISTANCE_CATEGORY_LABELS) as DistanceCategory[]).map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setDistCategory(cat)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium transition-colors ${
                distCategory === cat
                  ? 'bg-[#E11D48] text-white'
                  : 'bg-[#12090D] border border-white/10 text-rose-200/75'
              }`}
            >
              {DISTANCE_CATEGORY_LABELS[cat]}
            </button>
          )
        )}
      </div>

      {selectedDist ? (
        <article className="rounded-3xl border border-[#D4AF37]/30 bg-[#12090D] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-rose-200/75">
              <span className="font-medium text-[#D4AF37]">
                {DISTANCE_CATEGORY_LABELS[selectedDist.type]}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">
                Nivel {selectedDist.intensity}/5
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {activePartner.name} → {targetPartner.name}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onToggleFavorite(selectedDist.id)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-white/5"
              aria-label="Favorite"
            >
              <Heart
                className={`w-5 h-5 ${
                  state.favoriteIds.includes(selectedDist.id)
                    ? 'fill-[#E11D48] text-[#E11D48]'
                    : 'text-rose-200/60'
                }`}
              />
            </button>
          </div>

          <h3 className="font-display text-2xl font-semibold text-white">
            {selectedDist.title}
          </h3>
          <p className="text-base text-rose-50/90 leading-relaxed">
            {formatChallengeText(
              selectedDist.description,
              activePartner.name,
              targetPartner.name
            )}
          </p>

          {(selectedDist.ruleOrTimer || (selectedDist.durationSeconds ?? 0) > 0) && (
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              {selectedDist.ruleOrTimer && (
                <span className="text-xs text-[#FDE68A] flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{selectedDist.ruleOrTimer}</span>
                </span>
              )}

              {(selectedDist.durationSeconds ?? 0) > 0 && (
                <div className="flex items-center gap-2 ml-auto">
                  {distExpired && (
                    <span className="text-xs font-semibold text-[#FDE68A] flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" />
                      <span>Timp expirat!</span>
                    </span>
                  )}
                  <span className="font-mono-nums text-base font-semibold text-white">
                    {String(Math.floor(distRemaining / 60)).padStart(2, '0')}:
                    {String(distRemaining % 60).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      if (!distRunning && distRemaining === 0) {
                        setDistRemaining(selectedDist.durationSeconds ?? 0);
                      }
                      setDistExpired(false);
                      setDistRunning((r) => !r);
                    }}
                    className="min-h-[42px] px-3 rounded-xl bg-[#2A0E19] border border-[#E11D48]/40 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    {distRunning ? (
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
                      setDistRunning(false);
                      setDistExpired(false);
                      setDistRemaining(selectedDist.durationSeconds ?? 0);
                    }}
                    className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white/5 text-rose-200/75"
                    aria-label="Resetează"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                onCompleteDistanceChallenge({
                  id: selectedDist.id,
                  category: 'dirty-talk',
                  intensity: selectedDist.intensity,
                  title: `La distanță: ${selectedDist.title}`,
                  description: selectedDist.description,
                  durationSeconds: selectedDist.durationSeconds,
                });
                drawRandomDistance();
              }}
              className="flex-1 min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 px-4"
            >
              <Check className="w-4 h-4" />
              <span>Am făcut-o (+20 pct)</span>
            </button>
            <button
              type="button"
              onClick={drawRandomDistance}
              className="min-h-[48px] px-4 rounded-2xl border border-white/15 bg-white/5 text-rose-100 text-xs font-medium"
            >
              Alta
            </button>
            <button
              type="button"
              onClick={onSwapTurn}
              className="min-h-[48px] px-3.5 rounded-2xl border border-white/15 bg-white/5 text-rose-100 text-xs font-medium"
            >
              Schimbă rândul
            </button>
            <button
              type="button"
              onClick={() => {
                onDismissPermanent(selectedDist.id);
                drawRandomDistance();
              }}
              className="min-h-[48px] px-3.5 rounded-2xl border border-white/10 bg-white/[0.03] text-rose-300/75 text-xs font-medium flex items-center gap-1.5"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Nu e pentru mine</span>
            </button>
          </div>
        </article>
      ) : (
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-7 text-center text-sm text-rose-200/75">
          Nu mai sunt provocări la distanță disponibile pentru filtrul ales.
        </div>
      )}
        </>
      )}
    </div>
  );
};
