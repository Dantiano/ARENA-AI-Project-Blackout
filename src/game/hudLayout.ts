export type HudElementId =
  | 'stick'
  | 'fire'
  | 'ads'
  | 'jump'
  | 'crouch'
  | 'prone'
  | 'reload'
  | 'switch';

export interface HudElementTransform {
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

export type HudLayout = Record<HudElementId, HudElementTransform>;

export const HUD_LAYOUT_STORAGE_KEY = 'arena_ai_hud_layout_v1';

export const HUD_ELEMENT_IDS: readonly HudElementId[] = [
  'stick',
  'fire',
  'ads',
  'jump',
  'crouch',
  'prone',
  'reload',
  'switch',
];

export const HUD_ELEMENT_LABELS: Record<HudElementId, string> = {
  stick: 'Analógico',
  fire: 'Atirar',
  ads: 'Mirar',
  jump: 'Pular',
  crouch: 'Agachar',
  prone: 'Deitar',
  reload: 'Recarregar',
  switch: 'Trocar',
};

export const DEFAULT_HUD_LAYOUT: Readonly<HudLayout> = Object.freeze({
  stick: { x: 12, y: 76, scale: 1, opacity: 1 },
  fire: { x: 88, y: 78, scale: 1, opacity: 1 },
  ads: { x: 78, y: 62, scale: 1, opacity: 1 },
  jump: { x: 70, y: 78, scale: 1, opacity: 1 },
  crouch: { x: 61, y: 78, scale: 1, opacity: 1 },
  prone: { x: 88, y: 60, scale: 1, opacity: 1 },
  reload: { x: 96, y: 60, scale: 1, opacity: 1 },
  switch: { x: 88, y: 50, scale: 1, opacity: 1 },
});

const SCALE_MIN = 0.7;
const SCALE_MAX = 1.8;
const OPACITY_MIN = 0.3;
const OPACITY_MAX = 1;
const POSITION_MIN = 4;
const POSITION_MAX = 96;

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function normalizeTransform(raw: unknown, fallback: HudElementTransform): HudElementTransform {
  const src = raw && typeof raw === 'object' ? (raw as Partial<HudElementTransform>) : {};
  return {
    x: Math.round(clampNumber(src.x, POSITION_MIN, POSITION_MAX, fallback.x)),
    y: Math.round(clampNumber(src.y, POSITION_MIN, POSITION_MAX, fallback.y)),
    scale:
      Math.round(clampNumber(src.scale, SCALE_MIN, SCALE_MAX, fallback.scale) * 20) / 20,
    opacity:
      Math.round(clampNumber(src.opacity, OPACITY_MIN, OPACITY_MAX, fallback.opacity) * 20) / 20,
  };
}

export function normalizeHudLayout(raw: unknown): HudLayout {
  const src = raw && typeof raw === 'object' ? (raw as Partial<HudLayout>) : {};
  const layout = {} as HudLayout;
  for (const id of HUD_ELEMENT_IDS) {
    layout[id] = normalizeTransform(src[id], DEFAULT_HUD_LAYOUT[id]);
  }
  return layout;
}

export function loadHudLayout(): HudLayout {
  if (typeof localStorage === 'undefined') return normalizeHudLayout(null);
  try {
    const raw = localStorage.getItem(HUD_LAYOUT_STORAGE_KEY);
    if (!raw) return normalizeHudLayout(null);
    return normalizeHudLayout(JSON.parse(raw));
  } catch {
    return normalizeHudLayout(null);
  }
}

export function saveHudLayout(layout: HudLayout): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(HUD_LAYOUT_STORAGE_KEY, JSON.stringify(normalizeHudLayout(layout)));
  } catch {
    // Storage unavailable (private mode/quota) — keep the in-memory layout.
  }
}

export function resetHudLayout(): HudLayout {
  if (typeof localStorage === 'undefined') return normalizeHudLayout(null);
  try {
    localStorage.removeItem(HUD_LAYOUT_STORAGE_KEY);
  } catch {
    // Ignore storage errors; defaults still apply in memory.
  }
  return normalizeHudLayout(null);
}
