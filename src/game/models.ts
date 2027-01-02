import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { TargetSpec, WeaponId } from './types';
import type { ProceduralTextureSet } from './textures';
import { createSightReticle } from './sights';

function roundedBoxGeometry(w: number, h: number, d: number): THREE.BoxGeometry {
  const smallestSide = Math.max(0.004, Math.min(Math.abs(w), Math.abs(h), Math.abs(d)));
  const radius = smallestSide * 0.16;
  const segments = Math.max(w, h, d) < 0.8 ? 3 : 2;
  return new RoundedBoxGeometry(w, h, d, segments, radius);
}

function makeBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(roundedBoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

/* --- Shared sight-modeling helpers (based on EOTech EXPS3, Aimpoint T2, AK-74 tangent & Notch) --- */

function addHolographicOptic(
  group: THREE.Group,
  ox: number, oy: number, oz: number,
  polymer: THREE.Material,
  opticGlass: THREE.Material,
  reticleDot: THREE.Material,
): void {
  const knobMat = new THREE.MeshStandardMaterial({ color: 0x2e343a, roughness: 0.3, metalness: 0.88, envMapIntensity: 1.0 });
  const emitterMat = new THREE.MeshStandardMaterial({ color: 0x110a08, roughness: 0.15, metalness: 0.5, emissive: 0x992200, emissiveIntensity: 0.4 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.95, metalness: 0.0 });

  // Rail mount with QD quick-detach lever
  group.add(makeBox(0.044, 0.012, 0.085, polymer, ox, oy, oz, false, false));
  const qdLever = makeBox(0.010, 0.018, 0.016, knobMat, ox + 0.025, oy + 0.002, oz + 0.030, false, false);
  qdLever.rotation.z = 0.6;
  group.add(qdLever);
  // Holographic housing: EXPS3 profile (narrow base, wide mid, narrow top)
  group.add(makeBox(0.040, 0.014, 0.080, polymer, ox, oy + 0.013, oz, false, false));
  group.add(makeBox(0.050, 0.030, 0.082, polymer, ox, oy + 0.035, oz, false, false));
  group.add(makeBox(0.048, 0.020, 0.082, polymer, ox, oy + 0.060, oz, false, false));
  // Side accessory rail (left, 1913 style with slots)
  for (let slot = 0; slot < 4; slot++) {
    group.add(makeBox(0.004, 0.004, 0.008, knobMat, ox - 0.026, oy + 0.030, oz - 0.024 + slot * 0.016, false, false));
  }
  // Brightness buttons (side, rubberized)
  group.add(makeBox(0.006, 0.008, 0.012, rubberMat, ox - 0.027, oy + 0.050, oz + 0.018, false, false));
  group.add(makeBox(0.006, 0.008, 0.012, rubberMat, ox - 0.027, oy + 0.050, oz + 0.034, false, false));
  // NV button
  const nvBtn = new THREE.MeshStandardMaterial({ color: 0x2a3a28, roughness: 0.6, metalness: 0.2 });
  group.add(makeBox(0.006, 0.006, 0.008, nvBtn, ox - 0.027, oy + 0.050, oz + 0.048, false, false));
  // Transparent lens with curvature (cylinder segment)
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.040, 16, 1, true, 0, Math.PI), opticGlass);
  lens.position.set(ox, oy + 0.037, oz - 0.038);
  lens.rotation.x = Math.PI / 2;
  group.add(lens);
  group.add(createSightReticle('holo', 0.026, ox, oy + 0.037, oz - 0.035));
  // Emitter window (glowing, recessed)
  group.add(makeBox(0.014, 0.008, 0.010, emitterMat, ox, oy + 0.016, oz - 0.038, false, false));
  // Windage turret with knurled edge
  const windTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8), knobMat);
  windTurret.rotation.z = Math.PI / 2;
  windTurret.position.set(ox - 0.028, oy + 0.037, oz + 0.012);
  group.add(windTurret);
  // Elevation turret with knurled edge
  const elevTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8), knobMat);
  elevTurret.position.set(ox, oy + 0.065, oz + 0.012);
  group.add(elevTurret);
  for (let kn = 0; kn < 8; kn++) {
    const groove = makeBox(0.002, 0.002, 0.010, knobMat, 0, 0, 0, false, false);
    groove.position.set(ox + Math.cos(kn * Math.PI / 4) * 0.008, oy + 0.065, oz + 0.012 + Math.sin(kn * Math.PI / 4) * 0.008);
    groove.rotation.y = kn * Math.PI / 4;
    group.add(groove);
  }
  // Battery cap (right side, slightly forward)
  const battCap = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.010, 8), knobMat);
  battCap.rotation.z = Math.PI / 2;
  battCap.position.set(ox + 0.027, oy + 0.037, oz - 0.020);
  group.add(battCap);
  // Rubber lens cover ring (front, flip-up open state)
  const lensCover = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.003, 6, 16), rubberMat);
  lensCover.position.set(ox, oy + 0.037, oz - 0.042);
  group.add(lensCover);
}

function addReflexOptic(
  group: THREE.Group,
  ox: number, oy: number, oz: number,
  polymer: THREE.Material,
  opticGlass: THREE.Material,
  reticleDot: THREE.Material,
): void {
  const knobMat = new THREE.MeshStandardMaterial({ color: 0x2e343a, roughness: 0.3, metalness: 0.88 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.95, metalness: 0.0 });

  // Micro T2-style mount with twist-lock base
  group.add(makeBox(0.030, 0.010, 0.055, polymer, ox, oy, oz, false, false));
  group.add(makeBox(0.026, 0.008, 0.040, knobMat, ox, oy + 0.010, oz, false, false));
  // Cylindrical housing (T2 tube shape)
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.050, 16), polymer);
  housing.rotation.x = Math.PI / 2;
  housing.position.set(ox, oy + 0.028, oz);
  group.add(housing);
  // Front lens (slightly domed)
  const frontLens = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), opticGlass);
  frontLens.rotation.x = -Math.PI / 2;
  frontLens.position.set(ox, oy + 0.028, oz - 0.025);
  group.add(frontLens);
  // Rear lens
  const rearLens = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), opticGlass);
  rearLens.position.set(ox, oy + 0.028, oz + 0.025);
  rearLens.rotation.y = Math.PI;
  group.add(rearLens);
  group.add(createSightReticle('reflex', 0.020, ox, oy + 0.028, oz));
  // Elevation turret with click indicator dot
  const elev = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.010, 10), knobMat);
  elev.position.set(ox, oy + 0.046, oz);
  group.add(elev);
  group.add(makeBox(0.002, 0.002, 0.002, reticleDot, ox, oy + 0.051, oz, false, false));
  // Windage turret
  const wind = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.008, 8), knobMat);
  wind.rotation.z = Math.PI / 2;
  wind.position.set(ox - 0.018, oy + 0.028, oz);
  group.add(wind);
  // Rubber flip-up lens cover (front, open state)
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.004, 16), rubberMat);
  cover.position.set(ox, oy + 0.043, oz - 0.028);
  cover.rotation.x = -1.2;
  group.add(cover);
}

function addIronSights(
  group: THREE.Group,
  fx: number, fy: number, fz: number,
  rx: number, ry: number, rz: number,
  gunmetal: THREE.Material,
  reticleDot: THREE.Material,
): void {
  // Front sight base block
  group.add(makeBox(0.024, 0.008, 0.018, gunmetal, fx, fy - 0.004, fz, false, false));
  // Front sight post (thin with tritium tip)
  group.add(makeBox(0.004, 0.020, 0.004, gunmetal, fx, fy + 0.011, fz, false, false));
  group.add(makeBox(0.005, 0.004, 0.005, reticleDot, fx, fy + 0.023, fz, false, false));
  // Protective ears: proper AK-style angled wings
  const lw = makeBox(0.005, 0.024, 0.020, gunmetal, fx - 0.008, fy + 0.010, fz, false, false);
  lw.rotation.z = 0.22;
  group.add(lw);
  const rw = makeBox(0.005, 0.024, 0.020, gunmetal, fx + 0.008, fy + 0.010, fz, false, false);
  rw.rotation.z = -0.22;
  group.add(rw);
  // Ear tips curving inward
  group.add(makeBox(0.006, 0.004, 0.004, gunmetal, fx - 0.004, fy + 0.024, fz, false, false));
  group.add(makeBox(0.006, 0.004, 0.004, gunmetal, fx + 0.004, fy + 0.024, fz, false, false));
  // Elevation adjustment drum (threaded cylinder)
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 8), gunmetal);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(fx, fy + 0.004, fz);
  group.add(drum);

  // Rear tangent sight block
  group.add(makeBox(0.030, 0.012, 0.016, gunmetal, rx, ry - 0.004, rz, false, false));
  // Rear sight leaf (angled up slightly)
  const leaf = makeBox(0.030, 0.005, 0.018, gunmetal, rx, ry + 0.008, rz, false, false);
  leaf.rotation.x = -0.08;
  group.add(leaf);
  // Notch cut pillars
  group.add(makeBox(0.007, 0.012, 0.016, gunmetal, rx - 0.009, ry + 0.013, rz, false, false));
  group.add(makeBox(0.007, 0.012, 0.016, gunmetal, rx + 0.009, ry + 0.013, rz, false, false));
  // Slide/locking button on the left
  group.add(makeBox(0.006, 0.008, 0.010, gunmetal, rx - 0.018, ry + 0.002, rz, false, false));
  // Graduated markings on the leaf
  for (let mark = 0; mark < 4; mark++) {
    group.add(makeBox(0.008, 0.001, 0.002, gunmetal, rx - 0.006 + mark * 0.004, ry + 0.011, rz, false, false));
  }
}

/**
 * Builds a detailed gloved hand with articulated finger segments, knuckle guard,
 * wrist cuff with velcro strap and sleeve — shared across all weapon viewmodels.
 * side: -1 = left hand, +1 = right hand.
 */
type TacticalBoxBuilder = (
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow?: boolean,
  receive?: boolean,
) => THREE.Mesh;

function buildTacticalHand(
  group: THREE.Group,
  hx: number, hy: number, hz: number,
  side: -1 | 1,
  gloveMat: THREE.Material,
  knuckleMat: THREE.Material,
  sleeveMat: THREE.Material,
  rotX = 0,
  rotY = 0,
  rotZ = 0,
  boxBuilder: TacticalBoxBuilder = makeBox,
): THREE.Group {
  const handRoot = new THREE.Group();
  handRoot.position.set(hx, hy, hz);
  handRoot.rotation.set(rotX, rotY, rotZ);

  // Palm
  handRoot.add(boxBuilder(0.048, 0.056, 0.062, gloveMat, 0, 0, 0, false, false));
  // Knuckle guard (hard shell across the back of the hand)
  handRoot.add(boxBuilder(0.044, 0.014, 0.040, knuckleMat, side * 0.004, 0.028, 0.005, false, false));
  // Four fingers wrapped in a gripping curl (two phalanges each)
  for (let fi = 0; fi < 4; fi++) {
    const fy = 0.022 - fi * 0.013;
    const fz = 0.030;
    const proximal = boxBuilder(0.011, 0.011, 0.030, gloveMat, -0.017 + fi * 0.012, fy - 0.006, fz - 0.008, false, false);
    proximal.rotation.x = -0.7;
    handRoot.add(proximal);
    const distal = boxBuilder(0.010, 0.010, 0.022, gloveMat, -0.017 + fi * 0.012, fy - 0.016, fz + 0.006, false, false);
    distal.rotation.x = -1.1;
    handRoot.add(distal);
  }
  // Thumb wrapping from the side
  const thumbProx = boxBuilder(0.013, 0.013, 0.026, gloveMat, side * 0.024, 0.004, 0.014, false, false);
  thumbProx.rotation.z = side * 0.5;
  handRoot.add(thumbProx);
  const thumbDist = boxBuilder(0.011, 0.011, 0.020, gloveMat, side * 0.026, -0.008, 0.024, false, false);
  thumbDist.rotation.z = side * 0.7;
  handRoot.add(thumbDist);

  // Wrist cuff with velcro strap
  const wrist = new THREE.Group();
  wrist.position.set(0, -0.042, 0.010);
  wrist.add(boxBuilder(0.052, 0.030, 0.056, gloveMat, 0, 0, 0, false, false));
  wrist.add(boxBuilder(0.056, 0.010, 0.060, knuckleMat, 0, 0.004, 0, false, false));
  handRoot.add(wrist);

  // Sleeve with folded cuff detail
  const sleeve = new THREE.Group();
  sleeve.position.set(0, -0.070, 0.022);
  sleeve.add(boxBuilder(0.056, 0.040, 0.062, sleeveMat, 0, 0, 0, false, false));
  sleeve.add(boxBuilder(0.060, 0.012, 0.066, sleeveMat, 0, 0.024, 0, false, false));
  handRoot.add(sleeve);

  group.add(handRoot);
  return handRoot;
}

