# PROJECT BLACKOUT — Brainstorm completo e revisão de aderência

**Objetivo:** unificar a visão de produto, as referências visuais, os sistemas atuais e os próximos passos em um único documento de decisão. Este arquivo não substitui `docs/ARENA_AI_EXECUTION_ORDER.md`; ele alimenta a ordem de execução com uma visão mais ampla.

## 1. Promessa do jogo

**PROJECT BLACKOUT é um FPS militar moderno, rápido e legível, com combate reativo em primeira pessoa, gunplay tático, mapa de multiplayer autoritativo e progressão coerente em Android WebView.**

Fórmula central:

```text
MOVIMENTO EXPRESSIVO
  + GUNPLAY LEGÍVEL E REATIVO
  + INFORMAÇÃO CLARA NO HUD
  + PROGRESSÃO COM IDENTIDADE
  + SERVIDOR AUTORITATIVO NO PvP
  = MASTER LOOP DO BLACKOUT
```

O jogo deve parecer **rápido sem ser caótico**, **tático sem ser travado**, e **realista na leitura visual sem sacrificar performance mobile**.

## 2. Pilares de experiência

| Pilar | Regra de design |
|---|---|
| **Momentum** | O jogador encadeia sprint, slide, salto, dive e ADS sem travar o controle. |
| **Reação** | Tiro, hit, kill, dano e morte respondem no primeiro frame útil. |
| **Leitura** | Cada tela, arma, mapa e som deve dizer o que aconteceu sem poluir a tela. |
| **Identidade** | Cada arma, classe, mapa e modo tem papel claro e contra-estratégia. |
| **Progressão honesta** | Vantagem vem de jogo, não de compra. Itens pagos são cosméticos. |
| **Mobile-first** | Toda decisão deve funcionar em Android WebView antes de virar conteúdo final. |
| **Servidor autoritativo** | No PvP, movimento, tiro, dano, score, economia e recompensa são validados no servidor. |
| **Sustentabilidade** | Conteúdo só entra se passar por performance, acessibilidade e balanceamento. |

## 3. Loops de jogo

### 3.1 Segundo a segundo — combate

```text
 Ler ameaça
   → reposicionar / usar cobertura
   → ganhar ângulo
   → disparar
   → receber feedback imediato
   → confirmar kill ou quebrar linha de visão
   → recarregar / trocar / rotar
```

Requisitos:

- Input buffer para pulo, slide, recarga e troca.
- Nenhuma animação bloqueia hitbox ou disparo.
- Feedback simultâneo: muzzle flash, câmera, som, viewmodel, hitmarker e haptic.
- A leitura visual precisa funcionar com o dedo sobre a tela.

### 3.2 Minuto a minuto — partida

```text
 Spawn seguro
   → rota escolhida
   → controle de lane
   → duelos e rotações
   → objetivo / eco de economia
   → fechamento de rodada
```

Requisitos:

- Rotas de ataque, flanco e rotação claras.
- Nenhum spawn deve expor o jogador antes do primeiro input.
- A economia por rodada é separada da economia metajogo.
- O ritmo tem três fases: abertura, controle e fechamento.

### 3.3 Sessão — do título ao fim

```text
 Título
   → seleção de modo/mapa
   → operador e loadout
   → partida
   → estatística
   → XP, créditos e desafios
   → Gunsmith / inventário
   → próxima partida
```

Cada etapa precisa estar funcional, não apenas visual.

### 3.4 Metajogo — temporada

```text
 Jogar
   → XP de conta e de arma
   → créditos soft
   → desbloqueios
   → contratos
   → passe
   → cosméticos e loadout
```

Itens vendidos nunca alteram stats.

## 4. Movimento

### 4.1 Base

- Andar, sprint, pular, agachar, deitar, supino, crawl.
- Omni-sprint, slide 360°, slide cancel, dolphin dive e mantle.
- Coyote time, jump buffer e aceleração direcional.
- Transições não bloqueantes.

### 4.2 Sensação

- Landing dip proporcional ao impacto.
- FOV kick no sprint, slide, dive e queda.
- Roll de câmera proporcional ao strafe.
- Inércia de mira diferente por arma.
- Movimento altera spread, bob e dificuldade de controle.

### 4.3 Regras de combate

- Slide é evasivo, não invulnerabilidade.
- Dive é arriscado e cobra recuperação.
- Mantle abre rota, mas mantém exposição durante o vault.
- Todo ganho de mobilidade deve ter risco ou penalidade.

