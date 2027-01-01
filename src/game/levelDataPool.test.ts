import test from 'node:test';
import assert from 'node:assert/strict';
import { GALPAO40_LEVEL, ROTA213_LEVEL, SIROCO_LEVEL, getLevelById } from './levelDataPool';
import type { LevelDefinition } from './types';

const newMaps: Array<[string, LevelDefinition]> = [
  ['Siroco', SIROCO_LEVEL],
  ['Galpão 40', GALPAO40_LEVEL],
  ['Rota 213', ROTA213_LEVEL],
];

test('the pool exposes the three new multiplayer maps', () => {
  assert.equal(getLevelById('siroco').name, 'Posto Siroco');
  assert.equal(getLevelById('galpao40').name, 'Galpão 40');
  assert.equal(getLevelById('rota213').name, 'Rota 213');
  assert.equal(getLevelById(null).name.includes('Campo de Provas'), true);
  assert.equal(getLevelById('unknown').name.includes('Campo de Provas'), true);
});

test('new maps have unique colliders and protected spawn areas', () => {
  for (const [name, level] of newMaps) {
    const ids = level.colliders.map((collider) => collider.id);
    assert.equal(new Set(ids).size, ids.length, `${name} has duplicate collider ids`);
    assert.equal(level.targets.length, 0, `${name} must not use training targets`);
    assert.ok(level.colliders.some((collider) => collider.id.includes('-spawn-')), `${name} lacks spawn cover`);
  }
});

test('all colliders and spawns fit inside playable bounds', () => {
  for (const [name, level] of newMaps) {
    const bounds = level.playableBounds;
    assert.ok(level.spawn.x >= bounds.minX && level.spawn.x <= bounds.maxX, `${name} spawn x is out of bounds`);
    assert.ok(level.spawn.z >= bounds.minZ && level.spawn.z <= bounds.maxZ, `${name} spawn z is out of bounds`);
    for (const collider of level.colliders.filter(({ isBoundary }) => !isBoundary)) {
      const inside = collider.minX >= bounds.minX - 0.01 &&
        collider.maxX <= bounds.maxX + 0.01 &&
        collider.minZ >= bounds.minZ - 0.01 &&
        collider.maxZ <= bounds.maxZ + 0.01;
      assert.ok(inside, `${name} collider ${collider.id} is out of bounds`);
    }
  }
});

test('perimeter colliders enclose the playable area', () => {
  for (const [name, level] of newMaps) {
    const boundaries = level.colliders.filter((collider) => collider.isBoundary);
    const bounds = level.playableBounds;
    assert.equal(boundaries.length, 4, `${name} must have four perimeter walls`);
    assert.ok(boundaries.some((collider) => collider.maxZ <= bounds.minZ + 1.01), `${name} north wall missing`);
    assert.ok(boundaries.some((collider) => collider.minZ >= bounds.maxZ - 1.01), `${name} south wall missing`);
    assert.ok(boundaries.some((collider) => collider.maxX <= bounds.minX + 1.01), `${name} west wall missing`);
    assert.ok(boundaries.some((collider) => collider.minX >= bounds.maxX - 1.01), `${name} east wall missing`);
  }
});

test('ramps provide alternate access to elevated positions', () => {
  for (const [name, level] of newMaps) {
    assert.ok(level.ramps.length >= 2, `${name} needs two access ramps`);
    for (const ramp of level.ramps) {
      assert.ok(Math.abs(ramp.yHigh - ramp.yLow) > 0.5, `${name} ramp ${ramp.id} is not climbable`);
    }
  }
});

test('spawn route is connected through sparse ground cells', () => {
  for (const [name, level] of newMaps) {
    const bounds = level.playableBounds;
    const cellSize = 2;
    const width = Math.round((bounds.maxX - bounds.minX) / cellSize);
    const depth = Math.round((bounds.maxZ - bounds.minZ) / cellSize);
    const blocked = new Array<boolean>(width * depth).fill(false);
    const colliders = level.colliders.filter((collider) => collider.minY <= 1.1 && collider.maxY > 1.1);

    for (let cellZ = 0; cellZ < depth; cellZ += 1) {
      for (let cellX = 0; cellX < width; cellX += 1) {
        const x = bounds.minX + (cellX + 0.5) * cellSize;
        const z = bounds.minZ + (cellZ + 0.5) * cellSize;
        blocked[cellZ * width + cellX] = colliders.some((collider) =>
          x > collider.minX - 0.35 &&
          x < collider.maxX + 0.35 &&
          z > collider.minZ - 0.35 &&
          z < collider.maxZ + 0.35,
        );
      }
    }

    const startCellX = Math.floor((level.spawn.x - bounds.minX) / cellSize);
    const startCellZ = Math.floor((level.spawn.z - bounds.minZ) / cellSize);
    const targetCellZ = Math.floor((bounds.maxZ + bounds.minZ - level.spawn.z - bounds.minZ) / cellSize);
    const targetIndex = targetCellZ * width + startCellX;
    const queue = [startCellZ * width + startCellX];
    const visited = new Set<number>(queue);

    while (queue.length > 0) {
      const index = queue.shift()!;
      const cellX = index % width;
      const cellZ = Math.floor(index / width);
      const neighbours = [[cellX - 1, cellZ], [cellX + 1, cellZ], [cellX, cellZ - 1], [cellX, cellZ + 1]];
      for (const [nextX, nextZ] of neighbours) {
        if (nextX < 0 || nextX >= width || nextZ < 0 || nextZ >= depth) continue;
        const nextIndex = nextZ * width + nextX;
        if (visited.has(nextIndex) || blocked[nextIndex]) continue;
        visited.add(nextIndex);
        queue.push(nextIndex);
      }
    }

    assert.ok(visited.has(targetIndex), `${name} has no connected north-south route`);
  }
});
