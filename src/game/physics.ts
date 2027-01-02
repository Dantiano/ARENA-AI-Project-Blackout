import type { ColliderBox, MoveInput, PlayerState, RampSurface, Vec3 } from './types';

/** Real-world military operator metrics in meters */
export const PLAYER_METRICS = {
  radius: 0.38,
  heightStand: 1.82,
  heightCrouch: 1.28,
  eyeStand: 1.66,
  eyeCrouch: 1.12,
  stepHeight: 0.42,
  walkSpeed: 4.8,
  sprintSpeed: 7.4,
  crouchSpeed: 2.7,
  groundAccel: 38.0,
  groundFriction: 11.5,
  airAccel: 11.0,
  gravity: 22.0,
  jumpSpeed: 7.6,
  coyoteTime: 0.1,
  jumpBufferTime: 0.12,
  pitchMin: (-84 * Math.PI) / 180,
  pitchMax: (84 * Math.PI) / 180,
  baseFov: 74,
  minFov: 65,
  maxFov: 105,
  // Tactical slide metrics
  heightSlide: 0.96,
  eyeSlide: 0.78,
  slideStartSpeed: 10.2,
  slideEndSpeed: 3.1,
  slideDuration: 0.68,
  slideCooldown: 0.42,
  slideJumpBoost: 1.08,
  slideCancelMomentumTime: 0.18,
  slideCancelRetention: 0.95,
  slideCancelControl: 5.0,
  // Mantle / vault metrics
  mantleMinHeight: 0.48,
  mantleMaxHeight: 1.85,
  autoMantleGroundMaxHeight: 1.48,
  mantleReachDist: 0.95,
  mantleCooldown: 0.25,
  // Prone & dolphin dive metrics
  heightProne: 0.56,
  eyeProne: 0.42,
  proneSpeed: 1.55,
  diveForwardSpeed: 8.6,
  diveUpSpeed: 4.3,
  diveCooldown: 0.55,
  diveRecoveryTime: 0.30,
} as const;

export const MAX_DT = 0.05;

export function createInitialPlayerState(spawn: {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}): PlayerState {
  return {
    position: { x: spawn.x, y: spawn.y, z: spawn.z },
    velocity: { x: 0, y: 0, z: 0 },
    yaw: spawn.yaw,
    pitch: spawn.pitch,
    grounded: true,
    stance: 'stand',
    sprinting: false,
    eyeHeight: PLAYER_METRICS.eyeStand,
    height: PLAYER_METRICS.heightStand,
    coyoteTimer: PLAYER_METRICS.coyoteTime,
    jumpBufferTimer: 0,
    bobPhase: 0,
    bobAmount: 0,
    stepAccum: 0,
    hp: 100,
    maxHp: 100,
    sliding: false,
    slideTimer: 0,
    slideDuration: PLAYER_METRICS.slideDuration,
    slideCooldownTimer: 0,
    slideCancelTimer: 0,
    slideDirX: 0,
    slideDirZ: -1,
    mantling: false,
    mantleTimer: 0,
    mantleDuration: 0.3,
    mantleCooldownTimer: 0,
    mantleStart: { x: spawn.x, y: spawn.y, z: spawn.z },
    mantleTarget: { x: spawn.x, y: spawn.y, z: spawn.z },
    mantleEndCrouch: false,
    proneBodyYaw: spawn.yaw,
    supine: false,
    diving: false,
    diveTimer: 0,
    diveCooldownTimer: 0,
    diveRecoveryTimer: 0,
    diveDirX: 0,
    diveDirZ: -1,
  };
}

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, MAX_DT);
}

