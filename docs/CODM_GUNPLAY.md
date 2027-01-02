# CoD Mobile-inspired gunplay layer

The combat model uses CoD Mobile's core feel as a tuning layer rather than copying individual weapon data:

- **Fast class-based ADS**: SMGs stay around `190ms`; assault rifles around `260ms`; the sniper remains heavier at `480ms`.
- **State-driven spread**: movement, sprint, slide, crouch, prone and sustained-fire bloom feed the same spread calculation used by gameplay and the HUD crosshair.
- **Body-zone damage**: head, chest, stomach and limb zones use class-specific multipliers instead of a single body/head toggle.
- **Sprint-to-fire delay**: each weapon class has a distinct readiness window when shooting out of sprint.
- **Flinch stability**: incoming fire moves aim based on weapon class, while the accessibility camera-shake setting reduces it.
- **Attachment tradeoffs**: mobility modifiers affect ADS and sprint-to-fire; accuracy and control modifiers feed spread/recoil.

The profiles live in `src/game/codmGunplay.ts` and are covered by `src/game/codmGunplay.test.ts`.
