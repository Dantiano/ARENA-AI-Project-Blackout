# Project Blackout — Fase 0: Auditoria Técnica

**Data:** 2027-01-01
**Branch:** `main`
**Commit auditado:** `b9489dab15930e9ad8e27dc15538e4101e4869f9`
**Status:** Fase 0 concluída — nenhuma funcionalidade, dependência, asset ou sistema foi alterado.

## 1. Escopo e método

Esta auditoria é a fotografia técnica exigida pela Fase 0 em `docs/ARENA_AI_EXECUTION_ORDER.md`. O objetivo é mapear o estado real do repositório antes da primeira implementação pós-auditoria.

Foram inspecionados:

- documentação normativa e README;
- aplicação React e fluxo de telas;
- motor `FpsEngine`;
- física e movimento;
- arsenal e Gunsmith;
- faca;
- IA e waves;
- mapas;
- multiplayer e backend;
- renderização e pós-processamento;
- áudio;
- gamepad e touch;
- acessibilidade e configurações;
- assets;
- pipeline de build;
- suíte de testes.

Nesta fase não foram feitas mudanças de gameplay, dependências, renderização, modelos, mapas, backend ou assets.

## 2. Estado do repositório no momento da auditoria

Comandos executados:

```bash
git status --short --branch
git branch --show-current
git log -5 --oneline --decorate
git diff --stat
git diff --check
git fetch origin --prune
git merge --ff-only origin/main
git fsck --no-progress
```

Resultado:

| Item | Resultado |
|---|---|
| Branch local | `main` |
| Commit local | `b9489dab15930e9ad8e27dc15538e4101e4869f9` |
| Commit remoto `origin/main` | `b9489dab15930e9ad8e27dc15538e4101e4869f9` |
| Divergência local/remoto | `0 / 0` |
| Working tree antes da auditoria | limpa |
| Conflitos | nenhum |
| Integridade Git | `git fsck` sem erro |

O commit auditado adicionou os documentos normativos:

- `docs/ARENA_AI_EXECUTION_ORDER.md`;
- `docs/CONTRACT_WARS_DESIGN_FRAMEWORK.md`;
- atualizações em `docs/DEVELOPMENT_PROMPT.md`;
- atualizações em `README.md`.

## 3. Baseline executada

Comandos reais executados nesta auditoria:

```bash
npm run lint
npx tsx --test src/game/*.test.ts
npm run build
```

### 3.1 Lint

```text
npm run lint
tsc --noEmit
```

**Resultado:** aprovado.

### 3.2 Testes

```text
npx tsx --test src/game/*.test.ts
```

**Resultado:** aprovado.

```text
tests: 127
pass:  127
fail:  0
```

### 3.3 Build de produção

```text
npm run build
```

**Resultado:** aprovado.

Saída relevante:

```text
dist/index.html                  1.69 kB
dist/assets/index-D0YEAz-E.css  27.27 kB
dist/assets/index-DGX3ytmy.js  972.12 kB
gzip total do bundle JS:        264.03 kB
```

Avisos preexistentes:

1. Bundle principal maior que `500 kB`.
2. Vite indica que `vite.config.ts` usa `__dirname`, recurso não suportado pelo `configLoader: 'native'` e planejado para mudança futura.

Nenhum destes avisos bloqueia o build atual, mas ambos devem ser tratados antes do release.

## 4. Baseline de execução

### 4.1 Preview Web

Foi verificada resposta HTTP do processo já ativo na porta `3000`:

```text
http://127.0.0.1:3000/
status: 200
content-type: text/html
```

O servidor multiplayer na porta `3001` não estava ativo:

```text
curl http://127.0.0.1:3001/
connection refused
```

### 4.2 Android WebView

**Status:** não executado.

Não há dispositivo Android físico, versão de WebView nem instrumentação de dispositivo conectada a esta execução. Nenhuma compatibilidade Android pode ser declarada a partir do preview desktop.

## 5. Inventário da arquitetura

### 5.1 Stack confirmada

- React 19.
- TypeScript 7.
- Vite 8.
- Tailwind CSS 4.
- Three.js 0.175.
- WebGL2 como alvo visual.
- Web Audio API.
- Node.js, Express e `ws`.
- Node test runner via `tsx`.

Nenhuma engine nativa, WebGPU, Colyseus, Draco, Meshopt ou KTX2 está implementada atualmente.

### 5.2 Fluxo da aplicação

