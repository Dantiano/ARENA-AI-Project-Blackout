import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLookDelta,
  computeTargetFov,
  createInitialPlayerState,
  detectMantleLedge,
  getSupportHeightAt,
  getRampHeightAt,
  intersectRayAabb,
  MAX_DT,
  PLAYER_METRICS,
  raycastClosestBox,
  stepPlayer,
} from './physics';
import { PROVING_GROUND_LEVEL } from './levelData';
import type { ColliderBox, MoveInput } from './types';

const IDLE_INPUT: MoveInput = {
  moveX: 0,
  moveZ: 0,
  sprint: false,
  crouch: false,
  jumpHeld: false,
  jumpJustPressed: false,
};

test('spawn position is unobstructed and grounded', () => {
  const player = createInitialPlayerState(PROVING_GROUND_LEVEL.spawn);
  const startZ = player.position.z;
  for (let i = 0; i < 10; i++) {
    stepPlayer(player, IDLE_INPUT, 0.016, PROVING_GROUND_LEVEL.colliders, PROVING_GROUND_LEVEL.ramps);
  }
  assert.equal(player.grounded, true);
  assert.equal(player.position.y, 0);
  assert.ok(Math.abs(player.position.z - startZ) < 0.01);
});

test('forward movement advances toward -Z when yaw is 0', () => {
  const player = createInitialPlayerState({ x: 0, y: 0, z: 20, yaw: 0, pitch: 0 });
  for (let i = 0; i < 30; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: 1 }, 0.02, [], []);
  }
  assert.ok(player.position.z < 18.0, `Expected z < 18.0, got ${player.position.z}`);
  assert.ok(Math.abs(player.position.x) < 0.001);
});

test('horizontal collision prevents clipping through solid barrier wall', () => {
  const wall: ColliderBox = {
    id: 'wall',
    label: 'Wall',
    minX: -5,
    maxX: 5,
    minY: 0,
    maxY: 3,
    minZ: -2,
    maxZ: -1,
  };
  const player = createInitialPlayerState({ x: 0, y: 0, z: 2, yaw: 0, pitch: 0 });
  // Run straight into the wall for 2 seconds while sprinting
  for (let i = 0; i < 100; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: 1, sprint: true }, 0.02, [wall], []);
  }
  assert.ok(
    player.position.z >= wall.maxZ + PLAYER_METRICS.radius - 0.001,
    `Player clipped into wall: z=${player.position.z}`,
  );
});

