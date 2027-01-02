# Corpo realista do operador — pesquisa e implementação

## Objetivo
Modelar o operador de corpo inteiro com leitura militar, proporções adultas e
custo compatível com WebGL/Android. A etapa não substitui o viewmodel em primeira
pessoa: ela cria a base corporal para aprovação visual, terceira pessoa futura e
hitzones consistentes.

## Referências técnicas
- **Proporções humanas**: personagem adulto realista usa cerca de 7,3–7,5 cabeças
  de altura; quadril próximo de 50% da altura, cotovelo próximo da linha da cintura
  e joelho na metade inferior da perna. A silhueta tática deve permanecer legível
  antes dos detalhes de equipamento.
- **Rig humanoide**: ossos nomeados `Hips`, `Spine`, `Chest`, `Neck`, `Head`,
  `UpperArm`, `LowerArm`, `Hand`, `UpperLeg`, `LowerLeg` e `Foot` por lado
  facilitam retarget de idle, caminhada e corrida.
- **Pipeline PBR**: albedo em sRGB; normal, roughness, metalness e AO em espaço
  linear. Roughness varia entre tecido, couro, tinta, metal e luva para evitar
  aparência plástica.
- **Iluminação**: ACES Filmic, sombra suave, luz chave quente, luz de recorte fria
  e environment map neutro. Metal sem environment fica preto no Three.js.
- **Referência de asset gratuito atual**: “Soldier models” by vinish.dev,
  CC BY 4.0. Cada modelo tem 15.108–17.740 triângulos, 976 KB–1,5 MB, esqueleto
  humanoide de 17 ossos e clips `idle`, `walk` e `run`.

## Técnica aplicada
1. **Asset realista em GLB**
   - Seis corpos completos já estão em `public/assets/models/operators/`.
   - O modelo é carregado por `GLTFLoader`, com sombras ativas em todas as malhas.
   - `normalizeOperatorModel()` padroniza o corpo em 1,80 m, alinha o solo em `Y=0`
     e centraliza o volume em X/Z sem deformar proporções.
2. **Animação esquelética**
   - `AnimationMixer` atualiza por delta no loop de render.
   - A tela permite comparar `idle`, `walk` e `run` com crossfade curto.
3. **Auditoria em runtime**
   - `getOperatorModelStats()` mede altura, malhas, vértices e triângulos reais
     depois da normalização.
   - Opcionalmente é possível expandir para contagem de draw calls e texturas.
4. **Fallback procedural**
   - O blockout permanece para falha de rede, WebView antiga ou offline.
   - O fallback usa cápsulas para pernas/tronco/braços, esferas nas juntas e
     caixas de baixo custo nos detalhes.
   - Materiais compartilhados não são descartados ao trocar de variante.
5. **Descarte de memória**
   - Apenas modelos GLB removidos passam por `disposeOperatorModel()`.
   - Geometria, materiais e texturas embutidas são liberados antes de carregar
     a próxima variante.

## Orçamento Android
| Item | Alvo |
| --- | ---: |
| Corpo GLB | 15k–18k triângulos |
| Arquivo por corpo | ≤ 1,5 MB |
| Altura normalizada | 1,75–1,82 m |
| Fallback blockout | ≤ 12k triângulos |
| Texturas | PBR embutida; migrar para KTX2 quando disponível |

## Próximos passos
1. Revestir o corpo com equipamento modular por classe sem alterar o esqueleto.
2. Fixar a arma na mão direita e usar IK leve na mão de apoio.
3. Substituir hitzones de caixa por head, torso, pelvis, coxa e perna.
4. Exportar as variantes finais do Blender em GLB com LOD próximo e distante.
5. Medir draw calls no Preview Web antes da produção final das classes.

## Fontes
- Soldier models by vinish.dev — CC BY 4.0
- Three.js GLTFLoader e AnimationMixer
- Three.js MeshStandardMaterial e RoomEnvironment
- Estudo de proporção/rigging de rifleman com 7,4 cabeças e 30 ossos
- Estudo de morph targets e skinning no glTF 2.0
