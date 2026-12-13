import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Calendar,
  Check,
  Gift,
  Heart,
  Loader2,
  Lock,
  Luggage,
  MapPin,
  Mic,
  PackageOpen,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Unlock,
  Wine,
} from 'lucide-react';
import {
  addDaysToDateKey,
  buildOfflineVacationTrip,
  diffDaysBetweenKeys,
} from '../data/vacationTeaserData';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {getCoupleSafetyContext} from '../lib/safetyFilters';
import {getSecureItem, setSecureItem} from '../lib/secureLocalStore';
import {getTodayKey} from '../lib/storage';
import {
  AppState,
  Challenge,
  IntensityLevel,
  VacationCustomTeaser,
  VacationPackingItem,
  VacationTeaserState,
  VacationTrip,
  VacationTripKind,
} from '../types';

interface Props {
  state: AppState;
  onUpdateVacationTeaser: (next: VacationTeaserState) => void;
  onCompleteChallenge: (challenge: Challenge) => void;
  onDismissPermanent: (id: string) => void;
}

const PACKING_CATEGORY_LABELS: Record<
  VacationPackingItem['category'],
  string
> = {
  lenjerie: 'Lenjerie',
  ulei: 'Ulei & Atmosferă',
  jucarii: 'Jucării & Accesorii',
  haine: 'Haine',
  muzica: 'Muzică',
};

const KIND_LABELS: Record<VacationTripKind, string> = {
  vacanta: 'Vacanță (7–10 zile)',
  weekend: 'Escapadă de weekend (2–3 zile)',
  seara: 'Seară în oraș',
};

