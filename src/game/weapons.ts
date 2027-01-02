import type { TargetRuntime, TargetSpec, WeaponId, WeaponInstanceState, WeaponSpec, WeaponSummary } from './types';
import { CODM_GUNPLAY_PROFILES, computeCodmSpreadDeg, type CodmSpreadContext } from './codmGunplay';
import { NO_MODIFIERS, type AttachmentModifiers } from './weaponLoadout';

/** Past the magazine seat the player can cancel the rack/settle animation, but keeps the new mag. */
const RELOAD_COMMIT_PROGRESS = 0.62;

/**
 * FASE 02-ready declarative weapon registry.
 * Replace procedural viewmodels in `models.ts` with GLB assets matching `viewmodelAssetSlot`
 * without altering physics, controls, or HUD contracts.
 */
export const WEAPON_SPECS: Record<WeaponId, WeaponSpec> = {
  'mk18-blackout': {
    id: 'mk18-blackout',
    slot: 1,
    name: 'MK18 Tática',
    shortName: 'MK18',
    role: 'Carabina · Automática',
    caliber: '5.56mm',
    fireMode: 'auto',
    damage: 34,
    fireRateRpm: 680,
    magazineSize: 30,
    reserveMax: 150,
    reloadTimeSec: 1.75,
    equipTimeSec: 0.35,
    rangeMeters: 120,
    spreadHipDeg: 1.5,
    spreadAdsDeg: 0.28,
    recoilPitchDeg: 1.05,
    recoilYawDeg: 0.42,
    adsFov: 54,
    moveSpeedMult: 0.96,
    viewmodelAssetSlot: 'assets/weapons/mk18_blackout.glb',
    muzzleLocalOffset: { x: 0.0, y: 0.04, z: -0.68 },
  },
  'm9-blackout': {
    id: 'm9-blackout',
    slot: 2,
    name: 'CORP-9 Pistola',
    shortName: 'CORP-9',
    role: 'Pistola · Semi-automática',
    caliber: '9mm',
    fireMode: 'semi',
    damage: 42,
    fireRateRpm: 390,
    magazineSize: 15,
    reserveMax: 90,
    reloadTimeSec: 1.25,
    equipTimeSec: 0.24,
    rangeMeters: 80,
    spreadHipDeg: 1.1,
    spreadAdsDeg: 0.35,
    recoilPitchDeg: 1.35,
    recoilYawDeg: 0.3,
    adsFov: 62,
    moveSpeedMult: 1.04,
    viewmodelAssetSlot: 'assets/weapons/corp9_pistol.glb',
    muzzleLocalOffset: { x: 0.0, y: 0.055, z: -0.34 },
  },
  'mp5-tactical': {
    id: 'mp5-tactical',
    slot: 3,
    name: 'MP5-SD Submetralhadora',
    shortName: 'MP5',
    role: 'SMG · Automática',
    caliber: '9mm',
    fireMode: 'auto',
    damage: 24,
    fireRateRpm: 840,
    magazineSize: 30,
    reserveMax: 180,
    reloadTimeSec: 1.5,
    equipTimeSec: 0.28,
    rangeMeters: 70,
    spreadHipDeg: 2.0,
    spreadAdsDeg: 0.48,
    recoilPitchDeg: 0.72,
    recoilYawDeg: 0.56,
    adsFov: 58,
    moveSpeedMult: 1.08,
    viewmodelAssetSlot: 'assets/weapons/mp5_tactical.glb',
    muzzleLocalOffset: { x: 0.0, y: 0.04, z: -0.52 },
  },
  'm870-breacher': {
    id: 'm870-breacher',
    slot: 4,
    name: 'M870 Pump Tática',
    shortName: 'M870',
    role: 'Escopeta · Pump',
    caliber: '12GA',
    fireMode: 'semi',
    pellets: 7,
    damage: 16,
    fireRateRpm: 82,
    magazineSize: 6,
    reserveMax: 36,
    reloadTimeSec: 2.05,
    equipTimeSec: 0.38,
    rangeMeters: 42,
    spreadHipDeg: 5.2,
    spreadAdsDeg: 3.1,
    recoilPitchDeg: 3.6,
    recoilYawDeg: 1.05,
    adsFov: 60,
    moveSpeedMult: 0.94,
    viewmodelAssetSlot: 'assets/weapons/m870_breacher.glb',
    muzzleLocalOffset: { x: 0.0, y: 0.04, z: -0.68 },
  },
  'l96-ghost': {
    id: 'l96-ghost',
    slot: 5,
    name: 'L96A1 Ghost Sniper',
    shortName: 'L96',
    role: 'Sniper · Ferrolho',
    caliber: '.338',
    fireMode: 'semi',
    damage: 125,
    fireRateRpm: 46,
    magazineSize: 5,
    reserveMax: 30,
    reloadTimeSec: 2.35,
    equipTimeSec: 0.45,
    rangeMeters: 200,
    spreadHipDeg: 4.5,
    spreadAdsDeg: 0.04,
    recoilPitchDeg: 2.9,
    recoilYawDeg: 0.55,
    adsFov: 26,
    moveSpeedMult: 0.88,
    viewmodelAssetSlot: 'assets/weapons/l96_ghost.glb',
    muzzleLocalOffset: { x: 0.0, y: 0.03, z: -0.92 },
  },
  'akr-74': {
  id: 'akr-74',
  slot: 6,
  name: 'AKR-74 Rifle de Assalto',
  shortName: 'AKR-74',
  role: 'Rifle · Automático',
  caliber: '5.45mm',
  fireMode: 'auto',
  damage: 38,
  fireRateRpm: 600,
  magazineSize: 30,
  reserveMax: 120,
  reloadTimeSec: 2.0,
  equipTimeSec: 0.4,
  rangeMeters: 130,
  spreadHipDeg: 1.9,
  spreadAdsDeg: 0.34,
  recoilPitchDeg: 1.6,
  recoilYawDeg: 0.7,
  adsFov: 52,
  moveSpeedMult: 0.93,
  viewmodelAssetSlot: 'assets/weapons/akr74_rifle.glb',
  muzzleLocalOffset: { x: 0.0, y: 0.04, z: -0.72 },
  },
  'vector-9': {
  id: 'vector-9',
  slot: 7,
  name: 'Vector-9 Submetralhadora',
  shortName: 'Vector-9',
  role: 'SMG · Automática',
  caliber: '.45 ACP',
  fireMode: 'auto',
  damage: 19,
  fireRateRpm: 1140,
  magazineSize: 32,
  reserveMax: 192,
  reloadTimeSec: 1.45,
  equipTimeSec: 0.26,
  rangeMeters: 62,
  spreadHipDeg: 2.4,
  spreadAdsDeg: 0.55,
  recoilPitchDeg: 0.6,
  recoilYawDeg: 0.62,
  adsFov: 60,
  moveSpeedMult: 1.1,
  viewmodelAssetSlot: 'assets/weapons/vector9_smg.glb',
  muzzleLocalOffset: { x: 0.0, y: 0.04, z: -0.48 },
  },
  'breach-12': {
  id: 'breach-12',
  slot: 8,
  name: 'Breach-12 Semiautomática',
  shortName: 'Breach-12',
  role: 'Escopeta · Semiautomática',
  caliber: '12GA',
  fireMode: 'semi',
  pellets: 8,
  damage: 14,
  fireRateRpm: 150,
  magazineSize: 8,
  reserveMax: 40,
  reloadTimeSec: 2.3,
  equipTimeSec: 0.36,
  rangeMeters: 38,
  spreadHipDeg: 5.8,
  spreadAdsDeg: 3.6,
  recoilPitchDeg: 3.2,
  recoilYawDeg: 0.9,
  adsFov: 62,
  moveSpeedMult: 0.98,
  viewmodelAssetSlot: 'assets/weapons/breach12_shotgun.glb',
  muzzleLocalOffset: { x: 0.0, y: 0.04, z: -0.62 },
  },
  'longbow-dmr': {
  id: 'longbow-dmr',
  slot: 9,
  name: 'Longbow DMR',
  shortName: 'Longbow',
  role: 'DMR · Semiautomático',
  caliber: '7.62mm',
  fireMode: 'semi',
  damage: 88,
  fireRateRpm: 190,
  magazineSize: 12,
  reserveMax: 60,
  reloadTimeSec: 2.1,
  equipTimeSec: 0.42,
  rangeMeters: 160,
  spreadHipDeg: 2.6,
  spreadAdsDeg: 0.12,
  recoilPitchDeg: 2.2,
  recoilYawDeg: 0.5,
  adsFov: 38,
  moveSpeedMult: 0.95,
  viewmodelAssetSlot: 'assets/weapons/longbow_dmr.glb',
  muzzleLocalOffset: { x: 0.0, y: 0.03, z: -0.78 },
  },
  'judge-357': {
  id: 'judge-357',
  slot: 10,
  name: 'Judge-357 Revólver',
  shortName: 'Judge-357',
  role: 'Pistola · Revólver',
  caliber: '.357 Mag',
  fireMode: 'semi',
  damage: 66,
  fireRateRpm: 150,
  magazineSize: 6,
  reserveMax: 42,
  reloadTimeSec: 1.9,
  equipTimeSec: 0.3,
  rangeMeters: 70,
  spreadHipDeg: 1.3,
  spreadAdsDeg: 0.3,
  recoilPitchDeg: 2.4,
  recoilYawDeg: 0.5,
  adsFov: 60,
  moveSpeedMult: 1.02,
  viewmodelAssetSlot: 'assets/weapons/judge357_revolver.glb',
  muzzleLocalOffset: { x: 0.0, y: 0.05, z: -0.3 },
  },
};

