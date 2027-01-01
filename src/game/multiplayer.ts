import type { WeaponId } from './types';

export type TeamId = 'alpha' | 'bravo';

export interface PlayerNetState {
  id: string;
  name: string;
  team: TeamId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  hp: number;
  weapon: WeaponId;
  firing: boolean;
  sliding: boolean;
  sprinting: boolean;
}

export interface NetShot {
  playerId: string;
  originX: number;
  originY: number;
  originZ: number;
  dirX: number;
  dirY: number;
  dirZ: number;
  weapon: WeaponId;
}

export interface NetDamageEvent {
  targetId: string;
  damage: number;
  isHeadshot: boolean;
  attackerId: string;
}

export type ServerMessageType =
  | 'join'
  | 'join_ack'
  | 'player_joined'
  | 'player_left'
  | 'state'
  | 'shot'
  | 'damage'
  | 'kill'
  | 'score';

export interface ServerMessage {
  type: ServerMessageType;
  payload: unknown;
  tick: number;
}

export interface ScoreEntry {
  playerId: string;
  name: string;
  team: TeamId;
  kills: number;
  deaths: number;
  score: number;
}

export const TEAM_SCORE_LIMIT = 50;
export const MATCH_TIME_LIMIT_SEC = 300;
export const MAX_PLAYERS = 10;

export function createScoreEntry(playerId: string, name: string, team: TeamId): ScoreEntry {
  return { playerId, name, team, kills: 0, deaths: 0, score: 0 };
}

export function computeTeamScore(entries: readonly ScoreEntry[]): { alpha: number; bravo: number } {
  let alpha = 0;
  let bravo = 0;
  for (const e of entries) {
    if (e.team === 'alpha') alpha += e.kills;
    else bravo += e.kills;
  }
  return { alpha, bravo };
}

export function matchWinner(entries: readonly ScoreEntry[]): TeamId | null {
  const score = computeTeamScore(entries);
  if (score.alpha >= TEAM_SCORE_LIMIT && score.alpha > score.bravo) return 'alpha';
  if (score.bravo >= TEAM_SCORE_LIMIT && score.bravo > score.alpha) return 'bravo';
  return null;
}

export function assignTeam(existing: readonly ScoreEntry[]): TeamId {
  const alphaCount = existing.filter((e) => e.team === 'alpha').length;
  const bravoCount = existing.filter((e) => e.team === 'bravo').length;
  return alphaCount <= bravoCount ? 'alpha' : 'bravo';
}
