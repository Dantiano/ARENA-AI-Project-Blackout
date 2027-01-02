# Estudo aplicado — Como implementar as mecânicas no PROJECT BLACKOUT

## 1. Objetivo do estudo

Este documento transforma o brainstorm geral em um plano de aplicação mecânica. A pergunta central é:

> Como cada mecânica entra no jogo sem quebrar os sistemas que já funcionam?

A regra é:

1. **Simulação primeiro** — regra, estado e resultado.
2. **Apresentação depois** — câmera, viewmodel, som, HUD e haptic.
3. **Rede por último** — no PvP, a mesma regra precisa ser validada no servidor.

Nada deve ser implementado como “efeito visual” se alterar vantagem de combate.

---

## 2. Camadas de execução

```text
ENTRADA
  teclado / mouse / touch / gamepad
        ↓
INTENÇÃO
  buffer e edge detection
        ↓
SIMULAÇÃO
  física, arma, dano, economia, IA
        ↓
APRESENTAÇÃO
  câmera, viewmodel, FX, áudio, HUD
        ↓
PERSISTÊNCIA / REDE
  progressão local ou servidor autoritativo
```

Pontos de integração atuais:

| Camada | Arquivos principais |
|---|---|
| Entrada | `FpsEngine.ts`, `TouchControls.tsx`, `gamepad.ts` |
| Física / movimento | `physics.ts`, `proceduralMotion.ts` |
| Arma | `weapons.ts`, `codmGunplay.ts`, `weaponLoadout.ts`, `sights.ts` |
| Feedback | `audio.ts`, `audioProfiles.ts`, `GameHud.tsx`, `models.ts` |
| IA / PvE | `enemy.ts`, `waves.ts` |
| Multiplayer | `multiplayer.ts`, `matchSystem.ts`, `server/server.ts` |
| Progressão | `progression.ts`, `GunsmithScreen.tsx` |

---

## 3. Mecânica 1 — Momentum contínuo

### 3.1 Intenção

O jogador deve encadear movimento sem esperar o jogo “liberar” a próxima ação.

Estado desejado:

```text
sprint → slide → salto → ADS → tiro
```

Tudo isso em menos de 1,5 segundo, sem bloqueio injusto.

### 3.2 Estado atual

Já existe:

- Omni-sprint.
- Slide 360°.
- Slide cancel.
- Dolphin dive 360°.
- Mantle manual e automático.
- Coyote time e jump buffer.
- Substeps contra parede fina.

### 3.3 Como aplicar melhor

**A. Buffer unificado de movimento**

Criar um estado temporário de intenção com prazo curto, por exemplo 180–220 ms:

```ts
interface MovementIntentBuffer {
  jump: number;
  slide: number;
  mantle: number;
  dive: number;
}
```

Cada frame consome a intenção se a simulação permitir. Se não permitir, mantém o buffer até expirar.

**B. Janela de encadeamento**

Definir janelas explícitas:

| Transição | Regra |
|---|---|
| Slide → jump | Permitir quando `slideTimer > 0` e jogador estiver no chão. |
| Slide → ADS | Permitir sempre; ADS não bloqueia simulação. |
| Dive → slide | Permitir após a fase de recuperação. |
| Mantle → fire | Permitir imediatamente, mas com viewmodel reduzido. |
| Aterrissar → jump | Usar buffer para sair no primeiro frame do contato. |

**C. Custo de risco**

Momentum não pode virar impunidade.

| Ação | Risco |
|---|---|
| Slide | Spread alto. |
| Slide cancel | Precisa manter timing correto. |
| Dive | Recuperação longa. |
| Mantle | Exposição durante subida. |

### 3.4 Onde aplicar

- `physics.ts`: transições e consumo de buffer.
- `FpsEngine.ts`: input buffer e edge detection.
- `proceduralMotion.ts`: câmera, roll e viewmodel.
- `codmGunplay.ts`: spread por estado de movimento.

### 3.5 Teste de aceitação

- Pular 80 ms antes de pousar executa o salto no primeiro frame do pouso.
- Slide cancel preserva momento, mas não aumenta velocidade além do limite.
- Dive tem recuperação e não pode ser spamado.
- Nenhuma transição trava o tiro acima de 100 ms.

---

