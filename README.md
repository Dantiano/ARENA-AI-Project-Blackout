# ARENA AI — Project Blackout

FPS em primeira pessoa com Three.js, física modular, arquitetura de armas e IA inimiga com patrulha por waypoints.

## Controles

| Ação | Teclado/Mouse | Gamepad | Toque |
|------|--------------|---------|-------|
| Mover | WASD / Setas | Left Stick | Joystick esquerdo |
| Olhar | Mouse | Right Stick | Joystick direito |
| Sprint | Shift | L3 | Auto-sprint |
| Pular | Espaço | A (Xbox) | Botão Jump |
| Agachar / Slide | C ou Ctrl | B | Botão Crouch |
| Deitar / Dive | Z | X | Botão Prone |
| Atirar | LMB | RT | Botão Fire |
| Faca (ataque rápido) | F ou V | — | — |
| ADS (mira) | RMB | LT | Botão ADS |
| Recarregar | R | X (Square) | Botão Reload |
| Trocar arma | Scroll / 1-5 | Y / D-pad | Botão Switch |
| Pausar | Esc | Start | Botão Pause |

## Mecânicas

- **Slide cancel**: aperte crouch de novo durante um slide para cancelar preservando momento
- **Reload cancel**: aperte o gatilho ou faça slide durante a recarga para abortar
- **Omni-sprint**: sprint em qualquer direção com pesos direcionais
- **Mantling**: perto de bordas, o pulo dispara vault automático
- **Dolphin dive**: sprint + prone dispara dive balístico em 360°

## Qualidade Gráfica

| Preset | Sombras | DPR | Anisotropia | Névoa |
|--------|---------|-----|-------------|-------|
| Baixa | Off | 1.0 | 1x | Densa |
| Média | 1024px | 1.5 | 4x | Média |
| Alta | 1024px | 2.0 | 8x | Leve |
| Ultra | 2048px | 2.5 | 16x | Muito leve |

Sliders de brilho (50%–180%) e névoa (0%–100%) no menu de pausa.
Resolução dinâmica reduz DPI automaticamente se FPS < 42.

## IA Inimiga

- Patrulha por waypoints com velocidade configurável
- Cone de visão + linha de visão (raycast não atravessa paredes)
- Estados: patrol → alert → engage (delay de reação)
- Tiro em burst com spread controlado
- Dano no jogador com indicador direcional
- Morte com queda procedural e respawn delay

## Arsenal

| Arma | Dano | Cadência | Pente | Alcance |
|------|------|----------|-------|---------|
| MK18 Blackout | 34 | 780 RPM | 30 | 55m |
| M9 Blackout | 42 | 380 RPM | 15 | 35m |
| MP5 Tactical | 24 | 850 RPM | 30 | 30m |
| M870 Breacher | 16 ×7 | 70 RPM | 6 | 18m |
| L96 Ghost | 125 | 42 RPM | 5 | 100m |

## Rodando

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint    # tsc --noEmit
npm test        # Node test runner via tsx
```

## Testes

157 testes cobrindo física, armas (10 no arsenal), IA inimiga, waves, drops, TTK, acessibilidade, áudio, gamepad, melee (backstab/hit stop), progressão de conta, layout de HUD, movimento procedural, sessão multiplayer e lifecycle WebView.


## Documentação de produto e execução

- [Framework de design e produção inspirado em Contract Wars](docs/CONTRACT_WARS_DESIGN_FRAMEWORK.md)
- [Brainstorm completo e revisão de aderência do jogo](docs/GAME_DEVELOPMENT_BRAINSTORM.md)
- [Estudo aplicado das mecânicas](docs/MECHANICS_APPLICATION_STUDY.md)
- [Prompt operacional e ordens de desenvolvimento para Arena AI](docs/ARENA_AI_EXECUTION_ORDER.md)
- [Prompt-mestre técnico](docs/DEVELOPMENT_PROMPT.md)
- [Plano de teste Android WebView](docs/ANDROID_WEBVIEW_TEST_PLAN.md)
- [Manifesto das referências visuais](docs/REFERENCE_MANIFEST.json)
- [Plano de implementação Three.js](docs/THREEJS_REFERENCE_IMPLEMENTATION_PLAN.md)

A execução atual é a Fase 1 — Fundação Android WebView. A homologação física permanece bloqueada até a evidência exigida no plano de teste.

## Como publicar (build estático)

```bash
npm run build   # gera dist/
npm run preview # valida o build localmente
```

- **Solo/web**: sirva `dist/` em qualquer host estático (Vercel, Netlify, Pages,
  S3). Todo o progresso fica no `localStorage` do jogador.
- **Multiplayer**: além do host estático, suba o servidor WS (`server/`, porta
  3001) e aponte o cliente para `wss://seu-host:3001`.
- **Android WebView**: use HTTPS obrigatório, habilitar `WebGL`/`WebRTC` no
  WebView e conferir `docs/ANDROID_WEBVIEW_TEST_PLAN.md`.

## Build Android APK (Capacitor)

O projeto está configurado com Capacitor para gerar APK nativo Android.

### Build local (requer Android Studio + SDK)

```bash
npm run build        # gera dist/
npx cap sync android # copia dist/ para o projeto nativo
npx cap open android # abre no Android Studio → Build > Build APK
```

O APK é gerado em `android/app/build/outputs/apk/debug/app-debug.apk`.

### Build automático via GitHub Actions

Cada push na `main` aciona o workflow `.github/workflows/build-android.yml`
que compila lint, testes, build web e APK debug. O APK fica disponível como
artifact na aba Actions do repositório.

### Configuração

- App ID: `com.dantiano.projectblackout`
- Orientação: landscape (travada pelo manifest)
- Hardware acceleration: habilitada
- WebGL: habilitado pelo WebView nativo
