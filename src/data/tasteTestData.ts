import {PartnerGender} from '../lib/gender';
import {IntensityLevel, TasteThemeId} from '../types';
import {BODY_ZONE_MAP} from './bodyMapZones';

export interface TasteItem {
  id: string;
  name: string;
  kind: 'gust' | 'miros' | 'textura';
  themes: TasteThemeId[];
  intensity: IntensityLevel;
  guideGender?: PartnerGender; // strictly restrict penis vs vagin offers to matching Guide gender
  shoppingItem: string;
  allergens: string[];
  preferredZones: string[]; // BodyMap zone IDs
  guideInstructions: string;
  pace: string;
  mucosalSafetyNote: string;
  requiresMucosalWarning: boolean;
}

export const TASTE_THEMES: Array<{
  id: TasteThemeId;
  label: string;
  hint: string;
}> = [
  {
    id: 'dulce',
    label: 'Dulce',
    hint: 'Ciocolată, fructe coapte, miere, frișcă, parfum cald.',
  },
  {
    id: 'exotic',
    label: 'Exotic',
    hint: 'Mango, fructul pasiunii, cocos, mătase, ulei de vanilie/ylang.',
  },
  {
    id: 'picant',
    label: 'Picant & Senzorial',
    hint: 'Scorțișoară, ghimbir ușor, ciocolată neagră cu chili, pană, gheață.',
  },
  {
    id: 'rece-cald',
    label: 'Rece / Cald',
    hint: 'Cub de gheață, înghețată, ulei încălzit în palme, respirație caldă.',
  },
  {
    id: 'intima',
    label: 'Intim & Sexual (Oral)',
    hint: 'Include oferirea penisului sau a vaginului (adaptat automat după cine este Ghidul), plus arome fără zahăr.',
  },
];

export const COMMON_ALLERGENS = [
  'Ciocolată / Cacao',
  'Miere / Produse apicole',
  'Lactate / Frișcă / Înghețată',
  'Căpșuni / Fructe de pădure',
  'Nuci / Alune / Migdale',
  'Citrice',
  'Scorțișoară / Condimente iuți',
  'Uleiuri esențiale parfumate',
];