## 4. Mecânica 2 — Slide cancel e slide jump

### 4.1 Intenção

Slide cancel é a assinatura do jogo: manutenção de velocidade com decisão de risco.

### 4.2 Estado atual

Já implementado em:

- `physics.ts`
- `proceduralMotion.ts`
- `FpsEngine.ts`
- testes de física e movimento

### 4.3 Refinamento necessário

**A. Curva de momento mais legível**

Dividir o slide em três fases:

| Fase | Tempo | Sensação |
|---|---|---|
| Impulso | 0–120 ms | Aceleração forte. |
| Sustentação | 120–420 ms | Velocidade estável. |
| Quebra | 420–680 ms | Perda de velocidade. |

O cancelamento ideal deve acontecer na fase de sustentação.

**B. Feedback diferenciado**

- Cancelar: pequeno dip de câmera.
- Slide jump: impulso de câmera mais agressivo.
- Quebra natural: sem impulso extra.

**C. Regra competitiva**

No PvP:

- O servidor valida a velocidade resultante.
- O cancelamento não pode permitir velocidade acima do teto.
- O estado `sliding` precisa ser compartilhado com outros jogadores.

### 4.4 Teste de aceitação

- Cancelar na janela correta mantém parte da velocidade.
- Cancelar tarde não é punido com travamento, apenas menos benefício.
- O servidor rejeita velocidade impossível após cancel.

---

## 5. Mecânica 3 — Dolphin dive e prone

### 5.1 Intenção

O dive é ação agressiva de reposicionamento, não simples “cair deitado”.

### 5.2 Estado atual

Já existe:

- Dive 360°.
- Impulso aéreo.
- Recuperação.
- Supino.
- Crawl.
- FOV e câmera reativos.

### 5.3 Como aplicar melhor

**A. Fases explícitas do dive**

| Fase | Descrição |
|---|---|
| Lançamento | Impulso para frente e para cima. |
| Voo | Controle limitado. |
| Plantação | Corpo entra em prone. |
| Recuperação | Jogador não pode atirar perfeitamente. |

**B. Penalidade de ADS**

- Durante o voo: ADS pode ocorrer, mas com spread alto.
- Na recuperação: sway maior.
- Após plantar: estabilidade máxima.

**C. Leitura para o inimigo**

Outros jogadores precisam ver o dive claramente. O modelo remoto deve mostrar corpo baixo e inclinação.

### 5.4 Teste de aceitação

- Dive tem cooldown visível.
- Recuperação impede tiro preciso imediato.
- Servidor rejeita teleport e velocidade impossível.
- Outro jogador vê o estado correto do corpo.

---

## 6. Mecânica 4 — ADS com identidade por arma

### 6.1 Intenção

O ADS precisa parecer rápido, estável e proporcional à arma.

### 6.2 Estado atual

Já existe:

- Tempo de ADS por classe.
- Spread dinâmico.
- Sprint-to-fire.
- Viewmodel por arma.
- FOV separado de mundo e viewmodel.
- Retículo em canvas.

### 6.3 Como aplicar melhor

**A. Modelo de dado único**

Cada arma deve declarar:

```ts
{
  adsTimeSec,
  hipSpreadDeg,
  adsSpreadDeg,
  adsMoveSpeedMul,
  sprintToFireSec,
  fovWorld,
  fovViewmodel,
}
```

A UI, o tiro e a física devem ler a mesma fonte.

**B. Curva de ADS**

Dividir em três fases:

| Fase | Comportamento |
|---|---|
| 0–40% | Arma sobe em direção ao olho. |
| 40–80% | Spread começa a contrair. |
| 80–100% | Mira alinha ao centro e estabiliza. |

O disparo pode acontecer durante a transição, mas com spread parcial.

**C. Óticas**

Cada ótica deve mudar:

- FOV;
- tamanho do retículo;
- peso do viewmodel;
- velocidade de ADS;
- legibilidade.

### 6.4 Teste de aceitação

- A mesma arma nunca usa dois valores diferentes de ADS em UI, física e tiro.
- O retículo permanece legível no ADS completo.
- O viewmodel não bloqueia o centro.
- Ótica maior reduz mobilidade.

---

## 7. Mecânica 5 — Recoil, spread e TTK

### 7.1 Intenção

