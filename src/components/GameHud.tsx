import { memo } from 'react';
import { Volume2, VolumeX, Pause, RotateCcw, Smartphone, Gamepad2, Maximize2, Minimize2 } from 'lucide-react';
import { computeComfortVignetteOpacity, crosshairColorToHex } from '../game/settings';
import { WEAPON_UNLOCK_LEVELS } from '../game/progression';
import type { HudSnapshot, MinimapStaticGeometry, WeaponId } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  minimap: MinimapStaticGeometry;
  touchEnabled: boolean;
  isFullscreen: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onToggleTouch: () => void;
  onToggleFullscreen: () => void;
  onSelectWeapon: (id: WeaponId) => void;
}

function getCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
  return dirs[Math.round(deg / 45) % 8];
}

interface HudQuickActionsProps {
  gamepadConnected: boolean;
  gamepadLabel: string;
  isFullscreen: boolean;
  muted: boolean;
  touchEnabled: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onToggleTouch: () => void;
  onToggleFullscreen: () => void;
}

const HudQuickActions = memo(function HudQuickActions({
  gamepadConnected,
  gamepadLabel,
  isFullscreen,
  muted,
  touchEnabled,
  onToggleMute,
  onPause,
  onRestart,
  onToggleTouch,
  onToggleFullscreen,
}: HudQuickActionsProps) {
  return (
    <div className="fixed safe-top-right flex items-center gap-1.5 pointer-events-auto">
      {gamepadConnected && (
        <div
          title={`Controle conectado: ${gamepadLabel}`}
          aria-label={`Controle conectado: ${gamepadLabel}`}
          className="h-10 px-2.5 flex items-center gap-1.5 border border-[#e09c38] text-[#111417] font-mono-tabular text-[10px] uppercase tracking-wider"
          style={{ backgroundColor: 'rgba(224,156,56,0.9)' }}
        >
          <Gamepad2 className="w-4 h-4" />
          <span className="hidden sm:inline">{gamepadLabel.split(' ')[0]}</span>
        </div>
      )}

      <button
        type="button"
        tabIndex={-1}
        aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleFullscreen();
        }}
        className="w-10 h-10 flex items-center justify-center border border-[rgba(255,255,255,0.16)] text-[#e6e9ec] hover:bg-[rgba(255,255,255,0.12)] transition-colors cursor-pointer"
        style={{ backgroundColor: 'rgba(14,18,22,0.72)' }}
      >
        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label={touchEnabled ? 'Ocultar controles touch' : 'Mostrar controles touch'}
        title="Controles Touch"
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleTouch();
        }}
        className="w-10 h-10 flex items-center justify-center border border-[rgba(255,255,255,0.16)] transition-colors cursor-pointer"
        style={{
          backgroundColor: touchEnabled ? 'rgba(214,145,45,0.88)' : 'rgba(14,18,22,0.72)',
          color: touchEnabled ? '#111417' : '#e6e9ec',
        }}
      >
        <Smartphone className="w-4 h-4" />
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
        title="Áudio [M]"
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleMute();
        }}
        className="w-10 h-10 flex items-center justify-center border border-[rgba(255,255,255,0.16)] text-[#e6e9ec] hover:bg-[rgba(255,255,255,0.12)] transition-colors cursor-pointer"
        style={{ backgroundColor: 'rgba(14,18,22,0.72)' }}
      >
        {muted ? <VolumeX className="w-4 h-4 text-[#e09c38]" /> : <Volume2 className="w-4 h-4" />}
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label="Reiniciar campo de provas"
        title="Reiniciar"
        onClick={(e) => {
          e.currentTarget.blur();
          onRestart();
        }}
        className="w-10 h-10 flex items-center justify-center border border-[rgba(255,255,255,0.16)] text-[#e6e9ec] hover:bg-[rgba(255,255,255,0.12)] transition-colors cursor-pointer"
        style={{ backgroundColor: 'rgba(14,18,22,0.72)' }}
      >
        <RotateCcw className="w-4 h-4" />
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label="Pausar"
        title="Pausar [P / Esc]"
        onClick={(e) => {
          e.currentTarget.blur();
          onPause();
        }}
        className="w-10 h-10 flex items-center justify-center border border-[rgba(255,255,255,0.16)] text-[#e6e9ec] hover:bg-[rgba(255,255,255,0.12)] transition-colors cursor-pointer"
        style={{ backgroundColor: 'rgba(14,18,22,0.72)' }}
      >
        <Pause className="w-4 h-4" />
      </button>
    </div>
  );
});

