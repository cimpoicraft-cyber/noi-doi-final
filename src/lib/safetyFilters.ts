import {BODY_ZONES, BODY_ZONE_MAP} from '../data/bodyMapZones';
import {AppState, IntensityLevel} from '../types';
import {getEffectiveMaxIntensity} from './storage';

export interface CoupleSafetyContext {
  effectiveMaxIntensity: IntensityLevel;
  avoidedZoneIds: string[];
  avoidedZoneLabels: string[];
  preferredZoneLabels: string[];
  p1AvoidedZones: string[];
  p2AvoidedZones: string[];
  safeword: string;
}

export function getCoupleSafetyContext(state: AppState): CoupleSafetyContext {
  const effectiveMaxIntensity = Math.min(
    5,
    Math.max(1, getEffectiveMaxIntensity(state))
  ) as IntensityLevel;

  const p1AvoidedZones: string[] = [];
  const p2AvoidedZones: string[] = [];
  const preferredZoneIds = new Set<string>();

  for (const [zoneId, mark] of Object.entries(state.bodyMap.p1.zones || {})) {
    if (mark.rating === 'evit') p1AvoidedZones.push(zoneId);
    if (mark.rating === 'ador') preferredZoneIds.add(zoneId);
  }
  for (const [zoneId, mark] of Object.entries(state.bodyMap.p2.zones || {})) {
    if (mark.rating === 'evit') p2AvoidedZones.push(zoneId);
    if (mark.rating === 'ador') preferredZoneIds.add(zoneId);
  }

  const avoidedZoneIds = Array.from(
    new Set([...p1AvoidedZones, ...p2AvoidedZones])
  );

  const avoidedZoneLabels = avoidedZoneIds.map(
    (id) => BODY_ZONE_MAP[id]?.label || id
  );
  const preferredZoneLabels = Array.from(preferredZoneIds)
    .filter((id) => !avoidedZoneIds.includes(id))
    .map((id) => BODY_ZONE_MAP[id]?.label || id);

  return {
    effectiveMaxIntensity,
    avoidedZoneIds,
    avoidedZoneLabels,
    preferredZoneLabels,
    p1AvoidedZones,
    p2AvoidedZones,
    safeword: state.settings.safeword || 'OPRIRE',
  };
}

export function getSafeZonesForPartner(
  state: AppState,
  receiverSlot: 0 | 1
): {safeZoneLabels: string[]; avoidedLabels: string[]} {
  const partnerMap = receiverSlot === 0 ? state.bodyMap.p1 : state.bodyMap.p2;
  const safeZoneLabels: string[] = [];
  const avoidedLabels: string[] = [];

  for (const z of BODY_ZONES) {
    const rating = partnerMap.zones?.[z.id]?.rating;
    if (rating === 'evit') {
      avoidedLabels.push(z.label);
    } else {
      safeZoneLabels.push(z.label);
    }
  }
  return {safeZoneLabels, avoidedLabels};
}

export function textViolatesAvoidedZones(
  text: string,
  avoidedZoneIds: string[]
): {violates: boolean; matchedLabel?: string} {
  if (!text || avoidedZoneIds.length === 0) return {violates: false};
  const norm = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const zoneKeywords: Record<string, string[]> = {
    'fata-urechi': ['fata', 'urechi', 'obraji', 'maxilar'],
    'gat-clavicula': ['gat', 'clavicula'],
    'piept-sfarcuri': ['sfarcuri', 'sani', 'piept'],
    'brate-maini': ['brate', 'antebrate', 'palme'],
    abdomen: ['abdomen', 'buric', 'stomac'],
    'solduri-talie': ['solduri', 'talie'],
    'zona-intima': ['intima', 'clitoris', 'vulva', 'penis', 'testicule', 'oral', 'penetrare'],
    'coapse-fata': ['coapse'],
    'gambe-talpi': ['talpi', 'picioare', 'gambe'],
    'ceafa-par': ['ceafa', 'par', 'scalp'],
    'spate-sus': ['omoplati', 'umeri', 'spate superior'],
    'spate-jos': ['lombar', 'coloana'],
    fese: ['fese', 'fund', 'palme la fund'],
    'zona-anala': ['anal', 'anala', 'perianal', 'fund'],
    'coapse-spate': ['sub fese', 'coapse posterior'],
    'gambe-spate': ['calcaie', 'genunchi'],
  };

  for (const id of avoidedZoneIds) {
    const keys = zoneKeywords[id] || [];
    for (const kw of keys) {
      if (norm.includes(kw)) {
        return {violates: true, matchedLabel: BODY_ZONE_MAP[id]?.label || id};
      }
    }
  }
  return {violates: false};
}
