# Mapa Visual — Modelagem e Implementação de Armas

Guia visual completo do pipeline: referência → modelo → engine → Gunsmith.
Complementa `WEAPONS_AND_COMMERCE_BRAINSTORM.md` (lista de armas) e
`REALISTIC_MODELING_RESEARCH.md` (fundamentos técnicos). Nada altera código
nesta etapa.

## 1. Fluxo geral do pipeline

```text
┌─────────────┐   ┌─────────────┐   ┌──────────────┐   ┌──────────────┐
│ 1. REFERÊNCIA│──▶│ 2. BLOCKOUT │──▶│ 3. LOW-POLY  │──▶│ 4. UV + BAKE │
│ wp_ref_*.jpg │   │ proporção e │   │ ≤ 8k tris    │   │ 1024–2048 px │
│ (manifesto)  │   │ silhueta    │   │ silhueta 1º  │   │ normal+AO    │
└─────────────┘   └─────────────┘   └──────────────┘   └──────┬───────┘
                                                              │
┌──────────────┐   ┌─────────────┐   ┌──────────────┐         ▼
│ 8. GUNSMITH  │◀──│ 7. ENGINE   │◀──│ 6. GLB       │   ┌──────────────┐
│ slots + stats│   │ GLTFLoader  │   │ + texturas   │◀──│ 5. TEXTURA   │
│ preview 3D   │   │ + sockets   │   │ export Blender│   │ PBR ORM pack │
└──────────────┘   └─────────────┘   └──────────────┘   └──────────────┘
```

Etapa por etapa:

1. **Referência** — imagem do manifesto (`wp_ref_*`), aprovada antes do blockout.
2. **Blockout** — caixas/cilindros em Blender na escala real (m), validado no FOV
   do viewmodel (não em vista ortográfica).
3. **Low-poly** — orçamento por arma na tabela da seção 3; silhueta primeiro,
   detalhes finos viram normal map.
4. **UV + bake** — ilhas retas, texel ~120–170 px/cm no viewmodel; normal + AO
   assados de um high-poly simples (bevel, não escultura).
5. **Textura** — base color (sRGB) + ORM empacotado (Occlusion=R, Roughness=G,
   Metalness=B, linear) — um upload único por arma.
6. **Export GLB** — `+Y Up`, `Apply Modifiers`, escala aplicada, origem no pivot
   de gameplay, forward `-Z`.
7. **Engine** — `GLTFLoader` no carregamento; materiais revisados pela regra
   PBR já aplicada (roughnessMap ⇒ roughness 1).
8. **Gunsmith** — sockets nomeados recebem attachments reais do catálogo.

## 2. Referência por arma

| Arma (plano) | Referência primária | Nota de direção |
|---|---|---|
| AKR-74 (AR) | `wp_ref_assault_rifle_sheet_a.jpg` | silhueta de ferrolho lateral + coronha de madeira |
| Vantage-50 (burst) | `wp_ref_assault_rifle_concept.jpg` | carregador bullpup, cano curto |
| Vector-9 (SMG) | `wp_ref_smg_concept_a.jpg` | recuo em linha reta, trilho superior |
| P90-Compact (SMG) | `wp_ref_smg_concept_b.jpg` | pente sobre o ferrolho |
| Breach-12 (shotgun) | `wp_ref_pump_shotgun.jpg` | receiver cromado, coronha pistola |
| Longbow DMR | `wp_ref_sniper_rifle.jpg` | luneta baixa, bipé dobrável |
| Longbow alt | `wp_ref_dmr_sniper.webp` | variante de camo |
| Judge-357 | `wp_ref_revolver_concept.jpg` | tambor exposto, cano 4" |
| Sting-9 (machine pistol) | `wp_ref_revolver_sci_fi.webp` | direção sci-fi se sair do realismo |
| Bastion-60 (LMG) | `wp_ref_light_machine_gun.jpg` | caixa de munição lateral |
| Kunai | `wp_ref_kunai_sheet.jpg` | silhueta lâmina+fio, sem guarda |
| Faca tática (atual) | `wp_ref_combat_knife.jpg` | refinamento do modelo procedural |

## 3. Orçamento por arma (Android WebView)

| Classe | Tris (viewmodel) | Tris (world) | Textura | Draw calls |
|---|---|---|---|---|
| AR/DMR | 6–8k | 2–3k | 2048 px | 1 (ORM) |
| SMG | 4–6k | 1.5–2.5k | 1024 px | 1 |
| Shotgun | 4–6k | 2–3k | 1024 px | 1 |
| Sniper | 7–9k | 3–4k | 2048 px | 1–2 (luneta) |
| Pistola | 2.5–4k | 1–1.5k | 512–1024 px | 1 |
| Melee | 1–2k | 0.8–1.5k | 512 px | 1 |

Regras: LOD único no viewmodel (distância nunca muda); world model com 2 LODs;
materiais compartilhados por weapon set; `SkeletonUtils.clone` para réplicas.

## 4. Contrato de sockets (Gunsmith)

```text
wpn_root (-Z forward, origem no grip)
├── socket_muzzle        → supressor / brake (muda tracer + som)
├── socket_barrel        → barrel mods (alcance/dano)
├── socket_optic         → reflex / 2x / 3x (troca ADS FOV)
├── socket_stock         → stocks (mobilidade/controle)
├── socket_underbarrel   → foregrips (controle)
├── socket_laser         → laser visível
├── socket_magazine      → munição extendida (animação de reload usa este nó)
├── socket_lever         → cocking handle (animação de inspeção)
└── socket_firering      → efeito de cano (muzzle flash)
```

Cada socket vira um `Object3D` vazio no GLB com nome exato; o runtime anexa o
attachment por `getObjectByName`. Attachments são mini-GLBs independentes com o
mesmo padrão de bake — assim o Gunsmith monta combinações sem duplicar a arma.

## 5. Integração com sistemas existentes

| Sistema | Integração |
|---|---|
| `weaponLoadout.ts` | `AttachmentModifiers` já multiplica stats — GLB não altera números |
| `GunsmithScreen` | preview usa o mesmo GLB do jogo (não imagem) com câmera orbit |
| `FpsEngine` viewmodels | factory troca o grupo procedural pelo GLB mantendo sway/bob/recoil |
| `melee.ts` | faca/kunai recebem raio de hit e animação do mesmo rig |
| Comércio | skin muda só material do GLB (`modifiers` sempre idênticos a zero) |

## 6. Ordem de produção

1. **Piloto: AKR-74** — valida o pipeline inteiro de ponta a ponta.
2. Faca + kunai (baratos, destravam o rig melee).
3. SMGs (Vector-9, P90-Compact) — reutilizam textura base.
4. Judge-357, Breach-12 — armaria secundária.
5. LMG Bastion-60 e Longbow DMR (mais caros: bipé/luneta).
6. Vantage-50 + refinamento das 5 armas atuais para o mesmo padrão.

Cada arma é um commit com evidência de teste (carregamento, sockets presentes,
triângulos dentro do orçamento e `renderer.info` medido).
