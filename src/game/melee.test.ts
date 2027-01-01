import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MELEE_ATTACK,
  createMeleeRuntime,
  getMeleePose,
  isMeleeStrikeWindow,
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
