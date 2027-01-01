interface TitleScreenProps {
  onStart: () => void;
  onMultiplayer?: () => void;
}

export function TitleScreen({ onStart, onMultiplayer }: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(11,14,17,0.88) 0%, rgba(11,14,17,0.52) 42%, rgba(11,14,17,0.08) 78%, rgba(11,14,17,0.22) 100%)',
      }}
    >
      <div className="flex-1 flex items-center px-6 sm:px-12 lg:px-16">
        <div className="max-w-lg pointer-events-auto">
          {/* Bespoke inline SVG tactical emblem + lockup */}
          <div className="flex items-center gap-4 mb-5">
            <svg
              width="52"
              height="52"
              viewBox="0 0 52 52"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M26 3L46 14.5V37.5L26 49L6 37.5V14.5L26 3Z"
                fill="rgba(16,20,24,0.86)"
                stroke="#d6912d"
                strokeWidth="2.2"
              />
              <circle cx="26" cy="26" r="10.5" stroke="#e6e9ec" strokeWidth="1.6" strokeOpacity="0.9" />
              <line x1="26" y1="10" x2="26" y2="19" stroke="#d6912d" strokeWidth="2.2" />
              <line x1="26" y1="33" x2="26" y2="42" stroke="#d6912d" strokeWidth="2.2" />
              <line x1="10" y1="26" x2="19" y2="26" stroke="#d6912d" strokeWidth="2.2" />
              <line x1="33" y1="26" x2="42" y2="26" stroke="#d6912d" strokeWidth="2.2" />
              <circle cx="26" cy="26" r="2.2" fill="#d6912d" />
            </svg>
            <div>
              <p className="font-mono-tabular text-xs tracking-[0.2em] text-[#d6912d] uppercase">
                Arena AI · Setor 01
              </p>
              <h1
                className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-[#f0f2f4] leading-[0.95] hud-text-shadow"
                style={{ textWrap: 'balance' }}
              >
                Project Blackout
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#cbd2d9] leading-relaxed mb-8 max-w-md hud-text-shadow">
            Campo de provas em escala métrica para validação de câmera, movimentação,
            colisões e arquitetura modular de armas.
          </p>

          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="inline-flex items-center justify-center gap-3 px-8 py-3.5 text-sm font-semibold tracking-wider uppercase text-[#111417] bg-[#e09c38] hover:bg-[#ecad4f] active:bg-[#cc8b2c] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c273]"
            style={{
              clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))',
            }}
          >
            ShootHouse
          </button>
          {onMultiplayer && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onMultiplayer();
              }}
              className="ml-3 inline-flex items-center justify-center gap-3 px-8 py-3.5 text-sm font-semibold tracking-wider uppercase text-[#e0e5ea] bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.2)] hover:bg-[rgba(255,255,255,0.14)] active:bg-[rgba(255,255,255,0.2)] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c273]"
              style={{
                clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))',
              }}
            >
              Multiplayer
            </button>
          )}
        </div>
      </div>

      {/* Single flat borderless control hint line with bottom contrast scrim */}
      <footer
        className="px-6 sm:px-12 lg:px-16 pb-6 pt-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#e0e5ea] font-mono-tabular hud-text-shadow"
        style={{
          background: 'linear-gradient(0deg, rgba(9,12,15,0.78) 0%, rgba(9,12,15,0.28) 65%, rgba(9,12,15,0) 100%)',
        }}
      >
        <span>WASD Mover</span>
        <span aria-hidden="true">·</span>
        <span>Mouse / Arrastar Olhar</span>
        <span aria-hidden="true">·</span>
        <span>Clique Atirar</span>
        <span aria-hidden="true">·</span>
        <span>Botão Dir. / E Mirar</span>
        <span aria-hidden="true">·</span>
        <span>Espaço Pular</span>
        <span aria-hidden="true">·</span>
        <span>Shift Correr</span>
        <span aria-hidden="true">·</span>
        <span>F/V Faca</span>
        <span aria-hidden="true">·</span>
        <span>C Agachar</span>
        <span aria-hidden="true">·</span>
        <span>1-2 Armas</span>
        <span aria-hidden="true">·</span>
        <span>P / Esc Pausa</span>
      </footer>
    </div>
  );
}
