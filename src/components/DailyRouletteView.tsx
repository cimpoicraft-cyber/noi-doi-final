import React, {useEffect, useMemo, useState} from 'react';
import {
  Check,
  Clock,
  Coffee,
  Eye,
  EyeOff,
  Flame,
  Loader2,
  MoonStar,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  buildOfflineMiddleGround,
  generateOfflineRouletteOptions,
  pickGentlerOption,
} from '../data/dailyRouletteData';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {getCoupleSafetyContext} from '../lib/safetyFilters';
import {getSecureItem, setSecureItem} from '../lib/secureLocalStore';
import {getTodayKey, normalizeNotificationPreferences} from '../lib/storage';
import {
  AppState,
  Challenge,
  DailyRouletteOption,
  DailyRouletteResolution,
  DailyRouletteState,
  NotificationPreferences,
  RouletteMoodChoice,
  RouletteVoteValue,
} from '../types';

interface Props {
  state: AppState;
  onUpdateDailyRoulette: (next: DailyRouletteState) => void;
  onUpdateNotificationPrefs: (patch: Partial<NotificationPreferences>) => void;
  onCompleteChallenge: (challenge: Challenge) => void;
  onDismissPermanent: (id: string) => void;
}

const TIER_ICONS: Record<RouletteMoodChoice, typeof Coffee> = {
  linistita: Coffee,
  jucausa: Sparkles,
  indrazneata: Flame,
};

