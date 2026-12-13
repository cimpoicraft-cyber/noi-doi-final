import React, {useEffect, useState} from 'react';
import {
  Ban,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {CATEGORY_MAP, INTENSITY_LABELS} from '../data/categories';
import {
  formatChallengeText,
  getPoseForChallenge,
  getRecommendedPoseForChallenge,
} from '../data/challenges';
import {playTimerCompleteSound, unlockAudio} from '../lib/sound';
import {PartnerGender} from '../lib/gender';
import {Challenge} from '../types';
import {KamasutraArtwork, PoseThumbSvg} from './KamasutraArtwork';

interface Props {
  challenge: Challenge;
  activePartner: string;
  targetPartner: string;
  activeGender?: PartnerGender;
  targetGender?: PartnerGender;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onDismissPermanent: (id: string) => void;
  onSaveLater?: (id: string) => void;
  onOpenKamasutraPose?: (poseId: string) => void;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  accentHeader?: boolean;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ChallengeCard: React.FC<Props> = ({
  challenge,
  activePartner,
  targetPartner,
  activeGender,
  targetGender,
  isFavorite,
  onToggleFavorite,
  onDismissPermanent,
  onSaveLater,
  onOpenKamasutraPose,
  primaryAction,
  secondaryAction,
  accentHeader = false,
}) => {
  const category = CATEGORY_MAP[challenge.category];
  const intensityInfo = INTENSITY_LABELS[challenge.intensity];
  const initialSec = challenge.durationSeconds ?? 0;
  const directPose = getPoseForChallenge(challenge);
  const linkedPose = directPose ?? getRecommendedPoseForChallenge(challenge);

  const [remaining, setRemaining] = useState(initialSec);
  const [running, setRunning] = useState(false);
  const [timerExpired, setTimerExpired] = useState(false);
  const [showFullArtwork, setShowFullArtwork] = useState(Boolean(directPose));
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setRemaining(challenge.durationSeconds ?? 0);
    setRunning(false);
    setTimerExpired(false);
    setShowFullArtwork(Boolean(getPoseForChallenge(challenge)));
  }, [challenge.id, challenge.durationSeconds, challenge.kamasutraPoseId]);

  useEffect(() => {
    if (!running) return;
    if (remaining <= 0) {
      setRunning(false);
      setTimerExpired(true);
      playTimerCompleteSound();
      return;
    }
    const timer = window.setInterval(() => {
      setRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, remaining]);

  const titleText = formatChallengeText(
    challenge.title,
    activePartner,
    targetPartner,
    activeGender,
    targetGender
  );
  const descText = formatChallengeText(
    challenge.description,
    activePartner,
    targetPartner,
    activeGender,
    targetGender
  );

  return (
    <article className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#12090D] shadow-xl">
      {accentHeader && (
        <div className="relative h-24 w-full overflow-hidden">
          {!imgErr ? (
            <img
              src="/src/assets/images/velvet_amber_card_1796992672006.jpg"
              alt="Textură catifea și auriu"
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="h-full w-full object-cover opacity-75"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-r from-[#2E0B18] via-[#4C0519] to-[#1C0D14]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#12090D] via-[#12090D]/40 to-transparent" />
        </div>
      )}

      <div className={`p-5 sm:p-6 ${accentHeader ? '-mt-5 relative z-10' : ''}`}>
        {/* Metadata line — clean unboxed typography */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-rose-200/75">
            <span className="font-medium text-[#D4AF37]">
              {category?.shortName ?? challenge.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">
              Nivel {challenge.intensity}/5 — {intensityInfo?.name}
            </span>
            {challenge.isAI && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-rose-300">
                  <Sparkles className="w-3 h-3" />
                  AI
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(challenge.id)}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full hover:bg-white/5 active:scale-90 transition-transform"
            aria-label={isFavorite ? 'Scoate de la favorite' : 'Adaugă la favorite'}
          >
            <Heart
              className={`w-5 h-5 transition-colors ${
                isFavorite
                  ? 'fill-[#E11D48] text-[#E11D48]'
                  : 'text-rose-200/60 hover:text-white'
              }`}
            />
          </button>
        </div>

        {/* Title & Body */}
        <h3 className="mt-1 font-display text-2xl sm:text-[26px] font-semibold text-white leading-snug text-balance">
          {titleText}
        </h3>

        <p className="mt-3 text-[15px] sm:text-base text-rose-50/90 leading-relaxed">
          {descText}
        </p>

        {/* Illustrated Kamasutra Bridge (direct pose or transition pose) */}
        <div className="mt-4 rounded-2xl border border-[#D4AF37]/25 bg-[#170910] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-16 h-11 rounded-xl bg-[#070406] border border-white/10 overflow-hidden shrink-0">
                <PoseThumbSvg poseId={linkedPose.id} />
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold tracking-wide text-[#D4AF37]">
                  {directPose
                    ? 'POZIȚIE KAMASUTRA ILUSTRATĂ'
                    : 'CONTINUĂ SPRE POZIȚIA KAMASUTRA'}
                </span>
                <p className="text-sm font-semibold text-white truncate">
                  {linkedPose.name}{' '}
                  <span className="text-xs font-normal text-rose-200/60">
                    ({linkedPose.sanskritName})
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowFullArtwork((v) => !v)}
              className="min-h-[40px] px-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-rose-100 flex items-center gap-1 shrink-0"
              aria-expanded={showFullArtwork}
            >
              <Eye className="w-3.5 h-3.5 text-[#FDE68A]" />
              <span className="hidden sm:inline">
                {showFullArtwork ? 'Ascunde' : 'Schema'}
              </span>
              {showFullArtwork ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {showFullArtwork && (
            <div className="space-y-2.5 pt-1">
              <KamasutraArtwork
                poseId={linkedPose.id}
                activeName={activePartner}
                targetName={targetPartner}
              />
              <p className="text-xs text-rose-100/80 leading-relaxed">
                <strong className="text-[#FDE68A]">Sfat:</strong>{' '}
                {formatChallengeText(
                  linkedPose.interpretationTip,
                  activePartner,
                  targetPartner,
                  activeGender,
                  targetGender
                )}
              </p>
              {onOpenKamasutraPose && (
                <button
                  type="button"
                  onClick={() => onOpenKamasutraPose(linkedPose.id)}
                  className="w-full min-h-[42px] rounded-xl border border-[#D4AF37]/35 bg-[#240B15] hover:bg-[#310E1C] text-xs font-semibold text-[#FDE68A] transition-colors"
                >
                  Deschide ghidul complet pentru „{linkedPose.name}” →
                </button>
              )}
            </div>
          )}

          {!showFullArtwork && onOpenKamasutraPose && (
            <button
              type="button"
              onClick={() => onOpenKamasutraPose(linkedPose.id)}
              className="w-full min-h-[40px] rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-[#FDE68A] transition-colors"
            >
              Deschide „{linkedPose.name}” în Kamasutra ilustrat →
            </button>
          )}
        </div>

        {/* Optional rule & interactive timer */}
        {(challenge.ruleOrTimer || initialSec > 0) && (
          <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            {challenge.ruleOrTimer && (
              <div className="flex items-center gap-2 text-xs text-[#FDE68A]">
                <Clock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span>{challenge.ruleOrTimer}</span>
              </div>
            )}

            {initialSec > 0 && (
              <div className="flex flex-wrap items-center gap-2 ml-auto">
                {timerExpired && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FDE68A] mr-1">
                    <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span>Timp expirat!</span>
                  </span>
                )}
                <span
                  className={`font-mono-nums text-base font-semibold min-w-[54px] ${
                    timerExpired ? 'text-[#FDE68A]' : 'text-white'
                  }`}
                >
                  {formatSeconds(remaining)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    if (!running && remaining === 0) {
                      setRemaining(initialSec);
                    }
                    setTimerExpired(false);
                    setRunning((r) => !r);
                  }}
                  className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#2A0E19] border border-[#E11D48]/40 text-white text-xs font-medium flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                >
                  {running ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pauză</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Start</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setTimerExpired(false);
                    setRemaining(initialSec);
                  }}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/5 text-rose-200/75 hover:text-white active:scale-95 transition-transform"
                  aria-label="Resetează cronometrul"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-5 space-y-2.5">
          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold shadow-lg shadow-[#E11D48]/25 hover:brightness-110 active:scale-[0.98] transition-all px-4"
            >
              {primaryAction.label}
            </button>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {secondaryAction && (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-white/5 text-rose-100 text-xs font-medium hover:bg-white/10 active:scale-[0.98] transition-all px-3 whitespace-nowrap"
              >
                {secondaryAction.label}
              </button>
            )}

            {onSaveLater && (
              <button
                type="button"
                onClick={() => onSaveLater(challenge.id)}
                className="min-h-[44px] rounded-xl border border-white/10 bg-white/[0.03] text-rose-200/80 hover:text-white text-xs font-medium px-3 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Mai târziu</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onDismissPermanent(challenge.id)}
              className="min-h-[44px] rounded-xl border border-white/10 bg-white/[0.03] text-rose-300/75 hover:text-rose-200 hover:border-rose-500/40 text-xs font-medium px-3 flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Nu e pentru mine</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
