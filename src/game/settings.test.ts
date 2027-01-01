import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMFORT_PRESETS,
  computeComfortVignetteOpacity,
  CONCEPT_REFERENCES,
  crosshairColorToHex,
  DEFAULT_SETTINGS,
  getActiveComfortPreset,
  normalizeSettings,
} from './settings';

test('normalizeSettings returns defaults when given empty or malformed data', () => {
  const out = normalizeSettings(null);
  assert.deepEqual(out, DEFAULT_SETTINGS);

  const bad = normalizeSettings({
    fov: 999,
    vmFovOffset: -50,
    graphicsQuality: 'extreme' as never,
    crosshairColor: 'purple',
    masterVolume: -5,
    mouseSensitivity: Number.NaN,
    inputSensitivity: 99,
    gamepadDeadzone: 0.001,
    touchOpacity: 5,
  });
  assert.equal(bad.fov, 105);
  assert.equal(bad.vmFovOffset, -8);
  assert.equal(bad.graphicsQuality, 'high');
  assert.equal(bad.crosshairColor, 'white');
  assert.equal(bad.masterVolume, 0);
  assert.equal(bad.mouseSensitivity, DEFAULT_SETTINGS.mouseSensitivity);
  assert.equal(bad.inputSensitivity, 2.2);
  assert.equal(bad.gamepadDeadzone, 0.06);
  assert.equal(bad.touchOpacity, 1.0);
});

test('normalizeSettings preserves valid user values across platforms', () => {
  const custom = normalizeSettings({
    fov: 92,
    vmFovOffset: 4,
    graphicsQuality: 'low',
    showTelemetry: false,
    crosshairColor: 'cyan',
    showHitmarker: false,
    masterVolume: 0.55,
    mouseSensitivity: 1.4,
    inputSensitivity: 1.25,
    gamepadDeadzone: 0.2,
    invertY: true,
    hapticsEnabled: false,
    touchOpacity: 0.7,
    touchAutoSprint: false,
  });
  assert.equal(custom.fov, 92);
  assert.equal(custom.vmFovOffset, 4);
  assert.equal(custom.graphicsQuality, 'low');
  assert.equal(custom.showTelemetry, false);
  assert.equal(custom.crosshairColor, 'cyan');
  assert.equal(custom.showHitmarker, false);
  assert.equal(custom.masterVolume, 0.55);
  assert.equal(custom.mouseSensitivity, 1.4);
  assert.equal(custom.gamepadDeadzone, 0.2);
  assert.equal(custom.invertY, true);
  assert.equal(custom.hapticsEnabled, false);
  assert.equal(custom.touchOpacity, 0.7);
  assert.equal(custom.touchAutoSprint, false);
});

test('concept reference gallery includes the attached art and build references', () => {
  assert.equal(CONCEPT_REFERENCES.length, 12);
  for (const ref of CONCEPT_REFERENCES) {
    assert.ok(ref.src.startsWith('/assets/aistudio/'));
    assert.ok(ref.title.length > 0);
  }
  assert.equal(crosshairColorToHex('amber'), '#f5b041');
  assert.equal(crosshairColorToHex('green'), '#52e078');
});

test('anti-motion sickness comfort settings normalize, detect presets, and scale vignette opacity', () => {
  const clamped = normalizeSettings({
    cameraBobScale: -2,
    cameraRollScale: 3,
    cameraShakeScale: Number.NaN,
    comfortVignette: 4,
    dynamicFovEnabled: 'nope',
    persistentCenterDot: true,
    reduceWeaponSway: true,
  });
  assert.equal(clamped.cameraBobScale, 0);
  assert.equal(clamped.cameraRollScale, 1);
  assert.equal(clamped.cameraShakeScale, DEFAULT_SETTINGS.cameraShakeScale);
  assert.equal(clamped.comfortVignette, 1);
  assert.equal(clamped.dynamicFovEnabled, true);
  assert.equal(clamped.persistentCenterDot, true);
  assert.equal(clamped.reduceWeaponSway, true);

  assert.equal(getActiveComfortPreset(normalizeSettings(DEFAULT_SETTINGS)), 'default');
  assert.equal(
    getActiveComfortPreset(normalizeSettings({ ...DEFAULT_SETTINGS, ...COMFORT_PRESETS.comfort })),
    'comfort',
  );
  assert.equal(
    getActiveComfortPreset(normalizeSettings({ ...DEFAULT_SETTINGS, ...COMFORT_PRESETS.max })),
    'max',
  );
  assert.equal(
    getActiveComfortPreset(normalizeSettings({ ...DEFAULT_SETTINGS, cameraBobScale: 0.5 })),
    null,
  );

  assert.equal(computeComfortVignetteOpacity(0, 1), 0);
  const idleVignette = computeComfortVignetteOpacity(0.5, 0);
  const movingVignette = computeComfortVignetteOpacity(0.5, 1);
  assert.ok(idleVignette > 0 && idleVignette < movingVignette);
  assert.equal(movingVignette, 0.5);
  assert.ok(computeComfortVignetteOpacity(1, 1) <= 0.82);
});
