import {BODY_ZONE_MAP} from './bodyMapZones';
import {IntensityLevel, PartnerBodyMap} from '../types';

export type MassageTypeId =
  | 'relaxant'
  | 'senzual'
  | 'tachinare'
  | 'happy-ending'
  | 'ochi-legati'
  | 'simultan';

export type MassageDurationMinutes = 10 | 20 | 30 | 60;

export interface MassageTypeMeta {
  id: MassageTypeId;
  name: string;
  subtitle: string;
  musicQuery: string;
}

export const MASSAGE_TYPES: MassageTypeMeta[] = [
  {
    id: 'relaxant',
    name: 'Masaj relaxant',
    subtitle: 'Eliberare musculară profundă, ritm lent și căldură.',
    musicQuery: 'relaxing spa sensual massage music ambient',
  },
  {
    id: 'senzual',
    name: 'Masaj senzual',
    subtitle: 'Ulei cald pe tot corpul, mișcări fluide și apropiere intimă.',
    musicQuery: 'sensual slow r&b intimate massage playlist',
  },
  {
    id: 'tachinare',
    name: 'Tachinare & preludiu',
    subtitle: 'Atingeri la limită, ocolire intenționată și acumulare de dorință.',
    musicQuery: 'dark sensual slow jams foreplay music',
  },
  {
    id: 'happy-ending',
    name: 'Masaj cu „Happy Ending”',
    subtitle: 'De la detensionare completă până la un final manual sau oral intens.',
    musicQuery: 'slow seductive bedroom beats ambient',
  },
  {
    id: 'ochi-legati',
    name: 'Masaj cu ochii legați',
    subtitle: 'Privare vizuală, texturi surpriză (pene, gheață, mâini calde).',
    musicQuery: 'hypnotic deep chillout sensual ambient',
  },
  {
    id: 'simultan',
    name: 'Masaj în doi (simultan)',
    subtitle: 'Vă masați reciproc în același timp sau alternați la fiecare 2 minute.',
    musicQuery: 'intimate acoustic chill romantic night',
  },
];

export interface MassageStage {
  id: string;
  title: string;
  zoneLabel: string;
  mappedZoneIds: string[];
  technique: string;
  instruction: string;
  durationSeconds: number;
  isPreferredZone?: boolean;
  preferredTouches?: string[];
  partnerNote?: string;
  isGentleAvoidApproach?: boolean;
  avoidAlternativeTip?: string;
}

export interface MassageSafetyTip {
  title: string;
  detail: string;
}

export const LEVEL_4_5_SAFETY_TIPS: MassageSafetyTip[] = [
  {
    title: 'Ulei vs. Prezervative din latex',
    detail:
      'Uleiurile naturale sau de masaj (migdale, cocos, baby oil) degradează latexul în câteva secunde și pot rupe prezervativul! Dacă treceți la penetrare cu prezervativ, ștergeți uleiul și folosiți doar lubrifiant pe bază de apă sau silicon.',
  },
  {
    title: 'Temperatura lumânărilor de masaj',
    detail:
      'Folosește EXCLUSIV lumânări speciale de masaj (din unt de shea/soia cu punct mic de topire), NU ceară normală de parafină. Testează întotdeauna primele picături pe încheietura mâinii tale înainte de a le turna pe partener.',
  },
  {
    title: 'Igienă înainte de atingeri intime',
    detail:
      'Un duș cald înainte de masaj pregătește pielea și relaxează mușchii. Nu folosi uleiuri parfumate sau cu mentol/scorțișoară direct pe mucoasele intime (clitoris, gland, zonă anală) — pot provoca usturime.',
  },
  {
    title: 'Explorare anală în siguranță (nivel 4–5)',
    detail:
      'Dacă masajul include zona anală: porniți lent din exterior pe fese, folosiți lubrifiant dedicat (nu doar ulei simplu dacă folosiți jucării din silicon sau prezervativ), respirați adânc și opriți imediat la orice disconfort.',
  },
];

interface RawStageTemplate {
  id: string;
  title: string;
  zoneLabel: string;
  mappedZoneIds: string[];
  weight: number;
  techniqueByIntensity: (lvl: IntensityLevel) => string;
  instructionByTypeAndIntensity: (
    type: MassageTypeId,
    lvl: IntensityLevel,
    giver: string,
    receiver: string
  ) => string;
}

