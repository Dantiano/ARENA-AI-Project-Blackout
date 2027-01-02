import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { WeaponId } from './types';
import { buildFpsArms } from './models';
import type { FpsArmAnchor } from './models';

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

const VIEWMODEL_ARM_POSES: Record<string, { trigger: FpsArmAnchor; support?: FpsArmAnchor }> = {
  'mk18-blackout': {
    trigger: { position: [0.016, -0.078, 0.10], rotation: [-0.2, 0, 0.06], side: 1 },
    support: { position: [-0.018, -0.072, -0.14], rotation: [0.16, 0.22, -0.32], side: -1 },
  },
  'corp-9': {
    trigger: { position: [0.014, -0.066, 0.038], rotation: [0.18, 0, 0.04], side: 1 },
    support: { position: [-0.017, -0.070, 0.024], rotation: [0.2, -0.22, 0.14], side: -1 },
  },
  'mp5-tactical': {
    trigger: { position: [0.015, -0.076, 0.085], rotation: [-0.14, 0, 0.05], side: 1 },
    support: { position: [-0.017, -0.068, -0.115], rotation: [0.16, 0.22, -0.3], side: -1 },
  },
  'm870-breacher': {
    trigger: { position: [0.016, -0.078, 0.11], rotation: [-0.15, 0, 0.05], side: 1 },
    support: { position: [-0.017, -0.056, -0.17], rotation: [0.12, 0.18, -0.26], side: -1 },
  },
  'l96-ghost': {
    trigger: { position: [0.015, -0.072, 0.10], rotation: [-0.15, 0, 0.05], side: 1 },
    support: { position: [-0.017, -0.052, -0.145], rotation: [0.1, 0.2, -0.28], side: -1 },
  },
  'akr-74': {
    trigger: { position: [0.014, -0.074, 0.065], rotation: [0.2, 0, 0], side: 1 },
    support: { position: [-0.015, -0.042, -0.115], rotation: [0.1, 0.2, -0.16], side: -1 },
  },
  'vector-9': {
    trigger: { position: [0.014, -0.068, 0.05], rotation: [0.18, 0, 0], side: 1 },
    support: { position: [-0.014, -0.070, -0.11], rotation: [0.1, 0.2, -0.16], side: -1 },
  },
  'breach-12': {
    trigger: { position: [0.015, -0.066, 0.075], rotation: [0.15, 0, 0], side: 1 },
    support: { position: [-0.015, -0.044, -0.125], rotation: [0.1, 0.2, -0.16], side: -1 },
  },
  'longbow-dmr': {
    trigger: { position: [0.015, -0.064, 0.065], rotation: [0.15, 0, 0], side: 1 },
    support: { position: [-0.014, -0.038, -0.155], rotation: [0.1, 0.2, -0.16], side: -1 },
  },
  'judge-357': {
    trigger: { position: [0.014, -0.060, 0.034], rotation: [0.15, 0, 0], side: 1 },
  },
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
    const rawBox = new THREE.Box3().setFromObject(scene);
    const rawZ = rawBox.max.z - rawBox.min.z;
    const targetZ = VIEWMODEL_TARGET_Z[weaponId] ?? 0.50;
    const fitScale = rawZ > 0 ? targetZ / rawZ : 0.5;
    scene.scale.setScalar(fitScale);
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
    const armPose = VIEWMODEL_ARM_POSES[weaponId];
    const armsMat = new THREE.MeshStandardMaterial({ color: 0x3a3e32, roughness: 0.85, metalness: 0.05 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x262925, roughness: 0.88, metalness: 0.03 });
    const knuckleMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.44, metalness: 0.4 });
    if (armPose) {
      const arms = buildFpsArms(gloveMat, knuckleMat, armsMat, armPose.trigger, armPose.support);
      group.add(arms);
    }
    return { group, boltNode: findBoltNode(group), magazineNode: findMagazineNode(group) };
  }).catch(() => null);
}

export function getMuzzleTipZ(group: THREE.Group): number {
  const box = new THREE.Box3().setFromObject(group);
  return box.min.z;
}
