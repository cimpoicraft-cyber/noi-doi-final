import {BodySilhouette, BodyZoneRating} from '../types';

export interface BodyZoneDef {
  id: string;
  label: string;
  view: 'front' | 'back';
  description: string;
  // Coordinates on a 240x440 SVG viewBox for clickable hotspots & visual overlay
  femaleHotspots: Array<{cx: number; cy: number; rx: number; ry: number}>;
  maleHotspots: Array<{cx: number; cy: number; rx: number; ry: number}>;
  suggestedAvoidAlternative: string;
}

export const TOUCH_TYPE_OPTIONS: string[] = [
  'Ușor',
  'Ferm',
  'Tachinare',
  'Sărutări',
  'Mușcături ușoare',
  'Ghidat cu ulei',
  'Ghidat cu gheață',
  'Respirație caldă',
];

export const RATING_META: Record<
  BodyZoneRating,
  {
    label: string;
    fillColor: string;
    strokeColor: string;
    badgeClass: string;
    score: number;
  }
> = {
  ador: {
    label: 'Ador',
    fillColor: 'rgba(225, 29, 72, 0.52)',
    strokeColor: '#FB7185',
    badgeClass: 'border-[#E11D48]/60 bg-[#E11D48]/25 text-rose-100',
    score: 3,
  },
  place: {
    label: 'Îmi place',
    fillColor: 'rgba(212, 175, 55, 0.45)',
    strokeColor: '#FDE68A',
    badgeClass: 'border-[#D4AF37]/60 bg-[#D4AF37]/20 text-[#FDE68A]',
    score: 2,
  },
  neutru: {
    label: 'Neutru',
    fillColor: 'rgba(148, 163, 184, 0.25)',
    strokeColor: '#94A3B8',
    badgeClass: 'border-slate-400/35 bg-slate-500/15 text-slate-200',
    score: 1,
  },
  evit: {
    label: 'Nu, evit',
    fillColor: 'rgba(56, 189, 248, 0.28)',
    strokeColor: '#38BDF8',
    badgeClass: 'border-sky-400/45 bg-sky-500/15 text-sky-200',
    score: 0,
  },
};

