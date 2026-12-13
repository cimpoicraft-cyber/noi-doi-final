import {jsPDF} from 'jspdf';
import QRCode from 'qrcode';
import {CATEGORY_MAP} from '../data/categories';
import {PREDEFINED_COUPONS} from '../data/couponsAndRewards';
import {AppState, IntensityLevel} from '../types';
import {getCoupleSafetyContext, textViolatesAvoidedZones} from './safetyFilters';
import {getAllChallenges} from './storage';

export type PrintableCardKind = 'cupoane' | 'provocari' | 'biletele';
export type PrintableCardStyle = 'rosu-negru' | 'minimalist' | 'auriu';
export type HidingSpot =
  | 'În geantă'
  | 'În haine'
  | 'Pe oglindă'
  | 'În mașină';

export const HIDING_SPOTS: HidingSpot[] = [
  'În geantă',
  'În haine',
  'Pe oglindă',
  'În mașină',
];

export interface PrintableCardItem {
  id: string;
  kind: PrintableCardKind;
  badge: string;
  title: string;
  body: string;
  intensity: IntensityLevel;
  hidingSpot?: HidingSpot;
  qrPath?: string;
  isCustom?: boolean;
}

interface DiscreetNotePreset {
  id: string;
  hidingSpot: HidingSpot;
  intensity: IntensityLevel;
  explicitTitle: string;
  explicitBody: string;
  discreetTitle: string;
  discreetBody: string;
}

const NOTE_PRESETS: DiscreetNotePreset[] = [
  {
    id: 'note-1',
    hidingSpot: 'În geantă',
    intensity: 2,
    explicitTitle: 'Rezervat pentru diseară',
    explicitBody:
      'La ora 21:30 telefonul pe silențios. Primești un masaj lent cu ulei cald oriunde alegi tu.',
    discreetTitle: 'Cod 21:30 · Program privat',
    discreetBody:
      'Nu îți face planuri după 21:30. Seara este rezervată pentru ritualul nostru complet.',
  },
  {
    id: 'note-2',
    hidingSpot: 'În haine',
    intensity: 3,
    explicitTitle: 'Fără lenjerie la cină',
    explicitBody:
      'Dacă găsești biletul ăsta înainte să ieșim, știi deja ce ai voie să lași acasă diseară.',
    discreetTitle: 'Dress code secret',
    discreetBody:
      'Mesajul de seară: lasă un detaliu acasă înainte să ne vedem. Restul îl afli când ajungi.',
  },
  {
    id: 'note-3',
    hidingSpot: 'Pe oglindă',
    intensity: 1,
    explicitTitle: 'Arăți irezistibil azi',
    explicitBody:
      'Ia un minut pentru tine. Diseară te așteaptă 20 de minute de atingeri lente fără grabă.',
    discreetTitle: 'Reminder discret',
    discreetBody:
      'Ai 20 de minute rezervate doar pentru tine diseară. Vino pregătit(ă) să te relaxezi total.',
  },
  {
    id: 'note-4',
    hidingSpot: 'În mașină',
    intensity: 3,
    explicitTitle: 'Sărut lung în parcare',
    explicitBody:
      'Înainte să urcăm în casă, rămânem 5 minute pe banchetă și reluăm de unde ne-a rămas gândul.',
    discreetTitle: 'Oprire 5 minute',
    discreetBody:
      'Nu urcăm imediat când ajungem. Avem o pauză de 5 minute doar pentru noi doi.',
  },
  {
    id: 'note-5',
    hidingSpot: 'În geantă',
    intensity: 4,
    explicitTitle: 'Comanda ta e valabilă azi',
    explicitBody:
      'Când ajungi acasă, ai control deplin 30 de minute: ritm, poziție și unde vreau să mă atingi.',
    discreetTitle: 'Prioritate absolută',
    discreetBody:
      'Azi decizi tu tot programul de seară, pas cu pas, fără nicio obiecție.',
  },
  {
    id: 'note-6',
    hidingSpot: 'În haine',
    intensity: 2,
    explicitTitle: 'Duș fierbinte împreună',
    explicitBody:
      'Când ne revedem, intrăm direct sub duș cu ușa încuiată și mâinile pline de spumă.',
    discreetTitle: 'Pauză de resetare',
    discreetBody:
      'Primul lucru când ajungem acasă: 15 minute fără ecrane și fără grabă, doar noi doi.',
  },
  {
    id: 'note-7',
    hidingSpot: 'Pe oglindă',
    intensity: 3,
    explicitTitle: 'Legat la ochi diseară',
    explicitBody:
      'Pregătește o eșarfă. În seara asta nu privești, doar simți fiecare atingere și sărut.',
    discreetTitle: 'Joc senzorial',
    discreetBody:
      'Când ne întoarcem acasă avem un test scurt cu ochii închiși. Restul rămâne surpriză.',
  },
  {
    id: 'note-8',
    hidingSpot: 'În mașină',
    intensity: 2,
    explicitTitle: 'Mesaj fierbinte la semafor',
    explicitBody:
      'Trimite-mi un cuvânt cu ce vrei să-ți fac imediat ce închidem ușa apartamentului.',
    discreetTitle: 'Cod de confirmare',
    discreetBody:
      'Când vezi biletul, trimite-mi un emoji simplu. Știu eu exact ce înseamnă pentru diseară.',
  },
  {
    id: 'note-9',
    hidingSpot: 'În geantă',
    intensity: 4,
    explicitTitle: 'Regula celor 3 săruturi lente',
    explicitBody:
      'Diseară începem fără să ne dezbrăcăm grăbiți: 3 zone, câte 3 minute pe fiecare, respirație aproape.',
    discreetTitle: 'Ritual în 3 pași',
    discreetBody:
      'Azi aplicăm regula celor 3 pași lenți înainte de culcare. Fără telefon după 22:00.',
  },
  {
    id: 'note-10',
    hidingSpot: 'Pe oglindă',
    intensity: 5,
    explicitTitle: 'Fără limitele rutinei',
    explicitBody:
      'În noaptea asta scoatem din sertar accesoriile preferate și explorăm fantezia pe care am amânat-o.',
    discreetTitle: 'Cod Roșu · Privat',
    discreetBody:
      'Deschide aplicația diseară la 22:30. Ai un scenariu pregătit special pentru tine.',
  },
];