export interface FpsArmAnchor {
  position: [number, number, number];
  rotation: [number, number, number];
  side: -1 | 1;
}

export function buildFpsArms(
  gloveMat: THREE.Material,
  knuckleMat: THREE.Material,
  sleeveMat: THREE.Material,
  trigger: FpsArmAnchor,
  support?: FpsArmAnchor,
): THREE.Group {
  const group = new THREE.Group();

  const addArm = (anchor: FpsArmAnchor) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(...anchor.position);
    armGroup.rotation.set(...anchor.rotation);

    buildTacticalHand(armGroup, 0, 0, 0, anchor.side, gloveMat, knuckleMat, sleeveMat);

    const forearm = makeBox(0.052, 0.052, 0.19, sleeveMat, anchor.side * 0.022, -0.054, 0.125, false, false);
    forearm.rotation.set(0.34, anchor.side * 0.08, anchor.side * 0.10);
    armGroup.add(forearm);

    const elbow = makeBox(0.062, 0.062, 0.048, sleeveMat, anchor.side * 0.034, -0.082, 0.205, false, false);
    armGroup.add(elbow);

    group.add(armGroup);
  };

  addArm(trigger);
  if (support) addArm(support);

  return group;
}

/**
 * Adds a detailed left support hand gripping the handguard at the given position,
 * with articulated fingers wrapped around the grip surface.
 */
export function addSupportHand(
  weaponGroup: THREE.Group,
  gloveMat: THREE.Material,
  knuckleMat: THREE.Material,
  sleeveMat: THREE.Material,
  gx: number, gy: number, gz: number,
  rotX = 0.18, rotY = 0.25, rotZ = -0.35,
): void {
  buildTacticalHand(weaponGroup, gx, gy, gz, -1, gloveMat, knuckleMat, sleeveMat, rotX, rotY, rotZ);
}

/**
 * Adds a detailed right trigger hand gripping the pistol grip at the given position.
 */
export function addTriggerHand(
  weaponGroup: THREE.Group,
  gloveMat: THREE.Material,
  knuckleMat: THREE.Material,
  sleeveMat: THREE.Material,
  gx: number, gy: number, gz: number,
  rotX = -0.15, rotY = 0, rotZ = 0.06,
): void {
  buildTacticalHand(weaponGroup, gx, gy, gz, 1, gloveMat, knuckleMat, sleeveMat, rotX, rotY, rotZ);
}

/**
 * Builds a composite tapered concrete Jersey barrier using ExtrudeGeometry.
 */
export function buildJerseyBarrier(
  length: number,
  textures: ProceduralTextureSet,
  castShadow = true,
): THREE.Group {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.36, 0);
  shape.lineTo(0.36, 0);
  shape.lineTo(0.34, 0.24);
  shape.lineTo(0.16, 0.62);
  shape.lineTo(0.12, 1.02);
  shape.lineTo(-0.12, 1.02);
  shape.lineTo(-0.16, 0.62);
  shape.lineTo(-0.34, 0.24);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  bodyGeo.translate(0, 0, -length / 2);
  // Rotate so length runs along X axis (matching collider bounds)
  bodyGeo.rotateY(Math.PI / 2);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.concreteColor,
    bumpMap: textures.concreteBump,
    roughnessMap: textures.concreteRoughness,
    bumpScale: 0.03,
    roughness: 1,
    metalness: 0.02,
  });
  const body = new THREE.Mesh(bodyGeo, concreteMat);
  body.castShadow = castShadow;
  body.receiveShadow = true;
  group.add(body);

  // Hazard stripe cap plate (contrasting roughness/color)
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.hazardColor,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.12,
  });
  const cap = makeBox(length * 0.92, 0.09, 0.25, capMat, 0, 1.055, 0, false, true);
  group.add(cap);

  // Steel lifting brackets
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4045,
    map: textures.paintColor,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.85,
    envMapIntensity: 1.0,
  });
  group.add(makeBox(0.18, 0.08, 0.12, steelMat, -length * 0.34, 1.08, 0, false, true));
  group.add(makeBox(0.18, 0.08, 0.12, steelMat, length * 0.34, 1.08, 0, false, true));

  return group;
}

/**
 * Builds a composite ISO military cargo container (corrugated walls, corner castings, doors, ribs).
 */
export function buildContainer(
  w: number,
  h: number,
  d: number,
  tintHex: number,
  textures: ProceduralTextureSet,
  castShadow = true,
): THREE.Group {
  const group = new THREE.Group();

  const shellMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    map: textures.paintColor,
    bumpMap: textures.metalCorrugatedBump,
    bumpScale: 0.045,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.42,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(tintHex).multiplyScalar(0.68),
    map: textures.paintColor,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.78,
    envMapIntensity: 1.0,
  });
  const latchMat = new THREE.MeshStandardMaterial({
    color: 0xa4acb3,
    map: textures.paintColor,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.92,
    envMapIntensity: 1.2,
  });

  // Main corrugated shell
  group.add(makeBox(w - 0.12, h - 0.12, d - 0.12, shellMat, 0, h / 2, 0, castShadow, true));

  // Corner vertical posts & rails
  const postS = 0.18;
  const xs = [-w / 2 + postS / 2, w / 2 - postS / 2];
  const zs = [-d / 2 + postS / 2, d / 2 - postS / 2];
  for (const px of xs) {
    for (const pz of zs) {
      group.add(makeBox(postS, h, postS, frameMat, px, h / 2, pz, castShadow, true));
    }
  }
  // Top/bottom edge beams along longest axis
  group.add(makeBox(w, 0.14, d, frameMat, 0, 0.07, 0, false, true));
  group.add(makeBox(w, 0.14, d, frameMat, 0, h - 0.07, 0, castShadow, true));

  // Door locking bars on one end
  const isLongX = w >= d;
  const barCount = 2;
  for (let i = 0; i < barCount; i++) {
    const offset = (i === 0 ? -0.32 : 0.32);
    if (isLongX) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, h - 0.4, 8), latchMat);
      bar.position.set(w / 2 + 0.02, h / 2, offset);
      group.add(bar);
    } else {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, h - 0.4, 8), latchMat);
      bar.position.set(offset, h / 2, d / 2 + 0.02);
      group.add(bar);
    }
  }

  return group;
}

/**
 * Builds a military supply crate cluster seated on a timber pallet.
 */
export function buildCrateCluster(
  w: number,
  h: number,
  d: number,
  textures: ProceduralTextureSet,
  castShadow = true,
): THREE.Group {
  const group = new THREE.Group();
  const palletMat = new THREE.MeshStandardMaterial({
    color: 0x7b6344,
    map: textures.woodColor,
    roughnessMap: textures.woodRoughness,
    roughness: 1,
    metalness: 0.04,
  });
  const caseGreen = new THREE.MeshStandardMaterial({
    color: 0x45503e,
    map: textures.woodColor,
    roughnessMap: textures.woodRoughness,
    roughness: 1,
    metalness: 0.12,
  });
  const caseSand = new THREE.MeshStandardMaterial({
    color: 0x8d7b5a,
    map: textures.woodColor,
    roughnessMap: textures.woodRoughness,
    roughness: 1,
    metalness: 0.08,
  });
  const metalLatch = new THREE.MeshStandardMaterial({
    color: 0x262b30,
    map: textures.paintColor,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.86,
  });

  // Pallet base
  group.add(makeBox(w, 0.14, d, palletMat, 0, 0.07, 0, castShadow, true));
  // Lower heavy crate
  group.add(makeBox(w * 0.92, h * 0.56, d * 0.88, caseGreen, 0, 0.14 + h * 0.28, 0, castShadow, true));
  // Latches on front/back
  for (const lx of [-w * 0.28, w * 0.28]) {
    group.add(makeBox(0.11, 0.16, d * 0.92, metalLatch, lx, 0.14 + h * 0.38, 0, false, true));
  }
  // Upper smaller ammo case offset slightly for believable silhouette
  group.add(
    makeBox(w * 0.54, h * 0.34, d * 0.66, caseSand, -w * 0.12, 0.14 + h * 0.56 + h * 0.17, 0.04, castShadow, true),
  );
  // Secondary dark metal box beside it
  group.add(
    makeBox(w * 0.3, h * 0.24, d * 0.54, metalLatch, w * 0.29, 0.14 + h * 0.56 + h * 0.12, -0.05, castShadow, true),
  );

  return group;
}

/**
 * Builds the tall (~11.4m) composite Watchtower landmark visible immediately from spawn.
 */
