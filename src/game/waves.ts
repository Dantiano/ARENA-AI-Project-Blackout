export interface WaveConfig {
  enemiesPerWave: number;
  spawnIntervalSec: number;
  enemyHpMul: number;
  enemyDamageMul: number;
  enemySpreadReduction: number;
  reactionDelayMul: number;
}

export function waveConfig(wave: number): WaveConfig {
  const w = Math.max(1, Math.floor(wave));
  return {
    enemiesPerWave: Math.min(12, 3 + Math.floor((w - 1) * 1.5)),
    spawnIntervalSec: Math.max(0.6, 2.0 - (w - 1) * 0.12),
    enemyHpMul: 1 + (w - 1) * 0.12,
    enemyDamageMul: 1 + (w - 1) * 0.08,
    enemySpreadReduction: Math.min(0.5, (w - 1) * 0.04),
    reactionDelayMul: Math.max(0.55, 1 - (w - 1) * 0.05),
  };
}

export interface ScoreState {
  kills: number;
  headshots: number;
  shotsFired: number;
  shotsHit: number;
  currentWave: number;
  elapsedSec: number;
}

export function computeAccuracy(shotsFired: number, shotsHit: number): number {
  if (shotsFired <= 0) return 0;
  return shotsHit / shotsFired;
}

export interface DropSpec {
  kind: 'ammo' | 'health';
  x: number;
  z: number;
  expireSec: number;
}

export const DROP_LIFETIME_SEC = 12;
export const DROP_PICKUP_RADIUS_M = 1.4;
export const AMMO_DROP_AMOUNT = 30;
export const HEALTH_DROP_AMOUNT = 25;

export function stepDrops(
  drops: DropSpec[],
  playerX: number,
  playerZ: number,
  playerHp: number,
  playerMaxHp: number,
  dt: number,
): { removed: number[]; ammoGained: number; healthGained: number } {
  const removed: number[] = [];
  let ammoGained = 0;
  let healthGained = 0;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.expireSec -= dt;
    const dist = Math.hypot(d.x - playerX, d.z - playerZ);
    if (dist <= DROP_PICKUP_RADIUS_M) {
      if (d.kind === 'ammo') ammoGained += AMMO_DROP_AMOUNT;
      else if (playerHp < playerMaxHp) healthGained += HEALTH_DROP_AMOUNT;
      removed.push(i);
    } else if (d.expireSec <= 0) {
      removed.push(i);
    }
  }
  for (const idx of removed.sort((a, b) => b - a)) {
    drops.splice(idx, 1);
  }
  return { removed, ammoGained, healthGained };
}
