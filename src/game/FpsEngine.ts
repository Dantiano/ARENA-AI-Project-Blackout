import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FpsAudio } from './audio';
import { getPortraitFactor } from './viewmodel';
import { getLevelById } from './levelDataPool';
import { getChallengeLabel, getChallengeModifiers, parseChallengeParam, type ChallengeId, type ChallengeModifiers } from './challenges';
import { loadWeaponGlb } from './weaponModelLoader';
import {
  createGunplayState,
  registerKill as gunplayRegisterKill,
  registerPlayerDamage,
  updateGunplay,
  canRegenHealth,
  HEALTH_REGEN_RATE_PCT_SEC,
  type GunplayState,
} from './gunplay';
import {
  getViewModelPose,
  getViewModelRenderFov,
} from './viewmodel';
import {
  applyCodmHitZoneDamage,
  computeCodmSpreadDeg,
  getAdsDampRate,
  getCodmGunplayProfile,
  getSprintToFireSec,
  getCodmHitZoneLabel,
  resolveCodmHitZone,
} from './codmGunplay';
import {
  buildBarbedFence,
  buildContainer,
  buildCrateCluster,
  buildFloodlightGenerator,
  buildFuelDrums,
  buildJerseyBarrier,
  buildKnifeViewmodel,
  buildReactiveTarget,
  buildSandbagWall,
  buildTacticalHumvee,
  buildWatchtower,
  buildWeaponViewmodel,
  resetPropMaterialCache,
  type TargetVisual,
} from './models';
import {
  applyLookDelta,
  clampBaseFov,
  clampDt,
  computeTargetFov,
  createInitialPlayerState,
  damp,
  getSupportSurfaceAt,
  PLAYER_METRICS,
  raycastClosestBox,
  stepPlayer,
} from './physics';
import {
  createProceduralMotionState,
  impulseDiveLand,
  impulseDiveStart,
  impulseJump,
  impulseLanding,
  impulseLook,
  impulseMantleComplete,
  impulseMantleStart,
  impulseRecoil,
  impulseSlideStart,
  resetProceduralMotion,
  stepProceduralMotion,
  type ProceduralMotionOutput,
} from './proceduralMotion';
import {
  createGamepadEdgeState,
  formatGamepadLabel,
  readGamepadSample,
  resetGamepadEdgeState,
  triggerGamepadRumble,
  type GamepadSample,
} from './gamepad';
import { createProceduralTextures, createStencilSignTexture, type ProceduralTextureSet } from './textures';
import { createDeviceCapabilityReport, type DeviceCapabilityReport } from '../platform/deviceCapabilities';
import { resolveLifecycleActions, type WebviewLifecycleEvent, type WebviewLifecycleAction } from '../platform/webviewLifecycle';
import { DEFAULT_SETTINGS, normalizeSettings, SETTINGS_STORAGE_KEY } from './settings';
import {
  WEAPON_UNLOCK_LEVELS,
  applyKill,
  loadProgression,
  saveProgression,
  xpRequiredForLevel,
} from './progression';
import { getPreset } from './graphicsPresets';
import {
  cancelMelee,
  createMeleeRuntime,
  getMeleePose,
  isMeleeStrikeWindow,
  MELEE_ATTACK,
  MELEE_HIT_STOP_SEC,
  isMeleeBackstabImpact,
  resolveMeleeDamage,
  startMelee,
  stepMelee,
  type MeleeRuntime,
} from './melee';
import {
  computeModifiers,
  loadoutForWeapon,
  NO_MODIFIERS,
  type AttachmentModifiers,
  type Loadout,
} from './weaponLoadout';
import {
  COMBAT_ENEMY_SPECS,
  applyDamageToEnemy,
  createEnemies,
  resolveEnemyShot,
  stepEnemy,
  type EnemyRuntime,
} from './enemy';
import type {
  GamePhase,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
  LevelDefinition,
  MoveInput,
  PlayerState,
  TargetRuntime,
  WeaponId,
  WeaponInstanceState,
} from './types';
import {
  applyHitToTarget,
  cancelReload,
  createTargetRuntimes,
  createWeaponInventory,
  startReload,
  stepTargets,
  getReloadTimeSec,
  stepWeapon,
  summarizeWeapon,
  switchWeapon,
  tryFireWeapon,
  WEAPON_ORDER,
  WEAPON_SPECS,
} from './weapons';

// Pre-allocated scratch objects to eliminate GC allocations inside the render loop
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _muzzleWorld = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _flashBaseColor = new THREE.Color(0xffffff);
const _flashHitColor = new THREE.Color(0xffb454);

interface TracerItem {
  line: THREE.Line;
  positions: Float32Array;
  mat: THREE.LineBasicMaterial;
  life: number;
  maxLife: number;
}

interface SparkItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface FpsEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export class FpsEngine {
  private readonly mountEl: HTMLElement;
  private readonly callbacks: FpsEngineCallbacks;
  private readonly level: LevelDefinition;
  private readonly challengeIds: ChallengeId[];
  private readonly challengeMods: ChallengeModifiers;
  private readonly isSoftwareGl: boolean;
  private readonly platformCapabilities: DeviceCapabilityReport;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly weaponScene: THREE.Scene;
  private readonly weaponCamera: THREE.PerspectiveCamera;
  private readonly textures: ProceduralTextureSet;
  private readonly extraTextures: THREE.Texture[] = [];
  private readonly audio = new FpsAudio();
  private readonly resizeObserver: ResizeObserver;

  private phase: GamePhase = 'title';
  private pointerLocked = false;
  private disposed = false;

  private player: PlayerState;
  private inventory: Record<WeaponId, WeaponInstanceState>;
  private activeWeaponId: WeaponId = 'mk18-blackout';
  private lastWeaponId: WeaponId = 'm9-blackout';
  private targetRuntimes: TargetRuntime[] = [];
  private gunplay: GunplayState = createGunplayState();
  private targetVisuals = new Map<string, TargetVisual>();
  private beaconMesh: THREE.Mesh | null = null;

  // Viewmodel hierarchy attached to camera
  private readonly weaponRoot = new THREE.Group();
  private readonly weaponModels = new Map<
    WeaponId,
    { group: THREE.Group; muzzleFlash: THREE.Mesh; slideOrBolt: THREE.Object3D }
  >();
  private readonly motion = createProceduralMotionState();
  private readonly motionOut: ProceduralMotionOutput = {
    camOffsetX: 0,
    camOffsetY: 0,
    camRoll: 0,
    camPitchOffset: 0,
    weaponOffsetX: 0,
    weaponOffsetY: 0,
    weaponOffsetZ: 0,
    weaponRotX: 0,
    weaponRotY: 0,
    weaponRotZ: 0,
    fovPunchDeg: 0,
  };
  private muzzleFlashTimer = 0;
  private adsBlend = 0;
  private trauma = 0;
  private prevYaw = 0;
  private comfortMotionIntensity = 0;

  // User preferences (persisted in localStorage)
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private baseFovDeg: number = DEFAULT_SETTINGS.fov;
  private autoMantleEnabled = DEFAULT_SETTINGS.autoMantle;
  private sprintAssistEnabled = DEFAULT_SETTINGS.sprintAssist;
  private invertY = DEFAULT_SETTINGS.invertY;
  private inputSensitivity = DEFAULT_SETTINGS.inputSensitivity;
  private hapticsEnabled = DEFAULT_SETTINGS.hapticsEnabled;
  private sunLight: THREE.DirectionalLight | null = null;
  private canMantle = false;
  private crouchHoldTimer = 0;
  private crouchHoldDived = false;

  // Gamepad API state
  private readonly gamepadEdge = createGamepadEdgeState();
  private gamepadConnected = false;
  private gamepadLabel = '';
  private activeGamepad: Gamepad | null = null;
  private latestGamepad: GamepadSample = readGamepadSample(null, this.gamepadEdge);

  // Pooled tracers & impact sparks
  private readonly tracers: TracerItem[] = [];
  private tracerIdx = 0;
  private readonly sparks: SparkItem[] = [];
  private sparkIdx = 0;
  private readonly muzzleLight: THREE.PointLight;

  // Input state
  private readonly keysPressed = new Set<string>();
  private mouseFireHeld = false;
  private mouseAdsHeld = false;
  private fireJustPressed = false;
  private jumpJustPressed = false;
  private crouchJustPressed = false;
  private proneJustPressed = false;
  private diveJustPressed = false;
  private dragLookActive = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchFireHeld = false;
  private touchAdsHeld = false;
  private touchCrouchHeld = false;
  private touchSprintHeld = false;
  private adsToggle = false;
  private readonly lookSensitivity = 0.0023;
  private readonly touchLookSensitivity = 0.0052;

  // Session metrics
  private elapsedSec = 0;
  private titleTime = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private targetsCleared = 0;
  private hitMarkerTimer = 0;
  private hitMarkerKill = false;
  private lastHitDistance = 0;
  private lastHitZone = '';

  // Timing & pacing
  private rafId = 0;
  private timerId = 0;
  private lastFrameMs = 0;
  private lastHudEmitMs = 0;
  private fpsAccumTime = 0;
  private fpsAccumFrames = 0;
  private smoothedFps = 60;
  private lastTotalDrawCalls = 0;
  private lastTotalTriangles = 0;
  private dynamicResScale = 1.0;
  private dynResCooldownSec = 0;
  // Enemy AI disabled on the training ground — preserved for multiplayer/other modes.
  // Re-enable by setting this to createEnemies(COMBAT_ENEMY_SPECS).
  private enemies: EnemyRuntime[] = [];
  private playerDamageFlashSec = 0;
  private playerDamageDirX = 0;
  private playerDamageDirZ = 0;
  private playerDead = false;
  private playerDeathTimerSec = 0;
  private nearMissSec = 0;
  private readonly meleeState: MeleeRuntime = createMeleeRuntime();
  private meleeJustPressed = false;
  private hitStopTimerSec = 0;
  private progression = loadProgression();
  private readonly loadoutModifiers = new Map<WeaponId, AttachmentModifiers>();
  private knifeModel: THREE.Group | null = null;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private vignettePass: ShaderPass | null = null;
  private gradingPass: ShaderPass | null = null;

  constructor(mountEl: HTMLElement, callbacks: FpsEngineCallbacks, autostart = false) {
    this.mountEl = mountEl;
    this.callbacks = callbacks;
    this.platformCapabilities = createDeviceCapabilityReport();
    this.isSoftwareGl = this.platformCapabilities.softwareRenderer;
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    this.level = getLevelById(params.get('map'));
    this.challengeIds = parseChallengeParam(params.get('challenge'));
    this.challengeMods = getChallengeModifiers(this.challengeIds);

    this.player = createInitialPlayerState(this.level.spawn);
    this.inventory = createWeaponInventory();
    this.refreshLoadoutModifiers();
    this.targetRuntimes = createTargetRuntimes(this.level.targets);
    this.enemies = [];

    // Load saved FOV & auto-mantle preferences
    this.loadSettings();

    // Renderer (autoClear disabled so weaponScene renders in a depth-cleared pass with zero wall clipping)
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.getTargetExposure();
    this.renderer.setPixelRatio(this.getTargetPixelRatio());
    this.renderer.shadowMap.enabled = this.shouldCastShadows();
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.outline = 'none';
    this.renderer.domElement.tabIndex = 0;
    this.mountEl.appendChild(this.renderer.domElement);

    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height, false);

    // Scene & atmosphere
    this.scene = new THREE.Scene();
    const horizonColor = 0xc9c2b2;
    this.scene.background = new THREE.Color(horizonColor);
    this.scene.fog = new THREE.FogExp2(horizonColor, this.getTargetFogDensity());

    // World Camera
    const preset0 = getPreset(this.settings.graphicsQuality);
    const fovBoost = width < 900 ? preset0.mobileFovBoost : 0;
    this.camera = new THREE.PerspectiveCamera(this.baseFovDeg + fovBoost, width / height, 0.08, 360);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Isolated Dual-Pass ViewModel Scene & Camera (independent FOV, zero wall clipping)
    this.weaponScene = new THREE.Scene();
    this.weaponCamera = new THREE.PerspectiveCamera(54, width / height, 0.01, 4.0);
    this.weaponScene.add(this.weaponCamera);

    // Studio IBL reflections shared across world & viewmodel so metals stay cohesive
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.weaponScene.environment = envTex;
    this.scene.environmentIntensity = 0.72;
    this.weaponScene.environmentIntensity = 0.85;
    pmrem.dispose();

    // Procedural PBR textures
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Post-processing pipeline
    this.setupPostProcessing(width, height);

    // Build sky, lighting, compound geometry, viewmodels, and VFX pools
    this.setupLighting();
    this.buildSkyDome();
    this.buildLevelGeometry();
    this.setupWeaponViewmodels();

    this.muzzleLight = new THREE.PointLight(0xffb85c, 0, 4.5, 2);
    this.muzzleLight.position.set(0.18, -0.08, -0.78);
    this.weaponScene.add(this.muzzleLight);

    this.setupFxPools();

