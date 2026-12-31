import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampVolume,
  computeLandingGain,
  getFootstepProfile,
  getReloadCues,
  getShotProfile,
} from './audioProfiles';
import { getSupportSurfaceAt } from './physics';
import { PROVING_GROUND_LEVEL } from './levelData';
import type { ColliderBox } from './types';

test('volume clamping keeps values within [0, 1] and rejects NaN', () => {
  assert.equal(clampVolume(-0.4), 0);
  assert.equal(clampVolume(1.8), 1);
  assert.equal(clampVolume(0.65), 0.65);
  assert.equal(clampVolume(Number.NaN), 0);
});

test('landing gain scales monotonically with impact speed', () => {
  assert.equal(computeLandingGain(0.2), 0);
  const soft = computeLandingGain(4.0);
  const hard = computeLandingGain(10.0);
  assert.ok(soft > 0 && soft < hard);
  assert.equal(computeLandingGain(30), 1);
});

test('shot profiles differentiate MK18 rifle and CORP-9 pistol acoustics', () => {
  const rifle = getShotProfile('mk18-blackout');
  const pistol = getShotProfile('m9-blackout');
  assert.ok(rifle.crackHighpassHz > pistol.crackHighpassHz);
  assert.ok(rifle.blastGain > pistol.blastGain);
  assert.ok(rifle.reverbSend > pistol.reverbSend);
  assert.ok(rifle.casingDelaySec > rifle.boltDelaySec);
  assert.ok(pistol.casingDelaySec > pistol.boltDelaySec);
});

test('footstep profiles scale gain by stance and alternate L/R pitch', () => {
  const crouch = getFootstepProfile('concrete', 'crouch', 0);
  const walk = getFootstepProfile('concrete', 'walk', 0);
  const sprint = getFootstepProfile('concrete', 'sprint', 0);
  assert.ok(crouch.noiseGain < walk.noiseGain);
  assert.ok(walk.noiseGain < sprint.noiseGain);

  const left = getFootstepProfile('concrete', 'walk', 0);
  const right = getFootstepProfile('concrete', 'walk', 1);
  assert.notEqual(left.noiseFreqHz, right.noiseFreqHz);

  const metal = getFootstepProfile('metal', 'walk', 0);
  assert.ok(metal.ringGain > 0);
  assert.equal(walk.ringGain, 0);
});

test('reload cues are strictly ordered and contained inside reload duration', () => {
  for (const weaponId of [
    'mk18-blackout',
    'm9-blackout',
    'mp5-tactical',
    'm870-breacher',
    'l96-ghost',
  ] as const) {
    const duration =
      weaponId === 'mk18-blackout'
        ? 1.75
        : weaponId === 'mp5-tactical'
          ? 1.5
          : weaponId === 'm870-breacher'
            ? 2.05
            : weaponId === 'l96-ghost'
              ? 2.35
              : 1.25;
    const cues = getReloadCues(weaponId, duration);
    assert.equal(cues.length, 4);
    assert.deepEqual(
      cues.map((c) => c.kind),
      ['mag_out', 'mag_in', 'bolt_pull', 'bolt_release'],
    );
    for (let i = 1; i < cues.length; i++) {
      assert.ok(cues[i].delaySec > cues[i - 1].delaySec);
    }
    const last = cues[cues.length - 1];
    assert.ok(last.delaySec + last.durationSec <= duration + 0.05);
  }
});

test('heavy weapons (M870 shotgun and L96 sniper) have stronger blast and reverb than MP5 SMG', () => {
  const smg = getShotProfile('mp5-tactical');
  const sg = getShotProfile('m870-breacher');
  const sn = getShotProfile('l96-ghost');
  assert.ok(sg.blastGain > smg.blastGain);
  assert.ok(sn.reverbSend > smg.reverbSend);
  assert.ok(sn.blastDurationSec > smg.blastDurationSec);
});

test('getSupportSurfaceAt detects elevated metal, wood, and concrete fallback', () => {
  const sampleColliders: ColliderBox[] = [
    { id: 'c1', label: 'Metal', minX: 0, maxX: 4, minY: 0, maxY: 0.2, minZ: 0, maxZ: 4, surface: 'metal' },
    { id: 'c2', label: 'Wood', minX: 6, maxX: 10, minY: 0, maxY: 0.2, minZ: 0, maxZ: 4, surface: 'wood' },
  ];
  assert.equal(getSupportSurfaceAt(2, 0.2, 2, 0.38, sampleColliders), 'metal');
  assert.equal(getSupportSurfaceAt(8, 0.2, 2, 0.38, sampleColliders), 'wood');
  assert.equal(getSupportSurfaceAt(20, 0, 20, 0.38, sampleColliders), 'concrete');
  assert.equal(
    getSupportSurfaceAt(PROVING_GROUND_LEVEL.spawn.x, 0, PROVING_GROUND_LEVEL.spawn.z, 0.38, PROVING_GROUND_LEVEL.colliders),
    'concrete',
  );
});
