import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  auditViewModelAgents,
  getViewModelPose,
  getViewModelProfile,
  getViewModelRenderFov,
  VIEWMODEL_PROFILES,
} from './viewmodel';
import { WEAPON_ORDER } from './weapons';

describe('viewmodel agents', () => {
  it('has a dedicated CoD Mobile-style profile for every weapon', () => {
    assert.deepEqual(Object.keys(VIEWMODEL_PROFILES), WEAPON_ORDER);
    assert.deepEqual(auditViewModelAgents(), []);
  });

  it('keeps hip fire readable without blocking the center', () => {
    const pose = getViewModelPose('mk18-blackout', 0);
    assert.ok(pose.position[0] > 0.1);
    assert.ok(pose.position[1] < -0.1);
  });

  it('aligns ADS closer to the eye and turns the pose neutral', () => {
    const profile = getViewModelProfile('mk18-blackout');
    const pose = getViewModelPose('mk18-blackout', 1);
    assert.equal(pose.position[0], 0);
    assert.ok(pose.position[2] > profile.hip.position[2]);
    assert.ok(pose.rotation.every((value) => value === 0));
  });

  it('uses per-class FOV without breaking projection bounds', () => {
    assert.equal(getViewModelRenderFov('mp5-tactical', 0), 54);
    assert.equal(getViewModelRenderFov('l96-ghost', 1), 36);
    assert.ok(getViewModelRenderFov('l96-ghost', 1) < getViewModelRenderFov('mp5-tactical', 1));
  });

  it('compensates portrait screens by pulling the hip pose toward center', () => {
    const landscape = getViewModelPose('mk18-blackout', 0, 1.777);
    const portrait = getViewModelPose('mk18-blackout', 0, 0.5625);
    assert.ok(portrait.position[0] < landscape.position[0]);
    assert.ok(portrait.position[1] < landscape.position[1]);
  });
});
