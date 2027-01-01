# Realistic Modeling Research — TypeScript / Three.js

Escopo: técnicas de modelagem e renderização realista aplicáveis à stack do
PROJECT BLACKOUT (TypeScript + Three.js 0.175 / WebGL / Vite), com foco em
Android WebView. Este documento é uma pesquisa técnica; ele complementa
`docs/THREEJS_REFERENCE_IMPLEMENTATION_PLAN.md` e não substitui nenhum sistema
existente.

## 1. Fundamentos PBR no Three.js

- O Three.js usa o workflow **metallic-roughness** do glTF 2.0. As duas
  propriedades centrais são `roughness` (0 = espelho, 1 = difuso) e
  `metalness` (0 = dielétrico, 1 = metal). Materiais intermediários raramente
  são fisicamente corretos — use-os apenas para sujeira, oxidação ou tinta
  sobre metal.
- `MeshStandardMaterial` é o padrão para realismo; `MeshPhysicalMaterial`
  acrescenta clearcoat e transmission, mas tem custo de GPU maior e deve ficar
  restrito a vidro/lente/viseira, se necessário.
- Regras de color space que evitam 90% dos erros visuais:
  - `map` (albedo) e emissive: `THREE.SRGBColorSpace`.
  - `normalMap`, `roughnessMap`, `metalnessMap`, `aoMap`: `NoColorSpace`
    (dados lineares). Normal/roughness com sRGB alteram reflexo e relevo de
    forma incorreta.
  - `metalnessMap` e `roughnessMap` multiplicam os escalares do material:
    quando os mapas forem usados, defina os escalares em `1.0`.
- `normalScale` é um `Vector2` (`normalScale.set(x, y)`), não um número.
- O AO do glTF usa o canal vermelho e exige UV secundário (ou UV duplicada).

Fontes: Three.js MeshStandardMaterial docs; CraftPBR guide; better-design
materials guide (ver seção Fontes).

## 2. Pipeline de modelagem realista (Blender → glTF)

Fluxo recomendado para o projeto:

1. **Blockout** validado na câmera do jogo (FOV do viewmodel), não só em
   vista ortográfica. Proporção é barata de corrigir aqui.
2. **Low-poly final**: silhueta e bordas em geometria; parafusos, rosca,
   texturas de empunhadura e detalhes finos vão para o normal map via bake.
3. **UV**: densidade de texel consistente, ilhas retas para empacotamento,
   espelhamento apenas em partes que não carregam texto/marcações.
4. **Bake**: normal + AO de high-poly para low-poly. Bevels suaves podem ser
   gerados direto do CAD/high-poly (shader de bevel) em vez de esculpidos.
5. **Export**: `glTF Binary (.glb)`, `+Y Up`, `Apply Modifiers`, escala
   aplicada (Ctrl+A), unidades em metros. Materiais procedurais do Blender
   (Noise/Voronoi/ColorRamp) devem ser assados em imagens antes do export.
6. **Runtime**: `GLTFLoader` (+ `DRACOLoader`/`MeshoptDecoder` quando usado).
   Um armature por arquivo; shape keys viram morph targets.

Regras práticas citadas nos pipelines AAA de armas:
- Silhueta e grandes formas devem ser legíveis a 3 m; ruído fino desaparece a
  5 m. No FPS a arma está sempre perto: superfícies viradas para a câmera
  recebem mais detalhe e mais espaço de UV.
- Densidade de texel de referência AAA para viewmodel: ~120–170 px/cm.
- Texturing em passes: material base → tinta → desgaste por manuseio → sujeira
  → marcas. Roughness com variação entre materiais é o que evita o visual
  "plástico/uniforme".

## 3. Modelagem procedural em TypeScript (estado atual)

O projeto já gera geometria e texturas procedurais em `models.ts` e
`textures.ts` (canvas → `CanvasTexture`, mapas de cor/roughness/bump).
A pesquisa indica os limites dessa abordagem:

- **O que procedural resolve bem**: variantes de cor/desgaste, tiles do mapa,
  otimização de memória e ausência de downloads.
- **Onde procedural não escala**: silhuetas orgânicas (operador, K9) e armas
  fiéis às referências — exigem bake de high-poly e normal maps autorais.
- **Padrão TypeScript/Three.js para procedurais realistas** (bibliotecas
  como Ytra): blueprints determinísticos, cache de material, `dispose()`
  explícito, UVs em metros e mapas PBR gerados por seed. O projeto já segue
  parte disso (cache de material + reset por textura set).

Conclusão: manter o sistema procedural para terreno/props genéricos e usar
assets GLB autorais para armas e personagens, conforme o plano de referência.

## 4. Iluminação realista

Configuração-base recomendada (e já parcialmente presente no motor):

