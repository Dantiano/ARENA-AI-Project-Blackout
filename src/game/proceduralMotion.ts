export interface Spring1D {
  value: number;
  velocity: number;
}

export function createSpring(initial = 0): Spring1D {
  return { value: initial, velocity: 0 };
}

/**
 * Frame-rate independent semi-implicit Euler damped harmonic spring.
 * Sub-steps automatically if dt is large so springs never explode.
 */
export function stepSpring(
  spring: Spring1D,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
): number {
  const safeDt = Math.max(0, Math.min(dt, 0.05));
  if (safeDt === 0) return spring.value;
  const subSteps = 2;
  const h = safeDt / subSteps;
  for (let i = 0; i < subSteps; i++) {
    const accel = (target - spring.value) * stiffness - spring.velocity * damping;
    spring.velocity += accel * h;
    spring.value += spring.velocity * h;
  }
  return spring.value;
}

export interface ProceduralMotionState {
  idleTime: number;
  swayX: Spring1D;
  swayY: Spring1D;
  swayRoll: Spring1D;
  cameraRoll: Spring1D;
  movePitch: Spring1D;
  landingDip: Spring1D;
  weaponLandDip: Spring1D;
  recoilZ: Spring1D;
  recoilPitch: Spring1D;
  recoilRoll: Spring1D;
  sprintBlend: Spring1D;
  crouchTilt: Spring1D;
  slideBlend: Spring1D;
  mantleBlend: Spring1D;
  proneBlend: Spring1D;
  supineBlend: Spring1D;
  diveBlend: Spring1D;
  fovPunch: Spring1D;
}

export function createProceduralMotionState(): ProceduralMotionState {
  return {
    idleTime: 0,
    swayX: createSpring(0),
    swayY: createSpring(0),
    swayRoll: createSpring(0),
    cameraRoll: createSpring(0),
    movePitch: createSpring(0),
    landingDip: createSpring(0),
    weaponLandDip: createSpring(0),
    recoilZ: createSpring(0),
    recoilPitch: createSpring(0),
    recoilRoll: createSpring(0),
    sprintBlend: createSpring(0),
    crouchTilt: createSpring(0),
    slideBlend: createSpring(0),
    mantleBlend: createSpring(0),
    proneBlend: createSpring(0),
    supineBlend: createSpring(0),
    diveBlend: createSpring(0),
    fovPunch: createSpring(0),
  };
}

export function resetProceduralMotion(state: ProceduralMotionState): void {
  state.idleTime = 0;
  for (const s of [
    state.swayX,
    state.swayY,
    state.swayRoll,
    state.cameraRoll,
    state.movePitch,
    state.landingDip,
    state.weaponLandDip,
    state.recoilZ,
    state.recoilPitch,
    state.recoilRoll,
    state.sprintBlend,
    state.crouchTilt,
    state.slideBlend,
    state.mantleBlend,
    state.proneBlend,
    state.supineBlend,
    state.diveBlend,
    state.fovPunch,
  ]) {
    s.value = 0;
    s.velocity = 0;
  }
}

export function impulseLook(state: ProceduralMotionState, deltaX: number, deltaY: number): void {
  const clampedX = Math.max(-40, Math.min(40, deltaX));
  const clampedY = Math.max(-40, Math.min(40, deltaY));
  state.swayX.velocity = Math.max(-0.55, Math.min(0.55, state.swayX.velocity - clampedX * 0.012));
  state.swayY.velocity = Math.max(-0.42, Math.min(0.42, state.swayY.velocity + clampedY * 0.01));
  state.swayRoll.velocity = Math.max(-1.6, Math.min(1.6, state.swayRoll.velocity - clampedX * 0.032));
}

export function impulseJump(state: ProceduralMotionState): void {
  // Subtle upward camera lift impulse + weapon inertia dip
  state.landingDip.velocity += 0.72;
  state.weaponLandDip.velocity -= 0.92;
}

export function impulseLanding(state: ProceduralMotionState, impactSpeedMs: number): void {
  const intensity = Math.max(0.2, Math.min(1.0, impactSpeedMs / 11.0));
  state.landingDip.velocity -= 2.4 * intensity;
  state.weaponLandDip.velocity -= 1.35 * intensity;
}

export function impulseRecoil(
  state: ProceduralMotionState,
  kickStrength = 1.0,
  sideSign = 1,
): void {
  state.recoilZ.velocity += 1.45 * kickStrength;
  state.recoilPitch.velocity += 2.25 * kickStrength;
  state.recoilRoll.velocity += 0.95 * kickStrength * (sideSign >= 0 ? 1 : -1);
  state.fovPunch.velocity = Math.min(28, state.fovPunch.velocity + 11.5 * kickStrength);
}