Cada arma precisa ter identidade clara e contra-estratégia.

### 7.2 Estado atual

Já existe:

- TTK por distância.
- Perfis de gunplay CODM.
- Hitzone por cabeça, peito, estômago e membro.
- Attachments que alteram stats.

### 7.3 Como aplicar melhor

**A. Recoil em três componentes**

| Componente | Função |
|---|---|
| Impulso | Primeira reação do tiro. |
| Padrão | Curva controlável pela arma. |
| Bloom | Erro crescente por rajada. |

**B. Spread por contexto**

Multiplicadores combinados:

- stance;
- movimento;
- sprint;
- slide;
- airborne;
- ADS;
- bloom;
- attachments.

**C. Balanceamento por TTK**

Cada arma precisa ser validada a 10, 25, 50 e 75 metros.

| Classe | Objetivo |
|---|---|
| SMG | Vencer perto, perder longe. |
| AR | Versátil, com penalidade de mobilidade. |
| Shotgun | Letal muito perto, ineficaz longe. |
| DMR | Controlar média/longa distância. |
| Sniper | Recompensar posicionamento, não spam. |

### 7.4 Teste de aceitação

- Nenhuma arma domina todas as distâncias.
- O jogador consegue compensar recoil com prática.
- Attachments têm custo real.
- TTK permanece dentro da tabela alvo.

---

## 8. Mecânica 6 — Recarga cancelável e troca de arma

### 8.1 Intenção

Dar controle em situações críticas sem criar exploit.

### 8.2 Estado atual

Já existe:

- Recarga com timer.
- Cancelamento por gatilho.
- Cancelamento por slide.
- Cancelamento por troca.
- Munição preservada corretamente.

### 8.3 Como aplicar melhor

**A. Estados explícitos**

```text
RELOAD_READY
  → RELOADING
    → RELOAD_CANCELLED
    → RELOAD_COMPLETE
```

Regras:

- Cancelar nunca preserva munição extra.
- Trocar arma zera a recarga, mas mantém cooldown de equip.
- A animação pode ser cancelada, mas a simulação decide quando a munição entra.

**B. Feedback**

- Som mecânico nas fases correta.
- HUD mostra recarga cancelada.
- Viewmodel retorna sem snap.

### 8.4 Teste de aceitação

- Cancelar recarga não aumenta munição.
- Trocar arma cancela recarga da arma guardada.
- Troca não permite exploit de recarga instantânea.
- O jogador pode iniciar nova recarga depois do cancel.

---

## 9. Mecânica 7 — Faca, backstab e melee

### 9.1 Intenção

A faca deve ser ferramenta de execução, não substituto automático de arma.

### 9.2 Estado atual

Já existe:

- Ataque rápido.
- Cooldown.
- Janela de acerto.
- Backstab letal.
- Cancelamento por troca de arma.
- Modelo e áudio.

### 9.3 Como aplicar melhor

**A. Janela de acerto clara**

A simulação só aceita dano dentro da janela de impacto.

```text
swing start
  → wind-up
  → strike window
  → recovery
```

O hit é resolvido no meio da janela, não no clique.

**B. Detecção de costas**

O backstab deve depender de:

- direção do alvo;
- direção do atacante;
- ponto de impacto;
- ângulo relativo.

**C. Leitura**

O inimigo atingido deve reconhecer:

- som de faca;
- flinch;
- indicador direcional;
- morte por melee.

### 9.4 Teste de aceitação

- Ataque antes da janela não causa dano.
- Backstab causa dano letal.
- Trocar arma cancela swing, mas mantém cooldown.
- No multiplayer, o servidor valida distância e ângulo.

---

## 10. Mecânica 8 — Feedback de impacto e morte

### 10.1 Intenção

O jogador precisa sentir acerto, dano e morte sem perder leitura.

### 10.2 Estado atual

Já existe:

- Hitmarker.
- Headshot.
- Hit-stop.
- Slow-mo.
- Vinheta de dano.
- Som por material.
- Áudio por arma.

### 10.3 Como aplicar melhor

**A. Escalonar feedback**

| Evento | Força |
|---|---|
| Hit comum | Leve. |
| Headshot | Média. |
| Kill | Forte. |
| Headshot kill | Forte + slow-mo. |
| Multi-kill | Muito forte, mas curto. |

