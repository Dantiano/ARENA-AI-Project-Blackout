import type { WeaponId } from './types';

export type AttachmentSlot =
  | 'muzzle'
  | 'barrel'
  | 'optic'
  | 'stock'
  | 'perk'
  | 'laser'
  | 'underbarrel'
  | 'ammunition'
  | 'rearGrip';

export interface AttachmentSpec {
  id: string;
  slot: AttachmentSlot;
  name: string;
  /** Stat modifiers applied to the weapon */
  modifiers: Partial<AttachmentModifiers>;
}

export interface AttachmentModifiers {
  /** Percentage modifiers, e.g. +0.1 = +10% */
  damageMul: number;
  accuracyMul: number;
  fireRateMul: number;
  rangeMul: number;
  mobilityMul: number;
  controlMul: number;
}

export const NO_MODIFIERS: Readonly<AttachmentModifiers> = {
  damageMul: 1.0,
  accuracyMul: 1.0,
  fireRateMul: 1.0,
  rangeMul: 1.0,
  mobilityMul: 1.0,
  controlMul: 1.0,
};

export const ATTACHMENT_CATALOG: readonly AttachmentSpec[] = [
  // Muzzle
  { id: 'agency-suppressor', slot: 'muzzle', name: 'Agency Suppressor', modifiers: { accuracyMul: 1.05, rangeMul: 0.97, controlMul: 1.08 } },
  { id: 'sound-suppressor', slot: 'muzzle', name: 'Sound Suppressor', modifiers: { accuracyMul: 1.03, rangeMul: 0.94, controlMul: 1.04 } },
  { id: 'muzzle-brake', slot: 'muzzle', name: 'Muzzle Brake', modifiers: { controlMul: 1.12, mobilityMul: 0.97 } },
  // Barrel
  { id: 'task-force-barrel', slot: 'barrel', name: 'Task Force Barrel', modifiers: { damageMul: 1.08, rangeMul: 1.12, mobilityMul: 0.88 } },
  { id: 'ranger-barrel', slot: 'barrel', name: 'Ranger Foregrip', modifiers: { accuracyMul: 1.08, controlMul: 1.04, mobilityMul: 0.95 } },
  { id: 'stub-barrel', slot: 'barrel', name: 'Stub Barrel', modifiers: { mobilityMul: 1.08, rangeMul: 0.88 } },
  // Optic
  { id: 'axial-arms-3x', slot: 'optic', name: 'Axial Arms 3x', modifiers: { accuracyMul: 1.12, mobilityMul: 0.94 } },
  { id: 'vision-flex-2x', slot: 'optic', name: 'Vision Flex 2x', modifiers: { accuracyMul: 1.06, mobilityMul: 0.97 } },
  { id: 'quickdot-reflex', slot: 'optic', name: 'QuickDot Reflex', modifiers: { mobilityMul: 1.03 } },
  // Stock
  { id: 'sas-combat-stock', slot: 'stock', name: 'SAS Combat Stock', modifiers: { mobilityMul: 1.12, controlMul: 0.96 } },
  { id: 'tactical-stock', slot: 'stock', name: 'Tactical Stock', modifiers: { controlMul: 1.08, mobilityMul: 0.95 } },
  { id: 'wire-stock', slot: 'stock', name: 'Wire Stock', modifiers: { mobilityMul: 1.08, controlMul: 0.92 } },
  // Underbarrel
  { id: 'stiker-foregrip', slot: 'underbarrel', name: 'Striker Foregrip', modifiers: { controlMul: 1.1, mobilityMul: 0.96 } },
  { id: 'ranger-foregrip', slot: 'underbarrel', name: 'Ranger Foregrip', modifiers: { accuracyMul: 1.06, controlMul: 1.04 } },
  // Rear Grip
  { id: 'sturdy-grip-tape', slot: 'rearGrip', name: 'Sturdy Grip Tape', modifiers: { controlMul: 1.06, mobilityMul: 1.02 } },
  { id: 'rubber-grip', slot: 'rearGrip', name: 'Rubberized Grip', modifiers: { controlMul: 1.04 } },
  // Ammunition
  { id: 'fmj-rounds', slot: 'ammunition', name: 'FMJ Rounds', modifiers: { damageMul: 1.04, rangeMul: 1.04, mobilityMul: 0.97 } },
  { id: 'fast-mags', slot: 'ammunition', name: 'Fast Mags', modifiers: { mobilityMul: 1.06 } },
  { id: 'extended-mags', slot: 'ammunition', name: 'Extended Mags A1', modifiers: { mobilityMul: 0.94 } },
  // Laser
  { id: 'compact-laser', slot: 'laser', name: 'Compact Laser', modifiers: { accuracyMul: 1.03, mobilityMul: 1.02 } },
  // Perk
  { id: 'sleight-of-hand', slot: 'perk', name: 'Sleight of Hand', modifiers: { mobilityMul: 1.05 } },
];

