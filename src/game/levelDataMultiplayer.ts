import type { ColliderBox, LevelDefinition, RampSurface, MinimapStaticGeometry } from './types';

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
 * Multiplayer map — "Setor Porto" (Port Sector 02)
 * Urban dockyard designed around the three-lane principle for 5v5 Team Deathmatch.
 *
 * Layout (top-down, Z axis runs North-South):
 *
 *   NORTH SPAWN (Bravo)  z = -32
 *   ─────────────────────────────────
 *   LEFT LANE   | MID LANE  | RIGHT LANE
 *   (alley,     | (open     | (catwalk,
 *    close-qtr) |  plaza)   |  sniper)
 *   ─────────────────────────────────
 *   SOUTH SPAWN (Alpha)  z = +32
 *
 * Dimensions: 56m wide (X: -28..+28) × 68m long (Z: -34..+34)
 * Smaller than the proving ground for tighter 5v5 TDM engagements.
 *
 * Three lanes:
 *   LEFT  (X: -28..-14) — narrow alley between warehouse wall & container row,
 *                          tight corners, close-quarters combat, shotguns/SMGs
 *   MID   (X: -14..+14) — open central plaza with scattered containers and a
 *                          raised platform, mixed-range contested zone
 *   RIGHT (X: +14..+28) — elevated catwalk along the dock edge with long
 *                          sightlines, sniper/rifle lane
 *
 * Symmetry: East-West mirrored for fair spawns.
 * Cover breaks interrupt long sightlines to prevent sniper dominance.
 */