```text
App.tsx
  -> TitleScreen
  -> FpsEngine
  -> GameHud / TouchControls
  -> PauseModal
  -> GunsmithScreen
  -> fallback de contexto WebGL
```

Responsabilidades observadas:

| Camada | Estado | Observação |
|---|---|---|
| `src/App.tsx` | Implementado | Orquestra título, partida, pausa, gunsmith, touch, fullscreen, contexto WebGL e `?map=porto`. |
| `src/game/FpsEngine.ts` | Implementado, monolítico | 2.840 linhas; concentra loop, render, input, armas, IA, áudio, FX, HUD e assets procedurais. |
| `src/components/GameHud.tsx` | Implementado | HUD, minimapa, telemetria, dano, hitmarker e arsenal. |
| `src/components/TitleScreen.tsx` | Implementado | Início solo/multiplayer. |
| `src/components/PauseModal.tsx` | Implementado | Pausa e configurações. |
| `src/components/GunsmithScreen.tsx` | Implementado | Slots, stats e confirmação de loadout. |
| `src/components/TouchControls.tsx` | Implementado | Joysticks e botões móveis. |

### 5.3 Principais módulos

| Módulo | Tamanho | Estado |
|---|---:|---|
| `src/game/FpsEngine.ts` | 2.840 linhas | Orquestrador central. |
| `src/game/physics.ts` | 1.309 linhas | Física e movimento modular. |
| `src/game/models.ts` | 1.306 linhas | Modelos procedurais Three.js. |
| `src/game/audio.ts` | 849 linhas | Áudio runtime. |
| `src/game/audioProfiles.ts` | 351 linhas | Perfis de som. |
| `src/game/proceduralMotion.ts` | 446 linhas | Viewmodel e câmera procedural. |
| `src/game/enemy.ts` | 448 linhas | IA preservada. |
| `src/game/weapons.ts` | 361 linhas | Arsenal e runtime de armas. |
| `src/game/textures.ts` | 313 linhas | Texturas procedurais. |
| `src/game/settings.ts` | 261 linhas | Persistência e normalização. |
| `src/game/agents.ts` | 280 linhas | Tribunal multiagente. |
| `src/game/multiplayer.ts` | Tipos e regras básicas | Contratos de rede. |
| `src/game/matchSystem.ts` | Sistema MR12/economia | Modelo de partida. |
| `server/index.ts` | 189 linhas | Relay WebSocket. |

## 6. Matriz de implementação por sistema

Classificação usada:

- **Implementado:** funcionalidade presente e coberta por código/teste.
- **Parcial:** existe base funcional, mas não fecha o loop completo.
- **Desativado:** módulo existe, mas não está ativo no modo atual.
- **Desconectado:** existe módulo isolado, sem integração real.
- **Pendente:** não existe implementação suficiente.

### 6.1 Movimento e física

| Sistema | Classificação | Estado |
|---|---|---|
| Movimento FPS | Implementado | Andar, sprint, pular, coyote time e jump buffer. |
| Omni-sprint | Implementado | Movimento em 360° com peso direcional. |
| Agachar/deitar/supino | Implementado | Transições com checagem de teto. |
| Slide | Implementado | Slide 360°, cancelamento e slide jump. |
| Dolphin dive | Implementado | Dive 360° com recuperação. |
| Mantling | Implementado | Detecção manual/automática e cooldown. |
| Colisão horizontal | Implementado | Cilindro contra AABB com substeps. |
| Suporte/rampas | Implementado | Suporte em plataformas e rampas. |
| Raycast AABB | Implementado | Ponto, distância, normal e material. |
| IA de navegação | Pendente | Não há navmesh/pathfinding completo. |
| Física multiplayer | Pendente | Não há reconciliação autoritativa. |

Casos de borda já corrigidos:

- destino de mantle dentro de colisor sólido;
- suporte abaixo do plano implícito de chão;
- túnel em parede fina no passo máximo;
- ray com origem dentro do AABB.

### 6.2 Armas e combate

