# Spec: Field Camera Controller

Module id: `field-camera-controller`

## Objective

Replace scattered field-camera mutations with one controller that provides pixel-safe player following, temporary scripted focus, deterministic return to the player, map-reset behavior, and cleanup.

## Tech Stack

TypeScript, Phaser 3 camera APIs, existing 960×540 base resolution and 3× field zoom, and Vitest for pure camera-target calculations.

## Commands

- Focused tests: `pnpm exec vitest run tests/unit/fieldCameraController.test.ts`
- Architecture: `pnpm check:architecture`
- Full verification: `pnpm lint && pnpm check:architecture && pnpm test && pnpm validate:content && pnpm build`

## Project Structure

- `src/scenes/overworld/fieldCameraMath.ts`: pure integer target/clamp calculations
- `src/scenes/overworld/fieldCameraController.ts`: Phaser camera lifecycle and modes
- `src/scenes/Overworld.ts`: creates the controller and requests follow/focus/return operations
- `tests/unit/fieldCameraController.test.ts`: target rounding, bounds, mode, and reset coverage

## Contract and Code Style

Expose intent-oriented methods rather than direct camera mutations.

```ts
interface FieldCameraController {
  followPlayer(target: Phaser.GameObjects.Components.Transform): void;
  focusAt(point: { x: number; y: number }, durationMs: number): Promise<void>;
  returnToPlayer(durationMs: number): Promise<void>;
  resetForMap(): void;
  destroy(): void;
}
```

The controller rounds final scroll targets to world pixels after zoom and clamps them to map bounds. Only one focus/return operation may own the camera at a time.

## Testing Strategy

- RED first for rounding, edge clamping, follow/focus/return state, interruption, and reset.
- Integration tests verify map transitions and cutscenes return camera ownership exactly once.
- Browser verification records slow movement in all directions and at map edges to detect one-pixel jitter or blur.
- Confirm fade/flash behavior still works because visual FX remain camera effects owned by the scene/controller boundary.

## Boundaries

- Always: preserve zoom, rotation, bounds, and fade guards; cancel stale scripted operations on map reset/shutdown.
- Ask first: changing base resolution, field zoom, camera look-ahead distance, or cutscene timing.
- Never: store camera state in game saves; introduce sub-pixel final scroll; let callers mix `startFollow`/`stopFollow` with controller ownership.

## Success Criteria

- Normal field movement follows the player without visible pixel shimmer at the supported zoom.
- Scripted focus can move to a point and return to the player reliably.
- A map transition, scene shutdown, or interrupted cutscene leaves no active stale camera task.
- Existing fades, flashes, bounds, and map-entry framing continue to work.
- Direct field-camera ownership in `Overworld` is reduced to the controller interface.

## Open Questions

None. Directional look-ahead is excluded initially; it can be added only after measured browser evidence shows it improves navigation without motion discomfort.
