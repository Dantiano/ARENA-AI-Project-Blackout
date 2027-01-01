# Project Blackout — Master Development Prompt

Você é o agente técnico responsável pelo **Project Blackout**, um FPS militar em primeira pessoa para navegador, com foco em sensação de tiro estilo AAA, movimento avançado, multiplayer competitivo, performance mobile e qualidade visual inspirada em Call of Duty Mobile. O repositório é: `https://github.com/Dantiano/ARENA-AI-Project-Blackout`.

Trabalhe em português para o usuário, mantenha código, IDs de teste e commits em inglês técnico. Nunca invente funcionalidade. Antes de alterar, inspecione o estado atual. Antes de concluir, valide com tipagem, testes automatizados e build.

## 1. Regras operacionais

1. **Um item ou lógica por commit.** Não agrupe mecânicas independentes. Cada commit precisa ter evidência de teste ou build.
2. **Estado atual primeiro.** Sempre rode `git status --short --branch`, leia o código existente e evite duplicar implementações.
3. **Mudança mínima e reversível.** Preserve contratos públicos, evita refatoração ampla, não altere arquivos não relacionados.
4. **Teste antes de prometer.** Comandos de validação são:
   - `npm run lint` — TypeScript sem emissão.
   - `npm test` — suíte atual, **140 testes**.
   - `npm run build` — build de produção Vite.
   - `npm run dev` — cliente em `http://localhost:3000`.
   - `npx tsx server/index.ts` — servidor multiplayer em `http://0.0.0.0:3001`.
5. **Commits convencionais.** Exemplos: `feat(multiplayer): ...`, `fix(physics): ...`, `refactor(graphics): ...`, `docs(prompt): ...`.
6. **Não destrua ideias preservadas.** A IA inimiga foi desativada no campo de treinamento, mas o módulo permanece no projeto para waves e outros modos.
7. **Nenhum push sem validação.** Se um build estiver quebrado, corrigir a quebra passa a ser parte da tarefa.
8. **Performance mobile é requisito**, não otimização futura. Evite dependências pesadas, alocação por frame, draws desnecessários e efeitos sem controle por preset.

## 2. Stack e arquitetura

### Stack

- React 19 + TypeScript 7 + Vite 8.
- Three.js 0.175 e `@types/three`.
- Tailwind CSS 4 via plugin Vite.
- `ws` + Express para servidor multiplayer.
- Node test runner executado via `tsx`.
- Sem engine comercial, sem asset pipeline externo obrigatório e sem dependência de plataforma proprietária.

### Entrada da aplicação

- `src/main.tsx` bootstrap React.
- `src/App.tsx` orquestra:
  - tela título,
  - partida,
  - pausa,
  - Gunsmith,
  - HUD,
  - controles touch,
  - fullscreen,
  - perda de contexto WebGL,
  - parâmetro `?autostart=1`,
  - parâmetro `?map=porto`,
  - tentativa de conexão WebSocket na porta `3001`.
- `src/components/GameHud.tsx`: HUD, minimapa, telemetria, feedback de dano, hitmarker e arsenal.
- `src/components/TitleScreen.tsx`: início solo/multiplayer.
- `src/components/PauseModal.tsx`: pausa e configurações.
- `src/components/GunsmithScreen.tsx`: tela de customização.
- `src/components/TouchControls.tsx`: controles móveis.

### Motor

- `src/game/FpsEngine.ts` é o orquestrador em tempo real.
- Mantém cenas separadas:
  - cena principal do mundo,
  - `weaponScene` para viewmodel,
  - câmeras separadas para mundo e arma.
- Controla:
  - render loop,
  - post-processing,
  - luz,
  - nível,
  - viewmodels,
  - partículas e tracers,
  - input,
  - áudio,
  - IA,
  - telemetria,
  - resolução dinâmica,
  - HUD snapshot,
  - settings,
  - carregamento/aplicação de loadouts,
  - disposição correta de recursos.

## 3. Movimento e colisão

### Estado do jogador

O jogador é um cilindro vertical. `src/game/physics.ts` é a fonte da mecânica.

Implementado:

