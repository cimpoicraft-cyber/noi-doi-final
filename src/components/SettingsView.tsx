import React, {useState} from 'react';
import {
  EyeOff,
  Fingerprint,
  Lock,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {getDeviceClientId} from '../lib/coupleSync';
import {
  getGenderRoleLabel,
  inferGenderFromNameOnly,
  inferPartnerGender,
} from '../lib/gender';
import {getEffectiveMaxIntensity, normalizeNotificationPreferences} from '../lib/storage';
import {AppSettings, AppState, IntensityLevel, PartnerProfile} from '../types';
import {NotificationSetupCard} from './NotificationSetupCard';
import {PWAInstallButton} from './PWAInstallButton';

interface Props {
  state: AppState;
  authReady?: boolean;
  firebaseSignedIn?: boolean;
  onUpdatePartner: (idx: 0 | 1, patch: Partial<PartnerProfile>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetDismissed: () => void;
  onResetAll: () => void;
  onOpenSecuritySync?: () => void;
  onDisableNotifications?: () => Promise<void> | void;
}

export const SettingsView: React.FC<Props> = ({
  state,
  authReady = true,
  firebaseSignedIn = false,
  onUpdatePartner,
  onUpdateSettings,
  onResetDismissed,
  onResetAll,
  onOpenSecuritySync,
  onDisableNotifications,
}) => {
  const [wipeStep, setWipeStep] = useState<0 | 1 | 2>(0);
  const [pinInput, setPinInput] = useState(state.settings.pinCode);
  const [pinSavedMsg, setPinSavedMsg] = useState('');

  const effectiveMax = getEffectiveMaxIntensity(state);
  const myDeviceId = getDeviceClientId();
  const myKey: 'p1' | 'p2' = state.sync.partnerSlot === 0 ? 'p1' : 'p2';
  const partnerKey: 'p1' | 'p2' = state.sync.partnerSlot === 0 ? 'p2' : 'p1';
  const partnerExtraKey: 'p1Extra' | 'p2Extra' =
    state.sync.partnerSlot === 0 ? 'p2Extra' : 'p1Extra';
  const slotCollision = Boolean(
    state.sync.enabled &&
      state.sync.pairCode &&
      state.slotDevices?.[myKey] &&
      state.slotDevices[myKey] !== myDeviceId
  );

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length !== 4) {
      setPinSavedMsg('PIN-ul trebuie să aibă exact 4 cifre.');
      return;
    }
    onUpdateSettings({pinCode: cleaned, pinEnabled: true});
    setPinSavedMsg('Codul PIN a fost activat.');
    setTimeout(() => setPinSavedMsg(''), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Phone Notifications Setup */}
      <NotificationSetupCard
        notificationsEnabled={state.settings.notificationsEnabled !== false}
        onSetNotificationsEnabled={(enabled) =>
          onUpdateSettings({notificationsEnabled: enabled})
        }
        onDisableNotifications={onDisableNotifications}
        notificationPrefs={normalizeNotificationPreferences(
          state.settings.notifications
        )}
        onUpdateNotificationPrefs={(patch) =>
          onUpdateSettings({
            notifications: {
              ...normalizeNotificationPreferences(state.settings.notifications),
              ...patch,
            },
          })
        }
        onOpenSecuritySync={onOpenSecuritySync}
        pairCode={state.sync.pairCode}
        partnerSlot={state.sync.partnerSlot}
        syncEnabled={state.sync.enabled}
        authReady={authReady}
        firebaseSignedIn={firebaseSignedIn}
        myPushSub={state.pushSubs?.[myKey]}
        partnerPushSub={
          state.sync.enabled && state.sync.pairCode
            ? state.pushSubs?.[partnerKey] || state.pushSubs?.[partnerExtraKey]
            : undefined
        }
        slotCollision={slotCollision}
        partnerName={state.partners[state.sync.partnerSlot === 0 ? 1 : 0].name}
      />

      {/* Partners & Intensity */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {([0, 1] as const).map((idx) => {
          const p = state.partners[idx];
          const detectedGender = inferPartnerGender(p, idx, state.partners);
          return (
            <div
              key={idx}
              className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-white">
                  Partener {idx + 1}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePartner(idx, {
                      gender: detectedGender === 'female' ? 'male' : 'female',
                    })
                  }
                  title="Detectat automat după nume — apasă pentru a schimba manual"
                  className={`min-h-[34px] rounded-xl px-3 text-xs font-semibold border transition-colors ${
                    detectedGender === 'female'
                      ? 'border-[#E11D48]/50 bg-[#E11D48]/15 text-rose-200'
                      : 'border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#FDE68A]'
                  }`}
                >
                  {getGenderRoleLabel(detectedGender)}
                </button>
              </div>

              <div>
                <label className="block text-xs text-rose-200/70 mb-1">
                  Nume (sexul se detectează automat după nume)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={p.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    const inferred = inferGenderFromNameOnly(nextName);
                    onUpdatePartner(idx, {
                      name: nextName,
                      gender: inferred ?? undefined,
                    });
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-rose-200/70">Nivel maxim acceptat</span>
                  <span className="text-[#D4AF37] font-medium">
                    {p.maxIntensity}/5 — {INTENSITY_LABELS[p.maxIntensity]?.name}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onUpdatePartner(idx, {maxIntensity: lvl})}
                      className={`min-h-[44px] rounded-xl font-mono-nums text-sm font-semibold transition-colors ${
                        p.maxIntensity === lvl
                          ? 'bg-[#E11D48] text-white'
                          : 'bg-[#1D0C14] text-rose-100/80'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-rose-200/70 mb-1">
                  Preferințe pentru generatorul AI
                </label>
                <input
                  type="text"
                  value={p.preferences}
                  onChange={(e) =>
                    onUpdatePartner(idx, {preferences: e.target.value})
                  }
                  placeholder="Ex: oral, dominare, dirty talk, lenjerie..."
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
                />
              </div>
            </div>
          );
        })}
      </section>

      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#180A10] px-4 py-3 text-xs text-[#FDE68A]">
        Regula cuplului: aplicația folosește automat nivelul mai mic dintre voi doi — acum{' '}
        <strong>
          Nivel {effectiveMax}/5 ({INTENSITY_LABELS[effectiveMax]?.name})
        </strong>
        .
      </div>

      {/* Security & Disguise & Safeword */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#E11D48]" />
            <h3 className="font-display text-lg font-semibold text-white">
              Protecție PIN & Amprentă
            </h3>
          </div>

          <form onSubmit={handleSavePin} className="flex gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="4 cifre"
              className="flex-1 min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm font-mono-nums tracking-widest text-white focus:outline-none focus:border-[#E11D48]"
            />
            <button
              type="submit"
              className="min-h-[46px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold shrink-0"
            >
              Setează PIN
            </button>
          </form>

          {pinSavedMsg && (
            <p className="text-xs text-[#FDE68A]">{pinSavedMsg}</p>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-sm text-rose-100/85">Cere PIN la deschidere</span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({pinEnabled: !state.settings.pinEnabled})
              }
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                state.settings.pinEnabled
                  ? 'bg-[#E11D48] text-white'
                  : 'bg-white/10 text-rose-200/70'
              }`}
            >
              {state.settings.pinEnabled ? 'Activ' : 'Inactiv'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-rose-100/85 flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-[#D4AF37]" />
              <span>Deblocare biometrică</span>
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  biometricEnabled: !state.settings.biometricEnabled,
                })
              }
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                state.settings.biometricEnabled
                  ? 'bg-[#D4AF37] text-[#070507]'
                  : 'bg-white/10 text-rose-200/70'
              }`}
            >
              {state.settings.biometricEnabled ? 'Activ' : 'Inactiv'}
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#E11D48]" />
            <h3 className="font-display text-lg font-semibold text-white">
              Safeword & Ascundere rapidă
            </h3>
          </div>

          <div>
            <label className="block text-xs text-rose-200/70 mb-1">
              Cuvânt de oprire imediată (Safeword)
            </label>
            <input
              type="text"
              value={state.settings.safeword}
              onChange={(e) =>
                onUpdateSettings({safeword: e.target.value.toUpperCase()})
              }
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm font-semibold tracking-wider text-white focus:outline-none focus:border-[#E11D48]"
            />
          </div>

          <div className="pt-1 space-y-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({disguiseMode: true})}
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <EyeOff className="w-4 h-4" />
              <span>Activează ecranul de ascundere (Notițe Rapide)</span>
            </button>
            <p className="text-[11px] text-rose-200/60 leading-relaxed">
              În modul ascuns, aplicația arată ca o agendă banală. Apasă de 3 ori rapid pe titlul „Notițe Rapide” pentru a reveni.
            </p>
          </div>
        </div>
      </section>

      {/* PWA Install & Data Management */}
      <section className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Aplicație pe telefon, Backup & Sincronizare
            </h3>
            <p className="text-xs text-rose-200/65 mt-0.5">
              Provocările, pozițiile Kamasutra, cupoanele, scenariile, chestionarul și poveștile salvate funcționează offline.
            </p>
          </div>
          <div className="sm:w-56">
            <PWAInstallButton />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-white/10">
          {onOpenSecuritySync && (
            <button
              type="button"
              onClick={onOpenSecuritySync}
              className="min-h-[44px] px-4 rounded-xl border border-[#D4AF37]/40 bg-[#1B1208] text-xs font-semibold text-[#FDE68A]"
            >
              Sincronizare 2 telefoane & Backup criptat →
            </button>
          )}

          <button
            type="button"
            onClick={onResetDismissed}
            className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-rose-100 flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              Restaurează provocările ascunse ({state.dismissedIds.length})
            </span>
          </button>

          {wipeStep === 0 && (
            <button
              type="button"
              onClick={() => setWipeStep(1)}
              className="min-h-[44px] px-4 rounded-xl border border-rose-500/30 bg-rose-950/30 text-xs font-medium text-rose-300 flex items-center gap-2"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Ștergere rapidă a tuturor datelor</span>
            </button>
          )}

          {wipeStep === 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setWipeStep(2)}
                className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Confirmarea 1/2 · Continuă ștergerea
              </button>
              <button
                type="button"
                onClick={() => setWipeStep(0)}
                className="min-h-[44px] px-3 rounded-xl bg-white/10 text-xs text-white"
              >
                Anulează
              </button>
            </div>
          )}

          {wipeStep === 2 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setWipeStep(0);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold"
              >
                Confirmarea 2/2 · ȘTERGE DEFINITIV TOT
              </button>
              <button
                type="button"
                onClick={() => setWipeStep(0)}
                className="min-h-[44px] px-3 rounded-xl bg-white/10 text-xs text-white"
              >
                Renunță
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
