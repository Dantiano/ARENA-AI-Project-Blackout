# Brainstorm — Gunplay Frenética e Viciante — Project Blackout

> Objetivo: definir sistemas, micro-decisões e camadas de feedback que transformam o loop de tiro em algo que o jogador não quer largar. Referências: Battlefield 6 (DICE), Black Ops 6 (Omnimovement), Game Feel (Steve Swink), Call of Duty.

---

## 1. Pilares da sensação de tiro

### 1.1 Latência zero entre input e reação
- Tiro, ADS, salto e slide respondem **no primeiro frame** após o input.
- Nada de animação que bloqueia o hitbox ou o raycast — a simulação é sempre mais rápida que a animação.
- Input buffer: se o jogador aperta pulo/slide 100ms antes de pousar, a ação dispara ao aterrissar.

### 1.2 Peso e impulso
- Aceleração gradual (não instantânea) para sprint e strafe.
- Fricção do ar reduzida durante salto para permitir strafe-jump.
- Cada arma tem "inércia de rotação" — armas pesadas demoram mais para virar a câmera.
- Landing dip proporcional à altura da queda.

### 1.3 Feedback em camadas simultâneas
Quando o jogador atira, **tudo acontece no mesmo décimo de segundo**:
1. Muzzle flash (luz + mesh)
2. Recuo da câmera (pitch + yaw aleatório)
3. Recuo do viewmodel (bolt/slide desliza)
4. Tracer visível
5. Som de disparo com variação de pitch
6. Screen shake proporcional ao calibre
7. Haptic (mobile — vibrate API)
8. Decal de impacto no alvo

---

## 2. Movimento que alimenta o combate

### 2.1 Momentum de velocidade
- Sprint contínuo > 2s aumenta a velocidade máxima em +8%.
- Slide cancel mantém 60% da velocidade do slide na transição para corrida.
- Slide > ADS reduz o tempo de zoom (a arma já está na altura do olho).
- Dolphin dive lateral pode ser cancelado para uma posição agachada rápida.

### 2.2 Cadência de movimento (rhythm)
- O jogador deve conseguir: sprint > slide > jump > ADS > tiro em < 1.5s.
- Cada movimento deve **encadear** com o próximo sem estados bloqueantes.
- Slide cancel → ADS deve ser mais rápido que parar → ADS.

### 2.3 Omnimovement real
- Sprint, slide e dive em qualquer direção (não apenas para frente).
- A arma permanece apontada para a direção da mira enquanto o corpo se move.
- Strafe no ar: aceleração lateral durante o salto.

---

## 3. Loop de dano viciante

### 3.1 Hit-stop (freeze frame)
- Ao acertar um headshot letal: **pausa de 50ms** na simulação.
- O HUD congela, o inimigo congela, o som fica mudo por 2 frames.
- Gera sensação de "impacto real" que o cérebro registra como recompensa.

### 3.2 Kill feedback escalonado
| Evento | Efeito |
|---|---|
| Hit | Hitmarker branco + som click |
| Headshot | Hitmarker vermelho + som de crânio |
| Kill | Hitmarker grande + baixo de subwoofer |
| Headshot kill | Slow-mo de 200ms + tela treme + som de "golden" |
| Double kill | Announcer "DOUBLE KILL" |
| Triple kill | Announcer "TRIPLE KILL" + partículas douradas |

### 3.3 Health regen com delay
- Ao parar de tomar dano, o HP regenera após 4s (não instantâneo).
- Tela escurece nas bordas quando HP < 30%.
- Regeneração completa leva 5s — o jogador tem tempo de se reposicionar.

---

## 4. Sistema de recompensa constante

### 4.1 Killstreaks (recompensas de sequência)
| Sequência | Recompensa |
|---|---|
| 3 kills sem morrer | +25 munição em todas as armas |
| 5 kills | +50 HP temporário (scavenger) |
| 8 kills | Faca instant-kill (comanche hatchet) |
| 10 kills | Airstrike (marca no minimapa, dano em área) |

### 4.2 Score multiplier
- Multiplicador de pontos por ações agressivas: +2x para kill durante slide, +3x para no-scope, +1.5x para kill aéreo.
- Exibido como float text que sobe e some no HUD.

