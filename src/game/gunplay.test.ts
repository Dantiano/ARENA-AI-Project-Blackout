import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGunplayState,
  registerKill,
  registerPlayerDamage,
  updateGunplay,
  canRegenHealth,
  HIT_STOP_HEADSHOT_SEC,
  HEALTH_REGEN_DELAY_SEC,
} from './gunplay';

describe('gunplay systems', () => {
  it('registers kill and awards base score', () => {
    const state = createGunplayState();
    const result = registerKill(state, 10, { headshot: false, melee: false, wasSliding: false, wasAerial: false, wasNoScope: false, enemiesRemaining: 3 });
    assert.equal(state.killstreak, 1);
    assert.equal(result.awardedScore, 100);
    assert.ok(!result.isMultiKill);
  });

  it('awards headshot bonus and triggers hit-stop', () => {
    const state = createGunplayState();
    const result = registerKill(state, 10, { headshot: true, melee: false, wasSliding: false, wasAerial: false, wasNoScope: false, enemiesRemaining: 2 });
    assert.equal(result.awardedScore, 300);
    assert.equal(state.hitStopSec, HIT_STOP_HEADSHOT_SEC);
  });

  it('applies slide kill multiplier', () => {
    const state = createGunplayState();
    const result = registerKill(state, 10, { headshot: false, melee: false, wasSliding: true, wasAerial: false, wasNoScope: false, enemiesRemaining: 2 });
    assert.equal(result.awardedScore, 200);
  });

  it('detects multi-kill within window', () => {
    const state = createGunplayState();
    registerKill(state, 10, { headshot: false, melee: false, wasSliding: false, wasAerial: false, wasNoScope: false, enemiesRemaining: 1 });
    const result = registerKill(state, 10.3, { headshot: false, melee: false, wasSliding: false, wasAerial: false, wasNoScope: false, enemiesRemaining: 0 });
    assert.ok(result.isMultiKill);
    assert.equal(state.timeScale, 0.3);
  });

  it('resets killstreak on damage taken', () => {
    const state = createGunplayState();
    registerKill(state, 10, { headshot: false, melee: false, wasSliding: false, wasAerial: false, wasNoScope: false, enemiesRemaining: 3 });
    registerPlayerDamage(state, 11);
    assert.equal(state.killstreak, 0);
  });

  it('allows health regen after delay', () => {
    const state = createGunplayState();
    registerPlayerDamage(state, 10);
    assert.ok(!canRegenHealth(state, 13));
    assert.ok(canRegenHealth(state, 10 + HEALTH_REGEN_DELAY_SEC + 0.1));
  });

  it('restores timeScale when slow-mo expires', () => {
    const state = createGunplayState();
    registerKill(state, 10, { headshot: false, melee: false, wasSliding: false, wasAerial: false, wasNoScope: false, enemiesRemaining: 0 });
    assert.equal(state.timeScale, 0.5);
    updateGunplay(state, 0.6, 10.6);
    assert.equal(state.timeScale, 1);
  });
});
