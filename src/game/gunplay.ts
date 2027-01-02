
export interface GunplayState {
  killstreak: number;
  lastKillTimeSec: number;
  lastDamageTimeSec: number;
  scoreMultiplier: number;
  weaponXpThisMatch: Record<string, number>;
  multiKillCount: number;
  multiKillWindowSec: number;
  slowMoTimerSec: number;
  timeScale: number;
  healthRegenDelaySec: number;
  hitStopSec: number;
}

export const HIT_STOP_HEADSHOT_SEC = 0.05;
export const HEALTH_REGEN_DELAY_SEC = 4;
export const HEALTH_REGEN_RATE_PCT_SEC = 0.2;
export const MULTI_KILL_WINDOW_SEC = 0.5;
export const SLOW_MO_MULTIKILL_SEC = 0.2;
export const SLOW_MO_LAST_ENEMY_SEC = 0.5;

export function createGunplayState(): GunplayState {
  return {
    killstreak: 0,
    lastKillTimeSec: -999,
    lastDamageTimeSec: -999,
    scoreMultiplier: 1,
    weaponXpThisMatch: {},
    multiKillCount: 0,
    multiKillWindowSec: 0,
    slowMoTimerSec: 0,
    timeScale: 1,
    healthRegenDelaySec: 0,
    hitStopSec: 0,
  };
}

export type KillContext = {
  headshot: boolean;
  melee: boolean;
  wasSliding: boolean;
  wasAerial: boolean;
  wasNoScope: boolean;
  enemiesRemaining: number;
};

export function registerKill(state: GunplayState, currentTimeSec: number, ctx: KillContext): { awardedScore: number; isMultiKill: boolean } {
  state.killstreak += 1;
  state.lastKillTimeSec = currentTimeSec;

  // Multi-kill tracking
  const timeSinceLastKill = currentTimeSec - state.lastKillTimeSec;
  if (timeSinceLastKill < MULTI_KILL_WINDOW_SEC && state.lastKillTimeSec > 0) {
    state.multiKillCount += 1;
  } else {
    state.multiKillCount = 1;
  }

  // Score multiplier based on aggressive context
  let mult = 1;
  if (ctx.wasSliding) mult = 2;
  if (ctx.wasAerial) mult = Math.max(mult, 1.5);
  if (ctx.wasNoScope) mult = Math.max(mult, 3);
  if (ctx.headshot) mult = Math.max(mult, 2);
  state.scoreMultiplier = mult;

  // Slow-mo on multi-kill or last enemy
  if (state.multiKillCount >= 2) {
    state.slowMoTimerSec = SLOW_MO_MULTIKILL_SEC;
    state.timeScale = 0.3;
  } else if (ctx.enemiesRemaining === 0) {
    state.slowMoTimerSec = SLOW_MO_LAST_ENEMY_SEC;
    state.timeScale = 0.5;
  }

  // Hit-stop on headshot
  if (ctx.headshot) {
    state.hitStopSec = HIT_STOP_HEADSHOT_SEC;
  }

  // Weapon XP
  const baseXp = ctx.headshot ? 150 : 100;
  return { awardedScore: Math.round(baseXp * mult), isMultiKill: state.multiKillCount >= 2 };
}

export function registerPlayerDamage(state: GunplayState, currentTimeSec: number): void {
  state.lastDamageTimeSec = currentTimeSec;
  state.killstreak = 0;
}

export function updateGunplay(state: GunplayState, dt: number, currentTimeSec: number): void {
  // Tick slow-mo timer
  if (state.slowMoTimerSec > 0) {
    state.slowMoTimerSec = Math.max(0, state.slowMoTimerSec - dt);
    if (state.slowMoTimerSec <= 0) state.timeScale = 1;
  }

  // Tick hit-stop
  if (state.hitStopSec > 0) {
    state.hitStopSec = Math.max(0, state.hitStopSec - dt);
  }

  // Reset multi-kill window
  if (currentTimeSec - state.lastKillTimeSec > MULTI_KILL_WINDOW_SEC) {
    state.multiKillCount = 0;
  }
}

export function canRegenHealth(state: GunplayState, currentTimeSec: number): boolean {
  return currentTimeSec - state.lastDamageTimeSec > HEALTH_REGEN_DELAY_SEC;
}
