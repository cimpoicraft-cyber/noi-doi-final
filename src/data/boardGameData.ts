import {
  formatGenderedChallengeText,
  getGenderRoleLabel,
  getGenderRoleShort,
  inferPartnerGender,
  PartnerGender,
  romanianDativeLui,
  isPromptCompatibleWithTargetGender,
} from '../lib/gender';
import {
  AppState,
  BoardCardData,
  BoardTileKind,
  IntensityLevel,
} from '../types';
import {BODY_ZONES, RATING_META} from './bodyMapZones';
import {PREDEFINED_CHALLENGES} from './challenges';
import {FANTASY_CATALOG} from './fantasies';
import {KAMASUTRA_POSES} from './kamasutra';
import {PREDEFINED_NEVER_STATEMENTS} from './neverHaveIEver';
import {COMMAND_EVENING_CHALLENGES} from './roulette';
import {ROLEPLAY_SCENARIOS} from './stage2Content';
import {PREFERENCE_QUIZ_QUESTIONS} from './stage3Content';

export {
  getGenderRoleLabel,
  getGenderRoleShort,
  inferPartnerGender,
  romanianDativeLui,
};
export type {PartnerGender};

export interface BoardTileMeta {
  index: number;
  level: 1 | 2 | 3;
  kind: BoardTileKind;
  shortLabel: string;
}

export interface IntimateQuestionCard {
  id: string;
  level: 1 | 2 | 3;
  intensity: IntensityLevel;
  category: string;
  question: string;
  options: string[];
  followUpTitle: string;
  followUpAction: string;
  durationSeconds?: number;
}

export interface BoardFollowUpCard {
  id: string;
  level: 1 | 2 | 3;
  intensity: IntensityLevel;
  title: string;
  action: string;
  durationSeconds?: number;
  kamasutraPoseId?: string;
}

export const PLAYABLE_TILE_KINDS: BoardTileKind[] = [
  'question',
  'challenge',
  'massage',
  'kamasutra',
  'roleplay',
  'never',
  'bonus',
];

export function formatBoardText(
  text: string,
  activeName: string,
  targetName: string,
  activeGender: PartnerGender,
  targetGender: PartnerGender
): string {
  return formatGenderedChallengeText(
    text,
    activeName,
    targetName,
    activeGender,
    targetGender
  );
}

export const BOARD_TILE_META: Record<
  BoardTileKind,
  {label: string; short: string; accent: string; bg: string}
> = {
  start: {
    label: 'Start',
    short: 'Start',
    accent: 'text-white',
    bg: 'border-white/25 bg-[#1C0B13]',
  },
  question: {
    label: 'Întrebare + Provocare',
    short: 'Întrebare',
    accent: 'text-[#FDE68A]',
    bg: 'border-[#D4AF37]/40 bg-[#1B1208]',
  },
  challenge: {
    label: 'Provocare directă',
    short: 'Provocare',
    accent: 'text-[#FB7185]',
    bg: 'border-[#E11D48]/40 bg-[#220913]',
  },
  kamasutra: {
    label: 'Poziție Kamasutra',
    short: 'Poziție',
    accent: 'text-rose-200',
    bg: 'border-rose-400/35 bg-[#240B18]',
  },
  massage: {
    label: 'Masaj & Harta Corpului',
    short: 'Masaj',
    accent: 'text-amber-200',
    bg: 'border-amber-400/35 bg-[#1B100A]',
  },
  roleplay: {
    label: 'Roleplay & Comenzi',
    short: 'Roleplay',
    accent: 'text-fuchsia-200',
    bg: 'border-fuchsia-400/35 bg-[#1C0B20]',
  },
  never: {
    label: 'Nu am făcut niciodată',
    short: 'Nu am',
    accent: 'text-sky-200',
    bg: 'border-sky-400/35 bg-[#0A1520]',
  },
  bonus: {
    label: 'Surpriză & Bonus',
    short: 'Bonus',
    accent: 'text-emerald-200',
    bg: 'border-emerald-400/35 bg-[#091D15]',
  },
  finale: {
    label: 'Marea Fantezie Finală',
    short: 'FINAL',
    accent: 'text-[#FDE68A]',
    bg: 'border-[#D4AF37] bg-gradient-to-br from-[#3A0C1D] to-[#1B1007]',
  },
};

// Every level (1, 2, 3) includes all 7 playable tile kinds including 'bonus'
const PATTERN_24: BoardTileKind[] = [
  'start',
  'question', // 1 (N1)
  'massage', // 2
  'challenge', // 3
  'never', // 4
  'bonus', // 5
  'roleplay', // 6
  'kamasutra', // 7
  'question', // 8 -> end Nivel 1
  'challenge', // 9 -> start Nivel 2
  'question', // 10
  'bonus', // 11
  'massage', // 12
  'kamasutra', // 13
  'roleplay', // 14
  'never', // 15
  'question', // 16 -> end Nivel 2
  'bonus', // 17 -> start Nivel 3
  'question', // 18
  'roleplay', // 19
  'kamasutra', // 20
  'never', // 21
  'massage', // 22
  'challenge', // 23
  'finale', // 24
];

const PATTERN_36: BoardTileKind[] = [
  'start',
  'question', // 1 (N1)
  'massage', // 2
  'challenge', // 3
  'bonus', // 4
  'never', // 5
  'roleplay', // 6
  'kamasutra', // 7
  'question', // 8
  'massage', // 9
  'challenge', // 10
  'question', // 11
  'bonus', // 12 -> end Nivel 1
  'roleplay', // 13 -> start Nivel 2
  'question', // 14
  'kamasutra', // 15
  'challenge', // 16
  'never', // 17
  'bonus', // 18
  'massage', // 19
  'roleplay', // 20
  'question', // 21
  'challenge', // 22
  'never', // 23
  'question', // 24 -> end Nivel 2
  'kamasutra', // 25 -> start Nivel 3
  'bonus', // 26
  'question', // 27
  'roleplay', // 28
  'challenge', // 29
  'never', // 30
  'massage', // 31
  'kamasutra', // 32
  'bonus', // 33
  'question', // 34
  'challenge', // 35
  'finale', // 36
];

export function buildBoardTrack(boardLength: 24 | 36): BoardTileMeta[] {
  const pattern = boardLength === 36 ? PATTERN_36 : PATTERN_24;
  const levelSplit1 = boardLength === 36 ? 12 : 8;
  const levelSplit2 = boardLength === 36 ? 24 : 16;

  return pattern.map((kind, idx) => {
    const level: 1 | 2 | 3 =
      idx <= levelSplit1 ? 1 : idx <= levelSplit2 ? 2 : 3;
    return {
      index: idx,
      level,
      kind,
      shortLabel: BOARD_TILE_META[kind].short,
    };
  });
}

