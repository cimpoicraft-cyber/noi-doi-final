import React, {useState} from 'react';
import {Delete, EyeOff, Fingerprint, Lock} from 'lucide-react';

interface Props {
  expectedPin: string;
  biometricEnabled: boolean;
  onUnlock: () => void;
  onDisguise: () => void;
  onResetPin: () => void;
}

export const PinLockScreen: React.FC<Props> = ({
  expectedPin,
  biometricEnabled,
  onUnlock,
  onDisguise,
  onResetPin,
}) => {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);
  const [bioMsg, setBioMsg] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleDigit = (digit: string) => {
    if (entered.length >= 4) return;
    const next = entered + digit;
    setEntered(next);
    setError(false);

    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => {
          setEntered('');
        }, 380);
      }
    }
  };

  const handleDelete = () => {
    setEntered((prev) => prev.slice(0, -1));
    setError(false);
  };

  const handleBiometric = async () => {
    setBioMsg('');
    try {
      if (!window.PublicKeyCredential) {
        setBioMsg('Deblocarea biometrică nu este disponibilă în acest browser.');
        return;
      }
      // Request local device user verification via WebAuthn platform assertion / fallback
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);
      const available =
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (!available) {
        setBioMsg('Introdu codul PIN de 4 cifre pentru deblocare.');
        return;
      }
      await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {name: 'Noi Doi'},
          user: {
            id: new Uint8Array([1, 2, 3, 4]),
            name: 'noi-doi-private',
            displayName: 'Noi Doi',
          },
          pubKeyCredParams: [{alg: -7, type: 'public-key'}],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
          },
          timeout: 30000,
        },
      });
      onUnlock();
    } catch {
      setBioMsg('Verificarea biometrică a fost anulată. Folosește PIN-ul.');
    }
  };

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="min-h-dvh bg-[#070507] text-white flex flex-col items-center justify-between px-6 py-8">
      <div className="w-full max-w-xs flex justify-end">
        <button
          type="button"
          onClick={onDisguise}
          className="min-h-[44px] px-3 flex items-center gap-1.5 text-xs text-rose-200/70 hover:text-white rounded-xl border border-white/10 bg-[#12090D]"
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>Ascunde rapid</span>
        </button>
      </div>

      <div className="w-full max-w-xs flex flex-col items-center">
        <div className="w-14 h-14 rounded-2xl bg-[#1C0D14] border border-[#E11D48]/30 flex items-center justify-center mb-5">
          <Lock className="w-6 h-6 text-[#E11D48]" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-white">
          Spațiu privat
        </h1>
        <p className="mt-1.5 text-xs text-rose-200/65 text-center">
          Introdu codul PIN din 4 cifre pentru a continua.
        </p>

        {/* PIN dots */}
        <div className="flex items-center gap-4 my-7">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                error
                  ? 'bg-red-500 scale-110'
                  : idx < entered.length
                    ? 'bg-[#E11D48] scale-110 shadow-[0_0_12px_rgba(225,29,72,0.8)]'
                    : 'bg-white/15'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-xs text-rose-400 mb-3 text-center">
            PIN incorect. Încearcă din nou
            {expectedPin === '0000' ? ' (PIN-ul implicit este 0000).' : '.'}
          </p>
        )}
        {bioMsg && (
          <p className="text-xs text-amber-300/90 mb-3 text-center">{bioMsg}</p>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3.5 w-full">
          {digits.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-16 rounded-2xl bg-[#12090D] border border-white/10 text-xl font-semibold text-white hover:bg-[#1E0F16] active:scale-95 transition-transform font-mono-nums"
            >
              {d}
            </button>
          ))}

          {biometricEnabled ? (
            <button
              type="button"
              onClick={handleBiometric}
              className="h-16 rounded-2xl bg-[#12090D] border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37] active:scale-95 transition-transform"
              aria-label="Deblocare cu amprentă"
            >
              <Fingerprint className="w-6 h-6" />
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-16 rounded-2xl bg-[#12090D] border border-white/10 text-xl font-semibold text-white hover:bg-[#1E0F16] active:scale-95 transition-transform font-mono-nums"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="h-16 rounded-2xl bg-[#12090D] border border-white/10 flex items-center justify-center text-rose-200/75 hover:text-white active:scale-95 transition-transform"
            aria-label="Șterge"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="w-full max-w-xs text-center space-y-2">
        {!showResetConfirm ? (
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="min-h-[40px] px-3 text-xs text-rose-200/60 hover:text-white underline underline-offset-4"
          >
            Ai uitat PIN-ul?
          </button>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#12090D] p-3 space-y-2">
            <p className="text-xs text-rose-100/80">
              Vrei să dezactivezi blocarea cu PIN?
            </p>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={onResetPin}
                className="min-h-[38px] px-3 rounded-xl bg-[#E11D48] text-white text-xs font-semibold"
              >
                Da, dezactivează PIN
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 text-xs text-white"
              >
                Anulează
              </button>
            </div>
          </div>
        )}
        <p className="text-[11px] text-rose-200/40">
          Noi Doi · Protecție locală
        </p>
      </div>
    </div>
  );
};
