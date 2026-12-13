import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  Heart,
  Moon,
  Music,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {
  buildMassagePlan,
  LEVEL_4_5_SAFETY_TIPS,
  MASSAGE_TYPES,
  MassageDurationMinutes,
  MassageTypeId,
} from '../data/massagePlans';
import {playTimerCompleteSound, unlockAudio} from '../lib/sound';
import {AppState, IntensityLevel} from '../types';

interface Props {
  state: AppState;
  onSwapTurn: () => void;
}

function formatMMSS(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MassageGuideView: React.FC<Props> = ({state, onSwapTurn}) => {
  const giver = state.partners[state.activePartnerIndex];
  const receiverKey = state.activePartnerIndex === 0 ? 'p2' : 'p1';
  const receiver = state.partners[state.activePartnerIndex === 0 ? 1 : 0];

  const [massageType, setMassageType] = useState<MassageTypeId>('senzual');
  const [durationMinutes, setDurationMinutes] =
    useState<MassageDurationMinutes>(20);
  const [intensity, setIntensity] = useState<IntensityLevel>(3);
  const [includeGentleAvoidStages, setIncludeGentleAvoidStages] =
    useState<boolean>(true);
  const [useBodyMapIntegration, setUseBodyMapIntegration] =
    useState<boolean>(true);

  // Active low-light "Mod Masaj" session state
  const [massageModeActive, setMassageModeActive] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [completedSession, setCompletedSession] = useState(false);

  const selectedTypeMeta =
    MASSAGE_TYPES.find((m) => m.id === massageType) ?? MASSAGE_TYPES[0];

  const receiverBodyMap = useBodyMapIntegration
    ? state.bodyMap[receiverKey]
    : undefined;

  const plan = useMemo(
    () =>
      buildMassagePlan({
        type: massageType,
        durationMinutes,
        intensity,
        giverName: giver.name,
        receiverName: receiver.name,
        receiverBodyMap,
        includeGentleAvoidStages,
      }),
    [
      massageType,
      durationMinutes,
      intensity,
      giver.name,
      receiver.name,
      receiverBodyMap,
      includeGentleAvoidStages,
    ]
  );

  const triggerStageChangeFeedback = () => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([120, 60, 120]);
      }
    } catch {
      // Ignore if device blocks vibrate
    }
    playTimerCompleteSound();
  };

  useEffect(() => {
    if (!massageModeActive || !running || completedSession) return;
    const timerId = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev > 1) return prev - 1;
        // Advance stage cleanly
        const nextIdx = stageIdx + 1;
        if (nextIdx < plan.stages.length) {
          triggerStageChangeFeedback();
          setStageIdx(nextIdx);
          return plan.stages[nextIdx].durationSeconds;
        }
        triggerStageChangeFeedback();
        setRunning(false);
        setCompletedSession(true);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [massageModeActive, running, completedSession, stageIdx, plan.stages]);

  const startMassageSession = () => {
    unlockAudio();
    setStageIdx(0);
    setRemainingSeconds(plan.stages[0]?.durationSeconds || 120);
    setCompletedSession(false);
    setRunning(true);
    setMassageModeActive(true);
  };

  const jumpToStage = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= plan.stages.length) return;
    triggerStageChangeFeedback();
    setStageIdx(nextIdx);
    setRemainingSeconds(plan.stages[nextIdx].durationSeconds);
    setCompletedSession(false);
  };

  const spotifyUrl = `https://open.spotify.com/search/${encodeURIComponent(selectedTypeMeta.musicQuery)}`;
  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(selectedTypeMeta.musicQuery)}`;

  // LOW-LIGHT "MOD MASAJ" FULLSCREEN OVERLAY
  if (massageModeActive) {
    const currentStage = plan.stages[stageIdx] ?? plan.stages[0];
    const progressPct = currentStage
      ? Math.max(
          0,
          Math.min(
            100,
            ((currentStage.durationSeconds - remainingSeconds) /
              currentStage.durationSeconds) *
              100
          )
        )
      : 100;

    return (
      <div className="fixed inset-0 z-50 bg-[#050303] text-[#F4DFC8] flex flex-col justify-between p-5 sm:p-8 overflow-y-auto">
        {/* Top subtle bar */}
        <div className="flex items-center justify-between gap-3 max-w-2xl mx-auto w-full">
          <div className="flex items-center gap-2 text-xs text-amber-200/70">
            <Moon className="w-4 h-4 text-amber-400/80" />
            <span>
              Mod Masaj · Lumină slabă · {giver.name} → {receiver.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setMassageModeActive(false);
            }}
            className="min-h-[38px] px-3.5 rounded-xl border border-amber-500/25 bg-amber-950/20 text-xs text-amber-200/85 hover:bg-amber-950/40"
          >
            Ieși din Mod Masaj
          </button>
        </div>

        {/* Center warm discreet timer & stage guide */}
        <div className="max-w-xl mx-auto w-full my-auto py-6 space-y-6 text-center">
          {completedSession ? (
            <div className="rounded-3xl border border-amber-500/25 bg-[#110907] p-7 space-y-4">
              <Sparkles className="w-9 h-9 text-amber-400/80 mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-amber-100">
                Masaj complet încheiat
              </h2>
              <p className="text-sm text-amber-100/75 leading-relaxed">
                Toate etapele au fost parcurse. Luați-vă câteva minute în îmbrățișare, beți un pahar cu apă sau continuați seara cum simțiți voi.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startMassageSession}
                  className="min-h-[44px] px-5 rounded-xl border border-amber-500/30 bg-amber-950/30 text-xs font-medium text-amber-200"
                >
                  Reia de la început
                </button>
                <button
                  type="button"
                  onClick={() => setMassageModeActive(false)}
                  className="min-h-[44px] px-5 rounded-xl bg-amber-700/80 text-xs font-semibold text-amber-50"
                >
                  Înapoi la Ghid
                </button>
              </div>
            </div>
          ) : (
            currentStage && (
              <>
                <div className="space-y-1">
                  <p className="text-xs font-mono-nums uppercase tracking-wider text-amber-400/75">
                    Etapa {stageIdx + 1} din {plan.stages.length} ·{' '}
                    {currentStage.zoneLabel}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-amber-50">
                    {currentStage.title}
                  </h2>
                </div>

                {/* Discreet Timer Display */}
                <div className="rounded-3xl border border-amber-500/20 bg-[#0D0706] p-6 space-y-4 shadow-inner">
                  <div className="font-mono-nums text-5xl sm:text-6xl font-semibold text-amber-200/90 tracking-tight">
                    {formatMMSS(remainingSeconds)}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-amber-950/60 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-700 to-rose-700 transition-all duration-700"
                      style={{width: `${progressPct}%`}}
                    />
                  </div>
                  <p className="text-xs text-amber-300/75">
                    Tehnică: <strong>{currentStage.technique}</strong>
                  </p>
                </div>

                {/* Instruction */}
                <div className="rounded-3xl border border-amber-500/15 bg-[#0C0605] p-5 text-left space-y-3">
                  <p className="text-sm sm:text-base text-amber-50/90 leading-relaxed">
                    {currentStage.instruction}
                  </p>

                  {currentStage.isPreferredZone && (
                    <div className="rounded-xl border border-rose-500/25 bg-rose-950/20 px-3 py-2 text-xs text-rose-200/90">
                      ❤ Zonă preferată din Harta Corpului
                      {currentStage.preferredTouches?.length
                        ? ` · Atingeri: ${currentStage.preferredTouches.join(', ')}`
                        : ''}
                      {currentStage.partnerNote
                        ? ` · ${currentStage.partnerNote}`
                        : ''}
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={stageIdx === 0}
                    onClick={() => jumpToStage(stageIdx - 1)}
                    className="min-h-[48px] min-w-[48px] rounded-2xl border border-amber-500/25 bg-[#120A08] disabled:opacity-35 flex items-center justify-center text-amber-200"
                    aria-label="Etapa anterioară"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      setRunning((r) => !r);
                    }}
                    className="min-h-[52px] px-7 rounded-2xl bg-amber-700/85 hover:bg-amber-700 text-amber-50 text-sm font-semibold flex items-center gap-2"
                  >
                    {running ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Pauză</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>Continuă</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={stageIdx >= plan.stages.length - 1}
                    onClick={() => jumpToStage(stageIdx + 1)}
                    className="min-h-[48px] min-w-[48px] rounded-2xl border border-amber-500/25 bg-[#120A08] disabled:opacity-35 flex items-center justify-center text-amber-200"
                    aria-label="Etapa următoare"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </>
            )
          )}
        </div>

        {/* Bottom discrete music + safeword reminder */}
        <div className="max-w-2xl mx-auto w-full flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-200/55 border-t border-amber-500/10 pt-3">
          <div className="flex items-center gap-3">
            <a
              href={spotifyUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 hover:text-amber-200"
            >
              <Music className="w-3.5 h-3.5" />
              <span>Spotify</span>
            </a>
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 hover:text-amber-200"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>YouTube</span>
            </a>
          </div>
          <span>
            Safeword activ: <strong>{state.settings.safeword}</strong> · Vibrație la schimbarea etapei
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-white">
            Ghid de Masaj pas cu pas
          </h2>
          <p className="text-xs text-rose-200/70 mt-1">
            Construiește automat planul pe zone cu timpi adaptați după preferințele lui{' '}
            <strong className="text-white">{receiver.name}</strong> din Harta Corpului.
          </p>
        </div>
        <button
          type="button"
          onClick={onSwapTurn}
          className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100 shrink-0"
        >
          {giver.name} masează → {receiver.name} (Schimbă)
        </button>
      </div>

      {/* Configurator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-5">
          {/* Massage Type */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-rose-200/80">
              Tip de masaj
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {MASSAGE_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMassageType(t.id)}
                  className={`rounded-2xl border p-3 text-left transition-all ${
                    massageType === t.id
                      ? 'border-[#E11D48] bg-[#240B15]'
                      : 'border-white/10 bg-[#0A0608] hover:border-white/25'
                  }`}
                >
                  <p className="text-xs font-semibold text-white">{t.name}</p>
                  <p className="text-[11px] text-rose-200/65 mt-0.5 leading-snug">
                    {t.subtitle}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-rose-200/80">
              Durată totală
            </label>
            <div className="grid grid-cols-4 gap-2">
              {([10, 20, 30, 60] as MassageDurationMinutes[]).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationMinutes(mins)}
                  className={`min-h-[44px] rounded-xl font-mono-nums text-xs font-semibold transition-all ${
                    durationMinutes === mins
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-[#0A0608] border border-white/10 text-rose-100/80'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          {/* Intensity 1-5 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-rose-200/80 font-medium">Intensitate</span>
              <span className="text-[#D4AF37] font-medium">
                {intensity}/5 — {INTENSITY_LABELS[intensity]?.name}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setIntensity(lvl)}
                  className={`min-h-[42px] rounded-xl text-sm font-mono-nums font-semibold transition-all ${
                    intensity === lvl
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-[#0A0608] border border-white/10 text-rose-100/80'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Body Map Integration Controls */}
          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5 space-y-2.5">
            <label className="flex items-center gap-2.5 text-xs text-rose-100 cursor-pointer">
              <input
                type="checkbox"
                checked={useBodyMapIntegration}
                onChange={(e) => setUseBodyMapIntegration(e.target.checked)}
                className="accent-[#E11D48] w-4 h-4"
              />
              <span>
                Integrează Harta Corpului lui {receiver.name} (+timp pe zonele preferate)
              </span>
            </label>

            {plan.avoidZonesFound.length > 0 && (
              <label className="flex items-center gap-2.5 text-xs text-sky-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeGentleAvoidStages}
                  onChange={(e) =>
                    setIncludeGentleAvoidStages(e.target.checked)
                  }
                  className="accent-sky-400 w-4 h-4"
                />
                <span>
                  Propune metodă blândă de încercare pentru zonele „Nu, evit”
                </span>
              </label>
            )}
          </div>

          {/* Music Quick Links */}
          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5 space-y-2">
            <p className="text-xs font-medium text-[#FDE68A] flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5" />
              <span>Muzică opțională pentru {selectedTypeMeta.name}</span>
            </p>
            <div className="flex gap-2">
              <a
                href={spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 min-h-[38px] rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-200 flex items-center justify-center gap-1.5"
              >
                <span>Spotify</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 min-h-[38px] rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-200 flex items-center justify-center gap-1.5"
              >
                <span>YouTube</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Launch Massage Mode */}
          <button
            type="button"
            onClick={startMassageSession}
            className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98] transition-all"
          >
            <Moon className="w-4 h-4" />
            <span>Pornește Mod Masaj ({durationMinutes} min)</span>
          </button>
        </div>

        {/* Right Column: Generated Plan + Avoid-Zone Alternatives + Safety */}
        <div className="lg:col-span-7 space-y-5">
          {/* Safety panel at Levels 4-5 */}
          {intensity >= 4 && (
            <section className="rounded-3xl border border-amber-500/45 bg-gradient-to-br from-[#231407] to-[#12090D] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
                <h3 className="font-display text-lg font-semibold text-amber-100">
                  Sfaturi de siguranță pentru Nivel {intensity}/5
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LEVEL_4_5_SAFETY_TIPS.map((tip) => (
                  <div
                    key={tip.title}
                    className="rounded-2xl border border-amber-500/20 bg-[#0A0608]/80 p-3 space-y-1"
                  >
                    <p className="text-xs font-semibold text-[#FDE68A]">
                      {tip.title}
                    </p>
                    <p className="text-[11px] text-amber-100/80 leading-relaxed">
                      {tip.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Body Map Avoid-Zone Exploratory Methods */}
          {plan.avoidZonesFound.length > 0 && (
            <section className="rounded-3xl border border-sky-400/35 bg-[#0B141C] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-sky-300 shrink-0" />
                <h3 className="font-display text-base font-semibold text-sky-100">
                  Zone marcate „Nu, evit” de {receiver.name} — metode alternative
                </h3>
              </div>
              <div className="space-y-2">
                {plan.avoidZonesFound.map((z) => (
                  <div
                    key={z.zoneId}
                    className="rounded-2xl border border-sky-400/20 bg-[#070B0F] p-3 text-xs space-y-1"
                  >
                    <p className="font-semibold text-sky-200">{z.label}</p>
                    <p className="text-sky-100/80 leading-relaxed">
                      {z.alternative}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Step-by-step Timed Stages */}
          <section className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-white">
                Planul pe etape ({plan.stages.length} pași ·{' '}
                {Math.round(plan.totalSeconds / 60)} min)
              </h3>
              {!plan.bodyMapIntegrated && (
                <span className="text-[11px] text-rose-200/60">
                  Completează Harta Corpului pentru timpi personalizați
                </span>
              )}
            </div>

            <div className="space-y-3">
              {plan.stages.map((stage, idx) => (
                <div
                  key={stage.id}
                  className={`rounded-2xl border p-4 space-y-2 ${
                    stage.isPreferredZone
                      ? 'border-[#E11D48]/40 bg-[#1A0B11]'
                      : 'border-white/10 bg-[#0A0608]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-white/10 text-xs font-mono-nums font-semibold flex items-center justify-center text-white">
                        {idx + 1}
                      </span>
                      <h4 className="font-semibold text-sm text-white">
                        {stage.title}
                      </h4>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-xs font-mono-nums text-[#FDE68A]">
                      {formatMMSS(stage.durationSeconds)}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#D4AF37]">
                    Zonă: {stage.zoneLabel} · Tehnică: {stage.technique}
                  </p>

                  <p className="text-xs text-rose-100/85 leading-relaxed">
                    {stage.instruction}
                  </p>

                  {stage.isPreferredZone && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-rose-200">
                      <Heart className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                      <span>Prioritar pe Harta Corpului (+timp)</span>
                      {stage.preferredTouches?.length ? (
                        <span className="text-[#FDE68A]">
                          · {stage.preferredTouches.join(', ')}
                        </span>
                      ) : null}
                      {stage.partnerNote ? (
                        <span className="italic text-rose-200/75">
                          · „{stage.partnerNote}”
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