### 4.3 Drops dos inimigos
- Munição (30% chance), medkit (20% chance), grenade (10% chance).
- Drops somem em 15s com pulso luminoso no final.

---

## 5. Áudio como recompensa dopaminérgica

### 5.1 Layering
- Cada disparo tem 3 camadas: punch (subwoofer), crack (mid), tail (reverb do ambiente).
- Headshot tem uma camada extra de "helmet ping" metálico.
- Kill confirmação: som limpo de "confirm" (agradável ao ouvido, não agressivo).

### 5.2 Música dinâmica
- Estados: calma (exploração), tensão (inimigo detectado), combate (tiro trocado), pós-combate (relaxamento gradual).
- Transições em crossfade de 2s.
- Em kills múltiplos, a música acelera BPM por 10s.

---

## 6. Câmera e visual que amplificam

### 6.1 Camera punch
- Disparo: kick de pitch proporcional ao calibre (pistola 0.3°, rifle 0.6°, sniper 1.5°).
- Aterrisagem: dip no Y da câmera.
- Slide: FOV kick de +5° que retorna suavemente.

### 6.2 Post-processing dinâmico
- Ao matar um inimigo: bloom sobe por 100ms (brilho satisfatório).
- Ao tomar dano: vinheta vermelha pulsante.
- Ao estar em killstreak: leve aberração cromática nas bordas.

### 6.3 Slow-motion
- Multi-kill (2+ em 0.5s): time-scale 0.3x por 200ms.
- Último inimigo da wave: time-scale 0.5x por 500ms.

---

## 7. Armas que diferem em personalidade

### 7.1 Personalidade por classe
| Classe | Sensação | Velocidade | Precisão | ADS |
|---|---|---|---|---|
| Assault (MK18, AKR) | Versátil | Média | Média | 200ms |
| SMG (MP5, Vector) | Frenética | Rápida | Baixa | 120ms |
| Shotgun (M870, Breach) | Brutal | Lenta | Alta (curta) | 250ms |
| Sniper (L96) | Precisa | Muito lenta | Máxima | 400ms |
| Pistol (CORP-9, Judge) | Confiável | Rápida | Média | 150ms |
| DMR (Longbow) | Tática | Média | Alta | 300ms |

### 7.2 Feedback visual por arma
- Cada arma tem um kick pattern único de viewmodel.
- O bolt do sniper tem animação distinta e satisfatória.
- O pump da shotgun tem inércia e som mecânico.

---

## 8. Spawn e pacing

### 8.1 Spawn inteligente
- Spawn longe de inimigos com linha de visão.
- Spawn perto de aliados (power in numbers).
- Spawn nunca fica "trap" (sair já tomando dano).

### 8.2 Ritmo de partida
- Primeiros 30s: rush (spawns próximos, engajamentos rápidos).
- Meio da partida: controle (posições estabelecidas, flanking).
- Últimos 30s: frenesi (música acelera, spawn mais próximo do centro).

---

## 9. Progressão dentro da partida

### 9.1 Weapon level por partida
- Cada kill com uma arma dá XP à arma.
- Ao subir de nível durante a partida: pequenos buffs (recoil -, reload -).
- Máximo nível 3 por arma por partida.

### 9.2 Score para unlock in-match
- A cada 1000 pontos, o jogador pode equipar um attachment adicional.
- Escolha feita via tecla rápida (sem sair do combate).

---

## 10. Prioridade de implementação

| Prioridade | Sistema | Impacto no feel |
|---|---|---|
| 1 | Hit-stop em headshot kill | Instantâneo e perceptível |
| 2 | Kill sound confirm + headshot ping | Dopamina constante |
| 3 | Camera punch por calibre | Peso e realismo |
| 4 | Health regen com delay | Sobrevivência tenso |
| 5 | Score multiplier | Recompensa agressividade |
| 6 | Killstreak drops | Loop de recompensa |
| 7 | Música dinâmica | Imersão emocional |
| 8 | Slow-motion multi-kill | Momento épico |
| 9 | Weapon XP in-match | Progresso visível |