export function buildWatchtower(
  textures: ProceduralTextureSet,
  castShadow = true,
): { group: THREE.Group; beaconMesh: THREE.Mesh } {
  const group = new THREE.Group();

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.concreteColor,
    bumpMap: textures.concreteBump,
    roughnessMap: textures.concreteRoughness,
    bumpScale: 0.03,
    roughness: 1,
    metalness: 0.05,
  });
  const steelDark = new THREE.MeshStandardMaterial({
    color: 0x323940,
    map: textures.paintColor,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.78,
  });
  const cabinPaint = new THREE.MeshStandardMaterial({
    color: 0x5c645a,
    map: textures.paintColor,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.22,
  });
  const trimHazard = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.hazardColor,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.1,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x263844,
    roughness: 0.14,
    metalness: 0.85,
  });

  // Concrete plinth base
  group.add(makeBox(5.2, 0.7, 5.2, concreteMat, 0, 0.35, 0, castShadow, true));

  // Four main steel truss legs
  const legPositions: Array<[number, number]> = [
    [-2.0, -2.0],
    [2.0, -2.0],
    [-2.0, 2.0],
    [2.0, 2.0],
  ];
  for (const [lx, lz] of legPositions) {
    group.add(makeBox(0.32, 4.4, 0.32, steelDark, lx, 2.9, lz, castShadow, true));
  }

  // Horizontal cross braces at mid height
  group.add(makeBox(4.2, 0.16, 0.16, steelDark, 0, 2.8, -2.0, castShadow, true));
  group.add(makeBox(4.2, 0.16, 0.16, steelDark, 0, 2.8, 2.0, castShadow, true));
  group.add(makeBox(0.16, 0.16, 4.2, steelDark, -2.0, 2.8, 0, castShadow, true));
  group.add(makeBox(0.16, 0.16, 4.2, steelDark, 2.0, 2.8, 0, castShadow, true));

  // Main deck platform (y = 5.05)
  group.add(makeBox(5.6, 0.35, 5.6, steelDark, 0, 5.05, 0, castShadow, true));
  // Hazard stripe deck fascia facing range
  group.add(makeBox(5.64, 0.22, 0.14, trimHazard, 0, 5.05, 2.82, false, true));

  // Deck railings
  const railH = 1.05;
  group.add(makeBox(5.4, 0.08, 0.08, steelDark, 0, 5.2 + railH, 2.68, false, true));
  group.add(makeBox(5.4, 0.08, 0.08, steelDark, 0, 5.2 + railH, -2.68, false, true));
  group.add(makeBox(0.08, 0.08, 5.4, steelDark, 2.68, 5.2 + railH, 0, false, true));
  group.add(makeBox(0.08, 0.08, 5.4, steelDark, -2.68, 5.2 + railH, 0, false, true));

  // Observation cabin walls (lower solid + tinted armored window band)
  group.add(makeBox(3.8, 1.15, 3.8, cabinPaint, 0, 5.8, 0, castShadow, true));
  group.add(makeBox(3.65, 1.05, 3.65, glassMat, 0, 6.85, 0, false, true));
  // Cabin corner mullions
  for (const [mx, mz] of [
    [-1.85, -1.85],
    [1.85, -1.85],
    [-1.85, 1.85],
    [1.85, 1.85],
  ]) {
    group.add(makeBox(0.24, 1.45, 0.24, steelDark, mx, 6.95, mz, castShadow, true));
  }

  // Overhanging roof slab
  group.add(makeBox(4.8, 0.28, 4.8, steelDark, 0, 7.65, 0, castShadow, true));
  // Radar / comms box & mast
  group.add(makeBox(1.1, 0.65, 1.1, cabinPaint, -0.8, 8.1, -0.6, castShadow, true));
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 3.4, 10), steelDark);
  mast.position.set(0.95, 9.45, -0.95);
  mast.castShadow = castShadow;
  group.add(mast);

  // Amber aviation warning beacon
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffa62b,
    emissive: 0xff8c1a,
    emissiveIntensity: 1.8,
    roughness: 0.25,
    metalness: 0.1,
  });
  const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), beaconMat);
  beaconMesh.position.set(0.95, 11.2, -0.95);
  group.add(beaconMesh);

  return { group, beaconMesh };
}

export interface TargetVisual {
  pivot: THREE.Group;
  plateMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
}

/**
 * Builds a reactive steel silhouette target pivoted at its base hinge so it knocks flat on KO.
 */
export function buildReactiveTarget(
  spec: TargetSpec,
  textures: ProceduralTextureSet,
  castShadow = true,
): { root: THREE.Group; visual: TargetVisual } {
  const root = new THREE.Group();
  root.position.set(spec.x, spec.y, spec.z);
  root.rotation.y = spec.yaw;

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x2c3136, roughness: 0.48, metalness: 0.78 });
  baseMat.map = textures.paintColor;
  baseMat.roughnessMap = textures.paintRoughness;
  baseMat.roughness = 1;
  // Grounded steel stand base
  root.add(makeBox(0.92, 0.08, 0.64, baseMat, 0, 0.04, 0, false, true));

  const pivot = new THREE.Group();
  pivot.position.set(0, 0.08, 0);
  root.add(pivot);

  // Support post
  pivot.add(makeBox(0.08, 1.0, 0.08, baseMat, 0, 0.5, -0.05, castShadow, true));

  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.targetFront,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.25,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xd98a2b,
    map: textures.paintColor,
    roughnessMap: textures.paintRoughness,
    roughness: 1,
    metalness: 0.3,
  });

  // Torso armor silhouette plate
  const torso = new THREE.Mesh(new THREE.BoxGeometry(spec.width, 0.92, 0.07), plateMat);
  torso.position.set(0, 0.92, 0);
  torso.castShadow = castShadow;
  torso.receiveShadow = true;
  pivot.add(torso);

  // Head plate (distinct silhouette + high-value headshot zone)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.07), headMat);
  head.position.set(0, 1.54, 0);
  head.castShadow = castShadow;
  head.receiveShadow = true;
  pivot.add(head);

  // Shoulder gusset frame
  pivot.add(makeBox(spec.width + 0.04, 0.06, 0.09, baseMat, 0, 0.46, -0.02, false, true));

  return { root, visual: { pivot, plateMat, headMat } };
}

/**
 * Quick-access tactical knife viewmodel used by the F/V melee action.
 */
export function buildKnifeViewmodel(): THREE.Group {
  const group = new THREE.Group();
  const bladeSteel = new THREE.MeshStandardMaterial({
    color: 0xb7c0c6,
    roughness: 0.16,
    metalness: 0.96,
    envMapIntensity: 1.4,
  });
  const coatedBlade = new THREE.MeshStandardMaterial({
    color: 0x23272b,
    roughness: 0.28,
    metalness: 0.84,
    envMapIntensity: 1.15,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x191c1e,
    roughness: 0.82,
    metalness: 0.04,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x262925,
    roughness: 0.88,
    metalness: 0.03,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0x4b4e3f,
    roughness: 0.94,
    metalness: 0.02,
  });

  const blade = makeBox(0.018, 0.052, 0.23, bladeSteel, 0, 0.008, -0.15, false, false);
  blade.rotation.x = -0.03;
  group.add(blade);
  group.add(makeBox(0.016, 0.028, 0.06, coatedBlade, 0, 0.026, -0.285, false, false));
  group.add(makeBox(0.05, 0.014, 0.018, coatedBlade, 0, 0.014, -0.035, false, false));
  group.add(makeBox(0.032, 0.044, 0.11, gripMat, 0, -0.006, 0.03, false, false));
  for (let i = 0; i < 4; i++) {
    group.add(makeBox(0.036, 0.008, 0.012, coatedBlade, 0, -0.018 + i * 0.008, 0.0 + i * 0.018, false, false));
  }

  const hand = makeBox(0.05, 0.062, 0.072, gloveMat, 0, -0.012, 0.05, false, false);
  hand.rotation.x = 0.16;
  group.add(hand);
  const arm = makeBox(0.058, 0.054, 0.22, sleeveMat, 0.055, -0.075, 0.18, false, false);
  arm.rotation.set(0.24, 0.25, -0.08);
  group.add(arm);

  group.rotation.set(-0.2, 0.18, 0.24);
  return group;
}

/**
 * Builds composite 8-12 part procedural first-person weapon viewmodels.
 * Designed as drop-in visual slots for FASE 02 GLB replacements.
 */