    // Pre-warm shaders only on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
      this.renderer.compile(this.weaponScene, this.weaponCamera);
    }
    this.audio.setVolume(this.settings.masterVolume);

    // Bind events & resize observer
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.mountEl);
    this.bindEvents();

    // Initial phase
    if (autostart) {
      this.phase = 'playing';
      this.syncBodyDataset();
    } else {
      this.phase = 'title';
      this.syncBodyDataset();
    }

    this.emitHud(true);

    // Start loop
    this.lastFrameMs = performance.now();
    this.scheduleNextTick();
  }

  // --- Public API for React Shell & Touch Controls ---

  getLevelDefinition(): LevelDefinition {
    return this.level;
  }

  startGame(): void {
    this.audio.unlock();
    this.phase = 'playing';
    this.clearHeldInputs();
    this.syncBodyDataset();
    this.renderer.domElement.focus();
    this.tryRequestPointerLock();
    this.emitHud(true);
  }

  pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.audio.cancelReloadSequence();
    this.clearHeldInputs();
    this.exitPointerLock();
    this.syncBodyDataset();
    this.emitHud(true);
  }

  resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.phase = 'playing';
    this.clearHeldInputs();
    this.syncBodyDataset();
    this.renderer.domElement.focus();
    this.tryRequestPointerLock();
    this.emitHud(true);
  }

  returnToTitle(): void {
    this.phase = 'title';
    this.audio.cancelReloadSequence();
    this.clearHeldInputs();
    this.exitPointerLock();
    this.syncBodyDataset();
    this.emitHud(true);
  }

  restartGame(): void {
    this.audio.unlock();
    this.audio.cancelReloadSequence();
    this.player = createInitialPlayerState(this.level.spawn);
    this.inventory = createWeaponInventory();
    const allowed = this.challengeMods.allowedWeaponIds;
    this.activeWeaponId = allowed ? allowed[0] : 'mk18-blackout';
    this.lastWeaponId = allowed ? this.activeWeaponId : 'm9-blackout';
    this.meleeState.timerSec = 0;
    this.meleeState.cooldownTimerSec = 0;
    this.meleeState.strikeConsumed = false;
    this.updateActiveViewmodelVisibility();
    this.elapsedSec = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.targetsCleared = 0;
    this.hitMarkerTimer = 0;
    this.lastHitDistance = 0;
    this.lastHitZone = '';
    this.adsToggle = false;
    this.adsBlend = 0;
    resetProceduralMotion(this.motion);
    this.trauma = 0;
    this.prevYaw = this.player.yaw;
    this.comfortMotionIntensity = 0;

    // Reset targets
    for (const t of this.targetRuntimes) {
      t.hp = t.maxHp;
      t.down = false;
      t.respawnTimer = 0;
      t.hitFlashTimer = 0;
      t.tiltAngle = 0;
    }

    this.phase = 'playing';
    this.clearHeldInputs();
    this.syncBodyDataset();
    this.renderer.domElement.focus();
    this.emitHud(true);
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    this.emitHud(true);
    return muted;
  }

  setVolume(value: number): number {
    const vol = this.audio.setVolume(value);
    this.settings.masterVolume = vol;
    this.saveSettings();
    this.emitHud(true);
    return vol;
  }

  setBaseFov(fovDeg: number): number {
    this.baseFovDeg = clampBaseFov(fovDeg);
    this.settings.fov = this.baseFovDeg;
    this.saveSettings();
    this.emitHud(true);
    return this.baseFovDeg;
  }

  setAutoMantle(enabled: boolean): boolean {
    this.autoMantleEnabled = Boolean(enabled);
    this.settings.autoMantle = this.autoMantleEnabled;
    this.saveSettings();
    this.emitHud(true);
    return this.autoMantleEnabled;
  }

  setSprintAssist(enabled: boolean): boolean {
    this.sprintAssistEnabled = Boolean(enabled);
    this.settings.sprintAssist = this.sprintAssistEnabled;
    this.saveSettings();
    this.emitHud(true);
    return this.sprintAssistEnabled;
  }

  setInvertY(enabled: boolean): boolean {
    this.invertY = Boolean(enabled);
    this.settings.invertY = this.invertY;
    this.saveSettings();
    this.emitHud(true);
    return this.invertY;
  }

  setInputSensitivity(value: number): number {
    if (!Number.isFinite(value)) return this.inputSensitivity;
    this.inputSensitivity = Math.max(0.4, Math.min(2.2, Math.round(value * 20) / 20));
    this.settings.inputSensitivity = this.inputSensitivity;
    this.saveSettings();
    this.emitHud(true);
    return this.inputSensitivity;
  }

  setHapticsEnabled(enabled: boolean): boolean {
    this.hapticsEnabled = Boolean(enabled);
    this.settings.hapticsEnabled = this.hapticsEnabled;
    this.saveSettings();
    this.emitHud(true);
    return this.hapticsEnabled;
  }

  updateSettings(partial: Partial<GameSettings>): GameSettings {
    const merged = normalizeSettings({ ...this.settings, ...partial });
    const prevQuality = this.settings.graphicsQuality;
    const prevBrightness = this.settings.brightness;
    const prevFogDensity = this.settings.fogDensity;
    this.settings = merged;
    this.baseFovDeg = merged.fov;
    this.autoMantleEnabled = merged.autoMantle;
    this.sprintAssistEnabled = merged.sprintAssist;
    this.invertY = merged.invertY;
    this.inputSensitivity = merged.inputSensitivity;
    this.hapticsEnabled = merged.hapticsEnabled;
    this.audio.setVolume(merged.masterVolume);
    if (merged.graphicsQuality !== prevQuality) {
      this.applyGraphicsQuality();
    } else {
      if (merged.brightness !== prevBrightness) {
        this.renderer.toneMappingExposure = this.getTargetExposure();
      }
      if (merged.fogDensity !== prevFogDensity && this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density = this.getTargetFogDensity();
      }
    }
    this.saveSettings();
    this.emitHud(true);
    return { ...this.settings };
  }

  resetSettings(): GameSettings {
    return this.updateSettings({ ...DEFAULT_SETTINGS });
  }

  private getTargetPixelRatio(): number {
    if (this.isSoftwareGl) return 1;
    const dpr = window.devicePixelRatio || 1;
    const preset = getPreset(this.settings.graphicsQuality);
    const maxDpr = preset.maxPixelRatio;
    const resScale = preset.resolutionScale;
    return Math.min(dpr * this.dynamicResScale * resScale, maxDpr);
  }

  private shouldCastShadows(): boolean {
    if (this.isSoftwareGl) return false;
    return this.settings.graphicsQuality !== 'low';
  }

  private getTargetExposure(): number {
    return 0.98 * this.settings.brightness;
  }

  private getTargetFogDensity(): number {
    const qualityBase =
      this.settings.graphicsQuality === 'low' ? 0.011
      : this.settings.graphicsQuality === 'medium' ? 0.0085
      : this.settings.graphicsQuality === 'ultra' ? 0.006
      : 0.0072;
    // fogDensity slider 0..1 maps to 0.3x..2x the quality base; 0.5 = default
    return qualityBase * (0.3 + this.settings.fogDensity * 1.4);
  }

  private getShadowMapSize(): number {
    if (this.settings.graphicsQuality === 'low') return 512;
    if (this.settings.graphicsQuality === 'medium') return 1024;
    if (this.settings.graphicsQuality === 'ultra') return 2048;
    return 1024;
  }

  private getTextureAnisotropy(): number {
    if (this.isSoftwareGl) return 1;
    const max = this.renderer.capabilities.getMaxAnisotropy();
    if (this.settings.graphicsQuality === 'low') return Math.min(1, max);
    if (this.settings.graphicsQuality === 'medium') return Math.min(4, max);
    if (this.settings.graphicsQuality === 'ultra') return Math.min(16, max);
    return Math.min(8, max);
  }

  private applyGraphicsQuality(): void {
    this.renderer.setPixelRatio(this.getTargetPixelRatio());
    this.renderer.toneMappingExposure = this.getTargetExposure();
    const shadows = this.shouldCastShadows();
    this.renderer.shadowMap.enabled = shadows;
    if (this.sunLight) {
      this.sunLight.castShadow = shadows;
      const mapSize = this.getShadowMapSize();
      if (this.sunLight.shadow.mapSize.width !== mapSize) {
        this.sunLight.shadow.mapSize.width = mapSize;
        this.sunLight.shadow.mapSize.height = mapSize;
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    const aniso = this.getTextureAnisotropy();
    this.textures.groundColor.anisotropy = aniso;
    this.textures.groundColor.needsUpdate = true;
    this.textures.desertColor.anisotropy = aniso;
    this.textures.desertColor.needsUpdate = true;
    this.textures.concreteColor.anisotropy = aniso;
    this.textures.concreteColor.needsUpdate = true;
    this.textures.hazardColor.anisotropy = aniso;
    this.textures.hazardColor.needsUpdate = true;
    this.textures.paintColor.anisotropy = aniso;
    this.textures.paintColor.needsUpdate = true;
    this.textures.woodColor.anisotropy = aniso;
    this.textures.woodColor.needsUpdate = true;
    this.textures.fabricColor.anisotropy = aniso;
    this.textures.fabricColor.needsUpdate = true;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = this.getTargetFogDensity();
    }
    this.handleResize();
  }

  private updateDynamicResolution(dt: number): void {
    if (!this.settings.dynamicResolution || this.isSoftwareGl) return;
    this.dynResCooldownSec = Math.max(0, this.dynResCooldownSec - dt);
    if (this.dynResCooldownSec > 0) return;

    const fps = this.smoothedFps;
    let changed = false;
    if (fps < 42 && this.dynamicResScale > 0.6) {
      this.dynamicResScale = Math.max(0.6, this.dynamicResScale - 0.1);
      changed = true;
    } else if (fps > 56 && this.dynamicResScale < 1.0) {
      this.dynamicResScale = Math.min(1.0, this.dynamicResScale + 0.05);
      changed = true;
    }
    if (changed) {
      this.renderer.setPixelRatio(this.getTargetPixelRatio());
      if (this.composer) {
        this.composer.setPixelRatio(this.getTargetPixelRatio());
      }
      this.dynResCooldownSec = 1.2;
    }
  }

  private triggerHaptic(strong: number, weak: number, durationMs: number): void {
    if (!this.hapticsEnabled) return;
    if (this.activeGamepad && this.gamepadConnected) {
      triggerGamepadRumble(this.activeGamepad, strong, weak, durationMs);
    } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(Math.max(8, Math.min(80, Math.round(durationMs * 0.45))));
      } catch {
        // Ignore restricted vibration calls
      }
    }
  }

  private detectDefaultGraphicsQuality(): GraphicsQuality {
    if (typeof window === 'undefined') return DEFAULT_SETTINGS.graphicsQuality;
    const narrowViewport = (this.mountEl.clientWidth || window.innerWidth) < 900;
    const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    return narrowViewport || coarsePointer ? 'low' : DEFAULT_SETTINGS.graphicsQuality;
  }

  private loadSettings(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      const merged = normalizeSettings(
        raw ? JSON.parse(raw) : { ...DEFAULT_SETTINGS, graphicsQuality: this.detectDefaultGraphicsQuality() },
      );
      this.settings = merged;
      this.baseFovDeg = merged.fov;
      this.autoMantleEnabled = merged.autoMantle;
      this.sprintAssistEnabled = merged.sprintAssist;
      this.invertY = merged.invertY;
      this.inputSensitivity = merged.inputSensitivity;
      this.hapticsEnabled = merged.hapticsEnabled;
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }

  private saveSettings(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore
    }
  }

  applyLoadout(weaponId: WeaponId, loadout: Loadout): void {
    this.loadoutModifiers.set(weaponId, computeModifiers(loadout));
    this.emitHud(true);
  }

  private refreshLoadoutModifiers(): void {
    for (const weaponId of WEAPON_ORDER) {
      this.loadoutModifiers.set(weaponId, computeModifiers(loadoutForWeapon(weaponId)));
    }
  }

  private getLoadoutModifiers(weaponId: WeaponId): AttachmentModifiers {
    return this.loadoutModifiers.get(weaponId) ?? NO_MODIFIERS;
  }

  selectWeapon(weaponId: WeaponId): void {
    if (this.activeWeaponId === weaponId) return;
    if (this.challengeMods.allowedWeaponIds && !this.challengeMods.allowedWeaponIds.includes(weaponId)) return;
    if (this.progression.level < WEAPON_UNLOCK_LEVELS[weaponId]) return;
    cancelMelee(this.meleeState);
    this.audio.cancelReloadSequence();
    this.lastWeaponId = this.activeWeaponId;
    this.activeWeaponId = switchWeapon(
      this.inventory,
      this.activeWeaponId,
      weaponId,
      this.getLoadoutModifiers(weaponId),
    );
    this.adsToggle = false;
    this.updateActiveViewmodelVisibility();
    this.audio.playSwitch();
    this.syncBodyDataset();
    this.emitHud(true);
  }

  cycleWeapon(dir = 1): void {
    const order = this.challengeMods.allowedWeaponIds ?? WEAPON_ORDER;
    const idx = order.indexOf(this.activeWeaponId);
    const nextIdx = (idx + dir + order.length) % order.length;
    this.selectWeapon(order[nextIdx]);
  }

  private registerElimination(isHeadshot: boolean, isMelee: boolean): void {
    const gp = this.gunplay;
    const killResult = gunplayRegisterKill(gp, this.elapsedSec, {
      headshot: isHeadshot,
      melee: isMelee,
      wasSliding: this.player.sliding,
      wasAerial: !this.player.grounded,
      wasNoScope: this.adsBlend < 0.5,
      enemiesRemaining: this.enemies.filter((e) => e.hp > 0).length,
    });
    const progResult = applyKill(this.progression, { headshot: isHeadshot, melee: isMelee });
    this.progression = progResult.state;
    saveProgression(progResult.state);
    // Multi-kill feedback triggers visual/audio systems
    if (killResult.isMultiKill) {
      this.triggerHaptic(0.7, 0.6, 100);
    }
    if (gp.hitStopSec > 0) {
      this.triggerHaptic(0.9, 0.3, 30);
    }
    this.emitHud(true);
  }

  triggerReload(): void {
    if (this.phase !== 'playing') return;
    const w = this.inventory[this.activeWeaponId];
    const loadoutMods = this.getLoadoutModifiers(this.activeWeaponId);
    if (startReload(w, loadoutMods)) {
      this.adsToggle = false;
      this.audio.playReloadSequence(
        this.activeWeaponId,
        getReloadTimeSec(this.activeWeaponId, loadoutMods),
      );
      this.emitHud(true);
    }
  }

  setTouchMove(x: number, z: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveZ = Math.max(-1, Math.min(1, z));
  }

  addTouchLook(dxPx: number, dyPx: number): void {
    if (this.phase !== 'playing') return;
    const sens = this.touchLookSensitivity * this.inputSensitivity * (this.isAiming() ? 0.65 : 1.0);
    const ySign = this.invertY ? -1 : 1;
    applyLookDelta(this.player, dxPx * sens, dyPx * sens * ySign);
    impulseLook(this.motion, dxPx, dyPx);
  }

  setTouchFire(active: boolean): void {
    this.audio.unlock();
    if (active && !this.touchFireHeld) {
      this.fireJustPressed = true;
    }
    this.touchFireHeld = active;
  }

  setTouchAds(active: boolean): void {
    this.touchAdsHeld = active;
  }

  setTouchCrouch(active: boolean): void {
    if (active && !this.touchCrouchHeld) {
      this.crouchJustPressed = true;
    }
    this.touchCrouchHeld = active;
  }

  setTouchSprint(active: boolean): void {
    this.touchSprintHeld = active;
  }

  triggerTouchJump(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.jumpJustPressed = true;
  }

  triggerTouchProne(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.proneJustPressed = true;
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.timerId) clearTimeout(this.timerId);
    this.resizeObserver.disconnect();
    this.unbindEvents();
    this.exitPointerLock();
    this.audio.dispose();
    this.textures.dispose();
    for (const tex of this.extraTextures) tex.dispose();

    const disposeScene = (s: THREE.Scene) => {
      s.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else if (mat) {
            mat.dispose();
          }
        }
      });
    };
    disposeScene(this.scene);
    disposeScene(this.weaponScene);

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.mountEl) {
      this.mountEl.removeChild(this.renderer.domElement);
    }
  }

  // --- Scene Construction ---

  private setupLighting(): void {
    const night = this.level.id === 'blackout-night';
    // Cool slate-blue sky vs muted arid-concrete ground bounce
    const hemi = new THREE.HemisphereLight(night ? 0x27333f : 0xd2dde6, night ? 0x0c0f13 : 0x625a4c, night ? 0.34 : 0.76);
    hemi.position.set(0, 60, 0);
    this.scene.add(hemi);

    // Warm late-afternoon directional sun key light (moonlight on the night variant)
    const sun = new THREE.DirectionalLight(night ? 0x9fb4d2 : 0xffecd1, night ? 0.48 : 1.82);
    sun.position.set(42, 58, 28);
    sun.castShadow = this.shouldCastShadows();
    sun.shadow.mapSize.width = this.getShadowMapSize();
    sun.shadow.mapSize.height = this.getShadowMapSize();
    const d = 52;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    this.sunLight = sun;
    this.scene.add(sun);

    // Subtle cool rim/fill light from opposite side for depth readability on dark steel
    const rim = new THREE.DirectionalLight(night ? 0x42526a : 0x88a4bc, night ? 0.3 : 0.52);
    rim.position.set(-38, 24, -40);
    this.scene.add(rim);
  }

  private buildSkyDome(): void {
    // Indoor/night map renders background+fog only; a bright dome would punch through the shell
    if (this.level.id === 'galpao40') return;
    const skyPalettes: Record<string, { topColor: number; midColor: number; horizonColor: number }> = {
      porto: { topColor: 0x46606e, midColor: 0x7b8f9c, horizonColor: 0x8fa3ad },
      siroco: { topColor: 0x6d7f8e, midColor: 0xb3a68b, horizonColor: 0xd8ccb4 },
      rota213: { topColor: 0x525f6e, midColor: 0x7e868e, horizonColor: 0x9aa0a8 },
      'blackout-night': { topColor: 0x0a1322, midColor: 0x141f2d, horizonColor: 0x223040 },
    };
    const palette = skyPalettes[this.level.id] ?? { topColor: 0x527594, midColor: 0x9cb1bc, horizonColor: 0xcec5b3 };
    const skyGeo = new THREE.SphereGeometry(280, 48, 28);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(palette.topColor) },
        midColor: { value: new THREE.Color(palette.midColor) },
        horizonColor: { value: new THREE.Color(palette.horizonColor) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
          col = mix(col, topColor, smoothstep(0.2, 0.78, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(sky);
  }

  private applyNightAtmosphere(cast: boolean): void {
    this.beaconMesh = null;
    this.scene.background = new THREE.Color(0x0a0e15);
    this.scene.fog = new THREE.FogExp2(0x0a0e15, this.getTargetFogDensity() * 1.35);

    const postMat = new THREE.MeshStandardMaterial({
      color: 0x2c3238,
      map: this.textures.paintColor,
      roughnessMap: this.textures.paintRoughness,
      roughness: 0.6,
      metalness: 0.8,
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0x201c10,
      emissive: 0xffe9b8,
      emissiveIntensity: 2.4,
      roughness: 0.4,
      metalness: 0.1,
    });

    const mastGeo = new THREE.CylinderGeometry(0.22, 0.34, 12, 8);
    const headGeo = new THREE.BoxGeometry(1.6, 0.5, 0.9);
    const masts: ReadonlyArray<[number, number]> = [
      [-30, -38],
      [30, -38],
      [-30, 38],
      [30, 38],
    ];
    for (const [x, z] of masts) {
      const post = new THREE.Mesh(mastGeo, postMat);
      post.position.set(x, 6, z);
      post.castShadow = cast;
      this.scene.add(post);

      const head = new THREE.Mesh(headGeo, lampMat);
      head.position.set(x, 12.2, z);
      this.scene.add(head);

      const beam = new THREE.SpotLight(0xffe2a8, 62, 110, 0.62, 0.55, 1.4);
      beam.position.set(x, 12.4, z);
      beam.target.position.set(x * 0.2, 0, z * 0.2);
      this.scene.add(beam.target);
      this.scene.add(beam);
    }
  }

  private buildLevelGeometry(): void {
    resetPropMaterialCache(this.textures);
    const cast = !this.isSoftwareGl;

    // Dispatch to per-map visual builders for non-proving-ground maps
    if (this.level.id === 'porto') { this.buildPortoVisuals(cast); return; }
    if (this.level.id === 'siroco') { this.buildSirocoVisuals(cast); return; }
    if (this.level.id === 'galpao40') { this.buildGalpao40Visuals(cast); return; }
    if (this.level.id === 'rota213') { this.buildRota213Visuals(cast); return; }
    if (this.level.id === 'blackout-night') { this.applyNightAtmosphere(cast); }

    // 1. Extended arid terrain beyond the compound so world never floats in a void
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textures.desertColor,
        roughnessMap: this.textures.desertRoughness,
        roughness: 1,
        metalness: 0.0,
      }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // 2. Layered natural low-poly desert ridges / rocky mesas ringing the horizon (InstancedMesh -> 1 draw call!)
    const ridgeGeo = new THREE.CylinderGeometry(0.45, 1.0, 1.0, 7);
    const ridgeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
    });
    const ridgeSpecs: Array<[number, number, number, number, number, number, number]> = [
      // [x, z, scaleX, height, scaleZ, rotY, tintHex]
      [-72, -108, 42, 16, 26, 0.4, 0x8f8574],
      [-28, -124, 54, 21, 30, 1.1, 0x847a6a],
      [26, -118, 48, 17, 28, 0.7, 0x918675],
      [78, -102, 46, 20, 26, 2.0, 0x7e7466],
      [-116, -42, 34, 15, 52, 0.2, 0x887e6e],
      [-122, 24, 38, 13, 56, 0.8, 0x918674],
      [116, -34, 36, 16, 48, 1.5, 0x837969],
      [120, 32, 34, 14, 54, 0.5, 0x8e8473],
      [-48, 118, 56, 18, 28, 0.3, 0x857b6b],
      [34, 122, 52, 16, 28, 1.2, 0x8e8372],
      // Secondary lower foothills closer to perimeter for depth layering
      [-52, -74, 22, 7.5, 16, 0.9, 0x9c917e],
      [58, -76, 24, 8.5, 18, 1.7, 0x978c79],
      [-64, 4, 20, 6.5, 22, 0.4, 0x9a8f7c],
      [66, -12, 22, 7.2, 20, 2.1, 0x958a77],
    ];
    const ridges = new THREE.InstancedMesh(ridgeGeo, ridgeMat, ridgeSpecs.length);
    const rDummy = new THREE.Object3D();
    const rColor = new THREE.Color();
    ridgeSpecs.forEach(([x, z, sx, h, sz, ry, tint], idx) => {
      rDummy.position.set(x, h * 0.45 - 0.8, z);
      rDummy.rotation.set(0, ry, 0);
      rDummy.scale.set(sx, h, sz);
      rDummy.updateMatrix();
      ridges.setMatrixAt(idx, rDummy.matrix);
      rColor.setHex(tint);
      ridges.setColorAt(idx, rColor);
    });
    ridges.instanceMatrix.needsUpdate = true;
    if (ridges.instanceColor) ridges.instanceColor.needsUpdate = true;
    ridges.computeBoundingSphere();
    this.scene.add(ridges);

    // 3. Compound paved concrete floor (offset above outer soil to avoid Z-fighting)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(74, 86, 2, 2),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textures.groundColor,
        bumpMap: this.textures.groundBump,
        roughnessMap: this.textures.groundRoughness,
        bumpScale: 0.025,
        roughness: 1,
        metalness: 0.04,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -2);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Shared architectural materials
    const wallConcreteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.concreteColor,
      bumpMap: this.textures.concreteBump,
      roughnessMap: this.textures.concreteRoughness,
      bumpScale: 0.035,
      roughness: 1,
      metalness: 0.04,
    });
    const darkConcreteMat = new THREE.MeshStandardMaterial({
      color: 0x5c605e,
      bumpMap: this.textures.concreteBump,
      roughnessMap: this.textures.concreteRoughness,
      bumpScale: 0.03,
      roughness: 1,
      metalness: 0.06,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.hazardColor,
      roughnessMap: this.textures.paintRoughness,
      roughness: 1,
      metalness: 0.1,
    });
    const steelTrimMat = new THREE.MeshStandardMaterial({
      color: 0x383e44,
      map: this.textures.paintColor,
      roughnessMap: this.textures.paintRoughness,
      roughness: 1,
      metalness: 0.76,
    });

    // 4. Range distance lane markings painted on tarmac (InstancedMesh -> 1 draw call!)
    const lineMat = new THREE.MeshStandardMaterial({
      color: 0xd09e3e,
      roughness: 0.75,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const zMarks = [20, -12, -18.5, -26.5, -34];
    const stripGeo = new THREE.PlaneGeometry(1, 1);
    const dashZPositions: number[] = [];
    for (let z = 22; z >= -10; z -= 4) dashZPositions.push(z);
    const linesMesh = new THREE.InstancedMesh(stripGeo, lineMat, zMarks.length + dashZPositions.length);
    let li = 0;
    for (const zMark of zMarks) {
      rDummy.position.set(-2, 0.015, zMark);
      rDummy.rotation.set(-Math.PI / 2, 0, 0);
      rDummy.scale.set(34, 0.22, 1);
      rDummy.updateMatrix();
      linesMesh.setMatrixAt(li++, rDummy.matrix);
    }
    for (const dz of dashZPositions) {
      rDummy.position.set(0, 0.015, dz);
      rDummy.rotation.set(-Math.PI / 2, 0, 0);
      rDummy.scale.set(0.18, 1.5, 1);
      rDummy.updateMatrix();
      linesMesh.setMatrixAt(li++, rDummy.matrix);
    }
    linesMesh.instanceMatrix.needsUpdate = true;
    linesMesh.computeBoundingSphere();
    this.scene.add(linesMesh);

    // 5. Perimeter walls with top coping caps
    const wallSpecs = [
      { cx: 0, cz: -44.4, w: 73.6, d: 0.8 },
      { cx: 0, cz: 40.4, w: 73.6, d: 0.8 },
      { cx: -36.4, cz: -2, w: 0.8, d: 84 },
      { cx: 36.4, cz: -2, w: 0.8, d: 84 },
    ];
    for (const w of wallSpecs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w.w, 3.2, w.d), wallConcreteMat);
      wall.position.set(w.cx, 1.6, w.cz);
      wall.castShadow = cast;
      wall.receiveShadow = true;
      this.scene.add(wall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.16, 0.18, w.d + 0.16), darkConcreteMat);
      cap.position.set(w.cx, 3.29, w.cz);
      this.scene.add(cap);
    }

    // 6. Jersey barriers (composite ExtrudeGeometry)
    const barriers: Array<[number, number]> = [
      [-5.2, 19.5],
      [5.2, 19.5],
      [-3.6, 9.0],
      [3.8, 5.5],
      [-0.4, -2.5],
    ];
    const barrierTemplate = buildJerseyBarrier(3.2, this.textures, cast);
    for (const [bx, bz] of barriers) {
      const b = barrierTemplate.clone();
      b.position.set(bx, 0, bz);
      this.scene.add(b);
      this.addContactShadow(bx, bz, 3.8, 1.5);
    }

    // 7. Elevated tactical platform & ramp (exact match to levelData colliders)
    const plat = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.8, 6.4), wallConcreteMat);
    plat.position.set(-11.5, 0.9, 1.5);
    plat.castShadow = cast;
    plat.receiveShadow = true;
    this.scene.add(plat);

    const platTrim = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.16, 6.5), hazardMat);
    platTrim.position.set(-11.5, 1.72, 1.5);
    this.scene.add(platTrim);

    // Safety rail along North & West edges of platform
    const railN = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.1, 0.1), steelTrimMat);
    railN.position.set(-11.5, 2.75, -1.6);
    this.scene.add(railN);
    for (const rx of [-14.5, -11.5, -8.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), steelTrimMat);
      post.position.set(rx, 2.28, -1.6);
      this.scene.add(post);
    }

    // Ramp wedge geometry matching `ramp-plat` (z=10.3 at y=0 up to z=4.7 at y=1.8)
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(5.6, 0);
    rampShape.lineTo(5.6, 1.8);
    rampShape.closePath();
    const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: 3.6, bevelEnabled: false });
    // Local +X -> slope toward -Z
    rampGeo.rotateY(Math.PI / 2);
    const rampMesh = new THREE.Mesh(rampGeo, darkConcreteMat);
    rampMesh.position.set(-13.3, 0, 10.3);
    rampMesh.castShadow = cast;
    rampMesh.receiveShadow = true;
    this.scene.add(rampMesh);

    // 8. West reinforced bunker / casemate with wide 3.4m doorway
    const bunkerParts: Array<[number, number, number, number, number, number]> = [
      [-26.5, 1.7, 10.0, 0.6, 3.4, 9.6],
      [-22.3, 1.7, 5.5, 8.8, 3.4, 0.6],
      [-22.3, 1.7, 14.5, 8.8, 3.4, 0.6],
      [-18.2, 1.7, 7.05, 0.6, 3.4, 2.5],
      [-18.2, 1.7, 12.95, 0.6, 3.4, 2.5],
      [-22.35, 3.25, 10.0, 9.2, 0.55, 10.0],
    ];
    for (const [cx, cy, cz, w, h, d] of bunkerParts) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallConcreteMat);
      m.position.set(cx, cy, cz);
      m.castShadow = cast;
      m.receiveShadow = true;
      this.scene.add(m);
    }
    // Stencil sign above bunker doorway ("POD-32")
    const podSignTex = createStencilSignTexture('POD-32', 'ABRIGO TÁTICO · SETOR OESTE');
    this.extraTextures.push(podSignTex);
    const podSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: podSignTex, roughness: 0.6 }),
    );
    podSign.position.set(-17.88, 3.25, 10.0);
    podSign.rotation.y = Math.PI / 2;
    this.scene.add(podSign);

    // 9. East & West ISO military containers
    const containers: Array<[number, number, number, number, number, number, number]> = [
      [16.5, 0, 11.5, 6.0, 2.6, 2.45, 0x4b5848], // olive drab
      [20.5, 0, 2.5, 2.45, 2.6, 6.0, 0x3b4856], // tactical slate blue
      [16.5, 2.6, 11.5, 6.0, 2.6, 2.45, 0x7a654a], // desert khaki
      [14.0, 0, -10.0, 6.0, 2.6, 2.45, 0x62433a], // oxide brown
      [-18.5, 0, -11.5, 2.45, 2.6, 6.0, 0x4b5848],
    ];
    for (const [cx, cy, cz, w, h, d, tint] of containers) {
      const c = buildContainer(w, h, d, tint, this.textures, cast);
      c.position.set(cx, cy, cz);
      this.scene.add(c);
      if (cy === 0) this.addContactShadow(cx, cz, w + 1.2, d + 1.2);
    }

    // Stencil signage on container ("CORP-7")
    const corpSignTex = createStencilSignTexture('CORP-7', 'PROJECT BLACKOUT · ZONA 01');
    this.extraTextures.push(corpSignTex);
    const corpSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.05),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: corpSignTex, roughness: 0.58 }),
    );
    corpSign.position.set(16.5, 3.9, 12.74);
    this.scene.add(corpSign);

    // 10. Supply crate clusters
    const crates: Array<[number, number, number, number, number]> = [
      [8.8, 13.5, 2.2, 1.24, 1.4],
      [-9.2, 16.0, 1.8, 1.24, 1.4],
      [12.2, -6.5, 1.6, 1.24, 1.4],
    ];
    for (const [cx, cz, w, h, d] of crates) {
      const cr = buildCrateCluster(w, h, d, this.textures, cast);
      cr.position.set(cx, 0, cz);
      this.scene.add(cr);
      this.addContactShadow(cx, cz, w + 0.6, d + 0.6);
    }

    // 11. Range firing-line dividers
    for (const dx of [-10, 0, 10]) {
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 2.2), darkConcreteMat);
      div.position.set(dx, 0.55, -13.0);
      div.castShadow = cast;
      div.receiveShadow = true;
      this.scene.add(div);
    }

    // 12. Backstop berm behind targets
    const berm = new THREE.Mesh(
      new THREE.BoxGeometry(34.0, 3.6, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x6f6554, roughness: 0.96, metalness: 0.02 }),
    );
    berm.material.map = this.textures.desertColor;
    berm.material.roughnessMap = this.textures.desertRoughness;
    berm.material.needsUpdate = true;
    berm.position.set(-4.0, 1.8, -39.5);
    berm.castShadow = cast;
    berm.receiveShadow = true;
    this.scene.add(berm);

    // 13. Tall Watchtower landmark at (14, 0, -28)
    const { group: towerGroup, beaconMesh } = buildWatchtower(this.textures, cast);
    towerGroup.position.set(14.0, 0, -28.0);
    this.scene.add(towerGroup);
    this.beaconMesh = beaconMesh;

    // 14. Reactive steel silhouette targets
    for (const spec of this.level.targets) {
      const { root, visual } = buildReactiveTarget(spec, this.textures, cast);
      this.scene.add(root);
      this.targetVisuals.set(spec.id, visual);
      this.addContactShadow(spec.x, spec.z, 1.25, 0.95);
    }

    // 15. Perimeter light poles (instanced for low draw calls)
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.11, 7.5, 8);
    const polePositions = [
      [-32, -36],
      [32, -36],
      [-32, 0],
      [32, 0],
      [-32, 32],
      [32, 32],
    ];
    const poles = new THREE.InstancedMesh(poleGeo, steelTrimMat, polePositions.length);
    const dummy = new THREE.Object3D();
    polePositions.forEach(([px, pz], idx) => {
      dummy.position.set(px, 3.75, pz);
      dummy.updateMatrix();
      poles.setMatrixAt(idx, dummy.matrix);
    });
    poles.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    this.scene.add(poles);

    // 16. Armored tactical Humvee staged east of spawn plaza
    const humvee = buildTacticalHumvee(cast);
    humvee.position.set(9.8, 0, 21.2);
    this.scene.add(humvee);
    this.addContactShadow(9.8, 21.2, 3.4, 5.8);

    // 17. Sandbag defensive emplacements
    const sandbagPlacements: Array<[number, number, number]> = [
      [-8.8, 19.5, 3.4],
      [6.4, 10.5, 3.2],
      [-10.8, -9.2, 3.6],
    ];
    for (const [sx, sz, slen] of sandbagPlacements) {
      const sb = buildSandbagWall(slen, cast);
      sb.position.set(sx, 0, sz);
      this.scene.add(sb);
      this.addContactShadow(sx, sz, slen + 0.6, 1.3);
    }

    // 18. Fuel drum clusters
    const drumPositions: Array<[number, number]> = [
      [12.6, 15.8],
      [-14.6, 15.2],
      [17.6, -10.5],
    ];
    const drumTemplate = buildFuelDrums(cast);
    for (const [dx, dz] of drumPositions) {
      const drums = drumTemplate.clone();
      drums.position.set(dx, 0, dz);
      this.scene.add(drums);
      this.addContactShadow(dx, dz, 1.9, 1.8);
    }

    // 19. Floodlight tripods + portable generators
    const genSpecs: Array<[number, number, number]> = [
      [-6.8, 22.8, 0.35],
      [13.2, -13.6, -0.25],
    ];
    const genTemplate = buildFloodlightGenerator(cast);
    for (const [gx, gz, gyaw] of genSpecs) {
      const gen = genTemplate.clone();
      gen.position.set(gx, 0, gz);
      gen.rotation.y = gyaw;
      this.scene.add(gen);
      this.addContactShadow(gx, gz, 1.7, 1.3);
    }

    // 20. Barbed-wire security fences framing range wings
    const fenceTemplate = buildBarbedFence(9.0, cast);
    for (const [fx, fz] of [
      [-24.0, -18.5],
      [24.0, -18.5],
    ]) {
      const fence = fenceTemplate.clone();
      fence.position.set(fx, 0, fz);
      this.scene.add(fence);
    }

  }

  private addContactShadow(x: number, z: number, w: number, d: number): void {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.012, z);
    this.scene.add(plane);
  }

  private buildColliderVisuals(
    cast: boolean,
    surfaceMats: Record<string, THREE.MeshStandardMaterial>,
  ): void {
    const dummy = new THREE.Object3D();
    // Group colliders by surface type for InstancedMesh batching
    const bySurface: Record<string, typeof this.level.colliders> = {};
    for (const c of this.level.colliders) {
      const surfaceKey = c.surface ?? 'concrete';
      (bySurface[surfaceKey] ??= []).push(c);
    }
    for (const [surface, boxes] of Object.entries(bySurface)) {
      const mat = surfaceMats[surface] ?? surfaceMats.concrete;
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, boxes.length);
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const cx = (b.minX + b.maxX) / 2;
        const cy = (b.minY + b.maxY) / 2;
        const cz = (b.minZ + b.maxZ) / 2;
        const w = b.maxX - b.minX;
        const h = b.maxY - b.minY;
        const d = b.maxZ - b.minZ;
        dummy.position.set(cx, cy, cz);
        dummy.scale.set(w, h, d);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = cast;
      mesh.receiveShadow = cast;
      mesh.computeBoundingSphere();
      this.scene.add(mesh);
    }
    // Ramps visual
    if (this.level.ramps.length > 0) {
      const rampMat = surfaceMats.metal;
      const rampMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.2, 1), rampMat, this.level.ramps.length);
      for (let i = 0; i < this.level.ramps.length; i++) {
        const r = this.level.ramps[i];
        const cx = (r.minX + r.maxX) / 2;
        const cz = (r.minZ + r.maxZ) / 2;
        const w = r.maxX - r.minX;
        const d = r.maxZ - r.minZ;
        const angle = Math.atan2(r.yHigh - r.yLow, r.axis === 'x+' || r.axis === 'x-' ? d : w);
        dummy.position.set(cx, (r.yLow + r.yHigh) / 2, cz);
        if (r.axis.startsWith('x')) {
          dummy.rotation.set(r.axis === 'x+' ? -angle : angle, 0, 0);
          dummy.scale.set(w, 0.2, d * 1.05);
        } else {
          dummy.rotation.set(0, 0, r.axis === 'z+' ? angle : -angle);
          dummy.scale.set(w * 1.05, 0.2, d);
        }
        dummy.updateMatrix();
        rampMesh.setMatrixAt(i, dummy.matrix);
      }
      rampMesh.instanceMatrix.needsUpdate = true;
      rampMesh.castShadow = cast;
      rampMesh.receiveShadow = cast;
      this.scene.add(rampMesh);
    }
  }

  private placeEnvironmentProp(prop: THREE.Group, x: number, z: number, yaw = 0): void {
    prop.position.set(x, 0, z);
    prop.rotation.y = yaw;
    this.scene.add(prop);
  }

  private createMapSign(title: string, subtitle: string, width: number, height: number): THREE.Mesh {
    const texture = createStencilSignTexture(title, subtitle);
    this.extraTextures.push(texture);
    return new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: texture, roughness: 0.62, metalness: 0.05 }),
    );
  }

  private buildPortoVisuals(cast: boolean): void {
    this.beaconMesh = null;
    this.scene.background = new THREE.Color(0x8fa3ad);
    this.scene.fog = new THREE.Fog(0x8fa3ad, 42, 150);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textures.concreteColor,
        bumpMap: this.textures.concreteBump,
        roughnessMap: this.textures.concreteRoughness,
        roughness: 1,
        metalness: 0.04,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = cast;
    this.scene.add(ground);

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 240),
      new THREE.MeshStandardMaterial({ color: 0x29424e, roughness: 0.14, metalness: 0.38 }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(118, -0.24, 0);
    this.scene.add(water);

    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.concreteColor,
      bumpMap: this.textures.concreteBump,
      roughnessMap: this.textures.concreteRoughness,
      roughness: 1,
      metalness: 0.05,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x39424a,
      map: this.textures.paintColor,
      roughnessMap: this.textures.paintRoughness,
      roughness: 0.58,
      metalness: 0.82,
    });
    this.buildColliderVisuals(cast, { concrete: concreteMat, metal: metalMat, earth: concreteMat, adobe: concreteMat, wood: metalMat });

    const containerSpecs: ReadonlyArray<[string, number]> = [
      ['mp-alley-c1', 0x35555d],
      ['mp-alley-c2', 0x4b5848],
      ['mp-mid-c1', 0x7a4a38],
      ['mp-mid-c2', 0x4b5848],
      ['mp-mid-c3', 0x3f4d58],
      ['mp-mid-c4', 0x6b5f38],
      ['mp-cat-under', 0x7a654a],
      ['mp-conn-a', 0x46525f],
      ['mp-conn-b', 0x504338],
    ];
    for (const [colliderId, tint] of containerSpecs) {
      const collider = this.level.colliders.find((item) => item.id === colliderId);
      if (!collider) continue;
      const prop = buildContainer(
        collider.maxX - collider.minX,
        collider.maxY - collider.minY,
        collider.maxZ - collider.minZ,
        tint,
        this.textures,
        cast,
      );
      this.placeEnvironmentProp(
        prop,
        (collider.minX + collider.maxX) / 2,
        (collider.minZ + collider.maxZ) / 2,
      );
      this.addContactShadow(prop.position.x, prop.position.z, 7.0, 7.0);
    }

    // Port crane: the landmark visible from every lane without adding collision.
    const crane = new THREE.Group();
    const craneSteel = new THREE.MeshStandardMaterial({ color: 0x2f3a41, map: this.textures.paintColor, roughnessMap: this.textures.paintRoughness, roughness: 0.52, metalness: 0.78 });
    for (const legX of [-3.2, 3.2]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 24, 1.1), craneSteel);
      leg.position.set(legX, 12, 0);
      leg.castShadow = cast;
      crane.add(leg);
    }
    crane.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 24), craneSteel));
    crane.children[crane.children.length - 1].position.set(0, 21, 2);
    crane.children[crane.children.length - 1].castShadow = cast;
    const boom = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 28), craneSteel);
    boom.position.set(0, 23.4, 16);
    boom.castShadow = cast;
    crane.add(boom);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.8), craneSteel);
    cabin.position.set(0, 17.5, 0);
    crane.add(cabin);
    crane.position.set(-38, 0, 0);
    this.scene.add(crane);

    const warehouseSign = this.createMapSign('PORTO 02', 'DOCKYARD OPERATIONS', 5.2, 1.5);
    warehouseSign.position.set(-27.4, 2.9, 6);
    warehouseSign.rotation.y = Math.PI / 2;
    this.scene.add(warehouseSign);

    const dockSign = this.createMapSign('BERÇO 07', 'CORP LOGISTICS', 3.8, 1.1);
    dockSign.position.set(27.4, 3.1, -8);
    dockSign.rotation.y = -Math.PI / 2;
    this.scene.add(dockSign);

    const generatorTemplate = buildFloodlightGenerator(cast);
    for (const [x, z, yaw] of [[-12, 28, 0.4], [12, -28, Math.PI + 0.4]] as const) {
      this.placeEnvironmentProp(generatorTemplate.clone(), x, z, yaw);
      this.addContactShadow(x, z, 2.1, 2.1);
    }

    const sun = new THREE.DirectionalLight(0xffdfae, 2.1);
    sun.position.set(30, 38, 12);
    sun.castShadow = cast;
    if (cast) {
      sun.shadow.mapSize.set(this.getShadowMapSize(), this.getShadowMapSize());
      sun.shadow.camera.left = -46;
      sun.shadow.camera.right = 46;
      sun.shadow.camera.top = 48;
      sun.shadow.camera.bottom = -48;
      sun.shadow.normalBias = 0.03;
    }
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight(0xb8cad4, 0x4a463c, 0.82));
  }

  private buildSirocoVisuals(cast: boolean): void {
    this.beaconMesh = null;
    this.scene.background = new THREE.Color(0xd8ccb4);
    this.scene.fog = new THREE.Fog(0xd8ccb4, 40, 140);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 220),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.textures.desertColor, roughnessMap: this.textures.desertRoughness, roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = cast;
    this.scene.add(ground);

    const earthMat = new THREE.MeshStandardMaterial({ color: 0x8b7d5e, roughness: 0.92, metalness: 0.02 });
    const adobeMat = new THREE.MeshStandardMaterial({
      color: 0xc4a870,
      map: this.textures.desertColor,
      roughnessMap: this.textures.desertRoughness,
      roughness: 0.92,
      metalness: 0.03,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x565e64,
      map: this.textures.paintColor,
      roughnessMap: this.textures.paintRoughness,
      roughness: 0.52,
      metalness: 0.78,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5c3a, map: this.textures.woodColor, roughnessMap: this.textures.woodRoughness, roughness: 1, metalness: 0.02 });
    this.buildColliderVisuals(cast, { earth: earthMat, adobe: adobeMat, metal: metalMat, wood: woodMat, concrete: adobeMat });

    const ridgeGeo = new THREE.CylinderGeometry(0.4, 1.0, 1.0, 7);
    const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x8d8272, roughness: 0.96, metalness: 0.01 });
    const ridges = new THREE.InstancedMesh(ridgeGeo, ridgeMat, 16);
    const ridgeDummy = new THREE.Object3D();
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      ridgeDummy.position.set(Math.cos(angle) * 88, 3.5, Math.sin(angle) * 92);
      ridgeDummy.scale.set(28 + (i % 4) * 7, 11 + (i % 3) * 4, 20 + (i % 5) * 5);
      ridgeDummy.rotation.y = angle + (i % 3) * 0.2;
      ridgeDummy.updateMatrix();
      ridges.setMatrixAt(i, ridgeDummy.matrix);
    }
    ridges.instanceMatrix.needsUpdate = true;
    ridges.computeBoundingSphere();
    this.scene.add(ridges);

    const tank = this.level.colliders.find((item) => item.id === 'siroco-water-tank');
    if (tank) {
      const waterTank = new THREE.Group();
      const steel = new THREE.MeshStandardMaterial({ color: 0x5a646a, map: this.textures.paintColor, roughnessMap: this.textures.paintRoughness, roughness: 0.48, metalness: 0.8 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 3.2, 18), steel);
      body.position.y = 3.4;
      body.castShadow = cast;
      const legs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 8), steel, 4);
      const legDummy = new THREE.Object3D();
      [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(([x, z], index) => {
        legDummy.position.set(x, 1.1, z);
        legDummy.updateMatrix();
        legs.setMatrixAt(index, legDummy.matrix);
      });
      legs.instanceMatrix.needsUpdate = true;
      waterTank.add(body, legs);
      this.placeEnvironmentProp(waterTank, (tank.minX + tank.maxX) / 2, (tank.minZ + tank.maxZ) / 2);
    }

    for (const [x, z, yaw] of [[-18, 24, 0.2], [18, -24, Math.PI + 0.2], [26, 3, Math.PI / 2]] as const) {
      this.placeEnvironmentProp(buildFloodlightGenerator(cast).clone(), x, z, yaw);
      this.addContactShadow(x, z, 2.0, 2.0);
    }
    for (const [x, z] of [[-6, 16], [8, -14], [-21, -6]] as const) {
      this.placeEnvironmentProp(buildFuelDrums(cast).clone(), x, z);
      this.addContactShadow(x, z, 2.0, 1.8);
    }

    const sun = new THREE.DirectionalLight(0xffe8c0, 2.2);
    sun.position.set(18, 30, 14);
    sun.castShadow = cast;
    if (cast) {
      sun.shadow.mapSize.set(this.getShadowMapSize(), this.getShadowMapSize());
      sun.shadow.camera.left = -50;
      sun.shadow.camera.right = 50;
      sun.shadow.camera.top = 50;
      sun.shadow.camera.bottom = -50;
      sun.shadow.normalBias = 0.03;
    }
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight(0xdce6ef, 0x8a7a5a, 0.9));
  }

  private buildGalpao40Visuals(cast: boolean): void {
    this.beaconMesh = null;
    this.scene.background = new THREE.Color(0x0c0f14);
    this.scene.fog = new THREE.Fog(0x0c0f14, 20, 80);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.textures.groundColor, roughnessMap: this.textures.groundRoughness, roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = cast;
    this.scene.add(ground);

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.textures.concreteColor, bumpMap: this.textures.concreteBump, roughnessMap: this.textures.concreteRoughness, roughness: 1 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x3d4348, map: this.textures.paintColor, roughnessMap: this.textures.paintRoughness, roughness: 0.5, metalness: 0.82 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e5030, map: this.textures.woodColor, roughnessMap: this.textures.woodRoughness, roughness: 1, metalness: 0.02 });
    this.buildColliderVisuals(cast, { concrete: concreteMat, metal: metalMat, wood: woodMat, earth: concreteMat, adobe: concreteMat });

    // Warehouse shell and repeated trusses remain non-colliding environment dressing.
    const shell = new THREE.Mesh(new THREE.BoxGeometry(60, 0.6, 66), metalMat);
    shell.position.set(0, 8.6, 0);
    shell.receiveShadow = cast;
    this.scene.add(shell);
    const trusses = new THREE.InstancedMesh(new THREE.BoxGeometry(44, 0.34, 0.68), metalMat, 11);
    const trussDummy = new THREE.Object3D();
    for (let i = 0; i < 11; i++) {
      trussDummy.position.set(0, 7.9, -25 + i * 5);
      trussDummy.updateMatrix();
      trusses.setMatrixAt(i, trussDummy.matrix);
    }
    trusses.instanceMatrix.needsUpdate = true;
    trusses.computeBoundingSphere();
    this.scene.add(trusses);

    const crateIds = ['galpao-pallet-a', 'galpao-pallet-b', 'galpao-pallet-c', 'galpao-crates-east'];
    for (const id of crateIds) {
      const collider = this.level.colliders.find((item) => item.id === id);
      if (!collider) continue;
      const prop = buildCrateCluster(collider.maxX - collider.minX, collider.maxY - collider.minY, collider.maxZ - collider.minZ, this.textures, cast);
      this.placeEnvironmentProp(prop, (collider.minX + collider.maxX) / 2, (collider.minZ + collider.maxZ) / 2);
      this.addContactShadow(prop.position.x, prop.position.z, 7.2, 4.2);
    }

    for (const [x, z] of [[-18, -18], [18, 18], [-16, 20], [16, -20]] as const) {
      this.placeEnvironmentProp(buildFuelDrums(cast).clone(), x, z);
      this.addContactShadow(x, z, 2.0, 1.8);
    }

    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffc56a, emissiveIntensity: 2.0, roughness: 0.2, metalness: 0.1 });
    const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.18, 0.55), lampMat, 6);
    const lampDummy = new THREE.Object3D();
    [[-12, -18], [12, -18], [-12, 0], [12, 0], [-12, 18], [12, 18]].forEach(([x, z], index) => {
      lampDummy.position.set(x, 7.7, z);
      lampDummy.updateMatrix();
      lamps.setMatrixAt(index, lampDummy.matrix);
    });
    lamps.instanceMatrix.needsUpdate = true;
    this.scene.add(lamps);

    this.scene.add(new THREE.HemisphereLight(0x2a3a50, 0x0a0c10, 0.55));
    const sodium = new THREE.DirectionalLight(0xffb860, 0.8);
    sodium.position.set(-10, 18, 8);
    sodium.castShadow = cast;
    this.scene.add(sodium);
    const spot = new THREE.SpotLight(0xd0e0ff, 30, 40, Math.PI / 5, 0.5);
    spot.position.set(0, 12, 0);
    spot.target.position.set(0, 0, 0);
    this.scene.add(spot, spot.target);
  }

  private buildRota213Visuals(cast: boolean): void {
    this.beaconMesh = null;
    this.scene.background = new THREE.Color(0x9aa0a8);
    this.scene.fog = new THREE.Fog(0x9aa0a8, 35, 120);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(190, 190),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.textures.groundColor, roughnessMap: this.textures.groundRoughness, roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = cast;
    this.scene.add(ground);

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.textures.concreteColor, bumpMap: this.textures.concreteBump, roughnessMap: this.textures.concreteRoughness, roughness: 1 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x4a5258, map: this.textures.paintColor, roughnessMap: this.textures.paintRoughness, roughness: 0.48, metalness: 0.8 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a6040, map: this.textures.woodColor, roughnessMap: this.textures.woodRoughness, roughness: 1, metalness: 0.03 });
    this.buildColliderVisuals(cast, { concrete: concreteMat, metal: metalMat, wood: woodMat, earth: concreteMat, adobe: concreteMat });

    const roadMarkingMat = new THREE.MeshStandardMaterial({ color: 0xd8d4c4, roughness: 0.7, metalness: 0.02 });
    const markings = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 2.2), roadMarkingMat, 15);
    const markingDummy = new THREE.Object3D();
    for (let i = 0; i < 15; i++) {
      markingDummy.position.set(0, 0.015, -28 + i * 4);
      markingDummy.rotation.set(-Math.PI / 2, 0, 0);
      markingDummy.updateMatrix();
      markings.setMatrixAt(i, markingDummy.matrix);
    }
    markings.instanceMatrix.needsUpdate = true;
    markings.computeBoundingSphere();
    this.scene.add(markings);

    for (const [z, title] of [[-18, 'MERCADO 213'], [18, 'BAR SUL']] as const) {
      const sign = this.createMapSign(title, 'ROTA COSTEIRA', 4.2, 1.1);
      sign.position.set(-25.7, 2.6, z);
      sign.rotation.y = Math.PI / 2;
      this.scene.add(sign);
    }

    const bus = this.level.colliders.find((item) => item.id === 'rota-bus');
    if (bus) {
      const busGroup = new THREE.Group();
      const paint = new THREE.MeshStandardMaterial({ color: 0x34586a, map: this.textures.paintColor, roughnessMap: this.textures.paintRoughness, roughness: 0.45, metalness: 0.38 });
      const glass = new THREE.MeshStandardMaterial({ color: 0x18242c, roughness: 0.16, metalness: 0.76 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 8.2), paint);
      body.position.y = 1.4;
      body.castShadow = cast;
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.68, 7.4), glass);
      band.position.y = 1.78;
      busGroup.add(body, band);
      this.placeEnvironmentProp(busGroup, (bus.minX + bus.maxX) / 2, (bus.minZ + bus.maxZ) / 2, Math.PI / 2);
      this.addContactShadow(busGroup.position.x, busGroup.position.z, 9.0, 3.4);
    }

    for (const [x, z, yaw] of [[4, -18, 0.2], [-4, 18, Math.PI - 0.2]] as const) {
      this.placeEnvironmentProp(buildTacticalHumvee(cast).clone(), x, z, yaw);
      this.addContactShadow(x, z, 3.5, 5.6);
    }

    const lampPosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.12, 7.2, 8), metalMat, 6);
    const lampHeadMat = new THREE.MeshStandardMaterial({ color: 0xfff3d2, emissive: 0xb9c8d4, emissiveIntensity: 0.8, roughness: 0.25, metalness: 0.1 });
    const lampHeads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.14, 0.32), lampHeadMat, 6);
    const postDummy = new THREE.Object3D();
    [[-23, -25], [-23, 0], [-23, 25], [23, -25], [23, 0], [23, 25]].forEach(([x, z], index) => {
      postDummy.position.set(x, 3.6, z);
      postDummy.updateMatrix();
      lampPosts.setMatrixAt(index, postDummy.matrix);
      postDummy.position.set(x, 7.2, z);
      postDummy.updateMatrix();
      lampHeads.setMatrixAt(index, postDummy.matrix);
    });
    lampPosts.instanceMatrix.needsUpdate = true;
    lampHeads.instanceMatrix.needsUpdate = true;
    lampPosts.computeBoundingSphere();
    lampHeads.computeBoundingSphere();
    this.scene.add(lampPosts, lampHeads);

    const sun = new THREE.DirectionalLight(0xc8d0d8, 1.6);
    sun.position.set(12, 28, 18);
    sun.castShadow = cast;
    if (cast) {
      sun.shadow.mapSize.set(this.getShadowMapSize(), this.getShadowMapSize());
      sun.shadow.camera.left = -45;
      sun.shadow.camera.right = 45;
      sun.shadow.camera.top = 45;
      sun.shadow.camera.bottom = -45;
      sun.shadow.normalBias = 0.03;
    }
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight(0xbcc4cc, 0x3a3e42, 0.85));
  }

  private setupWeaponViewmodels(): void {
    // Dedicated lighting matching outdoor arid sun + cool sky fill so dual-pass weapon blends seamlessly
    const vmHemi = new THREE.HemisphereLight(0xdce6ef, 0x736957, 1.05);
    vmHemi.position.set(0, 4, 0);
    this.weaponScene.add(vmHemi);

    const vmKey = new THREE.DirectionalLight(0xffeed6, 1.85);
    vmKey.position.set(2.2, 3.4, 2.0);
    this.weaponScene.add(vmKey);

    const vmRim = new THREE.DirectionalLight(0xaec8e0, 0.7);
    vmRim.position.set(-2.0, 1.2, -1.6);
    this.weaponScene.add(vmRim);

    this.weaponRoot.position.set(0.22, -0.22, -0.34);
    this.weaponScene.add(this.weaponRoot);

    for (const id of WEAPON_ORDER) {
      const built = buildWeaponViewmodel(id);
      this.weaponModels.set(id, built);
      this.weaponRoot.add(built.group);
    }
    // Async GLB replacement: when a GLB model loads, swap it over the procedural one
    for (const id of WEAPON_ORDER) {
      loadWeaponGlb(id).then((result) => {
        if (!result || this.disposed) return;
        const procedural = this.weaponModels.get(id);
        if (procedural) {
          this.weaponRoot.remove(procedural.group);
        }
        result.group.visible = false;
        // Re-parent the muzzle flash into the GLB group at the barrel tip
        const flash = procedural?.muzzleFlash;
        if (flash) {
          procedural?.group.remove(flash);
          // The GLB points -Z after 180° rotation; muzzle is at the min Z of the bounding box
          const muzzleBox = new THREE.Box3().setFromObject(result.group);
          const tipZ = muzzleBox.min.z;
          const tipY = (muzzleBox.max.y + muzzleBox.min.y) / 2;
          flash.position.set(0, tipY, tipZ);
          result.group.add(flash);
        }
        this.weaponModels.set(id, { group: result.group, muzzleFlash: flash ?? new THREE.Mesh(), slideOrBolt: result.boltNode ?? new THREE.Object3D() });
        this.weaponRoot.add(result.group);
        this.updateActiveViewmodelVisibility();
      });
    }
    this.knifeModel = buildKnifeViewmodel();
    this.knifeModel.visible = false;
    this.weaponRoot.add(this.knifeModel);
    this.updateActiveViewmodelVisibility();
  }

  private updateActiveViewmodelVisibility(): void {
    const meleeActive = this.meleeState.timerSec > 0;
    for (const [id, model] of this.weaponModels.entries()) {
      model.group.visible = !meleeActive && id === this.activeWeaponId;
    }
    if (this.knifeModel) this.knifeModel.visible = meleeActive;
  }

  private isGlbLoaded(id: WeaponId): boolean {
    const model = this.weaponModels.get(id);
    if (!model) return false;
    return model.group.children.some((c) => c.type === 'Object3D' || c.type === 'Group');
  }

  private rebuildPostProcessing(): void {
    const size = this.renderer.getSize(new THREE.Vector2());
    const width = Math.max(1, Math.floor(size.x));
    const height = Math.max(1, Math.floor(size.y));

    for (const pass of this.composer?.passes ?? []) {
      pass.dispose();
    }
    this.composer?.dispose();
    this.composer = null;
    this.bloomPass = null;
    this.vignettePass = null;
    this.gradingPass = null;

    this.setupPostProcessing(width, height);
  }

  private setupPostProcessing(width: number, height: number): void {
    if (this.isSoftwareGl) return;

    // Enable 4x MSAA on the composer's render targets (WebGL2 only) so the
    // scene's geometric edges are anti-aliased before post-processing passes.
    // Without this, hardware MSAA from the renderer's default framebuffer is
    // discarded once the scene renders into the composer's non-multisampled
    // targets, causing severe aliasing on polygon edges.
    const composerTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    composerTarget.texture.name = 'EffectComposer.MSAART';
    this.composer = new EffectComposer(this.renderer, composerTarget);
    this.composer.setPixelRatio(this.getTargetPixelRatio());

    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.55,
      0.4,
      0.85,
    );
    this.composer.addPass(this.bloomPass);

    const vignetteShader = {
      uniforms: {
        tDiffuse: { value: null as THREE.Texture | null },
        offset: { value: 1.15 },
        darkness: { value: 0.45 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float offset;
        uniform float darkness;
        varying vec2 vUv;
        void main() {
          vec4 color = texture2D(tDiffuse, vUv);
          float dist = distance(vUv, vec2(0.5, 0.5));
          float vignette = smoothstep(0.2, 0.85, dist * offset);
          color.rgb *= mix(1.0, 1.0 - darkness, vignette);
          gl_FragColor = color;
        }
      `,
    };
    this.vignettePass = new ShaderPass(vignetteShader);
    this.composer.addPass(this.vignettePass);

    // Color grading pass (CoD Mobile style: lift/gain/contrast/saturation + film grain + chromatic aberration + low-health grade)
    const preset = getPreset(this.settings.graphicsQuality);
    const gradingShader = {
      uniforms: {
        tDiffuse: { value: null as THREE.Texture | null },
        contrast: { value: 1.06 },
        saturation: { value: 1.04 },
        lowHealth: { value: 0.0 },
        grainAmount: { value: preset.filmGrain },
        caStrength: { value: preset.chromaticAberration },
        time: { value: 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float contrast;
        uniform float saturation;
        uniform float lowHealth;
        uniform float grainAmount;
        uniform float caStrength;
        uniform float time;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        void main() {
          vec2 uv = vUv;
          vec2 center = uv - 0.5;
          float dist = length(center);

          // Chromatic aberration at edges (CoD Mobile style)
          vec3 color;
          if (caStrength > 0.001) {
            float ca = caStrength * dist * dist * 0.003;
            color.r = texture2D(tDiffuse, uv + center * ca).r;
            color.g = texture2D(tDiffuse, uv).g;
            color.b = texture2D(tDiffuse, uv - center * ca).b;
          } else {
            color = texture2D(tDiffuse, uv).rgb;
          }

          // Contrast & saturation
          color.rgb = (color.rgb - 0.5) * contrast + 0.5;
          float luma = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722));
          color.rgb = mix(vec3(luma), color.rgb, saturation);

          // Low-health red grade (damage overlay)
          if (lowHealth > 0.001) {
            color.r = mix(color.r, color.r * 1.35 + 0.08, lowHealth);
            color.g = mix(color.g, color.g * 0.7, lowHealth);
            color.b = mix(color.b, color.b * 0.65, lowHealth);
          }

          // Film grain (subtle, animated)
          if (grainAmount > 0.001) {
            float grain = (hash(uv * 512.0 + fract(time) * 100.0) - 0.5) * grainAmount;
            color.rgb += grain;
          }

          gl_FragColor = vec4(clamp(color.rgb, 0.0, 1.0), 1.0);
        }
      `,
    };
    this.gradingPass = new ShaderPass(gradingShader);
    this.composer.addPass(this.gradingPass);

    // MSAA (samples: 4) on the composer target handles geometric AA.
    // SMAA is intentionally not stacked — it would blur textures on top of MSAA.

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  private setupFxPools(): void {
    // Tracer pool (6 reusable lines)
    for (let i = 0; i < 6; i++) {
      const positions = new Float32Array(6);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xffd17a,
        transparent: true,
        opacity: 0,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      line.visible = false;
      this.scene.add(line);
      this.tracers.push({ line, positions, mat, life: 0, maxLife: 0.08 });
    }

    // Impact spark pool (24 reusable tiny boxes)
    const sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffc062 });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.sparks.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 0.35 });
    }
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3): void {
    const t = this.tracers[this.tracerIdx];
    this.tracerIdx = (this.tracerIdx + 1) % this.tracers.length;
    t.positions[0] = from.x;
    t.positions[1] = from.y;
    t.positions[2] = from.z;
    t.positions[3] = to.x;
    t.positions[4] = to.y;
    t.positions[5] = to.z;
    (t.line.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    t.life = t.maxLife;
    t.mat.opacity = 0.9;
    t.line.visible = true;
  }

  private spawnImpactSparks(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    metallic: boolean,
  ): void {
    const count = metallic ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const s = this.sparks[this.sparkIdx];
      this.sparkIdx = (this.sparkIdx + 1) % this.sparks.length;
      s.mesh.position.set(x + nx * 0.03, y + ny * 0.03, z + nz * 0.03);
      s.mesh.visible = true;
      (s.mesh.material as THREE.MeshBasicMaterial).color.setHex(metallic ? 0xffcf70 : 0xd2cbc0);
      const spread = 2.6;
      s.vel.set(
        nx * (1.8 + Math.random() * 2.2) + (Math.random() - 0.5) * spread,
        ny * (1.6 + Math.random() * 2.2) + Math.random() * 2.4,
        nz * (1.8 + Math.random() * 2.2) + (Math.random() - 0.5) * spread,
      );
      s.life = s.maxLife * (0.65 + Math.random() * 0.55);
    }
  }

  // --- Loop & Pacing ---

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (sync) {
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            gl.deleteSync(sync);
            return;
          }
          const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            this.timerId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            this.timerId = window.setTimeout(() => this.tick(), 80);
          }
        };
        this.timerId = window.setTimeout(poll, 5);
      } else {
        this.timerId = window.setTimeout(() => this.tick(), 80);
      }
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameMs) / 1000;
    this.lastFrameMs = now;
    const dt = clampDt(rawDt);

    // FPS tracking
    this.fpsAccumTime += Math.max(rawDt, 0.0001);
    this.fpsAccumFrames += 1;
    if (this.fpsAccumTime >= 0.4) {
      this.smoothedFps = Math.round(this.fpsAccumFrames / this.fpsAccumTime);
      this.fpsAccumTime = 0;
      this.fpsAccumFrames = 0;
    }

    // Subtle warning beacon rotation/pulse on watchtower
    if (this.beaconMesh) {
      const mat = this.beaconMesh.material as THREE.MeshStandardMaterial;
      const pulse = 0.65 + 0.5 * (Math.sin(now * 0.004) * 0.5 + 0.5);
      mat.emissiveIntensity = 1.0 + pulse * 1.3;
    }

    this.updateDynamicResolution(dt);

    // Poll native Gamepad API every frame (supports title start & pause/resume)
    this.pollGamepad();
    if (this.latestGamepad.muteJustPressed) {
      this.toggleMute();
    }
    if (this.phase === 'title') {
      if (this.latestGamepad.startJustPressed) {
        this.startGame();
      }
      this.updateTitleCamera(dt);
    } else if (this.phase === 'playing') {
      if (this.latestGamepad.pauseJustPressed) {
        this.pauseGame();
      } else {
        const scaledDt = dt * this.gunplay.timeScale;
        // Hit-stop: freeze gameplay but keep rendering
        if (this.gunplay.hitStopSec > 0) {
          this.gunplay.hitStopSec = Math.max(0, this.gunplay.hitStopSec - dt);
        } else {
          this.updatePlaying(scaledDt);
        }
      }
    } else if (this.phase === 'paused') {
      if (this.latestGamepad.pauseJustPressed) {
        this.resumeGame();
      }
    }

    this.updateFx(dt);
    if (this.gradingPass) {
      const hpFrac = this.player.hp / this.player.maxHp;
      const lowHealthGrade = hpFrac < 0.3 ? (0.3 - hpFrac) / 0.3 : 0;
      const damageFlash = this.playerDamageFlashSec > 0 ? 0.35 : 0;
      this.gradingPass.uniforms.lowHealth.value = Math.min(1, lowHealthGrade + damageFlash);
      this.gradingPass.uniforms.time.value = this.elapsedSec;
    }
    if (this.composer) {
      this.composer.render();
      this.renderer.clearDepth();
      if (this.weaponRoot.visible) {
        this.renderer.render(this.weaponScene, this.weaponCamera);
      }
    } else {
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);
      if (this.weaponRoot.visible) {
        this.renderer.clearDepth();
        this.renderer.render(this.weaponScene, this.weaponCamera);
      }
    }
    let totalDc = this.renderer.info.render.calls;
    let totalTris = this.renderer.info.render.triangles;
    this.lastTotalDrawCalls = totalDc;
    this.lastTotalTriangles = totalTris;

    if (now - this.lastHudEmitMs >= 100) {
      this.emitHud(false);
    }

    this.scheduleNextTick();
  }

  private updateTitleCamera(dt: number): void {
    this.titleTime += dt;
    this.weaponRoot.visible = false;
    // Slow scenic tactical overlook sweeping across compound & watchtower
    const angle = 0.28 + Math.sin(this.titleTime * 0.14) * 0.24;
    const camX = Math.sin(angle) * 24 + 2;
    const camZ = 22 + Math.cos(angle) * 8;
    const camY = 9.2 + Math.sin(this.titleTime * 0.22) * 0.6;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(4, 2.2, -16);
    this.camera.fov = damp(this.camera.fov, 60, 6, dt);
    this.camera.updateProjectionMatrix();
  }

  private isAiming(): boolean {
    const w = this.inventory[this.activeWeaponId];
    if (!this.challengeMods.allowAds) return false;
    return (
      (this.mouseAdsHeld || this.touchAdsHeld || this.latestGamepad.adsHeld || this.adsToggle) &&
      w.reloadTimer <= 0 &&
      w.equipTimer <= 0
    );
  }

  private pollGamepad(): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return;
    }
    const pads = navigator.getGamepads();
    let chosen: Gamepad | null = null;
    if (pads) {
      for (let i = 0; i < pads.length; i++) {
        const p = pads[i];
        if (p && p.connected) {
          chosen = p;
          break;
        }
      }
    }
    const prevConnected = this.gamepadConnected;
    this.activeGamepad = chosen;
    this.latestGamepad = readGamepadSample(
      chosen,
      this.gamepadEdge,
      this.settings.gamepadDeadzone,
      Math.max(0.06, this.settings.gamepadDeadzone - 0.02),
    );
    this.gamepadConnected = this.latestGamepad.connected;
    this.gamepadLabel = this.latestGamepad.label;
    if (this.gamepadConnected !== prevConnected) {
      this.syncBodyDataset();
      this.emitHud(true);
    }
  }

  private updatePlaying(dt: number): void {
    this.elapsedSec += dt;
    this.weaponRoot.visible = true;
    // Update gunplay systems (slow-mo, hit-stop, multi-kill window)
    updateGunplay(this.gunplay, dt, this.elapsedSec);
    // Health regen with delay: after 4s without damage, regen 20% per second
    if (canRegenHealth(this.gunplay, this.elapsedSec) && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.maxHp * HEALTH_REGEN_RATE_PCT_SEC * dt);
    }

    const gp = this.latestGamepad;
    if (gp.connected) {
      if (gp.selectSlot1JustPressed) this.selectWeapon('mk18-blackout');
      else if (gp.selectSlot2JustPressed) this.selectWeapon('m9-blackout');
      else if (gp.switchWeaponJustPressed) this.cycleWeapon();
      if (gp.reloadJustPressed) this.triggerReload();

      if (gp.lookX !== 0 || gp.lookY !== 0) {
        const aimScale = this.isAiming() ? 0.56 : 1.0;
        const yawRate = 3.15 * this.inputSensitivity * aimScale;
        const pitchRate = 2.35 * this.inputSensitivity * aimScale;
        const ySign = this.invertY ? -1 : 1;
        applyLookDelta(this.player, gp.lookX * yawRate * dt, gp.lookY * pitchRate * dt * ySign);
        impulseLook(this.motion, gp.lookX * 14, gp.lookY * 10);
      }
    }

    const weapon = this.inventory[this.activeWeaponId];
    const spec = WEAPON_SPECS[this.activeWeaponId];
    const loadoutMods = this.getLoadoutModifiers(this.activeWeaponId);
    const stepW = stepWeapon(weapon, dt, loadoutMods);
    if (stepW.reloadFinished) {
      this.audio.playReloadComplete();
    }

    // Build unified move input (Keyboard + Touch + Gamepad)
    let moveX = this.touchMoveX + gp.moveX;
    let moveZ = this.touchMoveZ + gp.moveZ;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) moveX -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) moveX += 1;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) moveZ += 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) moveZ -= 1;

    const crouch =
      this.touchCrouchHeld ||
      gp.crouchHeld ||
      this.keysPressed.has('KeyC') ||
      this.keysPressed.has('ControlLeft') ||
      this.keysPressed.has('ControlRight');

    // Hybrid Omni-input: tap C/Ctrl/B/Touch while fast slides immediately; holding >= 190ms chains Slide -> Omni-Dive
    if (crouch) {
      this.crouchHoldTimer += dt;
      if (this.crouchHoldTimer >= 0.19 && !this.crouchHoldDived && this.player.sliding) {
        this.diveJustPressed = true;
        this.crouchHoldDived = true;
      }
    } else {
      this.crouchHoldTimer = 0;
      this.crouchHoldDived = false;
    }

    const aiming = this.isAiming();
    const sprint =
      !aiming &&
      (this.sprintAssistEnabled ||
        this.touchSprintHeld ||
        gp.sprintHeld ||
        this.keysPressed.has('ShiftLeft') ||
        this.keysPressed.has('ShiftRight'));

    const moveInput: MoveInput = {
      moveX: Math.max(-1, Math.min(1, moveX)),
      moveZ: Math.max(-1, Math.min(1, moveZ)),
      sprint,
      crouch,
      crouchJustPressed: this.crouchJustPressed || gp.crouchJustPressed,
      proneJustPressed: this.proneJustPressed || gp.proneJustPressed,
      diveJustPressed: this.diveJustPressed || gp.diveJustPressed,
      jumpHeld: this.keysPressed.has('Space') || gp.jumpHeld,
      jumpJustPressed: this.jumpJustPressed || gp.jumpJustPressed,
      aiming,
      autoMantle: this.autoMantleEnabled,
    };
    this.jumpJustPressed = false;
    this.crouchJustPressed = false;
    this.proneJustPressed = false;
    this.diveJustPressed = false;

    const moveSpeedMult = (aiming ? spec.moveSpeedMult * getCodmGunplayProfile(this.activeWeaponId).adsMoveSpeedMul : spec.moveSpeedMult) * Math.max(0.1, loadoutMods.mobilityMul);
    const stepP = stepPlayer(
      this.player,
      moveInput,
      dt,
      this.level.colliders,
      this.level.ramps,
      moveSpeedMult,
    );
    this.canMantle = stepP.canMantle;

    if (stepP.mantleStarted) {
      this.adsToggle = false;
      this.audio.playMantle(stepP.mantleHeight);
      impulseMantleStart(this.motion, stepP.mantleHeight);
    }
    if (stepP.mantleFinished) {
      const surface = getSupportSurfaceAt(
        this.player.position.x,
        this.player.position.y,
        this.player.position.z,
        PLAYER_METRICS.radius,
        this.level.colliders,
      );
      this.audio.playMantleComplete(surface);
      impulseMantleComplete(this.motion);
    }
    if (stepP.diveStarted) {
      this.adsToggle = false;
      this.audio.playDiveLaunch();
      impulseDiveStart(this.motion);
      this.triggerHaptic(0.28, 0.4, 95);
    }
    if (stepP.diveLanded) {
      const surface = getSupportSurfaceAt(
        this.player.position.x,
        this.player.position.y,
        this.player.position.z,
        PLAYER_METRICS.radius,
        this.level.colliders,
      );
      this.audio.playDiveLand(surface);
      impulseDiveLand(this.motion);
      this.trauma = Math.min(0.6, this.trauma + 0.24);
      this.triggerHaptic(0.75, 0.45, 160);
    }
    if (stepP.proneEntered || stepP.proneExited) {
      this.audio.playProneShift();
      this.triggerHaptic(0.15, 0.2, 55);
    }
    if (stepP.slideStarted) {
      const surface = getSupportSurfaceAt(
        this.player.position.x,
        this.player.position.y,
        this.player.position.z,
        PLAYER_METRICS.radius,
        this.level.colliders,
      );
      this.audio.playSlide(surface);
      impulseSlideStart(this.motion);
      this.triggerHaptic(0.25, 0.35, 110);
      // Tactical reload cancel: starting a slide aborts any in-progress reload
      if (cancelReload(this.inventory[this.activeWeaponId])) {
        this.audio.cancelReloadSequence();
      }
    }
    if (stepP.slideCanceled) {
      this.triggerHaptic(0.18, 0.25, 70);
    }
    if (stepP.jumped) {
      this.audio.playJump();
      impulseJump(this.motion);
    }
    if (stepP.landed || stepP.footstepTriggered) {
      const surface = getSupportSurfaceAt(
        this.player.position.x,
        this.player.position.y,
        this.player.position.z,
        PLAYER_METRICS.radius,
        this.level.colliders,
      );
      if (stepP.landed) {
        this.audio.playLand(surface, stepP.landedImpactSpeed);
        impulseLanding(this.motion, stepP.landedImpactSpeed);
        this.trauma = Math.min(0.45, this.trauma + 0.16);
        this.triggerHaptic(0.4, 0.2, 95);
      }
      if (stepP.footstepTriggered) {
        const mode =
          this.player.stance === 'prone'
            ? 'prone'
            : this.player.stance === 'crouch'
              ? 'crouch'
              : this.player.sprinting
                ? 'sprint'
                : 'walk';
        this.audio.playFootstep(surface, mode);
      }
    }

    // Quick melee (Keyboard F/V; fire remains LMB, Touch Fire and gamepad RT)
    if (this.meleeJustPressed && weapon.reloadTimer <= 0 && weapon.equipTimer <= 0) {
      if (startMelee(this.meleeState)) this.audio.playKnifeSwing();
    }
    this.meleeJustPressed = false;
    if (this.hitStopTimerSec > 0) {
      this.hitStopTimerSec = Math.max(0, this.hitStopTimerSec - dt);
    } else {
      stepMelee(this.meleeState, dt);
    }
    if (isMeleeStrikeWindow(this.meleeState)) this.handleMeleeStrike();

    // Firing (Mouse Left, Touch Fire, Gamepad RT)
    const triggerHeld =
      this.mouseFireHeld ||
      this.touchFireHeld ||
      gp.fireHeld;
    const fireJust = this.fireJustPressed || gp.fireJustPressed;
    // Reload cancel on fire: pressing trigger during a reload aborts it so you can shoot immediately
    if (weapon.reloadTimer > 0 && fireJust) {
      cancelReload(weapon);
      this.audio.cancelReloadSequence();
    }
    const firingSpeedMs = Math.hypot(this.player.velocity.x, this.player.velocity.z);
    if (fireJust && this.player.sprinting) {
      weapon.cooldownTimer = Math.max(
        weapon.cooldownTimer,
        getSprintToFireSec(this.activeWeaponId, loadoutMods),
      );
    }
    const fireRes = tryFireWeapon(weapon, triggerHeld, fireJust, aiming, undefined, loadoutMods, {
      moving: firingSpeedMs > 0.5,
      sprinting: this.player.sprinting,
      sliding: this.player.sliding,
      crouching: this.player.stance === 'crouch',
      prone: this.player.stance === 'prone',
    });
    this.fireJustPressed = false;

    if (fireRes.fired) {
      this.handleShotFired(
        fireRes.damage,
        fireRes.pellets,
        fireRes.range,
        fireRes.spreadDeg,
        fireRes.recoilPitchRad,
        fireRes.recoilYawRad,
      );
      const isHeavy = this.activeWeaponId === 'm870-breacher' || this.activeWeaponId === 'l96-ghost';
      this.triggerHaptic(
        isHeavy ? 0.82 : this.activeWeaponId === 'mk18-blackout' ? 0.35 : this.activeWeaponId === 'mp5-tactical' ? 0.24 : 0.46,
        isHeavy ? 0.72 : 0.5,
        isHeavy ? 120 : this.activeWeaponId === 'mp5-tactical' ? 40 : 60,
      );
    } else if (
      fireRes.reason === 'empty' &&
      triggerHeld &&
      weapon.cooldownTimer <= 0
    ) {
      weapon.cooldownTimer = 0.28;
      this.audio.playEmptyClick();
      // Auto-reload if reserve ammo exists
      if (weapon.reserveAmmo > 0 && startReload(weapon, loadoutMods)) {
        this.audio.playReloadSequence(this.activeWeaponId, getReloadTimeSec(this.activeWeaponId, loadoutMods));
      }
    }

    // Update targets & hit visuals
    stepTargets(this.targetRuntimes, dt);
    for (const rt of this.targetRuntimes) {
      const vis = this.targetVisuals.get(rt.id);
      if (!vis) continue;
      vis.pivot.rotation.x = -rt.tiltAngle;
      if (rt.hitFlashTimer > 0) {
        vis.plateMat.color.copy(_flashHitColor);
        vis.headMat.color.setHex(0xffffff);
      } else {
        vis.plateMat.color.copy(_flashBaseColor);
        vis.headMat.color.setHex(rt.down ? 0x55595e : 0xd98a2b);
      }
    }

    // --- Enemy AI ---
    this.playerDamageFlashSec = Math.max(0, this.playerDamageFlashSec - dt);
    this.nearMissSec = Math.max(0, this.nearMissSec - dt);
    const playerEyeY = this.player.position.y + this.player.eyeHeight;
    for (const enemy of this.enemies) {
      const out = stepEnemy(enemy, {
        playerX: this.player.position.x,
        playerZ: this.player.position.z,
        playerAlive: !this.playerDead,
        colliders: this.level.colliders,
        eyeHeightM: playerEyeY,
        dt,
      });

      for (const shot of out.firedShots) {
        const shotRes = resolveEnemyShot(
          shot,
          this.player.position.x,
          this.player.position.z,
          playerEyeY,
          this.level.colliders,
        );
        const endVec = _tmpVec.set(shotRes.endX, shotRes.endY, shotRes.endZ);
        const originVec = _rayOrigin.set(shot.originX, playerEyeY, shot.originZ);
        this.spawnTracer(originVec, endVec);
        this.spawnImpactSparks(shotRes.endX, shotRes.endY, shotRes.endZ, 0, 1, 0, false);
        this.audio.playShot('m9-blackout');

        if (shotRes.hitPlayer) {
          this.player.hp = Math.max(0, this.player.hp - shotRes.damage);
          registerPlayerDamage(this.gunplay, this.elapsedSec);
          this.playerDamageFlashSec = 0.35;
          const codmProfile = getCodmGunplayProfile(this.activeWeaponId);
          const flinchScale = codmProfile.flinchScale * (0.35 + 0.65 * this.settings.cameraShakeScale);
          applyLookDelta(
            this.player,
            (Math.random() - 0.5) * 0.014 * flinchScale,
            -(0.008 + Math.random() * 0.008) * flinchScale,
          );
          const dx = shot.originX - this.player.position.x;
          const dz = shot.originZ - this.player.position.z;
          const dLen = Math.hypot(dx, dz) || 1;
          this.playerDamageDirX = dx / dLen;
          this.playerDamageDirZ = dz / dLen;
          this.triggerHaptic(0.55, 0.4, 90);
          if (this.player.hp <= 0 && !this.playerDead) {
            this.playerDead = true;
            this.playerDeathTimerSec = 2.0;
          }
        } else if (shotRes.hit) {
          this.nearMissSec = 0.18;
        }
      }

      if (out.justDied) {
        this.audio.playReloadComplete();
      }
    }

    // Player death & respawn
    if (this.playerDead) {
      this.playerDeathTimerSec -= dt;
      if (this.playerDeathTimerSec <= 0) {
        this.playerDead = false;
        this.player.hp = this.player.maxHp;
        this.player.position.x = this.level.spawn.x;
        this.player.position.y = this.level.spawn.y;
        this.player.position.z = this.level.spawn.z;
        this.player.velocity.x = 0;
        this.player.velocity.y = 0;
        this.player.velocity.z = 0;
        this.player.yaw = 0;
        this.player.pitch = 0;
        for (const wid of WEAPON_ORDER) {
          this.inventory[wid].ammoInMag = WEAPON_SPECS[wid].magazineSize;
          this.inventory[wid].reserveAmmo = this.inventory[wid].reserveAmmo;
          this.inventory[wid].reloadTimer = 0;
          this.inventory[wid].cooldownTimer = 0;
        }
      }
    }

    // Decay feedback timers
    this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    this.trauma = Math.max(0, this.trauma - dt * 2.6);
    this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    this.adsBlend = damp(
      this.adsBlend,
      aiming ? 1 : 0,
      getAdsDampRate(this.activeWeaponId, loadoutMods),
      dt,
    );

    if (stepP.supineChanged) {
      this.audio.playProneShift();
    }
    const sinY = Math.sin(this.player.yaw);
    const cosY = Math.cos(this.player.yaw);
    const slideRelX = this.player.slideDirX * cosY - this.player.slideDirZ * sinY;
    const diveRelX = this.player.diveDirX * cosY - this.player.diveDirZ * sinY;
    const diveRelZ = -this.player.diveDirX * sinY - this.player.diveDirZ * cosY;

    const reloadDuration = weapon.reloadDurationSec > 0 ? weapon.reloadDurationSec : spec.reloadTimeSec;
    const reloadProgress =
      weapon.reloadTimer > 0 ? 1 - weapon.reloadTimer / reloadDuration : 0;
    const motionOut = stepProceduralMotion(
      this.motion,
      {
        dt,
        bobPhase: this.player.bobPhase,
        bobAmount: this.player.bobAmount,
        moveInputX: moveInput.moveX,
        moveInputZ: moveInput.moveZ,
        sprinting: this.player.sprinting,
        crouching: this.player.stance === 'crouch',
        prone: this.player.stance === 'prone',
        proneRelYaw: this.player.yaw - this.player.proneBodyYaw,
        supine: this.player.supine,
        diving: this.player.diving,
        diveRelX,
        diveRelZ,
        sliding: this.player.sliding,
        slideRelX,
        mantling: this.player.mantling,
        aiming,
        adsBlend: this.adsBlend,
        reloadProgress,
        reloading: weapon.reloadTimer > 0,
        comfort: {
          bobScale: this.settings.cameraBobScale,
          rollScale: this.settings.cameraRollScale,
          reduceWeaponSway: this.settings.reduceWeaponSway,
          dynamicFov: this.settings.dynamicFovEnabled,
        },
      },
      this.motionOut,
    );

    // Track combined locomotion + turn intensity for peripheral anti-motion-sickness vignette
    let yawDelta = this.player.yaw - this.prevYaw;
    while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
    while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
    this.prevYaw = this.player.yaw;
    const yawRate = dt > 0.0001 ? Math.abs(yawDelta) / dt : 0;
    const speedNow = Math.hypot(this.player.velocity.x, this.player.velocity.z);
    const speedFactor = Math.min(1, speedNow / 7.2);
    const actionBoost =
      this.player.sliding || this.player.diving
        ? 1.0
        : this.player.sprinting || this.player.mantling
          ? 0.85
          : 0;
    const turnFactor = Math.min(1, yawRate / 4.2);
    const targetMotionIntensity = Math.min(1, Math.max(speedFactor, actionBoost, turnFactor * 0.9));
    this.comfortMotionIntensity = damp(this.comfortMotionIntensity, targetMotionIntensity, 9, dt);

    // Camera position + procedural stride/breathing/landing/slide/mantle/prone/dive springs + decaying shake
    const shakeScale = this.settings.cameraShakeScale;
    const shake = this.trauma * this.trauma * 0.032 * shakeScale;
    const shakePitch = (Math.random() * 2 - 1) * shake;
    const shakeYaw = (Math.random() * 2 - 1) * shake * 0.6;

    this.camera.position.set(
      this.player.position.x + motionOut.camOffsetX * Math.cos(this.player.yaw),
      this.player.position.y + this.player.eyeHeight + motionOut.camOffsetY,
      this.player.position.z - motionOut.camOffsetX * Math.sin(this.player.yaw),
    );
    this.camera.rotation.set(
      this.player.pitch + motionOut.camPitchOffset + shakePitch,
      this.player.yaw + shakeYaw,
      motionOut.camRoll,
      'YXZ',
    );

    // Dynamic World FOV (user preference + ADS zoom + sprint/slide/dive/prone/mantle + fire punch + Hor+)
    const targetFov = computeTargetFov({
      baseFov: this.baseFovDeg,
      weaponAdsFov: spec.adsFov,
      aiming,
      sprinting: this.player.sprinting,
      sliding: this.player.sliding,
      mantling: this.player.mantling,
      diving: this.player.diving,
      prone: this.player.stance === 'prone',
      firePunchDeg: motionOut.fovPunchDeg,
      aspect: this.camera.aspect,
      dynamicFov: this.settings.dynamicFovEnabled,
    });
    if (Math.abs(this.camera.fov - targetFov) > 0.04) {
      this.camera.fov = damp(this.camera.fov, targetFov, 13, dt);
      this.camera.updateProjectionMatrix();
    }

    // Per-weapon viewmodel FOV keeps proportions stable while the world camera zooms.
    const portraitFactor = getPortraitFactor(this.camera.aspect);
    const vmActionFov = this.settings.dynamicFovEnabled
      ? this.player.sliding
        ? 3.5
        : this.player.diving
          ? 4.5
          : 0
      : 0;
    const targetVmFov =
      getViewModelRenderFov(this.activeWeaponId, this.adsBlend, this.camera.aspect, this.settings.vmFovOffset) + vmActionFov;
    if (Math.abs(this.weaponCamera.fov - targetVmFov) > 0.05) {
      this.weaponCamera.fov = damp(this.weaponCamera.fov, targetVmFov, 14, dt);
      this.weaponCamera.updateProjectionMatrix();
    }

    // Hide 3D sniper rifle viewmodel cleanly once looking down the 2D scope reticle
    const isScopedIn = this.activeWeaponId === 'l96-ghost' && this.adsBlend > 0.72;
    this.weaponRoot.visible = !isScopedIn;

    // Viewmodel positioning (hip -> ADS center + procedural springs + equip drop + slide cant + mantle tuck + 4-stage reload)
    const activeModel = this.weaponModels.get(this.activeWeaponId);
    if (activeModel) {
      const id = this.activeWeaponId;
      const viewPose = getViewModelPose(id, this.adsBlend, this.camera.aspect);
      const equipDip = spec.equipTimeSec > 0 ? (weapon.equipTimer / spec.equipTimeSec) * 0.24 : 0;

      this.weaponRoot.position.set(
        viewPose.position[0] + motionOut.weaponOffsetX,
        viewPose.position[1] + motionOut.weaponOffsetY - equipDip,
        viewPose.position[2] + motionOut.weaponOffsetZ,
      );
      this.weaponRoot.rotation.set(
        viewPose.rotation[0] + motionOut.weaponRotX,
        viewPose.rotation[1] + motionOut.weaponRotY,
        viewPose.rotation[2] + motionOut.weaponRotZ,
      );

      // Muzzle flash visibility & spring-driven slide/bolt/pump reciprocation
      activeModel.muzzleFlash.visible = this.muzzleFlashTimer > 0;
      if (this.muzzleFlashTimer > 0) {
        activeModel.muzzleFlash.rotation.z = Math.random() * Math.PI;
      }
      const boltKick = Math.max(0, this.motion.recoilZ.value);
      // GLB models are rotated 180° so bolt reciprocation direction is reversed
      const boltScale = this.isGlbLoaded(id) ? -1 : 1;
      activeModel.slideOrBolt.position.z =
        boltScale * (
          id === 'mk18-blackout'
            ? -0.01 + boltKick * 0.9
            : id === 'm870-breacher'
              ? boltKick * 1.1
              : boltKick * 0.85
        );
    }

    this.muzzleLight.intensity = this.muzzleFlashTimer > 0 && !isScopedIn ? 4.2 : 0;

    if (this.knifeModel) {
      const meleeActive = this.meleeState.timerSec > 0;
      this.knifeModel.visible = meleeActive;
      for (const [id, model] of this.weaponModels.entries()) {
        model.group.visible = !meleeActive && id === this.activeWeaponId;
      }
      if (meleeActive) {
        const pose = getMeleePose(this.meleeState);
        this.knifeModel.position.set(pose.x, pose.y, pose.z);
        this.knifeModel.rotation.set(pose.rotationX, pose.rotationY, pose.rotationZ);
      }
    }
    this.syncBodyDataset();
  }

  private handleMeleeStrike(): void {
    this.camera.updateMatrixWorld();
    _rayOrigin.copy(this.camera.position);
    this.camera.getWorldDirection(_forward);
    _rayDir.copy(_forward);
    const origin = { x: _rayOrigin.x, y: _rayOrigin.y, z: _rayOrigin.z };
    const direction = { x: _rayDir.x, y: _rayDir.y, z: _rayDir.z };

    const worldHit = raycastClosestBox(origin, direction, this.level.colliders, MELEE_ATTACK.rangeMeters);
    const maxTargetDistance = worldHit ? worldHit.distance : MELEE_ATTACK.rangeMeters;
    const activeTargetBoxes = this.targetRuntimes
      .filter((target) => !target.down)
      .map((target) => target.collider);
    const targetHit = raycastClosestBox(origin, direction, activeTargetBoxes, maxTargetDistance);

    if (targetHit) {
      const target = this.targetRuntimes.find((item) => item.id === targetHit.boxId);
      if (target) {
        const isHeadshot = targetHit.point.y >= target.collider.minY + 1.38;
        const normalDotRay =
          targetHit.normal.x * direction.x +
          targetHit.normal.y * direction.y +
          targetHit.normal.z * direction.z;
        const isBackstab = isMeleeBackstabImpact(normalDotRay);
        const hitResult = applyHitToTarget(target, resolveMeleeDamage(isBackstab), isHeadshot);
        this.meleeState.strikeConsumed = true;
        this.hitStopTimerSec = MELEE_HIT_STOP_SEC;
        this.hitMarkerTimer = hitResult.eliminated ? 0.28 : 0.16;
        this.hitMarkerKill = hitResult.eliminated;
        if (hitResult.eliminated) {
          this.targetsCleared += 1;
          this.registerElimination(isHeadshot, true);
        }
        this.lastHitDistance = Math.round(targetHit.distance);
        this.lastHitZone = isHeadshot ? 'Cabeça' : 'Corpo';
        this.spawnImpactSparks(
          targetHit.point.x,
          targetHit.point.y,
          targetHit.point.z,
          targetHit.normal.x,
          targetHit.normal.y,
          targetHit.normal.z,
          true,
        );
        this.audio.playKnifeImpact();
        this.triggerHaptic(0.38, 0.26, 75);
        this.trauma = Math.min(0.45, this.trauma + 0.08);
      }
    } else if (worldHit) {
      this.meleeState.strikeConsumed = true;
      this.spawnImpactSparks(
        worldHit.point.x,
        worldHit.point.y,
        worldHit.point.z,
        worldHit.normal.x,
        worldHit.normal.y,
        worldHit.normal.z,
        worldHit.surface === 'metal',
      );
      this.audio.playKnifeImpact();
      this.triggerHaptic(0.22, 0.16, 55);
    }
  }

  private handleShotFired(
    damage: number,
    pellets: number,
    range: number,
    spreadDeg: number,
    recoilPitchRad: number,
    recoilYawRad: number,
  ): void {
    const pelletCount = Math.max(1, pellets);
    this.shotsFired += 1;
    this.audio.playShot(this.activeWeaponId);
    const kickScale =
      this.activeWeaponId === 'm870-breacher' || this.activeWeaponId === 'l96-ghost'
        ? 1.65
        : this.activeWeaponId === 'mp5-tactical'
          ? 0.72
          : this.activeWeaponId === 'mk18-blackout'
            ? 0.95
            : 1.15;
    impulseRecoil(this.motion, kickScale, recoilYawRad >= 0 ? 1 : -1);
    this.muzzleFlashTimer = 0.048;
    this.trauma = Math.min(0.6, this.trauma + (kickScale > 1.3 ? 0.24 : 0.14));

    // Build camera basis vectors
    this.camera.updateMatrixWorld();
    _rayOrigin.copy(this.camera.position);
    this.camera.getWorldDirection(_forward);
    _right.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    _up.set(0, 1, 0).applyQuaternion(this.camera.quaternion);

    const spreadRad = (spreadDeg * Math.PI) / 180;
    const originObj = { x: _rayOrigin.x, y: _rayOrigin.y, z: _rayOrigin.z };
    const aimingNow = this.isAiming();

    _muzzleWorld
      .copy(_rayOrigin)
      .addScaledVector(_forward, aimingNow ? 0.62 : 0.72)
      .addScaledVector(_right, aimingNow ? 0.0 : this.activeWeaponId === 'm9-blackout' ? 0.14 : 0.16)
      .addScaledVector(_up, aimingNow ? -0.05 : -0.14);

    let anyHit = false;
    let anyKill = false;
    for (let p = 0; p < pelletCount; p++) {
      const rx = (Math.random() - 0.5) * 2 * spreadRad;
      const ry = (Math.random() - 0.5) * 2 * spreadRad;
      _rayDir.copy(_forward).addScaledVector(_right, rx).addScaledVector(_up, ry).normalize();
      const dirObj = { x: _rayDir.x, y: _rayDir.y, z: _rayDir.z };

      const worldHit = raycastClosestBox(originObj, dirObj, this.level.colliders, range);
      const maxTargetDist = worldHit ? worldHit.distance : range;

      const activeTargetBoxes = this.targetRuntimes
        .filter((t) => !t.down)
        .map((t) => t.collider);
      const targetHit = raycastClosestBox(originObj, dirObj, activeTargetBoxes, maxTargetDist);

      if (targetHit) {
        const target = this.targetRuntimes.find((t) => t.id === targetHit.boxId);
        if (target) {
          const hitZone = resolveCodmHitZone(targetHit.point.y, target.collider.minY, target.collider.maxY);
          const isHeadshot = hitZone === 'head';
          const zoneDamage = applyCodmHitZoneDamage(damage, hitZone, getCodmGunplayProfile(this.activeWeaponId));
          const challengeDamage = hitZone === 'head' ? zoneDamage : zoneDamage * this.challengeMods.bodyDamageMultiplier;
          const hitRes = applyHitToTarget(target, challengeDamage, false);
          anyHit = true;
          this.hitMarkerTimer = hitRes.eliminated ? 0.28 : 0.16;
          if (hitRes.eliminated) {
            anyKill = true;
            this.targetsCleared += 1;
            this.registerElimination(isHeadshot, false);
          }
          this.lastHitDistance = Math.round(targetHit.distance);
          this.lastHitZone = getCodmHitZoneLabel(hitZone);
          this.spawnImpactSparks(
            targetHit.point.x,
            targetHit.point.y,
            targetHit.point.z,
            targetHit.normal.x,
            targetHit.normal.y,
            targetHit.normal.z,
            true,
          );
          if (p < 3) {
            _tmpVec.set(targetHit.point.x, targetHit.point.y, targetHit.point.z);
            this.spawnTracer(_muzzleWorld, _tmpVec);
          }
        }
      } else if (worldHit) {
        const surfaceKind = worldHit.surface ?? 'concrete';
        this.spawnImpactSparks(
          worldHit.point.x,
          worldHit.point.y,
          worldHit.point.z,
          worldHit.normal.x,
          worldHit.normal.y,
          worldHit.normal.z,
          surfaceKind === 'metal',
        );
        this.audio.playFootstep(surfaceKind, 'crouch');
        if (p < 2) {
          _tmpVec.set(worldHit.point.x, worldHit.point.y, worldHit.point.z);
          this.spawnTracer(_muzzleWorld, _tmpVec);
        }
      } else if (p < 2) {
        _tmpVec.copy(_rayOrigin).addScaledVector(_rayDir, range);
        this.spawnTracer(_muzzleWorld, _tmpVec);
      }
    }

    if (anyHit) {
      this.shotsHit += 1;
      this.hitMarkerKill = anyKill;
      this.audio.playHitConfirm(anyKill);
    }

    // Apply physical recoil impulse to camera
    applyLookDelta(this.player, recoilYawRad, -recoilPitchRad);
  }

  private updateFx(dt: number): void {
    for (const t of this.tracers) {
      if (t.life <= 0) continue;
      t.life = Math.max(0, t.life - dt);
      if (t.life === 0) {
        t.line.visible = false;
      } else {
        t.mat.opacity = (t.life / t.maxLife) * 0.9;
      }
    }
    for (const s of this.sparks) {
      if (s.life <= 0) continue;
      s.life = Math.max(0, s.life - dt);
      if (s.life === 0) {
        s.mesh.visible = false;
        continue;
      }
      s.vel.y -= 14.0 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      const scale = s.life / s.maxLife;
      s.mesh.scale.setScalar(scale);
    }
  }

  // --- Events & Input Hygiene ---

  private clearHeldInputs(): void {
    this.keysPressed.clear();
    this.mouseFireHeld = false;
    this.mouseAdsHeld = false;
    this.fireJustPressed = false;
    this.meleeJustPressed = false;
    this.jumpJustPressed = false;
    this.crouchJustPressed = false;
    this.proneJustPressed = false;
    this.diveJustPressed = false;
    this.dragLookActive = false;
    this.touchFireHeld = false;
    this.touchAdsHeld = false;
    this.touchCrouchHeld = false;
    this.touchSprintHeld = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.crouchHoldTimer = 0;
    this.crouchHoldDived = false;
    resetGamepadEdgeState(this.gamepadEdge);
  }

  private tryRequestPointerLock(): void {
    const el = this.renderer.domElement;
    if (typeof el.requestPointerLock === 'function' && !this.isSoftwareGl) {
      try {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Fallback drag-to-look remains active automatically
      }
    }
  }

  private exitPointerLock(): void {
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (this.phase === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        this.startGame();
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (e.code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (this.phase !== 'playing') return;

    this.audio.unlock();
    this.keysPressed.add(e.code);

    if (e.repeat) return;

    if (e.code === 'Space') {
      this.jumpJustPressed = true;
    } else if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
      this.crouchJustPressed = true;
    } else if (e.code === 'KeyZ') {
      this.proneJustPressed = true;
    } else if (e.code === 'KeyX') {
      this.diveJustPressed = true;
    } else if (e.code === 'KeyF' || e.code === 'KeyV') {
      this.meleeJustPressed = true;
    } else if (e.code === 'KeyR') {
      this.triggerReload();
    } else if (e.code === 'Digit1') {
      this.selectWeapon('mk18-blackout');
    } else if (e.code === 'Digit2') {
      this.selectWeapon('m9-blackout');
    } else if (e.code === 'Digit3') {
      this.selectWeapon('mp5-tactical');
    } else if (e.code === 'Digit4') {
      this.selectWeapon('m870-breacher');
    } else if (e.code === 'Digit5') {
      this.selectWeapon('l96-ghost');
    } else if (e.code === 'KeyQ') {
      this.selectWeapon(this.lastWeaponId);
    } else if (e.code === 'KeyE') {
      this.adsToggle = !this.adsToggle;
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (e.button === 0) {
      if (!this.pointerLocked) {
        this.dragLookActive = true;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        this.tryRequestPointerLock();
      }
      this.mouseFireHeld = true;
      this.fireJustPressed = true;
    } else if (e.button === 2) {
      this.mouseAdsHeld = true;
    }
  };

  private readonly onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseFireHeld = false;
      this.dragLookActive = false;
    } else if (e.button === 2) {
      this.mouseAdsHeld = false;
    }
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    let dx = 0;
    let dy = 0;
    if (this.pointerLocked) {
      dx = e.movementX || 0;
      dy = e.movementY || 0;
    } else if (this.dragLookActive) {
      dx = e.clientX - this.lastDragX;
      dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    } else {
      return;
    }

    const sens =
      this.lookSensitivity *
      this.settings.mouseSensitivity *
      (this.isAiming() ? (this.activeWeaponId === 'l96-ghost' ? 0.34 : 0.6) : 1.0);
    const ySign = this.invertY ? -1 : 1;
    applyLookDelta(this.player, dx * sens, dy * sens * ySign);
    impulseLook(this.motion, dx, dy);
  };

  private readonly onWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    if (Math.abs(e.deltaY) > 4) {
      this.cycleWeapon(e.deltaY > 0 ? 1 : -1);
    }
  };

  private readonly onContextMenu = (e: MouseEvent): void => {
    if (this.phase === 'playing') e.preventDefault();
  };

  private readonly onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud(true);
  };

  private readonly onBlur = (): void => {
    this.handleLifecycleActions(resolveLifecycleActions('blur'));
  };

  private readonly onVisibilityChange = (): void => {
    this.handleLifecycleActions(resolveLifecycleActions(document.hidden ? 'hide' : 'show'));
  };

  private readonly onPageHide = (): void => {
    this.handleLifecycleActions(resolveLifecycleActions('pagehide'));
  };

  private readonly onFreeze = (): void => {
    this.handleLifecycleActions(resolveLifecycleActions('freeze'));
  };

  private readonly onViewportChange = (): void => {
    this.handleLifecycleActions(resolveLifecycleActions('orientationchange'));
  };

  private readonly onFullscreenChange = (): void => {
    this.handleLifecycleActions(resolveLifecycleActions('fullscreenchange'));
  };

  private handleLifecycleActions(actions: readonly WebviewLifecycleAction[]): void {
    for (const action of actions) {
      if (action === 'pause') {
        this.pauseGame();
      } else if (action === 'clear-inputs') {
        this.clearHeldInputs();
      } else if (action === 'resize') {
        this.handleResize();
      }
    }
  }

  private readonly onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.();
  };

  private readonly onContextRestored = (): void => {
    this.renderer.resetState();
    this.rebuildPostProcessing();
    this.handleResize();
    this.emitHud(true);
    this.callbacks.onContextRestored?.();
  };

  private readonly onGamepadConnected = (e: GamepadEvent): void => {
    if (!e || !e.gamepad) {
      this.pollGamepad();
      return;
    }
    this.gamepadConnected = true;
    this.gamepadLabel = formatGamepadLabel(e.gamepad.id);
    this.activeGamepad = e.gamepad;
    this.syncBodyDataset();
    this.emitHud(true);
  };

  private readonly onGamepadDisconnected = (): void => {
    this.gamepadConnected = false;
    this.gamepadLabel = '';
    this.activeGamepad = null;
    resetGamepadEdgeState(this.gamepadEdge);
    this.syncBodyDataset();
    this.emitHud(true);
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);
    window.addEventListener('pagehide', this.onPageHide);
    window.addEventListener('freeze', this.onFreeze);
    window.addEventListener('orientationchange', this.onViewportChange);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('fullscreenchange', this.onFullscreenChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    dom.addEventListener('mousedown', this.onMouseDown);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('gamepadconnected', this.onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
    window.removeEventListener('pagehide', this.onPageHide);
    window.removeEventListener('freeze', this.onFreeze);
    window.removeEventListener('orientationchange', this.onViewportChange);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    dom.removeEventListener('mousedown', this.onMouseDown);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);
  }

  private handleResize(): void {
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.weaponCamera.aspect = aspect;
    this.weaponCamera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
      this.composer.setPixelRatio(this.getTargetPixelRatio());
    }
    // NOTE: composer.setSize() already calls pass.setSize() on every pass,
    // including UnrealBloomPass which recreates its mip render targets.
    // Manually setting bloomPass.resolution here is redundant and potentially
    // harmful (CSS px vs device px mismatch).
  }

  private syncBodyDataset(): void {
    document.body.dataset.state = this.phase;
    document.body.dataset.weapon = this.activeWeaponId;
    document.body.dataset.x = this.player.position.x.toFixed(2);
    document.body.dataset.y = this.player.position.y.toFixed(2);
    document.body.dataset.z = this.player.position.z.toFixed(2);
    document.body.dataset.hits = String(this.shotsHit);
    document.body.dataset.targets = String(this.targetsCleared);
    document.body.dataset.sliding = this.player.sliding ? '1' : '0';
    document.body.dataset.mantling = this.player.mantling ? '1' : '0';
    document.body.dataset.prone = this.player.stance === 'prone' ? '1' : '0';
    document.body.dataset.supine = this.player.supine ? '1' : '0';
    document.body.dataset.diving = this.player.diving ? '1' : '0';
    document.body.dataset.gamepad = this.gamepadConnected ? '1' : '0';
    document.body.dataset.fov = String(Math.round(this.camera.fov));
  }

  private emitHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmitMs < 95) return;
    this.lastHudEmitMs = now;

    const wState = this.inventory[this.activeWeaponId];
    const spec = WEAPON_SPECS[this.activeWeaponId];
    const aiming = this.isAiming();
    const speedMs = Math.hypot(this.player.velocity.x, this.player.velocity.z);
    const headingDeg = (((-this.player.yaw * 180) / Math.PI) % 360 + 360) % 360;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      pointerLocked: this.pointerLocked,
      muted: this.audio.isMuted(),
      volume: this.audio.getVolume(),
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      stance: this.player.stance,
      sprinting: this.player.sprinting,
      sliding: this.player.sliding,
      mantling: this.player.mantling,
      diving: this.player.diving,
      supine: this.player.supine,
      canMantle: this.canMantle,
      speedMs,
      grounded: this.player.grounded,
      baseFov: this.baseFovDeg,
      currentFov: Math.round(this.camera.fov),
      autoMantle: this.autoMantleEnabled,
      sprintAssist: this.sprintAssistEnabled,
      gamepadConnected: this.gamepadConnected,
      gamepadLabel: this.gamepadLabel,
      invertY: this.invertY,
      inputSensitivity: this.inputSensitivity,
      hapticsEnabled: this.hapticsEnabled,
      comfortMotionIntensity: this.comfortMotionIntensity,
      settings: { ...this.settings },
      posX: this.player.position.x,
      posY: this.player.position.y,
      posZ: this.player.position.z,
      headingDeg,
      activeWeapon: summarizeWeapon(wState),
      weapons: WEAPON_ORDER.map((id) => summarizeWeapon(this.inventory[id])),
      aiming,
      spreadFactor: (() => {
        const codmProfile = getCodmGunplayProfile(this.activeWeaponId);
        const loadoutMods = this.getLoadoutModifiers(this.activeWeaponId);
        const spreadDeg = computeCodmSpreadDeg(spec.spreadHipDeg, spec.spreadAdsDeg, codmProfile, {
          aiming,
          moving: speedMs > 0.5,
          sprinting: this.player.sprinting,
          sliding: this.player.sliding,
          crouching: this.player.stance === 'crouch',
          prone: this.player.stance === 'prone',
          recoilBloom: wState.recoilBloom,
        }, loadoutMods);
        const baseline = aiming ? spec.spreadAdsDeg : spec.spreadHipDeg;
        return Math.min(2.4, Math.max(0.12, spreadDeg / Math.max(0.01, baseline)));
      })(),
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      targetsCleared: this.targetsCleared,
      accountLevel: this.progression.level,
      accountXp: this.progression.xp,
      accountXpForNextLevel: xpRequiredForLevel(this.progression.level),
      hitMarkerActive: this.hitMarkerTimer > 0,
      hitMarkerKill: this.hitMarkerKill,
      lastHitDistance: this.lastHitDistance,
      lastHitZone: this.lastHitZone,
      meleeActive: this.meleeState.timerSec > 0,
      playerDead: this.playerDead,
      damageFlashActive: this.playerDamageFlashSec > 0,
      damageDirectionDeg: Math.atan2(this.playerDamageDirX, this.playerDamageDirZ) * 180 / Math.PI,
      nearMissActive: this.nearMissSec > 0,
      elapsedSec: this.elapsedSec,
      fps: this.smoothedFps,
      drawCalls: this.lastTotalDrawCalls,
      triangles: this.lastTotalTriangles,
      activeChallenges: getChallengeLabel(this.challengeIds),
      sectorName: this.level.name,
      isSoftwareGl: this.isSoftwareGl,
      platform: this.platformCapabilities,
    });
  }
}
