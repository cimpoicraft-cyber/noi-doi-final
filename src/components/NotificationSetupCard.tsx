import React, {useEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CalendarClock,
  CheckCircle2,
  EyeOff,
  ExternalLink,
  Link2,
  Moon,
  RefreshCw,
  Settings,
  Shield,
  Smartphone,
} from 'lucide-react';
import {
  DISCREET_NOTIFICATION_ALIASES,
  getNotificationSettingsGuide,
  getNotificationSupportInfo,
  NotificationSupportInfo,
  sendPartnerWebPush,
  showAppNotification,
  syncWebPushSubscription,
} from '../lib/notifications';
import {DEFAULT_NOTIFICATION_PREFERENCES} from '../lib/storage';
import {
  NotificationPreferences,
  NotificationTypeKey,
  PushSubscriptionData,
} from '../types';
import {NotificationPermissionModal} from './NotificationPermissionModal';

interface Props {
  notificationsEnabled: boolean;
  onSetNotificationsEnabled: (enabled: boolean) => void;
  onDisableNotifications?: () => Promise<void> | void;
  notificationPrefs?: NotificationPreferences;
  onUpdateNotificationPrefs?: (patch: Partial<NotificationPreferences>) => void;
  compact?: boolean;
  onOpenAppSettings?: () => void;
  onOpenSecuritySync?: () => void;
  pairCode?: string;
  partnerSlot?: 0 | 1;
  syncEnabled?: boolean;
  authReady?: boolean;
  firebaseSignedIn?: boolean;
  myPushSub?: PushSubscriptionData | null;
  partnerPushSub?: PushSubscriptionData | null;
  slotCollision?: boolean;
  partnerName?: string;
  onPushSubscribed?: (sub: PushSubscriptionData) => void;
}

const NOTIFICATION_TYPE_META: Array<{
  key: NotificationTypeKey;
  label: string;
  hint: string;
}> = [
  {
    key: 'secretChallenges',
    label: 'Provocare secretă primită',
    hint: 'Alertă instant când partenerul îți trimite o provocare secretă.',
  },
  {
    key: 'dailyChallenge',
    label: 'Provocarea zilei',
    hint: 'Memento zilnic la ora aleasă de tine, chiar și cu aplicația închisă.',
  },
  {
    key: 'eveningCountdown',
    label: 'Countdown de seară',
    hint: 'Notificare la ora setată pentru numărătoarea inversă a serii.',
  },
  {
    key: 'coupons',
    label: 'Cupoane primite sau răscumpărate',
    hint: 'Alerte instant când primești un cupon nou sau unul este revendicat.',
  },
  {
    key: 'calendar',
    label: 'Seară planificată în Calendar',
    hint: 'Memento înainte de ora planificată în Calendarul intimității.',
  },
  {
    key: 'specialDates',
    label: 'Momente speciale',
    hint: 'Aniversări, zile de naștere, Valentine’s Day, Dragobete.',
  },
  {
    key: 'afterCheckIn',
    label: 'Memento check-in după seară',
    hint: 'Îndemn discret să notați impresiile după o seară planificată.',
  },
  {
    key: 'dailyRoulette',
    label: 'Ruleta zilei (dimineața)',
    hint: 'Mesaj neutru dimineața cu opțiunile zilei, votate discret.',
  },
  {
    key: 'vacationTeaser',
    label: 'Teaser de vacanță',
    hint: 'Indiciu sau provocare zilnică înainte de plecare și pachetul deblocat.',
  },
  {
    key: 'partnerActivity',
    label: 'Mesaje și activitate partener',
    hint: 'Mesaje în chatul criptat, tablă de joc, seif privat, geniu și fantezii.',
  },
];