export function buildWeaponViewmodel(weaponId: WeaponId): {
  group: THREE.Group;
  muzzleFlash: THREE.Mesh;
  slideOrBolt: THREE.Object3D;
} {
  const group = new THREE.Group();

  const gunmetal = new THREE.MeshStandardMaterial({
    color: 0x262b30,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.15,
  });
  const polymer = new THREE.MeshStandardMaterial({
    color: 0x1b1e21,
    roughness: 0.82,
    metalness: 0.04,
    envMapIntensity: 0.65,
  });
  const tanAccent = new THREE.MeshStandardMaterial({
    color: 0x6e624d,
    roughness: 0.74,
    metalness: 0.1,
    envMapIntensity: 0.7,
  });
  const opticGlass = new THREE.MeshStandardMaterial({
    color: 0x1c2b33,
    roughness: 0.04,
    metalness: 0.95,
    envMapIntensity: 1.2,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const reticleDot = new THREE.MeshBasicMaterial({ color: 0xff9b28 });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffcf6e,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), flashMat);
  muzzleFlash.visible = false;

  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x262925,
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.5,
  });
  const knuckleMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c1e,
    roughness: 0.44,
    metalness: 0.4,
    envMapIntensity: 0.8,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0x4b4e3f,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.4,
  });

  if (weaponId === 'mk18-blackout') {
    // Upper & lower receiver
    group.add(makeBox(0.058, 0.072, 0.24, gunmetal, 0, 0, 0, false, false));
    group.add(makeBox(0.054, 0.052, 0.21, tanAccent, 0, -0.044, 0.015, false, false));
    // Full-length Picatinny rail
    group.add(makeBox(0.038, 0.014, 0.44, gunmetal, 0, 0.042, -0.1, false, false));
    // Perforated quad handguard
    group.add(makeBox(0.054, 0.058, 0.24, tanAccent, 0, 0.002, -0.24, false, false));
    // Free-float barrel & muzzle brake
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.24, 10), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.008, -0.44);
    group.add(barrel);
    const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.06, 10), gunmetal);
    brake.rotation.x = Math.PI / 2;
    brake.position.set(0, 0.008, -0.56);
    group.add(brake);
    // Holographic optic: EOTech EXPS3 with turret knobs, emitter window and 68 MOA ring reticle
    addHolographicOptic(group, 0, 0.052, -0.02, polymer, opticGlass, reticleDot);
    // Angled foregrip
    const grip = makeBox(0.032, 0.088, 0.04, polymer, 0, -0.064, -0.22, false, false);
    grip.rotation.x = 0.24;
    group.add(grip);
    // Curved magazine
    const mag = makeBox(0.032, 0.16, 0.058, polymer, 0, -0.125, -0.04, false, false);
    mag.rotation.x = -0.14;
    group.add(mag);
    // Rear stock buffer tube
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), gunmetal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.01, 0.2);
    group.add(tube);
    // Charging handle / reciprocating bolt carrier
    const bolt = makeBox(0.014, 0.02, 0.07, new THREE.MeshStandardMaterial({ color: 0x8f969e, roughness: 0.18, metalness: 0.95, envMapIntensity: 1.3 }), 0.032, 0.012, -0.01, false, false);
    group.add(bolt);

    // Support left hand gripping angled foregrip with articulated fingers
    buildTacticalHand(group, -0.022, -0.078, -0.22, -1, gloveMat, knuckleMat, sleeveMat, 0.18, 0.25, -0.35);
    buildTacticalHand(group, 0.018, -0.088, 0.085, 1, gloveMat, knuckleMat, sleeveMat, -0.22, 0, 0.08);

    // Side tactical laser/light module (PEQ-style rail box)
    group.add(makeBox(0.028, 0.026, 0.082, tanAccent, 0.034, 0.022, -0.28, false, false));

    muzzleFlash.position.set(0, 0.008, -0.62);
    muzzleFlash.scale.set(1.25, 1.25, 2.2);
    group.add(muzzleFlash);

    return { group, muzzleFlash, slideOrBolt: bolt };
  }

  if (weaponId === 'mp5-tactical') {
    // Compact MP5-SD suppressed submachine gun
    group.add(makeBox(0.048, 0.064, 0.25, gunmetal, 0, 0.004, -0.02, false, false));
    // Rounded polymer lower trigger housing
    group.add(makeBox(0.044, 0.042, 0.17, polymer, 0, -0.042, 0.03, false, false));
    // Top Picatinny rail + compact red dot (Aimpoint T2 style)
    group.add(makeBox(0.032, 0.012, 0.2, gunmetal, 0, 0.04, -0.03, false, false));
    addReflexOptic(group, 0, 0.052, -0.02, polymer, opticGlass, reticleDot);
    // Integrated cylindrical suppressor shroud
    const sdShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 12), polymer);
    sdShroud.rotation.x = Math.PI / 2;
    sdShroud.position.set(0, 0.006, -0.24);
    group.add(sdShroud);
    const sdTip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.1, 10), gunmetal);
    sdTip.rotation.x = Math.PI / 2;
    sdTip.position.set(0, 0.006, -0.39);
    group.add(sdTip);
    // Vertical stubby foregrip
    group.add(makeBox(0.028, 0.088, 0.034, polymer, 0, -0.062, -0.18, false, false));
    // Curved 9mm stick magazine
    const smgMag = makeBox(0.024, 0.165, 0.042, gunmetal, 0, -0.12, -0.06, false, false);
    smgMag.rotation.x = -0.16;
    group.add(smgMag);
    // Retractable dual-rail stock
    group.add(makeBox(0.01, 0.014, 0.2, gunmetal, -0.024, 0.004, 0.17, false, false));
    group.add(makeBox(0.01, 0.014, 0.2, gunmetal, 0.024, 0.004, 0.17, false, false));
    // Reciprocating cocking handle (left side)
    const cockingHandle = makeBox(0.016, 0.016, 0.05, new THREE.MeshStandardMaterial({ color: 0x8f969e, roughness: 0.18, metalness: 0.95, envMapIntensity: 1.3 }), -0.032, 0.026, -0.13, false, false);
    group.add(cockingHandle);

    // Gloved hands & sleeves
    buildTacticalHand(group, -0.02, -0.072, -0.18, -1, gloveMat, knuckleMat, sleeveMat, 0.18, 0.25, -0.32);
    buildTacticalHand(group, 0.016, -0.084, 0.08, 1, gloveMat, knuckleMat, sleeveMat, -0.15, 0, 0.06);

    muzzleFlash.position.set(0, 0.006, -0.46);
    muzzleFlash.scale.set(0.9, 0.9, 1.5);
    group.add(muzzleFlash);

    return { group, muzzleFlash, slideOrBolt: cockingHandle };
  }

  if (weaponId === 'm870-breacher') {
    // Tactical 12-gauge pump-action shotgun
    group.add(makeBox(0.054, 0.074, 0.28, gunmetal, 0, 0, -0.02, false, false));
    // Heavy steel barrel + under-barrel tubular magazine
    const sgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.018, 0.56, 12), gunmetal);
    sgBarrel.rotation.x = Math.PI / 2;
    sgBarrel.position.set(0, 0.022, -0.4);
    group.add(sgBarrel);
    const sgTube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 12), gunmetal);
    sgTube.rotation.x = Math.PI / 2;
    sgTube.position.set(0, -0.016, -0.36);
    group.add(sgTube);
    // Low-profile reflex optic on receiver (Shield RMS style)
    addReflexOptic(group, 0, 0.044, -0.03, polymer, opticGlass, reticleDot);
    // Side saddle red shotgun shells
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xa83226, roughness: 0.5, metalness: 0.2 });
    for (let i = 0; i < 4; i++) {
      group.add(makeBox(0.012, 0.046, 0.016, shellMat, -0.033, 0.002, -0.06 + i * 0.028, false, false));
    }
    // Reciprocating ribbed pump forend
    const pump = new THREE.Group();
    pump.add(makeBox(0.056, 0.056, 0.17, polymer, 0, -0.022, -0.32, false, false));
    for (let r = 0; r < 5; r++) {
      pump.add(makeBox(0.06, 0.008, 0.012, gunmetal, 0, -0.046, -0.26 - r * 0.03, false, false));
    }
    // Left support hand rides with the pump forend
    buildTacticalHand(pump, -0.02, -0.056, -0.32, -1, gloveMat, knuckleMat, sleeveMat, 0.14, 0.18, -0.28);
    group.add(pump);

    // Pistol grip & collapsible tactical stock
    const sgGrip = makeBox(0.038, 0.115, 0.05, polymer, 0, -0.075, 0.14, false, false);
    sgGrip.rotation.x = 0.34;
    group.add(sgGrip);
    group.add(makeBox(0.042, 0.085, 0.2, polymer, 0, -0.015, 0.24, false, false));

    buildTacticalHand(group, 0.016, -0.08, 0.13, 1, gloveMat, knuckleMat, sleeveMat, -0.15, 0, 0.06);

    muzzleFlash.position.set(0, 0.022, -0.71);
    muzzleFlash.scale.set(2.2, 2.2, 2.8);
    group.add(muzzleFlash);

    return { group, muzzleFlash, slideOrBolt: pump };
  }

  if (weaponId === 'l96-ghost') {
    // Olive chassis L96A1 / AWP bolt-action sniper rifle
    const oliveChassis = new THREE.MeshStandardMaterial({
      color: 0x3f4c36,
      roughness: 0.72,
      metalness: 0.14,
    });
    // Receiver & olive chassis body
    group.add(makeBox(0.056, 0.072, 0.48, oliveChassis, 0, -0.016, -0.04, false, false));
    group.add(makeBox(0.046, 0.046, 0.26, gunmetal, 0, 0.026, -0.04, false, false));
    // Thumbhole stock + cheek riser
    group.add(makeBox(0.048, 0.095, 0.22, oliveChassis, 0, -0.03, 0.26, false, false));
    group.add(makeBox(0.044, 0.028, 0.14, polymer, 0, 0.032, 0.24, false, false));
    // Box magazine (.338)
    group.add(makeBox(0.034, 0.105, 0.072, gunmetal, 0, -0.088, -0.06, false, false));
    // Long fluted barrel & heavy muzzle brake
    const snBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.62, 12), gunmetal);
    snBarrel.rotation.x = Math.PI / 2;
    snBarrel.position.set(0, 0.02, -0.52);
    group.add(snBarrel);
    group.add(makeBox(0.034, 0.03, 0.085, gunmetal, 0, 0.02, -0.84, false, false));
    // Folded tactical bipod beneath forend
    group.add(makeBox(0.014, 0.016, 0.2, polymer, -0.026, -0.052, -0.34, false, false));
    group.add(makeBox(0.014, 0.016, 0.2, polymer, 0.026, -0.052, -0.34, false, false));
    // High-power sniper scope tube, bell, rings & turrets
  const scopeMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.28, metalness: 0.85, envMapIntensity: 1.1 });
    group.add(makeBox(0.036, 0.028, 0.026, gunmetal, 0, 0.056, -0.08, false, false));
    group.add(makeBox(0.036, 0.028, 0.026, gunmetal, 0, 0.056, 0.02, false, false));
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.32, 12), scopeMat);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.082, -0.04);
    group.add(scopeTube);
    const scopeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.02, 0.1, 14), scopeMat);
    scopeBell.rotation.x = Math.PI / 2;
    scopeBell.position.set(0, 0.082, -0.22);
    group.add(scopeBell);
    // Turrets
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.028, 10), gunmetal);
    turret.position.set(0, 0.106, -0.03);
    group.add(turret);
    // Windage turret (left side)
    const windTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.024, 10), gunmetal);
    windTurret.rotation.z = Math.PI / 2;
    windTurret.position.set(-0.030, 0.082, -0.03);
    group.add(windTurret);
    // Turret knurling (thin grooves)
    for (let kn = 0; kn < 6; kn++) {
      const knob = makeBox(0.004, 0.003, 0.022, gunmetal, 0, 0.118, -0.03, false, false);
      knob.rotation.y = kn * Math.PI / 3;
      group.add(knob);
    }
    // Sun shade extension on objective bell
    const sunShade = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.06, 14), scopeMat);
    sunShade.rotation.x = Math.PI / 2;
    sunShade.position.set(0, 0.082, -0.29);
    group.add(sunShade);
    group.add(createSightReticle('scope', 0.030, 0, 0.082, -0.10));
    // Rubber eye cup at rear of scope
    const eyeCup = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.021, 0.018, 14), new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.95, metalness: 0.0 }));
    eyeCup.rotation.x = Math.PI / 2;
    eyeCup.position.set(0, 0.082, 0.14);
    group.add(eyeCup);
    // Parallax/Side focus knob (left side of scope)
    const parallax = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.014, 10), scopeMat);
    parallax.rotation.z = Math.PI / 2;
    parallax.position.set(-0.028, 0.082, -0.14);
    group.add(parallax);
    // Diopter adjustment ring at rear
    const diopter = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 12), scopeMat);
    diopter.rotation.x = Math.PI / 2;
    diopter.position.set(0, 0.082, 0.14);
    group.add(diopter);
    // Bolt handle (reciprocates cleanly on shot)
    const boltHandle = new THREE.Group();
    boltHandle.add(makeBox(0.056, 0.012, 0.012, gunmetal, 0.042, 0.028, 0.05, false, false));
    const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), polymer);
    boltKnob.position.set(0.072, 0.018, 0.05);
    boltHandle.add(boltKnob);
    group.add(boltHandle);

    // Gloved hands & sleeves
    buildTacticalHand(group, -0.02, -0.058, -0.22, -1, gloveMat, knuckleMat, sleeveMat, 0.18, 0.22, -0.32);
    buildTacticalHand(group, 0.016, -0.078, 0.12, 1, gloveMat, knuckleMat, sleeveMat, -0.15, 0, 0.06);

    muzzleFlash.position.set(0, 0.02, -0.92);
    muzzleFlash.scale.set(1.6, 1.6, 2.8);
    group.add(muzzleFlash);

    return { group, muzzleFlash, slideOrBolt: boltHandle };
  }

  if (weaponId === 'akr-74') {
    // AK-pattern receiver: trunnion + stamped magazine well + dust cover with taper
    group.add(makeBox(0.054, 0.062, 0.14, gunmetal, 0, 0.004, -0.05, false, false));
    group.add(makeBox(0.05, 0.05, 0.12, gunmetal, 0, 0.03, 0.06, false, false));
    const dustCover = makeBox(0.052, 0.026, 0.22, gunmetal, 0, 0.052, -0.03, false, false);
    dustCover.rotation.x = -0.015;
    group.add(dustCover);
    // Wooden furniture: handguard with cooling grooves + glazed grip
    group.add(makeBox(0.054, 0.048, 0.08, tanAccent, 0, -0.002, -0.17, false, false));
    for (let groove = 0; groove < 3; groove++) {
      group.add(makeBox(0.056, 0.006, 0.012, gunmetal, 0, 0.012 - groove * 0.014, -0.17, false, false));
    }
    const akrGrip = makeBox(0.036, 0.09, 0.05, tanAccent, 0, -0.07, 0.035, false, false);
    akrGrip.rotation.x = 0.3;
    group.add(akrGrip);
    // Barrel assembly: gas block, slant brake, stepped profile
    const gasBlock = makeBox(0.026, 0.03, 0.032, gunmetal, 0, 0.03, -0.3, false, false);
    gasBlock.rotation.z = 0.1;
    group.add(gasBlock);
    // Classic AK iron sights: front post with protective wings + rear tangent notch
    addIronSights(group, 0, 0.042, -0.30, 0, 0.052, 0.06, gunmetal, reticleDot);
    const akrBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.26, 12), gunmetal);
    akrBarrel.rotation.x = Math.PI / 2;
    akrBarrel.position.set(0, 0.012, -0.34);
    group.add(akrBarrel);
    const akrBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.05, 12), gunmetal);
    akrBrake.rotation.x = Math.PI / 2;
    akrBrake.rotation.z = 0.35;
    akrBrake.position.set(0, 0.012, -0.49);
    group.add(akrBrake);
    // Buttstock with cheek riser
    const akrStock = makeBox(0.044, 0.055, 0.2, tanAccent, 0, -0.024, 0.25, false, false);
    akrStock.rotation.x = 0.02;
    group.add(akrStock);
    group.add(makeBox(0.04, 0.02, 0.08, tanAccent, 0, 0.014, 0.33, false, false));
    // Curved AK magazine: three tapered segments
    const magSegments: Array<[number, number]> = [
      [-0.045, 0.05],
      [-0.09, 0.046],
      [-0.128, 0.04],
    ];
    let magAngle = 0;
    for (const [magY, magW] of magSegments) {
      const seg = makeBox(magW, 0.042, 0.068, polymer, 0, magY, -0.015, false, false);
      seg.rotation.x = magAngle;
      magAngle += 0.16;
      group.add(seg);
    }
    // Charging handle (bolt) + safety lever detail
    const bolt = makeBox(0.024, 0.018, 0.046, polymer, 0.038, 0.028, 0.02, false, false);
    group.add(bolt);
    const safetyLever = makeBox(0.01, 0.016, 0.06, gunmetal, -0.031, -0.012, 0.02, false, false);
    safetyLever.rotation.x = 0.5;
    group.add(safetyLever);
    buildTacticalHand(group, 0.014, -0.082, 0.045, 1, gloveMat, knuckleMat, sleeveMat, 0.22, 0, 0);
    buildTacticalHand(group, -0.014, -0.032, -0.2, -1, gloveMat, knuckleMat, sleeveMat, 0.1, 0.2, -0.15);
    muzzleFlash.position.set(0, 0.012, -0.54);
    group.add(muzzleFlash);
    return { group, muzzleFlash, slideOrBolt: bolt };
  }

  if (weaponId === 'vector-9') {
    // Ultra-compact SMG: two-tone polymer chassis with ribbed shroud
    group.add(makeBox(0.05, 0.066, 0.19, polymer, 0, 0, 0, false, false));
    group.add(makeBox(0.054, 0.03, 0.12, polymer, 0, 0.038, 0.0, false, false));
    for (let rib = 0; rib < 4; rib++) {
      group.add(makeBox(0.05, 0.008, 0.014, gunmetal, 0, 0.012, -0.1 + rib * 0.03, false, false));
    }
    // Short barrel + conical suppressor-ready tip
    const vectorBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.09, 12), gunmetal);
    vectorBarrel.rotation.x = Math.PI / 2;
    vectorBarrel.position.set(0, 0.01, -0.26);
    group.add(vectorBarrel);
    const vectorTip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.05, 12), gunmetal);
    vectorTip.rotation.x = Math.PI / 2;
    vectorTip.position.set(0, 0.01, -0.32);
    group.add(vectorTip);
    // Thumbhole stock with spine
    group.add(makeBox(0.044, 0.055, 0.12, polymer, 0, -0.008, 0.15, false, false));
    group.add(makeBox(0.04, 0.018, 0.1, polymer, 0, 0.026, 0.16, false, false));
    // Angled foregrip + mag in grip
    const foregrip = makeBox(0.03, 0.085, 0.042, polymer, 0, -0.06, -0.19, false, false);
    foregrip.rotation.x = 0.32;
    group.add(foregrip);
    group.add(makeBox(0.038, 0.05, 0.05, gunmetal, 0, -0.055, 0.02, false, false));
    // Picatinny rail with slots
    for (let slot = 0; slot < 5; slot++) {
      group.add(makeBox(0.03, 0.006, 0.014, gunmetal, 0, 0.056, -0.14 + slot * 0.028, false, false));
    }
    // Compact micro red dot on top rail (C&G type)
    addReflexOptic(group, 0, 0.062, -0.02, polymer, opticGlass, reticleDot);
    const vectorBolt = makeBox(0.024, 0.018, 0.04, gunmetal, 0.032, 0.045, 0.02, false, false);
    group.add(vectorBolt);
    buildTacticalHand(group, 0.014, -0.075, 0.035, 1, gloveMat, knuckleMat, sleeveMat, 0.18, 0, 0);
    buildTacticalHand(group, -0.012, -0.078, -0.19, -1, gloveMat, knuckleMat, sleeveMat, 0.1, 0.2, -0.15);
    muzzleFlash.position.set(0, 0.01, -0.36);
    group.add(muzzleFlash);
    return { group, muzzleFlash, slideOrBolt: vectorBolt };
  }

  if (weaponId === 'breach-12') {
    // Semi-auto shotgun: vent rib, heat shield and receiver taper
    group.add(makeBox(0.06, 0.06, 0.16, gunmetal, 0, 0, 0, false, false));
    group.add(makeBox(0.056, 0.05, 0.1, polymer, 0, -0.04, 0.04, false, false));
    // Barrel with vent rib (bead front sight)
    const breachBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.36, 14), gunmetal);
    breachBarrel.rotation.x = Math.PI / 2;
    breachBarrel.position.set(0, 0.014, -0.28);
    group.add(breachBarrel);
    for (let vent = 0; vent < 5; vent++) {
      group.add(makeBox(0.008, 0.008, 0.05, gunmetal, -0.014, 0.032, -0.14 - vent * 0.06, false, false));
      group.add(makeBox(0.008, 0.008, 0.05, gunmetal, 0.014, 0.032, -0.14 - vent * 0.06, false, false));
    }
    group.add(makeBox(0.006, 0.012, 0.012, reticleDot, 0, 0.038, -0.44, false, false));
    // Rear notch sight on receiver
    group.add(makeBox(0.020, 0.010, 0.010, gunmetal, 0, 0.036, 0.03, false, false));
    group.add(makeBox(0.005, 0.012, 0.010, gunmetal, -0.007, 0.039, 0.03, false, false));
    group.add(makeBox(0.005, 0.012, 0.010, gunmetal, 0.007, 0.039, 0.03, false, false));
    // Tube magazine with cap
    const tubeMag = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 12), gunmetal);
    tubeMag.rotation.x = Math.PI / 2;
    tubeMag.position.set(0, -0.024, -0.24);
    group.add(tubeMag);
    const tubeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 12), gunmetal);
    tubeCap.rotation.x = Math.PI / 2;
    tubeCap.position.set(0, -0.024, -0.39);
    group.add(tubeCap);
    // Pump handle (ribed)
    const pump = makeBox(0.05, 0.03, 0.08, polymer, 0, -0.024, -0.2, false, false);
    group.add(pump);
    // Stock with recoil pad
    group.add(makeBox(0.05, 0.05, 0.18, tanAccent, 0, -0.014, 0.19, false, false));
    group.add(makeBox(0.052, 0.07, 0.03, polymer, 0, -0.02, 0.29, false, false));
    const breachBolt = makeBox(0.03, 0.022, 0.05, gunmetal, 0.036, 0.03, -0.02, false, false);
    group.add(breachBolt);
    buildTacticalHand(group, 0.014, -0.07, 0.07, 1, gloveMat, knuckleMat, sleeveMat, 0.15, 0, 0);
    buildTacticalHand(group, -0.012, -0.04, -0.2, -1, gloveMat, knuckleMat, sleeveMat, 0.1, 0.2, -0.15);
    muzzleFlash.position.set(0, 0.014, -0.48);
    muzzleFlash.scale.set(1.1, 1.1, 2);
    group.add(muzzleFlash);
    return { group, muzzleFlash, slideOrBolt: pump };
  }

  if (weaponId === 'longbow-dmr') {
    // Long-range DMR: free-float chassis, flared magwell, precision scope
    group.add(makeBox(0.05, 0.062, 0.2, polymer, 0, 0, -0.02, false, false));
    group.add(makeBox(0.046, 0.03, 0.12, polymer, 0, 0.034, 0.04, false, false));
    // Barrel with stepped profile + suppressor threads
    const dmrBarrelA = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.3, 12), gunmetal);
    dmrBarrelA.rotation.x = Math.PI / 2;
    dmrBarrelA.position.set(0, 0.012, -0.25);
    group.add(dmrBarrelA);
    const dmrBarrelB = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.16, 12), gunmetal);
    dmrBarrelB.rotation.x = Math.PI / 2;
    dmrBarrelB.position.set(0, 0.012, -0.46);
    group.add(dmrBarrelB);
    const dmrBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 12), gunmetal);
    dmrBrake.rotation.x = Math.PI / 2;
    dmrBrake.position.set(0, 0.012, -0.56);
    group.add(dmrBrake);
    // Precision scope: tube + objective bell + turrets + lens
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 12), gunmetal);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.062, 0.0);
    group.add(scopeTube);
    const scopeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.05, 12), gunmetal);
    scopeBell.rotation.x = Math.PI / 2;
    scopeBell.position.set(0, 0.062, -0.09);
    group.add(scopeBell);
    const scopeLens = new THREE.Mesh(new THREE.CircleGeometry(0.024, 12), opticGlass);
    scopeLens.position.set(0, 0.062, -0.115);
    group.add(scopeLens);
    // Elevation turret with knurled cap
    group.add(makeBox(0.012, 0.024, 0.012, gunmetal, 0.0, 0.042, 0.045, false, false));
    const dmrElevTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.018, 10), gunmetal);
    dmrElevTurret.position.set(0, 0.084, 0.0);
    group.add(dmrElevTurret);
    // Windage turret
    const dmrWindTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 10), gunmetal);
    dmrWindTurret.rotation.z = Math.PI / 2;
    dmrWindTurret.position.set(-0.028, 0.062, 0.0);
    group.add(dmrWindTurret);
    group.add(createSightReticle('scope', 0.030, 0, 0.062, -0.08));
    // Rubber eye cup
    const dmrEyeCup = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.021, 0.014, 14), new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.95, metalness: 0.0 }));
    dmrEyeCup.rotation.x = Math.PI / 2;
    dmrEyeCup.position.set(0, 0.062, 0.08);
    group.add(dmrEyeCup);
    // Sun shade
    const dmrShade = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.04, 12), gunmetal);
    dmrShade.rotation.x = Math.PI / 2;
    dmrShade.position.set(0, 0.062, -0.13);
    group.add(dmrShade);
    // Ring bases connecting scope to rail
    group.add(makeBox(0.036, 0.028, 0.026, gunmetal, 0, 0.036, 0.045, false, false));
    // Skeleton stock with adjustable cheek piece
    group.add(makeBox(0.042, 0.022, 0.2, polymer, 0, -0.012, 0.26, false, false));
    group.add(makeBox(0.044, 0.055, 0.045, polymer, 0, -0.038, 0.34, false, false));
    group.add(makeBox(0.036, 0.026, 0.09, polymer, 0, 0.012, 0.3, false, false));
    // Magwell + magazine
    group.add(makeBox(0.044, 0.024, 0.08, gunmetal, 0, -0.044, -0.03, false, false));
    group.add(makeBox(0.038, 0.07, 0.055, polymer, 0, -0.09, -0.03, false, false));
    const dmrBolt = makeBox(0.024, 0.02, 0.05, gunmetal, 0.034, 0.028, 0.05, false, false);
    group.add(dmrBolt);
    buildTacticalHand(group, 0.014, -0.07, 0.06, 1, gloveMat, knuckleMat, sleeveMat, 0.15, 0, 0);
    buildTacticalHand(group, -0.014, -0.032, -0.26, -1, gloveMat, knuckleMat, sleeveMat, 0.1, 0.2, -0.15);
    muzzleFlash.position.set(0, 0.012, -0.62);
    group.add(muzzleFlash);
    return { group, muzzleFlash, slideOrBolt: dmrBolt };
  }

  if (weaponId === 'judge-357') {
    // Exposed-cylinder revolver: vented shroud, fluted cylinder, half-cock hammer
    group.add(makeBox(0.036, 0.03, 0.09, gunmetal, 0, 0.004, 0.0, false, false));
    // Barrel with vent rib shroud
    const judgeBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.12, 12), gunmetal);
    judgeBarrel.rotation.x = Math.PI / 2;
    judgeBarrel.position.set(0, 0.012, -0.14);
    group.add(judgeBarrel);
    group.add(makeBox(0.024, 0.01, 0.1, gunmetal, 0, 0.03, -0.13, false, false));
    group.add(makeBox(0.024, 0.008, 0.03, gunmetal, 0, 0.02, -0.19, false, false));
    // Front sight blade on barrel
    group.add(makeBox(0.005, 0.014, 0.005, reticleDot, 0, 0.033, -0.19, false, false));
    // Rear notch cut into topstrap
    group.add(makeBox(0.005, 0.010, 0.008, gunmetal, -0.006, 0.040, 0.03, false, false));
    group.add(makeBox(0.005, 0.010, 0.008, gunmetal, 0.006, 0.040, 0.03, false, false));
    // Fluted cylinder: main drum + flutes as inset boxes
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.052, 10), gunmetal);
    cylinder.rotation.x = Math.PI / 2;
    cylinder.position.set(0, 0.006, -0.018);
    group.add(cylinder);
    for (let flute = 0; flute < 3; flute++) {
      const fluteBox = makeBox(0.006, 0.02, 0.054, polymer, -0.014 + flute * 0.014, 0.006, -0.018, false, false);
      fluteBox.rotation.z = 0.2 * (flute - 1);
      group.add(fluteBox);
    }
    // Frame topstrap + hammer with spur
    group.add(makeBox(0.03, 0.008, 0.1, gunmetal, 0, 0.036, -0.02, false, false));
    const hammer = makeBox(0.012, 0.026, 0.018, gunmetal, 0, 0.04, 0.045, false, false);
    hammer.rotation.x = -0.3;
    group.add(hammer);
    // Trigger guard + trigger
    const guard = makeBox(0.008, 0.02, 0.036, gunmetal, 0, -0.034, -0.015, false, false);
    group.add(guard);
    group.add(makeBox(0.008, 0.018, 0.008, gunmetal, 0, -0.024, -0.02, false, false));
    // Walnut grip with diamond inlay hint
    const judgeGrip = makeBox(0.034, 0.095, 0.048, tanAccent, 0, -0.062, 0.032, false, false);
    judgeGrip.rotation.x = 0.26;
    group.add(judgeGrip);
    group.add(makeBox(0.02, 0.024, 0.02, gunmetal, 0, -0.05, 0.02, false, false));
    buildTacticalHand(group, 0.014, -0.068, 0.038, 1, gloveMat, knuckleMat, sleeveMat, 0.15, 0, 0);
    muzzleFlash.position.set(0, 0.012, -0.215);
    group.add(muzzleFlash);
    return { group, muzzleFlash, slideOrBolt: cylinder };
  }

  // CORP-9 Tactical Sidearm (composite pistol)
  // Polymer lower frame
  group.add(makeBox(0.036, 0.032, 0.19, polymer, 0, 0, -0.05, false, false));
  // Textured angled grip
  const pistolGrip = makeBox(0.034, 0.125, 0.052, polymer, 0, -0.07, 0.02, false, false);
  pistolGrip.rotation.x = 0.22;
  group.add(pistolGrip);
  // Magazine baseplate
  group.add(makeBox(0.036, 0.016, 0.056, tanAccent, 0, -0.132, 0.035, false, false));
  // Under-barrel tactical light block
  group.add(makeBox(0.03, 0.026, 0.068, polymer, 0, -0.024, -0.105, false, false));
  // Reciprocating metal slide
  const slide = new THREE.Group();
  slide.add(makeBox(0.038, 0.034, 0.2, gunmetal, 0, 0.032, -0.048, false, false));
  // Front & rear tritium iron sights with serrated rear post
  slide.add(makeBox(0.007, 0.012, 0.012, reticleDot, 0, 0.052, -0.132, false, false));
  slide.add(makeBox(0.010, 0.008, 0.008, gunmetal, 0, 0.054, -0.132, false, false));
  slide.add(makeBox(0.012, 0.012, 0.014, gunmetal, -0.011, 0.052, 0.036, false, false));
  slide.add(makeBox(0.012, 0.012, 0.014, gunmetal, 0.011, 0.052, 0.036, false, false));
  slide.add(makeBox(0.006, 0.006, 0.010, reticleDot, -0.011, 0.052, 0.032, false, false));
  slide.add(makeBox(0.006, 0.006, 0.010, reticleDot, 0.011, 0.052, 0.032, false, false));
  group.add(slide);

  // Extended barrel tip
  const pBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.05, 10), gunmetal);
  pBarrel.rotation.x = Math.PI / 2;
  pBarrel.position.set(0, 0.034, -0.16);
  group.add(pBarrel);

  // Dual-hand tactical pistol grip wrap & wrist cuffs
  buildTacticalHand(group, 0.014, -0.068, 0.026, 1, gloveMat, knuckleMat, sleeveMat, 0.2, 0, 0);
  buildTacticalHand(group, -0.018, -0.072, 0.015, -1, gloveMat, knuckleMat, sleeveMat, 0.22, -0.24, 0.15);

  muzzleFlash.position.set(0, 0.034, -0.22);
  muzzleFlash.scale.set(0.95, 0.95, 1.8);
  group.add(muzzleFlash);

  return { group, muzzleFlash, slideOrBolt: slide };
}