**B. Regras de segurança**

- Hit-stop não pode virar congelamento de rede.
- Slow-mo não deve ocorrer em partida competitiva autoritativa sem design explícito.
- Câmera e shake devem respeitar acessibilidade.

**C. Redundância**

Todo evento importante deve ter pelo menos duas leituras:

- visual + sonoro;
- visual + haptic;
- HUD + câmera.

### 10.4 Teste de aceitação

- O jogador entende o que aconteceu sem ler texto.
- O feedback não cobre o alvo.
- Acessibilidade reduz shake sem remover acerto.
- Multi-kill tem recuperação clara.

---

## 11. Mecânica 9 — Killstreak e recompensa de risco

### 11.1 Intenção

Recompensar agressividade sem quebrar o jogo.

### 11.2 Estado atual

Já existe:

- Killstreak.
- Multiplicador por slide, aéreo, no-scope e headshot.
- XP por kill.
- Créditos.
- Hit-stop e slow-mo.

### 11.3 Como aplicar melhor

**A. Recompensa em três camadas**

| Camada | Exemplo |
|---|---|
| Imediata | XP e score. |
| Curta | Munição ou buff temporário. |
| Meta | Progressão e desbloqueio. |

**B. Regras de recompensa**

- Buffs não devem quebrar TTK.
- Killstreak zera ao tomar dano.
- Nenhuma recompensa deve criar invencibilidade.
- No PvP, o servidor decide streak e recompensa.

**C. HUD clara**

O jogador precisa ver:

- streak atual;
- próxima recompensa;
- multiplicador;
- tempo restante, se houver.

### 11.4 Teste de aceitação

- Streak não gera dano automático injusto.
- Recompensa é perdida corretamente ao tomar dano.
- Progressão local e multiplayer usam regras separadas.

---

## 12. Mecânica 10 — Waves e diretor de PvE

### 12.1 Intenção

Criar pressão crescente com leitura clara e performance estável.

### 12.2 Estado atual

Já existe:

- Escalonamento por wave.
- HP, dano e reação por wave.
- Drops de munição e vida.
- IA com waypoint, cone de visão e linha de visão.

### 12.3 Como aplicar melhor

**A. Diretor de encontro**

Controlar:

- quantidade;
- tipo de inimigo;
- rota;
- tempo entre grupos;
- intensidade de combate;
- pausa dramática.

**B. Tipos de inimigo**

| Tipo | Papel |
|---|---|
| Assaltante | Pressão padrão. |
| CQB | Flanqueio e pressão rápida. |
| Marksman | Controle de lane. |
| Supressor | Fixa o jogador. |
| K9 | Perseguição rápida e melee. |

**C. Regra de spawn**

- Spawn fora da linha de visão.
- Sem spawn atrás sem aviso.
- Rota sempre alcançável.
- Limite de inimigos ativos por performance.

### 12.4 Teste de aceitação

- Nenhuma wave trava o jogador.
- Drops expiram corretamente.
- IA não atravessa parede.
- Spawn respeita distância mínima do jogador.
- Performance estável no preset Baixo.

---

## 13. Mecânica 11 — Multiplayer autoritativo

### 13.1 Intenção

O PvP só é competitivo quando o servidor decide.

### 13.2 Estado atual

O backend atual é relay com:

- tick fixo;
- sessão simples;
- validação parcial de movimento;
- placar básico.

Não é ainda multiplayer autoritativo completo.

### 13.3 Como aplicar

**A. Ordem de implementação**

1. Protocolo versionado.
2. Sessão e identidade.
3. Tick fixo real.
4. Movimento autoritativo.
5. Predição local.
6. Reconciliação.
7. Interpolação remota.
8. Tiro autoritativo.
9. Lag compensation limitada.
10. Respawn e score autoritativos.
11. Lobby/matchmaking.
12. Persistência de resultado.

**B. Contrato de mensagens**

```text
client → join
server → join_ack
client → input/state
server → snapshot
client → shot intent
server → shot result
server → damage/kill/score
```

**C. Validação de movimento**

O servidor rejeita:

- velocidade acima do limite;
- teleporte;
- ignição de cooldown impossível;
- estado inválido de slide/dive/mantle;
- dano sem tiro válido.

**D. Lag compensation**

