import {NeverCategoryId, NeverStatement} from '../types';

export interface NeverCategoryMeta {
  id: NeverCategoryId;
  name: string;
  shortName: string;
  description: string;
}

export const NEVER_CATEGORIES: NeverCategoryMeta[] = [
  {
    id: 'locuri',
    name: 'Locuri',
    shortName: 'Locuri',
    description: 'Mașină, natură, hotel, duș sau locuri neobișnuite.',
  },
  {
    id: 'pozitii',
    name: 'Poziții',
    shortName: 'Poziții',
    description: 'Unghiuri noi, poziții acrobatice, în picioare sau în față oglinzii.',
  },
  {
    id: 'roleplay',
    name: 'Jocuri de rol',
    shortName: 'Jocuri de rol',
    description: 'Scenarii cu personaje, uniforme și situații imaginate.',
  },
  {
    id: 'dirty-talk',
    name: 'Dirty talk',
    shortName: 'Dirty talk',
    description: 'Replici explicite, mesaje fierbinți și comenzi vocale.',
  },
  {
    id: 'jucarii',
    name: 'Jucării',
    shortName: 'Jucării',
    description: 'Vibratoare, plug-uri, cătușe, inele vibrante și accesorii.',
  },
  {
    id: 'indraznete',
    name: 'Situații îndrăznețe',
    shortName: 'Îndrăznețe',
    description: 'Adrenalină, risc controlat, privare senzorială și limite noi.',
  },
  {
    id: 'trecut-fantezii',
    name: 'Trecut și fantezii',
    shortName: 'Trecut & Fantezii',
    description: 'Curiozități sincere despre experiențe anterioare și dorințe secrete.',
  },
];

export const NEVER_CATEGORY_MAP: Record<NeverCategoryId, NeverCategoryMeta> =
  Object.fromEntries(NEVER_CATEGORIES.map((c) => [c.id, c])) as Record<
    NeverCategoryId,
    NeverCategoryMeta
  >;

