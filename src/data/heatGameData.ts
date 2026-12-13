import {IntensityLevel} from '../types';

export type HeatCardKind = 'adevar' | 'provocare' | 'fantezie';
export type HeatRound = 1 | 2 | 3;

export interface HeatCard {
  id: string;
  round: HeatRound;
  kind: HeatCardKind;
  intensity: IntensityLevel;
  title: string;
  prompt: string; // Supports {active} and {target}
  durationSeconds?: number;
}

export interface HeatPenalty {
  id: string;
  minRound: HeatRound;
  title: string;
  description: string; // Supports {active} and {target}
  durationSeconds?: number;
}

export const HEAT_ROUND_META: Record<
  HeatRound,
  {
    round: HeatRound;
    name: string;
    subtitle: string;
    minHeat: number;
    maxHeat: number;
    intensityLabel: string;
    heatGainSuccess: number;
    heatGainPenalty: number;
  }
> = {
  1: {
    round: 1,
    name: 'Runda 1 · Încălzire & Adevăruri',
    subtitle: 'Priviri, mărturisiri picante și primele atingeri.',
    minHeat: 0,
    maxHeat: 33,
    intensityLabel: 'Intensitate 1–2',
    heatGainSuccess: 9,
    heatGainPenalty: 5,
  },
  2: {
    round: 2,
    name: 'Runda 2 · Tachinare & Provocări',
    subtitle: 'Zone erogene, dezbrăcare treptată și tensiune reală.',
    minHeat: 34,
    maxHeat: 66,
    intensityLabel: 'Intensitate 3–4',
    heatGainSuccess: 10,
    heatGainPenalty: 6,
  },
  3: {
    round: 3,
    name: 'Runda 3 · Fără Inhibiții',
    subtitle: 'Fantezii fierbinți, dominare jucăușă și intensitate maximă.',
    minHeat: 67,
    maxHeat: 100,
    intensityLabel: 'Intensitate 4–5',
    heatGainSuccess: 12,
    heatGainPenalty: 7,
  },
};

