import http from 'http';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  MAX_PLAYERS,
  MATCH_TIME_LIMIT_SEC,
  assignTeam,
  matchWinner,
  createScoreEntry,
  type ScoreEntry,
  type PlayerNetState,
  type ServerMessage,
  type ServerMessageType,
} from '../src/game/multiplayer';
import { createDefaultAgents, runAllAgents, DEFAULT_TRIBUNAL_CONFIG } from '../src/game/agents';
import { isMovementTransitionValid, SERVER_TICK_SEC } from './movement';

export const FIXED_TICK_RATE_HZ = 30;
export const FIXED_TICK_INTERVAL_MS = Math.round(1000 / FIXED_TICK_RATE_HZ);

export interface MultiplayerServer {
  server: http.Server;
  wss: WebSocketServer;
  close: () => Promise<void>;
}

interface ClientSession {
  ws: WebSocket;
  playerId: string;
  name: string;
  team: 'alpha' | 'bravo';
  lastSeenTick: number;
}

export function createMultiplayerServer(): MultiplayerServer {
  const app = express();
  app.use(express.static('dist'));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });
  const sessions = new Map<WebSocket, ClientSession>();
  const scores = new Map<string, ScoreEntry>();
  const latestStates = new Map<string, PlayerNetState>();
  const playerSockets = new Map<string, WebSocket>();
  const broadcastStates = new Map<string, string>();
  let matchTick = 0;
  let matchStartSec = Date.now() / 1000;

  const agents = createDefaultAgents();
  let currentTickRateHz = 30;
  let interpolationBufferMs = 100;
  let clientPredictionEnabled = false;
  let lagCompensationEnabled = false;

  function runTribunalTick(playerCount: number): void {
    const verdict = runAllAgents(agents, {
      tick: matchTick,
      playerCount,
      avgRttMs: 40,
      packetLossPct: 2,
      currentBandwidthPerTick: playerCount * 48 + 200,
    }, DEFAULT_TRIBUNAL_CONFIG);

    for (const proposal of verdict.approved) {
      if (proposal.action === 'reduce_tick_rate') currentTickRateHz = 20;
      if (proposal.action === 'client_side_prediction') clientPredictionEnabled = true;
      if (proposal.action === 'lag_compensation_rewind') lagCompensationEnabled = true;
      if (proposal.action === 'increase_interpolation_buffer') interpolationBufferMs = 150;
    }
  }

  function broadcast(msg: ServerMessage, exclude?: WebSocket): void {
    const data = JSON.stringify(msg);
    for (const [ws] of sessions) {
      if (ws === exclude || ws.readyState !== WebSocket.OPEN) continue;
      ws.send(data);
    }
  }

  function sendTo(ws: WebSocket, msg: ServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  wss.on('connection', (ws: WebSocket) => {
    if (sessions.size >= MAX_PLAYERS) {
      ws.send(JSON.stringify({ type: 'join_ack', payload: { rejected: 'server_full' }, tick: matchTick }));
      ws.close();
      return;
    }

    ws.on('message', (raw: string) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (msg.type === 'join') {
        const payload = msg.payload as { name: string };
        const team = assignTeam(Array.from(scores.values()));
        const playerId = `player_${Math.random().toString(36).slice(2, 9)}`;
        sessions.set(ws, { ws, playerId, name: payload.name || 'Operador', team, lastSeenTick: matchTick });
        playerSockets.set(playerId, ws);
        scores.set(playerId, createScoreEntry(playerId, payload.name || 'Operador', team));
        sendTo(ws, { type: 'join_ack', payload: { playerId, team }, tick: matchTick });
        broadcast({ type: 'player_joined', payload: { playerId, name: payload.name, team }, tick: matchTick }, ws);
        return;
      }

      const session = sessions.get(ws);
      if (!session) return;
      session.lastSeenTick = matchTick;

      switch (msg.type as ServerMessageType) {
        case 'state': {
          const state = msg.payload as PlayerNetState;
          if (state.id !== session.playerId) break;
          if (isMovementTransitionValid(latestStates.get(session.playerId), state, SERVER_TICK_SEC)) {
            latestStates.set(session.playerId, state);
          }
          break;
        }
        case 'shot': {
          broadcast({ type: 'shot', payload: msg.payload, tick: matchTick }, ws);
          break;
        }
        case 'damage': {
          const dmg = msg.payload as { targetId: string; damage: number; isHeadshot: boolean };
          broadcast({ type: 'damage', payload: dmg, tick: matchTick });
          break;
        }
        case 'kill': {
          const kill = msg.payload as { killerId: string; victimId: string; weapon: string; isHeadshot: boolean };
          const killerScore = scores.get(kill.killerId);
          const victimScore = scores.get(kill.victimId);
          if (killerScore) killerScore.kills += 1;
          if (victimScore) victimScore.deaths += 1;
          broadcast({ type: 'kill', payload: kill, tick: matchTick });
          const winner = matchWinner(Array.from(scores.values()));
          if (winner) {
            broadcast({ type: 'score', payload: { winner, scores: Array.from(scores.values()) }, tick: matchTick });
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      const session = sessions.get(ws);
      if (session) {
        scores.delete(session.playerId);
        latestStates.delete(session.playerId);
        broadcastStates.delete(session.playerId);
        playerSockets.delete(session.playerId);
        broadcast({ type: 'player_left', payload: { playerId: session.playerId }, tick: matchTick });
        sessions.delete(ws);
      }
    });
  });

  const fixedTickTimer = setInterval(() => {
    matchTick++;
    for (const [playerId, state] of latestStates) {
      const serialized = JSON.stringify(state);
      if (broadcastStates.get(playerId) === serialized) continue;
      broadcastStates.set(playerId, serialized);
      broadcast({ type: 'state', payload: state, tick: matchTick }, playerSockets.get(playerId));
    }
  }, FIXED_TICK_INTERVAL_MS);

  const matchTimer = setInterval(() => {
    const elapsed = Date.now() / 1000 - matchStartSec;
    if (elapsed >= MATCH_TIME_LIMIT_SEC) {
      const winner = matchWinner(Array.from(scores.values()));
      broadcast({ type: 'score', payload: { winner, scores: Array.from(scores.values()) }, tick: matchTick });
      matchStartSec = Date.now() / 1000;
      for (const score of scores.values()) {
        score.kills = 0;
        score.deaths = 0;
        score.score = 0;
      }
    }
    broadcast({ type: 'state', payload: { matchTimeSec: Math.round(MATCH_TIME_LIMIT_SEC - elapsed) }, tick: matchTick });
  }, 10000);

  const tribunalTimer = setInterval(() => {
    runTribunalTick(sessions.size);
    broadcast({
      type: 'state',
      payload: {
        tickRateHz: currentTickRateHz,
        interpolationBufferMs,
        clientPredictionEnabled,
        lagCompensationEnabled,
      },
      tick: matchTick,
    });
  }, 2000);

  return {
    server,
    wss,
    close: () => new Promise((resolve, reject) => {
      clearInterval(fixedTickTimer);
      clearInterval(matchTimer);
      clearInterval(tribunalTimer);
      server.close((error) => (error ? reject(error) : resolve()));
    }),
  };
}