export const PREDEFINED_NEVER_STATEMENTS: NeverStatement[] = [
  // ======================== 1. LOCURI (15) ========================
  {
    id: 'nh-loc-1',
    category: 'locuri',
    intensity: 1,
    text: 'Nu am făcut niciodată dragoste într-o cameră de hotel doar ca să schimbăm atmosfera din dormitor.',
  },
  {
    id: 'nh-loc-2',
    category: 'locuri',
    intensity: 1,
    text: 'Nu am făcut niciodată sex pe podea, pe un covor moale, la lumina lumânărilor.',
  },
  {
    id: 'nh-loc-3',
    category: 'locuri',
    intensity: 2,
    text: 'Nu am făcut niciodată sex sub duș sau într-o cadă plină cu spumă.',
  },
  {
    id: 'nh-loc-4',
    category: 'locuri',
    intensity: 2,
    text: 'Nu am făcut niciodată sex pe blatul din bucătărie sau pe masa din sufragerie.',
  },
  {
    id: 'nh-loc-5',
    category: 'locuri',
    intensity: 2,
    text: 'Nu am avut niciodată un preludiu intens pe mașina de spălat pornită.',
  },
  {
    id: 'nh-loc-6',
    category: 'locuri',
    intensity: 3,
    text: 'Nu am făcut niciodată sex pe bancheta din spate a mașinii noaptea.',
  },
  {
    id: 'nh-loc-7',
    category: 'locuri',
    intensity: 3,
    text: 'Nu am făcut niciodată sex pe balcon sau pe terasă după miezul nopții.',
  },
  {
    id: 'nh-loc-8',
    category: 'locuri',
    intensity: 3,
    text: 'Nu am făcut niciodată sex chiar lângă ușa de la intrare, imediat ce am intrat în casă.',
  },
  {
    id: 'nh-loc-9',
    category: 'locuri',
    intensity: 4,
    text: 'Nu am făcut niciodată sex în natură (pădure, plajă retrasă sau pe o pajiște departe de lume).',
  },
  {
    id: 'nh-loc-10',
    category: 'locuri',
    intensity: 4,
    text: 'Nu am primit sau oferit niciodată atingeri intime pe sub masă într-un restaurant.',
  },
  {
    id: 'nh-loc-11',
    category: 'locuri',
    intensity: 4,
    text: 'Nu am făcut niciodată sex într-o cabină de probă sau într-un spațiu comercial închis.',
  },
  {
    id: 'nh-loc-12',
    category: 'locuri',
    intensity: 4,
    text: 'Nu am făcut niciodată sex într-un jacuzzi sau într-o piscină privată.',
  },
  {
    id: 'nh-loc-13',
    category: 'locuri',
    intensity: 5,
    text: 'Nu am făcut niciodată sex într-o parcare sau pe un drum forestier în plină zi.',
  },
  {
    id: 'nh-loc-14',
    category: 'locuri',
    intensity: 5,
    text: 'Nu am făcut niciodată sex într-un cort sau într-o cabană izolată fără să ne pese de zgomot.',
  },
  {
    id: 'nh-loc-15',
    category: 'locuri',
    intensity: 5,
    text: 'Nu am avut niciodată un moment intim într-un spațiu semi-public unde puteam fi auziți dacă nu tăceam.',
  },

  // ======================== 2. POZIȚII (15) ========================
  {
    id: 'nh-poz-1',
    category: 'pozitii',
    intensity: 1,
    text: 'Nu am făcut niciodată sex în poziția lingură, foarte lent și fără grabă.',
  },
  {
    id: 'nh-poz-2',
    category: 'pozitii',
    intensity: 1,
    text: 'Nu am încercat niciodată poziția lotus, stând față în față îmbrățișați strâns.',
  },
  {
    id: 'nh-poz-3',
    category: 'pozitii',
    intensity: 2,
    text: 'Nu am făcut niciodată sex la marginea patului cu un partener în picioare și celălalt întins.',
  },
  {
    id: 'nh-poz-4',
    category: 'pozitii',
    intensity: 2,
    text: 'Nu am încercat niciodată poziția cowgirl inversată (deasupra cu spatele la partener).',
  },
  {
    id: 'nh-poz-5',
    category: 'pozitii',
    intensity: 2,
    text: 'Nu am făcut niciodată sex pe un scaun sau fotoliu solid.',
  },
  {
    id: 'nh-poz-6',
    category: 'pozitii',
    intensity: 3,
    text: 'Nu am făcut niciodată sex în poziția 69 dusă aproape de finalizare.',
  },
  {
    id: 'nh-poz-7',
    category: 'pozitii',
    intensity: 3,
    text: 'Nu am făcut niciodată sex stând complet pe burtă cu picioarele apropiate.',
  },
  {
    id: 'nh-poz-8',
    category: 'pozitii',
    intensity: 3,
    text: 'Nu am făcut niciodată sex în picioare lipiți de perete sau de oglindă.',
  },
  {
    id: 'nh-poz-9',
    category: 'pozitii',
    intensity: 4,
    text: 'Nu am încercat niciodată poziția fluturele cu șoldurile ridicate sus pe marginea mesei sau patului.',
  },
  {
    id: 'nh-poz-10',
    category: 'pozitii',
    intensity: 4,
    text: 'Nu am încercat niciodată face-sitting (așezarea pe fața partenerului în timpul oralului).',
  },
  {
    id: 'nh-poz-11',
    category: 'pozitii',
    intensity: 4,
    text: 'Nu am încercat niciodată poziția foarfeca laterală pentru stimulare simultană.',
  },
  {
    id: 'nh-poz-12',
    category: 'pozitii',
    intensity: 4,
    text: 'Nu am făcut niciodată sex în timp ce partenerul era ridicat complet în brațe.',
  },
  {
    id: 'nh-poz-13',
    category: 'pozitii',
    intensity: 5,
    text: 'Nu am încercat niciodată poziția roaba sau o variantă acrobatică inspirată din Kamasutra.',
  },
  {
    id: 'nh-poz-14',
    category: 'pozitii',
    intensity: 5,
    text: 'Nu am încercat niciodată sexul anal într-o poziție relaxată precum lingura laterală sau cu partenerul deasupra.',
  },
  {
    id: 'nh-poz-15',
    category: 'pozitii',
    intensity: 5,
    text: 'Nu am schimbat niciodată 5 poziții diferite într-o singură partidă fără pauză.',
  },

  // ======================== 3. JOCURI DE ROL (15) ========================
  {
    id: 'nh-rol-1',
    category: 'roleplay',
    intensity: 1,
    text: 'Nu am pretins niciodată că suntem doi străini care se întâlnesc pentru prima dată la un bar.',
  },
  {
    id: 'nh-rol-2',
    category: 'roleplay',
    intensity: 1,
    text: 'Nu am jucat niciodată rolul de client și maseur care depășește limitele profesionale.',
  },
  {
    id: 'nh-rol-3',
    category: 'roleplay',
    intensity: 2,
    text: 'Nu am oferit sau primit niciodată un dans privat de striptease acasă.',
  },
  {
    id: 'nh-rol-4',
    category: 'roleplay',
    intensity: 2,
    text: 'Nu am purtat niciodată un costum tematic sau o uniformă special pentru dormitor.',
  },
  {
    id: 'nh-rol-5',
    category: 'roleplay',
    intensity: 3,
    text: 'Nu am jucat niciodată scenariul „șeful sever și angajatul după program”.',
  },
  {
    id: 'nh-rol-6',
    category: 'roleplay',
    intensity: 3,
    text: 'Nu am jucat niciodată rolul de fotograf și model pentru o ședință provocatoare.',
  },
  {
    id: 'nh-rol-7',
    category: 'roleplay',
    intensity: 3,
    text: 'Nu am jucat niciodată rolul curierului sau al oaspetelui care plătește în natură la ușă.',
  },
  {
    id: 'nh-rol-8',
    category: 'roleplay',
    intensity: 4,
    text: 'Nu am jucat niciodată scenariul de „control vamal” sau percheziție corporală amănunțită.',
  },
  {
    id: 'nh-rol-9',
    category: 'roleplay',
    intensity: 4,
    text: 'Nu am jucat niciodată rolul de antrenor personal exigent cu recompense și pedepse.',
  },
  {
    id: 'nh-rol-10',
    category: 'roleplay',
    intensity: 4,
    text: 'Nu am jucat niciodată un scenariu în care unul dintre noi este legat și „captiv”.',
  },
  {
    id: 'nh-rol-11',
    category: 'roleplay',
    intensity: 4,
    text: 'Nu am jucat niciodată rolul de doctor sau asistentă într-o consultație foarte intimă.',
  },
  {
    id: 'nh-rol-12',
    category: 'roleplay',
    intensity: 4,
    text: 'Nu am jucat niciodată rolul vecinilor care nu se mai pot abține când rămân singuri 10 minute.',
  },
  {
    id: 'nh-rol-13',
    category: 'roleplay',
    intensity: 5,
    text: 'Nu am jucat niciodată rolul de regizor și star 18+ dând instrucțiuni pas cu pas în timpul actului.',
  },
  {
    id: 'nh-rol-14',
    category: 'roleplay',
    intensity: 5,
    text: 'Nu am pus niciodată în scenă o fantezie completă cu decor, replici și ținută pregătite dinainte.',
  },
  {
    id: 'nh-rol-15',
    category: 'roleplay',
    intensity: 5,
    text: 'Nu am rămas niciodată într-un rol dominant/supus pe parcursul întregii seri fără să ieșim din personaj.',
  },

  // ======================== 4. DIRTY TALK (15) ========================
  {
    id: 'nh-dt-1',
    category: 'dirty-talk',
    intensity: 1,
    text: 'Nu am șoptit niciodată la ureche în public ceva extrem de fierbinte despre ce urmează acasă.',
  },
  {
    id: 'nh-dt-2',
    category: 'dirty-talk',
    intensity: 1,
    text: 'Nu am trimis niciodată un mesaj explicit partenerului în mijlocul zilei de lucru.',
  },
  {
    id: 'nh-dt-3',
    category: 'dirty-talk',
    intensity: 2,
    text: 'Nu am trimis niciodată o notă vocală cu gemete sau șoapte provocatoare.',
  },
  {
    id: 'nh-dt-4',
    category: 'dirty-talk',
    intensity: 2,
    text: 'Nu am descris niciodată cu voce tare fiecare atingere în timp ce dezbrăcam partenerul.',
  },
  {
    id: 'nh-dt-5',
    category: 'dirty-talk',
    intensity: 3,
    text: 'Nu am folosit niciodată cuvinte directe și explicite pentru părțile intime în timpul sexului.',
  },
  {
    id: 'nh-dt-6',
    category: 'dirty-talk',
    intensity: 3,
    text: 'Nu am avut niciodată „phone sex” sau o conversație telefonică explicită în timp ce ne atingeam.',
  },
  {
    id: 'nh-dt-7',
    category: 'dirty-talk',
    intensity: 3,
    text: 'Nu i-am cerut niciodată explicit partenerului exact unde și cât de tare să mă atingă folosind cuvinte murdare.',
  },
  {
    id: 'nh-dt-8',
    category: 'dirty-talk',
    intensity: 4,
    text: 'Nu am povestit niciodată o fantezie interzisă în timpul actului ca să ne excităm și mai tare.',
  },
  {
    id: 'nh-dt-9',
    category: 'dirty-talk',
    intensity: 4,
    text: 'Nu i-am cerut niciodată partenerului să mă implore să îl las să termine.',
  },
  {
    id: 'nh-dt-10',
    category: 'dirty-talk',
    intensity: 4,
    text: 'Nu am dat niciodată comenzi verbale scurte și ferme („în genunchi”, „întoarce-te”, „mai tare”).',
  },
  {
    id: 'nh-dt-11',
    category: 'dirty-talk',
    intensity: 4,
    text: 'Nu am scris niciodată un cuvânt obraznic pe pielea partenerului înainte să îl sărut sau să îl ling.',
  },
  {
    id: 'nh-dt-12',
    category: 'dirty-talk',
    intensity: 5,
    text: 'Nu am folosit niciodată apelative murdare sau degradare sexy consensuală în momentele de vârf.',
  },
  {
    id: 'nh-dt-13',
    category: 'dirty-talk',
    intensity: 5,
    text: 'Nu am descris niciodată în timpul actului cum ar arăta o fantezie cu o a treia persoană, doar pentru adrenalină.',
  },
  {
    id: 'nh-dt-14',
    category: 'dirty-talk',
    intensity: 5,
    text: 'Nu am pus niciodată partenerul să repete cu voce tare cuvinte foarte explicite în timp ce îl dominam.',
  },
  {
    id: 'nh-dt-15',
    category: 'dirty-talk',
    intensity: 5,
    text: 'Nu am jucat niciodată o rundă în care unul are voie doar să geamă, iar celălalt vorbește non-stop fără cenzură.',
  },

  // ======================== 5. JUCĂRII (15) ========================
  {
    id: 'nh-juc-1',
    category: 'jucarii',
    intensity: 1,
    text: 'Nu am folosit niciodată o mască de ochi sau o eșarfă de mătase în dormitor.',
  },
  {
    id: 'nh-juc-2',
    category: 'jucarii',
    intensity: 2,
    text: 'Nu am folosit niciodată ulei de masaj încălzit sau comestibil în timpul preludiului.',
  },
  {
    id: 'nh-juc-3',
    category: 'jucarii',
    intensity: 2,
    text: 'Nu am cumpărat niciodată împreună o jucărie erotică dintr-un sex-shop sau online.',
  },
  {
    id: 'nh-juc-4',
    category: 'jucarii',
    intensity: 3,
    text: 'Nu am folosit niciodată un vibrator împreună în timpul penetrării.',
  },
  {
    id: 'nh-juc-5',
    category: 'jucarii',
    intensity: 3,
    text: 'Nu am încercat niciodată un inel vibrant pentru cuplu.',
  },
  {
    id: 'nh-juc-6',
    category: 'jucarii',
    intensity: 3,
    text: 'Nu am folosit niciodată cătușe moi din pluș/piele sau benzi de legat la încheieturi.',
  },
  {
    id: 'nh-juc-7',
    category: 'jucarii',
    intensity: 3,
    text: 'Nu am folosit niciodată un stimulător clitoridian cu suctiune (tip Womanizer/Satisfyer) în doi.',
  },
  {
    id: 'nh-juc-8',
    category: 'jucarii',
    intensity: 4,
    text: 'Nu am folosit niciodată o lumânare specială de masaj cu ceară caldă pe piele.',
  },
  {
    id: 'nh-juc-9',
    category: 'jucarii',
    intensity: 4,
    text: 'Nu am folosit niciodată un vibrator controlat din aplicație/telecomandă în timp ce ieșeam în oraș.',
  },
  {
    id: 'nh-juc-10',
    category: 'jucarii',
    intensity: 4,
    text: 'Nu am folosit niciodată o paletă de spanking, un bici moale sau o pană de gâdilat.',
  },
  {
    id: 'nh-juc-11',
    category: 'jucarii',
    intensity: 4,
    text: 'Nu am folosit niciodată cleștișori sau accesorii blânde pentru sfârcuri.',
  },
  {
    id: 'nh-juc-12',
    category: 'jucarii',
    intensity: 5,
    text: 'Nu am folosit niciodată un butt-plug în timpul sexului vaginal sau oral.',
  },
  {
    id: 'nh-juc-13',
    category: 'jucarii',
    intensity: 5,
    text: 'Nu am folosit niciodată un dildo sau un vibrator pentru stimulare dublă simultană.',
  },
  {
    id: 'nh-juc-14',
    category: 'jucarii',
    intensity: 5,
    text: 'Nu am încercat niciodată un căluș moale sau o lesă simbolică într-un joc BDSM.',
  },
  {
    id: 'nh-juc-15',
    category: 'jucarii',
    intensity: 5,
    text: 'Nu am experimentat niciodată bile anale sau un kit progresiv de explorare anală.',
  },

  // ======================== 6. SITUAȚII ÎNDRĂZNEȚE (15) ========================
  {
    id: 'nh-ind-1',
    category: 'indraznete',
    intensity: 1,
    text: 'Nu am dormit niciodată complet dezbrăcați o săptămână întreagă.',
  },
  {
    id: 'nh-ind-2',
    category: 'indraznete',
    intensity: 2,
    text: 'Nu am ieșit niciodată la cină sau la plimbare știind că unul dintre noi nu poartă lenjerie intimă.',
  },
  {
    id: 'nh-ind-3',
    category: 'indraznete',
    intensity: 2,
    text: 'Nu am avut niciodată un quickie de dimineață cu doar 10 minute înainte să plecăm la muncă.',
  },
  {
    id: 'nh-ind-4',
    category: 'indraznete',
    intensity: 3,
    text: 'Nu am făcut niciodată sex în fața unei oglinzi mari privind fiecare mișcare.',
  },
  {
    id: 'nh-ind-5',
    category: 'indraznete',
    intensity: 3,
    text: 'Nu ne-am masturbat niciodată reciproc față în față fără să ne atingem unul pe celălalt.',
  },
  {
    id: 'nh-ind-6',
    category: 'indraznete',
    intensity: 3,
    text: 'Nu am folosit niciodată cuburi de gheață sau ceva dulce (ciocolată/frișcă) pe zonele intime.',
  },
  {
    id: 'nh-ind-7',
    category: 'indraznete',
    intensity: 4,
    text: 'Nu am practicat niciodată edging (oprirea chiar înainte de orgasm de cel puțin 3 ori).',
  },
  {
    id: 'nh-ind-8',
    category: 'indraznete',
    intensity: 4,
    text: 'Nu ne-am făcut niciodată o poză sau un clip intim (păstrat strict privat sau șters imediat).',
  },
  {
    id: 'nh-ind-9',
    category: 'indraznete',
    intensity: 4,
    text: 'Nu am făcut niciodată sex lângă o fereastră noaptea cu luminile stinse în cameră.',
  },
  {
    id: 'nh-ind-10',
    category: 'indraznete',
    intensity: 4,
    text: 'Nu am avut niciodată o sesiune completă în care unul dintre noi a stat legat la ochi și de mâini.',
  },
  {
    id: 'nh-ind-11',
    category: 'indraznete',
    intensity: 4,
    text: 'Nu am petrecut niciodată 24 de ore tachinându-ne non-stop cu interdicția de a face sex până seara.',
  },
  {
    id: 'nh-ind-12',
    category: 'indraznete',
    intensity: 5,
    text: 'Nu am avut niciodată un maraton de 3 sau mai multe partide într-o singură zi/noapte.',
  },
  {
    id: 'nh-ind-13',
    category: 'indraznete',
    intensity: 5,
    text: 'Nu am experimentat niciodată o rundă intensă cu spanking serios și control al respirației (blând, sigur).',
  },
  {
    id: 'nh-ind-14',
    category: 'indraznete',
    intensity: 5,
    text: 'Nu am încercat niciodată rimming sau stimulare anală profundă în doi.',
  },
  {
    id: 'nh-ind-15',
    category: 'indraznete',
    intensity: 5,
    text: 'Nu i-am cedat niciodată partenerului controlul absolut pentru o seară întreagă fără drept de comentariu.',
  },

  // ======================== 7. TRECUT ȘI FANTEZII (15) ========================
  {
    id: 'nh-tf-1',
    category: 'trecut-fantezii',
    intensity: 1,
    text: 'Nu am visat niciodată erotic la partener înainte să ne cuplăm oficial.',
  },
  {
    id: 'nh-tf-2',
    category: 'trecut-fantezii',
    intensity: 2,
    text: 'Nu am ascuns niciodată un compliment foarte obraznic pe care voiam să i-l spun partenerului la început.',
  },
  {
    id: 'nh-tf-3',
    category: 'trecut-fantezii',
    intensity: 2,
    text: 'Nu m-am uitat niciodată la un film erotic sau pornografie împreună cu partenerul.',
  },
  {
    id: 'nh-tf-4',
    category: 'trecut-fantezii',
    intensity: 3,
    text: 'Nu am avut niciodată un moment în care mi-am dorit sex chiar în timpul unei întâlniri plictisitoare cu alte persoane.',
  },
  {
    id: 'nh-tf-5',
    category: 'trecut-fantezii',
    intensity: 3,
    text: 'Nu am avut niciodată o fantezie cu o scenă dintr-un film sau carte pe care aș vrea să o recreăm.',
  },
  {
    id: 'nh-tf-6',
    category: 'trecut-fantezii',
    intensity: 3,
    text: 'Nu am avut niciodată o curiozitate despre o practică pe care încă nu am îndrăznit să o cer cu voce tare.',
  },
  {
    id: 'nh-tf-7',
    category: 'trecut-fantezii',
    intensity: 3,
    text: 'Nu am căutat niciodată online idei sau tehnici noi doar ca să îl surprind pe partener în pat.',
  },
  {
    id: 'nh-tf-8',
    category: 'trecut-fantezii',
    intensity: 4,
    text: 'Nu am avut niciodată o experiență de „one-night stand” sau aventură spontană în trecut.',
  },
  {
    id: 'nh-tf-9',
    category: 'trecut-fantezii',
    intensity: 4,
    text: 'Nu am avut niciodată fantezia să facem sex într-o vacanță all-inclusive unde nimeni nu ne cunoaște.',
  },
  {
    id: 'nh-tf-10',
    category: 'trecut-fantezii',
    intensity: 4,
    text: 'Nu mi-am imaginat niciodată cum ar fi să schimbăm complet rolurile de dominare/supunere pentru o noapte.',
  },
  {
    id: 'nh-tf-11',
    category: 'trecut-fantezii',
    intensity: 4,
    text: 'Nu am avut niciodată o fantezie cu un masaj erotic complet care alunecă spre „happy ending”.',
  },
  {
    id: 'nh-tf-12',
    category: 'trecut-fantezii',
    intensity: 5,
    text: 'Nu am avut niciodată o fantezie (doar ca scenariu sau curiozitate) cu o a treia persoană sau cu un cuplu.',
  },
  {
    id: 'nh-tf-13',
    category: 'trecut-fantezii',
    intensity: 5,
    text: 'Nu am avut niciodată o experiență sexuală într-un loc total nebunesc înainte să ne cunoaștem.',
  },
  {
    id: 'nh-tf-14',
    category: 'trecut-fantezii',
    intensity: 5,
    text: 'Nu am fantezat niciodată la o sesiune BDSM ușoară cu legare, lumânare și comenzi stricte.',
  },
  {
    id: 'nh-tf-15',
    category: 'trecut-fantezii',
    intensity: 5,
    text: 'Nu am păstrat niciodată o dorință sexuală secretă de teamă că partenerul ar putea fi surprins — dar pe care aș încerca-o acum.',
  },
];
