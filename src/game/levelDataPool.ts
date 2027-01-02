import type { ColliderBox, LevelDefinition, MinimapStaticGeometry, RampSurface } from './types';
import { PROVING_GROUND_LEVEL as PROVING_GROUND_LEVEL_REFERENCE } from './levelData';
import { PORT_SECTOR_LEVEL as PORT_SECTOR_LEVEL_REFERENCE } from './levelDataMultiplayer';

type Surface = ColliderBox['surface'];

function box(
  id: string,
  label: string,
  cx: number,
  cy: number,
  cz: number,
  width: number,
  height: number,
  depth: number,
  surface: Surface = 'concrete',
  isBoundary = false,
): ColliderBox {
  return {
    id,
    label,
    minX: cx - width / 2,
    maxX: cx + width / 2,
    minY: cy - height / 2,
    maxY: cy + height / 2,
    minZ: cz - depth / 2,
    maxZ: cz + depth / 2,
    surface,
    isBoundary,
  };
}

function minimapRects(
  colliders: readonly ColliderBox[],
): MinimapStaticGeometry['rects'] {
  return colliders
    .filter((collider) => !collider.isBoundary && (collider.maxY - collider.minY) > 0.7)
    .map((collider) => ({
      x: (collider.minX + collider.maxX) / 2,
      z: (collider.minZ + collider.maxZ) / 2,
      w: collider.maxX - collider.minX,
      d: collider.maxZ - collider.minZ,
      kind: collider.surface === 'metal' ? 'vehicle' : 'cover',
    }));
}

function ramp(
  id: string,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  yLow: number,
  yHigh: number,
  axis: RampSurface['axis'],
): RampSurface {
  return { id, minX, maxX, minZ, maxZ, yLow, yHigh, axis };
}

export const SIROCO_LEVEL: LevelDefinition = (() => {
  const colliders = [
    box('siroco-boundary-n', 'Muralha Norte', 0, 1.8, -36.5, 65.8, 3.6, 1, 'earth', true),
    box('siroco-boundary-s', 'Muralha Sul', 0, 1.8, 36.5, 65.8, 3.6, 1, 'earth', true),
    box('siroco-boundary-w', 'Muralha Oeste', -32.5, 1.8, 0, 1, 3.6, 74, 'earth', true),
    box('siroco-boundary-e', 'Muralha Leste', 32.5, 1.8, 0, 1, 3.6, 74, 'earth', true),
    box('siroco-spawn-a-left', 'Cobertura Alpha Oeste', -14, 1.2, 27, 8, 2.4, 1, 'earth'),
    box('siroco-spawn-a-right', 'Cobertura Alpha Leste', 14, 1.2, 27, 8, 2.4, 1, 'earth'),
    box('siroco-spawn-b-left', 'Cobertura Bravo Oeste', -14, 1.2, -27, 8, 2.4, 1, 'earth'),
    box('siroco-spawn-b-right', 'Cobertura Bravo Leste', 14, 1.2, -27, 8, 2.4, 1, 'earth'),
    box('siroco-west-l1', 'Trava Adobe Norte', -25, 1.3, -15, 10, 2.6, 1.2, 'earth'),
    box('siroco-west-l2', 'Trava Adobe Central', -24, 1.3, 2, 8, 2.6, 1.2, 'earth'),
    box('siroco-west-l3', 'Trava Adobe Sul', -25, 1.3, 18, 10, 2.6, 1.2, 'earth'),
    box('siroco-maintenance', 'Galpão de Manutenção', 2, 2, 0, 16, 4, 11, 'metal'),
    box('siroco-water-tank', 'Tanque de Água', 13, 1.5, 8, 5, 3, 5, 'metal'),
    box('siroco-central-low-a', 'Cobertura Baixa Oeste', -8, 0.5, -10, 6, 1, 1.2, 'concrete'),
    box('siroco-central-low-b', 'Cobertura Baixa Leste', 8, 0.5, 14, 6, 1, 1.2, 'concrete'),
    box('siroco-east-crest', 'Crest Leste', 25, 1.4, 0, 11, 2.8, 32, 'earth'),
    box('siroco-east-tower-n', 'Torre Norte', 25, 2.9, -13, 7, 1, 5, 'metal'),
    box('siroco-east-tower-s', 'Torre Sul', 26, 2.4, 13, 6, 1, 5, 'metal'),
    box('siroco-east-post-a', 'Coluna Torre Norte', 22, 1.5, -13, 1.2, 3, 1.2, 'metal'),
    box('siroco-east-post-b', 'Coluna Torre Sul', 23, 1.5, 13, 1.2, 3, 1.2, 'metal'),
  ];

  return {
    id: 'siroco',
    name: 'Posto Siroco',
    spawn: { x: 0, y: 0, z: 31, yaw: 0, pitch: 0 },
    playableBounds: { minX: -32, maxX: 32, minZ: -36, maxZ: 36 },
    colliders,
    ramps: [
      ramp('siroco-ramp-north', 21, 25, -21, -17, 0, 2.8, 'x+'),
      ramp('siroco-ramp-south', 23, 27, 18, 22, 0, 2.4, 'x-'),
    ],
    targets: [],
    minimap: {
      bounds: { minX: -32, maxX: 32, minZ: -36, maxZ: 36 },
      rects: minimapRects(colliders),
      targets: [],
    },
  };
})();

