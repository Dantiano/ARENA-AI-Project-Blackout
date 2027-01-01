import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLORBLIND_HITMARKER_COLORS,
  hitmarkerColorForMode,
  normalizeAccessibility,
} from './accessibility';

test('colorblind hitmarker colors are distinct per mode', () => {
  const colors = new Set(Object.values(COLORBLIND_HITMARKER_COLORS));
  assert.equal(colors.size, 4);
});

test('hitmarkerColorForMode returns correct color for each mode', () => {
  assert.equal(hitmarkerColorForMode('none'), '#f4f6f8');
  assert.equal(hitmarkerColorForMode('protanopia'), '#48a8e8');
  assert.equal(hitmarkerColorForMode('deuteranopia'), '#f5b041');
  assert.equal(hitmarkerColorForMode('tritanopia'), '#52e078');
});

test('normalizeAccessibility defaults to none when given null or garbage', () => {
  const out = normalizeAccessibility(null);
  assert.equal(out.colorBlindMode, 'none');
  assert.equal(out.reduceShake, false);
  assert.equal(out.adsToggle, false);
  assert.equal(out.sprintToggle, false);
});

test('normalizeAccessibility preserves valid values and rejects invalid mode', () => {
  const ok = normalizeAccessibility({ colorBlindMode: 'deuteranopia', reduceShake: true, adsToggle: true, sprintToggle: true });
  assert.equal(ok.colorBlindMode, 'deuteranopia');
  assert.equal(ok.reduceShake, true);
  const bad = normalizeAccessibility({ colorBlindMode: 'octarine' });
  assert.equal(bad.colorBlindMode, 'none');
});
