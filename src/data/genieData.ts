import {BODY_ZONES} from './bodyMapZones';
import {textViolatesAvoidedZones} from '../lib/safetyFilters';
import {
  GenieBoundaries,
  GenieCategoryId,
  IntensityLevel,
} from '../types';

export interface GenieCategoryMeta {
  id: GenieCategoryId;
  label: string;
  hint: string;
}

export const GENIE_CATEGORIES: GenieCategoryMeta[] = [
  {
    id: 'masaj',
    label: 'Masaj & Atingere',
    hint: 'Masaje lungi cu ulei cald, presiune, răsfăț lent.',
  },
  {
    id: 'rol',
    label: 'Joc de rol',
    hint: 'Scenarii, replici, costume sau personaje stabilite.',
  },
  {
    id: 'loc',
    label: 'Loc nou',
    hint: 'Schimbare de decor în casă, hotel sau escapadă.',
  },
  {
    id: 'tip-seara',
    label: 'Tip de seară',
    hint: 'Atmosferă, lumină, muzică și ritm dedicat.',
  },
  {
    id: 'sarcina',
    label: 'Sarcină / Favor',
    hint: 'Un gest sau o surpriză pregătită de celălalt.',
  },
  {
    id: 'senzorial',
    label: 'Senzorial',
    hint: 'Legat la ochi, gheață, mătase, temperaturi sau parfumuri.',
  },
];

export interface GeniePresetWish {
  id: string;
  category: GenieCategoryId;
  title: string;
  description: string;
  intensity: IntensityLevel;
  blockedZoneIds?: string[];
}

export const GENIE_PRESET_WISHES: GeniePresetWish[] = [
  {
    id: 'gw-masaj-1',
    category: 'masaj',
    title: 'Masaj de 25 de minute cu ulei cald',
    description:
      'Un masaj complet pe spate, umeri și picioare, cu lumânări aprinse și fără grabă.',
    intensity: 1,
    blockedZoneIds: ['spate', 'umeri', 'coapse'],
  },
  {
    id: 'gw-masaj-2',
    category: 'masaj',
    title: 'Masaj senzual cu finalizare lentă',
    description:
      'Masaj pe tot corpul (ocolind zonele marcate evit) cu trecere treptată spre atingeri intime.',
    intensity: 3,
    blockedZoneIds: ['san-stang', 'san-drept', 'zone-intime'],
  },
  {
    id: 'gw-rol-1',
    category: 'rol',
    title: 'Întâlnire ca doi necunoscuți',
    description:
      'Ne pregătim separat și ne întâlnim în living sau la un bar ca și cum am flirta prima dată.',
    intensity: 2,
  },
  {
    id: 'gw-rol-2',
    category: 'rol',
    title: 'Seara în care unul preia comanda',
    description:
      'Cel care îndeplinește dorința conduce ritmul toată seara, cu replici directe și încredere deplină.',
    intensity: 4,
  },
  {
    id: 'gw-loc-1',
    category: 'loc',
    title: 'Seară pregătită în altă cameră',
    description:
      'Amenajează un colț confortabil în afara dormitorului — covor moale, perne și muzică.',
    intensity: 2,
  },
  {
    id: 'gw-loc-2',
    category: 'loc',
    title: 'Duș fierbinte în doi cu ușă închisă',
    description:
      'Pregătește baia cu abur și săpun parfumat pentru 15 minute fără telefoane.',
    intensity: 3,
  },
  {
    id: 'gw-seara-1',
    category: 'tip-seara',
    title: 'Seară doar cu preludiu (30 min)',
    description:
      'O seară întreagă dedicată săruturilor, privirilor și tachinării fără presiunea finalului.',
    intensity: 1,
    blockedZoneIds: ['buze', 'gat'],
  },
  {
    id: 'gw-seara-2',
    category: 'tip-seara',
    title: 'Seară în lenjerie aleasă de tine',
    description:
      'Alegi ținuta de seară și playlist-ul, iar celălalt se lasă surprins complet.',
    intensity: 3,
  },
  {
    id: 'gw-sarcina-1',
    category: 'sarcina',
    title: 'Mesaje de tachinare toată ziua',
    description:
      'Trimite 4 mesaje scurte pe parcursul zilei cu ce ai vrea să facem seara, fără detalii grăbite.',
    intensity: 2,
  },
  {
    id: 'gw-sarcina-2',
    category: 'sarcina',
    title: 'Sarcină la alegere pentru diseară',
    description:
      'Pregătești o surpriză de 20 de minute după regulile tale, respectând nivelul nostru.',
    intensity: 4,
  },
  {
    id: 'gw-senz-1',
    category: 'senzorial',
    title: 'Sesiune cu ochii legați și pene/mătase',
    description:
      'Celălalt îți leagă ochii și explorează gâtul, brațele și umerii cu texturi moi și respirație caldă.',
    intensity: 2,
    blockedZoneIds: ['gat', 'umeri'],
  },
  {
    id: 'gw-senz-2',
    category: 'senzorial',
    title: 'Joc cald-rece cu gheață și buze',
    description:
      'Alternanță lentă între un cub de gheață și săruturi fierbinți pe piele, cu semafor activ.',
    intensity: 4,
    blockedZoneIds: ['abdomen', 'coapse', 'gat'],
  },
  {
    id: 'gw-senz-3',
    category: 'senzorial',
    title: 'Control senzorial complet (nivel 5)',
    description:
      'Sesiune intensă cu legare ușoară cu eșarfă de mătase și ritm dictat exclusiv de partener.',
    intensity: 5,
  },
];

