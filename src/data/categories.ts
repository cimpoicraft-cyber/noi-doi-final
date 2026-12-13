import {CategoryMeta} from '../types';

export const INTENSITY_LABELS: Record<number, {name: string; desc: string}> = {
  1: {name: 'Romantic', desc: 'Senzual, intim, priviri și atingeri lente'},
  2: {name: 'Sexy', desc: 'Provocator, tachinare și dezbrăcare'},
  3: {name: 'Obraznic', desc: 'Direct, dirty talk, oral și ritm intens'},
  4: {name: 'Wild', desc: 'Explicit, dominare clară, locuri riscante'},
  5: {name: 'Fără limite', desc: 'Murdar, kink-uri, control total și intensitate maximă'},
};

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'dirty-talk',
    name: 'Dirty talk și mesaje obraznice',
    shortName: 'Dirty Talk',
    description: 'Replici explicite, șoptite la ureche sau trimise când nu sunteți singuri.',
    tone: 'Obraznic',
  },
  {
    id: 'preludiu',
    name: 'Preludiu și tachinare',
    shortName: 'Preludiu',
    description: 'Tachinare lentă, edging și dorință dusă la limită înainte de penetrare.',
    tone: 'Sexy',
  },
  {
    id: 'pozitii',
    name: 'Poziții noi',
    shortName: 'Poziții',
    description: 'Unghiuri adânci, ritmuri schimbate și poziții pe care nu le faceți des.',
    tone: 'Fierbinte',
  },
  {
    id: 'roleplay',
    name: 'Joc de rol și fantezii',
    shortName: 'Joc de rol',
    description: 'Scenarii cu străini, hotel, șef și secretară sau fantezii interzise.',
    tone: 'Provocator',
  },
  {
    id: 'dominare',
    name: 'Dominare și supunere',
    shortName: 'Dominare',
    description: 'Comenzi directe, supunere totală, palme și control absolut.',
    tone: 'Dominant',
  },
  {
    id: 'senzorial',
    name: 'Senzorial',
    shortName: 'Senzorial',
    description: 'Ochi legați, gheață, ulei cald, ceară de lumânare și simțuri ascuțite.',
    tone: 'Senzual',
  },
  {
    id: 'locuri-riscante',
    name: 'Locuri și situații riscante',
    shortName: 'Risc & Locuri',
    description: 'Mașină, balcon, baie, bucătărie, cameră de hotel sau aproape prinși.',
    tone: 'Adrenalină',
  },
  {
    id: 'zaruri-pedepse',
    name: 'Jocuri cu zaruri, cărți și pedepse',
    shortName: 'Zaruri & Pedepse',
    description: 'Mize reale, dezbrăcat pe puncte și pedepse fierbinți pentru cine pierde.',
    tone: 'Jucăuș',
  },
  {
    id: 'adevar-provocare',
    name: 'Adevăr sau Provocare 18+',
    shortName: 'Adevăr 18+',
    description: 'Mărturisiri fără filtru și provocări executate pe loc.',
    tone: 'Direct',
  },
  {
    id: 'seara-weekend',
    name: 'Provocări de seară și de weekend',
    shortName: 'Seară & Weekend',
    description: 'Misiuni care durează toată ziua sau maratoane nocturne pentru weekend.',
    tone: 'Intens',
  },
];

export const CATEGORY_MAP: Record<string, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
);
