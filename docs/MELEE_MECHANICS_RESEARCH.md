# Mecânica Melee — Pesquisa e Proposta para PROJECT BLACKOUT

Pesquisa de mecânicas de combate corpo-a-corpo em FPS, aplicada ao sistema atual
(`src/game/melee.ts` + tecla F/V). Nada altera código nesta etapa.

## 1. Estado atual no jogo

| Parâmetro | Valor atual | Comentário |
|---|---|---|
| Duração da investida | 0,44 s | quick-knife, sem lunge de movimento |
| Cooldown | 0,58 s | janela entre golpes |
| Dano | 95 | quase letal — não mata em 1 golpe de HP cheio |
| Alcance | 2,1 m | curto, exigência de aproximação real |
| Janela de acerto | 26–68% da animação | equivale a "active frames" |
| Animação | pose procedural | sem rig — substituída por GLB no plano de armas |

## 2. Lições das referências

### Call of Duty (evolução do quick-knife)

- **CoD 4 MW** padronizou a faca instantânea para todos: alcance ~3,25 m com
  **lunge curto** — golpe de aproximação na borda do alcance, com recuperação
  mais longa que o slash normal.
- **MW2 / perk Commando (4,4 m)** é o alerta máximo: lunge longo parece
  teletransporte, puxa o jogador para fora de cobertura e quebrou o PvP. A
  investida só disparava com alvo centralizado — e mesmo assim era odiada.
- **MW3 (2023) nerfou o lunge em 30% em todas as facas** e reposicionou o melee
  como **ferramenta de mobilidade**, não de kills "milagrosas".
- **Finishing Move / backstab** (MW 2019+): segurar o melee por trás executa uma
  execução — recompensa stealth, não reflexo.
- **Tactical Knife**: attachment que acelera melee/recovery — bom precedente de
  attachment com efeito real no melee.

### Halo (o que evitar)

- Os "melee cancels" do Halo 2 nasceram de interações não projetadas (recarga
  cancelando animação) e viraram combo BXR — a lição é **definir regras de
  cancelamento explícitas por design**, nunca deixar acidentes de pipeline de
  animação virarem mecânica de PvP.

### Fundamentos técnicos (hit detection)

- Todo golpe tem 3 fases: **startup** (hitbox inativa), **active** (hitbox ativa)
  e **recovery** (vulnerabilidade). O projeto já segue isso: a janela 26–68% é o
  active window.
- **Sphere/capsule sweep** ao longo do arco é o padrão para não "atransparentar"
  (tunneling) alvos rápidos em fps baixo — raycast estático perde acertos.
- **Hit stop de 1–4 frames** no acerto e micro-desaceleração da arma no frame de
  contato são as duas técnicas que mais melhoram a "sensação" do golpe.
- Hitbox liga/desliga por **evento de animação**, não por timer — quando o rig
  GLB entrar, usar notifies no lugar do timer atual.
- Em multiplayer, **o servidor valida** alcance, ângulo e fase do golpe; o
  cliente só envia a intenção (mesma regra dos tiros).

## 3. Proposta para o PROJECT BLACKOUT

| Mecânica | Recomendação | Justificativa |
|---|---|---|
| Quick-knife atual | Manter dano 95 e 2,1 m; polir com **hit stop 60–100 ms** | identidade de TTK preservada; sensação de impacto |
| Lunge | **Não implementar** na fase 1 | lição Commando/MW3; aproximação deve vir do movimento |
| Backstab | Golpe pelas costas (ângulo > 120°) dá **dano letal (150)** com animação própria | recompensa stealth sem aumentar alcance |
| Kunai (plano de armas) | Arremesso parabólico, 1 hit ≤ 12 m, recuperação do projétil no chão | precedente Ballistic Knife; nicho único |
| Melee como mobilidade | Faca equipada aumenta velocidade de corrida em +8% | papel definido pelo meta do MW3 |
| Cancelamento | Golpe cancelável **apenas pela troca de arma**, sem cancelar cooldown | regra explícita, anti-BXR |
| K9 (futuro) | melee IA: lunge curto de 1,8 m com windup de 0,5 s telegraphed | inimigo rápido com contra-jogo |
| Attachment | "Funda tática": -15% duração do golpe (mesmo espírito do Tactical Knife) | efeito real, comprável apenas por progressão |

### Sensação (game feel) em ordem de impacto

1. Hit stop 60–100 ms no acerto (global, não só viewmodel).
2. Micro-desaceleração da lâmina no frame de contato (2–4 frames).
3. Câmera: 1 frame de dip + shake pequeno direcional no acerto.
4. Hitmarker próprio de melee (som + visual distinto de headshot).
5. Autor de reação no alvo (flinch na direção do golpe).

## 4. Multiplayer e anti-cheat

```text
CLIENTE                     SERVIDOR (WS existente)
┌────────────────┐          ┌──────────────────────────┐
│ input F/V      │──intent─▶│ valida: cooldown, fase    │
│ animação local │          │ ativa, alcance ≤ 2,1 m,   │
│ + previsão do  │          │ ângulo ≤ 60°, los hitbox  │
│ golpe          │◀─confirm─│ aplicam dano autoritativo │
└────────────────┘          └──────────────────────────┘
```

- O cliente nunca decide o acerto — envia `melee_intent` com timestamp;
  o servidor reprojeta no estado dele (lag compensation igual aos tiros).
- Hitbox do golpe: esfera varrida da câmera até 2,1 m, raio 0,9 m — barato e
  previsível; sem OBB por osso na fase 1.

## 5. Riscos

| Risco | Mitigação |
|---|---|
| Lunge vira "teleport" (Commando) | fora de escopo na fase 1; se entrar, ≤ 2,6 m e só com alvo no centro |
| Tunneling em fps baixo | sweep de esfera por passo de física, não raycast por frame |
| Melee dominar CQB das novas armas | dano 95 garante que faca não mata de frente com 1 golpe |
| Cancels acidentais com rig GLB | regras de cancel documentadas e testadas antes do rig |

## Fontes

- CoD Wiki — Melee (lunge 128", Commando, tactical knife, finishing move):
  <https://callofduty.fandom.com/wiki/Melee>
- CoD Wiki — Knife (delay de acerto, bayonet, ballistic knife):
  <https://callofduty.fandom.com/wiki/Knife>
- CoD Wiki — Commando (perk de lunge 4,4 m e suas regras):
  <https://callofduty.fandom.com/wiki/Commando_(perk)>
- TV Tropes — Quick Melee (evolução butt → quick knife → melee weapon):
  <https://tvtropes.org/pmwiki/pmwiki.php/Main/QuickMelee>
- AltChar — nerf de lunge -30% no MW3 S2 (melee como mobilidade):
  <https://www.altchar.com/game-news/call-of-duty-modern-warfare-3-season-2-finally-nerfs-melee-weapons-aZ66H0L3o3Dt>
- Halopedia — Melee Canceling (o que não fazer sem regras explícitas):
  <https://www.halopedia.org/Melee_Canceling>
- Hitboxes e hurtboxes para melee (startup/active/recovery, swept volumes):
  <https://salivity.github.io/game-development/article/designing-hitboxes-and-hurtboxes-for-melee-combat>
- MoCap Online — timing de swing, hit stop e lunges com root motion:
  <https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide>
- Deadlock Wiki — Heavy Melee (fases windup/lunge/recovery, sphere+cone check):
  <https://deadlock.wiki/Heavy_Melee>