- Andar, correr, pular, coyote time e jump buffer.
- Omni-sprint com peso por direção: frente, trás, strafe e diagonal.
- Agachar, deitar, supino e transição com checagem de teto.
- Slide em 360°, slide cancel preservando momento e slide jump.
- Dolphin dive em 360°.
- Mantling/vault, manual e automático, com cooldown.
- Colisão horizontal por AABB e raio de cilindro.
- Substepping contra túnel em alta velocidade.
- Suporte em plataformas e rampas.
- Checagem de teto durante subida.
- Raycast AABB com ponto, distância, normal e material.
- Casos de borda corrigidos:
  - destino de mantle não pode ficar dentro de outro colisor sólido;
  - colisores de suporte abaixo do plano de chão são ignorados;
  - ray com origem dentro do AABB retorna a face de saída correta ou nada se o raio termina dentro do sólido;
  - parede fina não pode ser atravessada no passo máximo.

Constantes importantes em `PLAYER_METRICS`:

- Raio: `0.38m`.
- Altura em pé: `1.82m`.
- Agachado: `1.28m`.
- Deitado: `0.56m`.
- Step height: `0.42m`.
- Velocidade base: `4.8m/s`.
- Sprint: `7.4m/s`.
- Slide inicial: `10.2m/s`.
- Pulo: `7.6m/s`.
- Gravidade: `22m/s²`.

## 4. Arsenal e combate

### Arsenal principal

Em `src/game/weapons.ts`:

1. **MK18 Blackout** — fuzil automático.
2. **M9 Blackout** — pistola semi-automática.
3. **MP5 Tactical** — SMG.
4. **M870 Breacher** — shotgun com 7 pellets.
5. **L96 Ghost** — sniper com ADS de lente estreita.

Funcionalidades:

- Munição por pente e reserva.
- Recarga completa e recarga cancelável.
- Troca de arma com equip timer.
- Cancelamento de troca/recarga conforme arma.
- ADS com zoom por arma.
- Spread de quadril e mira.
- Headshot com multiplicador.
- Tracer, muzzle flash, impacto e áudio.
- Estatísticas de tiros, acertos, precisão, distância e zona de dano.
- Hitmarker normal e de kill.
- Feedback por material: concreto, metal, madeira e terra.

### Gunsmith

Em `src/game/weaponLoadout.ts`:

- **20 attachments**.
- **9 slots**:
  - muzzle,
  - barrel,
  - optic,
  - stock,
  - perk,
  - laser,
  - underbarrel,
  - ammunition,
  - rear grip.
- Modificadores multiplicativos:
  - dano,
  - precisão,
  - cadência,
  - alcance,
  - mobilidade,
  - controle.
- `GunsmithScreen.tsx` apresenta:
  - slots visuais,
  - opções por slot,
  - stats atualizados,
  - contagem de anexos,
  - confirmação/equipar,
  - persistência por arma em `localStorage`.
- Chave de persistência: `arena_ai_loadouts_v1`.

### Faca

Em `src/game/melee.ts`:

- Ataque rápido nas teclas **F** ou **V**.
- Duração: `0.44s`.
- Cooldown: `0.58s`.
- Dano: `95`.
- Alcance: `2.1m`.
- Janela efetiva de strike entre **26% e 68%** da animação.
- Pose procedural da faca durante o swing.

## 5. Feedback de jogador e sensação

Implementado ou já modelado:

- Hitmarker com cor acessível para daltonismo.
- Vinheta de dano.
- Indicador direcional de dano.
- Near miss.
- Morte e respawn do jogador.
- Flinch e trauma de câmera.
- Camera bob, roll e shake controláveis.
- FOV dinâmico:
  - sprint,
  - slide,
  - dive,
  - mantle,
  - tiro,
  - ADS,
  - aspecto retrato.
- Movimento procedural do viewmodel:
  - sway,
  - bob,
  - inércia de mira,
  - dip de pouso,
  - recuo,
  - recarga,
  - troca,
  - slide,
  - dive,
  - prone supino,
  - mantle.

## 6. Mapas

### Setor Blackout — Campo de Provas 01

