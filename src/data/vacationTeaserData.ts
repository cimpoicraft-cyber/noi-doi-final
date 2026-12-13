import {textViolatesAvoidedZones} from '../lib/safetyFilters';
import {
  IntensityLevel,
  VacationDailyTeaser,
  VacationPackingItem,
  VacationTrip,
  VacationTripKind,
} from '../types';

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function diffDaysBetweenKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000
  );
}

const TEASER_BLUEPRINTS: Array<{
  kind: 'indiciu' | 'provocare' | 'promisiune';
  title: string;
  text: string;
  baseIntensity: IntensityLevel;
}> = [
  {
    kind: 'indiciu',
    title: 'Primul semn pentru bagaj',
    text: 'Pregătește o ținută care se dă jos ușor — în {dest}, prima seară nu va avea nevoie de haine prea mult timp.',
    baseIntensity: 1,
  },
  {
    kind: 'provocare',
    title: 'Mesaj ascuns la prânz',
    text: 'Trimite astăzi partenerului un detaliu scurt despre ce vrei să simți în prima noapte la {acc}.',
    baseIntensity: 2,
  },
  {
    kind: 'promisiune',
    title: 'Promisiune fără telefon',
    text: 'În prima seară la {dest}, telefoanele rămân în geantă două ore. Doar noi, lumină caldă și mâini lente.',
    baseIntensity: 2,
  },
  {
    kind: 'provocare',
    title: 'Alegerea secretă de lenjerie',
    text: 'Pune în bagaj o piesă de lenjerie pe care celălalt o va descoperi abia când se închide ușa la {acc}.',
    baseIntensity: 2,
  },
  {
    kind: 'indiciu',
    title: 'Ingredientul de atmosferă',
    text: 'Ia în bagaj ulei de masaj cald și o eșarfă moale — le folosim încă din prima seară în {dest}.',
    baseIntensity: 3,
  },
  {
    kind: 'promisiune',
    title: '30 de minute la dispoziția ta',
    text: 'Îți promit o jumătate de oră în care tu doar primești săruturi și atingeri în ritmul tău, fără grabă.',
    baseIntensity: 3,
  },
  {
    kind: 'provocare',
    title: 'Pregătire înainte de drum',
    text: 'Spune-i partenerului o dorință concretă pe care vrei să o încercați departe de casă, în {dest}.',
    baseIntensity: 4,
  },
  {
    kind: 'promisiune',
    title: 'Fără limitele rutinei de acasă',
    text: 'La {acc} putem schimba complet ritmul, volumul și regulile noastre — exact cât permite nivelul nostru.',
    baseIntensity: 4,
  },
  {
    kind: 'provocare',
    title: 'Scenariu în privat',
    text: 'În seara dinainte de plecare, tachinați-vă timp de 10 minute fără să mergeți până la capăt — păstrați energia pentru {dest}.',
    baseIntensity: 4,
  },
  {
    kind: 'indiciu',
    title: 'Aproape am ajuns',
    text: 'Verifică playlist-ul și lenjeria de seară. De mâine, {dest} devine locul nostru fără reguli de rutină.',
    baseIntensity: 3,
  },
  {
    kind: 'promisiune',
    title: 'Astăzi plecăm!',
    text: 'Pachetul de vacanță s-a deblocat: ai mai jos lista completă, serile planificate și provocările pentru {dest}!',
    baseIntensity: 5,
  },
];