```ts
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; // ou AgX
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
```

- **Environment map é obrigatório para PBR**: metal sem `scene.environment`
  fica preto. `RoomEnvironment` + `PMREMGenerator` dá reflexos de estúdio com
  0 KB de download; HDRI 1k (1024×512) é suficiente quando precisar de um
  ambiente externo.
- Desde r155 as luzes são fisicamente baseadas: um `DirectionalLight` de
  chave fica em ~1–3 de intensidade.
- Sombras: frustum do `DirectionalLight.shadow.camera` ajustado ao cenário;
  `shadow.normalBias = 0.02–0.05` resolve acne sem peter-panning;
  `mapSize` 1024–2048 no mobile.

## 5. Orçamentos para Android WebView

Referências de mercado para WebGL mobile:

| Recurso | Alvo seguro | Teto de hero asset |
| --- | --- | --- |
| GLB por asset | 0,5–1,5 MB | 3–5 MB |
| Triângulos | 5k–25k por cena | 50k–80k |
| Draw calls | 15–25 | 50 |
| Textura | 512–1024 px (KTX2/WebP) | 2048 px |
| `devicePixelRatio` | cap 1,5–2 | nunca 3× em tela cheia |

- **KTX2/Basis** é o único formato que reduz memória de GPU (WebP só reduz
  download: a textura é descomprimida na VRAM em tamanho cheio).
- **Meshopt** decodifica mais rápido que Draco e suporta quantização; Draco
  comprime mais, mas exige decodificação WASM.
- `InstancedMesh` para tudo que repete (tambores, barreiras, cercas) e
  `mergeGeometries` para estáticos que dividem material.
- Pausar o loop quando a aba perde foco e dispôr geometrias/texturas/materiais
  ao trocar de cena — GC do JS não libera recursos de WebGL.
- Cenas mobile devem ser medidas em sessões de minutos (throttling térmico),
  não em segundos.

## 6. Aplicação no PROJECT BLACKOUT

Próximos passos técnicos em ordem de prioridade (sem trocar sistemas):

1. **Armas autorais**: blockout → low-poly → bake de normal/AO → GLB com
   sockets (`muzzle`, `sight`, `grip`, `suppressor`). Substituir as views
   procedurais apenas após validação visual no preview.
2. **Packing ORM** (Occlusion=R, Roughness=G, Metalness=B) em uma textura
   única por weapon set para reduzir uploads e draw calls.
3. **Environment check**: garantir que o PMREM atual ilumina os GLBs novos
   (metal não pode ficar preto) e revisar `envMapIntensity` por qualidade.
4. **Instancing audit**: props repetidos do mapa multiplayer via
   `InstancedMesh` com `computeBoundingSphere` após reposicionamento.
5. **Texturas**: manter canvas procedural para variar cor/desgaste; para os
   GLBs, migrar os mapas maiores para KTX2 quando o pipeline de build suportar.
6. **Validação**: comparar draw calls/triângulos/memória com
   `renderer.info` antes/depois de cada etapa e testar sessões longas no
   preset Baixo.

## Fontes

- Three.js — MeshStandardMaterial: <https://threejs.org/docs/pages/MeshStandardMaterial.html>
- CraftPBR — Three.js materials PBR setup: <https://craftpbr.com/guides/three-js-materials>
- Better Design — Three.js materials guide: <https://better-design.com/principles/three-js/materials>
- Blender→Three.js glTF export guide: <https://threejsresources.com/3d-software/blender-to-three-js>
- Blender export guide (GitHub): <https://github.com/funwithtriangles/blender-to-threejs-export-guide>
- Mint — Three.js lighting, PMREM e ACES: <https://docs.mint.gg/guides/threejs-lighting-shadows-pbr-environment-maps-and-postprocessing-guide>
- HDRI/PMREM lighting guide: <https://niallarnfield.com/hdri-lighting/>
- Three.js performance guide (mobile): <https://goodhandover.co.uk/guides/threejs-webgl-performance-guide/>
- Three.js performance optimization: <https://threejsresources.com/guides/performance-optimization>
- Comparativo de compressão GLB (WebP/KTX2/meshopt): <https://note.com/tarokobayashi/n/n79e3e4bd0bff>
- 3D weapon modeling process: <https://3dmodelingservice.com/3d-weapon-modeling/>
- ArtStation — realistic weapon breakdown: <https://www.artstation.com/blogs/teamfromearth/oAr1D/breakdown-how-to-make-a-weapon-look-realistic-and-eye-catching>
- GamesArtist — advanced weapon creation: <https://gamesartist.co.uk/advanced-weapon-creation-prop-breakdown-howel-ganuchaud/>
- Ytra — procedural buildings Three.js (padrão TypeScript): <https://github.com/HampusAndersson01/ytra>
