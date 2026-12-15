import { render } from 'preact';
import type { ContentIndex } from '../../core/content/loader';
import { aomoriOpponents } from '../../rendering/orchardBattle/aomoriCast';
import { BattlePicker } from '../../ui/orchardBattle/BattlePicker';
import type { DebugBattle } from '../overworld/sceneTypes';
import { battleGround } from './orchardConnection';
import { previewBattleUrl, previewGrounds } from './orchardSelection';

/** Kept outside Battle so a completed match can return to the same chooser. */
export function mountOrchardPicker(layer: HTMLElement, content: ContentIndex, battle: DebugBattle) {
  const url = new URL(location.href);
  const current = content.monsters.get(battle.enemyId);
  if (!current || !aomoriOpponents.includes(current.id)) return;
  const arena = battleGround({ zone: battle.zone ?? 'field', ground: battle.ground }, current.isBoss, url);
  const opponents = aomoriOpponents.map((id) => content.monsters.get(id)!);
  const root = document.createElement('div');
  root.className = 'orchard-chooser';
  layer.append(root);
  function show(finished: boolean) {
    render(
      <BattlePicker
        key={Number(finished)}
        opponents={opponents}
        grounds={previewGrounds}
        initialEnemy={battle.enemyId}
        initialGround={arena}
        initiallyOpen={finished || url.searchParams.get('pick') === '1'}
        finished={finished}
        onStart={(id, kind) => location.replace(previewBattleUrl(url, id, kind).href)}
      />,
      root,
    );
  }
  show(false);
  return () => show(true);
}
