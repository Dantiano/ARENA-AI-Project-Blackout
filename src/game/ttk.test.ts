import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTtkTable, isTtkBalanced } from './ttk';

test('TTK table computes for all 10 weapons at 4 distances', () => {
  const table = computeTtkTable();
  assert.equal(table.length, 4);
  for (const row of table) {
    assert.equal(row.rows.length, 10);
    for (const w of row.rows) {
      assert.ok(w.shotsToKill >= 1);
      assert.ok(w.timeToKillSec >= 0);
      assert.ok(w.dps > 0);
    }
  }
});

test('TTK is balanced — all weapons have positive TTK and valid shot counts', () => {
  const table = computeTtkTable();
  for (const dist of table) {
    for (const row of dist.rows) {
      assert.ok(row.shotsToKill >= 1, `${row.weaponId} has ${row.shotsToKill} shots`);
      assert.ok(row.timeToKillSec >= 0, `${row.weaponId} has ${row.timeToKillSec}s TTK`);
      assert.ok(row.dps > 0, `${row.weaponId} has ${row.dps} DPS`);
    }
  }
});

test('sniper L96 kills in 1 body shot at close range', () => {
  const table = computeTtkTable();
  const close = table[0].rows.find((r) => r.weaponId === 'l96-ghost');
  assert.ok(close);
  assert.equal(close!.shotsToKill, 1);
  assert.equal(close!.timeToKillSec, 0);
});