// --- Shared lightweight material palette for tactical props, vehicles, squad, and K-9 ---
let _propMats: Record<string, THREE.MeshStandardMaterial> = {};
let _propTextures: ProceduralTextureSet | null = null;

export function resetPropMaterialCache(textures?: ProceduralTextureSet): void {
  _propMats = {};
  _propTextures = textures ?? null;
}

function applyPropTexture(key: string, material: THREE.MeshStandardMaterial): void {
  if (!_propTextures) return;

  const paintMetalKeys = new Set([
    'drumOlive', 'drumRust', 'drumBlue', 'drumRim',
    'humveeOlive', 'humveeDark', 'humveeSteel', 'humveeTire',
    'genYellow', 'genSteel', 'fenceSteel', 'fenceWire',
    'opGun', 'opHelmet', 'opRadio', 'opHeadset',
  ]);
  const fabricKeys = new Set([
    'bagLight', 'bagDark',
    'opMulticam', 'opFlight', 'opVest', 'opBoot', 'opGhillie',
    'opPouch', 'opBalaclava', 'opShemagh', 'k9Tan', 'k9Mask', 'k9Harness',
  ]);

  if (paintMetalKeys.has(key)) {
    material.map = _propTextures.paintColor;
    material.roughnessMap = key === 'humveeTire' ? _propTextures.fabricRoughness : _propTextures.paintRoughness;
    material.roughness = 1;
    material.needsUpdate = true;
  } else if (fabricKeys.has(key)) {
    material.map = _propTextures.fabricColor;
    material.roughnessMap = _propTextures.fabricRoughness;
    material.roughness = 1;
    material.needsUpdate = true;
  }
}

