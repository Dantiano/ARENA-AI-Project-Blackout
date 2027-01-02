import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { WeaponId } from './types';

export interface WeaponGlbResult {
  group: THREE.Group;
  boltNode: THREE.Object3D | null;
  magazineNode: THREE.Object3D | null;
}

const GLB_MAP: Record<string, string> = {
  'mk18-blackout': 'assault-rifle.glb',
  'corp-9': 'pistol.glb',
  'mp5-tactical': 'suppressed-smg.glb',
  'm870-breacher': 'tactical-pump-shotgun.glb',
  'l96-ghost': 'sniper-rifle.glb',
  'akr-74': 'battle-rifle.glb',
  'vector-9': 'bullpup-rifle.glb',
  'breach-12': 'pump-shotgun.glb',
  'longbow-dmr': 'marksman-rifle.glb',
  'judge-357': 'revolver.glb',
};

const BOLT_NODE_NAMES = ['Charging_Handle', 'Bolt', 'Slide', 'Pump', 'Cylinder', 'Hammer'];
const BOLT_NODE_NAMES_EXTENDED = [...BOLT_NODE_NAMES, 'Fore_End', 'Stock'];
const MAG_NODE_NAMES = ['Magazine'];

// Viewmodel normalization: all GLBs are real-world size but must fit a consistent
// first-person frame. Target bounding-box length (Z extent) in metres after scale.
const VIEWMODEL_TARGET_Z: Record<string, number> = {
  'mk18-blackout': 0.55,
  'corp-9':        0.28,
  'mp5-tactical':  0.42,
  'm870-breacher': 0.60,
  'l96-ghost':     0.70,
  'akr-74':        0.55,
  'vector-9':      0.38,
  'breach-12':     0.55,
  'longbow-dmr':   0.62,
  'judge-357':     0.26,
};

export function findBoltNode(root: THREE.Group): THREE.Object3D | null {
  for (const name of BOLT_NODE_NAMES_EXTENDED) {
    const found = root.getObjectByName(name);
    if (found) return found;
  }
  return null;
}

export function findMagazineNode(root: THREE.Group): THREE.Object3D | null {
  for (const name of MAG_NODE_NAMES) {
    const found = root.getObjectByName(name);
    if (found) return found;
  }
  return null;
}

export function loadWeaponGlb(weaponId: WeaponId): Promise<WeaponGlbResult | null> {
  const file = GLB_MAP[weaponId];
  if (!file) return Promise.resolve(null);
  const url = `/assets/models/weapons/${file}`;
  return new GLTFLoader().loadAsync(url).then((gltf) => {
    const scene = gltf.scene;
    const group = new THREE.Group();
    // GLB models point along +Z (vinish.dev convention), but the FPS camera looks down -Z.
    // Rotate 180° around Y so the barrel faces away from the player.
    scene.rotation.y = Math.PI;
    // Re-center: after rotating 180°, the model's origin may be offset.
    // Compute bounding box and adjust so the grip/receiver aligns with the procedural hand positions.
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    scene.position.set(-center.x, -center.y, -center.z);
    // Normalize: compute the raw Z extent of the rotated model and scale to target
    const rawBox = new THREE.Box3().setFromObject(scene);
    const rawZ = rawBox.max.z - rawBox.min.z;
    const targetZ = VIEWMODEL_TARGET_Z[weaponId] ?? 0.50;
    const fitScale = rawZ > 0 ? targetZ / rawZ : 0.5;
    group.scale.setScalar(fitScale);
    group.add(scene);
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material instanceof THREE.MeshStandardMaterial) {
          child.material.envMapIntensity = 1.1;
        }
      }
    });
    return { group, boltNode: findBoltNode(group), magazineNode: findMagazineNode(group) };
  }).catch(() => null);
}

export function getMuzzleTipZ(group: THREE.Group): number {
  const box = new THREE.Box3().setFromObject(group);
  return box.min.z;
}
