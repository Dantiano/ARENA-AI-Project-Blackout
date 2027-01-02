import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_POOL } from './levelDataPool';
import { getMultiplayerMapMetadata } from './multiplayerMaps';

test('multiplayer lobby exposes complete playable map data', () => {
  const maps = getMultiplayerMapMetadata();

  assert.equal(maps.length, 4);
  assert.equal(new Set(maps.map((map) => map.id)).size, 4);

  for (const map of maps) {
    const level = LEVEL_POOL[map.id];
    assert.ok(level, `${map.id} must exist in LEVEL_POOL`);
    assert.ok(level.minimap.rects.length > 0, `${map.id} must show cover on the minimap`);
    assert.ok(map.features.length >= 3, `${map.id} must explain its tactical identity`);
    assert.ok(map.level.spawn.x >= level.playableBounds.minX);
    assert.ok(map.level.spawn.x <= level.playableBounds.maxX);
    assert.ok(map.level.spawn.z >= level.playableBounds.minZ);
    assert.ok(map.level.spawn.z <= level.playableBounds.maxZ);
  }
});

test('multiplayer lobby sorts maps from compact CQB to large tactical layout', () => {
  const sizes = getMultiplayerMapMetadata().map((map) => map.size);

  assert.deepEqual(sizes, ['Compacto', 'Médio', 'Médio', 'Grande']);
});