## 5. Gunplay

### 5.1 Regras

- Cada arma tem identidade clara de dano, cadência, alcance, recoil, ADS e mobilidade.
- TTK validado por distância antes de subir conteúdo.
- Spread é resultado de stance, movimento, ADS, bloom e attachments.
- Hitzone: cabeça, peito, estômago e membros.
- O servidor decide dano autoritativo no PvP.

### 5.2 Feedback obrigatório

| Evento | Feedback |
|---|---|
| Disparo | Muzzle flash, som, camera punch, viewmodel kick, haptic. |
| Hit | Hitmarker, som, flinch e partícula. |
| Headshot | Cor e som distintos. |
| Kill | Confirmação visual, áudio e score. |
| Multi-kill | Feedback escalonado e slow-mo controlado. |
| Dano tomado | Vinheta, indicador direcional, flinch e haptic. |

### 5.3 Arsenal

Arsenal atual e planejado:

| Classe | Armas |
|---|---|
| Assault | MK18, AKR-74, Vantage-50 |
| SMG | MP5, Vector-9, P90-Compact |
| Shotgun | M870, Breach-12 |
| Sniper/DMR | L96, Longbow DMR |
| Pistol | M9/CORP-9, Judge-357, Sting-9 |
| Melee | Faca, Kunai |

Cada arma deve ter:

- silhueta própria;
- curva de recoil própria;
- viewmodel e world model;
- áudio próprio;
- papel tático claro;
- balanceamento por TTK.

## 6. Gunsmith, inventário e economia

### 6.1 Gunsmith

- Slots já previstos: muzzle, barrel, optic, stock, perk, laser, underbarrel, ammunition e rear grip.
- Toda escolha tem ganho e perda.
- Attachments mudam stats reais, não apenas visual.
- Preview deve mostrar o mesmo modelo/proporção da partida.

### 6.2 Inventário

- Ownership por item.
- Loadout por arma persistente.
- Desbloqueio por nível, desafio ou contrato.
- Schema versionado e sanidade local.

### 6.3 Economia

Separar sempre:

1. Economia de partida (MR12 / buy system).
2. Economia metajogo (XP, créditos, loja, passe).
3. Recompensa de contrato.
4. Recompensa de desafio.
5. Entitlements online.

No multiplayer, o servidor valida posse, compra, recompensa e economia.

## 7. Operadores e classes

### 7.1 Direção

Operadores são militares com identidade original, sem copy de IP existente. O foco é silhueta, material, leitura no mapa e papel de gameplay.

### 7.2 Proposta

| Operador | Papel |
|---|---|
| Assault | Duas armas primárias, versatilidade. |
| CQB | SMG/shotgun, mobilidade e breaching. |
| Marksman | DMR/sniper, informação e controle. |
| Support | Munição, área de controle e resistência. |
| Recon | Inteligência, movimento rápido e marcação. |

Nenhum operador deve quebrar balanceamento. Habilidades são ferramentas, não auto-kill.

## 8. IA e PvE

### 8.1 Base atual preservada

- Patrulha por waypoints.
- Cone de visão.
- Linha de visão.
- Estados patrol → alert → engage.
- Burst de tiro com erro.
- Morte e respawn.

### 8.2 Evolução necessária

| Camada | Meta |
|---|---|
| Navegação | Pathfinding real, não só waypoints. |
| Percepção | Ruído, luz, última posição vista, memória de ameaça. |
| Combate | Cobertura, suppress, flanqueio e recuo. |
| Comunicação | Inimigos avisam aliados próximos. |
| Variedade | Assaltante, CQB, marksman, suppressor, K9. |
| Orquestração | Diretor de enccontro controla intensidade e pacing. |

O campo de treinamento permanece sem NPCs. A IA é modo selecionável.

## 9. Multiplayer

### 9.1 Princípios

- Servidor autoritativo.
- Tick fixo documentado.
- Predição do cliente com reconciliação.
- Interpolação de jogadores remotos.
- Lag compensation limitada.
- Validação de movimento, tiro, dano, score e economia.
- Anti-cheat básico já no protocolo.

### 9.2 Modos

| Modo | Prioridade |
|---|---|
| Team Deathmatch | Já tem base. |
| MR12 / rodadas | Regras existentes, precisa integração real. |
| Elimination | Alta. |
| Dominação | Média. |
| Search & Destroy | Média. |
| PvE Waves | Reativar depois do PvP autoritativo. |

### 9.3 Estado atual

