# PROJECT BLACKOUT — Contract Wars Design & Production Framework

**Status:** Diretriz de pré-produção e evolução  
**Plataforma prioritária:** Android WebView  
**Renderização:** Three.js + WebGL 2  
**Repositório:** https://github.com/Dantiano/ARENA-AI-Project-Blackout

## 1. Objetivo e hierarquia documental

Este documento integra o brainstorm de desenvolvimento inspirado em Contract Wars ao estado técnico do Project Blackout.

A regra principal é **evoluir o projeto existente, não reconstruí-lo**. O código, os módulos e os testes já presentes no repositório são a fonte da verdade sobre o estado implementado. Este documento define direção de produto e requisitos futuros; não transforma funcionalidades planejadas em funcionalidades concluídas.

Hierarquia de decisão:
1. Código e testes atuais determinam o que existe.
2. `docs/DEVELOPMENT_PROMPT.md` define o estado técnico conhecido e as regras gerais de engenharia.
3. Este documento define a direção de produto inspirada em Contract Wars.
4. `docs/ARENA_AI_EXECUTION_ORDER.md` define como o Arena AI deve executar e validar as etapas.

Quando houver conflito, preservar o código funcional e registrar a divergência antes de alterar arquitetura.

## 2. Referência de design: Contract Wars

Contract Wars é referência histórica de design para um FPS militar com combate em primeira pessoa, progressão de personagem, armamento customizável, economia, contratos e modalidades competitivas.

A referência deve ser estudada por meio de material público verificável. Distinguir sempre:
- **Confirmado:** característica sustentada por documentação ou material histórico verificável.
- **Interpretação de design:** leitura funcional que orienta uma implementação independente.
- **Proposta Blackout:** sistema novo definido para este projeto.
- **Não confirmado:** informação que não deve ser apresentada como fato.

Não copiar código, mapas, nomes de facções, personagens, modelos, texturas, interface, áudio, marcas ou outros assets proprietários de Contract Wars. Criar identidade, facções, operadores, mapas e nomenclatura originais. A fidelidade desejada é de filosofia e estrutura de gameplay, não de reprodução de propriedade intelectual.

### 2.1 Pilares de produto

1. FPS militar em primeira pessoa.
2. Combate tático e responsivo, com movimentação expressiva.
3. Arsenal com armas e acessórios configuráveis.
4. Operadores e especializações.
5. Progressão por experiência, patentes e desafios.
6. Contratos e objetivos de partida.
7. Economia e inventário coerentes.
8. Experiências PvP e PvE.
9. Multiplayer competitivo com autoridade no servidor.
10. Desempenho e usabilidade prioritariamente móveis.

### 2.2 Ciclo principal do jogador

```text
Entrar no jogo
  -> selecionar operador/facção original
  -> preparar equipamento
  -> selecionar contrato ou modalidade
  -> entrar na partida
  -> combater e cumprir objetivos
  -> calcular resultado no servidor
  -> receber XP, créditos e recompensas
  -> desbloquear equipamentos/habilidades
  -> personalizar arsenal
  -> selecionar nova operação
```

Cada transição deve ser implementada e testada como fluxo funcional. Não basta criar telas isoladas ou dados sem integração.

## 3. Modos de jogo

O projeto deve evoluir por etapas, sem implementar todos os modos em paralelo.

### 3.1 PvP
- Team Deathmatch: equipes competem por limite de eliminações ou tempo.
- Team Elimination: vidas/rodadas e condições de vitória explicitamente definidas.
- Tactical Conquest: captura, disputa e defesa de objetivos.
- Target/Objective mode: modo de objetivo com regras próprias, caso seja aprovado após análise de escopo.
- MR12 competitivo: manter como modalidade independente já modelada no projeto; não tratá-la como representação histórica de Contract Wars.

