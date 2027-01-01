import test from 'node:test';
import assert from 'node:assert/strict';
import { isMovementTransitionValid, SERVER_TICK_SEC } from './movement';
import type { PlayerNetState } from '../src/game/multiplayer';

function state(x = 0, y = 0, z = 0, overrides: Partial<PlayerNetState> = {}): PlayerNetState {
  return {
    id: 'player_a', name: 'Alpha', team: 'alpha', x, y, z,
    yaw: 0, pitch: 0, hp: 100, weapon: 'mk18-blackout',
    firing: false, sliding: false, sprinting: true,
    ...overrides,
  };
}

test('accepts a finite first movement snapshot', () => {
  assert.equal(isMovementTransitionValid(undefined, state(12, 0, -8)), true);
});

test('accepts movement inside tick speed and rejects teleport', () => {
  const previous = state();
  assert.equal(isMovementTransitionValid(previous, state(0.7, 0.5, -0.7), SERVER_TICK_SEC), true);
  assert.equal(isMovementTransitionValid(previous, state(0, 0, -6), SERVER_TICK_SEC), false);
  assert.equal(isMovementTransitionValid(previous, state(0, 8, 0), SERVER_TICK_SEC), false);
});

test('rejects malformed or impossible combat state', () => {
  const previous = state();
  assert.equal(isMovementTransitionValid(previous, state(0, 0, 0, { hp: 101 })), false);
  assert.equal(isMovementTransitionValid(previous, state(0, 0, 0, { hp: Number.NaN })), false);
  assert.equal(isMovementTransitionValid(previous, state(0, 0, 0, { pitch: 2 })), false);
});