Definido em `src/game/levelData.ts`.

- Dimensões: `72m × 84m`.
- Spawn sul em `(0, 0, 26)`.
- Elementos:
  - muros de perímetro,
  - casamata com entrada larga,
  - plataforma elevada e rampa,
  - contêineres militares,
  - barreiras,
  - sacos de areia,
  - tambores,
  - caixas,
  - Humvee,
  - torre de observação,
  - estande de tiro,
  - refletores.
- Alvos reativos calibrados a **15m, 25m e 35m**.
- NPCs atualmente **desativados**. A ideia e o módulo de IA continuam preservados.

### Setor Porto — Dockyard 02

Definido em `src/game/levelDataMultiplayer.ts`.

- Mapa multiplayer distinto do campo de treinamento.
- Dimensões: `56m × 68m`.
- Formato alvo: **5v5 TDM**.
- Design de três rotas:
  - esquerda: beco estreito para CQB,
  - centro: praça aberta com plataforma disputada,
  - direita: passarela elevada para rifle/sniper.
- Simetria leste-oeste.
- Spawns protegidos no norte e sul.
- Catwalk tem duas rotas de acesso.
- Quebras de visão para evitar dominação de sniper.

## 7. IA, waves e PvE

Módulo preservado em `src/game/enemy.ts`:

- Patrulha por waypoints.
- Cone de visão.
- Linha de visão por raycast.
- Estados: `patrol → alert → engage`.
- Delay de reação.
- Tiro em burst com erro controlado.
- Tracer e áudio posicional.
- Dano no jogador.
- Headshot e torso.
- Morte procedural.
- Respawn.

`src/game/waves.ts` já define:

- Escala por wave: quantidade, HP, dano, precisão e reação.
- Intervalo de spawn.
- Drops:
  - munição,
  - vida,
  - expiração em `12s`,
  - raio de coleta `1.4m`,
  - `+30` munição,
  - `+25` HP.
- Precisão e score.

Pendência atual: reativar/integrar IA e waves a um modo PvE explícito sem afetar o campo de treinamento limpo.

## 8. Multiplayer

### Estado atual

O backend está em `server/index.ts`.

- WebSocket `ws`.
- Porta padrão: `3001`.
- Limite atual: `10 players`.
- Mensagens:
  - `join`,
  - `join_ack`,
  - `player_joined`,
  - `player_left`,
  - `state`,
  - `shot`,
  - `damage`,
  - `kill`,
  - `score`.
- Tipos em `src/game/multiplayer.ts`.
- Balanceamento simples de equipes Alpha e Bravo.
- Placar por kills, deaths e score.
- Vitória por limite de score.

### Limitações honestas

O multiplayer atual ainda é mais relay do que partida online completa. Ainda faltam:

- tick fixo autoritativo,
- reconciliação de movimento,
- predição client-side real,
- lag compensation real,
- validação server-side de hit,
- spawns por rodada,
- integração completa do MR12/economia,
- respawn de dano autoritativo,
- sobrevivência de sessão,
- lobby real,
- matchmaking real,
- migração de host não é objetivo porque o servidor deve ser autoritativo.

## 9. Sistema de partida inspirado em CS2

Em `src/game/matchSystem.ts`:

- Formato **MR12**:
  - 12 rodadas por metade,
  - primeiro time a **13** vence,
  - troca de lados após a rodada 12.
- Fases:
  - warmup,
  - freeze,
  - live,
  - round end,
  - half time,
  - match end.
- Tempo:
  - freeze: `15s`,
  - round: `115s`.
- Economia:
  - início: `$800`,
  - teto: `$16.000`,
  - vitória de rodada: `$3.250`,
  - loss bonus: `$1.400 → $3.400`,
  - passo de perda: `$500`,
  - recompensa por kill: `$100–$1.500`.
- Overtime definido:
  - 3 rodadas por metade,
  - vitória em 4,
  - dinheiro inicial `$10.000`.

Pendência: conectar essa estrutura ao loop autoritativo de rodadas no servidor e à UI real de partida.

## 10. Multi-agente e tribunal técnico