O servidor atual ainda é relay com validação parcial de movimento. Não deve ser tratado como servidor autoritativo completo. A próxima fase precisa fechar:

1. sessão e identidade;
2. reconciliação de movimento;
3. validação de tiro/dano;
4. respawn autoritativo;
5. placar e fim de partida;
6. lobby/matchmaking;
7. persistência de resultado.

## 10. Mapas

### 10.1 Filosofia

Todo mapa precisa responder:

- Onde começo?
- Para onde vou?
- Onde pode aparecer o inimigo?
- Onde quebro linha de visão?
- Onde tenho desvantagem?
- Como rotaciono?
- O que o mapa recompensa?

### 10.2 Pool

| Mapa | Alcance | Ritmo |
|---|---|---|
| Proving Ground | Treino | Curto |
| Setor Porto | Misto | Médio |
| ShootHouse | Curto | Alto |
| Posto Siroco | Longo | Baixo |
| Galpão 40 | Curto | Muito alto |
| Rota 213 | Médio | Médio |

### 10.3 Regras de produção

1. Greybox primeiro.
2. Rotas e coberturas validadas por teste.
3. Spawn seguro.
4. Contra-rota para posição elevada.
5. Nenhuma lane sem quebra de visão.
6. Instancing para props repetidos.
7. Colisão simplificada separada da malha visual.
8. Gate de performance antes de matchmaking.

## 11. HUD e interface

### 11.1 Hierarquia

1. Ameaça imediata.
2. Vida e munição.
3. Objetivo e tempo.
4. Mini-mapa.
5. Telemetria secundária.
6. Cosmético e contexto.

### 11.2 Mobile

- Joystick esquerdo, mira direita.
- Fire, ADS, jump, crouch, prone, reload e switch em áreas acessíveis.
- HUD editável com escala e opacidade.
- Deadzone radial e curva de sensibilidade.
- Sem elementos invisíveis atrás do dedo.
- Suporte a gyro futuramente.

### 11.3 Gamepad

- Deadzone radial.
- Curva de mira com precisão perto do centro.
- Mapeamento consistente entre Xbox, PlayStation e Switch.
- Suporte aADS toggle e hold.

## 12. Áudio

Áudio precisa ser informação, não decoração.

| Camada | Função |
|---|---|
| Disparo | Identificar classe e direção. |
| Passos | Localizar ameaça. |
| Recarga | Aviso tático. |
| Impacto | Material e acerto. |
| UI | Confirmação rápida e discreta. |
| Ambiente | Escala do mapa. |
| Música | Pacing, não hype constante. |

Cada som deve ter variação de pitch, camada de punch e tail coerente com o ambiente.

## 13. Direção visual

### 13.1 Referências internas

Já versionadas no repositório:

- `docs/REFERENCE_MANIFEST.json`
- `docs/reference-application.md`
- `docs/WEAPONS_MODELING_VISUAL_MAP.md`
- `docs/REALISTIC_MODELING_RESEARCH.md`
- `docs/SIGHT_MODELING_RESEARCH.md`
- `docs/assets/ads-reference-board.jpg`
- `docs/assets/sight-modeling-reference-board.svg`
- `docs/assets/full-development-brainstorm-board.svg`

### 13.2 Referências visuais coletadas

As capturas abaixo ficam fora do Git para evitar material protegido. Servem como leitura de UX e composição.

| Tema | Arquivos locais | Fontes |
|---|---|---|
| HUD militar | `image-search/military-fps-hud-crosshair-minimap-game--*.jpg` | gameassetdeals.com, syntystore.com |
| Layout tático top-down | `image-search/top-down-military-tactical-map-layout-ga-*.jpg` | worldofleveldesign.com |
| Gunsmith | `image-search/fps-gunsmith-weapon-customization-ui-ref-*.jpg` | devforum.roblox.com, fab.com |
| Viewmodel/ADS | `image-search/first-person-shooter-weapon-viewmodel-ad-*.webp`, `image-search/first-person-shooter-weapon-viewmodel-ad-2.png` | nexusmods.com, steamcommunity.com |
| Mobile HUD | `image-search/mobile-fps-touch-controls-hud-layout-ref-*` | bittopup.com, activeplayer.io |
| Progressão/passe | `image-search/game-progression-economy-season-pass-ui--*.png` | behance.net, create.roblox.com |

Uso permitido: proporção, hierarquia, densidade, composição e ritmo de UI.  
Uso proibido: cópia de arte, fonte, layout literal, nome, marca ou asset.

