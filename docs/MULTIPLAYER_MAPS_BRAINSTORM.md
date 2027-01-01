# Pool de Mapas Multiplayer — Brainstorm de 5 Mapas

## Objetivo

Definir uma rotação competitiva de 5 mapas para partidas multiplayer 5v5 (TDM MR12,
economia CS2 existente), com identidades de gameplay distintas, tamanhos variados e
performance garantida em Android WebView. Nenhum conceito copia layout, nomes ou assets
de jogos existentes; as referências visuais servem apenas de direção artística.

Este documento complementa `SHOOTHOUSE_MULTIPLAYER_BRAINSTORM.md` (detalhamento do
mapa 2) e registra apenas a visão do pool. Nada altera sistemas existentes.

## Visão geral do pool

| # | Mapa | Tema | Tamanho | Alcance dominante | Ritmo | Status |
|---|---|---|---|---|---|---|
| 1 | Setor Porto | Porto de cargos urbano | 56×68 m | Misto | Médio | Implementado |
| 2 | ShootHouse — Mata Casa 07 | Instalação de treino CQB | 48×56 m | Curto | Alto | Brainstorm feito |
| 3 | Posto Siroco | Outpost desértico | 64×72 m | Longo | Baixo | Proposto |
| 4 | Galpão 40 | Armazém noturno | 44×52 m | Curto | Muito alto | Proposto |
| 5 | Rota 213 | Rua urbana de trânsito | 52×64 m | Médio | Médio | Proposto |

Regra de rotação: cada mapa deve recompensar um arsenal diferente — Porto equilibra,
ShootHouse favorece SMG/shotgun, Siroco favorece L96/rifle, Galpão 40 é o mapa da
shotgun/SMG/faca, Rota 213 recompensa rifle de médio alcance e granadas.

## Mapa 3 — Posto Siroco (`?map=siroco`)

**Referências:** `mp_ref_desert_outpost_compound.jpg`, `mp_ref_desert_outpost_isometric.jpg`.

Outpost militar desativado no deserto: muros baixos de adobe, duas torres de vigia,
tanque de água central e pátios abertos com sacos de areia. O mapa de longa distância
do pool — aqui o L96 domina as travas externas, e a movimentação entre coberturas é
o core skill.

```text
SPAWN BRAVO (Norte)
──────────────────────────────
MURALHA OESTE | PÁTIO CENTRAL | LINHA DE CREST LESTE
rifle/rotações | tanque+galpão | colinas elevadas
──────────────────────────────
SPAWN ALPHA (Sul)
```

- **Muralha Oeste:** corredor de adobe com 3 travas de 12–18 m; SMG pune o avanço.
- **Pátio Central:** tanque de água + galpão de manutenção; único bloco interno,
  com duas portas opostas e janela de workshop.
- **Linha de Crest Leste:** duas colinas assimétricas (norte mais alta); cada torre
  tem escada de subida e salto de emergência — proibido torre sem contra-rota.
- **Fairness:** travas externas nunca apontam para spawn; crest com barreira de 0,9 m
  que exige exposição para atirar; cruzamento central de 22 m com fumaça esperada.
- **Modos-alvo:** TDM, Dominação (pontos no pátio, crest e muralha sul).

## Mapa 4 — Galpão 40 (`?map=galpao40`)

**Referências:** `mp_ref_warehouse_night_interior.jpg`, `mp_ref_warehouse_night_hall.jpg`.

Armazém logístico à noite, iluminado por refletores de sódio e faróis de veículos.
Mapa CQB mais puro do pool: corredores de prateleiras, contêineres empilhados e um
mezanino de escritório. Refletores como zonas de luz destrutiva (ofuscam a silhueta
sem apagar a cena) — reaproveita o sistema de floodlights do Porto.

```text
SPAWN BRAVO (Doca Norte)
──────────────────────────────
CORREDOR A | NAVE CENTRAL | MEZANINO E PRATELEIRAS
paletes    | força bruta  | verticalidade
──────────────────────────────
SPAWN ALPHA (Recepção Sul)
```