const DISCREET_COUPON_REPLACEMENTS: Record<
  string,
  {title: string; body: string}
> = {
  'cp-1': {
    title: 'Bon · Sesiune relaxare 30 min',
    body: 'Valabil pentru o sesiune completă de relaxare cu lumină difuză și ulei cald.',
  },
  'cp-2': {
    title: 'Bon · Tu alegi programul serii',
    body: 'Posesorul acestui tichet stabilește muzica, atmosfera și ritmul serii.',
  },
  'cp-3': {
    title: 'Bon · Dorință la alegere (30 min)',
    body: 'Se activează imediat la cerere, în limitele stabilite împreună.',
  },
  'cp-4': {
    title: 'Bon · Răsfăț fără reciprocitate',
    body: 'Un moment dedicat 100% ție, fără nicio obligație în schimb în aceeași seară.',
  },
  'cp-5': {
    title: 'Bon · Pauză privată în doi',
    body: 'Ușă închisă, timp dedicat doar nouă doi, fără telefoane și întreruperi.',
  },
  'cp-6': {
    title: 'Bon · Dimineață lentă',
    body: 'Trezire cu atenție deplină și 20 de minute în plus înainte de a începe ziua.',
  },
};

export interface BuildPrintableOptions {
  state: AppState;
  kinds: PrintableCardKind[];
  maxIntensity: IntensityLevel;
  count: number;
  discreetMode: boolean;
  spots: HidingSpot[];
  customCards: PrintableCardItem[];
}

