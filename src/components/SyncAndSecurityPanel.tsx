import React, {useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  KeyRound,
  Link2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  createCoupleRoom,
  fetchRoomProfileSlotMeta,
  generatePairCode,
  getDeviceClientId,
  joinCoupleRoom,
  sanitizePairCode,
} from '../lib/coupleSync';
import {decryptAppBackup, encryptAppBackup} from '../lib/cryptoBackup';
import {
  signInAnonymouslySafe,
  signInWithGoogle,
  signOutFirebase,
} from '../lib/firebase';
import {AppState, SyncConfig} from '../types';
import {NotificationSetupCard} from './NotificationSetupCard';

interface Props {
  state: AppState;
  firebaseUser: User | null;
  authReady: boolean;
  syncError?: string;
  onUpdateSync: (patch: Partial<SyncConfig>) => void;
  onPushAllNow: (
    pairCode: string,
    mode?: 'create' | 'join' | 'manual',
    syncOverride?: Partial<SyncConfig>
  ) => Promise<void>;
  onResetPartnerSlot: () => Promise<void>;
  onRestoreBackup: (restoredState: AppState) => void;
  onQuickWipeAll: () => void;
  onSetNotificationsEnabled?: (enabled: boolean) => void;
  onOpenNotificationSettings?: () => void;
}

