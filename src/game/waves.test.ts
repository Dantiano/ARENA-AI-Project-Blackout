import test from 'node:test';
import assert from 'node:assert/strict';
import {
  waveConfig,
  computeAccuracy,
  stepDrops,
  DROP_LIFETIME_SEC,
  AMMO_DROP_AMOUNT,
  HEALTH_DROP_AMOUNT,
  type DropSpec,
} from './waves';

test('wave 1 starts with 3 enemies and baseline difficulty', () => {
  const cfg = waveConfig(1);
  assert.equal(cfg.enemiesPerWave, 3);
  assert.equal(cfg.enemyHpMul, 1);
  assert.equal(cfg.enemyDamageMul, 1);
});

test('wave 5 has more enemies with scaled HP and damage', () => {
  const cfg = waveConfig(5);
  assert.ok(cfg.enemiesPerWave > 3);
  assert.ok(cfg.enemyHpMul > 1);
  assert.ok(cfg.enemyDamageMul > 1);
  assert.ok(cfg.spawnIntervalSec < waveConfig(1).spawnIntervalSec);
});

test('wave difficulty caps at reasonable bounds', () => {
  const cfg = waveConfig(100);
  assert.ok(cfg.enemiesPerWave <= 12);
  assert.ok(cfg.spawnIntervalSec >= 0.5);
  assert.ok(cfg.reactionDelayMul >= 0.5);
});

test('computeAccuracy returns 0 for no shots and ratio otherwise', () => {
  assert.equal(computeAccuracy(0, 0), 0);
  assert.equal(computeAccuracy(10, 7), 0.7);
});

test('drops: ammo pickup adds reserve, health only when below max HP', () => {
  const drops: DropSpec[] = [
    { kind: 'ammo', x: 0, z: 0, expireSec: 10 },
    { kind: 'health', x: 0.5, z: 0.5, expireSec: 10 },
  ];
  const full = stepDrops(drops, 0.5, 0.5, 100, 100, 0.02);
  assert.ok(full.ammoGained > 0);
  assert.equal(full.healthGained, 0);
  assert.equal(drops.length, 0);
});

test('drops: health pickup works when player is damaged', () => {
  const drops: DropSpec[] = [{ kind: 'health', x: 0, z: 0, expireSec: 10 }];
  const res = stepDrops(drops, 0, 0, 55, 100, 0.02);
  assert.equal(res.healthGained, HEALTH_DROP_AMOUNT);
  assert.equal(drops.length, 0);
});

test('drops expire after lifetime', () => {
  const drops: DropSpec[] = [{ kind: 'ammo', x: 50, z: 50, expireSec: 0.01 }];
  const res = stepDrops(drops, 0, 0, 100, 100, 0.02);
  assert.equal(res.removed.length, 1);
  assert.equal(drops.length, 0);
  assert.equal(DROP_LIFETIME_SEC > 0, true);
  assert.equal(AMMO_DROP_AMOUNT > 0, true);
});