`src/game/agents.ts` define agentes especializados:

- `movement_sync`: sincronização, predição e buffer de interpolação.
- `combat_authority`: validação de dano e lag compensation.
- `interpolation`: entidades remotas renderizadas 100ms no passado.
- `anti_cheat`: velocidade e rate limit.
- `session_orchestrator`: orquestração de sessão.
- `performance_monitor`: tick rate e orçamento de rede/CPU.

O **Tribunal** decide por evidência:

- confiança mínima: `0.6`,
- mudanças reversíveis obrigatórias,
- orçamento por tick:
  - rede: `12.800 bytes`,
  - CPU: `8.000µs`.

O servidor já executa um loop simplificado do tribunal a cada 2 segundos e pode ajustar:

- tick rate,
- buffer de interpolação,
- client-side prediction,
- lag compensation.

Isso ainda precisa evoluir para medições reais de RTT, packet loss e CPU no servidor.

## 11. Renderização e refinamento gráfico

### Pipeline

- WebGL2 quando disponível.
- Renderer com tone mapping e color space correto.
- Cenas separadas para mundo e viewmodel.
- Render clear de depth para arma sem clipping em parede.
- `EffectComposer` com **render target MSAA 4x** em WebGL2.
- Passes:
  - render principal,
  - Unreal Bloom,
  - vinheta,
  - color grading.
- Não empilhar SMAA junto de MSAA porque borra textura.

### Presets gráficos

Em `src/game/graphicsPresets.ts`, inspirados em CoD Mobile:

| Preset | Shadow map | DPR | Anisotropy | Resolution scale | Grain | CA |
|---|---:|---:|---:|---:|---:|---:|
| Low | 1024 | 1.5 | 4 | 0.9 | 0.0 | 0.0 |
| Medium | 1536 | 1.5 | 8 | 1.0 | 0.03 | 0.3 |
| High | 2048 | 2.0 | 8 | 1.0 | 0.045 | 0.5 |
| Ultra | 2048 | 2.5 | 16 | 1.0 | 0.06 | 0.6 |

Regras gráficas:

- Mobile/coarse pointer tende a preset Low.
- Boost de FOV em viewport estreito.
- Resolução dinâmica reduz DPR se FPS cai abaixo de 42.
- Telemetria mostra FPS, draw calls e triângulos.
- Grain precisa permanecer sutil.
- Evitar serrilhado sem borragem excessiva.
- Corrigir bugs gráficos no motor, não escondendo o sintoma com filtro.

### Texturas

`src/game/textures.ts` cria proceduralmente:

- asfalto de concreto,
- bump de concreto,
- deserto,
- painel arquitetônico,
- metal corrugado,
- faixa de risco,
- alvo tático,
- contact shadow,
- placas de sinalização.

## 12. Acessibilidade e configurações

`src/game/settings.ts` e `src/game/accessibility.ts` cobrem:

- persistência em `arena_ai_settings_v1`,
- sanitização robusta de valores salvos,
- FOV 65–105,
- brilho,
- névoa,
- qualidade gráfica,
- resolução dinâmica,
- telemetria,
- auto-mantle,
- sprint assist,
- cor de crosshair:
  - branco,
  - âmbar,
  - verde,
  - ciano,
- hitmarker acessível,
- volume,
- sensibilidade de mouse,
- sensibilidade de input,
- deadzone de gamepad,
- inverter Y,
- haptics,
- opacidade touch,
- auto-sprint touch,
- escala de bob,
- escala de roll,
- escala de shake,
- FOV dinâmico on/off,
- vinheta de conforto,
- ponto central persistente,
- redução de sway.

Presets de conforto:

- `default`,
- `comfort`,
- `max`.

## 13. Entradas

### Teclado e mouse

- Mover: `WASD` / setas.
- Olhar: mouse.
- Sprint: `Shift`.
- Pular: `Espaço`.
- Agachar / Slide: `C` ou `Ctrl`.
- Deitar / Dive: `Z`.
- Atirar: `LMB`.
- ADS: `RMB`.
- Recarregar: `R`.
- Trocar arma: scroll ou `1–5`.
- Faca: `F` ou `V`.
- Pausar: `Esc`.
- Alternar touch overlay: `T`.

