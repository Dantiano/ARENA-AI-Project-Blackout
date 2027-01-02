import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHitToTarget,
  cancelReload,
  createTargetRuntimes,
  createWeaponInventory,
  startReload,
  stepTargets,
  stepWeapon,
  summarizeWeapon,
  switchWeapon,
  tryFireWeapon,
  WEAPON_SPECS,
} from './weapons';
import { PROVING_GROUND_LEVEL } from './levelData';
import { NO_MODIFIERS } from './weaponLoadout';

test('weapon inventory initializes full mags and reserve ammo', () => {
  const inv = createWeaponInventory();
  assert.equal(inv['mk18-blackout'].ammoInMag, WEAPON_SPECS['mk18-blackout'].magazineSize);
  assert.equal(inv['m9-blackout'].ammoInMag, WEAPON_SPECS['m9-blackout'].magazineSize);
});

test('semi-auto pistol ignores continuous hold without fresh trigger edge', () => {
  const inv = createWeaponInventory();
  const pistol = inv['m9-blackout'];
  const first = tryFireWeapon(pistol, true, true, false, () => 0.5);
  assert.equal(first.fired, true);
  assert.equal(pistol.ammoInMag, WEAPON_SPECS['m9-blackout'].magazineSize - 1);

  // Advance past cooldown, keep holding without justPressed
  stepWeapon(pistol, 1.0);
  const held = tryFireWeapon(pistol, true, false, false, () => 0.5);
  assert.equal(held.fired, false);
  assert.equal(held.reason, 'semi_hold');
});

test('auto carbine fires continuously when trigger is held across cooldowns', () => {
  const inv = createWeaponInventory();
  const rifle = inv['mk18-blackout'];
  const shot1 = tryFireWeapon(rifle, true, true, false, () => 0.5);
  assert.equal(shot1.fired, true);

  const blocked = tryFireWeapon(rifle, true, false, false, () => 0.5);
  assert.equal(blocked.fired, false);
  assert.equal(blocked.reason, 'cooldown');

  stepWeapon(rifle, 0.2);
  const shot2 = tryFireWeapon(rifle, true, false, false, () => 0.5);
  assert.equal(shot2.fired, true);
  assert.equal(rifle.ammoInMag, WEAPON_SPECS['mk18-blackout'].magazineSize - 2);

  // Instant tap released before frame tick still fires via justPressed edge
  stepWeapon(rifle, 0.2);
  const tapShot = tryFireWeapon(rifle, false, true, false, () => 0.5);
  assert.equal(tapShot.fired, true);
  assert.equal(rifle.ammoInMag, WEAPON_SPECS['mk18-blackout'].magazineSize - 3);
});

test('reload transfers exact ammo from reserve and completes after duration', () => {
  const inv = createWeaponInventory();
  const rifle = inv['mk18-blackout'];
  rifle.ammoInMag = 10;
  rifle.reserveAmmo = 50;

  assert.equal(startReload(rifle), true);
  const during = tryFireWeapon(rifle, true, true, false);
  assert.equal(during.fired, false);
  assert.equal(during.reason, 'reloading');

  stepWeapon(rifle, WEAPON_SPECS['mk18-blackout'].reloadTimeSec + 0.05);
  assert.equal(rifle.ammoInMag, 30);
  assert.equal(rifle.reserveAmmo, 30);
});

test('switching weapons cancels pending reload and starts equip timer', () => {
  const inv = createWeaponInventory();
  inv['mk18-blackout'].ammoInMag = 5;
  assert.equal(startReload(inv['mk18-blackout']), true);

  const active = switchWeapon(inv, 'mk18-blackout', 'm9-blackout');
  assert.equal(active, 'm9-blackout');
  assert.equal(inv['mk18-blackout'].reloadTimer, 0);
  assert.ok(inv['m9-blackout'].equipTimer > 0);
});

test('reactive targets take headshot bonus, knock down, and respawn', () => {
  const runtimes = createTargetRuntimes(PROVING_GROUND_LEVEL.targets.slice(0, 1));
  const target = runtimes[0];
  const res = applyHitToTarget(target, 34, true); // ~63 dmg >= 60hp
  assert.equal(res.eliminated, true);
  assert.equal(target.down, true);

  stepTargets(runtimes, 4.0);
  assert.equal(target.down, false);
  assert.equal(target.hp, target.maxHp);
});

test('all 5 arsenal weapons initialize with valid specs and unique slots', () => {
  const inv = createWeaponInventory();
  const ids = ['mk18-blackout', 'm9-blackout', 'mp5-tactical', 'm870-breacher', 'l96-ghost'] as const;
  const slots = new Set<number>();
  for (const id of ids) {
    assert.equal(inv[id].ammoInMag, WEAPON_SPECS[id].magazineSize);
    assert.ok(!slots.has(WEAPON_SPECS[id].slot));
    slots.add(WEAPON_SPECS[id].slot);
  }
  assert.equal(slots.size, 5);
});

