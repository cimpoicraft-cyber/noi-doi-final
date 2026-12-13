import React, {useEffect, useState} from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ExternalLink,
  Link2,
  RefreshCw,
  Settings,
  Smartphone,
  X,
} from 'lucide-react';
import {
  getNotificationSettingsGuide,
  getNotificationSupportInfo,
  NotificationSupportInfo,
  requestAppNotifications,
  sendPartnerWebPush,
  showAppNotification,
  syncWebPushSubscription,
} from '../lib/notifications';
import {DEFAULT_NOTIFICATION_PREFERENCES} from '../lib/storage';
import {NotificationPreferences, PushSubscriptionData} from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSetNotificationsEnabled: (enabled: boolean) => void;
  pairCode?: string;
  partnerSlot?: 0 | 1;
  syncEnabled?: boolean;
  partnerName?: string;
  partnerPushSub?: PushSubscriptionData | null;
  notificationPrefs?: NotificationPreferences;
  onPushSubscribed?: (sub: PushSubscriptionData) => void;
  onStatusSynced?: (status: {
    pushReady: boolean;
    pushError: string;
    feedback: string;
    tone: 'success' | 'warn';
  }) => void;
  onOpenSecuritySync?: () => void;
}

type ModalStep = 'prompt' | 'settings' | 'result';