export function buildPrintableCardPool(
  opts: BuildPrintableOptions
): PrintableCardItem[] {
  const {state, kinds, maxIntensity, count, discreetMode, spots, customCards} =
    opts;
  const safety = getCoupleSafetyContext(state);
  const effectiveCap = Math.min(
    maxIntensity,
    safety.effectiveMaxIntensity
  ) as IntensityLevel;

  const isSafeText = (text: string) =>
    !textViolatesAvoidedZones(text, safety.avoidedZoneIds).violates;

  const collected: PrintableCardItem[] = [];

  // Custom user cards matching selected kinds & cap first
  for (const c of customCards) {
    if (
      kinds.includes(c.kind) &&
      c.intensity <= effectiveCap &&
      !state.dismissedIds.includes(c.id) &&
      isSafeText(`${c.title} ${c.body}`)
    ) {
      collected.push(c);
    }
  }

  // Build challenge list once so biletele/qr can point to valid IDs too
  const challenges = getAllChallenges(state).filter(
    (c) =>
      !state.dismissedIds.includes(c.id) &&
      c.intensity <= effectiveCap &&
      isSafeText(`${c.title} ${c.description}`)
  );

  // Build coupons
  const couponItems: PrintableCardItem[] = [];
  if (kinds.includes('cupoane')) {
    const activeCoupons = [
      ...state.coupons
        .filter((c) => c.status === 'available')
        .map((c) => ({
          id: `print-cp-${c.id}`,
          rawId: c.id,
          title: c.title,
          description: c.description,
          intensity: c.intensity,
          label: 'Cupon',
        })),
      ...PREDEFINED_COUPONS.map((c) => ({
        id: `print-${c.id}`,
        rawId: c.id,
        title: c.title,
        description: c.description,
        intensity: c.intensity,
        label: c.categoryLabel,
      })),
    ];

    const seen = new Set<string>();
    for (const cp of activeCoupons) {
      if (seen.has(cp.rawId)) continue;
      seen.add(cp.rawId);
      if (
        state.dismissedIds.includes(cp.id) ||
        state.dismissedIds.includes(cp.rawId) ||
        cp.intensity > effectiveCap ||
        !isSafeText(`${cp.title} ${cp.description}`)
      ) {
        continue;
      }
      const discreetCopy = DISCREET_COUPON_REPLACEMENTS[cp.rawId];
      couponItems.push({
        id: cp.id,
        kind: 'cupoane',
        badge: discreetMode ? 'TICHET PRIVAT' : `CUPON · ${cp.label.toUpperCase()}`,
        title: discreetMode
          ? discreetCopy?.title || `Bon privat · ${cp.label}`
          : cp.title,
        body: discreetMode
          ? discreetCopy?.body ||
            'Tichet de cuplu activabil la cerere în limitele stabilite de voi doi.'
          : cp.description,
        intensity: cp.intensity,
        qrPath: '/?tab=maimult&sub=cupoane',
      });
    }
  }

  // Build challenges
  const challengeItems: PrintableCardItem[] = [];
  if (kinds.includes('provocari')) {
    for (const ch of challenges) {
      const cat = CATEGORY_MAP[ch.category];
      const printId = `print-ch-${ch.id}`;
      if (state.dismissedIds.includes(printId)) continue;
      challengeItems.push({
        id: printId,
        kind: 'provocari',
        badge: discreetMode
          ? `COD #${ch.id.toUpperCase()}`
          : `${(cat?.name || 'PROVOCARE').toUpperCase()} · NIVEL ${ch.intensity}`,
        title: discreetMode
          ? `Misiune privată · Nivel ${ch.intensity}`
          : ch.title,
        body: discreetMode
          ? `Scanează codul QR din aplicație pentru a vedea scenariul complet (${cat?.name || 'Cuplu'}).`
          : ch.description,
        intensity: ch.intensity,
        qrPath: `/?tab=joaca&mode=deck&card=${encodeURIComponent(ch.id)}`,
      });
    }
  }

  // Build hiding notes
  const noteItems: PrintableCardItem[] = [];
  if (kinds.includes('biletele')) {
    const activeSpots = spots.length > 0 ? spots : HIDING_SPOTS;
    for (const n of NOTE_PRESETS) {
      if (
        !activeSpots.includes(n.hidingSpot) ||
        n.intensity > effectiveCap ||
        state.dismissedIds.includes(n.id) ||
        !isSafeText(`${n.explicitTitle} ${n.explicitBody}`)
      ) {
        continue;
      }
      const fallbackCh = challenges[noteItems.length % Math.max(1, challenges.length)];
      noteItems.push({
        id: n.id,
        kind: 'biletele',
        badge: `BILEȚEL · ${n.hidingSpot.toUpperCase()}`,
        title: discreetMode ? n.discreetTitle : n.explicitTitle,
        body: discreetMode ? n.discreetBody : n.explicitBody,
        intensity: n.intensity,
        hidingSpot: n.hidingSpot,
        qrPath: fallbackCh
          ? `/?tab=joaca&mode=deck&card=${encodeURIComponent(fallbackCh.id)}`
          : '/?tab=maimult&sub=secrete',
      });
    }
  }

  // Interleave fairly across selected pools so users get a balanced sheet
  const buckets = [couponItems, challengeItems, noteItems].filter(
    (b) => b.length > 0
  );
  let cursor = 0;
  while (collected.length < count && buckets.some((b) => b.length > 0)) {
    const bucket = buckets[cursor % buckets.length];
    const next = bucket.shift();
    if (next && !collected.some((c) => c.id === next.id)) {
      collected.push(next);
    }
    cursor++;
    if (cursor > 200) break;
  }

  return collected.slice(0, count);
}

