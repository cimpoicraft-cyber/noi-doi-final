import React, {useMemo, useState} from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Flame,
  History,
  Lock,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  BODY_ZONE_MAP,
  BODY_ZONES,
  BodyZoneDef,
  getZoneHotspots,
  RATING_META,
  TOUCH_TYPE_OPTIONS,
} from '../data/bodyMapZones';
import {
  AppState,
  BodySilhouette,
  BodyZoneMarking,
  BodyZoneRating,
  PartnerBodyMap,
} from '../types';

interface Props {
  state: AppState;
  onUpdateBodyMap: (
    partnerKey: 'p1' | 'p2',
    nextMap: PartnerBodyMap
  ) => void;
}

const SilhouetteSvg: React.FC<{
  silhouette: BodySilhouette;
  view: 'front' | 'back';
  zonesData: Record<string, BodyZoneMarking>;
  selectedZoneId: string | null;
  onSelectZone: (zoneId: string) => void;
}> = ({silhouette, view, zonesData, selectedZoneId, onSelectZone}) => {
  const viewZones = BODY_ZONES.filter((z) => z.view === view);

  const femaleBodyPath =
    'M120 18 C134 18 141 30 140 44 C139 56 132 64 128 69 L129 80 C148 84 168 92 174 108 L194 218 C196 226 188 230 182 224 L166 135 L156 168 C151 182 146 196 149 208 C158 228 166 250 158 282 L150 412 C149 422 135 422 134 412 L123 266 L117 266 L106 412 C105 422 91 422 90 412 L82 282 C74 250 82 228 91 208 C94 196 89 182 84 168 L74 135 L58 224 C52 230 44 226 46 218 L66 108 C72 92 92 84 111 80 L112 69 C108 64 101 56 100 44 C99 30 106 18 120 18 Z';

  const maleBodyPath =
    'M120 16 C135 16 143 28 142 42 C141 55 133 63 130 68 L131 79 C156 83 178 92 184 110 L202 222 C204 230 194 233 188 226 L172 136 L162 184 C159 200 158 216 158 236 L151 414 C150 424 135 424 134 414 L123 268 L117 268 L106 414 C105 424 90 424 89 414 L82 236 C82 216 81 200 78 184 L68 136 L52 226 C46 233 36 230 38 222 L56 110 C62 92 84 83 109 79 L110 68 C107 63 99 55 98 42 C97 28 105 16 120 16 Z';

  return (
    <svg
      viewBox="0 0 240 436"
      className="w-full max-w-[260px] mx-auto h-auto select-none"
      role="img"
      aria-label={`Siluetă ${silhouette === 'female' ? 'feminină' : 'masculină'} ${view === 'front' ? 'față' : 'spate'}`}
    >
      <defs>
        <linearGradient
          id={`bodyBaseGrad-${view}`}
          x1="0%"
          y1="0%"
          x2="0%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#2A121C" />
          <stop offset="100%" stopColor="#15090E" />
        </linearGradient>
      </defs>

      {/* Base anatomical outline */}
      <path
        d={silhouette === 'female' ? femaleBodyPath : maleBodyPath}
        fill={`url(#bodyBaseGrad-${view})`}
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Subtle anatomical guide lines */}
      {view === 'front' ? (
        <g stroke="rgba(255,255,255,0.08)" strokeWidth="1" fill="none">
          <path d="M98 92 Q120 100 142 92" />
          {silhouette === 'female' ? (
            <>
              <path d="M92 138 Q104 150 116 138" />
              <path d="M124 138 Q136 150 148 138" />
            </>
          ) : (
            <path d="M88 138 L152 138" />
          )}
          <circle cx="120" cy="186" r="2" />
        </g>
      ) : (
        <g stroke="rgba(255,255,255,0.08)" strokeWidth="1" fill="none">
          <line x1="120" y1="82" x2="120" y2="232" strokeDasharray="3 3" />
          <path d="M92 252 Q120 264 148 252" />
        </g>
      )}

      {/* Clickable Zones */}
      {viewZones.map((zone) => {
        const marking = zonesData[zone.id];
        const ratingMeta = marking ? RATING_META[marking.rating] : null;
        const isSelected = selectedZoneId === zone.id;
        const hotspots = getZoneHotspots(zone, silhouette);

        return (
          <g
            key={zone.id}
            onClick={() => onSelectZone(zone.id)}
            className="cursor-pointer"
          >
            {hotspots.map((hs, idx) => (
              <ellipse
                key={idx}
                cx={hs.cx}
                cy={hs.cy}
                rx={hs.rx}
                ry={hs.ry}
                fill={
                  ratingMeta
                    ? ratingMeta.fillColor
                    : isSelected
                      ? 'rgba(225, 29, 72, 0.28)'
                      : 'rgba(255, 255, 255, 0.05)'
                }
                stroke={
                  isSelected
                    ? '#FFFFFF'
                    : ratingMeta
                      ? ratingMeta.strokeColor
                      : 'rgba(255, 255, 255, 0.22)'
                }
                strokeWidth={isSelected ? 2.4 : 1.2}
                strokeDasharray={!ratingMeta && !isSelected ? '3 3' : undefined}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

export const BodyMapView: React.FC<Props> = ({state, onUpdateBodyMap}) => {
  const isSyncedDevice = Boolean(state.sync.enabled && state.sync.pairCode);
  const syncedPartnerKey: 'p1' | 'p2' =
    state.sync.partnerSlot === 1 ? 'p2' : 'p1';

  const [localPartnerKey, setLocalPartnerKey] = useState<'p1' | 'p2'>('p1');
  const [privacyShieldOpen, setPrivacyShieldOpen] = useState(false);

  const activePartnerKey: 'p1' | 'p2' = isSyncedDevice
    ? syncedPartnerKey
    : localPartnerKey;
  const otherPartnerKey: 'p1' | 'p2' = activePartnerKey === 'p1' ? 'p2' : 'p1';

  const activePartnerName =
    activePartnerKey === 'p1' ? state.partners[0].name : state.partners[1].name;
  const otherPartnerName =
    otherPartnerKey === 'p1' ? state.partners[0].name : state.partners[1].name;

  const myMap = state.bodyMap[activePartnerKey];
  const partnerMap = state.bodyMap[otherPartnerKey];
  const bothCompleted = Boolean(myMap.completed && partnerMap.completed);

  const [mode, setMode] = useState<'edit' | 'partner' | 'history'>('edit');
  const [bodyView, setBodyView] = useState<'front' | 'back'>('front');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('gat-clavicula');
  const [partnerSelectedZoneId, setPartnerSelectedZoneId] = useState<string>(
    'gat-clavicula'
  );
  const [saveMessage, setSaveMessage] = useState('');

  const selectedZoneDef: BodyZoneDef =
    BODY_ZONE_MAP[selectedZoneId] ?? BODY_ZONES[0];
  const currentMarking: BodyZoneMarking = myMap.zones[selectedZoneDef.id] ?? {
    rating: 'neutru',
    touches: [],
    note: '',
  };
  const hasExplicitMarking = Boolean(myMap.zones[selectedZoneDef.id]);

  const markedCount = Object.keys(myMap.zones).length;

  const appendHistory = (
    prevMap: PartnerBodyMap,
    summary: string
  ): PartnerBodyMap['history'] => {
    const entry = {
      id: `bmh-${Date.now()}`,
      timestamp: new Date().toISOString(),
      summary,
    };
    return [entry, ...prevMap.history].slice(0, 30);
  };

  const handleSilhouetteChange = (sil: BodySilhouette) => {
    if (myMap.silhouette === sil) return;
    onUpdateBodyMap(activePartnerKey, {
      ...myMap,
      silhouette: sil,
      updatedAt: new Date().toISOString(),
      history: appendHistory(
        myMap,
        `Siluetă schimbată la ${sil === 'female' ? 'Feminină' : 'Masculină'}`
      ),
    });
  };

  const updateZone = (zoneId: string, nextMarking: BodyZoneMarking, actionSummary: string) => {
    onUpdateBodyMap(activePartnerKey, {
      ...myMap,
      updatedAt: new Date().toISOString(),
      zones: {
        ...myMap.zones,
        [zoneId]: nextMarking,
      },
      history: appendHistory(myMap, actionSummary),
    });
  };

  const handleSetRating = (rating: BodyZoneRating) => {
    const nextTouches =
      rating === 'ador' || rating === 'place' ? currentMarking.touches : [];
    updateZone(
      selectedZoneDef.id,
      {
        ...currentMarking,
        rating,
        touches: nextTouches,
      },
      `${selectedZoneDef.label}: marcat „${RATING_META[rating].label}”`
    );
  };

  const handleToggleTouch = (touch: string) => {
    const exists = currentMarking.touches.includes(touch);
    const nextTouches = exists
      ? currentMarking.touches.filter((t) => t !== touch)
      : [...currentMarking.touches, touch];
    updateZone(
      selectedZoneDef.id,
      {
        ...currentMarking,
        touches: nextTouches,
      },
      `${selectedZoneDef.label}: actualizat tipuri de atingere`
    );
  };

  const handleNoteChange = (note: string) => {
    onUpdateBodyMap(activePartnerKey, {
      ...myMap,
      updatedAt: new Date().toISOString(),
      zones: {
        ...myMap.zones,
        [selectedZoneDef.id]: {
          ...currentMarking,
          note: note.slice(0, 140),
        },
      },
    });
  };

  const handleCompleteMyMap = () => {
    if (markedCount < 3) {
      setSaveMessage(
        'Marchează cel puțin 3 zone înainte să finalizezi harta ta.'
      );
      window.setTimeout(() => setSaveMessage(''), 3500);
      return;
    }
    onUpdateBodyMap(activePartnerKey, {
      ...myMap,
      completed: true,
      updatedAt: new Date().toISOString(),
      history: appendHistory(
        myMap,
        `Hartă salvată și marcată complet (${markedCount}/${BODY_ZONES.length} zone)`
      ),
    });
    setSaveMessage(
      partnerMap.completed
        ? `Harta ta a fost salvată! Acum poți vedea și harta lui ${otherPartnerName}.`
        : `Harta ta secretă a fost salvată! Se va dezvălui după ce finalizează și ${otherPartnerName}.`
    );
    window.setTimeout(() => setSaveMessage(''), 4000);
  };

  // Top 5 zones for partner heatmap
  const partnerTop5 = useMemo(() => {
    if (!bothCompleted) return [];
    return BODY_ZONES.map((z) => {
      const m = partnerMap.zones[z.id];
      return {
        zone: z,
        marking: m,
        score: m ? RATING_META[m.rating].score : -1,
      };
    })
      .filter((item) => item.marking && (item.marking.rating === 'ador' || item.marking.rating === 'place'))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (b.marking?.touches.length || 0) - (a.marking?.touches.length || 0);
      })
      .slice(0, 5);
  }, [bothCompleted, partnerMap.zones]);

  const partnerSelectedDef =
    BODY_ZONE_MAP[partnerSelectedZoneId] ?? BODY_ZONES[0];
  const partnerSelectedMarking = partnerMap.zones[partnerSelectedDef.id];

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Harta Corpului
            </h2>
            <p className="text-xs text-rose-200/70 mt-1">
              Fiecare își marchează în secret zonele preferate și tipul de atingere. Harta partenerului se dezvăluie doar după ce completați amândoi.
            </p>
          </div>

          <div className="flex gap-1 p-1 rounded-2xl bg-[#0A0608] border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors ${
                mode === 'edit'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/75 hover:text-white'
              }`}
            >
              Harta mea ({markedCount}/{BODY_ZONES.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('partner')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 ${
                mode === 'partner'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/75 hover:text-white'
              }`}
            >
              {bothCompleted ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span>Harta lui {otherPartnerName}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('history')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors flex items-center gap-1 ${
                mode === 'history'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/75 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Istoric</span>
            </button>
          </div>
        </div>

        {/* Partner identity switch */}
        <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-rose-100/90">
            <Lock className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>
              Completezi harta pentru:{' '}
              <strong className="text-white">{activePartnerName}</strong>
              {myMap.completed ? ' (finalizată — o poți actualiza oricând)' : ''}
            </span>
          </div>

          {!isSyncedDevice ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (localPartnerKey !== 'p1') {
                    setLocalPartnerKey('p1');
                    setPrivacyShieldOpen(true);
                  }
                }}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium ${
                  localPartnerKey === 'p1'
                    ? 'bg-[#E11D48] text-white'
                    : 'bg-white/5 text-rose-200/75'
                }`}
              >
                {state.partners[0].name} {state.bodyMap.p1.completed ? '✓' : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (localPartnerKey !== 'p2') {
                    setLocalPartnerKey('p2');
                    setPrivacyShieldOpen(true);
                  }
                }}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium ${
                  localPartnerKey === 'p2'
                    ? 'bg-[#E11D48] text-white'
                    : 'bg-white/5 text-rose-200/75'
                }`}
              >
                {state.partners[1].name} {state.bodyMap.p2.completed ? '✓' : ''}
              </button>
            </div>
          ) : (
            <div className="text-[11px] text-rose-200/75 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {otherPartnerName}:{' '}
                {partnerMap.completed
                  ? 'a finalizat harta'
                  : 'încă nu a finalizat'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Privacy transition shield */}
      {privacyShieldOpen && !isSyncedDevice && (
        <div className="rounded-3xl border border-[#D4AF37]/40 bg-[#180C12] p-7 text-center space-y-4">
          <EyeOff className="w-8 h-8 text-[#FDE68A] mx-auto" />
          <h3 className="font-display text-xl font-semibold text-white">
            Ecran privat pentru {activePartnerName}
          </h3>
          <p className="text-xs text-rose-200/75 max-w-md mx-auto">
            Predă telefonul către {activePartnerName}. Harta partenerului rămâne blocată până completați amândoi.
          </p>
          <button
            type="button"
            onClick={() => setPrivacyShieldOpen(false)}
            className="min-h-[46px] px-6 rounded-2xl bg-[#E11D48] text-white text-sm font-semibold"
          >
            Sunt {activePartnerName} · Continuă
          </button>
        </div>
      )}

      {/* MODE 1: EDIT MY MAP */}
      {mode === 'edit' && !privacyShieldOpen && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive Silhouette */}
          <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1 p-1 rounded-xl bg-[#0A0608] border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setBodyView('front');
                    const firstFront = BODY_ZONES.find(
                      (z) => z.view === 'front'
                    );
                    if (firstFront) setSelectedZoneId(firstFront.id);
                  }}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium ${
                    bodyView === 'front'
                      ? 'bg-[#E11D48] text-white'
                      : 'text-rose-200/70'
                  }`}
                >
                  Față
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBodyView('back');
                    const firstBack = BODY_ZONES.find(
                      (z) => z.view === 'back'
                    );
                    if (firstBack) setSelectedZoneId(firstBack.id);
                  }}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium ${
                    bodyView === 'back'
                      ? 'bg-[#E11D48] text-white'
                      : 'text-rose-200/70'
                  }`}
                >
                  Spate
                </button>
              </div>

              <div className="flex gap-1 p-1 rounded-xl bg-[#0A0608] border border-white/10">
                <button
                  type="button"
                  onClick={() => handleSilhouetteChange('female')}
                  className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium ${
                    myMap.silhouette === 'female'
                      ? 'bg-[#D4AF37]/25 text-[#FDE68A] border border-[#D4AF37]/40'
                      : 'text-rose-200/70'
                  }`}
                >
                  Feminină
                </button>
                <button
                  type="button"
                  onClick={() => handleSilhouetteChange('male')}
                  className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium ${
                    myMap.silhouette === 'male'
                      ? 'bg-[#D4AF37]/25 text-[#FDE68A] border border-[#D4AF37]/40'
                      : 'text-rose-200/70'
                  }`}
                >
                  Masculină
                </button>
              </div>
            </div>

            <SilhouetteSvg
              silhouette={myMap.silhouette}
              view={bodyView}
              zonesData={myMap.zones}
              selectedZoneId={selectedZoneId}
              onSelectZone={(id) => setSelectedZoneId(id)}
            />

            {/* Legend */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-white/10">
              {(Object.keys(RATING_META) as BodyZoneRating[]).map((key) => (
                <div
                  key={key}
                  className="flex items-center gap-1.5 text-[11px] text-rose-100/80"
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border"
                    style={{
                      backgroundColor: RATING_META[key].fillColor,
                      borderColor: RATING_META[key].strokeColor,
                    }}
                  />
                  <span>{RATING_META[key].label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Zone Editor */}
          <div className="lg:col-span-7 space-y-4">
            {/* Quick Zone Selector Chips */}
            <div className="rounded-3xl border border-white/10 bg-[#12090D] p-4 space-y-2.5">
              <p className="text-xs text-rose-200/70">
                Selectează o zonă de pe siluetă sau din listă ({bodyView === 'front' ? 'Față' : 'Spate'}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BODY_ZONES.filter((z) => z.view === bodyView).map((z) => {
                  const m = myMap.zones[z.id];
                  const active = selectedZoneDef.id === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setSelectedZoneId(z.id)}
                      className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium transition-all ${
                        active
                          ? 'border-white bg-[#E11D48] text-white'
                          : m
                            ? RATING_META[m.rating].badgeClass
                            : 'border-white/10 bg-[#0A0608] text-rose-200/75 hover:text-white'
                      }`}
                    >
                      {z.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Zone Configuration */}
            <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold text-white">
                    {selectedZoneDef.label}
                  </h3>
                  {hasExplicitMarking && (
                    <span
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${RATING_META[currentMarking.rating].badgeClass}`}
                    >
                      {RATING_META[currentMarking.rating].label}
                    </span>
                  )}
                </div>
                <p className="text-xs text-rose-200/70 mt-1">
                  {selectedZoneDef.description}
                </p>
              </div>

              {/* Rating */}
              <div className="space-y-2">
                <p className="text-xs text-rose-200/75 font-medium">
                  Cum te simți când ești atins aici?
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(RATING_META) as BodyZoneRating[]).map((key) => {
                    const meta = RATING_META[key];
                    const active =
                      hasExplicitMarking && currentMarking.rating === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSetRating(key)}
                        className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                          active
                            ? 'ring-2 ring-white/50 ' + meta.badgeClass
                            : 'border-white/10 bg-[#0A0608] text-rose-200/80 hover:bg-white/5'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Touch types for liked zones */}
              {(!hasExplicitMarking ||
                currentMarking.rating === 'ador' ||
                currentMarking.rating === 'place') && (
                <div className="space-y-2">
                  <p className="text-xs text-rose-200/75 font-medium">
                    Tipul de atingere preferat aici (poți alege mai multe):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {TOUCH_TYPE_OPTIONS.map((touch) => {
                      const active = currentMarking.touches.includes(touch);
                      return (
                        <button
                          key={touch}
                          type="button"
                          onClick={() => handleToggleTouch(touch)}
                          className={`min-h-[38px] px-3 rounded-xl border text-xs transition-all ${
                            active
                              ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FDE68A] font-semibold'
                              : 'border-white/10 bg-[#0A0608] text-rose-200/75 hover:text-white'
                          }`}
                        >
                          {touch}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Short note */}
              <div>
                <label className="block text-xs text-rose-200/75 font-medium mb-1.5">
                  Notă scurtă pentru această zonă (opțional)
                </label>
                <input
                  type="text"
                  value={currentMarking.note}
                  onChange={(e) => handleNoteChange(e.target.value)}
                  placeholder='Ex: "mai ales seara, încet" sau "doar după duș cald"'
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white placeholder:text-rose-200/35 focus:outline-none focus:border-[#E11D48]"
                />
              </div>

              {saveMessage && (
                <p className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-xl p-3">
                  {saveMessage}
                </p>
              )}

              <button
                type="button"
                onClick={handleCompleteMyMap}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/20"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {myMap.completed
                    ? 'Actualizează harta mea completă'
                    : `Salvează & finalizează harta (${markedCount}/${BODY_ZONES.length})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: PARTNER HEATMAP */}
      {mode === 'partner' && !privacyShieldOpen && (
        <>
          {!bothCompleted ? (
            <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#12090D] p-8 text-center space-y-3">
              <Lock className="w-9 h-9 text-[#FDE68A] mx-auto" />
              <h3 className="font-display text-xl font-semibold text-white">
                Harta lui {otherPartnerName} este încă secretă
              </h3>
              <p className="text-xs text-rose-200/75 max-w-md mx-auto leading-relaxed">
                {!myMap.completed && !partnerMap.completed
                  ? `Trebuie să finalizați amândoi hărțile voastre (minim 3 zone marcate + Salvează) înainte să vi le puteți vedea.`
                  : !myMap.completed
                    ? `${otherPartnerName} a finalizat deja! Finalizează și tu harta ta ca să deblochezi heatmap-ul.`
                    : `Tu ai finalizat! Așteptăm ca ${otherPartnerName} să își salveze harta pe telefonul său (sau pe slotul său).`}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Top 5 Summary */}
              <section className="rounded-3xl border border-[#E11D48]/40 bg-gradient-to-br from-[#230B14] to-[#12090D] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-[#E11D48]" />
                  <h3 className="font-display text-xl font-semibold text-white">
                    Top 5 zone ale lui {otherPartnerName}
                  </h3>
                </div>
                {partnerTop5.length === 0 ? (
                  <p className="text-xs text-rose-200/70">
                    {otherPartnerName} nu a marcat încă zone cu „Ador” sau „Îmi place”.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {partnerTop5.map((item, idx) => (
                      <button
                        key={item.zone.id}
                        type="button"
                        onClick={() => {
                          setBodyView(item.zone.view);
                          setPartnerSelectedZoneId(item.zone.id);
                        }}
                        className="rounded-2xl border border-[#D4AF37]/30 bg-[#0A0608]/80 p-3 text-left space-y-1 hover:border-white/40 transition-all"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono-nums text-[#FDE68A]">
                            #{idx + 1}
                          </span>
                          <span className="text-rose-200/80">
                            {item.marking
                              ? RATING_META[item.marking.rating].label
                              : ''}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-white">
                          {item.zone.label}
                        </p>
                        {item.marking?.touches.length ? (
                          <p className="text-[11px] text-rose-200/70 line-clamp-2">
                            {item.marking.touches.join(', ')}
                          </p>
                        ) : null}
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Heatmap Viewer */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      Heatmap {otherPartnerName} (
                      {partnerMap.silhouette === 'female'
                        ? 'Siluetă feminină'
                        : 'Siluetă masculină'}
                      )
                    </span>
                    <div className="flex gap-1 p-1 rounded-xl bg-[#0A0608] border border-white/10">
                      <button
                        type="button"
                        onClick={() => setBodyView('front')}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-medium ${
                          bodyView === 'front'
                            ? 'bg-[#E11D48] text-white'
                            : 'text-rose-200/70'
                        }`}
                      >
                        Față
                      </button>
                      <button
                        type="button"
                        onClick={() => setBodyView('back')}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-medium ${
                          bodyView === 'back'
                            ? 'bg-[#E11D48] text-white'
                            : 'text-rose-200/70'
                        }`}
                      >
                        Spate
                      </button>
                    </div>
                  </div>

                  <SilhouetteSvg
                    silhouette={partnerMap.silhouette}
                    view={bodyView}
                    zonesData={partnerMap.zones}
                    selectedZoneId={partnerSelectedZoneId}
                    onSelectZone={setPartnerSelectedZoneId}
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-white/10">
                    {(Object.keys(RATING_META) as BodyZoneRating[]).map((key) => (
                      <div
                        key={key}
                        className="flex items-center gap-1.5 text-[11px] text-rose-100/80"
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border"
                          style={{
                            backgroundColor: RATING_META[key].fillColor,
                            borderColor: RATING_META[key].strokeColor,
                          }}
                        />
                        <span>{RATING_META[key].label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Partner zone details */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold text-white">
                        {partnerSelectedDef.label}
                      </h3>
                      {partnerSelectedMarking ? (
                        <span
                          className={`px-3 py-1 rounded-xl border text-xs font-semibold ${
                            RATING_META[partnerSelectedMarking.rating]
                              .badgeClass
                          }`}
                        >
                          {RATING_META[partnerSelectedMarking.rating].label}
                        </span>
                      ) : (
                        <span className="text-xs text-rose-200/60">
                          Nemarcată încă
                        </span>
                      )}
                    </div>

                    {partnerSelectedMarking?.touches.length ? (
                      <div>
                        <p className="text-xs text-rose-200/70 mb-1.5">
                          Cum îi place atingerea aici:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {partnerSelectedMarking.touches.map((t) => (
                            <span
                              key={t}
                              className="px-2.5 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-xs text-[#FDE68A]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {partnerSelectedMarking?.note ? (
                      <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5">
                        <p className="text-[11px] text-[#D4AF37] mb-1">
                          Nota lui {otherPartnerName}:
                        </p>
                        <p className="text-sm text-white">
                          „{partnerSelectedMarking.note}”
                        </p>
                      </div>
                    ) : null}

                    {partnerSelectedMarking?.rating === 'evit' && (
                      <div className="rounded-2xl border border-sky-400/30 bg-sky-950/30 p-3.5 text-xs text-sky-100 space-y-1">
                        <p className="font-semibold text-sky-200">
                          Sugestie blândă din aplicație:
                        </p>
                        <p>{partnerSelectedDef.suggestedAvoidAlternative}</p>
                      </div>
                    )}
                  </div>

                  {/* All partner zones list for current view */}
                  <div className="rounded-3xl border border-white/10 bg-[#12090D] p-4 space-y-2">
                    <p className="text-xs text-rose-200/70">
                      Toate zonele ({bodyView === 'front' ? 'Față' : 'Spate'}):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {BODY_ZONES.filter((z) => z.view === bodyView).map((z) => {
                        const m = partnerMap.zones[z.id];
                        return (
                          <button
                            key={z.id}
                            type="button"
                            onClick={() => setPartnerSelectedZoneId(z.id)}
                            className={`rounded-xl border p-2.5 text-left text-xs flex items-center justify-between gap-2 ${
                              partnerSelectedZoneId === z.id
                                ? 'border-white bg-white/10'
                                : 'border-white/10 bg-[#0A0608]'
                            }`}
                          >
                            <span className="text-white font-medium truncate">
                              {z.label}
                            </span>
                            <span className="text-[11px] text-rose-200/75 shrink-0">
                              {m ? RATING_META[m.rating].label : '—'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* MODE 3: MODIFICATION HISTORY */}
      {mode === 'history' && !privacyShieldOpen && (
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold text-white">
              Istoricul modificărilor — {activePartnerName}
            </h3>
            <span className="text-xs text-rose-200/60 font-mono-nums">
              {myMap.history.length} înregistrări
            </span>
          </div>
          {myMap.history.length === 0 ? (
            <p className="text-xs text-rose-200/65">
              Nu ai modificări înregistrate încă pentru harta ta.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {myMap.history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-[#0A0608] p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-rose-100">{item.summary}</span>
                  <span className="text-[11px] text-rose-200/50 font-mono-nums shrink-0">
                    {new Date(item.timestamp).toLocaleString('ro-RO', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
