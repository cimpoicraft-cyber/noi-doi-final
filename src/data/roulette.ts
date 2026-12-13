import {CategoryId} from '../types';
import {KamasutraMood} from './kamasutra';

export interface WheelWedge {
  id: string;
  label: string;
  category: CategoryId;
  fill: string;
  textColor: string;
  kamasutraMood?: KamasutraMood;
  poseIds?: string[];
}

export const WHEEL_WEDGES: WheelWedge[] = [
  {
    id: 'w-dirty',
    label: 'Dirty Talk',
    category: 'dirty-talk',
    fill: '#9F1239',
    textColor: '#FFF1F2',
  },
  {
    id: 'w-preludiu',
    label: 'Oral & Teasing',
    category: 'preludiu',
    fill: '#1D0912',
    textColor: '#FDE68A',
  },
  {
    id: 'w-dominare',
    label: 'Dominare',
    category: 'dominare',
    fill: '#E11D48',
    textColor: '#FFFFFF',
  },
  {
    id: 'w-senzorial',
    label: 'Senzorial',
    category: 'senzorial',
    fill: '#2B0A17',
    textColor: '#FDE68A',
  },
  {
    id: 'w-pozitii',
    label: 'Kamasutra',
    category: 'pozitii',
    fill: '#881337',
    textColor: '#FFF1F2',
  },
  {
    id: 'w-roleplay',
    label: 'Joc de rol',
    category: 'roleplay',
    fill: '#14070D',
    textColor: '#FDA4AF',
  },
  {
    id: 'w-risc',
    label: 'Risc & Locuri',
    category: 'locuri-riscante',
    fill: '#BE123C',
    textColor: '#FFFFFF',
  },
  {
    id: 'w-adevar',
    label: 'Adevăr 18+',
    category: 'adevar-provocare',
    fill: '#3B0A1B',
    textColor: '#FDE68A',
  },
];

export const KAMASUTRA_WHEEL_WEDGES: WheelWedge[] = [
  {
    id: 'kw-romantic',
    label: 'Romantic',
    category: 'pozitii',
    fill: '#9F1239',
    textColor: '#FFF1F2',
    kamasutraMood: 'romantic',
  },
  {
    id: 'kw-adanc',
    label: 'Unghi adânc',
    category: 'pozitii',
    fill: '#1D0912',
    textColor: '#FDE68A',
    kamasutraMood: 'adanc',
  },
  {
    id: 'kw-deasupra',
    label: 'Deasupra',
    category: 'pozitii',
    fill: '#E11D48',
    textColor: '#FFFFFF',
    poseIds: [
      'km-calareata-clasica',
      'km-amazoana-inversa',
      'km-regina',
      'km-calareata-inclinata',
      'km-presa-amazon',
      'km-cowgirl-sprijinit',
      'km-reverse-lap',
      'km-tronul-zeitei',
      'km-calareata-in-patru',
      'km-scaunul-regal-spate',
    ],
  },
  {
    id: 'kw-perete',
    label: 'În picioare',
    category: 'pozitii',
    fill: '#2B0A17',
    textColor: '#FDE68A',
    poseIds: [
      'km-varful-muntelui',
      'km-balerina',
      'km-fluture',
      'km-doggy-canapea',
      'km-roaba-catifea',
      'km-fluture-masa',
      'km-crucea-placere',
      'km-foarfeca-in-picioare',
      'km-doggy-adanc-in-picioare',
      'km-arc-in-picioare',
      'km-puntea-in-picioare',
    ],
  },
  {
    id: 'kw-control',
    label: 'Control & Ritm',
    category: 'pozitii',
    fill: '#881337',
    textColor: '#FFF1F2',
    kamasutraMood: 'control',
  },
  {
    id: 'kw-oral69',
    label: '69 & Scaun',
    category: 'pozitii',
    fill: '#14070D',
    textColor: '#FDA4AF',
    poseIds: [
      'km-69-regal',
      'km-69-pod',
      'km-tron',
      'km-tronul-lateral',
      'km-x-oral',
      'km-tronul-zeitei',
      'km-69-in-picioare',
      'km-69-scaun',
      'km-scaunul-regal-spate',
    ],
  },
  {
    id: 'kw-wild',
    label: 'Wild 5/5',
    category: 'pozitii',
    fill: '#BE123C',
    textColor: '#FFFFFF',
    kamasutraMood: 'wild',
  },
  {
    id: 'kw-surpriza',
    label: 'Surpriză 64',
    category: 'pozitii',
    fill: '#3B0A1B',
    textColor: '#FDE68A',
  },
];

