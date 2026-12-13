import {IntensityLevel, PlaylistMood, WishlistCategory} from '../types';

export interface RoleplayScenario {
  id: string;
  title: string;
  intensity: IntensityLevel;
  activeRole: string;
  targetRole: string;
  setting: string;
  plot: string;
  activeLines: string[];
  targetLines: string[];
  ruleOrTwist: string;
  durationSeconds: number;
}

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  {
    id: 'rp-1',
    title: 'Străini la barul unui hotel',
    intensity: 2,
    activeRole: 'Necunoscut(ă) elegant(ă)',
    targetRole: 'Oaspete singur(ă) la bar',
    setting: 'Lumină difuză, două pahare, muzică joasă în fundal.',
    plot: '{active} se așază lângă {target} ca și cum nu s-ar cunoaște deloc. Începeți o conversație plină de subînțelesuri și atingeri „accidentale” pe genunchi până urcați în „camera de hotel”.',
    activeLines: [
      '„Nu cred că ai venit aici doar ca să bei singur(ă)...”',
      '„Camera mea e la etajul trei. Ai zece minute?”',
    ],
    targetLines: [
      '„Depinde cine întreabă și ce promite.”',
      '„Nu mă cunosc cu străinii, dar cu tine fac o excepție.”',
    ],
    ruleOrTwist: 'Nu aveți voie să vă spuneți numele reale timp de 15 minute.',
    durationSeconds: 900,
  },
  {
    id: 'rp-2',
    title: 'Profesor sever & Student(ă) obraznic(ă)',
    intensity: 4,
    activeRole: 'Profesorul exigent',
    targetRole: 'Studentul/a care vrea să treacă examenul',
    setting: 'Birou sau marginea patului, lumină de veioză.',
    plot: '{target} a picat testul și cere o „șansă suplimentară”. {active} îi impune condiții stricte: fiecare răspuns greșit înseamnă o piesă vestimentară scoasă sau o comandă executată.',
    activeLines: [
      '„Închide ușa. Dacă vrei nota de trecere, îmi arăți cât de mult o meriți.”',
      '„În genunchi lângă birou, acum.”',
    ],
    targetLines: [
      '„Fac absolut orice îmi ceri, numai să nu mă pici.”',
      '„Promit să ascult fiecare lecție până la capăt.”',
    ],
    ruleOrTwist: '15 minute · {target} răspunde doar cu „Da, domnule/doamnă”.',
    durationSeconds: 900,
  },
  {
    id: 'rp-3',
    title: 'Șef autoritar & Angajat(ă) peste program',
    intensity: 4,
    activeRole: 'Șeful / Șefa',
    targetRole: 'Angajatul/a rămas(ă) târziu',
    setting: 'Scaun de birou sau canapea, ținute smart-sexy.',
    plot: 'Toți au plecat din birou, iar {active} îi cere lui {target} un raport special în spatele ușii închise. Tensiunea acumulata toată ziua explodează fără rețineri.',
    activeLines: [
      '„Lasă laptopul. De o săptămână mă uit la tine și abia așteptam să rămânem singuri.”',
      '„Apleacă-te pe birou și nu scoate niciun sunet.”',
    ],
    targetLines: [
      '„Știam că o să mă chemi după program...”',
      '„Spune-mi exact ce vrei să fac ca să mă păstrezi aici.”',
    ],
    ruleOrTwist: '12 minute · Folosiți un scaun sau marginea mesei.',
    durationSeconds: 720,
  },
  {
    id: 'rp-4',
    title: 'Hoț prins în flagrant & Polițist(ă)',
    intensity: 5,
    activeRole: 'Polițistul/a dur(ă)',
    targetRole: 'Hoțul percheziționat',
    setting: 'Lumină puternică, o eșarfă pe post de cătușe.',
    plot: '{active} îl imobilizează pe {target} la perete pentru o „percheziție amănunțită”. Mâinile sunt legate la spate, iar fiecare buzunar și zonă intimă este verificată lent.',
    activeLines: [
      '„Mâinile la spate, cu fața la perete! Să vedem ce ascunzi sub haine.”',
      '„Dacă te miști fără voie, pedeapsa se dublează.”',
    ],
    targetLines: [
      '„Poți să mă percheziționezi peste tot, nu am nimic de ascuns.”',
      '„Putem rezolva amenda asta între patru ochi...”',
    ],
    ruleOrTwist: '15 minute · Mâini legate la spate primele 5 minute.',
    durationSeconds: 900,
  },
  {
    id: 'rp-5',
    title: 'Maseur profesionist & Client(ă) tensionat(ă)',
    intensity: 3,
    activeRole: 'Maseurul cu mâini magice',
    targetRole: 'Clientul/a VIP',
    setting: 'Pat cu prosop, ulei cald de masaj, muzică ambientală.',
    plot: '{target} vine pentru un masaj de relaxare, dar atingerile lui {active} alunecă tot mai aproape de interiorul coapselor și zona intimă, încălcând „regulamentul salonului”.',
    activeLines: [
      '„Relaxează-te complet... aici e o tensiune pe care trebuie să o eliberăm altfel.”',
      '„Întoarce-te pe spate. Partea asta nu e în meniul standard.”',
    ],
    targetLines: [
      '„Nu te opri... exact acolo aveam nevoie.”',
      '„Plătesc dublu dacă treci peste limitele masajului obișnuit.”',
    ],
    ruleOrTwist: '15 minute · Primele 6 minute doar masaj și tachinare.',
    durationSeconds: 900,
  },
  {
    id: 'rp-6',
    title: 'Doctor privat & Pacient(ă) sensibil(ă)',
    intensity: 3,
    activeRole: 'Doctorul',
    targetRole: 'Pacientul/a la control',
    setting: 'Cămașă albă, verificare a pulsului și respirației.',
    plot: '{active} consultă fiecare zonă a corpului lui {target} pentru a vedea „unde crește pulsul”. Verificarea devine rapid un tratament intim extrem de detaliat.',
    activeLines: [
      '„Scoate-ți bluza și întinde-te. Trebuie să verific unde reacționezi cel mai tare.”',
      '„Pulsul tău a luat-o razna. Prescripția mea durează 15 minute.”',
    ],
    targetLines: [
      '„Doctore, simt o căldură insuportabilă exact aici jos...”',
      '„Consultă-mă cât de atent vrei, am încredere totală.”',
    ],
    ruleOrTwist: '12 minute · Folosiți gheață sau degete reci la început.',
    durationSeconds: 720,
  },
  {
    id: 'rp-7',
    title: 'Fotograf de nud & Model provocator',
    intensity: 3,
    activeRole: 'Fotograful',
    targetRole: 'Modelul',
    setting: 'O lampă orientată spre pat/canapea, telefon pe mod cameră (opțional fără salvare).',
    plot: '{active} îi dă indicații lui {target} cum să își arcuiască spatele, să își desfacă picioarele și să privească spre obiectiv, până când nu se mai poate abține și intră în cadru.',
    activeLines: [
      '„Deschide genunchii mai mult... privește-mă exact așa cum o faci când vrei să fii atins(ă).”',
      '„Nu mai pot doar să privesc. Rămâi în poziția asta, vin la tine.”',
    ],
    targetLines: [
      '„Îți place ce vezi în cadru sau vii să atingi?”',
      '„Spune-mi exact ce unghi te înnebunește cel mai tare.”',
    ],
    ruleOrTwist: '10 minute · 4 minute de poze/indicații fără atingere.',
    durationSeconds: 600,
  },
  {
    id: 'rp-8',
    title: 'Vecinul/a care a venit după zahăr',
    intensity: 3,
    activeRole: 'Vecinul/a îndrăzneț(eață)',
    targetRole: 'Gazda surprinsă în halat',
    setting: 'Ușa de la intrare, halat desfăcut.',
    plot: '{active} bate la ușă sub un pretext banal, observă că {target} nu poartă nimic sub halat și propune o „vizită scurtă” chiar pe hol sau pe canapea.',
    activeLines: [
      '„Scuze că deranjez, dar cred că am uitat ceva... sau poate tu ai uitat să te îmbraci.”',
      '„Nu intru decât 10 minute, dar închide ușa cu cheia.”',
    ],
    targetLines: [
      '„Halatul ăsta se desface foarte ușor dacă te uiți așa la mine.”',
      '„Intră, oricum mă plictiseam singur(ă).”',
    ],
    ruleOrTwist: '10 minute · Acțiunea începe în picioare lângă ușă.',
    durationSeconds: 600,
  },
  {
    id: 'rp-9',
    title: 'Pilot & Însoțitoare de zbor la clasa I',
    intensity: 4,
    activeRole: 'Comandantul / Pilotul',
    targetRole: 'Însoțitoarea de bord',
    setting: 'Cabină privată imaginară, două perne.',
    plot: 'Zbor de noapte fără alți pasageri la Clasa I. {active} cheamă însoțitoarea pentru „turbulențe puternice” și o trage direct în poală.',
    activeLines: [
      '„Pune zăvorul la cabină. Avem 15 minute pe pilot automat.”',
      '„Servește-mă cu ce ai mai bun sub uniformă.”',
    ],
    targetLines: [
      '„Domnule comandant, cu ce vă pot răsfăța în această cursă?”',
      '„Turbulențele abia acum încep.”',
    ],
    ruleOrTwist: '15 minute · Includeți o poziție cu partenerul în poală.',
    durationSeconds: 900,
  },
  {
    id: 'rp-10',
    title: 'Antrenor personal & Client(ă) după sală',
    intensity: 4,
    activeRole: 'Antrenorul exigent',
    targetRole: 'Clientul/a transpirat(ă)',
    setting: 'Podea, covor sau marginea patului, haine sport.',
    plot: 'Sesiunea de stretching devine rapid foarte intimă: {active} îi corectează postura lui {target}, îi ține șoldurile și îi propune „cardio intensiv în pat”.',
    activeLines: [
      '„Arcuiește spatele mai jos și respiră adânc. Acum începem exercițiul adevărat.”',
      '„Nu ai voie să te ridici până nu îți tremură picioarele.”',
    ],
    targetLines: [
      '„Mă doare peste tot... cred că am nevoie de o altă metodă de relaxare.”',
      '„Dă-mi cel mai greu antrenament de până acum.”',
    ],
    ruleOrTwist: '12 minute · Schimbați 3 poziții în ritm rapid.',
    durationSeconds: 720,
  },
  {
    id: 'rp-11',
    title: 'Livratorul întârziat & Clienta fără bani cash',
    intensity: 3,
    activeRole: 'Clientul/a inventiv(ă)',
    targetRole: 'Livratorul grăbit',
    setting: 'Intrare în cameră, o cutie sau un plic simbolic.',
    plot: '{active} deschide ușa aproape dezbrăcat(ă) și îi spune lui {target} că nu are bani să plătească comanda, dar oferă un „bacșiș” imposibil de refuzat.',
    activeLines: [
      '„Nu am cash la mine, dar intră două minute să găsim o altă plată.”',
      '„Următoarea livrare mai poate aștepta 15 minute.”',
    ],
    targetLines: [
      '„Nu ar trebui să fac asta în timpul programului... dar cum să refuz?”',
      '„Semnează aici și arată-mi care e bacșișul.”',
    ],
    ruleOrTwist: '10 minute · Ritm energic, tip quickie.',
    durationSeconds: 600,
  },
  {
    id: 'rp-12',
    title: 'Spion prins & Agent(ă) de interogatoriu',
    intensity: 5,
    activeRole: 'Agentul de interogatoriu',
    targetRole: 'Spionul capturat',
    setting: 'Scaun în mijlocul camerei, eșarfă la ochi și mâini ținute.',
    plot: '{active} folosește plăcerea ca armă de interogatoriu: îl/o aduce pe {target} la limita extazului, apoi se oprește până când primește o confesiune fierbinte.',
    activeLines: [
      '„Ori îmi spui cea mai ascunsă fantezie a ta, ori mă opresc exact înainte să termini.”',
      '„Aici eu controlez fiecare secundă de plăcere.”',
    ],
    targetLines: [
      '„Nu mă tortura așa... îți spun tot ce vrei să auzi!”',
      '„Continuă, te rog, nu te opri acum.”',
    ],
    ruleOrTwist: '15 minute · Obligatoriu 2 opriri la limită (edging).',
    durationSeconds: 900,
  },
  {
    id: 'rp-13',
    title: 'Dansatoare privată & Milionar VIP',
    intensity: 3,
    activeRole: 'Dansatorul/Dansatoarea VIP',
    targetRole: 'Milionarul din separeu',
    setting: 'Muzică lentă cu bass profund, scaun.',
    plot: '{target} stă pe scaun cu mâinile pe lângă corp (interzis să atingă la început), în timp ce {active} îi oferă un lap dance fierbinte până când regula se rupe.',
    activeLines: [
      '„Regula clubului e să te uiți fără să pui mâna... decât dacă plătești extra.”',
      '„Simți cât de aproape sunt? Încă nu ai voie să mă atingi.”',
    ],
    targetLines: [
      '„Îți cumpăr tot timpul din club în noaptea asta.”',
      '„Vino mai aproape, nu mai rezist doar privind.”',
    ],
    ruleOrTwist: '12 minute · 4 minute fără mâini din partea lui {target}.',
    durationSeconds: 720,
  },
  {
    id: 'rp-14',
    title: 'Colegi blocați în lift peste noapte',
    intensity: 3,
    activeRole: 'Colegul/a îndrăzneț(eață)',
    targetRole: 'Colegul/a timid(ă) în aparență',
    setting: 'Spațiu mic delimitat (un colț al camerei sau dușul).',
    plot: 'Avarie de curent, e cald, nu aveți semnal și știți că nimeni nu vine o oră. Mărturisiți atracția ascunsă de luni de zile și treceți direct la fapte.',
    activeLines: [
      '„Dacă tot suntem blocați aici, nu mai are rost să ne prefacem că nu ne dorim asta.”',
      '„Lipit(ă) de perete... aici nu ne vede nicio cameră.”',
    ],
    targetLines: [
      '„De câte ori am visat la momentul ăsta în ședințe...”',
      '„Nu mă lăsa să aștept salvarea fără să ne sărutăm.”',
    ],
    ruleOrTwist: '10 minute · Rămâneți într-un spațiu strâmt, în picioare.',
    durationSeconds: 600,
  },
  {
    id: 'rp-15',
    title: 'Regele / Regina & Favoritul/a de la palat',
    intensity: 4,
    activeRole: 'Suveranul/a',
    targetRole: 'Favoritul/a supus(ă)',
    setting: 'Multe perne pe pat, atitudine regală și dominatoare.',
    plot: '{active} nu mișcă un deget la început și primește venerare completă — săruturi pe picioare, șolduri și sex oral la comandă, apoi decide poziția finală.',
    activeLines: [
      '„Apropie-te și arată-mi cât de bine știi să mă mulțumești.”',
      '„Astăzi nu faci nimic fără aprobarea mea.”',
    ],
    targetLines: [
      '„Sunt complet la dispoziția ta în noaptea asta.”',
      '„Poruncește-mi orice îți aduce plăcere.”',
    ],
    ruleOrTwist: '15 minute · Venerare lentă de jos în sus.',
    durationSeconds: 900,
  },
  {
    id: 'rp-16',
    title: 'Proprietar(ă) de mașină & Mecanic obraznic',
    intensity: 4,
    activeRole: 'Mecanicul',
    targetRole: 'Clientul/a nerăbdător(oare)',
    setting: 'În garaj sau pe marginea patului/canapelei.',
    plot: 'Mașina nu e gata, iar nota de plată e mare. {target} se apleacă „să vadă problema”, iar {active} îi propune să regleze factura chiar pe capotă/canapea.',
    activeLines: [
      '„Motorul merge perfect, dar cred că tu ai nevoie de o verificare serioasă.”',
      '„Urcă pe banc și lasă-mă să termin reparația.”',
    ],
    targetLines: [
      '„Ești sigur că nu putem face o reducere consistentă?”',
      '„Arată-mi ce știi să faci cu mâinile alea.”',
    ],
    ruleOrTwist: '12 minute · Includeți o poziție aplecată din spate.',
    durationSeconds: 720,
  },
  {
    id: 'rp-17',
    title: 'Vânzător(oare) de lenjerie & Client(ă) în cabină',
    intensity: 2,
    activeRole: 'Consultantul/a de cabină',
    targetRole: 'Clientul/a indecis(ă)',
    setting: 'Lângă dulap sau oglindă.',
    plot: '{target} probează piese imaginare (sau reale!) în cabină și îl cheamă pe {active} să îi ajusteze bretelele. Perdeaua se trage și proba devine fierbinte.',
    activeLines: [
      '„Așteaptă, lasă-mă să văd dacă stă bine materialul pe pielea ta.”',
      '„Cred că modelul ăsta arată mult mai bine dat jos.”',
    ],
    targetLines: [
      '„Nu ajung la fermoar... poți să mă ajuți puțin?”',
      '„Spune-mi sincer dacă ți se pare suficient de provocator.”',
    ],
    ruleOrTwist: '10 minute · Săruturi lungi în fața oglinzii.',
    durationSeconds: 600,
  },
  {
    id: 'rp-18',
    title: 'Scenă de film: Prima noapte după o ceartă',
    intensity: 4,
    activeRole: 'Partenerul pasional',
    targetRole: 'Partenerul provocator',
    setting: 'Tensiune teatrală urmată de împăcare explozivă.',
    plot: 'Jucați o „ceartă” pasională jucăușă de 60 de secunde cu replici intense, care se transformă brusc în săruturi sălbatice și sex de împăcare fără milă.',
    activeLines: [
      '„Taci din gură o secundă și vino încoace!”',
      '„Îți arăt eu cine are ultimul cuvânt în casa asta.”',
    ],
    targetLines: [
      '„Fă-mă să tac dacă ești în stare!”',
      '„Nu mă mai certa, arată-mi ce poți.”',
    ],
    ruleOrTwist: '12 minute · Energie intensă, fără preludiu lent.',
    durationSeconds: 720,
  },
  {
    id: 'rp-19',
    title: 'Recepționer(ă) de noapte & Oaspete cu cereri speciale',
    intensity: 3,
    activeRole: 'Oaspetele exigent',
    targetRole: 'Recepționerul/a de tură',
    setting: 'După miezul nopții, ton șoptit.',
    plot: '{active} sună sau vine la recepție plângându-se că „patul e prea mare pentru o singură persoană” și îl convinge pe {target} să părăsească postul.',
    activeLines: [
      '„Am nevoie de room-service privat. Nimic din meniu nu e destul de fierbinte.”',
      '„Vino în cameră cinci minute... promit că nu spun managerului.”',
    ],
    targetLines: [
      '„Doar dacă lăsați cheia pe masă și stingeți luminile.”',
      '„De când așteptam un oaspete atât de direct.”',
    ],
    ruleOrTwist: '12 minute · Vorbiți doar în șoaptă ca să nu „auză vecinii”.',
    durationSeconds: 720,
  },
  {
    id: 'rp-20',
    title: 'Ghid local & Turist(ă) rătăcit(ă)',
    intensity: 2,
    activeRole: 'Ghidul senzual',
    targetRole: 'Turistul/a curios(oasă)',
    setting: 'Hartă imaginară pe corpul partenerului.',
    plot: '{active} îi prezintă lui {target} „harta secretă” a corpului său: fiecare zonă trebuie „vizitată” cu buzele și limba înainte de destinația finală.',
    activeLines: [
      '„Pe traseul ăsta nu ai voie să sari niciun punct sensibil.”',
      '„Aici e zona mea preferată — oprește-te două minute.”',
    ],
    targetLines: [
      '„Sunt gata să explorez fiecare centimetru fără hartă.”',
      '„Care e următoarea oprire pe corpul tău?”',
    ],
    ruleOrTwist: '12 minute · Explorare lentă din cap până în picioare.',
    durationSeconds: 720,
  },
  {
    id: 'rp-21',
    title: 'Stăpânul/a casei & Menajera/Majordomul obraznic(ă)',
    intensity: 5,
    activeRole: 'Stăpânul/a casei',
    targetRole: 'Serviciul privat',
    setting: 'Control, inspecție, supunere totală.',
    plot: '{active} inspectează dacă „treaba a fost făcută bine” și găsește un motiv să îl/o pedepsească senzual pe {target} direct pe genunchi.',
    activeLines: [
      '„Nu ai terminat aici. Îți recuperezi greșeala chiar acum, pe genunchi.”',
      '„Eu decid când ai voie să te ridici.”',
    ],
    targetLines: [
      '„Îmi cer scuze... spune-mi cum să mă revanșez.”',
      '„Fac tot ce îmi ceri ca să fii mulțumit(ă).”',
    ],
    ruleOrTwist: '15 minute · Respectați strict safeword-ul.',
    durationSeconds: 900,
  },
  {
    id: 'rp-22',
    title: 'Prima întâlnire din nou (Reset complet)',
    intensity: 1,
    activeRole: 'Tu la prima întâlnire',
    targetRole: 'El/Ea ca în prima seară',
    setting: 'Două pahare, muzică romantică, emoție autentică.',
    plot: 'Vă comportați exact ca la prima voastră noapte împreună: descoperiți-vă corpul cu curiozitate, întrebări nerăbdătoare și săruturi care durează minute întregi.',
    activeLines: [
      '„Nu știu dacă ar trebui să fac asta în seara asta... dar mor de dorință.”',
      '„Pot să îți scot bluza încet?”',
    ],
    targetLines: [
      '„Nu am mai simțit așa ceva cu nimeni.”',
      '„Nu te grăbi... vreau să simt fiecare secundă.”',
    ],
    ruleOrTwist: '15 minute · Fără grabă, savurați tensiunea de început.',
    durationSeconds: 900,
  },
];