### 3.2 PvE
- Reativar IA e waves como modo selecionável.
- Preservar o campo de treinamento sem NPCs, conforme a diretriz atual.
- Integrar objetivos, escalonamento de dificuldade, drops e recompensas.
- Adicionar variantes de inimigos apenas após homologar navegação, percepção, combate e performance.

### 3.3 Ordem de produção
1. Homologar combate local e mapa de teste.
2. Integrar um modo PvE funcional usando os módulos existentes.
3. Fechar uma modalidade PvP com servidor autoritativo.
4. Integrar progressão e economia ao loop de partida.
5. Adicionar outras modalidades após validação dos sistemas compartilhados.

## 4. Sistemas de progressão, inventário e economia

### 4.1 Progressão
Proposta de sistemas:
- XP por partida, desempenho e objetivos.
- Patentes/níveis de conta.
- Desafios e contratos.
- Desbloqueio gradual de armas, acessórios e cosméticos originais.
- Especializações/habilidades com efeitos claramente documentados e balanceáveis.

Não conceder recompensas com base em dados não validados pelo servidor em partidas online.

### 4.2 Arsenal e Gunsmith
Integrar o catálogo de armas e o Gunsmith já existentes a:
- requisitos de desbloqueio;
- propriedade do item;
- disponibilidade no inventário;
- custo de compra e manutenção, se adotado;
- loadout selecionado;
- modificadores e limites de balanceamento;
- persistência segura.

Atributos de arma devem vir de uma fonte de dados consistente. Evitar duplicar estatísticas em UI, cliente e servidor.

### 4.3 Economia
A economia deve ser desenhada para cada modalidade. Não misturar automaticamente:
- economia persistente da conta;
- dinheiro temporário de uma partida/rodada;
- recompensa de contrato;
- custo de equipamento;
- XP e progressão.

O MR12 mantém sua economia por rodada isolada. Uma futura economia persistente deve ser um sistema distinto, com regras de obtenção, gasto, limites e prevenção de duplicação.

### 4.4 Persistência
- Progresso offline/local pode utilizar armazenamento do navegador, com versão de schema e migração.
- Dados competitivos e recompensas online precisam de persistência no backend.
- Não armazenar segredos ou autoridade de economia no cliente.
- Tratar dados locais como manipuláveis pelo usuário.

## 5. Arquitetura técnica — Android WebView

### 5.1 Stack existente a preservar
- React + TypeScript + Vite para aplicação.
- Three.js para cena e renderização 3D.
- WebGL 2 como alvo gráfico.
- Web Audio API para áudio do navegador.
- WebSocket para comunicação em tempo real.
- Backend atual em Node.js/Express/`ws`, sujeito a auditoria antes de qualquer migração.

Não adicionar engine nativa ou substituir Three.js sem RFC técnica, prova comparativa e aprovação explícita do responsável pelo projeto.

### 5.2 Camada de plataforma sugerida

A auditoria deve verificar se já existe implementação equivalente antes de criar arquivos. Organização lógica sugerida:

```text
src/platform/
  AndroidWebViewAdapter.ts
  WebGLCapabilities.ts
  DeviceProfile.ts
  LifecycleManager.ts
  MemoryMonitor.ts
  ContextRecovery.ts
  TouchInputAdapter.ts
```

Responsabilidades:
- detectar capacidades de WebGL e extensões disponíveis;
- selecionar perfil gráfico compatível;
- tratar pausa, retomada, perda de foco e rotação;
- gerir carregamento e descarte de recursos;
- responder à perda/restauração do contexto WebGL;
- adaptar controles touchscreen;
- coletar métricas de memória e frame time quando disponíveis.

A lista é uma proposta de organização, não autorização para duplicar módulos já existentes.

### 5.3 WebGL 2 e compatibilidade
- Verificar WebGL 2 em runtime.
- Não presumir que navegador desktop e Android WebView tenham comportamento idêntico.
- Testar no WebView real do dispositivo-alvo.
- Tratar ausência de extensão como cenário esperado.
- Evitar depender de WebGPU para o primeiro release.
- Recuperar recursos após context loss quando tecnicamente viável; oferecer recuperação segura/reload quando não for.
- Nunca declarar compatibilidade Android com base apenas no Preview desktop.