export const NotificationSetupCard: React.FC<Props> = ({
  notificationsEnabled,
  onSetNotificationsEnabled,
  onDisableNotifications,
  notificationPrefs,
  onUpdateNotificationPrefs,
  compact = false,
  onOpenAppSettings,
  onOpenSecuritySync,
  pairCode = '',
  partnerSlot = 0,
  syncEnabled = false,
  authReady = true,
  firebaseSignedIn = true,
  myPushSub = null,
  partnerPushSub = null,
  slotCollision = false,
  partnerName = '',
  onPushSubscribed,
}) => {
  const [support, setSupport] = useState<NotificationSupportInfo>(() =>
    getNotificationSupportInfo()
  );
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackTone, setFeedbackTone] = useState<'success' | 'warn'>('warn');
  const [showGuide, setShowGuide] = useState(false);
  const [permissionModalOpen, setPermissionModalOpen] = useState(false);
  const [pushReady, setPushReady] = useState<boolean | null>(null);
  const [pushError, setPushError] = useState('');

  const prefs = notificationPrefs || DEFAULT_NOTIFICATION_PREFERENCES;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const onPushSubscribedRef = useRef(onPushSubscribed);
  onPushSubscribedRef.current = onPushSubscribed;

  const updateType = (key: NotificationTypeKey, value: boolean) => {
    if (!onUpdateNotificationPrefs) return;
    onUpdateNotificationPrefs({
      types: {
        ...prefs.types,
        [key]: value,
      },
    });
  };

  const registerAndBroadcastPush = async (
    forceRenew = false
  ): Promise<{
    sub: PushSubscriptionData | null;
    reason?: string;
  }> => {
    const syncRes = await syncWebPushSubscription(
      pairCode,
      partnerSlot,
      forceRenew,
      prefsRef.current
    );
    if (syncRes.ok && syncRes.subscription) {
      setPushReady(true);
      setPushError('');
      onPushSubscribedRef.current?.(syncRes.subscription);
      window.dispatchEvent(
        new CustomEvent('noi-doi-push-sub', {detail: syncRes.subscription})
      );
      return {sub: syncRes.subscription};
    }
    setPushReady(false);
    setPushError(
      syncRes.reason || 'Subscripția Push nu a putut fi înregistrată.'
    );
    return {sub: null, reason: syncRes.reason};
  };

  useEffect(() => {
    if (support.permission === 'granted' && notificationsEnabled) {
      syncWebPushSubscription(pairCode, partnerSlot, false, prefsRef.current)
        .then((res) => {
          setPushReady(res.ok);
          setPushError(
            res.ok ? '' : res.reason || 'Push în fundal neconectat.'
          );
          if (res.ok && res.subscription) {
            onPushSubscribedRef.current?.(res.subscription);
          }
        })
        .catch(() => {
          setPushReady(false);
          setPushError('Nu s-a putut verifica conexiunea Push în fundal.');
        });
    } else if (!notificationsEnabled) {
      setPushReady(false);
    }
  }, [support.permission, notificationsEnabled, pairCode, partnerSlot]);

  useEffect(() => {
    const syncPermission = () => {
      const next = getNotificationSupportInfo();
      setSupport((prev) => {
        if (prev.permission !== 'granted' && next.permission === 'granted') {
          onSetNotificationsEnabled(true);
          setShowGuide(false);
          setFeedbackTone('warn');
          setFeedback(
            'Permisiunea a fost activată! Configurăm notificările în fundal...'
          );
          window.dispatchEvent(new CustomEvent('noi-doi-notif-activated'));
          void syncWebPushSubscription(
            pairCode,
            partnerSlot,
            false,
            prefsRef.current
          ).then(
            async (res) => {
              setPushReady(res.ok);
              setPushError(res.ok ? '' : res.reason || '');
              if (res.ok && res.subscription) {
                onPushSubscribedRef.current?.(res.subscription);
                const pushed = await sendPartnerWebPush({
                  pairCode,
                  targetSlot: partnerSlot,
                  partnerSubscription: res.subscription,
                  title: 'Noi Doi · Notificările sunt active',
                  body: 'Vei primi pe telefon alerte și când aplicația este închisă.',
                  tag: 'noi-doi-activated',
                  url: '/?tab=setari',
                  notifType: 'partnerActivity',
                  isTest: true,
                });
                if (pushed.sent > 0) {
                  setFeedbackTone('success');
                  setFeedback(
                    'Notificările Push în fundal sunt active! Am trimis notificarea de confirmare pe telefon.'
                  );
                  return;
                }
              }
              await showAppNotification(
                'Noi Doi · Notificările sunt active',
                'Vei primi pe telefon alerte pentru orice face partenerul.',
                'noi-doi-activated',
                {
                  prefs: prefsRef.current,
                  notifType: 'partnerActivity',
                  url: '/?tab=setari',
                  ignoreQuietHours: true,
                }
              );
              setFeedbackTone('warn');
              setFeedback(
                res.reason
                  ? `Permisiunea locală este activă, dar Push în fundal necesită atenție (${res.reason}).`
                  : 'Permisiunea locală este activă. Apasă «Reînnoiește conexiunea Push» dacă nu a apărut alerta.'
              );
            }
          );
        }
        return next;
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncPermission();
      }
    };

    window.addEventListener('focus', syncPermission);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', syncPermission);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [onSetNotificationsEnabled, pairCode, partnerSlot]);

  const sendLiveTestNotification = async (
    sub: PushSubscriptionData | null,
    pushReason?: string
  ) => {
    let pushErrDetail = '';
    let pushExpired = false;
    if (sub) {
      let pushRes = await sendPartnerWebPush({
        pairCode,
        targetSlot: partnerSlot,
        partnerSubscription: sub,
        title: 'Noi Doi · Test notificări active',
        body: 'Merge perfect! Vei primi alerte pe telefon chiar și cu ecranul închis.',
        tag: `noi-doi-test-${Date.now()}`,
        url: '/?tab=setari',
        notifType: 'partnerActivity',
        isTest: true,
      });
      if (
        pushRes.sent === 0 &&
        (pushRes.vapidMismatch || pushRes.expired > 0 || pushRes.failed > 0)
      ) {
        const renewed = await registerAndBroadcastPush(true);
        if (renewed.sub) {
          pushRes = await sendPartnerWebPush({
            pairCode,
            targetSlot: partnerSlot,
            partnerSubscription: renewed.sub,
            title: 'Noi Doi · Test notificări active',
            body: 'Merge perfect! Vei primi alerte pe telefon chiar și cu ecranul închis.',
            tag: `noi-doi-test-${Date.now()}`,
            url: '/?tab=setari',
            notifType: 'partnerActivity',
            isTest: true,
          });
        }
      }
      if (pushRes.sent > 0) {
        setFeedbackTone('success');
        setFeedback(
          'Notificarea Push prin server a fost trimisă! Verifică bara de notificări a telefonului.'
        );
        return;
      }
      if (pushRes.expired > 0) {
        pushExpired = true;
      }
      if (pushRes.errors.length > 0) {
        pushErrDetail = pushRes.errors[0];
      }
    }

    const localSent = await showAppNotification(
      'Noi Doi · Verificare locală',
      'Alerta locală funcționează, dar verificăm Push-ul în fundal.',
      `noi-doi-test-${Date.now()}`,
      {
        prefs,
        notifType: 'partnerActivity',
        url: '/?tab=setari',
        ignoreQuietHours: true,
      }
    );
    setFeedbackTone('warn');
    const detail =
      pushReason ||
      pushErrDetail ||
      (pushExpired
        ? 'subscripția telefonului a expirat pe server'
        : 'serverul nu a confirmat livrarea Push în fundal');
    if (localSent) {
      setFeedback(
        `Alerta locală a apărut, dar Push-ul în fundal prin server NU a fost livrat (${detail}). Apasă «Reînnoiește conexiunea Push» sau reîncarcă pagina.`
      );
    } else {
      setFeedback(
        `Nici alerta locală, nici Push-ul în fundal nu au apărut (${detail}). Verifică modul Nu Deranja și setările de notificări ale telefonului.`
      );
    }
  };

  const handleForceRenewPush = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const {sub, reason} = await registerAndBroadcastPush(true);
      await sendLiveTestNotification(sub, reason);
    } finally {
      setBusy(false);
    }
  };

  const handleDisableClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (onDisableNotifications) {
        await onDisableNotifications();
      } else {
        onSetNotificationsEnabled(false);
      }
      setPushReady(false);
      setFeedbackTone('warn');
      setFeedback(
        'Notificările push au fost oprite și token-ul acestui telefon a fost șters.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleTestPartnerPush = async () => {
    if (busy || !pairCode) return;
    if (authReady && !firebaseSignedIn) {
      setFeedbackTone('warn');
      setFeedback(
        'Contul nu este autentificat pe acest telefon. Deschide «Sincronizare 2 telefoane» și reconectează contul.'
      );
      return;
    }
    setBusy(true);
    try {
      const targetSlot: 0 | 1 = partnerSlot === 0 ? 1 : 0;
      const res = await sendPartnerWebPush({
        pairCode,
        targetSlot,
        partnerSubscription: partnerPushSub,
        title: 'Noi Doi · Test de la partener',
        body: 'Notificările dintre telefoane funcționează perfect!',
        tag: `noi-doi-partner-test-${Date.now()}`,
        url: '/?tab=acasa',
        notifType: 'partnerActivity',
        isTest: false,
      });
      if (res.sent > 0) {
        setFeedbackTone(res.usedFallback ? 'warn' : 'success');
        setFeedback(
          res.usedFallback
            ? `Alertă trimisă, dar ambii folosiți același rol (Slot ${partnerSlot + 1})! Deschide Sincronizare și mută unul dintre telefoane pe celălalt partener.`
            : `Alertă Push trimisă prin server către ${partnerName || 'partener'}!`
        );
      } else if (res.vapidMismatch) {
        await registerAndBroadcastPush(true);
        setFeedbackTone('warn');
        setFeedback(
          'Cheia Push a serverului s-a reînnoit. Partenerul trebuie să deschidă aplicația o dată și să apese «Reînnoiește conexiunea Push».'
        );
      } else if (res.expired > 0 && res.sent === 0) {
        setFeedbackTone('warn');
        setFeedback(
          `Conexiunea Push a lui ${partnerName || 'partener'} a expirat. Deschide aplicația pe telefonul lui și apasă «Reînnoiește conexiunea Push».`
        );
      } else if (res.totalTargets === 0) {
        setFeedbackTone('warn');
        setFeedback(
          `${partnerName || 'Partenerul'} nu are încă notificările Push activate (sau are ore liniștite active).`
        );
      } else {
        setFeedbackTone('warn');
        setFeedback(
          `Nu am putut livra notificarea către ${partnerName || 'partener'}${res.errors.length ? ` (${res.errors[0]})` : ''}.`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleActivateClick = async () => {
    if (busy) return;

    const current = getNotificationSupportInfo();
    setSupport(current);

    if (
      current.permission !== 'granted' ||
      !notificationsEnabled ||
      pushReady === false
    ) {
      setPermissionModalOpen(true);
      return;
    }

    setBusy(true);
    try {
      const {sub, reason} = await registerAndBroadcastPush(false);
      await sendLiveTestNotification(sub, reason);
    } finally {
      setBusy(false);
    }
  };

  const handleRecheckPermission = async () => {
    const next = getNotificationSupportInfo();
    setSupport(next);
    if (next.permission === 'granted') {
      onSetNotificationsEnabled(true);
      setShowGuide(false);
      window.dispatchEvent(new CustomEvent('noi-doi-notif-activated'));
      setBusy(true);
      try {
        const {sub, reason} = await registerAndBroadcastPush(true);
        await sendLiveTestNotification(sub, reason);
      } finally {
        setBusy(false);
      }
    } else if (next.permission === 'denied') {
      setShowGuide(true);
      setFeedbackTone('warn');
      setFeedback(
        'Browserul încă raportează „Blocate”. Asigură-te că ai comutat Notificări pe Permite din setările telefonului/site-ului, apoi apasă din nou.'
      );
    } else {
      setPermissionModalOpen(true);
    }
  };

  const isPermissionGranted =
    support.permission === 'granted' && notificationsEnabled;
  const hasPairing = Boolean(syncEnabled && pairCode);
  const needsAuth = Boolean(hasPairing && authReady && !firebaseSignedIn);
  const needsPairing = !hasPairing;
  const isPartnerReady = Boolean(partnerPushSub?.endpoint);
  const isLocalPushRegistered =
    pushReady === true || (pushReady === null && Boolean(myPushSub?.endpoint));
  const isPushDisconnected = isPermissionGranted && pushReady === false;
  const isEndToEndReady =
    isPermissionGranted &&
    isLocalPushRegistered &&
    hasPairing &&
    !needsAuth &&
    !slotCollision &&
    isPartnerReady;
  const guide = getNotificationSettingsGuide(support);
  const canTestPartner = Boolean(pairCode && syncEnabled && firebaseSignedIn);
  const iosNeedsHomeScreen = support.isIOS && !support.isStandalone;

  const statusLabel: 'Activate' | 'Dezactivate' | 'Blocate' =
    support.permission === 'denied'
      ? 'Blocate'
      : isPermissionGranted && isLocalPushRegistered
        ? 'Activate'
        : 'Dezactivate';

  const diagnosticAlert = (() => {
    if (!isPermissionGranted || isPushDisconnected) return null;
    if (slotCollision) {
      return `Ambele telefoane sunt setate pe același rol (Slot ${partnerSlot + 1}). Schimbă rolul unui telefon în Sincronizare ca notificările să ajungă corect.`;
    }
    if (needsAuth) {
      return 'Sincronizarea cu cloud-ul este deconectată pe acest telefon. Autentifică-te în «Sincronizare 2 telefoane» ca notificările între voi să funcționeze.';
    }
    if (needsPairing) {
      return 'Notificările locale sunt permise, dar cele două telefoane NU sunt asociate printr-un cod de cameră. Deschide «Sincronizare 2 telefoane» pentru a le lega.';
    }
    if (!isPartnerReady) {
      return `Telefonul tău este gata, dar ${partnerName || 'partenerul'} nu a activat încă notificările pe telefonul lui. Deschide aplicația pe telefonul lui și apasă «Activează notificările».`;
    }
    return null;
  })();

  const permissionModal = (
    <NotificationPermissionModal
      open={permissionModalOpen}
      onClose={() => {
        setPermissionModalOpen(false);
        setSupport(getNotificationSupportInfo());
      }}
      onSetNotificationsEnabled={onSetNotificationsEnabled}
      pairCode={pairCode}
      partnerSlot={partnerSlot}
      syncEnabled={syncEnabled}
      partnerName={partnerName}
      partnerPushSub={partnerPushSub}
      notificationPrefs={prefs}
      onPushSubscribed={onPushSubscribed}
      onOpenSecuritySync={onOpenSecuritySync}
      onStatusSynced={(status) => {
        setSupport(getNotificationSupportInfo());
        setPushReady(status.pushReady);
        setPushError(status.pushError);
        setFeedback(status.feedback);
        setFeedbackTone(status.tone);
        setShowGuide(false);
      }}
    />
  );

  if (compact) {
    return (
      <>
        <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#190D12] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#2A0E19] border border-[#E11D48]/35 flex items-center justify-center shrink-0">
                {slotCollision || isPushDisconnected ? (
                  <AlertTriangle className="w-5 h-5 text-amber-300" />
                ) : (
                  <Bell className="w-5 h-5 text-[#FDE68A]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">
                  {iosNeedsHomeScreen
                    ? 'Instalează aplicația pentru notificări pe iPhone'
                    : isPushDisconnected
                      ? 'Push în fundal neconectat pe acest telefon'
                      : slotCollision
                        ? 'Atenție: ambele telefoane folosesc același rol'
                        : needsAuth
                          ? 'Reconectează contul pentru sincronizare și alerte'
                          : isEndToEndReady
                            ? 'Notificările între telefoane sunt active'
                            : isPermissionGranted && hasPairing && !isPartnerReady
                              ? `Așteptăm activarea pe telefonul lui ${partnerName || 'partener'}`
                              : support.permission === 'denied'
                                ? 'Notificările sunt blocate în setările browserului'
                                : 'Primește notificări push pe telefon'}
                </div>
                <p className="text-xs text-rose-200/75 mt-0.5 leading-relaxed">
                  {iosNeedsHomeScreen
                    ? 'Adaugă aplicația pe ecranul principal, apoi deschide-o de acolo și activează notificările.'
                    : isPushDisconnected
                      ? pushError ||
                        'Permisiunea există, dar telefonul nu este încă înregistrat pentru notificări când aplicația e închisă.'
                      : diagnosticAlert
                        ? diagnosticAlert
                        : isEndToEndReady
                          ? `Push activ (Slot ${partnerSlot + 1}) · ${partnerName || 'Partener'}: Push conectat`
                          : 'Activează notificările push discrete ca să primești alerte chiar și când aplicația este închisă.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={busy}
                onClick={handleActivateClick}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
                  isPushDisconnected
                    ? 'bg-amber-500 text-[#070507]'
                    : isEndToEndReady
                      ? 'bg-emerald-600/25 border border-emerald-500/40 text-emerald-100'
                      : isPermissionGranted
                        ? 'bg-white/10 border border-white/20 text-white'
                        : 'bg-[#E11D48] text-white'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>
                  {busy
                    ? 'Se verifică...'
                    : isPushDisconnected
                      ? 'Reconectează Push în fundal'
                      : isPermissionGranted
                        ? 'Test pe telefonul meu'
                        : 'Activează notificările'}
                </span>
              </button>

              {canTestPartner && isPermissionGranted && !slotCollision && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleTestPartnerPush}
                  className="min-h-[42px] px-3.5 rounded-xl border border-[#D4AF37]/40 bg-[#23150B] text-xs font-semibold text-[#FDE68A] flex items-center gap-1.5"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Trimite test partenerului</span>
                </button>
              )}

              {onOpenSecuritySync && (needsPairing || needsAuth || slotCollision) && (
                <button
                  type="button"
                  onClick={onOpenSecuritySync}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Sincronizare</span>
                </button>
              )}

              {onOpenAppSettings && (
                <button
                  type="button"
                  onClick={onOpenAppSettings}
                  className="min-h-[42px] px-3.5 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-rose-100 flex items-center gap-1.5"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Setări</span>
                </button>
              )}
            </div>
          </div>

          {feedback && (
            <p
              className={`text-xs leading-relaxed ${
                feedbackTone === 'success' ? 'text-emerald-200' : 'text-[#FDE68A]'
              }`}
            >
              {feedback}
            </p>
          )}

          {(showGuide || support.permission === 'denied') && (
            <div className="rounded-xl border border-amber-500/35 bg-[#12090B] p-3 space-y-2 text-xs text-amber-100/90">
              <div className="font-semibold text-[#FDE68A]">{guide.headline}</div>
              <ul className="space-y-1 text-rose-100/80 leading-relaxed">
                {guide.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleRecheckPermission}
                  className="min-h-[38px] px-3 rounded-lg bg-[#D4AF37] text-[#070507] text-xs font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reverifică permisiunea</span>
                </button>
                {support.inIframe && typeof window !== 'undefined' && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3 rounded-lg border border-white/20 bg-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Deschide direct în browser</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
        {permissionModal}
      </>
    );
  }

  return (
    <>
      <section className="rounded-3xl border border-[#D4AF37]/30 bg-[#12090D] p-5 space-y-5">
        {/* Header + Status */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-[#E11D48]" />
              <h2 className="font-display text-xl font-semibold text-white">
                Notificări
              </h2>
            </div>
            <p className="text-xs text-rose-200/75 leading-relaxed">
              Notificări push reale și discrete pe telefon, chiar și când aplicația este închisă sau ecranul e blocat.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              data-testid="notif-status-badge"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                statusLabel === 'Activate'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : statusLabel === 'Blocate'
                    ? 'border-rose-500/45 bg-rose-950/50 text-rose-200'
                    : 'border-amber-500/35 bg-amber-500/10 text-[#FDE68A]'
              }`}
            >
              {statusLabel === 'Activate' ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : statusLabel === 'Blocate' ? (
                <BellOff className="w-3.5 h-3.5" />
              ) : (
                <Bell className="w-3.5 h-3.5" />
              )}
              <span>Stare: {statusLabel}</span>
            </span>
          </div>
        </div>

        {/* Summary chips */}
        <div className="flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-lg border border-white/10 bg-[#0A0608] px-2.5 py-1 text-rose-200/80">
            Browser / Telefon:{' '}
            <strong className="text-white">
              {support.permission === 'granted'
                ? 'Permisă'
                : support.permission === 'denied'
                  ? 'Blocată'
                  : support.permission === 'unsupported'
                    ? 'Nesuportată'
                    : 'Neactivată'}
            </strong>
          </span>
          <span className="rounded-lg border border-white/10 bg-[#0A0608] px-2.5 py-1 text-rose-200/80">
            Push în fundal:{' '}
            <strong className={pushReady ? 'text-emerald-300' : 'text-[#FDE68A]'}>
              {notificationsEnabled
                ? pushReady
                  ? 'Conectat'
                  : pushReady === false
                    ? 'Deconectat'
                    : 'Se verifică...'
                : 'Oprit'}
            </strong>
          </span>
          <span className="rounded-lg border border-white/10 bg-[#0A0608] px-2.5 py-1 text-rose-200/80">
            Sincronizare:{' '}
            <strong
              className={
                hasPairing && !needsAuth && !slotCollision
                  ? 'text-emerald-300'
                  : 'text-amber-300'
              }
            >
              {needsAuth
                ? 'Sesiune expirată'
                : !hasPairing
                  ? 'Neasociat'
                  : slotCollision
                    ? `Conflict Slot ${partnerSlot + 1}`
                    : `Cameră ${pairCode} · Slot ${partnerSlot + 1}`}
            </strong>
          </span>
          {hasPairing && (
            <span className="rounded-lg border border-white/10 bg-[#0A0608] px-2.5 py-1 text-rose-200/80">
              {partnerName || 'Partener'}:{' '}
              <strong className={isPartnerReady ? 'text-emerald-300' : 'text-amber-300'}>
                {isPartnerReady ? 'Push activ' : 'neînregistrat'}
              </strong>
            </span>
          )}
        </div>

        {/* iPhone Home Screen instruction */}
        {iosNeedsHomeScreen && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 leading-relaxed">
            <strong>iPhone / iPad:</strong> Adaugă aplicația pe ecranul principal, apoi deschide-o de acolo și activează notificările.
          </div>
        )}

        {((isPushDisconnected && pushError) || diagnosticAlert) && (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <span>{isPushDisconnected && pushError ? pushError : diagnosticAlert}</span>
            {onOpenSecuritySync && (needsPairing || needsAuth || slotCollision) && (
              <button
                type="button"
                onClick={onOpenSecuritySync}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold shrink-0 flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Deschide Sincronizarea</span>
              </button>
            )}
          </div>
        )}

        {/* Primary CTA + Disable Toggle */}
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={handleActivateClick}
            className={`min-h-[48px] px-5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.99] ${
              isPushDisconnected
                ? 'bg-amber-500 text-[#070507] shadow-lg'
                : isEndToEndReady
                  ? 'border border-emerald-500/40 bg-emerald-950/35 text-emerald-100 hover:bg-emerald-950/55'
                  : isPermissionGranted
                    ? 'border border-white/20 bg-white/10 text-white hover:bg-white/15'
                    : 'bg-[#E11D48] hover:bg-[#BE123C] text-white shadow-lg'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>
              {busy
                ? 'Se configurează...'
                : isPushDisconnected
                  ? 'Reconectează Push în fundal'
                  : isPermissionGranted
                    ? 'Trimite notificare de test'
                    : 'Activează notificările'}
            </span>
          </button>

          {notificationsEnabled && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDisableClick}
              className="min-h-[48px] px-4 rounded-2xl border border-rose-500/35 bg-rose-950/30 hover:bg-rose-950/50 text-xs font-semibold text-rose-200 flex items-center gap-2"
            >
              <BellOff className="w-4 h-4" />
              <span>Dezactivează notificările</span>
            </button>
          )}

          {canTestPartner && isPermissionGranted && (
            <button
              type="button"
              disabled={busy}
              onClick={handleTestPartnerPush}
              className="min-h-[48px] px-4 rounded-2xl border border-[#D4AF37]/45 bg-[#23150B] text-xs font-semibold text-[#FDE68A] flex items-center gap-2"
            >
              <Smartphone className="w-4 h-4" />
              <span>Trimite test către {partnerName || 'partener'}</span>
            </button>
          )}

          {isPermissionGranted && (
            <button
              type="button"
              disabled={busy}
              onClick={handleForceRenewPush}
              className="min-h-[48px] px-4 rounded-2xl border border-white/15 bg-white/5 text-xs font-semibold text-rose-100 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Reînnoiește Push</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="min-h-[48px] px-4 rounded-2xl border border-white/15 bg-[#0A0608] text-xs font-medium text-rose-100/90 flex items-center gap-1.5"
          >
            <Settings className="w-4 h-4 text-[#D4AF37]" />
            <span>
              {showGuide ? 'Ascunde ghidul' : 'Setări telefon / baterie'}
            </span>
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs leading-relaxed ${
              feedbackTone === 'success'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
            }`}
          >
            {feedback}
          </div>
        )}

        {(showGuide ||
          support.permission === 'denied' ||
          support.permission === 'unsupported' ||
          support.inIframe) && (
          <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0A0608] p-4 space-y-3">
            <div className="text-xs font-semibold text-[#FDE68A]">
              {guide.headline}
            </div>
            <ul className="space-y-1.5 text-xs text-rose-100/80 leading-relaxed">
              {guide.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
              <li>
                Pe Android (pentru ecran închis): Setări telefon → Aplicații → Chrome (sau Noi Doi) → Baterie → <strong>Nerestricționat</strong>.
              </li>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleRecheckPermission}
                className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reverifică permisiunea acum</span>
              </button>

              {support.inIframe && typeof window !== 'undefined' && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Deschide aplicația direct în browser</span>
                </a>
              )}
            </div>
          </div>
        )}

        {/* Discretion & Lock-Screen Privacy Controls */}
        {onUpdateNotificationPrefs && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-white/10">
            {/* Discreet Mode */}
            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4 text-[#D4AF37]" />
                    <h3 className="text-sm font-semibold text-white">
                      Notificări discrete (pe ecran blocat)
                    </h3>
                  </div>
                  <p className="text-[11px] text-rose-200/70 mt-1 leading-relaxed">
                    Titlul și textul rămân neutre (fără detalii intime sau nume de provocări). Conținutul se vede doar după introducerea PIN-ului.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNotificationPrefs({discreetMode: !prefs.discreetMode})
                  }
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                    prefs.discreetMode
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-white/10 text-rose-200/75'
                  }`}
                >
                  {prefs.discreetMode ? 'Activ' : 'Dezactivat'}
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-rose-200/75">
                  Nume afișat pe notificare
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {DISCREET_NOTIFICATION_ALIASES.map((alias) => (
                    <button
                      key={alias}
                      type="button"
                      onClick={() =>
                        onUpdateNotificationPrefs({discreetAlias: alias})
                      }
                      className={`min-h-[38px] px-2.5 rounded-xl text-xs font-medium transition-colors ${
                        prefs.discreetAlias === alias
                          ? 'bg-[#D4AF37] text-[#070507] font-semibold'
                          : 'bg-[#170C12] border border-white/10 text-rose-100/85 hover:bg-white/10'
                      }`}
                    >
                      {alias}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={32}
                  value={prefs.discreetAlias}
                  onChange={(e) =>
                    onUpdateNotificationPrefs({discreetAlias: e.target.value})
                  }
                  placeholder="Sau scrie alt nume discret (ex: Notițe)..."
                  className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#12090D] px-3 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-rose-200/75">
                  Iconiță pe ecranul blocat
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNotificationPrefs({discreetIcon: 'notes'})
                    }
                    className={`min-h-[42px] px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                      prefs.discreetIcon === 'notes'
                        ? 'bg-[#D4AF37] text-[#070507] font-semibold'
                        : 'bg-[#170C12] border border-white/10 text-rose-100/85'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Iconiță discretă</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNotificationPrefs({discreetIcon: 'brand'})
                    }
                    className={`min-h-[42px] px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                      prefs.discreetIcon === 'brand'
                        ? 'bg-[#E11D48] text-white font-semibold'
                        : 'bg-[#170C12] border border-white/10 text-rose-100/85'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Logo Noi Doi</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Quiet Hours & Scheduled Times */}
            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Moon className="w-4 h-4 text-[#D4AF37]" />
                    <h3 className="text-sm font-semibold text-white">
                      Ore liniștite
                    </h3>
                  </div>
                  <p className="text-[11px] text-rose-200/70 mt-1 leading-relaxed">
                    În acest interval nu primești nicio notificare push pe telefon.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNotificationPrefs({
                      quietHoursEnabled: !prefs.quietHoursEnabled,
                    })
                  }
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                    prefs.quietHoursEnabled
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-white/10 text-rose-200/75'
                  }`}
                >
                  {prefs.quietHoursEnabled ? 'Active' : 'Oprite'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-rose-200/75 mb-1">
                    De la ora
                  </label>
                  <input
                    type="time"
                    value={prefs.quietStart}
                    onChange={(e) =>
                      onUpdateNotificationPrefs({quietStart: e.target.value})
                    }
                    className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#12090D] px-3 text-xs font-mono-nums text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-rose-200/75 mb-1">
                    Până la ora
                  </label>
                  <input
                    type="time"
                    value={prefs.quietEnd}
                    onChange={(e) =>
                      onUpdateNotificationPrefs({quietEnd: e.target.value})
                    }
                    className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#12090D] px-3 text-xs font-mono-nums text-white"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <CalendarClock className="w-4 h-4 text-[#D4AF37]" />
                  <span>Ore pentru notificările automate din backend</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-rose-200/70 mb-1">
                      Provocarea zilei
                    </label>
                    <input
                      type="time"
                      value={prefs.dailyChallengeTime}
                      onChange={(e) =>
                        onUpdateNotificationPrefs({
                          dailyChallengeTime: e.target.value,
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-white/15 bg-[#12090D] px-2.5 text-xs font-mono-nums text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-rose-200/70 mb-1">
                      Calendar (înainte)
                    </label>
                    <select
                      value={prefs.calendarLeadMinutes}
                      onChange={(e) =>
                        onUpdateNotificationPrefs({
                          calendarLeadMinutes: Number(e.target.value),
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-white/15 bg-[#12090D] px-2.5 text-xs text-white"
                    >
                      <option value={15}>Cu 15 min înainte</option>
                      <option value={30}>Cu 30 min înainte</option>
                      <option value={60}>Cu 1 oră înainte</option>
                      <option value={120}>Cu 2 ore înainte</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-rose-200/70 mb-1">
                      Check-in (după)
                    </label>
                    <select
                      value={prefs.checkInDelayMinutes}
                      onChange={(e) =>
                        onUpdateNotificationPrefs({
                          checkInDelayMinutes: Number(e.target.value),
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-white/15 bg-[#12090D] px-2.5 text-xs text-white"
                    >
                      <option value={60}>După 1 oră</option>
                      <option value={120}>După 2 ore</option>
                      <option value={720}>A doua zi (12h)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-rose-200/70 mb-1">
                      Ruleta zilei (dimineața)
                    </label>
                    <input
                      type="time"
                      value={prefs.dailyRouletteTime || '09:00'}
                      onChange={(e) =>
                        onUpdateNotificationPrefs({
                          dailyRouletteTime: e.target.value,
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-white/15 bg-[#12090D] px-2.5 text-xs font-mono-nums text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-rose-200/70 mb-1">
                      Teaser de vacanță
                    </label>
                    <input
                      type="time"
                      value={prefs.vacationTeaserTime || '09:30'}
                      onChange={(e) =>
                        onUpdateNotificationPrefs({
                          vacationTeaserTime: e.target.value,
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-white/15 bg-[#12090D] px-2.5 text-xs font-mono-nums text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Per-type Notification Switches */}
        {onUpdateNotificationPrefs && (
          <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              Tipuri de notificări
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {NOTIFICATION_TYPE_META.map((item) => {
                const active = prefs.types?.[item.key] !== false;
                return (
                  <div
                    key={item.key}
                    className="rounded-xl border border-white/10 bg-[#12090D] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">
                        {item.label}
                      </div>
                      <p className="text-[11px] text-rose-200/65 mt-0.5 leading-snug">
                        {item.hint}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateType(item.key, !active)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                        active
                          ? 'bg-[#E11D48] text-white'
                          : 'bg-white/10 text-rose-200/70'
                      }`}
                    >
                      {active ? 'Pornit' : 'Oprit'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
      {permissionModal}
    </>
  );
};
