/**
 * Multi-Agent Architecture for Project Blackout Multiplayer
 *
 * Each agent owns a distinct concern of the multiplayer gameplay loop.
 * The Tribunal evaluates competing proposals from agents and picks winners
 * based on measurable evidence (latency, bandwidth, CPU cost, anti-cheat).
 */

export type AgentRole =
  | 'movement_sync'
  | 'combat_authority'
  | 'interpolation'
  | 'anti_cheat'
  | 'session_orchestrator'
  | 'performance_monitor';

export interface AgentProposal {
  role: AgentRole;
  action: string;
  /** Estimated network cost per tick in bytes */
  networkCostBytes: number;
  /** Estimated CPU cost per tick in microseconds */
  cpuCostUsec: number;
  /** Confidence 0..1 in the correctness of this approach */
  confidence: number;
  /** Reversible? (false = destructive/schema-breaking) */
  reversible: boolean;
  rationale: string;
}

export interface Agent {
  role: AgentRole;
  readonly maxNetworkCostBytes: number;
  readonly maxCpuCostUsec: number;
  evaluate(context: AgentContext): AgentProposal[];
}

export interface AgentContext {
  tick: number;
  playerCount: number;
  avgRttMs: number;
  packetLossPct: number;
  currentBandwidthPerTick: number;
}

export interface TribunalVerdict {
  approved: AgentProposal[];
  rejected: AgentProposal[];
  rejectedReasons: string[];
}

export interface TribunalConfig {
  maxBandwidthPerTickBytes: number;
  maxCpuPerTickUsec: number;
  minConfidence: number;
  requireReversible: boolean;
}

export const DEFAULT_TRIBUNAL_CONFIG: Readonly<TribunalConfig> = {
  maxBandwidthPerTickBytes: 12800,
  maxCpuPerTickUsec: 8000,
  minConfidence: 0.6,
  requireReversible: true,
};

export function runTribunal(
  proposals: readonly AgentProposal[],
  config: TribunalConfig = DEFAULT_TRIBUNAL_CONFIG,
): TribunalVerdict {
  const approved: AgentProposal[] = [];
  const rejected: AgentProposal[] = [];
  const reasons: string[] = [];
  let totalBandwidth = 0;
  let totalCpu = 0;

  const sorted = [...proposals].sort((a, b) => b.confidence - a.confidence);

  for (const p of sorted) {
    if (p.confidence < config.minConfidence) {
      rejected.push(p);
      reasons.push(`${p.role}/${p.action}: confidence ${p.confidence.toFixed(2)} < ${config.minConfidence}`);
      continue;
    }
    if (config.requireReversible && !p.reversible) {
      rejected.push(p);
      reasons.push(`${p.role}/${p.action}: not reversible`);
      continue;
    }
    if (totalBandwidth + p.networkCostBytes > config.maxBandwidthPerTickBytes) {
      rejected.push(p);
      reasons.push(`${p.role}/${p.action}: would exceed bandwidth budget (${totalBandwidth + p.networkCostBytes} > ${config.maxBandwidthPerTickBytes})`);
      continue;
    }
    if (totalCpu + p.cpuCostUsec > config.maxCpuPerTickUsec) {
      rejected.push(p);
      reasons.push(`${p.role}/${p.action}: would exceed CPU budget (${totalCpu + p.cpuCostUsec} > ${config.maxCpuPerTickUsec})`);
      continue;
    }
    approved.push(p);
    totalBandwidth += p.networkCostBytes;
    totalCpu += p.cpuCostUsec;
  }

  return { approved, rejected, rejectedReasons: reasons };
}

// --- Concrete Agent Implementations ---

export class MovementSyncAgent implements Agent {
  readonly role: AgentRole = 'movement_sync';
  readonly maxNetworkCostBytes = 2000;
  readonly maxCpuCostUsec = 1200;

  evaluate(ctx: AgentContext): AgentProposal[] {
    const proposals: AgentProposal[] = [];
    const perPlayerBytes = 48;

    if (ctx.packetLossPct > 5) {
      proposals.push({
        role: 'movement_sync',
        action: 'increase_interpolation_buffer',
        networkCostBytes: 0,
        cpuCostUsec: 200,
        confidence: 0.9,
        reversible: true,
        rationale: `Packet loss ${ctx.packetLossPct}% > 5% — increase interpolation buffer to smooth jerky movement`,
      });
    }

    proposals.push({
      role: 'movement_sync',
      action: 'send_position_delta',
      networkCostBytes: perPlayerBytes * ctx.playerCount,
      cpuCostUsec: 50 * ctx.playerCount,
      confidence: 0.95,
      reversible: true,
      rationale: 'Delta-compressed position updates (x,y,z,yaw,pitch as int16 each = 10 bytes + 6 byte header)',
    });

    if (ctx.avgRttMs > 80) {
      proposals.push({
        role: 'movement_sync',
        action: 'client_side_prediction',
        networkCostBytes: 0,
        cpuCostUsec: 300,
        confidence: 0.88,
        reversible: true,
        rationale: `RTT ${ctx.avgRttMs}ms > 80ms — enable client-side prediction to hide latency`,
      });
    }

    return proposals;
  }
}

