import React, {useMemo, useState} from 'react';
import {Loader2, Sparkles, Wand2} from 'lucide-react';
import {FANTASY_CATALOG} from '../data/fantasies';
import {PREFERENCE_QUIZ_QUESTIONS} from '../data/stage3Content';
import {inferPartnerGender, isPromptCompatibleWithTargetGender} from '../lib/gender';
import {getAllChallenges, getEffectiveMaxIntensity} from '../lib/storage';
import {
  AppState,
  CategoryId,
  Challenge,
  IntensityLevel,
  SmartRecommendation,
} from '../types';
import {ChallengeCard} from './ChallengeCard';

interface Props {
  state: AppState;
  onSaveRecommendations: (recs: SmartRecommendation[]) => void;
  onCompleteChallenge: (challenge: Challenge) => void;
  onToggleFavorite: (id: string) => void;
  onDismissPermanent: (id: string) => void;
  onOpenKamasutraPose?: (poseId: string) => void;
}

const VALID_CATEGORIES: CategoryId[] = [
  'dirty-talk',
  'preludiu',
  'pozitii',
  'roleplay',
  'dominare',
  'senzorial',
  'locuri-riscante',
  'zaruri-pedepse',
  'adevar-provocare',
  'seara-weekend',
];

export const SmartForYouPanel: React.FC<Props> = ({
  state,
  onSaveRecommendations,
  onCompleteChallenge,
  onToggleFavorite,
  onDismissPermanent,
  onOpenKamasutraPose,
}) => {
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const effectiveMax = getEffectiveMaxIntensity(state);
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
  const allChallenges = useMemo(() => getAllChallenges(state), [state]);

  const matchedFantasies = useMemo(() => {
    return FANTASY_CATALOG.filter(
      (f) =>
        f.intensity <= effectiveMax &&
        state.fantasyVotes.p1[f.id] === 'da' &&
        state.fantasyVotes.p2[f.id] === 'da'
    );
  }, [effectiveMax, state.fantasyVotes]);

  const favoriteChallenges = useMemo(
    () => allChallenges.filter((c) => state.favoriteIds.includes(c.id)),
    [allChallenges, state.favoriteIds]
  );

  const visibleRecommendations = useMemo(() => {
    return state.smartRecommendations.filter(
      (rec) =>
        !state.dismissedIds.includes(rec.id) && rec.intensity <= effectiveMax
    );
  }, [state.smartRecommendations, state.dismissedIds, effectiveMax]);

  const generateLocalFallback = (): SmartRecommendation[] => {
    const favCategories = new Set(favoriteChallenges.map((f) => f.category));
    const checkInKeywords = state.afterCheckIns
      .slice(0, 4)
      .map((c) => `${c.likedMost} ${c.repeatNext}`.toLowerCase())
      .join(' ');

    const pool = allChallenges.filter(
      (c) =>
        !state.dismissedIds.includes(c.id) &&
        c.intensity <= effectiveMax &&
        isPromptCompatibleWithTargetGender(
          `${c.title} ${c.description}`,
          targetGender,
          activeGender
        )
    );

    const scored = pool.map((ch) => {
      let score = Math.random() * 2;
      let reason = `Potrivită pentru limita voastră comună (Nivel ${ch.intensity}/5).`;

      if (favCategories.has(ch.category)) {
        score += 4;
        reason = 'Bazată pe categoriile pe care le-ați salvat la favorite.';
      }
      if (
        matchedFantasies.length > 0 &&
        (ch.category === 'dominare' ||
          ch.category === 'senzorial' ||
          ch.category === 'roleplay')
      ) {
        score += 3;
        reason = `Rezonează cu fantezia voastră comună „${matchedFantasies[0].title}”.`;
      }
      if (
        checkInKeywords &&
        (checkInKeywords.includes('preludiu') && ch.category === 'preludiu')
      ) {
        score += 5;
        reason = 'Menționat în check-in-ul vostru recent că vă doriți mai mult preludiu.';
      }
      return {ch, score, reason};
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 4).map((item, idx) => ({
      id: `rec-loc-${Date.now()}-${idx}`,
      title: item.ch.title,
      description: item.ch.description,
      reason: item.reason,
      category: item.ch.category,
      intensity: item.ch.intensity,
      ruleOrTimer: item.ch.ruleOrTimer,
      durationSeconds: item.ch.durationSeconds,
      createdAt: new Date().toISOString(),
    }));
  };

  const handleGenerate = async () => {
    setLoading(true);
    setNotice('');
    try {
      const quizHighlights = PREFERENCE_QUIZ_QUESTIONS.filter(
        (q) => state.quiz.p1Answers[q.id] || state.quiz.p2Answers[q.id]
      )
        .slice(0, 6)
        .map(
          (q) =>
            `${q.category}: ${state.partners[0].name}=${state.quiz.p1Answers[q.id] || '-'} / ${state.partners[1].name}=${state.quiz.p2Answers[q.id] || '-'}`
        );

      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          partner1: state.partners[0].name,
          partner2: state.partners[1].name,
          maxIntensity: effectiveMax,
          favoriteTitles: favoriteChallenges.map((f) => f.title),
          recentHistoryTitles: state.history.slice(0, 10).map((h) => h.title),
          fantasyMatches: matchedFantasies.map((f) => f.title),
          recentCheckIns: state.afterCheckIns.slice(0, 4),
          quizHighlights,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Eroare AI');
      }

      const list = Array.isArray(data?.recommendations)
        ? data.recommendations
        : [];
      if (list.length === 0) {
        throw new Error('Răspuns gol');
      }

      const formatted: SmartRecommendation[] = list.map(
        (
          item: {
            title?: string;
            description?: string;
            reason?: string;
            category?: string;
            intensity?: number;
            ruleOrTimer?: string;
            durationSeconds?: number;
          },
          idx: number
        ) => {
          const rawCat = String(item.category || 'seara-weekend') as CategoryId;
          const safeCat = VALID_CATEGORIES.includes(rawCat)
            ? rawCat
            : 'seara-weekend';
          const safeIntensity = Math.min(
            effectiveMax,
            Math.max(1, Number(item.intensity) || effectiveMax)
          ) as IntensityLevel;

          return {
            id: `rec-ai-${Date.now()}-${idx}`,
            title: item.title || 'Recomandare pentru voi',
            description: item.description || '',
            reason:
              item.reason || 'Adaptată după istoricul și preferințele voastre.',
            category: safeCat,
            intensity: safeIntensity,
            ruleOrTimer: item.ruleOrTimer || '',
            durationSeconds: Number(item.durationSeconds) || 0,
            createdAt: new Date().toISOString(),
          };
        }
      );

      onSaveRecommendations(formatted);
      setNotice('Recomandări actualizate cu AI pe baza activității voastre.');
    } catch {
      const localRecs = generateLocalFallback();
      onSaveRecommendations(localRecs);
      setNotice(
        'AI offline sau indisponibil momentan — am generat selecția inteligentă locală din preferințele voastre.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#1C0A13] to-[#12090D] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Pentru voi — Recomandări inteligente
            </h2>
            <p className="text-xs text-rose-200/75 mt-1 leading-relaxed">
              Analizează automat ce v-a plăcut în check-in-uri, provocările favorite, istoricul și fanteziile comune („DA”). Limita activă este Nivel {effectiveMax}/5.
            </p>
          </div>
          <Sparkles className="w-6 h-6 text-[#FDE68A] shrink-0" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-xl bg-[#0A0608]/80 border border-white/10 p-3">
            <div className="font-mono-nums text-base font-bold text-white">
              {favoriteChallenges.length}
            </div>
            <div className="text-rose-200/60">Favorite</div>
          </div>
          <div className="rounded-xl bg-[#0A0608]/80 border border-white/10 p-3">
            <div className="font-mono-nums text-base font-bold text-white">
              {state.history.length}
            </div>
            <div className="text-rose-200/60">Jucate</div>
          </div>
          <div className="rounded-xl bg-[#0A0608]/80 border border-white/10 p-3">
            <div className="font-mono-nums text-base font-bold text-[#FB7185]">
              {matchedFantasies.length}
            </div>
            <div className="text-rose-200/60">Fantezii Match</div>
          </div>
          <div className="rounded-xl bg-[#0A0608]/80 border border-white/10 p-3">
            <div className="font-mono-nums text-base font-bold text-[#FDE68A]">
              {state.afterCheckIns.length}
            </div>
            <div className="text-rose-200/60">Check-in-uri</div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analizez profilul vostru...</span>
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4" />
              <span>
                {visibleRecommendations.length > 0
                  ? 'Reîmprospătează recomandările pentru voi'
                  : 'Generează recomandări pentru diseară'}
              </span>
            </>
          )}
        </button>

        {notice && <p className="text-xs text-[#FDE68A]">{notice}</p>}
      </div>

      {visibleRecommendations.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-6 text-center text-sm text-rose-200/70">
          Apasă butonul de mai sus pentru a primi 4 propuneri create special pe baza preferințelor și seriilor voastre trecute.
        </div>
      ) : (
        <div className="space-y-5">
          {visibleRecommendations.map((rec) => {
            const asChallenge: Challenge = {
              id: rec.id,
              category: rec.category,
              intensity: rec.intensity,
              title: rec.title,
              description: rec.description,
              ruleOrTimer: rec.ruleOrTimer,
              durationSeconds: rec.durationSeconds,
              isAI: rec.id.startsWith('rec-ai-'),
            };
            return (
              <div key={rec.id} className="space-y-2">
                <div className="px-3 py-2 rounded-xl bg-[#1A0D13] border border-[#D4AF37]/25 text-xs text-[#FDE68A]">
                  <strong>De ce vi se potrivește:</strong> {rec.reason}
                </div>
                <ChallengeCard
                  challenge={asChallenge}
                  activePartner={activePartner.name}
                  targetPartner={targetPartner.name}
                  activeGender={activeGender}
                  targetGender={targetGender}
                  isFavorite={state.favoriteIds.includes(rec.id)}
                  onToggleFavorite={onToggleFavorite}
                  onDismissPermanent={onDismissPermanent}
                  onOpenKamasutraPose={onOpenKamasutraPose}
                  primaryAction={{
                    label: 'Marchează completă (+20 pct)',
                    onClick: () => onCompleteChallenge(asChallenge),
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
