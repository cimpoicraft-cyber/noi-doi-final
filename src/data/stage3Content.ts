import {
  CategoryId,
  Challenge,
  IntensityLevel,
  QuizQuestion,
  SpecialDatesConfig,
} from '../types';

export const PREFERENCE_QUIZ_QUESTIONS: QuizQuestion[] = [
  // Preludiu (1-6)
  {
    id: 'qz-1',
    category: 'Preludiu',
    question: 'Cât de lung preferi să fie preludiul într-o seară reușită?',
    options: [
      '10-15 minute intense și directe',
      '20-30 de minute cu tachinare treptată',
      'Peste 40 de minute, foarte lent',
      'Depinde de stare — uneori direct la acțiune',
    ],
    intensity: 1,
    hotReaction: 'Timpul investit în preludiu dublează intensitatea finalului!',
  },
  {
    id: 'qz-2',
    category: 'Preludiu',
    question: 'Cum îți place să fii dezbrăcat(ă) de partener?',
    options: [
      'Încet, piesă cu piesă, cu săruturi între fiecare gest',
      'Grăbit și nerăbdător, ca și cum nu mai poate aștepta',
      'Să îmi dea ordine ce să dau jos singur(ă)',
      'Să păstrăm parțial lenjeria pe mine la început',
    ],
    intensity: 2,
    hotReaction: 'Moda dezbrăcatului spune totul despre ritmul dorit!',
  },
  {
    id: 'qz-3',
    category: 'Preludiu',
    question: 'Ce fel de masaj te aprinde cel mai repede?',
    options: [
      'Ulei cald pe spate, umeri și fese',
      'Atingeri cu vârful degetelor pe coapsele interioare',
      'Masaj ferm combinat cu mușcături ușoare',
      'Masaj senzual cu pieptul și corpul partenerului',
    ],
    intensity: 2,
    hotReaction: 'Mâinile calde + zonele potrivite = combinația perfectă.',
  },
  {
    id: 'qz-4',
    category: 'Preludiu',
    question: 'Cât de mult îți place „teasing & denial” (tachinare fără final rapid)?',
    options: [
      'Ador — să mă aduci aproape și să te oprești puțin',
      'Doar câteva minute, apoi vreau ritm serios',
      'Prefer să mergem constant până la capăt',
      'Da, mai ales când sunt legat(ă) sau imobilizat(ă)',
    ],
    intensity: 3,
    hotReaction: 'Așteptarea forțată face orice atingere de zece ori mai intensă.',
  },
  {
    id: 'qz-5',
    category: 'Preludiu',
    question: 'Ce tip de sărut te scoate cel mai repede din minți?',
    options: [
      'Săruturi adânci și lente cu buzele',
      'Săruturi umede pe gât și sub ureche',
      'Săruturi cu mușcături ușoare pe buză sau umăr',
      'Săruturi coborând lent pe abdomen și șolduri',
    ],
    intensity: 1,
    hotReaction: 'Buzele și gâtul rămân cea mai rapidă scânteie.',
  },
  {
    id: 'qz-6',
    category: 'Preludiu',
    question: 'Ce părere ai despre un quickie spontan dimineața sau la prânz?',
    options: [
      'Da! Scurt, intens și fără multă vorbă',
      'Îmi place doar dacă avem măcar 15 minute liniște',
      'Prefer seara, când nu ne grăbim deloc',
      'Ador când mă trezești direct cu atingeri',
    ],
    intensity: 2,
    hotReaction: 'Spontaneitatea bate uneori orice planificare.',
  },

  // Zone erogene & Atingeri (7-12)
  {
    id: 'qz-7',
    category: 'Zone erogene',
    question: 'Care zonă neobișnuită te excită surprinzător de tare?',
    options: [
      'Interiorul coapselor și zona inghinală',
      'Partea inferioară a spatelui și fesele',
      'Ceafa, lobul urechii și clavicula',
      'Sfârcurile și zona pieptului',
    ],
    intensity: 2,
    hotReaction: 'Notă mentală pentru partener: insistă exact acolo diseară!',
  },
  {
    id: 'qz-8',
    category: 'Zone erogene',
    question: 'Cum preferi atingerile în zonele intime la început?',
    options: [
      'Foarte fine, aproape abia simțite, cu degetele',
      'Calde și umede, cu limba și respirația',
      'Presiune fermă și ritm sigur din start',
      'Prin materialul lenjeriei câteva minute',
    ],
    intensity: 3,
    hotReaction: 'Presiunea și ritmul potrivit fac toată diferența.',
  },
  {
    id: 'qz-9',
    category: 'Zone erogene',
    question: 'Cât de tare îți place să îți fie atinse sau stimulate sfârcurile?',
    options: [
      'Foarte sensibil(ă) — blând cu buzele și vârful limbii',
      'Moderat spre intens, chiar și cu mici ciupituri',
      'Doar ocazional, nu e zona mea principală',
      'Ador când se combină cu stimularea de jos în același timp',
    ],
    intensity: 3,
    hotReaction: 'Stimularea dublă e una dintre cele mai subestimate plăceri.',
  },
  {
    id: 'qz-10',
    category: 'Zone erogene',
    question: 'Ce părere ai despre sexul oral prelungit până la final?',
    options: [
      'E în top 3 favorite ale mele',
      'Îl ador ca preludiu înainte de penetrare',
      'Îmi place mult, mai ales în poziția 69',
      'Îmi place când eu primesc sau când eu ofer controlul total',
    ],
    intensity: 3,
    hotReaction: 'Oralul fără grabă merită întotdeauna un capitol separat.',
  },
  {
    id: 'qz-11',
    category: 'Zone erogene',
    question: 'Unde îți place să îți țină partenerul mâinile în timpul sexului?',
    options: [
      'Ferm pe șolduri sau pe fese',
      'Pe spate și prin păr, trăgând ușor',
      'Pe gât (ușor, senzual) sau pe față, privindu-mă în ochi',
      'Împletite cu mâinile mele sau ținându-mi încheieturile',
    ],
    intensity: 3,
    hotReaction: 'Mâinile ghidează tot limbajul corpului.',
  },
  {
    id: 'qz-12',
    category: 'Zone erogene',
    question: 'Cum reacționezi la gheață, ceară caldă sau pene pe piele?',
    options: [
      'Vreau mai des jocuri de temperatură (cald/rece)',
      'Îmi plac penele și atingerile ușoare, gheața mai puțin',
      'Curios/curioasă să încercăm legat(ă) la ochi',
      'Prefer pielea caldă și palmele directe',
    ],
    intensity: 3,
    hotReaction: 'Contrastul termic trezește terminații nervoase uitate!',
  },

  // Poziții & Ritm (13-18)
  {
    id: 'qz-13',
    category: 'Poziții & Ritm',
    question: 'Ce ritm te duce cel mai sigur la orgasm?',
    options: [
      'Constant, profund și măsurat, fără schimbări bruște',
      'Accelerare treptată până la un ritm rapid și intens',
      'Alternanță între adânc și lent, apoi scurt și alert',
      'Când eu dictez ritmul și unghiul deasupra',
    ],
    intensity: 2,
    hotReaction: 'Ritmul potrivit bate orice acrobație complicată.',
  },
  {
    id: 'qz-14',
    category: 'Poziții & Ritm',
    question: 'Ce tip de poziție preferi cel mai mult?',
    options: [
      'Față în față (misionar / lotus), cu contact vizual puternic',
      'Deasupra (cowgirl / reverse cowgirl), cu control deplin',
      'Din spate (doggy / pe marginea patului), profund și wild',
      'Lingură (pe o parte), intim și cu mâini libere',
    ],
    intensity: 2,
    hotReaction: 'Fiecare poziție preferată ascunde și ce fel de conexiune cauți.',
  },
  {
    id: 'qz-15',
    category: 'Poziții & Ritm',
    question: 'Cât de mult îți place contactul vizual în momentele fierbinți?',
    options: [
      'Enorm — vreau să ne privim exact când terminăm',
      'Da în preludiu, apoi închid ochii să simt tot',
      'Îmi place când mă privești în oglindă în timp ce o facem',
      'Depinde de poziție, ador și din spate fără contact vizual',
    ],
    intensity: 2,
    hotReaction: 'Privirea în ochi chiar la final este pur electrizantă.',
  },
  {
    id: 'qz-16',
    category: 'Poziții & Ritm',
    question: 'Ce poziție ai vrea să repetăm mai des?',
    options: [
      'Pe marginea patului sau a mesei, în picioare',
      'Pe o parte, lipiți complet unul de altul',
      'Față în față așezați (Lotus), cu săruturi lungi',
      'Din spate cu pernă sub bazin pentru unghi maxim',
    ],
    intensity: 3,
    hotReaction: 'Bun pont direct pentru următoarea rundă Kamasutra!',
  },
  {
    id: 'qz-17',
    category: 'Poziții & Ritm',
    question: 'Cum preferi să fie „runda a doua” după primul orgasm?',
    options: [
      'O pauză scurtă de îmbrățișări, apoi reluăm mai lent',
      'Continuăm direct cu atingeri/oral fără să ne oprim',
      'Schimbăm locul (ex: din pat la duș)',
      'De obicei o rundă lungă și intensă îmi ajunge pe seară',
    ],
    intensity: 2,
    hotReaction: 'Sincronizarea după primul val contează la fel de mult.',
  },
  {
    id: 'qz-18',
    category: 'Poziții & Ritm',
    question: 'Îți place să combinăm sexul cu un vibrator mic sau stimulare manuală?',
    options: [
      'Da, face orgasmul de două ori mai puternic',
      'Sunt deschis(ă) să folosim mai des împreună',
      'Prefer doar mâinile și corpurile noastre',
      'Doar ocazional, pentru variație',
    ],
    intensity: 3,
    hotReaction: 'Jucăriile sunt coechipieri, nu competiție!',
  },

  // Dirty Talk & Sunete (19-24)
  {
    id: 'qz-19',
    category: 'Dirty talk',
    question: 'Ce nivel de dirty talk te excită cel mai mult?',
    options: [
      'Șoapte senzuale: „îmi place cum mă atingi”',
      'Direct și obraznic: să îmi spui exact ce îmi faci',
      'Explicit și murdar, fără nicio cenzură',
      'Prefer mai mult gemetele și respirația decât cuvintele',
    ],
    intensity: 3,
    hotReaction: 'Cuvintele potrivite la ureche aprind creierul înaintea corpului.',
  },
  {
    id: 'qz-20',
    category: 'Dirty talk',
    question: 'Cum îți place să fie mesajele obraznice trimise ziua pe telefon?',
    options: [
      'Subtile și elegante, dar cu subînțeles clar',
      'Directe: ce o să îmi faci diseară când ajungi acasă',
      'Însoțite de o poză provocatoare (parțial sau nud)',
      'Să îmi dai o mică misiune pe care să o fac până seara',
    ],
    intensity: 2,
    hotReaction: 'Preludiul adevărat începe la prânz, nu la 22:00.',
  },
  {
    id: 'qz-21',
    category: 'Dirty talk',
    question: 'Ce te excită mai mult să auzi de la partener în timpul actului?',
    options: [
      'Cât de mult mă dorește și cât de bine se simte',
      'Instrucțiuni scurte și ferme („Nu te mișca”, „Mai tare”)',
      'Întrebări fierbinți („Îți place așa?”, „Spune-mi ce vrei”)',
      'Gemete necontrolate și respirația grea lângă ureche',
    ],
    intensity: 3,
    hotReaction: 'Feedback-ul vocal dă partenerului harta exactă a plăcerii.',
  },
  {
    id: 'qz-22',
    category: 'Dirty talk',
    question: 'Cât de tare îți dai drumul la voce când ești excitat(ă)?',
    options: [
      'Îmi place să fiu vocal(ă), fără să mă abțin',
      'Încep încet și devin tot mai vocal(ă) spre final',
      'Prefer să mă abțin și să gem în pernă / pe umăr',
      'Mă excită când partenerul îmi acoperă gura ușor să nu ne audă nimeni',
    ],
    intensity: 3,
    hotReaction: 'Niciun sunet nu e prea mult între voi doi.',
  },
  {
    id: 'qz-23',
    category: 'Dirty talk',
    question: 'Ce ai vrea să îți spun înainte să începem?',
    options: [
      'Că te-ai gândit la mine toată ziua',
      '„Diseară faci exact ce îți spun eu”',
      '„Astăzi e seara ta, doar primești plăcere”',
      'Să mă săruți fără niciun cuvânt și să treci la fapte',
    ],
    intensity: 2,
    hotReaction: 'Prima replică dă tonul întregii nopți.',
  },
  {
    id: 'qz-24',
    category: 'Dirty talk',
    question: 'Ce părere ai despre mesaje vocale șoptite când sunteți separați?',
    options: [
      'Mă topesc — vocea joasă la ureche face minuni',
      'Doar dacă sunt singur(ă) cu căștile puse',
      'Prefer mesajele scrise sau pozele',
      'Ador un apel fierbinte în care să ne auzim respirația',
    ],
    intensity: 2,
    hotReaction: 'Un audio de 20 de secunde bate 100 de emoji-uri.',
  },

  // Dominare & Control (25-30)
  {
    id: 'qz-25',
    category: 'Dominare & Control',
    question: 'Ce rol îți place mai mult în pat?',
    options: [
      'Să preiau controlul și să conduc',
      'Să fiu condus(ă) și să mă las în mâinile tale',
      '50/50 — ador să alternăm de la o seară la alta',
      'Egalitate completă, fără dinamică de putere',
    ],
    intensity: 3,
    hotReaction: 'Switch-ul echilibrat menține jocul mereu proaspăt!',
  },
  {
    id: 'qz-26',
    category: 'Dominare & Control',
    question: 'Cum te simți față de legatul mâinilor cu o eșarfă sau cătușe moi?',
    options: [
      'Îmi place foarte mult — mă eliberează să simt mai intens',
      'Îmi place când leg eu partenerul',
      'Doar ușor, cu mâinile ținute de partener fără accesorii',
      'Nu mă atrage deloc să fiu legat(ă)',
    ],
    intensity: 4,
    hotReaction: 'Încrederea totală face renunțarea la control incredibilă.',
  },
  {
    id: 'qz-27',
    category: 'Dominare & Control',
    question: 'Legatul la ochi (blindfold) pentru tine este:',
    options: [
      'Super excitant — amplifică fiecare atingere și sunet',
      'Interesant pentru 10-15 minute în preludiu',
      'Prefer să văd tot ce se întâmplă',
      'Îmi place mai mult să leg eu partenerul la ochi',
    ],
    intensity: 3,
    hotReaction: 'Când nu vezi, fiecare șoaptă pare de două ori mai aproape.',
  },
  {
    id: 'qz-28',
    category: 'Dominare & Control',
    question: 'Cum stai cu palmele ușoare sau mai ferme peste fese?',
    options: [
      'Îmi plac ferme, în ritm cu mișcările',
      'Ușoare și jucăușe în preludiu',
      'Ador să dau eu palme când sunt deasupra/în spate',
      'Prefer atingeri blânde fără lovituri',
    ],
    intensity: 4,
    hotReaction: 'Căldura de pe piele lasă o urmă care ține minte seara.',
  },
  {
    id: 'qz-29',
    category: 'Dominare & Control',
    question: 'Cum reacționezi la trasul ușor de păr?',
    options: [
      'Ador — mai ales de la rădăcină când sunt în genunchi sau din spate',
      'Doar foarte ușor și controlat',
      'Nu îmi place, prefer mâna pe gât sau pe șolduri',
      'Îmi place să prind eu partenerul de păr / umeri',
    ],
    intensity: 4,
    hotReaction: 'Detaliul tehnic contează: ferm la rădăcină, niciodată de vârfuri!',
  },
  {
    id: 'qz-30',
    category: 'Dominare & Control',
    question: 'Dacă partenerul îți spune „Astăzi nu ai voie să folosești mâinile deloc”, tu:',
    options: [
      'Mă excit instant — folosesc gura și corpul',
      'Accept provocarea și încerc să rezist 10 minute',
      'Îmi va fi greu, dar ador regulile stricte',
      'Prefer libertate totală să ating unde vreau',
    ],
    intensity: 3,
    hotReaction: 'Regulile simple nasc cele mai creative atingeri.',
  },

  // Decor & Atmosferă (31-36)
  {
    id: 'qz-31',
    category: 'Atmosferă',
    question: 'Cum preferi lumina în dormitor când faceți dragoste?',
    options: [
      'Lumânări sau o veioză caldă, difuză',
      'Lumină suficientă încât să văd fiecare detaliu',
      'Întuneric aproape complet — accent pe atingeri',
      'Lumină naturală de dimineață sau după-amiază',
    ],
    intensity: 1,
    hotReaction: 'Lumina potrivită schimbă complet filmul din minte.',
  },
  {
    id: 'qz-32',
    category: 'Atmosferă',
    question: 'Ce ținută la partener te face să pierzi orice răbdare?',
    options: [
      'Lenjerie din dantelă cu portjartier / boxeri mulați',
      'Doar un tricou larg sau cămașă fără nimic dedesubt',
      'Nimic — complet gol/goală',
      'Costum sau rochie elegantă de seară care abia așteaptă să cadă',
    ],
    intensity: 2,
    hotReaction: 'Ce rămâne pe jumătate ascuns stârnește imaginația cel mai tare.',
  },
  {
    id: 'qz-33',
    category: 'Atmosferă',
    question: 'Ce loc din casă (în afara patului) te tentează cel mai mult?',
    options: [
      'Dușul fierbinte sau cada cu spumă',
      'Canapeaua din living cu muzică în surdină',
      'Blatul din bucătărie sau masa de dining',
      'În fața oglinzii mari din hol/dormitor',
    ],
    intensity: 3,
    hotReaction: 'Schimbarea camerei resetează imediat rutina.',
  },
  {
    id: 'qz-34',
    category: 'Atmosferă',
    question: 'Ce rol are muzica în fundal pentru tine?',
    options: [
      'Ajută enorm să intrăm în stare și să ținem ritmul',
      'Doar la preludiu, apoi vreau să ne aud doar pe noi',
      'Prefer liniște totală, fără zgomote de fundal',
      'Un playlist obraznic cu bas puternic pentru nopți wild',
    ],
    intensity: 1,
    hotReaction: 'Un playlist bun ascunde și micile zgomote, și ridică pulsul.',
  },
  {
    id: 'qz-35',
    category: 'Atmosferă',
    question: 'O noapte la hotel sau într-un loc nou te face:',
    options: [
      'Mult mai dezinhibat(ă) și gata de orice',
      'Să vreau mai multe runde în aceeași noapte',
      'Să îmi doresc lenjerie specială și decor romantic',
      'Același lucru ca acasă, contează doar noi doi',
    ],
    intensity: 2,
    hotReaction: 'Pereții necunoscuți parcă șterg toate reținerile.',
  },
  {
    id: 'qz-36',
    category: 'Atmosferă',
    question: 'Ce moment al zilei are energia ta sexuală la maxim?',
    options: [
      'Dimineața devreme, încă calzi sub plapumă',
      'După-amiaza târziu / weekend leneș',
      'Seara între 21:00 și miezul nopții',
      'Noaptea târziu, când toată lumea doarme',
    ],
    intensity: 1,
    hotReaction: 'Cronobiologia dorinței — util de sincronizat în calendar!',
  },

  // Fantezii & Experimente (37-42)
  {
    id: 'qz-37',
    category: 'Fantezii',
    question: 'Ce scenariu de joc de rol ai încerca primul?',
    options: [
      'Străini care se agață la bar',
      'Șef autoritar și angajat(ă) peste program',
      'Maseur care depășește intenționat limita',
      'Doctor / pacient sau profesor / elev',
    ],
    intensity: 3,
    hotReaction: 'O singură replică spusă serios transformă dormitorul într-un platou de film.',
  },
  {
    id: 'qz-38',
    category: 'Fantezii',
    question: 'Sexul într-un loc semi-riscant (mașină parcată, balcon noaptea, cabină) e:',
    options: [
      'Adrenalină pură — vreau asta!',
      'Excitant dacă avem 100% grijă să nu fim prinși',
      'Doar pe balcon/terasă privată sau în mașină retrasă',
      'Prefer siguranța totală a casei noastre',
    ],
    intensity: 4,
    hotReaction: 'Riscul controlat pompează adrenalină direct în sânge.',
  },
  {
    id: 'qz-39',
    category: 'Fantezii',
    question: 'Cum vezi ideea de a vă filma sau poza intim doar pentru voi doi (șters sau protejat)?',
    options: [
      'Super fierbinte să ne privim împreună după',
      'Doar câteva poze făcute pe moment fără față',
      'Prefer doar să ne privim în oglindă în timp real',
      'Nu îmi doresc deloc poze sau filmări',
    ],
    intensity: 4,
    hotReaction: 'Regula de aur: doar cu acord clar și ștergere/seif privat.',
  },
  {
    id: 'qz-40',
    category: 'Fantezii',
    question: 'Dacă am dedica o întreagă seară dorințelor unuia dintre noi (zero obligații de a întoarce favorul atunci):',
    options: [
      'Aș vrea să fiu răsfățat(ă) cap-coadă 45 de minute',
      'M-ar excita enorm să îi ofer partenerului absolut tot ce cere',
      'Să tragem la sorți cine e regele/regina serii',
      'Prefer mereu plăcere reciprocă în aceeași seară',
    ],
    intensity: 3,
    hotReaction: 'Seara dedicată unui singur partener scoate egoismul din ecuație și mărește plăcerea.',
  },
  {
    id: 'qz-41',
    category: 'Fantezii',
    question: 'Ce ai vrea să îmbunătățim sau să adăugăm cel mai curând?',
    options: [
      'Mai multă spontaneitate în zilele aglomerate',
      'Un joc mai lung cu provocări, roluri sau accesorii noi',
      'Mai mult dirty talk și comunicare a ce ne place pe moment',
      'Seară fixă în calendar doar pentru noi doi, fără telefoane',
    ],
    intensity: 1,
    hotReaction: 'Răspunsul ăsta e cheia pentru următoarele voastre săptămâni!',
  },
  {
    id: 'qz-42',
    category: 'Fantezii',
    question: 'Ce te face să te simți cel mai dorit(ă) după ce terminați?',
    options: [
      'Îmbrățișare strânsă, piele pe piele și mângâieri lente',
      'Complimente fierbinți despre cât de bun(ă) am fost',
      'Să adormim lipiți sau să facem un duș cald împreună',
      'Glume, râsete și planuri pentru runda următoare',
    ],
    intensity: 1,
    hotReaction: 'Aftercare-ul face cuplul să își dorească și mai mult data viitoare.',
  },
];