export const BOARD_INTIMATE_QUESTIONS: IntimateQuestionCard[] = [
  // NIVEL 1 — Preludiu, dorințe și chimie
  {
    id: 'bq-1',
    level: 1,
    intensity: 1,
    category: 'Fantezii & Preludiu',
    question:
      '{active}, care este prima atingere a lui {target} care te face imediat să uiți de tot ce e în jur?',
    options: [
      'Săruturi lente pe gât și ceafă',
      'Mângâieri pe interiorul coapselor',
      'Respirație caldă și șoapte la ureche',
      'Presiune fermă pe șolduri și fese',
    ],
    followUpTitle: 'Pune în practică chiar acum',
    followUpAction:
      '{target} aplică exact atingerea preferată de {active} timp de 90 de secunde fără să se oprească, în timp ce {active} ține ochii închiși.',
    durationSeconds: 90,
  },
  {
    id: 'bq-2',
    level: 1,
    intensity: 2,
    category: 'Senzorial',
    question:
      '{active}, ce piesă vestimentară sau lipsă de haine îți trezește cel mai tare dorința când îl/o vezi pe {target}?',
    options: [
      'Doar lenjerie intimă provocatoare',
      'Complet gol/goală, în lumină caldă',
      'Tricoul/cămașa mea fără nimic dedesubt',
      'Ținută strâmtă care se dă jos încet',
    ],
    followUpTitle: 'Dezbrăcare lentă',
    followUpAction:
      '{active} îi scoate lui {target} (sau dă jos de pe sine) cel puțin o piesă de îmbrăcăminte extrem de lent, doar cu buzele și mâinile, în 60 de secunde.',
    durationSeconds: 60,
  },
  {
    id: 'bq-3',
    level: 1,
    intensity: 2,
    category: 'Complicitate',
    question:
      '{active}, dacă ai putea opri timpul pentru 10 minute cu {target} în orice loc din casă, unde l-ai/ai trage?',
    options: [
      'În bucătărie, pe blat',
      'În duș, sub apa caldă',
      'Pe canapea, fără să ajungem în dormitor',
      'În fața oglinzii mari din hol/dormitor',
    ],
    followUpTitle: 'Sărut intens la perete',
    followUpAction:
      'Ridicați-vă acum timp de 60 de secunde: {active} îl/o lipește pe {target} de cel mai apropiat perete și vă sărutați de parcă abia ați ajuns acasă.',
    durationSeconds: 60,
  },
  {
    id: 'bq-4',
    level: 1,
    intensity: 2,
    category: 'Dorințe ascunse',
    question:
      '{active}, ce compliment murdar sau fierbinte despre corpul tău îți place cel mai mult să auzi de la {target}?',
    options: [
      'Cât de mult mă dorește în secunda asta',
      'Cum se simte pielea și corpul meu sub mâinile sale',
      'Ce vrea să îmi facă mai târziu în noapte',
      'Prefer să îmi arate cu buzele, nu doar din vorbe',
    ],
    followUpTitle: 'Șoaptă fără cenzură',
    followUpAction:
      '{target} își lipește buzele de urechea lui {active} și îi șoptește exact 3 lucruri concrete pe care vrea să i le facă în seara asta.',
    durationSeconds: 60,
  },
  {
    id: 'bq-5',
    level: 1,
    intensity: 2,
    category: 'Tachinare',
    question:
      '{active}, ce parte a corpului lui {target} ai vrea să o explorezi mai mult în seara asta?',
    options: [
      'Buzele, gâtul și clavicula',
      'Pieptul și abdomenul',
      'Fesele și spatele jos',
      'Interiorul coapselor și zona intimă',
    ],
    followUpTitle: 'Explorare de 2 minute',
    followUpAction:
      '{active} are 2 minute la dispoziție să sărute și să mângâie exclusiv zona aleasă la {target}, fără să atingă restul corpului.',
    durationSeconds: 120,
  },
  {
    id: 'bq-6',
    level: 1,
    intensity: 2,
    category: 'Ritm',
    question:
      '{active}, cum îți place cel mai mult să înceapă o partidă fierbinte între voi doi?',
    options: [
      'Cu tachinare lentă până nu mai suport',
      'Cu un masaj cu ulei care coboară treptat',
      'Direct pasional, cu hainele aruncate rapid',
      'Cu un joc de priviri și atingeri peste haine',
    ],
    followUpTitle: 'Atingeri prin material',
    followUpAction:
      '{active} atinge și mângâie zonele erogene ale lui {target} timp de 90 de secunde doar prin haine sau lenjerie, fără să le dea jos încă.',
    durationSeconds: 90,
  },

  // NIVEL 2 — Fantezii, oral, roluri și tensiune
  {
    id: 'bq-7',
    level: 2,
    intensity: 3,
    category: 'Preludiu oral',
    question:
      '{active}, ce detaliu face sexul oral absolut irezistibil pentru tine din partea lui {target}?',
    options: [
      'Contactul vizual în timp ce se întâmplă',
      'Combinarea limbii cu mâinile și ritm constant',
      'Să mă tachineze lent înainte să accelereze',
      'Sunetele și reacțiile în timp ce o face',
    ],
    followUpTitle: 'Tachinare senzuală coborâtă',
    followUpAction:
      '{target} coboară sărutând lent de la gât până la abdomenul inferior al lui {active} și oferă 60 de secunde de atingere caldă și umedă exact unde dorește {active}.',
    durationSeconds: 60,
  },
  {
    id: 'bq-8',
    level: 2,
    intensity: 3,
    category: 'Control & Dominare',
    question:
      '{active}, în seara asta ce rol te excită mai tare să joci cu {target}?',
    options: [
      'Să preiau controlul complet și să dau comenzi',
      'Să fiu condus(ă) și să execut dorințele tale',
      'Să ne disputăm controlul pe rând',
      'Un joc de rol spontan (străini / șef / hotel)',
    ],
    followUpTitle: 'Comanda de 2 minute',
    followUpAction:
      '{active} îi dă lui {target} 2 comenzi clare de executat imediat timp de 2 minute (postură, unde să atingă, ritm).',
    durationSeconds: 120,
  },
  {
    id: 'bq-9',
    level: 2,
    intensity: 3,
    category: 'Fantezii vizuale',
    question:
      '{active}, care dintre aceste fantezii cu {target} ți-ar plăcea să devină realitate săptămâna asta?',
    options: [
      'Sex în fața unei oglinzi mari cu lumină aprinsă',
      'Filmare/poză privată doar pentru Seiful nostru criptat',
      'O noapte la hotel cu lenjerie și jucării noi',
      'Partidă spontană undeva unde există puțin risc',
    ],
    followUpTitle: 'Scena privirilor în oglindă',
    followUpAction:
      'Poziționați-vă astfel încât să vă vedeți expresiile clar (sau în oglindă) și mențineți contactul vizual 90 de secunde în timp ce vă atingeți.',
    durationSeconds: 90,
  },
  {
    id: 'bq-10',
    level: 2,
    intensity: 3,
    category: 'Spanking & Intensitate',
    question:
      '{active}, cum reacționezi când {target} îmbină tandrețea cu atingeri mai ferme (palme pe fese, prins de șolduri, mușcături ușoare)?',
    options: [
      'Ador contrastul dintre blând și intens',
      'Îmi place doar când sunt deja foarte excitat(ă)',
      'Prefer mai multă fermitate și prindere sigură',
      'Îmi place blând, eventual doar prindere de șolduri',
    ],
    followUpTitle: 'Test de contrast (2 min)',
    followUpAction:
      '{target} alternează timp de 2 minute mângâieri extrem de fine cu prinderi ferme pe șolduri/fese și săruturi intense pe gât.',
    durationSeconds: 120,
  },
  {
    id: 'bq-11',
    level: 2,
    intensity: 3,
    category: 'Privare senzorială',
    question:
      '{active}, ce s-ar întâmpla dacă {target} ți-ar lega ochii chiar acum și ți-ar controla complet atingerile?',
    options: [
      'M-aș relaxa complet și aș simți totul dublu',
      'Aș vrea să combinăm cu cuburi de gheață și buze calde',
      'Mi-ar plăcea să am și mâinile legate ușor',
      'Prefer să văd totul, dar să nu am voie să îl/o ating',
    ],
    followUpTitle: '2 minute fără vedere',
    followUpAction:
      '{active} închide ochii (sau folosește o eșarfă) și ține mâinile la spate timp de 2 minute, în timp ce {target} îl/o explorează liber.',
    durationSeconds: 120,
  },
  {
    id: 'bq-12',
    level: 2,
    intensity: 3,
    category: 'Jucării & Accesorii',
    question:
      '{active}, ce accesoriu sau ajutor din dormitor crezi că ar amplifica cel mai mult plăcerea amândurora?',
    options: [
      'Un vibrator folosit împreună în timpul actului',
      'Ulei cald aromat sau lubrifiant cu efect de încălzire',
      'O eșarfă de mătase sau cătușe moi',
      'Un inel vibrant sau un mini-masajer pentru preludiu',
    ],
    followUpTitle: 'Preludiu cu ritm ghidat',
    followUpAction:
      '{active} îi ghidează mâna lui {target} exact unde și în ce ritm vrea să fie stimulat(ă) timp de 2 minute.',
    durationSeconds: 120,
  },
  {
    id: 'bq-13',
    level: 2,
    intensity: 3,
    category: 'Fantezie neîmplinită',
    question:
      '{active}, există vreun scenariu din fanteziile tale pe care nu i l-ai spus încă complet lui {target}?',
    options: [
      'Da — un joc de rol mai îndrăzneț',
      'Da — o poziție sau tehnică nouă pe care vreau s-o testăm',
      'Da — sex într-un loc neobișnuit sau în vacanță',
      'I-am spus aproape tot, vreau doar să repetăm mai des!',
    ],
    followUpTitle: 'Mărturisire la piele goală',
    followUpAction:
      '{active} povestește în 30 de secunde acea fantezie la urechea lui {target}, iar apoi vă oferiți un sărut adânc și 60 de secunde de atingere liberă.',
    durationSeconds: 90,
  },
  {
    id: 'bq-14',
    level: 2,
    intensity: 3,
    category: 'Dirty Talk',
    question:
      '{active}, ce fel de replici îți cresc pulsul cel mai repede în pat?',
    options: [
      'Comenzi directe: „Fă asta acum / Întoarce-te”',
      'Descrieri explicite ale senzațiilor în timp real',
      'Laude fierbinți despre cât de bine se simte',
      'Întrebări provocatoare în timp ce mă atinge',
    ],
    followUpTitle: 'Dialog fără inhibiții',
    followUpAction:
      'În următoarele 2 minute de atingeri intime, niciunul nu are voie să tacă — fiecare descrie cu voce tare ce simte sau ce își dorește.',
    durationSeconds: 120,
  },

  // NIVEL 3 — Pasiune profundă, limite noi & explozie
  {
    id: 'bq-15',
    level: 3,
    intensity: 4,
    category: 'Poziții & Unghiuri',
    question:
      '{active}, care este poziția care îți aduce cel mai intens orgasm sau cea mai adâncă senzație alături de {target}?',
    options: [
      'Pe spate, cu picioarele ridicate / pernă sub șolduri',
      'Deasupra (Cowgirl / Reverse Cowgirl) în ritmul meu',
      'Doggy style adânc, cu mâinile pe șolduri',
      'Pe o parte (Linguriță) cu stimulare simultană',
    ],
    followUpTitle: 'Pregătirea poziției preferate',
    followUpAction:
      'Așezați-vă imediat în poziția aleasă (sau în preludiul ei direct) timp de 3 minute, combinând ritmul lent cu accelerații scurte.',
    durationSeconds: 180,
  },
  {
    id: 'bq-16',
    level: 3,
    intensity: 4,
    category: 'Edging & Control',
    question:
      '{active}, ce părere ai despre „edging” — să fii dus(ă) aproape de orgasm de două ori înainte de finalul exploziv?',
    options: [
      'Ador — face finalul de zece ori mai puternic',
      'O singură oprire e perfectă, apoi vreau până la capăt',
      'Vreau să îi fac eu asta partenerului diseară',
      'Prefer un ritm continuu, fără opriri',
    ],
    followUpTitle: 'Valuri de intensitate (3 min)',
    followUpAction:
      '{target} crește ritmul stimulării timp de 40 de secunde, încetinește brusc la 10 secunde de pauză senzorială, și repetă de 3 ori.',
    durationSeconds: 180,
  },
  {
    id: 'bq-17',
    level: 3,
    intensity: 4,
    category: 'Explorare Anală & Tabu',
    question:
      '{active}, dacă ați pregăti atmosfera cu răbdare, ulei/lubrifiant cald și relaxare totală, ce te face cel mai curios(oasă) la stimularea anală?',
    options: [
      'Masaj extern + tachinare cu degetul și lubrifiant',
      'Preludiu combinat (stimulare anală externă în timpul sexului)',
      'Explorare foarte lentă cu comunicare pas cu pas',
      'Prefer doar să discutăm limitele și ce ne face confortabili',
    ],
    followUpTitle: 'Masaj senzual pe fese & relaxare',
    followUpAction:
      '{target} masează profund și cald fesele, zona sacrală și interiorul coapselor pentru {active} timp de 2 minute cu ulei/lubrifiant, respectând 100% ritmul și acordul verbal.',
    durationSeconds: 120,
  },
  {
    id: 'bq-18',
    level: 3,
    intensity: 5,
    category: 'Dominare totală',
    question:
      '{active}, dacă {target} ți-ar da voie să termini DOAR când îți spune explicit, cât ai rezista fără să îl/o implori?',
    options: [
      'Aș rezista cu greu și aș cere permisiunea!',
      'Aș încerca să preiau eu controlul înapoi',
      'Mi-ar plăcea să facem asta chiar în partida asta',
      'Prefer să ne dăm drumul amândoi în același timp',
    ],
    followUpTitle: 'Regula permisiunii',
    followUpAction:
      'Pentru următoarele 3 minute, {active} nu are voie să schimbe poziția sau ritmul fără să ceară voie lui {target}, iar {target} decide tot.',
    durationSeconds: 180,
  },
  {
    id: 'bq-19',
    level: 3,
    intensity: 4,
    category: 'Dorințe fără filtre',
    question:
      '{active}, care este cel mai fierbinte moment sexual pe care l-ai trăit vreodată cu {target} și pe care ai vrea să-l recreați diseară?',
    options: [
      'O noapte lungă în care n-am dormit aproape deloc',
      'Un quickie spontan care ne-a tăiat respirația',
      'Prima dată când am încercat ceva nou și curajos',
      'Ultima dată când ne-am conectat extrem de intens',
    ],
    followUpTitle: 'Recreează scânteia',
    followUpAction:
      'Începeți exact primul gest sau sărut din acea amintire timp de 2 minute, recreând starea din acel moment.',
    durationSeconds: 120,
  },
  {
    id: 'bq-20',
    level: 3,
    intensity: 4,
    category: 'Oral & Simultan',
    question:
      '{active}, te atrage mai mult să oferi plăcere orală și să vezi reacțiile lui {target}, sau să primești relaxat(ă), sau ambele simultan (69)?',
    options: [
      'Ador să primesc fără să mă concentrez pe nimic',
      'Mă excită enorm să ofer și să dețin controlul',
      'Simultan (69) când vrem conexiune intensă',
      'Pe rând, fără grabă, câte 5 minute fiecare',
    ],
    followUpTitle: '2 minute de concentrare totală',
    followUpAction:
      'Conform preferinței exprimate, {target} și {active} oferă 2 minute de plăcere intensă (oral sau manual cu ulei), fără grabă.',
    durationSeconds: 120,
  },
  {
    id: 'bq-21',
    level: 3,
    intensity: 5,
    category: 'Fantezii secrete',
    question:
      '{active}, dacă am putea trăi o fantezie completă în seara asta fără nicio rușine, care ar fi elementul ei central?',
    options: [
      'Legat la ochi + mâini legate + surprize calde/reci',
      'Schimb complet de roluri (cine e timid devine dominant)',
      'Sex foarte lent, profund și lung până la epuizare',
      'Combinarea a 3 poziții noi la rând fără pauză',
    ],
    followUpTitle: 'Declanșatorul fanteziei',
    followUpAction:
      'Puneți în aplicare chiar acum timp de 3 minute începutul scenariului ales — pregătiți recuzita (eșarfă, ulei sau perne) și intrați în rol.',
    durationSeconds: 180,
  },
  {
    id: 'bq-22',
    level: 3,
    intensity: 4,
    category: 'Conexiune & Final',
    question:
      '{active}, cum îți dorești să arate ultimele 5 minute de pasiune cu {target} la finalul acestui joc?',
    options: [
      'Intens și rapid, cu gemete și prindere strânsă',
      'Lent, ochi în ochi, respirând împreună',
      'Orgasm simultan sau unul imediat după celălalt',
      'Să mă lase fără cuvinte în poziția lui/ei preferată',
    ],
    followUpTitle: 'Promisiunea de final',
    followUpAction:
      'Sărut pasional de 60 de secunde + stabiliți exact poziția finală din acea seară, apoi pregătiți terenul cu atingeri directe.',
    durationSeconds: 90,
  },
];

