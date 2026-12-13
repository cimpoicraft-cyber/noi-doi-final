import React, {useEffect, useRef, useState} from 'react';
import {
  Bot,
  Check,
  Copy,
  EyeOff,
  KeyRound,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {AppState} from '../types';

interface Props {
  state: AppState;
}

interface CoachMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: string;
}

interface PartnerVaultData {
  pinCode: string; // Empty string = no personal PIN set yet
  messages: CoachMessage[];
}

const STORAGE_KEYS: Record<0 | 1, string> = {
  0: 'noi_doi_private_coach_p1_v1',
  1: 'noi_doi_private_coach_p2_v1',
};

function loadPartnerVault(slot: 0 | 1): PartnerVaultData {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[slot]);
    if (!raw) return {pinCode: '', messages: []};
    const parsed = JSON.parse(raw) as Partial<PartnerVaultData>;
    return {
      pinCode: typeof parsed.pinCode === 'string' ? parsed.pinCode : '',
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    };
  } catch {
    return {pinCode: '', messages: []};
  }
}

function savePartnerVault(slot: 0 | 1, data: PartnerVaultData): void {
  try {
    localStorage.setItem(STORAGE_KEYS[slot], JSON.stringify(data));
  } catch {
    // Ignore storage write failure
  }
}

const QUICK_PROMPTS = [
  'Am o fantezie pe care mi-e greu să o propun. Cum să o aduc în discuție natural?',
  'Vreau să îi fac diseară o surpriză fierbinte. Dă-mi 3 idei concrete.',
  'Cum pot îmbunătăți preludiul și stimularea ca să dureze mai mult și să fie mai intens?',
  'Scrie-mi 3 mesaje sexy și provocatoare pe care să i le trimit acum.',
];

