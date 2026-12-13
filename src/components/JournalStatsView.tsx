import React, {useMemo, useState} from 'react';
import {
  BarChart3,
  BookOpen,
  Flame,
  Heart,
  History,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import {CATEGORIES, CATEGORY_MAP} from '../data/categories';
import {formatChallengeText} from '../data/challenges';
import {FANTASY_CATALOG} from '../data/fantasies';
import {KAMASUTRA_POSES} from '../data/kamasutra';
import {getAllChallenges} from '../lib/storage';
import {AppState, Challenge, JournalEntry} from '../types';

interface Props {
  state: AppState;
  onAddJournal: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onDeleteJournal: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onPlayFavorite: (challenge: Challenge) => void;
}

type SubTab = 'jurnal' | 'favorite' | 'statistici';

export const JournalStatsView: React.FC<Props> = ({
  state,
  onAddJournal,
  onDeleteJournal,
  onToggleFavorite,
  onPlayFavorite,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('jurnal');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [rating, setRating] = useState(5);
  const [author, setAuthor] = useState(state.partners[0].name);
  const [tagsText, setTagsText] = useState('');

  const allChallenges = getAllChallenges(state);
  const activePartner = state.partners[state.activePartnerIndex];
  const targetPartner = state.partners[state.activePartnerIndex === 0 ? 1 : 0];

  const favoriteChallenges = useMemo(
    () =>
      state.favoriteIds
        .map((id) => {
          const found = allChallenges.find((c) => c.id === id);
          if (found) return found;
          const pose = KAMASUTRA_POSES.find((p) => p.id === id);
          if (pose) {
            return {
              id: pose.id,
              category: 'pozitii',
              intensity: pose.intensity,
              title: `Kamasutra: ${pose.name}`,
              description: pose.setup,
              ruleOrTimer: `${Math.round(pose.durationSeconds / 60)} minute`,
              durationSeconds: pose.durationSeconds,
            } as Challenge;
          }
          return undefined;
        })
        .filter((c): c is Challenge => Boolean(c)),
    [allChallenges, state.favoriteIds]
  );

  const fantasyMatchesCount = useMemo(() => {
    return FANTASY_CATALOG.filter((f) => {
      const v1 = state.fantasyVotes.p1[f.id];
      const v2 = state.fantasyVotes.p2[f.id];
      return (v1 === 'da' || v1 === 'poate') && (v2 === 'da' || v2 === 'poate');
    }).length;
  }, [state.fantasyVotes]);

  const categoryStats = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const h of state.history) {
      if (h.status === 'completed') {
        counts[h.category] = (counts[h.category] ?? 0) + 1;
      }
    }
    const maxCount = Math.max(1, ...Object.values(counts));
    return CATEGORIES.map((cat) => ({
      cat,
      count: counts[cat.id] ?? 0,
      pct: Math.round(((counts[cat.id] ?? 0) / maxCount) * 100),
    })).sort((a, b) => b.count - a.count);
  }, [state.history]);

  const handleSubmitJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    onAddJournal({
      title: title.trim() || 'Notiță din seara noastră',
      content: content.trim(),
      rating,
      tags,
      author,
    });
    setTitle('');
    setContent('');
    setRating(5);
    setTagsText('');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#12090D] border border-white/10">
        <button
          type="button"
          onClick={() => setSubTab('jurnal')}
          className={`min-h-[44px] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            subTab === 'jurnal'
              ? 'bg-[#E11D48] text-white'
              : 'text-rose-200/75 hover:text-white'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Jurnal comun</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('favorite')}
          className={`min-h-[44px] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            subTab === 'favorite'
              ? 'bg-[#E11D48] text-white'
              : 'text-rose-200/75 hover:text-white'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Favorite ({favoriteChallenges.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('statistici')}
          className={`min-h-[44px] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            subTab === 'statistici'
              ? 'bg-[#E11D48] text-white'
              : 'text-rose-200/75 hover:text-white'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Statistici</span>
        </button>
      </div>

      {/* JURNAL COMUN */}
      {subTab === 'jurnal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmitJournal}
            className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-white">
              Adaugă în jurnalul vostru
            </h2>

            <div>
              <label
                htmlFor="j-title"
                className="block text-xs text-rose-200/70 mb-1"
              >
                Titlu sau moment
              </label>
              <input
                id="j-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Seara de vineri cu lumânări"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div>
              <label
                htmlFor="j-content"
                className="block text-xs text-rose-200/70 mb-1"
              >
                Ce v-a plăcut cel mai mult / de repetat
              </label>
              <textarea
                id="j-content"
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Notează poziția, replica, jocul sau ce a funcționat cel mai tare..."
                className="w-full rounded-xl border border-white/15 bg-[#0A0608] p-3 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs text-rose-200/70 mb-1.5">
                  Scris de
                </span>
                <select
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white"
                >
                  <option value={state.partners[0].name}>
                    {state.partners[0].name}
                  </option>
                  <option value={state.partners[1].name}>
                    {state.partners[1].name}
                  </option>
                  <option value="Amândoi">Amândoi</option>
                </select>
              </div>
              <div>
                <span className="block text-xs text-rose-200/70 mb-1.5">
                  Intensitate
                </span>
                <div className="flex items-center gap-1 min-h-[44px]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="min-h-[40px] min-w-[30px] flex items-center justify-center"
                      aria-label={`${n} flăcări`}
                    >
                      <Flame
                        className={`w-4 h-4 ${
                          n <= rating
                            ? 'fill-[#E11D48] text-[#E11D48]'
                            : 'text-white/20'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="j-tags"
                className="block text-xs text-rose-200/70 mb-1"
              >
                Etichete (opțional, separate prin virgulă)
              </label>
              <input
                id="j-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="ulei, ochi legați, hotel"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Salvează în jurnal</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {state.journal.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center">
                <BookOpen className="w-8 h-8 text-[#D4AF37] mx-auto mb-3 opacity-80" />
                <p className="text-sm text-rose-100/80">
                  Jurnalul vostru este gol. Notați aici seriile memorabile, pozițiile preferate și lucrurile pe care vreți să le repetați.
                </p>
              </div>
            ) : (
              state.journal.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-2xl border border-white/10 bg-[#12090D] p-5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-rose-200/65">
                        {entry.author} ·{' '}
                        {new Date(entry.date).toLocaleDateString('ro-RO', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        · {entry.rating}/5 intensitate
                      </div>
                      <h3 className="mt-1 font-display text-lg font-semibold text-white">
                        {entry.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteJournal(entry.id)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-rose-200/45 hover:text-rose-300"
                      aria-label="Șterge notița"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-rose-50/90 leading-relaxed whitespace-pre-line">
                    {entry.content}
                  </p>
                  {entry.tags.length > 0 && (
                    <p className="text-xs text-[#D4AF37] pt-1">
                      {entry.tags.join(' · ')}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* FAVORITE & ISTORIC */}
      {subTab === 'favorite' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-white px-1">
              Favorite ({favoriteChallenges.length})
            </h2>
            {favoriteChallenges.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] p-6 text-sm text-rose-200/70">
                Apasă inimioara pe orice provocare care v-a plăcut ca să o păstrați aici.
              </div>
            ) : (
              favoriteChallenges.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-2xl border border-white/10 bg-[#12090D] p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex-1">
                    <div className="text-xs text-[#D4AF37]">
                      {CATEGORY_MAP[ch.category]?.shortName} · Nivel {ch.intensity}/5
                    </div>
                    <h3 className="mt-1 font-semibold text-white text-base">
                      {formatChallengeText(
                        ch.title,
                        activePartner.name,
                        targetPartner.name
                      )}
                    </h3>
                    <p className="mt-1 text-xs text-rose-100/75 line-clamp-2">
                      {formatChallengeText(
                        ch.description,
                        activePartner.name,
                        targetPartner.name
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPlayFavorite(ch)}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-[#E11D48] text-white flex items-center justify-center"
                      aria-label="Joacă această provocare"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(ch.id)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#E11D48]"
                      aria-label="Elimină de la favorite"
                    >
                      <Heart className="w-5 h-5 fill-[#E11D48]" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-white px-1 flex items-center gap-2">
              <History className="w-5 h-5 text-[#D4AF37]" />
              <span>Istoric recent ({state.history.length})</span>
            </h2>
            {state.history.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] p-6 text-sm text-rose-200/70">
                Încă nu ați marcat nicio provocare ca îndeplinită.
              </div>
            ) : (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] divide-y divide-white/10">
                {state.history.slice(0, 20).map((entry) => (
                  <div key={entry.id} className="p-4">
                    <div className="text-xs text-rose-200/60">
                      {entry.activePartner} → {entry.targetPartner} · Nivel{' '}
                      {entry.intensity}/5 ·{' '}
                      {new Date(entry.completedAt).toLocaleDateString('ro-RO', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </div>
                    <h4 className="mt-1 text-sm font-semibold text-white">
                      {entry.title}
                    </h4>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STATISTICI */}
      {subTab === 'statistici' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-white/10 bg-[#12090D] p-4">
              <div className="text-xs text-rose-200/65">Seri împreună</div>
              <div className="mt-1 font-mono-nums text-3xl font-bold text-white">
                {state.sessionsCount}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#12090D] p-4">
              <div className="text-xs text-rose-200/65">
                Provocări îndeplinite
              </div>
              <div className="mt-1 font-mono-nums text-3xl font-bold text-[#E11D48]">
                {state.history.length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#12090D] p-4">
              <div className="text-xs text-rose-200/65">Favorite salvate</div>
              <div className="mt-1 font-mono-nums text-3xl font-bold text-[#D4AF37]">
                {favoriteChallenges.length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#12090D] p-4">
              <div className="text-xs text-rose-200/65">Potriviri fantezii</div>
              <div className="mt-1 font-mono-nums text-3xl font-bold text-white">
                {fantasyMatchesCount}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
            <h3 className="font-display text-lg font-semibold text-white">
              Categorii preferate
            </h3>
            <div className="space-y-3">
              {categoryStats.map(({cat, count, pct}) => (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-rose-50/90">{cat.name}</span>
                    <span className="font-mono-nums text-rose-200/70">
                      {count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E11D48] to-[#D4AF37]"
                      style={{width: `${count === 0 ? 0 : Math.max(6, pct)}%`}}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