- **Corredor A:** paletes duplos, largura 3 m; shotgun e faca dominam.
- **Nave Central:** 24 m abertos com contêiner como ilha central; travas curtas
  para forçar fight rápido, nunca deadlock de sniper.
- **Mezanino:** escritório de vidro (MeshPhysicalMaterial se o orçamento de GPU
  permitir; alternativa: alvenaria) sobre a recepção — domina a entrada sul, mas tem
  escada externa e escada de incêndio como contra-rota.
- **Fairness:** distância máxima de visão 26 m; nenhum corredor sem saída lateral;
  refletores não cegam o próprio dono da posição.
- **Modos-alvo:** TDM, S&D (bombsite no mezanino e na doca).

## Mapa 5 — Rota 213 (`?map=rota213`)

**Referência:** `mp_ref_cod_mw4_transit_213.jpg`.

Rua urbana de trânsito travado: ônibus articulado tombado no meio, carros abandonados,
 toldos de comércio e um viaduto sobre a avenida. O mapa de médio alcance tático —
recompensa posicionamento, granadas e rotações pelo viaduto.

```text
SPAWN BRAVO (Terminal Norte)
──────────────────────────────
CALÇADA OESTE | AVENIDA CENTRAL | VIADUTO LESTE
toldos/lojas  | ônibus + carros | passarela superior
──────────────────────────────
SPAWN ALPHA (Pátio Sul)
```

- **Calçada Oeste:** lojas com toldos e vitrines quebradas; fight de 8–20 m
  com muito quebra-visão.
- **Avenida Central:** ônibus tombado divide a avenida em dois vãos de 6 m;
  carros como cobertura destrutível futura (fase 2, sem mudar colisão agora).
- **Viaduto Leste:** passarela elevada com 4 aberturas de piso para atirar de baixo;
  rampas em ambas as cabeças, sem escada única.
- **Fairness:** viaduto não enxerga pátios de spawn; toldos bloqueiam torso
  (cobertura de 1,1 m) e criam rotas de fuga em zigue-zague.
- **Modos-alvo:** TDM, Dominação, Futuro CTX (escolta de veículo pela avenida).

## Orçamento técnico por mapa (Android WebView)

| Item | Alvo | Teto |
|---|---|---|
| Triângulos da cena | 15k | 25k |
| Draw calls | 20 | 40 |
| Props repetidos | `InstancedMesh` | — |
| Texturas | 512–1024 px | 2048 px (hero) |
| Colisores | ≤ 60 boxes/ramps | 80 |
| Build time alvo | greybox 1 dia/art 2 dias | — |

Assets novos (contêineres, sacos, tambores, cercas) reutilizam o catálogo procedural
existente e os templates de prop com clone/geometria compartilhada. Nenhum mapa novo
exige modelo autoral antes da fase de art pass.

## Pipeline de implementação

1. **Blockout lógico** (`levelData.ts`/`levelDataMultiplayer.ts`): colisores, spawns,
   minimapa e parâmetro `?map=`. Sem visual, só box.
2. **Validação de rotas**: teste automatizado de alcançabilidade entre spawns e
   cobertura em cada ponto do mapa (mesmo gate do item 19 do roadmap).
3. **Art pass**: props instanciados, texturas procedurais, iluminação por preset.
4. **Playtest de ritmo**: confronto alvo por lane (Siroco 25–45 m, Galpão 5–15 m,
   Rota 15–30 m) medido com o overlay de telemetria existente.
5. **Gate de performance**: FPS médio e 1% low nos presets Baixo–Ultra antes de
   liberar o mapa para matchmaking.

## Ordem sugerida

1. Siroco (menor dependência visual, valida longa distância + refletores de dia).
2. Galpão 40 (reaproveita floodlights e valida mapa noturno/interno).
3. Rota 213 (mais complexo: viaduto + rua, maior contagem de props).

ShootHouse segue antes dos três, conforme seu próprio documento.
