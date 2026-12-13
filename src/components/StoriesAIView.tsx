import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  BookOpen,
  Compass,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {getEffectiveMaxIntensity} from '../lib/storage';
import {AppState, EroticStory, IntensityLevel} from '../types';

interface Props {
  state: AppState;
  onSaveStory: (story: EroticStory) => void;
  onDeleteStory: (id: string) => void;
}

const SETTING_SUGGESTIONS = [
  'Dormitor la lumina lumânărilor',
  'Cameră de hotel la etajul 12',
  'Mașină parcată într-un loc retras noaptea',
  'Duș fierbinte cu abur',
  'Living pe canapea după o petrecere',
  'Cabană izolată la munte lângă șemineu',
];

const SCENARIO_SUGGESTIONS = [
  'O noapte în care unul conduce absolut tot fără refuz',
  'Întâlnire secretă ca doi străini într-un bar',
  'Masaj lent cu ulei cald care escaladează exploziv',
  'Reîntâlnire după o săptămână de dor intens',
  'Joc cu eșarfă la ochi și surprize senzoriale',
];

export const StoriesAIView: React.FC<Props> = ({
  state,
  onSaveStory,
  onDeleteStory,
}) => {
  const isOnline = useOnlineStatus();
  const effectiveMax = getEffectiveMaxIntensity(state);

  const [viewMode, setViewMode] = useState<'create' | 'library'>('create');
  const [setting, setSetting] = useState(SETTING_SUGGESTIONS[0]);
  const [scenario, setScenario] = useState(SCENARIO_SUGGESTIONS[0]);
  const [initiator, setInitiator] = useState(state.partners[0].name);
  const [intensity, setIntensity] = useState<IntensityLevel>(
    Math.min(4, effectiveMax) as IntensityLevel
  );
  const [readingMode, setReadingMode] = useState<'together' | 'turns'>(
    'together'
  );
  const [directionPrompt, setDirectionPrompt] = useState('');
  const [showRedirectBox, setShowRedirectBox] = useState(false);

  const [activeStory, setActiveStory] = useState<EroticStory | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedFeedback, setSavedFeedback] = useState('');

  const callStoryApi = async (
    mode: 'start' | 'continue' | 'redirect' | 'softer' | 'hotter',
    targetStory: EroticStory | null,
    nextIntensity: IntensityLevel,
    redirectText = ''
  ) => {
    if (!isOnline) {
      setError(
        'Ești offline. Poți reciti poveștile salvate în bibliotecă sau să te reconectezi pentru capitole noi.'
      );
      return;
    }
    setLoading(true);
    setError('');
    try {
      const nextChapterNum = targetStory
        ? targetStory.chapters.length + 1
        : 1;
      const previousSummary = targetStory
        ? targetStory.chapters
            .slice(-2)
            .map((c) => `Cap. ${c.chapterNumber} (${c.title}): ${c.content}`)
            .join('\n\n')
        : '';

      const resp = await fetch('/api/story', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          mode,
          partner1: state.partners[0].name,
          partner2: state.partners[1].name,
          initiator: targetStory?.initiator ?? initiator,
          setting: targetStory?.setting ?? setting,
          scenario: targetStory?.scenario ?? scenario,
          intensity: Math.min(effectiveMax, nextIntensity),
          chapterNumber: nextChapterNum,
          previousSummary,
          directionPrompt: redirectText,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data.error || 'Nu am putut genera capitolul.');
      }

      const newChapter = {
        chapterNumber: nextChapterNum,
        title: data.chapterTitle || `Capitolul ${nextChapterNum}`,
        content: data.content || '',
        intensity: Math.min(effectiveMax, nextIntensity) as IntensityLevel,
        directionNote: redirectText || undefined,
      };

      const now = new Date().toISOString();
      const updatedStory: EroticStory = targetStory
        ? {
            ...targetStory,
            intensity: Math.min(effectiveMax, nextIntensity) as IntensityLevel,
            chapters: [...targetStory.chapters, newChapter],
            updatedAt: now,
          }
        : {
            id: `st-${Date.now()}`,
            title: data.storyTitle || 'Povestea noastră secretă',
            setting,
            scenario,
            initiator,
            intensity: Math.min(effectiveMax, nextIntensity) as IntensityLevel,
            chapters: [newChapter],
            createdAt: now,
            updatedAt: now,
          };

      setActiveStory(updatedStory);
      setIntensity(updatedStory.intensity);
      setShowRedirectBox(false);
      setDirectionPrompt('');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Eroare la generarea poveștii.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Switcher Create vs Library */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#12090D] border border-white/10">
        <button
          type="button"
          onClick={() => setViewMode('create')}
          className={`min-h-[44px] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            viewMode === 'create'
              ? 'bg-[#E11D48] text-white'
              : 'text-rose-200/75'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Poveste AI pe capitole</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('library')}
          className={`min-h-[44px] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            viewMode === 'library'
              ? 'bg-[#E11D48] text-white'
              : 'text-rose-200/75'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Biblioteca ({state.savedStories.length})</span>
        </button>
      </div>

      {viewMode === 'library' ? (
        <div className="space-y-3">
          {state.savedStories.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center space-y-3">
              <BookOpen className="w-8 h-8 text-[#D4AF37] mx-auto opacity-80" />
              <p className="text-sm text-rose-100/80">
                Biblioteca este goală. Generează o poveste și apasă „Salvează în bibliotecă” ca să o puteți reciti și offline.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.savedStories.map((story) => (
                <article
                  key={story.id}
                  className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-[#D4AF37]">
                      {story.chapters.length}{' '}
                      {story.chapters.length === 1 ? 'capitol' : 'capitole'} ·
                      Nivel {story.intensity}/5
                    </div>
                    <h3 className="mt-1 font-display text-xl font-semibold text-white">
                      {story.title}
                    </h3>
                    <p className="mt-1 text-xs text-rose-200/70">
                      {story.setting} · Inițiator: {story.initiator}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStory(story);
                        setIntensity(
                          Math.min(effectiveMax, story.intensity) as IntensityLevel
                        );
                        setViewMode('create');
                      }}
                      className="flex-1 min-h-[44px] rounded-xl bg-[#E11D48] text-white text-xs font-semibold"
                    >
                      Citește / Continuă
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStory(story.id)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-white/10 bg-white/5 text-rose-200/60 hover:text-rose-300 flex items-center justify-center"
                      aria-label="Șterge povestea"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : !activeStory ? (
        /* STORY SETUP */
        <form
          onSubmit={(e) => {
            e.preventDefault();
            callStoryApi('start', null, intensity);
          }}
          className="max-w-2xl mx-auto rounded-3xl border border-white/10 bg-[#12090D] p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Povestea voastră erotică personalizată
            </h2>
            <p className="text-xs text-rose-200/70 mt-1">
              Scrisă cu numele {state.partners[0].name} și{' '}
              {state.partners[1].name}, pe capitole, în limita voastră (Nivel{' '}
              {effectiveMax}/5).
            </p>
          </div>

          <div>
            <label className="block text-xs text-rose-200/70 mb-1.5">
              Locul poveștii
            </label>
            <input
              type="text"
              value={setting}
              onChange={(e) => setSetting(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {SETTING_SUGGESTIONS.slice(0, 4).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSetting(s)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-rose-100/80"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-rose-200/70 mb-1.5">
              Scenariu sau fantezie de pornire
            </label>
            <textarea
              rows={2}
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0A0608] p-3 text-sm text-white focus:outline-none focus:border-[#E11D48]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {SCENARIO_SUGGESTIONS.slice(0, 3).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScenario(sc)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-rose-100/80 text-left"
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs text-rose-200/70 mb-1.5">
                Cine conduce acțiunea?
              </span>
              <div className="grid grid-cols-2 gap-1.5 bg-[#0A0608] p-1 rounded-xl border border-white/10">
                {state.partners.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setInitiator(p.name)}
                    className={`min-h-[42px] rounded-lg text-xs font-medium ${
                      initiator === p.name
                        ? 'bg-[#E11D48] text-white'
                        : 'text-rose-200/70'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs text-rose-200/70 mb-1.5">
                Intensitate (limită {effectiveMax}/5 —{' '}
                {INTENSITY_LABELS[effectiveMax]?.name})
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => {
                  const locked = lvl > effectiveMax;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={locked}
                      onClick={() => setIntensity(lvl)}
                      className={`min-h-[44px] rounded-xl font-mono-nums text-sm font-semibold ${
                        locked
                          ? 'bg-white/[0.03] text-white/20 cursor-not-allowed'
                          : intensity === lvl
                            ? 'bg-[#E11D48] text-white'
                            : 'bg-[#1D0C14] text-rose-100/80'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {!isOnline && (
            <div className="rounded-xl border border-amber-500/30 bg-[#1B1206] p-3 text-xs text-amber-200 flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                Offline: poți citi poveștile salvate din „Biblioteca”.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !isOnline}
            className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Se scrie Capitolul 1...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generează Capitolul 1</span>
              </>
            )}
          </button>
        </form>
      ) : (
        /* STORY CHAPTER READER */
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#12090D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#D4AF37]">
                {activeStory.setting} · Nivel {activeStory.intensity}/5
              </div>
              <h2 className="mt-0.5 font-display text-2xl font-semibold text-white">
                {activeStory.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0A0608] border border-white/10">
                <button
                  type="button"
                  onClick={() => setReadingMode('together')}
                  className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-medium ${
                    readingMode === 'together'
                      ? 'bg-[#E11D48] text-white'
                      : 'text-rose-200/70'
                  }`}
                >
                  Citim împreună
                </button>
                <button
                  type="button"
                  onClick={() => setReadingMode('turns')}
                  className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-medium ${
                    readingMode === 'turns'
                      ? 'bg-[#E11D48] text-white'
                      : 'text-rose-200/70'
                  }`}
                >
                  Citim pe rând
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveStory(null);
                  setError('');
                }}
                className="min-h-[40px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Poveste nouă</span>
              </button>
            </div>
          </div>

          {/* Chapters */}
          <div className="space-y-4">
            {activeStory.chapters.map((ch, idx) => {
              const readerName = state.partners[idx % 2].name;
              return (
                <article
                  key={ch.chapterNumber}
                  className="rounded-3xl border border-white/10 bg-[#12090D] p-5 sm:p-6 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#D4AF37]">
                    <span>
                      Capitolul {ch.chapterNumber} · {ch.title}
                    </span>
                    <span className="text-rose-200/70">
                      {readingMode === 'turns'
                        ? `Citește cu voce tare: ${readerName}`
                        : `Nivel ${ch.intensity}/5`}
                    </span>
                  </div>
                  <div className="text-[15px] sm:text-base text-rose-50/95 leading-relaxed whitespace-pre-line">
                    {ch.content}
                  </div>
                </article>
              );
            })}
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {savedFeedback && (
            <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#1B0D12] p-3 text-xs font-medium text-[#FDE68A]">
              {savedFeedback}
            </div>
          )}

          {/* Story Controls */}
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                disabled={loading || !isOnline}
                onClick={() =>
                  callStoryApi('continue', activeStory, activeStory.intensity)
                }
                className="min-h-[48px] rounded-xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Continuă</span>
              </button>

              <button
                type="button"
                disabled={loading || !isOnline}
                onClick={() => setShowRedirectBox((v) => !v)}
                className="min-h-[48px] rounded-xl border border-white/15 bg-white/5 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Compass className="w-4 h-4 text-[#D4AF37]" />
                <span>Schimbă direcția</span>
              </button>

              <button
                type="button"
                disabled={
                  loading || !isOnline || activeStory.intensity >= effectiveMax
                }
                onClick={() =>
                  callStoryApi(
                    'hotter',
                    activeStory,
                    Math.min(effectiveMax, activeStory.intensity + 1) as IntensityLevel
                  )
                }
                className="min-h-[48px] rounded-xl border border-[#E11D48]/35 bg-[#230B14] text-rose-100 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <ArrowUp className="w-4 h-4 text-[#E11D48]" />
                <span>Mai intens</span>
              </button>

              <button
                type="button"
                disabled={loading || !isOnline || activeStory.intensity <= 1}
                onClick={() =>
                  callStoryApi(
                    'softer',
                    activeStory,
                    Math.max(1, activeStory.intensity - 1) as IntensityLevel
                  )
                }
                className="min-h-[48px] rounded-xl border border-white/15 bg-white/5 text-rose-100 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <ArrowDown className="w-4 h-4 text-[#D4AF37]" />
                <span>Mai blând</span>
              </button>
            </div>

            {showRedirectBox && (
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <input
                  type="text"
                  value={directionPrompt}
                  onChange={(e) => setDirectionPrompt(e.target.value)}
                  placeholder="Ex: Apare o eșarfă pentru ochi sau se mută pe canapea..."
                  className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    callStoryApi(
                      'redirect',
                      activeStory,
                      activeStory.intensity,
                      directionPrompt
                    )
                  }
                  className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold shrink-0"
                >
                  Rescrie direcția
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onSaveStory(activeStory);
                setSavedFeedback(
                  'Povestea a fost salvată în bibliotecă (disponibilă și offline).'
                );
                window.setTimeout(() => setSavedFeedback(''), 3000);
              }}
              className="w-full min-h-[46px] rounded-xl border border-[#D4AF37]/35 bg-[#1B0D12] text-[#FDE68A] text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Bookmark className="w-4 h-4" />
              <span>Salvează în bibliotecă</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
