import { render } from 'preact';
import type { ContentIndex } from '../../core/content/loader';
import { aomoriOpponents } from '../../rendering/orchardBattle/aomoriCast';
import { westPages, westForms } from '../../rendering/orchardBattle/westRoster';
import { BattlePicker } from '../../ui/orchardBattle/BattlePicker';
import ja from '../../../content/i18n/orchard-battle.json';
import type { DebugBattle } from '../overworld/sceneTypes';
import { battleGround } from './orchardConnection';
import { previewBattleUrl, previewGrounds } from './orchardSelection';

/** Kept outside Battle so a completed match can return to the same chooser. */
export function mountOrchardPicker(layer: HTMLElement, content: ContentIndex, battle: DebugBattle) {
  const url = new URL(location.href);
  const current = content.monsters.get(battle.enemyId);
  const areas = [
    { area: 'aomori', region: 'tohoku', ids: aomoriOpponents, columns: 6, rows: 5 },
    ...westPages,
  ];
  const initialArea = areas.findIndex((p) => p.ids.includes(battle.enemyId));
  if (!current || initialArea < 0) return;
  const arena = battleGround({ zone: battle.zone ?? 'field', ground: battle.ground }, current.isBoss, url);
  const pages = areas.map(({ area, region, ids, columns, rows }) => ({
    area,
    columns,
    rows,
    name: content.areas.get(area)?.name ?? ja.picker.guardians,
    region: content.world.islands.find((i) => i.id === region)?.name ?? ja.picker.guardians,
    opponents: ids.map((id) => {
      const m = content.monsters.get(id)!;
      return { id, name: m.name, isBoss: m.isBoss, form: westForms.indexOf(id) };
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