export const GALPAO40_LEVEL: LevelDefinition = (() => {
  const colliders = [
    box('galpao-boundary-n', 'Doca Norte', 0, 2, -26.5, 45.8, 4, 1, 'metal', true),
    box('galpao-boundary-s', 'Recepção Sul', 0, 2, 26.5, 45.8, 4, 1, 'metal', true),
    box('galpao-boundary-w', 'Parede Oeste', -22.5, 2, 0, 1, 4, 54, 'metal', true),
    box('galpao-boundary-e', 'Parede Leste', 22.5, 2, 0, 1, 4, 54, 'metal', true),
    box('galpao-spawn-a', 'Cobertura Recepção', 0, 1.2, 22, 18, 2.4, 1.2, 'metal'),
    box('galpao-spawn-b', 'Cobertura Doca', 0, 1.2, -22, 18, 2.4, 1.2, 'metal'),
    box('galpao-pallet-a', 'Paletes Oeste A', -15, 1.1, -12, 6, 2.2, 3, 'wood'),
    box('galpao-pallet-b', 'Paletes Oeste B', -15, 1.1, 2, 6, 2.2, 3, 'wood'),
    box('galpao-pallet-c', 'Paletes Oeste C', -15, 1.1, 16, 6, 2.2, 3, 'wood'),
    box('galpao-central-container', 'Contêiner Ilha', 0, 1.3, 0, 7, 2.6, 15, 'metal'),
    box('galpao-crates-east', 'Caixas Leste', 14, 1, -8, 7, 2, 4, 'wood'),
    box('galpao-low-east', 'Barreira Baixa Leste', 13, 0.5, 8, 7, 1, 1.1, 'metal'),
    box('galpao-office', 'Mezanino Escritório', 16, 2.4, 18, 12, 1, 13, 'metal'),
    box('galpao-office-wall', 'Parede Escritório', 15, 2, 11.5, 10, 4, 1, 'metal'),
    box('galpao-stair-landing', 'Base da Escada', 14, 0.8, 5.5, 5, 1.6, 4, 'metal'),
  ];

  return {
    id: 'galpao40',
    name: 'Galpão 40',
    spawn: { x: -5, y: 0, z: 24, yaw: 0, pitch: 0 },
    playableBounds: { minX: -22, maxX: 22, minZ: -26, maxZ: 26 },
    colliders,
    ramps: [
      ramp('galpao-ramp-a', 14, 18, 5, 9, 0, 1.6, 'x+'),
      ramp('galpao-ramp-b', -18, -14, -5, -1, 0, 2.6, 'z+'),
    ],
    targets: [],
    minimap: {
      bounds: { minX: -22, maxX: 22, minZ: -26, maxZ: 26 },
      rects: minimapRects(colliders),
      targets: [],
    },
  };
})();

