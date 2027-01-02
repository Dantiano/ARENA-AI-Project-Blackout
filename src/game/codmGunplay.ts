import type { AttachmentModifiers } from './weaponLoadout';
import type { WeaponId } from './types';

export type CodmWeaponClass = 'assaultRifle' | 'smg' | 'shotgun' | 'sniper' | 'dmr' | 'pistol';
export type CodmHitZone = 'head' | 'chest' | 'stomach' | 'limb';

export interface CodmHitMultipliers {
  head: number;
  chest: number;
  stomach: number;
  limb: number;
}

export interface CodmGunplayProfile {
  weaponClass: CodmWeaponClass;
  adsTimeSec: number;
  adsMoveSpeedMul: number;
  sprintToFireSec: number;
  flinchScale: number;
  hipSpreadMul: number;
  adsSpreadMul: number;
  fireBloomAdd: number;
  fireBloomRecovery: number;
  hitMultipliers: CodmHitMultipliers;
}

const AR: CodmGunplayProfile = {
  weaponClass: 'assaultRifle',
  adsTimeSec: 0.26,
  adsMoveSpeedMul: 0.62,
  sprintToFireSec: 0.21,
  flinchScale: 1,
  hipSpreadMul: 1,
  adsSpreadMul: 0.9,
  fireBloomAdd: 0.4,
  fireBloomRecovery: 3.1,
  hitMultipliers: { head: 1.4, chest: 1.1, stomach: 1, limb: 0.9 },
};

const SMG: CodmGunplayProfile = {
  weaponClass: 'smg',
  adsTimeSec: 0.19,
  adsMoveSpeedMul: 0.72,
  sprintToFireSec: 0.16,
  flinchScale: 0.9,
  hipSpreadMul: 0.92,
  adsSpreadMul: 1,
  fireBloomAdd: 0.32,
  fireBloomRecovery: 3.6,
  hitMultipliers: { head: 1.25, chest: 1.05, stomach: 1, limb: 0.9 },
};

const SHOTGUN: CodmGunplayProfile = {
  weaponClass: 'shotgun',
  adsTimeSec: 0.28,
  adsMoveSpeedMul: 0.66,
  sprintToFireSec: 0.24,
  flinchScale: 1.2,
  hipSpreadMul: 0.95,
  adsSpreadMul: 0.8,
  fireBloomAdd: 0.8,
  fireBloomRecovery: 2.2,
  hitMultipliers: { head: 1.2, chest: 1.1, stomach: 1, limb: 0.85 },
};

const PISTOL: CodmGunplayProfile = {
  weaponClass: 'pistol',
  adsTimeSec: 0.2,
  adsMoveSpeedMul: 0.74,
  sprintToFireSec: 0.14,
  flinchScale: 1.05,
  hipSpreadMul: 0.98,
  adsSpreadMul: 0.92,
  fireBloomAdd: 0.48,
  fireBloomRecovery: 3.2,
  hitMultipliers: { head: 1.35, chest: 1.05, stomach: 1, limb: 0.9 },
};

const DMR: CodmGunplayProfile = {
  weaponClass: 'dmr',
  adsTimeSec: 0.34,
  adsMoveSpeedMul: 0.56,
  sprintToFireSec: 0.26,
  flinchScale: 1.15,
  hipSpreadMul: 1.05,
  adsSpreadMul: 0.8,
  fireBloomAdd: 0.35,
  fireBloomRecovery: 2.8,
  hitMultipliers: { head: 1.9, chest: 1.2, stomach: 1, limb: 0.9 },
};

const SNIPER: CodmGunplayProfile = {
  weaponClass: 'sniper',
  adsTimeSec: 0.48,
  adsMoveSpeedMul: 0.48,
  sprintToFireSec: 0.32,
  flinchScale: 1.3,
  hipSpreadMul: 1.1,
  adsSpreadMul: 0.7,
  fireBloomAdd: 0,
  fireBloomRecovery: 2.4,
  hitMultipliers: { head: 2.5, chest: 1.25, stomach: 1, limb: 0.85 },
};