const BASE_STAGE_TEMPLATES: RawStageTemplate[] = [
  {
    id: 'prep',
    title: 'Pregătire & atmosferă',
    zoneLabel: 'Atmosferă, ulei & temperatură',
    mappedZoneIds: [],
    weight: 0.9,
    techniqueByIntensity: () => 'Încălzire ulei în palme & respirație sincronizată',
    instructionByTypeAndIntensity: (type, _lvl, giver, receiver) => {
      if (type === 'ochi-legati') {
        return `${giver}, stinge luminile tari, încălzește uleiul în palme până devine plăcut și pune-i o eșarfă moale pe ochi lui ${receiver}. Respiră adânc lângă el ca să se relaxeze.`;
      }
      if (type === 'simultan') {
        return `Așezați-vă față în față sau lateral pe pat, încălziți uleiul în palme amândoi și stabiliți parola de oprire și ritmul comun.`;
      }
      return `${giver}, pregătește camera cu lumină caldă, încălzește bine uleiul între palme și așază-l comod pe ${receiver}. Începe cu 3 respirații lente cu palmele calde pe spate.`;
    },
  },
  {
    id: 'face-neck',
    title: 'Față, scalp, gât & umeri',
    zoneLabel: 'Față, ceafă, gât & umeri',
    mappedZoneIds: ['fata-urechi', 'ceafa-par', 'gat-clavicula', 'spate-sus'],
    weight: 1.2,
    techniqueByIntensity: (lvl) =>
      lvl <= 2
        ? 'Mângâieri ușoare cu vârful degetelor și frământare blândă'
        : lvl === 3
          ? 'Frământare pe umeri + sărutări calde pe gât și urechi'
          : 'Presiune fermă pe trapez alternată cu respirație caldă și mușcături ușoare',
    instructionByTypeAndIntensity: (type, lvl, giver, receiver) =>
      type === 'tachinare'
        ? `${giver}, masează tâmplele și umerii lui ${receiver}, apoi coboară cu buzele la 1 mm de gât fără să îl atingi cu mâinile.`
        : `${giver}, detensionează mușchii umerilor și ai cefei lui ${receiver} cu mișcări circulare${lvl >= 3 ? ', combinând cu sărutări lente pe lateralele gâtului' : ''}.`,
  },
  {
    id: 'back',
    title: 'Spate complet & zona lombară',
    zoneLabel: 'Spate superior & zona lombară',
    mappedZoneIds: ['spate-sus', 'spate-jos'],
    weight: 1.5,
    techniqueByIntensity: (lvl) =>
      lvl <= 2
        ? 'Alunecări lungi de sus în jos cu toată palma'
        : lvl === 3
          ? 'Frământare ritmică pe mușchii paravertebrali + coate blânde'
          : 'Presiune adâncă pe lombari alternată cu mângâieri electrizante pe șira spinării',
    instructionByTypeAndIntensity: (type, lvl, giver, receiver) =>
      type === 'simultan'
        ? `Alternați câte 90 de secunde: fiecare îi masează spatele și zona lombară celuilalt cu alunecări lungi și ulei cald.`
        : `${giver}, folosește toată palma cu ulei din belșug pe spatele lui ${receiver}, urcând ferm pe lângă coloană și coborând ușor doar cu vârfurile degetelor${lvl >= 4 ? ' până la baza feselor' : ''}.`,
  },
  {
    id: 'hands-legs',
    title: 'Brațe, mâini, coapse & picioare',
    zoneLabel: 'Mâini, picioare & interiorul coapselor',
    mappedZoneIds: ['brate-maini', 'coapse-spate', 'coapse-fata', 'gambe-talpi', 'gambe-spate'],
    weight: 1.3,
    techniqueByIntensity: (lvl) =>
      lvl <= 2
        ? 'Presiune blândă pe tălpi și gambe, mângâieri lungi pe brațe'
        : lvl === 3
          ? 'Alunecări lente de la glezne spre interiorul coapselor'
          : 'Tachinare lentă pe interiorul coapselor cu palmele și buzele',
    instructionByTypeAndIntensity: (type, lvl, giver, receiver) =>
      type === 'tachinare'
        ? `${giver}, urcă dinspre gambele lui ${receiver} spre interiorul coapselor cu atingeri de pană, oprindu-te exact înainte de zona intimă.`
        : `${giver}, masează palmele, tălpile și urcă treptat pe coapsele lui ${receiver}${lvl >= 3 ? ', insistând cu mișcări circulare pe interiorul coapselor' : ''}.`,
  },
  {
    id: 'glutes-hips',
    title: 'Fese, șolduri & zone sensibile',
    zoneLabel: 'Fese, șolduri & spate jos',
    mappedZoneIds: ['fese', 'solduri-talie', 'zona-anala'],
    weight: 1.3,
    techniqueByIntensity: (lvl) =>
      lvl <= 2
        ? 'Mângâieri calde și circulare pe șolduri și fese'
        : lvl === 3
          ? 'Frământare fermă pe fese și deschidere blândă a șoldurilor'
          : 'Frământare profundă, palme ușoare de încălzire și atingere senzuală spre centru',
    instructionByTypeAndIntensity: (type, lvl, giver, receiver) =>
      type === 'relaxant'
        ? `${giver}, relaxează mușchii șoldurilor și ai feselor lui ${receiver} cu presiune constantă și caldă a palmelor.`
        : `${giver}, frământă ferm fesele și șoldurile lui ${receiver}${lvl >= 4 ? ', alternând uleiul cald cu săruturi umede pe curbura feselor' : ''}.`,
  },
  {
    id: 'front-sensual',
    title: 'Piept, abdomen & masaj senzual complet',
    zoneLabel: 'Piept, abdomen & corp pe corp',
    mappedZoneIds: ['piept-sfarcuri', 'abdomen'],
    weight: 1.3,
    techniqueByIntensity: (lvl) =>
      lvl <= 2
        ? 'Mișcări circulare lente pe piept și abdomen'
        : lvl === 3
          ? 'Tachinare în jurul sfârcurilor și sărutări pe abdomenul inferior'
          : 'Alunecare corp pe corp cu ulei cald de la piept până la șolduri',
    instructionByTypeAndIntensity: (_type, lvl, giver, receiver) =>
      `${giver}, întoarce-l pe ${receiver} pe spate. Masează pieptul și abdomenul cu ulei cald${lvl >= 4 ? ', apoi alunecă cu propriul corp uns peste trunchiul lui' : ', ocolind cu mișcări circulare zona de sub buric'}.`,
  },
  {
    id: 'finale',
    title: 'Etapa finală — de la ușor la intens',
    zoneLabel: 'Zonă intimă & final ales împreună',
    mappedZoneIds: ['zona-intima'],
    weight: 1.4,
    techniqueByIntensity: (lvl) =>
      lvl <= 2
        ? 'Sărutări lungi și apropiere blândă, fără grabă'
        : lvl === 3
          ? 'Stimulare manuală cu ulei/lubrifiant și tachinare ritmată'
          : 'Stimulare intensă manuală/orală sau trecere spre sex',
    instructionByTypeAndIntensity: (type, lvl, giver, receiver) => {
      if (type === 'relaxant') {
        return `${giver}, încheie cu mângâieri lungi pe tot corpul lui ${receiver} fără presiune și o îmbrățișare caldă.`;
      }
      if (type === 'happy-ending') {
        return `${giver}, coboară cu mult lubrifiant potrivit (apă/silicon dacă treceți la prezervativ) și oferă-i lui ${receiver} o stimulare manuală sau orală progresivă până la orgasm.`;
      }
      if (type === 'tachinare') {
        return `${giver}, ține-l pe ${receiver} la limită 2 minute cu atingeri rapide și opriri scurte, apoi decideți împreună dacă continuați.`;
      }
      return `${giver}, ridică intensitatea la nivelul ${lvl}/5 pe zonele preferate ale lui ${receiver} și lăsați momentul să curgă natural.`;
    },
  },
];