export interface BucketListPreset {
  id: string;
  title: string;
  description: string;
  intensity: IntensityLevel;
}

export const BUCKET_LIST_PRESETS: BucketListPreset[] = [
  {
    id: 'bl-1',
    title: 'O noapte într-un hotel ales doar pentru noi',
    description: 'Fără griji casnice, comandat în cameră și minim două runde.',
    intensity: 2,
  },
  {
    id: 'bl-2',
    title: 'Partidă în mașină într-un loc retras',
    description: 'Adrenalină pură noaptea pe bancheta din spate.',
    intensity: 4,
  },
  {
    id: 'bl-3',
    title: 'Sex cu ochii legați de la început până la final',
    description: 'Fără să vezi nimic — doar atingere, gust, sunet și respirație.',
    intensity: 3,
  },
  {
    id: 'bl-4',
    title: 'Sesiune completă cu jucărie erotică nouă',
    description: 'Alegeți împreună un vibrator sau accesoriu și testați-l pe îndelete.',
    intensity: 3,
  },
  {
    id: 'bl-5',
    title: 'Joc de rol cu costume și replici 30 de minute',
    description: 'Fără să ieșiți din personaj până după orgasm.',
    intensity: 3,
  },
  {
    id: 'bl-6',
    title: 'Partidă matinală înainte să sune alarma',
    description: 'Trezire fierbinte direct în plăcere, fără cuvinte.',
    intensity: 2,
  },
  {
    id: 'bl-7',
    title: 'Masaj erotic cu ulei cald și lumânări',
    description: '30 de minute de masaj care se transformă în sex lent și profund.',
    intensity: 1,
  },
  {
    id: 'bl-8',
    title: 'Ieșire la cină fără lenjerie intimă',
    description: 'Secretul vostru fierbinte sub haine toată seara până acasă.',
    intensity: 3,
  },
  {
    id: 'bl-9',
    title: 'Duș sau cadă fierbinte cu final intens',
    description: 'Lipiți de perete, apă caldă și atingeri alunecoase.',
    intensity: 3,
  },
  {
    id: 'bl-10',
    title: 'Să încercăm 10 poziții noi din Kamasutra',
    description: 'Alegeți și bifați 10 poziții pe care nu le-ați făcut niciodată.',
    intensity: 3,
  },
  {
    id: 'bl-11',
    title: 'Sex în fața unei oglinzi mari',
    description: 'Contact vizual cu voi înșivă din fiecare unghi.',
    intensity: 4,
  },
  {
    id: 'bl-12',
    title: 'Maraton de 3 runde într-un weekend leneș',
    description: 'O zi întreagă dedicată patului, mâncării bune și dorinței.',
    intensity: 3,
  },
  {
    id: 'bl-13',
    title: 'Încercăm gheața și ceara caldă (specială de corp)',
    description: 'Contrast extrem rece/cald pe spate, abdomen și coapse.',
    intensity: 4,
  },
  {
    id: 'bl-14',
    title: 'O seară BDSM blândă cu cătușe de mătase',
    description: 'Control total, reguli clare și safeword activ.',
    intensity: 5,
  },
  {
    id: 'bl-15',
    title: 'Oral surpriză în timp ce celălalt lucrează sau gătește',
    description: 'Întrerupere total neașteptată în mijlocul zilei.',
    intensity: 4,
  },
  {
    id: 'bl-16',
    title: 'Edging de 20 de minute înainte de orgasm',
    description: 'Trei opriri la limită pentru cel mai puternic final al anului.',
    intensity: 4,
  },
  {
    id: 'bl-17',
    title: 'Filmuleț sau ședință foto privată ștearsă după',
    description: 'Doar pentru excitația momentului, în siguranță totală.',
    intensity: 4,
  },
  {
    id: 'bl-18',
    title: 'Sex în aer liber (balcon privat, cabană sau pădure)',
    description: 'Adrenalină în natură, departe de ochii lumii.',
    intensity: 5,
  },
  {
    id: 'bl-19',
    title: 'Dirty talk în șoaptă la o petrecere sau restaurant',
    description: 'Îi spui la ureche exact ce îi vei face când ajungeți acasă.',
    intensity: 3,
  },
  {
    id: 'bl-20',
    title: 'Seară de adevăr 18+ fără nicio minciună',
    description: 'Recunoașteți o fantezie pe care v-ați temut să o rostiți.',
    intensity: 2,
  },
  {
    id: 'bl-21',
    title: 'Orgasm simultan sau foarte apropiat în 69',
    description: 'Concentrare sincronizată pe plăcerea amândurora.',
    intensity: 3,
  },
  {
    id: 'bl-22',
    title: 'Quickie înainte să plecați la un eveniment',
    description: '10 minute intense gata îmbrăcați parțial, apoi ieșiți zâmbind.',
    intensity: 3,
  },
  {
    id: 'bl-23',
    title: 'Explorare nouă în zona de confort (ex: anal blând)',
    description: 'Cu răbdare, lubrifiant bun și comunicare permanentă.',
    intensity: 5,
  },
  {
    id: 'bl-24',
    title: 'Citirea unei povești erotice cu voce tare în pat',
    description: 'Pe rând, câte un paragraf, în timp ce vă atingeți lent.',
    intensity: 2,
  },
  {
    id: 'bl-25',
    title: 'O seară întreagă în care nu spunem „Nu” la dorințe',
    description: 'În limita voastră comună de intensitate, orice idee se execută.',
    intensity: 4,
  },
];

