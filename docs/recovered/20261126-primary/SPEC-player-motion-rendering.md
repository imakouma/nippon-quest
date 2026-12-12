# Spec: Player Motion Rendering

Module id: `player-motion-rendering`

## Objective

Make player movement read clearly at pixel scale by deriving frames from locomotion progress, alternating the lead foot, adding restrained upper-body motion, and showing dedicated turn and bump feedback while keeping the feet anchored to the tile grid.

## Tech Stack

TypeScript, Phaser sprites/tweens, the existing generated character grids in `src/rendering/characters.ts`, NIHON QUEST palette utilities, and Vitest.

## Commands

- Focused tests: `pnpm exec vitest run tests/unit/characters.test.ts tests/unit/playerMotionRendering.test.ts`
- Architecture: `pnpm check:architecture`
- Full verification: `pnpm lint && pnpm check:architecture && pnpm test && pnpm validate:content && pnpm build`

## Project Structure

- `src/rendering/characters.ts`: generate the required player pose frames without changing NPC contracts
- `src/rendering/playerMotion.ts`: pure progress-to-pose/frame selection
- `src/scenes/overworld/playerMotionPresenter.ts`: apply pose, pixel offset, shadow response, and texture refresh
- `tests/unit/playerMotionRendering.test.ts`: frame selection, anchoring, and palette/size invariants

## Contract and Code Style

Frame selection is derived from normalized progress, not an independent looping animation clock.

```ts
interface PlayerMotionPose {
  frame: number;
  offsetX: number;
  offsetY: number;
  shadowScale: number;
}

const pose = playerMotionPose(locomotionState);
```

Use existing frame dimensions and `HERO_FEET_ORIGIN_Y`. Upper-body movement is limited to purposeful one-pixel changes: arm swing, body bob, and hair/equipment follow-through.

## Testing Strategy

- RED first for frame choice at step boundaries and alternating lead feet.
- Assert all generated frames remain 24×32, within bounds, and retain the expected transparent/palette rules.
- Assert the feet return to the same anchor at idle and step completion.
- Browser capture at 960×540 verifies four directions, equipment layers, direction turns, and wall bumps without blur or floating.

## Boundaries

- Always: keep integer pixel offsets; preserve appearance/equipment combinations; stop on the idle contact frame.
- Ask first: changing player frame dimensions, adding more than the minimum required frames, or altering NPC sprite contracts.
- Never: copy external character poses/assets; use sub-pixel sprite offsets; run a free-running walk animation detached from locomotion progress.

## Success Criteria

- Frame changes stay synchronized with the 160 ms step and finish on a planted foot.
- Consecutive steps alternate the lead foot.
- Turn and bump states have distinct, readable feedback without changing logical position.
- Upper body, arms, hair, and equipped costume layers move together and remain legible in all four directions.
- Appearance changes during movement continue on the correct pose without flicker.

## Open Questions

None. The implementation should prefer the existing three-frame walk contract plus minimal turn/bump offsets unless tests show an additional generated frame is necessary.