test('jump rises above ground and lands cleanly under gravity', () => {
  const player = createInitialPlayerState({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  const r = stepPlayer(player, { ...IDLE_INPUT, jumpJustPressed: true }, 0.02, [], []);
  assert.equal(r.jumped, true);
  assert.equal(player.grounded, false);

  let peakY = 0;
  for (let i = 0; i < 60; i++) {
    stepPlayer(player, IDLE_INPUT, 0.02, [], []);
    if (player.position.y > peakY) peakY = player.position.y;
  }
  assert.ok(peakY > 1.0, `Expected jump peak > 1.0m, got ${peakY}`);
  assert.equal(player.grounded, true);
  assert.equal(player.position.y, 0);
});

test('crouch lowers eye height and prevents standing under low ceiling', () => {
  const lowCeiling: ColliderBox = {
    id: 'low-ceil',
    label: 'Low Ceiling',
    minX: -2,
    maxX: 2,
    minY: 1.45,
    maxY: 2.2,
    minZ: -2,
    maxZ: 2,
  };
  const player = createInitialPlayerState({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  for (let i = 0; i < 20; i++) {
    stepPlayer(player, { ...IDLE_INPUT, crouch: true }, 0.03, [lowCeiling], []);
  }
  assert.equal(player.stance, 'crouch');
  assert.ok(player.eyeHeight < 1.2);

  // Release crouch while still under ceiling -> must remain crouched
  stepPlayer(player, { ...IDLE_INPUT, crouch: false }, 0.03, [lowCeiling], []);
  assert.equal(player.stance, 'crouch');
});

test('look delta clamps pitch within safe vertical bounds', () => {
  const player = createInitialPlayerState({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  applyLookDelta(player, 0, -10);
  assert.equal(player.pitch, PLAYER_METRICS.pitchMax);
  applyLookDelta(player, 0, 20);
  assert.equal(player.pitch, PLAYER_METRICS.pitchMin);
});

test('ramp elevation interpolates monotonically along Z-', () => {
  const ramp = PROVING_GROUND_LEVEL.ramps[0];
  const low = getRampHeightAt(-11.5, ramp.maxZ, PROVING_GROUND_LEVEL.ramps);
  const mid = getRampHeightAt(-11.5, (ramp.minZ + ramp.maxZ) / 2, PROVING_GROUND_LEVEL.ramps);
  const high = getRampHeightAt(-11.5, ramp.minZ, PROVING_GROUND_LEVEL.ramps);
  assert.ok(low !== null && mid !== null && high !== null);
  assert.ok(Math.abs(low - 0) < 0.01);
  assert.ok(Math.abs(mid - 0.9) < 0.01);
  assert.ok(Math.abs(high - 1.8) < 0.01);
});

test('ray-AABB intersection returns closest hit and surface normal', () => {
  const near: ColliderBox = { id: 'near', label: 'Near', minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: -6, maxZ: -5 };
  const far: ColliderBox = { id: 'far', label: 'Far', minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: -12, maxZ: -11 };
  const hit = intersectRayAabb({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }, near, 50);
  assert.ok(hit);
  assert.equal(hit.distance, 5);
  assert.deepEqual(hit.normal, { x: 0, y: 0, z: 1 });

  const closest = raycastClosestBox({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }, [far, near], 50);
  assert.ok(closest);
  assert.equal(closest.boxId, 'near');
});

test('ray inside an AABB exits through the nearest face within range', () => {
  const box: ColliderBox = {
    id: 'room',
    label: 'Room',
    minX: 0,
    maxX: 2,
    minY: 0,
    maxY: 2,
    minZ: 0,
    maxZ: 2,
  };

  const exit = intersectRayAabb({ x: 1, y: 1, z: 1 }, { x: 0, y: 0, z: -1 }, box, 10);
  assert.ok(exit);
  assert.equal(exit.distance, 1);
  assert.deepEqual(exit.normal, { x: 0, y: 0, z: -1 });

  assert.equal(intersectRayAabb({ x: 1, y: 1, z: 1 }, { x: 0, y: 0, z: -1 }, box, 0.5), null);
});

test('mantle does not target a position occupied by another collider', () => {
  const target: ColliderBox = {
    id: 'mantle-target',
    label: 'Mantle Target',
    minX: -2,
    maxX: 2,
    minY: 0,
    maxY: 1,
    minZ: -2,
    maxZ: -1,
  };
  const overlap: ColliderBox = {
    id: 'mantle-blocker',
    label: 'Mantle Blocker',
    minX: -1,
    maxX: 1,
    minY: 0,
    maxY: 1,
    minZ: -1.2,
    maxZ: -0.4,
  };
  const player = createInitialPlayerState({ x: 0, y: 0, z: -0.55, yaw: 0, pitch: 0 });

  assert.equal(detectMantleLedge(player, [target, overlap]), null);
});

test('support ignores colliders entirely below the implicit ground plane', () => {
  const belowGround: ColliderBox = {
    id: 'below-ground',
    label: 'Below Ground',
    minX: -1,
    maxX: 1,
    minY: -2,
    maxY: -1,
    minZ: -1,
    maxZ: 1,
  };

  assert.equal(getSupportHeightAt(0, -1.2, 0, PLAYER_METRICS.radius, [belowGround], []), 0);
});

test('substepped horizontal collision prevents tunneling through a thin wall', () => {
  const thinWall: ColliderBox = {
    id: 'thin-wall',
    label: 'Thin Wall',
    minX: -5,
    maxX: 5,
    minY: 0,
    maxY: 3,
    minZ: -1.2,
    maxZ: -1.1,
  };
  const player = createInitialPlayerState({ x: 0, y: 0, z: -0.7, yaw: 0, pitch: 0 });
  player.velocity.z = -14.8;

  const result = stepPlayer(player, IDLE_INPUT, MAX_DT, [thinWall], []);

  assert.equal(result.collided, true);
  assert.ok(
    player.position.z >= thinWall.maxZ + PLAYER_METRICS.radius - 0.001,
    `Player tunneled through thin wall: z=${player.position.z}`,
  );
});

test('sprinting crouch triggers tactical slide boost and decays cleanly', () => {
  const player = createInitialPlayerState({ x: 0, y: 0, z: 20, yaw: 0, pitch: 0 });
  // Build sprint momentum forward
  for (let i = 0; i < 20; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: 1, sprint: true }, 0.02, [], []);
  }
  const startSlide = stepPlayer(
    player,
    { ...IDLE_INPUT, moveZ: 1, sprint: true, crouch: true, crouchJustPressed: true },
    0.02,
    [],
    [],
  );
  assert.equal(startSlide.slideStarted, true);
  assert.equal(player.sliding, true);
  assert.ok(Math.hypot(player.velocity.x, player.velocity.z) > 9.0);

  // Advance past slide duration
  for (let i = 0; i < 45; i++) {
    stepPlayer(player, { ...IDLE_INPUT, crouch: false }, 0.02, [], []);
  }
  assert.equal(player.sliding, false);
});

test('slide-jump cancels slide and preserves horizontal momentum boost', () => {
  const player = createInitialPlayerState({ x: 0, y: 0, z: 20, yaw: 0, pitch: 0 });
  for (let i = 0; i < 20; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: 1, sprint: true }, 0.02, [], []);
  }
  stepPlayer(
    player,
    { ...IDLE_INPUT, moveZ: 1, sprint: true, crouch: true, crouchJustPressed: true },
    0.02,
    [],
    [],
  );
  assert.equal(player.sliding, true);
  const preJumpSpeed = Math.hypot(player.velocity.x, player.velocity.z);
  const jmp = stepPlayer(player, { ...IDLE_INPUT, jumpJustPressed: true }, 0.02, [], []);
  assert.equal(jmp.jumped, true);
  assert.equal(player.sliding, false);
  assert.ok(Math.hypot(player.velocity.x, player.velocity.z) >= preJumpSpeed * 0.98);
});

test('manual mantle detects climbable barrier and vaults player onto top surface', () => {
  const barrier: ColliderBox = {
    id: 'barrier',
    label: 'Jersey Barrier',
    minX: -2,
    maxX: 2,
    minY: 0,
    maxY: 1.08,
    minZ: -2,
    maxZ: -1.1,
  };
  const player = createInitialPlayerState({ x: 0, y: 0, z: -0.55, yaw: 0, pitch: 0 });
  const ledge = detectMantleLedge(player, [barrier]);
  assert.ok(ledge, 'Expected barrier to be detected as mantleable');
  assert.equal(ledge.ledgeY, 1.08);

  const started = stepPlayer(
    player,
    { ...IDLE_INPUT, jumpJustPressed: true, autoMantle: false },
    0.02,
    [barrier],
    [],
  );
  assert.equal(started.mantleStarted, true);
  assert.equal(player.mantling, true);

  for (let i = 0; i < 30; i++) {
    stepPlayer(player, IDLE_INPUT, 0.02, [barrier], []);
  }
  assert.equal(player.mantling, false);
  assert.ok(Math.abs(player.position.y - 1.08) < 0.05, `Expected player on top y=1.08, got ${player.position.y}`);
});

test('auto-mantle triggers automatically when sprinting forward into low barrier and respects toggle', () => {
  const barrier: ColliderBox = {
    id: 'crate',
    label: 'Crate',
    minX: -2,
    maxX: 2,
    minY: 0,
    maxY: 1.2,
    minZ: -2.2,
    maxZ: -1.0,
  };
  const pOff = createInitialPlayerState({ x: 0, y: 0, z: -0.45, yaw: 0, pitch: 0 });
  const resOff = stepPlayer(
    pOff,
    { ...IDLE_INPUT, moveZ: 1, sprint: true, autoMantle: false },
    0.02,
    [barrier],
    [],
  );
  assert.equal(resOff.mantleStarted, false);
  assert.equal(resOff.canMantle, true);

  const pOn = createInitialPlayerState({ x: 0, y: 0, z: -0.45, yaw: 0, pitch: 0 });
  const resOn = stepPlayer(
    pOn,
    { ...IDLE_INPUT, moveZ: 1, sprint: true, autoMantle: true },
    0.02,
    [barrier],
    [],
  );
  assert.equal(resOn.mantleStarted, true);
  assert.equal(pOn.mantling, true);
});

test('computeTargetFov widens on sprint/slide and enforces ADS zoom across custom base FOVs', () => {
  const base = computeTargetFov({ baseFov: 80, weaponAdsFov: 56, aiming: false, sprinting: false, sliding: false, mantling: false });
  const sprint = computeTargetFov({ baseFov: 80, weaponAdsFov: 56, aiming: false, sprinting: true, sliding: false, mantling: false });
  const slide = computeTargetFov({ baseFov: 80, weaponAdsFov: 56, aiming: false, sprinting: false, sliding: true, mantling: false });
  const ads = computeTargetFov({ baseFov: 100, weaponAdsFov: 56, aiming: true, sprinting: false, sliding: false, mantling: false });
  const portrait = computeTargetFov({ baseFov: 74, weaponAdsFov: 56, aiming: false, sprinting: false, sliding: false, mantling: false, aspect: 0.46 });
  assert.equal(base, 80);
  assert.ok(sprint > base);
  assert.ok(slide > sprint);
  assert.ok(ads <= 56);
  assert.ok(portrait > 74);
});

test('prone toggle lowers eye height, respects overhead clearance, and tracks proneBodyYaw on crawl', () => {
  const lowCover: ColliderBox = {
    id: 'low-duct',
    label: 'Low Duct',
    minX: -2,
    maxX: 2,
    minY: 0.9,
    maxY: 2.0,
    minZ: -2,
    maxZ: 2,
  };
  const player = createInitialPlayerState({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  const entered = stepPlayer(player, { ...IDLE_INPUT, proneJustPressed: true }, 0.02, [lowCover], []);
  assert.equal(entered.proneEntered, true);
  assert.equal(player.stance, 'prone');

  for (let i = 0; i < 30; i++) {
    stepPlayer(player, IDLE_INPUT, 0.02, [lowCover], []);
  }
  assert.ok(player.eyeHeight < 0.55, `Expected low prone eyeHeight, got ${player.eyeHeight}`);

  // Attempting to exit prone under low duct keeps player prone
  const blockedExit = stepPlayer(player, { ...IDLE_INPUT, proneJustPressed: true }, 0.02, [lowCover], []);
  assert.equal(blockedExit.proneExited, false);
  assert.equal(player.stance, 'prone');

  // Rotate lookyaw while stationary: proneBodyYaw stays lagged behind for supine shoulder pivot
  player.yaw = Math.PI * 0.65;
  stepPlayer(player, IDLE_INPUT, 0.02, [], []);
  assert.ok(Math.abs(player.yaw - player.proneBodyYaw) > 0.3);

  // Crawling forward re-aligns proneBodyYaw toward look yaw
  for (let i = 0; i < 35; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: 1 }, 0.02, [], []);
  }
  assert.ok(Math.abs(player.yaw - player.proneBodyYaw) < 0.25);

  // Pressing prone again in open space exits prone cleanly
  const exited = stepPlayer(player, { ...IDLE_INPUT, proneJustPressed: true }, 0.02, [], []);
  assert.equal(exited.proneExited, true);
  assert.equal(player.stance, 'stand');
});

test('dolphin dive launches airborne forward, plants into prone with recovery, and widens FOV', () => {
  const player = createInitialPlayerState({ x: 0, y: 0, z: 10, yaw: 0, pitch: 0 });
  // Build sprint momentum
  for (let i = 0; i < 20; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: 1, sprint: true }, 0.02, [], []);
  }
  const launch = stepPlayer(
    player,
    { ...IDLE_INPUT, moveZ: 1, sprint: true, proneJustPressed: true },
    0.02,
    [],
    [],
  );
  assert.equal(launch.diveStarted, true);
  assert.equal(player.diving, true);
  assert.equal(player.grounded, false);
  assert.ok(player.velocity.y > 2.5);
  assert.ok(Math.hypot(player.velocity.x, player.velocity.z) > 7.5);

  // Simulate full dive arc to landing
  let sawDiveLand = false;
  for (let i = 0; i < 60; i++) {
    const r = stepPlayer(player, { ...IDLE_INPUT, moveZ: 1 }, 0.02, [], []);
    if (r.diveLanded) {
      sawDiveLand = true;
      break;
    }
  }
  assert.equal(sawDiveLand, true, 'Expected dolphin dive to trigger chest-plant landing');
  assert.equal(player.diving, false);
  assert.equal(player.stance, 'prone');
  assert.ok(player.diveRecoveryTimer > 0.15);

  // Check FOV modifiers for dive vs prone
  const baseFov = computeTargetFov({ baseFov: 74, weaponAdsFov: 56, aiming: false, sprinting: false, sliding: false, mantling: false });
  const diveFov = computeTargetFov({ baseFov: 74, weaponAdsFov: 56, aiming: false, sprinting: false, sliding: false, mantling: false, diving: true });
  const proneFov = computeTargetFov({ baseFov: 74, weaponAdsFov: 56, aiming: false, sprinting: false, sliding: false, mantling: false, prone: true });
  assert.ok(diveFov > baseFov + 7);
  assert.ok(proneFov < baseFov - 1.5);
});

