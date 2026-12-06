import { useEffect, useRef } from 'preact/hooks';
import { playSfx } from '../sfx';
import { visibleBattleSkills, type HudState, type HudStore } from './store';

const KEY_DIR: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

interface Option {
  key?: string;
  disabled: boolean;
  action(): void;
  onDisabled?(): void;
}

function menuOptions(state: HudState, store: HudStore): Option[] {
  switch (state.menu) {
    case 'commands':
      return state.commands.map((command) => ({
        disabled: command.disabled,
        action: () => store.dispatch({ t: 'command', kind: command.kind }),
        onDisabled:
          command.kind === 'item' || command.kind === 'swap'
            ? () => store.dispatch({ t: 'command', kind: command.kind })
            : undefined,
      }));
    case 'skills':
      return visibleBattleSkills(state).map((skill) => ({
        disabled: skill.disabled,
        action: () => store.dispatch({ t: 'skill', key: skill.key }),
      }));
    case 'items':
      return state.items.map((item) => ({
        disabled: item.disabled || item.count <= 0,
        action: () => store.dispatch({ t: 'item', id: item.id }),
      }));
    case 'swap':
      return state.swaps.map((swap) => ({
        disabled: swap.disabled,
        action: () => store.dispatch({ t: 'swap', index: swap.index }),
      }));
    case 'none':
      return [];
  }
}

export function pickBattleHudOption(option: Option | undefined): void {
  if (!option) return;
  if (option.disabled) {
    playSfx('miss');
    option.onDisabled?.();
    return;
  }
  playSfx('select');
  option.action();
}

/** 詳細は技を選んだまま開閉でき、ターンを消費しない。 */
export function toggleSkillDetails(store: HudStore): void {
  const state = store.get();
  if (state.menu !== 'skills' || !visibleBattleSkills(state)[state.cursor]) return;
  playSfx(state.skillDetails ? 'back' : 'select');
  store.set({ skillDetails: !state.skillDetails });
}

/** BattleHud のキーボード操作を Scene/UI表示から切り離す。 */
export function useBattleHudInput(store: HudStore, advance: () => void): void {
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const state = store.get();
      if (state.question) return;
      const key = event.key;
      const confirmZ = key === 'z' || key === 'Z';
      const ok = key === 'Enter' || confirmZ || key === ' ';
      const back = key === 'Escape' || key === 'x' || key === 'X' || key === 'Backspace';
      if ((ok || back) && event.repeat) {
        event.preventDefault();
        return;
      }
      if (
        confirmZ &&
        (state.menu === 'skills' || state.menu === 'commands') &&
        event.target instanceof Element
      ) {
        const button = event.target.closest<HTMLButtonElement>(
          'button.nq-skill-details-toggle, button[data-charge-toggle]',
        );
        if (button) {
          event.preventDefault();
          button.click();
          return;
        }
      }
      const direction = KEY_DIR[key];
      if (state.menu === 'skills' && (key === 'q' || key === 'Q')) {
        event.preventDefault();
        if (!event.repeat) toggleSkillDetails(store);
        return;
      }
      if (state.menu === 'skills' && state.skillDetails && back) {
        event.preventDefault();
        toggleSkillDetails(store);
        return;
      }
      if (!ok && !back && !direction) return;
      if (
        (key === 'Enter' || key === ' ') &&
        event.target instanceof HTMLElement &&
        event.target.closest('button, input, select, textarea, [contenteditable="true"]') &&
        !(state.result?.recruitPhase && event.target.closest('.nq-recruit-scene button')) &&
        !(
          state.menu !== 'none' &&
          event.target.closest(
            'button[data-cmd], button[data-skill], button[data-item], .nq-menu-swap button.nq-opt',
          )
        )
      )
        return;
      event.preventDefault();
      if (state.result) {
        if (state.result.recruitName) {
          if (direction && direction[0] !== 0) {
            playSfx('move');
            store.set({ cursor: state.cursor === 0 ? 1 : 0 });
          } else if (ok) {
            playSfx('select');
            store.dispatch({ t: 'recruitAnswer', yes: state.cursor === 0 });
          }
        } else if (ok) {
          playSfx('select');
          store.dispatch({ t: 'resultClose' });
        }
        return;
      }
      if (state.menu !== 'none') {
        const options = menuOptions(state, store);
        if (direction && options.length) {
          const next = Math.max(0, Math.min(options.length - 1, state.cursor + direction[0] + direction[1]));
          if (next !== state.cursor) {
            playSfx('move');
            store.set({ cursor: next });
          }
        } else if (ok) pickBattleHudOption(options[state.cursor]);
        else if (back && state.menu !== 'commands') {
          playSfx('back');
          store.dispatch({ t: 'back' });
        }
        return;
      }
      if (ok) advanceRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store]);
}
