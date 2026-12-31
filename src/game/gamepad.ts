/**
 * Pure, decoupled W3C Gamepad API reader, radial deadzone/curve math,
 * and standard Xbox / PlayStation / Switch Pro button mapping.
 */

export interface GamepadSample {
  connected: boolean;
  label: string;
  moveX: number;
  moveZ: number;
  lookX: number;
  lookY: number;
  fireHeld: boolean;
  fireJustPressed: boolean;
  adsHeld: boolean;
  sprintHeld: boolean;
  crouchHeld: boolean;
  crouchJustPressed: boolean;
  proneJustPressed: boolean;
  diveJustPressed: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  reloadJustPressed: boolean;
  switchWeaponJustPressed: boolean;
  selectSlot1JustPressed: boolean;
  selectSlot2JustPressed: boolean;
  pauseJustPressed: boolean;
  muteJustPressed: boolean;
  startJustPressed: boolean;
}

export interface GamepadEdgeState {
  prevButtons: boolean[];
  prevFire: boolean;
  prevAds: boolean;
  sprintLatched: boolean;
}

export function createGamepadEdgeState(): GamepadEdgeState {
  return {
    prevButtons: [],
    prevFire: false,
    prevAds: false,
    sprintLatched: false,
  };
}

export function resetGamepadEdgeState(state: GamepadEdgeState): void {
  state.prevButtons.length = 0;
  state.prevFire = false;
  state.prevAds = false;
  state.sprintLatched = false;
}

export function formatGamepadLabel(rawId: string): string {
  const id = (rawId || '').toLowerCase();
  if (id.includes('xbox') || id.includes('045e') || id.includes('xinput')) return 'Xbox Controller';
  if (id.includes('dualsense') || (id.includes('054c') && id.includes('0ce6'))) return 'DualSense PS5';
  if (id.includes('dualshock') || id.includes('054c') || id.includes('wireless controller')) return 'DualShock PS4';
  if (id.includes('pro controller') || id.includes('057e') || id.includes('switch')) return 'Switch Pro';
  if (id.includes('stadia')) return 'Stadia';
  if (id.includes('8bitdo')) return '8BitDo';
  return rawId ? rawId.split('(')[0].trim().slice(0, 22) || 'Gamepad' : 'Gamepad';
}

export function applyRadialDeadzone(
  x: number,
  y: number,
  deadzone = 0.14,
): { x: number; y: number; magnitude: number } {
  const rawMag = Math.hypot(x, y);
  if (!Number.isFinite(rawMag) || rawMag <= deadzone) {
    return { x: 0, y: 0, magnitude: 0 };
  }
  const clampedMag = Math.min(1, rawMag);
  const scaledMag = (clampedMag - deadzone) / Math.max(0.0001, 1 - deadzone);
  const nx = x / rawMag;
  const ny = y / rawMag;
  return {
    x: nx * scaledMag,
    y: ny * scaledMag,
    magnitude: scaledMag,
  };
}

export function applyLookCurve(
  x: number,
  y: number,
  deadzone = 0.14,
  exponent = 1.65,
): { x: number; y: number } {
  const dz = applyRadialDeadzone(x, y, deadzone);
  if (dz.magnitude <= 0) return { x: 0, y: 0 };
  const curved = Math.pow(dz.magnitude, exponent);
  const scale = curved / dz.magnitude;
  return { x: dz.x * scale, y: dz.y * scale };
}

export interface RawGamepadLike {
  connected: boolean;
  id: string;
  axes: readonly number[];
  buttons: readonly { pressed: boolean; value: number }[];
}

function emptySample(): GamepadSample {
  return {
    connected: false,
    label: '',
    moveX: 0,
    moveZ: 0,
    lookX: 0,
    lookY: 0,
    fireHeld: false,
    fireJustPressed: false,
    adsHeld: false,
    sprintHeld: false,
    crouchHeld: false,
    crouchJustPressed: false,
    proneJustPressed: false,
    diveJustPressed: false,
    jumpHeld: false,
    jumpJustPressed: false,
    reloadJustPressed: false,
    switchWeaponJustPressed: false,
    selectSlot1JustPressed: false,
    selectSlot2JustPressed: false,
    pauseJustPressed: false,
    muteJustPressed: false,
    startJustPressed: false,
  };
}

function btnPressed(buttons: readonly { pressed: boolean; value: number }[], idx: number, threshold = 0.5): boolean {
  const b = buttons[idx];
  if (!b) return false;
  return b.pressed || b.value >= threshold;
}