// Unique non-repeating follow-up challenges unlocked after questions / never-have-i-ever cards
export const BOARD_FOLLOWUP_CHALLENGES: BoardFollowUpCard[] = [
  // Nivel 1 (Preludiu & apropiere)
  {
    id: 'bfu-1',
    level: 1,
    intensity: 1,
    title: 'Traseul buzelor pe coloană',
    action:
      '{active} îi sărută și respiră cald lui {target} de la ceafă până la baza spatelui, foarte lent, timp de 90 de secunde.',
    durationSeconds: 90,
  },
  {
    id: 'bfu-2',
    level: 1,
    intensity: 1,
    title: 'Sărut în mișcare lentă',
    action:
      'Timp de 60 de secunde vă sărutați fără să vă grăbiți absolut deloc, cu mâinile pe fața și șoldurile celuilalt.',
    durationSeconds: 60,
  },
  {
    id: 'bfu-3',
    level: 1,
    intensity: 2,
    title: 'Atingere interzisă la 1 cm',
    action:
      '{active} își plimbă buzele și degetele la doar un centimetru de pielea lui {target} timp de 60 de secunde înainte de prima atingere reală.',
    durationSeconds: 60,
  },
  {
    id: 'bfu-4',
    level: 1,
    intensity: 2,
    title: 'Mângâiere pe interiorul coapselor',
    action:
      '{target} stă relaxat(ă), iar {active} îi mângâie și sărută interiorul coapselor urcând și coborând intenționat timp de 90 de secunde.',
    durationSeconds: 90,
  },
  {
    id: 'bfu-5',
    level: 1,
    intensity: 2,
    title: 'O piesă vestimentară jos cu dinții/buzele',
    action:
      '{active} îi dă jos lui {target} o piesă de îmbrăcăminte folosind cât mai puțin mâinile și cât mai mult buzele.',
    durationSeconds: 60,
  },
  {
    id: 'bfu-6',
    level: 1,
    intensity: 2,
    title: 'Frecare senzuală peste haine',
    action:
      'Vă așezați unul în poala celuilalt și vă mișcați șoldurile lipite timp de 90 de secunde, menținând contactul vizual.',
    durationSeconds: 90,
  },
  {
    id: 'bfu-7',
    level: 1,
    intensity: 2,
    title: 'Harta pulsului pe gât și încheieturi',
    action:
      '{target} caută cu buzele toate zonele unde se simte pulsul lui {active} (gât, claviculă, încheieturi, coapse) timp de 90 de secunde.',
    durationSeconds: 90,
  },
  {
    id: 'bfu-8',
    level: 1,
    intensity: 2,
    title: 'Șoaptă cu fantezia serii',
    action:
      '{active} șoptește la urechea lui {target} exact ce vrea să simtă în următoarele 15 minute, în timp ce îl/o ține strâns de talie.',
    durationSeconds: 60,
  },
  {
    id: 'bfu-9',
    level: 1,
    intensity: 2,
    title: 'Degetele prin păr și mușcături pe buză',
    action:
      '{target} își trece degetele prin părul lui {active}, îi prinde ușor ceafa și alternează săruturile adânci cu mușcături fine pe buza de jos.',
    durationSeconds: 60,
  },
  {
    id: 'bfu-10',
    level: 1,
    intensity: 2,
    title: 'Explorare doar cu o singură mână',
    action:
      '{active} are voie să folosească doar o mână și buzele pentru a aprinde dorința lui {target} timp de 90 de secunde.',
    durationSeconds: 90,
  },

  // Nivel 2 (Tensiune, ritm & joc)
  {
    id: 'bfu-11',
    level: 2,
    intensity: 3,
    title: 'Contrast cald-rece pe abdomen',
    action:
      '{active} alternează un cub de gheață (sau o linguriță rece) cu buzele fierbinți pe abdomenul și coapsele lui {target} timp de 90 de secunde.',
    durationSeconds: 90,
  },
  {
    id: 'bfu-12',
    level: 2,
    intensity: 3,
    title: 'Mâinile la spate · Predare 2 min',
    action:
      '{target} ține mâinile la spate timp de 2 minute fără să atingă înapoi, în timp ce {active} explorează liber tot ce își dorește.',
    durationSeconds: 120,
  },
  {
    id: 'bfu-13',
    level: 2,
    intensity: 3,
    title: 'Ritm ghidat pe pielea goală',
    action:
      '{active} ia mâna lui {target} și îi arată exact presiunea, viteza și locul preferat pentru stimularea intimă timp de 2 minute.',
    durationSeconds: 120,
  },
  {
    id: 'bfu-14',
    level: 2,
    intensity: 3,
    title: 'Trei săruturi și trei palme ușoare',
    action:
      '{active} îl/o întoarce pe {target}, oferă 3 săruturi calde pe spatele jos urmate de 3 palme ferme pe fese și o îmbrățișare strânsă.',
    durationSeconds: 90,
  },
  {
    id: 'bfu-15',
    level: 2,
    intensity: 3,
    title: 'Tachinare prin lenjerie cu respirație caldă',
    action:
      '{target} suflă aer cald și sărută prin lenjeria intimă a lui {active} timp de 90 de secunde înainte de a o da la o parte.',
    durationSeconds: 90,
  },
  {
    id: 'bfu-16',
    level: 2,
    intensity: 3,
    title: 'Poziția oglinzii · 2 minute',
    action:
      'Așezați-vă față în față (sau în fața oglinzii) și atingeți-vă intim simultan timp de 2 minute fără să rupeți contactul vizual.',
    durationSeconds: 120,
  },
  {
    id: 'bfu-17',
    level: 2,
    intensity: 3,
    title: 'Testul de rezistență la gemete',
    action:
      '{active} încearcă să rămână complet tăcut(ă) timp de 90 de secunde în timp ce {target} face tot ce știe mai bine ca să îl/o facă să geamă.',
    durationSeconds: 90,
  },
  {
    id: 'bfu-18',
    level: 2,
    intensity: 3,
    title: 'Ulei cald pe șolduri și zona intimă externă',
    action:
      '{active} aplică ulei sau lubrifiant cald în palme și masează profund șoldurile, fesele și zona inghinală a lui {target} timp de 2 minute.',
    durationSeconds: 120,
  },
  {
    id: 'bfu-19',
    level: 2,
    intensity: 3,
    title: 'Două comenzi directe fără comentarii',
    action:
      '{active} îi dă lui {target} două comenzi clare de poziție și atingere pe care {target} le execută imediat timp de 2 minute.',
    durationSeconds: 120,
  },
  {
    id: 'bfu-20',
    level: 2,
    intensity: 3,
    title: 'Preludiu oral de încălzire (60s)',
    action:
      '{target} oferă 60 de secunde de stimulare orală lentă și umedă pentru {active}, oprindu-se chiar când ritmul devine intens.',
    durationSeconds: 60,
  },
  {
    id: 'bfu-21',
    level: 2,
    intensity: 3,
    title: 'Dans lent fără haine de la brâu în sus',
    action:
      'Lipiți pielea pieptului unul de celălalt și mișcați-vă lent 90 de secunde cu mâinile pe fese și săruturi pe umeri.',
    durationSeconds: 90,
  },
  {
    id: 'bfu-22',
    level: 2,
    intensity: 3,
    title: 'Descriere live a plăcerii',
    action:
      'Timp de 2 minute de atingeri intime, {active} trebuie să spună cu voce tare fiecare senzație pe care o simte sub mâinile și buzele lui {target}.',
    durationSeconds: 120,
  },

  // Nivel 3 (Pasiune intensă & explorare profundă)
  {
    id: 'bfu-23',
    level: 3,
    intensity: 4,
    title: '69 sincronizat (2 minute)',
    action:
      'Intrați în poziția 69 timp de 2 minute fără grabă — concentrați-vă pe ritm și pe respirația celuilalt.',
    durationSeconds: 120,
    kamasutraPoseId: 'km-69-regal',
  },
  {
    id: 'bfu-24',
    level: 3,
    intensity: 4,
    title: 'Edging dublu · Oprire la limită',
    action:
      '{target} îl/o aduce pe {active} aproape de vârf, face 15 secunde pauză doar cu sărutări adânci, apoi reia mai intens încă 90 de secunde.',
    durationSeconds: 150,
  },
  {
    id: 'bfu-25',
    level: 3,
    intensity: 4,
    title: 'Deasupra în ritmul tău',
    action:
      '{active} preia inițiativa deasupra timp de 3 minute, dictând unghiul, adâncimea și viteza exact așa cum își dorește.',
    durationSeconds: 180,
    kamasutraPoseId: 'km-calareata-clasica',
  },
  {
    id: 'bfu-26',
    level: 3,
    intensity: 4,
    title: 'Stimulare combinată cu lubrifiant cald',
    action:
      'Cu mult lubrifiant, {target} combină stimularea principală cu atingeri lente externe pe zona sacrală și anală a lui {active} (cu acord 100%).',
    durationSeconds: 120,
  },
  {
    id: 'bfu-27',
    level: 3,
    intensity: 4,
    title: 'Unghi adânc cu pernă sub șolduri',
    action:
      'Așezați o pernă sub șolduri și mențineți 3 minute un ritm lent și profund, cu mâinile încleștate una într-alta.',
    durationSeconds: 180,
    kamasutraPoseId: 'km-cat-aliniere',
  },
  {
    id: 'bfu-28',
    level: 3,
    intensity: 5,
    title: 'Legat la ochi + dominare verbală',
    action:
      '{active} își acoperă ochii 3 minute, iar {target} îl/o ghidează exclusiv prin comenzi șoptite și atingeri imprevizibile.',
    durationSeconds: 180,
  },
  {
    id: 'bfu-29',
    level: 3,
    intensity: 4,
    title: 'Doggy lent cu prindere de șolduri',
    action:
      'Treceți în poziție din spate timp de 3 minute cu ritm alternat: 30 secunde foarte lent și adânc, apoi 30 secunde intens.',
    durationSeconds: 180,
    kamasutraPoseId: 'km-doggy-canapea',
  },
  {
    id: 'bfu-30',
    level: 3,
    intensity: 4,
    title: 'Oral neîntrerupt de 3 minute',
    action:
      '{target} își propune 3 minute dedicate 100% plăcerii orale pentru {active}, fără să folosească alte distrageri.',
    durationSeconds: 180,
  },
  {
    id: 'bfu-31',
    level: 3,
    intensity: 5,
    title: 'Cererea explicită de continuare',
    action:
      '{target} se oprește exact când tensiunea e sus și continuă doar după ce {active} îi spune exact în cuvinte explicite ce își dorește.',
    durationSeconds: 120,
  },
  {
    id: 'bfu-32',
    level: 3,
    intensity: 4,
    title: 'Lingura Tantra cu stimulare manuală',
    action:
      'Așezați-vă pe o parte în Lingura Tantra timp de 3 minute, combinând mișcările lente cu mângâieri directe în zonele sensibile.',
    durationSeconds: 180,
    kamasutraPoseId: 'km-lingura',
  },
  {
    id: 'bfu-33',
    level: 3,
    intensity: 4,
    title: 'Marginea patului · Control total',
    action:
      '{target} stă pe marginea patului cu șoldurile ridicate, iar {active} controlează unghiul și ritmul din picioare sau pe genunchi 3 minute.',
    durationSeconds: 180,
  },
  {
    id: 'bfu-34',
    level: 3,
    intensity: 5,
    title: 'Runda de 3 poziții consecutive',
    action:
      'Schimbați 3 poziții diferite la fiecare minut (total 3 minute), fără pauză între ele — fiecare alege câte una.',
    durationSeconds: 180,
  },
  {
    id: 'bfu-35',
    level: 3,
    intensity: 4,
    title: 'Masaj intim și preludiu anal ghidat',
    action:
      '{active} relaxează zona fesieră și anală a lui {target} cu lubrifiant cald și respirație lentă timp de 2 minute, păstrând ritmul decis de {target}.',
    durationSeconds: 120,
  },
  {
    id: 'bfu-36',
    level: 3,
    intensity: 5,
    title: 'Fără cuvinte · Doar reacții',
    action:
      'Timp de 3 minute nu aveți voie să rostiți niciun cuvânt — comunicați doar prin gemete, respirație și ghidarea mâinilor.',
    durationSeconds: 180,
  },
];