export interface SpecialMomentChallenge extends Challenge {
  occasionId:
    | 'aniversare'
    | 'valentine'
    | 'dragobete'
    | 'revelion'
    | 'vacanta'
    | 'zi-nastere';
  occasionLabel: string;
}

export const SPECIAL_OCCASION_META: {
  id: SpecialMomentChallenge['occasionId'];
  label: string;
  fixedDate?: string; // MM-DD
  hint: string;
}[] = [
  {
    id: 'aniversare',
    label: 'Aniversarea voastră',
    hint: 'Se activează automat la data aniversării setate',
  },
  {
    id: 'valentine',
    label: 'Sfântul Valentin (14 Feb)',
    fixedDate: '02-14',
    hint: 'Activ automat pe 14 Februarie',
  },
  {
    id: 'dragobete',
    label: 'Dragobete (24 Feb)',
    fixedDate: '02-24',
    hint: 'Activ automat pe 24 Februarie',
  },
  {
    id: 'revelion',
    label: 'Revelion (31 Dec)',
    fixedDate: '12-31',
    hint: 'Activ automat pe 31 Decembrie',
  },
  {
    id: 'zi-nastere',
    label: 'Zi de naștere',
    hint: 'Activ automat la ziua fiecărui partener',
  },
  {
    id: 'vacanta',
    label: 'Vacanță & Escapadă',
    hint: 'Perfect pentru hotel, cabană sau city break',
  },
];

