import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { createMultiplayerServer } from './server';
import type { ServerMessage } from '../src/game/multiplayer';

function connect(url: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const timeout = setTimeout(() => reject(new Error('WebSocket connection timeout')), 1000);
    ws.once('open', () => {
      clearTimeout(timeout);
      resolve(ws);
    });
    ws.once('error', reject);
  });
}

function nextMessage(ws: WebSocket, type: string): Promise<ServerMessage> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Timed out waiting for ${type}`)), 1000);
    ws.on('message', function listener(raw: Buffer) {
      const message = JSON.parse(raw.toString()) as ServerMessage;
      if (message.type !== type) return;
      clearTimeout(timeout);
      ws.off('message', listener);
      resolve(message);
    });
  });
}

test('multiplayer server joins, relays one state, and cleans up sessions', async () => {
  const multiplayer = createMultiplayerServer();
  multiplayer.server.listen(0, '127.0.0.1');
  await once(multiplayer.server, 'listening');
  const address = multiplayer.server.address();
  assert(address && typeof address === 'object');

  const url = `ws://127.0.0.1:${address.port}`;
  const alpha = await connect(url);
  const bravo = await connect(url);

  alpha.send(JSON.stringify({ type: 'join', payload: { name: 'Alpha' } }));
  const alphaAck = await nextMessage(alpha, 'join_ack');
  const alphaPayload = alphaAck.payload as { playerId: string; team: 'alpha' };
  assert.match(alphaPayload.playerId, /^player_/);
  assert.equal(alphaPayload.team, 'alpha');

  bravo.send(JSON.stringify({ type: 'join', payload: { name: 'Bravo' } }));
  const bravoAck = await nextMessage(bravo, 'join_ack');
  const bravoPayload = bravoAck.payload as { playerId: string; team: 'bravo' };
  assert.equal(bravoPayload.team, 'bravo');

  await nextMessage(alpha, 'player_joined');
  const state = {
    id: alphaPayload.playerId,
    name: 'Alpha',
    team: alphaPayload.team,
    x: 2,
    y: 0,
    z: -4,
    yaw: 0,
    pitch: 0,
    hp: 100,
    weapon: 'mk18',
    firing: false,
    sliding: false,
    sprinting: true,
  };
  alpha.send(JSON.stringify({ type: 'state', payload: state }));
  const relayed = await nextMessage(bravo, 'state');
  assert.deepEqual(relayed.payload, state);

  alpha.close();
  const left = await nextMessage(bravo, 'player_left');
  assert.equal((left.payload as { playerId: string }).playerId, alphaPayload.playerId);

  bravo.close();
  await multiplayer.close();
});

test('server broadcasts latest player states on one fixed tick', async () => {
  const multiplayer = createMultiplayerServer();
  multiplayer.server.listen(0, '127.0.0.1');
  await once(multiplayer.server, 'listening');
  const address = multiplayer.server.address();
  assert(address && typeof address === 'object');
  const url = `ws://127.0.0.1:${address.port}`;

  const alpha = await connect(url);
  const bravo = await connect(url);
  alpha.send(JSON.stringify({ type: 'join', payload: { name: 'Alpha' } }));
  const alphaAck = await nextMessage(alpha, 'join_ack');
  const alphaPayload = alphaAck.payload as { playerId: string; team: 'alpha' };
  bravo.send(JSON.stringify({ type: 'join', payload: { name: 'Bravo' } }));
  const bravoAck = await nextMessage(bravo, 'join_ack');
  const bravoPayload = bravoAck.payload as { playerId: string; team: 'bravo' };
  await nextMessage(alpha, 'player_joined');

  const state = (id: string, team: 'alpha' | 'bravo', x: number) => ({
    id, name: id, team, x, y: 0, z: -4, yaw: 0, pitch: 0,
    hp: 100, weapon: 'mk18', firing: false, sliding: false, sprinting: true,
  });
  alpha.send(JSON.stringify({ type: 'state', payload: state(alphaPayload.playerId, 'alpha', 1) }));
  bravo.send(JSON.stringify({ type: 'state', payload: state(bravoPayload.playerId, 'bravo', 2) }));

  const [alphaState, bravoState] = await Promise.all([
    nextMessage(alpha, 'state'),
    nextMessage(bravo, 'state'),
  ]);
  assert.equal(alphaState.tick, bravoState.tick);
  assert.equal((alphaState.payload as { id: string }).id, bravoPayload.playerId);
  assert.equal((bravoState.payload as { id: string }).id, alphaPayload.playerId);

  alpha.close();
  bravo.close();
  await multiplayer.close();
});
