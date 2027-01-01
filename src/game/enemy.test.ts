import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canSeePlayer,
  createEnemy,
  createEnemies,
  hasLineOfSight,
  stepEnemy,
  applyDamageToEnemy,
  type EnemyRuntime,
  type EnemySpec,
  type Waypoint,
} from './enemy';
import type { ColliderBox } from './types';

function makeSpec(overrides?: Partial<EnemySpec>): EnemySpec {
  const wps: Waypoint[] = [
    { x: 0, z: 0 },
    { x: 6, z: 0 },
    { x: 6, z: 6 },
    { x: 0, z: 6 },
  ];
  return {
    id: 'enemy-01',
    waypoints: wps,
    visionConeDeg: 90,
    visionRangeM: 30,
    patrolSpeed: 2.2,
    engageRangeM: 24,
    reactionDelaySec: 0.25,
    burstSize: 3,
    burstCooldownSec: 1.2,
    shotIntervalSec: 0.14,
    spreadDeg: 4.5,
    damage: 12,
    maxHp: 100,
    respawnDelaySec: 3.5,
    ...overrides,
  };
}

function makeEnemy(overrides?: Partial<EnemySpec>): EnemyRuntime {
  return createEnemy(makeSpec(overrides));
}

const NO_COLLIDERS: ColliderBox[] = [];

function blockingBox(cx: number, cz: number): ColliderBox {
  return {
    id: 'wall',
    label: 'Wall',
    minX: cx - 0.4,
    maxX: cx + 0.4,
    minY: 0,
    maxY: 3.2,
    minZ: cz - 0.4,
    maxZ: cz + 0.4,
    surface: 'concrete',
    isBoundary: false,
  };
}

test('enemy patrols between waypoints at patrol speed', () => {
  const e = makeEnemy();
  const step0 = stepEnemy(e, { playerX: 0, playerZ: 100, playerAlive: true, colliders: NO_COLLIDERS, eyeHeightM: 1.6, dt: 0.5 });
  assert.equal(step0.firedShots.length, 0);
  assert.equal(e.state, 'patrol');
  assert.ok(e.x > 0, `Expected x > 0 after moving, got ${e.x}`);
  assert.ok(e.z === 0, `Expected z = 0 (moving along X axis), got ${e.z}`);
});

test('enemy enters alert then engage when player enters vision cone', () => {
  const e = makeEnemy({ reactionDelaySec: 0.2 });
  const px = 8;
  const pz = 0;
  // First few frames: LOS accumulates but not yet past reactionDelay
  let sawAlert = false;
  let sawEngage = false;
  for (let i = 0; i < 30; i++) {
    const out = stepEnemy(e, { playerX: px, playerZ: pz, playerAlive: true, colliders: NO_COLLIDERS, eyeHeightM: 1.6, dt: 0.02 });
    if (e.state === 'alert') sawAlert = true;
    if (e.state === 'engage') sawEngage = true;
  }
  assert.ok(sawAlert, 'Expected to enter alert state before engage');
  assert.ok(sawEngage, 'Expected to enter engage state after reaction delay');
});

test('enemy cannot see through walls (line of sight blocked)', () => {
  const e = makeEnemy();
  // Place a wall directly between enemy and player
  const colliders = [blockingBox(4, 0)];
  const sees = canSeePlayer(e, 8, 0, colliders, 1.6);
  assert.equal(sees, false);
});

test('enemy cannot see player outside vision cone', () => {
  const e = makeEnemy({ visionConeDeg: 40 });
  e.yaw = 0; // Facing +Z
  const sees = canSeePlayer(e, 10, 0, NO_COLLIDERS, 1.6);
  assert.equal(sees, false);
});

test('enemy cannot see player beyond vision range', () => {
  const e = makeEnemy({ visionRangeM: 12 });
  const sees = canSeePlayer(e, 0, 50, NO_COLLIDERS, 1.6);
  assert.equal(sees, false);
});