export const HEAT_CARDS: HeatCard[] = [
  // ================= RUNDA 1 (Încălzire · Intensitate 1-2) =================
  {
    id: 'hr1-a1',
    round: 1,
    kind: 'adevar',
    intensity: 1,
    title: 'Primul gând fierbinte',
    prompt:
      '{active}, spune-i lui {target} exact la ce moment intim dintre voi doi te-ai gândit ultima oară când erai la muncă sau pe drum.',
  },
  {
    id: 'hr1-a2',
    round: 1,
    kind: 'adevar',
    intensity: 2,
    title: 'Zona uitată',
    prompt:
      '{active}, recunoaște sincer: care este zona de pe corpul tău pe care ți-ai dori ca {target} să o atingă sau să o sărute mai des?',
  },
  {
    id: 'hr1-a3',
    round: 1,
    kind: 'adevar',
    intensity: 2,
    title: 'Semnalul care te aprinde',
    prompt:
      '{active}, ce gest mic sau replică de la {target} te excită instant, chiar și într-o zi obișnuită?',
  },
  {
    id: 'hr1-a4',
    round: 1,
    kind: 'adevar',
    intensity: 2,
    title: 'Ritmul preferat diseară',
    prompt:
      '{active}, ce vrei mai mult în seara asta de la {target}: răbdare și preludiu lung, sau să preia controlul fără ezitare?',
  },
  {
    id: 'hr1-p1',
    round: 1,
    kind: 'provocare',
    intensity: 1,
    title: 'Sărut pe gât și claviculă',
    prompt:
      '{active}, apropie-te de {target}, ține-i mâinile la spate ușor și sărută-i gâtul și clavicula 30 de secunde fără să folosești mâinile.',
    durationSeconds: 30,
  },
  {
    id: 'hr1-p2',
    round: 1,
    kind: 'provocare',
    intensity: 2,
    title: 'Privire 30s + șoaptă',
    prompt:
      '{active}, privește-l pe {target} în ochi timp de 30 de secunde fără să râzi, apoi șoptește-i la ureche ce vrei să îi faci în Runda 3.',
    durationSeconds: 30,
  },
  {
    id: 'hr1-p3',
    round: 1,
    kind: 'provocare',
    intensity: 2,
    title: 'Prima piesă jos',
    prompt:
      '{active}, alege o piesă vestimentară de pe {target} și dă-i-o jos încet, sărutând pielea pe măsură ce o descoperi.',
  },
  {
    id: 'hr1-f1',
    round: 1,
    kind: 'fantezie',
    intensity: 2,
    title: 'Scenă de hotel',
    prompt:
      '{active}, descrie în 2-3 propoziții cum ar începe o noapte într-un hotel unde voi doi vă întâlniți ca doi străini și nu aveți voie să vorbiți.',
  },
  {
    id: 'hr1-f2',
    round: 1,
    kind: 'fantezie',
    intensity: 2,
    title: 'Dorință în șoaptă',
    prompt:
      '{active}, imaginează-ți că {target} trebuie să îți îndeplinească o dorință timp de 5 minute fără să întrebe nimic. Care ar fi?',
  },

  // ================= RUNDA 2 (Tachinare & Provocări · Intensitate 3-4) =================
  {
    id: 'hr2-a1',
    round: 2,
    kind: 'adevar',
    intensity: 3,
    title: 'Fără filtru despre preludiu',
    prompt:
      '{active}, spune exact ce mișcare, viteză sau atingere de la {target} te face să pierzi cel mai repede controlul.',
  },
  {
    id: 'hr2-a2',
    round: 2,
    kind: 'adevar',
    intensity: 3,
    title: 'Sunetul care te înnebunește',
    prompt:
      '{active}, ce îți place cel mai mult să auzi de la {target} în timp ce vă atingeți: gemete, cuvinte directe sau comenzi?',
  },
  {
    id: 'hr2-a3',
    round: 2,
    kind: 'adevar',
    intensity: 4,
    title: 'Cel mai obraznic loc',
    prompt:
      '{active}, unde ți-ar plăcea cel mai mult să o faceți spontan, cu risc mic de a fi auziți, dacă {target} ar spune „acum”?',
  },
  {
    id: 'hr2-p1',
    round: 2,
    kind: 'provocare',
    intensity: 3,
    title: 'Tachinare pe coapse și șolduri',
    prompt:
      '{active}, sărută și mângâie interiorul coapselor și zona șoldurilor lui {target} timp de 45 de secunde, oprindu-te mereu la un pas de zona intimă.',
    durationSeconds: 45,
  },
  {
    id: 'hr2-p2',
    round: 2,
    kind: 'provocare',
    intensity: 3,
    title: 'Mâinile blocate 60s',
    prompt:
      '{target} nu are voie să își folosească mâinile 60 de secunde. {active}, atinge-l, sărută-l și tachinează-l pe unde vrei fără să îi dai drumul ușor.',
    durationSeconds: 60,
  },
  {
    id: 'hr2-p3',
    round: 2,
    kind: 'provocare',
    intensity: 4,
    title: 'Dirty talk direct',
    prompt:
      '{active}, așază-te foarte aproape de {target} și spune-i pe un ton jos și sigur exact ce parte a corpului lui o dorești acum și ce îi vei face.',
  },
  {
    id: 'hr2-p4',
    round: 2,
    kind: 'provocare',
    intensity: 4,
    title: 'Dezbrăcare cu o singură mână',
    prompt:
      '{active}, folosește o singură mână ca să îi dai jos lui {target} încă o piesă vestimentară, în timp ce cu buzele îi explorezi pieptul sau spatele.',
  },
  {
    id: 'hr2-f1',
    round: 2,
    kind: 'fantezie',
    intensity: 3,
    title: 'Rol de șef și ascultător',
    prompt:
      '{active}, dacă ai putea să îl legi la ochi pe {target} chiar acum pentru 10 minute, care ar fi primele 3 atingeri pe care le-ai folosi?',
  },
  {
    id: 'hr2-f2',
    round: 2,
    kind: 'fantezie',
    intensity: 4,
    title: 'Fantezia cu oglinda',
    prompt:
      '{active}, povestește-i lui {target} o scenă în care faceți dragoste în fața unei oglinzi — cine conduce ritmul și ce vedeți?',
  },

  // ================= RUNDA 3 (Fără Inhibiții · Intensitate 4-5) =================
  {
    id: 'hr3-a1',
    round: 3,
    kind: 'adevar',
    intensity: 4,
    title: 'Fantezia secretă de încercat',
    prompt:
      '{active}, spune o fantezie intensă pe care nu ați pus-o încă în practică și pe care ai vrea să o încerci cu {target} în curând.',
  },
  {
    id: 'hr3-a2',
    round: 3,
    kind: 'adevar',
    intensity: 5,
    title: 'Control total sau predare',
    prompt:
      '{active}, când simți cea mai puternică plăcere: când domini complet și dictezi totul, sau când {target} preia controlul și nu îți lasă nicio alegere?',
  },
  {
    id: 'hr3-p1',
    round: 3,
    kind: 'provocare',
    intensity: 4,
    title: 'Stimulare orală / manuală 90s',
    prompt:
      '{active}, oferă-i lui {target} 90 de secunde de stimulare intensă (orală sau cu mâna, la alegerea lui {target}), schimbând ritmul de la lent la rapid.',
    durationSeconds: 90,
  },
  {
    id: 'hr3-p2',
    round: 3,
    kind: 'provocare',
    intensity: 4,
    title: 'Edging — fără finalizare',
    prompt:
      '{active}, adu-l pe {target} foarte aproape de vârf timp de 60 de secunde, apoi oprește-te brusc 10 secunde și zâmbește-i înainte să reîncepi.',
    durationSeconds: 70,
  },
  {
    id: 'hr3-p3',
    round: 3,
    kind: 'provocare',
    intensity: 5,
    title: 'Comanda absolută',
    prompt:
      '{active}, ia rolul dominant pentru 2 minute: așază-l pe {target} exact în poziția pe care o vrei și ghidează-i fiecare mișcare cu vocea și mâinile.',
    durationSeconds: 120,
  },
  {
    id: 'hr3-p4',
    round: 3,
    kind: 'provocare',
    intensity: 5,
    title: 'Poziția de final',
    prompt:
      '{active}, alege poziția preferată din această seară și conduce-l pe {target} direct în ea pentru cel puțin 2 minute fără întreruperi.',
    durationSeconds: 120,
  },
  {
    id: 'hr3-f1',
    round: 3,
    kind: 'fantezie',
    intensity: 5,
    title: 'Punem fantezia în acțiune',
    prompt:
      '{active}, alege una dintre fanteziile voastre comune sau spune o scenă fierbinte de roleplay și începeți primul minut chiar acum, pe loc.',
    durationSeconds: 60,
  },
  {
    id: 'hr3-f2',
    round: 3,
    kind: 'fantezie',
    intensity: 5,
    title: 'Regula „Spune exact ce vrei”',
    prompt:
      '{active}, pentru următorul minut cere-i lui {target} exact ceea ce vrei să simți, folosind cuvinte directe și fără ocolișuri, iar {target} execută.',
    durationSeconds: 60,
  },
];

