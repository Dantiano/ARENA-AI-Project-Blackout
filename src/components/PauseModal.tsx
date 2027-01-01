import { useState } from 'react';
import {
  Sliders,
  Eye,
  Monitor,
  Volume2,
  Gamepad2,
  Image as ImageIcon,
  RotateCcw,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import {
  COMFORT_PRESETS,
  CONCEPT_REFERENCES,
  crosshairColorToHex,
  getActiveComfortPreset,
  type ComfortPresetId,
  type ConceptReferenceItem,
} from '../game/settings';
import type {
  CrosshairColor,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
} from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  touchEnabled: boolean;
  isFullscreen: boolean;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => void;
  onToggleTouch: () => void;
  onToggleFullscreen: () => void;
  onOpenHudEditor: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetSettings: () => void;
}

type OptionsTab = 'general' | 'comfort' | 'graphics' | 'audio' | 'controls' | 'references';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ToggleRow({
  label,
  hint,
  enabled,
  onToggle,
}: {
  label: string;
  hint?: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 border-b border-[rgba(255,255,255,0.06)] last:border-b-0">
      <div className="min-w-0">
        <p className="font-mono-tabular text-xs text-[#d6dde3] leading-snug">{label}</p>
        {hint && <p className="font-mono-tabular text-[10px] text-[#8d97a0] leading-tight">{hint}</p>}
      </div>
      <button
        type="button"
        onClick={onToggle}
        className="shrink-0 px-2.5 py-1 border font-mono-tabular text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
        style={{
          borderColor: enabled ? '#e09c38' : 'rgba(255,255,255,0.2)',
          backgroundColor: enabled ? 'rgba(224,156,56,0.22)' : 'transparent',
          color: enabled ? '#f5c273' : '#aeb7bf',
        }}
      >
        {enabled ? 'Ativado' : 'Desativado'}
      </button>
    </div>
  );
}

const CROSSHAIR_OPTIONS: Array<{ id: CrosshairColor; label: string }> = [
  { id: 'white', label: 'Branco' },
  { id: 'amber', label: 'Âmbar' },
  { id: 'green', label: 'Verde' },
  { id: 'cyan', label: 'Ciano' },
];

const QUALITY_OPTIONS: Array<{ id: GraphicsQuality; label: string; desc: string }> = [
  { id: 'low', label: 'Baixa', desc: 'Sem sombras · foco em FPS' },
  { id: 'medium', label: 'Média', desc: 'Sombras equilibradas' },
  { id: 'high', label: 'Alta', desc: 'Nitidez máxima & sombras' },
  { id: 'ultra', label: 'Ultra', desc: 'Sombras 2K · anisotropia 16x' },
];

const COMFORT_PRESET_META: Array<{ id: ComfortPresetId; label: string; desc: string }> = [
  { id: 'default', label: 'Padrão', desc: 'Efeitos e câmera originais' },
  { id: 'comfort', label: 'Conforto', desc: 'Reduz oscilação + ponto central' },
  { id: 'max', label: 'Anti-Cinetose Máx.', desc: 'Horizonte fixo, zero tremor e vinheta' },
];

const TABS: Array<{ id: OptionsTab; label: string; Icon: typeof Sliders }> = [
  { id: 'general', label: 'Geral', Icon: Sliders },
  { id: 'comfort', label: 'Conforto', Icon: Eye },
  { id: 'graphics', label: 'Gráficos', Icon: Monitor },
  { id: 'audio', label: 'Áudio', Icon: Volume2 },
  { id: 'controls', label: 'Controles', Icon: Gamepad2 },
  { id: 'references', label: 'Referências', Icon: ImageIcon },
];