export const VacationTeaserView: React.FC<Props> = ({
  state,
  onUpdateVacationTeaser,
  onCompleteChallenge,
  onDismissPermanent,
}) => {
  const isOnline = useOnlineStatus();
  const safety = getCoupleSafetyContext(state);
  const effectiveMax = safety.effectiveMaxIntensity;
  const todayKey = getTodayKey();
  const trips = state.vacationTeaser.trips;

  const [selectedTripId, setSelectedTripId] = useState<string>(
    trips[0]?.id || ''
  );
  const [creating, setCreating] = useState(trips.length === 0);

  // New trip form
  const [kind, setKind] = useState<VacationTripKind>('vacanta');
  const [destination, setDestination] = useState('');
  const [accommodation, setAccommodation] = useState('');
  const [departureDate, setDepartureDate] = useState(() =>
    addDaysToDateKey(todayKey, 7)
  );
  const [teaserDays, setTeaserDays] = useState<number>(7);
  const [generating, setGenerating] = useState(false);

  // Custom partner teaser form (text or voice)
  const [composerSlot, setComposerSlot] = useState<0 | 1>(
    state.sync.enabled ? state.sync.partnerSlot : state.activePartnerIndex
  );
  const mySlot: 0 | 1 = state.sync.enabled
    ? state.sync.partnerSlot
    : composerSlot;
  const partnerSlot: 0 | 1 = mySlot === 0 ? 1 : 0;

  const [customUnlockDate, setCustomUnlockDate] = useState(todayKey);
  const [customMsg, setCustomMsg] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [localAudioMap, setLocalAudioMap] = useState<Record<string, string>>(
    {}
  );

  useEffect(() => {
    void getSecureItem<Record<string, string>>('vacation_voice_notes', {}).then(
      (map) => setLocalAudioMap(map || {})
    );
  }, []);

  useEffect(() => {
    if (!selectedTripId && trips.length > 0) {
      setSelectedTripId(trips[0].id);
    } else if (selectedTripId && !trips.some((t) => t.id === selectedTripId)) {
      setSelectedTripId(trips[0]?.id || '');
    }
  }, [trips, selectedTripId]);

  const activeTrip = useMemo(
    () => trips.find((t) => t.id === selectedTripId) || trips[0] || null,
    [trips, selectedTripId]
  );

  useEffect(() => {
    if (activeTrip) {
      setCustomUnlockDate(activeTrip.departureDate);
    }
  }, [activeTrip?.id]);

  const handleSelectKind = (nextKind: VacationTripKind) => {
    setKind(nextKind);
    if (nextKind === 'vacanta') {
      setTeaserDays(7);
      setDepartureDate(addDaysToDateKey(todayKey, 7));
    } else if (nextKind === 'weekend') {
      setTeaserDays(3);
      setDepartureDate(addDaysToDateKey(todayKey, 3));
    } else {
      setTeaserDays(1);
      setDepartureDate(addDaysToDateKey(todayKey, 1));
    }
  };

  const handleCreateTrip = async () => {
    const cleanDest =
      destination.trim() ||
      (kind === 'seara' ? 'Centru / Cină în oraș' : 'Escapada noastră');
    const cleanAcc = accommodation.trim();

    let tripData = buildOfflineVacationTrip({
      kind,
      destination: cleanDest,
      accommodation: cleanAcc,
      departureDate,
      teaserDays,
      effectiveMax,
      avoidedZoneIds: safety.avoidedZoneIds,
    });

    if (isOnline) {
      setGenerating(true);
      try {
        const res = await fetch('/api/vacation-teaser', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            kind,
            destination: cleanDest,
            accommodation: cleanAcc,
            teaserDays,
            partner1: state.partners[0].name,
            partner2: state.partners[1].name,
            maxIntensity: effectiveMax,
            preferences: [
              ...state.partners[0].preferences,
              ...state.partners[1].preferences,
            ].join(', '),
            avoidedZoneLabels: safety.avoidedZoneLabels,
          }),
        });
        if (res.ok) {
          const aiData = (await res.json()) as {
            dailyTeasers?: Array<{
              dayOffset: number;
              kind: string;
              title: string;
              text: string;
              intensity: number;
            }>;
            packingChecklist?: Array<{
              category: VacationPackingItem['category'];
              label: string;
            }>;
            plannedEvenings?: Array<{
              dayLabel: string;
              title: string;
              description: string;
            }>;
            locationChallenges?: Array<{
              title: string;
              description: string;
              intensity: number;
            }>;
          };

          if (
            Array.isArray(aiData.dailyTeasers) &&
            aiData.dailyTeasers.length > 0
          ) {
            tripData = {
              ...tripData,
              dailyTeasers: aiData.dailyTeasers.map((d, idx) => {
                const offset =
                  typeof d.dayOffset === 'number'
                    ? d.dayOffset
                    : -(teaserDays - idx);
                return {
                  dayOffset: offset,
                  unlockDate: addDaysToDateKey(departureDate, offset),
                  kind: (['indiciu', 'provocare', 'promisiune'].includes(d.kind)
                    ? d.kind
                    : 'indiciu') as 'indiciu' | 'provocare' | 'promisiune',
                  title: d.title,
                  text: d.text,
                  intensity: Math.min(
                    effectiveMax,
                    Math.max(1, d.intensity || 2)
                  ) as IntensityLevel,
                };
              }),
              packingChecklist:
                Array.isArray(aiData.packingChecklist) &&
                aiData.packingChecklist.length > 0
                  ? aiData.packingChecklist.map((p, i) => ({
                      id: `pk-ai-${Date.now()}-${i}`,
                      category: ([
                        'lenjerie',
                        'ulei',
                        'jucarii',
                        'haine',
                        'muzica',
                      ].includes(p.category)
                        ? p.category
                        : 'lenjerie') as VacationPackingItem['category'],
                      label: p.label,
                      checked: false,
                    }))
                  : tripData.packingChecklist,
              plannedEvenings:
                Array.isArray(aiData.plannedEvenings) &&
                aiData.plannedEvenings.length > 0
                  ? aiData.plannedEvenings
                  : tripData.plannedEvenings,
              locationChallenges:
                Array.isArray(aiData.locationChallenges) &&
                aiData.locationChallenges.length > 0
                  ? aiData.locationChallenges.map((c) => ({
                      title: c.title,
                      description: c.description,
                      intensity: Math.min(
                        effectiveMax,
                        Math.max(1, c.intensity || 2)
                      ) as IntensityLevel,
                    }))
                  : tripData.locationChallenges,
            };
          }
        }
      } catch {
        // Keep curated offline tripData seamlessly
      } finally {
        setGenerating(false);
      }
    }

    const newTrip: VacationTrip = {
      ...tripData,
      id: `trip-${Date.now()}`,
      createdAt: new Date().toISOString(),
      customPartnerTeasers: [],
    };
    onUpdateVacationTeaser({
      trips: [newTrip, ...trips].slice(0, 12),
    });
    setSelectedTripId(newTrip.id);
    setCreating(false);
    setDestination('');
    setAccommodation('');
  };

  const updateTrip = (tripId: string, updater: (t: VacationTrip) => VacationTrip) => {
    onUpdateVacationTeaser({
      trips: trips.map((t) => (t.id === tripId ? updater(t) : t)),
    });
  };

  const startVoiceRecording = async () => {
    setVoiceError('');
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceError('Înregistrarea vocală nu este suportată pe acest browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, {type: 'audio/webm'});
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setRecordedAudioUrl(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
    } catch {
      setVoiceError('Accesul la microfon a fost refuzat sau indisponibil.');
    }
  };

  const stopVoiceRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const handleAddCustomTeaser = async () => {
    if (!activeTrip) return;
    if (!customMsg.trim() && !recordedAudioUrl) return;
    const teaserId = `vct-${Date.now()}`;

    if (recordedAudioUrl) {
      const nextMap = {...localAudioMap, [teaserId]: recordedAudioUrl};
      setLocalAudioMap(nextMap);
      await setSecureItem('vacation_voice_notes', nextMap);
    }

    const entry: VacationCustomTeaser = {
      id: teaserId,
      fromPartnerIndex: mySlot,
      toPartnerIndex: partnerSlot,
      unlockDate: customUnlockDate || todayKey,
      message: customMsg.trim() || 'Mesaj vocal secret pentru vacanță',
      audioDataUrl: recordedAudioUrl || undefined,
      createdAt: new Date().toISOString(),
    };

    updateTrip(activeTrip.id, (t) => ({
      ...t,
      customPartnerTeasers: [entry, ...t.customPartnerTeasers],
    }));

    setCustomMsg('');
    setRecordedAudioUrl('');
  };

  if (creating || !activeTrip) {
    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#231018] via-[#12090D] to-[#0B0609] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
                <Luggage className="w-4 h-4" />
                <span>Teaser de vacanță</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-white mt-1">
                Creează o călătorie sau o escapadă
              </h2>
              <p className="text-xs text-rose-200/75 mt-1">
                În fiecare zi până la plecare primești un indiciu, o provocare sau o promisiune tot mai îndrăzneață (maxim Nivel {effectiveMax}/5).
              </p>
            </div>
            {trips.length > 0 && (
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="min-h-[40px] px-3 rounded-xl border border-white/10 text-xs text-rose-200"
              >
                Înapoi
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(['vacanta', 'weekend', 'seara'] as VacationTripKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => handleSelectKind(k)}
                className={`min-h-[48px] rounded-2xl border p-3 text-left text-xs font-semibold transition-all ${
                  kind === k
                    ? 'border-[#E11D48] bg-[#290D18] text-white'
                    : 'border-white/10 bg-[#0D0609] text-rose-200/75'
                }`}
              >
                {KIND_LABELS[k]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-rose-100">
                {kind === 'seara' ? 'Zona / Restaurant / Oraș' : 'Destinație'}
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={
                  kind === 'seara'
                    ? 'Ex: Cină în oraș & hotel'
                    : 'Ex: Cabană la munte / Mare / Paris'
                }
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0D0609] px-3 text-sm text-white placeholder:text-rose-200/40"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-rose-100">
                Loc de cazare (opțional)
              </label>
              <input
                type="text"
                value={accommodation}
                onChange={(e) => setAccommodation(e.target.value)}
                placeholder="Ex: Hotel cu jacuzzi, cabană izolată, plajă"
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0D0609] px-3 text-sm text-white placeholder:text-rose-200/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-rose-100">
                Data plecării / serii
              </label>
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0D0609] px-3 text-sm text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-rose-100">
                Zile de teaser înainte ({teaserDays}{' '}
                {teaserDays === 1 ? 'zi' : 'zile'})
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(kind === 'vacanta'
                  ? [7, 8, 9, 10]
                  : kind === 'weekend'
                    ? [2, 3]
                    : [1]
                ).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setTeaserDays(d)}
                    className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                      teaserDays === d
                        ? 'border-[#D4AF37] bg-[#241A08] text-[#FDE68A]'
                        : 'border-white/10 bg-[#0D0609] text-rose-200/75'
                    }`}
                  >
                    {d}z
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleCreateTrip}
            className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generăm teaser-ele și pachetul de vacanță...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Activează teaser-ul de vacanță</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  const daysUntilDeparture = diffDaysBetweenKeys(
    todayKey,
    activeTrip.departureDate
  );
  const packageUnlocked = todayKey >= activeTrip.departureDate;

  return (
    <div className="space-y-5">
      {/* Trip Selector + Status */}
      <div className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#231018] via-[#12090D] to-[#0B0609] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
              <MapPin className="w-4 h-4" />
              <span>{KIND_LABELS[activeTrip.kind]}</span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-white mt-1">
              {activeTrip.destination}
            </h2>
            <p className="text-xs text-rose-200/75 mt-0.5">
              {activeTrip.accommodation
                ? `${activeTrip.accommodation} · `
                : ''}
              Plecare: <strong>{activeTrip.departureDate}</strong> ·{' '}
              {daysUntilDeparture > 0
                ? `peste ${daysUntilDeparture} zile`
                : daysUntilDeparture === 0
                  ? 'ASTĂZI!'
                  : 'În desfășurare'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateTrip(activeTrip.id, (t) => ({...t, enabled: !t.enabled}))
              }
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold ${
                activeTrip.enabled
                  ? 'border-emerald-500/40 bg-[#0D1E17] text-emerald-200'
                  : 'border-white/10 bg-[#0D0609] text-rose-200/70'
              }`}
            >
              {activeTrip.enabled ? 'Teaser ACTIV' : 'Oprit'}
            </button>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="min-h-[40px] px-3 rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Călătorie nouă</span>
            </button>
          </div>
        </div>

        {trips.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {trips.map((t) => (
              <div key={t.id} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedTripId(t.id)}
                  className={`min-h-[36px] px-3 rounded-xl border text-xs ${
                    t.id === activeTrip.id
                      ? 'border-[#D4AF37] bg-[#241A08] text-[#FDE68A]'
                      : 'border-white/10 bg-[#0D0609] text-rose-200/75'
                  }`}
                >
                  {t.destination}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateVacationTeaser({
                      trips: trips.filter((x) => x.id !== t.id),
                    })
                  }
                  aria-label="Șterge călătoria"
                  className="p-1.5 text-rose-200/50 hover:text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Daily Teaser Calendar Timeline */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-white px-1">
          Calendarul zilnic de teaser-e
        </h3>
        <div className="space-y-2.5">
          {activeTrip.dailyTeasers.map((dt) => {
            const isUnlocked = dt.unlockDate <= todayKey;
            const badgeColor =
              dt.kind === 'provocare'
                ? 'text-rose-300 bg-rose-950/60 border-rose-500/35'
                : dt.kind === 'promisiune'
                  ? 'text-amber-200 bg-amber-950/50 border-amber-500/35'
                  : 'text-sky-200 bg-sky-950/50 border-sky-500/35';

            return (
              <div
                key={`${dt.dayOffset}-${dt.unlockDate}`}
                className={`rounded-3xl border p-4 transition-all ${
                  isUnlocked
                    ? 'border-white/15 bg-[#12090D]'
                    : 'border-white/5 bg-[#0B0609] opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    {isUnlocked ? (
                      <Unlock className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Lock className="w-4 h-4 text-rose-200/50" />
                    )}
                    <span className="font-semibold text-[#FDE68A]">
                      {dt.dayOffset === 0
                        ? `Ziua plecării (${dt.unlockDate})`
                        : `${dt.unlockDate} (${dt.dayOffset} zile)`}
                    </span>
                  </div>
                  <span
                    className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium capitalize ${badgeColor}`}
                  >
                    {dt.kind} · Nv.{dt.intensity}
                  </span>
                </div>

                {isUnlocked ? (
                  <div className="mt-2">
                    <div className="text-sm font-semibold text-white">
                      {dt.title}
                    </div>
                    <p className="text-xs text-rose-100/80 mt-1 leading-relaxed">
                      {dt.text}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-rose-200/55">
                    Sigilat până pe {dt.unlockDate} — se deblochează automat în acea dimineață.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Partner Teasers (Text or Voice) */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Teaser-e personalizate între voi
            </h3>
            <p className="text-xs text-rose-200/70">
              Lasă un mesaj text sau vocal pentru o zi anume — celălalt îl vede abia la data aleasă.
            </p>
          </div>
          {!state.sync.enabled && (
            <div className="flex gap-1.5">
              {([0, 1] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setComposerSlot(s)}
                  className={`min-h-[34px] px-3 rounded-xl border text-xs ${
                    mySlot === s
                      ? 'border-[#E11D48] bg-[#290D18] text-white'
                      : 'border-white/10 text-rose-200/70'
                  }`}
                >
                  {state.partners[s].name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] text-rose-200/75">
              Ziua în care apare în calendar
            </label>
            <input
              type="date"
              value={customUnlockDate}
              onChange={(e) => setCustomUnlockDate(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#0D0609] px-3 text-xs text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-rose-200/75">
              Mesaj vocal (opțional)
            </label>
            <div className="flex gap-2">
              {!recording ? (
                <button
                  type="button"
                  onClick={startVoiceRecording}
                  className="flex-1 min-h-[42px] rounded-xl border border-white/10 bg-[#0D0609] text-xs text-rose-100 flex items-center justify-center gap-1.5"
                >
                  <Mic className="w-4 h-4 text-[#E11D48]" />
                  <span>
                    {recordedAudioUrl ? 'Reînregistrează voce' : 'Înregistrează voce'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopVoiceRecording}
                  className="flex-1 min-h-[42px] rounded-xl bg-rose-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Oprește înregistrarea</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {voiceError && <p className="text-xs text-rose-300">{voiceError}</p>}
        {recordedAudioUrl && (
          <audio controls src={recordedAudioUrl} className="w-full h-10" />
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={customMsg}
            onChange={(e) => setCustomMsg(e.target.value)}
            placeholder={`Scrie un indiciu sau o promisiune pentru ${state.partners[partnerSlot].name}...`}
            className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#0D0609] px-3 text-xs text-white"
          />
          <button
            type="button"
            onClick={handleAddCustomTeaser}
            className="min-h-[44px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Programează</span>
          </button>
        </div>

        {activeTrip.customPartnerTeasers.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-white/10">
            {activeTrip.customPartnerTeasers.map((ct) => {
              const unlockedForReceiver =
                ct.unlockDate <= todayKey || ct.fromPartnerIndex === mySlot;
              const audioSrc = ct.audioDataUrl || localAudioMap[ct.id];
              return (
                <div
                  key={ct.id}
                  className="rounded-2xl border border-white/10 bg-[#0D0609] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#D4AF37]">
                    <span>
                      De la {state.partners[ct.fromPartnerIndex].name} →{' '}
                      {state.partners[ct.toPartnerIndex].name}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {ct.unlockDate}
                    </span>
                  </div>
                  {unlockedForReceiver ? (
                    <>
                      <p className="text-xs text-white">{ct.message}</p>
                      {audioSrc && (
                        <audio controls src={audioSrc} className="w-full h-9" />
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-rose-200/55">
                      Surpriză sigilată până pe {ct.unlockDate}.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Vacation Package (Unlocks on departure day, or previewable if user chooses "Deschide pachetul") */}
      <div className="rounded-3xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#211018] to-[#0D0609] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PackageOpen className="w-5 h-5 text-[#FDE68A]" />
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Pachet de vacanță
              </h3>
              <p className="text-xs text-rose-200/70">
                {packageUnlocked
                  ? 'Deblocat pentru ultima zi și călătoria voastră!'
                  : `Se deblochează oficial pe ${activeTrip.departureDate} (pregătirea bagajului este deschisă).`}
              </p>
            </div>
          </div>
          {!packageUnlocked && <Gift className="w-5 h-5 text-[#D4AF37]" />}
        </div>

        {/* Interactive Packing Checklist */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#FDE68A]">
            Listă de luat în bagaj
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeTrip.packingChecklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  updateTrip(activeTrip.id, (t) => ({
                    ...t,
                    packingChecklist: t.packingChecklist.map((p) =>
                      p.id === item.id ? {...p, checked: !p.checked} : p
                    ),
                  }))
                }
                className={`min-h-[46px] rounded-2xl border p-3 text-left flex items-center gap-2.5 transition-all ${
                  item.checked
                    ? 'border-emerald-500/40 bg-[#0D1E17] text-emerald-100'
                    : 'border-white/10 bg-[#0D0609] text-rose-100'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                    item.checked
                      ? 'border-emerald-400 bg-emerald-500/20'
                      : 'border-white/20'
                  }`}
                >
                  {item.checked && <Check className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-[#D4AF37]">
                    {PACKING_CATEGORY_LABELS[item.category]}
                  </div>
                  <div
                    className={`text-xs ${item.checked ? 'line-through opacity-75' : ''}`}
                  >
                    {item.label}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {packageUnlocked && (
          <>
            {/* Planned Evenings */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-[#FDE68A] flex items-center gap-1.5">
                <Wine className="w-4 h-4" />
                <span>Seri planificate pe zile</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeTrip.plannedEvenings.map((ev, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-white/10 bg-[#0D0609] p-3.5"
                  >
                    <div className="text-[11px] font-semibold text-[#D4AF37]">
                      {ev.dayLabel}
                    </div>
                    <div className="text-sm font-semibold text-white mt-0.5">
                      {ev.title}
                    </div>
                    <p className="text-xs text-rose-100/75 mt-1 leading-relaxed">
                      {ev.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Location Challenges */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-[#FDE68A] flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-[#E11D48]" />
                <span>Provocări potrivite pentru {activeTrip.destination}</span>
              </div>
              <div className="space-y-2.5">
                {activeTrip.locationChallenges
                  .filter(
                    (_, idx) =>
                      !state.dismissedIds.includes(`vt-${activeTrip.id}-${idx}`)
                  )
                  .map((ch, idx) => {
                    const chId = `vt-${activeTrip.id}-${idx}`;
                    return (
                      <div
                        key={chId}
                        className="rounded-2xl border border-white/10 bg-[#0D0609] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm font-semibold text-white">
                            {ch.title}
                          </div>
                          <span className="text-[11px] text-[#FDE68A]">
                            Nv.{ch.intensity}/5
                          </span>
                        </div>
                        <p className="text-xs text-rose-100/75">
                          {ch.description}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onCompleteChallenge({
                                id: chId,
                                category: 'seara-weekend',
                                intensity: ch.intensity,
                                title: ch.title,
                                description: ch.description,
                              })
                            }
                            className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Îndeplinită (+20 pct)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissPermanent(chId)}
                            className="min-h-[40px] px-3 rounded-xl border border-white/10 text-xs text-rose-200 flex items-center gap-1"
                          >
                            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                            <span>Nu e pentru mine</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
