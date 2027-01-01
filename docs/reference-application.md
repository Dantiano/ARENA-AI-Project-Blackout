# Aplicação das referências visuais

## Referências enviadas

| Referência | Leitura principal | Aplicação |
| --- | --- | --- |
| Boards de operador militar / spec-ops | Silhueta legível, modularidade e materiais dessaturados | Operador 3D com balaclava, shemagh, colete, pouches MOLLE, rádio e headset |
| Capturas USEC | Carga tática sóbria, armamento suprimido, acabamento desgastado | Nova paleta base do esquadrão e acessórios de peito/ombro no `buildOperatorFigure` |
| Board FPS militar | Hierarquia de UI, materiais e organização por categoria | Galeria de referências com prioridade visual e descrição por tema |
| Sugestão de build de SMG | Builds por papel: CQB, controle, precisão, mobilidade | Gunsmith persistente com modificadores reais de dano, precisão, cadência, alcance, mobilidade e controle |
| Armas nas pranchas | Supressor, mira e grip mudam a função, não só a estética | Attachments afetam tiro, recuo, recarga, velocidade de saque e spread no combate |

## Fluxo aplicado

1. A arte alimenta o idioma visual do operador e do mapa, mantendo leitura clara em mobile.
2. A galeria integrada preserva a referência durante o desenvolvimento e permite conferência em pausa.
3. O Gunsmith converte as escolhas visuais de build em stats reais.
4. As builds ficam no `localStorage` com sanitização e são recarregadas pelo motor.

## Evidências

- `npx tsc --noEmit`
- `npx tsx --test src/game/*.test.ts` — 119/119 aprovados
- `npm run build` concluído com sucesso
