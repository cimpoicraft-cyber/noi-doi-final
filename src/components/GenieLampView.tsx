import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  Clock,
  Flame,
  Loader2,
  MessageSquarePlus,
  Plus,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {motion} from 'motion/react';
import {
  DEADLINE_OPTIONS,
  GENIE_CATEGORIES,
  GENIE_PRESET_WISHES,
  GeniePresetWish,
  SUGGESTED_EXCLUSIONS,
  validateGenieWishOffline,
} from '../data/genieData';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {getCoupleSafetyContext, getSafeZonesForPartner} from '../lib/safetyFilters';
import {getSecureItem, setSecureItem} from '../lib/secureLocalStore';
import {playGenieSound, unlockAudio} from '../lib/sound';
import {getCurrentMonthKey} from '../lib/storage';
import {
  AppState,
  GenieCategoryId,
  GenieCoupleState,
  GenieWish,
  IntensityLevel,
} from '../types';

interface Props {
  state: AppState;
  onUpdateGenie: (next: GenieCoupleState) => void;
  onDismissPermanent: (id: string) => void;
  onAddPoints?: (points: number) => void;
}

interface GenieDraft {
  category: GenieCategoryId;
  title: string;
  description: string;
  intensity: IntensityLevel;
  deadlineDays: number;
}

const MONTH_NAMES_RO = [
  'Ianuarie',
  'Februarie',
  'Martie',
  'Aprilie',
  'Mai',
  'Iunie',
  'Iulie',
  'August',
  'Septembrie',
  'Octombrie',
  'Noiembrie',
  'Decembrie',
];

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return `${MONTH_NAMES_RO[(m - 1) % 12]} ${y}`;
}

function daysUntilReset(): number {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return Math.max(1, Math.ceil((nextMonth.getTime() - now.getTime()) / 86400000));
}