- Histórico curto e limitado.
- Nada de rewind infinito.
- Mesma lógica de física compartilhada entre cliente e servidor.

### 13.4 Teste de aceitação

- Cliente não decide dano.
- Cliente não decide score.
- Movimento impossível é rejeitado.
- Perda de rede pausa ou degrada corretamente.
- Desconexão não corrompe partida.

---

## 14. Mecânica 12 — HUD e informação tática

### 14.1 Intenção

O HUD deve ajudar o jogador a decidir, não encher a tela.

### 14.2 Estado atual

Já existe:

- HUD editável.
- Layout persistente.
- Telemetria.
- Hitmarker acessível.
- Indicador de dano.
- Minimapa.

### 14.3 Como aplicar melhor

**A. Hierarquia rígida**

1. Ameaça imediata.
2. Vida e munição.
3. Objetivo e tempo.
4. Minimapa.
5. Telemetria secundária.

**B. Mobile**

- Botões nas zonas de alcance do polegar.
- Fire pode ser em ambos os lados.
- ADS toggle e hold.
- HUD editável com escala e opacidade.
- Sem elementos invisíveis atrás do dedo.

**C. Legibilidade**

- Contraste suficiente.
- Cores acessíveis.
- Tamanho mínimo por resolução.
- Nenhuma animação que esconda morte ou dano.

### 14.4 Teste de aceitação

- O jogador encontra vida, munição e objetivo em menos de 1 segundo.
- HUD não impede tiro em mobile.
- Layout persiste corretamente.
- Daltonismo mantém leitura de hitmarker e times.

---

## 15. Mecânica 13 — Gunsmith e progressão

### 15.1 Intenção

O jogador deve construir identidade tática, não comprar vantagem.

### 15.2 Estado atual

Já existe:

- Catálogo de attachments.
- Modificadores reais.
- Loadout persistente.
- Progressão por nível.
- Desbloqueio de armas.
- Créditos.

### 15.3 Como aplicar melhor

**A. Uma fonte de verdade**

Todos os stats devem nascer de:

```text
arma base + attachments + contexto
```

A UI não pode recalcular a regra separadamente.

**B. Contrato de attachment**

Todo attachment precisa declarar:

- ganho;
- perda;
- impacto visual;
- impacto estatístico;
- condição de desbloqueio.

**C. Progressão**

- XP por partida.
- XP por arma.
- Contratos.
- Desafios.
- Desbloqueios por jogo.
- Cosméticos por compra ou passe.

### 15.4 Teste de aceitação

- Nenhum item pago altera stat.
- Loadout persiste sem corrupção.
- Preview mostra o mesmo comportamento da partida.
- Progressão online é validada no servidor.

---

## 16. Mecânica 14 — Assets realistas

### 16.1 Intenção

A leitura visual precisa parecer militar e moderno sem sacrificar performance.

### 16.2 Estado atual

Já existe:

- Modelos procedurais.
- GLBs para armas e operadores.
- Viewmodel com braços.
- Materiais PBR.
- Retículo em canvas.
- Mapas greybox funcionais.

### 16.3 Como aplicar

**A. Pipeline obrigatório**

```text
referência → blockout → low-poly → UV → bake → PBR → GLB → engine
```

**B. Regras**

- Escala real em metros.
- Forward `-Z`.
- Origem no gameplay root.
- Viewmodel separado do world model.
- Normal map para detalhe fino.
- LOD para mundo.
- Textura comprimida quando possível.

**C. Orçamento**

| Asset | Meta |
|---|---|
| Arma viewmodel | 4k–9k tris |
| Arma world | 1.5k–4k tris |
| Operador | 12k–25k tris |
| Prop repetido | InstancedMesh |
| Textura viewmodel | 1024–2048 px |
| Textura mundo | 512–1024 px |

### 16.4 Teste de aceitação

- Silhueta legível.
- Materiais não metálicos não parecem metal.
- Proporção coerente.
- Performance mantida.
- Android WebView validado antes de aprovar.

---

## 17. Mecânica 15 — Performance e Android WebView

### 17.1 Intenção

Mesmo mecânica boa falha se o jogo não rodar estável.

### 17.2 Estado atual

Já existe:

- Presets gráficos.
- DPR adaptativo.
- Resolução dinâmica.
- Culling básico.
- Lifecycle WebView.
- HUD de telemetria.

