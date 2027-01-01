# CORP-7 — Direção artística de referência

**Projeto:** PROJECT BLACKOUT  
**Identidade visual-alvo:** POD 32 — FALLOFF PROTOCOL / CORP-7  
**Status:** documentação publicada; arquivos binários de referência ainda precisam ser adicionados ao repositório.

## Decisão de direção

A direção artística anterior deve ser substituída integralmente pela identidade CORP-7. Não criar uma mistura entre a identidade anterior e a nova. A migração visual deve preservar a arquitetura e os sistemas funcionais já existentes do PROJECT BLACKOUT.

## Escopo visual da substituição

- Identidade visual, linguagem industrial sci-fi e hierarquia de formas.
- Operadores/personagens, silhuetas, vestuário, equipamentos e materiais.
- Arsenal, com prioridade inicial para a pistola CORP-7 e seu viewmodel.
- Mãos, poses, animações de arma e integração do viewmodel.
- Cenários, arquitetura, cobertura, sinalização e props.
- Materiais PBR, iluminação, atmosfera, VFX e efeitos de impacto.
- HUD, tipografia, paleta, ícones e elementos de interface.

## Diretrizes técnicas

- Modelagem de produção em Blender; exportação de runtime em GLB/glTF.
- Materiais PBR coerentes, escala física consistente e geometria legível em gameplay.
- Rigging e animações próprios para personagens e armas; não usar bonecos-palito ou placeholders como resultado final.
- LODs e otimização de malha/texturas adequados ao orçamento de GPU e memória.
- Validar no Three.js/WebGL 2 e em viewport Android WebView; não assumir que o preview desktop representa o desempenho móvel.
- Não copiar modelos, marcas, mapas, personagens, interfaces ou assets proprietários de jogos comerciais.

## Referências

Os cinco arquivos listados em `REFERENCE_MANIFEST.md` são as fontes visuais de referência desta direção. Eles devem ser copiados sem alteração para `references/` nesta pasta, preservando os nomes e conferindo os SHA-256 antes de qualquer uso.

## Regra de migração

A auditoria e os protótipos podem avançar. A substituição definitiva dos assets atualmente integrados ao jogo permanece bloqueada até a aprovação dos protótipos visuais pelo responsável pelo projeto.

## Preservar

Não reescrever nem remover por conveniência:
- arquitetura React/TypeScript/Vite e runtime Three.js;
- movimentação, câmera, colisão, combate e controles;
- backend e lógica multiplayer;
- sistemas de áudio, HUD funcional e fluxo de build;
- ferramentas de teste e Preview.

Toda alteração nesses sistemas deve ser justificada por incompatibilidade técnica comprovada e submetida separadamente.
