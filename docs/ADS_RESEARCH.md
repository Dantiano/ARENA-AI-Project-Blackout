# Pesquisa ADS — Call of Duty Mobile

## Definição
ADS (*Aim Down Sights*) é a transição da arma da posição de quadril para a linha de visão. No CoD Mobile, o tempo de ADS é medido em milissegundos e afeta diretamente a vitória em reação: os dados e guias mostram que SMGs leves podem ficar próximas de 145–220 ms, assault rifles comuns ficam frequentemente entre 200–300 ms, e snipers costumam passar de 340 ms. Referências também reforçam que a transição precisa ser interrompível e suave, sem travar o controle do jogador.

## Parâmetros principais

| Parâmetro | Comportamento observado no CODM | Aplicação no Project Blackout |
| --- | --- | --- |
| Tempo de ADS | Armamento leve é mais rápido; scoped/sniper é mais pesado. | Perfis por arma em `src/game/codmGunplay.ts`, com MP5 em 190 ms, AR em 260–285 ms e sniper em 480 ms. |
| Sprint-to-fire | Sair do sprint atrasa o primeiro tiro. | `getSprintToFireSec()` aplica um cooldown inicial por classe. |
| Spread | Hip fire abre muito; ADS reduz o cone e o erro lateral. | `computeCodmSpreadDeg()` combina estado de movimento, stance, ADS e bloom. |
| FOV | O mundo fecha o zoom, mas o modelo de arma deve manter proporção estável. | `getViewModelRenderFov()` usa câmera de viewmodel separada por arma. |
| Sensibilidade | O CODM separa camera, firing e gyro; a sensibilidade costuma mudar ao entrar no ADS. | Ajuste posterior deve expor ADS firing sensitivity e curva por zoom. |
| Mobile UX | Botões de fire, hip fire, ADS e cancel podem sobrepor-se em layouts customizados. | A UI já usa layout persistente; o painel visual serve de referência ergonômica. |
| Gunsmith | Aumentos de alcance/estabilidade frequentemente penalizam ADS e mobilidade. | Attachments já usam multiplicadores de mobilidade, precisão e controle. |

## Regras visuais identificadas
1. **Hip fire:** arma abaixo e à direita do centro; spread visível; mira nunca bloqueia o centro.
2. **Transição:** caminho contínuo até a posição de olho; sem salto, sem escurecer o alvo.
3. **ADS completo:** ótica/mira alinhada ao centro; FOV fechado; sway reduzido.
4. **Retrato/mobile:** pose de quadril puxa o modelo para dentro para não invadir a área de mira.
5. **Feedback:** recoil e flinch permanecem visíveis, mas não desalinham a mira após a transição.

## Referências técnicas
- Guia de velocidade de ADS com tabelas por classe e valores em ms: <https://33rdsquare.com/what-is-ads-speed-cod-mobile/>
- Comparação de ADS por classe e análise de tradeoff: <https://expertbeacon.com/what-is-ads-speed-cod-mobile/>
- Guia de Gunsmith/estatísticas e impactos no ADS, spread, range e TTK: <https://www.reddit.com/r/CallOfDutyMobile/wiki/gunsmithing_guide/>
- Boas práticas de viewmodel e câmera de primeira pessoa: <https://mocaponline.com/blogs/mocap-news/first-person-animation-guide>
- Boas práticas de FOV e alinhamento de mira: <https://systemlinkarena.com/pages/ads.html>

## Referência visual
O painel `docs/assets/ads-reference-board.jpg` foi gerado como material interno original, sem uso de screenshots protegidos, e resume os três estados: hip fire, transição e ADS completo.

## Status no projeto
- Perfis por arma: implementados.
- Spread dinâmico: implementado.
- Sprint-to-fire: implementado.
- Viewmodel separado e FOV por arma: implementados.
- Próximo passo recomendado: exposição de sensibilidade de ADS/firing no menu e curva de zoom por ótica.