test('omnimovement supports 360° omni-sprint, lateral omni-slide, and slide-to-dive chaining', () => {
  // 1. Backward & lateral omni-sprint
  const pBack = createInitialPlayerState({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  for (let i = 0; i < 25; i++) {
    stepPlayer(pBack, { ...IDLE_INPUT, moveZ: -1, sprint: true }, 0.02, [], []);
  }
  assert.equal(pBack.sprinting, true);
  assert.ok(pBack.velocity.z > 5.8, `Expected backward omni-sprint +Z > 5.8, got ${pBack.velocity.z}`);

  // 2. Lateral omni-slide to the left while facing forward
  const pStrafe = createInitialPlayerState({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  for (let i = 0; i < 20; i++) {
    stepPlayer(pStrafe, { ...IDLE_INPUT, moveX: -1, sprint: true }, 0.02, [], []);
  }
  const slideLeft = stepPlayer(
    pStrafe,
    { ...IDLE_INPUT, moveX: -1, sprint: true, crouch: true, crouchJustPressed: true },
    0.02,
    [],
    [],
  );
  assert.equal(slideLeft.slideStarted, true);
  assert.equal(pStrafe.sliding, true);
  assert.ok(pStrafe.velocity.x < -8.0, `Expected left omni-slide < -8.0, got ${pStrafe.velocity.x}`);

  // 3. Chain Slide -> Omni-Dive backward!
  const chainDive = stepPlayer(
    pStrafe,
    { ...IDLE_INPUT, moveZ: -1, diveJustPressed: true },
    0.02,
    [],
    [],
  );
  assert.equal(chainDive.diveStarted, true);
  assert.equal(pStrafe.sliding, false);
  assert.equal(pStrafe.diving, true);
  assert.ok(pStrafe.velocity.z > 7.0, `Expected chained backward dive +Z > 7.0, got ${pStrafe.velocity.z}`);
});

test('supine prone activates past threshold, persists during backward crawl, and clears on forward crawl', () => {
  const player = createInitialPlayerState({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  stepPlayer(player, { ...IDLE_INPUT, proneJustPressed: true }, 0.02, [], []);
  assert.equal(player.stance, 'prone');
  assert.equal(player.supine, false);

  // Spin around past 99° -> flips onto back (supine)
  player.yaw = Math.PI * 0.72;
  const flipped = stepPlayer(player, IDLE_INPUT, 0.02, [], []);
  assert.equal(flipped.supineChanged, true);
  assert.equal(player.supine, true);

  // Crawling backward keeps torso anchored in supine
  for (let i = 0; i < 20; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: -1 }, 0.02, [], []);
  }
  assert.equal(player.supine, true);

  // Crawling forward re-aligns torso and exits supine smoothly
  for (let i = 0; i < 40; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: 1 }, 0.02, [], []);
  }
  assert.equal(player.supine, false);
});

test('computeTargetFov locks world FOV when dynamicFov is disabled while preserving ADS zoom', () => {
  const lockedSprint = computeTargetFov({
    baseFov: 80, weaponAdsFov: 56, aiming: false, sprinting: true, sliding: false, mantling: false, dynamicFov: false,
  });
  const lockedSlide = computeTargetFov({
    baseFov: 80, weaponAdsFov: 56, aiming: false, sprinting: false, sliding: true, mantling: false, firePunchDeg: 2.0, dynamicFov: false,
  });
  const lockedDive = computeTargetFov({
    baseFov: 80, weaponAdsFov: 56, aiming: false, sprinting: false, sliding: false, diving: true, mantling: false, dynamicFov: false,
  });
  const lockedAds = computeTargetFov({
    baseFov: 80, weaponAdsFov: 56, aiming: true, sprinting: false, sliding: false, mantling: false, dynamicFov: false,
  });
  assert.equal(lockedSprint, 80);
  assert.equal(lockedSlide, 80);
  assert.equal(lockedDive, 80);
  assert.equal(lockedAds, 56);
});

test('slide cancel: pressing crouch again mid-slide cancels and preserves momentum', () => {
  const player = createInitialPlayerState({ x: 0, y: 0, z: 20, yaw: 0, pitch: 0 });
  for (let i = 0; i < 20; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: 1, sprint: true }, 0.02, [], []);
  }
  stepPlayer(
    player,
    { ...IDLE_INPUT, moveZ: 1, sprint: true, crouch: true, crouchJustPressed: true },
    0.02,
    [],
    [],
  );
  assert.equal(player.sliding, true);

  const preCancelSpeed = Math.hypot(player.velocity.x, player.velocity.z);
  const cancel = stepPlayer(
    player,
    { ...IDLE_INPUT, moveZ: 1, sprint: true, crouch: true, crouchJustPressed: true },
    0.02,
    [],
    [],
  );
  assert.equal(cancel.slideCanceled, true);
  assert.equal(player.sliding, false);
  assert.ok(Math.hypot(player.velocity.x, player.velocity.z) >= preCancelSpeed * 0.85);
  assert.equal(player.slideCooldownTimer > 0, true);
});

