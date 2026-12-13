import React, {useMemo, useState} from 'react';
import {
  Check,
  Download,
  EyeOff,
  FileText,
  Loader2,
  MapPin,
  Plus,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {
  buildPrintableCardPool,
  downloadPrintableCardsPdf,
  HIDING_SPOTS,
  HidingSpot,
  PrintableCardItem,
  PrintableCardKind,
  PrintableCardStyle,
  printPrintableCardsSheets,
} from '../lib/printableCardsPdf';
import {getCoupleSafetyContext} from '../lib/safetyFilters';
import {AppState, IntensityLevel} from '../types';

interface Props {
  state: AppState;
  onDismissPermanent: (id: string) => void;
}

const STYLE_OPTIONS: {
  id: PrintableCardStyle;
  label: string;
  desc: string;
  swatchClass: string;
}[] = [
  {
    id: 'rosu-negru',
    label: 'Roșu & Negru',
    desc: 'Contrast intens, margini roșii',
    swatchClass: 'bg-gradient-to-br from-[#12090D] to-[#2A0B16] border-[#E11D48]',
  },
  {
    id: 'minimalist',
    label: 'Minimalist alb',
    desc: 'Consum minim de cerneală',
    swatchClass: 'bg-white border-slate-400 text-slate-900',
  },
  {
    id: 'auriu',
    label: 'Auriu elegant',
    desc: 'Chenar dublu auriu pe fond închis',
    swatchClass: 'bg-[#0C0908] border-[#D4AF37]',
  },
];

const KIND_OPTIONS: {id: PrintableCardKind; label: string}[] = [
  {id: 'cupoane', label: 'Cupoane'},
  {id: 'provocari', label: 'Provocări'},
  {id: 'biletele', label: 'Bilețele de ascuns'},
];

const COUNT_OPTIONS = [4, 8, 12, 16];

export const PrintableCardsView: React.FC<Props> = ({
  state,
  onDismissPermanent,
}) => {
  const safety = getCoupleSafetyContext(state);
  const effectiveMax = safety.effectiveMaxIntensity;

  const [selectedKinds, setSelectedKinds] = useState<PrintableCardKind[]>([
    'cupoane',
    'provocari',
    'biletele',
  ]);
  const [selectedSpots, setSelectedSpots] =
    useState<HidingSpot[]>(HIDING_SPOTS);
  const [maxIntensity, setMaxIntensity] =
    useState<IntensityLevel>(effectiveMax);
  const [cardCount, setCardCount] = useState<number>(8);
  const [style, setStyle] = useState<PrintableCardStyle>('rosu-negru');
  const [discreetMode, setDiscreetMode] = useState<boolean>(false);
  const [includeQr, setIncludeQr] = useState<boolean>(true);
  const [customCards, setCustomCards] = useState<PrintableCardItem[]>([]);

  // Custom card form
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customKind, setCustomKind] = useState<PrintableCardKind>('biletele');
  const [customSpot, setCustomSpot] = useState<HidingSpot>('În geantă');
  const [customTitle, setCustomTitle] = useState('');
  const [customBody, setCustomBody] = useState('');

  const [busyAction, setBusyAction] = useState<'pdf' | 'print' | null>(null);
  const [feedback, setFeedback] = useState<string>('');

  const cards = useMemo(
    () =>
      buildPrintableCardPool({
        state,
        kinds: selectedKinds.length > 0 ? selectedKinds : ['cupoane'],
        maxIntensity: Math.min(maxIntensity, effectiveMax) as IntensityLevel,
        count: cardCount,
        discreetMode,
        spots: selectedSpots,
        customCards,
      }),
    [
      state,
      selectedKinds,
      maxIntensity,
      effectiveMax,
      cardCount,
      discreetMode,
      selectedSpots,
      customCards,
    ]
  );

  const toggleKind = (kind: PrintableCardKind) => {
    setSelectedKinds((prev) => {
      if (prev.includes(kind)) {
        return prev.length > 1 ? prev.filter((k) => k !== kind) : prev;
      }
      return [...prev, kind];
    });
  };

  const toggleSpot = (spot: HidingSpot) => {
    setSelectedSpots((prev) => {
      if (prev.includes(spot)) {
        return prev.length > 1 ? prev.filter((s) => s !== spot) : prev;
      }
      return [...prev, spot];
    });
  };

  const handleAddCustomCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !customBody.trim()) return;
    const item: PrintableCardItem = {
      id: `custom-print-${Date.now()}`,
      kind: customKind,
      badge:
        customKind === 'biletele'
          ? `BILEȚEL · ${customSpot.toUpperCase()}`
          : customKind === 'cupoane'
            ? 'CUPON PERSONAL'
            : 'PROVOCARE PERSONALĂ',
      title: customTitle.trim(),
      body: customBody.trim(),
      intensity: Math.min(maxIntensity, effectiveMax) as IntensityLevel,
      hidingSpot: customKind === 'biletele' ? customSpot : undefined,
      qrPath: '/?tab=joaca&mode=deck',
      isCustom: true,
    };
    setCustomCards((prev) => [item, ...prev]);
    if (!selectedKinds.includes(customKind)) {
      setSelectedKinds((prev) => [...prev, customKind]);
    }
    setCustomTitle('');
    setCustomBody('');
    setShowCustomForm(false);
  };

  const coupleLabel = `${state.partners[0].name} & ${state.partners[1].name}`;

  const handleDownloadPdf = async () => {
    if (cards.length === 0 || busyAction) return;
    setBusyAction('pdf');
    setFeedback('');
    try {
      await downloadPrintableCardsPdf({
        cards,
        style,
        includeQr,
        discreetMode,
        coupleLabel,
      });
      setFeedback('PDF-ul A4 cu linii de tăiere a fost descărcat.');
    } catch {
      setFeedback('Nu am putut genera PDF-ul. Încearcă din nou.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePrint = async () => {
    if (cards.length === 0 || busyAction) return;
    setBusyAction('print');
    setFeedback('');
    try {
      await printPrintableCardsSheets({
        cards,
        style,
        includeQr,
        discreetMode,
        coupleLabel,
      });
    } catch {
      setFeedback('Printarea nu a pornit. Poți descărca PDF-ul și printa din telefon.');
    } finally {
      setBusyAction(null);
    }
  };

  const pageCount = Math.max(1, Math.ceil(cards.length / 8));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#1C0A12] to-[#12090D] p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#E11D48]/15 border border-[#E11D48]/35 flex items-center justify-center shrink-0">
              <Printer className="w-5 h-5 text-[#E11D48]" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">
                Cartonașe printabile A4
              </h1>
              <p className="text-xs text-rose-200/70">
                Cupoane, provocări și bilețele de ascuns cu linii de tăiere (8 pe pagină A4).
              </p>
            </div>
          </div>

          <span className="text-xs text-[#FDE68A] font-medium">
            Max cuplu: Nivel {effectiveMax}/5 · {pageCount}{' '}
            {pageCount === 1 ? 'pagină A4' : 'pagini A4'}
          </span>
        </div>

        {safety.avoidedZoneLabels.length > 0 && (
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 px-3.5 py-2.5 flex items-center gap-2 text-[11px] text-emerald-200/85">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Cartonașele exclud automat zonele „Nu, evit” din Harta Corpului (
              {safety.avoidedZoneLabels.join(', ')}).
            </span>
          </div>
        )}
      </div>

      {/* Configurator */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-5">
        {/* Card types */}
        <div>
          <p className="text-xs font-medium text-rose-200/80 mb-2">
            1. Ce tipuri de cartonașe incluzi?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {KIND_OPTIONS.map((k) => {
              const active = selectedKinds.includes(k.id);
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => toggleKind(k.id)}
                  className={`min-h-[46px] px-4 rounded-xl border text-xs font-medium flex items-center justify-between transition-colors ${
                    active
                      ? 'bg-[#E11D48]/15 border-[#E11D48]/60 text-white'
                      : 'bg-[#0A0608] border-white/10 text-rose-200/65 hover:text-white'
                  }`}
                >
                  <span>{k.label}</span>
                  {active && <Check className="w-4 h-4 text-[#E11D48]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hiding spots when biletele selected */}
        {selectedKinds.includes('biletele') && (
          <div>
            <p className="text-xs font-medium text-rose-200/80 mb-2">
              Locuri pentru bilețele ascunse
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {HIDING_SPOTS.map((spot) => {
                const active = selectedSpots.includes(spot);
                return (
                  <button
                    key={spot}
                    type="button"
                    onClick={() => toggleSpot(spot)}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-[#D4AF37]/15 border-[#D4AF37]/50 text-[#FDE68A]'
                        : 'bg-[#0A0608] border-white/10 text-rose-200/60'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{spot}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Intensity & Count */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-rose-200/80 font-medium">
                2. Intensitate maximă
              </span>
              <span className="text-[#FDE68A]">
                Nivel {Math.min(maxIntensity, effectiveMax)} ·{' '}
                {INTENSITY_LABELS[Math.min(maxIntensity, effectiveMax)].name}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => {
                const allowed = lvl <= effectiveMax;
                const active =
                  Math.min(maxIntensity, effectiveMax) === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={!allowed}
                    onClick={() => setMaxIntensity(lvl)}
                    className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors ${
                      !allowed
                        ? 'border-white/5 bg-[#0A0608] text-rose-200/20 cursor-not-allowed'
                        : active
                          ? 'border-[#E11D48] bg-[#E11D48] text-white'
                          : 'border-white/10 bg-[#0A0608] text-rose-200/75 hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-rose-200/80 mb-2">
              3. Număr de cartonașe
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {COUNT_OPTIONS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setCardCount(cnt)}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors ${
                    cardCount === cnt
                      ? 'border-[#E11D48] bg-[#E11D48] text-white'
                      : 'border-white/10 bg-[#0A0608] text-rose-200/75 hover:text-white'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Visual Style */}
        <div>
          <p className="text-xs font-medium text-rose-200/80 mb-2">
            4. Stil de tipărire
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {STYLE_OPTIONS.map((opt) => {
              const active = style === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStyle(opt.id)}
                  className={`min-h-[60px] rounded-2xl border p-3 text-left flex items-center gap-3 transition-all ${
                    active
                      ? 'border-[#E11D48] bg-[#1C0B13]'
                      : 'border-white/10 bg-[#0A0608] hover:border-white/25'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg border-2 shrink-0 ${opt.swatchClass}`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {opt.label}
                    </p>
                    <p className="text-[11px] text-rose-200/60">{opt.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggles: Discreet & QR */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDiscreetMode((v) => !v)}
            className={`min-h-[54px] rounded-2xl border p-3.5 text-left flex items-center justify-between gap-3 transition-colors ${
              discreetMode
                ? 'border-[#D4AF37]/60 bg-[#D4AF37]/10'
                : 'border-white/10 bg-[#0A0608]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <EyeOff className="w-4 h-4 text-[#FDE68A] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">
                  Mod „Bilețele discrete”
                </p>
                <p className="text-[11px] text-rose-200/65">
                  Text codat, sigur dacă îl vede altcineva
                </p>
              </div>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                discreetMode
                  ? 'bg-[#D4AF37] text-[#0C0908]'
                  : 'bg-white/10 text-rose-200/70'
              }`}
            >
              {discreetMode ? 'Activ' : 'Oprit'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIncludeQr((v) => !v)}
            className={`min-h-[54px] rounded-2xl border p-3.5 text-left flex items-center justify-between gap-3 transition-colors ${
              includeQr
                ? 'border-[#E11D48]/50 bg-[#E11D48]/10'
                : 'border-white/10 bg-[#0A0608]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <QrCode className="w-4 h-4 text-[#FDA4AF] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">
                  Cod QR spre aplicație
                </p>
                <p className="text-[11px] text-rose-200/65">
                  Scanezi cartonașul și se deschide provocarea
                </p>
              </div>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                includeQr
                  ? 'bg-[#E11D48] text-white'
                  : 'bg-white/10 text-rose-200/70'
              }`}
            >
              {includeQr ? 'Inclus' : 'Fără QR'}
            </span>
          </button>
        </div>

        {/* Add Custom Card + Actions */}
        <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className="min-h-[48px] px-4 rounded-2xl border border-white/15 bg-[#0A0608] text-xs font-medium text-rose-100 flex items-center justify-center gap-2 hover:bg-[#190B12]"
          >
            <Plus className="w-4 h-4 text-[#D4AF37]" />
            <span>Adaugă cartonaș scris de voi</span>
          </button>

          <button
            type="button"
            disabled={cards.length === 0 || busyAction !== null}
            onClick={handleDownloadPdf}
            className="flex-1 min-h-[48px] px-4 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/25 active:scale-[0.98]"
          >
            {busyAction === 'pdf' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Descarcă PDF A4 ({cards.length} cartonașe)</span>
          </button>

          <button
            type="button"
            disabled={cards.length === 0 || busyAction !== null}
            onClick={handlePrint}
            className="min-h-[48px] px-5 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 disabled:opacity-50 text-[#FDE68A] text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            {busyAction === 'print' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Printer className="w-4 h-4" />
            )}
            <span>Printează acum</span>
          </button>
        </div>

        {feedback && (
          <p className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-xl px-3.5 py-2.5">
            {feedback}
          </p>
        )}

        {/* Custom Card Form */}
        {showCustomForm && (
          <form
            onSubmit={handleAddCustomCard}
            className="rounded-2xl border border-[#D4AF37]/30 bg-[#0A0608] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#FDE68A]">
                Cartonaș personalizat
              </p>
              <button
                type="button"
                onClick={() => setShowCustomForm(false)}
                className="text-rose-200/60 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={customKind}
                onChange={(e) =>
                  setCustomKind(e.target.value as PrintableCardKind)
                }
                className="min-h-[44px] rounded-xl border border-white/15 bg-[#12090D] px-3 text-xs text-white"
              >
                <option value="biletele">Bilețel de ascuns</option>
                <option value="cupoane">Cupon personal</option>
                <option value="provocari">Provocare personală</option>
              </select>

              {customKind === 'biletele' && (
                <select
                  value={customSpot}
                  onChange={(e) => setCustomSpot(e.target.value as HidingSpot)}
                  className="min-h-[44px] rounded-xl border border-white/15 bg-[#12090D] px-3 text-xs text-white"
                >
                  {HIDING_SPOTS.map((sp) => (
                    <option key={sp} value={sp}>
                      Loc: {sp}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              maxLength={60}
              placeholder="Titlu scurt (ex: Surpriză la 22:00)"
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#12090D] px-3.5 text-sm text-white placeholder:text-rose-200/35"
            />
            <textarea
              rows={2}
              value={customBody}
              onChange={(e) => setCustomBody(e.target.value)}
              maxLength={220}
              placeholder="Mesajul sau instrucțiunea de pe cartonaș..."
              className="w-full rounded-xl border border-white/15 bg-[#12090D] p-3 text-sm text-white placeholder:text-rose-200/35"
            />

            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-[#0C0908] text-xs font-semibold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Include în foaia de printat</span>
            </button>
          </form>
        )}
      </div>

      {/* Preview grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#D4AF37]" />
            <span>Previzualizare cartonașe ({cards.length})</span>
          </h2>
          <span className="text-[11px] text-rose-200/60">
            Apasă „Nu e pentru mine” ca să excluzi orice cartonaș
          </span>
        </div>

        {cards.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center text-xs text-rose-200/65">
            Nu au rămas cartonașe disponibile pentru filtrele actuale. Mărește intensitatea permisă sau bifează mai multe categorii.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {cards.map((card) => (
              <div
                key={card.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                  style === 'minimalist'
                    ? 'bg-white text-slate-900 border-slate-300'
                    : style === 'auriu'
                      ? 'bg-[#0C0908] text-amber-50 border-[#D4AF37]/60'
                      : 'bg-[#12090D] text-white border-[#E11D48]/50'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        style === 'minimalist'
                          ? 'bg-slate-100 text-slate-700'
                          : style === 'auriu'
                            ? 'bg-[#1F1810] text-[#FDE68A]'
                            : 'bg-[#2A0E19] text-rose-200'
                      }`}
                    >
                      {card.badge}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        style === 'minimalist'
                          ? 'text-slate-500'
                          : 'text-[#FDE68A]'
                      }`}
                    >
                      Nv. {card.intensity}/5
                    </span>
                  </div>

                  <h3 className="font-display text-base font-semibold leading-snug">
                    {card.title}
                  </h3>
                  <p
                    className={`text-xs leading-relaxed ${
                      style === 'minimalist'
                        ? 'text-slate-600'
                        : 'text-rose-100/80'
                    }`}
                  >
                    {card.body}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-current/10">
                  <span
                    className={`text-[11px] flex items-center gap-1 ${
                      style === 'minimalist'
                        ? 'text-slate-500'
                        : 'text-rose-200/60'
                    }`}
                  >
                    {includeQr && <QrCode className="w-3.5 h-3.5" />}
                    <span>
                      {card.hidingSpot
                        ? `Loc: ${card.hidingSpot}`
                        : includeQr
                          ? 'Include cod QR'
                          : 'Fără QR'}
                    </span>
                  </span>

                  {card.isCustom ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCustomCards((prev) =>
                          prev.filter((c) => c.id !== card.id)
                        )
                      }
                      className="min-h-[36px] px-2.5 rounded-lg text-[11px] font-medium flex items-center gap-1 text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Șterge</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDismissPermanent(card.id)}
                      className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-medium flex items-center gap-1 ${
                        style === 'minimalist'
                          ? 'text-slate-600 hover:bg-slate-100'
                          : 'text-rose-200/70 hover:bg-white/10'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Nu e pentru mine</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
