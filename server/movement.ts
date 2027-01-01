import { PLAYER_METRICS } from '../src/game/physics';
import type { PlayerNetState } from '../src/game/multiplayer';

export const MOVEMENT_TOLERANCE_M = 0.8;
export const SERVER_TICK_SEC = 1 / 30;
const PITCH_LIMIT = (84 * Math.PI) / 180;

export function isMovementTransitionValid(
  previous: PlayerNetState | undefined,
  next: PlayerNetState,
  dtSec: number = SERVER_TICK_SEC,
): boolean {
  const numericFields = [next.x, next.y, next.z, next.yaw, next.pitch, next.hp];
  if (numericFields.some((value) => !Number.isFinite(value))) return false;
  if (next.hp < 0 || next.hp > 100) return false;
  if (next.pitch < -PITCH_LIMIT || next.pitch > PITCH_LIMIT) return false;

  if (!previous) return true;
  const maxHorizontalDistance =
    PLAYER_METRICS.slideStartSpeed * dtSec + MOVEMENT_TOLERANCE_M;
  const horizontalDistance = Math.hypot(next.x - previous.x, next.z - previous.z);
  if (horizontalDistance > maxHorizontalDistance) return false;

  const maxVerticalChange = Math.max(
    PLAYER_METRICS.jumpSpeed * dtSec,
    PLAYER_METRICS.gravity * dtSec * 2,
  ) + MOVEMENT_TOLERANCE_M;
  if (Math.abs(next.y - previous.y) > maxVerticalChange) return false;

  return true;
}