const BOARD_MASSAGE_CARDS = [
  {
    id: 'ms-bg-1',
    title: 'Masaj senzual cu ulei pe spate și fese',
    prompt:
      '{active} aplică ulei sau loțiune caldă pe umerii, spatele jos și fesele lui {target}. Mâinile alunecă tot mai jos și mai lent spre interiorul coapselor.',
  },
  {
    id: 'ms-bg-2',
    title: 'Masaj cu ochii legați & respirație caldă',
    prompt:
      '{target} închide ochii. {active} alternează mângâierile cu vârful degetelor cu săruturi calde pe ceafă, abdomen și șolduri.',
  },
  {
    id: 'ms-bg-3',
    title: 'Masaj de preludiu complet cu tot corpul',
    prompt:
      '{active} își folosește nu doar mâinile, ci și buzele și pieptul pentru a masa corpul lui {target} timp de câteva minute intense.',
  },
  {
    id: 'ms-bg-4',
    title: 'Masaj concentrat pe interiorul coapselor',
    prompt:
      '{active} așază o pernă sub genunchii lui {target} și masează lung, circular și tot mai aproape de zona intimă, fără s-o atingă direct în primul minut.',
  },
  {
    id: 'ms-bg-5',
    title: 'Masaj pe ceafă, umeri și zona lombară',
    prompt:
      '{active} detensionează ceafa și spatele lui {target} cu presiune medie, apoi trece brusc la mângâieri extrem de fine pe flancuri și talie.',
  },
  {
    id: 'ms-bg-6',
    title: 'Masaj cu ulei aromat pe piept și abdomen',
    prompt:
      '{target} stă întins(ă) pe spate. {active} încălzește uleiul în palme și desenează cercuri lente în jurul pieptului, coborând spre abdomenul inferior.',
  },
  {
    id: 'ms-bg-7',
    level: 2,
    title: 'Masaj senzual al feselor și zonei sacrale',
    prompt:
      '{active} frământă ferm fesele lui {target}, combinând presiunea cu săruturi umede pe șolduri și partea interioară a coapselor.',
  },
  {
    id: 'ms-bg-8',
    title: 'Masaj simultan în oglindă',
    prompt:
      'Stând față în față, amândoi masați simultan gâtul, pieptul și coapsele celuilalt, imitându-vă exact mișcările și ritmul.',
  },
  {
    id: 'ms-bg-9',
    title: 'Masaj „Happy Ending” cu ritm lent',
    prompt:
      '{active} începe cu mâini calde pe șolduri și abdomen pentru {target}, apoi coboară cu mult ulei/lubrifiant într-un masaj intim foarte lent.',
  },
  {
    id: 'ms-bg-10',
    title: 'Masaj cu gheață și palme fierbinți',
    prompt:
      '{active} trece rapid un cub de gheață de-a lungul coloanei sau pe abdomenul lui {target}, apoi încălzește imediat locul cu palmele și buzele.',
  },
  {
    id: 'ms-bg-11',
    title: 'Masaj relaxant al picioarelor și gambelor',
    prompt:
      '{active} masează tălpile, gleznele și gambele lui {target}, urcând încet cu săruturi până deasupra genunchilor.',
  },
  {
    id: 'ms-bg-12',
    title: 'Masaj de relaxare profundă înainte de explorare',
    prompt:
      '{active} pregătește atmosfera cu lumină caldă și masează profund zona lombară, șoldurile și fesele lui {target} până la relaxare totală.',
  },
];