export const SPECIAL_MOMENT_CHALLENGES: SpecialMomentChallenge[] = [
  {
    id: 'sp-aniv-1',
    occasionId: 'aniversare',
    occasionLabel: 'Aniversarea voastră',
    category: 'seara-weekend',
    intensity: 2,
    title: 'Aniversare: Primul nostru sărut, rescris',
    description:
      '{active} și {target} își povestesc la ureche cea mai fierbinte amintire din primii ani împreună, apoi o recreează lent timp de 10 minute fără să se grăbească.',
    ruleOrTimer: '10 minute preludiu lent cu amintiri',
    durationSeconds: 600,
  },
  {
    id: 'sp-aniv-2',
    occasionId: 'aniversare',
    occasionLabel: 'Aniversarea voastră',
    category: 'seara-weekend',
    intensity: 4,
    title: 'Maraton aniversar în 3 acte',
    description:
      'Astăzi sărbătoriți cu trei etape fără pauză lungă: 1) masaj senzual reciproc cu ulei, 2) sex oral până aproape de limită pentru amândoi, 3) poziția favorită a fiecăruia până la capăt.',
    ruleOrTimer: '3 acte obligatorii în aceeași seară',
  },
  {
    id: 'sp-val-1',
    occasionId: 'valentine',
    occasionLabel: 'Sfântul Valentin',
    category: 'preludiu',
    intensity: 2,
    title: 'Vin, căpșuni și atingeri interzise',
    description:
      '{active} stă întins(ă) complet gol/goală în timp ce {target} îi plimbă un cub de gheață sau ceva dulce pe buze, gât, piept și coapsele interioare, sărutând imediat urma lăsată.',
    ruleOrTimer: '8 minute fără atingere directă jos',
    durationSeconds: 480,
  },
  {
    id: 'sp-val-2',
    occasionId: 'valentine',
    occasionLabel: 'Sfântul Valentin',
    category: 'dominare',
    intensity: 4,
    title: 'Cadoul împachetat doar în lenjerie',
    description:
      '{target} așteaptă pe pat cu ochii legați. {active} intră în lenjerie de gală (sau cu o panglică roșie), îi ia mâinile și îl/o lasă să descopere cu degetele și gura unde e „cadoul”.',
    ruleOrTimer: 'Legat la ochi timp de 7 minute',
    durationSeconds: 420,
  },
  {
    id: 'sp-drag-1',
    occasionId: 'dragobete',
    occasionLabel: 'Dragobete',
    category: 'dirty-talk',
    intensity: 3,
    title: 'Declarație obraznică de Dragobete',
    description:
      '{active} trebuie să îi spună lui {target} 5 motive extrem de explicite pentru care încă îl/o dorește nebunește — câte un sărut intens pe altă zonă a corpului după fiecare motiv.',
    ruleOrTimer: '5 mărturisiri fierbinți fără ocolișuri',
  },
  {
    id: 'sp-rev-1',
    occasionId: 'revelion',
    occasionLabel: 'Revelion',
    category: 'seara-weekend',
    intensity: 3,
    title: 'Numărătoare inversă pe piele la miezul nopții',
    description:
      'Cu 10 minute înainte de trecerea dintre ani (sau la un timer de 10 minute), începeți preludiul cu o singură regulă: trebuie să ajungeți la penetrare sau oral chiar la secunda 00.',
    ruleOrTimer: 'Sincronizare la 00:00 (10 minute)',
    durationSeconds: 600,
  },
  {
    id: 'sp-rev-2',
    occasionId: 'revelion',
    occasionLabel: 'Revelion',
    category: 'pozitii',
    intensity: 4,
    title: 'Lista fierbinte pentru noul an',
    description:
      'Înainte sau imediat după primul orgasm al nopții, alegeți împreună o fantezie nouă din aplicație și jurați să o bifați în următoarele 30 de zile — apoi pecetluiți pactul într-o poziție wild.',
    ruleOrTimer: 'Pact fierbinte + rundă imediată',
  },
  {
    id: 'sp-bday-1',
    occasionId: 'zi-nastere',
    occasionLabel: 'Zi de naștere',
    category: 'dominare',
    intensity: 3,
    title: 'Ziua ta: Regula egoismului absolut',
    description:
      'Sărbătoritul/sărbătorita nu are voie să facă NICIUN efort timp de 25 de minute. Stă comod pe pat și comandă exact ce să îi facă partenerul: masaj, oral, ritm, dirty talk sau poziție.',
    ruleOrTimer: '25 minute serviciu complet pentru sărbătorit(ă)',
    durationSeconds: 1500,
  },
  {
    id: 'sp-bday-2',
    occasionId: 'zi-nastere',
    occasionLabel: 'Zi de naștere',
    category: 'preludiu',
    intensity: 2,
    title: 'Săruturi cât vârsta sau dorințele',
    description:
      '{active} îi dăruiește lui {target} o serie de 15 săruturi din ce în ce mai pasionale pornind de la frunte până la interiorul coapselor — oprindu-se exact acolo unde respirația devine grea.',
    ruleOrTimer: '15 săruturi coborând lent',
  },
  {
    id: 'sp-vac-1',
    occasionId: 'vacanta',
    occasionLabel: 'Vacanță & Escapadă',
    category: 'locuri-riscante',
    intensity: 4,
    title: 'Noaptea la hotel: Totul pe mute, maxim pe piele',
    description:
      'În vacanță nu există vecini care vă cunosc! Duș împreună imediat ce ajungeți în cameră, urmat de sex în picioare lângă perete sau lângă fereastra cu draperiile trase pe jumătate.',
    ruleOrTimer: 'Fără pat în primele 15 minute',
    durationSeconds: 900,
  },
  {
    id: 'sp-vac-2',
    occasionId: 'vacanta',
    occasionLabel: 'Vacanță & Escapadă',
    category: 'senzorial',
    intensity: 3,
    title: 'Trezire cu vedere și fără haine',
    description:
      'În dimineața de vacanță, {active} îl/o trezește pe {target} cu săruturi lente pe spate și fese înainte de cafea, luând lucrurile încet sub cearșafuri proaspete.',
    ruleOrTimer: 'Înainte de cafea · minim 12 minute',
    durationSeconds: 720,
  },
];

