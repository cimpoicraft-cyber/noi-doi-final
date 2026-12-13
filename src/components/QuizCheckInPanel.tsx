import React, {useMemo, useState} from 'react';
import {
  Ban,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  MessageSquareHeart,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {PREFERENCE_QUIZ_QUESTIONS} from '../data/stage3Content';
import {getEffectiveMaxIntensity} from '../lib/storage';
import {AfterCheckIn, AppState, QuizState} from '../types';

interface Props {
  state: AppState;
  mode: 'quiz' | 'checkin';
  onSaveQuiz: (nextQuiz: QuizState, pointsEarned: number) => void;
  onDismissPermanent: (id: string) => void;
  onAddCheckIn: (entry: Omit<AfterCheckIn, 'id' | 'date'>) => void;
  onDeleteCheckIn: (id: string) => void;
}

type QuizPhase = 'hub' | 'privacy-shield' | 'fill' | 'guess' | 'results';

export const QuizCheckInPanel: React.FC<Props> = ({
  state,
  mode,
  onSaveQuiz,
  onDismissPermanent,
  onAddCheckIn,
  onDeleteCheckIn,
}) => {
  const effectiveMax = getEffectiveMaxIntensity(state);
  const isSyncedDevice = Boolean(state.sync.enabled && state.sync.pairCode);
  const syncedSlot: 0 | 1 = state.sync.partnerSlot;
  const p1Name = state.partners[0].name;
  const p2Name = state.partners[1].name;

  // Quiz state
  const [quizPhase, setQuizPhase] = useState<QuizPhase>('hub');
  const [activePlayer, setActivePlayer] = useState<0 | 1>(syncedSlot);
  const [pendingNextPhase, setPendingNextPhase] = useState<'fill' | 'guess'>(
    'fill'
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('Toate');
  const [qIndex, setQIndex] = useState<number>(0);

  // Check-in form state
  const [authorIdx, setAuthorIdx] = useState<0 | 1>(
    isSyncedDevice ? syncedSlot : state.activePartnerIndex
  );
  const [rating, setRating] = useState<number>(5);
  const [likedMost, setLikedMost] = useState('');
  const [repeatNext, setRepeatNext] = useState('');
  const [changeNext, setChangeNext] = useState('');
  const [checkInSavedMsg, setCheckInSavedMsg] = useState('');

  const availableQuestions = useMemo(() => {
    return PREFERENCE_QUIZ_QUESTIONS.filter(
      (q) => !state.dismissedIds.includes(q.id) && q.intensity <= effectiveMax
    );
  }, [state.dismissedIds, effectiveMax]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    availableQuestions.forEach((q) => set.add(q.category));
    return ['Toate', ...Array.from(set)];
  }, [availableQuestions]);

  const filteredQuestions = useMemo(() => {
    if (categoryFilter === 'Toate') return availableQuestions;
    return availableQuestions.filter((q) => q.category === categoryFilter);
  }, [availableQuestions, categoryFilter]);

  const p1Count = Object.keys(state.quiz.p1Answers).length;
  const p2Count = Object.keys(state.quiz.p2Answers).length;
  const p1GuessCount = Object.keys(state.quiz.p1GuessesForP2).length;
  const p2GuessCount = Object.keys(state.quiz.p2GuessesForP1).length;

  const startPrivateFlow = (player: 0 | 1, targetPhase: 'fill' | 'guess') => {
    setActivePlayer(player);
    setPendingNextPhase(targetPhase);
    setQIndex(0);
    setQuizPhase('privacy-shield');
  };

  const handleSelectFillAnswer = (questionId: string, option: string) => {
    const field = activePlayer === 0 ? 'p1Answers' : 'p2Answers';
    const existing = state.quiz[field][questionId];
    const nextQuiz: QuizState = {
      ...state.quiz,
      [field]: {
        ...state.quiz[field],
        [questionId]: option,
      },
    };
    onSaveQuiz(nextQuiz, existing ? 0 : 2);
    if (qIndex < filteredQuestions.length - 1) {
      setQIndex((i) => i + 1);
    }
  };

  const handleSelectGuessAnswer = (questionId: string, option: string) => {
    const field = activePlayer === 0 ? 'p1GuessesForP2' : 'p2GuessesForP1';
    const existing = state.quiz[field][questionId];
    const nextQuiz: QuizState = {
      ...state.quiz,
      [field]: {
        ...state.quiz[field],
        [questionId]: option,
      },
    };
    onSaveQuiz(nextQuiz, existing ? 0 : 2);
  };

  const getScoreSummary = (
    answers: Record<string, string>,
    guesses: Record<string, string>
  ) => {
    const comparable = availableQuestions.filter(
      (q) => answers[q.id] && guesses[q.id]
    );
    const matches = comparable.filter(
      (q) => answers[q.id] === guesses[q.id]
    ).length;
    const total = comparable.length;
    const pct = total > 0 ? Math.round((matches / total) * 100) : 0;

    let reaction =
      'Începeți să ghiciți ca să vedem cât de bine vă cunoașteți dorințele!';
    if (total > 0) {
      if (pct >= 85) {
        reaction =
          'Telepatie erotică! Îi citești gândurile, ritmul și fanteziile fără să clipesc.';
      } else if (pct >= 65) {
        reaction =
          'Chimie serioasă! Îi știi punctele fierbinți, dar încă mai are câteva surprize ascunse.';
      } else if (pct >= 40) {
        reaction =
          'Jumătate ghicit, jumătate mister — aveți motiv oficial pentru o sesiune practică diseară!';
      } else {
        reaction =
          'Surpriză totală! Partenerul tău are dorințe secrete pe care abia așteaptă să le descoperi.';
      }
    }
    return {comparable, matches, total, pct, reaction};
  };

  const handleSubmitCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!likedMost.trim() && !repeatNext.trim() && !changeNext.trim()) return;
    onAddCheckIn({
      author: state.partners[authorIdx].name,
      rating,
      likedMost: likedMost.trim(),
      repeatNext: repeatNext.trim(),
      changeNext: changeNext.trim(),
    });
    setLikedMost('');
    setRepeatNext('');
    setChangeNext('');
    setRating(5);
    setCheckInSavedMsg('Check-in salvat (+15 pct) · Recomandările AI au fost actualizate.');
    setTimeout(() => setCheckInSavedMsg(''), 3000);
  };

  if (mode === 'checkin') {
    return (
      <div className="space-y-6">
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                Check-in după seară
              </h2>
              <p className="text-xs text-rose-200/70 mt-1">
                Feedback rapid de 30 de secunde după o sesiune. Răspunsurile alimentează recomandările inteligente din „Pentru voi”.
              </p>
            </div>
            <MessageSquareHeart className="w-6 h-6 text-[#E11D48] shrink-0" />
          </div>

          <form onSubmit={handleSubmitCheckIn} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {([0, 1] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAuthorIdx(idx)}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                    authorIdx === idx
                      ? 'border-[#E11D48] bg-[#E11D48] text-white'
                      : 'border-white/10 bg-[#0A0608] text-rose-200/80'
                  }`}
                >
                  Completează {state.partners[idx].name}
                </button>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-rose-200/75">Notă generală pentru seară</span>
                <span className="font-mono-nums font-semibold text-[#FDE68A]">
                  {rating}/5 flăcări
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`min-h-[44px] rounded-xl flex items-center justify-center gap-1 font-mono-nums text-sm font-semibold border transition-colors ${
                      rating >= n
                        ? 'border-[#E11D48]/60 bg-[#2A0B16] text-[#FB7185]'
                        : 'border-white/10 bg-[#0A0608] text-rose-200/40'
                    }`}
                  >
                    <Flame
                      className={`w-4 h-4 ${
                        rating >= n ? 'fill-[#E11D48] text-[#E11D48]' : ''
                      }`}
                    />
                    <span>{n}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-rose-200/75 mb-1">
                Ce ți-a plăcut cel mai mult?
              </label>
              <textarea
                rows={2}
                value={likedMost}
                onChange={(e) => setLikedMost(e.target.value)}
                placeholder="Ex: Preludiul lung, privirea în ochi, când ai preluat controlul..."
                className="w-full rounded-xl border border-white/15 bg-[#0A0608] p-3 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-rose-200/75 mb-1">
                  Ce să repetăm sigur?
                </label>
                <input
                  type="text"
                  value={repeatNext}
                  onChange={(e) => setRepeatNext(e.target.value)}
                  placeholder="Ex: Masaj cu ulei, poziția X, dirty talk"
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <div>
                <label className="block text-xs text-rose-200/75 mb-1">
                  Ce să schimbăm data viitoare?
                </label>
                <input
                  type="text"
                  value={changeNext}
                  onChange={(e) => setChangeNext(e.target.value)}
                  placeholder="Ex: Mai mult preludiu, ritm mai lent, altă cameră"
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
                />
              </div>
            </div>

            {checkInSavedMsg && (
              <p className="text-xs text-[#FDE68A]">{checkInSavedMsg}</p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] text-white text-sm font-semibold active:scale-[0.99] transition-all"
            >
              Salvează Check-in (+15 puncte)
            </button>
          </form>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-white">
              Ultimele check-in-uri
            </h3>
            <span className="font-mono-nums text-xs text-rose-200/60">
              {state.afterCheckIns.length} salvate
            </span>
          </div>

          {state.afterCheckIns.length === 0 ? (
            <p className="text-xs text-rose-200/60">
              Încă nu aveți check-in-uri salvate. Primul check-in ajută AI-ul să înțeleagă ce vă aprinde cel mai tare.
            </p>
          ) : (
            <div className="space-y-3">
              {state.afterCheckIns.map((ci) => (
                <div
                  key={ci.id}
                  className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-white">
                      {ci.author} ·{' '}
                      <span className="text-rose-200/60 font-normal">
                        {new Date(ci.date).toLocaleDateString('ro-RO')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-nums text-xs font-semibold text-[#FDE68A]">
                        {ci.rating}/5 ★
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteCheckIn(ci.id)}
                        className="text-[11px] text-rose-200/50 hover:text-rose-300 min-h-[32px] px-1"
                      >
                        Șterge
                      </button>
                    </div>
                  </div>
                  {ci.likedMost && (
                    <p className="text-xs text-rose-100/90">
                      <strong className="text-[#FB7185]">A plăcut:</strong>{' '}
                      {ci.likedMost}
                    </p>
                  )}
                  {ci.repeatNext && (
                    <p className="text-xs text-rose-100/80">
                      <strong className="text-[#D4AF37]">De repetat:</strong>{' '}
                      {ci.repeatNext}
                    </p>
                  )}
                  {ci.changeNext && (
                    <p className="text-xs text-rose-200/70">
                      <strong>De ajustat:</strong> {ci.changeNext}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // QUIZ MODE
  if (quizPhase === 'privacy-shield') {
    const playerName = state.partners[activePlayer].name;
    const otherName = state.partners[activePlayer === 0 ? 1 : 0].name;
    return (
      <div className="rounded-3xl border border-[#E11D48]/35 bg-[#12090D] p-6 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[#2A0B15] flex items-center justify-center mx-auto">
          <EyeOff className="w-6 h-6 text-[#E11D48]" />
        </div>
        <h2 className="font-display text-2xl font-semibold text-white">
          Doar pentru {playerName}
        </h2>
        <p className="text-sm text-rose-100/80 max-w-md mx-auto leading-relaxed">
          Asigură-te că {otherName} nu se uită în ecran.{' '}
          {pendingNextPhase === 'fill'
            ? 'Răspunde sincer și în secret la preferințele tale.'
            : `Acum încerci să ghicești exact ce a răspuns ${otherName}.`}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 max-w-sm mx-auto">
          <button
            type="button"
            onClick={() => setQuizPhase(pendingNextPhase)}
            className="flex-1 min-h-[48px] rounded-2xl bg-[#E11D48] text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4" />
            <span>Sunt {playerName} · Încep</span>
          </button>
          <button
            type="button"
            onClick={() => setQuizPhase('hub')}
            className="min-h-[48px] px-4 rounded-2xl border border-white/15 bg-white/5 text-xs text-rose-100"
          >
            Înapoi
          </button>
        </div>
      </div>
    );
  }

  if (quizPhase === 'fill') {
    const playerName = state.partners[activePlayer].name;
    const answers =
      activePlayer === 0 ? state.quiz.p1Answers : state.quiz.p2Answers;
    const currentQ = filteredQuestions[qIndex] ?? filteredQuestions[0];
    const totalAvail = availableQuestions.length;
    const answeredAvail = availableQuestions.filter((q) => answers[q.id]).length;

    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs text-[#D4AF37] font-medium">
                Răspunsuri secrete · {playerName}
              </span>
              <h3 className="font-display text-xl font-semibold text-white">
                <span className="font-mono-nums">{answeredAvail}</span> /{' '}
                <span className="font-mono-nums">{totalAvail}</span> completate
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setQuizPhase('hub')}
              className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-[#240B14] text-xs font-semibold text-white"
            >
              Ascunde și ieși
            </button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  setQIndex(0);
                }}
                className={`min-h-[38px] px-3 rounded-xl text-xs whitespace-nowrap shrink-0 border transition-colors ${
                  categoryFilter === cat
                    ? 'border-[#E11D48] bg-[#E11D48] text-white font-semibold'
                    : 'border-white/10 bg-[#0A0608] text-rose-200/75'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {currentQ ? (
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-rose-200/65">
              <span>
                {currentQ.category} · Nivel {currentQ.intensity}/5
              </span>
              <span className="font-mono-nums">
                Întrebarea {qIndex + 1} din {filteredQuestions.length}
              </span>
            </div>

            <h3 className="font-display text-xl text-white leading-snug">
              {currentQ.question}
            </h3>

            <div className="space-y-2.5">
              {currentQ.options.map((opt) => {
                const selected = answers[currentQ.id] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelectFillAnswer(currentQ.id, opt)}
                    className={`w-full min-h-[48px] rounded-2xl border p-3.5 text-left text-sm transition-all flex items-center justify-between gap-3 ${
                      selected
                        ? 'border-[#E11D48] bg-[#2B0C17] text-white font-medium'
                        : 'border-white/10 bg-[#0A0608] text-rose-100/85 hover:bg-[#190B12]'
                    }`}
                  >
                    <span>{opt}</span>
                    {selected && (
                      <CheckCircle2 className="w-4 h-4 text-[#E11D48] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setQIndex((i) => Math.max(0, i - 1))}
                disabled={qIndex === 0}
                className="min-h-[44px] px-4 rounded-xl border border-white/10 bg-white/5 text-xs text-rose-100 disabled:opacity-40"
              >
                ← Anterioara
              </button>

              <button
                type="button"
                onClick={() => {
                  onDismissPermanent(currentQ.id);
                  setQIndex((i) =>
                    Math.max(0, Math.min(i, filteredQuestions.length - 2))
                  );
                }}
                className="min-h-[44px] px-3 rounded-xl text-xs text-rose-200/60 hover:text-rose-200 flex items-center gap-1.5"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Nu e pentru mine</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setQIndex((i) =>
                    Math.min(filteredQuestions.length - 1, i + 1)
                  )
                }
                disabled={qIndex >= filteredQuestions.length - 1}
                className="min-h-[44px] px-4 rounded-xl bg-white/10 text-xs text-white disabled:opacity-40"
              >
                Următoarea →
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 text-sm text-rose-200/70">
            Nu există întrebări disponibile în acest filtru.
          </div>
        )}
      </div>
    );
  }

  if (quizPhase === 'guess') {
    const guesserName = state.partners[activePlayer].name;
    const targetName = state.partners[activePlayer === 0 ? 1 : 0].name;
    const targetAnswers =
      activePlayer === 0 ? state.quiz.p2Answers : state.quiz.p1Answers;
    const guesses =
      activePlayer === 0
        ? state.quiz.p1GuessesForP2
        : state.quiz.p2GuessesForP1;

    const guessable = availableQuestions.filter((q) =>
      Boolean(targetAnswers[q.id])
    );
    const currentQ = guessable[qIndex] ?? guessable[0];
    const currentGuess = currentQ ? guesses[currentQ.id] : undefined;
    const isMatch =
      currentQ && currentGuess && currentGuess === targetAnswers[currentQ.id];

    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-[#D4AF37]">
              {guesserName} ghicește preferințele lui {targetName}
            </span>
            <h3 className="font-display text-xl font-semibold text-white">
              <span className="font-mono-nums">
                {guessable.filter((q) => guesses[q.id]).length}
              </span>{' '}
              / <span className="font-mono-nums">{guessable.length}</span> ghicite
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setQuizPhase('results')}
            className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold"
          >
            Vezi scorul
          </button>
        </div>

        {guessable.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-6 text-center space-y-3">
            <p className="text-sm text-rose-100/80">
              {targetName} nu a completat încă întrebările în secret.
            </p>
            <button
              type="button"
              onClick={() => setQuizPhase('hub')}
              className="min-h-[44px] px-5 rounded-xl bg-[#E11D48] text-white text-xs font-semibold"
            >
              Înapoi la hub
            </button>
          </div>
        ) : (
          currentQ && (
            <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
              <div className="flex items-center justify-between text-xs text-rose-200/65">
                <span>{currentQ.category}</span>
                <span className="font-mono-nums">
                  {qIndex + 1} din {guessable.length}
                </span>
              </div>

              <h3 className="font-display text-xl text-white">
                Cum crezi că a răspuns {targetName}: „{currentQ.question}”
              </h3>

              <div className="space-y-2.5">
                {currentQ.options.map((opt) => {
                  const chosen = currentGuess === opt;
                  const actuallyChosen = targetAnswers[currentQ.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectGuessAnswer(currentQ.id, opt)}
                      disabled={Boolean(currentGuess)}
                      className={`w-full min-h-[48px] rounded-2xl border p-3.5 text-left text-sm transition-all ${
                        currentGuess
                          ? actuallyChosen
                            ? 'border-emerald-500/60 bg-emerald-950/35 text-emerald-100 font-medium'
                            : chosen
                              ? 'border-rose-500/60 bg-rose-950/35 text-rose-200'
                              : 'border-white/10 bg-[#0A0608] text-rose-200/50'
                          : 'border-white/10 bg-[#0A0608] text-rose-100 hover:bg-[#190B12]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {currentGuess && (
                <div
                  className={`rounded-2xl border p-4 text-xs leading-relaxed ${
                    isMatch
                      ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-100'
                      : 'border-[#D4AF37]/40 bg-[#1B1208] text-[#FDE68A]'
                  }`}
                >
                  <strong>
                    {isMatch
                      ? `Ai nimerit perfect!`
                      : `Surpriză! ${targetName} a ales altceva.`}
                  </strong>{' '}
                  {currentQ.hotReaction}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setQIndex((i) => Math.max(0, i - 1))}
                  disabled={qIndex === 0}
                  className="min-h-[44px] px-4 rounded-xl border border-white/10 bg-white/5 text-xs text-rose-100 disabled:opacity-40"
                >
                  ← Anterioara
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setQIndex((i) => Math.min(guessable.length - 1, i + 1))
                  }
                  disabled={qIndex >= guessable.length - 1}
                  className="min-h-[44px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold disabled:opacity-40"
                >
                  Următoarea →
                </button>
              </div>
            </div>
          )
        )}
      </div>
    );
  }

  if (quizPhase === 'results') {
    const p1Score = getScoreSummary(
      state.quiz.p2Answers,
      state.quiz.p1GuessesForP2
    );
    const p2Score = getScoreSummary(
      state.quiz.p1Answers,
      state.quiz.p2GuessesForP1
    );

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-white">
            Scor & Reacții „Ce îți place mie”
          </h2>
          <button
            type="button"
            onClick={() => setQuizPhase('hub')}
            className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs text-white"
          >
            Înapoi
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              guesser: p1Name,
              target: p2Name,
              summary: p1Score,
              answers: state.quiz.p2Answers,
              guesses: state.quiz.p1GuessesForP2,
            },
            {
              guesser: p2Name,
              target: p1Name,
              summary: p2Score,
              answers: state.quiz.p1Answers,
              guesses: state.quiz.p2GuessesForP1,
            },
          ].map((card) => (
            <div
              key={card.guesser}
              className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-rose-200/75">
                  {card.guesser} despre {card.target}
                </span>
                <span className="font-mono-nums text-2xl font-bold text-[#FDE68A]">
                  {card.summary.pct}%
                </span>
              </div>
              <p className="text-xs text-rose-100/85 leading-relaxed">
                {card.summary.reaction}
              </p>
              <div className="text-[11px] font-mono-nums text-rose-200/60">
                {card.summary.matches} potriviri din {card.summary.total} ghicite
              </div>

              {card.summary.comparable.length > 0 && (
                <div className="pt-2 border-t border-white/10 space-y-2 max-h-72 overflow-y-auto pr-1">
                  {card.summary.comparable.map((q) => {
                    const hit = card.answers[q.id] === card.guesses[q.id];
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl bg-[#0A0608] p-3 text-xs space-y-1"
                      >
                        <div className="font-medium text-white">
                          {q.question}
                        </div>
                        <div className="text-emerald-300">
                          {card.target}: {card.answers[q.id]}
                        </div>
                        {!hit && (
                          <div className="text-rose-300">
                            Ghicit: {card.guesses[q.id]}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // HUB
  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-white">
            Chestionar „Ce îți place mie”
          </h2>
          <HelpCircle className="w-5 h-5 text-[#D4AF37] shrink-0" />
        </div>
        <p className="text-xs text-rose-200/75 leading-relaxed">
          {availableQuestions.length} întrebări directe despre dorințe, ritm, zone erogene și fantezii (respectă limita comună Nivel {effectiveMax}/5). Fiecare completează în secret, apoi celălalt ghicește.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {([0, 1] as const).map((idx) => {
          const name = state.partners[idx].name;
          const otherName = state.partners[idx === 0 ? 1 : 0].name;
          const filledCount = idx === 0 ? p1Count : p2Count;
          const guessCount = idx === 0 ? p1GuessCount : p2GuessCount;
          const otherFilledCount = idx === 0 ? p2Count : p1Count;

          const isMySyncedCard = !isSyncedDevice || idx === syncedSlot;

          return (
            <div
              key={idx}
              className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold text-white">
                  {name}
                </h3>
                <span className="font-mono-nums text-xs text-[#FDE68A]">
                  {filledCount}/{availableQuestions.length} completate
                </span>
              </div>

              {isMySyncedCard ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => startPrivateFlow(idx, 'fill')}
                    className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <EyeOff className="w-4 h-4" />
                    <span>Completează preferințele în secret</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startPrivateFlow(idx, 'guess')}
                    disabled={otherFilledCount === 0}
                    className="w-full min-h-[48px] rounded-2xl border border-[#D4AF37]/40 bg-[#1B1208] text-[#FDE68A] text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      Ghicește ce îi place lui {otherName} ({guessCount} ghicite)
                    </span>
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 text-xs text-rose-200/75 leading-relaxed space-y-1.5">
                  <p className="font-semibold text-white flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Secțiune privată pe telefonul lui {name}</span>
                  </p>
                  <p>
                    Răspunsurile lui {name} rămân secrete pe dispozitivul său. Când completează, poți ghici din cardul tău ce a ales și veți compara scorurile!
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setQuizPhase('results')}
          className="flex-1 min-h-[48px] rounded-2xl border border-white/15 bg-[#190B12] text-white text-sm font-semibold"
        >
          Compară scorurile & Reacțiile ({p1GuessCount + p2GuessCount} răspunsuri ghicite)
        </button>
        {(p1Count > 0 || p2Count > 0) && (
          <button
            type="button"
            onClick={() =>
              onSaveQuiz(
                {
                  p1Answers: {},
                  p2Answers: {},
                  p1GuessesForP2: {},
                  p2GuessesForP1: {},
                },
                0
              )
            }
            className="min-h-[48px] px-4 rounded-2xl border border-white/10 bg-white/5 text-xs text-rose-200/75 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Resetează chestionarul</span>
          </button>
        )}
      </div>
    </div>
  );
};
