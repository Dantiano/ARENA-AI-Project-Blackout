import type { CrosshairColor, GameSettings, GraphicsQuality } from './types';

export const SETTINGS_STORAGE_KEY = 'arena_ai_settings_v1';

export const DEFAULT_SETTINGS: Readonly<GameSettings> = {
  fov: 76,
  vmFovOffset: 0,
  graphicsQuality: 'high',
  brightness: 1.0,
  fogDensity: 0.5,
  dynamicResolution: true,
  showTelemetry: true,
  autoMantle: true,
  sprintAssist: false,
  crosshairColor: 'white',
  showHitmarker: true,
  masterVolume: 0.82,
  mouseSensitivity: 1.0,
  inputSensitivity: 1.0,
  gamepadDeadzone: 0.14,
  invertY: false,
  hapticsEnabled: true,
  touchOpacity: 0.92,
  touchAutoSprint: true,
  cameraBobScale: 1.0,
  cameraRollScale: 1.0,
  cameraShakeScale: 1.0,
  dynamicFovEnabled: true,
  comfortVignette: 0.0,
  persistentCenterDot: false,
  reduceWeaponSway: false,
};

const VALID_COLORS: ReadonlySet<CrosshairColor> = new Set(['white', 'amber', 'green', 'cyan']);
const VALID_QUALITY: ReadonlySet<GraphicsQuality> = new Set(['low', 'medium', 'high', 'ultra']);

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function normalizeSettings(raw: unknown): GameSettings {
  const src = raw && typeof raw === 'object' ? (raw as Partial<GameSettings>) : {};
  const crosshairColor: CrosshairColor =
    typeof src.crosshairColor === 'string' && VALID_COLORS.has(src.crosshairColor as CrosshairColor)
      ? (src.crosshairColor as CrosshairColor)
      : DEFAULT_SETTINGS.crosshairColor;
  const graphicsQuality: GraphicsQuality =
    typeof src.graphicsQuality === 'string' && VALID_QUALITY.has(src.graphicsQuality as GraphicsQuality)
      ? (src.graphicsQuality as GraphicsQuality)
      : DEFAULT_SETTINGS.graphicsQuality;

  return {
    fov: Math.round(clampNumber(src.fov, 65, 105, DEFAULT_SETTINGS.fov)),
    vmFovOffset: Math.round(clampNumber(src.vmFovOffset, -8, 8, DEFAULT_SETTINGS.vmFovOffset)),
    graphicsQuality,
    brightness:
      Math.round(clampNumber(src.brightness, 0.5, 1.8, DEFAULT_SETTINGS.brightness) * 100) / 100,
    fogDensity:
      Math.round(clampNumber(src.fogDensity, 0, 1, DEFAULT_SETTINGS.fogDensity) * 100) / 100,
    dynamicResolution:
      typeof src.dynamicResolution === 'boolean'
        ? src.dynamicResolution
        : DEFAULT_SETTINGS.dynamicResolution,
    showTelemetry:
      typeof src.showTelemetry === 'boolean' ? src.showTelemetry : DEFAULT_SETTINGS.showTelemetry,
    autoMantle:
      typeof src.autoMantle === 'boolean' ? src.autoMantle : DEFAULT_SETTINGS.autoMantle,
    sprintAssist:
      typeof src.sprintAssist === 'boolean' ? src.sprintAssist : DEFAULT_SETTINGS.sprintAssist,
    crosshairColor,
    showHitmarker:
      typeof src.showHitmarker === 'boolean' ? src.showHitmarker : DEFAULT_SETTINGS.showHitmarker,
    masterVolume:
      Math.round(clampNumber(src.masterVolume, 0, 1, DEFAULT_SETTINGS.masterVolume) * 100) / 100,
    mouseSensitivity:
      Math.round(clampNumber(src.mouseSensitivity, 0.3, 2.5, DEFAULT_SETTINGS.mouseSensitivity) * 20) / 20,
    inputSensitivity:
      Math.round(clampNumber(src.inputSensitivity, 0.4, 2.2, DEFAULT_SETTINGS.inputSensitivity) * 20) / 20,
    gamepadDeadzone:
      Math.round(clampNumber(src.gamepadDeadzone, 0.06, 0.3, DEFAULT_SETTINGS.gamepadDeadzone) * 100) / 100,
    invertY: typeof src.invertY === 'boolean' ? src.invertY : DEFAULT_SETTINGS.invertY,
    hapticsEnabled:
      typeof src.hapticsEnabled === 'boolean' ? src.hapticsEnabled : DEFAULT_SETTINGS.hapticsEnabled,
    touchOpacity:
      Math.round(clampNumber(src.touchOpacity, 0.4, 1.0, DEFAULT_SETTINGS.touchOpacity) * 100) / 100,
    touchAutoSprint:
      typeof src.touchAutoSprint === 'boolean' ? src.touchAutoSprint : DEFAULT_SETTINGS.touchAutoSprint,
    cameraBobScale:
      Math.round(clampNumber(src.cameraBobScale, 0, 1, DEFAULT_SETTINGS.cameraBobScale) * 100) / 100,
    cameraRollScale:
      Math.round(clampNumber(src.cameraRollScale, 0, 1, DEFAULT_SETTINGS.cameraRollScale) * 100) / 100,
    cameraShakeScale:
      Math.round(clampNumber(src.cameraShakeScale, 0, 1, DEFAULT_SETTINGS.cameraShakeScale) * 100) / 100,
    dynamicFovEnabled:
      typeof src.dynamicFovEnabled === 'boolean'
        ? src.dynamicFovEnabled
        : DEFAULT_SETTINGS.dynamicFovEnabled,
    comfortVignette:
      Math.round(clampNumber(src.comfortVignette, 0, 1, DEFAULT_SETTINGS.comfortVignette) * 100) / 100,
    persistentCenterDot:
      typeof src.persistentCenterDot === 'boolean'
        ? src.persistentCenterDot
        : DEFAULT_SETTINGS.persistentCenterDot,
    reduceWeaponSway:
      typeof src.reduceWeaponSway === 'boolean'
        ? src.reduceWeaponSway
        : DEFAULT_SETTINGS.reduceWeaponSway,
  };
}

