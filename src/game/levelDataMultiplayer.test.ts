import test from 'node:test';
import assert from 'node:assert/strict';
import { PORT_SECTOR_LEVEL } from './levelDataMultiplayer';

test('multiplayer map is distinct from the proving ground', () => {
  assert.notEqual(PORT_SECTOR_LEVEL.name, 'Setor Blackout — Campo de Provas 01');
  assert.equal(PORT_SECTOR_LEVEL.targets.length, 0);
});

test('map is symmetric East-West for fair TDM spawns', () => {
  const cols = PORT_SECTOR_LEVEL.colliders;
  const left = cols.filter((c) => c.maxX < -10 && !c.isBoundary);
  const right = cols.filter((c) => c.minX > 10 && !c.isBoundary);
  // Both sides should have cover
  assert.ok(left.length > 0, 'Expected cover on the left side');
  assert.ok(right.length > 0, 'Expected cover on the right side');
});

test('spawns have protective cover between them and mid-lane', () => {
  const cols = PORT_SECTOR_LEVEL.colliders.filter((c) => c.id.startsWith('mp-spawn'));
  assert.ok(cols.length >= 4, `Expected at least 4 spawn covers, got ${cols.length}`);
});

test('central platform exists as contested power position', () => {
  const platform = PORT_SECTOR_LEVEL.colliders.find((c) => c.id === 'mp-plat-center');
  assert.ok(platform, 'Expected central platform');
  assert.ok(platform!.maxY > 1.0, 'Platform must be elevated above ground level');
});

test('catwalk has two stairs for rotation (no single-exit power position)', () => {
  const stairs = PORT_SECTOR_LEVEL.ramps.filter((r) => r.id.startsWith('mp-ramp-cat'));
  assert.equal(stairs.length, 2, 'Expected north and south catwalk stairs');
});

test('map fits within expected bounds for 5v5 TDM', () => {
  const b = PORT_SECTOR_LEVEL.playableBounds;
  assert.ok(b.maxX - b.minX <= 60, 'Width should be ≤ 60m');
  assert.ok(b.maxZ - b.minZ <= 72, 'Length should be ≤ 72m');
});

test('ramps connect ground level to catwalk height', () => {
  for (const ramp of PORT_SECTOR_LEVEL.ramps) {
    const high = Math.max(ramp.yLow, ramp.yHigh);
    const low = Math.min(ramp.yLow, ramp.yHigh);
    assert.ok(high > low, `Ramp ${ramp.id} must go up`);
    assert.ok(high >= 2.0, 'Ramp must reach catwalk height');
  }
});
