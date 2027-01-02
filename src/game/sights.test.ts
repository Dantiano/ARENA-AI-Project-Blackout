import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createSightReticle, resetSightCaches } from './sights';

test('sight reticles use flat transparent planes instead of 3D geometry', () => {
  resetSightCaches();
  const reticle = createSightReticle('holo', 0.026, 0, 0, -0.035);
  const material = reticle.material as THREE.MeshBasicMaterial;
  assert.equal(reticle.geometry.type, 'PlaneGeometry');
  assert.equal(material.transparent, true);
  assert.equal(material.depthWrite, false);
  assert.equal(reticle.renderOrder > 0, true);
});

test('sight reticle materials are cached per reticle kind', () => {
  resetSightCaches();
  const first = createSightReticle('reflex', 0.020, 0, 0, 0);
  const second = createSightReticle('reflex', 0.020, 0, 0, 0);
  assert.equal(first.material, second.material);
  resetSightCaches();
});