export type ComfortPresetId = 'default' | 'comfort' | 'max';

export type ComfortSettingsSubset = Pick<
  GameSettings,
  | 'cameraBobScale'
  | 'cameraRollScale'
  | 'cameraShakeScale'
  | 'dynamicFovEnabled'
  | 'comfortVignette'
  | 'persistentCenterDot'
  | 'reduceWeaponSway'
>;

export const COMFORT_PRESETS: Readonly<Record<ComfortPresetId, Readonly<ComfortSettingsSubset>>> = {
  default: {
    cameraBobScale: 1.0,
    cameraRollScale: 1.0,
    cameraShakeScale: 1.0,
    dynamicFovEnabled: true,
    comfortVignette: 0.0,
    persistentCenterDot: false,
    reduceWeaponSway: false,
  },
  comfort: {
    cameraBobScale: 0.35,
    cameraRollScale: 0.25,
    cameraShakeScale: 0.4,
    dynamicFovEnabled: false,
    comfortVignette: 0.35,
    persistentCenterDot: true,
    reduceWeaponSway: true,
  },
  max: {
    cameraBobScale: 0.0,
    cameraRollScale: 0.0,
    cameraShakeScale: 0.0,
    dynamicFovEnabled: false,
    comfortVignette: 0.65,
    persistentCenterDot: true,
    reduceWeaponSway: true,
  },
};

export function getActiveComfortPreset(settings: GameSettings): ComfortPresetId | null {
  for (const id of ['default', 'comfort', 'max'] as ComfortPresetId[]) {
    const p = COMFORT_PRESETS[id];
    if (
      Math.abs(settings.cameraBobScale - p.cameraBobScale) < 0.01 &&
      Math.abs(settings.cameraRollScale - p.cameraRollScale) < 0.01 &&
      Math.abs(settings.cameraShakeScale - p.cameraShakeScale) < 0.01 &&
      settings.dynamicFovEnabled === p.dynamicFovEnabled &&
      Math.abs(settings.comfortVignette - p.comfortVignette) < 0.01 &&
      settings.persistentCenterDot === p.persistentCenterDot &&
      settings.reduceWeaponSway === p.reduceWeaponSway
    ) {
      return id;
    }
  }
  return null;
}

