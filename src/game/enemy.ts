import type { ColliderBox, Vec3 } from './types';
import { raycastClosestBox } from './physics';

export type EnemyAiState = 'patrol' | 'alert' | 'engage' | 'dead';

export interface Waypoint {
  x: number;
  z: number;
}

export interface EnemySpec {
  id: string;
  waypoints: readonly Waypoint[];
  visionConeDeg: number;
  visionRangeM: number;
  patrolSpeed: number;
  engageRangeM: number;
  reactionDelaySec: number;
  burstSize: number;
  burstCooldownSec: number;
  shotIntervalSec: number;
  spreadDeg: number;
  damage: number;
  maxHp: number;
  respawnDelaySec: number;
}

export interface EnemyRuntime {
  spec: EnemySpec;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  state: EnemyAiState;
  currentWp: number;
  segProgress: number;
  losTimerSec: number;
  burstShotsLeft: number;
  shotTimerSec: number;
  cooldownTimerSec: number;
  deathTimerSec: number;
  respawnTimerSec: number;
  deathYawVel: number;
  deathPitch: number;
  alertedFlashSec: number;
}

export interface EnemyStepInput {
  playerX: number;
  playerZ: number;
  playerAlive: boolean;
  colliders: readonly ColliderBox[];
  eyeHeightM: number;
  dt: number;
}

export type EnemyFireEvent = {
  originX: number;
  originZ: number;
  dirX: number;
  dirZ: number;
  spreadDeg: number;
  damage: number;
};

export interface EnemyStepOutput {
  firedShots: EnemyFireEvent[];
  justDied: boolean;
  justRespawned: boolean;
  stateChanged: boolean;
}

export function createEnemy(spec: EnemySpec): EnemyRuntime {
  const wp = spec.waypoints[0] ?? { x: 0, z: 0 };
  return {
    spec,
    x: wp.x,
    z: wp.z,
    yaw: 0,
    hp: spec.maxHp,
    state: 'patrol',
    currentWp: 0,
    segProgress: 0,
    losTimerSec: 0,
    burstShotsLeft: 0,
    shotTimerSec: 0,
    cooldownTimerSec: 0,
    deathTimerSec: 0,
    respawnTimerSec: 0,
    deathYawVel: 0,
    deathPitch: 0,
    alertedFlashSec: 0,
  };
}

export function createEnemies(specs: readonly EnemySpec[]): EnemyRuntime[] {
  return specs.map(createEnemy);
}

