# Referências de Performance e Gameplay — Aplicáveis ao Project Blackout

## Bibliotecas de performance (MIT, prontas para usar)

### 1. three-mesh-bvh — Aceleração de raycasting e colisão
**Repo:** https://github.com/gkjohnson/three-mesh-bvh · MIT · v0.9.15

**O que resolve:** o raycaster nativo do Three.js testa triângulo por triângulo — O(N). O BVH reduz para O(log N). Com `firstHitOnly = true`, uma raycast contra um modelo de 80k triângulos cai de milissegundos para microssegundos.

**Aplicação direta no Project Blackout:**
- `FpsEngine` — raycast de bala (hitscan) contra geometria de nível
- IA — linha de visão dos inimigos (cone de visão → raycast)
- Física — colisão de jogador com o mundo (shapecast para cápsula vs. mundo)
- Mesh de faca — verificação de alcance de melee

**Instalação:**
```bash
npm install three-mesh-bvh
```

**Uso:**
```ts
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

// Após carregar geometria estática de nível:
levelMesh.geometry.computeBoundsTree();
raycaster.firstHitOnly = true;
```

### 2. KTX2 / Basis Universal — Compressão de texturas GPU
**Ferramenta:** Khronos `toktx` ou `gltf-transform` · Licença aberta

**O que resolve:** texturas RGBA não comprimidas ocupam largura × altura × 4 bytes na GPU. KTX2 comprime 4–8× mantendo qualidade visual. Texturas ficam comprimidas na VRAM — sem descompressão em runtime.

**Impacto medido** (referência: iniGlowee/threejs-game-optimization):
- VRAM de texturas de personagem: ~550 MB → ~20 MB
- VRAM total da cena: ~800 MB → ~120 MB

**Aplicação direta:** as texturas procedurais do projeto (`textures.ts`) podem ser exportadas como KTX2 no pipeline de build para reduzir VRAM no Android WebView.

### 3. meshoptimizer / gltf-transform — Compressão de geometria e LOD
**Repo:** https://github.com/zeux/meshoptimizer · MIT

**O que resolve:** simplifica malhas para gerar LODs automaticamente, comprime buffers de vértices (meshopt) e remove atributos desnecessários.

**Aplicação direta:** gerar LODs para props repetidos (tambores, barreiras, sacos de areia) e comprimir modelos GLB antes de importar.

---

## Referências de netcode multiplayer autoritativo

### 4. threejs-multiplayer-fps — FPS autoritativo completo (referência direta)
**Repo:** https://github.com/chrisbuczek/threejs-multiplayer-fps · MIT

**Stack idêntica:** Three.js + TypeScript + Node.js + WebSocket (ws)

**O que já resolve (pode ser adaptado ao Project Blackout):**

| Sistema | Como funciona | Estado no Blackout |
|---|---|---|
| Servidor autoritativo 30 Hz | Tick fixo, valida movimento e tiro | Parcial — tick existe, validação de tiro não |
| Client prediction | Mesmo código de movimento no cliente e servidor | Pendente |
| Reconciliação | Corrige posição do cliente quando diverge do servidor | Pendente |
| Interpolação de remotos | Outros jogadores desenhados 100 ms no passado | Pendente |
| Lag compensation | Rewind de 250 ms para hit detection | Pendente |
| Hitboxes servidora | Colisão AABB no servidor (mesmo código compartilhado) | Parcial |
| Salas/Lobby | Criar, listar, entrar com senha | Pendente |
| Respawn autoritativo | Servidor decide spawn e morte | Pendente |

**Arquivos úteis para referência:**
- `shared/src/movement.ts` — física compartilhada cliente/servidor
- `server/src/combat.ts` — hit detection com lag compensation
- `server/src/match.ts` — loop de partida, score, respawn
- `shared/src/protocol.ts` — protocolo de mensagens versionado

### 5. cs-shq (Houdao Fire) — FPS open-source completo no browser
**Repo:** https://github.com/yllkallaba-dev/cs-shq · MIT / CC BY 4.0

**Relevância:** jogo FPS no browser com Three.js + TypeScript, touch controls, bots, multiplayer, buy menu, economia, modos de jogo. 560+ testes automatizados.

**Sistemas que podem ser referenciados:**
- Recoil pattern por arma
- Menu de compra com economia
- Touch controls em mobile
- Administração de servidor dedicado
- Suporte PWA (installable)

### 6. MavonEngine — Engine com netcode Source-style
**Repo:** https://github.com/MavonEngine/Core · MIT (early WIP)

**Relevância:** arquitetura de rede inspirada no Source Engine (tick-based command buffer, reconciliação, culling por distância). Física Rapier3D, WebRTC via geckos.io.

**Padrão útil:** entidades compartilhadas cliente/servidor — escreve a lógica uma vez, o servidor simula e o cliente prediz.

---

## Técnicas de otimização Three.js (com medição real)

**Fonte:** https://github.com/iniGlowee/threejs-game-optimization

| Técnica | Impacto | Aplicação no Blackout |
|---|---|---|
| Cap pixel ratio (`min(devicePixelRatio, 2)`) | Enorme (1 linha) | Já parcialmente implementado; garantir cap 1.5 em mobile |
| BVH raycasting | Milissegundos → microssegundos | Substituir raycast AABB atual |
| KTX2 texturas | VRAM 800→120 MB | Pipeline de build para texturas procedurais |
| Shader program reduction | Fragment-bound scenes | Reduzir variações de material |
| Static matrix freeze | CPU per-frame | Congelar matrizes de props estáticos |
| Per-fragment occlusion fade | Oclusão barata | Aplicar em props densos |

---

## Prioridade de implementação

1. **three-mesh-bvh** — instalação imediata, substitui raycast atual, ganho de performance sem refatoração
2. **KTX2 no build** — maior ganho de VRAM para Android WebView
3. **Referência threejs-multiplayer-fps** — adaptar predição, reconciliação e lag compensation ao servidor existente
4. **LOD via gltf-transform** — gerar LODs para os props instanciados nos mapas novos
