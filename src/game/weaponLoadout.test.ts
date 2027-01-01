import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATTACHMENT_CATALOG,
  ATTACHMENT_SLOT_ORDER,
  computeModifiers,
  previewStats,
  loadoutForWeapon,
  saveLoadout,
  NO_MODIFIERS,
} from './weaponLoadout';
import { WEAPON_SPECS } from './weapons';

test('attachment catalog has entries for every slot', () => {
  for (const slot of ATTACHMENT_SLOT_ORDER) {
    const has = ATTACHMENT_CATALOG.some((a) => a.slot === slot);
    assert.ok(has, `Expected at least one attachment for slot ${slot}`);
  }
});

test('computeModifiers returns identity when loadout is empty', () => {
  const mods = computeModifiers({});
  assert.equal(mods.damageMul, 1.0);
  assert.equal(mods.accuracyMul, 1.0);
  assert.equal(mods.fireRateMul, 1.0);
});

test('computeModifiers stacks multipliers from multiple attachments', () => {
  const mods = computeModifiers({
    muzzle: 'muzzle-brake',
    underbarrel: 'stiker-foregrip',
  });
  const expectedControl = 1.12 * 1.1;
  assert.ok(Math.abs(mods.controlMul - expectedControl) < 0.01, `Expected controlMul ~${expectedControl}, got ${mods.controlMul}`);
});

test('previewStats scales base stats by loadout modifiers', () => {
  const base = WEAPON_SPECS['mk18-blackout'];
  const stock = previewStats(base, {});
  const buffed = previewStats(base, { barrel: 'task-force-barrel' });
  assert.ok(buffed.damage > stock.damage, `Expected buffed damage > stock, got ${buffed.damage} vs ${stock.damage}`);
  assert.ok(buffed.range > stock.range);
});

test('saveLoadout and loadoutForWeapon round-trip', () => {
  saveLoadout('mk18-blackout', { muzzle: 'agency-suppressor' });
  const loaded = loadoutForWeapon('mk18-blackout');
  assert.equal(loaded.muzzle, 'agency-suppressor');
});

test('fire rate multiplier defaults to 1.0 when no attachment modifies it', () => {
  const mods = computeModifiers({ optic: 'quickdot-reflex' });
  assert.equal(mods.fireRateMul, 1.0);
});
