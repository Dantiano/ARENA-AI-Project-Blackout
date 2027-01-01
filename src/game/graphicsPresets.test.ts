import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAPHICS_PRESETS, getPreset, isMobileTier } from './graphicsPresets';

test('presets exist for all 4 quality levels', () => {
  const keys = Object.keys(GRAPHICS_PRESETS);
  assert.equal(keys.length, 4);
  assert.ok(keys.includes('low'));
  assert.ok(keys.includes('medium'));
  assert.ok(keys.includes('high'));
  assert.ok(keys.includes('ultra'));
});

test('low preset has mobile-optimized values (CoD Mobile tier 1)', () => {
  const low = GRAPHICS_PRESETS.low;
  assert.equal(low.shadowMapSize, 1024);
  assert.equal(low.bloomMips, 4);
  assert.equal(low.maxPixelRatio, 1.5);
  assert.equal(low.resolutionScale, 0.9);
  assert.equal(low.mobileFovBoost, 6);
  assert.equal(low.chromaticAberration, 0.0);
  assert.equal(low.filmGrain, 0.0);
});

test('film grain stays subtle on cinematic tiers', () => {
  assert.equal(GRAPHICS_PRESETS.medium.filmGrain, 0.03);
  assert.equal(GRAPHICS_PRESETS.high.filmGrain, 0.045);
  assert.equal(GRAPHICS_PRESETS.ultra.filmGrain, 0.06);
});

test('ultra preset has highest quality values', () => {
  const ultra = GRAPHICS_PRESETS.ultra;
  assert.equal(ultra.shadowMapSize, 2048);
  assert.equal(ultra.bloomMips, 6);
  assert.equal(ultra.maxPixelRatio, 2.5);
  assert.equal(ultra.anisotropy, 16);
  assert.ok(ultra.chromaticAberration > GRAPHICS_PRESETS.high.chromaticAberration);
  assert.ok(ultra.filmGrain > GRAPHICS_PRESETS.high.filmGrain);
});

test('getPreset falls back to high for invalid quality', () => {
  const preset = getPreset('invalid' as never);
  assert.equal(preset, GRAPHICS_PRESETS.high);
});

test('isMobileTier identifies low quality as mobile', () => {
  assert.equal(isMobileTier('low'), true);
  assert.equal(isMobileTier('medium'), false);
  assert.equal(isMobileTier('high'), false);
  assert.equal(isMobileTier('ultra'), false);
});