export const GenieLampView: React.FC<Props> = ({
  state,
  onUpdateGenie,
  onDismissPermanent,
  onAddPoints,
}) => {
  const isOnline = useOnlineStatus();
  const safety = getCoupleSafetyContext(state);
  const effectiveMax = safety.effectiveMaxIntensity;
  const genie = state.genie;
  const boundaries = genie.boundaries;
  const currentMonth = getCurrentMonthKey();

  const [manualSlot, setManualSlot] = useState<0 | 1>(
    state.sync.enabled ? state.sync.partnerSlot : state.activePartnerIndex
  );
  const mySlot: 0 | 1 = state.sync.enabled ? state.sync.partnerSlot : manualSlot;
  const partnerSlot: 0 | 1 = mySlot === 0 ? 1 : 0;
  const myName = state.partners[mySlot].name;
  const partnerName = state.partners[partnerSlot].name;

  const targetSafeContext = getSafeZonesForPartner(state, partnerSlot);
  const partnerAvoidedIds =
    partnerSlot === 0 ? safety.p1AvoidedZones : safety.p2AvoidedZones;

  const [editingBoundaries, setEditingBoundaries] = useState(
    !boundaries.configured
  );
  const [allowedCatsDraft, setAllowedCatsDraft] = useState<GenieCategoryId[]>(
    boundaries.allowedCategories
  );
  const [maxIntDraft, setMaxIntDraft] = useState<IntensityLevel>(
    Math.min(boundaries.maxIntensity, effectiveMax) as IntensityLevel
  );
  const [excludedDraft, setExcludedDraft] = useState<string[]>(
    boundaries.excludedItems
  );
  const [newExclusionInput, setNewExclusionInput] = useState('');
  const [rolloverDraft, setRolloverDraft] = useState(boundaries.allowRollover);
  const [soundDraft, setSoundDraft] = useState(boundaries.soundEnabled);

  // Lamp rubbing & animation state
  const [rubCount, setRubCount] = useState(0);
  const [lampAwake, setLampAwake] = useState(false);
  const [smokeBurstTick, setSmokeBurstTick] = useState(0);

  // Compose mode
  const [composeTab, setComposeTab] = useState<'preset' | 'custom'>('preset');
  const [selectedPresetCat, setSelectedPresetCat] = useState<
    GenieCategoryId | 'all'
  >('all');
  const [customCategory, setCustomCategory] = useState<GenieCategoryId>(
    boundaries.allowedCategories[0] || 'masaj'
  );
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customIntensity, setCustomIntensity] = useState<IntensityLevel>(
    Math.min(effectiveMax, boundaries.maxIntensity, 2) as IntensityLevel
  );
  const [deadlineDays, setDeadlineDays] = useState<number>(7);
  const [aiChecking, setAiChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<{
    allowed: boolean;
    reason: string;
    suggestedAlternative?: string;
    adaptedIntensity?: number;
  } | null>(null);
  const [statusFeedback, setStatusFeedback] = useState('');

  // Negotiation / Completion inputs
  const [negotiateWishId, setNegotiateWishId] = useState<string | null>(null);
  const [negotiateText, setNegotiateText] = useState('');
  const [ratingWishId, setRatingWishId] = useState<string | null>(null);
  const [ratingValue, setRatingValue] = useState<number>(5);
  const [showHistory, setShowHistory] = useState(false);

  // Load encrypted private draft per partner
  useEffect(() => {
    let active = true;
    void getSecureItem<GenieDraft | null>(`genie_draft_p${mySlot}`, null).then(
      (draft) => {
        if (!active || !draft) return;
        if (draft.title) setCustomTitle(draft.title);
        if (draft.description) setCustomDesc(draft.description);
        if (draft.category) setCustomCategory(draft.category);
        if (draft.deadlineDays) setDeadlineDays(draft.deadlineDays);
      }
    );
    return () => {
      active = false;
    };
  }, [mySlot]);

  useEffect(() => {
    if (!customTitle && !customDesc) return;
    const t = window.setTimeout(() => {
      void setSecureItem<GenieDraft>(`genie_draft_p${mySlot}`, {
        category: customCategory,
        title: customTitle,
        description: customDesc,
        intensity: customIntensity,
        deadlineDays,
      });
    }, 300);
    return () => window.clearTimeout(t);
  }, [
    mySlot,
    customCategory,
    customTitle,
    customDesc,
    customIntensity,
    deadlineDays,
  ]);

  const myRemaining = mySlot === 0 ? genie.p1Remaining : genie.p2Remaining;
  const partnerRemaining = partnerSlot === 0 ? genie.p1Remaining : genie.p2Remaining;
  const boundaryCap = Math.min(boundaries.maxIntensity, effectiveMax) as IntensityLevel;

  const visiblePresets = useMemo(() => {
    return GENIE_PRESET_WISHES.filter((w) => {
      if (state.dismissedIds.includes(w.id)) return false;
      if (!boundaries.allowedCategories.includes(w.category)) return false;
      if (w.intensity > boundaryCap) return false;
      if (
        w.blockedZoneIds?.some((zid) => partnerAvoidedIds.includes(zid))
      ) {
        return false;
      }
      if (selectedPresetCat !== 'all' && w.category !== selectedPresetCat) {
        return false;
      }
      return true;
    });
  }, [
    state.dismissedIds,
    boundaries.allowedCategories,
    boundaryCap,
    partnerAvoidedIds,
    selectedPresetCat,
  ]);

  const handleSaveBoundaries = () => {
    const safeCats =
      allowedCatsDraft.length > 0
        ? allowedCatsDraft
        : (['masaj', 'tip-seara'] as GenieCategoryId[]);
    const clampedInt = Math.min(effectiveMax, Math.max(1, maxIntDraft)) as IntensityLevel;
    onUpdateGenie({
      ...genie,
      boundaries: {
        configured: true,
        allowedCategories: safeCats,
        maxIntensity: clampedInt,
        excludedItems: excludedDraft,
        allowRollover: rolloverDraft,
        soundEnabled: soundDraft,
      },
    });
    setEditingBoundaries(false);
    setStatusFeedback('Limitele comune ale Geniului au fost salvate.');
  };

  const handleRubLamp = () => {
    unlockAudio();
    const next = rubCount + 1;
    setRubCount(next);
    setSmokeBurstTick((t) => t + 1);
    if (boundaries.soundEnabled) {
      playGenieSound();
    }
    if (next >= 2 || lampAwake) {
      setLampAwake(true);
    }
  };

  const handleSendWish = (wishPayload: {
    category: GenieCategoryId;
    title: string;
    description: string;
    intensity: IntensityLevel;
    days: number;
  }) => {
    if (myRemaining <= 0) {
      setStatusFeedback(
        `Ai folosit toate dorințele din ${formatMonthLabel(currentMonth)}. Se resetează peste ${daysUntilReset()} zile.`
      );
      return;
    }

    const offlineCheck = validateGenieWishOffline({
      title: wishPayload.title,
      description: wishPayload.description,
      category: wishPayload.category,
      intensity: wishPayload.intensity,
      boundaries,
      effectiveMax,
      avoidedZoneIds: partnerAvoidedIds,
    });
    if (!offlineCheck.allowed) {
      setCheckResult({allowed: false, reason: offlineCheck.reason});
      return;
    }

    const now = new Date();
    const expires = new Date(
      now.getTime() + wishPayload.days * 24 * 60 * 60 * 1000
    );
    const created: GenieWish = {
      id: `gw-${Date.now()}`,
      monthKey: currentMonth,
      fromPartnerIndex: mySlot,
      toPartnerIndex: partnerSlot,
      category: wishPayload.category,
      title: wishPayload.title.trim(),
      description: wishPayload.description.trim(),
      intensity: Math.min(boundaryCap, wishPayload.intensity) as IntensityLevel,
      deadlineDays: wishPayload.days,
      expiresAt: expires.toISOString(),
      status: 'ceruta',
      negotiationSteps: [],
      createdAt: now.toISOString(),
    };

    onUpdateGenie({
      ...genie,
      wishes: [created, ...genie.wishes],
    });
    setCustomTitle('');
    setCustomDesc('');
    setCheckResult(null);
    void setSecureItem<GenieDraft | null>(`genie_draft_p${mySlot}`, null);
    setStatusFeedback(
      `Dorința a fost trimisă către ${partnerName}. Se consumă după acceptare.`
    );
  };

  const handleVerifyAndSendCustom = async () => {
    if (!customTitle.trim() || !customDesc.trim()) {
      setStatusFeedback('Completează titlul și descrierea dorinței.');
      return;
    }

    const offlineCheck = validateGenieWishOffline({
      title: customTitle,
      description: customDesc,
      category: customCategory,
      intensity: customIntensity,
      boundaries,
      effectiveMax,
      avoidedZoneIds: partnerAvoidedIds,
    });
    if (!offlineCheck.allowed) {
      setCheckResult({allowed: false, reason: offlineCheck.reason});
      return;
    }

    if (!isOnline) {
      setCheckResult({
        allowed: true,
        reason: `${offlineCheck.reason} (verificare offline)`,
      });
      handleSendWish({
        category: customCategory,
        title: customTitle,
        description: customDesc,
        intensity: customIntensity,
        days: deadlineDays,
      });
      return;
    }

    setAiChecking(true);
    setCheckResult(null);
    try {
      const res = await fetch('/api/genie-check', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: customTitle,
          description: customDesc,
          category: customCategory,
          requestedIntensity: customIntensity,
          maxIntensity: boundaryCap,
          allowedCategories: boundaries.allowedCategories,
          excludedItems: boundaries.excludedItems,
          avoidedZoneLabels: targetSafeContext.avoidedLabels,
        }),
      });
      const data = (await res.json()) as {
        allowed?: boolean;
        reason?: string;
        suggestedAlternative?: string;
        adaptedIntensity?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Eroare la verificarea dorinței.');
      }
      if (!data.allowed) {
        setCheckResult({
          allowed: false,
          reason: data.reason || 'Dorința depășește limitele stabilite.',
          suggestedAlternative: data.suggestedAlternative,
          adaptedIntensity: data.adaptedIntensity,
        });
        return;
      }
      handleSendWish({
        category: customCategory,
        title: customTitle,
        description: customDesc,
        intensity: (data.adaptedIntensity || customIntensity) as IntensityLevel,
        days: deadlineDays,
      });
    } catch {
      // Fall back safely to strict offline boundary validation if AI service is unavailable
      handleSendWish({
        category: customCategory,
        title: customTitle,
        description: customDesc,
        intensity: customIntensity,
        days: deadlineDays,
      });
    } finally {
      setAiChecking(false);
    }
  };

  const handleAcceptWish = (wish: GenieWish) => {
    const requesterKey =
      wish.fromPartnerIndex === 0 ? 'p1Remaining' : 'p2Remaining';
    const currentRem = genie[requesterKey];
    if (currentRem <= 0) {
      setStatusFeedback('Partenerul nu mai are dorințe disponibile luna aceasta.');
      return;
    }
    if (boundaries.soundEnabled) {
      playGenieSound();
    }
    onUpdateGenie({
      ...genie,
      [requesterKey]: Math.max(0, currentRem - 1),
      wishes: genie.wishes.map((w) =>
        w.id === wish.id
          ? {
              ...w,
              status: 'acceptata',
              acceptedAt: new Date().toISOString(),
            }
          : w
      ),
    });
    setStatusFeedback(
      `Ai acceptat dorința! 1 dorință a fost consumată pentru ${state.partners[wish.fromPartnerIndex].name}.`
    );
  };

  const handleProposeVariant = (wish: GenieWish) => {
    const clean = negotiateText.trim();
    if (!clean) return;
    if (wish.negotiationSteps.length >= 2) {
      setStatusFeedback('Ați atins limita de 2 pași de negociere — acceptați sau închideți.');
      return;
    }
    onUpdateGenie({
      ...genie,
      wishes: genie.wishes.map((w) =>
        w.id === wish.id
          ? {
              ...w,
              status: 'negociere',
              negotiationSteps: [
                ...w.negotiationSteps,
                {
                  byPartnerIndex: mySlot,
                  text: clean,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : w
      ),
    });
    setNegotiateWishId(null);
    setNegotiateText('');
    setStatusFeedback('Varianta propusă a fost trimisă.');
  };

  const handleNotForMeWish = (wish: GenieWish) => {
    onUpdateGenie({
      ...genie,
      wishes: genie.wishes.map((w) =>
        w.id === wish.id
          ? {
              ...w,
              status: 'refuzata',
            }
          : w
      ),
    });
    setStatusFeedback(
      'Dorința a fost oprită cu „Nu e pentru mine”. Nu s-a consumat din totalul lunii.'
    );
  };

  const handleConfirmFulfilled = (wish: GenieWish) => {
    onUpdateGenie({
      ...genie,
      wishes: genie.wishes.map((w) =>
        w.id === wish.id
          ? {
              ...w,
              status: 'indeplinita',
              rating: ratingValue,
              completedAt: new Date().toISOString(),
            }
          : w
      ),
    });
    setRatingWishId(null);
    setRatingValue(5);
    onAddPoints?.(30);
    setStatusFeedback('Dorință confirmată ca îndeplinită! (+30 puncte)');
  };

  const currentMonthWishes = genie.wishes.filter(
    (w) => w.monthKey === currentMonth
  );
  const pastWishes = genie.wishes.filter((w) => w.monthKey !== currentMonth);

  if (editingBoundaries || !boundaries.configured) {
    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#231018] via-[#12090D] to-[#0B0609] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
                <Sparkles className="w-4 h-4" />
                <span>Acord de limite · Geniul din sticlă</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-white mt-1">
                Stabiliți limitele înainte de prima dorință
              </h2>
              <p className="text-xs text-rose-200/75 mt-1 leading-relaxed">
                Fiecare primește 3 dorințe pe lună. Nimeni nu poate cere ceva în afara categoriilor, intensității sau listei de excluderi stabilite aici.
              </p>
            </div>
            {boundaries.configured && (
              <button
                type="button"
                onClick={() => setEditingBoundaries(false)}
                className="min-h-[40px] px-3 rounded-xl border border-white/10 text-xs text-rose-200"
              >
                Anulează
              </button>
            )}
          </div>

          {/* Allowed categories */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-white">
              Categorii permise
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GENIE_CATEGORIES.map((cat) => {
                const active = allowedCatsDraft.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setAllowedCatsDraft((prev) =>
                        prev.includes(cat.id)
                          ? prev.filter((id) => id !== cat.id)
                          : [...prev, cat.id]
                      )
                    }
                    className={`min-h-[52px] rounded-2xl border p-3 text-left transition-all ${
                      active
                        ? 'border-[#E11D48] bg-[#280D18] text-white'
                        : 'border-white/10 bg-[#0D0609] text-rose-200/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{cat.label}</span>
                      {active && <Check className="w-4 h-4 text-[#FDE68A]" />}
                    </div>
                    <p className="text-[11px] opacity-75 mt-0.5">{cat.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Max intensity */}
          <div className="rounded-2xl border border-white/10 bg-[#0D0609] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                Nivel maxim permis pentru dorințe
              </span>
              <span className="text-[#FDE68A] font-semibold">
                Nivel {Math.min(maxIntDraft, effectiveMax)}/5 (plafon cuplu:{' '}
                {effectiveMax})
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => {
                const disabled = lvl > effectiveMax;
                const active = maxIntDraft === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={disabled}
                    onClick={() => setMaxIntDraft(lvl)}
                    className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-all ${
                      disabled
                        ? 'border-white/5 bg-white/[0.02] text-rose-200/30 cursor-not-allowed'
                        : active
                          ? 'border-[#D4AF37] bg-[#2A1F0A] text-[#FDE68A]'
                          : 'border-white/10 bg-[#140A0E] text-rose-100'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exclusions */}
          <div className="rounded-2xl border border-white/10 bg-[#0D0609] p-4 space-y-3">
            <div className="text-xs font-semibold text-white">
              Lucruri excluse (nu pot fi cerute deloc)
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_EXCLUSIONS.map((item) => {
                const selected = excludedDraft.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      setExcludedDraft((prev) =>
                        prev.includes(item)
                          ? prev.filter((x) => x !== item)
                          : [...prev, item]
                      )
                    }
                    className={`min-h-[36px] px-3 rounded-xl border text-xs transition-all ${
                      selected
                        ? 'border-rose-400/60 bg-rose-950/50 text-rose-100'
                        : 'border-white/10 bg-[#150A0F] text-rose-200/70'
                    }`}
                  >
                    {selected ? '✕ ' : '+ '}
                    {item}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newExclusionInput}
                onChange={(e) => setNewExclusionInput(e.target.value)}
                placeholder="Adaugă alt lucru exclus..."
                className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#14090E] px-3 text-sm text-white placeholder:text-rose-200/40"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = newExclusionInput.trim();
                  if (!clean) return;
                  if (!excludedDraft.includes(clean)) {
                    setExcludedDraft((prev) => [...prev, clean]);
                  }
                  setNewExclusionInput('');
                }}
                className="min-h-[44px] px-4 rounded-xl bg-white/10 text-white text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                <span>Adaugă</span>
              </button>
            </div>

            {excludedDraft.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {excludedDraft.map((ex) => (
                  <span
                    key={ex}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-950/60 border border-rose-500/30 px-2.5 py-1 text-[11px] text-rose-100"
                  >
                    {ex}
                    <button
                      type="button"
                      onClick={() =>
                        setExcludedDraft((prev) => prev.filter((i) => i !== ex))
                      }
                      aria-label={`Elimină ${ex}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {safety.avoidedZoneLabels.length > 0 && (
              <p className="text-[11px] text-sky-200/80 flex items-start gap-1.5 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
                <span>
                  Zonele „Nu, evit” din Harta corpului sunt protejate automat:{' '}
                  {safety.avoidedZoneLabels.join(', ')}.
                </span>
              </p>
            )}
          </div>

          {/* Rollover & Sound options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRolloverDraft((v) => !v)}
              className={`min-h-[56px] rounded-2xl border p-3.5 text-left transition-all ${
                rolloverDraft
                  ? 'border-[#D4AF37]/60 bg-[#231A09]'
                  : 'border-white/10 bg-[#0D0609]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold text-white">
                <span>Reportare o singură lună</span>
                <span className="text-[#FDE68A]">
                  {rolloverDraft ? 'ACTIV' : 'OPRIT'}
                </span>
              </div>
              <p className="text-[11px] text-rose-200/70 mt-1">
                Dorințele nefolosite se pot reporta maxim 1 lună (altfel se resetează la 3).
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSoundDraft((v) => !v)}
              className={`min-h-[56px] rounded-2xl border p-3.5 text-left transition-all ${
                soundDraft
                  ? 'border-emerald-500/40 bg-[#0D1E17]'
                  : 'border-white/10 bg-[#0D0609]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold text-white">
                <span>Sunet scurt de geniu</span>
                <span className="text-emerald-300">
                  {soundDraft ? 'PORNIT' : 'MUT'}
                </span>
              </div>
              <p className="text-[11px] text-rose-200/70 mt-1">
                Acord discret de harpă când freci lampa sau accepți o dorință.
              </p>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveBoundaries}
            className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] text-white text-sm font-semibold hover:bg-[#BE123C] active:scale-[0.98] transition-all"
          >
            Confirmăm limitele și deschidem lampa
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Quota */}
      <div className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#231018] via-[#12090D] to-[#0B0609] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
              <Sparkles className="w-4 h-4" />
              <span>Geniul din sticlă · {formatMonthLabel(currentMonth)}</span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-white mt-1">
              3 dorințe pe lună, în limitele voastre
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateGenie({
                  ...genie,
                  boundaries: {
                    ...boundaries,
                    soundEnabled: !boundaries.soundEnabled,
                  },
                })
              }
              aria-label="Comută sunetul geniului"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-white/10 bg-[#0D0609] flex items-center justify-center text-rose-200"
            >
              {boundaries.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#FDE68A]" />
              ) : (
                <VolumeX className="w-4 h-4 text-rose-200/50" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setEditingBoundaries(true)}
              className="min-h-[40px] px-3 rounded-xl border border-white/10 bg-[#0D0609] text-xs font-medium text-rose-100 flex items-center gap-1.5"
            >
              <Settings2 className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Limite</span>
            </button>
          </div>
        </div>

        {/* Partner Switcher when playing on one device */}
        {!state.sync.enabled && (
          <div className="grid grid-cols-2 gap-2">
            {([0, 1] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  setManualSlot(slot);
                  setStatusFeedback('');
                }}
                className={`min-h-[44px] rounded-2xl border px-3 text-xs font-semibold transition-all ${
                  mySlot === slot
                    ? 'border-[#E11D48] bg-[#290D18] text-white'
                    : 'border-white/10 bg-[#0C0609] text-rose-200/70'
                }`}
              >
                Folosește ca {state.partners[slot].name}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/10 bg-[#0D0609] p-3.5">
            <div className="text-[11px] text-rose-200/70">
              Dorințele lui {myName}
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-display font-bold text-[#FDE68A]">
                {myRemaining}
              </span>
              <span className="text-xs text-rose-200/60">rămase luna aceasta</span>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0D0609] p-3.5">
            <div className="text-[11px] text-rose-200/70">
              Dorințele lui {partnerName}
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-display font-bold text-white">
                {partnerRemaining}
              </span>
              <span className="text-xs text-rose-200/60">
                reset peste {daysUntilReset()} zile
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-rose-200/70">
          <span>
            Plafon activ: <strong className="text-[#FDE68A]">Nivel {boundaryCap}/5</strong> ·{' '}
            {boundaries.allowRollover ? 'Report 1 lună activ' : 'Fără reportare'}
          </span>
          {targetSafeContext.avoidedLabels.length > 0 && (
            <span className="text-sky-200/80">
              Zone „Nu, evit” protejate: {targetSafeContext.avoidedLabels.join(', ')}
            </span>
          )}
        </div>
      </div>

      {statusFeedback && (
        <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#1B1206] px-4 py-3 text-xs text-amber-100 flex items-center justify-between gap-2">
          <span>{statusFeedback}</span>
          <button
            type="button"
            onClick={() => setStatusFeedback('')}
            className="p-1 text-amber-200/70 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Animated Genie Lamp Card */}
      <div className="rounded-3xl border border-[#D4AF37]/40 bg-gradient-to-b from-[#1D0C16] to-[#0B0609] p-5 text-center relative overflow-hidden">
        {/* Smoke wisps animation */}
        <div className="relative h-40 flex items-center justify-center">
          {[0, 1, 2].map((idx) => (
            <motion.div
              key={`${smokeBurstTick}-${idx}`}
              initial={{opacity: 0.15, y: 24, scale: 0.65, x: (idx - 1) * 18}}
              animate={
                lampAwake || smokeBurstTick > 0
                  ? {
                      opacity: [0.18, 0.55, 0],
                      y: [20, -45 - idx * 14, -90],
                      scale: [0.7, 1.35, 1.75],
                      x: [(idx - 1) * 14, (idx - 1) * -22, (idx - 1) * 26],
                    }
                  : {
                      opacity: [0.12, 0.25, 0.12],
                      y: [16, -8, 16],
                      scale: [0.85, 1.05, 0.85],
                    }
              }
              transition={{
                duration: lampAwake ? 2.4 : 3.6,
                repeat: Infinity,
                delay: idx * 0.45,
                ease: 'easeOut',
              }}
              className="pointer-events-none absolute w-24 h-24 rounded-full bg-gradient-to-t from-[#E11D48]/30 via-[#D4AF37]/25 to-transparent blur-xl"
            />
          ))}

          <motion.button
            type="button"
            onClick={handleRubLamp}
            whileTap={{scale: 0.94, rotate: -4}}
            animate={lampAwake ? {y: [0, -5, 0]} : {}}
            transition={{duration: 2.2, repeat: Infinity}}
            className="relative z-10 w-36 h-28 rounded-3xl border border-[#D4AF37]/45 bg-[#190A12]/90 shadow-[0_0_40px_rgba(212,175,55,0.22)] flex flex-col items-center justify-center gap-2 px-3 active:scale-95"
          >
            {/* Stylized Genie Lamp SVG */}
            <svg
              viewBox="0 0 120 72"
              className="w-24 h-14 drop-shadow-[0_4px_12px_rgba(253,230,138,0.35)]"
              fill="none"
            >
              <path
                d="M20 44 C10 38, 10 26, 22 24 C29 23, 31 30, 27 36"
                stroke="#FDE68A"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M26 44 C35 30, 56 26, 75 34 L106 24 C100 38, 86 52, 62 54 C42 56, 30 50, 26 44 Z"
                fill="url(#lampGold)"
                stroke="#FDE68A"
                strokeWidth="2"
              />
              <ellipse cx="56" cy="28" rx="11" ry="4" fill="#D4AF37" />
              <circle cx="56" cy="21" r="4" fill="#FDE68A" />
              <path
                d="M40 54 L76 54 L82 62 L34 62 Z"
                fill="#B45309"
                stroke="#FDE68A"
                strokeWidth="1.5"
              />
              <defs>
                <linearGradient id="lampGold" x1="26" y1="24" x2="106" y2="56">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="50%" stopColor="#D4AF37" />
                  <stop offset="100%" stopColor="#92400E" />
                </linearGradient>
              </defs>
            </svg>
            <span className="text-[11px] font-semibold text-[#FDE68A]">
              {lampAwake ? 'Geniul te ascultă' : 'Freacă lampa (atinge de 2x)'}
            </span>
          </motion.button>
        </div>

        {lampAwake && (
          <div className="mt-4 space-y-4 text-left">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setComposeTab('preset')}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-all ${
                  composeTab === 'preset'
                    ? 'border-[#E11D48] bg-[#290D18] text-white'
                    : 'border-white/10 bg-[#12090D] text-rose-200/75'
                }`}
              >
                Alege din meniu
              </button>
              <button
                type="button"
                onClick={() => setComposeTab('custom')}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-all ${
                  composeTab === 'custom'
                    ? 'border-[#E11D48] bg-[#290D18] text-white'
                    : 'border-white/10 bg-[#12090D] text-rose-200/75'
                }`}
              >
                Scrie dorință liberă
              </button>
            </div>

            {/* Deadline selector */}
            <div className="space-y-1.5">
              <div className="text-[11px] text-rose-200/70">
                Termen pentru îndeplinire
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DEADLINE_OPTIONS.map((opt) => (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => setDeadlineDays(opt.days)}
                    className={`min-h-[40px] rounded-xl border text-xs font-medium px-2 ${
                      deadlineDays === opt.days
                        ? 'border-[#D4AF37] bg-[#241A08] text-[#FDE68A]'
                        : 'border-white/10 bg-[#0D0609] text-rose-200/75'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {composeTab === 'preset' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedPresetCat('all')}
                    className={`min-h-[34px] px-3 rounded-xl border text-xs ${
                      selectedPresetCat === 'all'
                        ? 'border-[#E11D48] bg-[#290D18] text-white'
                        : 'border-white/10 bg-[#0D0609] text-rose-200/70'
                    }`}
                  >
                    Toate permise
                  </button>
                  {GENIE_CATEGORIES.filter((c) =>
                    boundaries.allowedCategories.includes(c.id)
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedPresetCat(c.id)}
                      className={`min-h-[34px] px-3 rounded-xl border text-xs ${
                        selectedPresetCat === c.id
                          ? 'border-[#E11D48] bg-[#290D18] text-white'
                          : 'border-white/10 bg-[#0D0609] text-rose-200/70'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                {visiblePresets.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#0D0609] p-4 text-xs text-rose-200/75">
                    Nu mai există propuneri predefinite în limitele selectate. Poți scrie o dorință liberă respectând limitele voastre.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {visiblePresets.map((preset: GeniePresetWish) => (
                      <div
                        key={preset.id}
                        className="rounded-2xl border border-white/10 bg-[#0D0609] p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {preset.title}
                            </div>
                            <p className="text-xs text-rose-100/75 mt-0.5 leading-relaxed">
                              {preset.description}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono-nums text-[#FDE68A] shrink-0">
                            Nv.{preset.intensity}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={myRemaining <= 0}
                            onClick={() =>
                              handleSendWish({
                                category: preset.category,
                                title: preset.title,
                                description: preset.description,
                                intensity: preset.intensity,
                                days: deadlineDays,
                              })
                            }
                            className="flex-1 min-h-[42px] rounded-xl bg-[#E11D48] disabled:opacity-40 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Trimite dorința către {partnerName}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissPermanent(preset.id)}
                            className="min-h-[42px] px-3 rounded-xl border border-white/10 text-[11px] text-rose-200/70 hover:text-white"
                          >
                            Nu e pentru mine
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0D0609] p-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-rose-100">
                    Categorie (din cele permise)
                  </label>
                  <select
                    value={customCategory}
                    onChange={(e) =>
                      setCustomCategory(e.target.value as GenieCategoryId)
                    }
                    className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#14090E] px-3 text-sm text-white"
                  >
                    {GENIE_CATEGORIES.filter((c) =>
                      boundaries.allowedCategories.includes(c.id)
                    ).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-rose-100">
                    Titlu scurt
                  </label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => {
                      setCustomTitle(e.target.value);
                      setCheckResult(null);
                    }}
                    placeholder="Ex: Masaj lung și săruturi pe gât..."
                    className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#14090E] px-3 text-sm text-white placeholder:text-rose-200/40"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-rose-100">
                    Descriere clară pentru {partnerName}
                  </label>
                  <textarea
                    rows={3}
                    value={customDesc}
                    onChange={(e) => {
                      setCustomDesc(e.target.value);
                      setCheckResult(null);
                    }}
                    placeholder="Descrie concret ce îți dorești. Geniul verifică dacă respectă limitele comune și Harta corpului..."
                    className="w-full rounded-xl border border-white/10 bg-[#14090E] p-3 text-sm text-white placeholder:text-rose-200/40"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-rose-200/80">
                    <span>Intensitatea dorinței</span>
                    <span className="text-[#FDE68A] font-semibold">
                      Nivel {Math.min(customIntensity, boundaryCap)} / {boundaryCap}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => {
                      const disabled = lvl > boundaryCap;
                      const active = customIntensity === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          disabled={disabled}
                          onClick={() => setCustomIntensity(lvl)}
                          className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                            disabled
                              ? 'border-white/5 text-rose-200/30 cursor-not-allowed'
                              : active
                                ? 'border-[#E11D48] bg-[#290D18] text-white'
                                : 'border-white/10 bg-[#14090E] text-rose-200/75'
                          }`}
                        >
                          {lvl}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {checkResult && (
                  <div
                    className={`rounded-2xl border p-3.5 text-xs space-y-2 ${
                      checkResult.allowed
                        ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-100'
                        : 'border-rose-500/45 bg-rose-950/40 text-rose-100'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {checkResult.allowed ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-semibold">
                          {checkResult.allowed
                            ? 'Se încadrează în limite'
                            : 'În afara limitelor comune'}
                        </p>
                        <p className="opacity-85 mt-0.5">{checkResult.reason}</p>
                      </div>
                    </div>
                    {!checkResult.allowed && checkResult.suggestedAlternative && (
                      <div className="pt-1 border-t border-white/10 space-y-1.5">
                        <p className="text-[11px] text-amber-200">
                          Variantă propusă în limite:{' '}
                          {checkResult.suggestedAlternative}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomDesc(checkResult.suggestedAlternative || '');
                            setCheckResult(null);
                          }}
                          className="min-h-[36px] px-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-100 text-[11px] font-semibold"
                        >
                          Folosește această variantă
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  disabled={aiChecking || myRemaining <= 0}
                  onClick={handleVerifyAndSendCustom}
                  className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] disabled:opacity-45 text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  {aiChecking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Geniul verifică limitele...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Verifică limitele și trimite dorința</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Current month wishes list */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-lg font-semibold text-white">
            Dorințele lunii ({currentMonthWishes.length})
          </h3>
          {pastWishes.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="text-xs text-[#FDE68A] flex items-center gap-1"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>
                {showHistory
                  ? 'Ascunde lunile anterioare'
                  : `Istoric anterior (${pastWishes.length})`}
              </span>
            </button>
          )}
        </div>

        {currentMonthWishes.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 text-center text-xs text-rose-200/70">
            Nicio dorință trimisă încă în {formatMonthLabel(currentMonth)}. Freacă lampa de mai sus ca să faci o cerere!
          </div>
        ) : (
          <div className="space-y-3">
            {currentMonthWishes.map((wish) => {
              const fromName = state.partners[wish.fromPartnerIndex].name;
              const toName = state.partners[wish.toPartnerIndex].name;
              const isForMe = wish.toPartnerIndex === mySlot;
              const isFromMe = wish.fromPartnerIndex === mySlot;
              const canNegotiate = wish.negotiationSteps.length < 2;
              const statusBadge: Record<GenieWish['status'], string> = {
                ceruta: 'Cerută · așteaptă răspuns',
                negociere: `În negociere (${wish.negotiationSteps.length}/2)`,
                acceptata: 'Acceptată · de îndeplinit',
                refuzata: 'Oprită („Nu e pentru mine”)',
                indeplinita: `Îndeplinită${wish.rating ? ` · ${wish.rating}/5 ★` : ''}`,
              };

              return (
                <div
                  key={wish.id}
                  className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#D4AF37] font-medium">
                        De la {fromName} → pentru {toName} · Nivel {wish.intensity}/5
                      </div>
                      <h4 className="font-display text-lg font-semibold text-white mt-0.5">
                        {wish.title}
                      </h4>
                    </div>
                    <span className="rounded-xl border border-white/10 bg-[#1B0D14] px-2.5 py-1 text-[11px] text-rose-100">
                      {statusBadge[wish.status]}
                    </span>
                  </div>

                  <p className="text-xs text-rose-100/80 leading-relaxed">
                    {wish.description}
                  </p>

                  <div className="flex items-center gap-3 text-[11px] text-rose-200/60">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Termen: în {wish.deadlineDays} zile (până pe{' '}
                      {new Date(wish.expiresAt).toLocaleDateString('ro-RO')})
                    </span>
                  </div>

                  {wish.negotiationSteps.length > 0 && (
                    <div className="space-y-1.5 rounded-2xl border border-amber-500/25 bg-[#191107] p-3">
                      <div className="text-[11px] font-semibold text-amber-200">
                        Negociere rapidă ({wish.negotiationSteps.length}/2):
                      </div>
                      {wish.negotiationSteps.map((step, idx) => (
                        <div key={idx} className="text-xs text-amber-100/90">
                          <strong>
                            {state.partners[step.byPartnerIndex].name}:
                          </strong>{' '}
                          {step.text}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Receiver actions */}
                  {isForMe &&
                    (wish.status === 'ceruta' || wish.status === 'negociere') && (
                      <div className="space-y-2.5 pt-1">
                        {negotiateWishId === wish.id ? (
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={negotiateText}
                              onChange={(e) => setNegotiateText(e.target.value)}
                              placeholder="Propune o ajustare (ex: schimbăm ora sau detaliul)..."
                              className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#0D0609] px-3 text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleProposeVariant(wish)}
                              className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-black text-xs font-semibold"
                            >
                              Trimite varianta
                            </button>
                            <button
                              type="button"
                              onClick={() => setNegotiateWishId(null)}
                              className="min-h-[44px] px-3 rounded-xl border border-white/10 text-xs text-rose-200"
                            >
                              Anulează
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => handleAcceptWish(wish)}
                              className="min-h-[44px] rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                            >
                              <Check className="w-4 h-4" />
                              <span>Accept</span>
                            </button>
                            {canNegotiate && (
                              <button
                                type="button"
                                onClick={() => {
                                  setNegotiateWishId(wish.id);
                                  setNegotiateText('');
                                }}
                                className="min-h-[44px] rounded-xl border border-[#D4AF37]/40 bg-[#221909] text-[#FDE68A] text-xs font-semibold flex items-center justify-center gap-1.5"
                              >
                                <MessageSquarePlus className="w-4 h-4" />
                                <span>Propun o variantă</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleNotForMeWish(wish)}
                              className="min-h-[44px] rounded-xl border border-white/10 bg-[#1B0D14] text-rose-200 text-xs font-medium flex items-center justify-center gap-1.5"
                            >
                              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                              <span>Nu e pentru mine</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                  {/* Requester reply during negotiation step */}
                  {isFromMe && wish.status === 'negociere' && (
                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] text-amber-200">
                        {toName} a propus o variantă. Poți să o accepți direct (consumă dorința) sau să propui ultimul ajustament.
                      </div>
                      {negotiateWishId === wish.id ? (
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={negotiateText}
                            onChange={(e) => setNegotiateText(e.target.value)}
                            placeholder="Răspunsul tău scurt..."
                            className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#0D0609] px-3 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleProposeVariant(wish)}
                            className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-black text-xs font-semibold"
                          >
                            Trimite
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => handleAcceptWish(wish)}
                            className="min-h-[44px] rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                          >
                            De acord cu varianta
                          </button>
                          {canNegotiate && (
                            <button
                              type="button"
                              onClick={() => {
                                setNegotiateWishId(wish.id);
                                setNegotiateText('');
                              }}
                              className="min-h-[44px] rounded-xl border border-[#D4AF37]/40 bg-[#221909] text-[#FDE68A] text-xs font-semibold"
                            >
                              Ajustez (pas 2)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleNotForMeWish(wish)}
                            className="min-h-[44px] rounded-xl border border-white/10 text-rose-200 text-xs font-medium"
                          >
                            Nu e pentru mine
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Requester fulfills & rates accepted wish */}
                  {isFromMe && wish.status === 'acceptata' && (
                    <div className="pt-1">
                      {ratingWishId === wish.id ? (
                        <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#1B1206] p-3.5 space-y-3">
                          <div className="text-xs font-semibold text-[#FDE68A]">
                            Cum a fost îndeplinită dorința? (Notă 1–5)
                          </div>
                          <div className="grid grid-cols-5 gap-2">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setRatingValue(n)}
                                className={`min-h-[40px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1 ${
                                  ratingValue >= n
                                    ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FDE68A]'
                                    : 'border-white/10 text-rose-200/60'
                                }`}
                              >
                                <Star className="w-3.5 h-3.5 fill-current" />
                                <span>{n}</span>
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleConfirmFulfilled(wish)}
                              className="flex-1 min-h-[42px] rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                            >
                              Confirmă îndeplinirea ({ratingValue}/5)
                            </button>
                            <button
                              type="button"
                              onClick={() => setRatingWishId(null)}
                              className="min-h-[42px] px-3 rounded-xl border border-white/10 text-xs text-rose-200"
                            >
                              Înapoi
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setRatingWishId(wish.id);
                            setRatingValue(5);
                          }}
                          className="w-full min-h-[44px] rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          <Flame className="w-4 h-4" />
                          <span>Confirmă că a fost îndeplinită (1–5)</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Previous months history */}
      {showHistory && pastWishes.length > 0 && (
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3">
          <h4 className="font-display text-base font-semibold text-white">
            Istoric din lunile anterioare
          </h4>
          <div className="space-y-2">
            {pastWishes.map((w) => (
              <div
                key={w.id}
                className="rounded-2xl border border-white/10 bg-[#0D0609] p-3 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-[#D4AF37]">
                    {formatMonthLabel(w.monthKey)} ·{' '}
                    {state.partners[w.fromPartnerIndex].name} →{' '}
                    {state.partners[w.toPartnerIndex].name}
                  </div>
                  <div className="font-semibold text-white truncate">
                    {w.title}
                  </div>
                </div>
                <span className="text-[11px] text-rose-200/75 shrink-0">
                  {w.status === 'indeplinita'
                    ? `★ ${w.rating || 5}/5`
                    : w.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
