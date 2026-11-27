# Spec: Player Locomotion Runtime

Module id: `player-locomotion-runtime`

## Objective

Move player locomotion state out of `Overworld` into a deterministic Phaser-independent runtime. The runtime must describe turning, starting a step, progressing, completing, bumping, scripted movement, and frozen input so other modules can react without duplicating movement rules.

## Tech Stack

TypeScript, existing `Dir` and tile-coordinate contracts, Vitest, and the existing Phaser `Overworld` scene as an adapter/consumer.

## Commands

- Focused tests: `pnpm exec vitest run tests/unit/playerLocomotion.test.ts tests/unit/movementDecision.test.ts`
- Architecture: `pnpm check:architecture`
- Full verification: `pnpm lint && pnpm check:architecture && pnpm test && pnpm validate:content && pnpm build`

## Project Structure

- `src/core/world/playerLocomotion.ts`: pure states, commands, transitions, and emitted events
- `src/scenes/overworld/playerLocomotionAdapter.ts`: Phaser time/tween bridge if an adapter is needed
- `src/scenes/Overworld.ts`: orchestration only; collision and arrival consequences remain here
- `tests/unit/playerLocomotion.test.ts`: deterministic state-transition coverage

## Contract and Code Style

Use a discriminated union and explicit commands. Do not expose Phaser objects from the runtime.

```ts
type LocomotionState =
  | { phase: 'idle'; facing: Dir; leadFoot: 'a' | 'b' }
  | { phase: 'turning'; facing: Dir; elapsedMs: number }
  | { phase: 'stepping'; facing: Dir; from: TilePoint; to: TilePoint; progress: number; leadFoot: 'a' | 'b' }
  | { phase: 'bumping'; facing: Dir; progress: number }
  | { phase: 'scripted' | 'frozen'; facing: Dir };
```

The runtime returns state plus semantic events such as `turned`, `stepStarted`, `footPlanted`, `stepCompleted`, and `bumped`. Callers decide how to animate, play sound, save position, or run encounters.

## Testing Strategy

- RED first for direction changes, held input, step completion, alternating lead foot, bumps, freeze/resume, and large frame deltas.
- Keep collision outcomes covered by existing `movementDecision` tests.
- Integration test that one completed step emits one arrival and one foot-plant event.
- Browser verification confirms keyboard, virtual stick, and pointer-hold movement remain usable.

## Boundaries

- Always: keep the runtime deterministic; clamp progress to `0..1`; preserve a 160 ms tile step; keep arrival effects exactly once.
- Ask first: changing tile size, collision/event priority, saved position/facing shape, or movement speed.
- Never: import Phaser/Preact, call audio/UI/save functions, use `Math.random`, or move map-transition/battle consequences into the runtime.

## Success Criteria

- `Overworld.update` no longer owns ad-hoc `moving`/face/stand transition logic.
- A new direction while idle enters `turning` before the first step; holding it continues into movement.
- A blocked direction enters `bumping` and cannot change logical tile coordinates.
- Busy, battle, scripted, and frozen states reject player movement cleanly and resume at idle.
- Existing collision, encounter, transition, and save behavior remains unchanged.

## Open Questions

None. Initial timing is fixed at 80 ms for turning, 100 ms for bumping, and 160 ms for a tile step; browser testing may tune presentation timing without changing the state contract.