### 5.4 Performance
Prioridades:
- reduzir draw calls e mudanças de material;
- frustum culling;
- LOD para personagens, armas e ambiente;
- instancing para objetos repetidos;
- atlas e reutilização de materiais;
- compressão de geometria e texturas;
- carregamento progressivo;
- iluminação baked quando apropriado;
- limitar sombras dinâmicas e pós-processamento;
- evitar alocações e criação de objetos por frame;
- descarte explícito de geometria, materiais, texturas e render targets.

A resolução dinâmica deve usar métricas estabilizadas, histerese e limites documentados para evitar oscilações. Não reduzir qualidade apenas por uma queda momentânea de FPS.

## 6. Pipeline de arte e modelagem 3D

### 6.1 Pipeline
Blender para criação e preparação de assets; glTF/GLB para runtime Three.js.

Fluxo:
1. concept art e ficha técnica;
2. blockout e aprovação de escala/silhueta;
3. modelagem high/low conforme necessidade;
4. UV e materiais PBR;
5. rigging e skinning quando aplicável;
6. animações;
7. exportação glTF/GLB;
8. compressão/otimização;
9. integração no Three.js;
10. inspeção visual no Preview e WebView.

### 6.2 Requisitos por categoria

**Armas**
- silhueta e proporções convincentes;
- componentes legíveis e separados quando necessário;
- materiais coerentes (metal, polímero, borracha, madeira);
- carregador, ferrolho, mira e acessórios representados de forma consistente;
- viewmodel separado do modelo de mundo quando necessário;
- animações de idle, disparo, ADS, recarga, inspeção e troca, conforme escopo.

**Operadores**
- proporções anatômicas plausíveis;
- vestuário e equipamento com volume e silhueta;
- colete, bolsas, rádio, headset, capacete e acessórios coerentes;
- rig funcional e animações compatíveis com o gameplay;
- LODs e materiais otimizados.

**Ambientes**
- arquitetura modular e escala consistente;
- rotas e cobertura testáveis;
- materiais PBR;
- sinalização e storytelling ambiental originais;
- colisão simplificada separada da malha visual quando conveniente;
- iluminação e sombras ajustadas ao orçamento mobile.

### 6.3 Qualidade visual
Geometria primitiva é permitida em protótipo, colisão e blockout. Não é aceita como substituta de asset final.

A qualidade não será avaliada apenas por contagem de polígonos. Avaliar silhueta, proporção, materiais, textura, iluminação, animação, composição e legibilidade.

Cada asset deve ter orçamento definido de polígonos, materiais, resolução de textura e memória estimada. Evitar números universais antes de medir o dispositivo-alvo.

### 6.4 Compressão
Avaliar glTF/GLB, Meshopt ou Draco para geometria e KTX2/Basis para texturas. Escolher com base em compatibilidade, custo de decodificação e medição no dispositivo. Não aplicar compressão sem verificar o loader e os recursos existentes.

## 7. Multiplayer competitivo

### 7.1 Princípios
- servidor autoritativo para estado competitivo;
- validação server-side de movimento, tiro, dano, score, rodada e recompensa;
- tick fixo documentado;
- sincronização com snapshots;
- predição e reconciliação do jogador local;
- interpolação de entidades remotas;
- lag compensation com limites e histórico controlado;
- rate limits e validação de mensagens;
- sessões, lobby e matchmaking reais;
- persistência de resultado e prevenção de duplicação.

### 7.2 Backend
Auditar primeiro o backend `ws` existente. Comparar a evolução interna com frameworks como Colyseus somente por prova técnica documentada. Não migrar por preferência ou moda.