| Sistema | Classificação | Estado |
|---|---|---|
| 5 armas base | Implementado | MK18, M9, MP5, M870 e L96. |
| Munição | Implementado | Pente, reserva, recarga e troca. |
| Recarga cancelável | Implementado | Gatilho e movimento cancelam recarga. |
| ADS | Implementado | Zoom e spread por arma. |
| Shotgun | Implementado | 7 pellets por disparo. |
| Sniper | Implementado | ADS de lente estreita. |
| Headshot | Implementado | Multiplicador e hitzone. |
| Tracers/FX | Implementado | Muzzle flash, tracer e impacto. |
| Hitmarker | Implementado | Normal, kill e cor acessível. |
| Faca | Implementado | F/V, cooldown, alcance e dano. |
| Feedback por material | Implementado | Concreto, metal, madeira e terra. |
| Recoil/spread formal | Parcial | Base existe; tuning por TTK e WebView pendente. |
| Attachment visual | Parcial | Stats e catálogo prontos; pipeline de modelo final pendente. |

### 6.3 Gunsmith e inventário

| Sistema | Classificação | Estado |
|---|---|---|
| Catálogo de attachments | Implementado | 20 attachments em 9 slots. |
| Modificadores | Implementado | Dano, precisão, cadência, alcance, mobilidade e controle. |
| UI Gunsmith | Implementado | Slots, opções, stats e confirmação. |
| Persistência local | Implementado | `localStorage` com chave `arena_ai_loadouts_v1`. |
| Aplicação no combate | Implementado | Modificadores aplicados ao runtime. |
| Ownership de item | Pendente | Não existe propriedade/desbloqueio server-side. |
| Inventário persistente seguro | Pendente | Dados locais são manipuláveis pelo usuário. |
| Balanceamento final | Pendente | Falta teste real por dispositivo e modo. |

### 6.4 IA, waves e PvE

| Sistema | Classificação | Estado |
|---|---|---|
| Módulo de IA | Implementado, desativado | Preservado, mas fora do campo de treinamento. |
| Percepção | Implementado | Cone de visão, alcance e linha de visão. |
| Estados | Implementado | `patrol → alert → engage`. |
| Tiro inimigo | Implementado | Burst, spread, tracer e dano. |
| Morte/respawn | Implementado | Queda procedural e respawn. |
| Waves | Implementado como módulo | Escala de quantidade, HP, dano e reação. |
| Drops | Implementado como módulo | Munição, vida e expiração. |
| Modo PvE selecionável | Desconectado | Sem seleção de modo e loop completo. |
| Navegação avançada | Pendente | Sem navmesh/pathfinding completo. |
| K9 melee | Pendente | Existe referência visual, não sistema. |

### 6.5 Mapas

| Mapa | Classificação | Estado |
|---|---|---|
| Setor Blackout — Campo de Provas 01 | Implementado | 72m × 84m, alvos a 15/25/35m, sem NPCs. |
| Setor Porto — Dockyard 02 | Implementado | 56m × 68m, três rotas, 5v5 TDM. |
| Cobertura e rotas | Parcial | Dados básicos e testes, sem auditoria completa de navegação. |
| Spawn fairness | Parcial | Simetria testada, sem validação de spawn trap em partida real. |
| Otimização de mapa | Pendente | Sem LOD, instancing formal ou medição antes/depois. |
| Mapa noturno | Pendente | Não iniciado. |

### 6.6 Renderização e gráficos

| Sistema | Classificação | Estado |
|---|---|---|
| Renderer Three.js | Implementado | Cenas separadas de mundo e viewmodel. |
| Post-processing | Implementado | Render, bloom, vinheta e color grading. |
| MSAA | Implementado | Render target com `samples: 4` em WebGL2. |
| Resolução dinâmica | Implementado | Redução quando FPS cai abaixo de 42. |
| Presets | Implementado | Low, Medium, High e Ultra. |
| Telemetria | Implementado | FPS, draw calls e triângulos na HUD. |
| Texturas procedurais | Implementado | Concreto, metal, deserto, hazard, alvo e sombra. |
| Alias/serrilhado | Parcial | Correções aplicadas; homologação WebView pendente. |
| LOD | Pendente | Não há pipeline formal. |
| Instancing | Pendente | Não há instanciamento sistemático de props repetidos. |
| Culling avançado | Pendente | Além do frustum culling padrão Three.js. |
| Métrica de memória | Pendente | Sem monitor formal. |

### 6.7 Áudio

| Sistema | Classificação | Estado |
|---|---|---|
| Runtime de áudio | Implementado | Web Audio API. |
| Perfis por arma | Implementado | Diferenciação de fuzil, pistola, SMG, shotgun e sniper. |
| Passos | Implementado | Variação por postura e alternância. |
| Recarga | Implementado | Cue ordenada. |
| Pousos | Implementado | Ganho por impacto. |
| Áudio posicional multiplayer | Pendente | Não integrado ao backend. |

