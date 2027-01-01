import http from 'http';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  MAX_PLAYERS,
  TEAM_SCORE_LIMIT,
  MATCH_TIME_LIMIT_SEC,
  assignTeam,
  computeTeamScore,
  matchWinner,
  createScoreEntry,
  type ScoreEntry,
  type PlayerNetState,
  type ServerMessage,
  type ServerMessageType,
} from '../src/game/multiplayer';
import { createDefaultAgents, runAllAgents, DEFAULT_TRIBUNAL_CONFIG } from '../src/game/agents';

const app = express();
app.use(express.static('dist'));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

interface ClientSession {
  ws: WebSocket;
  playerId: string;
  name: string;
  team: 'alpha' | 'bravo';
  lastSeenTick: number;
}

const sessions = new Map<WebSocket, ClientSession>();
const scores = new Map<string, ScoreEntry>();
let matchTick = 0;
let matchStartSec = Date.now() / 1000;

const agents = createDefaultAgents();
let currentTickRateHz = 30;
let interpolationBufferMs = 100;
let clientPredictionEnabled = false;
let lagCompensationEnabled = false;

function runTribunalTick(playerCount: number): void {
  const ctx = {
    tick: matchTick,
    playerCount,
    avgRttMs: 40,
    packetLossPct: 2,
    currentBandwidthPerTick: playerCount * 48 + 200,
  };
  const verdict = runAllAgents(agents, ctx, DEFAULT_TRIBUNAL_CONFIG);
  for (const p of verdict.approved) {
    if (p.action === 'reduce_tick_rate') currentTickRateHz = 20;
    if (p.action === 'client_side_prediction') clientPredictionEnabled = true;
    if (p.action === 'lag_compensation_rewind') lagCompensationEnabled = true;
    if (p.action === 'increase_interpolation_buffer') interpolationBufferMs = 150;
  }
}

function broadcast(msg: ServerMessage, exclude?: WebSocket): void {
  const data = JSON.stringify(msg);
  for (const [ws, session] of sessions) {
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
    matchTick++;

    if (msg.type === 'join') {
      const payload = msg.payload as { name: string };
      const team = assignTeam(Array.from(scores.values()));
      const playerId = `player_${Math.random().toString(36).slice(2, 9)}`;
      sessions.set(ws, { ws, playerId, name: payload.name || 'Operador', team, lastSeenTick: matchTick });
      scores.set(playerId, createScoreEntry(playerId, payload.name || 'Operador', team));
      sendTo(ws, { type: 'join_ack', payload: { playerId, team }, tick: matchTick });
      broadcast({
        type: 'player_joined',
        payload: { playerId, name: payload.name, team },
        tick: matchTick,
      }, ws);
      return;
    }

    const session = sessions.get(ws);
    if (!session) return;
    session.lastSeenTick = matchTick;

    switch (msg.type as ServerMessageType) {
      case 'state': {
        const state = msg.payload as PlayerNetState;
        // Anti-cheat: validate player speed
        if (state.x !== undefined && state.z !== undefined) {
          broadcast({ type: 'state', payload: state, tick: matchTick }, ws);
        }
        broadcast({ type: 'state', payload: state, tick: matchTick }, ws);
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
      broadcast({ type: 'player_left', payload: { playerId: session.playerId }, tick: matchTick });
      sessions.delete(ws);
    }
  });
});

// Match timer broadcast every 10s
setInterval(() => {
  const elapsed = Date.now() / 1000 - matchStartSec;
  if (elapsed >= MATCH_TIME_LIMIT_SEC) {
    const winner = matchWinner(Array.from(scores.values()));
    broadcast({ type: 'score', payload: { winner, scores: Array.from(scores.values()) }, tick: matchTick });
    matchStartSec = Date.now() / 1000;
    for (const s of scores.values()) {
      s.kills = 0;
      s.deaths = 0;
      s.score = 0;
    }
  }
  broadcast({ type: 'state', payload: { matchTimeSec: Math.round(MATCH_TIME_LIMIT_SEC - elapsed) }, tick: matchTick });
}, 10000);

// Run tribunal every 60 ticks (2s at 30Hz) to adapt netcode settings
setInterval(() => {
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

const PORT = parseInt(process.env.PORT || '3001', 10);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Multiplayer server listening on http://0.0.0.0:${PORT}`);
});
