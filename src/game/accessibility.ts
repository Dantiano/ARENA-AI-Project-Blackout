export type ColorBlindMode = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';

export const COLORBLIND_HITMARKER_COLORS: Readonly<Record<ColorBlindMode, string>> = {
  none: '#f4f6f8',
  protanopia: '#48a8e8',
  deuteranopia: '#f5b041',
  tritanopia: '#52e078',
};

export interface AccessibilitySettings {
  colorBlindMode: ColorBlindMode;
  reduceShake: boolean;
  adsToggle: boolean;
  sprintToggle: boolean;
}

export const DEFAULT_ACCESSIBILITY: Readonly<AccessibilitySettings> = {
  colorBlindMode: 'none',
  reduceShake: false,
  adsToggle: false,
  sprintToggle: false,
};

const VALID_MODES: ReadonlySet<ColorBlindMode> = new Set(['none', 'protanopia', 'deuteranopia', 'tritanopia']);

export function normalizeAccessibility(raw: unknown): AccessibilitySettings {
  const src = raw && typeof raw === 'object' ? (raw as Partial<AccessibilitySettings>) : {};
  const colorBlindMode: ColorBlindMode =
    typeof src.colorBlindMode === 'string' && VALID_MODES.has(src.colorBlindMode as ColorBlindMode)
      ? (src.colorBlindMode as ColorBlindMode)
      : DEFAULT_ACCESSIBILITY.colorBlindMode;
  return {
    colorBlindMode,
    reduceShake: typeof src.reduceShake === 'boolean' ? src.reduceShake : DEFAULT_ACCESSIBILITY.reduceShake,
    adsToggle: typeof src.adsToggle === 'boolean' ? src.adsToggle : DEFAULT_ACCESSIBILITY.adsToggle,
    sprintToggle: typeof src.sprintToggle === 'boolean' ? src.sprintToggle : DEFAULT_ACCESSIBILITY.sprintToggle,
  };
}

export function hitmarkerColorForMode(mode: ColorBlindMode): string {
  return COLORBLIND_HITMARKER_COLORS[mode] ?? COLORBLIND_HITMARKER_COLORS.none;
}