## 14. Pipeline de arte

### 14.1 Fluxo padrão

```text
 REFERÊNCIA
   → BLOCKOUT
   → LOW-POLY
   → UV
   → BAKE
   → PBR
   → GLB
   → ENGINE
   → VALIDAÇÃO VISUAL
   → PERFORMANCE
```

### 14.2 Regras

- Unidade em metros.
- Forward `-Z`.
- Origem no gameplay root.
- Viewmodel separado do world model.
- ORM empacotado quando possível.
- Normal map para detalhe fino.
- Sem formas primitivas como arte final.
- Cada asset tem orçamento de triângulos, textura e draw calls.

## 15. Arquitetura técnica

### 15.1 Stack

- React + TypeScript + Vite.
- Three.js + WebGL2.
- Web Audio API.
- Node.js + Express + `ws`.
- Capacitor para Android.
- Node test runner.

### 15.2 Regras de arquitetura

- Evoluir `FpsEngine`, não reconstruir do zero.
- Extrair módulos quando um assunto crescer.
- Não duplicar física no cliente e servidor.
- Compartilhar contratos de movimento, tiro, dano e score.
- Separar runtime de conteúdo.
- Descartar geometria, material, textura e listener corretamente.
- Nenhum sistema depende de detalhe interno de outro sem contrato claro.

### 15.3 Performance Android

Prioridades:

1. Cap de DPR.
2. Draw calls abaixo do teto.
3. Instancing.
4. Culling.
5. LOD.
6. Menos materiais duplicados.
7. KTX2 quando o pipeline suportar.
8. BVH quando o raycast contra geometria pesada justificar.
9. Descarte explícito de recursos.
10. Teste térmico em sessão longa.

### 15.4 Compatibilidade

Nenhum claim Android é válido sem:

- dispositivo físico;
- versão de WebView;
- FPS médio;
- 1% low;
- teste de pausa/retomada;
- teste de rotação;
- contexto WebGL perdido/restaurado;
- touch real;
- memória e temperatura.

## 16. Acessibilidade

| Recurso | Requisito |
|---|---|
| Daltonismo | Hitmarker e cores de time distinguíveis. |
| Movimento | Reduzir bob, roll, FOV punch e shake. |
| Controle | ADS toggle/hold, sprint toggle/hold, sensitividade separada. |
| Áudio | Volume por camada e feedback visual redundante. |
| HUD | Escala, opacidade e layout editável. |
| Leitura | Contraste suficiente em dia, noite e mapa interno. |

## 17. Onboarding

O tutorial deve ser curto e dentro do jogo:

1. mover e olhar;
2. sprint e slide;
3. slide cancel;
4. jump e mantle;
5. disparo e ADS;
6. recarga e troca de arma;
7. faca;
8. controle de range;
9. objetivo do modo;
10. HUD e configuração rápida.

Deve terminar em menos de três minutos, sem blocar o acesso ao jogo.

## 18. Métricas

### 18.1 Gameplay

- TTK por arma e distância.
- Kill por lane.
- Taxa de headshot.
- Mortes no spawn.
- Tempo até primeiro engajamento.
- Taxa de uso por arma.
- Taxa de vitória por lado do mapa.

### 18.2 Performance

- FPS médio.
- 1% low.
- Frame time p95.
- Draw calls.
- Triângulos.
- VRAM estimada.
- Uso de CPU.
- Temperatura.
- Consumo de bateria.

### 18.3 UX

- Tempo até primeira partida.
- Abandono no título.
- Erro de input touch.
- Número de acertos por botão.
- Configuração de HUD mais usada.

## 19. Live ops

- Temporada com tema visual.
- Desafios diários e semanais.
- Contratos por nível.
- Rotação de mapas.
- Modo por fim de semana.
- Balanceamento por dados.
- Passe gratuito e premium cosmético.
- Sem loot box no lançamento.

## 20. Anti-cheat e integridade

Mínimo para release:

- validação server-side de movimento;
- validação server-side de tiro;
- rate limit por mensagem;
- rejeição de estado impossível;
- escala de dano no servidor;
- sessão por jogador;
- placar autoritativo;
- rollback de recompensa duplicada.

Não prometer anti-cheat robusto antes desses sistemas existirem.

## 21. Revisão do jogo atual

### 21.1 O que já está forte

