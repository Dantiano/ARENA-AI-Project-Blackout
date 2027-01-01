# Android WebView Test Plan

## Estado atual
Nenhuma execução em dispositivo Android físico foi conectada a esta sessão. O preview desktop **não** é evidência de compatibilidade Android. A base gráfica e o lifecycle já têm testes automatizados, mas a homologação permanece bloqueada até a execução abaixo ser registrada.

## Preparação
1. Gerar a build: `npm run build`.
2. Publicar o cliente em rede local: `npm run preview -- --host 0.0.0.0`.
3. Quando o teste cobrir rede: `npx tsx server/index.ts`.
4. Confirmar no cliente o HTTP `200`, carga do chunk do motor e ausência de erros no console.

## Dispositivo e ambiente
Registrar:
- modelo, Android, versão do WebView/Chrome;
- GPU/renderer informado no telemetry;
- resolução, DPR, orientação e preset gráfico;
- rede (Wi-Fi, latência, perda de pacote).

## Roteiro
1. **Carga fria:** abrir a URL, aguardar tela título, verificar console e UI.
2. **Mapa de treino:** iniciar, mover, mirar, atirar, recarregar, trocar arma, usar faca, slide e mantle.
3. **Setor Porto:** carregar `?map=porto`, verificar spawn, renderização, colisão e HUD.
4. **Orientação e fullscreen:** girar o aparelho nos dois modos e alternar fullscreen.
5. **Touch:** testar movimento, mira, disparo, ADS, recarregar, trocar arma, pausar e retomar.
6. **Background:** entrar em partida, ocultar o app, alternar para outro app e voltar.
7. **Page hide:** recarregar/navegar durante partida e confirmar limpeza.
8. **Perda de contexto:** forçar `WEBGL_lose_context` via DevTools remoto; validar overlay; restaurar o contexto e validar render, resize, entrada e ausência de estados travados.
9. **Telemetria:** coletar FPS, draw calls, triângulos, resolução dinâmica, renderer e estabilidade por sessão de 5 minutos.

## Critérios de aprovação
- Nenhuma tela preta, erro WebGL, entrada presa, áudio fantasma ou movimento fantasma.
- Background/page hide sempre pausa ou descarta entradas; retorno não retoma a partida automaticamente.
- Rotação e fullscreen reconstroem o viewport sem degradar aspecto.
- Perda de contexto apresenta mensagem e restauração retorna ao estado de pausa jogável.
- FPS médio, 1% low, memória e draw calls registrados nos presets Low/Medium/High/Ultra.

## Evidência obrigatória
Salvar capturas, vídeo curto, console remoto, JSON de telemetria e os valores do dispositivo em `docs/audits/`. Sem essa evidência, a compatibilidade Android WebView deve permanecer declarada como bloqueada.