export const SyncAndSecurityPanel: React.FC<Props> = ({
  state,
  firebaseUser,
  authReady,
  syncError,
  onUpdateSync,
  onPushAllNow,
  onResetPartnerSlot,
  onRestoreBackup,
  onQuickWipeAll,
  onSetNotificationsEnabled,
  onOpenNotificationSettings,
}) => {
  // Firebase Auth & Pairing UI state
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [anonConsoleHint, setAnonConsoleHint] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState(state.sync.pairCode || '');
  const [syncStatusMsg, setSyncStatusMsg] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);

  // Encrypted Backup UI state
  const [exportPass, setExportPass] = useState('');
  const [exportMsg, setExportMsg] = useState('');
  const [importPass, setImportPass] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [importFileText, setImportFileText] = useState('');
  const [importFileName, setImportFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Double-confirmation wipe state (0 = idle, 1 = first click, 2 = final confirm)
  const [wipeStep, setWipeStep] = useState<0 | 1 | 2>(0);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    setAnonConsoleHint(false);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Eroare la conectare.';
      setAuthError(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    setAnonConsoleHint(false);
    try {
      await signInAnonymouslySafe();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as {code?: string}).code)
          : '';
      if (
        code.includes('admin-restricted-operation') ||
        code.includes('operation-not-allowed')
      ) {
        setAnonConsoleHint(true);
        setAuthError(
          'Autentificarea anonimă nu este încă activată în Firebase Console pentru acest proiect. O poți activa în 10 secunde sau folosește Google Sign-In.'
        );
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Eroare la conectarea anonimă.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreateRoom = async () => {
    setSyncBusy(true);
    setSyncStatusMsg('');
    try {
      const newCode = generatePairCode();
      await createCoupleRoom(
        newCode,
        state.partners[0].name,
        state.partners[1].name
      );
      const syncPatch: Partial<SyncConfig> = {
        pairCode: newCode,
        role: 'owner',
        partnerSlot: state.sync.partnerSlot,
        enabled: true,
        lastSyncedAt: new Date().toISOString(),
      };
      onUpdateSync(syncPatch);
      await onPushAllNow(newCode, 'create', syncPatch);
      setJoinCodeInput(newCode);
      setSyncStatusMsg(
        `Cameră creată cu codul ${newCode} și toate datele au fost urcate în cloud. Trimite codul partenerului!`
      );
    } catch (err) {
      setSyncStatusMsg(
        err instanceof Error ? err.message : 'Nu am putut crea camera.'
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizePairCode(joinCodeInput);
    if (cleaned.length < 4) {
      setSyncStatusMsg('Introdu un cod valid de minim 4 caractere.');
      return;
    }
    setSyncBusy(true);
    setSyncStatusMsg('');
    try {
      const res = await joinCoupleRoom(cleaned);
      const myDeviceId = getDeviceClientId();
      const meta = await fetchRoomProfileSlotMeta(res.pairCode);
      let assignedSlot: 0 | 1 = res.role === 'owner' ? 0 : 1;
      if (res.role === 'owner') {
        const p1Dev = meta?.slotDevices?.p1;
        const p2Dev = meta?.slotDevices?.p2;
        if (p2Dev === myDeviceId) {
          assignedSlot = 1;
        } else if (p1Dev && p1Dev !== myDeviceId) {
          assignedSlot = 1;
        } else if (!p1Dev && state.sync.partnerSlot === 1) {
          assignedSlot = 1;
        } else if (
          !p1Dev &&
          meta?.updatedByDevice &&
          meta.updatedByDevice !== myDeviceId
        ) {
          assignedSlot = 1;
        }
      }
      const syncPatch: Partial<SyncConfig> = {
        pairCode: res.pairCode,
        role: res.role,
        partnerSlot: assignedSlot,
        enabled: true,
        lastSyncedAt: new Date().toISOString(),
      };
      onUpdateSync(syncPatch);
      await onPushAllNow(res.pairCode, 'join', syncPatch);
      setSyncStatusMsg(
        `Conectat la camera ${res.pairCode} (${state.partners[assignedSlot].name} · Slot ${assignedSlot + 1}). Toate datele cuplului se sincronizează live!`
      );
    } catch (err) {
      setSyncStatusMsg(
        err instanceof Error ? err.message : 'Eroare la conectarea cu cod.'
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const handleCopyCode = () => {
    if (!state.sync.pairCode) return;
    navigator.clipboard?.writeText(state.sync.pairCode).catch(() => {});
    setSyncStatusMsg('Codul de asociere a fost copiat.');
  };

  const handleExportEncrypted = async (e: React.FormEvent) => {
    e.preventDefault();
    setExportMsg('');
    try {
      const content = await encryptAppBackup(state, exportPass);
      const blob = new Blob([content], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const today = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `noi-doi-backup-${today}.noidoi`;
      a.click();
      URL.revokeObjectURL(url);
      setExportPass('');
      setExportMsg(
        'Backup criptat AES-256 descărcat. Trimite-l pe noul telefon și păstrează parola!'
      );
    } catch (err) {
      setExportMsg(
        err instanceof Error ? err.message : 'Eroare la exportul criptat.'
      );
    }
  };

  const handlePickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    setImportMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      setImportFileText(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  const handleImportEncrypted = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportMsg('');
    if (!importFileText) {
      setImportMsg('Selectează mai întâi fișierul .noidoi.');
      return;
    }
    try {
      const restored = await decryptAppBackup(importFileText, importPass);
      onRestoreBackup(restored);
      setImportPass('');
      setImportFileText('');
      setImportFileName('');
      setImportMsg('Datele au fost decriptate și restaurate complet!');
    } catch (err) {
      setImportMsg(
        err instanceof Error ? err.message : 'Nu am putut decripta fișierul.'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Sincronizare intre două telefoane */}
      <section className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Sincronizare între două telefoane
            </h2>
            <p className="text-xs text-rose-200/75 mt-1 leading-relaxed">
              Sincronizează în timp real între conturile asociate: profilul partenerilor, jocul de societate, istoricul, provocările secrete, cuponașele, Fantasy Match, Nu am făcut niciodată, Harta corpului, Chat-ul criptat, Seiful privat (elementele „Pentru amândoi”, criptate E2EE), chestionarul, jurnalul, poveștile, wishlist-ul, bucket list-ul, calendarul și recompensele. Elementele „Doar pentru mine” din Seif rămân strict locale.
            </p>
          </div>
          <Cloud className="w-6 h-6 text-[#E11D48] shrink-0" />
        </div>

        {/* Step A: Which partner is on this phone */}
        <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-2.5">
          <div className="text-xs font-medium text-rose-200/80">
            Cine folosește ACEST telefon?
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([0, 1] as const).map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onUpdateSync({partnerSlot: idx})}
                className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                  state.sync.partnerSlot === idx
                    ? 'border-[#E11D48] bg-[#E11D48] text-white'
                    : 'border-white/10 bg-[#140A10] text-rose-100/80'
                }`}
              >
                Telefonul lui {state.partners[idx].name}
              </button>
            ))}
          </div>
        </div>

        {/* Step B: Firebase Auth */}
        {!authReady ? (
          <div className="text-xs text-rose-200/60 py-2">
            Se verifică sesiunea Firebase...
          </div>
        ) : !firebaseUser ? (
          <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#180E0A] p-4 space-y-3">
            <p className="text-xs text-[#FDE68A] leading-relaxed">
              Pasul 1: Autentifică acest dispozitiv cu Google (recomandat — puteți folosi același cont Google sau două conturi diferite).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authBusy}
                className="min-h-[46px] rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Cloud className="w-4 h-4" />
                <span>Conectare cu Google</span>
              </button>
              <button
                type="button"
                onClick={handleAnonymousSignIn}
                disabled={authBusy}
                className="min-h-[46px] rounded-xl border border-white/20 bg-white/10 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <KeyRound className="w-4 h-4" />
                <span>Conectare anonimă</span>
              </button>
            </div>
            {authError && (
              <p className="text-xs text-rose-300 leading-relaxed">{authError}</p>
            )}
            {anonConsoleHint && (
              <div className="rounded-xl bg-[#0A0608] border border-amber-500/30 p-3 text-[11px] text-amber-100/85 space-y-1">
                <strong>Cum activezi Conectarea Anonimă (opțional):</strong>
                <p>
                  Intră în Firebase Console → Authentication → Sign-in method → Add new provider → <strong>Anonymous</strong> → Enable → Save. Sau folosește direct butonul „Conectare cu Google”.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-emerald-200 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">
                  Conectat:{' '}
                  {firebaseUser.isAnonymous
                    ? `Sesiune anonimă (${firebaseUser.uid.slice(0, 6)}...)`
                    : firebaseUser.email || 'Cont Google'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateSync({enabled: false});
                  signOutFirebase().catch(() => {});
                }}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 text-xs text-white flex items-center gap-1.5 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Deconectează</span>
              </button>
            </div>

            {state.sync.enabled && state.sync.pairCode ? (
              (() => {
                const myDeviceId = getDeviceClientId();
                const myKey: 'p1' | 'p2' =
                  state.sync.partnerSlot === 0 ? 'p1' : 'p2';
                const partnerSlotIdx: 0 | 1 =
                  state.sync.partnerSlot === 0 ? 1 : 0;
                const partnerKey: 'p1' | 'p2' =
                  partnerSlotIdx === 0 ? 'p1' : 'p2';
                const slotCollision = Boolean(
                  state.slotDevices?.[myKey] &&
                    state.slotDevices[myKey] !== myDeviceId
                );
                return (
                  <div className="rounded-2xl border border-[#E11D48]/40 bg-[#220A13] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[#FDE68A]">
                          Cod de asociere activ · Telefonul lui{' '}
                          {state.partners[state.sync.partnerSlot].name}
                        </div>
                        <div className="font-mono-nums text-2xl font-bold tracking-wider text-white">
                          {state.sync.pairCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="min-h-[44px] px-3.5 rounded-xl bg-white/10 text-xs text-white flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiază</span>
                      </button>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#14070C] p-2.5 space-y-2">
                      <div className="text-[11px] text-rose-200/80">
                        Rolul acestui telefon (important pentru notificări și chat):
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {([0, 1] as const).map((idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onUpdateSync({partnerSlot: idx})}
                            className={`min-h-[38px] rounded-lg text-xs font-semibold border transition-colors ${
                              state.sync.partnerSlot === idx
                                ? 'border-[#E11D48] bg-[#E11D48] text-white'
                                : 'border-white/10 bg-[#1E0C14] text-rose-100/75'
                            }`}
                          >
                            {state.partners[idx].name} (Slot {idx + 1})
                          </button>
                        ))}
                      </div>
                    </div>

                    {slotCollision && (
                      <div className="rounded-xl border border-amber-500/45 bg-amber-950/35 p-3 space-y-2 text-xs text-amber-100">
                        <p>
                          Atenție: celălalt telefon folosește deja{' '}
                          <strong>{state.partners[state.sync.partnerSlot].name}</strong>!
                          Comută acest telefon pe{' '}
                          <strong>{state.partners[partnerSlotIdx].name}</strong> ca notificările să ajungă pe telefonul corect.
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSync({partnerSlot: partnerSlotIdx})
                          }
                          className="min-h-[38px] px-3.5 rounded-lg bg-[#D4AF37] text-[#070507] text-xs font-semibold"
                        >
                          Mută acest telefon pe {state.partners[partnerSlotIdx].name}
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={syncBusy}
                        onClick={async () => {
                          setSyncBusy(true);
                          setSyncStatusMsg('');
                          try {
                            await onPushAllNow(state.sync.pairCode, 'manual');
                            setSyncStatusMsg(
                              'Toate datele (istoric, secrete, cupoane, fantezii, Nu am făcut niciodată, Harta corpului, chestionar, jurnal, povești, wishlist, calendar) au fost sincronizate în cloud.'
                            );
                          } catch (err) {
                            setSyncStatusMsg(
                              err instanceof Error
                                ? err.message
                                : 'Eroare la sincronizare.'
                            );
                          } finally {
                            setSyncBusy(false);
                          }
                        }}
                        className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Sincronizează datele acum</span>
                      </button>

                      {state.sync.role === 'owner' && (
                        <button
                          type="button"
                          disabled={syncBusy}
                          onClick={async () => {
                            setSyncBusy(true);
                            setSyncStatusMsg('');
                            try {
                              await onResetPartnerSlot();
                              setSyncStatusMsg(
                                'Slotul partenerului a fost eliberat. Partenerul poate introduce acum codul pentru a se reconecta.'
                              );
                            } catch (err) {
                              setSyncStatusMsg(
                                err instanceof Error
                                  ? err.message
                                  : 'Nu am putut elibera slotul partenerului.'
                              );
                            } finally {
                              setSyncBusy(false);
                            }
                          }}
                          className="min-h-[44px] px-4 rounded-xl border border-[#D4AF37]/35 bg-[#1B1109] text-xs text-[#FDE68A] disabled:opacity-60"
                        >
                          Permite reconectarea partenerului
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSync({enabled: false, pairCode: '', role: ''})
                        }
                        className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100"
                      >
                        Ieși din cameră
                      </button>
                    </div>

                    {onSetNotificationsEnabled && (
                      <NotificationSetupCard
                        compact
                        notificationsEnabled={
                          state.settings.notificationsEnabled !== false
                        }
                        onSetNotificationsEnabled={onSetNotificationsEnabled}
                        notificationPrefs={state.settings.notifications}
                        onOpenAppSettings={onOpenNotificationSettings}
                        pairCode={state.sync.pairCode}
                        partnerSlot={state.sync.partnerSlot}
                        syncEnabled={state.sync.enabled}
                        authReady={authReady}
                        firebaseSignedIn={Boolean(firebaseUser)}
                        myPushSub={state.pushSubs?.[myKey]}
                        partnerPushSub={
                          state.pushSubs?.[partnerKey] ||
                          state.pushSubs?.[partnerKey === 'p1' ? 'p1Extra' : 'p2Extra']
                        }
                        slotCollision={slotCollision}
                        partnerName={state.partners[partnerSlotIdx].name}
                      />
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-white">
                    Telefon 1: Generează cod nou
                  </h3>
                  <p className="text-xs text-rose-200/65">
                    Creează o cameră privată și trimite codul partenerului.
                  </p>
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={handleCreateRoom}
                    className="w-full min-h-[46px] rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Link2 className="w-4 h-4" />
                    <span>Creează cod de asociere</span>
                  </button>
                </div>

                <form
                  onSubmit={handleJoinRoom}
                  className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-3"
                >
                  <h3 className="text-sm font-semibold text-white">
                    Telefon 2: Introdu codul primit
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder="Ex: ND-8492AB"
                      className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-[#12090D] px-3 text-sm font-mono-nums text-white uppercase focus:outline-none focus:border-[#E11D48]"
                    />
                    <button
                      type="submit"
                      disabled={syncBusy}
                      className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold shrink-0 disabled:opacity-60"
                    >
                      Conectează
                    </button>
                  </div>
                </form>
              </div>
            )}

            {syncError && (
              <div className="rounded-2xl border border-red-500/40 bg-red-950/40 p-3.5 text-xs text-red-200 leading-relaxed">
                <strong>Problemă sincronizare:</strong> {syncError}
              </div>
            )}

            {syncStatusMsg && (
              <p className="text-xs text-[#FDE68A] leading-relaxed">
                {syncStatusMsg}
              </p>
            )}
          </div>
        )}
      </section>

      {/* 2. Export & Import Backup Criptat */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleExportEncrypted}
          className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-[#D4AF37]" />
            <h3 className="font-display text-xl font-semibold text-white">
              Export & Backup criptat
            </h3>
          </div>
          <p className="text-xs text-rose-200/70 leading-relaxed">
            Salvează toate datele (jurnal, istoric, povești, wishlist, calendar, cupoane, chestionar) într-un fișier protejat cu parolă AES-256.
          </p>
          <input
            type="password"
            value={exportPass}
            onChange={(e) => setExportPass(e.target.value)}
            placeholder="Alege o parolă (min. 4 caractere)"
            className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
          />
          {exportMsg && (
            <p className="text-xs text-[#FDE68A] leading-relaxed">{exportMsg}</p>
          )}
          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-[#D4AF37] text-[#070507] text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Descarcă backup criptat (.noidoi)</span>
          </button>
        </form>

        <form
          onSubmit={handleImportEncrypted}
          className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-[#FB7185]" />
            <h3 className="font-display text-xl font-semibold text-white">
              Importă backup pe telefon nou
            </h3>
          </div>
          <p className="text-xs text-rose-200/70 leading-relaxed">
            Încarcă fișierul <span className="font-mono-nums">.noidoi</span> și introdu parola aleasă la export pentru a muta totul aici.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".noidoi,.json"
            onChange={handlePickFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[46px] rounded-xl border border-dashed border-white/25 bg-[#0A0608] px-3.5 text-xs text-rose-100 hover:border-[#E11D48]/60"
          >
            {importFileName
              ? `Fișier selectat: ${importFileName}`
              : 'Alege fișierul de backup (.noidoi)'}
          </button>

          <input
            type="password"
            value={importPass}
            onChange={(e) => setImportPass(e.target.value)}
            placeholder="Parola backup-ului"
            className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
          />

          {importMsg && (
            <p className="text-xs text-[#FDE68A] leading-relaxed">{importMsg}</p>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl border border-[#E11D48]/45 bg-[#2A0B15] text-white text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>Decriptează și restaurează datele</span>
          </button>
        </form>
      </section>

      {/* 3. Stergere rapida cu dubla confirmare */}
      <section className="rounded-3xl border border-rose-500/35 bg-[#18080D] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-xl font-semibold text-white">
              Ștergere rapidă a tuturor datelor
            </h3>
            <p className="text-xs text-rose-200/75 mt-1 leading-relaxed">
              Curăță instantaneu tot istoricul, jurnalul, poveștile, fotografiile de preferințe, check-in-urile, cupoanele și deconectează sincronizarea de pe acest dispozitiv.
            </p>
          </div>
        </div>

        {wipeStep === 0 && (
          <button
            type="button"
            onClick={() => setWipeStep(1)}
            className="w-full sm:w-auto min-h-[48px] px-5 rounded-2xl border border-red-500/45 bg-red-950/50 text-red-200 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>Șterge toate datele (Pasul 1/2)</span>
          </button>
        )}

        {wipeStep === 1 && (
          <div className="rounded-2xl border border-red-500/50 bg-[#2A0A10] p-4 space-y-3">
            <p className="text-xs text-red-100 font-medium">
              Confirmarea 1: Ești sigur(ă) că vrei să ștergi ireversibil toate datele locale din „Noi Doi”?
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setWipeStep(2)}
                className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Da, mergi la confirmarea finală
              </button>
              <button
                type="button"
                onClick={() => setWipeStep(0)}
                className="min-h-[44px] px-4 rounded-xl bg-white/10 text-xs text-white"
              >
                Anulează
              </button>
            </div>
          </div>
        )}

        {wipeStep === 2 && (
          <div className="rounded-2xl border border-red-500 bg-red-950/80 p-4 space-y-3">
            <p className="text-xs text-white font-semibold">
              Confirmarea 2 (finală): Această acțiune golește complet dispozitivul imediat.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onQuickWipeAll();
                  setWipeStep(0);
                }}
                className="min-h-[46px] px-5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
              >
                ȘTERGE DEFINITIV TOT ACUM
              </button>
              <button
                type="button"
                onClick={() => setWipeStep(0)}
                className="min-h-[46px] px-4 rounded-xl bg-white/15 text-xs text-white"
              >
                Renunță
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
