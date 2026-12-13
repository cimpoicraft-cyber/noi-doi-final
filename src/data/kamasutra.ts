import {IntensityLevel} from '../types';
import {KAMASUTRA_POSES_PART_2} from './kamasutraPart2';

export type KamasutraMood = 'romantic' | 'adanc' | 'control' | 'wild';

export interface KamasutraPose {
  id: string;
  name: string;
  sanskritName: string;
  mood: KamasutraMood;
  intensity: IntensityLevel;
  setup: string; // Supports {active} and {target}
  pleasurePoint: string;
  interpretationTip: string;
  durationSeconds: number;
}

export const KAMASUTRA_MOOD_LABELS: Record<KamasutraMood | 'all', string> = {
  all: 'Toate',
  romantic: 'Romantic',
  adanc: 'Unghi adânc',
  control: 'Control & Ritm',
  wild: 'Acrobatic / Wild',
};

export const KAMASUTRA_POSES: KamasutraPose[] = [
  {
    id: 'km-lotus',
    name: 'Lotusul Sacru',
    sanskritName: 'Padmasana',
    mood: 'romantic',
    intensity: 1,
    setup:
      '{target} stă așezat turcește pe pat cu spatele sprijinit, iar {active} se așază în poala lui față în față, încolăcindu-și picioarele în jurul taliei lui {target}.',
    pleasurePoint:
      'Contact maxim piept pe piept, stimulare clitoridiană directă prin frecarea pelviană și săruturi neîntrerupte.',
    interpretationTip:
      'Nu împingeți sus-jos, ci legănați bazinul circular și respirați sincronizat privindu-vă în ochi.',
    durationSeconds: 300,
  },
  {
    id: 'km-misionarul-inaltat',
    name: 'Misionarul Înălțat (CAT)',
    sanskritName: 'Sama Sangha',
    mood: 'romantic',
    intensity: 1,
    setup:
      '{target} stă pe spate cu o pernă sub fese; {active} se poziționează deasupra puțin mai sus decât de obicei, cu pelvisul lipit ferm de pubisul lui {target}.',
    pleasurePoint:
      'Tehnica de aliniere coitală oferă frecare clitoridiană continuă la fiecare mișcare scurtă înainte-înapoi.',
    interpretationTip:
      'Renunțați la intrările adânci și rapide — alunecați în sus la împingere și coborâți ușor la retragere.',
    durationSeconds: 300,
  },
  {
    id: 'km-lingura',
    name: 'Lingura Tantra',
    sanskritName: 'Parshva',
    mood: 'romantic',
    intensity: 2,
    setup:
      'Amândoi stați întinși pe aceeași parte. {target} stă în față cu genunchii ușor ridicați spre piept, iar {active} pătrunde strâns din spate.',
    pleasurePoint:
      'Unghi intim relaxat, penetrare controlată și mâna liberă a lui {active} ajunge direct pe clitoris și sfârcuri.',
    interpretationTip:
      'Puneți o pernă sub talia lui {target} și folosiți ritm foarte lent cu săruturi pe ceafă și umeri.',
    durationSeconds: 360,
  },
  {
    id: 'km-leaganul',
    name: 'Leagănul Dorinței',
    sanskritName: 'Dola Asana',
    mood: 'romantic',
    intensity: 2,
    setup:
      'Amândoi stați așezați pe marginea patului față în față; {target} își trece picioarele peste coapsele lui {active} și se lasă ușor pe spate în brațele lui.',
    pleasurePoint:
      'Combină confortul cu un unghi curbat în sus și lasă mâinile libere pentru mângâieri pe spate și fese.',
    interpretationTip:
      '{active} prinde coapsele lui {target} de dedesubt și ghidează mișcarea ușor spre sine.',
    durationSeconds: 300,
  },
  {
    id: 'km-sarpele',
    name: 'Șarpele Încolăcit',
    sanskritName: 'Naga Bandha',
    mood: 'romantic',
    intensity: 2,
    setup:
      '{target} stă pe spate și își încolăcește picioarele strâns peste șoldurile și spatele lui {active}, lipindu-i pieptul complet de al său.',
    pleasurePoint:
      'Senzație extrem de strânsă, căldură corporală totală și presiune constantă pe zona sensibilă frontală.',
    interpretationTip:
      '{active} își sprijină greutatea pe coate ca să nu apese prea tare și menține o legănare continuă.',
    durationSeconds: 240,
  },
  {
    id: 'km-calareata-clasica',
    name: 'Călăreața Clasică',
    sanskritName: 'Yab-Yum Dinamic',
    mood: 'control',
    intensity: 2,
    setup:
      '{target} stă întins pe spate; {active} încalecă față în față cu genunchii pe saltea și palmele sprijinite pe pieptul sau umerii lui {target}.',
    pleasurePoint:
      'Control absolut asupra adâncimii, vitezei și unghiului, plus acces direct al lui {target} la sâni și șolduri.',
    interpretationTip:
      'În loc de salturi verticale, apleacă-te ușor în față și execută mișcări circulare apăsate.',
    durationSeconds: 300,
  },
  {
    id: 'km-clepsidra',
    name: 'Clepsidra Încrucișată',
    sanskritName: 'Sankata',
    mood: 'romantic',
    intensity: 2,
    setup:
      'Amândoi stați întinși pe o parte sau ușor pe spate în unghi de 45°, cu picioarele împletite între ele în formă de X.',
    pleasurePoint:
      'Contact pe toată lungimea picioarelor, ritm senzual fără oboseală și stimulare laterală blândă.',
    interpretationTip:
      'Folosiți ulei pe picioare pentru o senzație netedă de alunecare piele pe piele.',
    durationSeconds: 300,
  },
  {
    id: 'km-arc',
    name: 'Arcul Lunii',
    sanskritName: 'Dhenuka Adâncă',
    mood: 'adanc',
    intensity: 3,
    setup:
      '{target} stă în genunchi, cu pieptul și antebrațele coborâte jos pe o pernă și fesele ridicate spre {active}, care stă în genunchi în spate.',
    pleasurePoint:
      'Arcuirea spatelui deschide unghiul perfect spre punctul G / prostată și oferă o priveliște hipnotizantă.',
    interpretationTip:
      '{active} prinde șoldurile sau părul lui {target} și alternează loviturile adânci cu mișcări scurte la intrare.',
    durationSeconds: 240,
  },
  {
    id: 'km-amazoana-inversa',
    name: 'Amazoana Inversă',
    sanskritName: 'Viparita Rati',
    mood: 'control',
    intensity: 3,
    setup:
      '{target} stă întins pe spate. {active} urcă deasupra cu spatele spre fața lui {target}, sprijinindu-se pe tălpi sau genunchi.',
    pleasurePoint:
      'Stimulare intensă pe peretele anterior și control total al adâncimii din partea lui {active}.',
    interpretationTip:
      '{target} își pune mâinile pe fesele lui {active} și îi ghidează coborârea în ritm constant.',
    durationSeconds: 240,
  },
  {
    id: 'km-regina',
    name: 'Regina Aplecată Invers',
    sanskritName: 'Pashchima Rati',
    mood: 'control',
    intensity: 3,
    setup:
      '{target} stă pe spate cu picioarele ușor depărtate; {active} este călare cu spatele la el și se apleacă mult în față sprijinit pe coate lângă picioarele lui {target}.',
    pleasurePoint:
      'Unghiul oblic spate-față apasă intens exact pe zona cea mai sensibilă interioară.',
    interpretationTip:
      '{target} își ridică ușor genunchii pentru sprijin și poate mângâia spatele și fesele lui {active}.',
    durationSeconds: 240,
  },
  {
    id: 'km-fluture',
    name: 'Fluturele de Margine',
    sanskritName: 'Prajapati',
    mood: 'adanc',
    intensity: 3,
    setup:
      '{target} se întinde pe spate chiar la marginea patului sau a mesei cu șoldurile la bord, iar {active} stă în picioare în fața lui ridicându-i picioarele pe umeri.',
    pleasurePoint:
      'Penetrare extrem de profundă fără efort de echilibru și libertate totală pentru mâinile lui {active}.',
    interpretationTip:
      'O pernă sub zona lombară a lui {target} ridică pelvisul cu 5 cm și intensifică fiecare intrare.',
    durationSeconds: 240,
  },
  {
    id: 'km-tron',
    name: 'Tronul Plăcerii',
    sanskritName: 'Asana Regală',
    mood: 'control',
    intensity: 3,
    setup:
      '{target} se așază pe un scaun solid sau pe marginea canapelei cu picioarele pe podea, iar {active} se așază deasupra față în față.',
    pleasurePoint:
      'Greutatea gravitației împinge penetrarea la adâncime maximă, iar {active} se poate arcui pe spate sau lipi de piept.',
    interpretationTip:
      '{active} își sprijină tălpile pe podea ca să poată controla ridicarea și rotația bazinului.',
    durationSeconds: 300,
  },
  {
    id: 'km-tronul-lateral',
    name: 'Tronul Lateral pe Scaun',
    sanskritName: 'Parshva Simhasana',
    mood: 'control',
    intensity: 3,
    setup:
      '{target} stă așezat confortabil pe un scaun; {active} se așază perpendicular lateral pe coapsele lui, privind într-o parte cu un braț după gâtul lui {target}.',
    pleasurePoint:
      'Permite penetrare strânsă laterală și oferă acces complet mâinii lui {active} sau {target} în față.',
    interpretationTip:
      '{active} își sprijină picioarele pe podea pentru a ridica și coborî bazinul fără efort.',
    durationSeconds: 240,
  },
  {
    id: 'km-foarfeca',
    name: 'Foarfeca Zeiței',
    sanskritName: 'Karkata',
    mood: 'adanc',
    intensity: 3,
    setup:
      '{target} stă întins pe spate sau ușor pe o parte cu un picior întins și celălalt ridicat; {active} îngenunchează perpendicular peste piciorul de jos.',
    pleasurePoint:
      'Frecare constantă pe baza clitorisului la fiecare mișcare laterală, fără impact dur.',
    interpretationTip:
      'Rămâneți cât mai strâns lipiți la nivelul bazinului și folosiți mișcări scurte de măcinare.',
    durationSeconds: 240,
  },
  {
    id: 'km-fuziunea-t',
    name: 'Fuziunea în T',
    sanskritName: 'Trikona',
    mood: 'adanc',
    intensity: 3,
    setup:
      '{target} stă pe spate, iar {active} se întinde perpendicular pe o parte formând litera T, cu picioarele lui {target} așezate peste șoldurile lui {active}.',
    pleasurePoint:
      'Unghi de 90° extrem de relaxant, zero greutate pe partener și senzație neobișnuită pe pereții laterali.',
    interpretationTip:
      'Mișcați-vă în valuri scurte din șolduri în timp ce {target} își controlează respirația.',
    durationSeconds: 300,
  },
  {
    id: 'km-vulture',
    name: 'Vulturul Deschis',
    sanskritName: 'Garuda',
    mood: 'adanc',
    intensity: 3,
    setup:
      '{target} stă pe spate cu picioarele desfăcute larg în V și ușor îndoite, iar {active} stă între picioare cu trunchiul aproape vertical.',
    pleasurePoint:
      'Deschidere vizuală completă, acces total pentru mâini pe tot corpul și penetrare clară și adâncă.',
    interpretationTip:
      'Puneți două perne sub fesele lui {target} ca unghiul să lovească direct în punctul G.',
    durationSeconds: 240,
  },
  {
    id: 'km-piramida',
    name: 'Piramida Plăcerii',
    sanskritName: 'Meru Asana',
    mood: 'control',
    intensity: 3,
    setup:
      'Amândoi stați așezați față în față, sprijiniți pe palme în spate la 45°, cu picioarele împletite și șoldurile unite la mijloc.',
    pleasurePoint:
      'Vedere panoramică asupra corpurilor, ritm sincronizat din șolduri și tensiune sexuală ridicată.',
    interpretationTip:
      'Folosiți brațele drept pârghie pentru a împinge bazinul simultan înainte și în sus.',
    durationSeconds: 240,
  },
  {
    id: 'km-69-regal',
    name: '69 Regal Lateral',
    sanskritName: 'Kama Chakra',
    mood: 'control',
    intensity: 3,
    setup:
      'Amândoi stați întinși pe o parte, cap la picioare, cu corpurile aliniate confortabil pe saltea.',
    pleasurePoint:
      'Plăcere orală simultană fără greutate pe piept și fără oboseala gâtului.',
    interpretationTip:
      'Alternați 30 de secunde de ritm lent și profund cu 30 de secunde rapide până cedați amândoi.',
    durationSeconds: 300,
  },
  {
    id: 'km-69-pod',
    name: '69 În Genunchi (Podul Oral)',
    sanskritName: 'Urdhva Kama',
    mood: 'control',
    intensity: 4,
    setup:
      '{target} stă pe spate cu o pernă sub cap; {active} stă în genunchi deasupra pieptului lui {target}, aplecat între coapsele lui în poziție inversă.',
    pleasurePoint:
      'Control dominant asupra adâncimii orale și libertate totală pentru mâinile amândurora.',
    interpretationTip:
      '{active} își sprijină greutatea pe genunchi și o mână pe pat pentru a nu apăsa pieptul lui {target}.',
    durationSeconds: 240,
  },
  {
    id: 'km-cascada',
    name: 'Cascada Strânsă',
    sanskritName: 'Niruddha',
    mood: 'adanc',
    intensity: 4,
    setup:
      '{target} stă întins complet pe burtă cu picioarele lipite și o pernă sub abdomenul inferior; {active} se întinde peste el și pătrunde din spate.',
    pleasurePoint:
      'Senzația cea mai strânsă posibilă, presiune plăcută pe întregul corp și contact intim total.',
    interpretationTip:
      '{active} își lasă greutatea pe antebrațe, sărută ceafa lui {target} și îi șoptește direct la ureche.',
    durationSeconds: 240,
  },
  {
    id: 'km-x-seductie',
    name: 'X-ul Seducției',
    sanskritName: 'Tiryak',
    mood: 'adanc',
    intensity: 4,
    setup:
      '{target} stă pe spate cu ambele picioare lipite și ridicate pe același umăr al lui {active}, rotind ușor șoldurile lateral.',
    pleasurePoint:
      'Unghi oblic asimetric care stimulează pereții laterali și oferă un contrast puternic față de misionarul clasic.',
    interpretationTip:
      'Folosiți ulei sau lubrifiant și schimbați umărul la jumătatea timerului.',
    durationSeconds: 180,
  },
  {
    id: 'km-broscuta',
    name: 'Broscuța Seducătoare',
    sanskritName: 'Mandukasana',
    mood: 'adanc',
    intensity: 4,
    setup:
      '{target} stă în genunchi cu genunchii larg desfăcuți și palmele sprijinite în față; {active} stă în genunchi deasupra și pătrunde aproape vertical.',
    pleasurePoint:
      'Deschidere maximă a bazinului cu senzație de adâncime puternică la fiecare coborâre.',
    interpretationTip:
      'Folosiți o pernă sub genunchii lui {target} și reglați viteza progresiv.',
    durationSeconds: 240,
  },
  {
    id: 'km-doggy-canapea',
    name: 'Valul de Canapea',
    sanskritName: 'Paryanka',
    mood: 'adanc',
    intensity: 4,
    setup:
      '{target} se apleacă cu pieptul peste brațul sau spătarul canapelei cu picioarele depărtate pe podea, iar {active} stă în picioare în spate.',
    pleasurePoint:
      'Poziție extrem de confortabilă pentru genunchi, ritm rapid din picioare și control ferm pe talie.',
    interpretationTip:
      'Puneți o pernă pe brațul canapelei sub abdomenul lui {target} pentru unghi perfect.',
    durationSeconds: 240,
  },
  {
    id: 'km-calareata-inclinata',
    name: 'Călăreața Înclinată',
    sanskritName: 'Purushayita',
    mood: 'control',
    intensity: 4,
    setup:
      '{target} stă pe spate cu genunchii ușor îndoiți; {active} încalecă și se lasă mult pe spate sprijinindu-se cu palmele pe coapsele sau gleznele lui {target}.',
    pleasurePoint:
      'Schimbă curbura penetrării spre peretele frontal și oferă partenerului de jos vedere directă asupra întregului act.',
    interpretationTip:
      '{target} poate stimula manual în același timp zona din față pentru un orgasm dublu.',
    durationSeconds: 240,
  },
  {
    id: 'km-presa-amazon',
    name: 'Presa Amazoniană',
    sanskritName: 'Vama Rati',
    mood: 'control',
    intensity: 4,
    setup:
      '{active} stă întins pe spate cu genunchii aduși sus spre piept; {target} se ghemuiește deasupra între picioarele lui {active} și conduce penetrarea din sus în jos.',
    pleasurePoint:
      'Inversează complet dinamica obișnuită: {target} controlează ritmul, adâncimea și presiunea pe propriul unghi.',
    interpretationTip:
      '{active} își ține picioarele relaxate și privește de jos sau își pune mâinile pe fesele lui {target}.',
    durationSeconds: 240,
  },
  {
    id: 'km-lumanarea',
    name: 'Lumânarea Extatică',
    sanskritName: 'Stambha',
    mood: 'wild',
    intensity: 4,
    setup:
      '{target} stă pe spate cu două perne sub zona lombară și ridică picioarele aproape vertical spre pieptul lui {active}, care intră în genunchi de sus.',
    pleasurePoint:
      'Penetrare extrem de adâncă și strânsă datorită închiderii unghiului pelvian.',
    interpretationTip:
      '{active} ține gleznele sau gambele lui {target} și controlează fin adâncimea.',
    durationSeconds: 180,
  },
  {
    id: 'km-varful-muntelui',
    name: 'Vârful Muntelui la Perete',
    sanskritName: 'Sthita',
    mood: 'wild',
    intensity: 4,
    setup:
      '{target} își lipește spatele de perete (sau {active} îl susține de sub fese) și ridică un picior în jurul taliei lui {active}.',
    pleasurePoint:
      'Adrenalină pură, senzație de posesie totală și ritm rapid din picioare.',
    interpretationTip:
      'Dacă obosiți, sprijiniți fesele lui {target} pe o comodă, chiuvetă sau pervaz lat.',
    durationSeconds: 180,
  },
  {
    id: 'km-balerina',
    name: 'Balerina la Perete',
    sanskritName: 'Nartaki',
    mood: 'wild',
    intensity: 4,
    setup:
      'Amândoi stați în picioare față în față lângă perete; {target} își ridică un picior sus pe umărul sau șoldul lui {active}, sprijinindu-se cu mâna de perete.',
    pleasurePoint:
      'Unghi asimetric fierbinte, săruturi adânci în picioare și tensiune musculară excitantă.',
    interpretationTip:
      '{active} susține ferm piciorul ridicat de sub coapsă și ghidează ritmul din șolduri.',
    durationSeconds: 180,
  },
  {
    id: 'km-puntea',
    name: 'Puntea Dorinței',
    sanskritName: 'Setu Bandha',
    mood: 'wild',
    intensity: 4,
    setup:
      '{target} stă pe spate și își ridică șoldurile într-un pod jos sprijinit pe tălpi și umeri (cu o pernă sub spate), iar {active} pătrunde în genunchi.',
    pleasurePoint:
      'Deschidere totală a pelvisului, vizibilitate completă și acces liber la piept și gât.',
    interpretationTip:
      '{active} poate susține șoldurile lui {target} cu ambele mâini ca să elimine efortul din spate.',
    durationSeconds: 180,
  },
  {
    id: 'km-podul-invers',
    name: 'Podul Invers pe Canapea',
    sanskritName: 'Viparita Setu',
    mood: 'wild',
    intensity: 5,
    setup:
      '{target} se lasă cu umerii și capul pe o pernă pe podea, păstrând șoldurile ridicate sus pe marginea canapelei; {active} intră de deasupra în genunchi.',
    pleasurePoint:
      'Flux sangvin crescut și unghi abrupt complet diferit, cu senzații intense și vizibilitate totală.',
    interpretationTip:
      'Nu țineți poziția mai mult de 2-3 minute odată și puneți o pernă moale sub cap.',
    durationSeconds: 150,
  },
  {
    id: 'km-cascada-inversa',
    name: 'Cascada pe Margine',
    sanskritName: 'Adhomukha',
    mood: 'wild',
    intensity: 5,
    setup:
      '{target} stă cu abdomenul pe marginea patului și mâinile sprijinite pe podea în față, iar {active} stă în picioare în spate conducând ritmul.',
    pleasurePoint:
      'Penetrare profundă fără limite din picioare, cu acces complet la fese și spate.',
    interpretationTip:
      'Ajustați depărtarea picioarelor lui {target} pe saltea pentru un plus de strânsoare.',
    durationSeconds: 180,
  },
  {
    id: 'km-roaba-catifea',
    name: 'Roaba de Catifea',
    sanskritName: 'Vyuha Wild',
    mood: 'wild',
    intensity: 5,
    setup:
      '{target} se sprijină cu abdomenul pe marginea joasă a patului și palmele pe o pernă pe podea, iar {active} stă în spatele lui ținându-i coapsele.',
    pleasurePoint:
      'Intensitate maximă, dominare vizuală și fizică totală și pătrundere adâncă fără limite.',
    interpretationTip:
      'Ajustați înălțimea cu o pernă sub pieptul lui {target} și mențineți ritmul ferm.',
    durationSeconds: 180,
  },
  ...KAMASUTRA_POSES_PART_2,
];

export function getKamasutraPoseById(
  id?: string | null
): KamasutraPose | undefined {
  if (!id) return undefined;
  return KAMASUTRA_POSES.find((p) => p.id === id);
}

export function pickKamasutraPose(options?: {
  mood?: KamasutraMood;
  maxIntensity?: number;
  excludeId?: string;
}): KamasutraPose {
  const maxInt = options?.maxIntensity ?? 5;
  let pool = KAMASUTRA_POSES.filter((p) => p.intensity <= maxInt);
  if (options?.mood) {
    const byMood = pool.filter((p) => p.mood === options.mood);
    if (byMood.length > 0) pool = byMood;
  }
  if (pool.length === 0) {
    pool = KAMASUTRA_POSES;
  }
  if (options?.excludeId && pool.length > 1) {
    pool = pool.filter((p) => p.id !== options.excludeId);
  }
  return pool[Math.floor(Math.random() * pool.length)];
}
