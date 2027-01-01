import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  DEFAULT_HUD_LAYOUT,
  HUD_ELEMENT_IDS,
  HUD_ELEMENT_LABELS,
  clampNumber,
  type HudElementId,
  type HudLayout,
} from '../game/hudLayout';

interface HudLayoutEditorProps {
  layout: HudLayout;
  onChange: (layout: HudLayout) => void;
  onSave: () => void;
  onCancel: () => void;
}

const ELEMENT_BASE = { fire: 64, stick: 128, jump: 48, crouch: 48, ads: 44, prone: 44, reload: 44, switch: 44 } as const;

export function HudLayoutEditor({ layout, onChange, onSave, onCancel }: HudLayoutEditorProps) {
  const [selected, setSelected] = useState<HudElementId>('fire');
  const [dragId, setDragId] = useState<HudElementId | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);

  const update = (id: HudElementId, partial: Partial<HudLayout[HudElementId]>) => {
    onChange({ ...layout, [id]: { ...layout[id], ...partial } });
  };

  const handleDragDown = (id: HudElementId) => (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragId(id);
    setSelected(id);
  };

  const handleDragMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragId === null) return;
    const surface = surfaceRef.current;
    if (!surface) return;
    const rect = surface.getBoundingClientRect();
    const x = clampNumber(((e.clientX - rect.left) / rect.width) * 100, 4, 96, layout[dragId].x);
    const y = clampNumber(((e.clientY - rect.top) / rect.height) * 100, 4, 96, layout[dragId].y);
    update(dragId, { x: Math.round(x), y: Math.round(y) });
  };

  const handleDragUp = () => setDragId(null);

  return (
    <div className="fixed inset-0 z-40 bg-[#0e1114f2] flex flex-col" data-testid="hud-layout-editor">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[rgba(255,255,255,0.14)]">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-[#f4f6f8]">
            Editar HUD
          </h2>
          <p className="text-[11px] text-[#9ea8b0]">Arraste os botões, ajuste escala e opacidade</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_HUD_LAYOUT })}
            className="px-3 py-1.5 rounded border border-[rgba(255,255,255,0.28)] text-xs uppercase tracking-wider text-[#e6e9ec] active:bg-[rgba(224,156,56,0.4)]"
          >
            Padrão
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 rounded border border-[rgba(255,255,255,0.28)] text-xs uppercase tracking-wider text-[#e6e9ec] active:bg-[rgba(224,156,56,0.4)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-3 py-1.5 rounded border-2 border-[#e09c38] bg-[rgba(224,156,56,0.9)] text-xs font-semibold uppercase tracking-wider text-[#111417] active:scale-95"
          >
            Salvar
          </button>
        </div>
      </div>

      <div
        ref={surfaceRef}
        className="relative flex-1 overflow-hidden"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragUp}
        onPointerCancel={handleDragUp}
      >
        {HUD_ELEMENT_IDS.map((id) => {
          const transform = layout[id];
          const isActive = selected === id;
          const size = ELEMENT_BASE[id];
          return (
            <div
              key={id}
              data-testid={`hud-editor-${id}`}
              onPointerDown={handleDragDown(id)}
              className={`absolute flex items-center justify-center rounded-full border-2 touch-surface select-none cursor-grab active:cursor-grabbing ${
                id === 'stick' ? 'w-32 h-32' : ''
              }`}
              style={{
                left: `${transform.x}%`,
                top: `${transform.y}%`,
                width: id === 'stick' ? undefined : size,
                height: id === 'stick' ? undefined : size,
                transform: `translate(-50%, -50%) scale(${transform.scale})`,
                opacity: transform.opacity,
                borderColor: isActive ? '#e09c38' : 'rgba(255,255,255,0.4)',
                backgroundColor: id === 'fire' ? 'rgba(224,156,56,0.85)' : 'rgba(14,18,22,0.82)',
                color: id === 'fire' ? '#111417' : '#e6e9ec',
              }}
            >
              {HUD_ELEMENT_LABELS[id]}
            </div>
          );
        })}
      </div>

      <div className="border-t border-[rgba(255,255,255,0.14)] px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <span className="text-xs uppercase tracking-widest text-[#e09c38]">
          {HUD_ELEMENT_LABELS[selected]}
        </span>
        <label className="flex items-center gap-2 text-xs text-[#d6dde3]">
          Escala
          <input
            type="range"
            min={0.7}
            max={1.8}
            step={0.05}
            value={layout[selected].scale}
            onChange={(e) => update(selected, { scale: Number(e.target.value) })}
            className="w-40 accent-[#e09c38]"
          />
          <span className="font-mono-tabular">{Math.round(layout[selected].scale * 100)}%</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-[#d6dde3]">
          Opacidade
          <input
            type="range"
            min={0.3}
            max={1}
            step={0.05}
            value={layout[selected].opacity}
            onChange={(e) => update(selected, { opacity: Number(e.target.value) })}
            className="w-40 accent-[#e09c38]"
          />
          <span className="font-mono-tabular">{Math.round(layout[selected].opacity * 100)}%</span>
        </label>
      </div>
    </div>
  );
}