### 17.3 Como aplicar

**A. Medir antes de otimizar**

Coletar:

- FPS médio;
- 1% low;
- frame time p95;
- draw calls;
- triângulos;
- memória;
- temperatura;
- bateria.

**B. Otimizações priorizadas**

1. Cap de DPR.
2. Reduzir draw calls.
3. Instancing.
4. Menos materiais duplicados.
5. LOD.
6. KTX2 quando o pipeline suportar.
7. BVH para raycast pesado.
8. Descarte explícito de recursos.

**C. Teste real**

Nenhum claim Android vale sem dispositivo físico.

### 17.4 Teste de aceitação

- FPS médio estável por preset.
- Sem queda prolongada abaixo do alvo.
- Contexto WebGL recuperável ou fallback claro.
- Touch responsivo.
- Sem vazamento de memória em sessão longa.

---

## 18. Prioridade de implementação

| Prioridade | Mecânica | Justificativa |
|---|---|---|
| 1 | Movimento e momentum | É a base do feel. |
| 2 | Gunplay e TTK | Define combate. |
| 3 | Feedback imediato | Faz o jogador entender acerto e morte. |
| 4 | Vertical slice | Fecha arma, operador, mapa, HUD e áudio. |
| 5 | Multiplayer autoritativo | Torna o PvP competitivo. |
| 6 | Progressão integrada | Fecha loop metajogo. |
| 7 | Conteúdo expandido | Armas, mapas e modos. |
| 8 | Live ops | Temporadas e desafios. |

---

## 19. Regras de execução

1. Não refazer o que já funciona.
2. Não implementar mecânica sem teste.
3. Não confundir apresentação com simulação.
4. Não mover decisão de PvP para o cliente.
5. Não expandir conteúdo antes da vertical slice.
6. Não aprovar visual sem performance.
7. Não aprovar Android sem dispositivo físico.
8. Não agrupar mecânicas independentes em um commit.

---

## 20. Primeiro pacote recomendado

Pacote: **Vertical Slice de Combat Feel**

Escopo:

- movimentação com buffer unificado;
- gunplay por arma;
- ADS refinado;
- recarga cancelável;
- feedback de acerto e kill;
- viewmodel limpo;
- HUD legível;
- touch completo;
- áudio consistente;
- testes automatizados.

Critério de saída:

```text
O jogador encadeia sprint → slide → cancel → jump → ADS → tiro
com feedback claro, spread correto e FPS estável.
```

Se esse pacote passar, o jogo tem base real para multiplayer competitivo.

---

## 21. Referências visuais e técnicas

### 21.1 Método de uso

As referências abaixo não são assets para copiar. Elas servem para extrair três informações:

1. **Leitura visual:** silhueta, âncora de mira, uso do espaço na tela e hierarquia do HUD.
2. **Ritmo:** tempo de entrada, cancelamento, recuperação e sensação de controle.
3. **Arquitetura:** que parte simula no servidor, que parte prevê no cliente e que parte é apenas apresentação.

Nenhuma imagem, modelo, áudio ou trecho de código com licença incompatível entra no repositório.

### 21.2 Referências visuais

