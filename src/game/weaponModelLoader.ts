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

// Per-weapon viewmodel tuning: scale (GLBs are real-world size) and hand offset
const WEAPON_FIT: Record<string, { scale: number; x: number; y: number; z: number }> = {
  'mk18-blackout': { scale: 0.55, x: 0.0, y: -0.02, z: 0.08 },
  'corp-9':        { scale: 0.80, x: 0.0, y: -0.02, z: 0.04 },
  'mp5-tactical':  { scale: 0.60, x: 0.0, y: -0.02, z: 0.06 },
  'm870-breacher': { scale: 0.50, x: 0.0, y: -0.02, z: 0.08 },
  'l96-ghost':     { scale: 0.42, x: 0.0, y: -0.02, z: 0.10 },
  'akr-74':        { scale: 0.52, x: 0.0, y: -0.02, z: 0.08 },
  'vector-9':      { scale: 0.62, x: 0.0, y: -0.02, z: 0.05 },
  'breach-12':     { scale: 0.52, x: 0.0, y: -0.02, z: 0.08 },
  'longbow-dmr':   { scale: 0.45, x: 0.0, y: -0.02, z: 0.10 },
  'judge-357':     { scale: 0.78, x: 0.0, y: -0.02, z: 0.04 },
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
    scene.position.set(-center.x, -box.min.y, -center.z);
    // Apply per-weapon scale and offset for correct viewmodel framing
    const fit = WEAPON_FIT[weaponId] ?? { scale: 0.6, x: 0, y: -0.02, z: 0.06 };
    group.scale.setScalar(fit.scale);
    group.position.set(fit.x, fit.y, fit.z);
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
