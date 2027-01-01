import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MELEE_ATTACK,
  MELEE_BACKSTAB_DAMAGE,
  createMeleeRuntime,
  cancelMelee,
  getMeleePose,
  isMeleeBackstabImpact,
  isMeleeStrikeWindow,
  resolveMeleeDamage,
  startMelee,
  stepMelee,
} from './melee';

test('quick knife runs its cooldown and cannot be spammed mid-swing', () => {
  const runtime = createMeleeRuntime();
  assert.equal(startMelee(runtime), true);
  assert.equal(runtime.timerSec, MELEE_ATTACK.durationSec);
  assert.equal(startMelee(runtime), false);

  stepMelee(runtime, MELEE_ATTACK.durationSec);
  assert.equal(runtime.timerSec, 0);
  assert.ok(runtime.cooldownTimerSec > 0);
  assert.equal(startMelee(runtime), false);

  stepMelee(runtime, runtime.cooldownTimerSec + 0.01);
  assert.equal(runtime.cooldownTimerSec, 0);
  assert.equal(startMelee(runtime), true);
});

test('knife strike is resolved in the middle of the swing once per attack', () => {
  const runtime = createMeleeRuntime();
  assert.equal(isMeleeStrikeWindow(runtime), false);
  startMelee(runtime);

  stepMelee(runtime, 0.1);
  assert.equal(isMeleeStrikeWindow(runtime), false);
  stepMelee(runtime, 0.08);
  assert.equal(isMeleeStrikeWindow(runtime), true);

  runtime.strikeConsumed = true;
  assert.equal(isMeleeStrikeWindow(runtime), false);
  assert.notEqual(getMeleePose(runtime).x, 0);
});

test('backstab impacts resolve lethal melee damage', () => {
  assert.equal(isMeleeBackstabImpact(-0.9), false);
  assert.equal(isMeleeBackstabImpact(0.2), false);
  assert.equal(isMeleeBackstabImpact(0.9), true);
  assert.equal(resolveMeleeDamage(false), MELEE_ATTACK.damage);
  assert.equal(resolveMeleeDamage(true), MELEE_BACKSTAB_DAMAGE);
  assert.equal(resolveMeleeDamage(true) > 100, true);
});

test('weapon switch cancels the swing but keeps the cooldown alive', () => {
  const runtime = createMeleeRuntime();
  startMelee(runtime);
  cancelMelee(runtime);
  assert.equal(runtime.timerSec, 0);
  assert.equal(isMeleeStrikeWindow(runtime), false);
  assert.equal(runtime.cooldownTimerSec, MELEE_ATTACK.cooldownSec);
  assert.equal(startMelee(runtime), false);
});
