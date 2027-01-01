/**
 * CS2-inspired match system for Project Blackout multiplayer.
 * MR12 format: 12 rounds per half, first to 13 wins, sides swap after round 12.
 * Economy: start money $800, cap $16,000, loss bonus ladder, round win rewards.
 */

export type MatchSide = 'alpha' | 'bravo';
export type MatchPhase = 'warmup' | 'freeze' | 'live' | 'round_end' | 'half_time' | 'match_end';
export type RoundWinReason = 'elimination' | 'time_expiration' | 'objective';

export interface EconomyState {
  side: MatchSide;
  money: number;
  lossStreak: number;
}

export interface RoundResult {
  round: number;
  winner: MatchSide;
  reason: RoundWinReason;
  eliminationsAlpha: number;
  eliminationsBravo: number;
}

export interface MatchConfig {
  roundsPerHalf: number;
  roundsToWin: number;
  freezeTimeSec: number;
  roundTimeSec: number;
  startMoney: number;
  maxMoney: number;
  winReward: number;
  lossBonusBase: number;
  lossBonusStep: number;
  lossBonusMax: number;
  killRewardMin: number;
  killRewardMax: number;
}

export const DEFAULT_MATCH_CONFIG: Readonly<MatchConfig> = {
  roundsPerHalf: 12,
  roundsToWin: 13,
  freezeTimeSec: 15,
  roundTimeSec: 115,
  startMoney: 800,
  maxMoney: 16000,
  winReward: 3250,
  lossBonusBase: 1400,
  lossBonusStep: 500,
  lossBonusMax: 3400,
  killRewardMin: 100,
  killRewardMax: 1500,
};

export const OVERTIME_CONFIG = {
  roundsPerHalf: 3,
  roundsToWin: 4,
  startMoney: 10000,
};

export function computeLossBonus(lossStreak: number, config: MatchConfig = DEFAULT_MATCH_CONFIG): number {
  const step = Math.min(lossStreak, Math.floor((config.lossBonusMax - config.lossBonusBase) / config.lossBonusStep));
  return config.lossBonusBase + step * config.lossBonusStep;
}

export function applyRoundResult(
  alpha: EconomyState,
  bravo: EconomyState,
  result: RoundResult,
  config: MatchConfig = DEFAULT_MATCH_CONFIG,
): void {
  const winnerEco = result.winner === 'alpha' ? alpha : bravo;
  const loserEco = result.winner === 'alpha' ? bravo : alpha;

  winnerEco.money = Math.min(config.maxMoney, winnerEco.money + config.winReward);
  winnerEco.lossStreak = Math.max(0, winnerEco.lossStreak - 1);
  loserEco.money = Math.min(config.maxMoney, loserEco.money + computeLossBonus(loserEco.lossStreak, config));
  loserEco.lossStreak += 1;
}

export function resetHalfEconomy(eco: EconomyState, config: MatchConfig = DEFAULT_MATCH_CONFIG): void {
  eco.money = config.startMoney;
  eco.lossStreak = 1;
}

export interface MatchState {
  phase: MatchPhase;
  round: number;
  half: 1 | 2;
  alphaScore: number;
  bravoScore: number;
  alphaEco: EconomyState;
  bravoEco: EconomyState;
  timerSec: number;
  isOvertime: boolean;
}

export function createMatchState(config: MatchConfig = DEFAULT_MATCH_CONFIG): MatchState {
  const alphaEco: EconomyState = { side: 'alpha', money: config.startMoney, lossStreak: 1 };
  const bravoEco: EconomyState = { side: 'bravo', money: config.startMoney, lossStreak: 1 };
  return {
    phase: 'freeze',
    round: 1,
    half: 1,
    alphaScore: 0,
    bravoScore: 0,
    alphaEco,
    bravoEco,
    timerSec: config.freezeTimeSec,
    isOvertime: false,
  };
}

export function checkSideSwap(state: MatchState, config: MatchConfig = DEFAULT_MATCH_CONFIG): boolean {
  return state.round === config.roundsPerHalf + 1;
}

export function checkMatchWinner(state: MatchState, config: MatchConfig = DEFAULT_MATCH_CONFIG): MatchSide | null {
  if (state.alphaScore >= config.roundsToWin) return 'alpha';
  if (state.bravoScore >= config.roundsToWin) return 'bravo';
  return null;
}