export const WEAPON_ORDER: readonly WeaponId[] = [
  'mk18-blackout',
  'm9-blackout',
  'mp5-tactical',
  'm870-breacher',
  'l96-ghost',
  'akr-74',
  'vector-9',
  'breach-12',
  'longbow-dmr',
  'judge-357',
];

function initWeaponState(id: WeaponId): WeaponInstanceState {
  const spec = WEAPON_SPECS[id];
  return {
    id,
    ammoInMag: spec.magazineSize,
    reserveAmmo: spec.reserveMax,
    cooldownTimer: 0,
    reloadTimer: 0,
    reloadDurationSec: 0,
    equipTimer: 0,
    recoilBloom: 0,
  };
}

export function createWeaponInventory(): Record<WeaponId, WeaponInstanceState> {
  return {
    'mk18-blackout': initWeaponState('mk18-blackout'),
    'm9-blackout': initWeaponState('m9-blackout'),
    'mp5-tactical': initWeaponState('mp5-tactical'),
    'm870-breacher': initWeaponState('m870-breacher'),
    'l96-ghost': initWeaponState('l96-ghost'),
    'akr-74': initWeaponState('akr-74'),
    'vector-9': initWeaponState('vector-9'),
    'breach-12': initWeaponState('breach-12'),
    'longbow-dmr': initWeaponState('longbow-dmr'),
    'judge-357': initWeaponState('judge-357'),
  };
}

