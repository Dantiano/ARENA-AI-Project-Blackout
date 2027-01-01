# ShootHouse — Brainstorm do segundo mapa multiplayer

## Objetivo

Criar um segundo mapa competitivo para 5v5 TDM, com identidade original inspirada em instalações de treinamento CQB. O mapa não copia layout, nomes, assets ou propriedade intelectual de jogos existentes. Esta é uma proposta de design; nada deste documento autoriza substituir o Setor Porto ou alterar regras de combate.

## Premissas

- **Nome de trabalho:** `ShootHouse — Mata Casa 07`.
- **Parâmetro previsto:** `?map=shoothouse`.
- **Tamanho alvo:** 48 m × 56 m, menor e mais rápido que o Setor Porto.
- **Formato:** 5v5 Team Deathmatch, MR12 com economia CS2 existente.
- **Ritmo alvo:** rotas curtas, reconstrução de rota em 8–12 s, confrontos de 10–35 m.
- **Plataforma:** Android WebView, com cobertura legível e pelo menos dois caminhos por posição elevada.

## Conceito central

Uma instalação de treino desativada com uma casa modular central, pátios de container e passarela externa. O jogador deve alternar entre combate interno próximo, médio alcance no pátio e travas de visão controladas na passarela.

### Três rotas

```text
SPAWN BRAVO (Norte)
────────────────────────────
ALLEY OESTE | CASA CENTRAL | PASSARELA LESTE
cQB fechado | multirrota   | elevada / rifle
────────────────────────────
SPAWN ALPHA (Sul)
```

1. **Alley Oeste — CQB**
   - Corredor com paredes grossas, paletes e janelas baixas.
   - Favorável a pistola, SMG e shotgun.
   - Cobertura alta o suficiente para bloquear visão do segundo andar.
2. **Casa Central — multirrota**
   - Planta em dois blocos conectados com vão central.
   - Portas largas, janelas táticas e um fosso de visão não travável.
   - Sem esconderijo de morte: saídas primária, secundária e janela baixa.
3. **Passarela Leste — alcance médio**
   - Plataforma elevada com duas escadas simétricas.
   - Visão dominante apenas para o pátio leste.
   - Barreiras baixas para exposição de cabeça/torso sem torre invencível.

## Cobertura e fairness

- **Spawns:** protegidos por paredes laterais, com escolha imediata entre duas rotas.
- **Cobertura dura:** 1,4 m ou mais, bloqueando torso.
- **Cobertura baixa:** 0,9–1,1 m, para tiro de pé/agachado.
- **Cobertura quebrada:** nenhum corredor contínuo maior que 18 m.
- **Rotações:** pelo menos dois caminhos entre cada zona e a zona adjacente.
- **Anti-camping:** passarela com duas entradas, casa com saídas opostas e janelas que expõem o atirador.

## Alternativas a testar no blockout

| Opção | Prós | Riscos |
|---|---|---|
| Casa central fechada | Combate CQB forte | Pode virar caçada de respawn |
| Pátio aberto central | Leitura clara e fights previsíveis | Pode favorecer rifle/sniper |
| Passarela externa | Posição de poder clara | Pode travar o mapa se sem contra-rota |
| Container irregular | Mais variedade vertical | Pode confundir no mobile |

## Prioridade técnica

1. Definir `SHOOTHOUSE_LEVEL` em `src/game/levelDataShootHouse.ts`.
2. Reusar o contrato atual de `LevelDefinition`, colisores AABB e rampas.
3. Criar minimapa estático com retângulos legíveis para mobile.
4. Selecionar o mapa por `?map=shoothouse` no `FpsEngine`.
5. Mapear props visuais somente após colisão e navegação validadas.
6. Usar `InstancedMesh` para paletes, barreiras, containers e postes.
7. Comparar draw calls e FPS antes/depois nos presets Baixo/Médio/Alto/Ultra.

## Critérios de saída

- Nenhuma posição elevada com saída única.
- Todos os spawns com proteção inicial e saída por duas rotas.
- Nenhuma linha de visão dominante cruzando todo o mapa.
- Colisão sem prender cilindro do jogador.
- 5v5 simulado com Posições Alpha/Bravo e cobertura em todos os corredores.
- HUD e minimapa legíveis em 360×640 e 915×412.
- Android WebView validado em dispositivo físico antes de considerar produção final.

## Fases de implementação

| Fase | Escopo | Critério |
|---|---|---|
| 1. Paper map | Rotas, zonas e tabela de cobertura | Revisão de fairness |
| 2. Blockout | Colisores, rampas e minimapa | Testes de rota e colisão |
| 3. Visual pass | Props, materiais e leitura de zona | Preview aprovado |
| 4. Performance | Instancing, LOD e métricas | Orçamento por preset |
| 5. Multiplayer QA | Spawns, TDM e servidor | Partida completa estável |

## Não fazer

- Não remover o Setor Porto.
- Não copiar Shoothouse de Call of Duty nem qualquer mapa proprietário.
- Não criar colisores sem validação de rota.
- Não misturar ajustes de arma com o commit de mapa.
- Não aprovar produção definitiva sem evidência visual e teste físico no WebView.