export const PORT_SECTOR_LEVEL: LevelDefinition = (() => {
  const minX = -28;
  const maxX = 28;
  const minZ = -34;
  const maxZ = 34;
  const wallH = 3.6;
  const wallT = 0.9;

  const colliders: ColliderBox[] = [
    // --- Perimeter ---
    box('mp-perim-n', 'Muro Norte', 0, wallH / 2, minZ - wallT / 2, 56 + wallT * 2, wallH, wallT, 'concrete', true),
    box('mp-perim-s', 'Muro Sul', 0, wallH / 2, maxZ + wallT / 2, 56 + wallT * 2, wallH, wallT, 'concrete', true),
    box('mp-perim-w', 'Muro Oeste', minX - wallT / 2, wallH / 2, 0, wallT, wallH, 68, 'concrete', true),
    box('mp-perim-e', 'Muro Leste', maxX + wallT / 2, wallH / 2, 0, wallT, wallH, 68, 'concrete', true),

    // --- Spawn protection (both ends) ---
    box('mp-spawn-a-l', 'Cobertura Spawn Alpha Esq', -10, 1.2, 28, 6, 2.4, 1.2, 'concrete'),
    box('mp-spawn-a-r', 'Cobertura Spawn Alpha Dir', 10, 1.2, 28, 6, 2.4, 1.2, 'concrete'),
    box('mp-spawn-b-l', 'Cobertura Spawn Bravo Esq', -10, 1.2, -28, 6, 2.4, 1.2, 'concrete'),
    box('mp-spawn-b-r', 'Cobertura Spawn Bravo Dir', 10, 1.2, -28, 6, 2.4, 1.2, 'concrete'),

    // --- LEFT LANE (Alley, X: -28..-14) ---
    // Warehouse wall on the west side of the alley
    box('mp-wh-l1', 'Galpão Parede 1', -24, 2.0, -8, 7, 4.0, 0.6, 'concrete'),
    box('mp-wh-l2', 'Galpão Parede 2', -24, 2.0, 6, 7, 4.0, 0.6, 'concrete'),
    // Container covers in the alley
    box('mp-alley-c1', 'Contêiner Alley N', -18, 1.3, -2, 2.45, 2.6, 6.0, 'metal'),
    box('mp-alley-c2', 'Contêiner Alley S', -20, 1.3, 14, 2.45, 2.6, 6.0, 'metal'),
    // Corner cover for the alley bend
    box('mp-alley-corner', 'Barreira Alley', -16, 0.55, 4, 3.2, 1.1, 0.72, 'concrete'),

    // --- MID LANE (Plaza, X: -14..+14) ---
    // Central raised platform (contested power position)
    box('mp-plat-center', 'Plataforma Central', 0, 0.9, 0, 7.0, 1.8, 7.0, 'concrete'),
    // Container covers scattered around the plaza
    box('mp-mid-c1', 'Contêiner Plaza NE', 8, 1.3, -8, 6.0, 2.6, 2.45, 'metal'),
    box('mp-mid-c2', 'Contêiner Plaza SW', -8, 1.3, 8, 6.0, 2.6, 2.45, 'metal'),
    box('mp-mid-c3', 'Contêiner Plaza N', -4, 1.3, -16, 2.45, 2.6, 6.0, 'metal'),
    box('mp-mid-c4', 'Contêiner Plaza S', 4, 1.3, 16, 2.45, 2.6, 6.0, 'metal'),
    // Jersey barriers for mid cover breaks
    box('mp-mid-bar1', 'Barreira Central A', -3, 0.55, -4, 3.2, 1.1, 0.72, 'concrete'),
    box('mp-mid-bar2', 'Barreira Central B', 3, 0.55, 4, 3.2, 1.1, 0.72, 'concrete'),

    // --- RIGHT LANE (Catwalk, X: +14..+28) ---
    // Elevated dock catwalk with stairs (power position for snipers)
    box('mp-cat-deck', 'Passarela Docas', 22, 1.4, 0, 7.0, 2.8, 20.0, 'metal'),
    box('mp-cat-stair-n', 'Escada Catwalk N', 18, 0.5, -14, 4.0, 1.0, 3.2, 'concrete'),
    box('mp-cat-stair-s', 'Escada Catwalk S', 18, 0.5, 14, 4.0, 1.0, 3.2, 'concrete'),
    // Low walls on catwalk edge (partial cover)
    box('mp-cat-rail-n', 'Guarda-corpo N', 22, 2.0, -11, 7.0, 0.5, 0.3, 'metal'),
    box('mp-cat-rail-s', 'Guarda-corpo S', 22, 2.0, 11, 7.0, 0.5, 0.3, 'metal'),
    // Container below the catwalk for cover breaks
    box('mp-cat-under', 'Contêiner Sob Catwalk', 20, 1.3, 0, 2.45, 2.6, 6.0, 'metal'),

    // --- Connector zones (between lanes) ---
    box('mp-conn-a', 'Conector N', -8, 1.3, -24, 6.0, 2.6, 2.45, 'metal'),
    box('mp-conn-b', 'Conector S', 8, 1.3, 24, 6.0, 2.6, 2.45, 'metal'),
  ];

  const ramps: RampSurface[] = [
    // Stairs up to the catwalk (north end)
    {
      id: 'mp-ramp-cat-n',
      minX: 16,
      maxX: 20,
      minZ: -17.5,
      maxZ: -12.5,
      yLow: 0,
      yHigh: 2.8,
      axis: 'z+',
    },
    // Stairs up to the catwalk (south end)
    {
      id: 'mp-ramp-cat-s',
      minX: 16,
      maxX: 20,
      minZ: 12.5,
      maxZ: 17.5,
      yLow: 2.8,
      yHigh: 0,
      axis: 'z-',
    },
  ];

  const minimap: MinimapStaticGeometry = {
    bounds: { minX, maxX, minZ, maxZ },
    rects: [
      { x: -24, z: -8, w: 7, d: 0.6, kind: 'building' },
      { x: -24, z: 6, w: 7, d: 0.6, kind: 'building' },
      { x: 0, z: 0, w: 7, d: 7, kind: 'building' },
      { x: 22, z: 0, w: 7, d: 20, kind: 'tower' },
      { x: 8, z: -8, w: 6, d: 2.45, kind: 'cover' },
      { x: -8, z: 8, w: 6, d: 2.45, kind: 'cover' },
    ],
    targets: [],
  };

  return {
    id: 'porto',
    name: 'Setor Porto — Dockyard 02',
    spawn: { x: 0, y: 0, z: 30, yaw: 0, pitch: 0 },
    playableBounds: { minX, maxX, minZ, maxZ },
    colliders,
    ramps,
    targets: [],
    minimap,
  };
})();
