import { useMemo } from 'react';
import { getMultiplayerMapMetadata } from '../game/multiplayerMaps';

interface MultiplayerLobbyProps {
  onSelect: (mapId: string) => void;
  onBack: () => void;
}

function MinimapPreview({ rects, bounds }: { rects: readonly { x: number; z: number; w: number; d: number }[]; bounds: { minX: number; maxX: number; minZ: number; maxZ: number } }) {
  const width = Math.max(1, bounds.maxX - bounds.minX);
  const depth = Math.max(1, bounds.maxZ - bounds.minZ);

  return (
    <div className="relative aspect-[4/3] overflow-hidden border border-white/12 bg-[#0b0f13]">
      <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id="map-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="url(#map-grid)" />
        {rects.map((rect, index) => {
          const x = ((rect.x - rect.w / 2 - bounds.minX) / width) * 400;
          const y = ((rect.z - rect.d / 2 - bounds.minZ) / depth) * 300;
          const boxWidth = Math.max(3, (rect.w / width) * 400);
          const boxHeight = Math.max(3, (rect.d / depth) * 300);
          return (
            <rect
              key={index}
              x={x}
              y={y}
              width={boxWidth}
              height={boxHeight}
              rx={3}
              fill="rgba(224,156,56,0.18)"
              stroke="rgba(224,156,56,0.55)"
              strokeWidth="1.4"
            />
          );
        })}
        <circle cx="200" cy="150" r="4" fill="#e6e9ec" />
      </svg>
    </div>
  );
}

export function MultiplayerLobby({ onSelect, onBack }: MultiplayerLobbyProps) {
  const maps = useMemo(() => getMultiplayerMapMetadata(), []);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 overflow-y-auto bg-[rgba(8,10,12,0.94)] p-4 backdrop-blur-sm sm:p-6">
      <div className="mx-auto flex min-h-full max-w-[1400px] flex-col">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#d6912d]">Lobby Multiplayer</p>
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">Seleção de mapa</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-[10px] uppercase tracking-wider text-emerald-200">
              Servidor local · TDM
            </span>
            <button
              type="button"
              onClick={onBack}
              className="border border-white/20 px-4 py-2 text-[11px] uppercase tracking-wider text-white/75 transition-colors hover:border-[#d6912d] hover:text-[#f5c273]"
            >
              Voltar
            </button>
          </div>
        </header>

        <div className="grid flex-1 grid-cols-1 content-start gap-4 py-5 xl:grid-cols-2">
          {maps.map((map) => (
            <article
              key={map.id}
              className="group flex flex-col overflow-hidden border border-white/12 bg-[rgba(12,16,20,0.86)] transition-colors hover:border-[#d6912d]/70"
            >
              <MinimapPreview rects={map.level.minimap.rects} bounds={map.level.minimap.bounds} />
              <div className="flex flex-1 flex-col gap-4 p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider">
                    <span className="border border-white/15 px-2 py-1 text-white/70">{map.size}</span>
                    <span className="border border-white/15 px-2 py-1 text-white/70">{map.pacing}</span>
                    <span className="border border-[#d6912d]/35 bg-[#d6912d]/10 px-2 py-1 text-[#f5c273]">{map.mode}</span>
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-semibold text-white">{map.name}</h3>
                  <p className="mt-1 text-sm text-white/60">{map.subtitle}</p>
                </div>
                <ul className="grid gap-1.5 text-xs text-white/65">
                  {map.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <span className="h-1 w-1 bg-[#d6912d]" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => onSelect(map.id)}
                  className="mt-auto inline-flex items-center justify-center px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#111417] bg-[#e09c38] transition-colors hover:bg-[#ecad4f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c273]"
                  style={{ clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))' }}
                >
                  Entrar
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
