# ViewModel review

## Agents
- **Pose agent:** hip fire stays right and below the center; ADS is centered and neutral.
- **ADS agent:** each weapon advances toward the eye; procedural sway is layered on top of the pose, never baked into it.
- **FOV agent:** the world camera zooms separately; the viewmodel camera keeps stable proportions and has per-class FOV.
- **Mobile agent:** portrait aspect pulls the hip pose inward and closer without covering the crosshair.

## Result
`src/game/viewmodel.ts` now stores one CoD Mobile-style pose per weapon. `auditViewModelAgents()` validates every profile in tests, so a future weapon cannot ship with a floating, oversized, off-center or distorted viewmodel by accident.

## References
The implementation was guided by current FPS/CoD Mobile viewmodel references showing lower-right hip posture, centered ADS sight picture, separate viewmodel FOV, and stable mobile framing. Search captures were saved locally under `image-search/`; the committed game code intentionally does not depend on external copyrighted screenshots.