export function PauseModal({
  hud,
  touchEnabled,
  isFullscreen,
  onResume,
  onRestart,
  onReturnTitle,
  onToggleMute,
  onToggleTouch,
  onToggleFullscreen,
  onOpenHudEditor,
  onUpdateSettings,
  onResetSettings,
}: PauseModalProps) {
  const [activeTab, setActiveTab] = useState<OptionsTab>('general');
  const [zoomedRef, setZoomedRef] = useState<ConceptReferenceItem | null>(null);

  const accuracy = hud.shotsFired > 0 ? Math.round((hud.shotsHit / hud.shotsFired) * 100) : 0;
  const s = hud.settings;
  const volumePct = hud.muted ? 0 : Math.round(s.masterVolume * 100);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(9,12,15,0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div
        className="w-full max-w-3xl max-h-[94vh] flex flex-col border border-[rgba(255,255,255,0.16)]"
        style={{ backgroundColor: 'rgba(16,20,24,0.97)' }}
      >
        {/* Header + compact stats */}
        <div className="px-4 sm:px-6 pt-3.5 sm:pt-5 pb-3 border-b border-[rgba(255,255,255,0.1)] flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#d6912d]">
              Opções · Todas as Plataformas
            </p>
            <h2
              id="pause-title"
              className="font-display text-2xl sm:text-3xl font-bold text-[#f0f2f4] leading-none mt-0.5"
            >
              Project Blackout
            </h2>
          </div>

          <div className="flex items-center gap-4 font-mono-tabular text-right">
            <div>
              <p className="text-[9px] uppercase tracking-wider text-[#9ea8b0]">Alvos</p>
              <p className="text-base sm:text-lg font-semibold text-[#f0f2f4] leading-tight">
                {hud.targetsCleared}
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-[#9ea8b0]">Precisão</p>
              <p className="text-base sm:text-lg font-semibold text-[#f0f2f4] leading-tight">
                {accuracy}%
              </p>
            </div>
            <div className="hidden sm:block">
              <p className="text-[9px] uppercase tracking-wider text-[#9ea8b0]">Tempo</p>
              <p className="text-base sm:text-lg font-semibold text-[#f0f2f4] leading-tight">
                {formatTime(hud.elapsedSec)}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation tabs */}
        <div
          className="flex items-center overflow-x-auto border-b border-[rgba(255,255,255,0.1)] px-2 sm:px-4 shrink-0"
          role="tablist"
          aria-label="Categorias de opções"
        >
          {TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`options-tab-${id}`}
                onClick={() => setActiveTab(id)}
                className="flex items-center gap-1.5 px-3 py-2.5 text-[11px] font-mono-tabular uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors cursor-pointer"
                style={{
                  borderColor: active ? '#e09c38' : 'transparent',
                  color: active ? '#f5c273' : '#9aa4ad',
                  backgroundColor: active ? 'rgba(224,156,56,0.08)' : 'transparent',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable tab content */}
        <div className="px-4 sm:px-6 py-4 overflow-y-auto flex-1 min-h-0">
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div>
                <ToggleRow
                  label="Auto-Mantle (escalada automática)"
                  hint="Escala obstáculos baixos ao se aproximar em corrida ou salto"
                  enabled={s.autoMantle}
                  onToggle={() => onUpdateSettings({ autoMantle: !s.autoMantle })}
                />
                <ToggleRow
                  label="Omni-Sprint Assist (corrida 360°)"
                  hint="Corrida tática contínua em qualquer direção sem segurar Shift/L3"
                  enabled={s.sprintAssist}
                  onToggle={() => onUpdateSettings({ sprintAssist: !s.sprintAssist })}
                />
                <ToggleRow
                  label="Indicador de impacto (Hitmarker)"
                  hint="Mostra confirmação em X ao acertar ou derrubar alvos"
                  enabled={s.showHitmarker}
                  onToggle={() => onUpdateSettings({ showHitmarker: !s.showHitmarker })}
                />
              </div>

              <div>
                <p className="font-mono-tabular text-xs text-[#d6dde3] mb-2">Cor da mira</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CROSSHAIR_OPTIONS.map((opt) => {
                    const selected = s.crosshairColor === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ crosshairColor: opt.id })}
                        className="flex items-center justify-center gap-2 py-2 px-2.5 border font-mono-tabular text-[11px] transition-colors cursor-pointer"
                        style={{
                          borderColor: selected ? '#e09c38' : 'rgba(255,255,255,0.16)',
                          backgroundColor: selected ? 'rgba(224,156,56,0.18)' : 'transparent',
                          color: selected ? '#f5c273' : '#b8c1c9',
                        }}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block border border-[rgba(0,0,0,0.4)]"
                          style={{ backgroundColor: crosshairColorToHex(opt.id) }}
                        />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-[rgba(255,255,255,0.08)] flex items-center justify-between">
                <p className="font-mono-tabular text-[11px] text-[#8d97a0]">
                  Arsenal ativo: 5 armas ([1] MK18 · [2] CORP-9 · [3] MP5 · [4] M870 · [5] L96)
                </p>
                <button
                  type="button"
                  onClick={onResetSettings}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 border border-[rgba(255,255,255,0.18)] font-mono-tabular text-[10px] uppercase tracking-wider text-[#c8d0d8] hover:bg-[rgba(255,255,255,0.08)] cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restaurar Padrão
                </button>
              </div>
            </div>
          )}

          {activeTab === 'comfort' && (() => {
            const activePreset = getActiveComfortPreset(s);
            return (
              <div className="space-y-4">
                <div>
                  <p className="font-mono-tabular text-xs text-[#d6dde3] mb-1">
                    Perfis rápidos anti-cinetose
                  </p>
                  <p className="font-mono-tabular text-[10px] text-[#8d97a0] mb-2">
                    Ajusta oscilação, inclinação, tremor, FOV dinâmico, vinheta periférica e âncora visual em um clique.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {COMFORT_PRESET_META.map((preset) => {
                      const selected = activePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`comfort-preset-${preset.id}`}
                          onClick={() => onUpdateSettings({ ...COMFORT_PRESETS[preset.id] })}
                          className="p-2.5 border text-left transition-colors cursor-pointer"
                          style={{
                            borderColor: selected ? '#e09c38' : 'rgba(255,255,255,0.16)',
                            backgroundColor: selected ? 'rgba(224,156,56,0.18)' : 'transparent',
                          }}
                        >
                          <p
                            className="font-mono-tabular text-xs font-semibold"
                            style={{ color: selected ? '#f5c273' : '#e6e9ec' }}
                          >
                            {preset.label}
                          </p>
                          <p className="font-mono-tabular text-[10px] text-[#9aa4ad] mt-0.5 leading-tight">
                            {preset.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <div className="flex items-center justify-between mb-1 font-mono-tabular text-xs">
                      <label htmlFor="comfort-bob-slider" className="text-[#d6dde3]">
                        Head Bob (balanço ao andar)
                      </label>
                      <span className="text-[#e09c38]">{Math.round(s.cameraBobScale * 100)}%</span>
                    </div>
                    <input
                      id="comfort-bob-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(s.cameraBobScale * 100)}
                      onChange={(e) => onUpdateSettings({ cameraBobScale: Number(e.target.value) / 100 })}
                      className="w-full accent-[#e09c38] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1 font-mono-tabular text-xs">
                      <label htmlFor="comfort-roll-slider" className="text-[#d6dde3]">
                        Inclinação lateral / Roll
                      </label>
                      <span className="text-[#e09c38]">{Math.round(s.cameraRollScale * 100)}%</span>
                    </div>
                    <input
                      id="comfort-roll-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(s.cameraRollScale * 100)}
                      onChange={(e) => onUpdateSettings({ cameraRollScale: Number(e.target.value) / 100 })}
                      className="w-full accent-[#e09c38] cursor-pointer"
                    />
                    <p className="font-mono-tabular text-[10px] text-[#8d97a0] mt-0.5">
                      0% mantém o horizonte nivelado em strafe, slide e dive.
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1 font-mono-tabular text-xs">
                      <label htmlFor="comfort-shake-slider" className="text-[#d6dde3]">
                        Tremor de câmera (recuo/impacto)
                      </label>
                      <span className="text-[#e09c38]">{Math.round(s.cameraShakeScale * 100)}%</span>
                    </div>
                    <input
                      id="comfort-shake-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(s.cameraShakeScale * 100)}
                      onChange={(e) => onUpdateSettings({ cameraShakeScale: Number(e.target.value) / 100 })}
                      className="w-full accent-[#e09c38] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1 font-mono-tabular text-xs">
                      <label htmlFor="comfort-vignette-slider" className="text-[#d6dde3]">
                        Vinheta periférica de conforto
                      </label>
                      <span className="text-[#e09c38]">{Math.round(s.comfortVignette * 100)}%</span>
                    </div>
                    <input
                      id="comfort-vignette-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(s.comfortVignette * 100)}
                      onChange={(e) => onUpdateSettings({ comfortVignette: Number(e.target.value) / 100 })}
                      className="w-full accent-[#e09c38] cursor-pointer"
                    />
                    <p className="font-mono-tabular text-[10px] text-[#8d97a0] mt-0.5">
                      Escurece bordas durante corrida, slide, dive e giros rápidos.
                    </p>
                  </div>
                </div>

                <div className="pt-1">
                  <ToggleRow
                    label="FOV Dinâmico (corrida, slide, dive e disparos)"
                    hint="Desative para manter o campo de visão fixo fora da mira (ADS)"
                    enabled={s.dynamicFovEnabled}
                    onToggle={() => onUpdateSettings({ dynamicFovEnabled: !s.dynamicFovEnabled })}
                  />
                  <ToggleRow
                    label="Ponto central fixo (âncora visual)"
                    hint="Mantém um ponto de alto contraste estável no centro da tela"
                    enabled={s.persistentCenterDot}
                    onToggle={() => onUpdateSettings({ persistentCenterDot: !s.persistentCenterDot })}
                  />
                  <ToggleRow
                    label="Reduzir balanço da arma (ViewModel)"
                    hint="Suaviza a respiração e a inércia visual da arma em tela"
                    enabled={s.reduceWeaponSway}
                    onToggle={() => onUpdateSettings({ reduceWeaponSway: !s.reduceWeaponSway })}
                  />
                </div>
              </div>
            );
          })()}

          {activeTab === 'graphics' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5 font-mono-tabular text-xs">
                  <label htmlFor="fov-slider" className="text-[#d6dde3]">
                    Campo de visão (FOV)
                  </label>
                  <span className="text-[#e09c38]">{s.fov}°</span>
                </div>
                <input
                  id="fov-slider"
                  type="range"
                  min={65}
                  max={105}
                  step={1}
                  value={s.fov}
                  onChange={(e) => onUpdateSettings({ fov: Number(e.target.value) })}
                  className="w-full accent-[#e09c38] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5 font-mono-tabular text-xs">
                  <label htmlFor="vm-fov-slider" className="text-[#d6dde3]">
                    Ajuste FOV da arma (ViewModel)
                  </label>
                  <span className="text-[#e09c38]">
                    {s.vmFovOffset > 0 ? `+${s.vmFovOffset}` : s.vmFovOffset}°
                  </span>
                </div>
                <input
                  id="vm-fov-slider"
                  type="range"
                  min={-8}
                  max={8}
                  step={1}
                  value={s.vmFovOffset}
                  onChange={(e) => onUpdateSettings({ vmFovOffset: Number(e.target.value) })}
                  className="w-full accent-[#e09c38] cursor-pointer"
                />
              </div>

              <div>
                <p className="font-mono-tabular text-xs text-[#d6dde3] mb-2">Qualidade gráfica</p>
                <div className="grid grid-cols-3 gap-2">
                  {QUALITY_OPTIONS.map((q) => {
                    const selected = s.graphicsQuality === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => onUpdateSettings({ graphicsQuality: q.id })}
                        className="p-2.5 border text-left transition-colors cursor-pointer"
                        style={{
                          borderColor: selected ? '#e09c38' : 'rgba(255,255,255,0.16)',
                          backgroundColor: selected ? 'rgba(224,156,56,0.18)' : 'transparent',
                        }}
                      >
                        <p
                          className="font-mono-tabular text-xs font-semibold"
                          style={{ color: selected ? '#f5c273' : '#e6e9ec' }}
                        >
                          {q.label}
                        </p>
                        <p className="font-mono-tabular text-[10px] text-[#9aa4ad] mt-0.5 leading-tight">
                          {q.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between gap-3 py-2">
                  <p className="font-mono-tabular text-xs text-[#d6dde3]">Brilho</p>
                  <div className="flex items-center gap-2">
                    <input
                      id="brightness-slider"
                      type="range"
                      min={0.5}
                      max={1.8}
                      step={0.05}
                      value={s.brightness}
                      onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
                      className="w-32 accent-[#e09c38] cursor-pointer"
                    />
                    <span className="font-mono-tabular text-[10px] text-[#e09c38] w-9 text-right">
                      {Math.round(s.brightness * 100)}%
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 py-2 border-t border-[rgba(255,255,255,0.06)]">
                  <p className="font-mono-tabular text-xs text-[#d6dde3]">Névoa atmosférica</p>
                  <div className="flex items-center gap-2">
                    <input
                      id="fog-density-slider"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={s.fogDensity}
                      onChange={(e) => onUpdateSettings({ fogDensity: Number(e.target.value) })}
                      className="w-32 accent-[#e09c38] cursor-pointer"
                    />
                    <span className="font-mono-tabular text-[10px] text-[#e09c38] w-9 text-right">
                      {Math.round(s.fogDensity * 100)}%
                    </span>
                  </div>
                </div>
                <ToggleRow
                  label="Mostrar contador de FPS e Draw Calls"
                  enabled={s.showTelemetry}
                  onToggle={() => onUpdateSettings({ showTelemetry: !s.showTelemetry })}
                />
                <ToggleRow
                  label="Resolução dinâmica (ajusta DPI se FPS cair)"
                  enabled={s.dynamicResolution}
                  onToggle={() => onUpdateSettings({ dynamicResolution: !s.dynamicResolution })}
                />
                <div className="flex items-center justify-between gap-3 py-2 border-t border-[rgba(255,255,255,0.06)]">
                  <p className="font-mono-tabular text-xs text-[#d6dde3]">Modo Tela Cheia</p>
                  <button
                    type="button"
                    onClick={onToggleFullscreen}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-[rgba(255,255,255,0.2)] font-mono-tabular text-[10px] uppercase tracking-wider text-[#e6e9ec] hover:bg-[rgba(255,255,255,0.08)] cursor-pointer"
                  >
                    {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    {isFullscreen ? 'Sair' : 'Ativar'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'audio' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5 font-mono-tabular text-xs">
                  <label htmlFor="master-volume" className="text-[#d6dde3]">
                    Volume geral (Master)
                  </label>
                  <div className="flex items-center gap-3">
                    <span className="text-[#e09c38]">{volumePct}%</span>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className="text-[11px] text-[#aeb7bf] hover:text-[#f0f2f4] underline underline-offset-2 cursor-pointer"
                    >
                      {hud.muted ? 'Ativar áudio' : 'Silenciar'}
                    </button>
                  </div>
                </div>
                <input
                  id="master-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={volumePct}
                  onChange={(e) => onUpdateSettings({ masterVolume: Number(e.target.value) / 100 })}
                  className="w-full accent-[#e09c38] cursor-pointer"
                />
              </div>

              <div className="p-3 border border-[rgba(255,255,255,0.08)] font-mono-tabular text-[11px] text-[#9ea8b0] space-y-1">
                <p className="text-[#d6dde3] font-semibold">Áudio procedural ativo (Web Audio API)</p>
                <p>Perfis acústicos individuais para MK18 5.56mm, CORP-9 9mm, MP5-SD SMG, M870 12GA e L96A1 .338.</p>
                <p>Inclui passos por superfície (concreto, metal, madeira, terra), slide, dolphin dive, mantle e recarga em 4 estágios.</p>
              </div>
            </div>
          )}

          {activeTab === 'controls' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1 font-mono-tabular text-xs">
                    <label htmlFor="mouse-sens-slider" className="text-[#d6dde3]">
                      Sensibilidade do Mouse
                    </label>
                    <span className="text-[#e09c38]">{s.mouseSensitivity.toFixed(2)}×</span>
                  </div>
                  <input
                    id="mouse-sens-slider"
                    type="range"
                    min={0.3}
                    max={2.5}
                    step={0.05}
                    value={s.mouseSensitivity}
                    onChange={(e) => onUpdateSettings({ mouseSensitivity: Number(e.target.value) })}
                    className="w-full accent-[#e09c38] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1 font-mono-tabular text-xs">
                    <label htmlFor="sens-slider" className="text-[#d6dde3]">
                      Sensibilidade Controle / Touch
                    </label>
                    <span className="text-[#e09c38]">{s.inputSensitivity.toFixed(2)}×</span>
                  </div>
                  <input
                    id="sens-slider"
                    type="range"
                    min={0.4}
                    max={2.2}
                    step={0.05}
                    value={s.inputSensitivity}
                    onChange={(e) => onUpdateSettings({ inputSensitivity: Number(e.target.value) })}
                    className="w-full accent-[#e09c38] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1 font-mono-tabular text-xs">
                    <label htmlFor="dz-slider" className="text-[#d6dde3]">
                      Zona morta (Deadzone)
                    </label>
                    <span className="text-[#e09c38]">{Math.round(s.gamepadDeadzone * 100)}%</span>
                  </div>
                  <input
                    id="dz-slider"
                    type="range"
                    min={0.06}
                    max={0.3}
                    step={0.01}
                    value={s.gamepadDeadzone}
                    onChange={(e) => onUpdateSettings({ gamepadDeadzone: Number(e.target.value) })}
                    className="w-full accent-[#e09c38] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1 font-mono-tabular text-xs">
                    <label htmlFor="touch-opacity-slider" className="text-[#d6dde3]">
                      Opacidade botões Touch
                    </label>
                    <span className="text-[#e09c38]">{Math.round(s.touchOpacity * 100)}%</span>
                  </div>
                  <input
                    id="touch-opacity-slider"
                    type="range"
                    min={0.4}
                    max={1.0}
                    step={0.05}
                    value={s.touchOpacity}
                    onChange={(e) => onUpdateSettings({ touchOpacity: Number(e.target.value) })}
                    className="w-full accent-[#e09c38] cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <ToggleRow
                  label="Inverter Eixo Y (todas as plataformas)"
                  enabled={s.invertY}
                  onToggle={() => onUpdateSettings({ invertY: !s.invertY })}
                />
                <ToggleRow
                  label="Vibração / Haptics (Controle & Mobile)"
                  enabled={s.hapticsEnabled}
                  onToggle={() => onUpdateSettings({ hapticsEnabled: !s.hapticsEnabled })}
                />
                <ToggleRow
                  label="Controles Touch na tela [T]"
                  enabled={touchEnabled}
                  onToggle={onToggleTouch}
                />
                <ToggleRow
                  label="Auto-Sprint no analógico Touch"
                  enabled={s.touchAutoSprint}
                  onToggle={() => onUpdateSettings({ touchAutoSprint: !s.touchAutoSprint })}
                />
                <button
                  type="button"
                  onClick={onOpenHudEditor}
                  data-testid="open-hud-editor"
                  className="w-full mt-2 px-3 py-2 rounded border-2 border-[#e09c38] bg-[rgba(224,156,56,0.85)] text-xs font-semibold uppercase tracking-wider text-[#111417] active:scale-[0.98]"
                >
                  Editar HUD (Estilo CODM)
                </button>
              </div>

              <div className="p-2.5 border border-[rgba(255,255,255,0.1)] font-mono-tabular text-[11px] space-y-1">
                <p style={{ color: hud.gamepadConnected ? '#f5c273' : '#9aa4ad' }}>
                  {hud.gamepadConnected
                    ? `Controle conectado: ${hud.gamepadLabel}`
                    : 'Controle: nenhum detectado (pressione qualquer botão no Xbox / DualSense / Switch)'}
                </p>
                <p className="text-[#aeb7bf]">
                  PC: WASD · Mouse · [1–5] Armas · F/V Faca · R Recarregar · C Slide/Dive · Z Prone/Supine · X Dive · Espaço Pular/Mantle
                </p>
                <p className="text-[#9ea8b0]">
                  Gamepad: LS/RS · LT/RT · A Pular · B Slide/Dive · LB Dive · RB Prone · X Recarregar · Y Trocar Arma
                </p>
              </div>
            </div>
          )}

          {activeTab === 'references' && (
            <div>
              <p className="font-mono-tabular text-[11px] text-[#9ea8b0] mb-3">
                Pranchas conceituais integradas ao cenário 3D, arsenal e esquadrão. Clique para ampliar.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {CONCEPT_REFERENCES.map((ref) => (
                  <button
                    key={ref.id}
                    type="button"
                    onClick={() => setZoomedRef(ref)}
                    className="group text-left border border-[rgba(255,255,255,0.14)] hover:border-[#e09c38] transition-colors overflow-hidden cursor-pointer flex flex-col"
                    style={{ backgroundColor: 'rgba(10,13,16,0.9)' }}
                  >
                    <div className="aspect-[16/9] w-full bg-[#0a0d10] overflow-hidden">
                      <img
                        src={ref.src}
                        alt={ref.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                        loading="eager"
                      />
                    </div>
                    <div className="p-2.5">
                      <p className="font-mono-tabular text-[9px] uppercase tracking-widest text-[#e09c38]">
                        {ref.category}
                      </p>
                      <p className="font-mono-tabular text-xs font-semibold text-[#f0f2f4] mt-0.5 leading-snug">
                        {ref.title}
                      </p>
                      <p className="font-mono-tabular text-[10px] text-[#9aa4ad] mt-1 leading-tight">
                        {ref.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer action bar */}
        <div className="px-4 sm:px-6 py-3 border-t border-[rgba(255,255,255,0.1)] grid grid-cols-3 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResume}
            className="py-2.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#111417] bg-[#e09c38] hover:bg-[#ecad4f] transition-colors cursor-pointer"
          >
            Continuar
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="py-2.5 text-xs font-semibold uppercase tracking-wider text-[#e6e9ec] border border-[rgba(255,255,255,0.2)] hover:bg-[rgba(255,255,255,0.08)] transition-colors cursor-pointer"
          >
            Reiniciar
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="py-2.5 text-xs font-semibold uppercase tracking-wider text-[#e6e9ec] border border-[rgba(255,255,255,0.2)] hover:bg-[rgba(255,255,255,0.08)] transition-colors cursor-pointer"
          >
            Menu Inicial
          </button>
        </div>
      </div>

      {/* Inline lightbox for zoomed concept sheet */}
      {zoomedRef && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(5,7,9,0.92)' }}
          onClick={() => setZoomedRef(null)}
        >
          <div
            className="relative max-w-4xl w-full border border-[rgba(255,255,255,0.2)] p-2"
            style={{ backgroundColor: '#0e1114' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Fechar imagem"
              onClick={() => setZoomedRef(null)}
              className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center border border-[rgba(255,255,255,0.25)] text-[#f0f2f4] bg-[rgba(14,17,20,0.88)] hover:border-[#e09c38] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={zoomedRef.src}
              alt={zoomedRef.title}
              className="w-full max-h-[76vh] object-contain bg-[#090c0f]"
            />
            <div className="px-2 pt-2 pb-1">
              <p className="font-mono-tabular text-xs font-semibold text-[#f5c273]">
                {zoomedRef.title}
              </p>
              <p className="font-mono-tabular text-[11px] text-[#aeb7bf] mt-0.5">
                {zoomedRef.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