| Referência | Foco visual | Aplicação em PROJECT BLACKOUT |
|---|---|---|
| [SCUF — Slide Cancel em Warzone](https://www.scufgaming.com/us/en/gaming/games/warzone/how-to-slide-cancel-in-warzone/) | Sequência de inputs e retenção de momentum | Validar sprint → slide → jump sem prejudicar a mira. |
| [Shacknews — Slide Cancel em MW3](https://www.shacknews.com/article/137778/how-to-slide-cancel-call-of-duty-modern-warfare-3) | Janela curta de cancelamento e retorno à mira | Definir buffer de crouch/jump e queda de velocidade. |
| [Twinfinite — Slide Cancel em MW3](https://twinfinite.net/call-of-duty/what-is-slide-canceling-in-call-of-duty-mw3-movement-feature-explained/) | Diferença entre PC e controle | Mapear touch, teclado, gamepad e deadzone radial. |
| [Eurogamer — reação ao movimento acelerado](https://www.eurogamer.net/call-of-duty-modern-warfare-4-beta-player-reaction) | Risco de slide spam e TTK curto | Limitar energia, punir cancelamento cedo demais e reequilibrar TTK. |
| [GameSpot — patch notes de COD Mobile](https://www.gamespot.com/articles/call-of-duty-mobile-season-9-is-live-patch-notes-detail-halloween-event-and-weapon-balancing/1100-6497325/) | Ajustes reais de dano, recoil, ADS e mobilidade | Criar tabela de balanceamento por arma e faixa de distância. |
| [Guia comunitário de Gunsmith em COD Mobile](https://www.reddit.com/r/CallOfDutyMobile/wiki/gunsmithing_guide/) | Stats de hip fire, ADS, mobilidade, controle, TTK e reload | Alinhar Gunsmith, preview de stats e efeito real no runtime. |
| [DoteSports — retorno de slide/reload cancel](https://dotesports.com/call-of-duty/news/modern-warfare-3-dev-officially-confirms-return-of-slide-reload-canceling) | Cancelamento como ferramenta de combate, não exploit | Liberar cancelamento apenas quando estado e animação forem consistentes. |
| [VideoGamer — slide e reload cancel em MW3](https://www.videogamer.com/news/mw3-reload-cancel/) | Transição reload → troca → tiro | Definir janela de cancelamento e evitar recarga instantânea injusta. |

**Leitura visual alvo:** arma ancorada próximo ao eixo central, viewmodel com parallax forte, HUD limpo nas bordas, feedback central curto e controles de ação nos cantos inferiores.

### 21.3 Referências técnicas

| Fonte | Valor técnico | Uso imediato |
|---|---|---|
| [YheChen/FPS — servidor autoritativo de referência](https://github.com/YheChen/FPS) | Tick fixo, predição, reconciliação, interpolação e lag compensation | Modelo arquitetural para o multiplayer autoritativo. |
| [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) | Snapshot, interpolação de entidades, predição local e rewind de hit | Ajustar janela de lag compensation e correção suave. |
| [Colyseus Prediction](https://github.com/colyseus/colyseus/blob/master/PREDICTION.md) | Mesma função de simulação no cliente e servidor | Evitar divergência entre predição e estado autoritativo. |
| [Design de servidor de estado em tempo real](https://chiraghasija.cc/posts/design-real-time-multiplayer-game-state-server-system-design/) | Compressão delta, interesse por área e alvo de latência | Reduzir bandwidth sem perder responsividade. |
| [Client-side prediction and lag compensation](https://bubble.ro/2026/08/20/client-side-prediction-and-lag-compensation-the-illusion-of-a-local-game/) | Rollback, replay de inputs e janela de compensação | Definir limites anti-teleporte e tratamento de perda de pacote. |

### 21.4 Decisões reforçadas

1. **Movimento é simulação, não só animação.** Velocidade, colisão, hitbox e janela de cancelamento devem mudar no estado lógico.
2. **Cancelamento precisa de custo.** Momentum, stamina ou recuperação impedem spam infinito.
3. **Gunplay precisa de três camadas.** Determinismo no servidor, feedback no cliente e tuning por arma nas regras compartilhadas.
4. **Netcode segue servidores autoritativos.** O cliente envia input; o servidor decide posição, dano, reload, hit e score.
5. **Visual é validado por teste.** Cada referência vira um critério objetivo: janela de input, FPS alvo, legibilidade do HUD ou silhueta do viewmodel.

### 21.5 Próximo pacote de referência

| Pacote | Referência prioritária | Saída esperada |
|---|---|---|
| Movement feel | Clip com slide cancel em 60 fps | Tabela de tempo: início, janela útil, cancelamento e recuperação. |
| ADS/viewmodel | Captura por classe de arma | Pose hip, pose ADS, FOV, sway e escondeirito por classe. |
| Reload cancel | Captura comparando cancelar cedo e tarde | Estado lógico: mag antigo, mag novo, ponto sem retorno e som. |
| Melee | Referência de ângulo e alcance | Hitbox frontal, lateral e backstab com dano distinto. |
| HUD mobile | Layout de 2, 3 e 4 dedos | Zonas seguras, tamanhos mínimos, opacidade e reordenação. |
| Netcode | Servidor autoritativo de referência | Tick fixo, buffer de input, snapshot, reconciliação e lag comp. |
