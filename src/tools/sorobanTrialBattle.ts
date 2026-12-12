import Phaser from 'phaser';
import type { BattleEvent } from '../core/battle/types';
import { createBattle } from '../core/battle/engine';
import { makeEncounterEnemy, partyFromGameState } from '../core/battle/setup';
import type { ContentIndex } from '../core/content/loader';
import type { Skill } from '../core/content/schemas';
import { beginBattleResume } from '../core/state/battleResume';
import { GAME_PERSISTENCE_PORT_KEY, type GamePersistencePort } from '../core/state/persistence';
import type { GameState } from '../core/state/schema';
import type { QuestionBank } from '../questions/engine';
import { setAssetCatalog, type AssetCatalog } from '../rendering/assetCatalog';
import { BattleScene, type BattleLaunchData } from '../scenes/Battle';
import { attachOverlay, STAGE_H, STAGE_W } from '../ui/overlay';

export async function startSorobanBattle(
  state: GameState,
  content: ContentIndex,
  skill: Skill,
  bank: QuestionBank,
  spent: (before: number, cost: number, paid: number, gain: number, balance: number) => void,
  ended: () => void,
) {
  const base = import.meta.env.BASE_URL;
  const response = await fetch(base + 'assets/catalog.json');
  if (!response.ok) throw new Error('Missing battle assets: ' + response.status);
  setAssetCatalog((await response.json()) as AssetCatalog, base);
  state.player.skillLoadout = { normal: ['sk-kazoe-giri'], charge: [skill.id] };
  const launch: BattleLaunchData = {
    encounterId: 'soroban-trial',
    enemyId: 'aomori-ringoron',
    level: 1,
    zone: 'field',
    ground: 'grass',
    encounterSource: { type: 'random' },
  };
  const battle = createBattle(
    {
      ally: partyFromGameState(state, content),
      enemy: makeEncounterEnemy(
        content.monsters.get(launch.enemyId)!,
        launch.level,
        state.learning.grade,
        content.settings.heroGrowth,
        'normal',
      ),
      seed: 'soroban-trial',
    },
    content,
  );
  // Resume an ordinary encounter at a full charge for this attack. Its command, costs and HUD run unchanged.
  battle.player.subjectGauges[skill.subject] = skill.costGauge;
  const prepared = beginBattleResume(state, {
    launch,
    battleState: battle,
    questionSeed: 'soroban-trial',
    questionRngState: null,
    perfectBySubject: {},
  }).state;
  const root = document.querySelector<HTMLElement>('#game-root')!;
  const layer = document.querySelector<HTMLElement>('#ui-layer')!;
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: root,
    width: STAGE_W,
    height: STAGE_H,
    backgroundColor: '#0b0d16',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    callbacks: {
      postBoot(game) {
        game.registry.set('content', content);
        game.registry.set('bank', bank);
        game.registry.set('game', prepared);
        let spentCharge = false;
        const memory: GamePersistencePort = {
          async commit(updated) {
            game.registry.set('game', updated);
          },
        };
        game.registry.set(GAME_PERSISTENCE_PORT_KEY, memory);
        game.events.on('battle:presented', (events: BattleEvent[]) => {
          const action = events.find((e) => e.t === 'act' && e.side === 'ally' && e.skillId === skill.id);
          if (!action || action.t !== 'act') return;
          const cost = events.find((e) => e.t === 'gaugeUse' && e.actionId === action.actionId);
          const gain = events.find((e) => e.t === 'gaugeCharge' && e.actionId === action.actionId);
          if (cost?.t !== 'gaugeUse' || gain?.t !== 'gaugeCharge') return;
          spentCharge = true;
          spent(cost.value + cost.amount, cost.amount, cost.value, gain.amount, gain.value);
        });
        game.events.once('battle:end', () => {
          if (!spentCharge) ended();
        });
        game.scene.add('Battle', BattleScene, true, launch);
      },
    },
  });
  attachOverlay(root, layer);
}
