export interface SensateStageDefinition {
  stage: 1 | 2 | 3 | 4 | 5;
  title: string;
  shortTitle: string;
  ruleBanner: string;
  psychoeducation: string;
  recommendedMinutesPerPartner: number;
  excludeIntimateZones: boolean;
  steps: string[];
  promptQuestion: string;
}

export const SENSATE_DISCLAIMER =
  'Acest program este bazat pe exercițiile clasice de focalizare senzorială (Sensate Focus) cu scop educativ și de reconectare. Nu înlocuiește consilierea medicală sau psihoterapia de cuplu; dacă există durere fizică sau blocaje persistente, consultați un specialist.';

export const SENSATE_PREP_CHECKLIST = [
  'Cameră caldă și confortabilă (fără curenți reci)',
  'Lumină difuză sau semi-întuneric liniștitor',
  'Telefoanele pe silențios · 30–40 min fără întreruperi',
  'Fără așteptări de excitare sau performanță',
];

export const SENSATE_STAGES: SensateStageDefinition[] = [
  {
    stage: 1,
    title: 'Etapa 1 · Atingere fără zone intime',
    shortTitle: 'Fără zone intime',
    ruleBanner: 'Fără sâni/piept intim · Fără zonă genitală · Fără penetrare',
    psychoeducation:
      'Scopul acestei etape nu este să provoci plăcere sexuală, ci să îți muți atenția din minte (grijă, evaluare, grabă) direct în palme și piele. Observi temperatura, textura, conturul și respirația.',
    recommendedMinutesPerPartner: 10,
    excludeIntimateZones: true,
    steps: [
      'Cel care primește stă întins relaxat, pe burtă prima jumătate a timpului, apoi pe spate.',
      'Cel care atinge explorează părul, fața, gâtul, umerii, spatele, brațele, palmele, coapsele și tălpile — ocolind pieptul și zona intimă.',
      'Alternează mângâieri foarte ușoare cu presiuni blânde ale palmelor, fără scop romantic obligatoriu.',
      'Cel care primește nu trebuie să răspundă sau să „aprecieze” — doar observă ce simte cu ochii închiși.',
    ],
    promptQuestion:
      'Ce textură, temperatură sau zonă neutră ți-a oferit cea mai multă liniște azi?',
  },
  {
    stage: 2,
    title: 'Etapa 2 · Toate zonele fără obiectiv de excitare',
    shortTitle: 'Fără țintă',
    ruleBanner: 'Fără penetrare · Fără orgasm ca obiectiv · Doar curiozitate',
    psychoeducation:
      'Acum corpul este explorat integral, inclusiv pieptul și zona intimă, dar cu aceeași curiozitate calmă din Etapa 1. Dacă apare excitarea, o observi ca pe orice altă senzație și o lași să treacă sau să rămână fără presiune.',
    recommendedMinutesPerPartner: 12,
    excludeIntimateZones: false,
    steps: [
      'Începe 5 minute cu zonele neutre (spate, brațe, umeri) pentru a instala calmul.',
      'Include treptat pieptul, abdomenul și zona intimă folosind atingeri scurte, variate, nu ritm repetitiv de stimulare.',
      'Dacă simți că mintea intră în „pilot automat sexual”, încetinește ritmul și mută mâna pe o zonă neutră 1 minut.',
      'Nu există obligația de a continua spre sex la finalul cronometrului.',
    ],
    promptQuestion:
      'Cum s-a schimbat atenția ta când presiunea unui rezultat a dispărut complet?',
  },
  {
    stage: 3,
    title: 'Etapa 3 · Atingere ghidată mână-peste-mână',
    shortTitle: 'Mână-peste-mână',
    ruleBanner: 'Fără penetrare · Ghidaj nonverbal · Fără presiune de final',
    psychoeducation:
      'Mulți parteneri ezită să spună verbal „mai încet” sau „mai sus”. Ghidajul mână-peste-mână elimină conversațiile stânjenitoare din timpul apropierii și învață corpurile să comunice direct prin mișcare.',
    recommendedMinutesPerPartner: 12,
    excludeIntimateZones: false,
    steps: [
      'Cel care primește așază ușor mâna sa peste mâna partenerului care atinge.',
      'Fără cuvinte, ghidează viteza, presiunea și locul — încetinește când simți nevoia, apasă ușor când vrei contact mai ferm.',
      'Cel care atinge se lasă ghidat complet, observând diferența dintre ce credea el că place și ce cere mâna partenerului.',
      'La jumătatea timpului poți lăsa mâna jos câteva minute pentru a vedea dacă partenerul a preluat ritmul.',
    ],
    promptQuestion:
      'Ce ai descoperit despre presiunea sau ritmul pe care îl preferă cu adevărat corpul vostru?',
  },
  {
    stage: 4,
    title: 'Etapa 4 · Apropiere fără presiunea orgasmului',
    shortTitle: 'Fără presiune',
    ruleBanner: 'Contact intim permis · Orgasmul NU este obligatoriu',
    psychoeducation:
      'Etapa 4 aduce apropierea piele-pe-piele și posibilitatea stimulării reciproce sau a contactului intim blând, păstrând regula de aur: vă opriți oricând pentru respirație și mângâiere dacă simțiți că „munciți” spre final.',
    recommendedMinutesPerPartner: 15,
    excludeIntimateZones: false,
    steps: [
      'Începeți simultan cu 5 minute de îmbrățișare piele-pe-piele și respirație în același ritm.',
      'Treceți la atingeri reciproce lente; folosiți ghidajul mână-peste-mână ori de câte ori aveți nevoie.',
      'Dacă alegeți apropiere intimă sau penetrare, mențineți mișcările lente cu pauze de prezență fără a alerga spre orgasm.',
      'Încheiați cu 2 minute de contact calm indiferent de nivelul de excitare.',
    ],
    promptQuestion:
      'Care a fost momentul în care te-ai simțit cel mai prezent(ă) și relaxat(ă)?',
  },
  {
    stage: 5,
    title: 'Etapa 5 · Intimitate deplină și ritm natural',
    shortTitle: 'Intimitate deplină',
    ruleBanner: 'Libertate deplină · Ritm asumat în doi · Fără așteptări rigide',
    psychoeducation:
      'Toate abilitățile acumulate — atenția în prezent, lipsa criticii de sine și comunicarea prin atingere — devin baza vieții voastre intime de zi cu zi.',
    recommendedMinutesPerPartner: 15,
    excludeIntimateZones: false,
    steps: [
      'Alocați primele 5 minute atingerii conștiente pentru a vă deconecta de ziua respectivă.',
      'Lăsați apropierea să evolueze organic în ritmul pe care îl simțiți amândoi în seara respectivă.',
      'Păstrați libertatea de a încetini, de a schimba poziția sau de a vă opri cu zâmbet dacă unul dintre voi obosește.',
    ],
    promptQuestion:
      'Ce obicei nou din acest program vreți să păstrați permanent în serile voastre?',
  },
];
