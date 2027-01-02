/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { GunsmithScreen } from './components/GunsmithScreen';
import { TouchControls } from './components/TouchControls';
import { HudLayoutEditor } from './components/HudLayoutEditor';
import { MultiplayerLobby } from './components/MultiplayerLobby';
import { loadHudLayout, saveHudLayout, type HudLayout } from './game/hudLayout';
import type { FpsEngine } from './game/FpsEngine';
import { getMinimapBySectorName } from './game/levelDataPool';
import type { GameSettings, HudSnapshot, WeaponId } from './game/types';

const OperatorApprovalScreen = lazy(() =>
  import('./components/OperatorApprovalScreen').then((module) => ({
    default: module.OperatorApprovalScreen,
  })),
);

function getAssetReviewMode(): 'operator' | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('review') === 'operator' ? 'operator' : null;
}

function shouldEnableTouchByDefault(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return coarse || window.innerWidth < 900;
}

export default function App() {
  const assetReviewMode = getAssetReviewMode();

  if (assetReviewMode === 'operator') {
    return (
      <Suspense
        fallback={
          <div className="grid h-full w-full place-items-center bg-[#0e1114] text-sm text-white/65">
            Carregando inspeção do operador...
          </div>
        }
      >
        <OperatorApprovalScreen />
      </Suspense>
    );
  }

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FpsEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [touchEnabled, setTouchEnabled] = useState<boolean>(shouldEnableTouchByDefault);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [gunsmithWeapon, setGunsmithWeapon] = useState<WeaponId | null>(null);
  const [hudLayout, setHudLayout] = useState<HudLayout>(() => loadHudLayout());
  const [hudLayoutDraft, setHudLayoutDraft] = useState<HudLayout | null>(null);
  const [multiplayerLobbyOpen, setMultiplayerLobbyOpen] = useState(false);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    let cancelled = false;
    let loadedEngine: FpsEngine | null = null;

    void (async () => {
      const { FpsEngine } = await import('./game/FpsEngine');
      if (cancelled || mountEl !== mountRef.current) return;

      const params = new URLSearchParams(window.location.search);
      const autostart = params.get('autostart') === '1';
      loadedEngine = new FpsEngine(
        mountEl,
        {
          onHudUpdate: (snapshot) => setHud(snapshot),
          onContextLost: () => setContextLost(true),
          onContextRestored: () => setContextLost(false),
        },
        autostart,
      );
      engineRef.current = loadedEngine;
    })();

    const onResize = () => {
      if (window.innerWidth < 900) {
        setTouchEnabled(true);
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      loadedEngine?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has('map') || url.searchParams.has('mode') || url.searchParams.has('autostart')) {
      url.searchParams.delete('map');
      url.searchParams.delete('mode');
      url.searchParams.delete('autostart');
      window.location.replace(url);
      return;
    }
    engineRef.current?.startGame();
  }, []);
  const handleOpenGunsmith = useCallback((weaponId: WeaponId) => setGunsmithWeapon(weaponId), []);
  const handleCloseGunsmith = useCallback(() => setGunsmithWeapon(null), []);
  const handleOpenHudEditor = useCallback(() => setHudLayoutDraft(hudLayout), [hudLayout]);
  const handleSaveHudLayout = useCallback(() => {
    if (hudLayoutDraft) {
      saveHudLayout(hudLayoutDraft);
      setHudLayout(hudLayoutDraft);
    }
    setHudLayoutDraft(null);
  }, [hudLayoutDraft]);
  const handleCancelHudLayout = useCallback(() => setHudLayoutDraft(null), []);
  const handleMultiplayer = useCallback(() => setMultiplayerLobbyOpen(true), []);
  const handleSelectMultiplayerMap = useCallback((mapId: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('map', mapId);
    url.searchParams.set('mode', 'multiplayer');
    url.searchParams.set('autostart', '1');
    window.location.replace(url);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') !== 'multiplayer') return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const websocket = new WebSocket(`${proto}//${window.location.hostname}:3001`);
    return () => websocket.close();
  }, []);
  const handlePause = useCallback(() => engineRef.current?.pauseGame(), []);
  const handleResume = useCallback(() => engineRef.current?.resumeGame(), []);
  const handleRestart = useCallback(() => engineRef.current?.restartGame(), []);
  const handleReturnTitle = useCallback(() => engineRef.current?.returnToTitle(), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleUpdateSettings = useCallback((partial: Partial<GameSettings>) => {
    engineRef.current?.updateSettings(partial);
  }, []);
  const handleResetSettings = useCallback(() => {
    engineRef.current?.resetSettings();
  }, []);
  const handleToggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);
  const handleSelectWeapon = useCallback((id: WeaponId) => engineRef.current?.selectWeapon(id), []);
  const handleToggleTouch = useCallback(() => setTouchEnabled((prev) => !prev), []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcut [T] to toggle touch overlay on desktop for testing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyT' && !e.repeat) {
        setTouchEnabled((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e1114]">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        data-testid="fps-viewport"
        className="w-full h-full"
        aria-label="Viewport 3D em primeira pessoa"
      />

      {contextLost && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-6 text-center"
          style={{ backgroundColor: 'rgba(14,17,20,0.94)' }}
        >
          <div>
            <h2 className="font-display text-3xl font-bold text-[#f0f2f4]">
              Contexto WebGL perdido
            </h2>
            <p className="text-sm text-[#aeb7bf] mt-2 mb-5">
              O navegador suspendeu o renderizador 3D. Recarregue a página para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-sm font-semibold uppercase tracking-wider text-[#111417] bg-[#e09c38]"
            >
              Recarregar
            </button>
          </div>
        </div>
      )}

      {hud?.phase === 'title' && (
        <>
          <TitleScreen onStart={handleStart} onMultiplayer={handleMultiplayer} />
          {multiplayerLobbyOpen && (
            <MultiplayerLobby
              onSelect={handleSelectMultiplayerMap}
              onBack={() => setMultiplayerLobbyOpen(false)}
            />
          )}
          <button
            type="button"
            onClick={() => handleOpenGunsmith('mk18-blackout')}
            className="fixed bottom-6 right-6 z-30 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#e0e5ea] bg-[rgba(14,20,24,0.85)] border border-[rgba(224,156,56,0.4)] hover:bg-[rgba(224,156,56,0.12)] transition-colors cursor-pointer"
            style={{ clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))' }}
          >
            Gunsmith
          </button>
        </>
      )}

      {gunsmithWeapon && (
        <GunsmithScreen
          weaponId={gunsmithWeapon}
          onConfirm={(weaponId, loadout) => {
            engineRef.current?.applyLoadout(weaponId, loadout);
            handleCloseGunsmith();
          }}
          onBack={() => handleCloseGunsmith()}
        />
      )}

      {hud?.phase === 'playing' && (
        <>
          <GameHud
            hud={hud}
            minimap={getMinimapBySectorName(hud.sectorName)}
            touchEnabled={touchEnabled}
            isFullscreen={isFullscreen}
            onToggleMute={handleToggleMute}
            onPause={handlePause}
            onRestart={handleRestart}
            onToggleTouch={handleToggleTouch}
            onToggleFullscreen={handleToggleFullscreen}
            onSelectWeapon={handleSelectWeapon}
          />
          {touchEnabled && (
            <TouchControls
              hud={hud}
              layout={hudLayout}
              onMove={(x, z) => engineRef.current?.setTouchMove(x, z)}
              onSprint={(active) => engineRef.current?.setTouchSprint(active)}
              onLookDelta={(dx, dy) => engineRef.current?.addTouchLook(dx, dy)}
              onFire={(active) => engineRef.current?.setTouchFire(active)}
              onAds={(active) => engineRef.current?.setTouchAds(active)}
              onCrouch={(active) => engineRef.current?.setTouchCrouch(active)}
              onJump={() => engineRef.current?.triggerTouchJump()}
              onProne={() => engineRef.current?.triggerTouchProne()}
              onReload={() => engineRef.current?.triggerReload()}
              onSwitchWeapon={() => engineRef.current?.cycleWeapon()}
            />
          )}
        </>
      )}

      {hud?.phase === 'paused' && (
        <PauseModal
          hud={hud}
          touchEnabled={touchEnabled}
          isFullscreen={isFullscreen}
          onResume={handleResume}
          onRestart={handleRestart}
          onReturnTitle={handleReturnTitle}
          onToggleMute={handleToggleMute}
          onToggleTouch={handleToggleTouch}
          onToggleFullscreen={handleToggleFullscreen}
          onOpenHudEditor={handleOpenHudEditor}
          onUpdateSettings={handleUpdateSettings}
          onResetSettings={handleResetSettings}
        />
      )}

      {hudLayoutDraft && (
        <HudLayoutEditor
          layout={hudLayoutDraft}
          onChange={setHudLayoutDraft}
          onSave={handleSaveHudLayout}
          onCancel={handleCancelHudLayout}
        />
      )}
    </main>
  );
}