export interface DiceMission {
  total: number;
  title: string;
  description: string;
  ruleOrTimer: string;
  durationSeconds?: number;
  kamasutraPoseId: string;
}

export const DICE_MISSIONS: Record<number, DiceMission> = {
  2: {
    total: 2,
    title: 'Dublă de 1 — Supunere totală',
    description:
      '{active} îi dă jos imediat o piesă de îmbrăcăminte lui {target}, îl întinde pe spate și îi oferă 2 minute de sex oral intens, apoi treceți direct în Lotusul Sacru.',
    ruleOrTimer: '2 minute · Fără mâini din partea lui {target}',
    durationSeconds: 120,
    kamasutraPoseId: 'km-lotus',
  },
  3: {
    total: 3,
    title: 'Șoapte și mușcături pe gât',
    description:
      '{active} îi șoptește lui {target} la ureche exact ce vrea să îi facă în următoarea rundă, alternând cu mușcături ușoare pe gât și continuând în Lingura Tantra.',
    ruleOrTimer: '90 secunde de tachinare',
    durationSeconds: 90,
    kamasutraPoseId: 'km-lingura',
  },
  4: {
    total: 4,
    title: 'Săruturi umede între coapse',
    description:
      '{active} îi desface picioarele lui {target} și îl sărută și linge lent pe interiorul coapselor timp de 2 minute, pregătind poziția Vulturul Deschis.',
    ruleOrTimer: '2 minute de evitare intenționată',
    durationSeconds: 120,
    kamasutraPoseId: 'km-vulture',
  },
  5: {
    total: 5,
    title: 'Trei palme și o comandă',
    description:
      '{active} îl întoarce pe {target} aplecat peste canapea, îi aplică 3 palme ferme pe fese și începe runda în Valul de Canapea.',
    ruleOrTimer: 'Execuție imediată',
    kamasutraPoseId: 'km-doggy-canapea',
  },
  6: {
    total: 6,
    title: '60 de secunde de plăcere egoistă',
    description:
      '{active} se așază comod și îi cere lui {target} să îl satisfacă cu gura sau cu mâna, apoi {active} urcă în Călăreața Clasică.',
    ruleOrTimer: '60 secunde intense',
    durationSeconds: 60,
    kamasutraPoseId: 'km-calareata-clasica',
  },
  7: {
    total: 7,
    title: 'Numărul norocos — Poziția 69',
    description:
      'Intrați direct în 69 Regal Lateral timp de 3 minute! Cine oprește stimularea primul pierde și primește 3 minute de dominare din partea celuilalt.',
    ruleOrTimer: '3 minute sincronizat',
    durationSeconds: 180,
    kamasutraPoseId: 'km-69-regal',
  },
  8: {
    total: 8,
    title: 'Control cu ochii legați',
    description:
      '{target} își leagă ochii cu o eșarfă, iar {active} îl atinge și pătrunde strâns în Șarpele Încolăcit timp de 3 minute.',
    ruleOrTimer: '3 minute fără să vadă',
    durationSeconds: 180,
    kamasutraPoseId: 'km-sarpele',
  },
  9: {
    total: 9,
    title: 'Edging la limită',
    description:
      '{active} îl stimulează pe {target} până aproape de orgasm, apoi continuă cu alinierea sensibilă din Misionarul Înălțat (CAT).',
    ruleOrTimer: '2 opriri la limită',
    durationSeconds: 150,
    kamasutraPoseId: 'km-misionarul-inaltat',
  },
  10: {
    total: 10,
    title: 'Ritm din spate fără milă',
    description:
      '{target} se așază în poziția Arcul Lunii cu pieptul jos pe pernă, iar {active} conduce o rundă intensă din spate cu mâinile pe șolduri.',
    ruleOrTimer: '4 minute intense',
    durationSeconds: 240,
    kamasutraPoseId: 'km-arc',
  },
  11: {
    total: 11,
    title: 'Spectacol de 90 de secunde',
    description:
      '{active} se atinge singur în fața lui {target} timp de 90 de secunde, apoi vă lipiți de perete în poziția Balerina.',
    ruleOrTimer: '90 secunde · {target} doar privește',
    durationSeconds: 90,
    kamasutraPoseId: 'km-balerina',
  },
  12: {
    total: 12,
    title: 'Jackpot 6+6 — Seara fără refuz',
    description:
      'Scor maxim! {active} conduce 5 minute fără niciun refuz și testează poziția extremă Roaba de Catifea.',
    ruleOrTimer: '5 minute control absolut',
    durationSeconds: 300,
    kamasutraPoseId: 'km-roaba-catifea',
  },
};