export interface WeaponStepResult {
  reloadFinished: boolean;
}

export function stepWeapon(
  state: WeaponInstanceState,
  dt: number,
  modifiers: AttachmentModifiers = NO_MODIFIERS,
): WeaponStepResult {
  const spec = WEAPON_SPECS[state.id];
  const safeDt = Math.max(0, dt);
  const reloadTimeSec = getReloadTimeSec(state.id, modifiers);

  state.cooldownTimer = Math.max(0, state.cooldownTimer - safeDt);
  state.equipTimer = Math.max(0, state.equipTimer - safeDt);
  state.recoilBloom = Math.max(0, state.recoilBloom - safeDt * CODM_GUNPLAY_PROFILES[state.id].fireBloomRecovery);

  if (state.reloadTimer > 0) {
    state.reloadTimer = Math.max(0, state.reloadTimer - safeDt);
    if (state.reloadTimer === 0) {
      transferReloadAmmo(state);
      state.reloadDurationSec = 0;
      return { reloadFinished: true };
    }
  }

  return { reloadFinished: false };
}

export function getReloadTimeSec(weaponId: WeaponId, modifiers: AttachmentModifiers = NO_MODIFIERS): number {
  const safeMobility = Math.max(0.1, modifiers.mobilityMul);
  return WEAPON_SPECS[weaponId].reloadTimeSec / safeMobility;
}

