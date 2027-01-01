import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HUD_LAYOUT,
  HUD_LAYOUT_STORAGE_KEY,
  loadHudLayout,
  normalizeHudLayout,
  resetHudLayout,
  saveHudLayout,
} from './hudLayout';

test('normalizeHudLayout returns defaults and clamps malformed input', () => {
  assert.deepEqual(normalizeHudLayout(null), DEFAULT_HUD_LAYOUT);
  assert.deepEqual(normalizeHudLayout('junk'), DEFAULT_HUD_LAYOUT);

  const clamped = normalizeHudLayout({
    fire: { x: 200, y: -30, scale: 5, opacity: -1 },
    stick: { x: '12', y: Number.NaN, scale: 0.1, opacity: 4 },
  });
  assert.equal(clamped.fire.x, 96);
  assert.equal(clamped.fire.y, 4);
  assert.equal(clamped.fire.scale, 1.8);
  assert.equal(clamped.fire.opacity, 0.3);
  assert.equal(clamped.stick.x, DEFAULT_HUD_LAYOUT.stick.x);
  assert.equal(clamped.stick.y, DEFAULT_HUD_LAYOUT.stick.y);
  assert.equal(clamped.stick.scale, 0.7);
  assert.equal(clamped.stick.opacity, 1);
});

test('normalizeHudLayout preserves valid per-element customization', () => {
  const custom = normalizeHudLayout({
    fire: { x: 72, y: 68, scale: 1.35, opacity: 0.75 },
    ads: { x: 55, y: 55, scale: 1.1, opacity: 0.6 },
  });
  assert.deepEqual(custom.fire, { x: 72, y: 68, scale: 1.35, opacity: 0.75 });
  assert.deepEqual(custom.ads, { x: 55, y: 55, scale: 1.1, opacity: 0.6 });
  assert.deepEqual(custom.jump, DEFAULT_HUD_LAYOUT.jump);
});

test('hud layout persists to localStorage and resets to defaults', () => {
  const store = new Map<string, string>();
  const storageStub = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  };
  const original = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = storageStub;

  try {
    assert.deepEqual(loadHudLayout(), DEFAULT_HUD_LAYOUT);

    const custom = normalizeHudLayout({ fire: { x: 80, y: 70, scale: 1.4, opacity: 0.8 } });
    saveHudLayout(custom);
    assert.equal(store.get(HUD_LAYOUT_STORAGE_KEY), JSON.stringify(custom));
    assert.deepEqual(loadHudLayout(), custom);

    store.set(HUD_LAYOUT_STORAGE_KEY, '{broken');
    assert.deepEqual(loadHudLayout(), DEFAULT_HUD_LAYOUT);

    assert.deepEqual(resetHudLayout(), DEFAULT_HUD_LAYOUT);
    assert.equal(store.has(HUD_LAYOUT_STORAGE_KEY), false);
  } finally {
    if (original === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = original;
    }
  }
});
