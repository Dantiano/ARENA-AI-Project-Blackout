import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { OperatorRole } from './models';

export interface OperatorGlbResult {
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  idleAction: THREE.AnimationAction | null;
  walkAction: THREE.AnimationAction | null;
  runAction: THREE.AnimationAction | null;
}

export interface OperatorModelStats {
  heightMeters: number;
  meshes: number;
  triangles: number;
  vertices: number;
}

export type OperatorAnimationId = 'idle' | 'walk' | 'run';

const OPERATOR_GLB_MAP: Record<string, string> = {
  leader: 'field-officer.glb',
  medic: 'combat-medic.glb',
  heavy: 'tank-crewman.glb',
  pilot: 'military-pilot.glb',
  specialist: 'desert-soldier.glb',
  sniper: 'infantry-soldier.glb',
};

function findAction(animations: THREE.AnimationClip[], keywords: string[]): THREE.AnimationClip | null {
  for (const keyword of keywords) {
    const match = animations.find((a) => a.name.toLowerCase().includes(keyword));
    if (match) return match;
  }
  return animations.length > 0 ? animations[0] : null;
}

export function loadOperatorGlb(role: OperatorRole): Promise<OperatorGlbResult | null> {
  const file = OPERATOR_GLB_MAP[role];
  if (!file) return Promise.resolve(null);
  const url = `/assets/models/operators/${file}`;
  return new GLTFLoader().loadAsync(url).then((gltf) => {
    const scene = gltf.scene;
    const group = new THREE.Group();
    group.add(scene);
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    const mixer = new THREE.AnimationMixer(scene);
    const idleClip = findAction(gltf.animations, ['idle', 'standing']);
    const walkClip = findAction(gltf.animations, ['walk', 'walking']);
    const runClip = findAction(gltf.animations, ['run', 'running']);
    const idleAction = idleClip ? mixer.clipAction(idleClip) : null;
    const walkAction = walkClip ? mixer.clipAction(walkClip) : null;
    const runAction = runClip ? mixer.clipAction(runClip) : null;
    idleAction?.play();
    return { group, mixer, idleAction, walkAction, runAction };
  }).catch(() => null);
}

export function normalizeOperatorModel(model: THREE.Group, targetHeight = 1.8): void {
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  if (bounds.isEmpty()) return;

  const sourceHeight = bounds.max.y - bounds.min.y;
  if (sourceHeight > 0.001) {
    model.scale.setScalar(targetHeight / sourceHeight);
    model.updateMatrixWorld(true);
  }

  const scaledBounds = new THREE.Box3().setFromObject(model);
  if (scaledBounds.isEmpty()) return;
  const center = scaledBounds.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= scaledBounds.min.y;
  model.updateMatrixWorld(true);
}

export function getOperatorModelStats(model: THREE.Group): OperatorModelStats {
  let meshes = 0;
  let triangles = 0;
  let vertices = 0;
  const bounds = new THREE.Box3();

  model.updateMatrixWorld(true);
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    meshes += 1;
    const position = object.geometry.getAttribute('position');
    const vertexCount = position?.count ?? 0;
    vertices += vertexCount;
    triangles += object.geometry.index
      ? object.geometry.index.count / 3
      : Math.max(0, vertexCount / 3);
    bounds.expandByObject(object);
  });

  return {
    heightMeters: Number(Math.max(0, bounds.max.y - bounds.min.y).toFixed(3)),
    meshes,
    triangles: Math.round(triangles),
    vertices,
  };
}

export function disposeOperatorModel(model: THREE.Group | null): void {
  if (!model) return;
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}
