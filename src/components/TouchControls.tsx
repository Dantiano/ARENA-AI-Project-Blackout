import { memo, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Crosshair, RefreshCw, ArrowUp, ArrowDown, Repeat2 } from 'lucide-react';
import type { HudSnapshot, Stance } from '../game/types';
import type { HudLayout } from '../game/hudLayout';

interface TouchControlsProps {
  hud: HudSnapshot;
  layout: HudLayout;
  onMove: (x: number, z: number) => void;
  onSprint: (active: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onFire: (active: boolean) => void;
  onAds: (active: boolean) => void;
  onCrouch: (active: boolean) => void;
  onJump: () => void;
  onProne: () => void;
  onReload: () => void;
  onSwitchWeapon: () => void;
}

const STICK_RADIUS = 46;
const AUTO_SPRINT_THRESHOLD = 0.82;

export function TouchControls({
  hud,
  layout,
  onMove,
  onSprint,
  onLookDelta,
  onFire,
  onAds,
  onCrouch,
  onJump,
  onProne,
  onReload,
  onSwitchWeapon,
}: TouchControlsProps) {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickSprint, setStickSprint] = useState(false);
  const movePointerId = useRef<number | null>(null);
  const moveOrigin = useRef({ x: 0, y: 0 });
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });
  const moveCallbacks = useRef({ onMove, onSprint });
  moveCallbacks.current = { onMove, onSprint };

  const handleMoveDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== null) return;
    movePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Some WebViews throw NotFoundError on fast taps; the global up/leave
      // listeners below still release the stick, so capture is optional.
    }
    const rect = e.currentTarget.getBoundingClientRect();
    moveOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateStick(e.clientX, e.clientY);
  };

  const handleMoveMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handleMoveUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== e.pointerId) return;
    movePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setStickSprint(false);
    onMove(0, 0);
    onSprint(false);
  };

  // Fail-safe: if the pointer is released anywhere else on the page (capture
  // failed, finger slid off the stick), the movement state still resets.
  useEffect(() => {
    const release = () => {
      if (movePointerId.current === null) return;
      movePointerId.current = null;
      setKnobOffset({ x: 0, y: 0 });
      setStickSprint(false);
      moveCallbacks.current.onMove(0, 0);
      moveCallbacks.current.onSprint(false);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, []);

  const updateStick = (clientX: number, clientY: number) => {
    let dx = clientX - moveOrigin.current.x;
    let dy = clientY - moveOrigin.current.y;
    const rawDist = Math.hypot(dx, dy);
    const clampedDist = Math.min(rawDist, STICK_RADIUS);
    if (rawDist > STICK_RADIUS) {
      dx = (dx / rawDist) * STICK_RADIUS;
      dy = (dy / rawDist) * STICK_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });
    const norm = clampedDist / STICK_RADIUS;
    const isAutoOmniSprint = hud.settings.touchAutoSprint && norm >= AUTO_SPRINT_THRESHOLD;
    setStickSprint(isAutoOmniSprint);
    onSprint(isAutoOmniSprint);
    // Up on screen (negative dy) = forward (+Z)
    onMove(dx / STICK_RADIUS, -dy / STICK_RADIUS);
  };

  const handleLookDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    lookPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    lookLast.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
    onLookDelta(dx, dy);
  };

  const handleLookUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  const stanceBadge = hud.diving
    ? 'Dive'
    : hud.sliding
      ? 'Slide'
      : hud.stance === 'prone'
        ? hud.supine
          ? 'Supine'
          : 'Prone'
        : hud.sprinting
          ? 'Omni'
          : '';

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none select-none"
      style={{ opacity: hud.settings.touchOpacity }}
    >
      {/* Right-half multi-touch drag-to-look surface */}
      <div
        data-testid="touch-look-pad"
        className="fixed top-16 right-0 bottom-0 left-1/2 pointer-events-auto touch-surface"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
      />

      {/* Compact top-left ammo & active stance readout clearing minimap on landscape & thumbstick below */}
      <div
        className="fixed safe-top-left mt-11 sm:mt-[128px] px-2.5 py-1 border border-[rgba(255,255,255,0.16)] flex items-baseline gap-1.5 font-mono-tabular"
        style={{ backgroundColor: 'rgba(14,18,22,0.82)' }}
      >
        <span className="text-[10px] text-[#e09c38] font-semibold">
          {hud.activeWeapon.shortName}
        </span>
        <span className="text-base font-bold text-[#f4f6f8] leading-none">
          {hud.activeWeapon.ammoInMag}
        </span>
        <span className="text-[11px] text-[#9ea8b0]">/{hud.activeWeapon.reserveAmmo}</span>
        {stanceBadge && (
          <span className="ml-1 text-[9px] uppercase tracking-wider text-[#f5c273]">
            {stanceBadge}
          </span>
        )}
      </div>

      {/* Left Virtual 360° Omni-Movement Thumbstick (push > 82% for auto Omni-Sprint) */}
      <div
        data-testid="touch-move-stick"
        aria-label="Analógico virtual 360 graus"
        className="fixed z-20 w-32 h-32 rounded-full border-2 flex items-center justify-center pointer-events-auto touch-surface transition-colors"
        style={{
          left: `${layout.stick.x}%`,
          top: `${layout.stick.y}%`,
          transform: `translate(-50%, -50%) scale(${layout.stick.scale})`,
          opacity: layout.stick.opacity,
          borderColor: stickSprint ? '#e09c38' : 'rgba(255,255,255,0.28)',
          backgroundColor: stickSprint ? 'rgba(224,156,56,0.12)' : 'rgba(14,18,22,0.45)',
        }}
        onPointerDown={handleMoveDown}
        onPointerMove={handleMoveMove}
        onPointerUp={handleMoveUp}
        onPointerCancel={handleMoveUp}
      >
        {/* Outer omni-sprint lock indicator tick */}
        <div
          className="absolute -top-4 font-mono-tabular text-[9px] uppercase tracking-widest hud-text-shadow"
          style={{ color: stickSprint ? '#f5c273' : 'rgba(230,233,236,0.55)' }}
        >
          {stickSprint ? 'Omni-Sprint' : 'Mover'}
        </div>
        <div
          className="w-12 h-12 rounded-full border border-[#e09c38]"
          style={{
            backgroundColor: stickSprint ? 'rgba(224,156,56,0.72)' : 'rgba(224,156,56,0.42)',
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Action Cluster (safe-area aware, >= 44px touch targets) */}
      <TouchActionCluster
        layout={layout}
        stance={hud.stance}
        sliding={hud.sliding}
        diving={hud.diving}
        supine={hud.supine}
        onAds={onAds}
        onCrouch={onCrouch}
        onFire={onFire}
        onJump={onJump}
        onProne={onProne}
        onReload={onReload}
        onSwitchWeapon={onSwitchWeapon}
      />
    </div>
  );
}