export function impulseSlideStart(state: ProceduralMotionState): void {
  state.landingDip.velocity -= 1.05;
  state.weaponLandDip.velocity -= 0.7;
  state.fovPunch.velocity += 9.0;
}

export function impulseMantleStart(state: ProceduralMotionState, climbHeight = 1.1): void {
  const intensity = Math.max(0.6, Math.min(1.4, climbHeight / 1.2));
  state.landingDip.velocity -= 1.35 * intensity;
  state.weaponLandDip.velocity -= 1.8 * intensity;
}

export function impulseMantleComplete(state: ProceduralMotionState): void {
  state.landingDip.velocity += 0.65;
  state.weaponLandDip.velocity += 0.55;
}

export function impulseDiveStart(state: ProceduralMotionState): void {
  state.landingDip.velocity += 0.95;
  state.weaponLandDip.velocity -= 1.15;
  state.fovPunch.velocity += 10.5;
}

export function impulseDiveLand(state: ProceduralMotionState): void {
  state.landingDip.velocity -= 2.8;
  state.weaponLandDip.velocity -= 1.9;
}

export interface ReloadPose {
  posX: number;
  posY: number;
  posZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * 4-stage procedural reload pose choreography synchronized to `audioProfiles.getReloadCues`:
 *  - 0.00..0.22: mag_out (drop & roll left)
 *  - 0.22..0.56: reload hold (subtle hand shift)
 *  - 0.56..0.76: mag_in (sharp upward seat tap)
 *  - 0.76..0.94: bolt/slide rack (roll & pull back)
 *  - 0.94..1.00: settle cleanly to ready pose
 */
export function computeReloadPose(progress: number): ReloadPose {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0 || p >= 1) {
    return { posX: 0, posY: 0, posZ: 0, rotX: 0, rotY: 0, rotZ: 0 };
  }

  // Overall lower-weapon envelope
  const enter = smoothStep(0.0, 0.16, p);
  const exit = 1 - smoothStep(0.86, 1.0, p);
  const envelope = enter * exit;

  // Stage-specific impulses matching mag seat (0.58) and bolt release (0.86)
  const seatImpulse = Math.exp(-Math.pow((p - 0.58) / 0.065, 2));
  const rackPull = Math.exp(-Math.pow((p - 0.81) / 0.06, 2));

  const posX = -0.045 * envelope + 0.015 * rackPull;
  const posY = -0.145 * envelope + 0.055 * seatImpulse - 0.012 * rackPull;
  const posZ = 0.028 * envelope + 0.032 * rackPull;

  const rotX = -0.34 * envelope + 0.14 * seatImpulse + 0.12 * rackPull;
  const rotY = 0.16 * envelope - 0.08 * rackPull;
  const rotZ = 0.48 * envelope - 0.22 * rackPull;

  return { posX, posY, posZ, rotX, rotY, rotZ };
}

export interface ProceduralMotionInput {
  dt: number;
  bobPhase: number;
  bobAmount: number;
  moveInputX: number;
  moveInputZ: number;
  sprinting: boolean;
  crouching: boolean;
  prone?: boolean;
  proneRelYaw?: number;
  supine?: boolean;
  sliding?: boolean;
  slideRelX?: number;
  diving?: boolean;
  diveRelX?: number;
  diveRelZ?: number;
  mantling?: boolean;
  aiming: boolean;
  adsBlend: number;
  reloadProgress: number;
  reloading: boolean;
  comfort?: {
    bobScale?: number;
    rollScale?: number;
    reduceWeaponSway?: boolean;
    dynamicFov?: boolean;
  };
}

export interface ProceduralMotionOutput {
  camOffsetX: number;
  camOffsetY: number;
  camRoll: number;
  camPitchOffset: number;
  weaponOffsetX: number;
  weaponOffsetY: number;
  weaponOffsetZ: number;
  weaponRotX: number;
  weaponRotY: number;
  weaponRotZ: number;
  fovPunchDeg: number;
}

