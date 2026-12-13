import {textViolatesAvoidedZones} from '../lib/safetyFilters';
import {
  DailyRouletteOption,
  IntensityLevel,
  RouletteMoodChoice,
} from '../types';

const TIER_ORDER: Record<RouletteMoodChoice, number> = {
  linistita: 1,
  jucausa: 2,
  indrazneata: 3,
};

interface RoulettePoolItem {
  tier: RouletteMoodChoice;
  label: string;
  title: string;
  description: string;
  intensity: IntensityLevel;
}

const OFFLINE_POOL: RoulettePoolItem[] = [
  // Liniștită
  {
    tier: 'linistita',
    label: 'Seară liniștită',
    title: 'Lumină caldă și atingeri fără grabă',
    description:
      '20 de minute de respirație sincronizată, masaj pe umeri și brațe și săruturi lente fără niciun obiectiv.',
    intensity: 1,
  },
  {
    tier: 'linistita',
    label: 'Seară liniștită',
    title: 'Duș cald și îmbrățișare lungă',
    description:
      'Pregătiți un duș cald împreună, apoi continuați în pat sub pătură cu povești șoptite și mângâieri calme.',
    intensity: 1,
  },
  {
    tier: 'linistita',
    label: 'Seară liniștită',
    title: 'Seară de reconectare senzuală',
    description:
      'Puneți muzică relaxantă, lăsați telefoanele deoparte și concentrați-vă 15 minute pe atingeri blânde.',
    intensity: 2,
  },
  // Jucăușă
  {
    tier: 'jucausa',
    label: 'Seară jucăușă',
    title: 'Tachinare cu timer de 10 minute',
    description:
      'Unul conduce ritmul cu săruturi și atingeri provocatoare timp de 10 minute, fără să grăbească pasul următor.',
    intensity: 2,
  },
  {
    tier: 'jucausa',
    label: 'Seară jucăușă',
    title: 'Eșarfă la ochi și joc de ghicit',
    description:
      'Celălalt închide ochii și ghicește fiecare zonă atinsă sau obiect folosit (pană, cub de gheață, mătase).',
    intensity: 3,
  },
  {
    tier: 'jucausa',
    label: 'Seară jucăușă',
    title: 'Două cartonașe + o dorință scurtă',
    description:
      'Trageți pe rând câte o provocare scurtă și adăugați o replică șoptită direct la ureche.',
    intensity: 3,
  },
  // Îndrăzneață
  {
    tier: 'indrazneata',
    label: 'Seară îndrăzneață',
    title: 'Fără rețineri și ritm ales de voi',
    description:
      'O seară intensă în care spuneți direct ce vreți, fără ocolișuri, și testați o poziție sau o fantezie preferată.',
    intensity: 3,
  },
  {
    tier: 'indrazneata',
    label: 'Seară îndrăzneață',
    title: 'Rol de comandă și ascultare totală',
    description:
      'Timp de 20 de minute, unul propune fiecare mișcare, iar celălalt se lasă condus în deplină încredere.',
    intensity: 4,
  },
  {
    tier: 'indrazneata',
    label: 'Seară îndrăzneață',
    title: 'Intensitate maximă și scenariu fierbinte',
    description:
      'O sesiune fără filtre între voi, cu legare ușoară cu eșarfă de mătase și ritm accelerat pas cu pas.',
    intensity: 5,
  },
];

export function generateOfflineRouletteOptions(opts: {
  dateKey: string;
  effectiveMax: IntensityLevel;
  avoidedZoneIds: string[];
}): DailyRouletteOption[] {
  const tiers: RouletteMoodChoice[] = ['linistita', 'jucausa', 'indrazneata'];
  const seed = opts.dateKey
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  return tiers.map((tier, idx) => {
    const candidates = OFFLINE_POOL.filter(
      (item) =>
        item.tier === tier &&
        item.intensity <= opts.effectiveMax &&
        !textViolatesAvoidedZones(
          `${item.title} ${item.description}`,
          opts.avoidedZoneIds
        ).violates
    );
    const fallbackPool = OFFLINE_POOL.filter((item) => item.tier === tier);
    const list = candidates.length > 0 ? candidates : fallbackPool;
    const picked = list[(seed + idx) % list.length];
    const clampedIntensity = Math.min(
      opts.effectiveMax,
      picked.intensity
    ) as IntensityLevel;

    return {
      tier: picked.tier,
      label: picked.label,
      title: picked.title,
      description: picked.description,
      intensity: clampedIntensity,
    };
  });
}

export function pickGentlerOption(
  a: RouletteMoodChoice,
  b: RouletteMoodChoice,
  options: DailyRouletteOption[]
): DailyRouletteOption {
  const gentlerTier = TIER_ORDER[a] <= TIER_ORDER[b] ? a : b;
  return (
    options.find((o) => o.tier === gentlerTier) ||
    options[0] || {
      tier: gentlerTier,
      label: 'Seară liniștită',
      title: 'Apropiere în ritm blând',
      description:
        'Ați ales împreună varianta mai blândă pentru confortul amândurora.',
      intensity: 1,
    }
  );
}

export function buildOfflineMiddleGround(
  optA: DailyRouletteOption,
  optB: DailyRouletteOption
): {title: string; description: string; note: string} {
  const gentler = TIER_ORDER[optA.tier] <= TIER_ORDER[optB.tier] ? optA : optB;
  const bolder = TIER_ORDER[optA.tier] > TIER_ORDER[optB.tier] ? optA : optB;

  return {
    title: `Echilibru: ${gentler.label} spre ${bolder.label.toLowerCase()}`,
    description: `Începeți cu 15 minute în stilul „${gentler.title}” pentru relaxare și apropiere, iar dacă amândoi simțiți chef, treceți treptat spre „${bolder.title}” — fără nicio presiune.`,
    note: 'Propunere de mijloc generată automat fără a dezvălui votul individual.',
  };
}
