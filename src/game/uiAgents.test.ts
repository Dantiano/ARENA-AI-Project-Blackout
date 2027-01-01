import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_UI_TRIBUNAL_CONFIG,
  TouchErgonomicsAgent,
  createDefaultUiAgents,
  runAllUiAgents,
  runUiTribunal,
  type UiProposal,
} from './uiAgents';

function context(overrides: Partial<Parameters<ReturnType<typeof createDefaultUiAgents>[number]['evaluate']>[0]> = {}) {
  return {
    viewportWidthPx: 915,
    viewportHeightPx: 412,
    devicePixelRatio: 2.6,
    touchEnabled: true,
    hudUpdateHz: 12,
    hudLayers: 3,
    overlayLayers: 2,
    touchTargetPx: [44, 48, 64],
    hasSafeAreaInsets: true,
    hasPointerCleanup: true,
    hasAccessibleLabels: true,
    minContrastRatio: 4.6,
    supportsReducedMotion: true,
    ...overrides,
  };
}

test('mobile UI tribunal enforces render budget and reversibility', () => {
  const proposals: UiProposal[] = [
    { role: 'hud_performance', action: 'split_hot_hud_layers', renderCostMs: 2, confidence: 0.95, reversible: true, rationale: 'ok' },
    { role: 'touch_ergonomics', action: 'expand_touch_targets', renderCostMs: 2, confidence: 0.96, reversible: true, rationale: 'over budget' },
    { role: 'hud_accessibility', action: 'destructive_rewrite', renderCostMs: 0.2, confidence: 0.99, reversible: false, rationale: 'blocked' },
  ];

  const verdict = runUiTribunal(proposals);
  assert.equal(verdict.approved.length, 1);
  assert.equal(verdict.rejected.length, 2);
  assert.equal(verdict.renderCostMs, 2);
  assert.ok(verdict.rejectedReasons.some((reason) => reason.includes('render budget')));
  assert.ok(verdict.rejectedReasons.some((reason) => reason.includes('not reversible')));
});

test('touch ergonomics agent finds unsafe targets and stuck-input risk', () => {
  const agent = new TouchErgonomicsAgent();
  const proposals = agent.evaluate(context({ touchTargetPx: [38, 52], hasSafeAreaInsets: false, hasPointerCleanup: false }));
  const actions = proposals.map((proposal) => proposal.action);

  assert.ok(actions.includes('expand_touch_targets'));
  assert.ok(actions.includes('apply_safe_area_insets'));
  assert.ok(actions.includes('release_held_touch_inputs'));
});

test('default UI agents produce no urgent findings on a healthy mobile HUD', () => {
  const verdict = runAllUiAgents(createDefaultUiAgents(), context({ devicePixelRatio: 2 }));
  assert.equal(verdict.approved.length, 0);
  assert.equal(verdict.renderCostMs, 0);
});

test('hot HUD and oversized raster trigger bounded performance proposals', () => {
  const verdict = runAllUiAgents(createDefaultUiAgents(), context({ hudUpdateHz: 45, overlayLayers: 5, devicePixelRatio: 3 }));
  const actions = verdict.approved.map((proposal) => proposal.action);

  assert.ok(actions.includes('split_hot_hud_layers'));
  assert.ok(actions.includes('flatten_hud_layers'));
  assert.ok(actions.includes('cap_hud_raster_ratio'));
  assert.ok(verdict.renderCostMs <= DEFAULT_UI_TRIBUNAL_CONFIG.maxRenderCostMs);
});
