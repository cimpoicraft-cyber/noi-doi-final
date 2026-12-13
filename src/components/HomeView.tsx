import React from 'react';
import {
  ArrowLeftRight,
  Clock,
  Crown,
  Dices,
  Flame,
  Gamepad2,
  Heart,
  Lock,
  Plane,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {formatChallengeText} from '../data/challenges';
import {getCountdownTeaser} from '../data/couponsAndRewards';
import {KAMASUTRA_POSES} from '../data/kamasutra';
import {detectActiveSpecialOccasions, SPECIAL_OCCASION_META} from '../data/stage3Content';
import {getDeviceClientId} from '../lib/coupleSync';
import {inferPartnerGender, isPromptCompatibleWithTargetGender} from '../lib/gender';
import {getNotificationSupportInfo} from '../lib/notifications';
import {getAllChallenges, getEffectiveMaxIntensity, getTodayKey} from '../lib/storage';
import {AppState, Challenge} from '../types';
import {ChallengeCard} from './ChallengeCard';
import {MoreSubTab} from './MoreView';
import {NotificationSetupCard} from './NotificationSetupCard';

interface Props {
  state: AppState;
  authReady?: boolean;
  firebaseSignedIn?: boolean;
  onSwapTurn: () => void;
  onAcceptDaily: (challenge: Challenge) => void;
  onChangeDaily: () => void;
  onLaterDaily: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onDismissPermanent: (id: string) => void;
  onOpenPlayMode: (
    mode: 'tabla' | 'deck' | 'kamasutra' | 'ruleta' | 'comenzi' | 'ai'
  ) => void;
  onOpenKamasutraPose: (poseId: string) => void;
  onResumeLater: (challenge: Challenge) => void;
  onRemoveLater: (id: string) => void;
  onOpenMoreTab: (subTab: MoreSubTab) => void;
  onSetNotificationsEnabled: (enabled: boolean) => void;
  onOpenNotificationSettings: () => void;
}

export const HomeView: React.FC<Props> = ({
  state,
  authReady = true,
  firebaseSignedIn = false,
  onSwapTurn,
  onAcceptDaily,
  onChangeDaily,
  onLaterDaily,
  onToggleFavorite,
  onDismissPermanent,
  onOpenPlayMode,
  onOpenKamasutraPose,
  onResumeLater,
  onRemoveLater,
  onOpenMoreTab,
  onSetNotificationsEnabled,
  onOpenNotificationSettings,
}) => {
  const allChallenges = getAllChallenges(state);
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
  const effectiveMax = getEffectiveMaxIntensity(state);
  const notifSupport = getNotificationSupportInfo();
  const myDeviceId = getDeviceClientId();
  const mySlotKey: 'p1' | 'p2' = state.sync.partnerSlot === 0 ? 'p1' : 'p2';
  const partnerSlotKey: 'p1' | 'p2' = state.sync.partnerSlot === 0 ? 'p2' : 'p1';
  const partnerExtraKey: 'p1Extra' | 'p2Extra' =
    state.sync.partnerSlot === 0 ? 'p2Extra' : 'p1Extra';
  const isPaired = Boolean(state.sync.enabled && state.sync.pairCode);
  const myPushSub = state.pushSubs?.[mySlotKey];
  const partnerPushSub = isPaired
    ? state.pushSubs?.[partnerSlotKey] || state.pushSubs?.[partnerExtraKey]
    : undefined;
  const slotCollision = Boolean(
    isPaired &&
      state.slotDevices?.[mySlotKey] &&
      state.slotDevices[mySlotKey] !== myDeviceId
  );
  const needsNotificationPrompt =
    notifSupport.permission !== 'granted' ||
    state.settings.notificationsEnabled === false ||
    (isPaired &&
      (!myPushSub?.endpoint ||
        !partnerPushSub?.endpoint ||
        slotCollision ||
        (authReady && !firebaseSignedIn)));

  const candidateDaily = allChallenges.find(
    (c) => c.id === state.dailyChallengeId
  );
  const dailyChallenge =
    candidateDaily &&
    isPromptCompatibleWithTargetGender(
      `${candidateDaily.title} ${candidateDaily.description}`,
      targetGender,
      activeGender
    )
      ? candidateDaily
      : allChallenges.find((c) =>
          isPromptCompatibleWithTargetGender(
            `${c.title} ${c.description}`,
            targetGender,
            activeGender
          )
        ) ?? allChallenges[0];

  const laterChallenges = state.laterIds
    .map((id) => allChallenges.find((c) => c.id === id))
    .filter((c): c is Challenge => Boolean(c));

  const todayKey = getTodayKey();
  const activeSpecials = detectActiveSpecialOccasions(
    todayKey,
    state.specialDates
  );
  const todayPlannedEvents = state.calendarEvents.filter(
    (ev) => ev.date === todayKey && ev.reminderEnabled
  );

  return (
    <div className="space-y-6">
      {/* Turn & Shared Intensity Strip */}
      <section className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-rose-200/70">Rândul curent</p>
          <div className="mt-1 flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-2xl font-semibold text-white">
              {activePartner.name}
            </span>
            <span className="text-sm text-rose-200/75">
              conduce pentru {targetPartner.name}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#D4AF37]">
            Limită comună activă: Nivel {effectiveMax}/5 —{' '}
            {INTENSITY_LABELS[effectiveMax]?.name}
          </p>
        </div>

        <button
          type="button"
          onClick={onSwapTurn}
          className="min-h-[46px] px-4 rounded-2xl border border-[#E11D48]/35 bg-[#230B14] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#2F0F1C] active:scale-[0.98] transition-all shrink-0"
        >
          <ArrowLeftRight className="w-4 h-4 text-[#E11D48]" />
          <span>Schimbă rândul</span>
        </button>
      </section>

      {needsNotificationPrompt && (
        <NotificationSetupCard
          compact
          notificationsEnabled={state.settings.notificationsEnabled !== false}
          onSetNotificationsEnabled={onSetNotificationsEnabled}
          notificationPrefs={state.settings.notifications}
          onOpenAppSettings={onOpenNotificationSettings}
          onOpenSecuritySync={() => onOpenMoreTab('sincronizare')}
          pairCode={state.sync.pairCode}
          partnerSlot={state.sync.partnerSlot}
          syncEnabled={state.sync.enabled}
          authReady={authReady}
          firebaseSignedIn={firebaseSignedIn}
          myPushSub={myPushSub}
          partnerPushSub={partnerPushSub}
          slotCollision={slotCollision}
          partnerName={state.partners[state.sync.partnerSlot === 0 ? 1 : 0].name}
        />
      )}

      {/* Active Alerts (Stage 1 + Calendar + Special Moments) */}
      {(state.secretChallenges.some(
        (s) => s.status === 'pending' || s.status === 'later'
      ) ||
        state.eveningCountdown.enabled ||
        state.distanceMode ||
        activeSpecials.length > 0 ||
        todayPlannedEvents.length > 0) && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {state.secretChallenges
            .filter((s) => s.status === 'pending' || s.status === 'later')
            .slice(0, 1)
            .map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => onOpenMoreTab('secrete')}
                className="rounded-2xl border border-[#E11D48]/45 bg-[#210A13] p-4 text-left flex items-start gap-3 hover:brightness-110 transition-all"
              >
                <Lock className="w-5 h-5 text-[#E11D48] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#FDE68A]">
                    Provocare secretă pentru {state.partners[sec.toPartnerIndex].name}
                  </div>
                  <p className="text-xs text-white mt-0.5 line-clamp-2">
                    „{sec.teaserMessage}”
                  </p>
                </div>
              </button>
            ))}

          {state.eveningCountdown.enabled && (
            <button
              type="button"
              onClick={() => onOpenMoreTab('countdown')}
              className="rounded-2xl border border-[#D4AF37]/35 bg-[#180B10] p-4 text-left flex items-start gap-3 hover:brightness-110 transition-all"
            >
              <Clock className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#D4AF37]">
                  Countdown de seară · {state.eveningCountdown.targetTime}
                </div>
                <p className="text-xs text-rose-100/85 mt-0.5 line-clamp-2">
                  {getCountdownTeaser(
                    Math.max(0, state.eveningCountdown.targetTimestamp - Date.now()),
                    effectiveMax,
                    activePartner.name,
                    targetPartner.name
                  )}
                </p>
              </div>
            </button>
          )}

          {state.distanceMode && (
            <button
              type="button"
              onClick={() => onOpenMoreTab('distanta')}
              className="rounded-2xl border border-white/15 bg-[#140A10] p-4 text-left flex items-start gap-3 hover:brightness-110 transition-all"
            >
              <Plane className="w-5 h-5 text-[#FB7185] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#FB7185]">
                  Mod „Suntem departe” activ
                </div>
                <p className="text-xs text-rose-100/80 mt-0.5">
                  Chat privat criptat + provocări cu poze, audio și video →
                </p>
              </div>
            </button>
          )}

          {todayPlannedEvents.slice(0, 1).map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => onOpenMoreTab('calendar')}
              className="rounded-2xl border border-[#D4AF37]/40 bg-[#1B100B] p-4 text-left flex items-start gap-3 hover:brightness-110 transition-all"
            >
              <Clock className="w-5 h-5 text-[#FDE68A] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#FDE68A]">
                  Seară planificată azi · {ev.time}
                </div>
                <p className="text-xs text-white mt-0.5 line-clamp-2">
                  {ev.title}
                </p>
              </div>
            </button>
          ))}

          {activeSpecials.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenMoreTab('speciale')}
              className="rounded-2xl border border-[#E11D48]/50 bg-gradient-to-br from-[#2B0B17] to-[#12090D] p-4 text-left flex items-start gap-3 hover:brightness-110 transition-all"
            >
              <Sparkles className="w-5 h-5 text-[#FDE68A] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#FDE68A]">
                  Moment special activ astăzi
                </div>
                <p className="text-xs text-white mt-0.5 line-clamp-2">
                  {activeSpecials
                    .map(
                      (id) =>
                        SPECIAL_OCCASION_META.find((m) => m.id === id)?.label ??
                        id
                    )
                    .join(' · ')}{' '}
                  →
                </p>
              </div>
            </button>
          )}
        </section>
      )}

      {/* Main grid: Daily Challenge + Quick Modes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daily Challenge */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display text-xl font-semibold text-white">
              Provocarea zilei
            </h2>
            <button
              type="button"
              onClick={onChangeDaily}
              className="min-h-[44px] px-2 text-xs text-rose-200/80 hover:text-white flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Altă provocare</span>
            </button>
          </div>

          {dailyChallenge && (
            <ChallengeCard
              challenge={dailyChallenge}
              activePartner={activePartner.name}
              targetPartner={targetPartner.name}
              activeGender={activeGender}
              targetGender={targetGender}
              isFavorite={state.favoriteIds.includes(dailyChallenge.id)}
              onToggleFavorite={onToggleFavorite}
              onDismissPermanent={(id) => {
                onDismissPermanent(id);
                onChangeDaily();
              }}
              onOpenKamasutraPose={onOpenKamasutraPose}
              accentHeader
              primaryAction={{
                label:
                  state.dailyChallengeStatus === 'accepted'
                    ? 'Îndeplinită astăzi · Următoarea'
                    : 'Acceptăm provocarea',
                onClick: () => onAcceptDaily(dailyChallenge),
              }}
              secondaryAction={{
                label: 'Schimbă',
                onClick: onChangeDaily,
              }}
              onSaveLater={(id) => {
                onLaterDaily(id);
                onChangeDaily();
              }}
            />
          )}
        </section>

        {/* Quick Play Launchers + Saved for Later */}
        <section className="lg:col-span-5 space-y-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-white mb-3 px-1">
              Moduri rapide pentru diseară
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onOpenPlayMode('tabla')}
                className="col-span-2 min-h-[88px] rounded-2xl border border-[#E11D48]/50 bg-gradient-to-r from-[#2D0A19] via-[#1C0912] to-[#140A0D] hover:brightness-110 p-4 text-left flex items-center justify-between gap-4 active:scale-[0.98] transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
                    <Gamepad2 className="w-5 h-5 text-[#FDE68A]" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Traseul Pasiunii (Joc pe tablă)
                    </div>
                    <div className="text-xs text-rose-200/75 mt-0.5">
                      Zaruri, întrebări intime cu provocare în lanț & toate modurile aplicației
                    </div>
                  </div>
                </div>
                <span className="text-xs font-medium text-[#FDE68A] shrink-0">
                  Joacă →
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenPlayMode('kamasutra')}
                className="col-span-2 min-h-[86px] rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-r from-[#240B15] via-[#180A11] to-[#12090D] hover:brightness-110 p-4 text-left flex items-center justify-between gap-4 active:scale-[0.98] transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#E11D48]/15 border border-[#E11D48]/30 flex items-center justify-center shrink-0">
                    <Heart className="w-5 h-5 text-[#E11D48] fill-[#E11D48]/30" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Kamasutra ilustrat
                    </div>
                    <div className="text-xs text-rose-200/75 mt-0.5">
                      {KAMASUTRA_POSES.length} poziții cu scheme vizuale și sfaturi de interpretare
                    </div>
                  </div>
                </div>
                <span className="text-xs font-medium text-[#FDE68A] shrink-0">
                  Deschide →
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenPlayMode('deck')}
                className="min-h-[108px] rounded-2xl border border-white/10 bg-[#12090D] hover:bg-[#1B0D14] p-4 text-left flex flex-col justify-between active:scale-[0.98] transition-all"
              >
                <Flame className="w-5 h-5 text-[#E11D48]" />
                <div>
                  <div className="text-sm font-semibold text-white">
                    160+ Provocări
                  </div>
                  <div className="text-xs text-rose-200/65 mt-0.5">
                    10 categorii · 5 niveluri
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenPlayMode('ruleta')}
                className="min-h-[108px] rounded-2xl border border-white/10 bg-[#12090D] hover:bg-[#1B0D14] p-4 text-left flex flex-col justify-between active:scale-[0.98] transition-all"
              >
                <Dices className="w-5 h-5 text-[#D4AF37]" />
                <div>
                  <div className="text-sm font-semibold text-white">
                    Ruletă & Zaruri
                  </div>
                  <div className="text-xs text-rose-200/65 mt-0.5">
                    Acțiune, zonă, durată
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenPlayMode('comenzi')}
                className="min-h-[108px] rounded-2xl border border-white/10 bg-[#12090D] hover:bg-[#1B0D14] p-4 text-left flex flex-col justify-between active:scale-[0.98] transition-all"
              >
                <Crown className="w-5 h-5 text-[#FB7185]" />
                <div>
                  <div className="text-sm font-semibold text-white">
                    Tu comanzi
                  </div>
                  <div className="text-xs text-rose-200/65 mt-0.5">
                    Conduce o rundă sau seara
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenPlayMode('ai')}
                className="min-h-[108px] rounded-2xl border border-[#E11D48]/30 bg-gradient-to-br from-[#230913] to-[#12090D] hover:brightness-110 p-4 text-left flex flex-col justify-between active:scale-[0.98] transition-all"
              >
                <Sparkles className="w-5 h-5 text-[#FDE68A]" />
                <div>
                  <div className="text-sm font-semibold text-white">
                    Generator AI
                  </div>
                  <div className="text-xs text-rose-200/75 mt-0.5">
                    Scenarii infinite la cerere
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Saved for Later */}
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-lg font-semibold text-white">
                Păstrate pentru mai târziu
              </h3>
              <span className="font-mono-nums text-xs text-rose-200/60">
                {laterChallenges.length}
              </span>
            </div>

            {laterChallenges.length === 0 ? (
              <p className="text-xs text-rose-200/60 leading-relaxed">
                Când amâni o provocare cu „Mai târziu”, apare aici gata pentru momentul potrivit.
              </p>
            ) : (
              <div className="space-y-2.5">
                {laterChallenges.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 border-b border-white/10 last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => onResumeLater(item)}
                      className="text-left flex-1 min-h-[44px] flex flex-col justify-center"
                    >
                      <span className="text-sm font-medium text-white line-clamp-1">
                        {formatChallengeText(
                          item.title,
                          activePartner.name,
                          targetPartner.name,
                          activeGender,
                          targetGender
                        )}
                      </span>
                      <span className="text-xs text-rose-200/60">
                        Nivel {item.intensity}/5 · Apasă să o jucați
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveLater(item.id)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-rose-200/50 hover:text-rose-300"
                      aria-label="Elimină din listă"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