export const NotificationPermissionModal: React.FC<Props> = ({
  open,
  onClose,
  onSetNotificationsEnabled,
  pairCode = '',
  partnerSlot = 0,
  syncEnabled = false,
  partnerName = '',
  partnerPushSub = null,
  notificationPrefs,
  onPushSubscribed,
  onStatusSynced,
  onOpenSecuritySync,
}) => {
  const [support, setSupport] = useState<NotificationSupportInfo>(() =>
    getNotificationSupportInfo()
  );
  const [step, setStep] = useState<ModalStep>('prompt');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [pushReady, setPushReady] = useState<boolean | null>(null);

  const effectivePrefs = notificationPrefs || DEFAULT_NOTIFICATION_PREFERENCES;

  useEffect(() => {
    if (!open) return;
    const current = getNotificationSupportInfo();
    setSupport(current);
    setStep('prompt');
    setBusy(false);
    setMessage('');
    setPushReady(null);
  }, [open]);

  const finishWithPushRegistration = async (forceRenew: boolean) => {
    onSetNotificationsEnabled(true);
    window.dispatchEvent(new CustomEvent('noi-doi-notif-activated'));
    const syncRes = await syncWebPushSubscription(
      pairCode,
      partnerSlot,
      forceRenew,
      effectivePrefs
    );

    if (syncRes.ok && syncRes.subscription) {
      onPushSubscribed?.(syncRes.subscription);
      const pushRes = await sendPartnerWebPush({
        pairCode,
        targetSlot: partnerSlot,
        partnerSubscription: syncRes.subscription,
        title: 'Noi Doi · Notificările sunt active',
        body: 'Vei primi alerte pe telefon chiar și cu ecranul închis.',
        tag: `noi-doi-ready-${Date.now()}`,
        url: '/?tab=setari',
        notifType: 'partnerActivity',
        isTest: true,
      });

      if (pushRes.sent > 0) {
        const msg =
          'Notificările și conexiunea Push în fundal sunt activate! Am trimis o notificare de confirmare pe telefon.';
        setPushReady(true);
        setMessage(msg);
        setStep('result');
        onStatusSynced?.({
          pushReady: true,
          pushError: '',
          feedback: msg,
          tone: 'success',
        });
        return;
      }

      await showAppNotification(
        'Noi Doi · Notificări activate',
        'Permisiunea pe telefon este activă.',
        `noi-doi-local-${Date.now()}`,
        {
          prefs: effectivePrefs,
          notifType: 'partnerActivity',
          url: '/?tab=setari',
          ignoreQuietHours: true,
        }
      );
      const errDetail =
        pushRes.errors[0] ||
        'Serverul nu a confirmat încă livrarea Push în fundal.';
      setPushReady(true);
      setMessage(
        `Permisiunea telefonului este activă (${errDetail}). Poți reîncerca testul din Setări.`
      );
      setStep('result');
      onStatusSynced?.({
        pushReady: true,
        pushError: '',
        feedback: `Permisiunea este activă, dar Push prin server a raportat: ${errDetail}`,
        tone: 'warn',
      });
      return;
    }

    const reason =
      syncRes.reason || 'Telefonul nu a finalizat înregistrarea Push în fundal.';
    setPushReady(false);
    setMessage(
      `Permisiunea a fost acordată, dar conexiunea Push în fundal nu s-a putut porni încă (${reason}).`
    );
    setStep('result');
    onStatusSynced?.({
      pushReady: false,
      pushError: reason,
      feedback: reason,
      tone: 'warn',
    });
  };

  // Auto-detect when user toggles notification permission in browser / phone settings and comes back
  useEffect(() => {
    if (!open || step !== 'settings') return;
    const recheckOnReturn = () => {
      const next = getNotificationSupportInfo();
      setSupport(next);
      if (next.permission === 'granted') {
        setBusy(true);
        void finishWithPushRegistration(true).finally(() => setBusy(false));
      }
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') recheckOnReturn();
    };
    window.addEventListener('focus', recheckOnReturn);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('focus', recheckOnReturn);
      document.removeEventListener('visibilitychange', onVis);
    };
  });

  if (!open) return null;

  const handleAllowClick = () => {
    if (busy) return;
    const current = getNotificationSupportInfo();
    setSupport(current);

    if (
      current.inIframe ||
      (current.isIOS && !current.isStandalone) ||
      !current.supported ||
      !current.pushSupported
    ) {
      setMessage(
        current.inIframe
          ? 'Previzualizarea blochează activarea directă. Deschide aplicația direct în browser pentru a apărea fereastra sistemului.'
          : current.isIOS && !current.isStandalone
            ? 'Adaugă aplicația pe ecranul principal, apoi deschide-o de acolo și activează notificările.'
            : 'Browserul curent nu suportă notificări push în fundal.'
      );
      setStep('settings');
      return;
    }

    if (current.permission === 'denied') {
      setMessage(
        'Notificările sunt blocate în setările acestui telefon/browser. Urmează pașii de mai jos ca să le pornești — imediat ce revii, se activează automat.'
      );
      setStep('settings');
      return;
    }

    if (current.permission === 'granted') {
      setBusy(true);
      void finishWithPushRegistration(true).finally(() => setBusy(false));
      return;
    }

    // permission === 'default': call Notification.requestPermission inside user click gesture
    setBusy(true);
    void requestAppNotifications()
      .then(async (res) => {
        const updated = getNotificationSupportInfo();
        setSupport(updated);
        if (res.permission === 'granted') {
          await finishWithPushRegistration(true);
        } else if (res.permission === 'denied' || res.needsSystemSettings) {
          setMessage(res.message);
          setStep('settings');
        } else {
          setMessage(
            res.message ||
              'Cererea a fost ignorată. Poți apăsa din nou «Permite» când ești pregătit.'
          );
        }
      })
      .finally(() => setBusy(false));
  };

  const handleRecheckNow = async () => {
    if (busy) return;
    const next = getNotificationSupportInfo();
    setSupport(next);
    if (next.permission === 'granted') {
      setBusy(true);
      try {
        await finishWithPushRegistration(true);
      } finally {
        setBusy(false);
      }
      return;
    }
    if (next.permission === 'default' && !next.inIframe) {
      handleAllowClick();
      return;
    }
    setMessage(
      'Browserul încă raportează notificările blocate. Comută „Notificări → Permite” din setările browserului/telefonului, apoi apasă din nou.'
    );
  };

  const guide = getNotificationSettingsGuide(support);
  const hasPairing = Boolean(syncEnabled && pairCode);
  const partnerReady = Boolean(partnerPushSub?.endpoint);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#D4AF37]/40 bg-[#12090D] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                step === 'result' && pushReady
                  ? 'bg-emerald-500/15 border-emerald-500/40'
                  : step === 'settings'
                    ? 'bg-amber-500/15 border-amber-500/40'
                    : 'bg-[#2A0E19] border-[#E11D48]/40'
              }`}
            >
              {step === 'result' && pushReady ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-300" />
              ) : step === 'settings' ? (
                <Settings className="w-6 h-6 text-[#FDE68A]" />
              ) : (
                <Bell className="w-6 h-6 text-[#FDE68A]" />
              )}
            </div>
            <div>
              <h2
                id="notif-modal-title"
                className="font-display text-xl font-semibold text-white leading-tight"
              >
                {step === 'prompt'
                  ? 'Activezi notificările push?'
                  : step === 'settings'
                    ? 'Activează din setările telefonului'
                    : pushReady
                      ? 'Notificări activate!'
                      : 'Permisiune acordată'}
              </h2>
              <p className="text-xs text-rose-200/70 mt-0.5">
                {effectivePrefs.discreetMode
                  ? `Mod discret activ (${effectivePrefs.discreetAlias || 'Noi Doi'})`
                  : 'Noi Doi · Alerte pe telefon în fundal'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="p-2 rounded-xl text-rose-200/70 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'prompt' && (
          <div className="space-y-4">
            <p className="text-sm text-rose-100/85 leading-relaxed">
              Vei primi alerte push pe telefon chiar și când aplicația este închisă sau ecranul e blocat: pentru{' '}
              <strong className="text-white">
                provocări secrete, cupoane, provocarea zilei, seri din calendar, momente speciale
              </strong>{' '}
              și mesaje de la partener.
            </p>

            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3 text-xs text-rose-200/80 leading-relaxed">
              Pe ecranul blocat apar doar texte discrete și neutre — detaliile reale se văd numai după deschiderea aplicației și introducerea PIN-ului.
            </div>

            {support.isIOS && !support.isStandalone && (
              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100 leading-relaxed">
                Adaugă aplicația pe ecranul principal, apoi deschide-o de acolo și activează notificările.
              </div>
            )}

            {support.permission === 'denied' && (
              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100 leading-relaxed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span>
                  Momentan browserul le are blocate; dacă apeși «Permite», îți arătăm exact pașii de reactivare din setările telefonului.
                </span>
              </div>
            )}

            {message && (
              <p className="text-xs text-[#FDE68A] leading-relaxed">{message}</p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={handleAllowClick}
                className="flex-1 min-h-[48px] px-5 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg transition-colors disabled:opacity-60"
              >
                <Bell className="w-4 h-4" />
                <span>{busy ? 'Se activează...' : 'Permite'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="min-h-[48px] px-5 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 text-rose-100 text-sm font-medium"
              >
                Nu acum
              </button>
            </div>
          </div>
        )}

        {step === 'settings' && (
          <div className="space-y-4">
            {message && (
              <p className="text-xs text-[#FDE68A] leading-relaxed">{message}</p>
            )}

            <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0A0608] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[#FDE68A]">
                {guide.headline}
              </div>
              <ul className="space-y-1.5 text-xs text-rose-100/85 leading-relaxed">
                {guide.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
                {support.isAndroid && (
                  <li className="text-rose-200/75">
                    Pentru ecran închis: Setări telefon → Aplicații → Chrome / Noi Doi → Baterie →{' '}
                    <strong className="text-white">Nerestricționat</strong>.
                  </li>
                )}
              </ul>
            </div>

            {!support.inIframe && (
              <p className="text-[11px] text-rose-200/65 leading-relaxed">
                Din motive de securitate Android/iOS, aplicațiile nu pot modifica singure o permisiune deja blocată; imediat ce o pornești din setări și revii aici, continuăm automat.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              {support.inIframe && typeof window !== 'undefined' ? (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[46px] px-4 rounded-2xl bg-[#E11D48] text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Deschide direct în browser</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRecheckNow}
                  className="flex-1 min-h-[46px] px-4 rounded-2xl bg-[#D4AF37] text-[#070507] text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>
                    {busy ? 'Se verifică...' : 'Am permis în setări · Verifică'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-4 rounded-2xl border border-white/15 bg-white/5 text-xs font-medium text-rose-100"
              >
                Închide
              </button>
            </div>
          </div>
        )}

        {step === 'result' && (
          <div className="space-y-4">
            <p className="text-sm text-rose-100/90 leading-relaxed">{message}</p>

            {(!hasPairing || !partnerReady) && (
              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-100 leading-relaxed space-y-2">
                <div className="flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-[#FDE68A] shrink-0 mt-0.5" />
                  <span>
                    {!hasPairing
                      ? 'Ca să primești alerte de la partener, asociați ambele telefoane cu același cod din Sincronizare.'
                      : `${partnerName || 'Partenerul'} trebuie să apese și el «Activează notificările → Permite» pe telefonul lui.`}
                  </span>
                </div>
                {!hasPairing && onOpenSecuritySync && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSecuritySync();
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Deschide Sincronizare 2 telefoane</span>
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] text-white text-sm font-semibold"
            >
              Gata
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