export function startReload(
  state: WeaponInstanceState,
  modifiers: AttachmentModifiers = NO_MODIFIERS,
): boolean {
  const spec = WEAPON_SPECS[state.id];
  if (state.reloadTimer > 0) return false;
  if (state.equipTimer > 0) return false;
  if (state.ammoInMag >= spec.magazineSize) return false;
  if (state.reserveAmmo <= 0) return false;
  const duration = getReloadTimeSec(state.id, modifiers);
  state.reloadTimer = duration;
  state.reloadDurationSec = duration;
  return true;
}

function transferReloadAmmo(state: WeaponInstanceState): void {
  const spec = WEAPON_SPECS[state.id];
  const needed = spec.magazineSize - state.ammoInMag;
  const transfer = Math.min(needed, state.reserveAmmo);
  state.ammoInMag += transfer;
  state.reserveAmmo -= transfer;
}

export function cancelReload(state: WeaponInstanceState): boolean {
  if (state.reloadTimer <= 0) return false;
  const duration = state.reloadDurationSec > 0
    ? state.reloadDurationSec
    : WEAPON_SPECS[state.id].reloadTimeSec;
  const progress = 1 - state.reloadTimer / duration;
  state.reloadTimer = 0;
  state.reloadDurationSec = 0;
  if (progress >= RELOAD_COMMIT_PROGRESS) {
    transferReloadAmmo(state);
    return true;
  }
  return true;
}

export type FireResult =
  | { fired: false; reason: 'empty' | 'reloading' | 'cooldown' | 'equipping' | 'semi_hold' }
  | {
      fired: true;
      damage: number;
      pellets: number;
      range: number;
      spreadDeg: number;
      recoilPitchRad: number;
      recoilYawRad: number;
    };

export function tryFireWeapon(
  state: WeaponInstanceState,
  triggerHeld: boolean,
  triggerJustPressed: boolean,
  aiming: boolean,
  rng: () => number = Math.random,
  modifiers: AttachmentModifiers = NO_MODIFIERS,
  context: CodmSpreadContext = {},
): FireResult {
  const spec = WEAPON_SPECS[state.id];
  const codmProfile = CODM_GUNPLAY_PROFILES[state.id];
  if (spec.fireMode === 'auto' ? !(triggerHeld || triggerJustPressed) : !triggerJustPressed) {
    return { fired: false, reason: 'semi_hold' };
  }
  if (state.equipTimer > 0) return { fired: false, reason: 'equipping' };
  if (state.reloadTimer > 0) return { fired: false, reason: 'reloading' };
  if (state.cooldownTimer > 0) return { fired: false, reason: 'cooldown' };
  if (state.ammoInMag <= 0) return { fired: false, reason: 'empty' };

  state.ammoInMag -= 1;
  state.cooldownTimer = 60 / (spec.fireRateRpm * Math.max(0.1, modifiers.fireRateMul));

  const spreadDeg = computeCodmSpreadDeg(
    spec.spreadHipDeg,
    spec.spreadAdsDeg,
    codmProfile,
    { aiming, recoilBloom: state.recoilBloom, ...context },
    modifiers,
  );
  state.recoilBloom = Math.min(2.4, state.recoilBloom + codmProfile.fireBloomAdd);

  const yawSign = rng() * 2 - 1;
  const recoilPitchRad = (spec.recoilPitchDeg * Math.PI) / (180 * Math.max(0.1, modifiers.controlMul));
  const recoilYawRad = (spec.recoilYawDeg * yawSign * Math.PI) / (180 * Math.max(0.1, modifiers.controlMul));

  return {
    fired: true,
    damage: spec.damage * modifiers.damageMul,
    pellets: spec.pellets ?? 1,
    range: spec.rangeMeters * modifiers.rangeMul,
    spreadDeg,
    recoilPitchRad,
    recoilYawRad,
  };
}