function getPropMat(key: string, params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  let m = _propMats[key];
  if (!m) {
    m = new THREE.MeshStandardMaterial(params);
    applyPropTexture(key, m);
    _propMats[key] = m;
  }
  return m;
}

/**
 * Stacked sandbag defensive wall inspired by the Environment & Prop Library sheet.
 */
export function buildSandbagWall(length = 3.2, castShadow = true): THREE.Group {
  const group = new THREE.Group();
  const bagLight = getPropMat('bagLight', { color: 0xa49270, roughness: 0.94, metalness: 0.02 });
  const bagDark = getPropMat('bagDark', { color: 0x8d7b5b, roughness: 0.95, metalness: 0.02 });

  const bagGeo = new THREE.BoxGeometry(0.68, 0.21, 0.36);
  const rows = 4;
  const cols = Math.max(3, Math.round(length / 0.68));
  const lightMatrices: THREE.Matrix4[] = [];
  const darkMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  for (let r = 0; r < rows; r++) {
    const rowOffset = (r % 2) * 0.18 - 0.09;
    const zOffset = r < 2 ? 0.18 : 0.02;
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * 0.64 + rowOffset;
      dummy.position.set(x, 0.105 + r * 0.2, -zOffset * ((r % 2) === 0 ? 0.45 : -0.45));
      dummy.rotation.set(0, ((r * 7 + c * 3) % 5 - 2) * 0.04, 0);
      dummy.updateMatrix();
      if ((r + c) % 2 === 0) lightMatrices.push(dummy.matrix.clone());
      else darkMatrices.push(dummy.matrix.clone());
    }
    if (r < 2) {
      for (let c = 0; c < cols - 1; c++) {
        const x = (c - (cols - 2) / 2) * 0.66;
        dummy.position.set(x, 0.105 + r * 0.2, 0.24);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        darkMatrices.push(dummy.matrix.clone());
      }
    }
  }

  for (const [mats, mat] of [
    [lightMatrices, bagLight],
    [darkMatrices, bagDark],
  ] as const) {
    if (mats.length === 0) continue;
    const inst = new THREE.InstancedMesh(bagGeo, mat, mats.length);
    mats.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    group.add(inst);
  }
  return group;
}

/**
 * Cluster of 3 weathered military steel fuel drums (olive, rust, slate blue).
 */
export function buildFuelDrums(castShadow = true): THREE.Group {
  const group = new THREE.Group();
  const drumOlive = getPropMat('drumOlive', { color: 0x4b5742, roughness: 0.64, metalness: 0.42 });
  const drumRust = getPropMat('drumRust', { color: 0x7b4c32, roughness: 0.72, metalness: 0.35 });
  const drumBlue = getPropMat('drumBlue', { color: 0x384e63, roughness: 0.58, metalness: 0.48 });
  const rimMat = getPropMat('drumRim', { color: 0x262a2e, roughness: 0.45, metalness: 0.78 });

  const bodyGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.92, 12);
  const ribGeo = new THREE.CylinderGeometry(0.315, 0.315, 0.045, 12);

  const specs: Array<[number, number, THREE.MeshStandardMaterial]> = [
    [-0.36, -0.22, drumOlive],
    [0.34, -0.18, drumRust],
    [-0.02, 0.36, drumBlue],
  ];
  const ribs = new THREE.InstancedMesh(ribGeo, rimMat, specs.length * 2);
  const dummy = new THREE.Object3D();
  let ri = 0;
  for (const [x, z, mat] of specs) {
    const body = new THREE.Mesh(bodyGeo, mat);
    body.position.set(x, 0.46, z);
    body.castShadow = castShadow;
    body.receiveShadow = true;
    group.add(body);
    for (const ry of [0.22, 0.72]) {
      dummy.position.set(x, ry, z);
      dummy.updateMatrix();
      ribs.setMatrixAt(ri++, dummy.matrix);
    }
  }
  ribs.instanceMatrix.needsUpdate = true;
  group.add(ribs);
  return group;
}

/**
 * Armored tactical Humvee vehicle matching the olive-drab concept sheet silhouette.
 */
