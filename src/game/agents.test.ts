import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultAgents,
  runAllAgents,
  runTribunal,
  DEFAULT_TRIBUNAL_CONFIG,
  type AgentProposal,
} from './agents';

test('tribunal approves high-confidence reversible proposals within budget', () => {
  const proposals: AgentProposal[] = [
    {
      role: 'movement_sync',
      action: 'send_position_delta',
      networkCostBytes: 500,
      cpuCostUsec: 300,
      confidence: 0.95,
      reversible: true,
      rationale: 'Standard delta',
    },
  ];
  const v = runTribunal(proposals);
  assert.equal(v.approved.length, 1);
  assert.equal(v.rejected.length, 0);
});

test('tribunal rejects proposals below confidence threshold', () => {
  const proposals: AgentProposal[] = [
    {
      role: 'movement_sync',
      action: 'risky_change',
      networkCostBytes: 100,
      cpuCostUsec: 50,
      confidence: 0.3,
      reversible: true,
      rationale: 'Low confidence',
    },
  ];
  const v = runTribunal(proposals);
  assert.equal(v.approved.length, 0);
  assert.equal(v.rejected.length, 1);
  assert.ok(v.rejectedReasons[0].includes('confidence'));
});

test('tribunal rejects non-reversible proposals when requireReversible is true', () => {
  const proposals: AgentProposal[] = [
    {
      role: 'anti_cheat',
      action: 'ban_all_players',
      networkCostBytes: 0,
      cpuCostUsec: 10,
      confidence: 0.99,
      reversible: false,
      rationale: 'Destructive',
    },
  ];
  const v = runTribunal(proposals);
  assert.equal(v.approved.length, 0);
  assert.ok(v.rejectedReasons[0].includes('not reversible'));
});

test('tribunal enforces bandwidth budget across multiple approvals', () => {
  const expensive: AgentProposal[] = [
    {
      role: 'movement_sync',
      action: 'send_all_states_full',
      networkCostBytes: 9000,
      cpuCostUsec: 500,
      confidence: 0.9,
      reversible: true,
      rationale: 'Big payload 1',
    },
    {
      role: 'combat_authority',
      action: 'send_full_history',
      networkCostBytes: 9000,
      cpuCostUsec: 500,
      confidence: 0.9,
      reversible: true,
      rationale: 'Big payload 2 (would exceed 12800 budget)',
    },
  ];
  const v = runTribunal(expensive);
  assert.equal(v.approved.length, 1);
  assert.equal(v.rejected.length, 1);
  assert.ok(v.rejectedReasons[0].includes('bandwidth'));
});

test('all agents produce proposals under normal conditions', () => {
  const agents = createDefaultAgents();
  const v = runAllAgents(agents, {
    tick: 100,
    playerCount: 4,
    avgRttMs: 40,
    packetLossPct: 1,
    currentBandwidthPerTick: 2000,
  });
  assert.ok(v.approved.length >= 3, `Expected at least 3 approved, got ${v.approved.length}`);
  assert.equal(v.rejected.length, 0, `Expected 0 rejected under normal conditions, got ${v.rejected.length}`);
});

test('high packet loss triggers interpolation buffer increase', () => {
  const agents = createDefaultAgents();
  const v = runAllAgents(agents, {
    tick: 100,
    playerCount: 4,
    avgRttMs: 40,
    packetLossPct: 8,
    currentBandwidthPerTick: 2000,
  });
  const actions = v.approved.map((p) => p.action);
  assert.ok(actions.includes('increase_interpolation_buffer'));
});

test('high RTT triggers client-side prediction and lag compensation', () => {
  const agents = createDefaultAgents();
  const v = runAllAgents(agents, {
    tick: 100,
    playerCount: 4,
    avgRttMs: 120,
    packetLossPct: 1,
    currentBandwidthPerTick: 2000,
  });
  const actions = v.approved.map((p) => p.action);
  assert.ok(actions.includes('client_side_prediction'));
  assert.ok(actions.includes('lag_compensation_rewind'));
});

test('default tribunal config has sensible values', () => {
  assert.ok(DEFAULT_TRIBUNAL_CONFIG.maxBandwidthPerTickBytes > 0);
  assert.ok(DEFAULT_TRIBUNAL_CONFIG.maxCpuPerTickUsec > 0);
  assert.ok(DEFAULT_TRIBUNAL_CONFIG.minConfidence > 0 && DEFAULT_TRIBUNAL_CONFIG.minConfidence < 1);
  assert.equal(DEFAULT_TRIBUNAL_CONFIG.requireReversible, true);
});