export const PrivateAICoachView: React.FC<Props> = ({state}) => {
  const isOnline = useOnlineStatus();
  const isPaired = Boolean(state.sync.enabled && state.sync.pairCode);
  const initialSlot: 0 | 1 = isPaired
    ? state.sync.partnerSlot
    : state.activePartnerIndex;

  const [selectedSlot, setSelectedSlot] = useState<0 | 1 | null>(
    isPaired ? initialSlot : null
  );
  const [vault, setVault] = useState<PartnerVaultData>(() =>
    selectedSlot !== null
      ? loadPartnerVault(selectedSlot)
      : {pinCode: '', messages: []}
  );
  const [unlockedSlot, setUnlockedSlot] = useState<0 | 1 | null>(() => {
    if (selectedSlot === null) return null;
    const loaded = loadPartnerVault(selectedSlot);
    return loaded.pinCode ? null : selectedSlot;
  });

  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState('');
  const [settingPinMode, setSettingPinMode] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');

  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const openPartnerSpace = (slot: 0 | 1) => {
    const loaded = loadPartnerVault(slot);
    setSelectedSlot(slot);
    setVault(loaded);
    setPinAttempt('');
    setPinError('');
    setSettingPinMode(false);
    setNewPinInput('');
    setError('');
    setUnlockedSlot(loaded.pinCode ? null : slot);
  };

  useEffect(() => {
    if (selectedSlot !== null && unlockedSlot === selectedSlot) {
      messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
    }
  }, [vault.messages.length, selectedSlot, unlockedSlot]);

  const activePartner =
    selectedSlot !== null ? state.partners[selectedSlot] : state.partners[0];
  const otherPartner =
    selectedSlot !== null
      ? state.partners[selectedSlot === 0 ? 1 : 0]
      : state.partners[1];

  const handleUnlockWithPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSlot === null) return;
    if (pinAttempt.trim() === vault.pinCode) {
      setUnlockedSlot(selectedSlot);
      setPinAttempt('');
      setPinError('');
    } else {
      setPinError('PIN incorect pentru acest spațiu privat.');
    }
  };

  const handleSavePersonalPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSlot === null) return;
    const clean = newPinInput.replace(/\D/g, '').slice(0, 4);
    if (clean.length !== 4) {
      setPinError('Introdu exact 4 cifre pentru PIN-ul personal.');
      return;
    }
    const nextVault: PartnerVaultData = {...vault, pinCode: clean};
    savePartnerVault(selectedSlot, nextVault);
    setVault(nextVault);
    setSettingPinMode(false);
    setNewPinInput('');
    setPinError('');
  };

  const handleRemovePersonalPin = () => {
    if (selectedSlot === null) return;
    const nextVault: PartnerVaultData = {...vault, pinCode: ''};
    savePartnerVault(selectedSlot, nextVault);
    setVault(nextVault);
    setSettingPinMode(false);
    setPinError('');
  };

  const handleClearChat = () => {
    if (selectedSlot === null) return;
    const nextVault: PartnerVaultData = {...vault, messages: []};
    savePartnerVault(selectedSlot, nextVault);
    setVault(nextVault);
  };

  const handleLockNow = () => {
    setUnlockedSlot(null);
    if (!isPaired) {
      setSelectedSlot(null);
    }
    setPinAttempt('');
    setPinError('');
  };

  const sendMessage = async (textOverride?: string) => {
    if (selectedSlot === null || unlockedSlot !== selectedSlot || loading) {
      return;
    }
    const trimmed = (textOverride ?? inputText).trim();
    if (!trimmed) return;
    if (!isOnline) {
      setError('Ai nevoie de conexiune la internet pentru a vorbi cu agentul AI.');
      return;
    }

    const userMsg: CoachMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    const nextMessages = [...vault.messages, userMsg];
    const updatedVault: PartnerVaultData = {...vault, messages: nextMessages};
    setVault(updatedVault);
    savePartnerVault(selectedSlot, updatedVault);
    if (!textOverride) setInputText('');
    setLoading(true);
    setError('');

    try {
      const resp = await fetch('/api/private-coach', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          partnerName: activePartner.name,
          otherPartnerName: otherPartner.name,
          partnerPreferences: activePartner.preferences,
          maxIntensity: activePartner.maxIntensity,
          messages: nextMessages.slice(-14).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };
      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'Nu am putut obține răspunsul AI.');
      }
      const aiMsg: CoachMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply,
        createdAt: new Date().toISOString(),
      };
      const finalVault: PartnerVaultData = {
        ...updatedVault,
        messages: [...nextMessages, aiMsg],
      };
      setVault(finalVault);
      savePartnerVault(selectedSlot, finalVault);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Eroare de conexiune cu AI-ul.'
      );
    } finally {
      setLoading(false);
    }
  };

  const copyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  // Profile selector screen (when unpaired or locked out of shared device)
  if (selectedSlot === null) {
    return (
      <div className="rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#1B0911] via-[#12090D] to-[#0A0608] p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Privat · Zero sincronizare între parteneri</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Confident AI Separat
            </h2>
            <p className="text-sm text-rose-100/80 max-w-2xl leading-relaxed">
              Fiecare partener are propriul său spațiu confidențial unde poate vorbi liber cu AI-ul despre dorințe, fantezii, idei de surprize sau întrebări intime — fără ca celălalt partener să vadă sau să primească vreodată notificări.
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#2A0E19] border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
            <Bot className="w-6 h-6 text-[#FDE68A]" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {([0, 1] as const).map((slot) => {
            const p = state.partners[slot];
            return (
              <button
                key={slot}
                type="button"
                onClick={() => openPartnerSpace(slot)}
                className="rounded-3xl border border-white/15 bg-[#0A0608] hover:border-[#E11D48]/50 hover:bg-[#190B12] p-5 text-left space-y-3 transition-all active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#E11D48]/15 border border-[#E11D48]/35 flex items-center justify-center">
                    <UserCheck className="w-5 h-5 text-[#FB7185]" />
                  </div>
                  <span className="text-[11px] font-medium text-[#FDE68A] flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>Spațiu privat</span>
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold text-white">
                    Intră ca {p.name}
                  </h3>
                  <p className="text-xs text-rose-200/70 mt-1 leading-relaxed">
                    Chat separat doar pentru {p.name}, cu opțiune de PIN personal de 4 cifre.
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 text-xs text-rose-200/75 leading-relaxed">
          <strong className="text-white">Confidențialitate totală:</strong>{' '}
          Conversațiile nu se salvează în cloud, nu apar în Jurnal sau Istoric și nu se exportă în backup-ul comun. Poți seta un PIN personal în interior ca să nu poată intra celălalt partener nici de pe același telefon.
        </div>
      </div>
    );
  }

  // Personal PIN gate for the selected partner
  if (unlockedSlot !== selectedSlot) {
    return (
      <div className="max-w-md mx-auto rounded-3xl border border-[#D4AF37]/40 bg-[#12090D] p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#2A0E19] border border-[#E11D48]/40 flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#FDE68A]" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Spațiul lui {activePartner.name}
              </h2>
              <p className="text-xs text-rose-200/70">
                Protejat cu PIN personal · Invizibil pentru {otherPartner.name}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleUnlockWithPin} className="space-y-4">
          <div>
            <label
              htmlFor="private-coach-pin"
              className="block text-xs text-rose-200/75 mb-1.5"
            >
              Introdu PIN-ul tău privat (4 cifre)
            </label>
            <input
              id="private-coach-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              value={pinAttempt}
              onChange={(e) => {
                setPinAttempt(e.target.value.replace(/\D/g, '').slice(0, 4));
                setPinError('');
              }}
              placeholder="••••"
              className="w-full min-h-[48px] rounded-2xl border border-white/15 bg-[#0A0608] px-4 text-center text-xl tracking-[0.5em] font-mono-nums text-white focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {pinError && (
            <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/35 rounded-xl p-2.5">
              {pinError}
            </p>
          )}

          <div className="flex gap-2.5">
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-2xl bg-[#E11D48] text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              <span>Deblochează</span>
            </button>
            {!isPaired && (
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="min-h-[46px] px-4 rounded-2xl border border-white/15 bg-white/5 text-xs font-medium text-rose-100"
              >
                Schimbă profilul
              </button>
            )}
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header & Privacy Controls */}
      <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#12090D] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#2A0E19] border border-[#E11D48]/40 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-[#FDE68A]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-semibold text-white">
                  Confident AI · {activePartner.name}
                </h2>
                <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                  Doar tu vezi
                </span>
              </div>
              <p className="text-xs text-rose-200/70 mt-0.5">
                {isPaired
                  ? `Salvat strict local pe telefonul tău · ${otherPartner.name} nu are acces.`
                  : `Spațiu izolat de ${otherPartner.name} · Fără sincronizare sau notificări.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSettingPinMode((v) => !v);
                setPinError('');
              }}
              className="min-h-[38px] px-3 rounded-xl border border-[#D4AF37]/35 bg-[#1B100A] text-xs font-medium text-[#FDE68A] flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{vault.pinCode ? 'Schimbă PIN' : 'Pune PIN privat'}</span>
            </button>

            {(vault.pinCode || !isPaired) && (
              <button
                type="button"
                onClick={handleLockNow}
                className="min-h-[38px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-rose-100 flex items-center gap-1.5"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>{vault.pinCode ? 'Încuie acum' : 'Ieși din profil'}</span>
              </button>
            )}

            {vault.messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                className="min-h-[38px] px-3 rounded-xl border border-rose-500/35 bg-rose-950/35 text-xs font-medium text-rose-200 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Șterge chat</span>
              </button>
            )}
          </div>
        </div>

        {settingPinMode && (
          <form
            onSubmit={handleSavePersonalPin}
            className="rounded-2xl border border-[#D4AF37]/30 bg-[#0A0608] p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5"
          >
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={newPinInput}
              onChange={(e) => {
                setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                setPinError('');
              }}
              placeholder="PIN nou (4 cifre)"
              className="flex-1 min-h-[40px] rounded-xl border border-white/15 bg-[#12090D] px-3 text-xs font-mono-nums text-white"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold"
              >
                Salvează PIN
              </button>
              {vault.pinCode && (
                <button
                  type="button"
                  onClick={handleRemovePersonalPin}
                  className="min-h-[40px] px-3 rounded-xl border border-rose-500/35 text-rose-200 text-xs"
                >
                  Scoate PIN
                </button>
              )}
            </div>
            {pinError && (
              <p className="text-[11px] text-rose-300 w-full">{pinError}</p>
            )}
          </form>
        )}
      </div>

      {/* Chat Transcript */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-4 sm:p-5 flex flex-col gap-4 min-h-[380px] max-h-[62vh]">
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {vault.messages.length === 0 ? (
            <div className="py-6 text-center space-y-4">
              <Sparkles className="w-8 h-8 text-[#D4AF37] mx-auto opacity-85" />
              <div className="space-y-1">
                <h3 className="font-display text-lg font-semibold text-white">
                  Întreabă orice, fără rețineri
                </h3>
                <p className="text-xs text-rose-200/70 max-w-md mx-auto leading-relaxed">
                  Poți cere sfaturi despre sex, tehnici, cum să îi propui lui {otherPartner.name} o fantezie, sau idei de surprize intime. Nimic de aici nu ajunge la {otherPartner.name}.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left max-w-2xl mx-auto pt-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={loading || !isOnline}
                    onClick={() => void sendMessage(q)}
                    className="rounded-2xl border border-white/10 bg-[#0A0608] hover:border-[#E11D48]/45 hover:bg-[#190B12] p-3 text-xs text-rose-100/85 leading-relaxed transition-all text-left"
                  >
                    „{q}”
                  </button>
                ))}
              </div>
            </div>
          ) : (
            vault.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-[#E11D48] text-white rounded-br-sm'
                      : 'bg-[#0A0608] border border-[#D4AF37]/25 text-rose-50 rounded-bl-sm'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                  {msg.role === 'model' && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => void copyMessage(msg.id, msg.text)}
                        className="text-[11px] text-rose-200/65 hover:text-[#FDE68A] inline-flex items-center gap-1"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-300" />
                            <span className="text-emerald-300">Copiat</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copiază</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-[#0A0608] border border-white/10 px-4 py-3 text-xs text-rose-200/75">
                Se gândește la un răspuns pentru tine...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/35 bg-rose-950/45 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        {!isOnline && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Ești offline — conectează-te pentru conversația cu AI-ul.</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="flex items-end gap-2 pt-2 border-t border-white/10"
        >
          <textarea
            rows={2}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            placeholder={`Scrie-i confidentului tău privat, ${activePartner.name}...`}
            className="flex-1 rounded-2xl border border-white/15 bg-[#0A0608] px-3.5 py-2.5 text-sm text-white placeholder:text-rose-200/35 focus:outline-none focus:border-[#E11D48] resize-none"
          />
          <button
            type="submit"
            disabled={loading || !inputText.trim() || !isOnline}
            aria-label="Trimite mesaj"
            className="min-h-[48px] px-4 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-1.5 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Trimite</span>
          </button>
        </form>
      </div>
    </div>
  );
};