export class CombatAuthorityAgent implements Agent {
  readonly role: AgentRole = 'combat_authority';
  readonly maxNetworkCostBytes = 3000;
  readonly maxCpuCostUsec = 2000;

  evaluate(ctx: AgentContext): AgentProposal[] {
    const proposals: AgentProposal[] = [];

    proposals.push({
      role: 'combat_authority',
      action: 'server_side_hit_validation',
      networkCostBytes: 0,
      cpuCostUsec: 800,
      confidence: 0.97,
      reversible: true,
      rationale: 'Server validates every shot against authoritative state — anti-cheat boundary',
    });

    if (ctx.avgRttMs > 50) {
      proposals.push({
        role: 'combat_authority',
        action: 'lag_compensation_rewind',
        networkCostBytes: 64,
        cpuCostUsec: 1500,
        confidence: 0.92,
        reversible: true,
        rationale: `RTT ${ctx.avgRttMs}ms — rewind server state to what shooter saw when they fired`,
      });
    }

    return proposals;
  }
}

export class AntiCheatAgent implements Agent {
  readonly role: AgentRole = 'anti_cheat';
  readonly maxNetworkCostBytes = 200;
  readonly maxCpuCostUsec = 1000;

  evaluate(ctx: AgentContext): AgentProposal[] {
    return [
      {
        role: 'anti_cheat',
        action: 'validate_player_speed',
        networkCostBytes: 0,
        cpuCostUsec: 100 * ctx.playerCount,
        confidence: 0.99,
        reversible: true,
        rationale: 'Reject position updates that exceed max sprint speed — catches speed hacks',
      },
      {
        role: 'anti_cheat',
        action: 'rate_limit_messages',
        networkCostBytes: 0,
        cpuCostUsec: 200,
        confidence: 0.98,
        reversible: true,
        rationale: 'Cap messages per second per connection to prevent spam DoS',
      },
    ];
  }
}

export class PerformanceMonitorAgent implements Agent {
  readonly role: AgentRole = 'performance_monitor';
  readonly maxNetworkCostBytes = 100;
  readonly maxCpuCostUsec = 300;

  evaluate(ctx: AgentContext): AgentProposal[] {
    const proposals: AgentProposal[] = [];

    if (ctx.currentBandwidthPerTick > 10000) {
      proposals.push({
        role: 'performance_monitor',
        action: 'reduce_tick_rate',
        networkCostBytes: -2000,
        cpuCostUsec: -1000,
        confidence: 0.85,
        reversible: true,
        rationale: `Bandwidth ${ctx.currentBandwidthPerTick}B/tick > 10KB — drop from 30Hz to 20Hz`,
      });
    }

    return proposals;
  }
}

export class InterpolationAgent implements Agent {
  readonly role: AgentRole = 'interpolation';
  readonly maxNetworkCostBytes = 0;
  readonly maxCpuCostUsec = 500;

  evaluate(ctx: AgentContext): AgentProposal[] {
    return [
      {
        role: 'interpolation',
        action: 'entity_interpolation_100ms',
        networkCostBytes: 0,
        cpuCostUsec: 100 * ctx.playerCount,
        confidence: 0.94,
        reversible: true,
        rationale: 'Render remote entities 100ms in the past, lerping between two most recent snapshots',
      },
    ];
  }
}

export function createDefaultAgents(): Agent[] {
  return [
    new MovementSyncAgent(),
    new CombatAuthorityAgent(),
    new AntiCheatAgent(),
    new PerformanceMonitorAgent(),
    new InterpolationAgent(),
  ];
}

export function runAllAgents(
  agents: readonly Agent[],
  ctx: AgentContext,
  config: TribunalConfig = DEFAULT_TRIBUNAL_CONFIG,
): TribunalVerdict {
  const proposals = agents.flatMap((a) => a.evaluate(ctx));
  return runTribunal(proposals, config);
}