export function applyLookDelta(
  player: PlayerState,
  deltaYawRad: number,
  deltaPitchRad: number,
): void {
  player.yaw -= deltaYawRad;
  player.pitch = Math.max(
    PLAYER_METRICS.pitchMin,
    Math.min(PLAYER_METRICS.pitchMax, player.pitch - deltaPitchRad),
  );
  // Keep yaw wrapped in [-PI, PI]
  const twoPi = Math.PI * 2;
  player.yaw = ((((player.yaw + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function getRampHeightAt(
  x: number,
  z: number,
  ramps: readonly RampSurface[],
): number | null {
  let highest: number | null = null;
  for (let i = 0; i < ramps.length; i++) {
    const r = ramps[i];
    if (x < r.minX || x > r.maxX || z < r.minZ || z > r.maxZ) continue;
    let t = 0;
    if (r.axis === 'z-') {
      t = (r.maxZ - z) / Math.max(0.0001, r.maxZ - r.minZ);
    } else if (r.axis === 'z+') {
      t = (z - r.minZ) / Math.max(0.0001, r.maxZ - r.minZ);
    } else if (r.axis === 'x+') {
      t = (x - r.minX) / Math.max(0.0001, r.maxX - r.minX);
    } else {
      t = (r.maxX - x) / Math.max(0.0001, r.maxX - r.minX);
    }
    const clampedT = Math.max(0, Math.min(1, t));
    const h = r.yLow + (r.yHigh - r.yLow) * clampedT;
    if (highest === null || h > highest) {
      highest = h;
    }
  }
  return highest;
}

function hasOverheadClearance(
  x: number,
  y: number,
  z: number,
  radius: number,
  targetHeight: number,
  colliders: readonly ColliderBox[],
): boolean {
  const top = y + targetHeight;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.minY <= y + 0.05 || c.minY >= top) continue;
    if (c.maxY <= y + 0.05) continue;
    const closestX = Math.max(c.minX, Math.min(x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < radius * radius) {
      return false;
    }
  }
  return true;
}

function isLandingBlockedAt(
  x: number,
  footY: number,
  z: number,
  radius: number,
  height: number,
  colliders: readonly ColliderBox[],
  supportBoxId: string,
): boolean {
  const headY = footY + height;
  for (let i = 0; i < colliders.length; i++) {
    const collider = colliders[i];
    if (collider.id === supportBoxId) continue;
    if (collider.maxY <= footY - 0.01 || collider.minY >= headY - 0.01) continue;

    const closestX = Math.max(collider.minX, Math.min(x, collider.maxX));
    const closestZ = Math.max(collider.minZ, Math.min(z, collider.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < radius * radius) return true;
  }
  return false;
}

/**
 * Push a vertical cylinder (footY .. footY + height, radius) horizontally out of solid AABBs.
 * Runs two relaxation passes so corners between two adjacent barriers never leak the player through.
 */
export function resolveHorizontalCollisions(
  pos: Vec3,
  radius: number,
  height: number,
  colliders: readonly ColliderBox[],
  stepHeight: number = PLAYER_METRICS.stepHeight,
): { collidedX: boolean; collidedZ: boolean } {
  let collidedX = false;
  let collidedZ = false;
  const footY = pos.y;
  const headY = pos.y + height;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      // Ignore floors below step height and roofs above head
      if (c.maxY <= footY + stepHeight && c.maxY > footY - 0.05) continue;
      if (c.maxY <= footY + 0.01) continue;
      if (c.minY >= headY - 0.02) continue;

      const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq >= radius * radius) continue;

      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        pos.x += nx * push;
        pos.z += nz * push;
        if (Math.abs(nx) > 0.35) collidedX = true;
        if (Math.abs(nz) > 0.35) collidedZ = true;
      } else {
        // Center is inside box: eject along shallowest axis
        const penLeft = Math.abs(pos.x - c.minX);
        const penRight = Math.abs(c.maxX - pos.x);
        const penBack = Math.abs(pos.z - c.minZ);
        const penFront = Math.abs(c.maxZ - pos.z);
        const minPen = Math.min(penLeft, penRight, penBack, penFront);
        if (minPen === penLeft) {
          pos.x = c.minX - radius;
          collidedX = true;
        } else if (minPen === penRight) {
          pos.x = c.maxX + radius;
          collidedX = true;
        } else if (minPen === penBack) {
          pos.z = c.minZ - radius;
          collidedZ = true;
        } else {
          pos.z = c.maxZ + radius;
          collidedZ = true;
        }
      }
    }
  }

  return { collidedX, collidedZ };
}

export function getSupportHeightAt(
  x: number,
  currentY: number,
  z: number,
  radius: number,
  colliders: readonly ColliderBox[],
  ramps: readonly RampSurface[],
): number {
  let supportY = 0;
  const maxReach = currentY + PLAYER_METRICS.stepHeight + 0.06;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.maxY > maxReach) continue;
    const closestX = Math.max(c.minX, Math.min(x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < (radius * 0.92) * (radius * 0.92)) {
      if (c.maxY > supportY) supportY = c.maxY;
    }
  }

  const rampY = getRampHeightAt(x, z, ramps);
  if (rampY !== null && rampY <= maxReach && rampY > supportY) {
    supportY = rampY;
  }

  return supportY;
}

export function getSupportSurfaceAt(
  x: number,
  currentY: number,
  z: number,
  radius: number,
  colliders: readonly ColliderBox[],
): NonNullable<ColliderBox['surface']> {
  let highestY = -0.01;
  let surface: NonNullable<ColliderBox['surface']> = 'concrete';
  const maxReach = currentY + PLAYER_METRICS.stepHeight + 0.08;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.maxY > maxReach) continue;
    const closestX = Math.max(c.minX, Math.min(x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < (radius * 0.92) * (radius * 0.92)) {
      if (c.maxY > highestY) {
        highestY = c.maxY;
        surface = c.surface ?? 'concrete';
      }
    }
  }
  return surface;
}

export interface MantleCandidate {
  boxId: string;
  ledgeY: number;
  climbHeight: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  endCrouch: boolean;
}

/**
 * Probes forward along horizontal facing direction to locate a valid mantle/vault ledge.
 * Ensures landing pad fits at least crouched height and climb column has headroom.
 */
