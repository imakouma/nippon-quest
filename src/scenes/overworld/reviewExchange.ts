import type { Item } from '../../core/content/schemas';
import {
  availableReviewCards,
  exchangeReviewCard,
  reviewCardExchangeRewards,
} from '../../core/progression/reviewStamps';
import type { GamePersistencePort } from '../../core/state/persistence';
import type { GameState } from '../../core/state/schema';
import { itemIconUrl } from '../../rendering/itemIcons';
import { t } from '../../ui/i18n';
import { playSfx } from '../../ui/sfx';
import type { TownMenuAction, TownMenuViewFactory } from './townMenuFlow';

export async function openReviewExchange(options: {
  getGame: () => GameState;
  items: ReadonlyMap<string, Item>;
  persistence: GamePersistencePort | undefined;
  townMenu: (make: TownMenuViewFactory, act: TownMenuAction) => Promise<void>;
}): Promise<void> {
  await options.townMenu(
    () => {
      const game = options.getGame();
      const balance = availableReviewCards(game.learning);
      return {
        title: t('field.reviewExchangeTitle'),
        icon: 'role-shop',
        gold: game.player.gold,
        balanceLabel: t('field.reviewExchangeBalance', { n: balance }),
        rows: reviewCardExchangeRewards.flatMap((reward, index) => {
          const item = options.items.get(reward.itemId);
          if (!item) return [];
          const affordable = balance >= reward.cards;
          return [
            {
              key: String(index),
              name: item.name,
              icon: itemIconUrl(item),
              right: t('field.reviewExchangeCost', { n: reward.cards }),
              lines: [
                t('field.reviewExchangeQuantity', { n: reward.quantity }),
                t('field.townHave', { n: game.inventory[item.id] ?? 0 }),
                ...(affordable ? [] : [t('field.reviewExchangeShort', { n: reward.cards - balance })]),
              ],
              blurb: item.blurb,
              dim: !affordable,
              action: { label: t('field.reviewExchangeAction'), ok: affordable },
            },
          ];
        }),
        empty: t('field.reviewExchangeEmpty'),
        keys: t('field.townShopKeys'),
      };
    },
    async (key) => {
      const reward = reviewCardExchangeRewards[Number(key)];
      const game = options.getGame();
      const next = reward && exchangeReviewCard(game, reward);
      if (!next || !options.persistence) return t('field.reviewExchangeSaveError');
      try {
        await options.persistence.commit(next);
      } catch {
        playSfx('miss');
        return t('field.reviewExchangeSaveError');
      }
      playSfx('select');
      return t('field.reviewExchangeDone', {
        item: options.items.get(reward.itemId)?.name ?? reward.itemId,
        n: reward.quantity,
      });
    },
  );
}
