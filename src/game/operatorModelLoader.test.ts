import * as THREE from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getOperatorModelStats,
  normalizeOperatorModel,
} from './operatorModelLoader';

test('realistic operator body normalizes to game scale and ground plane', () => {
  const model = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2));
  body.position.set(0.3, 1, 0.4);
  model.add(body);

  normalizeOperatorModel(model, 1.8);
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());

  assert.ok(Math.abs(bounds.max.y - bounds.min.y - 1.8) < 0.001);
  assert.ok(Math.abs(bounds.min.y) < 0.001);
  assert.ok(Math.abs(center.x) < 0.001);
  assert.ok(Math.abs(center.z) < 0.001);
});

test('realistic operator body reports runtime geometry budget', () => {
  const model = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2));
  model.add(body);

  const stats = getOperatorModelStats(model);

  assert.equal(stats.meshes, 1);
  assert.equal(stats.triangles, 12);
  assert.equal(stats.vertices, 24);
});
