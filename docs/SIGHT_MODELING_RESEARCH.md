# Pesquisa específica — Modelagem das miras

Escopo: transformar as miras de `src/game/models.ts` em uma biblioteca visual
consistente, legível em ADS e barata no Android WebView. Este documento é de
pesquisa e não substitui sistemas existentes.

## 1. Diagnóstico atual

O projeto já tem três helpers dedicados:

- `addHolographicOptic()` — inspirada em janela holográfica, com anel e ponto.
- `addReflexOptic()` — tubo compacto com ponto central.
- `addIronSights()` — pino frontal, asas protetoras e entalhe tangencial.

Pontos fortes: leitura imediata das silhuetas, tritium nos pinos, botões,
torretas e bases de trilho presentes.

Problemas técnicos:

1. Detalhes pequenos usam muitas caixas arredondadas, gerando custo alto.
2. Retículo é geometria 3D (toro, esferas e caixas), o que pesa e serra em tela.
3. Muitas submeshes separadas aumentam draw calls.
4. As dimensões das miras não seguem uma tabela única por arma.
5. O vidro não tem comportamento visual claramente separado do retículo.
6. Não há LOD de world model nem cache de mira reaproveitável.

## 2. Medição atual do viewmodel

Medição por `group.traverse()` em ambiente Node. O valor é da arma completa,
não só da mira, e serve como baseline antes da refatoração.

| Arma | Meshes | Triângulos | Vértices | Materiais |
|---|---:|---:|---:|---:|
| MK18 | 75 | 38.568 | 113.715 | 14 |
| CORP-9 | 45 | 25.332 | 75.940 | 8 |
| MP5 | 53 | 25.888 | 76.548 | 11 |
| M870 | 58 | 28.836 | 85.380 | 11 |
| L96 | 63 | 29.428 | 87.282 | 11 |
| AKR-74 | 68 | 37.768 | 113.124 | 8 |
| Vector-9 | 61 | 30.600 | 90.672 | 10 |
| Breach-12 | 56 | 30.736 | 91.992 | 8 |
| Longbow DMR | 56 | 25.204 | 74.855 | 10 |
| Judge-357 | 34 | 18.324 | 54.848 | 8 |

Armas atuais já passam do orçamento ideal para viewmodels Android. A refatoração
de mira não pode adicionar mais geometria; ela deve reduzir custo e aumentar a
legibilidade.

## 3. Datasheet aplicável

### 3.1 Janela holográfica — EXPS3

Referência de proporção e função:

- Dimensões externas: **96,5 × 58,4 × 73,7 mm**.
- Janela: aproximadamente **30 × 23 mm**.
- Retículo clássico: **anel de 68 MOA + ponto de 1 MOA**.
- Clique de ajuste: **0,5 MOA**.
- A base elevada é projetada para co-witness inferior de 1/3 com miras metálicas.

Fontes: especificação oficial EOTech EXPS3 e páginas de produto com datasheet.

### 3.2 Reflexo compacto — Micro T-2

Referência de tubo compacto:

- Tubo sem suporte: **68 × 41 × 36 mm**.
- Tubo com suporte/tampas: **79 × 41 × 47–48 mm**.
- Abertura útil: **18 mm**.
- Ponto típico: **2 MOA**.
- Eixo óptico: **20 mm acima do trilho Picatinny/Weaver**.

Fonte: especificação oficial Aimpoint Micro T-2.

### 3.3 Miras metálicas

- Mira frontal: **pino, conta ou anel**; deve ficar centrada no entalhe traseiro.
- Mira traseira: **entalhe aberto ou anel/peep**.
- As **barras de luz** entre o pino e as bordas do entalhe são parte essencial
  da leitura visual; o espaço vazio é mais importante que o volume metálico.
- Miras tangenciais usam uma rampa deslizante para ajuste de distância.
- AK-74: mira traseira tangencial ajustável de **100 a 1.000 m**; a linha de mira
  fica aproximadamente **48,5 mm acima do eixo do cano**.

### 3.4 Luneta de precisão

Blocos mínimos para leitura realista:

- **Ocular** com olheira de borracha e anel de dioptria.
- **Tubo central** de 30 mm.
- **Sino da objetiva** de 50 mm ou menor para mobile.
- **Torretas** de elevação, vento e paralaxe.
- **Suportes/rings** com base no trilho.
- **Sunshade** opcional, apenas quando a arma for sniper/DMR.

## 4. Direção de modelagem

### 4.1 Holográfica

- Forma externa: caixa alongada com topo arqueado e janela grande.
- Bloco estrutural único: base + laterais + topo unidos.
- Janela: uma superfície curva ou plano levemente inclinado.
- Detalhes finos — parafusos, rosca das torretas, textura de borracha — no
  normal map, não em geometria.
- Retículo: textura emissor em canvas, com anel de 68 MOA e ponto de 1 MOA.

### 4.2 Reflexo