export function detectActiveSpecialOccasions(
  todayKey: string, // YYYY-MM-DD
  specialDates: SpecialDatesConfig
): SpecialMomentChallenge['occasionId'][] {
  const mmdd = todayKey.slice(5); // MM-DD
  const found: SpecialMomentChallenge['occasionId'][] = [];

  if (mmdd === '02-14') found.push('valentine');
  if (mmdd === '02-24') found.push('dragobete');
  if (mmdd === '12-31' || mmdd === '01-01') found.push('revelion');

  if (specialDates.anniversary && specialDates.anniversary.slice(5) === mmdd) {
    found.push('aniversare');
  }
  if (
    (specialDates.p1Birthday && specialDates.p1Birthday.slice(5) === mmdd) ||
    (specialDates.p2Birthday && specialDates.p2Birthday.slice(5) === mmdd)
  ) {
    found.push('zi-nastere');
  }
  return found;
}

export const CALENDAR_EVENING_IDEAS: {
  title: string;
  idea: string;
  intensity: IntensityLevel;
  category: CategoryId;
}[] = [
  {
    title: 'Seară de masaj cu ulei cald și lumânări',
    idea: 'Fără telefoane 90 de minute: playlist Romantic, masaj complet de 20 de minute și preludiu fără grabă.',
    intensity: 1,
    category: 'preludiu',
  },
  {
    title: 'Cină acasă fără lenjerie',
    idea: 'Gătiți sau comandați ceva bun, dar unul dintre voi poartă doar un halat sau cămașă. Desertul se servește în dormitor.',
    intensity: 2,
    category: 'dirty-talk',
  },
  {
    title: 'Ruleta Kamasutra + 2 cupoane active',
    idea: 'Fiecare răscumpără un cupon din portofel, apoi învârtiți ruleta de 3 ori pentru o combinație imprevizibilă.',
    intensity: 3,
    category: 'pozitii',
  },
  {
    title: 'Seară de joc de rol la barul din living',
    idea: 'Îmbrăcați-vă ca pentru o ieșire în oraș, întâlniți-vă ca doi străini și duceți scenariul până la capăt.',
    intensity: 3,
    category: 'roleplay',
  },
  {
    title: 'Noapte senzorială cu legat la ochi',
    idea: 'Eșarfă pe ochi, gheață, pene și control total al ritmului din partea partenerului care conduce.',
    intensity: 4,
    category: 'senzorial',
  },
  {
    title: 'Maraton Wild fără limite',
    idea: 'Combinați fanteziile votate „DA” cu 45 de minute de dominare consensuală și cuvânt de oprire pregătit.',
    intensity: 5,
    category: 'dominare',
  },
];
