import * as THREE from 'three';

export interface ProceduralTextureSet {
  groundColor: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  groundRoughness: THREE.CanvasTexture;
  desertColor: THREE.CanvasTexture;
  desertRoughness: THREE.CanvasTexture;
  concreteColor: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  concreteRoughness: THREE.CanvasTexture;
  metalCorrugatedBump: THREE.CanvasTexture;
  paintColor: THREE.CanvasTexture;
  paintRoughness: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  fabricColor: THREE.CanvasTexture;
  fabricRoughness: THREE.CanvasTexture;
  hazardColor: THREE.CanvasTexture;
  targetFront: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(maxAnisotropy, 8));
  const rand = makeSeededRandom(732019);

  // 1. Compound concrete tarmac (albedo + bump)
  const [gCanvas, gCtx] = createCanvas(512);
  gCtx.fillStyle = '#5c605f';
  gCtx.fillRect(0, 0, 512, 512);

  // Subtle aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const v = 78 + Math.floor((rand() - 0.5) * 32);
    const sz = rand() < 0.7 ? 2 : 3;
    gCtx.fillStyle = `rgb(${v},${v + 1},${v})`;
    gCtx.fillRect(x, y, sz, sz);
  }
  // Expansion joints (2x2 slab grid)
  gCtx.strokeStyle = 'rgba(28, 30, 31, 0.55)';
  gCtx.lineWidth = 4;
  gCtx.strokeRect(2, 2, 508, 508);
  gCtx.beginPath();
  gCtx.moveTo(256, 0);
  gCtx.lineTo(256, 512);
  gCtx.moveTo(0, 256);
  gCtx.lineTo(512, 256);
  gCtx.stroke();
  // Subtle slab bevel highlight
  gCtx.strokeStyle = 'rgba(180, 184, 180, 0.16)';
  gCtx.lineWidth = 2;
  gCtx.strokeRect(6, 6, 244, 244);
  gCtx.strokeRect(262, 6, 244, 244);
  gCtx.strokeRect(6, 262, 244, 244);
  gCtx.strokeRect(262, 262, 244, 244);

  const [gbCanvas, gbCtx] = createCanvas(256);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const v = 100 + Math.floor(rand() * 56);
    gbCtx.fillStyle = `rgb(${v},${v},${v})`;
    gbCtx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  gbCtx.strokeStyle = '#303030';
  gbCtx.lineWidth = 3;
  gbCtx.strokeRect(1, 1, 254, 254);
  gbCtx.beginPath();
  gbCtx.moveTo(128, 0);
  gbCtx.lineTo(128, 256);
  gbCtx.moveTo(0, 128);
  gbCtx.lineTo(256, 128);
  gbCtx.stroke();

  // 2. Outer desert / arid soil ground extending to horizon
  const [dCanvas, dCtx] = createCanvas(256);
  dCtx.fillStyle = '#6f6552';
  dCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const r = 94 + Math.floor((rand() - 0.5) * 26);
    const g = Math.floor(r * 0.9);
    const b = Math.floor(r * 0.72);
    dCtx.fillStyle = `rgb(${r},${g},${b})`;
    dCtx.fillRect(rand() * 256, rand() * 256, 3, 2);
  }

  // 3. Architectural concrete panel (bunkers, walls, barriers)
  const [cCanvas, cCtx] = createCanvas(256);
  cCtx.fillStyle = '#8d908b';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 124 + Math.floor((rand() - 0.5) * 36);
    cCtx.fillStyle = `rgba(${v},${v + 2},${v},0.45)`;
    cCtx.fillRect(rand() * 256, rand() * 256, 3, 3);
  }
  // Formwork seam lines & tie-rod dots
  cCtx.strokeStyle = 'rgba(42, 44, 42, 0.42)';
  cCtx.lineWidth = 2;
  cCtx.beginPath();
  cCtx.moveTo(0, 128);
  cCtx.lineTo(256, 128);
  cCtx.moveTo(128, 0);
  cCtx.lineTo(128, 256);
  cCtx.stroke();
  cCtx.fillStyle = 'rgba(38, 40, 38, 0.5)';
  const dots = [
    [24, 24],
    [104, 24],
    [152, 24],
    [232, 24],
    [24, 152],
    [104, 152],
    [152, 152],
    [232, 152],
  ];
  for (const [dx, dy] of dots) {
    cCtx.beginPath();
    cCtx.arc(dx, dy, 3, 0, Math.PI * 2);
    cCtx.fill();
  }
  // Bottom weathering gradient
  const grad = cCtx.createLinearGradient(0, 190, 0, 256);
  grad.addColorStop(0, 'rgba(35,33,28,0)');
  grad.addColorStop(1, 'rgba(35,33,28,0.28)');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 190, 256, 66);

  const [cbCanvas, cbCtx] = createCanvas(256);
  cbCtx.fillStyle = '#808080';
  cbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const v = 104 + Math.floor(rand() * 48);
    cbCtx.fillStyle = `rgb(${v},${v},${v})`;
    cbCtx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  cbCtx.strokeStyle = '#383838';
  cbCtx.lineWidth = 3;
  cbCtx.beginPath();
  cbCtx.moveTo(0, 128);
  cbCtx.lineTo(256, 128);
  cbCtx.moveTo(128, 0);
  cbCtx.lineTo(128, 256);
  cbCtx.stroke();

  // 4. Corrugated shipping container bump map
  const [mCanvas, mCtx] = createCanvas(256);
  for (let x = 0; x < 256; x++) {
    const wave = Math.sin((x / 256) * Math.PI * 2 * 16) * 0.5 + 0.5;
    const v = Math.floor(65 + wave * 155);
    mCtx.fillStyle = `rgb(${v},${v},${v})`;
    mCtx.fillRect(x, 0, 1, 256);
  }

  // 5. Hazard stripe trim (worn amber/obsidian)
  const [hCanvas, hCtx] = createCanvas(256);
  hCtx.fillStyle = '#1e2022';
  hCtx.fillRect(0, 0, 256, 256);
  hCtx.fillStyle = '#c88c24';
  for (let x = -256; x < 512; x += 64) {
    hCtx.beginPath();
    hCtx.moveTo(x, 0);
    hCtx.lineTo(x + 32, 0);
    hCtx.lineTo(x + 32 + 256, 256);
    hCtx.lineTo(x + 256, 256);
    hCtx.closePath();
    hCtx.fill();
  }
  // Wear speckle
  for (let i = 0; i < 900; i++) {
    hCtx.fillStyle = rand() < 0.5 ? 'rgba(20,22,24,0.28)' : 'rgba(210,200,180,0.16)';
    hCtx.fillRect(rand() * 256, rand() * 256, 4, 2);
  }

  // 6. Reactive steel silhouette target texture
  const [tCanvas, tCtx] = createCanvas(256);
  tCtx.fillStyle = '#d8d5cc';
  tCtx.fillRect(0, 0, 256, 256);
  // Subtle dark border
  tCtx.strokeStyle = '#25292d';
  tCtx.lineWidth = 10;
  tCtx.strokeRect(5, 5, 246, 246);
  // Scoring rings on chest
  const rings = [
    { r: 86, fill: '#2a3136' },
    { r: 62, fill: '#3d474e' },
    { r: 38, fill: '#c87d28' },
    { r: 16, fill: '#e6b85c' },
  ];
  for (const ring of rings) {
    tCtx.fillStyle = ring.fill;
    tCtx.beginPath();
    tCtx.arc(128, 128, ring.r, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.strokeStyle = 'rgba(255,255,255,0.25)';
    tCtx.lineWidth = 2;
    tCtx.stroke();
  }
  // Crosshair ticks
  tCtx.strokeStyle = 'rgba(255,255,255,0.35)';
  tCtx.lineWidth = 2;
  tCtx.beginPath();
  tCtx.moveTo(128, 22);
  tCtx.lineTo(128, 52);
  tCtx.moveTo(128, 204);
  tCtx.lineTo(128, 234);
  tCtx.moveTo(22, 128);
  tCtx.lineTo(52, 128);
  tCtx.moveTo(204, 128);
  tCtx.lineTo(234, 128);
  tCtx.stroke();

  // 7. Radial soft contact shadow decal
  const [sCanvas, sCtx] = createCanvas(128);
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.52)');
  sGrad.addColorStop(0.55, 'rgba(0,0,0,0.24)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);

  // 8. Weathered painted-metal maps. Grayscale albedo is tinted by each material so
  // olive, rust, slate, steel and generator variants share one compact texture pair.
  const [pCanvas, pCtx] = createCanvas(256);
  pCtx.fillStyle = '#b3b6b3';
  pCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 38; i++) {
    pCtx.strokeStyle = `rgba(${rand() < 0.55 ? '64,66,68' : '216,214,205'},${0.16 + rand() * 0.2})`;
    pCtx.lineWidth = 1 + rand() * 2;
    pCtx.beginPath();
    const x = rand() * 256;
    const y = rand() * 256;
    pCtx.moveTo(x, y);
    pCtx.lineTo(x + (rand() - 0.5) * 52, y + (rand() - 0.5) * 18);
    pCtx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    pCtx.strokeStyle = 'rgba(58,60,62,0.42)';
    pCtx.lineWidth = 2;
    pCtx.beginPath();
    pCtx.arc(x, y, 3 + rand() * 7, 0, Math.PI * 2);
    pCtx.stroke();
  }

  const [prCanvas, prCtx] = createCanvas(128);
  prCtx.fillStyle = '#9a9a9a';
  prCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1100; i++) {
    const value = 110 + Math.floor(rand() * 92);
    prCtx.fillStyle = `rgba(${value},${value},${value},0.65)`;
    prCtx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }

  // 9. Grayscale wood grain for pallets and supply-case variants.
  const [wCanvas, wCtx] = createCanvas(256);
  wCtx.fillStyle = '#c4b098';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wCtx.fillStyle = `rgba(86,62,40,${0.12 + (y % 64) * 0.001})`;
    wCtx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 48; i++) {
    wCtx.strokeStyle = `rgba(${96 + Math.floor(rand() * 58)},${68 + Math.floor(rand() * 42)},${40 + Math.floor(rand() * 32)},0.18)`;
    wCtx.lineWidth = 1 + rand() * 2;
    wCtx.beginPath();
    const y = rand() * 256;
    wCtx.moveTo(0, y);
    wCtx.bezierCurveTo(64, y + (rand() - 0.5) * 10, 176, y + (rand() - 0.5) * 12, 256, y);
    wCtx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const knot = wCtx.createRadialGradient(x, y, 1, x, y, 7 + rand() * 5);
    knot.addColorStop(0, 'rgba(66,45,28,0.65)');
    knot.addColorStop(1, 'rgba(66,45,28,0)');
    wCtx.fillStyle = knot;
    wCtx.fillRect(x - 12, y - 12, 24, 24);
  }

  const [wrCanvas, wrCtx] = createCanvas(128);
  wrCtx.fillStyle = '#c2c2c2';
  wrCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    const value = 140 + ((y / 4) % 4) * 16;
    wrCtx.fillStyle = `rgba(${value},${value},${value},0.6)`;
    wrCtx.fillRect(0, y, 128, 2);
  }

  // 10. Fabric weave for sandbags, gear and operator clothing.
  const [fCanvas, fCtx] = createCanvas(256);
  fCtx.fillStyle = '#adada7';
  fCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const value = 148 + Math.floor(rand() * 62);
      fCtx.fillStyle = `rgb(${value},${value - 2},${value - 8})`;
      fCtx.fillRect(x + ((y / 8) % 2 ? 2 : 0), y + 2, 4, 4);
    }
  }
  for (let i = 0; i < 1800; i++) {
    const value = 92 + Math.floor(rand() * 88);
    fCtx.fillStyle = `rgba(${value},${value},${value},0.2)`;
    fCtx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }

  const [frCanvas, frCtx] = createCanvas(128);
  frCtx.fillStyle = '#e4e4e4';
  frCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const value = 190 + Math.floor(rand() * 54);
      frCtx.fillStyle = `rgb(${value},${value},${value})`;
      frCtx.fillRect(x + ((y / 8) % 2 ? 4 : 0), y, 4, 4);
    }
  }

  // 11. Compact roughness maps for ground, desert and concrete surfaces.
  const [grCanvas, grCtx] = createCanvas(128);
  grCtx.fillStyle = '#d8d8d8';
  grCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1600; i++) {
    const value = 170 + Math.floor(rand() * 76);
    grCtx.fillStyle = `rgb(${value},${value},${value})`;
    grCtx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }
  grCtx.strokeStyle = '#5f5f5f';
  grCtx.lineWidth = 2;
  grCtx.strokeRect(1, 1, 126, 126);
  grCtx.beginPath();
  grCtx.moveTo(64, 0);
  grCtx.lineTo(64, 128);
  grCtx.moveTo(0, 64);
  grCtx.lineTo(128, 64);
  grCtx.stroke();

  const [drCanvas, drCtx] = createCanvas(128);
  drCtx.fillStyle = '#ececec';
  drCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1200; i++) {
    const value = 198 + Math.floor(rand() * 54);
    drCtx.fillStyle = `rgb(${value},${value},${value})`;
    drCtx.fillRect(rand() * 128, rand() * 128, 3, 2);
  }

  const [crCanvas, crCtx] = createCanvas(128);
  crCtx.fillStyle = '#d2d2d2';
  crCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const value = 158 + Math.floor(rand() * 78);
    crCtx.fillStyle = `rgb(${value},${value},${value})`;
    crCtx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }
  crCtx.strokeStyle = '#585858';
  crCtx.lineWidth = 2;
  crCtx.beginPath();
  crCtx.moveTo(0, 64);
  crCtx.lineTo(128, 64);
  crCtx.moveTo(64, 0);
  crCtx.lineTo(64, 128);
  crCtx.stroke();

  const groundColor = configureTexture(gCanvas, true, aniso, 14, 16);
  const groundBump = configureTexture(gbCanvas, false, aniso, 14, 16);
  const groundRoughness = configureTexture(grCanvas, false, aniso, 14, 16);
  const desertColor = configureTexture(dCanvas, true, aniso, 28, 28);
  const desertRoughness = configureTexture(drCanvas, false, aniso, 28, 28);
  const concreteColor = configureTexture(cCanvas, true, aniso, 1, 1);
  const concreteBump = configureTexture(cbCanvas, false, aniso, 1, 1);
  const concreteRoughness = configureTexture(crCanvas, false, aniso, 1, 1);
  const metalCorrugatedBump = configureTexture(mCanvas, false, aniso, 1, 1);
  const paintColor = configureTexture(pCanvas, true, aniso, 2, 2);
  const paintRoughness = configureTexture(prCanvas, false, aniso, 2, 2);
  const woodColor = configureTexture(wCanvas, true, aniso, 1, 1);
  const woodRoughness = configureTexture(wrCanvas, false, aniso, 1, 1);
  const fabricColor = configureTexture(fCanvas, true, aniso, 2, 2);
  const fabricRoughness = configureTexture(frCanvas, false, aniso, 2, 2);
  const hazardColor = configureTexture(hCanvas, true, aniso, 3, 1);
  const targetFront = configureTexture(tCanvas, true, aniso, 1, 1);
  const contactShadow = configureTexture(sCanvas, true, 1, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  const all = [
    groundColor,
    groundBump,
    groundRoughness,
    desertColor,
    desertRoughness,
    concreteColor,
    concreteBump,
    concreteRoughness,
    metalCorrugatedBump,
    paintColor,
    paintRoughness,
    woodColor,
    woodRoughness,
    fabricColor,
    fabricRoughness,
    hazardColor,
    targetFront,
    contactShadow,
  ];

  return {
    groundColor,
    groundBump,
      groundRoughness,
    desertColor,
      desertRoughness,
    concreteColor,
    concreteBump,
      concreteRoughness,
    metalCorrugatedBump,
      paintColor,
      paintRoughness,
      woodColor,
      woodRoughness,
      fabricColor,
      fabricRoughness,
    hazardColor,
    targetFront,
    contactShadow,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}

export function createStencilSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#202428';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#c88c24';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#c88c24';
  ctx.fillRect(20, 20, 12, 120);
  ctx.fillStyle = '#e7e9eb';
  ctx.font = 'bold 58px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 52, 68);
  ctx.fillStyle = '#9ea6ae';
  ctx.font = '600 26px monospace';
  ctx.fillText(subtitle, 54, 118);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