| Sistema | Estado |
|---|---|
| Movimento avançado | Implementado e coberto por testes. |
| Slide/dive/mantle | Implementado. |
| ADS e viewmodel por arma | Implementado. |
| Gunplay inspirado em CODM | Implementado. |
| Gunsmith com modificadores reais | Implementado. |
| HUD móvel e editor | Implementado. |
| Touch, teclado e gamepad | Implementados. |
| Áudio por material | Implementado. |
| Acessibilidade básica | Implementada. |
| Progressão local | Implementada. |
| Cinco mapas multiplayer/treino | Implementados como greybox funcional. |
| Miras com retículo em canvas | Implementadas. |

### 21.2 O que está parcial

| Sistema | Estado atual | Falta |
|---|---|---|
| Multiplayer | Relay funcional | Servidor autoritativo, reconciliação, tiro autoritativo, lobby, matchmaking. |
| IA | Módulo preservado | Navegação real, cobertura, comunicação e orquestração. |
| Assets | Modelos procedurais | Modelos autorais GLB, LODs e pipeline final. |
| Attachments | Stats funcionam | Modelos visuais por attachment. |
| Economia | Regras básicas e progressão local | Persistência online e entitlements. |
| Operadores | Blockout funcional | Identidade, rig final e animações. |
| Mapas | Layout lógico | Art pass, balançamento real e teste térmico. |

### 21.3 O que não está pronto

| Sistema | Motivo |
|---|---|
| PvP competitivo | Backend ainda não autoritativo. |
| Ranked | Sem matchmaking e persistência de resultado. |
| Temporada completa | Sem backend de economia/entitlement. |
| PvE final | IA sem pathfinding real. |
| Claim Android final | Sem evidência em WebView físico. |
| Release RC | Sem teste prolongado, telemetria e checklist de release. |

## 22. Veredito de aderência

**O jogo está bem alinhado aos pilares de gameplay local e sensação de combate. A fundação de movimento, gunplay, HUD, mobile UX, gunsmith e mapas já é real.**

**O maior risco não é falta de ideias: é dispersão.** O próximo desenvolvimento deve consolidar antes de expandir.

Prioridade correta:

1. **Vertical slice visual e funcional** — arma, operador, mapa, HUD e combate.
2. **Multiplayer autoritativo mínimo** — movimento, tiro, dano, score e respawn.
3. **PvE selecionável** — reativar IA com navegação real.
4. **Progressão integrada** — XP, contratos, inventário e persistência.
5. **Conteúdo adicional** — mapas, armas e modos só depois disso.

## 23. Plano de consolidação

### Fase A — Qualidade do combate

- TTK e recoil por arma.
- Feedback por calibre.
- Viewmodel e miras.
- Materiais e iluminação.
- Performance por preset.

### Fase B — Vertical slice

- Uma arma de cada classe.
- Um operador original.
- Um mapa multiplayer principal.
- Um fluxo completo de título → partida → estatística.
- Um fluxo completo de loadout → Gunsmith → partida.

### Fase C — Multiplayer mínimo autoritativo

- Sessão.
- Tick fixo.
- Movimento validado.
- Tiro/dano validado.
- Respawn e placar autoritativos.
- Reconciliação e interpolação.
- Telemetria de rede.

### Fase D — Progressão

- XP de conta.
- XP de arma.
- Contratos.
- Inventário.
- Gunsmith persistente.
- Persistência online segura.

### Fase E — Conteúdo

- Mapas restantes.
- Armas restantes.
- Operadores por classe.
- Modos adicionais.
- PvE waves.

## 24. Critérios de aceitação do projeto

Nenhuma feature deve virar "pronta" sem:

1. testes automatizados;
2. build verde;
3. validação visual;
4. performance medida;
5. teste mobile ou bloqueio explícito;
6. documentação atualizada;
7. commit único e reversível;
8. evidência real, não alegação.

## 25. Primeiro próximo passo

Recomendação: **executar a Fase B — Vertical slice** antes de adicionar mais armas, mapas ou modos.

Meta da vertical slice:

```text
 Um operador
   + Uma arma por classe
   + Um mapa principal
   + HUD limpa
   + Controles mobile completos
   + Gunplay consistente
   + Áudio e feedback
   + Fluxo completo de partida
   + Testes e evidência de performance
```

Somente depois disso o jogo está pronto para evolução de multiplayer competitivo e live ops.

## 26. Painel visual original

O painel abaixo resume a visão e é material autoral do projeto:

`docs/assets/full-development-brainstorm-board.svg`

Ele mostra o master loop, os pilares, os sistemas e os gates de release.
