# Capability Map: Field Locomotion and Context Interaction

This initiative improves field movement feedback and touch interaction without changing the current mini-map design.

| Module id                   | Responsibility                                                                                                                  | Depends on                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `player-locomotion-runtime` | Own deterministic player movement phases and emit presentation events without importing Phaser or Preact.                       | —                           |
| `player-motion-rendering`   | Render turn, step-progress, alternating feet, upper-body motion, and blocked-move feedback from locomotion state.               | `player-locomotion-runtime` |
| `terrain-contact-effects`   | Render small pooled contact effects for supported ground types from locomotion contact events.                                  | `player-locomotion-runtime` |
| `field-camera-controller`   | Own pixel-safe follow, scripted focus, return, reset, and teardown behavior.                                                    | `player-locomotion-runtime` |
| `context-action-ui`         | Resolve the current interaction once and expose an accessible contextual action button using the same action as keyboard input. | `player-locomotion-runtime` |

Build order: `player-locomotion-runtime` → `player-motion-rendering` → parallel implementation of `terrain-contact-effects`, `field-camera-controller`, and `context-action-ui` → centralized `Overworld` integration and end-to-end verification.

## Shared constraints

- Preserve the current 16 px tile grid, 160 ms step duration, collision priority, interaction priority, and save format.
- Do not modify the mini-map layout, visibility, behavior, or styling.
- Keep pure state in `src/core/`; Phaser adapters in `src/scenes/` or `src/rendering/`; Preact UI in `src/ui/`.
- Use NIHON QUEST's existing palette, generated pixel-art pipeline, localization, and accessibility conventions.
- Reference external game implementations only for general architecture. Do not copy their source, assets, music, text, maps, or proprietary presentation.
- Parallel implementation chats use dedicated `codex/` branches and worktrees. They do not merge or push to the shared branch; one integration chat owns shared-scene wiring and final verification.
