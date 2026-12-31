import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLookCurve,
  applyRadialDeadzone,
  createGamepadEdgeState,
  formatGamepadLabel,
  readGamepadSample,
  type RawGamepadLike,
} from './gamepad';

function makePad(overrides?: Partial<RawGamepadLike>): RawGamepadLike {
  return {
    connected: true,
    id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
    ...overrides,
  };
}

test('radial deadzone filters stick drift and smoothly remaps outer edge to [0, 1]', () => {
  assert.deepEqual(applyRadialDeadzone(0.05, -0.04, 0.14), { x: 0, y: 0, magnitude: 0 });
  const full = applyRadialDeadzone(0, -1, 0.14);
  assert.ok(Math.abs(full.y + 1) < 0.001);
  assert.ok(Math.abs(full.magnitude - 1) < 0.001);

  const mid = applyRadialDeadzone(0.57, 0, 0.14);
  assert.ok(mid.magnitude > 0.45 && mid.magnitude < 0.55);
});

test('look curve preserves micro-aim precision near center and full speed at rim', () => {
  const small = applyLookCurve(0.3, 0, 0.12, 1.65);
  const full = applyLookCurve(1.0, 0, 0.12, 1.65);
  assert.ok(small.x > 0 && small.x < 0.15);
  assert.ok(Math.abs(full.x - 1.0) < 0.001);
});

test('readGamepadSample maps sticks, triggers, rising edges, and sprint latch cleanly', () => {
  const edge = createGamepadEdgeState();

  const buttons1 = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  buttons1[7] = { pressed: false, value: 0.8 }; // RT fire
  buttons1[6] = { pressed: false, value: 0.9 }; // LT ads
  buttons1[10] = { pressed: true, value: 1 };   // L3 sprint latch
  buttons1[4] = { pressed: true, value: 1 };    // LB instant omni-dive
  buttons1[0] = { pressed: true, value: 1 };    // A jump

  const s1 = readGamepadSample(makePad({ axes: [0.5, -1, 0.8, -0.2], buttons: buttons1 }), edge);
  assert.equal(s1.connected, true);
  assert.equal(s1.label, 'Xbox Controller');
  assert.ok(s1.moveZ > 0.8);
  assert.ok(s1.lookX > 0.4);
  assert.equal(s1.fireHeld, true);
  assert.equal(s1.fireJustPressed, true);
  assert.equal(s1.adsHeld, true);
  assert.equal(s1.sprintHeld, true);
  assert.equal(s1.diveJustPressed, true);
  assert.equal(s1.jumpJustPressed, true);

  // Holding same buttons on frame 2 clears rising edges while preserving held/latched states
  const s2 = readGamepadSample(makePad({ axes: [0, -0.9, 0, 0], buttons: buttons1 }), edge);
  assert.equal(s2.fireHeld, true);
  assert.equal(s2.fireJustPressed, false);
  assert.equal(s2.diveJustPressed, false);
  assert.equal(s2.jumpJustPressed, false);
  assert.equal(s2.sprintHeld, true);

  // Releasing movement stick clears L3 sprint latch
  const s3 = readGamepadSample(makePad({ axes: [0, 0, 0, 0] }), edge);
  assert.equal(s3.sprintHeld, false);
});

test('formatGamepadLabel identifies PlayStation, Xbox, and Switch controllers', () => {
  assert.equal(formatGamepadLabel('Sony Interactive Entertainment DualSense Wireless Controller'), 'DualSense PS5');
  assert.equal(formatGamepadLabel('Wireless Controller (STANDARD GAMEPAD Vendor: 054c)'), 'DualShock PS4');
  assert.equal(formatGamepadLabel('Pro Controller (STANDARD GAMEPAD Vendor: 057e)'), 'Switch Pro');
});