export function detectMantleLedge(
  player: PlayerState,
  colliders: readonly ColliderBox[],
  maxClimbHeight: number = PLAYER_METRICS.mantleMaxHeight,
): MantleCandidate | null {
  const forwardX = -Math.sin(player.yaw);
  const forwardZ = -Math.cos(player.yaw);
  const footY = player.position.y;
  const minLedgeY = footY + PLAYER_METRICS.mantleMinHeight;
  const maxLedgeY = footY + maxClimbHeight;

  let best: MantleCandidate | null = null;
  let bestDist = Infinity;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.isBoundary) continue;
    if (c.maxY < minLedgeY || c.maxY > maxLedgeY) continue;
    if (c.maxY - c.minY < 0.28) continue;

    // Sample three probe distances forward from player center to catch flush & slightly recessed ledges
    let hitDist = -1;
    let probeX = 0;
    let probeZ = 0;
    for (const d of [PLAYER_METRICS.radius + 0.12, PLAYER_METRICS.radius + 0.34, PLAYER_METRICS.mantleReachDist]) {
      const px = player.position.x + forwardX * d;
      const pz = player.position.z + forwardZ * d;
      const pad = 0.08;
      if (px >= c.minX - pad && px <= c.maxX + pad && pz >= c.minZ - pad && pz <= c.maxZ + pad) {
        hitDist = d;
        probeX = px;
        probeZ = pz;
        break;
      }
    }
    if (hitDist < 0 || hitDist >= bestDist) continue;

    // Compute a clean landing point seated onto the ledge interior
    const landX = Math.max(c.minX + PLAYER_METRICS.radius * 0.6, Math.min(c.maxX - PLAYER_METRICS.radius * 0.6, probeX + forwardX * 0.24));
    const landZ = Math.max(c.minZ + PLAYER_METRICS.radius * 0.6, Math.min(c.maxZ - PLAYER_METRICS.radius * 0.6, probeZ + forwardZ * 0.24));

    // Check thin barriers (like Jersey barriers): if landing point crosses past the far edge, keep it centered or vault slightly past
    const boxWidthX = c.maxX - c.minX;
    const boxDepthZ = c.maxZ - c.minZ;
    let finalX = landX;
    let finalZ = landZ;
    if (boxWidthX < PLAYER_METRICS.radius * 1.4 && Math.abs(forwardX) > Math.abs(forwardZ)) {
      finalX = (c.minX + c.maxX) * 0.5;
    }
    if (boxDepthZ < PLAYER_METRICS.radius * 1.4 && Math.abs(forwardZ) >= Math.abs(forwardX)) {
      finalZ = (c.minZ + c.maxZ) * 0.5;
    }

    if (
      isLandingBlockedAt(
        finalX,
        c.maxY,
        finalZ,
        PLAYER_METRICS.radius * 0.85,
        PLAYER_METRICS.heightCrouch,
        colliders,
        c.id,
      )
    ) {
      continue;
    }

    // Must clear crouch height above the ledge
    const canCrouch = hasOverheadClearance(
      finalX,
      c.maxY + 0.02,
      finalZ,
      PLAYER_METRICS.radius * 0.85,
      PLAYER_METRICS.heightCrouch,
      colliders,
    );
    if (!canCrouch) continue;

    // Also make sure there is no ceiling blocking the vertical climb straight above the player
    const climbClear = hasOverheadClearance(
      player.position.x,
      footY + PLAYER_METRICS.heightCrouch * 0.5,
      player.position.z,
      PLAYER_METRICS.radius * 0.72,
      c.maxY - footY + PLAYER_METRICS.heightCrouch * 0.5,
      colliders,
    );
    if (!climbClear) continue;

    const canStand = hasOverheadClearance(
      finalX,
      c.maxY + 0.02,
      finalZ,
      PLAYER_METRICS.radius * 0.85,
      PLAYER_METRICS.heightStand,
      colliders,
    );

    bestDist = hitDist;
    best = {
      boxId: c.id,
      ledgeY: c.maxY,
      climbHeight: c.maxY - footY,
      targetX: finalX,
      targetY: c.maxY,
      targetZ: finalZ,
      endCrouch: !canStand,
    };
  }

  return best;
}

export function clampBaseFov(deg: number): number {
  if (!Number.isFinite(deg)) return PLAYER_METRICS.baseFov;
  return Math.max(PLAYER_METRICS.minFov, Math.min(PLAYER_METRICS.maxFov, Math.round(deg)));
}

/**
 * Computes target world camera vertical FOV combining user preference, ADS zoom,
 * sprint/slide/mantle velocity widening, fire micro-punch, and portrait Hor+ safeguard.
 */
export function computeTargetFov(params: {
  baseFov: number;
  weaponAdsFov: number;
  aiming: boolean;
  sprinting: boolean;
  sliding: boolean;
  diving?: boolean;
  prone?: boolean;
  mantling: boolean;
  firePunchDeg?: number;
  aspect?: number;
  dynamicFov?: boolean;
}): number {
  const base = clampBaseFov(params.baseFov);
  if (params.aiming) {
    // Always guarantee meaningful optical zoom even when user raises base FOV above 90°
    return Math.max(42, Math.min(params.weaponAdsFov, base - 12));
  }
  let target = base;
  const allowDynamic = params.dynamicFov ?? true;
  if (allowDynamic) {
    if (params.diving) {
      target += 9.5;
    } else if (params.sliding) {
      target += 11.0;
    } else if (params.sprinting) {
      target += 5.5;
    } else if (params.mantling) {
      target += 3.5;
    } else if (params.prone) {
      target -= 3.0;
    }
    if (params.firePunchDeg && Number.isFinite(params.firePunchDeg)) {
      target += params.firePunchDeg;
    }
  }
  // Gentle Hor+ widening on narrow portrait viewports so vertical FPS doesn't feel boxed in
  if (params.aspect && params.aspect > 0 && params.aspect < 1.0) {
    const portraitBoost = Math.min(12, (1.0 - params.aspect) * 20);
    target += portraitBoost;
  }
  return Math.max(45, Math.min(112, target));
}

export interface StepPlayerResult {
  landed: boolean;
  landedImpactSpeed: number;
  jumped: boolean;
  footstepTriggered: boolean;
  collided: boolean;
  slideStarted: boolean;
  slideCanceled: boolean;
  diveStarted: boolean;
  diveLanded: boolean;
  proneEntered: boolean;
  proneExited: boolean;
  mantleStarted: boolean;
  mantleFinished: boolean;
  mantleHeight: number;
  canMantle: boolean;
  supineChanged: boolean;
}