- Tubo compacto torneado em `LatheGeometry` ou cilindro com tampas arredondadas.
- Suporte baixo e curto, integrado ao bloco do tubo.
- Vidro frontal levemente curvo; vidro traseiro é opcional.
- Ponto de 2 MOA em canvas emissor, nunca esfera 3D.
- Duas torretas apenas: elevação em cima e vento na lateral.

### 4.3 Miras metálicas

- Frontal: base rampa + pino fino + asas anguladas.
- Traseira: bloco + folha tangencial + entalhe com bordas destacadas.
- Tritium apenas como pequeno plano emissor, não esfera.
- Marcações de distância em textura ou normal map.

### 4.4 Luneta

- Perfis giratórios para tubo, sino e ocular.
- Torretas cilíndricas com knurling no normal map.
- Suportes como dois blocos arredondados simples.
- Retículo MIL como canvas emissor com `depthWrite: false`.
- A arma deve desaparecer ou reduzir ao entrar na scope view; a vinheta/tela
  assume a leitura final.

## 5. Pipeline de implementação

1. **Biblioteca de miras**
   Criar `buildSight(kind, dimensions, materials)` com cache por qualidade.
   Tipos iniciais: `holo`, `reflex`, `irons`, `scope`.

2. **Contrato de dimensões**
   Cada mira recebe medidas em metros, origem no topo do trilho e eixo `-Z`.
   A API não deve depender de offsets mágicos espalhados nas armas.

3. **Retículo**
   Usar `CanvasTexture` com linha 1,5–2 px, mipmaps e anisotropia 4–8.
   Um material emissor por retículo e `depthWrite: false`.
   Evitar `SphereGeometry` para ponto: causa serrilhado e desperdiça triângulos.

4. **Merge**
   Unir geometria estática da mira por material. Meta: uma mesh estrutural,
   uma de vidro e uma de retículo.

5. **Qualidade**
   Baixo: retículo reduzido, sem torretas detalhadas.
   Médio/Alto: geometria padrão.
   Ultra: normal map maior e suavização extra da borda do vidro.

6. **LOD**
   Viewmodel: detalhe principal.
   World model: 40–60% do triângulo.
   Distância extrema: silhueta simples e retículo desligado.

## 6. Orçamento-alvo por mira

| Tipo | Triângulos | Meshes | Textura | Observação |
|---|---:|---:|---:|---|
| Reflexo | ≤ 900 | 2–3 | 512 px | tubo + base + vidro |
| Holográfica | ≤ 1.500 | 2–3 | 512–1.024 px | janela maior e topo detalhado |
| Miras metálicas | ≤ 700 | 1–2 | 512 px | frontal + traseira unidas |
| Luneta | ≤ 2.500 | 3–4 | 1.024 px | tubo, sino, ocular e torretas |

Retículo não conta como geometria; deve ser canvas emissor. O número de
draw calls deve ser medido no `renderer.info` antes e depois.

## 7. Critérios de aceite

- O ponto central deve permanecer legível com FOV do ADS completo.
- A mira não pode esconder o alvo em movimento ou recuo.
- As barras de luz das miras metálicas devem ser visíveis.
- O retículo não pode tremer mais que o viewmodel.
- Nenhum pixel apagado em `Baixo` por excesso de transparência.
- Redução mínima esperada na primeira passagem: **30% de triângulos no viewmodel**
  e pelo menos **40% menos meshes de mira**.
- Cada arma migrada deve manter ou reduzir `renderer.info.render.triangles`.

## 8. Ordem recomendada

1. AKR-74 — valida miras metálicas, a mais crítica de leitura.
2. MK18 — valida holográfica e co-witness.
3. MP5 e Vector-9 — valida reflexo compacto.
4. L96 e Longbow — valida luneta e retículo MIL.
5. Pistolas e escopetas — refinamento final.

## 9. Painel visual

Painel original do projeto:

`docs/assets/sight-modeling-reference-board.svg`

O painel mostra janela holográfica, reflexo compacto, massa de mira tangencial,
tubo de precisão e contrato de retículos. É material autoral; não usa screenshot
protegido.

## 10. Fontes

- EOTech — EXPS3 HWS: <https://www.eotechinc.com/products/eotech-hws-exps3>
- Aimpoint — Micro T-2: <https://us.aimpoint.com/product-single-view-page/aimpoint-micro-t-2/>
- Iron sight — anatomia e alinhamento: <https://military-history.fandom.com/wiki/Iron_sight>
- AK-74 — miras tangenciais: <https://en.wikipedia.org/wiki/AK-74>
- Referência de LOD/attachment FPS: <https://www.cgtrader.com/3d-models/military/gun/optical-sight-fps-gun-attachment-for-unreal-engine>
- Referência de LODs múltiplos de attachments: <https://www.cgtrader.com/3d-models/military/gun/weapon-mods-vol-1-fps-gun-attachments-for-unreal-engine>
