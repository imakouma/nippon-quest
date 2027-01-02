import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Mesh, Box3 } from 'three';
import paper from '../../docs/story/PAPER_THEATER_V92.json';
import { storyShot } from '../../src/rendering/storyShots';
import { storyActors } from '../../src/rendering/storyActors';
import { buildStorySet } from '../../src/rendering/storySet';
import { createFieldBoss } from '../../src/rendering/aomoriAvatar/fieldBoss';
import { createNewGame } from '../../src/core/state/newGame';
import { chooseStoryCompanion, STORY_COMPANION_IDS } from '../../src/core/progression/storyCompanion';
import { AOMORI_MUSUBI_WILD, aomoriRival } from '../../src/core/progression/aomoriKodamaru';
import { aomoriBranchShot, aomoriShot } from '../../src/scenes/overworld/aomoriPaper';

describe('青森の立体舞台', () => {
  it('目覚め前には主人公を出さず、町、りんご園、港の順で切り替える', () => {
    const shots = [16, 17, 18, 19].map((id) => storyShot(aomoriShot(id)));
    expect(shots.map((s) => s.hero)).toEqual([false, false, false, true]);
    expect(shots.map((s) => s.location)).toEqual(['market', 'orchard', 'harbor', 'meadow']);
    expect(shots[1]?.guest).toBe('aomori-ringoron');
    expect(storyShot(aomoriShot(18), 8).prop).toBe('book');
  });
  it('全94場面に立体の舞台があり、出演するマナビモノがすべて本編モデルを持つ', () => {
    const monsters = new Set<string>();
    for (const { scene_id } of paper.scenes.slice(0, 94)) {
      const shot = storyShot(aomoriShot(scene_id));
      expect(shot.id).toBe(scene_id);
      const stage = buildStorySet(shot);
      const box = new Box3().setFromObject(stage.root);
      expect(box.max.y).toBeGreaterThan(1);
      expect(box.max.z - box.min.z).toBeGreaterThan(4);
      stage.animate(0.75);
      stage.dispose();
      for (const id of [shot.guest, shot.partner]) if (id) monsters.add(id);
    }
    for (const id of monsters) expect(createFieldBoss(id), id).toBeInstanceOf(Mesh);
  });
  it('原画の176分岐を相棒・出会った子の立体配役へ対応付ける', () => {
    const variants = readdirSync(new URL('../../assets/story/aomori/paper/variants', import.meta.url)).filter(
      (name) => name.endsWith('.webp'),
    );
    expect(variants).toHaveLength(176);
    for (const name of variants) {
      const [scene, chosen, recruited] = name.replace('.webp', '').replace('plaza-pairing', '5').split('-');
      const partner = STORY_COMPANION_IDS.find((id) => id === 'iwate-' + chosen);
      const recruit = recruited && recruited !== 'solo' ? 'aomori-' + recruited : undefined;
      expect(partner, name).toBeDefined();
      const shot = storyShot(aomoriShot(Number(scene), partner, recruit));
      expect(shot, name).toMatchObject({ partner, recruit });
      if (recruit) expect(AOMORI_MUSUBI_WILD).toContain(recruit);
      if (shot.id === 5)
        expect(new Set([shot.partner, shot.guest, shot.third])).toEqual(new Set(STORY_COMPANION_IDS));
    }
  });
  it('再戦で選んだ仲間とライバルの三体を一緒に描画し、夜の舞台と昼の舞台を区別する', () => {
    const key = aomoriShot(8, 'iwate-kodamaru', 'aomori-magurodo');
    const actors = storyActors(storyShot(key));
    actors.animate(0.3, false);
    for (const id of ['iwate-kodamaru', 'aomori-magurodo', 'iwate-kagurabi']) {
      expect(actors.root.getObjectByName(id)).toBeInstanceOf(Mesh);
    }
    actors.dispose();
    expect([184, 89, 90].map((id) => storyShot(aomoriShot(id)).night)).toEqual([true, true, false]);
  });
  it.each(STORY_COMPANION_IDS)(
    '%s と対戦相手、実際の新入りを区別し、未加入では仲間を増やさない',
    (partner) => {
      const game = chooseStoryCompanion(createNewGame({ name: 'ハル', grade: 1 }), partner);
      expect(storyShot(aomoriBranchShot(6, game))).toMatchObject({ partner, guest: aomoriRival(game) });
      expect(storyShot(aomoriBranchShot(8, game)).recruit).toBeUndefined();
      for (const recruit of AOMORI_MUSUBI_WILD) {
        for (const id of [8, 25] as const)
          expect(storyShot(aomoriBranchShot(id, game, recruit))).toMatchObject({ partner, recruit });
      }
    },
  );
});