### 7.3 Tribunal multiagente
Agentes e tribunal podem observar métricas, diagnosticar e recomendar alterações. Parâmetros competitivos (tick rate, buffers, autoridade, hit validation e lag compensation) não podem ser alterados autonomamente em produção sem testes, limites e aprovação. Registrar propostas, evidências, valores anteriores e posteriores e rollback.

## 8. Mapa, navegação e balanceamento

Cada mapa deve possuir:
- mapa de rotas e conexões;
- análise de linhas de visão;
- cobertura alcançável e útil;
- rotas alternativas;
- pontos de entrada e saída;
- spawns protegidos;
- teste de simetria ou assimetria intencional;
- teste de navegação e colisão;
- validação de vantagem de sniper e zonas de spawn trap.

O Setor Porto e o Campo de Provas existentes devem ser auditados antes de criar novos mapas. Uma variante noturna só deve avançar após homologação do mapa-base.

## 9. Critérios de homologação

Metas iniciais de engenharia, sujeitas a medição:
- 30 FPS sustentados como alvo mínimo no dispositivo Android de referência;
- 60 FPS como objetivo em dispositivos mais capazes;
- ausência de travamentos críticos;
- controles touch sem conflito de gestos;
- carregamento de mapa sem bloqueios prolongados;
- recuperação segura de contexto WebGL;
- estabilidade térmica e de memória em sessão prolongada;
- sincronização e validação multiplayer comprovadas por testes de rede.

Não declarar uma meta alcançada sem registrar dispositivo, versão Android/WebView, preset, duração do teste e métricas.

### Evidências obrigatórias
- resultado de lint, testes e build;
- commit SHA;
- screenshots ou vídeo do Preview quando relevante;
- gravação/log do teste no WebView físico quando aplicável;
- métricas de FPS/frame time, draw calls, triângulos e memória;
- lista de limitações conhecidas.

## 10. Roadmap de produção

### Fase 0 — Auditoria
Mapear arquivos, módulos, dependências, testes, arte atual e discrepâncias documentais. Nenhuma reconstrução ampla.

### Fase 1 — Fundação Android WebView
Validar WebGL 2, lifecycle, touch, recursos, contexto e perfis gráficos no dispositivo real.

### Fase 2 — Vertical slice
Um mapa, um operador, duas armas, HUD, controles e combate completos com assets de qualidade final. Aprovação visual e funcional antes de expandir conteúdo.

### Fase 3 — Sistemas de produto
Integrar operador/facções originais, arsenal, inventário, progressão, contratos e economia.

### Fase 4 — PvE
Integrar IA e waves a um modo selecionável sem alterar o campo de treinamento.

### Fase 5 — PvP autoritativo
Fechar uma modalidade online, incluindo lobby, sincronização, dano, score, respawn e persistência.

### Fase 6 — Conteúdo e modalidades
Expandir mapas, armas, operadores, contratos e modos com base em sistemas homologados.

### Fase 7 — Release
Balanceamento, otimização, testes prolongados, documentação e checklist de lançamento.

## 11. Regras de decisão

1. Não reconstruir o projeto do zero.
2. Não remover módulos preservados sem autorização.
3. Não declarar implementado o que não foi testado.
4. Não criar sistemas duplicados.
5. Não introduzir dependência sem justificar custo, compatibilidade e manutenção.
6. Não iniciar produção definitiva de arte sem concept/brief aprovado.
7. Não alterar parâmetros competitivos automaticamente.
8. Não considerar Preview desktop como homologação Android.
9. Executar etapas pequenas, reversíveis e rastreáveis.
10. Registrar bloqueios em vez de improvisar soluções não aprovadas.

## 12. Resultado esperado

Um FPS militar independente, com identidade própria, combate responsivo, arsenal configurável, progressão e economia integradas, modos PvP/PvE, multiplayer autoritativo e apresentação 3D de qualidade, executado prioritariamente em Android WebView por Three.js/WebGL 2.

O sucesso será medido por uma experiência jogável integrada e homologada, não pela quantidade de módulos ou linhas de código.
