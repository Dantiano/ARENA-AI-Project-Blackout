import type { WeaponId } from './types';

export const PROGRESSION_STORAGE_KEY = 'arena_ai_progression_v1';

export const XP_PER_KILL = 100;
export const XP_HEADSHOT_BONUS = 50;
export const XP_MELEE_BONUS = 75;

export interface ProgressionState {
  xp: number;
  level: number;
  credits: number;
}

export const WEAPON_UNLOCK_LEVELS: Record<WeaponId, number> = {
  'mk18-blackout': 1,
  'm9-blackout': 1,
  'mp5-tactical': 1,
  'm870-breacher': 1,
  'l96-ghost': 1,
  'akr-74': 2,
  'vector-9': 4,
  'breach-12': 6,
  'longbow-dmr': 8,
  'judge-357': 10,
};

export const DEFAULT_PROGRESSION: Readonly<ProgressionState> = Object.freeze({
  xp: 0,
  level: 1,
  credits: 0,
});

/** XP curve: 500 XP for the first levels, growing by 250 per level. */
export function xpRequiredForLevel(level: number): number {
  return 500 + Math.max(0, level - 1) * 250;
}

export function applyKill(
  state: ProgressionState,
  options: { headshot?: boolean; melee?: boolean } = {},
): { state: ProgressionState; xpGained: number; leveledUp: boolean } {
  const xpGained =
    XP_PER_KILL + (options.headshot ? XP_HEADSHOT_BONUS : 0) + (options.melee ? XP_MELEE_BONUS : 0);
  const creditsGained = options.headshot ? 15 : 10;
  let { xp, level, credits } = state;
  xp += xpGained;
  credits += creditsGained;
  let leveledUp = false;
  while (xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
    leveledUp = true;
  }
  return { state: { xp, level, credits }, xpGained, leveledUp };
}

export function unlockedWeapons(state: ProgressionState): WeaponId[] {
  return (Object.keys(WEAPON_UNLOCK_LEVELS) as WeaponId[]).filter(
    (id) => state.level >= WEAPON_UNLOCK_LEVELS[id],
  );
}

export function normalizeProgression(raw: unknown): ProgressionState {
  const src = raw && typeof raw === 'object' ? (raw as Partial<ProgressionState>) : {};
  const xp = typeof src.xp === 'number' && Number.isFinite(src.xp) ? Math.max(0, Math.floor(src.xp)) : 0;
  const level =
    typeof src.level === 'number' && Number.isFinite(src.level) ? Math.max(1, Math.floor(src.level)) : 1;
  const credits =
    typeof src.credits === 'number' && Number.isFinite(src.credits) ? Math.max(0, Math.floor(src.credits)) : 0;
  return { xp, level, credits };
}

export function loadProgression(): ProgressionState {
  if (typeof localStorage === 'undefined') return normalizeProgression(null);
  try {
    const raw = localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) return normalizeProgression(null);
    return normalizeProgression(JSON.parse(raw));
  } catch {
    return normalizeProgression(null);
  }
}

export function saveProgression(state: ProgressionState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(normalizeProgression(state)));
  } catch {
    // Storage unavailable — keep in-memory progression.
  }
}
