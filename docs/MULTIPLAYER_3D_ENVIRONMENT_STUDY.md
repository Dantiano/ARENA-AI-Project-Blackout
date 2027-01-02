# Estudo 3D — Cenários e Mapas Multiplayer

## 1. Objetivo
Definir como transformar os layouts multiplayer já existentes em ambientes 3D
legíveis, competitivos e performáticos no Three.js. O estudo cobre fluxo de
jogador, geometria, arte de ambiente, luz, otimização e validação. O lobby
multiplayer agora lista **Setor Porto**, **Posto Siroco**, **Galpão 40** e
**Rota 213**.

## 2. Princípios de design
1. **Três rotas com propósito**
   - Rota ofensiva: avanço direto, tempo de engajamento baixo.
   - Rota técnica: cobertura média e flanco alternativo.
   - Rota de rotação: conexão rápida entre spawns e power positions.
2. **Power position sempre com contraponto**
   - Toda torre, mezanino ou catwalk precisa de outra posição equivalente no lado
     oposto e rota que permita desalojar o jogador sem exploit.
3. **Distâncias de engajamento variadas**
   - 5–12 m para SMG/shotgun, 15–30 m para rifle/DMR e visuais controlados
     acima de 30 m apenas em áreas abertas.
4. **Cobertura legível**
   - Cobertura dura bloqueia dano e visão; cobertura baixa divide combate em
     “peek, disparar, recolher”. Nenhuma rota crítica pode ficar vazia por mais
     de 8 m sem pausa ou cobertura.
5. **Spawn seguro e reutilizável**
   - Spawn fora da linha de visão direta, com ao menos duas saídas e avaliação
     de inimigos próximos antes da escolha do ponto.
6. **Landmark único por área**
   - Cada zona precisa de um sinal visual imediato: guindaste, ônibus tombado,
     contêiner vermelho, mezanino envidraçado, tanque d’água ou viaduto.

## 3. Pipeline de produção 3D
### Fase A — Greybox jogável
- Geometria: chão, paredes, rampas, cobertura e volumes de colisão.
- Escala real: corredor 2,2–3,0 m; porta 0,9–1,2 m; cobertura baixa 1,0–1,1 m;
  cobertura alta 2,2–2,6 m; degrau entre 0,25 e 0,35 m.
- Textura de debug com grid para leitura de escala.
- Teste obrigatório: mover, correr, pular, escorregar, escalar, mirar e recuar.

### Fase B — Auditoria de mapa
- Heatmap de rotas em partidas reais ou bots.
- Verificação de conectividade: todos os spawns alcançam o centro sem rota morta.
- Verificação de linha de visão: nenhuma posição enxerga o spawn oposto.
- Verificação de repetição: cada power position tem contraponto e rota de flanco.
- Ajuste de visuais longos com cobertura escalonada, curvas e vegetação/props.

### Fase C — Kit modular
- Módulos: parede reta, canto, porta, janela, rampa, plataforma, pilar, cobertura
  baixa, contêiner, saco de areia e barreira.
- Regras: grid métrico, pivô previsível, colisão simples, UV por módulo.
- Cada kit tem “breakers” visuais para evitar repetição óbvia.
- Peças compartilham material/atlas para reduzir draw calls.

### Fase D — Arte de ambiente
- PBR: albedo/normal/roughness/metalness/AO, com roughness variando por uso.
- Grandes superfícies usam tiling; bordas, sujeira e transições usam trim sheets.
- Decals aplicam óleo, ferrugem, lascas, água e marcas de pneu.
- Detalhe só entra depois do layout travado; nunca altera colisão sem teste.
- Ambient storytelling: caixas organizadas, equipamento abandonado, sinais de
  operação e marcas de uso — sem poluir o caminho crítico.

### Fase E — Luz e atmosfera
- Luz principal direcional com sombra de resolução controlada.
- Luz ambiente/frustum para separar plano de fundo e objetivo.
- Pontos de interesse usam contraste de cor: âmbar para objetivo, frio para rota
  de flanco, vermelho apenas para zona de risco.
- Fog controla leitura de distância e evita overdraw além do limite do mapa.
- Android usa sombras menores, menos luz dinâmica e clamp de `devicePixelRatio`.

## 4. Direção por mapa
| Mapa | Estrutura atual | Direção 3D | Power position | Custo visual |
| --- | --- | --- | --- | --- |
| Setor Porto | Layout industrial com catwalk e spawns protegidos | Guindaste, contêineres, água distante, névoa costeira | Catwalk central | Médio |
| Posto Siroco | Pátio grande com torres leste | Base operacional, adobe, telhas metálicas, poeira | Torres norte/sul | Médio-alto |
| Galpão 40 | CQB interno com mezanino | Luz industrial, paletes, caixas, escritório envidraçado | Mezanino | Baixo-médio |
| Rota 213 | Rua urbana com viaduto | Fachadas, toldos, ônibus tombado, viaduto de concreto | Viaduto leste | Médio |

## 5. Técnica Three.js
1. **Blockout em `LevelDefinition`**
   - Colliders continuam fontes de verdade para física, spawns e minimapa.
   - Visual 3D deriva do mesmo grid e nunca cria obstáculo invisível.
2. **Instancing e merge**
   - `InstancedMesh` para contêineres, barreiras, pilares, sacos e postes.
   - `mergeGeometries` para superfícies estáticas com mesmo material.
   - Medir antes/depois com `renderer.info.render.calls`.
3. **LOD e culling**
   - Hero props recebem LOD próximo/distante.
   - Fog + `frustumCulled` remove conjuntos fora da visão.
   - Mapa pode ser dividido em chunks para permitir culling por área.
4. **Material cache**
   - Materiais e texturas ficam em cache por mapa.
   - `dispose()` obrigatório ao trocar de mapa ou destruir o motor.
5. **Renderização Android**
   - Preset Baixo/Médio: menos sombras, fog mais agressivo e DPR limitado.
   - Sem post-processing pesado em dispositivos de baixa capacidade.
   - Testar a pior vista, não apenas o spawn.
6. **Multiplayer**
   - Servidor mantém tick e estado; cliente interpola jogadores.
   - Geometria não pode mudar durante a partida.
   - Spawn, colisão e hitzone devem usar os mesmos bounds do visual.

## 6. Critérios de aprovação
- Todas as rotas conectam os dois lados sem tela morta.
- Nenhuma power position domina três ou mais rotas sem contraponto.
- Nenhum spawn sofre linha de visão direta do spawn adversário.
- `draw calls` no pior ângulo dentro do orçamento do preset.
- FPS médio estável em 60 no desktop e 30+ no Android de teste.
- 1% low monitorado durante rotação, combate e troca de área.
- Leitura de landmark sem minimapa: jogador identifica onde está em 3 segundos.

## 7. Referências
- Level Design Book — metrics, greybox e playtest.
- CoD / Treyarch — propósito por lane, contraponto de power positions, landmark.
- Princípios competitivos FPS — três lanes, chokepoints, spawns e sightline.
- Environment art production — blockout, kit modular, PBR, set dressing, LOD.
- Three.js performance — `InstancedMesh`, `BatchedMesh`, merge, LOD, draw calls,
  culling e profiling em dispositivos reais.
