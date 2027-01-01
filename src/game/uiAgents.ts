export type UiAgentRole =
  | 'hud_performance'
  | 'touch_ergonomics'
  | 'hud_accessibility';

export interface UiReviewContext {
  viewportWidthPx: number;
  viewportHeightPx: number;
  devicePixelRatio: number;
  touchEnabled: boolean;
  hudUpdateHz: number;
  hudLayers: number;
  overlayLayers: number;
  touchTargetPx: readonly number[];
  hasSafeAreaInsets: boolean;
  hasPointerCleanup: boolean;
  hasAccessibleLabels: boolean;
  minContrastRatio: number;
  supportsReducedMotion: boolean;
}

export interface UiProposal {
  role: UiAgentRole;
  action: string;
  renderCostMs: number;
  confidence: number;
  reversible: boolean;
  rationale: string;
}

export interface UiAgent {
  role: UiAgentRole;
  readonly maxRenderCostMs: number;
  evaluate(context: UiReviewContext): UiProposal[];
}

export interface UiVerdict {
  approved: UiProposal[];
  rejected: UiProposal[];
  rejectedReasons: string[];
  renderCostMs: number;
}

export interface UiTribunalConfig {
  maxRenderCostMs: number;
  minConfidence: number;
  requireReversible: boolean;
}

export const DEFAULT_UI_TRIBUNAL_CONFIG: Readonly<UiTribunalConfig> = {
  maxRenderCostMs: 3,
  minConfidence: 0.72,
  requireReversible: true,
};

export function runUiTribunal(
  proposals: readonly UiProposal[],
  config: UiTribunalConfig = DEFAULT_UI_TRIBUNAL_CONFIG,
): UiVerdict {
  const approved: UiProposal[] = [];
  const rejected: UiProposal[] = [];
  const rejectedReasons: string[] = [];
  const seenActions = new Set<string>();
  let renderCostMs = 0;

  for (const proposal of [...proposals].sort((a, b) => b.confidence - a.confidence)) {
    const actionKey = `${proposal.role}/${proposal.action}`;
    if (seenActions.has(actionKey)) continue;
    seenActions.add(actionKey);

    if (proposal.confidence < config.minConfidence) {
      rejected.push(proposal);
      rejectedReasons.push(`${actionKey}: confidence < ${config.minConfidence}`);
      continue;
    }
    if (config.requireReversible && !proposal.reversible) {
      rejected.push(proposal);
      rejectedReasons.push(`${actionKey}: not reversible`);
      continue;
    }
    if (renderCostMs + proposal.renderCostMs > config.maxRenderCostMs) {
      rejected.push(proposal);
      rejectedReasons.push(`${actionKey}: render budget exceeded`);
      continue;
    }

    approved.push(proposal);
    renderCostMs += proposal.renderCostMs;
  }

  return { approved, rejected, rejectedReasons, renderCostMs };
}

export class HudPerformanceAgent implements UiAgent {
  readonly role = 'hud_performance' as const;
  readonly maxRenderCostMs = 1.2;

  evaluate(context: UiReviewContext): UiProposal[] {
    const proposals: UiProposal[] = [];

    if (context.hudUpdateHz > 30) {
      proposals.push({
        role: this.role,
        action: 'split_hot_hud_layers',
        renderCostMs: 0.4,
        confidence: 0.94,
        reversible: true,
        rationale: `HUD updates at ${context.hudUpdateHz}Hz; split static chrome from high-frequency crosshair/ammo layers.`,
      });
    }

    if (context.overlayLayers > 3) {
      proposals.push({
        role: this.role,
        action: 'flatten_hud_layers',
        renderCostMs: 0.5,
        confidence: 0.88,
        reversible: true,
        rationale: `${context.overlayLayers} overlay layers can force composite and paint work on mobile; flatten to one visual layer.`,
      });
    }

    if (context.devicePixelRatio > 2) {
      proposals.push({
        role: this.role,
        action: 'cap_hud_raster_ratio',
        renderCostMs: 0.3,
        confidence: 0.8,
        reversible: true,
        rationale: `Cap HUD rasterization near ${Math.min(context.devicePixelRatio, 2).toFixed(1)}x to avoid oversized layer memory.`,
      });
    }

    return proposals;
  }
}

export class TouchErgonomicsAgent implements UiAgent {
  readonly role = 'touch_ergonomics' as const;
  readonly maxRenderCostMs = 1;

  evaluate(context: UiReviewContext): UiProposal[] {
    const proposals: UiProposal[] = [];
    const smallestTarget = Math.min(48, ...context.touchTargetPx);

    if (context.touchEnabled && smallestTarget < 44) {
      proposals.push({
        role: this.role,
        action: 'expand_touch_targets',
        renderCostMs: 0.35,
        confidence: 0.97,
        reversible: true,
        rationale: `Smallest active target is ${smallestTarget}px; increase hit areas to at least 44px without enlarging icons.`,
      });
    }

    if (context.touchEnabled && !context.hasSafeAreaInsets) {
      proposals.push({
        role: this.role,
        action: 'apply_safe_area_insets',
        renderCostMs: 0.25,
        confidence: 0.95,
        reversible: true,
        rationale: 'Anchor the action cluster and movement stick away from notches and browser gesture areas.',
      });
    }

    if (context.touchEnabled && !context.hasPointerCleanup) {
      proposals.push({
        role: this.role,
        action: 'release_held_touch_inputs',
        renderCostMs: 0.3,
        confidence: 0.96,
        reversible: true,
        rationale: 'Handle pointercancel, blur and visibilitychange so held movement, aim or fire cannot stick.',
      });
    }

    return proposals;
  }
}

export class HudAccessibilityAgent implements UiAgent {
  readonly role = 'hud_accessibility' as const;
  readonly maxRenderCostMs = 0.8;

  evaluate(context: UiReviewContext): UiProposal[] {
    const proposals: UiProposal[] = [];

    if (context.minContrastRatio < 4.5) {
      proposals.push({
        role: this.role,
        action: 'raise_hud_contrast',
        renderCostMs: 0.3,
        confidence: 0.92,
        reversible: true,
        rationale: `Contrast ${context.minContrastRatio}:1 is below WCAG AA text contrast; raise secondary HUD text contrast.`,
      });
    }

    if (!context.hasAccessibleLabels) {
      proposals.push({
        role: this.role,
        action: 'add_accessible_labels',
        renderCostMs: 0.25,
        confidence: 0.93,
        reversible: true,
        rationale: 'Touch controls need stable accessible names independent of visual abbreviations.',
      });
    }

    if (!context.supportsReducedMotion) {
      proposals.push({
        role: this.role,
        action: 'respect_reduced_motion',
        renderCostMs: 0.25,
        confidence: 0.9,
        reversible: true,
        rationale: 'Route decorative HUD motion through existing comfort and reduced-motion preferences.',
      });
    }

    return proposals;
  }
}

export function createDefaultUiAgents(): UiAgent[] {
  return [
    new HudPerformanceAgent(),
    new TouchErgonomicsAgent(),
    new HudAccessibilityAgent(),
  ];
}

export function runAllUiAgents(
  agents: readonly UiAgent[],
  context: UiReviewContext,
  config: UiTribunalConfig = DEFAULT_UI_TRIBUNAL_CONFIG,
): UiVerdict {
  return runUiTribunal(agents.flatMap((agent) => agent.evaluate(context)), config);
}