export function switchWeapon(
  inventory: Record<WeaponId, WeaponInstanceState>,
  currentId: WeaponId,
  nextId: WeaponId,
  modifiers: AttachmentModifiers = NO_MODIFIERS,
): WeaponId {
  if (currentId === nextId) return currentId;
  // Cancel any unfinished reload on the stowed weapon
  inventory[currentId].reloadTimer = 0;
  inventory[currentId].reloadDurationSec = 0;
  inventory[currentId].recoilBloom = 0;
  const next = inventory[nextId];
  next.equipTimer = WEAPON_SPECS[nextId].equipTimeSec / Math.max(0.1, modifiers.mobilityMul);
  next.recoilBloom = 0;
  return nextId;
}

export function summarizeWeapon(state: WeaponInstanceState): WeaponSummary {
  const spec = WEAPON_SPECS[state.id];
  const reloading = state.reloadTimer > 0;
  const reloadDuration = state.reloadDurationSec > 0 ? state.reloadDurationSec : spec.reloadTimeSec;
  const reloadProgress = reloading ? 1 - state.reloadTimer / reloadDuration : 0;
  return {
    id: spec.id,
    slot: spec.slot,
    shortName: spec.shortName,
    name: spec.name,
    role: spec.role,
    ammoInMag: state.ammoInMag,
    reserveAmmo: state.reserveAmmo,
    magazineSize: spec.magazineSize,
    reloading,
    reloadProgress,
  };
}

export function createTargetRuntimes(specs: readonly TargetSpec[]): TargetRuntime[] {
  return specs.map((t) => ({
    id: t.id,
    lane: t.lane,
    distanceMeters: t.distanceMeters,
    hp: t.maxHp,
    maxHp: t.maxHp,
    down: false,
    respawnTimer: 0,
    hitFlashTimer: 0,
    tiltAngle: 0,
    collider: {
      id: t.id,
      label: `Alvo ${t.distanceMeters}m`,
      minX: t.x - t.width * 0.5,
      maxX: t.x + t.width * 0.5,
      minY: t.y,
      maxY: t.y + t.height,
      minZ: t.z - t.depth * 0.5,
      maxZ: t.z + t.depth * 0.5,
      surface: 'metal',
    },
  }));
}

export function applyHitToTarget(
  target: TargetRuntime,
  damage: number,
  isHeadshot: boolean,
): { dealt: number; eliminated: boolean } {
  if (target.down) return { dealt: 0, eliminated: false };
  const dealt = Math.round(damage * (isHeadshot ? 1.85 : 1.0));
  target.hp = Math.max(0, target.hp - dealt);
  target.hitFlashTimer = 0.09;
  if (target.hp === 0) {
    target.down = true;
    target.respawnTimer = 3.2;
    return { dealt, eliminated: true };
  }
  return { dealt, eliminated: false };
}

export function stepTargets(targets: TargetRuntime[], dt: number): void {
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    t.hitFlashTimer = Math.max(0, t.hitFlashTimer - dt);
    if (t.down) {
      t.respawnTimer -= dt;
      t.tiltAngle += (Math.PI * 0.48 - t.tiltAngle) * (1 - Math.exp(-12 * dt));
      if (t.respawnTimer <= 0) {
        t.down = false;
        t.hp = t.maxHp;
      }
    } else {
      t.tiltAngle += (0 - t.tiltAngle) * (1 - Math.exp(-9 * dt));
    }
  }
}