function wrapAngle(a: number): number {
  const twoPi = Math.PI * 2;
  return ((((a + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
}

export function hasLineOfSight(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  colliders: readonly ColliderBox[],
  eyeHeightM: number,
): boolean {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.01) return true;
  const dirX = dx / dist;
  const dirZ = dz / dist;
  const hit = raycastClosestBox(
    { x: fromX, y: eyeHeightM, z: fromZ },
    { x: dirX, y: 0, z: dirZ },
    colliders,
    dist,
  );
  return hit === null || hit.distance >= dist - 0.15;
}

export function canSeePlayer(
  enemy: EnemyRuntime,
  playerX: number,
  playerZ: number,
  colliders: readonly ColliderBox[],
  eyeHeightM: number,
): boolean {
  const dx = playerX - enemy.x;
  const dz = playerZ - enemy.z;
  const dist = Math.hypot(dx, dz);
  if (dist > enemy.spec.visionRangeM) return false;
  if (dist > enemy.spec.engageRangeM * 1.6 && enemy.state === 'engage') return false;
  const targetAngle = Math.atan2(dx, dz);
  const angleDiff = Math.abs(wrapAngle(targetAngle - enemy.yaw));
  const halfCone = (enemy.spec.visionConeDeg * Math.PI) / 180 / 2;
  if (angleDiff > halfCone && dist > 2.0) return false;
  return hasLineOfSight(enemy.x, enemy.z, playerX, playerZ, colliders, eyeHeightM);
}

export function stepEnemy(
  enemy: EnemyRuntime,
  input: EnemyStepInput,
): EnemyStepOutput {
  const out: EnemyStepOutput = {
    firedShots: [],
    justDied: false,
    justRespawned: false,
    stateChanged: false,
  };
  const dt = Math.max(0, input.dt);

  if (enemy.state === 'dead') {
    enemy.deathTimerSec += dt;
    enemy.deathPitch = Math.min(Math.PI / 2, enemy.deathPitch + enemy.deathYawVel * dt);
    enemy.deathYawVel *= Math.exp(-3.5 * dt);
    enemy.respawnTimerSec -= dt;
    if (enemy.respawnTimerSec <= 0) {
      enemy.hp = enemy.spec.maxHp;
      enemy.state = 'patrol';
      enemy.currentWp = 0;
      enemy.segProgress = 0;
      enemy.deathPitch = 0;
      enemy.deathYawVel = 0;
      enemy.losTimerSec = 0;
      enemy.burstShotsLeft = 0;
      enemy.cooldownTimerSec = 0;
      out.justRespawned = true;
      out.stateChanged = true;
    }
    return out;
  }

  enemy.alertedFlashSec = Math.max(0, enemy.alertedFlashSec - dt);
  enemy.cooldownTimerSec = Math.max(0, enemy.cooldownTimerSec - dt);

  const seesPlayer =
    input.playerAlive &&
    canSeePlayer(enemy, input.playerX, input.playerZ, input.colliders, input.eyeHeightM);

  const prevState = enemy.state;
  if (seesPlayer) {
    enemy.losTimerSec += dt;
    if (enemy.losTimerSec >= enemy.spec.reactionDelaySec) {
      if (enemy.state !== 'engage') {
        enemy.state = 'engage';
        enemy.burstShotsLeft = enemy.spec.burstSize;
        enemy.shotTimerSec = 0;
      }
    } else if (enemy.state === 'patrol') {
      enemy.state = 'alert';
      enemy.alertedFlashSec = 0.6;
    }
  } else {
    enemy.losTimerSec = Math.max(0, enemy.losTimerSec - dt * 2);
    if (enemy.state === 'engage' && enemy.losTimerSec <= 0) {
      enemy.state = 'patrol';
    } else if (enemy.state === 'alert' && enemy.losTimerSec <= 0) {
      enemy.state = 'patrol';
    }
  }

  if (enemy.state === 'engage') {
    // Face the player
    const dx = input.playerX - enemy.x;
    const dz = input.playerZ - enemy.z;
    if (dx !== 0 || dz !== 0) {
      enemy.yaw = Math.atan2(dx, dz);
    }
    // Fire bursts
    if (enemy.burstShotsLeft > 0) {
      enemy.shotTimerSec -= dt;
      if (enemy.shotTimerSec <= 0) {
        const dirX = Math.sin(enemy.yaw);
        const dirZ = Math.cos(enemy.yaw);
        out.firedShots.push({
          originX: enemy.x,
          originZ: enemy.z,
          dirX,
          dirZ,
          spreadDeg: enemy.spec.spreadDeg,
          damage: enemy.spec.damage,
        });
        enemy.burstShotsLeft -= 1;
        enemy.shotTimerSec = enemy.spec.shotIntervalSec;
      }
    } else if (enemy.cooldownTimerSec <= 0) {
      enemy.burstShotsLeft = enemy.spec.burstSize;
      enemy.cooldownTimerSec = enemy.spec.burstCooldownSec;
    }
  } else if (enemy.state === 'alert') {
    // Turn toward the last known player direction
    const dx = input.playerX - enemy.x;
    const dz = input.playerZ - enemy.z;
    if (dx !== 0 || dz !== 0) {
      const targetYaw = Math.atan2(dx, dz);
      const diff = wrapAngle(targetYaw - enemy.yaw);
      enemy.yaw += diff * Math.min(1, 6 * dt);
    }
  } else {
    // Patrol along waypoints
    const wps = enemy.spec.waypoints;
    if (wps.length >= 2) {
      const next = wps[(enemy.currentWp + 1) % wps.length];
      const dx = next.x - enemy.x;
      const dz = next.z - enemy.z;
      const segLen = Math.hypot(dx, dz);
      if (segLen > 0.05) {
        const step = enemy.spec.patrolSpeed * dt;
        if (step >= segLen) {
          enemy.x = next.x;
          enemy.z = next.z;
          enemy.currentWp = (enemy.currentWp + 1) % wps.length;
        } else {
          enemy.x += (dx / segLen) * step;
          enemy.z += (dz / segLen) * step;
        }
        enemy.yaw = Math.atan2(dx, dz);
      }
    }
  }

  if (prevState !== enemy.state) {
    out.stateChanged = true;
  }
  return out;
}

export function applyDamageToEnemy(
  enemy: EnemyRuntime,
  damage: number,
  isHeadshot: boolean,
): { dealt: number; killed: boolean } {
  if (enemy.state === 'dead') return { dealt: 0, killed: false };
  const effective = Math.round(damage * (isHeadshot ? 1.85 : 1.0));
  enemy.hp = Math.max(0, enemy.hp - effective);
  if (enemy.hp === 0) {
    enemy.state = 'dead';
    enemy.deathTimerSec = 0;
    enemy.respawnTimerSec = enemy.spec.respawnDelaySec;
    enemy.deathYawVel = (Math.random() - 0.5) * 4;
    return { dealt: effective, killed: true };
  }
  return { dealt: effective, killed: false };
}

export interface PlayerDamageEvent {
  damage: number;
  fromX: number;
  fromZ: number;
  isHeadshot: boolean;
}

export function resolveEnemyShot(
  shot: EnemyFireEvent,
  playerX: number,
  playerZ: number,
  playerEyeY: number,
  colliders: readonly ColliderBox[],
  rng: () => number = Math.random,
): { hit: boolean; hitPlayer: boolean; damage: number; endX: number; endZ: number; endY: number } {
  const spreadRad = (shot.spreadDeg * Math.PI) / 180;
  const errX = (rng() - 0.5) * 2 * spreadRad;
  const errZ = (rng() - 0.5) * 2 * spreadRad;
  const cos = Math.cos(errZ);
  const sin = Math.sin(errZ);
  const dirX = shot.dirX * cos - shot.dirZ * sin;
  const dirZ = shot.dirX * sin + shot.dirZ * cos;

  const dx = playerX - shot.originX;
  const dz = playerZ - shot.originZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.01) {
    return { hit: false, hitPlayer: false, damage: 0, endX: shot.originX, endZ: shot.originZ, endY: playerEyeY };
  }

  const rightX = -dirZ;
  const rightZ = dirX;
  const lateral = dx * rightX + dz * rightZ;
  const forward = dx * dirX + dz * dirZ;
  if (forward <= 0) {
    return { hit: false, hitPlayer: false, damage: 0, endX: shot.originX + dirX * 30, endZ: shot.originZ + dirZ * 30, endY: playerEyeY };
  }

  const playerRadius = 0.38;
  if (Math.abs(lateral) < playerRadius && forward < 60) {
    const hit = raycastClosestBox(
      { x: shot.originX, y: playerEyeY, z: shot.originZ },
      { x: dirX, y: 0, z: dirZ },
      colliders,
      forward,
    );
    if (!hit || hit.distance >= forward - 0.2) {
      return {
        hit: true,
        hitPlayer: true,
        damage: shot.damage,
        endX: playerX,
        endZ: playerZ,
        endY: playerEyeY,
      };
    }
  }

  const wallHit = raycastClosestBox(
    { x: shot.originX, y: playerEyeY, z: shot.originZ },
    { x: dirX, y: 0, z: dirZ },
    colliders,
    60,
  );
  if (wallHit) {
    return { hit: true, hitPlayer: false, damage: 0, endX: wallHit.point.x, endZ: wallHit.point.z, endY: wallHit.point.y };
  }
  return { hit: false, hitPlayer: false, damage: 0, endX: shot.originX + dirX * 60, endZ: shot.originZ + dirZ * 60, endY: playerEyeY };
}

export const COMBAT_ENEMY_SPECS: readonly EnemySpec[] = [
  {
    id: 'patrol-alpha',
    waypoints: [
      { x: -18, z: -10 },
      { x: -18, z: 8 },
      { x: 0, z: 8 },
      { x: 0, z: -10 },
    ],
    visionConeDeg: 90,
    visionRangeM: 32,
    patrolSpeed: 1.8,
    engageRangeM: 28,
    reactionDelaySec: 0.35,
    burstSize: 3,
    burstCooldownSec: 1.4,
    shotIntervalSec: 0.13,
    spreadDeg: 4.2,
    damage: 9,
    maxHp: 80,
    respawnDelaySec: 4.0,
  },
  {
    id: 'patrol-bravo',
    waypoints: [
      { x: 16, z: -6 },
      { x: 16, z: 10 },
      { x: 2, z: 10 },
      { x: 2, z: -6 },
    ],
    visionConeDeg: 100,
    visionRangeM: 28,
    patrolSpeed: 2.0,
    engageRangeM: 26,
    reactionDelaySec: 0.3,
    burstSize: 4,
    burstCooldownSec: 1.2,
    shotIntervalSec: 0.12,
    spreadDeg: 5.0,
    damage: 8,
    maxHp: 70,
    respawnDelaySec: 4.5,
  },
  {
    id: 'patrol-charlie',
    waypoints: [
      { x: -8, z: -30 },
      { x: 8, z: -30 },
      { x: 8, z: -18 },
      { x: -8, z: -18 },
    ],
    visionConeDeg: 80,
    visionRangeM: 36,
    patrolSpeed: 1.5,
    engageRangeM: 32,
    reactionDelaySec: 0.45,
    burstSize: 2,
    burstCooldownSec: 1.8,
    shotIntervalSec: 0.16,
    spreadDeg: 3.2,
    damage: 14,
    maxHp: 100,
    respawnDelaySec: 5.0,
  },
  {
    id: 'patrol-delta',
    waypoints: [
      { x: 22, z: -22 },
      { x: 22, z: -36 },
      { x: 10, z: -36 },
      { x: 10, z: -22 },
    ],
    visionConeDeg: 85,
    visionRangeM: 30,
    patrolSpeed: 2.4,
    engageRangeM: 30,
    reactionDelaySec: 0.28,
    burstSize: 3,
    burstCooldownSec: 1.0,
    shotIntervalSec: 0.11,
    spreadDeg: 4.8,
    damage: 10,
    maxHp: 90,
    respawnDelaySec: 4.2,
  },
];
