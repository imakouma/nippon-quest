import type { GameState } from '../../core/state/schema';
import type { TownOverlayProps } from '../../ui/field/TownOverlay';
import { t } from '../../ui/i18n';
import { playSfx } from '../../ui/sfx';
import { barberRows } from './menuEntries';

export const BARBER_PRICE = 30;

type TownMenu = (
  make: () => Omit<TownOverlayProps, 'message' | 'onClose' | 'focusKey' | 'onAct'>,
  act: (key: string) => string,
) => Promise<void>;

/** 床屋の候補表示・支払い・見た目変更を Scene 本体から分離する。 */
export async function openBarberFlow(options: {
  speaker: string;
  getGame: () => GameState;
  setGame: (game: GameState) => void;
  heroArt: (look: GameState['player']['appearance']) => string;
  townMenu: TownMenu;
  talk: (lines: { speaker: string; text: string }[]) => Promise<unknown>;
}): Promise<void> {
  const { speaker, getGame, setGame, heroArt, townMenu, talk } = options;
  await townMenu(
    () => {
      const game = getGame();
      return {
        title: t('field.roleBarber'),
        icon: 'role-barber',
        gold: game.player.gold,
        rows: barberRows(game, heroArt, BARBER_PRICE),
        empty: t('field.barberEmpty'),
        keys: t('field.barberKeys'),
      };
    },
    (key) => {
      const game = getGame();
      // Recheck the current offer, including eligibility and price, when the player confirms.
      const offer = barberRows(game, heroArt, BARBER_PRICE).find((row) => row.key === key);
      if (!offer?.action?.ok) {
        playSfx('miss');
        return t('field.townPoor');
      }
      setGame({
        ...game,
        updatedAt: Date.now(),
        player: {
          ...game.player,
          gold: game.player.gold - BARBER_PRICE,
          appearance: offer.appearance,
        },
      });
      playSfx('select');
      return t('field.barberDone');
    },
  );
  await talk([{ speaker, text: t('field.barberBye') }]);
}