interface Palette {
  pageBg: string;
  cutLine: string;
  cardBg: string;
  cardBorder: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
  titleColor: string;
  bodyColor: string;
  metaColor: string;
  qrFg: string;
  qrBg: string;
}

const PALETTES: Record<PrintableCardStyle, Palette> = {
  'rosu-negru': {
    pageBg: '#FFFFFF',
    cutLine: '#9F1239',
    cardBg: '#12090D',
    cardBorder: '#E11D48',
    accent: '#E11D48',
    badgeBg: '#2A0E19',
    badgeText: '#FDA4AF',
    titleColor: '#FFF1F2',
    bodyColor: '#E2CFD5',
    metaColor: '#FDE68A',
    qrFg: '#12090D',
    qrBg: '#FFF1F2',
  },
  minimalist: {
    pageBg: '#FFFFFF',
    cutLine: '#94A3B8',
    cardBg: '#FFFFFF',
    cardBorder: '#1E293B',
    accent: '#0F172A',
    badgeBg: '#F1F5F9',
    badgeText: '#334155',
    titleColor: '#0F172A',
    bodyColor: '#475569',
    metaColor: '#64748B',
    qrFg: '#0F172A',
    qrBg: '#FFFFFF',
  },
  auriu: {
    pageBg: '#FFFFFF',
    cutLine: '#B45309',
    cardBg: '#0C0908',
    cardBorder: '#D4AF37',
    accent: '#D4AF37',
    badgeBg: '#1F1810',
    badgeText: '#FDE68A',
    titleColor: '#FEF3C7',
    bodyColor: '#E7DCC6',
    metaColor: '#D4AF37',
    qrFg: '#0C0908',
    qrBg: '#FEF3C7',
  },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] =
      last.length > 3 ? `${last.slice(0, last.length - 3)}...` : last;
  }
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function renderPrintableA4Pages(params: {
  cards: PrintableCardItem[];
  style: PrintableCardStyle;
  includeQr: boolean;
  discreetMode: boolean;
  coupleLabel: string;
}): Promise<string[]> {
  const {cards, style, includeQr, discreetMode, coupleLabel} = params;
  const palette = PALETTES[style];
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://noi-doi.app';

  // High-DPI A4 dimensions (200 DPI: 1654 x 2339 px)
  const PAGE_W = 1654;
  const PAGE_H = 2339;
  const MARGIN_X = 76;
  const MARGIN_TOP = 115;
  const MARGIN_BOTTOM = 76;
  const COLS = 2;
  const ROWS = 4;
  const GAP_X = 28;
  const GAP_Y = 28;

  const CARD_W = (PAGE_W - MARGIN_X * 2 - GAP_X * (COLS - 1)) / COLS;
  const CARD_H =
    (PAGE_H - MARGIN_TOP - MARGIN_BOTTOM - GAP_Y * (ROWS - 1)) / ROWS;

  const pages: string[] = [];
  const totalPages = Math.max(1, Math.ceil(cards.length / 8));

  for (let p = 0; p < totalPages; p++) {
    const chunk = cards.slice(p * 8, (p + 1) * 8);
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    // White A4 background
    ctx.fillStyle = palette.pageBg;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Header instruction line outside cut zone
    ctx.fillStyle = '#475569';
    ctx.font = '600 22px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(
      discreetMode
        ? `Ediție discretă · ${coupleLabel}`
        : `Noi Doi · Cartonașe de tăiat · ${coupleLabel}`,
      MARGIN_X,
      68
    );
    ctx.font = '500 20px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      `Taie pe liniile punctate · Pagina ${p + 1}/${totalPages}`,
      PAGE_W - MARGIN_X,
      68
    );
    ctx.textAlign = 'left';

    for (let idx = 0; idx < chunk.length; idx++) {
      const card = chunk[idx];
      const col = idx % COLS;
      const row = Math.floor(idx / COLS);
      const x = MARGIN_X + col * (CARD_W + GAP_X);
      const y = MARGIN_TOP + row * (CARD_H + GAP_Y);

      // Dashed outer cut box (slightly outside card border by 8px)
      ctx.save();
      ctx.strokeStyle = palette.cutLine;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      ctx.strokeRect(x - 8, y - 8, CARD_W + 16, CARD_H + 16);
      ctx.restore();

      // Corner crop ticks
      ctx.save();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.5;
      const tick = 14;
      // Top-left
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 8);
      ctx.lineTo(x - 8, y - 8);
      ctx.moveTo(x - 8, y - 20);
      ctx.lineTo(x - 8, y - 8);
      // Bottom-right
      ctx.moveTo(x + CARD_W + 8, y + CARD_H + 8);
      ctx.lineTo(x + CARD_W + 20, y + CARD_H + 8);
      ctx.moveTo(x + CARD_W + 8, y + CARD_H + 8);
      ctx.lineTo(x + CARD_W + 8, y + CARD_H + 20);
      ctx.stroke();
      ctx.restore();

      // Card fill & border
      ctx.fillStyle = palette.cardBg;
      ctx.fillRect(x, y, CARD_W, CARD_H);

      ctx.strokeStyle = palette.cardBorder;
      ctx.lineWidth = style === 'auriu' ? 4 : 3;
      ctx.strokeRect(x, y, CARD_W, CARD_H);

      if (style === 'auriu') {
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 12, y + 12, CARD_W - 24, CARD_H - 24);
      }

      // Top accent bar
      ctx.fillStyle = palette.accent;
      ctx.fillRect(x, y, CARD_W, 10);

      const pad = 34;
      const qrSize = includeQr ? 128 : 0;
      const textWidth = includeQr
        ? CARD_W - pad * 2 - qrSize - 24
        : CARD_W - pad * 2;

      // Badge pill
      ctx.font = '700 18px system-ui, -apple-system, "Segoe UI", sans-serif';
      const badgeText = card.badge.slice(0, 34);
      const badgeW = Math.min(
        CARD_W - pad * 2 - 90,
        ctx.measureText(badgeText).width + 26
      );
      ctx.fillStyle = palette.badgeBg;
      ctx.fillRect(x + pad, y + 32, badgeW, 34);
      ctx.fillStyle = palette.badgeText;
      ctx.fillText(badgeText, x + pad + 13, y + 55);

      // Intensity indicator top-right
      ctx.fillStyle = palette.metaColor;
      ctx.textAlign = 'right';
      ctx.font = '700 19px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(`Nv. ${card.intensity}/5`, x + CARD_W - pad, y + 55);
      ctx.textAlign = 'left';

      // Title
      ctx.fillStyle = palette.titleColor;
      ctx.font = '700 30px Georgia, "Times New Roman", serif';
      const titleLines = wrapCanvasText(ctx, card.title, CARD_W - pad * 2, 2);
      let cursorY = y + 114;
      for (const line of titleLines) {
        ctx.fillText(line, x + pad, cursorY);
        cursorY += 38;
      }

      // Body
      ctx.fillStyle = palette.bodyColor;
      ctx.font = '400 22px system-ui, -apple-system, "Segoe UI", sans-serif';
      const bodyLines = wrapCanvasText(ctx, card.body, textWidth, 6);
      let bodyY = cursorY + 14;
      for (const line of bodyLines) {
        ctx.fillText(line, x + pad, bodyY);
        bodyY += 30;
      }

      // Footer
      ctx.fillStyle = palette.metaColor;
      ctx.font = '600 18px system-ui, -apple-system, "Segoe UI", sans-serif';
      const footerText = card.hidingSpot
        ? `Ascunde: ${card.hidingSpot}`
        : discreetMode
          ? 'Valabil pentru amândoi'
          : 'Noi Doi · Consimțit & Privat';
      ctx.fillText(footerText, x + pad, y + CARD_H - 28);

      // Optional QR code bottom-right
      if (includeQr) {
        const qrUrl = `${origin}${card.qrPath || '/?tab=joaca&mode=deck'}`;
        const qrDataUrl = await QRCode.toDataURL(qrUrl, {
          width: qrSize,
          margin: 1,
          color: {
            dark: palette.qrFg,
            light: palette.qrBg,
          },
        });
        const qrImg = await loadImage(qrDataUrl);
        const qrX = x + CARD_W - pad - qrSize;
        const qrY = y + CARD_H - pad - qrSize + 8;
        ctx.fillStyle = palette.qrBg;
        ctx.fillRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8);
        ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
      }
    }

    pages.push(canvas.toDataURL('image/png'));
  }

  return pages;
}

