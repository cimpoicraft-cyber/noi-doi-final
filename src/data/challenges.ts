import {formatGenderedChallengeText, PartnerGender} from '../lib/gender';
import {Challenge} from '../types';
import {CHALLENGES_PART_1} from './challengesPart1';
import {CHALLENGES_PART_2} from './challengesPart2';
import {
  getKamasutraPoseById,
  KAMASUTRA_POSES,
  KamasutraPose,
} from './kamasutra';

const linkedPoseIds = new Set(
  CHALLENGES_PART_1.map((c) => c.kamasutraPoseId).filter(Boolean)
);

const EXTRA_KAMASUTRA_CHALLENGES: Challenge[] = KAMASUTRA_POSES.filter(
  (pose) => !linkedPoseIds.has(pose.id)
).map((pose) => ({
  id: `pz-${pose.id}`,
  category: 'pozitii',
  intensity: pose.intensity,
  title: `Poziția ${pose.name}`,
  description: `${pose.setup} ${pose.interpretationTip}`,
  ruleOrTimer: `${Math.round(pose.durationSeconds / 60)} minute · ${pose.sanskritName}`,
  durationSeconds: pose.durationSeconds,
  kamasutraPoseId: pose.id,
}));

export const PREDEFINED_CHALLENGES: Challenge[] = [
  ...CHALLENGES_PART_1,
  ...EXTRA_KAMASUTRA_CHALLENGES,
  ...CHALLENGES_PART_2,
];

export function formatChallengeText(
  text: string,
  activeName: string,
  targetName: string,
  activeGender?: PartnerGender,
  targetGender?: PartnerGender
): string {
  return formatGenderedChallengeText(
    text,
    activeName,
    targetName,
    activeGender,
    targetGender
  );
}

export function getPoseForChallenge(
  challenge: Challenge
): KamasutraPose | undefined {
  if (challenge.kamasutraPoseId) {
    return getKamasutraPoseById(challenge.kamasutraPoseId);
  }
  if (challenge.id.startsWith('km-')) {
    return getKamasutraPoseById(challenge.id);
  }
  if (challenge.id.startsWith('pz-km-')) {
    return getKamasutraPoseById(challenge.id.slice(3));
  }
  return undefined;
}

export function getRecommendedPoseForChallenge(
  challenge: Challenge
): KamasutraPose {
  const direct = getPoseForChallenge(challenge);
  if (direct) return direct;

  const eligible = KAMASUTRA_POSES.filter(
    (p) => p.intensity <= Math.min(5, challenge.intensity + 1)
  );
  const pool = eligible.length > 0 ? eligible : KAMASUTRA_POSES;
  let hash = 0;
  for (let i = 0; i < challenge.id.length; i++) {
    hash = (hash * 31 + challenge.id.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}
