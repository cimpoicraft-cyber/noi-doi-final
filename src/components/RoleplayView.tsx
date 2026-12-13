import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeftRight,
  Ban,
  Check,
  Clock,
  Drama,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {formatChallengeText} from '../data/challenges';
import {ROLEPLAY_SCENARIOS, RoleplayScenario} from '../data/stage2Content';
import {inferPartnerGender} from '../lib/gender';
import {playTimerCompleteSound, unlockAudio} from '../lib/sound';
import {getEffectiveMaxIntensity} from '../lib/storage';
import {AppState, Challenge} from '../types';

interface Props {
  state: AppState;
  onCompleteRoleplay: (challenge: Challenge) => void;
  onDismissPermanent: (id: string) => void;
  onSwapTurn: () => void;
}

export const RoleplayView: React.FC<Props> = ({
  state,
  onCompleteRoleplay,
  onDismissPermanent,
  onSwapTurn,
}) => {
  const effectiveMax = getEffectiveMaxIntensity(state);
  const targetIdx: 0 | 1 = state.activePartnerIndex === 0 ? 1 : 0;
  const activePartner = state.partners[state.activePartnerIndex];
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

  const availableScenarios = useMemo(
    () =>
      ROLEPLAY_SCENARIOS.filter(
        (s) => !state.dismissedIds.includes(s.id) && s.intensity <= effectiveMax
      ),
    [state.dismissedIds, effectiveMax]
  );

  const [selectedId, setSelectedId] = useState<string>(
    availableScenarios[0]?.id ?? ''
  );

  const activeScenario: RoleplayScenario | null =
    availableScenarios.find((s) => s.id === selectedId) ??
    availableScenarios[0] ??
    null;

  const [remaining, setRemaining] = useState(
    activeScenario?.durationSeconds ?? 600
  );
  const [running, setRunning] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    setRemaining(activeScenario?.durationSeconds ?? 600);
    setRunning(false);
    setExpired(false);
  }, [activeScenario?.id]);

  useEffect(() => {
    if (!running) return;
    if (remaining <= 0) {
      setRunning(false);
      setExpired(true);
      playTimerCompleteSound();
      return;
    }
    const id = window.setInterval(
      () => setRemaining((r) => (r > 0 ? r - 1 : 0)),
      1000
    );
    return () => window.clearInterval(id);
  }, [running, remaining]);

  const drawRandomScenario = () => {
    if (availableScenarios.length === 0) return;
    const pool =
      availableScenarios.length > 1 && activeScenario
        ? availableScenarios.filter((s) => s.id !== activeScenario.id)
        : availableScenarios;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setSelectedId(pick.id);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Scenario Selector */}
      <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-white flex items-center gap-2">
              <Drama className="w-5 h-5 text-[#E11D48]" />
              <span>Scenarii de rol ({availableScenarios.length})</span>
            </h2>
            <p className="text-xs text-rose-200/70 mt-0.5">
              Filtrate la Nivel {effectiveMax}/5 ({INTENSITY_LABELS[effectiveMax]?.name})
            </p>
          </div>
          <button
            type="button"
            onClick={drawRandomScenario}
            className="min-h-[40px] px-3 rounded-xl border border-[#D4AF37]/35 bg-[#1B0C12] text-xs font-medium text-[#FDE68A] flex items-center gap-1.5"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Aleatoriu</span>
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
          {availableScenarios.map((sc) => {
            const selected = sc.id === activeScenario?.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedId(sc.id)}
                className={`w-full text-left rounded-2xl border p-3.5 transition-all ${
                  selected
                    ? 'border-[#E11D48] bg-[#240B15]'
                    : 'border-white/10 bg-[#0B0608] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#D4AF37]">
                  <span>
                    {sc.activeRole} × {sc.targetRole}
                  </span>
                  <span className="font-mono-nums shrink-0">
                    {sc.intensity}/5
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-white">
                  {sc.title}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Scenario Sheet */}
      <div className="lg:col-span-7">
        {activeScenario ? (
          <article className="rounded-3xl border border-[#D4AF37]/30 bg-[#12090D] p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-[#D4AF37]">
                  Nivel {activeScenario.intensity}/5 ·{' '}
                  {Math.round(activeScenario.durationSeconds / 60)} minute
                </span>
                <h3 className="mt-1 font-display text-2xl font-semibold text-white">
                  {activeScenario.title}
                </h3>
                <p className="mt-1 text-xs text-rose-200/75">
                  Decor: {activeScenario.setting}
                </p>
              </div>
              <button
                type="button"
                onClick={onSwapTurn}
                className="min-h-[42px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100 flex items-center gap-1.5 shrink-0"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#E11D48]" />
                <span>Schimbă rolurile</span>
              </button>
            </div>

            {/* Roles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#E11D48]/30 bg-[#1B0A12] p-3.5">
                <span className="text-[11px] text-[#FB7185] font-medium">
                  ROLUL LUI {activePartner.name.toUpperCase()}
                </span>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {activeScenario.activeRole}
                </p>
                <div className="mt-2 space-y-1 text-xs text-rose-100/85 italic">
                  {activeScenario.activeLines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#180C10] p-3.5">
                <span className="text-[11px] text-[#FDE68A] font-medium">
                  ROLUL LUI {targetPartner.name.toUpperCase()}
                </span>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {activeScenario.targetRole}
                </p>
                <div className="mt-2 space-y-1 text-xs text-rose-100/85 italic">
                  {activeScenario.targetLines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>
            </div>

            {/* Plot */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[#D4AF37]">
                MINI-SCENARIU
              </h4>
              <p className="text-sm sm:text-[15px] text-rose-50/90 leading-relaxed">
                {formatChallengeText(
                  activeScenario.plot,
                  activePartner.name,
                  targetPartner.name,
                  activeGender,
                  targetGender
                )}
              </p>
            </div>

            {/* Rule + Timer */}
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#FDE68A]">
                <Clock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span>
                  {formatChallengeText(
                    activeScenario.ruleOrTwist,
                    activePartner.name,
                    targetPartner.name,
                    activeGender,
                    targetGender
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {expired && (
                  <span className="text-xs font-semibold text-[#FDE68A] flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span>Timp expirat!</span>
                  </span>
                )}
                <span className="font-mono-nums text-base font-semibold text-white">
                  {String(Math.floor(remaining / 60)).padStart(2, '0')}:
                  {String(remaining % 60).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    if (!running && remaining === 0) {
                      setRemaining(activeScenario.durationSeconds);
                    }
                    setExpired(false);
                    setRunning((r) => !r);
                  }}
                  className="min-h-[42px] px-3 rounded-xl bg-[#2A0E19] border border-[#E11D48]/40 text-white text-xs font-semibold flex items-center gap-1.5"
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
                    setRunning(false);
                    setExpired(false);
                    setRemaining(activeScenario.durationSeconds);
                  }}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white/5 text-rose-200/75"
                  aria-label="Resetează"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onCompleteRoleplay({
                    id: activeScenario.id,
                    category: 'roleplay',
                    intensity: activeScenario.intensity,
                    title: `Roleplay: ${activeScenario.title}`,
                    description: activeScenario.plot,
                    durationSeconds: activeScenario.durationSeconds,
                  });
                  drawRandomScenario();
                }}
                className="flex-1 min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 px-4"
              >
                <Check className="w-4 h-4" />
                <span>Am jucat scenariul (+20 pct)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onDismissPermanent(activeScenario.id);
                  drawRandomScenario();
                }}
                className="min-h-[48px] px-4 rounded-2xl border border-white/10 bg-white/[0.03] text-rose-300/75 text-xs font-medium flex items-center gap-1.5"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Nu e pentru mine</span>
              </button>
            </div>
          </article>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center text-sm text-rose-200/75">
            Nu mai sunt scenarii disponibile pentru nivelul vostru curent.
          </div>
        )}
      </div>
    </div>
  );
};