export function stepProceduralMotion(
  state: ProceduralMotionState,
  input: ProceduralMotionInput,
  out?: ProceduralMotionOutput,
): ProceduralMotionOutput {
  const dt = Math.max(0, Math.min(input.dt, 0.05));
  state.idleTime += dt;

  // 1. Springs: look inertia, strafe roll, forward/back momentum, sprint & crouch transitions
  const swayX = stepSpring(state.swayX, 0, 145, 16, dt);
  const swayY = stepSpring(state.swayY, 0, 145, 16, dt);
  const swayRoll = stepSpring(state.swayRoll, 0, 130, 14, dt);

  const adsFactor = 1 - Math.max(0, Math.min(1, input.adsBlend)) * 0.72;
  const targetCamRoll = -input.moveInputX * 0.032 * (input.aiming ? 0.35 : 1.0);
  const camRoll = stepSpring(state.cameraRoll, targetCamRoll, 95, 14, dt);

  const targetMovePitch = input.moveInputZ * -0.022 * adsFactor;
  const movePitch = stepSpring(state.movePitch, targetMovePitch, 90, 15, dt);

  const landingDip = stepSpring(state.landingDip, 0, 160, 18, dt);
  const weaponLandDip = stepSpring(state.weaponLandDip, 0, 150, 15, dt);

  const recoilZ = stepSpring(state.recoilZ, 0, 260, 22, dt);
  const recoilPitch = stepSpring(state.recoilPitch, 0, 230, 20, dt);
  const recoilRoll = stepSpring(state.recoilRoll, 0, 210, 18, dt);

  const sprintBlend = stepSpring(state.sprintBlend, input.sprinting ? 1 : 0, 110, 16, dt);
  const sliding = Boolean(input.sliding);
  const diving = Boolean(input.diving);
  const prone = Boolean(input.prone);
  const supine = Boolean(input.supine);
  const mantling = Boolean(input.mantling);
  const slideBlend = stepSpring(state.slideBlend, sliding ? 1 : 0, 130, 16, dt);
  const mantleBlend = stepSpring(state.mantleBlend, mantling ? 1 : 0, 145, 17, dt);
  const proneBlend = stepSpring(state.proneBlend, prone && !diving ? 1 : 0, 105, 15, dt);
  const supineBlend = stepSpring(state.supineBlend, prone && supine && !diving ? 1 : 0, 95, 14, dt);
  const diveBlend = stepSpring(state.diveBlend, diving ? 1 : 0, 140, 16, dt);
  const comfortBobScale = Math.max(0, Math.min(1, input.comfort?.bobScale ?? 1));
  const comfortRollScale = Math.max(0, Math.min(1, input.comfort?.rollScale ?? 1));
  const weaponSwayScale = input.comfort?.reduceWeaponSway ? 0.25 : 1.0;
  const dynamicFov = input.comfort?.dynamicFov ?? true;
  const fovPunchDeg = dynamicFov
    ? Math.max(0, Math.min(2.6, stepSpring(state.fovPunch, 0, 220, 22, dt)))
    : (stepSpring(state.fovPunch, 0, 220, 22, dt), 0);
  const crouchTilt = stepSpring(
    state.crouchTilt,
    input.crouching && !input.aiming && !sliding && !prone ? 1 : 0,
    95,
    15,
    dt,
  );

  // Subtle supine-ready lateral shoulder roll when pivoting past ±60° while prone
  const relYaw = input.proneRelYaw ?? 0;
  const proneSupineRoll =
    prone && !diving && !input.aiming
      ? Math.max(-0.14, Math.min(0.14, Math.sin(relYaw) * 0.1 + supineBlend * 0.035 * Math.sign(Math.sin(relYaw) || 1)))
      : 0;

  // Direction-aware omni-slide & omni-dive banking sign
  const slideRelX = input.slideRelX ?? 0;
  const slideBankSign = Math.abs(slideRelX) > 0.2 ? -Math.sign(slideRelX) : -1;
  const diveRelX = input.diveRelX ?? 0;
  const diveRelZ = input.diveRelZ ?? 1;
  const divePitchDir = diveRelZ >= 0 ? -0.085 : 0.095;
  const diveBankDir = Math.abs(diveRelX) > 0.18 ? -diveRelX * 0.085 : -0.045;

  // 2. Organic breathing figure-8 idle drift (steadier when prone or ADS)
  const breathScale = input.aiming ? 0.16 : prone ? 0.48 : 1.0;
  const breathX = Math.sin(state.idleTime * 1.15) * 0.0028 * breathScale;
  const breathY = Math.sin(state.idleTime * 2.3) * 0.0038 * breathScale;
  const camBreathY = Math.sin(state.idleTime * 1.45) * 0.006 * breathScale;

  // 3. Distance-synced gait cycle (figure-8 weapon swing + vertical/lateral camera stride)
  const walkScale = input.aiming ? 0.25 : 1.0;
  const gaitSin = Math.sin(input.bobPhase);
  const gaitCos = Math.cos(input.bobPhase);
  const gaitAbsSin = Math.abs(gaitSin);

  const camBobX = gaitCos * 0.024 * input.bobAmount * walkScale;
  const camBobY = gaitAbsSin * 0.044 * input.bobAmount * walkScale;

  const wBobX = gaitCos * 0.015 * input.bobAmount * walkScale;
  const wBobY = -gaitAbsSin * 0.016 * input.bobAmount * walkScale;
  const wBobRoll = gaitCos * 0.022 * input.bobAmount * walkScale;

  // 4. Reload choreography
  const reload = input.reloading
    ? computeReloadPose(input.reloadProgress)
    : { posX: 0, posY: 0, posZ: 0, rotX: 0, rotY: 0, rotZ: 0 };

  const target: ProceduralMotionOutput = out ?? {
    camOffsetX: 0,
    camOffsetY: 0,
    camRoll: 0,
    camPitchOffset: 0,
    weaponOffsetX: 0,
    weaponOffsetY: 0,
    weaponOffsetZ: 0,
    weaponRotX: 0,
    weaponRotY: 0,
    weaponRotZ: 0,
    fovPunchDeg: 0,
  };

  target.camOffsetX = camBobX * comfortBobScale || 0;
  target.camOffsetY =
    (camBobY +
      camBreathY +
      Math.max(-0.22, Math.min(0.14, landingDip * 0.8)) -
      mantleBlend * 0.05) *
      comfortBobScale || 0;
  target.camRoll =
    (camRoll +
      gaitCos * 0.007 * input.bobAmount * walkScale +
      slideBlend * slideBankSign * (input.aiming ? 0.032 : 0.092) +
      diveBlend * diveBankDir +
      proneBlend * proneSupineRoll) *
      comfortRollScale || 0;
  target.camPitchOffset =
    (Math.max(-0.08, Math.min(0.08, landingDip * 0.14)) - mantleBlend * 0.075) * comfortBobScale +
      (slideBlend * 0.02 + diveBlend * divePitchDir + supineBlend * 0.03) * comfortRollScale || 0;

  // Tactical slide cant opens the sightline while lowering slightly
  const slideCantFactor = slideBlend * (input.aiming ? 0.25 : 1.0);
  const diveFactor = diveBlend * (input.aiming ? 0.35 : 1.0);
  const proneCant = proneBlend * (input.aiming ? 0.15 : 1.0);

  target.weaponOffsetX =
    swayX * adsFactor * weaponSwayScale +
    breathX * weaponSwayScale +
    wBobX * weaponSwayScale -
    sprintBlend * 0.045 -
    crouchTilt * 0.014 -
    slideCantFactor * 0.055 -
    diveFactor * 0.03 +
    mantleBlend * 0.06 +
    reload.posX;
  target.weaponOffsetY =
    swayY * adsFactor * weaponSwayScale +
    breathY * weaponSwayScale +
    wBobY * weaponSwayScale +
    Math.max(-0.14, Math.min(0.08, weaponLandDip * 0.55)) -
    sprintBlend * 0.048 -
    crouchTilt * 0.012 -
    slideCantFactor * 0.028 -
    diveFactor * 0.065 -
    proneCant * 0.015 -
    mantleBlend * 0.21 +
    reload.posY;
  target.weaponOffsetZ =
    recoilZ * 0.68 -
    sprintBlend * 0.012 +
    slideCantFactor * 0.02 -
    diveFactor * 0.035 +
    mantleBlend * 0.05 +
    reload.posZ;

  target.weaponRotX =
    movePitch +
    recoilPitch * 0.58 -
    sprintBlend * 0.14 +
    Math.max(-0.18, Math.min(0.12, -weaponLandDip * 0.65)) +
    slideCantFactor * 0.06 -
    diveFactor * 0.16 -
    mantleBlend * 0.42 +
    reload.rotX;
  target.weaponRotY =
    sprintBlend * 0.34 +
    swayX * 1.15 * adsFactor * weaponSwayScale +
    slideCantFactor * 0.1 +
    diveFactor * 0.08 -
    mantleBlend * 0.24 +
    reload.rotY;
  target.weaponRotZ =
    swayRoll * adsFactor * weaponSwayScale +
    wBobRoll * weaponSwayScale +
    recoilRoll * 0.18 +
    sprintBlend * 0.24 +
    crouchTilt * 0.14 +
    slideCantFactor * -slideBankSign * 0.42 +
    diveFactor * (Math.abs(diveRelX) > 0.18 ? diveRelX * 0.28 : 0.22) +
    proneCant * (0.09 + proneSupineRoll * 0.9) +
    supineBlend * 0.06 +
    mantleBlend * 0.35 +
    reload.rotZ;
  target.fovPunchDeg = fovPunchDeg;

  return target;
}
