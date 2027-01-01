# Protocolo de auditoria — migração visual CORP-7

## Objetivo

Mapear a distância entre o estado visual atual do PROJECT BLACKOUT e a direção CORP-7, sem substituir assets de produção nesta etapa.

## Inventário obrigatório

Para cada elemento visual existente, registrar:
- caminho e identificador do asset;
- tipo (personagem, arma, viewmodel, cenário, prop, material, textura, VFX, HUD);
- formato, dimensões, contagem de polígonos e resolução de textura, quando aplicável;
- dependências, referências no código e pontos de carregamento;
- estado: manter tecnicamente, substituir, retrabalhar ou remover;
- impacto esperado em CPU, GPU, memória e tamanho de download;
- risco de integração e plano de rollback.

## Avaliação de qualidade

Comparar os assets com as referências CORP-7 em:
- silhueta, proporção, escala e leitura a distância;
- densidade geométrica e qualidade de acabamento;
- materiais, roughness/metalness, desgaste e resposta à iluminação;
- consistência de paleta, contraste e sinalização;
- qualidade de rigging, poses e animações;
- coerência entre world model e first-person viewmodel;
- legibilidade do HUD durante movimento e combate.

## Protótipos permitidos

Preparar somente protótipos isolados e reversíveis para:
1. pistola CORP-7 e mãos em primeira pessoa;
2. um operador de referência;
3. um pequeno módulo de cenário industrial;
4. amostra de materiais e iluminação;
5. estudo de HUD.

Os protótipos não devem substituir assets ativos nem alterar o fluxo principal de gameplay.

## Aprovação e bloqueios

- Não substituir assets integrados antes da aprovação explícita dos protótipos.
- Não alterar movimentação, câmera, colisão, armas funcionais, multiplayer ou backend como parte desta migração visual.
- Não apagar assets antigos; manter rollback e rastreabilidade.
- Não declarar homologação sem build, testes de regressão e inspeção do Preview.
- Separar resultados desktop e Android WebView; não extrapolar métricas entre dispositivos.

## Entregáveis da auditoria

1. Inventário de assets atuais.
2. Matriz atual → destino CORP-7.
3. Lista de lacunas e dependências.
4. Orçamento de polígonos/texturas por categoria.
5. Plano de produção por lotes.
6. Protótipos reversíveis para aprovação.
7. Relatório de riscos e critérios de homologação.
