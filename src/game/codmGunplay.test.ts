import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCodmHitZoneDamage,
  computeCodmSpreadDeg,
  getCodmGunplayProfile,
  getAdsTimeSec,
  getSprintToFireSec,
  resolveCodmHitZone,
} from './codmGunplay';
import { createWeaponInventory, tryFireWeapon } from './weapons';

describe('CoD Mobile gunplay layer', () => {
  it('uses fast ADS windows by weapon class', () => {
    assert.equal(getAdsTimeSec('mp5-tactical'), 0.19);
    assert.equal(getAdsTimeSec('mk18-blackout'), 0.26);
    assert.equal(getAdsTimeSec('l96-ghost'), 0.48);
  });

  it('rewards handling attachments without zeroing ADS time', () => {
    const base = getAdsTimeSec('mk18-blackout');
    const faster = getAdsTimeSec('mk18-blackout', { mobilityMul: 1.15 });
    assert.ok(faster < base);
    assert.ok(faster > base * 0.5);
  });

  it('expands spread with sprint and contracts with prone', () => {
    const profile = getCodmGunplayProfile('mk18-blackout');
    const still = computeCodmSpreadDeg(1.5, 0.28, profile, { aiming: true });
    const sprint = computeCodmSpreadDeg(1.5, 0.28, profile, { aiming: true, sprinting: true });
    const prone = computeCodmSpreadDeg(1.5, 0.28, profile, { aiming: true, prone: true });
    assert.ok(sprint > still);
    assert.ok(prone < still);
  });

  it('keeps sustained fire under recoil bloom pressure', () => {
    const profile = getCodmGunplayProfile('mk18-blackout');
    const firstShot = computeCodmSpreadDeg(1.5, 0.28, profile, { aiming: true, recoilBloom: 0 });
    const sustained = computeCodmSpreadDeg(1.5, 0.28, profile, { aiming: true, recoilBloom: 2 });
    assert.ok(sustained > firstShot);
  });

  it('applies class-specific body and head zones', () => {
    const profile = getCodmGunplayProfile('mk18-blackout');
    assert.equal(resolveCodmHitZone(1.78, 0, 1.78), 'head');
    assert.equal(resolveCodmHitZone(1.2, 0, 1.78), 'chest');
    assert.equal(resolveCodmHitZone(0.8, 0, 1.78), 'stomach');
    assert.equal(resolveCodmHitZone(0.3, 0, 1.78), 'limb');
    assert.equal(applyCodmHitZoneDamage(34, 'head', profile), 48);
    assert.equal(applyCodmHitZoneDamage(34, 'chest', profile), 37);
  });

  it('keeps sniper chest shots lethal while limbs are penalized', () => {
    const profile = getCodmGunplayProfile('l96-ghost');
    assert.ok(applyCodmHitZoneDamage(125, 'chest', profile) >= 100);
    assert.ok(applyCodmHitZoneDamage(125, 'limb', profile) < applyCodmHitZoneDamage(125, 'chest', profile));
  });

  it('preserves sprint-to-fire differences between SMG and sniper', () => {
    assert.ok(getSprintToFireSec('mp5-tactical') < getSprintToFireSec('l96-ghost'));
  });

  it('makes movement and firing degrade the real weapon spread', () => {
    const stillInventory = createWeaponInventory();
    const movingInventory = createWeaponInventory();
    const still = tryFireWeapon(stillInventory['mk18-blackout'], true, true, true, () => 0.5, undefined, {});
    const moving = tryFireWeapon(movingInventory['mk18-blackout'], true, true, true, () => 0.5, undefined, {
      moving: true,
      sprinting: true,
      recoilBloom: 1.5,
    });
    assert.ok(still.fired && moving.fired);
    assert.ok(moving.spreadDeg > still.spreadDeg);
  });
});