interface TouchActionClusterProps {
  layout: HudLayout;
  stance: Stance;
  sliding: boolean;
  diving: boolean;
  supine: boolean;
  onAds: (active: boolean) => void;
  onCrouch: (active: boolean) => void;
  onFire: (active: boolean) => void;
  onJump: () => void;
  onProne: () => void;
  onReload: () => void;
  onSwitchWeapon: () => void;
}

const TouchActionCluster = memo(function TouchActionCluster({
  layout,
  stance,
  sliding,
  diving,
  supine,
  onAds,
  onCrouch,
  onFire,
  onJump,
  onProne,
  onReload,
  onSwitchWeapon,
}: TouchActionClusterProps) {
  const [adsActive, setAdsActive] = useState(false);
  const [crouchHeldVisual, setCrouchHeldVisual] = useState(false);
  const crouchPointerId = useRef<number | null>(null);

  useEffect(() => () => {
    if (crouchPointerId.current !== null) {
      crouchPointerId.current = null;
      onCrouch(false);
    }
  }, [onCrouch]);

  const handleCrouchDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (crouchPointerId.current !== null) return;
    crouchPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setCrouchHeldVisual(true);
    onCrouch(true);
  };

  const handleCrouchUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (crouchPointerId.current !== e.pointerId) return;
    crouchPointerId.current = null;
    setCrouchHeldVisual(false);
    onCrouch(false);
  };

  const proneActive = stance === 'prone' || diving;

  const buttonStyle = (id: 'fire' | 'ads' | 'jump' | 'crouch' | 'prone' | 'reload' | 'switch') => ({
    left: `${layout[id].x}%`,
    top: `${layout[id].y}%`,
    transform: `translate(-50%, -50%) scale(${layout[id].scale})`,
    opacity: layout[id].opacity,
  });
  const fixedButton =
    'fixed z-20 rounded-full border flex items-center justify-center pointer-events-auto touch-surface active:scale-95';

  return (
    <>
      <button
        type="button"
        aria-label="Deitar ou mergulhar"
        onPointerDown={(e) => {
          e.preventDefault();
          onProne();
        }}
        className={`${fixedButton} h-11 px-3 text-[10px] font-mono-tabular uppercase tracking-wider active:bg-[rgba(224,156,56,0.65)]`}
        style={{
          ...buttonStyle('prone'),
          borderColor: proneActive ? '#e09c38' : 'rgba(255,255,255,0.28)',
          backgroundColor: proneActive ? 'rgba(224,156,56,0.85)' : 'rgba(14,18,22,0.72)',
          color: proneActive ? '#111417' : '#e6e9ec',
        }}
      >
        {diving ? 'Dive' : stance === 'prone' && supine ? 'Supine' : 'Deitar'}
      </button>
      <button
        type="button"
        aria-label="Trocar arma"
        onPointerDown={(e) => {
          e.preventDefault();
          onSwitchWeapon();
        }}
        className={`${fixedButton} w-11 h-11 border-[rgba(255,255,255,0.28)] text-[#e6e9ec] active:bg-[rgba(224,156,56,0.65)]`}
        style={{ ...buttonStyle('switch'), backgroundColor: 'rgba(14,18,22,0.72)' }}
      >
        <Repeat2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Recarregar arma"
        onPointerDown={(e) => {
          e.preventDefault();
          onReload();
        }}
        className={`${fixedButton} w-11 h-11 border-[rgba(255,255,255,0.28)] text-[#e6e9ec] active:bg-[rgba(224,156,56,0.65)]`}
        style={{ ...buttonStyle('reload'), backgroundColor: 'rgba(14,18,22,0.72)' }}
      >
        <RefreshCw className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Mirar"
        onPointerDown={(e) => {
          e.preventDefault();
          const next = !adsActive;
          setAdsActive(next);
          onAds(next);
        }}
        className={fixedButton}
        style={{
          ...buttonStyle('ads'),
          borderColor: adsActive ? '#e09c38' : 'rgba(255,255,255,0.28)',
          backgroundColor: adsActive ? 'rgba(224,156,56,0.85)' : 'rgba(14,18,22,0.72)',
          color: adsActive ? '#111417' : '#e6e9ec',
        }}
      >
        <Crosshair className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Agachar, deslizar ou segurar para mergulhar"
        onPointerDown={handleCrouchDown}
        onPointerUp={handleCrouchUp}
        onPointerCancel={handleCrouchUp}
        className={fixedButton}
        style={{
          ...buttonStyle('crouch'),
          borderColor: crouchHeldVisual || sliding ? '#e09c38' : 'rgba(255,255,255,0.28)',
          backgroundColor:
            crouchHeldVisual || sliding ? 'rgba(224,156,56,0.85)' : 'rgba(14,18,22,0.72)',
          color: crouchHeldVisual || sliding ? '#111417' : '#e6e9ec',
        }}
      >
        <ArrowDown className="w-5 h-5" />
      </button>
      <button
        type="button"
        aria-label="Pular ou escalar"
        onPointerDown={(e) => {
          e.preventDefault();
          onJump();
        }}
        className={`${fixedButton} border-[rgba(255,255,255,0.28)] text-[#e6e9ec] active:bg-[rgba(224,156,56,0.65)]`}
        style={{ ...buttonStyle('jump'), backgroundColor: 'rgba(14,18,22,0.72)' }}
      >
        <ArrowUp className="w-5 h-5" />
      </button>
      <button
        type="button"
        aria-label="Atirar"
        className="fixed w-16 h-16 rounded-full border-2 border-[#e09c38] flex items-center justify-center pointer-events-auto text-xs font-semibold uppercase tracking-wider text-[#111417] active:scale-95 touch-surface"
        style={{ ...buttonStyle('fire'), backgroundColor: 'rgba(224,156,56,0.9)' }}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          onFire(true);
        }}
        onPointerUp={() => onFire(false)}
        onPointerCancel={() => onFire(false)}
      >
        Atirar
      </button>
    </>
  );
});
