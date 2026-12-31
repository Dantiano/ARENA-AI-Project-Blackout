import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeReloadPose,
  createProceduralMotionState,
  createSpring,
  impulseDiveLand,
  impulseDiveStart,
  impulseJump,
  impulseLanding,
  impulseLook,
  impulseMantleStart,
  impulseRecoil,
  impulseSlideStart,
  stepProceduralMotion,
  stepSpring,
} from './proceduralMotion';

test('second-order spring converges cleanly without NaN', () => {
  const s = createSpring(0);
  for (let i = 0; i < 60; i++) {
    stepSpring(s, 1, 160, 18, 0.016);
  }
  assert.ok(Number.isFinite(s.value));
  assert.ok(Math.abs(s.value - 1) < 0.02);
});

test('strafe input banks camera roll in opposite lean direction', () => {
  const state = createProceduralMotionState();
  let outRight = stepProceduralMotion(state, {
    dt: 0.02,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 1,
    moveInputZ: 0,
    sprinting: false,
    crouching: false,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  for (let i = 0; i < 20; i++) {
    outRight = stepProceduralMotion(state, {
      dt: 0.02,
      bobPhase: 0,
      bobAmount: 0,
      moveInputX: 1,
      moveInputZ: 0,
      sprinting: false,
      crouching: false,
      aiming: false,
      adsBlend: 0,
      reloadProgress: 0,
      reloading: false,
    });
  }
  assert.ok(outRight.camRoll < -0.01, `Expected right strafe tilt < 0, got ${outRight.camRoll}`);
});

test('look inertia impulse shifts weapon sway and recovers to neutral', () => {
  const state = createProceduralMotionState();
  impulseLook(state, 20, -10);
  const peak = stepProceduralMotion(state, {
    dt: 0.02,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 0,
    sprinting: false,
    crouching: false,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  assert.ok(peak.weaponOffsetX < -0.001);
  assert.ok(peak.weaponOffsetY < -0.001);

  let settled = peak;
  for (let i = 0; i < 80; i++) {
    settled = stepProceduralMotion(state, {
      dt: 0.02,
      bobPhase: 0,
      bobAmount: 0,
      moveInputX: 0,
      moveInputZ: 0,
      sprinting: false,
      crouching: false,
      aiming: false,
      adsBlend: 0,
      reloadProgress: 0,
      reloading: false,
    });
  }
  assert.ok(Math.abs(settled.weaponOffsetX) < 0.005);
});

test('landing compression scales with impact speed and jump lifts camera', () => {
  const softState = createProceduralMotionState();
  const hardState = createProceduralMotionState();
  impulseLanding(softState, 4);
  impulseLanding(hardState, 11);
  const softOut = stepProceduralMotion(softState, {
    dt: 0.03,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 0,
    sprinting: false,
    crouching: false,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  const hardOut = stepProceduralMotion(hardState, {
    dt: 0.03,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 0,
    sprinting: false,
    crouching: false,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  assert.ok(hardOut.camOffsetY < softOut.camOffsetY);

  const jumpState = createProceduralMotionState();
  impulseJump(jumpState);
  const jumpOut = stepProceduralMotion(jumpState, {
    dt: 0.03,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 0,
    sprinting: false,
    crouching: false,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  assert.ok(jumpOut.camOffsetY > 0);
});

test('recoil impulse kicks weapon back and pitches muzzle up then settles', () => {
  const state = createProceduralMotionState();
  impulseRecoil(state, 1.0, 1);
  const kick = stepProceduralMotion(state, {
    dt: 0.02,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 0,
    sprinting: false,
    crouching: false,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  assert.ok(kick.weaponOffsetZ > 0.005);
  assert.ok(kick.weaponRotX > 0.005);

  let settled = kick;
  for (let i = 0; i < 60; i++) {
    settled = stepProceduralMotion(state, {
      dt: 0.02,
      bobPhase: 0,
      bobAmount: 0,
      moveInputX: 0,
      moveInputZ: 0,
      sprinting: false,
      crouching: false,
      aiming: false,
      adsBlend: 0,
      reloadProgress: 0,
      reloading: false,
    });
  }
  assert.ok(Math.abs(settled.weaponOffsetZ) < 0.005);
});

test('reload pose starts and ends at neutral with distinct mid-reload dip and seat impulse', () => {
  const start = computeReloadPose(0);
  const end = computeReloadPose(1);
  assert.equal(start.posY, 0);
  assert.equal(end.posY, 0);

  const hold = computeReloadPose(0.35);
  const seat = computeReloadPose(0.58);
  const rack = computeReloadPose(0.81);
  assert.ok(hold.posY < -0.1);
  assert.ok(seat.posY > hold.posY);
  assert.ok(rack.posZ > hold.posZ);
});

test('slide cants weapon sideways, banks camera roll, and mantle tucks viewmodel downward', () => {
  const slideState = createProceduralMotionState();
  impulseSlideStart(slideState);
  let slideOut = stepProceduralMotion(slideState, {
    dt: 0.02,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 1,
    sprinting: false,
    crouching: true,
    sliding: true,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  for (let i = 0; i < 16; i++) {
    slideOut = stepProceduralMotion(slideState, {
      dt: 0.02,
      bobPhase: 0,
      bobAmount: 0,
      moveInputX: 0,
      moveInputZ: 1,
      sprinting: false,
      crouching: true,
      sliding: true,
      aiming: false,
      adsBlend: 0,
      reloadProgress: 0,
      reloading: false,
    });
  }
  assert.ok(slideOut.weaponRotZ > 0.25, `Expected slide cant roll > 0.25, got ${slideOut.weaponRotZ}`);
  assert.ok(slideOut.camRoll < -0.05, `Expected slide camera bank < -0.05, got ${slideOut.camRoll}`);

  const mantleState = createProceduralMotionState();
  impulseMantleStart(mantleState, 1.2);
  let mantleOut = stepProceduralMotion(mantleState, {
    dt: 0.02,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 1,
    sprinting: false,
    crouching: false,
    mantling: true,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  for (let i = 0; i < 12; i++) {
    mantleOut = stepProceduralMotion(mantleState, {
      dt: 0.02,
      bobPhase: 0,
      bobAmount: 0,
      moveInputX: 0,
      moveInputZ: 1,
      sprinting: false,
      crouching: false,
      mantling: true,
      aiming: false,
      adsBlend: 0,
      reloadProgress: 0,
      reloading: false,
    });
  }
  assert.ok(mantleOut.weaponOffsetY < -0.14, `Expected mantle weapon tuck Y < -0.14, got ${mantleOut.weaponOffsetY}`);

  const shotState = createProceduralMotionState();
  impulseRecoil(shotState, 1.0, 1);
  const shotOut = stepProceduralMotion(shotState, {
    dt: 0.02,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 0,
    sprinting: false,
    crouching: false,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  assert.ok(shotOut.fovPunchDeg > 0.05, `Expected positive fire FOV punch, got ${shotOut.fovPunchDeg}`);
});

test('dolphin dive cants weapon forward and prone applies resting tilt with supine shoulder roll', () => {
  const diveState = createProceduralMotionState();
  impulseDiveStart(diveState);
  let diveOut = stepProceduralMotion(diveState, {
    dt: 0.02,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 1,
    sprinting: false,
    crouching: false,
    diving: true,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  for (let i = 0; i < 16; i++) {
    diveOut = stepProceduralMotion(diveState, {
      dt: 0.02,
      bobPhase: 0,
      bobAmount: 0,
      moveInputX: 0,
      moveInputZ: 1,
      sprinting: false,
      crouching: false,
      diving: true,
      aiming: false,
      adsBlend: 0,
      reloadProgress: 0,
      reloading: false,
    });
  }
  assert.ok(Math.abs(diveOut.weaponRotZ) > 0.12, `Expected dive weapon cant, got ${diveOut.weaponRotZ}`);
  assert.ok(diveOut.camPitchOffset < -0.02, `Expected dive camera forward pitch, got ${diveOut.camPitchOffset}`);

  // Landing impulse produces sharp downward dip
  impulseDiveLand(diveState);
  const landOut = stepProceduralMotion(diveState, {
    dt: 0.03,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 0,
    sprinting: false,
    crouching: false,
    prone: true,
    proneRelYaw: 0,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  assert.ok(landOut.camOffsetY < 0, `Expected dive landing dip, got ${landOut.camOffsetY}`);

  // Supine lateral shoulder roll when rotating yaw far relative to proneBodyYaw
  const proneState = createProceduralMotionState();
  let proneNeutral = stepProceduralMotion(proneState, {
    dt: 0.02,
    bobPhase: 0,
    bobAmount: 0,
    moveInputX: 0,
    moveInputZ: 0,
    sprinting: false,
    crouching: false,
    prone: true,
    proneRelYaw: 0,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
  });
  let proneSupine = proneNeutral;
  for (let i = 0; i < 24; i++) {
    proneSupine = stepProceduralMotion(proneState, {
      dt: 0.02,
      bobPhase: 0,
      bobAmount: 0,
      moveInputX: 0,
      moveInputZ: 0,
      sprinting: false,
      crouching: false,
      prone: true,
      proneRelYaw: Math.PI * 0.75,
      aiming: false,
      adsBlend: 0,
      reloadProgress: 0,
      reloading: false,
    });
  }
  assert.ok(Math.abs(proneSupine.camRoll) > 0.04, `Expected supine shoulder roll, got ${proneSupine.camRoll}`);
  assert.ok(Math.abs(proneSupine.weaponRotZ) > 0.05, `Expected prone resting weapon cant, got ${proneSupine.weaponRotZ}`);
});

test('directional omni-slide mirrors bank angle and backward omni-dive pitches opposite forward dive', () => {
  const sLeft = createProceduralMotionState();
  const sRight = createProceduralMotionState();
  let oLeft = stepProceduralMotion(sLeft, {
    dt: 0.02, bobPhase: 0, bobAmount: 0, moveInputX: -1, moveInputZ: 0,
    sprinting: false, crouching: true, sliding: true, slideRelX: -1,
    aiming: false, adsBlend: 0, reloadProgress: 0, reloading: false,
  });
  let oRight = stepProceduralMotion(sRight, {
    dt: 0.02, bobPhase: 0, bobAmount: 0, moveInputX: 1, moveInputZ: 0,
    sprinting: false, crouching: true, sliding: true, slideRelX: 1,
    aiming: false, adsBlend: 0, reloadProgress: 0, reloading: false,
  });
  for (let i = 0; i < 16; i++) {
    oLeft = stepProceduralMotion(sLeft, {
      dt: 0.02, bobPhase: 0, bobAmount: 0, moveInputX: -1, moveInputZ: 0,
      sprinting: false, crouching: true, sliding: true, slideRelX: -1,
      aiming: false, adsBlend: 0, reloadProgress: 0, reloading: false,
    });
    oRight = stepProceduralMotion(sRight, {
      dt: 0.02, bobPhase: 0, bobAmount: 0, moveInputX: 1, moveInputZ: 0,
      sprinting: false, crouching: true, sliding: true, slideRelX: 1,
      aiming: false, adsBlend: 0, reloadProgress: 0, reloading: false,
    });
  }
  assert.ok(oLeft.camRoll > 0.05, `Expected left slide bank > 0.05, got ${oLeft.camRoll}`);
  assert.ok(oRight.camRoll < -0.05, `Expected right slide bank < -0.05, got ${oRight.camRoll}`);

  const sBackDive = createProceduralMotionState();
  let oBack = stepProceduralMotion(sBackDive, {
    dt: 0.02, bobPhase: 0, bobAmount: 0, moveInputX: 0, moveInputZ: -1,
    sprinting: false, crouching: false, diving: true, diveRelX: 0, diveRelZ: -1,
    aiming: false, adsBlend: 0, reloadProgress: 0, reloading: false,
  });
  for (let i = 0; i < 14; i++) {
    oBack = stepProceduralMotion(sBackDive, {
      dt: 0.02, bobPhase: 0, bobAmount: 0, moveInputX: 0, moveInputZ: -1,
      sprinting: false, crouching: false, diving: true, diveRelX: 0, diveRelZ: -1,
      aiming: false, adsBlend: 0, reloadProgress: 0, reloading: false,
    });
  }
  assert.ok(oBack.camPitchOffset > 0.04, `Expected backward dive pitch > 0.04, got ${oBack.camPitchOffset}`);
});

test('comfort multipliers eliminate camera bob, horizon roll, FOV punch, and dampen weapon sway', () => {
  const s = createProceduralMotionState();
  impulseLook(s, 30, -20);
  impulseRecoil(s, 1.0, 1);
  impulseLanding(s, 10);

  let outComfort = stepProceduralMotion(s, {
    dt: 0.02,
    bobPhase: 1.2,
    bobAmount: 1,
    moveInputX: 1,
    moveInputZ: 1,
    sprinting: true,
    crouching: false,
    sliding: true,
    aiming: false,
    adsBlend: 0,
    reloadProgress: 0,
    reloading: false,
    comfort: {
      bobScale: 0,
      rollScale: 0,
      reduceWeaponSway: true,
      dynamicFov: false,
    },
  });
  for (let i = 0; i < 12; i++) {
    outComfort = stepProceduralMotion(s, {
      dt: 0.02,
      bobPhase: 1.2 + i * 0.3,
      bobAmount: 1,
      moveInputX: 1,
      moveInputZ: 1,
      sprinting: true,
      crouching: false,
      sliding: true,
      aiming: false,
      adsBlend: 0,
      reloadProgress: 0,
      reloading: false,
      comfort: {
        bobScale: 0,
        rollScale: 0,
        reduceWeaponSway: true,
        dynamicFov: false,
      },
    });
  }
  assert.equal(outComfort.camOffsetX, 0);
  assert.equal(outComfort.camOffsetY, 0);
  assert.equal(outComfort.camRoll, 0);
  assert.equal(outComfort.camPitchOffset, 0);
  assert.equal(outComfort.fovPunchDeg, 0);

  // Compare weapon sway magnitude with reduceWeaponSway off vs on
  const sFull = createProceduralMotionState();
  const sLow = createProceduralMotionState();
  impulseLook(sFull, 30, -20);
  impulseLook(sLow, 30, -20);
  const fullOut = stepProceduralMotion(sFull, {
    dt: 0.02, bobPhase: 0.5, bobAmount: 1, moveInputX: 0, moveInputZ: 0,
    sprinting: false, crouching: false, aiming: false, adsBlend: 0,
    reloadProgress: 0, reloading: false,
  });
  const lowOut = stepProceduralMotion(sLow, {
    dt: 0.02, bobPhase: 0.5, bobAmount: 1, moveInputX: 0, moveInputZ: 0,
    sprinting: false, crouching: false, aiming: false, adsBlend: 0,
    reloadProgress: 0, reloading: false,
    comfort: { reduceWeaponSway: true },
  });
  assert.ok(Math.abs(lowOut.weaponOffsetX) < Math.abs(fullOut.weaponOffsetX) * 0.5);
});