### 6.8 Entrada e acessibilidade

| Sistema | Classificação | Estado |
|---|---|---|
| Teclado/mouse | Implementado | Movimento, mira, tiro, ADS e ações. |
| Gamepad | Implementado | Deadzone radial, curva, edges e rótulos. |
| Touch | Implementado | Joysticks e botões. |
| Persistência de settings | Implementado | `arena_ai_settings_v1`. |
| Conforto | Implementado | Bob, roll, shake, FOV, vinheta, dot e sway. |
| Acessibilidade | Implementado | Hitmarker e cor de crosshair. |
| Toggle de ADS/sprint | Parcial | Auto-sprint e assistências existem; contrato ainda não fecha todos os requisitos. |
| Homologação touch WebView | Pendente | Não testado em dispositivo real. |

### 6.9 Multiplayer e backend

| Sistema | Classificação | Estado |
|---|---|---|
| Backend WebSocket | Parcial | Express + `ws` na porta 3001. |
| Tipos de rede | Implementado | `PlayerNetState`, `NetShot`, dano, kill e score. |
| Mensagens | Implementado | Join, state, shot, damage, kill e score. |
| Balanceamento de equipes | Implementado | Alpha/Bravo. |
| Placar | Implementado | Kills, deaths e score. |
| Relay de estado | Implementado | Broadcast JSON. |
| Tick fixo | Pendente | `matchTick` incrementa por mensagem. |
| Validação de movimento | Pendente | Servidor não valida velocidade real. |
| Validação de hit/dano | Pendente | Dano do cliente é retransmitido. |
| Predição local | Pendente | Flags existem, não há implementação real. |
| Reconciliação | Pendente | Não implementada. |
| Interpolação real | Pendente | Não aplicada às entidades no cliente. |
| Lag compensation | Pendente | Não implementada. |
| Rate limit | Pendente | Não existe. |
| Sessão robusta | Pendente | Não há reconexão/heartbeat. |
| Lobby | Pendente | Não existe. |
| Matchmaking | Pendente | Não existe. |
| Persistência online | Pendente | Não existe. |

Problemas específicos encontrados:

1. O servidor atual é relay, não partida autoritativa.
2. `matchTick` incrementa por mensagem recebida, não por tick fixo.
3. O caso `state` pode retransmitir o mesmo estado duas vezes.
4. Payloads são aceitos por cast sem schema validation.
5. O cliente multiplayer apenas inicia o jogo solo, troca a URL e guarda um WebSocket em `window.__multiplayerWs`.
6. Não há envio real de `join`, handshake completo, tratamento de snapshot ou render de jogadores remotos.
7. Métricas usadas pelo tribunal no servidor são sintéticas (`40ms`, `2%` de perda), não medições reais.
8. Não há teste end-to-end de cliente + servidor.

### 6.10 Partida MR12 e economia

| Sistema | Classificação | Estado |
|---|---|---|
| MR12 como modelo | Implementado | 12 rodadas por metade, vitória em 13. |
| Fases | Implementado | Warmup, freeze, live, round end, half time e match end. |
| Economia por rodada | Implementado | Start, cap, reward e loss bonus. |
| Overtime | Implementado como modelo | 3 por metade, vitória em 4. |
| Loop autoritativo | Desconectado | Não está integrado ao servidor. |
| Buy system | Pendente | Não existe loop de compra. |
| Reset de rodada | Pendente | Não existe autoritativamente. |
| UI de partida | Pendente | Sem lobby/placar de rodada completo. |

### 6.11 Tribunal multiagente

| Agente | Classificação | Estado |
|---|---|---|
| Movement Sync | Parcial | Propõe deltas, predição e buffer. |
| Combat Authority | Parcial | Recomenda validação e lag compensation. |
| Interpolation | Parcial | Recomenda 100ms no passado. |
| Anti-cheat | Parcial | Recomenda validação e rate limit. |
| Performance Monitor | Parcial | Recomenda redução de tick. |
| Session Orchestrator | Pendente | Tipo definido, sem agente concreto. |
| Tribunal | Implementado como avaliador | Orçamento, confiança e reversibilidade. |
| Aplicação de métricas reais | Pendente | Servidor usa valores sintéticos. |

### 6.12 Persistência e progressão