### Gamepad

- Deadzone radial.
- Curva de look.
- Suporte a Xbox, PlayStation e Switch.
- Detecção de conexão e rótulo.
- Haptics opcional.

### Touch

- Joystick esquerdo para movimento.
- Área direita para look.
- Fire, ADS, jump, crouch, prone, reload e switch.
- Auto-sprint opcional.
- Opacidade configurável.

## 14. TTK e balanceamento

`src/game/ttk.ts` calcula TTK em `10m`, `25m`, `50m` e `75m` para as 5 armas.

Regras:

- dano efetivo cai após alcance máximo,
- dano mínimo mantém `30%`,
- corpo tem `100HP`,
- headshot tem multiplicador,
- shotgun conta pellets,
- TTK não pode ser negativo ou infinito.

Pendência de balanceamento:

- recalibrar recoil, spread, ADS e movimento depois de testes reais.

## 15. Testes e qualidade

Suíte atual: **140 testes verdes**.

Cobertura atual inclui:

- física e colisão,
- jump, slide, dive, mantle e prone,
- armas e recarga,
- cancelamento de recarga,
- TTK,
- IA,
- waves e drops,
- multiplayer básico,
- partida MR12/economia,
- tribunal de agentes,
- Gunsmith,
- gráficos,
- acessibilidade,
- gamepad,
- touch,
- áudio,
- mapas,
- movimento procedural,
- modelos orgânicos.

Requisito de conclusão:

- `npm run lint`,
- `npm test`,
- `npm run build`,
- commit com evidência,
- push somente após verde.

## 16. Estado real e pendências

### Concluído

- Núcleo FPS jogável.
- Movimento avançado.
- Física modular.
- 5 armas funcionais.
- Gunsmith com stats reais.
- Faca rápida.
- Feedback de combate.
- Viewmodels procedurais.
- Mapa de treino.
- Mapa Setor Porto.
- Módulos de IA e waves.
- TTK base.
- Presets gráficos.
- Correções de aliasing e serrilhado.
- Telemetria de performance.
- Servidor multiplayer com sessões WebSocket, tick fixo e validação inicial de movimento.
- Sistema de partida CS2-like como módulo.
- Multi-agente e tribunal como módulo.
- Acessibilidade e conforto.
- 140 testes.

### Pendente

1. Multiplayer autoritativo real:
   - tick fixo,
   - server-side movement validation,
   - hit validation,
   - lag compensation,
   - client prediction,
   - reconciliation,
   - round loop MR12,
   - economia aplicada ao buy system,
   - respawn/round reset,
   - lobby.
2. Integrar IA/waves como modo PvE selecionável, sem reativar NPC no campo de treinamento.
3. K9 inimigo rápido melee, preservado como conceito.
4. Segundo mapa noturno ou variação com refletores.
5. Progressão local:
   - desbloqueio por score,
   - armas,
   - attachments,
   - desafios.
6. Desafios:
   - só pistola,
   - sem ADS,
   - headshot only.
7. Tutorial in-game curto:
   - mover,
   - slide,
   - ADS,
   - recarregar,
   - trocar arma.
8. Performance formal:
   - LOD,
   - culling,
   - instanciamento,
   - medição de draw calls antes/depois,
   - FPS médio e 1% low nos presets Low/Medium/High/Ultra.
9. Cobertura validada do mapa:
   - navegação,
   - rota,
   - cobertura alcançável,
   - spawn fairness.
10. Build final:
    - README atualizado,
    - controles atualizados,
    - vídeo curto de gameplay,
    - checklist de release.

## 17. Definition of Done

Uma tarefa só pode ser considerada concluída quando:

1. o código compila,
2. os 140 testes passam,
3. o build de produção passa,
4. o comportamento foi verificado no contexto correto,
5. mobile não regrediu,
6. o motor gráfico não recebeu gambiarra visual para esconder bug,
7. os sistemas preservados não foram removidos,
8. o commit tem escopo único,
9. o README ou documentação relevante foi atualizada quando necessário,
10. tudo foi enviado ao `origin/main`.

