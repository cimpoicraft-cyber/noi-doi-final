import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Info,
  Lock,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  SENSATE_DISCLAIMER,
  SENSATE_PREP_CHECKLIST,
  SENSATE_STAGES,
} from '../data/sensateFocusData';
import {getSafeZonesForPartner} from '../lib/safetyFilters';
import {getSecureItem, setSecureItem} from '../lib/secureLocalStore';
import {playSoftBellSound, unlockAudio} from '../lib/sound';
import {
  AppState,
  JournalEntry,
  SensateFocusState,
  SensateSessionLog,
} from '../types';

interface Props {
  state: AppState;
  onUpdateSensateFocus: (next: SensateFocusState) => void;
  onAddJournal: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onDismissPermanent: (id: string) => void;
  onBackOverview?: () => void;
}

interface PrivateSensateNote {
  id: string;
  date: string;
  stage: number;
  note: string;
}

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const INTIMATE_ZONE_LABELS = ['Piept / Sâni', 'Zona intimă', 'Zona anală'];

export const SensateFocusView: React.FC<Props> = ({
  state,
  onUpdateSensateFocus,
  onAddJournal,
  onDismissPermanent,
  onBackOverview,
}) => {
  const sf = state.sensateFocus;
  const p1Name = state.partners[0].name;
  const p2Name = state.partners[1].name;
  const safeword = state.settings.safeword || 'OPRIRE';

  const [selectedStage, setSelectedStage] = useState<1 | 2 | 3 | 4 | 5>(
    sf.currentStage || 1
  );
  const [prepChecked, setPrepChecked] = useState<Record<number, boolean>>({});
  const [phaseMinutes, setPhaseMinutes] = useState<number>(10);
  const [firstGiverSlot, setFirstGiverSlot] = useState<0 | 1>(
    state.activePartnerIndex
  );

  // Active guided session state
  const [sessionPhase, setSessionPhase] = useState<
    'idle' | 'turn1' | 'switch' | 'turn2' | 'reflect'
  >('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Post-session reflections (saved encrypted locally per partner)
  const [reflectionSlot, setReflectionSlot] = useState<0 | 1>(
    state.activePartnerIndex
  );
  const [privateNoteInput, setPrivateNoteInput] = useState('');
  const [sharedNoteInput, setSharedNoteInput] = useState('');
  const [alsoAddJournal, setAlsoAddJournal] = useState(true);
  const [privateNotesHistory, setPrivateNotesHistory] = useState<
    PrivateSensateNote[]
  >([]);
  const [savedMsg, setSavedMsg] = useState('');

  const stageDef = useMemo(
    () =>
      SENSATE_STAGES.find((s) => s.stage === selectedStage) ||
      SENSATE_STAGES[0],
    [selectedStage]
  );

  useEffect(() => {
    setPhaseMinutes(stageDef.recommendedMinutesPerPartner);
  }, [stageDef.recommendedMinutesPerPartner]);

  useEffect(() => {
    const key =
      reflectionSlot === 0 ? 'sensate_notes_p1' : 'sensate_notes_p2';
    void getSecureItem<PrivateSensateNote[]>(key, []).then((list) => {
      setPrivateNotesHistory(Array.isArray(list) ? list : []);
    });
  }, [reflectionSlot, savedMsg]);

  // Countdown tick
  useEffect(() => {
    if (!timerRunning || (sessionPhase !== 'turn1' && sessionPhase !== 'turn2')) {
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playSoftBellSound();
          setSessionPhase((cur) => (cur === 'turn1' ? 'switch' : 'reflect'));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, sessionPhase]);

  const isStageUnlocked = (stageNum: 1 | 2 | 3 | 4 | 5): boolean => {
    if (stageNum === 1) return true;
    const prevKey = String(stageNum - 1);
    const conf = sf.stageConfirmations?.[prevKey];
    return Boolean(conf?.p1 && conf?.p2);
  };

  const currentStageConf = sf.stageConfirmations?.[String(selectedStage)] || {
    p1: false,
    p2: false,
  };

  const totalTargetSessions = sf.totalWeeks * sf.sessionsPerWeek;
  const completedCount = sf.completedSessions.length;

  const activeGiverSlot: 0 | 1 =
    sessionPhase === 'turn2'
      ? firstGiverSlot === 0
        ? 1
        : 0
      : firstGiverSlot;
  const activeReceiverSlot: 0 | 1 = activeGiverSlot === 0 ? 1 : 0;

  const receiverSafeInfo = getSafeZonesForPartner(state, activeReceiverSlot);
  const stageFilteredSafeZones = stageDef.excludeIntimateZones
    ? receiverSafeInfo.safeZoneLabels.filter(
        (label) => !INTIMATE_ZONE_LABELS.includes(label)
      )
    : receiverSafeInfo.safeZoneLabels;
  const stageAvoidedZones = Array.from(
    new Set([
      ...receiverSafeInfo.avoidedLabels,
      ...(stageDef.excludeIntimateZones ? INTIMATE_ZONE_LABELS : []),
    ])
  );

  const handleToggleConfirmation = (partnerKey: 'p1' | 'p2') => {
    const key = String(selectedStage);
    const existing = sf.stageConfirmations?.[key] || {p1: false, p2: false};
    const nextConf = {
      ...existing,
      [partnerKey]: !existing[partnerKey],
    };
    const nextMap = {
      ...(sf.stageConfirmations || {}),
      [key]: nextConf,
    };
    const bothDone = nextConf.p1 && nextConf.p2;
    const nextStage =
      bothDone && selectedStage < 5 && sf.currentStage <= selectedStage
        ? ((selectedStage + 1) as 1 | 2 | 3 | 4 | 5)
        : sf.currentStage;

    onUpdateSensateFocus({
      ...sf,
      configured: true,
      currentStage: nextStage,
      stageConfirmations: nextMap,
    });
  };

  const handleRepeatStage = () => {
    const key = String(selectedStage);
    onUpdateSensateFocus({
      ...sf,
      stageConfirmations: {
        ...(sf.stageConfirmations || {}),
        [key]: {p1: false, p2: false},
      },
    });
    setSessionPhase('idle');
    setSavedMsg(
      `Etapa ${selectedStage} a fost resetată pentru repetare liniștită, fără grabă.`
    );
  };

  const handleStartSession = () => {
    unlockAudio();
    setSavedMsg('');
    setSecondsLeft(phaseMinutes * 60);
    setSessionPhase('turn1');
    setTimerRunning(true);
  };

  const handleStartTurn2 = () => {
    unlockAudio();
    setSecondsLeft(phaseMinutes * 60);
    setSessionPhase('turn2');
    setTimerRunning(true);
  };

  const handleSaveSessionAndReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    const sessionLog: SensateSessionLog = {
      id: `sf-${Date.now()}`,
      stage: selectedStage,
      sessionNumber: sf.completedSessions.length + 1,
      date: new Date().toISOString(),
      durationMinutes: phaseMinutes * 2,
      giverIndex: firstGiverSlot,
      sharedNote: sharedNoteInput.trim() || undefined,
    };

    onUpdateSensateFocus({
      ...sf,
      configured: true,
      completedSessions: [sessionLog, ...sf.completedSessions].slice(0, 60),
    });

    if (privateNoteInput.trim()) {
      const storeKey =
        reflectionSlot === 0 ? 'sensate_notes_p1' : 'sensate_notes_p2';
      const existing = await getSecureItem<PrivateSensateNote[]>(storeKey, []);
      const entry: PrivateSensateNote = {
        id: `sfn-${Date.now()}`,
        date: new Date().toISOString(),
        stage: selectedStage,
        note: privateNoteInput.trim(),
      };
      await setSecureItem(storeKey, [entry, ...existing].slice(0, 40));
    }

    if (alsoAddJournal) {
      onAddJournal({
        title: `Atingere conștientă · Etapa ${selectedStage} (${stageDef.shortTitle})`,
        content:
          sharedNoteInput.trim() ||
          `Sesiune de ${phaseMinutes * 2} min (${phaseMinutes} min fiecare), fără presiune.`,
        rating: 5,
        tags: ['sensate-focus', `etapa-${selectedStage}`, 'conectare'],
        author: `${p1Name} & ${p2Name}`,
      });
    }

    setPrivateNoteInput('');
    setSharedNoteInput('');
    setSessionPhase('idle');
    setSavedMsg('Sesiunea a fost înregistrată. Fără presiune pentru data viitoare.');
  };

  return (
    <div className="space-y-5">
      {/* Header + Disclaimer */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#190B14] to-[#12090D] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5 text-[#FDE68A]" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">
                Program Atingere conștientă
              </h1>
              <p className="text-xs text-rose-200/70">
                5 etape inspirate din Sensate Focus pentru reconectare lentă, fără presiune de performanță.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateSensateFocus({...sf, paused: !sf.paused})
              }
              className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 ${
                sf.paused
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-white/15 bg-[#0A0608] text-rose-200/80'
              }`}
            >
              {sf.paused ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
              <span>{sf.paused ? 'Reia programul' : 'Pune pauză'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0A0608]/80 p-3.5 flex items-start gap-2.5 text-[11px] text-rose-200/75 leading-relaxed">
          <Info className="w-4 h-4 text-[#FDE68A] shrink-0 mt-0.5" />
          <p>{SENSATE_DISCLAIMER}</p>
        </div>

        {/* Program cadence */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3">
            <p className="text-[11px] text-rose-200/60 mb-1.5 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Durată program</span>
            </p>
            <div className="grid grid-cols-3 gap-1">
              {([4, 5, 6] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() =>
                    onUpdateSensateFocus({...sf, configured: true, totalWeeks: w})
                  }
                  className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                    sf.totalWeeks === w
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-[#12090D] text-rose-200/70'
                  }`}
                >
                  {w} săpt.
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3">
            <p className="text-[11px] text-rose-200/60 mb-1.5 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Ritm săptămânal</span>
            </p>
            <div className="grid grid-cols-2 gap-1">
              {([2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() =>
                    onUpdateSensateFocus({
                      ...sf,
                      configured: true,
                      sessionsPerWeek: cnt,
                    })
                  }
                  className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                    sf.sessionsPerWeek === cnt
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-[#12090D] text-rose-200/70'
                  }`}
                >
                  {cnt} ședințe/săpt.
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3 flex flex-col justify-between">
            <p className="text-[11px] text-rose-200/60">Progres blând</p>
            <p className="text-sm font-semibold text-[#FDE68A]">
              {completedCount} / {totalTargetSessions} ședințe · Etapa{' '}
              {sf.currentStage}/5
            </p>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mt-1">
              <div
                className="h-full bg-gradient-to-r from-[#E11D48] to-[#D4AF37]"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((completedCount / Math.max(1, totalTargetSessions)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {sf.paused && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-950/30 p-4 flex items-center justify-between gap-3 text-xs text-amber-100">
          <span>
            Programul este pe pauză acum. Vă puteți întoarce oricând când aveți timp și liniște.
          </span>
          <button
            type="button"
            onClick={() => onUpdateSensateFocus({...sf, paused: false})}
            className="min-h-[38px] px-3 rounded-xl bg-amber-500 text-black font-semibold shrink-0"
          >
            Reia
          </button>
        </div>
      )}

      {/* 5 Stages Stepper */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#FDE68A]">
            Cele 5 etape (se deblochează după acordul ambilor)
          </h2>
          <button
            type="button"
            onClick={() => {
              onDismissPermanent('sensate-focus-program');
              onBackOverview?.();
            }}
            className="text-[11px] text-rose-200/60 hover:text-white flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>Nu e pentru mine</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {SENSATE_STAGES.map((st) => {
            const unlocked = isStageUnlocked(st.stage);
            const active = selectedStage === st.stage;
            const conf = sf.stageConfirmations?.[String(st.stage)];
            const doneBoth = Boolean(conf?.p1 && conf?.p2);
            return (
              <button
                key={st.stage}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  setSelectedStage(st.stage);
                  setSessionPhase('idle');
                  setTimerRunning(false);
                }}
                className={`min-h-[68px] rounded-2xl border p-3 text-left flex flex-col justify-between gap-1 transition-all ${
                  !unlocked
                    ? 'border-white/5 bg-[#0A0608] text-rose-200/25 cursor-not-allowed'
                    : active
                      ? 'border-[#E11D48] bg-[#220B14] text-white'
                      : 'border-white/10 bg-[#0A0608] text-rose-200/80 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-bold">
                    Etapa {st.stage}
                  </span>
                  {!unlocked ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : doneBoth ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : null}
                </div>
                <span className="text-[11px] leading-tight line-clamp-2">
                  {st.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Stage Content & Active Session */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-white">
            {stageDef.title}
          </h2>
          <div className="rounded-2xl border border-[#E11D48]/40 bg-[#E11D48]/10 px-4 py-2.5 text-xs font-semibold text-rose-100 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#FB7185] shrink-0" />
            <span>Regulă activă: {stageDef.ruleBanner}</span>
          </div>
          <p className="text-xs text-rose-200/75 leading-relaxed pt-1">
            {stageDef.psychoeducation}
          </p>
        </div>

        {sessionPhase === 'idle' && (
          <>
            {/* Prep checklist */}
            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#FDE68A]">
                Pregătirea camerei înainte de start
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SENSATE_PREP_CHECKLIST.map((item, idx) => {
                  const checked = Boolean(prepChecked[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setPrepChecked((prev) => ({
                          ...prev,
                          [idx]: !prev[idx],
                        }))
                      }
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs flex items-center gap-2 ${
                        checked
                          ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-100'
                          : 'border-white/10 bg-[#12090D] text-rose-200/75'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-emerald-500 text-black'
                            : 'border border-white/25'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Instructions */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-white">
                Ghidul ședinței pas cu pas
              </p>
              <ol className="space-y-2">
                {stageDef.steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-white/10 bg-[#0A0608] px-3.5 py-2.5 text-xs text-rose-100/85 flex gap-2.5"
                  >
                    <span className="text-[#D4AF37] font-bold shrink-0">
                      {idx + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Duration & First Giver */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5">
                <p className="text-xs text-rose-200/75 mb-2">
                  Cine începe să ofere atingerea?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {([0, 1] as const).map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setFirstGiverSlot(slot)}
                      className={`min-h-[42px] rounded-xl border text-xs font-medium ${
                        firstGiverSlot === slot
                          ? 'border-[#E11D48] bg-[#E11D48]/20 text-white'
                          : 'border-white/10 bg-[#12090D] text-rose-200/70'
                      }`}
                    >
                      {state.partners[slot].name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5">
                <p className="text-xs text-rose-200/75 mb-2">
                  Durată pe partener (fiecare primește egal)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[8, 10, 15].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setPhaseMinutes(mins)}
                      className={`min-h-[42px] rounded-xl border text-xs font-semibold ${
                        phaseMinutes === mins
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FDE68A]'
                          : 'border-white/10 bg-[#12090D] text-rose-200/70'
                      }`}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartSession}
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98]"
            >
              <Play className="w-4 h-4" />
              <span>
                Începe ședința ({phaseMinutes} min {state.partners[firstGiverSlot].name} →{' '}
                {phaseMinutes} min{' '}
                {state.partners[firstGiverSlot === 0 ? 1 : 0].name})
              </span>
            </button>
          </>
        )}

        {/* Active Timer: Turn 1 or Turn 2 */}
        {(sessionPhase === 'turn1' || sessionPhase === 'turn2') && (
          <div className="rounded-3xl border border-[#D4AF37]/40 bg-[#0A0608] p-5 sm:p-6 space-y-5 text-center">
            <div className="flex items-center justify-between text-xs text-rose-200/75">
              <span>
                {sessionPhase === 'turn1' ? 'Tura 1 din 2' : 'Tura 2 din 2'}
              </span>
              <span className="text-[#FDE68A] font-medium">
                Safeword: „{safeword}”
              </span>
            </div>

            <div>
              <p className="text-xs text-rose-200/70">
                <strong className="text-white">
                  {state.partners[activeGiverSlot].name}
                </strong>{' '}
                oferă atingerea ·{' '}
                <strong className="text-[#FDE68A]">
                  {state.partners[activeReceiverSlot].name}
                </strong>{' '}
                primește și observă
              </p>
              <p className="font-mono-nums text-5xl sm:text-6xl font-bold text-white tracking-tight mt-3">
                {formatClock(secondsLeft)}
              </p>
            </div>

            {/* BodyMap Safe & Avoided Zones */}
            <div className="rounded-2xl border border-white/10 bg-[#12090D] p-4 text-left space-y-2">
              {stageAvoidedZones.length > 0 && (
                <p className="text-xs text-rose-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
                  <span>
                    <strong>Zone de ocolit azi:</strong>{' '}
                    {stageAvoidedZones.join(', ')}
                  </span>
                </p>
              )}
              <p className="text-xs text-emerald-200/85 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>
                    Zone confortabile pentru{' '}
                    {state.partners[activeReceiverSlot].name}:
                  </strong>{' '}
                  {stageFilteredSafeZones.join(', ')}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="min-h-[48px] px-5 rounded-2xl bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-2"
              >
                {timerRunning ? (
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
                onClick={() => {
                  playSoftBellSound();
                  setTimerRunning(false);
                  setSessionPhase(
                    sessionPhase === 'turn1' ? 'switch' : 'reflect'
                  );
                }}
                className="min-h-[48px] px-4 rounded-2xl border border-white/15 bg-[#12090D] text-rose-100 text-xs font-medium"
              >
                {sessionPhase === 'turn1'
                  ? 'Treci la schimbul de roluri'
                  : 'Încheie spre reflecție'}
              </button>
            </div>
          </div>
        )}

        {/* Switch Roles Transition */}
        {sessionPhase === 'switch' && (
          <div className="rounded-3xl border border-[#D4AF37]/50 bg-[#0A0608] p-6 text-center space-y-4">
            <Volume2 className="w-8 h-8 text-[#FDE68A] mx-auto" />
            <h3 className="font-display text-xl font-semibold text-white">
              Schimbați rolurile liniștit
            </h3>
            <p className="text-xs text-rose-200/75 max-w-md mx-auto leading-relaxed">
              Acum{' '}
              <strong className="text-white">
                {state.partners[firstGiverSlot === 0 ? 1 : 0].name}
              </strong>{' '}
              oferă atingerea, iar{' '}
              <strong className="text-[#FDE68A]">
                {state.partners[firstGiverSlot].name}
              </strong>{' '}
              primește. Așezați-vă confortabil și apăsați când sunteți gata.
            </p>
            <button
              type="button"
              onClick={handleStartTurn2}
              className="min-h-[50px] px-6 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              <span>Pornește Tura 2 ({phaseMinutes} min)</span>
            </button>
          </div>
        )}

        {/* Post-Session Non-Judgmental Reflection */}
        {sessionPhase === 'reflect' && (
          <form
            onSubmit={handleSaveSessionAndReflection}
            className="rounded-3xl border border-white/15 bg-[#0A0608] p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-[#FDE68A]">
              <Sparkles className="w-4 h-4" />
              <h3 className="font-display text-lg font-semibold text-white">
                Reflecție după ședință (fără note sau presiune)
              </h3>
            </div>
            <p className="text-xs text-rose-200/75">{stageDef.promptQuestion}</p>

            <div>
              <p className="text-[11px] text-rose-200/60 mb-1.5">
                Notă privată criptată local pentru:
              </p>
              <div className="grid grid-cols-2 gap-2 mb-2.5">
                {([0, 1] as const).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setReflectionSlot(slot)}
                    className={`min-h-[40px] rounded-xl border text-xs font-medium ${
                      reflectionSlot === slot
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FDE68A]'
                        : 'border-white/10 bg-[#12090D] text-rose-200/70'
                    }`}
                  >
                    Doar {state.partners[slot].name}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={privateNoteInput}
                onChange={(e) => setPrivateNoteInput(e.target.value)}
                placeholder="Gând personal (criptat doar pe dispozitiv, opțional)..."
                className="w-full rounded-xl border border-white/15 bg-[#12090D] p-3 text-sm text-white placeholder:text-rose-200/35"
              />
            </div>

            <div>
              <label className="block text-[11px] text-rose-200/60 mb-1.5">
                Impresie comună (opțional, pentru amândoi)
              </label>
              <textarea
                rows={2}
                value={sharedNoteInput}
                onChange={(e) => setSharedNoteInput(e.target.value)}
                placeholder="Ce ritm sau moment v-a adus cea mai multă liniște azi..."
                className="w-full rounded-xl border border-white/15 bg-[#12090D] p-3 text-sm text-white placeholder:text-rose-200/35"
              />
            </div>

            <button
              type="button"
              onClick={() => setAlsoAddJournal((v) => !v)}
              className="flex items-center gap-2 text-xs text-rose-100"
            >
              <span
                className={`w-4 h-4 rounded flex items-center justify-center ${
                  alsoAddJournal
                    ? 'bg-[#E11D48] text-white'
                    : 'border border-white/30'
                }`}
              >
                {alsoAddJournal && <Check className="w-3 h-3" />}
              </span>
              <BookOpen className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Salvează sumarul în Jurnal</span>
            </button>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold"
            >
              Încheie și salvează ședința
            </button>
          </form>
        )}

        {/* Both partners confirm stage comfort to unlock next */}
        <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-white">
                Acord de trecere la etapa următoare
              </p>
              <p className="text-[11px] text-rose-200/65">
                Etapa {Math.min(5, selectedStage + 1)} se deschide doar când amândoi confirmați că vă simțiți în largul vostru aici.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRepeatStage}
              className="min-h-[38px] px-3 rounded-xl border border-white/15 bg-[#12090D] text-[11px] text-rose-100 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Repetă etapa</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                {key: 'p1', name: p1Name, checked: currentStageConf.p1},
                {key: 'p2', name: p2Name, checked: currentStageConf.p2},
              ] as const
            ).map((partner) => (
              <button
                key={partner.key}
                type="button"
                onClick={() => handleToggleConfirmation(partner.key)}
                className={`min-h-[48px] px-4 rounded-xl border text-xs font-medium flex items-center justify-between transition-colors ${
                  partner.checked
                    ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-100'
                    : 'border-white/10 bg-[#12090D] text-rose-200/75 hover:text-white'
                }`}
              >
                <span>{partner.name}: mă simt confortabil(ă)</span>
                {partner.checked ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <span className="w-4 h-4 rounded-full border border-white/25" />
                )}
              </button>
            ))}
          </div>
        </div>

        {savedMsg && (
          <p className="text-xs text-emerald-300 bg-emerald-950/35 border border-emerald-500/30 rounded-xl px-3.5 py-2.5">
            {savedMsg}
          </p>
        )}
      </div>

      {/* Session & Private Notes History */}
      {(sf.completedSessions.length > 0 || privateNotesHistory.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FDE68A]">
              Ședințe parcurse ({sf.completedSessions.length})
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {sf.completedSessions.slice(0, 8).map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-white/10 bg-[#0A0608] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-rose-200/70">
                    <span className="font-semibold text-white">
                      Etapa {s.stage} · #{s.sessionNumber}
                    </span>
                    <span>
                      {new Date(s.date).toLocaleDateString('ro-RO')} ·{' '}
                      {s.durationMinutes} min
                    </span>
                  </div>
                  {s.sharedNote && (
                    <p className="text-rose-100/80">{s.sharedNote}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FDE68A]">
              Reflecții private ({state.partners[reflectionSlot].name})
            </h3>
            {privateNotesHistory.length === 0 ? (
              <p className="text-xs text-rose-200/60">
                Reflecțiile personale scrise la final de ședință apar criptate aici.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {privateNotesHistory.slice(0, 6).map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-white/10 bg-[#0A0608] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] text-rose-200/60">
                      <span>Etapa {n.stage}</span>
                      <span>
                        {new Date(n.date).toLocaleDateString('ro-RO')}
                      </span>
                    </div>
                    <p className="text-rose-100/85">{n.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
