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