export const ATTACHMENT_SLOT_ORDER: readonly AttachmentSlot[] = [
  'muzzle',
  'barrel',
  'optic',
  'stock',
  'perk',
  'laser',
  'underbarrel',
  'ammunition',
  'rearGrip',
];

const VALID_ATTACHMENT_SLOTS = new Set<string>(ATTACHMENT_SLOT_ORDER);
const VALID_ATTACHMENT_IDS = new Set(ATTACHMENT_CATALOG.map((attachment) => attachment.id));

export type Loadout = Partial<Record<AttachmentSlot, string>>;

export const LOADOUT_STORAGE_KEY = 'arena_ai_loadouts_v1';

export function computeModifiers(loadout: Loadout): AttachmentModifiers {
  const result = { ...NO_MODIFIERS };
  for (const slotId of Object.keys(loadout) as AttachmentSlot[]) {
    const attachmentId = loadout[slotId];
    if (!attachmentId) continue;
    const att = ATTACHMENT_CATALOG.find((a) => a.id === attachmentId);
    if (!att) continue;
    result.damageMul *= att.modifiers.damageMul ?? 1.0;
    result.accuracyMul *= att.modifiers.accuracyMul ?? 1.0;
    result.fireRateMul *= att.modifiers.fireRateMul ?? 1.0;
    result.rangeMul *= att.modifiers.rangeMul ?? 1.0;
    result.mobilityMul *= att.modifiers.mobilityMul ?? 1.0;
    result.controlMul *= att.modifiers.controlMul ?? 1.0;
  }
  return result;
}

export interface LoadoutPreview {
  damage: number;
  accuracy: number;
  fireRate: number;
  range: number;
  mobility: number;
  control: number;
}

export function previewStats(
  base: { damage: number; fireRateRpm: number; rangeMeters: number; spreadHipDeg: number; moveSpeedMult: number },
  loadout: Loadout,
): LoadoutPreview {
  const mods = computeModifiers(loadout);
  return {
    damage: Math.round(base.damage * mods.damageMul * 10) / 10,
    accuracy: Math.round(100 / (base.spreadHipDeg * mods.accuracyMul) * 10) / 10,
    fireRate: Math.round(base.fireRateRpm * mods.fireRateMul),
    range: Math.round(base.rangeMeters * mods.rangeMul),
    mobility: Math.round(base.moveSpeedMult * mods.mobilityMul * 100),
    control: Math.round((2.0 - base.spreadHipDeg * 0.2) * mods.controlMul * 50),
  };
}

function sanitizeLoadout(value: unknown): Loadout | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  const result: Loadout = {};
  for (const [slot, attachmentId] of Object.entries(source)) {
    if (!VALID_ATTACHMENT_SLOTS.has(slot)) continue;
    if (typeof attachmentId !== 'string' || !VALID_ATTACHMENT_IDS.has(attachmentId)) continue;
    result[slot as AttachmentSlot] = attachmentId;
  }
  return Object.keys(result).length > 0 ? result : null;
}

function loadPersistedLoadouts(): Partial<Record<WeaponId, Loadout>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOADOUT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const result: Partial<Record<WeaponId, Loadout>> = {};
    for (const [weaponId, loadout] of Object.entries(parsed)) {
      const clean = sanitizeLoadout(loadout);
      if (clean) result[weaponId as WeaponId] = clean;
    }
    return result;
  } catch {
    return {};
  }
}

function persistLoadouts(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOADOUT_STORAGE_KEY, JSON.stringify(LOADOUT_STORAGE));
  } catch {
    // Ignore restricted storage while keeping the runtime loadout active.
  }
}

export function loadoutForWeapon(weaponId: WeaponId): Loadout {
  return LOADOUT_STORAGE[weaponId] ?? {};
}

const LOADOUT_STORAGE = loadPersistedLoadouts();

export function saveLoadout(weaponId: WeaponId, loadout: Loadout): void {
  LOADOUT_STORAGE[weaponId] = { ...loadout };
  persistLoadouts();
}
