export const MELEE_ATTACK = {
  durationSec: 0.44,
  cooldownSec: 0.58,
  damage: 95,
  rangeMeters: 2.1,
} as const;

export const MELEE_BACKSTAB_DAMAGE = 150;
export const MELEE_HIT_STOP_SEC = 0.07;

/**
 * A strike is a backstab when the impact lands on a face pointing away from the
 * attacker (dot of surface normal and ray direction > 0.5 — the shot exits the
 * far side of the target instead of facing it).
 */
export function isMeleeBackstabImpact(normalDotRayDirection: number): boolean {
  return normalDotRayDirection > 0.5;
}

export function resolveMeleeDamage(isBackstab: boolean): number {
  return isBackstab ? MELEE_BACKSTAB_DAMAGE : MELEE_ATTACK.damage;
}

export interface MeleeRuntime {
  timerSec: number;
  cooldownTimerSec: number;
  strikeConsumed: boolean;
}

export interface MeleePose {
  x: number;
  y: number;
  z: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
}

export function createMeleeRuntime(): MeleeRuntime {
  return { timerSec: 0, cooldownTimerSec: 0, strikeConsumed: false };
}

export function startMelee(runtime: MeleeRuntime): boolean {
  if (runtime.timerSec > 0 || runtime.cooldownTimerSec > 0) return false;
  runtime.timerSec = MELEE_ATTACK.durationSec;
  runtime.cooldownTimerSec = MELEE_ATTACK.cooldownSec;
  runtime.strikeConsumed = false;
  return true;
}

/**
 * Explicit cancel rule (weapon switch): the swing animation stops immediately,
 * but the cooldown stays active so cancels can never become a faster attack.
 */
export function cancelMelee(runtime: MeleeRuntime): void {
  runtime.timerSec = 0;
  runtime.strikeConsumed = true;
}

export function stepMelee(runtime: MeleeRuntime, dt: number): { finished: boolean } {
  const safeDt = Math.max(0, dt);
  runtime.cooldownTimerSec = Math.max(0, runtime.cooldownTimerSec - safeDt);
  const wasActive = runtime.timerSec > 0;
  if (wasActive) runtime.timerSec = Math.max(0, runtime.timerSec - safeDt);
  return { finished: wasActive && runtime.timerSec === 0 };
}

export function isMeleeStrikeWindow(runtime: MeleeRuntime): boolean {
  if (runtime.timerSec <= 0 || runtime.strikeConsumed) return false;
  const progress = 1 - runtime.timerSec / MELEE_ATTACK.durationSec;
  return progress >= 0.26 && progress <= 0.68;
}

export function getMeleePose(runtime: MeleeRuntime): MeleePose {
  if (runtime.timerSec <= 0) {
    return { x: 0.2, y: -0.18, z: -0.28, rotationX: -0.2, rotationY: 0.18, rotationZ: 0.24 };
  }
  const progress = 1 - runtime.timerSec / MELEE_ATTACK.durationSec;
  const swing = Math.sin(Math.min(1, Math.max(0, progress)) * Math.PI);
  return {
    x: 0.22 - swing * 0.11,
    y: -0.18 - swing * 0.02,
    z: -0.28 - swing * 0.17,
    rotationX: -0.2 + swing * 0.22,
    rotationY: 0.18 - swing * 0.36,
    rotationZ: 0.24 - swing * 0.42,
  };
}
