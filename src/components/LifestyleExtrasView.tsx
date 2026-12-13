import React, {useState} from 'react';
import {
  Ban,
  Calendar,
  Check,
  ExternalLink,
  ListChecks,
  Music,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {
  getSpotifySearchUrl,
  getYouTubeSearchUrl,
  THEMATIC_PLAYLISTS,
  WISHLIST_CATEGORY_LABELS,
} from '../data/stage2Content';
import {getEffectiveMaxIntensity, getTodayKey} from '../lib/storage';
import {
  AppState,
  BucketListItem,
  CustomPlaylistTrack,
  IntensityLevel,
  PlaylistMood,
  WishlistCategory,
  WishlistItem,
} from '../types';

interface Props {
  state: AppState;
  mode: 'bucket' | 'playlists' | 'wishlist';
  onToggleBucketItem: (id: string, completedDate?: string) => void;
  onAddBucketItem: (
    item: Omit<BucketListItem, 'id' | 'completed'>
  ) => void;
  onAddCustomTrack: (track: Omit<CustomPlaylistTrack, 'id'>) => void;
  onUpdateWishlistStatus: (
    id: string,
    status: WishlistItem['status'],
    note?: string
  ) => void;
  onAddWishlistItem: (
    item: Omit<WishlistItem, 'id' | 'status' | 'updatedAt'>
  ) => void;
  onDismissPermanent: (id: string) => void;
}

export const LifestyleExtrasView: React.FC<Props> = ({
  state,
  mode,
  onToggleBucketItem,
  onAddBucketItem,
  onAddCustomTrack,
  onUpdateWishlistStatus,
  onAddWishlistItem,
  onDismissPermanent,
}) => {
  const effectiveMax = getEffectiveMaxIntensity(state);

  // Bucket List state
  const [bucketTitle, setBucketTitle] = useState('');
  const [bucketDesc, setBucketDesc] = useState('');
  const [bucketIntensity, setBucketIntensity] = useState<IntensityLevel>(
    Math.min(3, effectiveMax) as IntensityLevel
  );

  // Playlist state
  const [selectedMood, setSelectedMood] = useState<PlaylistMood>('obraznic');
  const [trackArtist, setTrackArtist] = useState('');
  const [trackTitle, setTrackTitle] = useState('');

  // Wishlist state
  const [wishCatFilter, setWishCatFilter] = useState<WishlistCategory | 'all'>(
    'all'
  );
  const [wishTitle, setWishTitle] = useState('');
  const [wishCat, setWishCat] = useState<WishlistCategory>('lenjerie');
  const [wishNote, setWishNote] = useState('');
  const [wishAuthor, setWishAuthor] = useState(state.partners[0].name);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteValue, setEditingNoteValue] = useState('');

  if (mode === 'bucket') {
    const visibleBucket = state.bucketList.filter(
      (b) => !state.dismissedIds.includes(b.id) && b.intensity <= effectiveMax
    );
    const doneCount = visibleBucket.filter((b) => b.completed).length;

    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-[#E11D48]" />
              <span>Bucket list în doi (1 an)</span>
            </h2>
            <p className="text-xs text-rose-200/70 mt-1">
              Lucruri fierbinți de bifat împreună în următoarele 12 luni · Nivel{' '}
              {effectiveMax}/5 ({INTENSITY_LABELS[effectiveMax]?.name}).
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="font-mono-nums text-2xl font-bold text-[#FDE68A]">
              {doneCount}/{visibleBucket.length}
            </span>
            <span className="block text-[11px] text-rose-200/60">
              îndeplinite
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add custom bucket item */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!bucketTitle.trim()) return;
              onAddBucketItem({
                title: bucketTitle.trim(),
                description:
                  bucketDesc.trim() || 'Dorință adăugată de voi doi.',
                intensity: Math.min(effectiveMax, bucketIntensity) as IntensityLevel,
                isCustom: true,
              });
              setBucketTitle('');
              setBucketDesc('');
            }}
            className="lg:col-span-4 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3.5"
          >
            <h3 className="font-display text-lg font-semibold text-white">
              Adaugă pe lista voastră
            </h3>
            <input
              type="text"
              required
              value={bucketTitle}
              onChange={(e) => setBucketTitle(e.target.value)}
              placeholder="Ex: Escapadă la cabană cu jacuzzi"
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
            />
            <textarea
              rows={2}
              value={bucketDesc}
              onChange={(e) => setBucketDesc(e.target.value)}
              placeholder="Detalii sau condiții..."
              className="w-full rounded-xl border border-white/15 bg-[#0A0608] p-3 text-sm text-white focus:outline-none focus:border-[#E11D48]"
            />
            <div>
              <span className="block text-xs text-rose-200/70 mb-1.5">
                Intensitate (max {effectiveMax}/5)
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => {
                  const locked = lvl > effectiveMax;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={locked}
                      onClick={() => setBucketIntensity(lvl)}
                      className={`min-h-[40px] rounded-xl font-mono-nums text-xs font-semibold ${
                        locked
                          ? 'bg-white/[0.03] text-white/20 cursor-not-allowed'
                          : bucketIntensity === lvl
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
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-2xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Adaugă în Bucket list</span>
            </button>
          </form>

          {/* List */}
          <div className="lg:col-span-8 space-y-2.5">
            {visibleBucket.map((item) => (
              <article
                key={item.id}
                className={`rounded-2xl border p-4 flex items-start justify-between gap-3 transition-colors ${
                  item.completed
                    ? 'border-[#D4AF37]/40 bg-[#180E12]'
                    : 'border-white/10 bg-[#12090D]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleBucketItem(item.id, getTodayKey())}
                  className={`mt-0.5 w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                    item.completed
                      ? 'bg-[#E11D48] border-[#E11D48] text-white'
                      : 'border-white/25 bg-[#0A0608] text-transparent'
                  }`}
                  aria-label="Bifează ca făcut"
                >
                  <Check className="w-4 h-4" />
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#D4AF37]">
                    <span className="font-mono-nums">
                      Nivel {item.intensity}/5
                    </span>
                    {item.completed && item.completedDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#FDE68A]">
                          <Calendar className="w-3 h-3" />
                          Făcut pe{' '}
                          {new Date(item.completedDate).toLocaleDateString(
                            'ro-RO'
                          )}
                        </span>
                      </>
                    )}
                  </div>
                  <h4
                    className={`mt-0.5 text-sm font-semibold ${
                      item.completed
                        ? 'text-[#FDE68A]'
                        : 'text-white'
                    }`}
                  >
                    {item.title}
                  </h4>
                  <p className="mt-0.5 text-xs text-rose-100/75">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDismissPermanent(item.id)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-rose-300/60 hover:text-rose-200 shrink-0"
                  title="Nu e pentru mine"
                >
                  <Ban className="w-4 h-4" />
                </button>
              </article>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'playlists') {
    const activePlaylist =
      THEMATIC_PLAYLISTS.find((p) => p.mood === selectedMood) ??
      THEMATIC_PLAYLISTS[0];
    const customMoodTracks = state.customTracks.filter(
      (t) => t.mood === activePlaylist.mood
    );

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {THEMATIC_PLAYLISTS.map((pl) => {
            const active = pl.mood === selectedMood;
            return (
              <button
                key={pl.mood}
                type="button"
                onClick={() => setSelectedMood(pl.mood)}
                className={`min-h-[54px] rounded-2xl border p-3 text-left transition-all ${
                  active
                    ? 'border-[#E11D48] bg-[#240B15] text-white'
                    : 'border-white/10 bg-[#12090D] text-rose-200/75'
                }`}
              >
                <div className="text-xs font-semibold">{pl.name}</div>
                <div className="text-[11px] text-[#D4AF37] mt-0.5">
                  {pl.subtitle.split('·')[0]}
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#12090D] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#D4AF37]">{activePlaylist.subtitle}</div>
              <h2 className="mt-0.5 font-display text-2xl font-semibold text-white flex items-center gap-2">
                <Music className="w-5 h-5 text-[#E11D48]" />
                <span>{activePlaylist.name}</span>
              </h2>
              <p className="mt-1 text-xs text-rose-100/80">
                {activePlaylist.description}
              </p>
            </div>
            {activePlaylist.recommendedIntensity > effectiveMax && (
              <span className="text-xs text-amber-200/80 shrink-0">
                Atmosferă mai intensă decât Nivel {effectiveMax}/5
              </span>
            )}
          </div>

          <div className="divide-y divide-white/10">
            {[
              ...customMoodTracks.map((t) => ({...t, vibe: 'Adăugată de voi'})),
              ...activePlaylist.tracks,
            ].map((track) => (
              <div
                key={track.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {track.artist} — {track.title}
                  </p>
                  <p className="text-xs text-rose-200/65">{track.vibe}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={getSpotifySearchUrl(track.artist, track.title)}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[40px] px-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white inline-flex items-center gap-1.5"
                  >
                    <span>Spotify</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={getYouTubeSearchUrl(track.artist, track.title)}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[40px] px-3 rounded-xl border border-[#E11D48]/35 bg-[#240B15] hover:bg-[#310E1C] text-xs font-medium text-rose-100 inline-flex items-center gap-1.5"
                  >
                    <span>YouTube</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Add custom track */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!trackArtist.trim() || !trackTitle.trim()) return;
              onAddCustomTrack({
                mood: activePlaylist.mood,
                artist: trackArtist.trim(),
                title: trackTitle.trim(),
              });
              setTrackArtist('');
              setTrackTitle('');
            }}
            className="pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={trackArtist}
              onChange={(e) => setTrackArtist(e.target.value)}
              placeholder="Artist"
              className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white"
            />
            <input
              type="text"
              value={trackTitle}
              onChange={(e) => setTrackTitle(e.target.value)}
              placeholder="Nume piesă"
              className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Adaugă piesă</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // WISHLIST COMUN
  const visibleWishlist = state.wishlist.filter(
    (w) =>
      !state.dismissedIds.includes(w.id) &&
      w.intensity <= effectiveMax &&
      (wishCatFilter === 'all' || w.category === wishCatFilter)
  );

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#E11D48]" />
            <span>Wishlist comun</span>
          </h2>
          <p className="text-xs text-rose-200/70 mt-1">
            Lenjerie, costume, jucării și accesorii în limita voastră (Nivel {effectiveMax}/5).
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setWishCatFilter('all')}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-medium ${
              wishCatFilter === 'all'
                ? 'bg-[#E11D48] text-white'
                : 'bg-white/5 text-rose-200/75'
            }`}
          >
            Toate
          </button>
          {(Object.keys(WISHLIST_CATEGORY_LABELS) as WishlistCategory[]).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setWishCatFilter(cat)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-medium ${
                  wishCatFilter === cat
                    ? 'bg-[#E11D48] text-white'
                    : 'bg-white/5 text-rose-200/75'
                }`}
              >
                {WISHLIST_CATEGORY_LABELS[cat]}
              </button>
            )
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!wishTitle.trim()) return;
            onAddWishlistItem({
              category: wishCat,
              title: wishTitle.trim(),
              description: 'Adăugat în wishlist-ul vostru comun.',
              intensity: Math.min(3, effectiveMax) as IntensityLevel,
              note: wishNote.trim(),
              addedBy: wishAuthor,
              isCustom: true,
            });
            setWishTitle('');
            setWishNote('');
          }}
          className="lg:col-span-4 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3.5"
        >
          <h3 className="font-display text-lg font-semibold text-white">
            Adaugă o dorință nouă
          </h3>
          <select
            value={wishCat}
            onChange={(e) => setWishCat(e.target.value as WishlistCategory)}
            className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-sm text-white"
          >
            {(Object.keys(WISHLIST_CATEGORY_LABELS) as WishlistCategory[]).map(
              (cat) => (
                <option key={cat} value={cat}>
                  {WISHLIST_CATEGORY_LABELS[cat]}
                </option>
              )
            )}
          </select>
          <input
            type="text"
            required
            value={wishTitle}
            onChange={(e) => setWishTitle(e.target.value)}
            placeholder="Ex: Set satin negru sau inel vibrator"
            className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white"
          />
          <input
            type="text"
            value={wishNote}
            onChange={(e) => setWishNote(e.target.value)}
            placeholder="Notiță (mărime, culoare, preferință...)"
            className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white"
          />
          <select
            value={wishAuthor}
            onChange={(e) => setWishAuthor(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white"
          >
            <option value={state.partners[0].name}>
              Propus de {state.partners[0].name}
            </option>
            <option value={state.partners[1].name}>
              Propus de {state.partners[1].name}
            </option>
            <option value="Amândoi">Amândoi</option>
          </select>
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-2xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Adaugă în Wishlist</span>
          </button>
        </form>

        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleWishlist.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-white/10 bg-[#12090D] p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#D4AF37]">
                  <span>
                    {WISHLIST_CATEGORY_LABELS[item.category]} · {item.addedBy}
                  </span>
                  <span className="font-mono-nums">
                    Nivel {item.intensity}/5
                  </span>
                </div>
                <h4 className="mt-1 font-display text-lg font-semibold text-white">
                  {item.title}
                </h4>
                <p className="mt-1 text-xs text-rose-100/75">
                  {item.description}
                </p>

                {editingNoteId === item.id ? (
                  <div className="mt-2 flex gap-1.5">
                    <input
                      type="text"
                      value={editingNoteValue}
                      onChange={(e) => setEditingNoteValue(e.target.value)}
                      placeholder="Mărime, culoare, detalii..."
                      className="flex-1 min-h-[38px] rounded-lg border border-white/15 bg-[#0A0608] px-2.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateWishlistStatus(
                          item.id,
                          item.status,
                          editingNoteValue
                        );
                        setEditingNoteId(null);
                      }}
                      className="min-h-[38px] px-2.5 rounded-lg bg-[#D4AF37] text-[#070507] text-xs font-semibold"
                    >
                      OK
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteId(item.id);
                      setEditingNoteValue(item.note);
                    }}
                    className="mt-2 text-[11px] text-[#FDE68A] hover:underline"
                  >
                    {item.note ? `Notă: ${item.note}` : '+ Adaugă notiță (mărime/culoare)'}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
                {(['dorim', 'cumparat', 'incercat'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateWishlistStatus(item.id, st)}
                    className={`flex-1 min-h-[38px] rounded-lg text-[11px] font-medium transition-colors ${
                      item.status === st
                        ? st === 'incercat'
                          ? 'bg-[#E11D48] text-white'
                          : st === 'cumparat'
                            ? 'bg-[#D4AF37] text-[#070507]'
                            : 'bg-white/15 text-white'
                        : 'bg-white/5 text-rose-200/65'
                    }`}
                  >
                    {st === 'dorim'
                      ? 'Dorim'
                      : st === 'cumparat'
                        ? 'Cumpărat'
                        : 'Încercat ✓'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onDismissPermanent(item.id)}
                  className="min-h-[38px] min-w-[38px] rounded-lg bg-white/[0.03] text-rose-300/65 flex items-center justify-center"
                  title="Nu e pentru mine"
                >
                  <Ban className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