export const TASTE_ITEMS: TasteItem[] = [
  {
    id: 'tt-capsuni',
    name: 'Căpșuni proaspete',
    kind: 'gust',
    themes: ['dulce', 'exotic'],
    intensity: 1,
    shoppingItem: '1 caserolă căpșuni coapte',
    allergens: ['Căpșuni / Fructe de pădure'],
    preferredZones: ['buze', 'gat'],
    guideInstructions:
      'Atinge întâi ușor buzele degustătorului cu fructul, fără să spui ce este. Lasă-l să simtă parfumul 3 secunde înainte de o mușcătură lentă.',
    pace: 'Ritm lent (30–40 secunde)',
    mucosalSafetyNote:
      'Folosește exclusiv oral (buze, limbă); nu aplica fructe sau sucuri în zona intimă.',
    requiresMucosalWarning: false,
  },
  {
    id: 'tt-cioco',
    name: 'Ciocolată topită sau pătrățică fină',
    kind: 'gust',
    themes: ['dulce', 'rece-cald', 'picant'],
    intensity: 2,
    shoppingItem: '1 tabletă ciocolată cu lapte sau neagră (eventual cu chili ușor)',
    allergens: ['Ciocolată / Cacao', 'Lactate / Frișcă / Înghețată'],
    preferredZones: ['buze', 'gat', 'abdomen'],
    guideInstructions:
      'Pune un strop mic călduț (verificat înainte pe încheietura ta să nu ardă!) pe buze, claviculă sau abdomen și culege-l cu săruturi lente.',
    pace: 'Ritm senzual, cu pauze scurte',
    mucosalSafetyNote:
      'ATENȚIE ZONĂ SENSIBILĂ: Zahărul și cacaoa NU se aplică niciodată pe zonele intime (mucoase) — păstrează ciocolata doar pe pielea externă superioară și buze.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-miere',
    name: 'Picătură de miere caldă',
    kind: 'gust',
    themes: ['dulce', 'exotic'],
    intensity: 2,
    shoppingItem: '1 borcan mic miere florală / salcâm',
    allergens: ['Miere / Produse apicole'],
    preferredZones: ['buze', 'umeri', 'gat'],
    guideInstructions:
      'Întinde o picătură mică pe gât sau pe buze și apropie-te încet pentru a o gusta împreună cu degustătorul legat la ochi.',
    pace: 'Lent și cald (30 secunde)',
    mucosalSafetyNote:
      'ATENȚIE ZONĂ SENSIBILĂ: Nu pune miere (zahăr) în apropierea zonelor intime. Folosește doar pe buze, gât sau umeri.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-inghetata',
    name: 'Înghețată de vanilie sau fructe',
    kind: 'gust',
    themes: ['dulce', 'rece-cald'],
    intensity: 3,
    shoppingItem: '1 cutie mică înghețată (vanilie / mango)',
    allergens: ['Lactate / Frișcă / Înghețată'],
    preferredZones: ['buze', 'gat'],
    guideInstructions:
      'Oferă degustătorului o linguriță mică rece, urmată imediat de un sărut cald și respirație fierbinte pe gât pentru contrast.',
    pace: 'Alternanță rece-cald (20–30 secunde)',
    mucosalSafetyNote:
      'ATENȚIE: Zahărul și lactatele nu se folosesc pe mucoasele intime; folosește doar pentru joc oral/săruturi.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-frisca',
    name: 'Frișcă ușoară de desert',
    kind: 'gust',
    themes: ['dulce'],
    intensity: 3,
    shoppingItem: '1 tub frișcă',
    allergens: ['Lactate / Frișcă / Înghețată'],
    preferredZones: ['buze', 'abdomen', 'umeri'],
    guideInstructions:
      'Aplică o urmă mică pe umăr, claviculă sau abdomen (doar pe zone permise din Harta corpului) și lasă degustătorul să ghicească textura și gustul.',
    pace: 'Jucăuș, 30 secunde',
    mucosalSafetyNote:
      'ATENȚIE: Evită aplicarea frișcăi pe zonele intime (zahărul poate irita mucoasele).',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-mango',
    name: 'Felie de mango sau ananas copt',
    kind: 'gust',
    themes: ['exotic', 'dulce'],
    intensity: 2,
    shoppingItem: '1 mango copt sau ananas proaspăt',
    allergens: [],
    preferredZones: ['buze', 'gat'],
    guideInstructions:
      'Plimbă fructul ușor pe marginea buzelor înainte să îl oferi degustătorului să îl muște din mâna ta.',
    pace: 'Exotic și lent (30 secunde)',
    mucosalSafetyNote:
      'Sucurile dulci și acizii din fructe rămân exclusiv pentru zona buzelor.',
    requiresMucosalWarning: false,
  },
  {
    id: 'tt-parfum',
    name: 'Parfumul tău favorit sau vanilie/mosc',
    kind: 'miros',
    themes: ['dulce', 'exotic'],
    intensity: 1,
    shoppingItem: 'Parfumul preferat sau spray ușor de corp',
    allergens: ['Uleiuri esențiale parfumate'],
    preferredZones: ['gat', 'incheieturi'],
    guideInstructions:
      'Pulverizează puțin pe încheietura TA (nu direct pe fața partenerului) și apropie încheietura la câțiva centimetri de nasul și gâtul lui.',
    pace: 'Inspirație lentă + șoaptă la ureche',
    mucosalSafetyNote:
      'Alcoolul din parfum nu se aplică niciodată pe zone intime sau piele iritată.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-ulei-cald',
    name: 'Ulei de masaj încălzit în palme',
    kind: 'miros',
    themes: ['exotic', 'rece-cald', 'dulce'],
    intensity: 2,
    shoppingItem: 'Ulei natural de masaj (migdale/cocos/vanilie)',
    allergens: ['Nuci / Alune / Migdale', 'Uleiuri esențiale parfumate'],
    preferredZones: ['spate', 'umeri', 'coapse'],
    guideInstructions:
      'Freacă uleiul între palme până devine cald și aplică-l cu mișcări lungi pe spate, umeri sau coapse (ocolind orice zonă „Nu, evit”).',
    pace: 'Lent și profund (45 secunde)',
    mucosalSafetyNote:
      'Uleiurile parfumate sau alimentare sunt doar pentru masaj extern; nu folosi uleiuri cu aromă sau silicon/alimentare în interiorul zonelor intime.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-scortisoara',
    name: 'Aromă de scorțișoară / ghimbir sau mentă',
    kind: 'miros',
    themes: ['picant', 'exotic'],
    intensity: 3,
    shoppingItem: 'Baton de scorțișoară / ceai condimentat sau baton mentolat',
    allergens: ['Scorțișoară / Condimente iuți'],
    preferredZones: ['buze', 'gat'],
    guideInstructions:
      'Lasă degustătorul să miroasă mai întâi aroma caldă, apoi atinge buzele foarte fin cu o bucățică de ciocolată/ceai aromat.',
    pace: 'Intens, 20–30 secunde',
    mucosalSafetyNote:
      'ATENȚIE PICANT: Scorțișoara, ghimbirul, ardeiul sau uleiul de mentă NU ating sub nicio formă zonele intime sau ochii — produc usturime puternică!',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-matase',
    name: 'Eșarfă de mătase sau satin',
    kind: 'textura',
    themes: ['dulce', 'exotic', 'picant', 'rece-cald'],
    intensity: 2,
    shoppingItem: 'O eșarfă fină de mătase / satin',
    allergens: [],
    preferredZones: ['gat', 'brate', 'spate', 'coapse'],
    guideInstructions:
      'Trece materialul foarte ușor de sus în jos pe brațe, gât, spate sau coapse, atingând pielea abia perceptibil.',
    pace: 'Foarte lent (30–40 secunde)',
    mucosalSafetyNote: 'Textură sigură pe orice piele externă permisă.',
    requiresMucosalWarning: false,
  },
  {
    id: 'tt-pana',
    name: 'Pană moale sau pensulă fină de machiaj',
    kind: 'textura',
    themes: ['dulce', 'exotic', 'picant'],
    intensity: 3,
    shoppingItem: 'O pană moale sau o pensulă mare curată de machiaj',
    allergens: [],
    preferredZones: ['gat', 'spate', 'abdomen', 'coapse'],
    guideInstructions:
      'Urmărește linia gâtului, a spatelui și interiorul brațelor cu vârful penei, alternând cu suflare caldă din apropiere.',
    pace: 'Tachinare progresivă (40 secunde)',
    mucosalSafetyNote: 'Păstrează atingerea pe pielea externă nerestricționată.',
    requiresMucosalWarning: false,
  },
  {
    id: 'tt-gheata',
    name: 'Cub de gheață + buze fierbinți',
    kind: 'textura',
    themes: ['rece-cald', 'picant', 'exotic'],
    intensity: 4,
    shoppingItem: 'Cuburi de gheață într-un bol + prosop mic lângă pat',
    allergens: [],
    preferredZones: ['gat', 'umeri', 'abdomen', 'coapse'],
    guideInstructions:
      'Plimbă un cub de gheață 3–5 secunde pe o zonă permisă, apoi încălzește imediat același loc cu buzele și limba ta.',
    pace: 'Contrast brusc rece / cald (30 secunde)',
    mucosalSafetyNote:
      'Nu ține gheața nemișcată într-un singur punct mai mult de câteva secunde și verifică semaforul partenerului.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-citrice',
    name: 'Coajă de portocală / lime proaspăt',
    kind: 'miros',
    themes: ['exotic', 'rece-cald'],
    intensity: 1,
    shoppingItem: '1 portocală sau 1 lime proaspăt',
    allergens: ['Citrice'],
    preferredZones: ['buze', 'gat'],
    guideInstructions:
      'Răsucește ușor o bucată de coajă lângă fața degustătorului ca să simtă uleiul aromat proaspăt, apoi oferă un sărut dulce.',
    pace: 'Proaspăt și scurt (25 secunde)',
    mucosalSafetyNote:
      'Evită atingerea ochilor sau a zonelor intime cu zeama acidă de citrice.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-sex-penis-natural',
    name: 'Oferirea penisului — gust natural și sărut lent',
    kind: 'gust',
    themes: ['intima', 'exotic', 'dulce'],
    intensity: 3,
    guideGender: 'male',
    shoppingItem: 'Duș cald înainte (fără produse parfumate)',
    allergens: [],
    preferredZones: ['buze'],
    guideInstructions:
      'Apropie-ți penisul de buzele degustătorului legat la ochi, fără să anunți dinainte. Lasă-l să recunoască mai întâi căldura cu buzele închise, apoi să exploreze lent glandul cu limba timp de 60–90 de secunde.',
    pace: 'Lent și profund (60–90 secunde)',
    mucosalSafetyNote:
      'ZONĂ INTIMĂ: Nu aplica zahăr, ciocolată, frișcă sau parfumuri pe penis. Igienă simplă cu apă caldă.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-sex-penis-rececald',
    name: 'Penisul cu contrast cald–rece pe buze',
    kind: 'textura',
    themes: ['intima', 'rece-cald', 'picant'],
    intensity: 4,
    guideGender: 'male',
    shoppingItem: 'Pahar cu apă caldă și cuburi de gheață într-un bol',
    allergens: [],
    preferredZones: ['buze'],
    guideInstructions:
      'Degustătorul ia mai întâi o gură mică de apă rece (sau ține un cub de gheață 3 secunde pe limbă ca să se răcească gura), apoi îi oferi penisul pentru 45–60 de secunde de sex oral cald și lent.',
    pace: 'Alternanță cald / rece (60 secunde)',
    mucosalSafetyNote:
      'Gheața o ține degustătorul în gură/pe limbă înainte, NU lipită direct de uretră/gland pentru a evita disconfortul.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-sex-penis-lube',
    name: 'Penisul cu lubrifiant comestibil fără zahăr',
    kind: 'gust',
    themes: ['intima', 'dulce', 'exotic'],
    intensity: 4,
    guideGender: 'male',
    shoppingItem: 'Lubrifiant intim comestibil pe bază de apă (fără zahăr)',
    allergens: [],
    preferredZones: ['buze'],
    guideInstructions:
      'Aplică o cantitate mică de lubrifiant comestibil fără zahăr pe gland și pe lungime, apoi oferă penisul degustătorului legat la ochi ca să ghicească aroma în timp ce te stimulează oral.',
    pace: 'Senzual și susținut (60–90 secunde)',
    mucosalSafetyNote:
      'Folosește EXCLUSIV lubrifiant intim comestibil testat, fără zahăr (nu siropuri alimentare sau miere).',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-sex-vagin-natural',
    name: 'Oferirea vaginului — explorare orală lentă',
    kind: 'gust',
    themes: ['intima', 'exotic', 'dulce'],
    intensity: 3,
    guideGender: 'female',
    shoppingItem: 'Duș cald înainte (fără produse parfumate)',
    allergens: [],
    preferredZones: ['buze'],
    guideInstructions:
      'Așază-te confortabil aproape de fața degustătorului legat la ochi și oferă-i vaginul și clitorisul fără să spui dinainte ce urmează. Începe cu săruturi blânde pe interiorul coapselor și lasă-l să exploreze gustul tău natural cu limba în ritmul pe care îl ghidezi.',
    pace: 'Lent și atent (60–90 secunde)',
    mucosalSafetyNote:
      'ATENȚIE MUCOASĂ VAGINALĂ: Nu aplica miere, ciocolată, frișcă, fructe sau uleiuri parfumate pe vulvă/vagin (zahărul poate provoca iritații/candidoză).',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-sex-vagin-respiratie',
    name: 'Vaginul & clitorisul cu respirație caldă și limbă fină',
    kind: 'textura',
    themes: ['intima', 'rece-cald', 'picant'],
    intensity: 4,
    guideGender: 'female',
    shoppingItem: 'Pernă comodă și eventual apă rece lângă pat',
    allergens: [],
    preferredZones: ['buze'],
    guideInstructions:
      'Oferă-i vaginul degustătorului legat la ochi: ghidează-l să înceapă cu 15–20 de secunde de respirație caldă foarte aproape de piele, apoi atingeri ușoare și circulare cu vârful limbii pe labii și clitoris.',
    pace: 'Tachinare progresivă (60–90 secunde)',
    mucosalSafetyNote:
      'Fără ingrediente picante (scorțișoară, mentol, chili) pe vulvă sau clitoris — folosește doar respirația, buzele și saliva.',
    requiresMucosalWarning: true,
  },
  {
    id: 'tt-sex-vagin-lube',
    name: 'Vaginul cu lubrifiant comestibil fără zahăr',
    kind: 'gust',
    themes: ['intima', 'dulce', 'exotic'],
    intensity: 4,
    guideGender: 'female',
    shoppingItem: 'Lubrifiant intim comestibil pe bază de apă (fără zahăr)',
    allergens: [],
    preferredZones: ['buze'],
    guideInstructions:
      'Aplică 2 picături de lubrifiant intim comestibil fără zahăr la exterior (vulvă/clitoris), fără să dezvălui aroma, apoi oferă vaginul degustătorului legat la ochi să ghicească gustul în timpul cunnilingus-ului.',
    pace: 'Ritm ales de tine (60–90 secunde)',
    mucosalSafetyNote:
      'Folosește EXCLUSIV lubrifiant intim pe bază de apă fără zahăr și fără glicerină iritantă — niciodată alimente dulci pe vagin.',
    requiresMucosalWarning: true,
  },
];