export interface PlaylistTrack {
  id: string;
  artist: string;
  title: string;
  vibe: string;
}

export interface ThematicPlaylist {
  mood: PlaylistMood;
  name: string;
  subtitle: string;
  recommendedIntensity: IntensityLevel;
  description: string;
  tracks: PlaylistTrack[];
}

export const THEMATIC_PLAYLISTS: ThematicPlaylist[] = [
  {
    mood: 'romantic',
    name: 'Catifea & Lumânări',
    subtitle: 'Romantic · Slow R&B & Soul',
    recommendedIntensity: 1,
    description:
      'Ritm lent, bass cald și voci catifelate pentru săruturi lungi, masaj și conexiune profundă.',
    tracks: [
      {id: 'tr-r1', artist: 'Cigarettes After Sex', title: 'Apocalypse', vibe: 'Visător & lent'},
      {id: 'tr-r2', artist: 'Sade', title: 'No Ordinary Love', vibe: 'Senzual clasic'},
      {id: 'tr-r3', artist: 'The Weeknd', title: 'Earned It', vibe: 'Tensiune caldă'},
      {id: 'tr-r4', artist: 'H.E.R.', title: 'Best Part', vibe: 'Intim și dulce'},
      {id: 'tr-r5', artist: 'Chris Isaak', title: 'Wicked Game', vibe: 'Dorință pură'},
      {id: 'tr-r6', artist: 'Lana Del Rey', title: 'Video Games', vibe: 'Atmosferă profundă'},
    ],
  },
  {
    mood: 'obraznic',
    name: 'Piele pe Piele',
    subtitle: 'Obraznic · Dark R&B & Electronic',
    recommendedIntensity: 3,
    description:
      'Beat-uri hipnotice și versuri provocatoare pentru strip-tease, preludiu oral și ritm ridicat.',
    tracks: [
      {id: 'tr-o1', artist: 'Two Feet', title: 'Go F*ck Yourself', vibe: 'Bass greu, tachinare'},
      {id: 'tr-o2', artist: 'The Weeknd', title: 'Often', vibe: 'Direct și fierbinte'},
      {id: 'tr-o3', artist: 'FKA twigs', title: 'Two Weeks', vibe: 'Hipnotic și senzual'},
      {id: 'tr-o4', artist: 'Bryson Tiller', title: 'Exchange', vibe: 'Ritm R&B nocturn'},
      {id: 'tr-o5', artist: 'ZAYN', title: 'Pillowtalk', vibe: 'Pasiune intensă'},
      {id: 'tr-o6', artist: 'Sabrina Claudio', title: 'Belong to You', vibe: 'Voce provocatoare'},
    ],
  },
  {
    mood: 'wild',
    name: 'Fără Limite',
    subtitle: 'Wild · Dark Pop, Industrial & Bass',
    recommendedIntensity: 5,
    description:
      'Ritm pulsant și agresiv pentru dominare, jocuri cu eșarfa, palme ușoare și partide sălbatice.',
    tracks: [
      {id: 'tr-w1', artist: 'Nine Inch Nails', title: 'Closer', vibe: 'Intensitate brută'},
      {id: 'tr-w2', artist: 'Deftones', title: 'Sextape', vibe: 'Adânc și puternic'},
      {id: 'tr-w3', artist: 'Chase Atlantic', title: 'Swim', vibe: 'Ritm rapid de noapte'},
      {id: 'tr-w4', artist: 'Rosenfeld', title: 'Do It For Me', vibe: 'Dominare pură'},
      {id: 'tr-w5', artist: 'Arctic Monkeys', title: 'Do I Wanna Know?', vibe: 'Tensiune electrizantă'},
      {id: 'tr-w6', artist: 'Måneskin', title: 'I Wanna Be Your Slave', vibe: 'Energie fără filtre'},
    ],
  },
  {
    mood: 'relaxare',
    name: 'După Furtună',
    subtitle: 'Relaxare · Ambient & Chill',
    recommendedIntensity: 1,
    description:
      'Sunete fine pentru îmbrățișările de după, respirație calmă, mângâieri pe spate și somn dulce.',
    tracks: [
      {id: 'tr-x1', artist: 'Frank Ocean', title: 'Pink + White', vibe: 'Cald și liniștitor'},
      {id: 'tr-x2', artist: 'Khruangbin', title: 'White Gloves', vibe: 'Groove relaxant'},
      {id: 'tr-x3', artist: 'Rhye', title: 'Open', vibe: 'Delicat și intim'},
      {id: 'tr-x4', artist: 'Massive Attack', title: 'Teardrop', vibe: 'Puls calm de noapte'},
      {id: 'tr-x5', artist: 'James Blake', title: 'Retrograde', vibe: 'Profund și liniștit'},
      {id: 'tr-x6', artist: 'Zero 7', title: 'In the Waiting Line', vibe: 'Plutire după extaz'},
    ],
  },
];

