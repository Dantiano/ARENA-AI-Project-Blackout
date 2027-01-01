import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignTeam,
  computeTeamScore,
  createScoreEntry,
  matchWinner,
  TEAM_SCORE_LIMIT,
  MAX_PLAYERS,
  type ScoreEntry,
} from './multiplayer';

test('assignTeam balances alpha and bravo player counts', () => {
  const existing: ScoreEntry[] = [];
  assert.equal(assignTeam(existing), 'alpha');
  const withOneAlpha = [createScoreEntry('p1', 'P1', 'alpha')];
  assert.equal(assignTeam(withOneAlpha), 'bravo');
  const balanced = [
    createScoreEntry('p1', 'P1', 'alpha'),
    createScoreEntry('p2', 'P2', 'bravo'),
  ];
  assert.equal(assignTeam(balanced), 'alpha');
});

test('computeTeamScore sums kills per team', () => {
  const entries = [
    { ...createScoreEntry('a', 'A', 'alpha'), kills: 5 },
    { ...createScoreEntry('b', 'B', 'bravo'), kills: 3 },
    { ...createScoreEntry('c', 'C', 'alpha'), kills: 2 },
  ];
  const score = computeTeamScore(entries);
  assert.equal(score.alpha, 7);
  assert.equal(score.bravo, 3);
});

test('matchWinner returns team that reaches score limit', () => {
  const alphaWins = [
    { ...createScoreEntry('a', 'A', 'alpha'), kills: TEAM_SCORE_LIMIT },
    { ...createScoreEntry('b', 'B', 'bravo'), kills: 3 },
  ];
  assert.equal(matchWinner(alphaWins), 'alpha');
  const none = [
    createScoreEntry('a', 'A', 'alpha'),
    createScoreEntry('b', 'B', 'bravo'),
  ];
  assert.equal(matchWinner(none), null);
});

test('constants are sensible', () => {
  assert.ok(TEAM_SCORE_LIMIT > 0);
  assert.ok(MAX_PLAYERS >= 2);
});