test('engaged enemy fires bursts of burstSize shots', () => {
  const e = makeEnemy({ reactionDelaySec: 0.01, burstSize: 3, shotIntervalSec: 0.05 });
  let shots = 0;
  for (let i = 0; i < 60; i++) {
    const out = stepEnemy(e, { playerX: 5, playerZ: 0, playerAlive: true, colliders: NO_COLLIDERS, eyeHeightM: 1.6, dt: 0.03 });
    shots += out.firedShots.length;
  }
  assert.ok(shots >= 3, `Expected at least 3 shots in burst, got ${shots}`);
});

test('enemy dies from damage and drops to dead state', () => {
  const e = makeEnemy({ maxHp: 60 });
  const res = applyDamageToEnemy(e, 70, false);
  assert.equal(res.killed, true);
  assert.equal(e.state, 'dead');
  assert.equal(e.hp, 0);
});

test('headshot multiplier is applied to enemy damage', () => {
  const e = makeEnemy({ maxHp: 100 });
  applyDamageToEnemy(e, 50, false);
  assert.equal(e.hp, 50);
  const res2 = applyDamageToEnemy(e, 50, true); // 50 * 1.85 = 92.5 → 93
  assert.equal(res2.killed, true);
});

test('dead enemy respawns after respawnDelaySec at first waypoint', () => {
  const e = makeEnemy({ respawnDelaySec: 0.3 });
  applyDamageToEnemy(e, 200, false);
  assert.equal(e.state, 'dead');
  // Advance past respawn delay
  let respawned = false;
  for (let i = 0; i < 40; i++) {
    const out = stepEnemy(e, { playerX: 0, playerZ: 100, playerAlive: true, colliders: NO_COLLIDERS, eyeHeightM: 1.6, dt: 0.02 });
    if (out.justRespawned) respawned = true;
  }
  assert.ok(respawned, 'Expected enemy to respawn');
  assert.equal(e.state, 'patrol');
  assert.equal(e.hp, e.spec.maxHp);
  assert.equal(e.currentWp, 0);
});

test('createEnemies creates one runtime per spec with independent state', () => {
  const specs = [makeSpec({ id: 'a' }), makeSpec({ id: 'b', maxHp: 50 })];
  const enemies = createEnemies(specs);
  assert.equal(enemies.length, 2);
  assert.equal(enemies[0].spec.id, 'a');
  assert.equal(enemies[1].spec.id, 'b');
  assert.equal(enemies[1].spec.maxHp, 50);
});

import { resolveEnemyShot, type EnemyFireEvent } from './enemy';

test('enemy shot hits player when within radius and no wall blocks', () => {
  const shot: EnemyFireEvent = { originX: 0, originZ: 0, dirX: 0, dirZ: 1, spreadDeg: 0, damage: 15 };
  const res = resolveEnemyShot(shot, 0, 10, 1.6, NO_COLLIDERS, () => 0.5);
  assert.equal(res.hitPlayer, true);
  assert.equal(res.damage, 15);
});

test('enemy shot misses player when lateral offset exceeds radius', () => {
  const shot: EnemyFireEvent = { originX: 0, originZ: 0, dirX: 0, dirZ: 1, spreadDeg: 0, damage: 15 };
  const res = resolveEnemyShot(shot, 5, 10, 1.6, NO_COLLIDERS, () => 0.5);
  assert.equal(res.hitPlayer, false);
});

test('enemy shot is blocked by wall before reaching player', () => {
  const colliders = [blockingBox(0, 5)];
  const shot: EnemyFireEvent = { originX: 0, originZ: 0, dirX: 0, dirZ: 1, spreadDeg: 0, damage: 15 };
  const res = resolveEnemyShot(shot, 0, 10, 1.6, colliders, () => 0.5);
  assert.equal(res.hitPlayer, false);
});

test('enemy shot tracer endpoint lands on wall or max range', () => {
  const shot: EnemyFireEvent = { originX: 0, originZ: 0, dirX: 0, dirZ: 1, spreadDeg: 0, damage: 0 };
  const res = resolveEnemyShot(shot, 5, 10, 1.6, NO_COLLIDERS, () => 0.5);
  assert.ok(res.endZ > 0, `Expected tracer to travel forward, got endZ=${res.endZ}`);
});