const BOARD_BONUS_CARDS: Array<{
  id: string;
  intensity: IntensityLevel;
  title: string;
  prompt: string;
  durationSeconds: number;
}> = [
  {
    id: 'bon-c-1',
    intensity: 2,
    title: 'Bonus: Cardul Dorinței Instant',
    prompt:
      '{active} câștigă o dorință de 90 de secunde! {target} îndeplinește orice atingere, sărut sau preludiu cerut de {active} (în limita voastră comună).',
    durationSeconds: 90,
  },
  {
    id: 'bon-c-2',
    intensity: 3,
    title: 'Bonus: Joker · Schimbă regulile jocului',
    prompt:
      '{active} primește +30 de puncte bonus și alege acum fie o poziție Kamasutra la alegere, fie 2 minute de masaj intim din partea lui {target}.',
    durationSeconds: 120,
  },
  {
    id: 'bon-c-3',
    intensity: 3,
    title: 'Bonus: 2 Minute de Răsfăț Egoist',
    prompt:
      '{active} nu trebuie să facă nimic timp de 2 minute — {target} îi oferă plăcere pură exact acolo unde cere {active}.',
    durationSeconds: 120,
  },
  {
    id: 'bon-c-4',
    intensity: 2,
    title: 'Bonus: Cupon Secret Deblocat',
    prompt:
      '{active} îi promite lui {target} un moment special după joc (sau chiar acum): alegeți împreună ce fantezie bifați în seara asta pentru +30 puncte!',
    durationSeconds: 90,
  },
  {
    id: 'bon-c-5',
    intensity: 3,
    title: 'Bonus: Dublu Sărut & Piesă Jos',
    prompt:
      'Amândoi dați jos câte o piesă de îmbrăcăminte și vă sărutați pasional timp de 60 de secunde — amândoi primiți energie maximă pentru runda următoare!',
    durationSeconds: 60,
  },
  {
    id: 'bon-c-6',
    intensity: 4,
    title: 'Bonus: Poziția Surpriză a Partenerului',
    prompt:
      '{target} alege o poziție din catalog pe care o adorați și o testați timp de 2 minute chiar acum, cu +30 puncte pentru {active}!',
    durationSeconds: 120,
  },
  {
    id: 'bon-c-7',
    intensity: 3,
    title: 'Bonus: Fără Mâini 90 de secunde',
    prompt:
      '{active} îl/o tachinează pe {target} timp de 90 de secunde folosind doar buzele, respirația și corpul — fără să folosească mâinile!',
    durationSeconds: 90,
  },
  {
    id: 'bon-c-8',
    intensity: 4,
    title: 'Bonus: Mărturisire + Recompensă Instant',
    prompt:
      '{active} îi șoptește lui {target} cel mai obraznic gând pe care îl are chiar acum, iar {target} îl pune parțial în practică 90 de secunde.',
    durationSeconds: 90,
  },
  {
    id: 'bon-c-9',
    intensity: 2,
    title: 'Bonus: Telefonul deoparte & Sărut adânc',
    prompt:
      '60 de secunde de îmbrățișare strânsă, piele pe piele, cu mâinile pe fese și șolduri — zero vorbă, doar chimie pură.',
    durationSeconds: 60,
  },
  {
    id: 'bon-c-10',
    intensity: 4,
    title: 'Bonus: Alege tu ritmul următoarelor 3 minute',
    prompt:
      '{active} preia controlul total timp de 3 minute — lentoare, accelerații, schimb de poziții sau pauze senzoriale.',
    durationSeconds: 180,
  },
  {
    id: 'bon-c-11',
    intensity: 3,
    title: 'Bonus: Comandă de Preludiu Cald',
    prompt:
      '{active} cere o zonă erogenă + un tip de atingere (ușor / ferm / sărutări / ulei), iar {target} execută dedicat timp de 90 de secunde.',
    durationSeconds: 90,
  },
  {
    id: 'bon-c-12',
    intensity: 5,
    title: 'Bonus: Dublă Fantezie · Fără Restrângeri',
    prompt:
      'Amândoi alegeți câte o acțiune scurtă de 60 de secunde pe care celălalt o execută fără ezitare — +30 puncte bonus!',
    durationSeconds: 120,
  },
];