export interface BuiltMassagePlan {
  stages: MassageStage[];
  totalSeconds: number;
  avoidZonesFound: Array<{
    zoneId: string;
    label: string;
    alternative: string;
  }>;
  bodyMapIntegrated: boolean;
}

export function buildMassagePlan(options: {
  type: MassageTypeId;
  durationMinutes: MassageDurationMinutes;
  intensity: IntensityLevel;
  giverName: string;
  receiverName: string;
  receiverBodyMap?: PartnerBodyMap;
  includeGentleAvoidStages: boolean;
}): BuiltMassagePlan {
  const {
    type,
    durationMinutes,
    intensity,
    giverName,
    receiverName,
    receiverBodyMap,
    includeGentleAvoidStages,
  } = options;

  const totalTargetSeconds = durationMinutes * 60;
  const hasBodyMap = Boolean(
    receiverBodyMap && Object.keys(receiverBodyMap.zones).length > 0
  );

  // Collect any "evit" zones marked by receiver
  const avoidZonesFound: Array<{
    zoneId: string;
    label: string;
    alternative: string;
  }> = [];

  if (receiverBodyMap) {
    for (const [zId, marking] of Object.entries(receiverBodyMap.zones)) {
      if (marking.rating === 'evit') {
        const def = BODY_ZONE_MAP[zId];
        if (def) {
          avoidZonesFound.push({
            zoneId: zId,
            label: def.label,
            alternative: def.suggestedAvoidAlternative,
          });
        }
      }
    }
  }

  // Filter templates by massage type
  const templates = BASE_STAGE_TEMPLATES.filter((t) => {
    if (type === 'relaxant' && t.id === 'finale' && intensity <= 2) {
      return false;
    }
    return true;
  });

  // Compute dynamic weights using Body Map
  const weighted = templates.map((tpl) => {
    let weight = tpl.weight;
    let isPreferred = false;
    const preferredTouches = new Set<string>();
    const notes: string[] = [];
    let hasAvoidInsideStage = false;
    const avoidTips: string[] = [];

    if (receiverBodyMap) {
      let adorCount = 0;
      let placeCount = 0;
      let allAvoid = tpl.mappedZoneIds.length > 0;

      for (const zId of tpl.mappedZoneIds) {
        const marking = receiverBodyMap.zones[zId];
        if (!marking || marking.rating !== 'evit') {
          allAvoid = false;
        }
        if (!marking) continue;

        if (marking.rating === 'ador') {
          adorCount++;
          isPreferred = true;
          marking.touches.forEach((t) => preferredTouches.add(t));
          if (marking.note) notes.push(`${BODY_ZONE_MAP[zId]?.label}: „${marking.note}”`);
        } else if (marking.rating === 'place') {
          placeCount++;
          isPreferred = true;
          marking.touches.forEach((t) => preferredTouches.add(t));
          if (marking.note) notes.push(`${BODY_ZONE_MAP[zId]?.label}: „${marking.note}”`);
        } else if (marking.rating === 'evit') {
          hasAvoidInsideStage = true;
          const def = BODY_ZONE_MAP[zId];
          if (def) {
            avoidTips.push(`${def.label}: ${def.suggestedAvoidAlternative}`);
          }
        }
      }

      if (adorCount > 0) {
        weight *= 1.55;
      } else if (placeCount > 0) {
        weight *= 1.25;
      } else if (allAvoid && !includeGentleAvoidStages) {
        weight *= 0.4;
      }
    }

    return {
      tpl,
      weight,
      isPreferred,
      preferredTouches: Array.from(preferredTouches),
      partnerNote: notes.join(' · '),
      hasAvoidInsideStage,
      avoidAlternativeTip: avoidTips.join(' '),
    };
  });

  const sumWeights = weighted.reduce((acc, item) => acc + item.weight, 0);

  let allocated = 0;
  const stages: MassageStage[] = weighted.map((item, index) => {
    const isLast = index === weighted.length - 1;
    const secs = isLast
      ? Math.max(45, totalTargetSeconds - allocated)
      : Math.max(45, Math.round(((item.weight / sumWeights) * totalTargetSeconds) / 15) * 15);
    if (!isLast) allocated += secs;

    let extraInstruction = '';
    if (item.hasAvoidInsideStage) {
      extraInstruction = includeGentleAvoidStages
        ? ` 💡 Zonă sensibilă („Nu, evit”): ${item.avoidAlternativeTip}`
        : ` ⚠️ Ocolește sub-zona marcată „Nu, evit” de ${receiverName} și concentrează-te doar pe zonele sigure de lângă ea.`;
    }

    return {
      id: item.tpl.id,
      title: item.tpl.title,
      zoneLabel: item.tpl.zoneLabel,
      mappedZoneIds: item.tpl.mappedZoneIds,
      technique: item.tpl.techniqueByIntensity(intensity),
      instruction:
        item.tpl.instructionByTypeAndIntensity(
          type,
          intensity,
          giverName,
          receiverName
        ) + extraInstruction,
      durationSeconds: secs,
      isPreferredZone: item.isPreferred,
      preferredTouches: item.preferredTouches,
      partnerNote: item.partnerNote || undefined,
      isGentleAvoidApproach: item.hasAvoidInsideStage && includeGentleAvoidStages,
      avoidAlternativeTip: item.avoidAlternativeTip || undefined,
    };
  });

  return {
    stages,
    totalSeconds: stages.reduce((acc, s) => acc + s.durationSeconds, 0),
    avoidZonesFound,
    bodyMapIntegrated: hasBodyMap,
  };
}
