import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  ChefHat,
  EyeOff,
  Flame,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import {
  buildTasteSequence,
  COMMON_ALLERGENS,
  formatSafeZonesHint,
  TASTE_THEMES,
  TasteItem,
} from '../data/tasteTestData';
import {
  getGenderRoleLabel,
  inferPartnerGender,
} from '../lib/gender';
import {
  getCoupleSafetyContext,
  getSafeZonesForPartner,
} from '../lib/safetyFilters';
import {setSecureItem} from '../lib/secureLocalStore';
import {
  AppState,
  IntensityLevel,
  JournalEntry,
  TasteTestProfile,
  TasteThemeId,
} from '../types';

interface Props {
  state: AppState;
  onUpdateTasteProfile: (next: TasteTestProfile) => void;
  onAddJournal: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onDismissPermanent: (id: string) => void;
  onAddPoints?: (points: number) => void;
  onUpdatePartnerGender?: (idx: 0 | 1, gender: 'male' | 'female') => void;
}

type Reaction = 'mult' | 'ok' | 'nu';
type TrafficLight = 'verde' | 'galben' | 'rosu';

interface StepOutcome {
  item: TasteItem;
  guessedCorrectly: boolean;
  reaction: Reaction;
}

export const TasteTestView: React.FC<Props> = ({
  state,
  onUpdateTasteProfile,
  onAddJournal,
  onDismissPermanent,
  onAddPoints,
  onUpdatePartnerGender,
}) => {
  const effectiveMax = Math.min(
    state.partners[0].maxIntensity,
    state.partners[1].maxIntensity
  ) as IntensityLevel;

  const profile = state.tasteTest;
  const [tasterSlot, setTasterSlot] = useState<0 | 1>(
    state.activePartnerIndex === 0 ? 1 : 0
  );
  const guideSlot: 0 | 1 = tasterSlot === 0 ? 1 : 0;
  const tasterName = state.partners[tasterSlot].name;
  const guideName = state.partners[guideSlot].name;
  const tasterGender = inferPartnerGender(
    state.partners[tasterSlot],
    tasterSlot,
    state.partners
  );
  const guideGender = inferPartnerGender(
    state.partners[guideSlot],
    guideSlot,
    state.partners
  );

  const tasterSafeZones = getSafeZonesForPartner(state, tasterSlot);
  const safetyContext = getCoupleSafetyContext(state);
  const tasterAvoidedZoneIds =
    tasterSlot === 0
      ? safetyContext.p1AvoidedZones
      : safetyContext.p2AvoidedZones;
  const guideAvoidedZoneIds =
    guideSlot === 0
      ? safetyContext.p1AvoidedZones
      : safetyContext.p2AvoidedZones;
  const isIntimateZoneAvoided =
    guideAvoidedZoneIds.includes('zona-intima') ||
    safetyContext.avoidedZoneIds.includes('zona-intima');

  const [theme, setTheme] = useState<TasteThemeId>('dulce');
  const [selectedMaxIntensity, setSelectedMaxIntensity] =
    useState<IntensityLevel>(effectiveMax);
  const [count, setCount] = useState<number>(8);
  const [includeSexualIntimate, setIncludeSexualIntimate] = useState<boolean>(
    () =>
      typeof profile.includeSexualIntimate === 'boolean'
        ? profile.includeSexualIntimate
        : effectiveMax >= 3
  );
  const [showAllergySetup, setShowAllergySetup] = useState(false);
  const [editingSlot, setEditingSlot] = useState<0 | 1>(tasterSlot);
  const [customFoodInput, setCustomFoodInput] = useState('');

  // Session states
  const [phase, setPhase] = useState<'setup' | 'playing' | 'report'>('setup');
  const [stepIdx, setStepIdx] = useState(0);
  const [guessedState, setGuessedState] = useState<boolean | null>(null);
  const [outcomes, setOutcomes] = useState<StepOutcome[]>([]);
  const [trafficLight, setTrafficLight] = useState<TrafficLight>('verde');
  const [checkedShopping, setCheckedShopping] = useState<Record<string, boolean>>(
    {}
  );
  const [savedToJournal, setSavedToJournal] = useState(false);

  const combinedAllergies = useMemo(
    () =>
      Array.from(new Set([...profile.p1Allergies, ...profile.p2Allergies])),
    [profile.p1Allergies, profile.p2Allergies]
  );

  const combinedAvoidedFoods = useMemo(
    () =>
      Array.from(
        new Set([...profile.p1AvoidedFoods, ...profile.p2AvoidedFoods])
      ),
    [profile.p1AvoidedFoods, profile.p2AvoidedFoods]
  );

  const cappedIntensity = Math.min(
    effectiveMax,
    selectedMaxIntensity
  ) as IntensityLevel;

  const sequence = useMemo(
    () =>
      buildTasteSequence({
        theme,
        maxIntensity: cappedIntensity,
        count,
        excludedAllergens: combinedAllergies,
        avoidedFoods: combinedAvoidedFoods,
        dismissedIds: state.dismissedIds,
        guideGender,
        includeSexualIntimate,
        isIntimateZoneAvoided,
      }),
    [
      theme,
      cappedIntensity,
      count,
      combinedAllergies,
      combinedAvoidedFoods,
      state.dismissedIds,
      guideGender,
      includeSexualIntimate,
      isIntimateZoneAvoided,
    ]
  );

  const shoppingList = useMemo(
    () => Array.from(new Set(sequence.map((i) => i.shoppingItem))),
    [sequence]
  );

  const toggleAllergyForSlot = (slot: 0 | 1, allergen: string) => {
    const key = slot === 0 ? 'p1Allergies' : 'p2Allergies';
    const current = profile[key];
    const nextList = current.includes(allergen)
      ? current.filter((a) => a !== allergen)
      : [...current, allergen];
    const nextProfile = {...profile, [key]: nextList};
    onUpdateTasteProfile(nextProfile);
    void setSecureItem('taste_allergies_backup', nextProfile);
  };

  const addAvoidedFoodForSlot = (slot: 0 | 1) => {
    const clean = customFoodInput.trim();
    if (!clean) return;
    const key = slot === 0 ? 'p1AvoidedFoods' : 'p2AvoidedFoods';
    const current = profile[key];
    if (!current.includes(clean)) {
      const nextProfile = {...profile, [key]: [...current, clean]};
      onUpdateTasteProfile(nextProfile);
      void setSecureItem('taste_allergies_backup', nextProfile);
    }
    setCustomFoodInput('');
  };

  const removeAvoidedFoodForSlot = (slot: 0 | 1, food: string) => {
    const key = slot === 0 ? 'p1AvoidedFoods' : 'p2AvoidedFoods';
    const nextProfile = {
      ...profile,
      [key]: profile[key].filter((f) => f !== food),
    };
    onUpdateTasteProfile(nextProfile);
  };

  const handleStartSession = () => {
    if (sequence.length === 0) return;
    setPhase('playing');
    setStepIdx(0);
    setOutcomes([]);
    setGuessedState(null);
    setTrafficLight('verde');
    setSavedToJournal(false);
  };

  const currentItem = sequence[stepIdx];

  const handleRecordReaction = (reaction: Reaction) => {
    if (!currentItem) return;
    const nextOutcomes = [
      ...outcomes,
      {
        item: currentItem,
        guessedCorrectly: Boolean(guessedState),
        reaction,
      },
    ];
    setOutcomes(nextOutcomes);
    setGuessedState(null);

    if (stepIdx + 1 >= sequence.length) {
      setPhase('report');
      onUpdateTasteProfile({
        ...profile,
        lastCompletedAt: new Date().toISOString(),
      });
      onAddPoints?.(30);
    } else {
      setStepIdx((i) => i + 1);
    }
  };

  const handleSkipItemPermanently = () => {
    if (!currentItem) return;
    onDismissPermanent(currentItem.id);
    if (stepIdx + 1 >= sequence.length) {
      setPhase('report');
    } else {
      setStepIdx((i) => i + 1);
    }
  };

  if (phase === 'playing' && currentItem) {
    const zoneHint = formatSafeZonesHint(
      currentItem.preferredZones,
      tasterAvoidedZoneIds
    );

    if (trafficLight === 'rosu') {
      return (
        <div className="rounded-3xl border border-rose-500/50 bg-[#1B090F] p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6 text-rose-400" />
          </div>
          <h3 className="font-display text-2xl font-semibold text-white">
            Semafor ROȘU activat — Oprire imediată
          </h3>
          <p className="text-xs text-rose-100/80 max-w-md mx-auto leading-relaxed">
            Scoate eșarfa de pe ochii lui {tasterName}, luați o pauză cu apă și vorbiți calm. Cuvântul de oprire ({state.settings.safeword}) rămâne activ tot timpul.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setTrafficLight('verde')}
              className="min-h-[46px] px-5 rounded-2xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Suntem bine · Continuă
            </button>
            <button
              type="button"
              onClick={() => setPhase('report')}
              className="min-h-[46px] px-5 rounded-2xl border border-white/15 bg-[#12090D] text-xs text-rose-100"
            >
              Încheie și vezi raportul
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Live Traffic Light & Role Bar */}
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <span className="text-[#FDE68A] font-semibold">
              Ispita {stepIdx + 1}/{sequence.length}
            </span>
            <span className="text-rose-200/70">
              {' '}
              · Ghid: <strong>{guideName}</strong> · Cu ochii legați:{' '}
              <strong>{tasterName}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                {
                  id: 'verde',
                  label: 'Verde',
                  cls: 'border-emerald-500/50 bg-emerald-950/60 text-emerald-200',
                },
                {
                  id: 'galben',
                  label: 'Galben · Încet',
                  cls: 'border-amber-500/50 bg-amber-950/60 text-amber-200',
                },
                {
                  id: 'rosu',
                  label: 'Roșu · Stop',
                  cls: 'border-rose-500/60 bg-rose-950/70 text-rose-200',
                },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setTrafficLight(s.id)}
                className={`min-h-[36px] px-3 rounded-xl border text-[11px] font-semibold transition-all ${
                  trafficLight === s.id
                    ? s.cls
                    : 'border-white/10 bg-[#0D0609] text-rose-200/55'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {trafficLight === 'galben' && (
          <div className="rounded-2xl border border-amber-500/40 bg-[#221908] px-4 py-2.5 text-xs text-amber-100">
            Semafor GALBEN: încetinește ritmul, întreabă blând ce simte {tasterName} și păstrează doar atingeri delicate.
          </div>
        )}

        {/* Active Temptation Card for Guide */}
        <div className="rounded-3xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#231018] via-[#12090D] to-[#0B0609] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#D4AF37]">
                {currentItem.guideGender
                  ? `Ispită intimă (${currentItem.guideGender === 'male' ? 'Penis' : 'Vagin'})`
                  : currentItem.kind === 'gust'
                    ? 'Ispită de gust'
                    : currentItem.kind === 'miros'
                      ? 'Ispită de miros'
                      : 'Ispită de textură'}{' '}
                · Intensitate {currentItem.intensity}/5
              </span>
              <h3 className="font-display text-2xl font-semibold text-white mt-0.5">
                {currentItem.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleSkipItemPermanently}
              className="min-h-[38px] px-3 rounded-xl border border-white/10 bg-[#0D0609] text-[11px] text-rose-200 flex items-center gap-1"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span>Nu e pentru mine</span>
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D0609] p-4 space-y-2 text-xs">
            <div className="font-semibold text-[#FDE68A]">
              Instrucțiuni pentru {guideName}:
            </div>
            <p className="text-rose-100/85 leading-relaxed">
              {currentItem.guideInstructions}
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-rose-200/75">
              <span>
                Ritm: <strong className="text-white">{currentItem.pace}</strong>
              </span>
              {zoneHint.safeZoneLabels.length > 0 && (
                <span>
                  Zone recomandate:{' '}
                  <strong className="text-emerald-300">
                    {zoneHint.safeZoneLabels.join(', ')}
                  </strong>
                </span>
              )}
            </div>
            {zoneHint.avoidedInItemLabels.length > 0 && (
              <p className="text-[11px] text-sky-300 pt-1">
                Ocolim automat (marcat „Nu, evit” de {tasterName}):{' '}
                {zoneHint.avoidedInItemLabels.join(', ')}.
              </p>
            )}
          </div>

          {/* Mucosal / intimate safety alert */}
          <div
            className={`rounded-2xl border p-3.5 text-xs flex items-start gap-2 ${
              currentItem.requiresMucosalWarning
                ? 'border-amber-500/40 bg-amber-950/35 text-amber-100'
                : 'border-emerald-500/30 bg-emerald-950/25 text-emerald-100'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <span>{currentItem.mucosalSafetyNote}</span>
          </div>

          {/* Guess step */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-white">
              1. A ghicit {tasterName} ce ispită este?
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGuessedState(true)}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                  guessedState === true
                    ? 'border-emerald-500 bg-emerald-950/60 text-emerald-100'
                    : 'border-white/10 bg-[#0D0609] text-rose-200/75'
                }`}
              >
                Da, a ghicit (+1 punct)
              </button>
              <button
                type="button"
                onClick={() => setGuessedState(false)}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                  guessedState === false
                    ? 'border-[#D4AF37] bg-[#241A08] text-[#FDE68A]'
                    : 'border-white/10 bg-[#0D0609] text-rose-200/75'
                }`}
              >
                Nu a ghicit / Descriere liberă
              </button>
            </div>
          </div>

          {/* Reaction step */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-white">
              2. Notează reacția lui {tasterName} și treci mai departe:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleRecordReaction('mult')}
                className="min-h-[48px] rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <ThumbsUp className="w-4 h-4" />
                <span>Mi-a plăcut mult</span>
              </button>
              <button
                type="button"
                onClick={() => handleRecordReaction('ok')}
                className="min-h-[48px] rounded-xl border border-[#D4AF37]/45 bg-[#221909] text-[#FDE68A] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>Ok / Plăcut</span>
              </button>
              <button
                type="button"
                onClick={() => handleRecordReaction('nu')}
                className="min-h-[48px] rounded-xl border border-white/15 bg-[#1B0D14] text-rose-200 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <ThumbsDown className="w-4 h-4 text-rose-400" />
                <span>Nu</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'report') {
    const guessScore = outcomes.filter((o) => o.guessedCorrectly).length;
    const favorites = outcomes.filter((o) => o.reaction === 'mult');
    const oks = outcomes.filter((o) => o.reaction === 'ok');
    const disliked = outcomes.filter((o) => o.reaction === 'nu');

    const handleSaveReportToJournal = () => {
      const favNames = favorites.map((f) => f.item.name).join(', ') || 'niciuna';
      const okNames = oks.map((o) => o.item.name).join(', ') || '-';
      onAddJournal({
        title: `Test de gusturi & mirosuri (${theme}) — ${tasterName}`,
        content: `Ghid: ${guideName} · Degustător: ${tasterName}\nScor ghicit: ${guessScore}/${outcomes.length}\nFavorite („Mi-a plăcut mult”): ${favNames}\nOk: ${okNames}\nEvităm pe viitor: ${disliked.map((d) => d.item.name).join(', ') || 'nimic'}`,
        rating: Math.min(
          5,
          Math.max(3, favorites.length >= 3 ? 5 : favorites.length >= 1 ? 4 : 3)
        ),
        tags: ['test-gusturi', theme, 'senzorial'],
        author: `${guideName} & ${tasterName}`,
      });
      setSavedToJournal(true);
    };

    return (
      <div className="rounded-3xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#231018] via-[#12090D] to-[#0B0609] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
              <Award className="w-4 h-4" />
              <span>Raport final · Test de gusturi și mirosuri</span>
            </span>
            <h3 className="font-display text-2xl font-semibold text-white mt-1">
              Scor ghicit: {guessScore} / {outcomes.length}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-[#12090D] text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Schimbă rolurile / Joc nou</span>
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-emerald-300">
            Clasamentul favoritelor ({favorites.length})
          </div>
          {favorites.length === 0 ? (
            <p className="text-xs text-rose-200/70">
              Nicio ispită marcată cu „Mi-a plăcut mult” în această rundă.
            </p>
          ) : (
            <div className="space-y-2">
              {favorites.map((o, idx) => (
                <div
                  key={o.item.id}
                  className="rounded-2xl border border-emerald-500/35 bg-[#0D1E17] px-4 py-3 flex items-center justify-between text-xs"
                >
                  <span className="font-semibold text-white">
                    #{idx + 1} {o.item.name}
                  </span>
                  <span className="text-emerald-300">
                    {o.guessedCorrectly ? 'Ghicit ✓' : 'Surpriză'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {oks.length > 0 && (
          <div className="text-xs text-rose-100/80">
            <strong className="text-[#FDE68A]">Plăcute / Ok:</strong>{' '}
            {oks.map((o) => o.item.name).join(', ')}
          </div>
        )}

        {disliked.length > 0 && (
          <div className="text-xs text-rose-300/80">
            <strong>De evitat data viitoare:</strong>{' '}
            {disliked.map((d) => d.item.name).join(', ')}
          </div>
        )}

        <button
          type="button"
          disabled={savedToJournal}
          onClick={handleSaveReportToJournal}
          className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] disabled:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2"
        >
          <BookOpen className="w-4 h-4" />
          <span>
            {savedToJournal
              ? 'Raport salvat în Jurnal ✓'
              : 'Salvează raportul în Jurnal'}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Role Assignment */}
      <div className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#231018] via-[#12090D] to-[#0B0609] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
              <EyeOff className="w-4 h-4" />
              <span>Joc cu ochii legați · 8–12 ispite</span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-white mt-1">
              Test de gusturi și mirosuri
            </h2>
            <p className="text-xs text-rose-200/75 mt-1 leading-relaxed">
              Unul devine „degustătorul” cu ochii legați, celălalt „ghidul” cu instrucțiuni de ritm, zonă și siguranță.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAllergySetup((v) => !v)}
            className="min-h-[42px] px-3.5 rounded-xl border border-amber-500/40 bg-[#221909] text-xs font-semibold text-amber-200 flex items-center gap-1.5"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>
              Alergii & evitate ({combinedAllergies.length + combinedAvoidedFoods.length})
            </span>
          </button>
        </div>

        {/* Roles & detected gender from names */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {([0, 1] as const).map((slot) => {
            const pGender = slot === tasterSlot ? tasterGender : guideGender;
            return (
              <div
                key={slot}
                className={`rounded-2xl border p-3 transition-all flex items-center justify-between gap-2 ${
                  tasterSlot === slot
                    ? 'border-[#E11D48] bg-[#290D18] text-white'
                    : 'border-white/10 bg-[#0D0609] text-rose-200/75'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setTasterSlot(slot)}
                  className="flex-1 text-left min-h-[42px]"
                >
                  <div className="text-[11px] text-[#D4AF37]">
                    {tasterSlot === slot
                      ? 'Degustător (cu ochii legați)'
                      : 'Ghidul (oferă ispitele)'}
                  </div>
                  <div className="text-sm font-semibold">
                    {state.partners[slot].name}
                  </div>
                </button>
                {onUpdatePartnerGender ? (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePartnerGender(
                        slot,
                        pGender === 'female' ? 'male' : 'female'
                      )
                    }
                    title="Apasă dacă vrei să schimbi genul detectat automat din nume"
                    className="min-h-[34px] px-2.5 rounded-xl border border-white/15 bg-black/30 text-[11px] font-medium text-[#FDE68A] shrink-0"
                  >
                    {getGenderRoleLabel(pGender)}
                  </button>
                ) : (
                  <span className="text-[11px] text-[#FDE68A] shrink-0">
                    {getGenderRoleLabel(pGender)}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Sexual Penis / Vagina option strictly matched to Guide gender */}
        <div className="rounded-2xl border border-[#E11D48]/30 bg-[#180A11] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#E11D48]" />
              <span>Variantă sexuală: oferire penis / vagin</span>
            </div>
            <p className="text-[11px] text-rose-200/75 leading-relaxed">
              {isIntimateZoneAvoided
                ? 'Dezactivată automat: Zona intimă este marcată „Nu, evit” în Harta corpului.'
                : cappedIntensity < 3
                  ? 'Crește intensitatea la cel puțin 3/5 pentru a include provocările orale intime.'
                  : guideGender === 'male'
                    ? `Ghidul este ${guideName} (Băiat) → se includ doar variante cu oferirea penisului.`
                    : `Ghida este ${guideName} (Fată) → se includ doar variante cu oferirea vaginului.`}
            </p>
          </div>
          <button
            type="button"
            disabled={isIntimateZoneAvoided || cappedIntensity < 3}
            onClick={() => {
              const next = !includeSexualIntimate;
              setIncludeSexualIntimate(next);
              onUpdateTasteProfile({
                ...profile,
                includeSexualIntimate: next,
              });
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
              isIntimateZoneAvoided || cappedIntensity < 3
                ? 'bg-white/5 text-rose-200/30 cursor-not-allowed'
                : includeSexualIntimate || theme === 'intima'
                  ? 'bg-[#E11D48] text-white'
                  : 'bg-white/10 text-rose-200/75'
            }`}
          >
            {includeSexualIntimate || theme === 'intima' ? 'Inclusă' : 'Oprită'}
          </button>
        </div>

        {/* Allergies setup drawer */}
        {showAllergySetup && (
          <div className="rounded-2xl border border-amber-500/35 bg-[#161006] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-amber-200">
                Profil alergii & alimente de evitat (salvat pe partener)
              </div>
              <div className="flex gap-1.5">
                {([0, 1] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setEditingSlot(s)}
                    className={`min-h-[34px] px-3 rounded-xl border text-xs ${
                      editingSlot === s
                        ? 'border-[#D4AF37] bg-[#281E09] text-[#FDE68A]'
                        : 'border-white/10 text-rose-200/70'
                    }`}
                  >
                    {state.partners[s].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {COMMON_ALLERGENS.map((al) => {
                const list =
                  editingSlot === 0
                    ? profile.p1Allergies
                    : profile.p2Allergies;
                const active = list.includes(al);
                return (
                  <button
                    key={al}
                    type="button"
                    onClick={() => toggleAllergyForSlot(editingSlot, al)}
                    className={`min-h-[36px] px-2.5 rounded-xl border text-xs ${
                      active
                        ? 'border-rose-400 bg-rose-950/60 text-rose-100'
                        : 'border-white/10 bg-[#0D0609] text-rose-200/75'
                    }`}
                  >
                    {active ? '✕ Evit: ' : '+ '}
                    {al}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customFoodInput}
                onChange={(e) => setCustomFoodInput(e.target.value)}
                placeholder={`Alt aliment/miros evitat de ${state.partners[editingSlot].name}...`}
                className="flex-1 min-h-[40px] rounded-xl border border-white/10 bg-[#0D0609] px-3 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => addAvoidedFoodForSlot(editingSlot)}
                className="min-h-[40px] px-3 rounded-xl bg-white/10 text-xs text-white flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adaugă</span>
              </button>
            </div>

            {(editingSlot === 0
              ? profile.p1AvoidedFoods
              : profile.p2AvoidedFoods
            ).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {(editingSlot === 0
                  ? profile.p1AvoidedFoods
                  : profile.p2AvoidedFoods
                ).map((food) => (
                  <span
                    key={food}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-950/50 px-2 py-1 text-[11px] text-rose-100"
                  >
                    {food}
                    <button
                      type="button"
                      onClick={() => removeAvoidedFoodForSlot(editingSlot, food)}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Theme & Intensity & Count */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-white">Alege tema</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TASTE_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`min-h-[56px] rounded-2xl border p-3 text-left transition-all ${
                  theme === t.id
                    ? 'border-[#E11D48] bg-[#290D18] text-white'
                    : 'border-white/10 bg-[#0D0609] text-rose-200/75'
                }`}
              >
                <div className="text-xs font-semibold">{t.label}</div>
                <p className="text-[11px] opacity-75 mt-0.5">{t.hint}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-[#0D0609] p-3.5 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-rose-100">Intensitate max.</span>
                <span className="text-[#FDE68A] font-semibold">
                  Nivel {cappedIntensity}/{effectiveMax}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => {
                  const disabled = lvl > effectiveMax;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedMaxIntensity(lvl)}
                      className={`min-h-[38px] rounded-xl border text-xs font-semibold ${
                        disabled
                          ? 'border-white/5 text-rose-200/25 cursor-not-allowed'
                          : cappedIntensity === lvl
                            ? 'border-[#D4AF37] bg-[#241A08] text-[#FDE68A]'
                            : 'border-white/10 text-rose-200/75'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0D0609] p-3.5 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-rose-100">Număr de ispite</span>
                <span className="text-[#FDE68A] font-semibold">{count} pași</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[8, 10, 12].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCount(n)}
                    className={`min-h-[38px] rounded-xl border text-xs font-semibold ${
                      count === n
                        ? 'border-[#D4AF37] bg-[#241A08] text-[#FDE68A]'
                        : 'border-white/10 text-rose-200/75'
                    }`}
                  >
                    {n} ispite
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Auto-generated Shopping List + Safety Warning */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShoppingCart className="w-4 h-4 text-[#D4AF37]" />
            <span>Listă de cumpărături automată ({shoppingList.length})</span>
          </div>
          <span className="text-[11px] text-emerald-300">
            Alergiile sunt deja excluse
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {shoppingList.map((item) => {
            const checked = Boolean(checkedShopping[item]);
            return (
              <button
                key={item}
                type="button"
                onClick={() =>
                  setCheckedShopping((prev) => ({
                    ...prev,
                    [item]: !prev[item],
                  }))
                }
                className={`min-h-[42px] rounded-xl border px-3 text-left text-xs flex items-center gap-2 ${
                  checked
                    ? 'border-emerald-500/40 bg-[#0D1E17] text-emerald-100 line-through'
                    : 'border-white/10 bg-[#0D0609] text-rose-100'
                }`}
              >
                <Check
                  className={`w-3.5 h-3.5 shrink-0 ${
                    checked ? 'text-emerald-400' : 'text-white/25'
                  }`}
                />
                <span>{item}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-amber-500/35 bg-amber-950/30 p-3.5 text-xs text-amber-100 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <span>
            <strong>Regulă de siguranță:</strong> Nu folosi zahăr (miere, ciocolată, frișcă), condimente iuți sau uleiuri parfumate pe zonele intime (mucoase). Semaforul și butonul <strong>{state.settings.safeword}</strong> rămân active pe tot parcursul jocului.
          </span>
        </div>

        <button
          type="button"
          disabled={sequence.length === 0}
          onClick={handleStartSession}
          className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] disabled:opacity-45 text-white text-sm font-semibold flex items-center justify-center gap-2"
        >
          <ChefHat className="w-4 h-4" />
          <span>
            Începe sesiunea cu {sequence.length} ispite (Ghid: {guideName})
          </span>
        </button>
      </div>
    </div>
  );
};
