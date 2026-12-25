# Spec: Terrain Contact Effects

Module id: `terrain-contact-effects`

## Objective

Give each completed step small, readable environmental feedback using NIHON QUEST-original pixel effects. Effects must be driven by locomotion contact events and existing ground classification rather than by scene-specific conditionals.

## Tech Stack

TypeScript, Phaser game objects/tweens, existing `groundOfTile` and `Ground` contracts, generated canvas/grid art, and Vitest.

## Commands

- Focused tests: `pnpm exec vitest run tests/unit/terrainContactEffects.test.ts tests/unit/fieldSounds.test.ts`
- Architecture: `pnpm check:architecture`
- Full verification: `pnpm lint && pnpm check:architecture && pnpm test && pnpm validate:content && pnpm build`

## Project Structure

- `src/core/world/terrainContact.ts`: pure ground-to-effect policy
- `src/rendering/overworld/playerContactEffects.ts`: original generated effect art and pooled Phaser presentation
- `src/scenes/Overworld.ts`: forwards tile/ground and contact position only
- `tests/unit/terrainContactEffects.test.ts`: policy and lifecycle coverage

## Contract and Code Style

Use a small closed effect vocabulary and return no effect for unsupported ground.

```ts
type ContactEffect = 'grass-swish' | 'water-ripple' | 'dust' | 'footprint' | null;

export function contactEffectFor(ground: Ground | null): ContactEffect;
```

Effects are pooled/reused, use integer coordinates, have bounded lifetimes, and render below or around the player according to the effect type.

## Testing Strategy

- RED first for every existing `Ground` value and null/unknown terrain.
- Verify one foot-plant creates at most one effect and expired effects return to the pool.
- Retain existing one-footstep-sound-per-arrival tests.
- Browser verification covers grass, shore/shallow water, beach/soil, repeated movement, and map transition cleanup.

## Boundaries

- Always: derive terrain from the canonical ground helper; cap active effects; destroy/reset pools on scene shutdown or map switch.
- Ask first: adding new terrain IDs, changing ground taxonomy, or adding persistent tracks to save data.
- Never: copy external effect art/audio; create unbounded game objects; spawn effects every render frame; obscure the player or interaction targets.

## Success Criteria

- Grass produces a short swish, water/shore produces a ripple or small splash, and dry loose ground produces dust or a short-lived footprint where supported.
- Effects occur at the planted foot/tile contact point and remain aligned under camera movement.
- Unsupported terrain has no visual effect and never throws.
- Repeated walking does not continuously increase active Phaser objects.
- Existing terrain-specific sound behavior remains intact and synchronized with contact.

## Open Questions

None. Reflection and time-of-day shadow systems are intentionally excluded from this first implementation because the user requested contact rendering, not a new lighting system.
