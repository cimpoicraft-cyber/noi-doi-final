import React, {useRef, useState} from 'react';
import {CheckSquare, Plus, Search} from 'lucide-react';

interface Props {
  onExitDisguise: () => void;
}

interface MundaneNote {
  id: string;
  title: string;
  body: string;
  updated: string;
}

const DEFAULT_NOTES: MundaneNote[] = [
  {
    id: 'n1',
    title: 'Listă cumpărături weekend',
    body: 'Apă plată, cafea boabe, roșii cherry, pâine integrală, detergent rufe, fructe, unt.',
    updated: 'Azi, 10:14',
  },
  {
    id: 'n2',
    title: 'Facturi și utilități lunare',
    body: 'Energie electrică - achitat\nInternet & TV - scadent pe 20\nÎntreținere bloc - de verificat la avizier.',
    updated: 'Ieri',
  },
  {
    id: 'n3',
    title: 'Revizie mașină & anvelope',
    body: 'Verificare presiune roți, schimb ulei la 15.000 km, programare ITP luna viitoare.',
    updated: 'Marți',
  },
  {
    id: 'n4',
    title: 'Idei cadou familie',
    body: 'Set ceșcuțe espresso, voucher librărie, plantă de interior.',
    updated: '12 Nov',
  },
];

export const DisguiseScreen: React.FC<Props> = ({onExitDisguise}) => {
  const [notes, setNotes] = useState<MundaneNote[]>(DEFAULT_NOTES);
  const [query, setQuery] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  // Triple-tap the title "Notițe Rapide" to secretly return to Noi Doi
  const handleSecretTap = () => {
    tapCountRef.current += 1;
    if (tapTimerRef.current) {
      window.clearTimeout(tapTimerRef.current);
    }
    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      onExitDisguise();
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 900);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() && !newBody.trim()) return;
    setNotes((prev) => [
      {
        id: String(Date.now()),
        title: newTitle.trim() || 'Notiță nouă',
        body: newBody.trim(),
        updated: 'Acum',
      },
      ...prev,
    ]);
    setNewTitle('');
    setNewBody('');
    setShowAdd(false);
  };

  const filtered = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(query.toLowerCase()) ||
      n.body.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 font-sans">
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={handleSecretTap}
          className="flex items-center gap-2 text-left min-h-[44px]"
          title="Apasă de 3 ori rapid pentru revenire"
        >
          <CheckSquare className="w-5 h-5 text-slate-700" />
          <span className="text-lg font-semibold tracking-tight text-slate-900">
            Notițe Rapide
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="min-h-[44px] px-3.5 rounded-lg bg-slate-900 text-white text-sm font-medium flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Notiță</span>
        </button>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Caută în notițe..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-400"
          />
        </div>

        {showAdd && (
          <form
            onSubmit={handleAddNote}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Titlu notiță..."
              className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 text-sm"
            />
            <textarea
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              rows={3}
              placeholder="Scrie detalii..."
              className="w-full p-3 rounded-lg border border-slate-200 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-[40px] px-4 rounded-lg text-sm text-slate-600 hover:bg-slate-100"
              >
                Anulează
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-lg bg-slate-900 text-white text-sm font-medium"
              >
                Salvează
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2.5">
          {filtered.map((note) => (
            <article
              key={note.id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  {note.title}
                </h2>
                <span className="text-xs text-slate-400 shrink-0">
                  {note.updated}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                {note.body}
              </p>
            </article>
          ))}
        </div>

        <p className="pt-8 text-center text-[11px] text-slate-400">
          Sincronizat local · Apasă de 3 ori pe „Notițe Rapide” pentru acces privat
        </p>
      </main>
    </div>
  );
};