export const ROTA213_LEVEL: LevelDefinition = (() => {
  const colliders = [
    box('rota-boundary-n', 'Terminal Norte', 0, 2, -32.5, 53.8, 4, 1, 'concrete', true),
    box('rota-boundary-s', 'Pátio Sul', 0, 2, 32.5, 53.8, 4, 1, 'concrete', true),
    box('rota-boundary-w', 'Fachada Oeste', -26.5, 2.5, 0, 1, 5, 66, 'concrete', true),
    box('rota-boundary-e', 'Pilar Leste', 26.5, 2.5, 0, 1, 5, 66, 'concrete', true),
    box('rota-shop-north', 'Loja Norte', -20, 1.2, -18, 12, 2.4, 1.2, 'concrete'),
    box('rota-shop-south', 'Loja Sul', -20, 1.2, 18, 12, 2.4, 1.2, 'concrete'),
    box('rota-awning-north', 'Toldo Norte', -20, 1.1, -14, 12, 0.4, 2, 'metal'),
    box('rota-awning-south', 'Toldo Sul', -20, 1.1, 14, 12, 0.4, 2, 'metal'),
    box('rota-bus', 'Ônibus Tombado', 0, 1.5, 0, 13, 3, 8, 'metal'),
    box('rota-car-north', 'Carro Norte', 4, 0.8, -18, 5, 1.6, 2.4, 'metal'),
    box('rota-car-south', 'Carro Sul', -4, 0.8, 18, 5, 1.6, 2.4, 'metal'),
    box('rota-spawn-west', 'Cobertura Spawn Oeste', -10, 1.2, 22, 8, 2.4, 1, 'concrete'),
    box('rota-barrier-west', 'Barreira Oeste', -9, 0.55, -5, 3, 1.1, 0.8, 'concrete'),
    box('rota-barrier-east', 'Barreira Leste', 9, 0.55, 5, 3, 1.1, 0.8, 'concrete'),
    box('rota-viaduct', 'Viaduto Leste', 20, 2.4, 0, 12, 0.5, 38, 'concrete'),
    box('rota-viaduct-wall', 'Guarda-corpo Viaduto', 20, 3, -18, 12, 1, 1, 'concrete'),
    box('rota-viaduct-column-a', 'Coluna Viaduto A', 17, 1.2, -9, 1.5, 2.4, 1.5, 'concrete'),
    box('rota-viaduct-column-b', 'Coluna Viaduto B', 17, 1.2, 9, 1.5, 2.4, 1.5, 'concrete'),
  ];

  return {
    id: 'rota213',
    name: 'Rota 213',
    spawn: { x: -10, y: 0, z: 28, yaw: 0, pitch: 0 },
    playableBounds: { minX: -26, maxX: 26, minZ: -32, maxZ: 32 },
    colliders: colliders,
    ramps: [
      ramp('rota-ramp-north', 16, 20, -23, -17, 0, 2.4, 'z-'),
      ramp('rota-ramp-south', 18, 22, 17, 23, 0, 2.4, 'z+'),
    ],
    targets: [],
    minimap: {
      bounds: { minX: -26, maxX: 26, minZ: -32, maxZ: 32 },
      rects: minimapRects(colliders),
      targets: [],
    },
  };
})();

/**
 * Night variation of the proving ground (roadmap item 23): same validated layout,
 * re-themed for a night op lit by floodlight masts instead of the desert sun.
 */
export const BLACKOUT_NIGHT_LEVEL: LevelDefinition = {
  ...PROVING_GROUND_LEVEL_REFERENCE,
  id: 'blackout-night',
  name: 'Setor Blackout — Noite',
};

export const LEVEL_POOL: Record<string, LevelDefinition> = {
  proving: PROVING_GROUND_LEVEL_REFERENCE,
  porto: PORT_SECTOR_LEVEL_REFERENCE,
  siroco: SIROCO_LEVEL,
  galpao40: GALPAO40_LEVEL,
  rota213: ROTA213_LEVEL,
  'blackout-night': BLACKOUT_NIGHT_LEVEL,
};

export function getLevelById(id: string | null | undefined): LevelDefinition {
  if (!id) return PROVING_GROUND_LEVEL_REFERENCE;
  return LEVEL_POOL[id] ?? PROVING_GROUND_LEVEL_REFERENCE;
}

export function getMinimapBySectorName(sectorName: string): LevelDefinition['minimap'] {
  for (const level of Object.values(LEVEL_POOL)) {
    if (level.name === sectorName) return level.minimap;
  }
  if (sectorName.includes('Porto')) return PORT_SECTOR_LEVEL_REFERENCE.minimap;
  return PROVING_GROUND_LEVEL_REFERENCE.minimap;
}