export function buildTacticalHumvee(castShadow = true): THREE.Group {
  const group = new THREE.Group();
  const armorOlive = getPropMat('humveeOlive', { color: 0x5c634b, roughness: 0.74, metalness: 0.24 });
  const armorDark = getPropMat('humveeDark', { color: 0x3b4032, roughness: 0.7, metalness: 0.32 });
  const steelMat = getPropMat('humveeSteel', { color: 0x262b30, roughness: 0.42, metalness: 0.78 });
  const tireMat = getPropMat('humveeTire', { color: 0x1a1c1e, roughness: 0.9, metalness: 0.08 });
  const glassMat = getPropMat('humveeGlass', { color: 0x1e2c35, roughness: 0.14, metalness: 0.85 });
  const headlightMat = getPropMat('humveeLight', {
    color: 0xfff0c8,
    emissive: 0xffd27a,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  // Lower armored chassis hull (facing -Z)
  group.add(makeBox(2.26, 0.62, 4.72, armorOlive, 0, 0.78, 0, castShadow, true));
  // Sloped armored hood & front grille guard
  group.add(makeBox(2.12, 0.38, 1.48, armorOlive, 0, 1.18, -1.55, castShadow, true));
  group.add(makeBox(1.5, 0.28, 0.12, steelMat, 0, 1.12, -2.32, false, true));
  // Heavy front & rear bumpers
  group.add(makeBox(2.34, 0.26, 0.26, steelMat, 0, 0.62, -2.4, castShadow, true));
  group.add(makeBox(2.34, 0.26, 0.24, steelMat, 0, 0.62, 2.38, castShadow, true));
  // Headlights
  group.add(makeBox(0.24, 0.18, 0.06, headlightMat, -0.78, 1.16, -2.3, false, false));
  group.add(makeBox(0.24, 0.18, 0.06, headlightMat, 0.78, 1.16, -2.3, false, false));
  // Armored crew cabin + rear slant
  group.add(makeBox(2.14, 0.78, 2.88, armorOlive, 0, 1.48, 0.56, castShadow, true));
  // Armored windshield panes (split center mullion)
  group.add(makeBox(0.84, 0.42, 0.08, glassMat, -0.48, 1.56, -0.89, false, false));
  group.add(makeBox(0.84, 0.42, 0.08, glassMat, 0.48, 1.56, -0.89, false, false));
  // Side armored windows
  for (const sx of [-1.08, 1.08]) {
    group.add(makeBox(0.06, 0.36, 0.78, glassMat, sx, 1.56, -0.1, false, false));
    group.add(makeBox(0.06, 0.36, 0.72, glassMat, sx, 1.56, 0.92, false, false));
  }
  // Roof rack + turret ring + mounted HMG silhouette
  group.add(makeBox(1.88, 0.12, 2.4, armorDark, 0, 1.92, 0.56, castShadow, true));
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.18, 12), steelMat);
  ring.position.set(0, 2.02, 0.25);
  ring.castShadow = castShadow;
  group.add(ring);
  const gunShield = makeBox(0.58, 0.42, 0.08, armorDark, 0, 2.24, -0.14, castShadow, true);
  group.add(gunShield);
  const mgBody = makeBox(0.14, 0.16, 0.65, steelMat, 0, 2.28, -0.18, castShadow, true);
  group.add(mgBody);
  const mgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.76, 8), steelMat);
  mgBarrel.rotation.x = Math.PI / 2;
  mgBarrel.position.set(0, 2.28, -0.84);
  group.add(mgBarrel);

  // Rear mounted spare tire & whip antenna
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.28, 12), tireMat);
  spare.rotation.x = Math.PI / 2;
  spare.position.set(0, 1.24, 2.46);
  group.add(spare);
  const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 1.75, 6), steelMat);
  whip.position.set(0.92, 2.74, 1.75);
  group.add(whip);

  // Four rugged military wheels
  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.38, 14);
  const hubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.41, 8);
  for (const [wx, wz] of [
    [-1.12, -1.62],
    [1.12, -1.62],
    [-1.12, 1.56],
    [1.12, 1.56],
  ]) {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.48, wz);
    tire.castShadow = castShadow;
    group.add(tire);
    const hub = new THREE.Mesh(hubGeo, armorDark);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.48, wz);
    group.add(hub);
  }
  return group;
}

/**
 * Yellow portable generator + tripod dual halogen floodlights.
 */
export function buildFloodlightGenerator(castShadow = true): THREE.Group {
  const group = new THREE.Group();
  const yellowMat = getPropMat('genYellow', { color: 0xd9a12b, roughness: 0.48, metalness: 0.25 });
  const steelMat = getPropMat('genSteel', { color: 0x262a2e, roughness: 0.45, metalness: 0.78 });
  const bulbMat = getPropMat('floodBulb', {
    color: 0xfff5d6,
    emissive: 0xffe09c,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  // Portable generator frame
  group.add(makeBox(0.76, 0.56, 0.52, yellowMat, 0.38, 0.34, 0.08, castShadow, true));
  group.add(makeBox(0.82, 0.08, 0.58, steelMat, 0.38, 0.04, 0.08, false, true));
  group.add(makeBox(0.8, 0.06, 0.56, steelMat, 0.38, 0.65, 0.08, false, true));

  // Tripod pole + legs
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 2.35, 8), steelMat);
  mast.position.set(-0.32, 1.18, -0.05);
  mast.castShadow = castShadow;
  group.add(mast);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.3;
    const leg = makeBox(0.04, 0.85, 0.04, steelMat, -0.32 + Math.cos(a) * 0.24, 0.36, -0.05 + Math.sin(a) * 0.24, false, true);
    leg.rotation.set(Math.sin(a) * 0.52, 0, -Math.cos(a) * 0.52);
    group.add(leg);
  }
  // Dual floodlight housings
  group.add(makeBox(0.68, 0.06, 0.08, steelMat, -0.32, 2.36, -0.05, false, true));
  for (const lx of [-0.52, -0.12]) {
    group.add(makeBox(0.26, 0.2, 0.14, yellowMat, lx, 2.48, -0.05, castShadow, true));
    group.add(makeBox(0.22, 0.15, 0.04, bulbMat, lx, 2.48, -0.12, false, false));
  }
  return group;
}

/**
 * Security chain-link / barbed-wire fence segment.
 */
export function buildBarbedFence(length = 9.0, castShadow = true): THREE.Group {
  const group = new THREE.Group();
  const steelMat = getPropMat('fenceSteel', { color: 0x4b5258, roughness: 0.48, metalness: 0.72 });
  const wireMat = getPropMat('fenceWire', {
    color: 0x6f777e,
    roughness: 0.6,
    metalness: 0.65,
    transparent: true,
    opacity: 0.42,
  });

  const postCount = Math.max(2, Math.round(length / 3.0) + 1);
  for (let i = 0; i < postCount; i++) {
    const px = -length / 2 + (i * length) / (postCount - 1);
    const post = makeBox(0.08, 2.35, 0.08, steelMat, px, 1.175, 0, castShadow, true);
    group.add(post);
    // Angled barbed-wire arm
    const arm = makeBox(0.05, 0.48, 0.05, steelMat, px, 2.52, 0.16, false, false);
    arm.rotation.x = 0.62;
    group.add(arm);
  }
  // Horizontal rails & semi-transparent mesh panel
  group.add(makeBox(length, 0.06, 0.06, steelMat, 0, 2.3, 0, false, false));
  group.add(makeBox(length, 0.05, 0.05, steelMat, 0, 0.16, 0, false, false));
  group.add(makeBox(length, 2.1, 0.025, wireMat, 0, 1.22, 0, false, false));
  // Top razor wire coil bars
  for (const [wy, wz] of [
    [2.48, 0.14],
    [2.64, 0.28],
  ]) {
    group.add(makeBox(length, 0.035, 0.035, steelMat, 0, wy, wz, false, false));
  }
  return group;
}

export type OperatorRole = 'leader' | 'sniper' | 'heavy' | 'medic' | 'pilot' | 'specialist';

/**
 * Stylized real-world metric (~1.8m) tactical squad operator figure inspired by the
 * 5-Class Squad & Infantry/Specialist/Heavy reference sheets.
 */
