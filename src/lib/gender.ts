import {PartnerProfile} from '../types';

export type PartnerGender = 'male' | 'female';

const MALE_NAME_EXCEPTIONS = new Set([
  'luca',
  'toma',
  'mihnea',
  'horia',
  'mircea',
  'costea',
  'badea',
  'sava',
  'nikita',
  'petrica',
  'ghita',
  'mitica',
  'fanica',
  'ionica',
  'georgica',
  'marica',
  'costica',
  'danila',
  'nicola',
  'ilie',
  'andre',
  'andrei',
  'mihai',
  'ion',
  'ioan',
  'ionut',
  'cristian',
  'cristi',
  'vlad',
  'bogdan',
  'marius',
  'dan',
  'daniel',
  'adrian',
  'cosmin',
  'razvan',
  'florin',
  'catalin',
  'sorin',
  'gabriel',
  'robert',
  'paul',
  'tudor',
  'matei',
  'david',
  'stefan',
  'sebastian',
  'dragos',
  'ciprian',
  'victor',
  'emanuel',
  'raul',
  'octavian',
  'ovidiu',
  'claudiu',
  'sergiu',
  'valentin',
  'silviu',
  'eduard',
  'rares',
  'darius',
  'denis',
  'george',
  'gheorghe',
  'vasile',
  'nicolae',
  'alexandru',
  'dragomir',
  'alexe',
  'radu',
  'marian',
  'iulian',
  'costin',
  'cornel',
  'corneliu',
  'dorel',
  'viorel',
  'marcel',
  'eugen',
  'constantin',
  'dumitru',
  'alin',
  'bogdanel',
  'teodor',
  'mateo',
  'leo',
  'marco',
  'kevin',
  'eric',
  'marc',
  'noah',
  'liam',
  'oliver',
]);

const FEMALE_NAME_EXCEPTIONS = new Set([
  'carmen',
  'beatrice',
  'alice',
  'iris',
  'ingrid',
  'zoe',
  'noemi',
  'ruth',
  'ester',
  'esther',
  'adele',
  'claire',
  'chloe',
  'camille',
  'sophie',
  'julie',
  'marie',
  'nicole',
  'denise',
  'roxanne',
  'simone',
  'ines',
  'yasmin',
  'jasmine',
  'lily',
  'lilly',
  'amy',
  'emily',
  'lucy',
  'mary',
  'sarah',
  'hannah',
  'rachel',
  'leah',
  'naomi',
  'grace',
  'helen',
  'lauren',
  'megan',
  'ashley',
  'karen',
  'catrinel',
  'laurel',
  'evelin',
  'daphne',
  'celine',
  'renee',
  'vivien',
  'michelle',
  'natalie',
  'stephanie',
  'elizabeth',
  'jennifer',
  'charlotte',
  'violet',
]);

const UNISEX_NAMES = new Set([
  'alex',
  'gabi',
  'toni',
  'vali',
  'adi',
  'dani',
  'sami',
  'chris',
  'niko',
  'nicu',
]);