export const CODM_GUNPLAY_PROFILES: Record<WeaponId, CodmGunplayProfile> = {
  'mk18-blackout': AR,
  'm9-blackout': PISTOL,
  'mp5-tactical': SMG,
  'm870-breacher': SHOTGUN,
  'l96-ghost': SNIPER,
  'akr-74': { ...AR, adsTimeSec: 0.285, adsSpreadMul: 1, fireBloomAdd: 0.46, fireBloomRecovery: 2.8, flinchScale: 1.1 },
  'vector-9': { ...SMG, adsTimeSec: 0.195, fireBloomAdd: 0.28, fireBloomRecovery: 3.8 },
  'breach-12': { ...SHOTGUN, adsTimeSec: 0.26 },
  'longbow-dmr': DMR,
  'judge-357': { ...PISTOL, adsTimeSec: 0.235, flinchScale: 1.15 },
};

export function getCodmGunplayProfile(weaponId: WeaponId): CodmGunplayProfile {
  return CODM_GUNPLAY_PROFILES[weaponId];
}

export function getAdsTimeSec(weaponId: WeaponId, modifiers: Partial<AttachmentModifiers> = {}): number {
  const mobility = modifiers.mobilityMul ?? 1;
  return getCodmGunplayProfile(weaponId).adsTimeSec / Math.max(0.5, mobility);
}

export function getAdsDampRate(weaponId: WeaponId, modifiers: Partial<AttachmentModifiers> = {}): number {
  return Math.min(30, Math.max(8, Math.log(100) / getAdsTimeSec(weaponId, modifiers)));
}

export function getSprintToFireSec(weaponId: WeaponId, modifiers: Partial<AttachmentModifiers> = {}): number {
  const mobility = modifiers.mobilityMul ?? 1;
  return getCodmGunplayProfile(weaponId).sprintToFireSec / Math.max(0.5, mobility);
}

export interface CodmSpreadContext {
  aiming?: boolean;
  moving?: boolean;
  sprinting?: boolean;
  sliding?: boolean;
  crouching?: boolean;
  prone?: boolean;
  recoilBloom?: number;
}

export function computeCodmSpreadDeg(
  baseHipDeg: number,
  baseAdsDeg: number,
  profile: CodmGunplayProfile,
  context: CodmSpreadContext = {},
  modifiers: Partial<AttachmentModifiers> = {},
): number {
  const aiming = context.aiming ?? false;
  const bloom = Math.max(0, context.recoilBloom ?? 0);
  const rawAccuracy = Math.max(0.1, modifiers.accuracyMul ?? 1);
  const accuracy = rawAccuracy <= 1 ? rawAccuracy : 1 / rawAccuracy;

  let movementMul = 1;
  if (context.sliding) movementMul = 1.75;
  else if (context.sprinting) movementMul = 1.55;
  else if (context.moving) movementMul = 1.18;

  let stanceMul = 1;
  if (context.prone) stanceMul = 0.65;
  else if (context.crouching) stanceMul = 0.78;

  const base = aiming ? baseAdsDeg * profile.adsSpreadMul : baseHipDeg * profile.hipSpreadMul;
  const bloomMul = aiming ? 0.38 : 0.9;
  return (base * movementMul * stanceMul + bloom * bloomMul) * accuracy;
}

export function resolveCodmHitZone(pointY: number, minY: number, maxY: number): CodmHitZone {
  const height = Math.max(0.001, maxY - minY);
  const normalized = Math.min(1, Math.max(0, (pointY - minY) / height));
  if (normalized >= 0.78) return 'head';
  if (normalized >= 0.58) return 'chest';
  if (normalized >= 0.34) return 'stomach';
  return 'limb';
}

export function applyCodmHitZoneDamage(damage: number, zone: CodmHitZone, profile: CodmGunplayProfile): number {
  return Math.round(damage * profile.hitMultipliers[zone]);
}

export function getCodmHitZoneLabel(zone: CodmHitZone): string {
  if (zone === 'head') return 'Cabeça';
  if (zone === 'chest') return 'Peito';
  if (zone === 'stomach') return 'Estômago';
  return 'Membro';
}
