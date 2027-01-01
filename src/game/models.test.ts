import * as THREE from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOperatorFigure } from './models';

test('operator silhouette uses organic capsule and sphere forms', () => {
  const figure = buildOperatorFigure('specialist');
  const geometryTypes = new Set(
    figure.children
      .filter((child): child is THREE.Mesh => child instanceof THREE.Mesh)
      .map((child) => child.geometry.type),
  );
  assert.equal(geometryTypes.has('CapsuleGeometry'), true);
  assert.equal(geometryTypes.has('SphereGeometry'), true);
  assert.ok(figure.children.length >= 28);
});