function wrapAngleRad(angle: number): number {
  const twoPi = Math.PI * 2;
  return ((((angle + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
}

export function stepPlayer(
  player: PlayerState,
  input: MoveInput,
  rawDt: number,
  colliders: readonly ColliderBox[],
  ramps: readonly RampSurface[],
  speedMultiplier = 1.0,
): StepPlayerResult {
  const dt = clampDt(rawDt);
  const result: StepPlayerResult = {
    landed: false,
    landedImpactSpeed: 0,
    jumped: false,
    footstepTriggered: false,
    collided: false,
    slideStarted: false,
    slideCanceled: false,
    diveStarted: false,
    diveLanded: false,
    proneEntered: false,
    proneExited: false,
    mantleStarted: false,
    mantleFinished: false,
    mantleHeight: 0,
    canMantle: false,
    supineChanged: false,
  };
  if (dt <= 0) return result;

  // Cooldown decay
  player.slideCooldownTimer = Math.max(0, player.slideCooldownTimer - dt);
  player.slideCancelTimer = Math.max(0, player.slideCancelTimer - dt);
  player.mantleCooldownTimer = Math.max(0, player.mantleCooldownTimer - dt);
  player.diveCooldownTimer = Math.max(0, player.diveCooldownTimer - dt);
  player.diveRecoveryTimer = Math.max(0, player.diveRecoveryTimer - dt);

  // Active mantle arc overrides standard ground/air collision until completion
  if (player.mantling) {
    player.mantleTimer += dt;
    const t = Math.min(1, player.mantleTimer / Math.max(0.05, player.mantleDuration));
    // Vertical pulls up swiftly (cubic ease-out) while horizontal glides smoothly onto ledge top
    const easeY = 1 - Math.pow(1 - t, 3);
    const easeXZ = t * t * (3 - 2 * t);
    player.position.x = player.mantleStart.x + (player.mantleTarget.x - player.mantleStart.x) * easeXZ;
    player.position.y = player.mantleStart.y + (player.mantleTarget.y - player.mantleStart.y) * easeY;
    player.position.z = player.mantleStart.z + (player.mantleTarget.z - player.mantleStart.z) * easeXZ;
    player.velocity.x = 0;
    player.velocity.y = 0;
    player.velocity.z = 0;
    player.grounded = false;
    player.sprinting = false;
    player.sliding = false;
    player.bobAmount = damp(player.bobAmount, 0, 14, dt);

    const targetEye = player.mantleEndCrouch ? PLAYER_METRICS.eyeCrouch : PLAYER_METRICS.eyeStand;
    player.eyeHeight = damp(player.eyeHeight, targetEye, 12, dt);

    if (t >= 1) {
      player.mantling = false;
      player.mantleTimer = 0;
      player.mantleCooldownTimer = PLAYER_METRICS.mantleCooldown;
      player.grounded = true;
      player.stance = player.mantleEndCrouch ? 'crouch' : 'stand';
      player.height = player.mantleEndCrouch
        ? PLAYER_METRICS.heightCrouch
        : PLAYER_METRICS.heightStand;
      // Preserve gentle forward step-off momentum
      const forwardX = -Math.sin(player.yaw);
      const forwardZ = -Math.cos(player.yaw);
      player.velocity.x = forwardX * 2.2;
      player.velocity.z = forwardZ * 2.2;
      result.mantleFinished = true;
    }
    return result;
  }

  // Normalize horizontal move intent
  let wishX = input.moveX;
  let wishZ = input.moveZ;
  const wishLen = Math.hypot(wishX, wishZ);
  if (wishLen > 1) {
    wishX /= wishLen;
    wishZ /= wishLen;
  }

  // Basis vectors from yaw (yaw=0 looks toward -Z)
  const sinYaw = Math.sin(player.yaw);
  const cosYaw = Math.cos(player.yaw);
  const forwardX = -sinYaw;
  const forwardZ = -cosYaw;
  const rightX = cosYaw;
  const rightZ = -sinYaw;

  // Check if a climbable ledge sits ahead (used for UI prompt, manual mantle, and auto-mantle)
  const ledge =
    player.mantleCooldownTimer <= 0 ? detectMantleLedge(player, colliders) : null;
  result.canMantle = ledge !== null;

  const autoMantleAllowed = input.autoMantle !== false;
  const shouldAutoMantle =
    autoMantleAllowed &&
    ledge !== null &&
    wishZ > 0.3 &&
    !player.sliding &&
    ((!player.grounded && ledge.climbHeight <= PLAYER_METRICS.mantleMaxHeight) ||
      (player.grounded && input.sprint && ledge.climbHeight <= PLAYER_METRICS.autoMantleGroundMaxHeight));

  const shouldManualMantle = ledge !== null && input.jumpJustPressed;

  if (ledge && (shouldManualMantle || shouldAutoMantle)) {
    player.mantling = true;
    player.sliding = false;
    player.slideTimer = 0;
    player.sprinting = false;
    player.mantleTimer = 0;
    player.mantleDuration = 0.24 + Math.min(0.18, (ledge.climbHeight - 0.5) * 0.14);
    player.mantleStart = { x: player.position.x, y: player.position.y, z: player.position.z };
    player.mantleTarget = { x: ledge.targetX, y: ledge.targetY, z: ledge.targetZ };
    player.mantleEndCrouch = ledge.endCrouch;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    result.mantleStarted = true;
    result.mantleHeight = ledge.climbHeight;
    result.canMantle = false;
    return result;
  }

  // 360° Omni-directional fast-movement check (forward, backward, lateral, diagonal)
  const currentHorizSpeed = Math.hypot(player.velocity.x, player.velocity.z);
  const movingFast = player.sprinting || (input.sprint && wishLen > 0.2) || currentHorizSpeed >= 5.2;

  // Trigger Omni-Dive when pressing Dive (X), Sprint+Prone (Z), OR chaining straight out of an active Slide!
  const wantsDive =
    !player.diving &&
    (player.grounded || player.sliding) &&
    player.diveCooldownTimer <= 0 &&
    (Boolean(input.diveJustPressed) || (Boolean(input.proneJustPressed) && movingFast));

  if (wantsDive) {
    player.diving = true;
    player.diveTimer = 0;
    player.sliding = false;
    player.slideTimer = 0;
    player.sprinting = false;
    player.stance = 'prone';
    player.supine = false;
    player.height = PLAYER_METRICS.heightProne;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;

    // 360° omni-directional dive vector (input intent takes priority so you can redirect mid-slide/strafe)
    const wishWorldX = rightX * wishX + forwardX * wishZ;
    const wishWorldZ = rightZ * wishX + forwardZ * wishZ;
    const dirX =
      wishLen > 0.12
        ? wishWorldX
        : currentHorizSpeed > 0.5
          ? player.velocity.x / currentHorizSpeed
          : forwardX;
    const dirZ =
      wishLen > 0.12
        ? wishWorldZ
        : currentHorizSpeed > 0.5
          ? player.velocity.z / currentHorizSpeed
          : forwardZ;
    const dLen = Math.hypot(dirX, dirZ) || 1;
    player.diveDirX = dirX / dLen;
    player.diveDirZ = dirZ / dLen;
    player.proneBodyYaw = Math.atan2(-player.diveDirX, -player.diveDirZ);

    const launchSpeed = PLAYER_METRICS.diveForwardSpeed * Math.max(0.85, speedMultiplier);
    player.velocity.x = player.diveDirX * launchSpeed;
    player.velocity.z = player.diveDirZ * launchSpeed;
    player.velocity.y = PLAYER_METRICS.diveUpSpeed;
    result.diveStarted = true;
  }

  if (player.diving) {
    player.diveTimer += dt;
  }

  // Trigger 360° Omni-Slide when crouching while sprinting or moving fast in ANY direction
  const canStartSlide =
    !player.sliding &&
    !player.diving &&
    player.stance !== 'prone' &&
    player.grounded &&
    player.slideCooldownTimer <= 0 &&
    Boolean(input.crouchJustPressed) &&
    movingFast;

  if (canStartSlide) {
    player.sliding = true;
    player.slideTimer = 0;
    player.slideDuration = PLAYER_METRICS.slideDuration;
    player.slideCancelTimer = 0;
    player.stance = 'crouch';
    const wishWorldX = rightX * wishX + forwardX * wishZ;
    const wishWorldZ = rightZ * wishX + forwardZ * wishZ;
    const dirX =
      wishLen > 0.12
        ? wishWorldX
        : currentHorizSpeed > 0.5
          ? player.velocity.x / currentHorizSpeed
          : forwardX;
    const dirZ =
      wishLen > 0.12
        ? wishWorldZ
        : currentHorizSpeed > 0.5
          ? player.velocity.z / currentHorizSpeed
          : forwardZ;
    const dLen = Math.hypot(dirX, dirZ) || 1;
    player.slideDirX = dirX / dLen;
    player.slideDirZ = dirZ / dLen;
    const boostSpeed = PLAYER_METRICS.slideStartSpeed * Math.max(0.85, speedMultiplier);
    player.velocity.x = player.slideDirX * boostSpeed;
    player.velocity.z = player.slideDirZ * boostSpeed;
    result.slideStarted = true;
    input.crouchJustPressed = false;
  }

  // Update slide timer
  if (player.sliding) {
    // Crouch/ADS cancel is a state transition first; animation only follows the simulation.
    const wantsSlideCancel = input.crouchJustPressed || input.aiming === true;
    if (wantsSlideCancel) {
      player.sliding = false;
      player.slideTimer = 0;
      player.slideCooldownTimer = PLAYER_METRICS.slideCooldown;
      player.slideCancelTimer = PLAYER_METRICS.slideCancelMomentumTime;
      player.velocity.x *= PLAYER_METRICS.slideCancelRetention;
      player.velocity.z *= PLAYER_METRICS.slideCancelRetention;
      input.crouch = false;
      input.crouchJustPressed = false;
      if (
        hasOverheadClearance(
          player.position.x,
          player.position.y,
          player.position.z,
          PLAYER_METRICS.radius,
          PLAYER_METRICS.heightStand,
          colliders,
        )
      ) {
        player.stance = 'stand';
      }
      result.slideCanceled = true;
    }

    player.slideTimer += dt;
    const slideT = player.slideTimer / Math.max(0.1, player.slideDuration);
    const speedCurve =
      PLAYER_METRICS.slideStartSpeed +
      (PLAYER_METRICS.slideEndSpeed - PLAYER_METRICS.slideStartSpeed) * (slideT * slideT * 0.4 + slideT * 0.6);
    const targetSpeed = speedCurve * Math.max(0.85, speedMultiplier);
    // Allow subtle lateral steer during slide without breaking momentum lock
    const steerX = rightX * wishX * 1.15;
    const steerZ = rightZ * wishX * 1.15;
    player.velocity.x = player.slideDirX * targetSpeed + steerX;
    player.velocity.z = player.slideDirZ * targetSpeed + steerZ;

    if (slideT >= 1 || !player.grounded) {
      player.sliding = false;
      player.slideCooldownTimer = PLAYER_METRICS.slideCooldown;
    }
  }

  // Stance state machine (stand <-> crouch <-> prone) with overhead clearance safeguards
  const prevStance = player.stance;
  if (player.diving) {
    player.stance = 'prone';
  } else if (player.sliding) {
    player.stance = 'crouch';
  } else if (input.proneJustPressed && !result.diveStarted) {
    if (player.stance === 'prone') {
      // Attempt to stand up; fall back to crouch if under low ceiling
      if (
        hasOverheadClearance(
          player.position.x,
          player.position.y,
          player.position.z,
          PLAYER_METRICS.radius,
          PLAYER_METRICS.heightStand,
          colliders,
        )
      ) {
        player.stance = 'stand';
      } else if (
        hasOverheadClearance(
          player.position.x,
          player.position.y,
          player.position.z,
          PLAYER_METRICS.radius,
          PLAYER_METRICS.heightCrouch,
          colliders,
        )
      ) {
        player.stance = 'crouch';
      }
    } else {
      player.stance = 'prone';
      player.proneBodyYaw = player.yaw;
    }
  } else if (player.stance === 'prone') {
    // Allow exiting prone cleanly via Crouch (C) or Jump (Space) or Sprint forward when recovered
    if (input.crouchJustPressed || input.jumpJustPressed || (input.sprint && wishLen > 0.3 && player.diveRecoveryTimer <= 0)) {
      const targetCrouch = Boolean(input.crouchJustPressed);
      if (
        !targetCrouch &&
        hasOverheadClearance(
          player.position.x,
          player.position.y,
          player.position.z,
          PLAYER_METRICS.radius,
          PLAYER_METRICS.heightStand,
          colliders,
        )
      ) {
        player.stance = 'stand';
        input.jumpJustPressed = false;
      } else if (
        hasOverheadClearance(
          player.position.x,
          player.position.y,
          player.position.z,
          PLAYER_METRICS.radius,
          PLAYER_METRICS.heightCrouch,
          colliders,
        )
      ) {
        player.stance = 'crouch';
        input.jumpJustPressed = false;
      }
    }
  } else if (input.crouch) {
    player.stance = 'crouch';
  } else if (
    player.stance === 'crouch' &&
    hasOverheadClearance(
      player.position.x,
      player.position.y,
      player.position.z,
      PLAYER_METRICS.radius,
      PLAYER_METRICS.heightStand,
      colliders,
    )
  ) {
    player.stance = 'stand';
  }

  if (prevStance !== 'prone' && player.stance === 'prone' && !result.diveStarted) {
    result.proneEntered = true;
  } else if (prevStance === 'prone' && player.stance !== 'prone') {
    result.proneExited = true;
  }

  // Omni-prone exit via Crouch (C), Jump (Space), or Omni-Sprint in any direction after dive recovery
  if (prevStance === 'prone' && player.stance !== 'prone') {
    player.supine = false;
  }
  const prevSupine = player.supine;

  // Prone body orientation + Supine 360° roll-onto-back with hysteresis
  if (player.stance === 'prone' && !player.diving) {
    // Only re-align torso toward look yaw when actively crawling forward (keeps supine steady when stationary or backing up)
    if (wishZ > 0.15) {
      const delta = wrapAngleRad(player.yaw - player.proneBodyYaw);
      player.proneBodyYaw = wrapAngleRad(player.proneBodyYaw + delta * (1 - Math.exp(-5.5 * dt)));
    }
    const absRelYaw = Math.abs(wrapAngleRad(player.yaw - player.proneBodyYaw));
    if (!player.supine && absRelYaw > Math.PI * 0.55) {
      player.supine = true;
    } else if (player.supine && absRelYaw < Math.PI * 0.45) {
      player.supine = false;
    }
  } else {
    player.supine = false;
  }
  if (player.supine !== prevSupine) {
    result.supineChanged = true;
  }

  const targetHeight = player.diving
    ? PLAYER_METRICS.heightProne
    : player.sliding
      ? PLAYER_METRICS.heightSlide
      : player.stance === 'prone'
        ? PLAYER_METRICS.heightProne
        : player.stance === 'crouch'
          ? PLAYER_METRICS.heightCrouch
          : PLAYER_METRICS.heightStand;
  const targetEye = player.diving
    ? PLAYER_METRICS.eyeProne + 0.12
    : player.sliding
      ? PLAYER_METRICS.eyeSlide
      : player.stance === 'prone'
        ? PLAYER_METRICS.eyeProne + (player.supine ? 0.04 : 0)
        : player.stance === 'crouch'
          ? PLAYER_METRICS.eyeCrouch
          : PLAYER_METRICS.eyeStand;
  player.height = targetHeight;
  player.eyeHeight = damp(player.eyeHeight, targetEye, player.sliding || player.diving ? 18 : 13, dt);

  // Full 360° Omni-Sprint (forward, strafe, backward, diagonal)
  const canSprint =
    !player.sliding &&
    !player.diving &&
    input.sprint &&
    player.stance === 'stand' &&
    wishLen > 0.15;
  player.sprinting = canSprint && player.grounded;

  // Directional omni-sprint weighting: forward 100%, lateral 94%, backward 90%
  const omniDirScale =
    canSprint && wishLen > 0.01
      ? wishZ >= 0
        ? 0.94 + 0.06 * (wishZ / wishLen)
        : 0.9 + 0.04 * (1 - Math.abs(wishZ) / wishLen)
      : 1.0;

  const baseSpeed =
    player.stance === 'prone'
      ? player.diveRecoveryTimer > 0
        ? PLAYER_METRICS.proneSpeed * 0.45
        : PLAYER_METRICS.proneSpeed
      : player.stance === 'crouch'
        ? PLAYER_METRICS.crouchSpeed
        : canSprint
          ? PLAYER_METRICS.sprintSpeed * omniDirScale
          : PLAYER_METRICS.walkSpeed;
  const maxSpeed = baseSpeed * speedMultiplier;

  const targetVelX = (rightX * wishX + forwardX * wishZ) * maxSpeed;
  const targetVelZ = (rightZ * wishX + forwardZ * wishZ) * maxSpeed;

  if (!player.sliding && !player.diving) {
    if (player.grounded) {
      const accel = player.slideCancelTimer > 0
        ? PLAYER_METRICS.slideCancelControl
        : wishLen > 0.01
          ? PLAYER_METRICS.groundAccel
          : PLAYER_METRICS.groundFriction;
      const blend = 1 - Math.exp(-accel * dt);
      player.velocity.x += (targetVelX - player.velocity.x) * blend;
      player.velocity.z += (targetVelZ - player.velocity.z) * blend;
      player.coyoteTimer = PLAYER_METRICS.coyoteTime;
    } else {
      if (wishLen > 0.01) {
        const airBlend = 1 - Math.exp(-PLAYER_METRICS.airAccel * dt);
        player.velocity.x += (targetVelX - player.velocity.x) * airBlend * 0.45;
        player.velocity.z += (targetVelZ - player.velocity.z) * airBlend * 0.45;
      }
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }
  } else if (player.sliding) {
    player.coyoteTimer = PLAYER_METRICS.coyoteTime;
  } else {
    // Minimal air drift control during dolphin dive while preserving momentum arc
    player.velocity.x += (targetVelX * 0.25) * dt;
    player.velocity.z += (targetVelZ * 0.25) * dt;
  }

  // Jump buffer & coyote time (also supports slide-jump cancel momentum boost!)
  if (input.jumpJustPressed) {
    player.jumpBufferTimer = PLAYER_METRICS.jumpBufferTime;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    if (player.sliding) {
      player.velocity.x *= PLAYER_METRICS.slideJumpBoost;
      player.velocity.z *= PLAYER_METRICS.slideJumpBoost;
      player.sliding = false;
      player.slideCooldownTimer = PLAYER_METRICS.slideCooldown;
      if (
        hasOverheadClearance(
          player.position.x,
          player.position.y,
          player.position.z,
          PLAYER_METRICS.radius,
          PLAYER_METRICS.heightStand,
          colliders,
        )
      ) {
        player.stance = 'stand';
        player.height = PLAYER_METRICS.heightStand;
      }
    }
    player.velocity.y = PLAYER_METRICS.jumpSpeed;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    result.jumped = true;
  }

  // Gravity
  player.velocity.y -= PLAYER_METRICS.gravity * dt;

  // Sub-step horizontal movement to prevent tunneling on high sprint/slide speeds
  const startX = player.position.x;
  const startZ = player.position.z;
  const horizStep = Math.hypot(player.velocity.x, player.velocity.z) * dt;
  const subSteps = Math.max(1, Math.ceil(horizStep / (PLAYER_METRICS.radius * 0.5)));
  const subDt = dt / subSteps;

  for (let s = 0; s < subSteps; s++) {
    player.position.x += player.velocity.x * subDt;
    player.position.z += player.velocity.z * subDt;
    const hit = resolveHorizontalCollisions(
      player.position,
      PLAYER_METRICS.radius,
      player.height,
      colliders,
    );
    if (hit.collidedX) {
      player.velocity.x = 0;
      result.collided = true;
    }
    if (hit.collidedZ) {
      player.velocity.z = 0;
      result.collided = true;
    }
  }

  // Stop sliding early if player slams squarely into a wall
  if (player.sliding && result.collided && Math.hypot(player.velocity.x, player.velocity.z) < 2.2) {
    player.sliding = false;
    player.slideCooldownTimer = PLAYER_METRICS.slideCooldown;
  }

  // Vertical motion & ceiling/floor checks
  const wasGrounded = player.grounded;
  const prevY = player.position.y;
  player.position.y += player.velocity.y * dt;

  // Ceiling check while rising
  if (player.velocity.y > 0) {
    const headY = player.position.y + player.height;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.minY <= prevY + player.height - 0.1 || c.minY > headY) continue;
      const closestX = Math.max(c.minX, Math.min(player.position.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(player.position.z, c.maxZ));
      const dx = player.position.x - closestX;
      const dz = player.position.z - closestZ;
      if (dx * dx + dz * dz < (PLAYER_METRICS.radius * 0.9) ** 2) {
        player.position.y = c.minY - player.height;
        player.velocity.y = 0;
        break;
      }
    }
  }

  const supportY = getSupportHeightAt(
    player.position.x,
    prevY,
    player.position.z,
    PLAYER_METRICS.radius,
    colliders,
    ramps,
  );

  const stickTolerance = wasGrounded && !result.jumped && !result.diveStarted ? 0.24 : 0.02;
  if (player.position.y <= supportY + stickTolerance && player.velocity.y <= 0) {
    if (player.diving) {
      player.diving = false;
      player.diveCooldownTimer = PLAYER_METRICS.diveCooldown;
      player.diveRecoveryTimer = PLAYER_METRICS.diveRecoveryTime;
      player.stance = 'prone';
      player.height = PLAYER_METRICS.heightProne;
      result.diveLanded = true;
      result.landedImpactSpeed = Math.max(6.5, Math.abs(player.velocity.y));
      // Retain gentle chest-plant slide-out momentum
      player.velocity.x *= 0.45;
      player.velocity.z *= 0.45;
    } else if (!wasGrounded && player.velocity.y < -3.5) {
      result.landed = true;
      result.landedImpactSpeed = Math.abs(player.velocity.y);
    }
    player.position.y = supportY;
    player.velocity.y = 0;
    player.grounded = true;
  } else {
    player.grounded = false;
  }

  // Distance-synced head bob & footstep cadence (suppressed during slide/dive)
  const movedDist = Math.hypot(player.position.x - startX, player.position.z - startZ);
  if (player.grounded && !player.sliding && !player.diving && movedDist > 0.002) {
    const strideLen = player.sprinting
      ? 1.95
      : player.stance === 'prone'
        ? 0.88
        : player.stance === 'crouch'
          ? 1.15
          : 1.55;
    player.bobPhase += (movedDist / strideLen) * Math.PI;
    player.stepAccum += movedDist;
    if (player.stepAccum >= strideLen) {
      player.stepAccum -= strideLen;
      result.footstepTriggered = true;
    }
    const targetBob = player.sprinting
      ? 1.0
      : player.stance === 'prone'
        ? 0.24
        : player.stance === 'crouch'
          ? 0.35
          : 0.65;
    player.bobAmount = damp(player.bobAmount, targetBob, 10, dt);
  } else {
    player.bobAmount = damp(player.bobAmount, 0, 12, dt);
  }

  return result;
}

export interface RayHit {
  distance: number;
  point: Vec3;
  normal: Vec3;
  boxId: string;
  surface?: 'concrete' | 'metal' | 'wood' | 'earth';
}

/**
 * Exact ray-AABB intersection (slab method) returning closest hit distance, point, and surface normal.
 */
export function intersectRayAabb(
  origin: Vec3,
  dir: Vec3,
  box: ColliderBox,
  maxDist: number,
): RayHit | null {
  let tMin = 0;
  let tMax = maxDist;
  let normalX = 0;
  let normalY = 0;
  let normalZ = 0;
  let originInside =
    origin.x > box.minX && origin.x < box.maxX &&
    origin.y > box.minY && origin.y < box.maxY &&
    origin.z > box.minZ && origin.z < box.maxZ;
  let exitDistance = Number.POSITIVE_INFINITY;
  let exitNormalX = 0;
  let exitNormalY = 0;
  let exitNormalZ = 0;

  // X slab
  if (Math.abs(dir.x) < 1e-8) {
    if (origin.x < box.minX || origin.x > box.maxX) return null;
  } else {
    const invD = 1 / dir.x;
    let t1 = (box.minX - origin.x) * invD;
    let t2 = (box.maxX - origin.x) * invD;
    let n = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      n = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      normalX = n;
      normalY = 0;
      normalZ = 0;
    }
    const exitNormal = dir.x > 0 ? 1 : -1;
    if (t2 < exitDistance) {
      exitDistance = t2;
      exitNormalX = exitNormal;
      exitNormalY = 0;
      exitNormalZ = 0;
    }
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  // Y slab
  if (Math.abs(dir.y) < 1e-8) {
    if (origin.y < box.minY || origin.y > box.maxY) return null;
  } else {
    const invD = 1 / dir.y;
    let t1 = (box.minY - origin.y) * invD;
    let t2 = (box.maxY - origin.y) * invD;
    let n = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      n = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      normalX = 0;
      normalY = n;
      normalZ = 0;
    }
    const exitNormal = dir.y > 0 ? 1 : -1;
    if (t2 < exitDistance) {
      exitDistance = t2;
      exitNormalX = 0;
      exitNormalY = exitNormal;
      exitNormalZ = 0;
    }
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  // Z slab
  if (Math.abs(dir.z) < 1e-8) {
    if (origin.z < box.minZ || origin.z > box.maxZ) return null;
  } else {
    const invD = 1 / dir.z;
    let t1 = (box.minZ - origin.z) * invD;
    let t2 = (box.maxZ - origin.z) * invD;
    let n = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      n = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      normalX = 0;
      normalY = 0;
      normalZ = n;
    }
    const exitNormal = dir.z > 0 ? 1 : -1;
    if (t2 < exitDistance) {
      exitDistance = t2;
      exitNormalX = 0;
      exitNormalY = 0;
      exitNormalZ = exitNormal;
    }
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (tMin < 0 || tMin > maxDist) return null;

  if (originInside) {
    if (exitDistance > maxDist) return null;
    return {
      distance: exitDistance,
      point: {
        x: origin.x + dir.x * exitDistance,
        y: origin.y + dir.y * exitDistance,
        z: origin.z + dir.z * exitDistance,
      },
      normal: { x: exitNormalX, y: exitNormalY, z: exitNormalZ },
      boxId: box.id,
      surface: box.surface,
    };
  }

  return {
    distance: tMin,
    point: {
      x: origin.x + dir.x * tMin,
      y: origin.y + dir.y * tMin,
      z: origin.z + dir.z * tMin,
    },
    normal: { x: normalX, y: normalY, z: normalZ },
    boxId: box.id,
    surface: box.surface,
  };
}

export function raycastClosestBox(
  origin: Vec3,
  dir: Vec3,
  boxes: readonly ColliderBox[],
  maxDist: number,
): RayHit | null {
  let closest: RayHit | null = null;
  let bestDist = maxDist;
  for (let i = 0; i < boxes.length; i++) {
    const hit = intersectRayAabb(origin, dir, boxes[i], bestDist);
    if (hit && hit.distance < bestDist) {
      bestDist = hit.distance;
      closest = hit;
    }
  }
  return closest;
}