function clampIntensity(val: number, maxCap: number): IntensityLevel {
  const n = Math.min(maxCap, Math.max(1, Math.round(val)));
  return n as IntensityLevel;
}

/**
 * Picks an item from `candidates` that is NOT in `usedIds`.
 * If all items in `candidates` have already been used, picks the least-recently used item
 * (lowest index in `usedIds`) instead of repeating the same item twice in a row.
 */
function pickLeastRepeated<T>(
  candidates: T[],
  getId: (item: T) => string,
  usedIds: string[]
): T | undefined {
  if (candidates.length === 0) return undefined;
  const unused = candidates.filter((item) => !usedIds.includes(getId(item)));
  if (unused.length > 0) {
    return unused[Math.floor(Math.random() * unused.length)];
  }

  let oldestItem = candidates[0];
  let oldestRank = Number.MAX_SAFE_INTEGER;
  for (const item of candidates) {
    const idx = usedIds.lastIndexOf(getId(item));
    if (idx < oldestRank) {
      oldestRank = idx;
      oldestItem = item;
    }
  }
  return oldestItem;
}

export function drawDistinctFollowUp(options: {
  level: 1 | 2 | 3;
  effectiveMax: number;
  usedIds: string[];
  activeName: string;
  targetName: string;
  activeGender: PartnerGender;
  targetGender: PartnerGender;
  preferred?: {
    id: string;
    title: string;
    action: string;
    durationSeconds?: number;
  };
}): {
  followUpId: string;
  followUpTitle: string;
  followUpAction: string;
  durationSeconds?: number;
} {
  const {
    level,
    effectiveMax,
    usedIds,
    activeName,
    targetName,
    activeGender,
    targetGender,
    preferred,
  } = options;

  if (preferred && !usedIds.includes(preferred.id)) {
    return {
      followUpId: preferred.id,
      followUpTitle: preferred.title,
      followUpAction: formatBoardText(
        preferred.action,
        activeName,
        targetName,
        activeGender,
        targetGender
      ),
      durationSeconds: preferred.durationSeconds ?? 90,
    };
  }

  const levelAndIntensity = BOARD_FOLLOWUP_CHALLENGES.filter(
    (f) =>
      f.intensity <= effectiveMax &&
      (level === 1 ? f.level === 1 : f.level <= level)
  );
  const anyIntensity = BOARD_FOLLOWUP_CHALLENGES.filter(
    (f) => f.intensity <= effectiveMax
  );
  const pool =
    levelAndIntensity.some((f) => !usedIds.includes(f.id))
      ? levelAndIntensity
      : anyIntensity.length > 0
        ? anyIntensity
        : BOARD_FOLLOWUP_CHALLENGES;

  const picked =
    pickLeastRepeated(pool, (f) => f.id, usedIds) ?? BOARD_FOLLOWUP_CHALLENGES[0];

  return {
    followUpId: picked.id,
    followUpTitle: picked.title,
    followUpAction: formatBoardText(
      picked.action,
      activeName,
      targetName,
      activeGender,
      targetGender
    ),
    durationSeconds: picked.durationSeconds ?? 90,
  };
}

function getUnusedFavoriteZones(
  state: AppState,
  targetSlot: 0 | 1,
  usedIds: string[]
): Array<{zoneId: string; zoneLabel: string; touches: string; note: string}> {
  const key = targetSlot === 0 ? 'p1' : 'p2';
  const map = state.bodyMap[key];
  const entries = Object.entries(map.zones || {});
  if (entries.length === 0) return [];

  const preferred = entries
    .filter(
      ([zoneId, m]) =>
        (m.rating === 'ador' || m.rating === 'place') &&
        !usedIds.includes(`bm-${zoneId}`)
    )
    .sort((a, b) => RATING_META[b[1].rating].score - RATING_META[a[1].rating].score);

  return preferred.map(([zoneId, m]) => {
    const zoneDef = BODY_ZONES.find((z) => z.id === zoneId);
    return {
      zoneId,
      zoneLabel: zoneDef?.label || zoneId,
      touches:
        m.touches.length > 0
          ? m.touches.join(', ')
          : 'mângâieri lente și sărutări calde',
      note: m.note || '',
    };
  });
}