export function buildTasteSequence(opts: {
  theme: TasteThemeId;
  maxIntensity: IntensityLevel;
  count: number;
  excludedAllergens: string[];
  avoidedFoods: string[];
  dismissedIds: string[];
  guideGender: PartnerGender;
  includeSexualIntimate: boolean;
  isIntimateZoneAvoided: boolean;
}): TasteItem[] {
  const allergySet = new Set(opts.excludedAllergens.map((a) => a.toLowerCase()));
  const avoidedWords = opts.avoidedFoods
    .map((w) => w.trim().toLowerCase())
    .filter((w) => w.length >= 2);

  const allowSexual =
    (opts.includeSexualIntimate || opts.theme === 'intima') &&
    !opts.isIntimateZoneAvoided &&
    opts.maxIntensity >= 3;

  const safePool = TASTE_ITEMS.filter((item) => {
    if (opts.dismissedIds.includes(item.id)) return false;
    if (item.intensity > opts.maxIntensity) return false;
    // Strict gender & intimate boundary separation: never give penis items to women or vagina items to men
    if (item.guideGender) {
      if (!allowSexual) return false;
      if (item.guideGender !== opts.guideGender) return false;
    }
    if (
      item.allergens.some((al) => allergySet.has(al.toLowerCase()))
    ) {
      return false;
    }
    const haystack = `${item.name} ${item.shoppingItem}`.toLowerCase();
    if (avoidedWords.some((w) => haystack.includes(w))) {
      return false;
    }
    return true;
  });

  const prioritized = [
    ...safePool.filter((i) => i.themes.includes(opts.theme)),
    ...safePool.filter((i) => !i.themes.includes(opts.theme)),
  ];

  return prioritized.slice(
    0,
    Math.min(12, Math.max(8, opts.count), prioritized.length)
  );
}

export function formatSafeZonesHint(
  preferredZones: string[],
  avoidedZoneIds: string[]
): {safeZoneLabels: string[]; avoidedInItemLabels: string[]} {
  const safeZoneLabels: string[] = [];
  const avoidedInItemLabels: string[] = [];

  for (const zid of preferredZones) {
    const label = BODY_ZONE_MAP[zid]?.label || zid;
    const isAvoided = avoidedZoneIds.some(
      (az) => az === zid || az.includes(zid) || zid.includes(az)
    );
    if (isAvoided) {
      avoidedInItemLabels.push(label);
    } else {
      safeZoneLabels.push(label);
    }
  }
  return {safeZoneLabels, avoidedInItemLabels};
}