test('M870 shotgun fires 7 pellets per trigger pull and L96 sniper uses tight scope ADS FOV', () => {
  const inv = createWeaponInventory();
  const shotgun = inv['m870-breacher'];
  const sgRes = tryFireWeapon(shotgun, true, true, false, () => 0.5);
  assert.equal(sgRes.fired, true);
  assert.equal(sgRes.pellets, 7);
  assert.ok(sgRes.spreadDeg > WEAPON_SPECS['mk18-blackout'].spreadHipDeg);

  const sniper = inv['l96-ghost'];
  const snRes = tryFireWeapon(sniper, true, true, true, () => 0.5);
  assert.equal(snRes.fired, true);
  assert.equal(snRes.pellets, 1);
  assert.ok(WEAPON_SPECS['l96-ghost'].damage >= 100);
  assert.ok(WEAPON_SPECS['l96-ghost'].adsFov <= 30);
});

test('loadout modifiers change combat stats in the weapon runtime', () => {
  const mods = {
    ...NO_MODIFIERS,
    damageMul: 1.1,
    accuracyMul: 0.8,
    fireRateMul: 1.25,
    controlMul: 1.2,
    rangeMul: 1.1,
    mobilityMul: 1.2,
  };
  const inv = createWeaponInventory();
  const rifle = inv['mk18-blackout'];
  const base = tryFireWeapon(inv['mk18-blackout'], true, true, false, () => 0.5);
  assert.ok(base.fired);
  stepWeapon(rifle, 10);
  const modified = tryFireWeapon(rifle, true, true, false, () => 0.5, mods);
  assert.ok(modified.fired);
  assert.ok(modified.damage > base.damage);
  assert.ok(modified.range > base.range);
  if ('spreadDeg' in base && 'spreadDeg' in modified) {
    assert.ok(modified.spreadDeg < base.spreadDeg);
  }
  assert.ok(rifle.cooldownTimer < 60 / WEAPON_SPECS['mk18-blackout'].fireRateRpm);

  const reload = createWeaponInventory()['mk18-blackout'];
  reload.ammoInMag = 0;
  assert.ok(startReload(reload, mods));
  assert.ok(reload.reloadTimer < WEAPON_SPECS['mk18-blackout'].reloadTimeSec);
});

test('reload cancel: canceling mid-reload preserves current ammo without refill', () => {
  const inv = createWeaponInventory();
  const rifle = inv['mk18-blackout'];
  rifle.ammoInMag = 5;
  assert.equal(startReload(rifle), true);
  assert.equal(rifle.reloadTimer > 0, true);

  stepWeapon(rifle, 0.5);
  assert.equal(rifle.reloadTimer > 0, true);

  assert.equal(cancelReload(rifle), true);
  assert.equal(rifle.reloadTimer, 0);
  assert.equal(rifle.ammoInMag, 5);

  // Can start a fresh reload after cancel
  assert.equal(startReload(rifle), true);
});

test('reload cancel preserves ammo early and commits after the magazine seat', () => {
  const early = createWeaponInventory()['mk18-blackout'];
  early.ammoInMag = 5;
  assert.equal(startReload(early), true);
  stepWeapon(early, 0.4);
  assert.equal(cancelReload(early), true);
  assert.equal(early.reloadTimer, 0);
  assert.equal(early.reloadDurationSec, 0);
  assert.equal(early.ammoInMag, 5);
  assert.equal(early.reserveAmmo, WEAPON_SPECS['mk18-blackout'].reserveMax);

  const committed = createWeaponInventory()['mk18-blackout'];
  committed.ammoInMag = 5;
  assert.equal(startReload(committed), true);
  stepWeapon(committed, 1.2);
  assert.equal(cancelReload(committed), true);
  assert.equal(committed.reloadTimer, 0);
  assert.equal(committed.reloadDurationSec, 0);
  assert.equal(committed.ammoInMag, WEAPON_SPECS['mk18-blackout'].magazineSize);
  assert.equal(committed.reserveAmmo, WEAPON_SPECS['mk18-blackout'].reserveMax - 25);
});

test('reload progress uses the active modified duration instead of the base spec', () => {
  const fastMags = { ...NO_MODIFIERS, mobilityMul: 1.2 };
  const rifle = createWeaponInventory()['mk18-blackout'];
  rifle.ammoInMag = 5;
  assert.equal(startReload(rifle, fastMags), true);
  stepWeapon(rifle, 0.5);
  const summary = summarizeWeapon(rifle);
  assert.equal(summary.reloading, true);
  assert.ok(Math.abs(summary.reloadProgress - (1 - (rifle.reloadTimer / rifle.reloadDurationSec))) < 1e-12);
  const baseProgress = 1 - 0.5 / WEAPON_SPECS['mk18-blackout'].reloadTimeSec;
  assert.ok(Math.abs(summary.reloadProgress - baseProgress) > 0.01);
});