export function drawBoardCard(
  tileIndex: number,
  boardLength: 24 | 36,
  state: AppState,
  usedIds: string[]
): {card: BoardCardData; promptId: string} {
  const track = buildBoardTrack(boardLength);
  const tile = track[Math.min(tileIndex, track.length - 1)];
  const activeSlot = state.boardGame.turnIndex;
  const targetSlot: 0 | 1 = activeSlot === 0 ? 1 : 0;
  const activePartner = state.partners[activeSlot];
  const targetPartner = state.partners[targetSlot];
  const activeName = activePartner.name;
  const targetName = targetPartner.name;
  const activeGender = inferPartnerGender(
    activePartner,
    activeSlot,
    state.partners
  );
  const targetGender = inferPartnerGender(
    targetPartner,
    targetSlot,
    state.partners
  );

  const effectiveMax = Math.min(
    state.partners[0].maxIntensity,
    state.partners[1].maxIntensity
  );

  const minLevelInt: number =
    tile.level === 1
      ? 1
      : tile.level === 2
        ? Math.min(3, effectiveMax)
        : Math.min(4, effectiveMax);

  // FINALE
  if (tile.kind === 'finale') {
    const posePool = KAMASUTRA_POSES.filter((p) => p.intensity <= effectiveMax);
    const pose =
      pickLeastRepeated(posePool, (p) => p.id, usedIds) ?? KAMASUTRA_POSES[0];
    return {
      promptId: `finale-${pose.id}`,
      card: {
        tileIndex,
        level: 3,
        kind: 'finale',
        title: 'Marea Fantezie Finală',
        prompt: `${activeName} și ${targetName}, ați ajuns la capătul traseului! Alegeți acum recompensa finală: combinați poziția „${pose.name}” cu fantezia votată de amândoi, fără cronometru și fără grabă.`,
        followUpId: `fu-finale-${pose.id}`,
        followUpTitle: 'Final liber · Toată noaptea',
        followUpAction: `Continuați partida în ritmul vostru în dormitor (${pose.name}). La final, salvați momentul în Jurnal sau oferiți-vă un cupon special!`,
        kamasutraPoseId: pose.id,
        intensity: clampIntensity(effectiveMax, effectiveMax),
      },
    };
  }

  // QUESTION (Monogamy signature two-step: Question -> Distinct Follow-up Challenge)
  if (tile.kind === 'question') {
    const levelUnused = BOARD_INTIMATE_QUESTIONS.filter(
      (q) =>
        q.intensity <= effectiveMax &&
        q.level === tile.level &&
        !usedIds.includes(q.id)
    );
    const anyUnused = BOARD_INTIMATE_QUESTIONS.filter(
      (q) => q.intensity <= effectiveMax && !usedIds.includes(q.id)
    );
    const qPool = levelUnused.length > 0 ? levelUnused : anyUnused;

    if (qPool.length > 0) {
      const picked = qPool[Math.floor(Math.random() * qPool.length)];
      const followUp = drawDistinctFollowUp({
        level: tile.level,
        effectiveMax,
        usedIds,
        activeName,
        targetName,
        activeGender,
        targetGender,
        preferred: {
          id: `fu-${picked.id}`,
          title: picked.followUpTitle,
          action: picked.followUpAction,
          durationSeconds: picked.durationSeconds,
        },
      });

      return {
        promptId: picked.id,
        card: {
          tileIndex,
          level: tile.level,
          kind: 'question',
          title: picked.category,
          prompt: formatBoardText(
            picked.question,
            activeName,
            targetName,
            activeGender,
            targetGender
          ),
          questionCategory: picked.category,
          questionOptions: picked.options.map((o) =>
            formatBoardText(
              o,
              activeName,
              targetName,
              activeGender,
              targetGender
            )
          ),
          followUpId: followUp.followUpId,
          followUpTitle: followUp.followUpTitle,
          followUpAction: followUp.followUpAction,
          durationSeconds: followUp.durationSeconds,
          intensity: picked.intensity,
        },
      };
    }

    // Fallback to PREFERENCE_QUIZ_QUESTIONS — ALWAYS pair with a unique follow-up challenge!
    const quizPool = PREFERENCE_QUIZ_QUESTIONS.filter(
      (q) => q.intensity <= effectiveMax
    );
    const q =
      pickLeastRepeated(quizPool, (item) => item.id, usedIds) ??
      PREFERENCE_QUIZ_QUESTIONS[0];

    const followUp = drawDistinctFollowUp({
      level: tile.level,
      effectiveMax,
      usedIds,
      activeName,
      targetName,
      activeGender,
      targetGender,
    });

    return {
      promptId: q.id,
      card: {
        tileIndex,
        level: tile.level,
        kind: 'question',
        title: `Întrebare intimă · ${q.category}`,
        prompt: formatBoardText(
          `{active}, răspunde sincer pentru {target}: ${q.question}`,
          activeName,
          targetName,
          activeGender,
          targetGender
        ),
        questionCategory: q.category,
        questionOptions: q.options.map((o) =>
          formatBoardText(o, activeName, targetName, activeGender, targetGender)
        ),
        followUpId: followUp.followUpId,
        followUpTitle: followUp.followUpTitle,
        followUpAction: `${q.hotReaction} ${followUp.followUpAction}`,
        durationSeconds: followUp.durationSeconds,
        intensity: clampIntensity(q.intensity, effectiveMax),
      },
    };
  }

  // KAMASUTRA
  if (tile.kind === 'kamasutra') {
    const levelUnused = KAMASUTRA_POSES.filter(
      (p) =>
        p.intensity <= effectiveMax &&
        p.intensity >= (tile.level === 3 ? Math.min(3, effectiveMax) : 1) &&
        !usedIds.includes(p.id)
    );
    const anyUnused = KAMASUTRA_POSES.filter(
      (p) => p.intensity <= effectiveMax && !usedIds.includes(p.id)
    );
    const allCapped = KAMASUTRA_POSES.filter((p) => p.intensity <= effectiveMax);
    const pose =
      (levelUnused.length > 0
        ? levelUnused[Math.floor(Math.random() * levelUnused.length)]
        : anyUnused.length > 0
          ? anyUnused[Math.floor(Math.random() * anyUnused.length)]
          : pickLeastRepeated(allCapped, (p) => p.id, usedIds)) ??
      KAMASUTRA_POSES[0];

    const duration = tile.level === 1 ? 120 : tile.level === 2 ? 150 : 180;
    const mins = Math.max(
      2,
      Math.round((pose.durationSeconds || duration) / 60)
    );
    return {
      promptId: pose.id,
      card: {
        tileIndex,
        level: tile.level,
        kind: 'kamasutra',
        title: `Poziție Kamasutra: ${pose.name}`,
        prompt: `${activeName} și ${targetName}: testați poziția „${pose.name}” (~${mins} min). ${formatBoardText(pose.setup, activeName, targetName, activeGender, targetGender)} Sfat: ${formatBoardText(pose.interpretationTip, activeName, targetName, activeGender, targetGender)}`,
        kamasutraPoseId: pose.id,
        durationSeconds: duration,
        intensity: pose.intensity,
      },
    };
  }

  // MASSAGE + BODY MAP INTEGRATION (strictly non-repeating IDs)
  if (tile.kind === 'massage') {
    const unusedZones = getUnusedFavoriteZones(state, targetSlot, usedIds);
    const duration = tile.level === 1 ? 120 : tile.level === 2 ? 180 : 240;

    if (unusedZones.length > 0) {
      const topPool = unusedZones.slice(0, Math.min(4, unusedZones.length));
      const pickedZone = topPool[Math.floor(Math.random() * topPool.length)];
      return {
        promptId: `bm-${pickedZone.zoneId}`,
        card: {
          tileIndex,
          level: tile.level,
          kind: 'massage',
          title: `Harta Corpului · Masaj pe ${pickedZone.zoneLabel}`,
          prompt: formatBoardText(
            `Din Harta Corpului lui {target}: zona preferată „${pickedZone.zoneLabel}”! {active} folosește stilul (${pickedZone.touches})${pickedZone.note ? ` — Notă: „${pickedZone.note}”` : ''}. Fără grabă, din ce în ce mai aproape de zonele sensibile.`,
            activeName,
            targetName,
            activeGender,
            targetGender
          ),
          durationSeconds: duration,
          intensity: clampIntensity(tile.level + 1, effectiveMax),
        },
      };
    }

    const m =
      pickLeastRepeated(BOARD_MASSAGE_CARDS, (card) => card.id, usedIds) ??
      BOARD_MASSAGE_CARDS[0];
    return {
      promptId: m.id,
      card: {
        tileIndex,
        level: tile.level,
        kind: 'massage',
        title: m.title,
        prompt: formatBoardText(
          m.prompt,
          activeName,
          targetName,
          activeGender,
          targetGender
        ),
        durationSeconds: duration,
        intensity: clampIntensity(tile.level + 1, effectiveMax),
      },
    };
  }

  // ROLEPLAY & COMENZI (strictly non-repeating IDs)
  if (tile.kind === 'roleplay') {
    const indexedCommands = COMMAND_EVENING_CHALLENGES.map((cmd, idx) => ({
      id: `cmd-${idx}`,
      cmd,
    }));
    const unusedCommands = indexedCommands.filter(
      (c) => !usedIds.includes(c.id)
    );
    const unusedRoleplay = ROLEPLAY_SCENARIOS.filter(
      (r) => r.intensity <= effectiveMax && !usedIds.includes(r.id)
    );

    const preferCommand =
      tile.level >= 2 &&
      unusedCommands.length > 0 &&
      (unusedRoleplay.length === 0 || Math.random() < 0.45);

    if (preferCommand) {
      const picked =
        unusedCommands[Math.floor(Math.random() * unusedCommands.length)];
      return {
        promptId: picked.id,
        card: {
          tileIndex,
          level: tile.level,
          kind: 'roleplay',
          title: `Tu comanzi: ${picked.cmd.title}`,
          prompt: formatBoardText(
            picked.cmd.instruction,
            activeName,
            targetName,
            activeGender,
            targetGender
          ),
          durationSeconds: Math.min(180, picked.cmd.duration),
          intensity: clampIntensity(4, effectiveMax),
        },
      };
    }

    const rpCandidates =
      unusedRoleplay.length > 0
        ? unusedRoleplay
        : ROLEPLAY_SCENARIOS.filter((r) => r.intensity <= effectiveMax);
    const rp =
      pickLeastRepeated(
        rpCandidates.length > 0 ? rpCandidates : ROLEPLAY_SCENARIOS,
        (r) => r.id,
        usedIds
      ) ?? ROLEPLAY_SCENARIOS[0];

    return {
      promptId: rp.id,
      card: {
        tileIndex,
        level: tile.level,
        kind: 'roleplay',
        title: `Mini-Roleplay: ${rp.title}`,
        prompt: `${formatBoardText(rp.plot, activeName, targetName, activeGender, targetGender)} Replică de start pentru ${activeName}: ${formatBoardText(rp.activeLines[0], activeName, targetName, activeGender, targetGender)}`,
        durationSeconds: 180,
        intensity: clampIntensity(rp.intensity, effectiveMax),
      },
    };
  }

  // NEVER HAVE I EVER + UNIQUE FOLLOW-UP
  if (tile.kind === 'never') {
    const eligibleNever = [
      ...state.neverHaveIEver.customStatements,
      ...PREDEFINED_NEVER_STATEMENTS,
    ].filter(
      (st) =>
        st.intensity <= effectiveMax &&
        !state.neverHaveIEver.dismissedIds.includes(st.id)
    );
    const st =
      pickLeastRepeated(
        eligibleNever.length > 0 ? eligibleNever : PREDEFINED_NEVER_STATEMENTS,
        (item) => item.id,
        usedIds
      ) ?? PREDEFINED_NEVER_STATEMENTS[0];

    const followUp = drawDistinctFollowUp({
      level: tile.level,
      effectiveMax,
      usedIds,
      activeName,
      targetName,
      activeGender,
      targetGender,
    });

    return {
      promptId: st.id,
      card: {
        tileIndex,
        level: tile.level,
        kind: 'question',
        title: 'Nu am făcut niciodată...',
        prompt: `Ambii parteneri răspundeți sincer pe loc: „${st.text}”`,
        questionCategory: 'Nu am făcut niciodată',
        questionOptions: [
          'Amândoi am făcut — povestim cel mai tare detaliu!',
          'Doar unul dintre noi a făcut — dezvăluire + sărut!',
          'Niciunul — dar vrem amândoi să încercăm!',
          'Prefer să sărim peste asta și trecem la atingere',
        ],
        followUpId: followUp.followUpId,
        followUpTitle: followUp.followUpTitle,
        followUpAction: followUp.followUpAction,
        durationSeconds: followUp.durationSeconds,
        intensity: clampIntensity(st.intensity, effectiveMax),
      },
    };
  }

  // BONUS / FANTASY / SURPRISE (strictly non-repeating IDs)
  if (tile.kind === 'bonus') {
    const matchedFantasies = FANTASY_CATALOG.filter(
      (f) =>
        f.intensity <= effectiveMax &&
        state.fantasyVotes.p1[f.id] &&
        state.fantasyVotes.p2[f.id] &&
        state.fantasyVotes.p1[f.id] !== 'nu' &&
        state.fantasyVotes.p2[f.id] !== 'nu' &&
        !usedIds.includes(`bon-${f.id}`)
    );
    if (matchedFantasies.length > 0) {
      const f =
        matchedFantasies[Math.floor(Math.random() * matchedFantasies.length)];
      return {
        promptId: `bon-${f.id}`,
        card: {
          tileIndex,
          level: tile.level,
          kind: 'bonus',
          title: `Bonus Match Fantezii: ${f.title}`,
          prompt: `Această fantezie e un Match comun din profilul vostru! ${formatBoardText(f.description, activeName, targetName, activeGender, targetGender)} ${activeName} primește +30 puncte bonus dacă faceți primul pas din ea timp de 2 minute!`,
          durationSeconds: 120,
          intensity: clampIntensity(f.intensity, effectiveMax),
        },
      };
    }

    const eligibleBonus = BOARD_BONUS_CARDS.filter(
      (b) => b.intensity <= effectiveMax
    );
    const bonusPool =
      eligibleBonus.length > 0 ? eligibleBonus : BOARD_BONUS_CARDS;
    const pickedBonus =
      pickLeastRepeated(bonusPool, (b) => b.id, usedIds) ?? BOARD_BONUS_CARDS[0];

    return {
      promptId: pickedBonus.id,
      card: {
        tileIndex,
        level: tile.level,
        kind: 'bonus',
        title: pickedBonus.title,
        prompt: formatBoardText(
          pickedBonus.prompt,
          activeName,
          targetName,
          activeGender,
          targetGender
        ),
        durationSeconds: pickedBonus.durationSeconds,
        intensity: clampIntensity(pickedBonus.intensity, effectiveMax),
      },
    };
  }

  // CHALLENGE (from full 160+ deck + custom AI + anal methods)
  const genderSafeChallenges = [
    ...state.customAIChallenges,
    ...PREDEFINED_CHALLENGES,
  ].filter(
    (c) =>
      !state.dismissedIds.includes(c.id) &&
      isPromptCompatibleWithTargetGender(
        `${c.title} ${c.description}`,
        targetGender,
        activeGender
      )
  );
  const levelUnused = genderSafeChallenges.filter(
    (c) =>
      c.intensity <= effectiveMax &&
      c.intensity >= minLevelInt - 1 &&
      !usedIds.includes(c.id)
  );
  const anyUnused = genderSafeChallenges.filter(
    (c) => c.intensity <= effectiveMax && !usedIds.includes(c.id)
  );
  const allCapped = genderSafeChallenges.filter(
    (c) => c.intensity <= effectiveMax
  );

  const ch =
    (levelUnused.length > 0
      ? levelUnused[Math.floor(Math.random() * levelUnused.length)]
      : anyUnused.length > 0
        ? anyUnused[Math.floor(Math.random() * anyUnused.length)]
        : pickLeastRepeated(
            allCapped.length > 0 ? allCapped : genderSafeChallenges,
            (c) => c.id,
            usedIds
          )) ?? PREDEFINED_CHALLENGES[0];

  return {
    promptId: ch.id,
    card: {
      tileIndex,
      level: tile.level,
      kind: 'challenge',
      title: formatBoardText(
        ch.title,
        activeName,
        targetName,
        activeGender,
        targetGender
      ),
      prompt: formatBoardText(
        ch.description,
        activeName,
        targetName,
        activeGender,
        targetGender
      ),
      durationSeconds: ch.durationSeconds || 120,
      kamasutraPoseId: ch.kamasutraPoseId,
      intensity: ch.intensity,
    },
  };
}
