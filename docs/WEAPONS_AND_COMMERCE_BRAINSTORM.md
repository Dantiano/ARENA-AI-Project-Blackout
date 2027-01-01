# Arsenal e Sistema Comercial — Brainstorm

## Objetivo

Planejar a expansão do arsenal, a progressão de desbloqueio e o sistema comercial do
PROJECT BLACKOUT, mantendo três regras invioláveis:

1. **Zero pay-to-win** — itens vendidos nunca alteram stats de combate.
2. **Progressão jogável** — armas e attachments desbloqueiam por jogo, não por compra.
3. **Servidor autoritativo** — no multiplayer, entitlements e economia são validados
   pelo backend WS existente; o cliente é só visual.

Este documento é proposta de design; nada altera `weapons.ts`, `weaponLoadout.ts`
ou `matchSystem.ts` nesta etapa.

## Parte 1 — Arsenal

### Estado atual

| Arma | Classe | Papel |
|---|---|---|
| MK18 Tática | Rifle de assalto | All-rounder de médio alcance |
| CORP-9 | Pistola | Sidearm de emergência |
| MP5-SD | SMG | CQB agressivo, sigilosa |
| M870 Pump | Shotgun | Breach e corredor |
| L96A1 Ghost | Sniper | Longa distância, bolt-action |
| Faca tática | Melee | Execução silenciosa (tecla F) |

Gunsmith existente: 9 slots (muzzle, barrel, optic, stock, perk, laser, underbarrel,
ammunition, rearGrip) com modificadores percentuais de stat já aplicados em combate.

### Expansão proposta — 15 armas

| Classe | Novas armas | Nicho |
|---|---|---|
| AR | "AKR-74" (original) | Dano alto, recoil vertical punitivo |
| AR | "Vantage-50" | Burst de 3 tiros, precisão parada |
| SMG | "Vector-9" | Cadência extrema, recuo horizontal |
| SMG | "P90-Compact" | Pente grande, defensiva |
| Shotgun | "Breach-12" | Semi-auto, 2 tiros rápidos |
| Sniper | "Longbow DMR" | Semi-auto, 2 hit no torso |
| Pistol | "Judge-357" | Revólver, 2 hit de perto |
| Pistol | "Sting-9" | Machine pistol, sidearm agressiva |
| LMG | "Bastion-60" | Supressão, pente 60, mobilidade baixa |
| Melee | "Kunai" | Arremesso com dano de queda |

Total: 15 armas + 2 melee. Cada arma nasce com identidade de TTK única e contra-
estratégia clara (a tabela de TTK por distância do roadmap valida antes de subir).

### Balanceamento

- TTK alvo por classe a 15 m: SMG 420–520 ms, AR 500–620 ms, shotgun 1 tiro ≤ 8 m,
  DMR 2 tiros, sniper 1 tiro no torso+.
- Toda arma forte de perto é fraca de longe (e vice-versa) — nicho raro, exceção
  documentada.
- Attachments seguem a regra atual: cada ganho tem perda. Nenhum attachment
  exclusivo de pagamento.
- Desbloqueio por nível de conta (XP por partida + desafios de arma):
  níveis 1–40 espalham as 10 armas novas, attachments por uso da arma-base.

## Parte 2 — Sistema comercial

### Moedas

| Moeda | Fonte | Uso |
|---|---|---|
| **Créditos** (soft) | Partidas, desafios, passe gratuito | Skins comuns, camos básicos, XP boost cosmético |
| **Blackout Coins** (hard) | Compra opcional (fase futura) | Passe premium, bundles de blueprint, skins épicas+ |

### Estrutura de monetização

1. **Passe de temporada (50 níveis)** — faixa gratuita com 1 arma nova por temporada;
   faixa premium cosmética (blueprints, charms, cartões). XP por partidas e desafios
   diários/semanais.
2. **Loja rotativa** — ofertas diárias (48 h) e semanais; itens saem mas voltam
   (sem FOMO agressivo).
3. **Blueprints** — skins de arma com trilha de mistura visual (wear próprio,
   sem alterar stat); raridades:

| Raridade | Fonte | Impacto visual |
|---|---|---|
| Comum | Créditos | Tinta sólida |
| Raro | Créditos/Passe | Padrão + desgaste |
| Épico | Passe/Loja | Textura autoral + inspect animado |
| Lendário | Loja/Bundle | Modelo levemente modificado + efeito inspect |
| Mítico | Loja (raro) | Killcam effect + som exclusivo de inspeção |

4. **Sem loot boxes no lançamento** — compra direta com preço anunciado. Loot box
   só em fase futura, com odds publicadas e pity timer, se decisão de negócio.

### Camada de progressão (jogo livre → comercial)

```text
PARTIDA → XP CONTA + XP ARMA + CRÉDITOS
              │                    │
        desbloqueia armas    compra skins comuns
        e attachments              │
              │              LOJA / PASSE
        DESAFIOS → CAMOS → prestígio visual
```

- Multiplayer: economia de partida (MR12/economia CS2 existente) permanece separada
  da economia metajogo — nada de comprar vantagem dentro da partida.
- Local (waves/treinamento): progressão em `localStorage` com schema versionado,
  mesmo padrão de `hudLayout.ts`/`settings.ts`.

### Ordem de implementação

| Fase | Entrega | Dependência |
|---|---|---|
| 1 | Progressão local: XP, nível, unlocks de arma/attachment | Catálogo de armas expandido |
| 2 | Skins + camos no Gunsmith (preview 3D real) | Assets de skin por arma |
| 3 | Passe de temporada (simulado offline, validado depois no server) | Fase 1–2 |
| 4 | Loja + moedas + rotação diária | Fase 3 |
| 5 | Entitlements no backend WS + anti-cheat de economia | Servidor autoritativo |

### Riscos

| Risco | Mitigação |
|---|---|
| Inflação de moeda soft | Preços calibrados por temporada; itens consumíveis evitados |
| Pay-to-win disfarçado | Revisão de stats: qualquer item pago tem `modifiers` idênticos a zero |
| Economia duplicada no MP | Entitlements só no server; cliente nunca decide posse |
| Escopo de assets de skin | Pipeline de skin procedural (paleta + máscara) antes de textura autoral |
