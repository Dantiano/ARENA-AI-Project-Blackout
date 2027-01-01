import type { TargetRuntime, TargetSpec, WeaponId, WeaponInstanceState, WeaponSpec, WeaponSummary } from './types';
import { NO_MODIFIERS, type AttachmentModifiers } from './weaponLoadout';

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
};

export const WEAPON_ORDER: readonly WeaponId[] = [
  'mk18-blackout',
  'm9-blackout',
  'mp5-tactical',
  'm870-breacher',
  'l96-ghost',
];

function initWeaponState(id: WeaponId): WeaponInstanceState {
  const spec = WEAPON_SPECS[id];
  return {
    id,
    ammoInMag: spec.magazineSize,
    reserveAmmo: spec.reserveMax,
    cooldownTimer: 0,
    reloadTimer: 0,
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
  state.recoilBloom = Math.max(0, state.recoilBloom - safeDt * 2.8);

  if (state.reloadTimer > 0) {
    state.reloadTimer = Math.max(0, state.reloadTimer - safeDt);
    if (state.reloadTimer === 0) {
      const needed = spec.magazineSize - state.ammoInMag;
      const transfer = Math.min(needed, state.reserveAmmo);
      state.ammoInMag += transfer;
      state.reserveAmmo -= transfer;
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
  state.reloadTimer = getReloadTimeSec(state.id, modifiers);
  return true;
}

export function cancelReload(state: WeaponInstanceState): boolean {
  if (state.reloadTimer <= 0) return false;
  state.reloadTimer = 0;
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
): FireResult {
  const spec = WEAPON_SPECS[state.id];
  if (spec.fireMode === 'auto' ? !(triggerHeld || triggerJustPressed) : !triggerJustPressed) {
    return { fired: false, reason: 'semi_hold' };
  }
  if (state.equipTimer > 0) return { fired: false, reason: 'equipping' };
  if (state.reloadTimer > 0) return { fired: false, reason: 'reloading' };
  if (state.cooldownTimer > 0) return { fired: false, reason: 'cooldown' };
  if (state.ammoInMag <= 0) return { fired: false, reason: 'empty' };

  state.ammoInMag -= 1;
  state.cooldownTimer = 60 / (spec.fireRateRpm * Math.max(0.1, modifiers.fireRateMul));

  const baseSpread = (aiming ? spec.spreadAdsDeg : spec.spreadHipDeg) * Math.max(0.1, modifiers.accuracyMul);
  const spreadDeg = baseSpread + state.recoilBloom * (aiming ? 0.5 : 1.15);
  state.recoilBloom = Math.min(2.4, state.recoilBloom + 0.42);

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
  inventory[currentId].recoilBloom = 0;
  const next = inventory[nextId];
  next.equipTimer = WEAPON_SPECS[nextId].equipTimeSec / Math.max(0.1, modifiers.mobilityMul);
  next.recoilBloom = 0;
  return nextId;
}

export function summarizeWeapon(state: WeaponInstanceState): WeaponSummary {
  const spec = WEAPON_SPECS[state.id];
  const reloading = state.reloadTimer > 0;
  const reloadProgress = reloading ? 1 - state.reloadTimer / spec.reloadTimeSec : 0;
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