export const BODY_ZONES: BodyZoneDef[] = [
  // ================= FRONT =================
  {
    id: 'fata-urechi',
    label: 'Față, buze & urechi',
    view: 'front',
    description: 'Lobul urechii, maxilar, obraji și buze.',
    femaleHotspots: [{cx: 120, cy: 42, rx: 22, ry: 24}],
    maleHotspots: [{cx: 120, cy: 40, rx: 23, ry: 24}],
    suggestedAvoidAlternative:
      'Păstrăm distanța de față și înlocuim cu mângâieri lente pe mâini sau șoapte blânde de la distanță.',
  },
  {
    id: 'gat-clavicula',
    label: 'Gât & claviculă',
    view: 'front',
    description: 'Părțile laterale ale gâtului, baza gâtului și clavicula.',
    femaleHotspots: [{cx: 120, cy: 84, rx: 24, ry: 14}],
    maleHotspots: [{cx: 120, cy: 82, rx: 28, ry: 15}],
    suggestedAvoidAlternative:
      'Ocolim gâtul sensibil și mutăm atenția cu ulei cald pe umeri externi și piept.',
  },
  {
    id: 'piept-sfarcuri',
    label: 'Piept & sfârcuri',
    view: 'front',
    description: 'Sâni / pectorali și zona sensibilă a sfârcurilor.',
    femaleHotspots: [
      {cx: 100, cy: 132, rx: 21, ry: 19},
      {cx: 140, cy: 132, rx: 21, ry: 19},
    ],
    maleHotspots: [
      {cx: 98, cy: 130, rx: 23, ry: 18},
      {cx: 142, cy: 130, rx: 23, ry: 18},
    ],
    suggestedAvoidAlternative:
      'Evităm atingerea directă a sfârcurilor; lucrăm cu palme largi, calde, doar pe marginea coastelor sau abdomen.',
  },
  {
    id: 'brate-maini',
    label: 'Brațe & palme',
    view: 'front',
    description: 'Antebrațe, încheieturi și interiorul palmelor.',
    femaleHotspots: [
      {cx: 56, cy: 175, rx: 14, ry: 55},
      {cx: 184, cy: 175, rx: 14, ry: 55},
    ],
    maleHotspots: [
      {cx: 50, cy: 176, rx: 16, ry: 58},
      {cx: 190, cy: 176, rx: 16, ry: 58},
    ],
    suggestedAvoidAlternative:
      'Lăsăm brațele libere și confortabile și direcționăm atingerile pe spate sau umeri.',
  },
  {
    id: 'abdomen',
    label: 'Abdomen & buric',
    view: 'front',
    description: 'Stomac, plex solar și linia de sub buric.',
    femaleHotspots: [{cx: 120, cy: 182, rx: 27, ry: 26}],
    maleHotspots: [{cx: 120, cy: 182, rx: 31, ry: 28}],
    suggestedAvoidAlternative:
      'Dacă zona este gâdilicioasă, folosim presiune fermă cu palma caldă peste un prosop moale sau ocolim spre șolduri.',
  },
  {
    id: 'solduri-talie',
    label: 'Șolduri & talie',
    view: 'front',
    description: 'Curbura taliei și oasele șoldurilor.',
    femaleHotspots: [
      {cx: 85, cy: 214, rx: 14, ry: 18},
      {cx: 155, cy: 214, rx: 14, ry: 18},
    ],
    maleHotspots: [
      {cx: 84, cy: 215, rx: 14, ry: 18},
      {cx: 156, cy: 215, rx: 14, ry: 18},
    ],
    suggestedAvoidAlternative:
      'Folosim mișcări lungi de legătură fără presiune în talie, concentrându-ne pe coapse sau spate.',
  },
  {
    id: 'zona-intima',
    label: 'Zona intimă frontală',
    view: 'front',
    description: 'Clitoris / vulvă sau penis / testicule — zonă de maximă sensibilitate.',
    femaleHotspots: [{cx: 120, cy: 244, rx: 24, ry: 19}],
    maleHotspots: [{cx: 120, cy: 246, rx: 24, ry: 21}],
    suggestedAvoidAlternative:
      'Zero atingere directă prematură: construim excitarea din exterior (interiorul coapselor, abdomen jos, respirație) și întrebăm înainte de orice apropiere.',
  },
  {
    id: 'coapse-fata',
    label: 'Coapse & interiorul coapselor',
    view: 'front',
    description: 'Partea interioară și frontală a coapselor.',
    femaleHotspots: [
      {cx: 95, cy: 294, rx: 20, ry: 42},
      {cx: 145, cy: 294, rx: 20, ry: 42},
    ],
    maleHotspots: [
      {cx: 96, cy: 294, rx: 21, ry: 42},
      {cx: 144, cy: 294, rx: 21, ry: 42},
    ],
    suggestedAvoidAlternative:
      'Folosim presiune fermă pe exteriorul picioarelor în locul gâdilării pe interior.',
  },
  {
    id: 'gambe-talpi',
    label: 'Gambe & tălpi',
    view: 'front',
    description: 'Genunchi, glezne și laba piciorului.',
    femaleHotspots: [
      {cx: 96, cy: 382, rx: 16, ry: 42},
      {cx: 144, cy: 382, rx: 16, ry: 42},
    ],
    maleHotspots: [
      {cx: 96, cy: 382, rx: 17, ry: 42},
      {cx: 144, cy: 382, rx: 17, ry: 42},
    ],
    suggestedAvoidAlternative:
      'Dacă tălpile sunt foarte gâdilicioase, aplicăm doar presopunctură fermă cu degetele mari sau sărim direct la coapse.',
  },

  // ================= BACK =================
  {
    id: 'ceafa-par',
    label: 'Ceafă & scalp / păr',
    view: 'back',
    description: 'Rădăcina părului, baza craniului și ceafa.',
    femaleHotspots: [{cx: 120, cy: 52, rx: 23, ry: 28}],
    maleHotspots: [{cx: 120, cy: 50, rx: 24, ry: 28}],
    suggestedAvoidAlternative:
      'Nu tragem de păr și nu atingem ceafa sensibilă; mutăm masajul blând pe umeri.',
  },
  {
    id: 'spate-sus',
    label: 'Umeri & spate superior',
    view: 'back',
    description: 'Trapez, omoplați și zona dintre umeri.',
    femaleHotspots: [{cx: 120, cy: 124, rx: 46, ry: 28}],
    maleHotspots: [{cx: 120, cy: 124, rx: 52, ry: 30}],
    suggestedAvoidAlternative:
      'Folosim atingeri foarte ușoare fără presiune pe omoplați dacă există tensiune sau durere.',
  },
  {
    id: 'spate-jos',
    label: 'Zona lombară (spate jos)',
    view: 'back',
    description: 'Arcada spatelui și gropițele lombare.',
    femaleHotspots: [{cx: 120, cy: 186, rx: 32, ry: 26}],
    maleHotspots: [{cx: 120, cy: 186, rx: 34, ry: 26}],
    suggestedAvoidAlternative:
      'Evităm presiunea pe coloană; alunecăm doar lateral pe mușchi cu ulei cald.',
  },
  {
    id: 'fese',
    label: 'Fese',
    view: 'back',
    description: 'Partea superioară, laterală și baza feselor.',
    femaleHotspots: [
      {cx: 97, cy: 240, rx: 24, ry: 26},
      {cx: 143, cy: 240, rx: 24, ry: 26},
    ],
    maleHotspots: [
      {cx: 98, cy: 240, rx: 23, ry: 25},
      {cx: 142, cy: 240, rx: 23, ry: 25},
    ],
    suggestedAvoidAlternative:
      'Renunțăm la palme sau strâns; folosim exclusiv mângâieri calde și lente sau ocolim spre coapse.',
  },
  {
    id: 'zona-anala',
    label: 'Zona perianală / anală',
    view: 'back',
    description: 'Zonă foarte sensibilă ce cere relaxare, acord și lubrifiere.',
    femaleHotspots: [{cx: 120, cy: 254, rx: 14, ry: 14}],
    maleHotspots: [{cx: 120, cy: 254, rx: 14, ry: 14}],
    suggestedAvoidAlternative:
      'Metodă blândă de explorare doar cu acord: după duș cald și masaj pe fese, atingere externă foarte lentă cu mult ulei/lubrifiant cald și respirație adâncă — ZERO penetrare dacă rămâne disconfort.',
  },
  {
    id: 'coapse-spate',
    label: 'Coapse posterior',
    view: 'back',
    description: 'Partea din spate a coapselor și zona de sub fese.',
    femaleHotspots: [
      {cx: 95, cy: 300, rx: 20, ry: 38},
      {cx: 145, cy: 300, rx: 20, ry: 38},
    ],
    maleHotspots: [
      {cx: 96, cy: 300, rx: 21, ry: 38},
      {cx: 144, cy: 300, rx: 21, ry: 38},
    ],
    suggestedAvoidAlternative:
      'Trecem cu mișcări ample peste zona sensibilă spre gambe sau spate.',
  },
  {
    id: 'gambe-spate',
    label: 'Gambe posterior & călcâie',
    view: 'back',
    description: 'Scurta spatelui genunchilor, gambe și tendonul lui Ahile.',
    femaleHotspots: [
      {cx: 96, cy: 382, rx: 16, ry: 40},
      {cx: 144, cy: 382, rx: 16, ry: 40},
    ],
    maleHotspots: [
      {cx: 96, cy: 382, rx: 17, ry: 40},
      {cx: 144, cy: 382, rx: 17, ry: 40},
    ],
    suggestedAvoidAlternative:
      'Evităm spatele genunchilor dacă gâdilă și masăm doar mușchiul gambei cu presiune constantă.',
  },
];

export const BODY_ZONE_MAP: Record<string, BodyZoneDef> = Object.fromEntries(
  BODY_ZONES.map((z) => [z.id, z])
);

export function getZoneHotspots(
  zone: BodyZoneDef,
  silhouette: BodySilhouette
) {
  return silhouette === 'female' ? zone.femaleHotspots : zone.maleHotspots;
}
