# UI Mobile — Agent Review and HUD Optimization

## Scope

This pass reviews the mobile UI layer only: HUD rendering, touch ergonomics, input release, safe areas and accessibility. It does not alter weapon stats, multiplayer authority or level collision.

## Agent tribunal

| Agent | Concern | Budget signal | Approved action |
|---|---|---|---:|
| `hud_performance` | Layer count, HUD frequency, raster memory | <= 3 ms approved render cost | Split hot paths, flatten overlays, cap raster ratio |
| `touch_ergonomics` | Thumb reach, input release, safe areas | 44 px minimum target | Expand targets, apply insets, clear held inputs |
| `hud_accessibility` | Contrast, labels, motion | WCAG AA text | Raise contrast, add labels, respect motion preference |

The tribunal lives in `src/game/uiAgents.ts`. It is intentionally independent from the multiplayer tribunal so UI render cost is not mixed with network or simulation budgets.

## Current decisions

1. **Memoize chrome.** HUD quick actions are isolated in a `memo` layer. Frequent snapshot changes no longer force every utility button to reconcile when mute, fullscreen, touch state and callbacks remain unchanged.
2. **Isolate the touch action cluster.** The right-hand cluster owns its local ADS and crouch state. Parent HUD updates do not reconcile every button when only movement state changes.
3. **Release held inputs.** The crouch control clears pointer identity and input on unmount, in addition to `pointerup` and `pointercancel`.
4. **Preserve 44 px targets.** All active touch controls already meet or exceed the 44 px ergonomics budget.
5. **Do not add a dependency yet.** Open-source joystick implementations confirm the same Pointer Events, pointer capture and normalized-vector pattern already used here. Revisit only if floating-stick behavior is requested.

## Measured baseline

- Production build: approved.
- Focused UI tribunal tests: 4/4 approved.
- Full regression before commit: recorded in the final report.
- Android WebView: not measured in this session because no physical device is connected. No Android performance claim is made.

## Open research references

- [input-joystick](https://github.com/jbcom/input-joystick): React pointer joystick with normalized vectors, pointer claiming and dead-zone handling.
- [lost-explorer mobile controls PR](https://github.com/alexphiev/lost-explorer/pull/64): practical review of stuck inputs, pointer identity, safe areas and mobile overlays.
- HTML5 touch/mobile guidance referenced in the Arena research snapshot: persistent movement zones, action zones, pointer cleanup, safe-area insets and real-device validation.