export async function downloadPrintableCardsPdf(params: {
  cards: PrintableCardItem[];
  style: PrintableCardStyle;
  includeQr: boolean;
  discreetMode: boolean;
  coupleLabel: string;
}): Promise<void> {
  const pages = await renderPrintableA4Pages(params);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pages.forEach((dataUrl, index) => {
    if (index > 0) doc.addPage('a4', 'portrait');
    doc.addImage(dataUrl, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  });

  doc.save(
    params.discreetMode
      ? 'cartonase-discrete-a4.pdf'
      : 'noi-doi-cartonase-a4.pdf'
  );
}

export async function printPrintableCardsSheets(params: {
  cards: PrintableCardItem[];
  style: PrintableCardStyle;
  includeQr: boolean;
  discreetMode: boolean;
  coupleLabel: string;
}): Promise<void> {
  const pages = await renderPrintableA4Pages(params);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');

  const imgsHtml = pages
    .map(
      (src, idx) =>
        `<div class="sheet" style="page-break-after:${
          idx < pages.length - 1 ? 'always' : 'auto'
        };"><img src="${src}" alt="Cartonase pagina ${idx + 1}" /></div>`
    )
    .join('');

  iframe.srcdoc = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Printare Cartonașe A4</title>
    <style>
      @page { size: A4 portrait; margin: 0; }
      html, body { margin: 0; padding: 0; background: #fff; }
      .sheet { width: 210mm; height: 297mm; display: flex; align-items: center; justify-content: center; }
      img { width: 210mm; height: 297mm; object-fit: contain; display: block; }
    </style>
  </head>
  <body>${imgsHtml}</body>
</html>`;

  document.body.appendChild(iframe);

  await new Promise<void>((resolve) => {
    iframe.onload = () => resolve();
    window.setTimeout(resolve, 600);
  });

  try {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  } finally {
    window.setTimeout(() => {
      iframe.remove();
    }, 60000);
  }
}