export function getSpotifySearchUrl(artist: string, title: string): string {
  return `https://open.spotify.com/search/${encodeURIComponent(`${artist} ${title}`)}`;
}

export function getYouTubeSearchUrl(artist: string, title: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${artist} ${title}`)}`;
}

export interface WishlistPreset {
  id: string;
  category: WishlistCategory;
  title: string;
  description: string;
  intensity: IntensityLevel;
}

export const WISHLIST_CATEGORY_LABELS: Record<WishlistCategory, string> = {
  lenjerie: 'Lenjerie',
  costume: 'Costume',
  jucarii: 'Jucării',
  accesorii: 'Accesorii',
};

export const WISHLIST_PRESETS: WishlistPreset[] = [
  {
    id: 'wl-1',
    category: 'lenjerie',
    title: 'Set din dantelă neagră cu portjartier',
    description: 'Chilot tanga sau decupat, ciorapi cu bandă siliconată și sutien transparent.',
    intensity: 2,
  },
  {
    id: 'wl-2',
    category: 'lenjerie',
    title: 'Body decupat (crotchless)',
    description: 'Lenjerie dintr-o bucată care rămâne pe corp și în timpul partidei.',
    intensity: 3,
  },
  {
    id: 'wl-3',
    category: 'lenjerie',
    title: 'Lenjerie din piele eco / latex cu curele (harness)',
    description: 'Look provocator, accentuează formele pentru nopți intense.',
    intensity: 4,
  },
  {
    id: 'wl-4',
    category: 'lenjerie',
    title: 'Boxeri mulați din modal/mătase pentru el',
    description: 'Croială care scoate totul în evidență și se simte incredibil la atingere.',
    intensity: 2,
  },
  {
    id: 'wl-5',
    category: 'lenjerie',
    title: 'Cămașă transparentă din voal roșu',
    description: 'Senzuală, ușor de dat jos dintr-o singură mișcare.',
    intensity: 2,
  },
  {
    id: 'wl-6',
    category: 'lenjerie',
    title: 'Chilot cu acces liber și perlă stimulatoare',
    description: 'Perfect pentru o ieșire secretă în oraș înainte să ajungeți în pat.',
    intensity: 4,
  },
  {
    id: 'wl-7',
    category: 'costume',
    title: 'Costum de secretară / asistentă de birou',
    description: 'Fustă scurtă mulată, cămașă albă și ochelari pentru jocuri de rol.',
    intensity: 3,
  },
  {
    id: 'wl-8',
    category: 'costume',
    title: 'Uniformă de polițist(ă) sau pilot',
    description: 'Include șapcă și accesorii pentru scenarii de autoritate și percheziție.',
    intensity: 4,
  },
  {
    id: 'wl-9',
    category: 'costume',
    title: 'Costum de menajeră sexy',
    description: 'Ideal pentru scenariul de supunere și comenzi prin casă.',
    intensity: 3,
  },
  {
    id: 'wl-10',
    category: 'costume',
    title: 'Costum de asistentă medicală',
    description: 'Alb imaculat cu detalii roșii pentru consultații fără rețineri.',
    intensity: 3,
  },
  {
    id: 'wl-11',
    category: 'costume',
    title: 'Ținută de club / rochie mini fără spate',
    description: 'Pentru serile în care jucați rolul de străini la bar.',
    intensity: 2,
  },
  {
    id: 'wl-12',
    category: 'costume',
    title: 'Mascaradă cu mască dantelată de ochi',
    description: 'Mister total pentru nopțile senzuale la lumină de lumânare.',
    intensity: 3,
  },
  {
    id: 'wl-13',
    category: 'jucarii',
    title: 'Vibrator de cuplu (tip U) purtat în timpul actului',
    description: 'Stimulează simultan clitorisul și oferă vibrații amândurora.',
    intensity: 3,
  },
  {
    id: 'wl-14',
    category: 'jucarii',
    title: 'Vibrator tip „Rabbit” sau cu sucțiune (Air Pulse)',
    description: 'Intensitate reglabilă pentru orgasme rapide în timpul preludiului.',
    intensity: 3,
  },
  {
    id: 'wl-15',
    category: 'jucarii',
    title: 'Inel vibrator pentru el',
    description: 'Crește fermitatea, prelungește partida și vibrează direct pe zona ei sensibilă.',
    intensity: 3,
  },
  {
    id: 'wl-16',
    category: 'jucarii',
    title: 'Ou vibrator cu telecomandă / aplicație',
    description: 'Perfect pentru jocuri secrete la restaurant sau acasă cu control de la distanță.',
    intensity: 4,
  },
  {
    id: 'wl-17',
    category: 'jucarii',
    title: 'Set de butt plug-uri progresive din silicon moale',
    description: 'Trei dimensiuni pentru explorare sigură și treptată.',
    intensity: 5,
  },
  {
    id: 'wl-18',
    category: 'jucarii',
    title: 'Wand massager puternic (baghetă de vibrații)',
    description: 'Pentru sesiuni intense de edging și orgasme multiple.',
    intensity: 4,
  },
  {
    id: 'wl-19',
    category: 'accesorii',
    title: 'Eșarfă de mătase sau mască opacă de ochi',
    description: 'Amplifică fiecare atingere și elimină controlul vizual.',
    intensity: 2,
  },
  {
    id: 'wl-20',
    category: 'accesorii',
    title: 'Cătușe moi din piele sau sistem de legare sub saltea',
    description: 'Ușor de montat și sigur de desfăcut instant cu un singur click.',
    intensity: 4,
  },
  {
    id: 'wl-21',
    category: 'accesorii',
    title: 'Ulei de masaj comestibil sau cu efect de încălzire',
    description: 'Alunecare perfectă și gust plăcut pentru masaj + oral.',
    intensity: 2,
  },
  {
    id: 'wl-22',
    category: 'accesorii',
    title: 'Lubrifiant premium pe bază de apă și unul pe bază de silicon',
    description: 'Esențial pentru sesiuni lungi, jucării și confort maxim.',
    intensity: 2,
  },
  {
    id: 'wl-23',
    category: 'accesorii',
    title: 'Perniță ergonomică triunghiulară pentru unghiuri Kamasutra',
    description: 'Ridică șoldurile exact cât trebuie pentru penetrare adâncă.',
    intensity: 3,
  },
  {
    id: 'wl-24',
    category: 'accesorii',
    title: 'Padelă ușoară din piele / bici scurt de tachinare',
    description: 'Pentru lovituri controlate și jocuri de dominare consimțite.',
    intensity: 5,
  },
];
