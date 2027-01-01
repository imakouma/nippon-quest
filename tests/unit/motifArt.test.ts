import { describe, expect, it } from 'vitest';
import { content } from './helpers';
import { geometryOf } from './collectionMeshes';
import { MOTIF_SCENES, motifScene } from '../../src/rendering/motifArt';
import { motifModel } from '../../src/rendering/motifArt/discovery';
import { crestModel } from '../../src/rendering/collection/crests';

describe('発見時の立体模型', () => {
  it('本編の全名所に専用の立体模型を割り当て、特産品と未定義の場所は除外する', async () => {
    const c = await content();
    const ids: string[] = [];
    const shapes = new Map<string, string>();
    for (const area of c.areas.values())
      for (const motif of area.motifs) {
        if (['food', 'craft'].includes(motif.kind)) {
          expect(motifScene(motif), motif.id).toBeNull();
          continue;
        }
        ids.push(motif.id);
        expect(motifScene(motif), motif.id).toBeTruthy();
        const mesh = geometryOf(motifModel(motif.id), motif.id);
        expect(shapes.get(mesh), motif.id).toBeUndefined();
        shapes.set(mesh, motif.id);
      }
    expect(ids).toHaveLength(296);
    expect(Object.keys(MOTIF_SCENES).sort()).toEqual(ids.sort());
    expect(motifModel('missing')).toBeUndefined();
  }, 30000);
  it('47都道府県のお宝紋章を、異なる立体装飾で造形する', async () => {
    const c = await content();
    const crests = new Set([...c.areas.keys()].map((id) => geometryOf(crestModel(id), id, false)));
    expect(crests.size).toBe(47);
    expect(crestModel('missing')).toBeUndefined();
  });
});
