import * as THREE from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildContainer,
  buildCrateCluster,
  buildFuelDrums,
  buildJerseyBarrier,
  resetPropMaterialCache,
} from './models';
import type { ProceduralTextureSet } from './textures';

function createTextureSet(): ProceduralTextureSet {
  const texture = { name: 'texture' } as unknown as THREE.CanvasTexture;
  return {
    groundColor: texture,
    groundBump: texture,
    groundRoughness: texture,
    desertColor: texture,
    desertRoughness: texture,
    concreteColor: texture,
    concreteBump: texture,
    concreteRoughness: texture,
    metalCorrugatedBump: texture,
    paintColor: texture,
    paintRoughness: texture,
    woodColor: texture,
    woodRoughness: texture,
    fabricColor: texture,
    fabricRoughness: texture,
    hazardColor: texture,
    targetFront: texture,
    contactShadow: texture,
    dispose: () => undefined,
  };
}

function materialOf(mesh: THREE.Object3D): THREE.MeshStandardMaterial {
  const material = (mesh as THREE.Mesh).material;
  return Array.isArray(material) ? material[0] as THREE.MeshStandardMaterial : material as THREE.MeshStandardMaterial;
}

test('surface builders bind matching procedural PBR maps', () => {
  const textures = createTextureSet();

  const barrier = buildJerseyBarrier(2, textures, false);
  const body = barrier.children[0] as THREE.Mesh;
  const bodyMaterial = materialOf(body);
  assert.equal(bodyMaterial.map, textures.concreteColor);
  assert.equal(bodyMaterial.roughnessMap, textures.concreteRoughness);

  const container = buildContainer(4, 2, 2, 0x4b5848, textures, false);
  const shellMaterial = materialOf(container.children[0]);
  assert.equal(shellMaterial.map, textures.paintColor);
  assert.equal(shellMaterial.roughnessMap, textures.paintRoughness);

  const crate = buildCrateCluster(2, 1, 2, textures, false);
  const palletMaterial = materialOf(crate.children[0]);
  assert.equal(palletMaterial.map, textures.woodColor);
  assert.equal(palletMaterial.roughnessMap, textures.woodRoughness);
});

test('cached props reuse shared texture-backed materials', () => {
  const textures = createTextureSet();
  resetPropMaterialCache(textures);

  const drums = buildFuelDrums(false);
  const drumMaterial = materialOf(drums.children[0]);
  assert.equal(drumMaterial.map, textures.paintColor);
  assert.equal(drumMaterial.roughnessMap, textures.paintRoughness);

  resetPropMaterialCache();
});

test('roughness maps drive material response without scalar skew', () => {
  const textures = createTextureSet();
  resetPropMaterialCache(textures);

  const barrierBody = materialOf((buildJerseyBarrier(2, textures, false)).children[0]);
  assert.equal(barrierBody.roughnessMap, textures.concreteRoughness);
  assert.equal(barrierBody.roughness, 1);

  const containerShell = materialOf((buildContainer(4, 2, 2, 0x4b5848, textures, false)).children[0]);
  assert.equal(containerShell.roughnessMap, textures.paintRoughness);
  assert.equal(containerShell.roughness, 1);

  const drumBody = materialOf((buildFuelDrums(false)).children[0]);
  assert.equal(drumBody.roughnessMap, textures.paintRoughness);
  assert.equal(drumBody.roughness, 1);

  resetPropMaterialCache();
});

test('repeated prop placements share template geometry', () => {
  const template = buildFuelDrums(false);
  const clone = template.clone();

  assert.equal(clone.children.length, template.children.length);
  for (let i = 0; i < template.children.length; i++) {
    const source = template.children[i] as THREE.Mesh;
    const copy = clone.children[i] as THREE.Mesh;
    assert.equal(copy.geometry, source.geometry);
    assert.equal(copy.material, source.material);
  }
});