| Sistema | Classificação | Estado |
|---|---|---|
| Settings locais | Implementado | Sanitização e persistência. |
| Loadouts locais | Implementado | Persistência por arma. |
| XP | Pendente | Não existe. |
| Patentes | Pendente | Não existe. |
| Contratos | Pendente | Não existe. |
| Desafios | Pendente | Não existe. |
| Economia persistente | Pendente | Não existe. |
| Recompensas online | Pendente | Não existe autoridade. |
| Migração de schema | Pendente | Sem versionamento formal. |

## 7. Assets, modelos e pipeline de produção

### 7.1 Inventário atual

Há **12 arquivos** em `public/assets/aistudio/`, todos imagens de referência `.jpg`.

Não há no repositório:

- arquivos glTF/GLB;
- rig/skinning pronto;
- animações exportadas;
- atlas binário;
- texturas KTX2/Basis;
- LODs exportados;
- compressão Draco/Meshopt;
- manifest de assets.

### 7.2 Estado dos modelos

Os modelos atuais em `src/game/models.ts` são procedurais e construídos em runtime com Three.js. Há uso intencional de formas arredondadas, cápsulas, cilindros e extrusões para melhorar leitura visual, mas ainda não são assets finais.

Classificação:

| Categoria | Estado |
|---|---|
| Armas | Protótipo/procedural funcional. |
| Operadores | Silhueta orgânica, mas não asset final rigado. |
| Ambiente/props | Blockout/protótipo procedural. |
| K9 | Referência visual, sem gameplay/modelo final. |
| Animações | Procedural, não animação esquelética exportada. |

### 7.3 Pipeline necessário

Pipeline alvo definido na documentação:

```text
concept/brief
  -> blockout
  -> aprovação visual
  -> high/low poly
  -> UV/PBR
  -> rigging
  -> animação
  -> glTF/GLB
  -> compressão
  -> Three.js
  -> Preview Web
  -> Android WebView
```

Estado do pipeline: **pendente**.

Não devem ser criados assets finais antes de:

1. aprovar brief visual;
2. definir orçamento por asset;
3. validar compatibilidade de loader;
4. medir memória e FPS no WebView;
5. escolher compressão com evidência.

## 8. Android WebView e WebGL2

### 8.1 Evidências atuais

O motor já possui:

- `ResizeObserver`;
- ajuste em resize;
- `visibilitychange`;
- detecção heurística de software GL;
- resolução dinâmica;
- listener de `webglcontextlost`;
- fallback visual de contexto perdido com reload;
- presets gráficos por qualidade;
- controles touch.

### 8.2 Riscos identificados

1. **Não há verificação explícita de WebGL2 antes de assumir suporte.** O código faz cast do contexto para `WebGL2RenderingContext`, mas não tem uma máquina de estado formal de capacidades.
2. **Não há listener de `webglcontextrestored`.** A UI informa perda e sugere reload, mas não recupera o contexto em runtime.
3. **Não há camada de Device Profile.** Não existe coleta formal de GPU, extensões, memória, DPR, aspect ratio ou térmica.
4. **Não há lifecycle manager dedicado.** Pausa/resumo, foco, rotação e suspend/resume do WebView precisam ser validados em dispositivo real.
5. **Não há memory monitor.** Descarte existe em `dispose`, mas não há vigilância contínua de memória.
6. **Touch e pointer events não foram homologados em WebView real.** Conflitos de gesto, multitouch, fullscreen e orientação permanecem riscos.
7. **Post-processing pode ser caro.** Bloom, grain e aberração cromática estão controlados por preset, mas sem medição Android.
8. **Bundle é grande.** O JS principal tem `972.12 kB` e requer code splitting.
9. **A heurística de software GL não substitui teste por dispositivo.**
10. **Preview desktop não é homologação Android.**

### 8.3 Conclusão Android

O projeto tem uma base razoável e já considera mobile, mas **não pode ser declarado compatível com Android WebView**. A fundação Android precisa de auditoria dedicada com dispositivo físico, versão do WebView, GPU, preset, tempo de sessão e métricas reais.

## 9. Mapa de dependências técnicas

```text
App
  -> FpsEngine
  -> TitleScreen / GameHud / PauseModal / GunsmithScreen / TouchControls

FpsEngine
  -> physics
  -> weapons
  -> models
  -> textures
  -> proceduralMotion
  -> audio / audioProfiles
  -> enemy