/**
 * Pure parser transforming a Gamepad snapshot into game-ready Omni-Movement inputs.
 * Mapping follows W3C Standard Gamepad layout (Xbox / PlayStation / Switch Pro):
 *  - LS: Move 360° | RS: Look | L3: Sprint latch (auto-clears on stop)
 *  - RT (7): Fire | LT (6): ADS | A/Cross (0): Jump / Mantle
 *  - B/Circle (1): Crouch / Omni-Slide (hold >=190ms in engine chains Dive)
 *  - LB/L1 (4): Instant Omni-Dive | RB/R1 (5) / D-Down (13): Prone toggle
 *  - X/Square (2): Reload | Y/Triangle (3): Switch Weapon
 *  - D-Left/Right (14/15): Weapon 1 / 2 | Start (9): Pause | Select (8): Mute
 */
export function readGamepadSample(
  pad: RawGamepadLike | null | undefined,
  edge: GamepadEdgeState,
  moveDeadzone = 0.14,
  lookDeadzone = 0.12,
): GamepadSample {
  if (!pad || !pad.connected) {
    resetGamepadEdgeState(edge);
    return emptySample();
  }

  const axes = pad.axes || [];
  const buttons = pad.buttons || [];

  const move = applyRadialDeadzone(axes[0] ?? 0, axes[1] ?? 0, moveDeadzone);
  const look = applyLookCurve(axes[2] ?? 0, axes[3] ?? 0, lookDeadzone, 1.65);

  const justPressed = (idx: number, threshold = 0.5): boolean => {
    const now = btnPressed(buttons, idx, threshold);
    const prev = Boolean(edge.prevButtons[idx]);
    return now && !prev;
  };

  const fireHeld = btnPressed(buttons, 7, 0.32);
  const fireJustPressed = fireHeld && !edge.prevFire;
  const adsHeld = btnPressed(buttons, 6, 0.32);

  const l3Just = justPressed(10);
  if (l3Just) {
    edge.sprintLatched = !edge.sprintLatched;
  }
  if (move.magnitude < 0.12) {
    edge.sprintLatched = false;
  }

  const sample: GamepadSample = {
    connected: true,
    label: formatGamepadLabel(pad.id),
    moveX: move.x,
    moveZ: -move.y, // Stick up (-1) => Forward (+1)
    lookX: look.x,
    lookY: look.y,
    fireHeld,
    fireJustPressed,
    adsHeld,
    sprintHeld: edge.sprintLatched || btnPressed(buttons, 10),
    crouchHeld: btnPressed(buttons, 1),
    crouchJustPressed: justPressed(1),
    proneJustPressed: justPressed(5) || justPressed(13),
    diveJustPressed: justPressed(4) || justPressed(11) || justPressed(12),
    jumpHeld: btnPressed(buttons, 0),
    jumpJustPressed: justPressed(0),
    reloadJustPressed: justPressed(2),
    switchWeaponJustPressed: justPressed(3),
    selectSlot1JustPressed: justPressed(14),
    selectSlot2JustPressed: justPressed(15),
    pauseJustPressed: justPressed(9),
    muteJustPressed: justPressed(8),
    startJustPressed: justPressed(0) || justPressed(9),
  };

  // Snapshot button states for next rising-edge check
  for (let i = 0; i < Math.max(buttons.length, 16); i++) {
    edge.prevButtons[i] = btnPressed(buttons, i);
  }
  edge.prevFire = fireHeld;
  edge.prevAds = adsHeld;

  return sample;
}

/**
 * Safely triggers dual-rumble haptic feedback on supported controllers.
 */
export function triggerGamepadRumble(
  pad: Gamepad | null | undefined,
  strongMagnitude: number,
  weakMagnitude: number,
  durationMs: number,
): void {
  if (!pad || !pad.connected) return;
  const actuator = (pad as Gamepad & {
    vibrationActuator?: {
      playEffect?: (
        type: string,
        params: {
          startDelay: number;
          duration: number;
          weakMagnitude: number;
          strongMagnitude: number;
        },
      ) => Promise<string>;
    };
  }).vibrationActuator;
  if (!actuator || typeof actuator.playEffect !== 'function') return;
  try {
    void actuator.playEffect('dual-rumble', {
      startDelay: 0,
      duration: Math.max(10, Math.min(800, durationMs)),
      weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
      strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
    });
  } catch {
    // Ignore unsupported actuators
  }
}
