import React, {useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface Props {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<Props> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white font-semibold shadow-lg shadow-[#E11D48]/20 active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[44px] px-3.5 text-xs' : 'w-full min-h-[48px] px-5 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalează pe telefon</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#1B0B11] text-[#FDE68A] font-medium active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 ${
            compact ? 'min-h-[44px] px-3.5 text-xs' : 'w-full min-h-[48px] px-5 text-sm'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>Instalează pe iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#12090D] p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-xl font-semibold text-white">
                  Instalare pe iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-rose-200/70 hover:text-white"
                  aria-label="Închide"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-3 text-sm text-rose-100/80 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-nums text-[#D4AF37] font-semibold">1.</span>
                  <span>
                    Apasă butonul <strong className="text-white inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline" /></strong> din bara de jos a browserului Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-nums text-[#D4AF37] font-semibold">2.</span>
                  <span>
                    Derulează și alege <strong className="text-white">Add to Home Screen</strong> (Adaugă pe ecranul principal).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-nums text-[#D4AF37] font-semibold">3.</span>
                  <span>
                    Aplicația va apărea ca iconiță privată pe ecran și va funcționa și offline.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[48px] rounded-xl bg-[#E11D48] text-white text-sm font-semibold active:scale-[0.98] transition-transform"
              >
                Am înțeles
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
