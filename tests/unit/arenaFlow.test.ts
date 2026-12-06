import { expect, it, vi } from 'vitest';
import { chooseArenaRival } from '../../src/scenes/overworld/arenaFlow';
import { content } from './helpers';

vi.mock('../../src/ui/i18n', () => ({ t: (key: string) => key }));

it('闘技場で「やめる」を選ぶと対戦と追加会話を開始しない', async () => {
  const talk = vi.fn(async () => {});
  const rival = await chooseArenaRival(await content(), undefined, '受付', [], {
    choose: async (_dialogue, choices) => {
      expect(choices.at(-1)).toBe('ui.cancel');
      return choices.length - 1;
    },
    talk,
  });
  expect(rival).toBeNull();
  expect(talk).not.toHaveBeenCalled();
});