test('aiming cancels slide and preserves a short momentum recovery window', () => {
  const player = createInitialPlayerState({ x: 0, y: 0, z: 20, yaw: 0, pitch: 0 });
  for (let i = 0; i < 20; i++) {
    stepPlayer(player, { ...IDLE_INPUT, moveZ: 1, sprint: true }, 0.02, [], []);
  }
  stepPlayer(
    player,
    { ...IDLE_INPUT, moveZ: 1, sprint: true, crouch: true, crouchJustPressed: true },
    0.02,
    [],
    [],
  );
  assert.equal(player.sliding, true);

  const preCancelSpeed = Math.hypot(player.velocity.x, player.velocity.z);
  const cancel = stepPlayer(player, { ...IDLE_INPUT, aiming: true }, 0.02, [], []);
  assert.equal(cancel.slideCanceled, true);
  assert.equal(player.sliding, false);
  assert.equal(player.stance, 'stand');
  assert.ok(Math.hypot(player.velocity.x, player.velocity.z) >= preCancelSpeed * 0.85);
  assert.equal(player.slideCancelTimer > 0, true);

  for (let i = 0; i < 4; i++) {
    stepPlayer(player, IDLE_INPUT, 0.02, [], []);
  }
  const recoverySpeed = Math.hypot(player.velocity.x, player.velocity.z);
  assert.ok(recoverySpeed > 5.5, `Expected slide-cancel momentum, got ${recoverySpeed}`);
});


