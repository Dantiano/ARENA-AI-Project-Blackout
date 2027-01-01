import { WEAPON_SPECS } from './weapons';
import type { WeaponId } from './types';

export interface TtkRow {
  weaponId: WeaponId;
  shotsToKill: number;
  timeToKillSec: number;
  dps: number;
}

const STANDARD_DISTANCES = [10, 25, 50, 75];

export function computeTtkTable(): Array<{ distanceM: number; rows: TtkRow[] }> {
  return STANDARD_DISTANCES.map((distance) => ({
    distanceM: distance,
    rows: (Object.keys(WEAPON_SPECS) as WeaponId[]).map((id) => {
      const spec = WEAPON_SPECS[id];
      const effectiveDamage = spec.damage * (distance <= spec.rangeMeters ? 1.0 : Math.max(0.3, 1 - (distance - spec.rangeMeters) / 200));
      const bodyShots = Math.ceil(100 / effectiveDamage);
      const intervalSec = 60 / spec.fireRateRpm;
      const ttk = (bodyShots - 1) * intervalSec;
      return {
        weaponId: id,
        shotsToKill: bodyShots,
        timeToKillSec: Math.round(ttk * 1000) / 1000,
        dps: Math.round((effectiveDamage / intervalSec) * 10) / 10,
      };
    }),
  }));
}

export function isTtkBalanced(): boolean {
  const table = computeTtkTable();
  for (const row of table[0].rows) {
    if (row.timeToKillSec <= 0) return false;
    if (row.shotsToKill < 1) return false;
  }
  return true;
}