export function buildOfflineVacationTrip(opts: {
  kind: VacationTripKind;
  destination: string;
  accommodation: string;
  departureDate: string;
  teaserDays: number;
  effectiveMax: IntensityLevel;
  avoidedZoneIds: string[];
}): Omit<VacationTrip, 'id' | 'createdAt' | 'customPartnerTeasers'> {
  const cleanDest = opts.destination.trim() || 'Escapada noastră';
  const cleanAcc = opts.accommodation.trim() || cleanDest;
  const totalTeasers = opts.teaserDays;
  const dailyTeasers: VacationDailyTeaser[] = [];

  for (let i = 0; i <= totalTeasers; i++) {
    const dayOffset = -(totalTeasers - i);
    const unlockDate = addDaysToDateKey(opts.departureDate, dayOffset);
    const progress = totalTeasers === 0 ? 1 : i / totalTeasers;
    const blueprintIdx =
      i === totalTeasers
        ? TEASER_BLUEPRINTS.length - 1
        : Math.min(
            TEASER_BLUEPRINTS.length - 2,
            Math.floor(progress * (TEASER_BLUEPRINTS.length - 1))
          );
    const bp = TEASER_BLUEPRINTS[blueprintIdx];
    const scaledInt = Math.min(
      opts.effectiveMax,
      Math.max(1, Math.round(1 + progress * (opts.effectiveMax - 1)))
    ) as IntensityLevel;

    dailyTeasers.push({
      dayOffset,
      unlockDate,
      kind: bp.kind,
      title: bp.title,
      text: bp.text
        .replace(/\{dest\}/g, cleanDest)
        .replace(/\{acc\}/g, cleanAcc),
      intensity: Math.min(opts.effectiveMax, Math.max(bp.baseIntensity, scaledInt)) as IntensityLevel,
    });
  }

  const packingChecklist: VacationPackingItem[] = [
    {
      id: 'pk-1',
      category: 'lenjerie',
      label: 'Set de lenjerie specială + piesă de rezervă comodă',
      checked: false,
    },
    {
      id: 'pk-2',
      category: 'ulei',
      label: 'Ulei cald de masaj + lubrifiant pe bază de apă',
      checked: false,
    },
    {
      id: 'pk-3',
      category: 'jucarii',
      label: 'Eșarfă de mătase pentru ochi / accesoriu favorit încărcat',
      checked: false,
    },
    {
      id: 'pk-4',
      category: 'haine',
      label:
        opts.kind === 'seara'
          ? 'Ținută provocatoare de seară fără lenjerie complicată'
          : `Ținută lejeră pentru drum + o ținută sexy de seară pentru ${cleanDest}`,
      checked: false,
    },
    {
      id: 'pk-5',
      category: 'muzica',
      label: 'Boxă mică / căști + playlist „Noi Doi” descărcat offline',
      checked: false,
    },
    {
      id: 'pk-6',
      category: 'ulei',
      label: 'Lumânări parfumate sau difuzor discret de cameră',
      checked: false,
    },
  ];

  const plannedEvenings =
    opts.kind === 'seara'
      ? [
          {
            dayLabel: 'Seara în oraș',
            title: 'Flirt discret la cină + întoarcere intensă',
            description: `Începeți în ${cleanDest} cu atingeri sub masă și replici scurte la ureche, apoi continuați direct acasă/la ${cleanAcc} fără ocolișuri.`,
          },
        ]
      : opts.kind === 'weekend'
        ? [
            {
              dayLabel: 'Ziua 1 · Sosirea',
              title: 'Deschiderea weekendului fără telefoane',
              description: `Duș împreună la ${cleanAcc}, masaj de relaxare de 20 de minute și ritm lent de acomodare.`,
            },
            {
              dayLabel: 'Ziua 2 · Punctul culminant',
              title: 'Noaptea provocărilor din pachet',
              description: `Alegeți o provocare potrivită locului (${cleanDest}) și playlist-ul favorit, lăsând intensitatea să urce.`,
            },
          ]
        : [
            {
              dayLabel: 'Prima seară',
              title: 'Acomodare fierbinte la sosire',
              description: `Explorați ${cleanAcc}, lăsați bagajele la ușă și acordați-vă 30 de minute doar pentru voi.`,
            },
            {
              dayLabel: 'Mijlocul vacanței',
              title: 'Seară de joc și surprize',
              description: `Ieșiți în ${cleanDest} cu o regulă secretă de flirt, apoi folosiți pachetul de jucării/ulei din bagaj.`,
            },
            {
              dayLabel: 'Ultima noapte',
              title: 'Recapitularea favoritelor',
              description: `Repetați ce v-a plăcut cel mai mult în vacanță și încheiați cu o promisiune pentru acasă.`,
            },
          ];

  const rawChallenges = [
    {
      title: `Primul sărut în prag la ${cleanAcc}`,
      description:
        'Cum închideți ușa, petreceți 3 minute lipiți unul de altul fără să despachetați nimic.',
      intensity: 1 as IntensityLevel,
    },
    {
      title: `Dimineață leneșă în ${cleanDest}`,
      description:
        'Rămâneți în pat cu încă 20 de minute de mângâieri și șoapte înainte de cafea, ocolind orice zonă sensibilă evitată.',
      intensity: Math.min(opts.effectiveMax, 2) as IntensityLevel,
    },
    {
      title: `Joc în decor nou (${cleanAcc})`,
      description:
        'Folosiți eșarfa sau uleiul din bagaj pentru o sesiune de 15 minute în care unul doar simte și ghidează ritmul.',
      intensity: Math.min(opts.effectiveMax, 4) as IntensityLevel,
    },
  ];

  const safeChallenges = rawChallenges.filter(
    (c) =>
      !textViolatesAvoidedZones(`${c.title} ${c.description}`, opts.avoidedZoneIds)
        .violates
  );

  return {
    kind: opts.kind,
    destination: cleanDest,
    accommodation: opts.accommodation.trim(),
    departureDate: opts.departureDate,
    teaserDays: opts.teaserDays,
    enabled: true,
    dailyTeasers,
    packingChecklist,
    plannedEvenings,
    locationChallenges:
      safeChallenges.length > 0 ? safeChallenges : [rawChallenges[0]],
  };
}
