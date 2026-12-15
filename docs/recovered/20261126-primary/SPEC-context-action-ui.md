# Spec: Context Action UI

Module id: `context-action-ui`

## Objective

Show one accessible contextual action button when the player can interact with a nearby NPC, sign/object, or unopened chest. The button and keyboard interaction must execute the same resolved action and preserve the current interaction priority.

## Tech Stack

TypeScript, Preact, Phaser scene-to-DOM view models, existing Ruby text/localization, CSS field UI tokens, Vitest/jsdom, and Playwright.

## Commands

- Focused tests: `pnpm exec vitest run tests/unit/contextAction.test.ts tests/unit/fieldUi.test.tsx`
- Focused browser test: `pnpm exec playwright test tests/e2e/context-action.spec.ts`
- Architecture: `pnpm check:architecture`
- Full verification: `pnpm lint && pnpm check:architecture && pnpm test && pnpm validate:content && pnpm build`

## Project Structure

- `src/scenes/overworld/contextAction.ts`: pure target resolution and action kind
- `src/ui/field/ContextActionButton.tsx`: presentational accessible button
- `src/ui/field/FieldUi.tsx`: accepts the optional action view model without changing mini-map behavior
- `src/ui/field/field.css`: action-button-only styles; mini-map selectors remain untouched
- `content/i18n/ja.json`: localized `話す`, `調べる`, and `開ける` labels if canonical keys do not already exist
- `tests/unit/contextAction.test.ts`: interaction priority and visibility
- `tests/e2e/context-action.spec.ts`: touch/click and keyboard parity

## Contract and Code Style

Resolve once, then use the same callback for every input method.

```ts
type ContextActionKind = 'talk' | 'inspect' | 'open';

interface ContextActionView {
  kind: ContextActionKind;
  label: string;
  onActivate: () => void;
}
```

The scene owns availability and execution. The Preact component only renders the supplied model. Use a native `button`, a visible text label plus icon, and a minimum 48×48 CSS-pixel hit target.

## Testing Strategy

- RED first for NPC, boss/NPC, sign/object, chest, no target, busy, moving, battle, and already-open chest cases.
- Verify the resolver retains current front-tile/nearby priority and never exposes two actions simultaneously.
- jsdom test covers button semantics, label, disabled/hidden state, and activation.
- Playwright verifies keyboard and button trigger the same interaction, the button disappears while moving/dialogue is open, and 320×540/960×540 layouts do not overlap required controls.

## Boundaries

- Always: reuse one canonical resolver/callback; hide while moving, turning, bumping, busy, in battle, or an overlay owns input; use localized Ruby-capable text.
- Ask first: changing interaction range/priority, adding new interaction verbs, or moving existing HUD controls.
- Never: alter mini-map behavior or styles; duplicate object lookup inside the UI; show persistent keyboard instructions; allow activation behind a modal.

## Success Criteria

- Facing or standing within the existing valid range of an NPC shows `話す`.
- A sign or inspectable object shows `調べる`; an unopened chest shows `開ける`.
- Pressing the contextual button and pressing Space/Enter/Z execute the same current action once.
- The button is absent when no action is available and unavailable whenever field input is locked.
- The button is readable, keyboard focusable, screen-reader named, touch friendly, and does not change or cover the mini-map.

## Open Questions

None. If an object is both inspectable and openable, the existing interaction priority decides the single visible action.