export function computeComfortVignetteOpacity(
  strength: number,
  motionIntensity: number,
): number {
  const s = clampNumber(strength, 0, 1, 0);
  if (s <= 0) return 0;
  const m = clampNumber(motionIntensity, 0, 1, 0);
  return Math.min(0.82, s * (0.2 + 0.8 * m));
}

export function crosshairColorToHex(color: CrosshairColor): string {
  switch (color) {
    case 'amber':
      return '#f5b041';
    case 'green':
      return '#52e078';
    case 'cyan':
      return '#48d5e8';
    default:
      return '#f4f6f8';
  }
}

export interface ConceptReferenceItem {
  id: string;
  title: string;
  category: string;
  description: string;
  src: string;
}

export const CONCEPT_REFERENCES: readonly ConceptReferenceItem[] = [
  {
    id: 'operator-weapons',
    title: 'Operador Spec Ops & Arsenal Base',
    category: 'Personagem',
    description: 'Capacete, colete modular, fuzil de assalto suprimido, SMG MP5 e pistola semi-automática.',
    src: '/assets/aistudio/Special_ops_operator_with_weapons_0ccd7a71_4d7feb60.jpg',
  },
  {
    id: 'classes-props',
    title: 'Classes & Biblioteca de Cenário',
    category: 'Ambiente',
    description: 'Infantaria, Especialista, Pesado, contêineres, sacos de areia, tambores, refletor, cerca e Humvee.',
    src: '/assets/aistudio/Military_concept_art_character_b__4d4b4774_7a90eaa8.jpg',
  },
  {
    id: 'ghillie-k9',
    title: 'Guerrilha, Sniper Ghillie & Unidade K-9',
    category: 'Unidades',
    description: 'Atirador camuflado em ghillie, operador blackout noturno e cão tático Pastor-Belga Malinois.',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-31_at_04.09.56__2__ebfb1ee8.jpg',
  },
  {
    id: 'arsenal-sheet',
    title: 'Prancha Completa de Arsenal',
    category: 'Armamento',
    description: 'MK18 Tan, MP5 SMG, Espingarda Pump M870, Sniper L96/AWP com bipé e luneta, pistola e lança-granadas.',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-31_at_04.09.56__3__21600b4a.jpg',
  },
  {
    id: 'squad-five',
    title: 'Esquadrão Tático · 5 Classes',
    category: 'Esquadrão',
    description: 'Líder (boina vermelha), Sniper Ghillie, Artilheiro Pesado, Médica de Combate e Piloto.',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-31_at_04.09.56__1__c4d75ee6.jpg',
  },
  {
    id: 'fps-design-board',
    title: 'Board Visual FPS Militar',
    category: 'Arte',
    description: 'Direção visual de equipamento, silhuetas, materiais e leitura tática das cenas.',
    src: '/assets/aistudio/FPS_military_game_design_board_46ff5a2a.jpg',
  },
  {
    id: 'mac10-build-suggestions',
    title: 'Sugestões de Build · SMG',
    category: 'Gunsmith',
    description: 'Referência de build por papéis: CQB, controle de recuo, mobilidade e precisão.',
    src: '/assets/aistudio/mac-10-build-suggestions-v0-8tm4u0qwa1xd1.jpg',
  },
  ...Array.from({ length: 5 }, (_, index) => ({
    id: `usec-reference-${index + 1}`,
    title: `Referência Tática USEC ${index + 1}`,
    category: 'Operador',
    description: 'Materiais dessaturados, porte de carga, supressores e ergonomia de arma.',
    src: `/assets/aistudio/nikita-buyanov-usec-screenshot${index + 1}.jpg`,
  })),
];