export const DailyRouletteView: React.FC<Props> = ({
  state,
  onUpdateDailyRoulette,
  onUpdateNotificationPrefs,
  onCompleteChallenge,
  onDismissPermanent,
}) => {
  const isOnline = useOnlineStatus();
  const safety = getCoupleSafetyContext(state);
  const effectiveMax = safety.effectiveMaxIntensity;
  const todayKey = getTodayKey();
  const roulette = state.dailyRoulette;

  const [generating, setGenerating] = useState(false);
  const [resolvingAI, setResolvingAI] = useState(false);

  // For pass-around single-device privacy curtain
  const [activeVoterSlot, setActiveVoterSlot] = useState<0 | 1>(
    state.sync.enabled ? state.sync.partnerSlot : 0
  );
  const [privacyShieldOpen, setPrivacyShieldOpen] = useState<boolean>(
    !state.sync.enabled
  );
  const [localPendingVote, setLocalPendingVote] =
    useState<RouletteVoteValue | null>(null);

  const myKey: 'p1' | 'p2' = state.sync.enabled
    ? state.sync.partnerSlot === 0
      ? 'p1'
      : 'p2'
    : activeVoterSlot === 0
      ? 'p1'
      : 'p2';
  const partnerKey: 'p1' | 'p2' = myKey === 'p1' ? 'p2' : 'p1';
  const myName = state.partners[myKey === 'p1' ? 0 : 1].name;
  const partnerName = state.partners[partnerKey === 'p1' ? 0 : 1].name;

  // Compute preferred categories from couple favorite/history & quiz signals
  const preferredCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    state.history.slice(0, 20).forEach((h) => {
      counts[h.category] = (counts[h.category] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([cat]) => cat);
  }, [state.history]);

  // Reset daily roulette automatically when a new day starts
  useEffect(() => {
    if (roulette.todayDate === todayKey && roulette.options.length === 3) {
      return;
    }
    const freshOptions = generateOfflineRouletteOptions({
      dateKey: todayKey,
      effectiveMax,
      avoidedZoneIds: safety.avoidedZoneIds,
    });
    onUpdateDailyRoulette({
      ...roulette,
      todayDate: todayKey,
      options: freshOptions,
      votes: {},
      resolution: null,
    });
    void setSecureItem<Record<string, RouletteVoteValue>>('roulette_secret_votes', {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey]);

  // Keep encrypted pending vote per device in IndexedDB until both partners vote
  useEffect(() => {
    void getSecureItem<RouletteVoteValue | null>(
      `roulette_vote_${todayKey}_${myKey}`,
      null
    ).then((v) => setLocalPendingVote(v));
  }, [todayKey, myKey]);

  const handleRegenerateWithAI = async () => {
    if (!isOnline) {
      const freshOptions = generateOfflineRouletteOptions({
        dateKey: `${todayKey}-${Date.now()}`,
        effectiveMax,
        avoidedZoneIds: safety.avoidedZoneIds,
      });
      onUpdateDailyRoulette({
        ...roulette,
        todayDate: todayKey,
        options: freshOptions,
        votes: {},
        resolution: null,
      });
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/daily-roulette', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          partner1: state.partners[0].name,
          partner2: state.partners[1].name,
          maxIntensity: effectiveMax,
          preferredCategories,
          avoidedZoneLabels: safety.avoidedZoneLabels,
        }),
      });
      const data = (await res.json()) as {options?: DailyRouletteOption[]};
      if (res.ok && Array.isArray(data.options) && data.options.length === 3) {
        const sanitized = data.options.map((o) => ({
          tier: (['linistita', 'jucausa', 'indrazneata'].includes(o.tier)
            ? o.tier
            : 'jucausa') as RouletteMoodChoice,
          label: o.label || 'Propunere',
          title: o.title,
          description: o.description,
          intensity: Math.min(effectiveMax, Math.max(1, o.intensity || 2)) as
            | 1
            | 2
            | 3
            | 4
            | 5,
        }));
        onUpdateDailyRoulette({
          ...roulette,
          todayDate: todayKey,
          options: sanitized,
          votes: {},
          resolution: null,
        });
      }
    } catch {
      // Keep current options if network fails
    } finally {
      setGenerating(false);
    }
  };

  const applyResolutionIfReady = async (
    nextVotes: {p1?: RouletteVoteValue; p2?: RouletteVoteValue},
    useAICompromise = false
  ) => {
    const v1 = nextVotes.p1;
    const v2 = nextVotes.p2;

    if (v1 === 'nu_azi' || v2 === 'nu_azi') {
      const resObj: DailyRouletteResolution = {
        kind: 'nu_azi',
        title: 'Luăm o pauză azi, fără explicații',
        description:
          'Ruleta s-a închis liniștit pentru astăzi. O zi de odihnă face următoarele seri și mai frumoase.',
        note: 'Opțiunea „Nu azi” protejează ritmul amândurora fără nicio întrebare.',
        resolvedAt: new Date().toISOString(),
      };
      onUpdateDailyRoulette({
        ...roulette,
        todayDate: todayKey,
        votes: nextVotes,
        resolution: resObj,
        history: [
          {date: todayKey, title: resObj.title, kind: 'nu_azi' as const},
          ...roulette.history.filter((h) => h.date !== todayKey),
        ].slice(0, 30),
      });
      return;
    }

    if (!v1 || !v2) {
      onUpdateDailyRoulette({
        ...roulette,
        todayDate: todayKey,
        votes: nextVotes,
        resolution: null,
      });
      return;
    }

    if (v1 === v2) {
      const matched =
        roulette.options.find((o) => o.tier === v1) || roulette.options[0];
      const resObj: DailyRouletteResolution = {
        kind: 'match',
        chosenTier: v1,
        title: matched.title,
        description: matched.description,
        note: roulette.anonymousVotes
          ? 'Amândoi ați ales același vibe pentru diseară.'
          : `${state.partners[0].name} și ${state.partners[1].name} ați ales la fel!`,
        resolvedAt: new Date().toISOString(),
      };
      onUpdateDailyRoulette({
        ...roulette,
        todayDate: todayKey,
        votes: nextVotes,
        resolution: resObj,
        history: [
          {date: todayKey, title: resObj.title, kind: 'match' as const},
          ...roulette.history.filter((h) => h.date !== todayKey),
        ].slice(0, 30),
      });
      return;
    }

    // Votes differ -> choose gentler OR AI middle ground
    const opt1 = roulette.options.find((o) => o.tier === v1) || roulette.options[0];
    const opt2 = roulette.options.find((o) => o.tier === v2) || roulette.options[1];

    if (useAICompromise && isOnline) {
      setResolvingAI(true);
      try {
        const res = await fetch('/api/daily-roulette/resolve', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            optionA: opt1,
            optionB: opt2,
            maxIntensity: effectiveMax,
            avoidedZoneLabels: safety.avoidedZoneLabels,
          }),
        });
        const data = (await res.json()) as {
          title?: string;
          description?: string;
          note?: string;
        };
        if (res.ok && data.title && data.description) {
          const resObj: DailyRouletteResolution = {
            kind: 'compromise',
            title: data.title,
            description: data.description,
            note:
              data.note ||
              'Propunere de mijloc AI — voturile individuale rămân ascunse.',
            resolvedAt: new Date().toISOString(),
          };
          onUpdateDailyRoulette({
            ...roulette,
            todayDate: todayKey,
            votes: nextVotes,
            resolution: resObj,
            history: [
              {date: todayKey, title: resObj.title, kind: 'compromise' as const},
              ...roulette.history.filter((h) => h.date !== todayKey),
            ].slice(0, 30),
          });
          return;
        }
      } catch {
        // Fall back cleanly below
      } finally {
        setResolvingAI(false);
      }
    }

    const gentler = pickGentlerOption(v1, v2, roulette.options);
    const middle = buildOfflineMiddleGround(opt1, opt2);
    const resObj: DailyRouletteResolution = {
      kind: 'compromise',
      chosenTier: gentler.tier,
      title: useAICompromise ? middle.title : gentler.title,
      description: useAICompromise ? middle.description : gentler.description,
      note: useAICompromise
        ? middle.note
        : 'Ați ales diferit, așa că s-a selectat automat varianta mai blândă.',
      resolvedAt: new Date().toISOString(),
    };
    onUpdateDailyRoulette({
      ...roulette,
      todayDate: todayKey,
      votes: nextVotes,
      resolution: resObj,
      history: [
        {date: todayKey, title: resObj.title, kind: 'compromise' as const},
        ...roulette.history.filter((h) => h.date !== todayKey),
      ].slice(0, 30),
    });
  };

  const handleCastVote = async (vote: RouletteVoteValue) => {
    setLocalPendingVote(vote);
    await setSecureItem(`roulette_vote_${todayKey}_${myKey}`, vote);

    const nextVotes = {
      ...roulette.votes,
      [myKey]: vote,
    };

    if (!state.sync.enabled && vote !== 'nu_azi' && !nextVotes[partnerKey]) {
      // Single-phone pass-around: persist silently and put privacy curtain immediately!
      onUpdateDailyRoulette({
        ...roulette,
        todayDate: todayKey,
        votes: nextVotes,
        resolution: null,
      });
      setActiveVoterSlot(activeVoterSlot === 0 ? 1 : 0);
      setPrivacyShieldOpen(true);
      return;
    }

    await applyResolutionIfReady(nextVotes, false);
  };

  const myVoted = Boolean(roulette.votes[myKey]);
  const partnerVoted = Boolean(roulette.votes[partnerKey]);
  const bothResolved = Boolean(roulette.resolution);
  const diffVotes =
    roulette.votes.p1 &&
    roulette.votes.p2 &&
    roulette.votes.p1 !== 'nu_azi' &&
    roulette.votes.p2 !== 'nu_azi' &&
    roulette.votes.p1 !== roulette.votes.p2;

  return (
    <div className="space-y-5">
      {/* Header + Morning schedule + Anonymity toggle */}
      <div className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#231018] via-[#12090D] to-[#0B0609] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
              <MoonStar className="w-4 h-4" />
              <span>Ruleta zilei · {todayKey}</span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-white mt-1">
              3 propuneri discrete pentru diseară
            </h2>
            <p className="text-xs text-rose-200/75 mt-1 leading-relaxed">
              Fiecare votează în secret. Votul tău nu este vizibil până nu votează și celălalt.
            </p>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleRegenerateWithAI}
            className="min-h-[40px] px-3.5 rounded-xl border border-white/10 bg-[#0D0609] text-xs font-medium text-rose-100 flex items-center gap-1.5"
          >
            {generating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FDE68A]" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
            )}
            <span>Idei noi</span>
          </button>
        </div>

        {/* Settings row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-white/10 bg-[#0D0609] p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-rose-100">
              <Clock className="w-4 h-4 text-[#D4AF37]" />
              <span>Oră dimineața</span>
            </div>
            <input
              type="time"
              value={roulette.morningTime || '08:30'}
              onChange={(e) => {
                const nextTime = e.target.value || '08:30';
                onUpdateDailyRoulette({...roulette, morningTime: nextTime});
                onUpdateNotificationPrefs({dailyRouletteTime: nextTime});
              }}
              className="rounded-lg border border-white/10 bg-[#170B10] px-2 py-1 text-xs text-white"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateDailyRoulette({
                ...roulette,
                anonymousVotes: !roulette.anonymousVotes,
              })
            }
            className={`min-h-[48px] rounded-2xl border px-3.5 flex items-center justify-between text-xs transition-all ${
              roulette.anonymousVotes
                ? 'border-emerald-500/40 bg-[#0E1E17] text-emerald-100'
                : 'border-white/10 bg-[#0D0609] text-rose-200/80'
            }`}
          >
            <span className="flex items-center gap-2">
              {roulette.anonymousVotes ? (
                <EyeOff className="w-4 h-4 text-emerald-400" />
              ) : (
                <Eye className="w-4 h-4 text-rose-200/60" />
              )}
              <span>Vot anonim</span>
            </span>
            <span className="font-semibold">
              {roulette.anonymousVotes ? 'ACTIV' : 'OPRIT'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextEnabled = !roulette.enabled;
              onUpdateDailyRoulette({...roulette, enabled: nextEnabled});
              onUpdateNotificationPrefs({
                types: {
                  ...normalizeNotificationPreferences(state.settings.notifications)
                    .types,
                  dailyRoulette: nextEnabled,
                },
              });
            }}
            className={`min-h-[48px] rounded-2xl border px-3.5 flex items-center justify-between text-xs transition-all ${
              roulette.enabled
                ? 'border-[#D4AF37]/50 bg-[#231A09] text-[#FDE68A]'
                : 'border-white/10 bg-[#0D0609] text-rose-200/70'
            }`}
          >
            <span>Alertă dimineața</span>
            <span className="font-semibold">
              {roulette.enabled ? 'PORNITĂ' : 'OPRITĂ'}
            </span>
          </button>
        </div>

        {/* Secret progress status (never exposes vote value before resolution!) */}
        {!bothResolved && (
          <div className="grid grid-cols-2 gap-2.5">
            {([0, 1] as const).map((slot) => {
              const k = slot === 0 ? 'p1' : 'p2';
              const hasVoted = Boolean(roulette.votes[k]);
              return (
                <div
                  key={slot}
                  className={`rounded-2xl border px-3.5 py-2.5 text-xs flex items-center justify-between ${
                    hasVoted
                      ? 'border-emerald-500/40 bg-[#0D1E17] text-emerald-100'
                      : 'border-white/10 bg-[#0D0609] text-rose-200/70'
                  }`}
                >
                  <span>{state.partners[slot].name}</span>
                  <span className="font-semibold">
                    {hasVoted ? 'A votat secret ✓' : 'Așteaptă votul'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Single-device pass-around privacy curtain */}
      {!state.sync.enabled && !bothResolved && privacyShieldOpen && (
        <div className="rounded-3xl border border-[#D4AF37]/45 bg-[#160A11] p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center mx-auto">
            <EyeOff className="w-6 h-6 text-[#FDE68A]" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-xl font-semibold text-white">
              Ecran de confidențialitate · Rândul lui {myName}
            </h3>
            <p className="text-xs text-rose-200/75 leading-relaxed max-w-md mx-auto">
              {partnerVoted
                ? `${partnerName} a votat deja în secret. Predă telefonul lui ${myName} și apasă butonul de mai jos când ești singur(ă) în fața ecranului.`
                : `Votează discret ca ${myName}. După vot, ecranul se ascunde automat ca să poată vota și ${partnerName}.`}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setPrivacyShieldOpen(false)}
              className="min-h-[48px] px-6 rounded-2xl bg-[#E11D48] text-white text-sm font-semibold"
            >
              Sunt {myName} · Arată opțiunile
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveVoterSlot(activeVoterSlot === 0 ? 1 : 0)
              }
              className="min-h-[48px] px-4 rounded-2xl border border-white/15 bg-[#12090D] text-xs text-rose-100"
            >
              Schimbă pe {partnerName}
            </button>
          </div>
        </div>
      )}

      {/* Voting phase */}
      {!bothResolved && (state.sync.enabled || !privacyShieldOpen) && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-display text-lg font-semibold text-white">
              Alege pentru diseară ca {myName}
            </h3>
            {myVoted && (
              <span className="text-xs text-emerald-300 font-medium">
                Votul tău secret este înregistrat ({localPendingVote || 'salvat'})
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {roulette.options.map((opt) => {
              const Icon = TIER_ICONS[opt.tier];
              const isSelected = roulette.votes[myKey] === opt.tier;
              return (
                <button
                  key={opt.tier}
                  type="button"
                  onClick={() => handleCastVote(opt.tier)}
                  className={`rounded-3xl border p-5 text-left flex flex-col justify-between gap-3 transition-all active:scale-[0.98] ${
                    isSelected
                      ? 'border-[#E11D48] bg-gradient-to-br from-[#2B0C18] to-[#12090D] shadow-lg'
                      : 'border-white/10 bg-[#12090D] hover:bg-[#190B12]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
                      <Icon className="w-4 h-4 text-[#E11D48]" />
                      {opt.label}
                    </span>
                    <span className="text-[11px] font-mono-nums text-rose-200/70">
                      Nv.{opt.intensity}/5
                    </span>
                  </div>
                  <div>
                    <h4 className="font-display text-lg font-semibold text-white">
                      {opt.title}
                    </h4>
                    <p className="text-xs text-rose-100/75 mt-1 leading-relaxed">
                      {opt.description}
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-[#FB7185] flex items-center gap-1 pt-1">
                    {isSelected ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-300">Ales secret</span>
                      </>
                    ) : (
                      <span>Votează această variantă →</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Zero-guilt "Nu azi" option */}
          <div className="rounded-2xl border border-white/10 bg-[#12090D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-rose-200/75">
              Nu ai chef sau energie azi? Anulează ruleta pentru astăzi fără nicio explicație și fără întrebări.
            </div>
            <button
              type="button"
              onClick={() => handleCastVote('nu_azi')}
              className="min-h-[44px] px-5 rounded-xl border border-white/15 bg-[#1B0D14] text-rose-100 text-xs font-semibold shrink-0 hover:bg-[#26111B]"
            >
              Nu azi
            </button>
          </div>
        </div>
      )}

      {/* Resolution Reveal Card */}
      {bothResolved && roulette.resolution && (
        <div
          className={`rounded-3xl border p-5 space-y-4 ${
            roulette.resolution.kind === 'nu_azi'
              ? 'border-white/15 bg-[#12090D]'
              : 'border-[#D4AF37]/50 bg-gradient-to-br from-[#270E18] via-[#12090D] to-[#0B0609]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
              <Sparkles className="w-4 h-4" />
              {roulette.resolution.kind === 'match'
                ? 'Potrivire pentru diseară!'
                : roulette.resolution.kind === 'nu_azi'
                  ? 'Pauză pentru astăzi'
                  : 'Rezultatul Ruletei zilei'}
            </span>
            {roulette.anonymousVotes && roulette.resolution.kind !== 'nu_azi' && (
              <span className="text-[11px] text-emerald-300/90 flex items-center gap-1">
                <EyeOff className="w-3.5 h-3.5" />
                Vot anonim activ
              </span>
            )}
          </div>

          <div>
            <h3 className="font-display text-2xl font-semibold text-white">
              {roulette.resolution.title}
            </h3>
            <p className="text-sm text-rose-100/85 mt-1.5 leading-relaxed">
              {roulette.resolution.description}
            </p>
            <p className="text-xs text-[#D4AF37] mt-2">
              {roulette.resolution.note}
            </p>
          </div>

          {!roulette.anonymousVotes &&
            roulette.resolution.kind !== 'nu_azi' &&
            roulette.votes.p1 &&
            roulette.votes.p2 && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-white/10 bg-[#0D0609] p-2.5">
                  <span className="text-rose-200/65">{state.partners[0].name}:</span>{' '}
                  <strong className="text-white">{roulette.votes.p1}</strong>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0D0609] p-2.5">
                  <span className="text-rose-200/65">{state.partners[1].name}:</span>{' '}
                  <strong className="text-white">{roulette.votes.p2}</strong>
                </div>
              </div>
            )}

          {diffVotes && roulette.resolution.kind === 'compromise' && (
            <button
              type="button"
              disabled={resolvingAI}
              onClick={() => applyResolutionIfReady(roulette.votes, true)}
              className="w-full min-h-[44px] rounded-xl border border-[#D4AF37]/40 bg-[#221909] text-[#FDE68A] text-xs font-semibold flex items-center justify-center gap-2"
            >
              {resolvingAI ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generăm o variantă de mijloc...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>Propune o opțiune de mijloc cu AI</span>
                </>
              )}
            </button>
          )}

          {roulette.resolution.kind !== 'nu_azi' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onCompleteChallenge({
                    id: `dr-${todayKey}`,
                    category: 'seara-weekend',
                    intensity: Math.min(effectiveMax, 3) as 1 | 2 | 3 | 4 | 5,
                    title: `Ruleta zilei: ${roulette.resolution!.title}`,
                    description: roulette.resolution!.description,
                  })
                }
                className="min-h-[46px] rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Confirmăm pentru diseară (+20 pct)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onDismissPermanent(`dr-${todayKey}`);
                  onUpdateDailyRoulette({
                    ...roulette,
                    resolution: {
                      kind: 'nu_azi',
                      title: 'Schimbată cu „Nu e pentru mine”',
                      description:
                        'Puteți regenera alte idei mai jos sau relua mâine dimineață.',
                      note: 'Respectăm confortul fiecăruia fără întrebări.',
                      resolvedAt: new Date().toISOString(),
                    },
                  });
                }}
                className="min-h-[46px] rounded-xl border border-white/15 bg-[#1B0D14] text-rose-100 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span>Nu e pentru mine</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Recent history */}
      {roulette.history.length > 0 && (
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-2.5">
          <h4 className="font-display text-base font-semibold text-white">
            Ultimele seri din Ruleta zilei
          </h4>
          <div className="space-y-1.5">
            {roulette.history.slice(0, 7).map((h) => (
              <div
                key={h.date}
                className="rounded-xl border border-white/10 bg-[#0D0609] px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span className="text-white truncate">{h.title}</span>
                <span className="text-[11px] text-rose-200/60 shrink-0">
                  {h.date}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
