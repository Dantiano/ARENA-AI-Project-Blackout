# Three.js Reference Implementation Plan

## Gate and asset audit
- Repository base confirmed on `main`; reference assets are already tracked in `public/assets/aistudio/`.
- The requested `assets/reference/` folder did not exist at audit time. No duplicate copies were made to avoid two sources of truth.
- Production begins only after the semantic approvals below. Procedural models remain the current runtime; they are not final substitutes.
- `docs/REFERENCE_MANIFEST.json` is the audit source for path, category, size, resolution, detected format and SHA-256.

## Reference-to-system mapping
| Category | References | Existing systems | Implementation target |
| --- | --- | ---: | --- |
| Operator and weapons | Special ops + 5 USEC refs | `buildOperatorFigure`, weapon specs, loadouts | Original rigged operator with modular chest rig, helmet/headset and suppressed variants |
| Environment props | Classes/props sheet | Proving ground and Porto sectors | Optimized props with LOD/instancing: containers, barriers, sandbags, drums, lights and fences |
| Units | Ghillie, night operator, K9 | Enemy runtime, preserved AI modules | Sniper/night variants and future K9 as an independent gameplay module |
| Weapons and Gunsmith | Arsenal sheet, MAC build sheet | `GunsmithScreen`, attachment modifiers, weapons runtime | Final low-poly weapon/viewmodel assets plus real accessory sockets |
| Art direction | FPS military board | Engine materials, post-processing, HUD | Desaturated military palette, readable silhouettes and mobile-safe contrast |

## Three.js and Blender pipeline
1. **Modeling contract**
   - Blender units in meters, Y-up, clean scale/rotation, `-Z` forward.
   - Origins at gameplay pivots; no booleans or N-gons in production meshes.
   - Triangle budgets: operator/viewmodel ≤ 12k, hero prop ≤ 5k, repeated prop ≤ 1.5k, background prop ≤ 600.
2. **PBR materials**
   - Blender Principled BSDF, channel-packed ORM, color-managed base color.
   - Export shared textures as KTX2/BasisU for Android; 2048 px maximum for hero assets, 1024 px for characters/props.
   - Material names and sockets must match GLTF JSON; no runtime material guessing.
3. **Export**
   - Production assets are `.glb` only when self-contained; `.gltf + .bin + KTX2` when better for sharing.
   - Apply transforms and modifier stack; prune unused nodes, custom properties and animation tracks.
   - Store under `public/assets/models/`, with a sidecar JSON for triangle count, texture memory and animation list.
4. **Runtime loader**
   - Use `GLTFLoader` with `LoadingManager`, `KTX2Loader` and Draco/Meshopt only when an asset requires it.
   - Parse once, then clone with `SkeletonUtils.clone` for reused rigs.
   - Bind each model to its current system through explicit factories, never by replacing systems ad hoc.
5. **Lighting and composition**
   - Reuse the existing PMREM environment for world and viewmodel.
   - Match reference contrast with tuned metallic/roughness and baked AO; do not add expensive real-time lights per prop.
   - Preserve ACES tone mapping and current shadow budget by quality tier.

## Independent implementation stages
1. **Operator blockout approval:** original silhouette, proportions, chest rig and materials; inspect all class variants at `?review=operator`, with height/vertex/triangle metrics and side-by-side reference, before rigging.
2. **Weapon asset approval:** final viewmodel and world LODs for MK18, M9, MP5, M870, L96; attachment sockets aligned with stats.
3. **Environment set:** production replacements for current colliders; collider mapping is checked per prop before render approval.
4. **Unit variants:** ghillie, night operator and K9 concept; K9 stays isolated until gameplay is authorized.
5. **Animation pass:** idle, locomotion, slide, dive, mantle, death, reload and interaction clips only after model approval.
6. **LOD/performance pass:** `THREE.LOD`, `InstancedMesh`, frustum culling, texture memory report and draw-call comparison.
7. **Android WebView validation:** physical-device matrix, FPS/1% low, context loss and memory evidence.

## Visual validation in Preview Web
- Before production, run lint, tests, build and open the current Preview Web.
- Existing reference gallery remains available through pause options for side-by-side inspection.
- Each approved stage adds an isolated visual test route or overlay; reject assets that regress contrast, scale, hitzone alignment or draw calls.
- A stage is complete only when visual evidence, geometry stats and runtime metrics are recorded with its commit.

## Non-goals until approval
- Do not remove procedural systems before approved GLB assets are integrated.
- Do not use a box/capsule placeholder as the final model.
- Do not copy trademarked or third-party assets.
- Do not change competitive stats, network code or colliders as part of an art commit.
