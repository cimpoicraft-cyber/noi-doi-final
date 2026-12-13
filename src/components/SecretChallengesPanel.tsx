import React, {useEffect, useState} from 'react';
import {
  Ban,
  Bell,
  Check,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Send,
  Settings,
  Sparkles,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {formatChallengeText} from '../data/challenges';
import {SECRET_CHALLENGE_PRESETS} from '../data/couponsAndRewards';
import {inferPartnerGender, isPromptCompatibleWithTargetGender} from '../lib/gender';
import {
  AppNotificationPermission,
  getNotificationSettingsGuide,
  getNotificationSupportInfo,
  showAppNotification,
} from '../lib/notifications';
import {getEffectiveMaxIntensity} from '../lib/storage';
import {AppState, IntensityLevel, SecretChallenge} from '../types';
import {NotificationPermissionModal} from './NotificationPermissionModal';

interface Props {
  state: AppState;
  onCreateSecret: (secret: Omit<SecretChallenge, 'id' | 'createdAt' | 'status'>) => void;
  onRespondSecret: (
    id: string,
    action: 'accepted' | 'later' | 'dismissed',
    presetId?: string
  ) => void;
  onOpenNotificationSettings?: () => void;
  onEnableNotifications?: () => void;
}

export const SecretChallengesPanel: React.FC<Props> = ({
  state,
  onCreateSecret,
  onRespondSecret,
  onOpenNotificationSettings,
  onEnableNotifications,
}) => {
  const effectiveMax = getEffectiveMaxIntensity(state);
  const [fromIdx, setFromIdx] = useState<0 | 1>(state.activePartnerIndex);
  const toIdx: 0 | 1 = fromIdx === 0 ? 1 : 0;
  const sender = state.partners[fromIdx];
  const receiver = state.partners[toIdx];
  const senderGender = inferPartnerGender(sender, fromIdx, state.partners);
  const receiverGender = inferPartnerGender(receiver, toIdx, state.partners);

  const availablePresets = SECRET_CHALLENGE_PRESETS.filter(
    (p) =>
      !state.dismissedIds.includes(p.id) &&
      p.intensity <= effectiveMax &&
      isPromptCompatibleWithTargetGender(
        `${p.title} ${p.description}`,
        receiverGender,
        senderGender
      )
  );

  const [mode, setMode] = useState<'preset' | 'custom'>('preset');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    availablePresets[0]?.id ?? ''
  );
  const [customTeaser, setCustomTeaser] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customIntensity, setCustomIntensity] = useState<IntensityLevel>(
    Math.min(3, effectiveMax) as IntensityLevel
  );
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [sentFlash, setSentFlash] = useState('');
  const [notifPerm, setNotifPerm] = useState<AppNotificationPermission>(
    () => getNotificationSupportInfo().permission
  );
  const [notifBusy, setNotifBusy] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState('');
  const [permissionModalOpen, setPermissionModalOpen] = useState(false);

  useEffect(() => {
    const refreshPerm = () => {
      const next = getNotificationSupportInfo().permission;
      setNotifPerm(next);
      if (next === 'granted') {
        onEnableNotifications?.();
      }
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') refreshPerm();
    };
    window.addEventListener('focus', refreshPerm);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('focus', refreshPerm);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [onEnableNotifications]);

  const activeSecrets = state.secretChallenges.filter(
    (s) => s.status === 'pending' || s.status === 'later'
  );
  const acceptedSecrets = state.secretChallenges.filter(
    (s) => s.status === 'accepted'
  );

  const handleRequestNotifications = async () => {
    if (notifBusy) return;
    if (notifPerm === 'granted' && state.settings.notificationsEnabled !== false) {
      onEnableNotifications?.();
      setNotifBusy(true);
      try {
        const sent = await showAppNotification(
          'Noi Doi · Test notificări',
          'Alertele funcționează corect pe acest dispozitiv!',
          'noi-doi-test',
          {
            prefs: state.settings.notifications,
            notifType: 'secretChallenges',
            url: '/?tab=maimult&sub=secrete',
            ignoreQuietHours: true,
          }
        );
        setNotifFeedback(
          sent
            ? 'Alertele sunt active! Am trimis o notificare de test.'
            : 'Permisiunea este activă, dar sistemul de operare a ascuns notificarea (verifică Nu Deranja).'
        );
      } finally {
        setNotifBusy(false);
      }
      return;
    }

    setPermissionModalOpen(true);
  };

  const triggerPreviewNotification = (teaser: string, receiverName: string) => {
    if (notifPerm === 'granted' && state.settings.notificationsEnabled !== false) {
      void showAppNotification(
        `Noi Doi · Mesaj secret pentru ${receiverName}`,
        teaser,
        `secret-${Date.now()}`,
        {
          prefs: state.settings.notifications,
          notifType: 'secretChallenges',
          url: '/?tab=maimult&sub=secrete',
        }
      );
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'preset') {
      const preset =
        availablePresets.find((p) => p.id === selectedPresetId) ??
        availablePresets[0];
      if (!preset) return;
      const teaser = formatChallengeText(
        preset.teaserMessage,
        sender.name,
        receiver.name,
        senderGender,
        receiverGender
      );
      onCreateSecret({
        fromPartnerIndex: fromIdx,
        toPartnerIndex: toIdx,
        teaserMessage: teaser,
        title: formatChallengeText(
          preset.title,
          sender.name,
          receiver.name,
          senderGender,
          receiverGender
        ),
        description: formatChallengeText(
          preset.description,
          sender.name,
          receiver.name,
          senderGender,
          receiverGender
        ),
        intensity: preset.intensity,
        presetId: preset.id,
      });
      triggerPreviewNotification(teaser, receiver.name);
      setSentFlash(`Provocare secretă trimisă pentru ${receiver.name}!`);
      setTimeout(() => setSentFlash(''), 3000);
      return;
    }

    if (!customTitle.trim() || !customDesc.trim()) return;
    const teaser =
      customTeaser.trim() || `Diseară am o surpriză fierbinte pentru tine, ${receiver.name}.`;
    const clampedIntensity = Math.min(effectiveMax, customIntensity) as IntensityLevel;
    onCreateSecret({
      fromPartnerIndex: fromIdx,
      toPartnerIndex: toIdx,
      teaserMessage: teaser,
      title: customTitle.trim(),
      description: customDesc.trim(),
      intensity: clampedIntensity,
    });
    triggerPreviewNotification(teaser, receiver.name);
    setCustomTeaser('');
    setCustomTitle('');
    setCustomDesc('');
    setSentFlash(`Provocare secretă trimisă pentru ${receiver.name}!`);
    setTimeout(() => setSentFlash(''), 3000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Send Secret Challenge */}
      <form
        onSubmit={handleSend}
        className="lg:col-span-6 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Trimite o provocare secretă
            </h2>
            <p className="text-xs text-rose-200/70 mt-1">
              Partenerul vede doar mesajul obraznic până alege să deschidă surpriza.
            </p>
          </div>
          <button
            type="button"
            disabled={notifBusy}
            onClick={handleRequestNotifications}
            className={`min-h-[40px] px-3 rounded-xl border text-[11px] font-medium flex items-center gap-1.5 shrink-0 transition-colors ${
              notifPerm === 'granted'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : notifPerm === 'denied'
                  ? 'border-rose-500/40 bg-rose-950/50 text-rose-200'
                  : 'border-[#D4AF37]/35 bg-[#1B0C12] text-[#FDE68A]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>
              {notifBusy
                ? 'Se verifică...'
                : notifPerm === 'granted'
                  ? 'Alerte active ✓'
                  : notifPerm === 'denied'
                    ? 'Alerte blocate'
                    : 'Activează alerte'}
            </span>
          </button>
        </div>

        {notifFeedback && (
          <div
            className={`rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed space-y-2 ${
              notifPerm === 'granted'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
            }`}
          >
            <p>{notifFeedback}</p>
            {notifPerm !== 'granted' && (
              <div className="flex flex-wrap gap-2">
                {onOpenNotificationSettings && (
                  <button
                    type="button"
                    onClick={onOpenNotificationSettings}
                    className="min-h-[34px] px-3 rounded-lg bg-[#D4AF37] text-[#070507] text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Settings className="w-3 h-3" />
                    <span>Deschide Setări notificări</span>
                  </button>
                )}
                {getNotificationSupportInfo().inIframe &&
                  typeof window !== 'undefined' && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] px-3 rounded-lg border border-white/20 bg-white/10 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Deschide în browser</span>
                    </a>
                  )}
              </div>
            )}
            {notifPerm === 'denied' && (
              <ul className="space-y-0.5 text-[11px] text-amber-100/80 pt-1">
                {getNotificationSettingsGuide(getNotificationSupportInfo()).steps.map(
                  (step) => (
                    <li key={step}>{step}</li>
                  )
                )}
              </ul>
            )}
          </div>
        )}

        {/* Who sends */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0A0608] border border-white/10">
          {([0, 1] as const).map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setFromIdx(idx)}
              className={`min-h-[44px] rounded-xl text-xs font-medium transition-colors ${
                fromIdx === idx
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/70 hover:text-white'
              }`}
            >
              Trimite {state.partners[idx].name}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#D4AF37]">
          Destinatar: <strong>{receiver.name}</strong> · Limită maximă: Nivel{' '}
          {effectiveMax}/5 ({INTENSITY_LABELS[effectiveMax]?.name})
        </p>

        {/* Preset vs Custom */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0A0608] border border-white/10">
          <button
            type="button"
            onClick={() => setMode('preset')}
            className={`min-h-[40px] rounded-xl text-xs font-medium transition-colors ${
              mode === 'preset'
                ? 'bg-white/15 text-white'
                : 'text-rose-200/65 hover:text-white'
            }`}
          >
            Alege din listă ({availablePresets.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`min-h-[40px] rounded-xl text-xs font-medium transition-colors ${
              mode === 'custom'
                ? 'bg-white/15 text-white'
                : 'text-rose-200/65 hover:text-white'
            }`}
          >
            Scrie una personalizată
          </button>
        </div>

        {mode === 'preset' ? (
          <div className="space-y-3">
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {availablePresets.map((preset) => {
                const selected = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`w-full text-left rounded-2xl border p-3.5 transition-all ${
                      selected
                        ? 'border-[#E11D48] bg-[#240B15]'
                        : 'border-white/10 bg-[#0B0608] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#D4AF37]">
                      <span>Notificare: „{preset.teaserMessage}”</span>
                      <span className="font-mono-nums shrink-0">
                        {preset.intensity}/5
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {formatChallengeText(
                        preset.title,
                        sender.name,
                        receiver.name,
                        senderGender,
                        receiverGender
                      )}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-rose-200/70 mb-1">
                Mesaj obraznic de notificare (vizibil imediat)
              </label>
              <input
                type="text"
                value={customTeaser}
                onChange={(e) => setCustomTeaser(e.target.value)}
                placeholder="Ex: Diseară, fără haine în dormitor"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div>
              <label className="block text-xs text-rose-200/70 mb-1">
                Titlul provocării ascunse
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Ex: 15 minute fără să folosești mâinile"
                required
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div>
              <label className="block text-xs text-rose-200/70 mb-1">
                Ce trebuie să facă {receiver.name}
              </label>
              <textarea
                rows={3}
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                placeholder="Descrie exact ce ai pregătit pentru diseară..."
                required
                className="w-full rounded-xl border border-white/15 bg-[#0A0608] p-3 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div>
              <span className="block text-xs text-rose-200/70 mb-1.5">
                Intensitate (maxim {effectiveMax}/5)
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => {
                  const locked = lvl > effectiveMax;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={locked}
                      onClick={() => setCustomIntensity(lvl)}
                      className={`min-h-[44px] rounded-xl font-mono-nums text-sm font-semibold transition-colors ${
                        locked
                          ? 'bg-white/[0.03] text-white/20 cursor-not-allowed'
                          : customIntensity === lvl
                            ? 'bg-[#E11D48] text-white'
                            : 'bg-[#1D0C14] text-rose-100/80'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {sentFlash && (
          <p className="text-xs font-medium text-[#FDE68A]">{sentFlash}</p>
        )}

        <button
          type="submit"
          className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98] transition-all"
        >
          <Send className="w-4 h-4" />
          <span>Ascunde și trimite către {receiver.name}</span>
        </button>
      </form>

      {/* Inbox of Secret Challenges */}
      <div className="lg:col-span-6 space-y-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-xl font-semibold text-white">
            Mesaje secrete primite ({activeSecrets.length})
          </h3>
        </div>

        {activeSecrets.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-7 text-center space-y-2">
            <Lock className="w-7 h-7 text-[#D4AF37] mx-auto opacity-80" />
            <p className="text-sm text-rose-100/80">
              Nu aveți provocări secrete nedesfăcute acum. Trimite una ca să crești tensiunea peste zi!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeSecrets.map((sec) => {
              const fromP = state.partners[sec.fromPartnerIndex];
              const toP = state.partners[sec.toPartnerIndex];
              const revealed = Boolean(revealedIds[sec.id]);
              return (
                <article
                  key={sec.id}
                  className="rounded-3xl border border-[#D4AF37]/30 bg-[#12090D] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-rose-200/70">
                    <span>
                      De la <strong className="text-white">{fromP.name}</strong>{' '}
                      pentru <strong className="text-[#FDE68A]">{toP.name}</strong>
                      {sec.status === 'later' ? ' · Amânată' : ''}
                    </span>
                    <span className="font-mono-nums text-[#D4AF37]">
                      Nivel {sec.intensity}/5
                    </span>
                  </div>

                  <p className="text-base font-display font-semibold text-[#FDE68A]">
                    „{sec.teaserMessage}”
                  </p>

                  {!revealed ? (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({...prev, [sec.id]: true}))
                      }
                      className="w-full min-h-[48px] rounded-2xl border border-[#E11D48]/40 bg-[#240B15] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#320F1D] transition-colors"
                    >
                      <Eye className="w-4 h-4 text-[#E11D48]" />
                      <span>Sunt {toP.name} · Deschide provocarea secretă</span>
                    </button>
                  ) : (
                    <div className="space-y-3 pt-2 border-t border-white/10">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-white text-base">
                          {sec.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((prev) => ({
                              ...prev,
                              [sec.id]: false,
                            }))
                          }
                          className="min-h-[36px] px-2 text-xs text-rose-200/60 flex items-center gap-1"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Ascunde</span>
                        </button>
                      </div>
                      <p className="text-sm text-rose-50/90 leading-relaxed">
                        {sec.description}
                      </p>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onRespondSecret(sec.id, 'accepted')}
                          className="flex-1 min-h-[46px] rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-1.5 px-3"
                        >
                          <Check className="w-4 h-4" />
                          <span>Accept (+15 pct)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondSecret(sec.id, 'later')}
                          className="min-h-[46px] rounded-xl border border-white/15 bg-white/5 text-rose-100 text-xs font-medium px-3.5 flex items-center gap-1.5"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Altă dată</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRespondSecret(sec.id, 'dismissed', sec.presetId)
                          }
                          className="min-h-[46px] rounded-xl border border-white/10 bg-white/[0.03] text-rose-300/75 text-xs font-medium px-3 flex items-center gap-1.5"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Nu e pentru mine</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {acceptedSecrets.length > 0 && (
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-2.5">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>Provocări secrete acceptate pentru diseară</span>
            </h4>
            <div className="divide-y divide-white/10">
              {acceptedSecrets.slice(0, 5).map((s) => (
                <div key={s.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">{s.title}</p>
                    <p className="text-xs text-rose-200/70 mt-0.5">{s.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRespondSecret(s.id, 'dismissed')}
                    className="min-h-[40px] px-2.5 rounded-lg bg-white/5 text-[11px] text-rose-200/75 shrink-0"
                  >
                    Gata
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <NotificationPermissionModal
        open={permissionModalOpen}
        onClose={() => {
          setPermissionModalOpen(false);
          setNotifPerm(getNotificationSupportInfo().permission);
        }}
        onSetNotificationsEnabled={(enabled) => {
          if (enabled) onEnableNotifications?.();
        }}
        pairCode={state.sync.pairCode}
        partnerSlot={state.sync.partnerSlot}
        syncEnabled={state.sync.enabled}
        partnerName={state.partners[state.sync.partnerSlot === 0 ? 1 : 0].name}
        partnerPushSub={
          state.pushSubs?.[state.sync.partnerSlot === 0 ? 'p2' : 'p1']
        }
        notificationPrefs={state.settings.notifications}
        onStatusSynced={(status) => {
          setNotifPerm(getNotificationSupportInfo().permission);
          setNotifFeedback(status.feedback);
        }}
      />
    </div>
  );
};
