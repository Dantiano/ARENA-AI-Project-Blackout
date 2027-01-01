import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRoundResult,
  checkMatchWinner,
  checkSideSwap,
  computeLossBonus,
  createMatchState,
  DEFAULT_MATCH_CONFIG,
  resetHalfEconomy,
  type EconomyState,
  type MatchState,
  type RoundResult,
} from './matchSystem';

test('loss bonus ladder follows CS2 steps ($1400→$3400, $500 increments)', () => {
  assert.equal(computeLossBonus(0), 1400);
  assert.equal(computeLossBonus(1), 1900);
  assert.equal(computeLossBonus(2), 2400);
  assert.equal(computeLossBonus(3), 2900);
  assert.equal(computeLossBonus(4), 3400);
  assert.equal(computeLossBonus(10), 3400);
});

test('winning team gets round reward and steps down the loss streak', () => {
  const alpha: EconomyState = { side: 'alpha', money: 800, lossStreak: 2 };
  const bravo: EconomyState = { side: 'bravo', money: 800, lossStreak: 2 };
  const result: RoundResult = { round: 1, winner: 'alpha', reason: 'elimination', eliminationsAlpha: 5, eliminationsBravo: 0 };
  applyRoundResult(alpha, bravo, result);
  assert.equal(alpha.money, 800 + DEFAULT_MATCH_CONFIG.winReward);
  assert.equal(alpha.lossStreak, 1);
  assert.equal(bravo.money, 800 + computeLossBonus(2));
  assert.equal(bravo.lossStreak, 3);
});

test('losing team earns loss bonus and increments streak', () => {
  const alpha: EconomyState = { side: 'alpha', money: 500, lossStreak: 0 };
  const bravo: EconomyState = { side: 'bravo', money: 500, lossStreak: 0 };
  applyRoundResult(alpha, bravo, { round: 1, winner: 'bravo', reason: 'elimination', eliminationsAlpha: 0, eliminationsBravo: 5 });
  assert.equal(alpha.money, 500 + computeLossBonus(0));
  assert.equal(alpha.lossStreak, 1);
});

test('money never exceeds maxMoney cap', () => {
  const alpha: EconomyState = { side: 'alpha', money: 15500, lossStreak: 4 };
  const bravo: EconomyState = { side: 'bravo', money: 200, lossStreak: 4 };
  applyRoundResult(alpha, bravo, { round: 5, winner: 'alpha', reason: 'elimination', eliminationsAlpha: 5, eliminationsBravo: 0 });
  assert.ok(alpha.money <= DEFAULT_MATCH_CONFIG.maxMoney);
});

test('resetHalfEconomy starts fresh with $800 and lossStreak 1', () => {
  const eco: EconomyState = { side: 'alpha', money: 12300, lossStreak: 5 };
  resetHalfEconomy(eco);
  assert.equal(eco.money, 800);
  assert.equal(eco.lossStreak, 1);
});

test('side swap triggers after roundsPerHalf', () => {
  const state = createMatchState();
  state.round = DEFAULT_MATCH_CONFIG.roundsPerHalf + 1;
  assert.equal(checkSideSwap(state), true);
  state.round = 5;
  assert.equal(checkSideSwap(state), false);
});

test('match winner detected when a team reaches 13 rounds', () => {
  const state = createMatchState();
  state.alphaScore = 13;
  assert.equal(checkMatchWinner(state), 'alpha');
  state.alphaScore = 8;
  state.bravoScore = 13;
  assert.equal(checkMatchWinner(state), 'bravo');
  state.alphaScore = 8;
  state.bravoScore = 7;
  assert.equal(checkMatchWinner(state), null);
});
