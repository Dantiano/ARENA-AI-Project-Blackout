import * as THREE from 'three';

export type SightReticleKind = 'holo' | 'reflex' | 'scope';

const reticleTextures = new Map<SightReticleKind, THREE.CanvasTexture>();
const reticleMaterials = new Map<SightReticleKind, THREE.MeshBasicMaterial>();

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return null;
  return [canvas, context];
}

function stroke(context: CanvasRenderingContext2D, width: number, alpha = 1): void {
  context.beginPath();
  context.strokeStyle = `rgba(255, 122, 24, ${alpha})`;
  context.lineWidth = width;
  context.lineCap = 'round';
}

function drawHoloReticle(context: CanvasRenderingContext2D): void {
  const center = 128;
  stroke(context, 13, 0.2);
  context.arc(center, center, 82, 0, Math.PI * 2);
  context.stroke();
  stroke(context, 5);
  context.arc(center, center, 82, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.arc(center, center, 3.5, 0, Math.PI * 2);
  context.fillStyle = 'rgba(255, 122, 24, 1)';
  context.fill();
  for (const [x1, y1, x2, y2] of [
    [center - 96, center, center - 66, center],
    [center + 66, center, center + 96, center],
    [center, center + 66, center, center + 96],
  ] as const) {
    stroke(context, 5);
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }
}

function drawReflexReticle(context: CanvasRenderingContext2D): void {
  const center = 128;
  context.beginPath();
  context.arc(center, center, 9, 0, Math.PI * 2);
  context.fillStyle = 'rgba(255, 122, 24, 0.2)';
  context.fill();
  context.beginPath();
  context.arc(center, center, 5, 0, Math.PI * 2);
  context.fillStyle = 'rgba(255, 122, 24, 1)';
  context.fill();
}

function drawScopeReticle(context: CanvasRenderingContext2D): void {
  const center = 128;
  stroke(context, 4, 0.9);
  context.moveTo(center - 112, center);
  context.lineTo(center - 12, center);
  context.moveTo(center + 12, center);
  context.lineTo(center + 112, center);
  context.moveTo(center, center - 112);
  context.lineTo(center, center - 12);
  context.moveTo(center, center + 12);
  context.lineTo(center, center + 112);
  context.stroke();
  for (const tick of [40, 66, 92]) {
    stroke(context, 3, 0.75);
    context.moveTo(center + tick - 5, center);
    context.lineTo(center + tick + 5, center);
    context.moveTo(center - tick - 5, center);
    context.lineTo(center - tick + 5, center);
    context.moveTo(center, center + tick - 5);
    context.lineTo(center, center + tick + 5);
    context.stroke();
  }
  context.beginPath();
  context.arc(center, center, 3, 0, Math.PI * 2);
  context.fillStyle = 'rgba(255, 122, 24, 1)';
  context.fill();
}

function createReticleTexture(kind: SightReticleKind): THREE.CanvasTexture | null {
  const created = createCanvas(256);
  if (!created) return null;
  const [canvas, context] = created;
  context.clearRect(0, 0, 256, 256);
  if (kind === 'holo') drawHoloReticle(context);
  else if (kind === 'reflex') drawReflexReticle(context);
  else drawScopeReticle(context);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function createReticleMaterial(kind: SightReticleKind): THREE.MeshBasicMaterial {
  const texture = reticleTextures.get(kind) ?? createReticleTexture(kind);
  if (texture && !reticleTextures.has(kind)) reticleTextures.set(kind, texture);
  const material = new THREE.MeshBasicMaterial({
    color: texture ? 0xffffff : 0xff7a18,
    transparent: true,
    opacity: 0.95,
    alphaTest: 0.02,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  if (texture) material.map = texture;
  return material;
}

export function createSightReticle(
  kind: SightReticleKind,
  size: number,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const material = reticleMaterials.get(kind) ?? createReticleMaterial(kind);
  if (!reticleMaterials.has(kind)) reticleMaterials.set(kind, material);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  mesh.position.set(x, y, z);
  mesh.renderOrder = 3;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

export function resetSightCaches(): void {
  reticleTextures.forEach((texture) => texture.dispose());
  reticleMaterials.forEach((material) => {
    material.map?.dispose();
    material.dispose();
  });
  reticleTextures.clear();
  reticleMaterials.clear();
}