export function buildOperatorFigure(role: OperatorRole, castShadow = true): THREE.Group {
  const group = new THREE.Group();

  // USEC-inspired materials (muted olive/tan, weathered)
  const multicam = getPropMat('opMulticam', { color: 0x5c5b44, roughness: 0.88, metalness: 0.06 });
  const flightSuit = getPropMat('opFlight', { color: 0x4b5346, roughness: 0.86, metalness: 0.08 });
  const vestMat = getPropMat('opVest', { color: 0x464538, roughness: 0.82, metalness: 0.14 });
  const bootMat = getPropMat('opBoot', { color: 0x3a3228, roughness: 0.88, metalness: 0.06 });
  const gunMat = getPropMat('opGun', { color: 0x22262a, roughness: 0.34, metalness: 0.84 });
  const ghillieMat = getPropMat('opGhillie', { color: 0x4c5238, roughness: 0.96, metalness: 0.02 });
  const beretMat = getPropMat('opBeret', { color: 0x7b1e24, roughness: 0.84, metalness: 0.04 });
  const helmetMat = getPropMat('opHelmet', { color: 0x4a4d3c, roughness: 0.62, metalness: 0.25 });
  const visorMat = getPropMat('opVisor', { color: 0x1c252b, roughness: 0.15, metalness: 0.85 });
  const medicPatch = getPropMat('opMedic', { color: 0xdcdad2, roughness: 0.6, metalness: 0.05 });
  const nitrileGlove = getPropMat('opNitrile', { color: 0x4a7290, roughness: 0.62, metalness: 0.05 });
  const balaclavaMat = getPropMat('opBalaclava', { color: 0x1e2224, roughness: 0.78, metalness: 0.03 });
  const shemaghMat = getPropMat('opShemagh', { color: 0x9a9482, roughness: 0.9, metalness: 0.02 });
  const pouchMat = getPropMat('opPouch', { color: 0x504e3e, roughness: 0.84, metalness: 0.1 });
  const radioMat = getPropMat('opRadio', { color: 0x2a2d30, roughness: 0.44, metalness: 0.72 });
  const headsetMat = getPropMat('opHeadset', { color: 0x35383a, roughness: 0.5, metalness: 0.6 });

  const bodyMat = role === 'pilot' ? flightSuit : multicam;
  const heavyScale = role === 'heavy' ? 1.14 : 1.0;
  const roundedOperatorBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    castShadow = true,
    receive = true,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receive;
    group.add(mesh);
    return mesh;
  };

  const addCapsule = (
    radius: number,
    length: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    rotation: [number, number, number] = [0, 0, 0],
    depthScale = 1,
    receive = true,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius * heavyScale, length, 2, 6), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.scale.z = depthScale;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receive;
    group.add(mesh);
    return mesh;
  };

  // Boots & organic legs
  for (const sx of [-0.13, 0.13]) {
    group.add(roundedOperatorBox(0.15, 0.13, 0.28, bootMat, sx, 0.07, 0.04, castShadow, true));
    addCapsule(0.086, 0.62, bodyMat, sx, 0.5, 0);
    group.add(roundedOperatorBox(0.115, 0.105, 0.055, vestMat, sx, 0.5, 0.105 * heavyScale, false, false));
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.075, 8), balaclavaMat);
  neck.position.set(0, 1.48, 0);
  neck.castShadow = castShadow;
  neck.receiveShadow = true;
  group.add(neck);

  const belt = roundedOperatorBox(0.34 * heavyScale, 0.055, 0.19, pouchMat, 0, 1.0, 0, castShadow, true);
  belt.rotation.x = 0.02;
  for (const sx of [-0.09, 0.09]) {
    group.add(roundedOperatorBox(0.075, 0.11, 0.05, pouchMat, sx, 0.87, 0.08, castShadow, true));
    group.add(roundedOperatorBox(0.095, 0.08, 0.09, bootMat, sx, 0.66, 0, castShadow, true));
  }

  // Human trunk: hips and chest are continuous rounded masses, not one flat slab
  addCapsule(0.175, 0.1, bodyMat, 0, 0.95, 0, [0, 0, 0], 0.8);
  addCapsule(0.2, 0.22, bodyMat, 0, 1.21, 0, [0, 0, 0], 0.76);

  // Compact plate carrier over the organic chest
  const vest = new THREE.Mesh(new RoundedBoxGeometry(0.4 * heavyScale, 0.42, 0.22 * heavyScale, 2, 0.07), vestMat);
  vest.position.set(0, 1.19, 0.025);
  vest.castShadow = castShadow;
  vest.receiveShadow = true;
  group.add(vest);

  // MOLLE magazine pouches on the chest rig
  for (const sx of [-0.115, 0, 0.115]) {
    group.add(roundedOperatorBox(0.085, 0.125, 0.06, pouchMat, sx, 1.15, 0.175, castShadow, true));
  }
  group.add(roundedOperatorBox(0.35, 0.022, 0.035, pouchMat, 0, 1.27, 0.165, false, false));
  group.add(roundedOperatorBox(0.35, 0.022, 0.035, pouchMat, 0, 1.1, 0.165, false, false));

  // Shoulder radio with whip antenna
  group.add(roundedOperatorBox(0.05, 0.095, 0.04, radioMat, 0.16, 1.37, -0.08, castShadow, true));
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.28, 6), radioMat);
  antenna.position.set(0.16, 1.52, -0.08);
  antenna.rotation.z = 0.08;
  group.add(antenna);

  // Rounded role gear (no full-width rectangular shells)
  if (role === 'heavy' || role === 'medic') {
    addCapsule(0.15, 0.24, vestMat, 0, 1.2, -0.19, [Math.PI / 2, 0, 0], 1, true);
  }
  if (role === 'medic') {
    group.add(roundedOperatorBox(0.1, 0.038, 0.018, medicPatch, 0, 1.31, 0.14, false, false));
    group.add(roundedOperatorBox(0.038, 0.1, 0.018, medicPatch, 0, 1.31, 0.14, false, false));
  }
  if (role === 'sniper') {
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      addCapsule(
        0.055 + (i % 3) * 0.012,
        0.18,
        ghillieMat,
        Math.cos(angle) * 0.22,
        1.12 + ((i % 4) - 1) * 0.1,
        -0.08 + Math.sin(angle) * 0.08,
        [0.3 * Math.sin(angle), 0, 0.3 * Math.cos(angle)],
        1,
        true,
      );
    }
  }

  // Carried rifle with explicit grip and support-hand sockets
  const weaponLength = role === 'sniper' ? 1.05 : role === 'heavy' ? 0.92 : 0.72;
  const weaponRig = new THREE.Group();
  weaponRig.name = 'weaponRig';
  weaponRig.position.set(0.025, 1.12, 0.22);
  weaponRig.rotation.set(0.2, -0.52, 0.04);
  group.add(weaponRig);

  weaponRig.add(roundedOperatorBox(0.05, 0.075, weaponLength * 0.66, gunMat, 0, 0, -weaponLength * 0.09, castShadow, true));
  weaponRig.add(roundedOperatorBox(0.04, 0.05, weaponLength * 0.34, vestMat, 0, 0.005, -weaponLength * 0.36, castShadow, true));
  const carriedBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, weaponLength * 0.34, 8), gunMat);
  carriedBarrel.rotation.x = Math.PI / 2;
  carriedBarrel.position.set(0, 0.012, -weaponLength * 0.58);
  carriedBarrel.castShadow = castShadow;
  weaponRig.add(carriedBarrel);
  weaponRig.add(roundedOperatorBox(0.035, 0.115, 0.062, vestMat, 0, -0.08, -weaponLength * 0.04, castShadow, true));
  weaponRig.add(roundedOperatorBox(0.04, 0.15, 0.058, vestMat, 0, -0.135, -weaponLength * 0.17, castShadow, true));
  weaponRig.add(roundedOperatorBox(0.045, 0.07, 0.2, vestMat, 0, -0.005, weaponLength * 0.28, castShadow, true));
  weaponRig.add(roundedOperatorBox(0.044, 0.03, 0.1, gunMat, 0, 0.055, -weaponLength * 0.06, castShadow, true));
  weaponRig.add(roundedOperatorBox(0.026, 0.024, 0.072, pouchMat, 0.036, 0.025, -weaponLength * 0.26, castShadow, true));

  const gloveMaterial = role === 'medic' ? nitrileGlove : getPropMat('opGlove', { color: 0x272a27, roughness: 0.86, metalness: 0.04 });
  const knuckleMaterial = getPropMat('opKnuckle', { color: 0x181a1c, roughness: 0.42, metalness: 0.42 });
  const sleeveMaterial = getPropMat('opSleeve', { color: 0x4b4e3f, roughness: 0.94, metalness: 0.02 });
  const supportHand = buildTacticalHand(weaponRig, -0.028, -0.062, -weaponLength * 0.36, -1, gloveMaterial, knuckleMaterial, sleeveMaterial, 0.2, 0.25, -0.34, roundedOperatorBox);
  supportHand.name = 'supportHand';
  const triggerHand = buildTacticalHand(weaponRig, 0.018, -0.09, 0.05, 1, gloveMaterial, knuckleMaterial, sleeveMaterial, -0.24, 0, 0.08, roundedOperatorBox);
  triggerHand.name = 'triggerHand';

  // Articulated arm chain: shoulder -> elbow -> wrist targets on the rifle sockets
  weaponRig.updateMatrixWorld(true);
  const addOperatorArm = (side: -1 | 1) => {
    const shoulderX = side * 0.25 * heavyScale;
    const shoulder = new THREE.Vector3(shoulderX, 1.38, 0.025);
    const elbow = new THREE.Vector3(shoulderX * 0.74, 1.19, 0.1);
    const hand = side < 0 ? supportHand.getWorldPosition(new THREE.Vector3()) : triggerHand.getWorldPosition(new THREE.Vector3());
    const armGroup = new THREE.Group();
    armGroup.name = side < 0 ? 'leftArm' : 'rightArm';
    group.add(armGroup);

    const addLimb = (start: THREE.Vector3, end: THREE.Vector3, radius: number, name: string) => {
      const delta = end.clone().sub(start);
      const length = delta.length();
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 2, 6), bodyMat);
      mesh.position.copy(start).lerp(end, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), delta.normalize());
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      mesh.name = name;
      armGroup.add(mesh);
    };

    const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.08 * heavyScale, 8, 5), bodyMat);
    shoulderJoint.position.copy(shoulder);
    shoulderJoint.castShadow = castShadow;
    shoulderJoint.receiveShadow = true;
    armGroup.add(shoulderJoint);
    addLimb(shoulder, elbow, 0.062 * heavyScale, 'upperArm');
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.058 * heavyScale, 8, 5), bodyMat);
    elbowJoint.position.copy(elbow);
    elbowJoint.castShadow = castShadow;
    elbowJoint.receiveShadow = true;
    armGroup.add(elbowJoint);
    addLimb(elbow, hand, 0.054, 'forearm');
  };

  addOperatorArm(-1);
  addOperatorArm(1);

  // Head & headgear
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.122, 12, 8), balaclavaMat);
  head.position.set(0, 1.62, 0);
  head.scale.set(0.94, 1.05, 0.98);
  head.castShadow = castShadow;
  head.receiveShadow = true;
  group.add(head);
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.14, 12), shemaghMat);
  scarf.position.set(0, 1.45, 0.015);
  scarf.rotation.x = 0.04;
  scarf.castShadow = false;
  scarf.receiveShadow = true;
  group.add(scarf);
  if (role !== 'pilot') {
    for (const sx of [-0.128, 0.128]) {
      const earcup = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), headsetMat);
      earcup.position.set(sx, 1.62, 0);
      earcup.castShadow = false;
      group.add(earcup);
    }
  }
  if (role === 'leader') {
    // Iconic red beret + beard
    group.add(roundedOperatorBox(0.2, 0.08, 0.12, gunMat, 0, 1.54, 0.06, false, false));
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), beretMat);
    beret.position.set(0.01, 1.71, 0.01);
    beret.scale.set(1.06, 0.5, 1);
    beret.castShadow = castShadow;
    group.add(beret);
  } else if (role === 'pilot') {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 9), helmetMat);
    helmet.position.set(0, 1.66, 0);
    helmet.scale.set(1, 1.08, 1.05);
    helmet.castShadow = castShadow;
    helmet.receiveShadow = true;
    group.add(helmet);
    group.add(roundedOperatorBox(0.22, 0.1, 0.07, visorMat, 0, 1.65, 0.12, false, false));
  } else if (role === 'medic') {
    group.add(roundedOperatorBox(0.23, 0.08, 0.26, multicam, 0, 1.74, 0.04, castShadow, true));
  } else if (role === 'heavy') {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.152, 12, 9), helmetMat);
    helmet.position.set(0, 1.66, 0);
    helmet.scale.set(1, 1.06, 1.08);
    helmet.castShadow = castShadow;
    helmet.receiveShadow = true;
    group.add(helmet);
    group.add(roundedOperatorBox(0.22, 0.09, 0.055, visorMat, 0, 1.66, 0.14, false, false));
  } else if (role === 'specialist') {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.138, 12, 9), helmetMat);
    helmet.position.set(0, 1.7, 0);
    helmet.scale.set(1, 0.92, 1.05);
    helmet.castShadow = castShadow;
    helmet.receiveShadow = true;
    group.add(helmet);
    group.add(roundedOperatorBox(0.18, 0.055, 0.045, visorMat, 0, 1.64, 0.11, false, false));
  }

  if (role === 'heavy') {
    group.add(roundedOperatorBox(0.11, 0.13, 0.15, flightSuit, 0.06, 1.0, 0.26, false, false));
  }

  return group;
}

/**
 * Tactical K-9 Belgian Malinois silhouette with MOLLE harness vest.
 */
export function buildK9Dog(castShadow = true): THREE.Group {
  const group = new THREE.Group();
  const coatTan = getPropMat('k9Tan', { color: 0x8b643c, roughness: 0.88, metalness: 0.04 });
  const maskDark = getPropMat('k9Mask', { color: 0x261f18, roughness: 0.86, metalness: 0.04 });
  const harnessMat = getPropMat('k9Harness', { color: 0x454336, roughness: 0.8, metalness: 0.15 });

  // Torso & tactical vest
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.42, 5, 14), coatTan);
  torso.position.set(0, 0.56, 0);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = castShadow;
  torso.receiveShadow = true;
  group.add(torso);
  group.add(makeBox(0.32, 0.24, 0.44, harnessMat, 0, 0.6, 0.06, castShadow, true));
  // Collar
  group.add(makeBox(0.22, 0.1, 0.12, harnessMat, 0, 0.68, 0.36, false, false));
  // Head, black muzzle, upright pointed ears
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), coatTan);
  head.position.set(0, 0.74, 0.46);
  head.scale.set(0.95, 0.92, 1.2);
  head.castShadow = castShadow;
  head.receiveShadow = true;
  group.add(head);
  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.11, 3, 10), maskDark);
  muzzle.position.set(0, 0.71, 0.6);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.castShadow = false;
  group.add(muzzle);
  for (const sx of [-0.07, 0.07]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.17, 8), maskDark);
    ear.position.set(sx, 0.88, 0.42);
    ear.rotation.z = sx < 0 ? 0.12 : -0.12;
    ear.castShadow = false;
    group.add(ear);
  }
  // Four slender legs
  for (const [lx, lz] of [
    [-0.1, 0.28],
    [0.1, 0.28],
    [-0.1, -0.26],
    [0.1, -0.26],
  ]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.34, 3, 8), coatTan);
    leg.position.set(lx, 0.22, lz);
    leg.castShadow = castShadow;
    leg.receiveShadow = true;
    group.add(leg);
  }
  // Angled tail
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.29, 3, 8), maskDark);
  tail.position.set(0, 0.52, -0.48);
  tail.rotation.x = 0.55;
  tail.castShadow = false;
  group.add(tail);

  return group;
}