export const HEAT_PENALTIES: HeatPenalty[] = [
  {
    id: 'hp-1',
    minRound: 1,
    title: 'O piesă vestimentară jos',
    description:
      '{active} refuză provocarea, așa că dă jos imediat o piesă vestimentară aleasă de {target} și rămâne fără ea până la finalul jocului.',
  },
  {
    id: 'hp-2',
    minRound: 1,
    title: 'Sărut / masaj 45s unde alege partenerul',
    description:
      'Penalizare: {active} trebuie să îi ofere lui {target} un sărut sau un masaj senzual timp de 45 de secunde exact în zona pe care o alege {target}.',
    durationSeconds: 45,
  },
  {
    id: 'hp-3',
    minRound: 1,
    title: 'Mărturisire la ureche',
    description:
      '{active} trebuie să îi șoptească lui {target} un secret obraznic sau o dorință reală pe care nu i-a spus-o azi, în timp ce stă în poala lui.',
  },
  {
    id: 'hp-4',
    minRound: 2,
    title: '30s fără mâini sub controlul partenerului',
    description:
      '{active} își ține mâinile la spate 30 de secunde, iar {target} are voie să {active_il_o} atingă și să {active_il_o} sărute absolut oriunde dorește.',
    durationSeconds: 30,
  },
  {
    id: 'hp-5',
    minRound: 2,
    title: 'Încă o piesă jos + atingere 30s',
    description:
      '{active} renunță la încă o piesă vestimentară și lasă mâna lui {target} să îi exploreze zona aleasă timp de 30 de secunde.',
    durationSeconds: 30,
  },
  {
    id: 'hp-6',
    minRound: 3,
    title: 'Legat la ochi pentru tura următoare',
    description:
      '{active} acceptă să fie legat(ă) la ochi (sau să țină ochii închiși) pentru 60 de secunde, lăsându-l pe {target} să facă orice surpriză senzorială.',
    durationSeconds: 60,
  },
  {
    id: 'hp-7',
    minRound: 3,
    title: '60s supunere totală',
    description:
      '{active} execută timp de 60 de secunde orice comandă verbală de intensitate din această rundă îi dă {target}, fără comentarii.',
    durationSeconds: 60,
  },
];