export function normalizeFirstName(rawName: string): string {
  const cleaned = (rawName || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const firstToken = cleaned.split(/[\s-]+/)[0] || '';
  return firstToken.replace(/[^a-z]/g, '');
}

export function inferGenderFromNameOnly(rawName: string): PartnerGender | null {
  const token = normalizeFirstName(rawName);
  if (!token) return null;
  if (UNISEX_NAMES.has(token)) return null;
  if (MALE_NAME_EXCEPTIONS.has(token)) return 'male';
  if (FEMALE_NAME_EXCEPTIONS.has(token)) return 'female';
  if (token.endsWith('a')) return 'female';
  return 'male';
}

export function inferPartnerGender(
  partner: Pick<PartnerProfile, 'name' | 'gender'>,
  partnerIdx: 0 | 1,
  allPartners?: [PartnerProfile, PartnerProfile]
): PartnerGender {
  if (partner.gender === 'male' || partner.gender === 'female') {
    return partner.gender;
  }
  const direct = inferGenderFromNameOnly(partner.name);
  if (direct) return direct;

  if (allPartners) {
    const otherIdx: 0 | 1 = partnerIdx === 0 ? 1 : 0;
    const other = allPartners[otherIdx];
    const otherGender =
      other.gender === 'male' || other.gender === 'female'
        ? other.gender
        : inferGenderFromNameOnly(other.name);
    if (otherGender) {
      return otherGender === 'female' ? 'male' : 'female';
    }
  }

  return partnerIdx === 1 ? 'female' : 'male';
}

export function getGenderRoleLabel(gender: PartnerGender): string {
  return gender === 'female' ? 'Fată · Ea' : 'Băiat · El';
}

export function getGenderRoleShort(gender: PartnerGender): string {
  return gender === 'female' ? 'Fată' : 'Băiat';
}

export function romanianDativeLui(
  rawName: string,
  gender: PartnerGender
): string {
  const name = rawName.trim() || 'Partener';
  if (gender === 'male') {
    return `lui ${name}`;
  }

  const lower = name.toLowerCase();
  if (lower.endsWith('ca')) {
    return `${name.slice(0, -2)}căi`;
  }
  if (lower.endsWith('ga')) {
    return `${name.slice(0, -2)}găi`;
  }
  if (lower.endsWith('a') || lower.endsWith('ă')) {
    return `${name.slice(0, -1)}ei`;
  }
  return `lui ${name}`;
}

export function formatGenderedChallengeText(
  text: string,
  activeName: string,
  targetName: string,
  activeGenderInput?: PartnerGender,
  targetGenderInput?: PartnerGender
): string {
  const cleanActive = activeName.trim() || 'Tu';
  const cleanTarget = targetName.trim() || 'Partenerul';
  const activeGender =
    activeGenderInput ?? inferGenderFromNameOnly(cleanActive) ?? 'male';
  const targetGender =
    targetGenderInput ??
    inferGenderFromNameOnly(cleanTarget) ??
    (activeGender === 'male' ? 'female' : 'male');

  const activeDative = romanianDativeLui(cleanActive, activeGender);
  const targetDative = romanianDativeLui(cleanTarget, targetGender);

  let out = text
    .replaceAll('lui {active}', activeDative)
    .replaceAll('lui {target}', targetDative)
    .replaceAll('{active_il_o}', activeGender === 'female' ? 'o' : 'îl')
    .replaceAll('{target_il_o}', targetGender === 'female' ? 'o' : 'îl')
    .replaceAll('{active}', cleanActive)
    .replaceAll('{target}', cleanTarget);

  if (targetGender === 'female') {
    out = out
      .replaceAll('direct pe clitoris sau pe gland', 'direct pe clitoris')
      .replaceAll('pe clitoris sau pe gland', 'pe clitoris')
      .replaceAll('clitoris sau pe gland', 'clitoris')
      .replaceAll('clitoris sau gland', 'clitoris')
      .replaceAll('pe perineu ori clitoris/gland', 'pe perineu ori clitoris')
      .replaceAll('clitoris/gland', 'clitoris')
      .replaceAll('clitorisul sau penisul', 'clitorisul')
      .replaceAll('penisul sau clitorisul', 'clitorisul')
      .replaceAll('penisul sau vaginul', 'vaginul')
      .replaceAll('penis sau vagin', 'vagin')
      .replaceAll('Clitoris / vulvă sau penis / testicule', 'Clitoris / vulvă')
      .replaceAll('punctul G / prostată', 'punctul G')
      .replaceAll('îl/o', 'o')
      .replaceAll('l-ai/ai', 'ai')
      .replaceAll('gol/goală', 'goală')
      .replaceAll('lui/ei', 'ei')
      .replaceAll('privește-l pe ', 'privește-o pe ')
      .replaceAll('atinge-l, sărută-l și tachinează-l', 'atinge-o, sărut-o și tachineaz-o')
      .replaceAll('așază-l pe ', 'așaz-o pe ')
      .replaceAll('conduce-l pe ', 'conduce-o pe ')
      .replaceAll('unge-l cu ulei', 'unge-o cu ulei')
      .replaceAll('sărută-l adânc', 'sărut-o adânc')
      .replaceAll('sărută-l pasional', 'sărut-o pasional')
      .replaceAll('sărută-l lent', 'sărut-o lent')
      .replaceAll('prinde-l pe ', 'prinde-o pe ')
      .replaceAll('oprește-l pe ', 'oprește-o pe ')
      .replaceAll('ridică-l pe ', 'ridic-o pe ')
      .replaceAll('lăsându-l pe ', 'lăsând-o pe ')
      .replaceAll('lăsându-l să', 'lăsând-o să')
      .replaceAll('lasă-l să', 'las-o să')
      .replaceAll('îl întinde pe spate', 'o întinde pe spate')
      .replaceAll('îl ridică pe ', 'o ridică pe ')
      .replaceAll('îl presează', 'o presează')
      .replaceAll('îl săruți', 'o săruți')
      .replaceAll('să îl legi', 'să o legi')
      .replaceAll('să îl aduci', 'să o aduci')
      .replaceAll('să îl avertizezi', 'să o avertizezi')
      .replaceAll('să îl satisfacă', 'să o satisfacă')
      .replaceAll('corpul lui', 'corpul ei')
      .replaceAll('spatele lui', 'spatele ei')
      .replaceAll('fața lui', 'fața ei')
      .replaceAll('genunchii lui', 'genunchii ei')
      .replaceAll('în poala lui', 'în poala ei')
      .replaceAll('cu spatele la el', 'cu spatele la ea')
      .replaceAll(`${cleanTarget} stă întins complet`, `${cleanTarget} stă întinsă complet`)
      .replaceAll(`${cleanTarget} stă întins și relaxat`, `${cleanTarget} stă întinsă și relaxată`)
      .replaceAll(`${cleanTarget} legat la ochi`, `${cleanTarget} legată la ochi`);
  } else {
    out = out
      .replaceAll('direct pe clitoris sau pe gland', 'direct pe gland')
      .replaceAll('pe clitoris sau pe gland', 'pe gland')
      .replaceAll('clitoris sau pe gland', 'gland')
      .replaceAll('clitoris sau gland', 'gland')
      .replaceAll('pe perineu ori clitoris/gland', 'pe perineu ori gland')
      .replaceAll('clitoris/gland', 'gland')
      .replaceAll('clitorisul sau penisul', 'penisul')
      .replaceAll('penisul sau clitorisul', 'penisul')
      .replaceAll('penisul sau vaginul', 'penisul')
      .replaceAll('penis sau vagin', 'penis')
      .replaceAll('Clitoris / vulvă sau penis / testicule', 'Penis / testicule')
      .replaceAll('punctul G / prostată', 'prostată')
      .replaceAll('direct pe clitoris și sfârcuri', 'direct pe piept și gland')
      .replaceAll('pe baza clitorisului', 'pe baza glandului')
      .replaceAll('preludiul oral sau vaginal', 'preludiul oral')
      .replaceAll('sexului vaginal sau oral', 'sexului oral')
      .replaceAll('sânii sau șoldurile', 'pieptul sau șoldurile')
      .replaceAll('la sâni și șolduri', 'la piept și șolduri')
      .replaceAll('îl/o', 'îl')
      .replaceAll('l-ai/ai', 'l-ai')
      .replaceAll('gol/goală', 'gol')
      .replaceAll('lui/ei', 'lui');
  }

  out = out
    .replaceAll('condus(ă)', activeGender === 'female' ? 'condusă' : 'condus')
    .replaceAll('excitat(ă)', activeGender === 'female' ? 'excitată' : 'excitat')
    .replaceAll('stimulat(ă)', activeGender === 'female' ? 'stimulată' : 'stimulat')
    .replaceAll('legat(ă)', activeGender === 'female' ? 'legată' : 'legat')
    .replaceAll(
      'imobilizat(ă)',
      activeGender === 'female' ? 'imobilizată' : 'imobilizat'
    )
    .replaceAll(
      'curios(oasă)',
      activeGender === 'female' ? 'curioasă' : 'curios'
    )
    .replaceAll('singur(ă)', activeGender === 'female' ? 'singură' : 'singur')
    .replaceAll(
      'dezbrăcat(ă)',
      activeGender === 'female' ? 'dezbrăcată' : 'dezbrăcat'
    )
    .replaceAll('relaxat(ă)', activeGender === 'female' ? 'relaxată' : 'relaxat');

  return out;
}

/**
 * Checks whether a prompt exclusively targets anatomy incompatible with targetGender
 * (after paired phrases like "clitoris sau penis" are already handled).
 */
export function isPromptCompatibleWithTargetGender(
  rawText: string,
  targetGender: PartnerGender,
  activeGender?: PartnerGender
): boolean {
  const norm = (rawText || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const hasMaleOnly =
    /\b(penis|penisul|penisului|gland|glandul|testicule|testiculele|scrot|erectie|erectia|felatie|prostata|boxeri|boxerii)\b/.test(
      norm
    );
  const hasFemaleOnly =
    /\b(vagin|vaginul|vaginal|vulva|clitoris|clitorisul|labii|labiile|cunnilingus|sutien|sutienul|sani|sanii|portjartier)\b/.test(
      norm
    );

  // If the challenge explicitly covers both options ("sau") it gets adapted cleanly by formatGenderedChallengeText
  if (hasMaleOnly && hasFemaleOnly) return true;
  if (targetGender === 'female' && hasMaleOnly && !hasFemaleOnly) return false;
  if (targetGender === 'male' && hasFemaleOnly && !hasMaleOnly) return false;
  if (
    activeGender === 'male' &&
    targetGender === 'female' &&
    /urca deasupra .* fiecare intrare/.test(norm)
  ) {
    return false;
  }
  return true;
}