export function GameHud({
  hud,
  minimap,
  touchEnabled,
  isFullscreen,
  onToggleMute,
  onPause,
  onRestart,
  onToggleTouch,
  onToggleFullscreen,
  onSelectWeapon,
}: GameHudProps) {
  const accuracy = hud.shotsFired > 0 ? Math.round((hud.shotsHit / hud.shotsFired) * 100) : 0;
  const crosshairGap = Math.round(hud.aiming ? 4 : 8 + hud.spreadFactor * 5);

  // Minimap coordinate mapping (real geometry from levelData)
  const mapW = minimap.bounds.maxX - minimap.bounds.minX;
  const mapD = minimap.bounds.maxZ - minimap.bounds.minZ;
  const svgSize = 118;
  const toMapX = (wx: number) => ((wx - minimap.bounds.minX) / mapW) * svgSize;
  const toMapY = (wz: number) => ((wz - minimap.bounds.minZ) / mapD) * svgSize;
  const px = toMapX(hud.posX);
  const py = toMapY(hud.posZ);
  const coneRad = (hud.headingDeg * Math.PI) / 180;
  const dirX = Math.sin(coneRad);
  const dirY = -Math.cos(coneRad);

  const stanceLabel = hud.diving
    ? 'Dive'
    : hud.mantling
      ? 'Mantle'
      : hud.sliding
        ? 'Slide'
        : hud.stance === 'prone'
          ? hud.supine
            ? 'Supine'
            : 'Prone'
          : hud.stance === 'crouch'
            ? 'Agachado'
            : hud.sprinting
              ? 'Omni-Sprint'
              : 'Em pé';
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));

  const crosshairHex = crosshairColorToHex(hud.settings.crosshairColor);
  const isSniperScoped = hud.activeWeapon.id === 'l96-ghost' && hud.aiming;
  const vignetteOpacity = computeComfortVignetteOpacity(
    hud.settings.comfortVignette,
    hud.comfortMotionIntensity,
  );
  const showPersistentDot = hud.settings.persistentCenterDot && !isSniperScoped;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Anti-motion sickness peripheral comfort vignette (tunnel vision) */}
      {hud.settings.comfortVignette > 0 && !isSniperScoped && (
        <div
          data-testid="comfort-vignette"
          className="fixed inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            opacity: vignetteOpacity,
            background:
              'radial-gradient(ellipse at center, transparent 36%, rgba(6,8,10,0.82) 72%, rgba(4,5,7,0.98) 100%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* L96A1 Sniper Scope tactical overlay when fully ADS */}
      {isSniperScoped && (
        <div
          className="fixed inset-0 pointer-events-none flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at center, transparent 0%, transparent 28%, rgba(6,8,10,0.96) 36%, rgba(4,6,8,0.99) 100%)',
          }}
          aria-hidden="true"
        >
          <div className="relative w-[min(64vh,64vw)] h-[min(64vh,64vw)] rounded-full border-2 border-[rgba(255,255,255,0.22)]">
            <span className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[1px] bg-[rgba(240,242,244,0.68)]" />
            <span className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1px] bg-[rgba(240,242,244,0.68)]" />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#ff9b28]" />
          </div>
        </div>
      )}

      {/* Dynamic center crosshair */}
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      >
        <div className="relative w-16 h-16 flex items-center justify-center">
          {/* Center precision pip or high-contrast persistent anti-cinetose anchor dot */}
          {!isSniperScoped && (
            <div
              data-testid={showPersistentDot ? 'persistent-center-dot' : undefined}
              className={showPersistentDot ? 'w-1.5 h-1.5 rounded-full' : 'w-1 h-1 rounded-full'}
              style={{
                backgroundColor: hud.aiming ? '#ffae3b' : crosshairHex,
                boxShadow: showPersistentDot
                  ? '0 0 0 1.5px rgba(0,0,0,0.9), 0 0 6px rgba(0,0,0,0.65)'
                  : undefined,
              }}
            />
          )}
          {/* Crosshair arms (hidden tightness during ADS) */}
          {!hud.aiming && (
            <>
              <span
                className="absolute w-0.5 h-2.5"
                style={{
                  backgroundColor: crosshairHex,
                  transform: `translateY(-${crosshairGap}px)`,
                  boxShadow: '0 0 2px rgba(0,0,0,0.9)',
                }}
              />
              <span
                className="absolute w-0.5 h-2.5"
                style={{
                  backgroundColor: crosshairHex,
                  transform: `translateY(${crosshairGap}px)`,
                  boxShadow: '0 0 2px rgba(0,0,0,0.9)',
                }}
              />
              <span
                className="absolute h-0.5 w-2.5"
                style={{
                  backgroundColor: crosshairHex,
                  transform: `translateX(-${crosshairGap}px)`,
                  boxShadow: '0 0 2px rgba(0,0,0,0.9)',
                }}
              />
              <span
                className="absolute h-0.5 w-2.5"
                style={{
                  backgroundColor: crosshairHex,
                  transform: `translateX(${crosshairGap}px)`,
                  boxShadow: '0 0 2px rgba(0,0,0,0.9)',
                }}
              />
            </>
          )}

          {/* Hitmarker X confirmation */}
          {hud.settings.showHitmarker && hud.hitMarkerActive && (
            <svg width="28" height="28" viewBox="0 0 28 28" className="absolute">
              <path
                d="M6 6L11 11M22 6L17 11M6 22L11 17M22 22L17 17"
                stroke={hud.hitMarkerKill ? '#ef5a3c' : '#ffcf6e'}
                strokeWidth="2.4"
                strokeLinecap="square"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Reload progress bar under crosshair */}
      {hud.activeWeapon.reloading && (
        <div className="fixed left-1/2 top-[56%] -translate-x-1/2 w-28 pointer-events-none">
          <div className="h-1 bg-[rgba(14,17,20,0.72)] overflow-hidden">
            <div
              className="h-full bg-[#e09c38]"
              style={{ width: `${Math.round(hud.activeWeapon.reloadProgress * 100)}%` }}
            />
          </div>
          <p className="text-[10px] font-mono-tabular uppercase tracking-widest text-center text-[#f0f2f4] mt-1 hud-text-shadow">
            Recarregando
          </p>
        </div>
      )}

      {/* Subtle ledge mantle prompt when facing a climbable obstacle */}
      {!hud.activeWeapon.reloading && hud.canMantle && !hud.mantling && (
        <div className="fixed left-1/2 top-[58%] -translate-x-1/2 pointer-events-none">
          <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#f5c273] hud-text-shadow whitespace-nowrap">
            [Espaço] Subir
          </p>
        </div>
      )}

      {/* Top-Left: Compact tactical minimap + compass heading + live range hits */}
      <div className="fixed top-3 left-3 sm:top-4 sm:left-4 flex items-start gap-2.5">
        <div
          className="hidden sm:block border border-[rgba(255,255,255,0.14)]"
          style={{ backgroundColor: 'rgba(14,18,22,0.76)' }}
        >
          <svg
            width={svgSize}
            height={svgSize}
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            aria-label="Minimapa do campo de provas"
          >
            {/* Grid crosshairs */}
            <line
              x1={svgSize / 2}
              y1={0}
              x2={svgSize / 2}
              y2={svgSize}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
            <line
              x1={0}
              y1={svgSize / 2}
              x2={svgSize}
              y2={svgSize / 2}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
            {/* Geometry from levelData */}
            {minimap.rects.map((r, i) => (
              <rect
                key={i}
                x={toMapX(r.x - r.w / 2)}
                y={toMapY(r.z - r.d / 2)}
                width={(r.w / mapW) * svgSize}
                height={(r.d / mapD) * svgSize}
                fill={
                  r.kind === 'tower'
                    ? '#d6912d'
                    : r.kind === 'vehicle'
                      ? '#7a9362'
                      : r.kind === 'building'
                        ? 'rgba(148,159,168,0.68)'
                        : 'rgba(110,118,124,0.52)'
                }
              />
            ))}
            {/* Reactive targets */}
            {minimap.targets.map((t) => (
              <circle
                key={t.id}
                cx={toMapX(t.x)}
                cy={toMapY(t.z)}
                r={2.2}
                fill="#ef6c44"
              />
            ))}
            {/* Player facing vector & marker */}
            <line
              x1={px}
              y1={py}
              x2={px + dirX * 14}
              y2={py + dirY * 14}
              stroke="#f6c166"
              strokeWidth="1.6"
            />
            <circle cx={px} cy={py} r={3.2} fill="#f4f6f8" stroke="#0e1114" strokeWidth="1" />
          </svg>
        </div>

        <div className="hud-text-shadow pt-0.5">
          <div className="flex items-center gap-2 font-mono-tabular text-xs text-[#f0f2f4]">
            <span className="font-semibold text-[#e09c38]">
              {getCardinal(hud.headingDeg)} {Math.round(hud.headingDeg)}°
            </span>
            <span aria-hidden="true" className="text-[#9aa3ab]">·</span>
            <span>Alvos {hud.targetsCleared}</span>
            <span aria-hidden="true" className="text-[#9aa3ab]">·</span>
            <span>{accuracy}%</span>
          </div>
          {hud.activeChallenges && (
            <div className="mt-1.5">
              <span
                className="inline-block px-1.5 py-0.5 border border-[rgba(224,156,56,0.6)] text-[#e6b865] font-mono-tabular text-[9px] uppercase tracking-widest"
                style={{ backgroundColor: 'rgba(224,156,56,0.14)' }}
              >
                {hud.activeChallenges}
              </span>
            </div>
          )}
          <div className="hidden sm:flex items-center gap-2 font-mono-tabular text-[11px] text-[#c2cbd2] mt-1">
            <span>
              {hud.posX.toFixed(1)}, {hud.posZ.toFixed(1)}m
            </span>
            {hud.lastHitDistance > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#e6b865]">
                  {hud.lastHitZone} {hud.lastHitDistance}m
                </span>
              </>
            )}
          </div>
          {hud.settings.showTelemetry && (
            <div className="hidden md:flex items-center gap-2 font-mono-tabular text-[10px] text-[#9aa4ad] mt-0.5">
              <span>{hud.fps} FPS</span>
              <span aria-hidden="true">·</span>
              <span>{hud.drawCalls} DC</span>
              <span aria-hidden="true">·</span>
              <span title={`${hud.platform.renderer} — ${hud.platform.vendor}`}>
                {hud.platform.webgl2Supported ? 'WebGL2' : hud.platform.webgl1Supported ? 'WebGL1' : 'sem WebGL'} · {hud.platform.capability}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Top-Right: Compact clickable utility icon buttons */}
      <HudQuickActions
        gamepadConnected={hud.gamepadConnected}
        gamepadLabel={hud.gamepadLabel}
        isFullscreen={isFullscreen}
        muted={hud.muted}
        touchEnabled={touchEnabled}
        onToggleMute={onToggleMute}
        onPause={onPause}
        onRestart={onRestart}
        onToggleTouch={onToggleTouch}
        onToggleFullscreen={onToggleFullscreen}
      />

      {/* Bottom-Left: Vitality & stance (hidden on touch layout to clear thumbstick space) */}
      {!touchEnabled && (
        <div
          className="fixed bottom-4 left-4 px-3.5 py-2.5 border border-[rgba(255,255,255,0.14)] min-w-[158px]"
          style={{ backgroundColor: 'rgba(14,18,22,0.74)' }}
        >
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono-tabular text-[10px] uppercase tracking-widest text-[#9ea8b0]">
              Integridade
            </span>
            <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#d6912d]">
              {stanceLabel}
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="font-display text-3xl font-bold leading-none text-[#f0f2f4] font-mono-tabular">
              {Math.round(hud.hp)}
            </span>
            <span className="font-mono-tabular text-xs text-[#9ea8b0]">
              {hud.speedMs.toFixed(1)} m/s
            </span>
          </div>
          <div className="h-1 bg-[rgba(255,255,255,0.14)] mt-2 overflow-hidden">
            <div className="h-full bg-[#e09c38]" style={{ width: `${hpPct}%` }} />
          </div>
        </div>
      )}

      {/* Bottom-Right: Compact weapon slot selector + ammo counter (desktop layout) */}
      {!touchEnabled && (
        <div
          className="fixed bottom-3.5 right-3.5 px-3 py-2 border border-[rgba(255,255,255,0.14)] text-right pointer-events-auto"
          style={{ backgroundColor: 'rgba(14,18,22,0.78)' }}
        >
          <div className="flex items-center justify-end gap-1 mb-1">
            {hud.weapons.map((w) => {
              const active = w.id === hud.activeWeapon.id;
              const locked = hud.accountLevel < WEAPON_UNLOCK_LEVELS[w.id];
              return (
                <button
                  key={w.id}
                  type="button"
                  tabIndex={-1}
                  disabled={locked}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectWeapon(w.id);
                  }}
                  className={`px-1.5 py-0.5 text-[10px] font-mono-tabular border transition-colors whitespace-nowrap ${locked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  style={{
                    borderColor: active ? '#e09c38' : 'rgba(255,255,255,0.16)',
                    backgroundColor: active ? 'rgba(224,156,56,0.22)' : 'transparent',
                    color: active ? '#f5c273' : '#aeb7bf',
                  }}
                >
                  {w.slot} {locked ? '🔒' : ''} {w.shortName}
                </button>
              );
            })}
          </div>
          <div className="flex items-baseline justify-end gap-1.5">
            <span className="font-display text-3xl font-bold leading-none text-[#f4f6f8] font-mono-tabular">
              {hud.activeWeapon.ammoInMag}
            </span>
            <span className="font-mono-tabular text-xs text-[#9ea8b0]">
              / {hud.activeWeapon.reserveAmmo}
            </span>
          </div>
          <p className="font-mono-tabular text-[10px] text-[#aeb7bf] mt-0.5">
            {hud.activeWeapon.name} · {hud.activeWeapon.role}
          </p>
        </div>
      )}

      {/* Quick knife feedback */}
      {hud.meleeActive && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 px-3 py-1 border border-[rgba(224,156,56,0.55)] pointer-events-none" style={{ backgroundColor: 'rgba(14,18,22,0.82)' }}>
          <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[#f5c273] hud-text-shadow">FACA</p>
        </div>
      )}

      {/* Subtle top-center pointer-lock hint when not locked (desktop only) */}
      {!touchEnabled && !hud.pointerLocked && !hud.isSoftwareGl && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 pointer-events-none">
          <p className="font-mono-tabular text-[11px] text-[#e6e9ec] hud-text-shadow whitespace-nowrap">
            Clique na cena para travar o mouse ou arraste para mirar
          </p>
        </div>
      )}
    </div>
  );
}