export const ROULETTE_ACTIONS = [
  'Sărută lent și umed',
  'Linge fără grabă',
  'Mușcă ușor și suflă cald',
  'Masează cu ulei cald',
  'Tachinează cu vârful degetelor',
  'Suge intens și ritmat',
  'Lovește ușor apoi sărută',
  'Freacă-te încet de',
  'Șoptește lucruri murdare lângă',
  'Plimbă un cub de gheață pe',
];

export const ROULETTE_ZONES = [
  'buze și gât',
  'sfârcuri și piept',
  'interiorul coapselor',
  'zona intimă direct',
  'fese și șolduri',
  'spate și zona lombară',
  'urechi și ceafă',
  'abdomenul inferior',
];

export const ROULETTE_DURATIONS = [
  {label: '60 secunde', seconds: 60},
  {label: '90 secunde', seconds: 90},
  {label: '2 minute', seconds: 120},
  {label: '3 minute', seconds: 180},
  {label: '5 minute', seconds: 300},
  {label: 'Până ceri oprirea', seconds: 180},
];

export const ROULETTE_TWISTS = [
  'Cu ochii legați',
  'Fără să folosești mâinile',
  'Păstrând contactul vizual',
  'În liniște completă (zero gemete)',
  'Spunând cu voce tare cât îți place',
  'Cu ritm din ce în ce mai rapid',
  'Îmbrăcat pe jumătate',
  'Cu mâinile partenerului la spate',
];

export const COMMAND_EVENING_CHALLENGES = [
  {
    title: 'Stăpânul acestui moment',
    instruction:
      '{active} alege poziția exactă în care {target} trebuie să stea în următoarele 5 minute și îi dictează ritmul fără drept la replică.',
    duration: 300,
  },
  {
    title: 'Comanda de ținute și dezbrăcare',
    instruction:
      '{active} îi ordonă lui {target} ce piese vestimentare să scoată și în ce ordine, în timp ce {target} trebuie să mențină privirea în ochii lui {active}.',
    duration: 180,
  },
  {
    title: 'Serviciu oral la cerere',
    instruction:
      '{active} se așază comod și îi cere lui {target} să îl satisfacă cu gura exact așa cum îi dictează pas cu pas timp de 4 minute.',
    duration: 240,
  },
  {
    title: 'Ritmul sub control',
    instruction:
      '{active} conduce penetrarea sau stimularea manuală. {target} nu are voie să accelereze sau să se retragă decât la comanda vocală a lui {active}.',
    duration: 300,
  },
  {
    title: 'Pedeapsa jucăușă',
    instruction:
      '{active} decide o zonă a corpului lui {target} care primește 5 palme ușoare urmate de 2 minute de săruturi adânci și mângâieri.',
    duration: 150,
  },
  {
    title: 'Permisiunea finală',
    instruction:
      '{active} îl aduce pe {target} aproape de orgasm și hotărăște dacă îi dă voie să termine acum sau mai așteaptă încă o rundă.',
    duration: 240,
  },
];
