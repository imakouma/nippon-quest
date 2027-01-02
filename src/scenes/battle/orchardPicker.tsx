import { render } from 'preact';
import type { ContentIndex } from '../../core/content/loader';
import { castPages as areas } from '../../ui/orchardBattle/castAtlas';
import { BattlePicker } from '../../ui/orchardBattle/BattlePicker';
import ja from '../../../content/i18n/orchard-battle.json';
import type { DebugBattle } from '../overworld/sceneTypes';
import { battleGround } from './orchardConnection';
import { previewBattleUrl, previewGrounds } from './orchardSelection';

/** Kept outside Battle so a completed match can return to the same chooser. */
export function mountOrchardPicker(layer: HTMLElement, content: ContentIndex, battle: DebugBattle) {
  const url = new URL(location.href);
  const current = content.monsters.get(battle.enemyId);
  const initialArea = areas.findIndex((p) => p.ids.includes(battle.enemyId));
  if (!current || initialArea < 0) return;
  const arena = battleGround({ zone: battle.zone ?? 'field', ground: battle.ground }, current.isBoss, url);
  const pages = areas.map(({ area, region, ids, columns, rows, sheet }) => ({
    area,
    sheet,
    columns,
    rows,
    name:
      content.areas.get(area)?.name ?? (sheet === 'east' ? ja.picker.eastGuardians : ja.picker.westGuardians),
    region: content.world.islands.find((i) => i.id === region)?.name ?? ja.picker.guardians,
    opponents: ids.map((id) => {
      const m = content.monsters.get(id)!;
      const forms = (m.bossPhases ?? []).map((_, index) => ({ id: id + '.p' + index, index }));
      return { id, name: m.name, isBoss: !!m.isBoss, forms };
    }),
  }));
  const root = document.createElement('div');
  root.className = 'orchard-chooser';
  layer.append(root);
  function show(finished: boolean) {
    render(
      <BattlePicker
        key={Number(finished)}
        pages={pages}
        initialArea={initialArea}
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
