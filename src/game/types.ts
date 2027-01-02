import type { DeviceCapabilityReport } from '../platform/deviceCapabilities';

export type GamePhase = 'title' | 'playing' | 'paused';

export type WeaponId =
  | 'm9-blackout'
  | 'mk18-blackout'
  | 'mp5-tactical'
  | 'm870-breacher'
  | 'l96-ghost'
  | 'akr-74'
  | 'vector-9'
  | 'breach-12'
  | 'longbow-dmr'
  | 'judge-357';

export type CrosshairColor = 'white' | 'amber' | 'green' | 'cyan';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface GameSettings {
  fov: number;
  vmFovOffset: number;
  graphicsQuality: GraphicsQuality;
  brightness: number;
  fogDensity: number;
  dynamicResolution: boolean;
  showTelemetry: boolean;
  autoMantle: boolean;
  sprintAssist: boolean;
  crosshairColor: CrosshairColor;
  showHitmarker: boolean;
  masterVolume: number;
  mouseSensitivity: number;
  inputSensitivity: number;
  gamepadDeadzone: number;
  invertY: boolean;
  hapticsEnabled: boolean;
  touchOpacity: number;
  touchAutoSprint: boolean;
  // Anti-motion sickness / comfort options
  cameraBobScale: number;
  cameraRollScale: number;
  cameraShakeScale: number;
  dynamicFovEnabled: boolean;
  comfortVignette: number;
  persistentCenterDot: boolean;
  reduceWeaponSway: boolean;
}

export type FireMode = 'semi' | 'auto';

export type Stance = 'stand' | 'crouch' | 'prone';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ColliderBox {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  /** Optional ramp slope along X or Z for smooth walk-up geometry */
  surface?: 'concrete' | 'metal' | 'wood' | 'earth';
  isBoundary?: boolean;
}

export interface RampSurface {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Elevation (meters) at low end and high end */
  yLow: number;
  yHigh: number;
  /** Axis along which height increases from low -> high */
  axis: 'x+' | 'x-' | 'z+' | 'z-';
}

export interface TargetSpec {
  id: string;
  lane: number;
  distanceMeters: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  maxHp: number;
  width: number;
  height: number;
  depth: number;
}

export interface TargetRuntime {
  id: string;
  lane: number;
  distanceMeters: number;
  hp: number;
  maxHp: number;
  down: boolean;
  respawnTimer: number;
  hitFlashTimer: number;
  tiltAngle: number;
  collider: ColliderBox;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  role: string;
  caliber: string;
  slot: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  fireMode: FireMode;
  pellets?: number;
  damage: number;
  fireRateRpm: number;
  magazineSize: number;
  reserveMax: number;
  reloadTimeSec: number;
  equipTimeSec: number;
  rangeMeters: number;
  spreadHipDeg: number;
  spreadAdsDeg: number;
  recoilPitchDeg: number;
  recoilYawDeg: number;
  adsFov: number;
  moveSpeedMult: number;
  /** Viewmodel asset path placeholder for FASE 02 GLB integration */
  viewmodelAssetSlot: string;
  /** Socket local offset relative to weapon root for muzzle flash/tracer */
  muzzleLocalOffset: Vec3;
}

export interface WeaponInstanceState {
  id: WeaponId;
  ammoInMag: number;
  reserveAmmo: number;
  cooldownTimer: number;
  reloadTimer: number;
  reloadDurationSec: number;
  equipTimer: number;
  recoilBloom: number;
}

export interface PlayerState {
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  pitch: number;
  grounded: boolean;
  stance: Stance;
  sprinting: boolean;
  eyeHeight: number;
  height: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  bobPhase: number;
  bobAmount: number;
  stepAccum: number;
  hp: number;
  maxHp: number;
  // Tactical slide state
  sliding: boolean;
  slideTimer: number;
  slideDuration: number;
  slideCooldownTimer: number;
  slideCancelTimer: number;
  slideDirX: number;
  slideDirZ: number;
  // Ledge mantle / vault state
  mantling: boolean;
  mantleTimer: number;
  mantleDuration: number;
  mantleCooldownTimer: number;
  mantleStart: Vec3;
  mantleTarget: Vec3;
  mantleEndCrouch: boolean;
  // Prone positioning, supine roll & omni dolphin dive state
  proneBodyYaw: number;
  supine: boolean;
  diving: boolean;
  diveTimer: number;
  diveCooldownTimer: number;
  diveRecoveryTimer: number;
  diveDirX: number;
  diveDirZ: number;
}

export interface MoveInput {
  /** Right (+1) / Left (-1) */
  moveX: number;
  /** Forward (+1) / Backward (-1) */
  moveZ: number;
  sprint: boolean;
  crouch: boolean;
  crouchJustPressed?: boolean;
  proneJustPressed?: boolean;
  diveJustPressed?: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  aiming?: boolean;
  autoMantle?: boolean;
}

export interface WeaponSummary {
  id: WeaponId;
  slot: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  shortName: string;
  name: string;
  role: string;
  ammoInMag: number;
  reserveAmmo: number;
  magazineSize: number;
  reloading: boolean;
  reloadProgress: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  pointerLocked: boolean;
  muted: boolean;
  volume: number;
  hp: number;
  maxHp: number;
  stance: Stance;
  sprinting: boolean;
  sliding: boolean;
  diving: boolean;
  supine: boolean;
  mantling: boolean;
  canMantle: boolean;
  speedMs: number;
  grounded: boolean;
  baseFov: number;
  currentFov: number;
  autoMantle: boolean;
  sprintAssist: boolean;
  gamepadConnected: boolean;
  gamepadLabel: string;
  invertY: boolean;
  inputSensitivity: number;
  hapticsEnabled: boolean;
  comfortMotionIntensity: number;
  settings: GameSettings;
  posX: number;
  posY: number;
  posZ: number;
  headingDeg: number;
  activeWeapon: WeaponSummary;
  weapons: WeaponSummary[];
  aiming: boolean;
  spreadFactor: number;
  shotsFired: number;
  shotsHit: number;
  targetsCleared: number;
  accountLevel: number;
  accountXp: number;
  accountXpForNextLevel: number;
  hitMarkerActive: boolean;
  hitMarkerKill: boolean;
  lastHitDistance: number;
  lastHitZone: string;
  meleeActive: boolean;
  playerDead: boolean;
  damageFlashActive: boolean;
  damageDirectionDeg: number;
  nearMissActive: boolean;
  elapsedSec: number;
  fps: number;
  drawCalls: number;
  triangles: number;
  sectorName: string;
  activeChallenges: string;
  isSoftwareGl: boolean;
  platform: DeviceCapabilityReport;
}

export interface MinimapStaticGeometry {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  rects: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    kind: 'cover' | 'building' | 'tower' | 'vehicle';
  }>;
  targets: Array<{ id: string; x: number; z: number }>;
}

export interface LevelDefinition {
  id: string;
  name: string;
  spawn: { x: number; y: number; z: number; yaw: number; pitch: number };
  playableBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: ColliderBox[];
  ramps: RampSurface[];
  targets: TargetSpec[];
  minimap: MinimapStaticGeometry;
}
