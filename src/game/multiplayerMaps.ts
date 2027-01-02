import { LEVEL_POOL } from './levelDataPool';
import type { LevelDefinition } from './types';

export interface MultiplayerMapMetadata {
  id: string;
  name: string;
  subtitle: string;
  mode: string;
  pacing: 'Rápido' | 'Médio' | 'Tático';
  size: 'Compacto' | 'Médio' | 'Grande';
  features: readonly string[];
}

const MULTIPLAYER_MAP_METADATA: readonly MultiplayerMapMetadata[] = [
  {
    id: 'porto',
    name: 'Setor Porto',
    subtitle: 'Doca industrial · TDM equilibrado',
    mode: 'TDM 5v5',
    pacing: 'Médio',
    size: 'Médio',
    features: ['Catwalk central', 'Rotas leste/oeste', 'Spawns protegidos'],
  },
  {
    id: 'siroco',
    name: 'Posto Siroco',
    subtitle: 'Pátio aberto · controle de torres',
    mode: 'TDM 5v5',
    pacing: 'Tático',
    size: 'Grande',
    features: ['Torres leste', 'Visuais longos', 'Cobertura adobe'],
  },
  {
    id: 'galpao40',
    name: 'Galpão 40',
    subtitle: 'Combate interno · CQB denso',
    mode: 'TDM 5v5',
    pacing: 'Rápido',
    size: 'Compacto',
    features: ['Mezanino', 'Contêiner central', 'Ângulos fechados'],
  },
  {
    id: 'rota213',
    name: 'Rota 213',
    subtitle: 'Rua urbana · viaduto contestado',
    mode: 'TDM 5v5',
    pacing: 'Médio',
    size: 'Médio',
    features: ['Viaduto elevado', 'Lojas laterais', 'Rotações curtas'],
  },
];

function area(level: LevelDefinition): number {
  const width = level.playableBounds.maxX - level.playableBounds.minX;
  const depth = level.playableBounds.maxZ - level.playableBounds.minZ;
  return width * depth;
}

export function getMultiplayerMapMetadata(): ReadonlyArray<MultiplayerMapMetadata & { level: LevelDefinition }> {
  return MULTIPLAYER_MAP_METADATA.map((metadata) => {
    const level = LEVEL_POOL[metadata.id];
    if (!level) throw new Error(`Missing multiplayer level: ${metadata.id}`);
    return { ...metadata, level };
  }).sort((a, b) => area(a.level) - area(b.level));
}