## 18. Prioridade atual

A prioridade principal é transformar o multiplayer atual em partida online competitiva real:

1. servidor autoritativo completo com reconciliação, predição e hit validation,
2. reconciliação e predição de movimento,
3. hit validation e lag compensation,
4. loop MR12 com economia,
5. integração do mapa Setor Porto,
6. UI de lobby, placar e fim de partida,
7. otimização por telemetria real,
8. testes automatizados para cada regra de rede,
9. tuning de performance,
10. somente depois disso, novas features de conteúdo.

## 19. Estilo de decisão

Ao escolher entre abordagens:

1. Prefira simplicidade testável sobre abstração prematura.
2. Prefira autoridade no servidor sobre confiança no cliente.
3. Prefira correção de causa raiz sobre patch visual.
4. Prefira mobile estável sobre efeito bonito caro.
5. Prefira dados medidos sobre impressão.
6. Prefira módulos pequenos e testáveis sobre mudança monolítica.
7. Não agrupe tarefas independentes para “economizar commit”.

Use este documento como prompt-mestre. Ele representa o estado real do projeto, as regras do processo, os sistemas já implementados e as pendências que ainda definem o desenvolvimento do Project Blackout.


## 20. Diretriz de produto — Contract Wars Design Framework

A direção de produto passa a integrar a filosofia de design de Contract Wars: FPS militar com combate tático, arsenal customizável, operadores/especializações, progressão, contratos, economia e modalidades PvP/PvE. O produto deve manter identidade própria e não copiar código, mapas, personagens, facções, interface, áudio ou assets proprietários da referência.

Documentos normativos complementares:
- `docs/CONTRACT_WARS_DESIGN_FRAMEWORK.md`: visão de produto, arquitetura Android WebView, pipeline artístico, progressão, economia, multiplayer, roadmap e homologação.
- `docs/ARENA_AI_EXECUTION_ORDER.md`: prompt operacional completo, comandos de inspeção/validação, fases, critérios de aceitação, commits, publicação e formato de relatório.

### 20.1 Regras de integração

1. Evoluir o código existente; não reconstruir o projeto.
2. Código e testes determinam o estado real. Não declarar funcionalidade concluída por estar apenas documentada.
3. Preservar React, TypeScript, Vite, Three.js e WebGL 2 como stack atual, salvo RFC técnica e aprovação.
4. Android WebView é a plataforma prioritária e precisa de validação em dispositivo real.
5. Auditar módulos existentes antes de criar equivalentes.
6. Integrar arsenal, inventário, progressão, contratos, economia e modos em ciclos completos.
7. Manter o MR12 como modalidade independente; não apresentá-lo como reprodução histórica de Contract Wars.
8. Auditar o backend WebSocket atual antes de considerar migração para Colyseus ou outra solução.
9. Usar Blender e glTF/GLB no pipeline artístico, com otimização mobile e aprovação de concept/blockout antes de produção definitiva.
10. O tribunal multiagente pode diagnosticar e recomendar; não pode alterar parâmetros competitivos de produção sem homologação.
11. Não iniciar produção definitiva de novas funcionalidades durante a Fase 0.

### 20.2 Próxima execução obrigatória

A próxima ordem ao Arena AI é a **Fase 1 — Fundação Android WebView**, conforme `docs/ARENA_AI_EXECUTION_ORDER.md` e `docs/ANDROID_WEBVIEW_TEST_PLAN.md`.

A auditoria deve:
- confirmar branch, commit e working tree;
- inventariar código, módulos, assets e testes;
- executar lint, suíte de testes e build;
- comparar documentação com implementação;
- classificar cada sistema como implementado, parcial, desativado, desconectado ou pendente;
- avaliar riscos de Android WebView, arte, multiplayer, IA e progressão;
- produzir `docs/audits/PROJECT_STATE_AUDIT.md`.

A Fase 1 exige validação por tarefa; homologação em WebView físico não pode ser substituída por preview desktop. Ao concluir, apresentar evidências e aguardar nova ordem.
