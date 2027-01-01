import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PROGRESSION,
  PROGRESSION_STORAGE_KEY,
  applyKill,
  loadProgression,
  normalizeProgression,
  saveProgression,
  unlockedWeapons,
  xpRequiredForLevel,
} from './progression';

test('kills award xp and credits, leveling up when the curve is passed', () => {
  const base = { ...DEFAULT_PROGRESSION };
  const normalKill = applyKill(base, {});
  assert.equal(normalKill.xpGained, 100);
  assert.equal(normalKill.state.credits, 10);
  assert.equal(normalKill.leveledUp, false);
  assert.equal(normalKill.state.level, 1);
  assert.equal(normalKill.state.xp, 100);

  const midLevel = { xp: 700, level: 2, credits: 50 };
  const headshot = applyKill(midLevel, { headshot: true });
  assert.equal(headshot.xpGained, 150);
  assert.equal(headshot.state.xp, 850 - xpRequiredForLevel(2));
  assert.equal(headshot.leveledUp, true);
  assert.equal(headshot.state.level, 3);

  const melee = applyKill(base, { melee: true });
  assert.equal(melee.xpGained, 175);
});

test('weapons unlock by account level', () => {
  assert.deepEqual(unlockedWeapons({ xp: 0, level: 1, credits: 0 }).length, 5);
  const level4 = unlockedWeapons({ xp: 0, level: 4, credits: 0 });
  assert.ok(level4.includes('akr-74'));
  assert.ok(level4.includes('vector-9'));
  assert.ok(!level4.includes('judge-357'));
  const level10 = unlockedWeapons({ xp: 0, level: 10, credits: 0 });
  assert.equal(level10.length, 10);
});

test('progression persists to localStorage and rejects malformed saves', () => {
  const store = new Map<string, string>();
  const storageStub = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  };
  const original = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = storageStub;

  try {
    saveProgression({ xp: 320, level: 2, credits: 75 });
    assert.deepEqual(loadProgression(), { xp: 320, level: 2, credits: 75 });

    store.set(PROGRESSION_STORAGE_KEY, '{"xp":-9,"level":"x","credits":null}');
    assert.deepEqual(loadProgression(), DEFAULT_PROGRESSION);
  } finally {
    if (original === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = original;
    }
  }
});
