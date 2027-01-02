import type { ColliderBox, LevelDefinition, RampSurface, TargetSpec } from './types';

function box(
  id: string,
  label: string,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  surface: ColliderBox['surface'] = 'concrete',
  isBoundary = false,
): ColliderBox {
  return {
    id,
    label,
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minY: cy - h / 2,
    maxY: cy + h / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    surface,
    isBoundary,
  };
}

/**
 * Single source of truth for the military proving ground ("Setor Blackout — Campo de Provas 01").
 * Real-world metric scale:
 *   Playable compound: 72m wide (X: -36..+36) x 84m long (Z: -44..+40)
 *   Standard ISO container: 6.0m x 2.6m x 2.4m
 *   Jersey barrier: 3.0m x 1.05m x 0.65m
 *   Watchtower platform: 4.8m high, roof peak 11.4m
 *   Operator spawn at (0, 0, 26) facing North (-Z) with clear sightline to Watchtower & Range.
 */
export const PROVING_GROUND_LEVEL: LevelDefinition = (() => {
  const minX = -36;
  const maxX = 36;
  const minZ = -44;
  const maxZ = 40;
  const wallH = 3.2;
  const wallT = 0.8;

  const colliders: ColliderBox[] = [
    // Perimeter tactical fence / retaining walls
    box('perim-n', 'Muro Norte', 0, wallH / 2, minZ - wallT / 2, 72 + wallT * 2, wallH, wallT, 'concrete', true),
    box('perim-s', 'Muro Sul', 0, wallH / 2, maxZ + wallT / 2, 72 + wallT * 2, wallH, wallT, 'concrete', true),
    box('perim-w', 'Muro Oeste', minX - wallT / 2, wallH / 2, -2, wallT, wallH, 84, 'concrete', true),
    box('perim-e', 'Muro Leste', maxX + wallT / 2, wallH / 2, -2, wallT, wallH, 84, 'concrete', true),

    // Spawn protection & jersey barriers framing the South arrival plaza (open center!)
    box('bar-s1', 'Barreira Sul Esq', -5.2, 0.55, 19.5, 3.2, 1.1, 0.72, 'concrete'),
    box('bar-s2', 'Barreira Sul Dir', 5.2, 0.55, 19.5, 3.2, 1.1, 0.72, 'concrete'),

    // Midfield tactical cover courtyard
    box('bar-c1', 'Barreira Central A', -3.6, 0.55, 9.0, 3.2, 1.1, 0.72, 'concrete'),
    box('bar-c2', 'Barreira Central B', 3.8, 0.55, 5.5, 3.2, 1.1, 0.72, 'concrete'),
    box('bar-c3', 'Barreira Avançada', -0.4, 0.55, -2.5, 3.2, 1.1, 0.72, 'concrete'),

    // Elevated tactical platform (center-left) with concrete ramp
    box('plat-deck', 'Plataforma Tática', -11.5, 0.9, 1.5, 6.4, 1.8, 6.4, 'concrete'),

    // West sector: Reinforced Casemate / Bunker (doorway >= 3.2m wide on east side!)
    box('bunk-w', 'Casamata Parede Oeste', -26.5, 1.7, 10.0, 0.6, 3.4, 9.6, 'concrete'),
    box('bunk-n', 'Casamata Parede Norte', -22.3, 1.7, 5.5, 8.8, 3.4, 0.6, 'concrete'),
    box('bunk-s', 'Casamata Parede Sul', -22.3, 1.7, 14.5, 8.8, 3.4, 0.6, 'concrete'),
    // East front wall split into two jambs leaving a wide 3.4m door opening
    box('bunk-ej1', 'Casamata Batente N', -18.2, 1.7, 7.05, 0.6, 3.4, 2.5, 'concrete'),
    box('bunk-ej2', 'Casamata Batente S', -18.2, 1.7, 12.95, 0.6, 3.4, 2.5, 'concrete'),
    // Lintel / roof slab (minY = 2.85 -> plenty of clearance to stand inside!)
    box('bunk-roof', 'Casamata Laje', -22.35, 3.25, 10.0, 9.2, 0.55, 10.0, 'concrete'),

    // East sector: ISO military cargo containers (6.0m x 2.6m x 2.4m)
    box('cont-e1', 'Contêiner Leste A', 16.5, 1.3, 11.5, 6.0, 2.6, 2.45, 'metal'),
    box('cont-e2', 'Contêiner Leste B', 20.5, 1.3, 2.5, 2.45, 2.6, 6.0, 'metal'),
    box('cont-e3', 'Contêiner Leste Alto', 16.5, 3.9, 11.5, 6.0, 2.6, 2.45, 'metal'),
    box('cont-e4', 'Contêiner Suprimentos', 14.0, 1.3, -10.0, 6.0, 2.6, 2.45, 'metal'),

    // West-North ISO container for sightline break
    box('cont-w1', 'Contêiner Oeste', -18.5, 1.3, -11.5, 2.45, 2.6, 6.0, 'metal'),

    // Ammo / supply crate clusters anchored near cover
    box('crate-1', 'Caixas Suprimento A', 8.8, 0.62, 13.5, 2.2, 1.24, 1.4, 'wood'),
    box('crate-2', 'Caixas Suprimento B', -9.2, 0.62, 16.0, 1.8, 1.24, 1.4, 'wood'),
    box('crate-3', 'Caixas Suprimento C', 12.2, 0.62, -6.5, 1.6, 1.24, 1.4, 'wood'),

    // Shooting range firing-line concrete dividers (Z = -12)
    box('range-div1', 'Divisória Estande 1', -10.0, 0.55, -13.0, 0.45, 1.1, 2.2, 'concrete'),
    box('range-div2', 'Divisória Estande 2', 0.0, 0.55, -13.0, 0.45, 1.1, 2.2, 'concrete'),
    box('range-div3', 'Divisória Estande 3', 10.0, 0.55, -13.0, 0.45, 1.1, 2.2, 'concrete'),

    // Watchtower base concrete plinth (tall landmark at (14, 0, -28))
    box('tower-plinth', 'Base Torre de Observação', 14.0, 0.35, -28.0, 5.2, 0.7, 5.2, 'concrete'),
    // Four steel leg colliders
    box('tower-leg1', 'Pilar Torre NW', 12.0, 2.6, -30.0, 0.42, 4.6, 0.42, 'metal'),
    box('tower-leg2', 'Pilar Torre NE', 16.0, 2.6, -30.0, 0.42, 4.6, 0.42, 'metal'),
    box('tower-leg3', 'Pilar Torre SW', 12.0, 2.6, -26.0, 0.42, 4.6, 0.42, 'metal'),
    box('tower-leg4', 'Pilar Torre SE', 16.0, 2.6, -26.0, 0.42, 4.6, 0.42, 'metal'),

    // Low concrete berm backstop behind range targets
    box('berm-back', 'Muralha de Contenção', -4.0, 1.8, -39.5, 34.0, 3.6, 2.4, 'earth'),

    // Armored Tactical Humvee staged east of spawn plaza
    box('veh-humvee', 'Humvee Blindado', 9.8, 0.98, 21.2, 2.45, 1.96, 4.9, 'metal'),

    // Sandbag defensive emplacements
    box('sandbag-1', 'Sacos de Areia Sul', -8.8, 0.45, 19.5, 3.4, 0.9, 0.88, 'earth'),
    box('sandbag-2', 'Sacos de Areia Leste', 6.4, 0.45, 10.5, 3.2, 0.9, 0.88, 'earth'),
    box('sandbag-3', 'Sacos de Areia Estande', -10.8, 0.45, -9.2, 3.6, 0.9, 0.88, 'earth'),

    // Military fuel drum clusters
    box('drums-1', 'Tambores Combustível A', 12.6, 0.48, 15.8, 1.45, 0.96, 1.35, 'metal'),
    box('drums-2', 'Tambores Combustível B', -14.6, 0.48, 15.2, 1.45, 0.96, 1.35, 'metal'),
    box('drums-3', 'Tambores Combustível C', 17.6, 0.48, -10.5, 1.45, 0.96, 1.35, 'metal'),

    // Floodlight generators
    box('gen-1', 'Gerador Refletor Sul', -6.8, 0.45, 22.8, 1.25, 0.9, 0.82, 'metal'),
    box('gen-2', 'Gerador Refletor Estande', 13.2, 0.45, -13.6, 1.25, 0.9, 0.82, 'metal'),

    // Perimeter wing barbed-wire fences
    box('fence-w', 'Cerca Arame Oeste', -24.0, 1.2, -18.5, 9.0, 2.4, 0.28, 'metal'),
    box('fence-e', 'Cerca Arame Leste', 24.0, 1.2, -18.5, 9.0, 2.4, 0.28, 'metal'),
  ];

  // Smooth concrete ramp climbing from South (+Z) up onto the tactical platform at Y = 1.8
  const ramps: RampSurface[] = [
    {
      id: 'ramp-plat',
      minX: -13.3,
      maxX: -9.7,
      minZ: 4.7,
      maxZ: 10.3,
      yLow: 0,
      yHigh: 1.8,
      axis: 'z-',
    },
  ];

  // Reactive tactical silhouette targets at calibrated metric distances from spawn/firing line
  const targets: TargetSpec[] = [
    { id: 'tgt-15a', lane: 1, distanceMeters: 15, x: -5.5, y: 0, z: -18.5, yaw: 0, maxHp: 60, width: 0.72, height: 1.78, depth: 0.2 },
    { id: 'tgt-15b', lane: 2, distanceMeters: 15, x: 4.5, y: 0, z: -18.5, yaw: 0, maxHp: 60, width: 0.72, height: 1.78, depth: 0.2 },
    { id: 'tgt-25a', lane: 1, distanceMeters: 25, x: -11.0, y: 0, z: -26.5, yaw: 0.08, maxHp: 80, width: 0.72, height: 1.78, depth: 0.2 },
    { id: 'tgt-25b', lane: 2, distanceMeters: 25, x: -1.0, y: 0, z: -26.5, yaw: 0, maxHp: 80, width: 0.72, height: 1.78, depth: 0.2 },
    { id: 'tgt-25c', lane: 3, distanceMeters: 25, x: 7.2, y: 0, z: -25.0, yaw: -0.1, maxHp: 80, width: 0.72, height: 1.78, depth: 0.2 },
    { id: 'tgt-35a', lane: 1, distanceMeters: 35, x: -14.5, y: 0, z: -34.0, yaw: 0.12, maxHp: 100, width: 0.78, height: 1.85, depth: 0.22 },
    { id: 'tgt-35b', lane: 2, distanceMeters: 35, x: -4.2, y: 0, z: -34.5, yaw: 0, maxHp: 100, width: 0.78, height: 1.85, depth: 0.22 },
    { id: 'tgt-35c', lane: 3, distanceMeters: 35, x: 4.0, y: 0, z: -34.0, yaw: -0.12, maxHp: 100, width: 0.78, height: 1.85, depth: 0.22 },
  ];

  const minimapRects = [
    { x: -5.2, z: 19.5, w: 3.2, d: 0.72, kind: 'cover' as const },
    { x: 5.2, z: 19.5, w: 3.2, d: 0.72, kind: 'cover' as const },
    { x: -3.6, z: 9.0, w: 3.2, d: 0.72, kind: 'cover' as const },
    { x: 3.8, z: 5.5, w: 3.2, d: 0.72, kind: 'cover' as const },
    { x: -0.4, z: -2.5, w: 3.2, d: 0.72, kind: 'cover' as const },
    { x: -11.5, z: 1.5, w: 6.4, d: 6.4, kind: 'building' as const },
    { x: -11.5, z: 7.5, w: 3.6, d: 5.6, kind: 'cover' as const },
    { x: -22.35, z: 10.0, w: 9.0, d: 9.6, kind: 'building' as const },
    { x: 16.5, z: 11.5, w: 6.0, d: 2.45, kind: 'building' as const },
    { x: 20.5, z: 2.5, w: 2.45, d: 6.0, kind: 'building' as const },
    { x: 14.0, z: -10.0, w: 6.0, d: 2.45, kind: 'building' as const },
    { x: -18.5, z: -11.5, w: 2.45, d: 6.0, kind: 'building' as const },
    { x: 14.0, z: -28.0, w: 5.2, d: 5.2, kind: 'tower' as const },
    { x: -4.0, z: -39.5, w: 34.0, d: 2.4, kind: 'cover' as const },
    { x: 9.8, z: 21.2, w: 2.45, d: 4.9, kind: 'vehicle' as const },
    { x: -8.8, z: 19.5, w: 3.4, d: 0.88, kind: 'cover' as const },
    { x: 6.4, z: 10.5, w: 3.2, d: 0.88, kind: 'cover' as const },
    { x: -10.8, z: -9.2, w: 3.6, d: 0.88, kind: 'cover' as const },
  ];

  return {
    id: 'proving',
    name: 'Setor Blackout · Campo de Provas 01',
    spawn: { x: 0, y: 0, z: 26, yaw: 0, pitch: -0.02 },
    playableBounds: { minX, maxX, minZ, maxZ },
    colliders,
    ramps,
    targets,
    minimap: {
      bounds: { minX, maxX, minZ, maxZ },
      rects: minimapRects,
      targets: targets.map((t) => ({ id: t.id, x: t.x, z: t.z })),
    },
  };
})();