export const DEADLINE_OPTIONS = [
  {days: 3, label: 'În 3 zile'},
  {days: 7, label: 'În 7 zile'},
  {days: 14, label: 'În 14 zile'},
  {days: 30, label: 'Până la sfârșitul lunii'},
];

export const SUGGESTED_EXCLUSIONS = [
  'Durere sau palme tari',
  'Implicarea altor persoane',
  'Filmare sau poze',
  'Locuri publice riscante',
  'BDSM intens / legare strânsă',
  'Alimente pe zone intime',
];

export function validateGenieWishOffline(opts: {
  title: string;
  description: string;
  category: GenieCategoryId;
  intensity: IntensityLevel;
  boundaries: GenieBoundaries;
  effectiveMax: IntensityLevel;
  avoidedZoneIds: string[];
}): {allowed: boolean; reason: string} {
  if (!opts.boundaries.allowedCategories.includes(opts.category)) {
    return {
      allowed: false,
      reason: 'Categoria aleasă nu este bifată în limitele voastre comune.',
    };
  }
  const maxAllowed = Math.min(opts.boundaries.maxIntensity, opts.effectiveMax);
  if (opts.intensity > maxAllowed) {
    return {
      allowed: false,
      reason: `Intensitatea (${opts.intensity}/5) depășește limita comună (${maxAllowed}/5).`,
    };
  }
  const combined = `${opts.title} ${opts.description}`.toLowerCase();
  for (const excluded of opts.boundaries.excludedItems) {
    const clean = excluded.trim().toLowerCase();
    if (clean.length >= 3 && combined.includes(clean)) {
      return {
        allowed: false,
        reason: `Dorința menționează un element din lista exclusă („${excluded}”).`,
      };
    }
  }
  const zoneHit = textViolatesAvoidedZones(combined, opts.avoidedZoneIds);
  if (zoneHit.violates) {
    return {
      allowed: false,
      reason: `Dorința atinge zone marcate „Nu, evit” în Harta corpului: ${zoneHit.matchedLabel || 'zonă evitată'}.`,
    };
  }
  return {
    allowed: true,
    reason: 'Dorința respectă limitele comune și Harta corpului.',
  };
}
