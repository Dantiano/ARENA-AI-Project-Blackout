import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLifecycleActions } from '../platform/webviewLifecycle';

test('background lifecycle events pause gameplay and discard stale inputs', () => {
  assert.deepEqual(resolveLifecycleActions('hide'), ['pause', 'clear-inputs']);
  assert.deepEqual(resolveLifecycleActions('pagehide'), ['pause', 'clear-inputs']);
  assert.deepEqual(resolveLifecycleActions('freeze'), ['pause', 'clear-inputs']);
});

test('blur discards inputs without pausing the match', () => {
  assert.deepEqual(resolveLifecycleActions('blur'), ['clear-inputs']);
});

test('viewport transitions request resize and do not auto-resume gameplay', () => {
  assert.deepEqual(resolveLifecycleActions('orientationchange'), ['resize']);
  assert.deepEqual(resolveLifecycleActions('fullscreenchange'), ['resize']);
  assert.deepEqual(resolveLifecycleActions('contextrestored'), ['resize']);
  assert.deepEqual(resolveLifecycleActions('show'), []);
  assert.deepEqual(resolveLifecycleActions('resume'), []);
});
