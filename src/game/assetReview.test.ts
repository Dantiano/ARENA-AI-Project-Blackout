import test from 'node:test';
import assert from 'node:assert/strict';
import { getOperatorBlockoutStats } from './assetReview';

test('operator blockout stays within metric and mobile geometry budgets', () => {
  const stats = getOperatorBlockoutStats();

  assert.equal(Number.isFinite(stats.heightMeters), true);
  assert.ok(stats.heightMeters >= 1.7 && stats.heightMeters <= 2.1);
  assert.ok(stats.meshes >= 28);
  assert.ok(stats.triangles > 0 && stats.triangles <= 12_000);
});
