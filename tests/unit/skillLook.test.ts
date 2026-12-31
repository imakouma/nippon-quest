import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { content } from './helpers';
import { lookup, type I18nDict } from '../../src/ui/i18n';
import { skillLook } from '../../src/rendering/battle/skillLook';

const ja = JSON.parse(
  readFileSync(new URL('../../content/i18n/ja.json', import.meta.url), 'utf8'),
) as I18nDict;
const text = (k: string) => lookup(ja, k);

describe('3D戦闘の教科・単元ごとの演出', () => {
  it('算数の演出時間に使う式だけを辞書から読む', async () => {
    const c = await content();
    const used = new Set<string>();
    for (const sk of c.skills.values()) {
      const look = skillLook(sk, (key) => {
        expect(sk.subject, sk.id).toBe('sansu');
        const value = text(key);
        if (value) used.add(key);
        return value;
      });
      if (look.style === 'equation') expect(look.equations.length, sk.id).toBeGreaterThan(0);
    }
    const fx = ja.skillFx as Record<string, Record<string, string>>;
    const keys = Object.entries(fx).flatMap(([group, entries]) =>
      Object.keys(entries).map((id) => `skillFx.${group}.${id}`),
    );
    expect(new Set(keys)).toEqual(used);
    expect(used.size).toBe(7);
  });

  it.each([
    ['sk-kazoe-giri', ['100', '50＋50＝100']],
    ['sk-tashizan-giri', ['3＋4＝7', '5＋4＝9', '2＋6＝8']],
    ['sk-kuku-rush', ['3×4＝12', '7×8＝56', '9×9＝81']],
    ['sk-shizuku', ['9－4＝5', '8－6＝2', '7－3＝4']],
    ['sk-uzushio', ['100', '50＋50＝100', '3×4＝12', '7×8＝56', '9×9＝81']],
    ['sk-burst-sansu', ['1＋1＝2', '2×3＝6']],
  ] as const)('%s は技、単元、教科の順で式を選ぶ', async (id, equations) => {
    const c = await content();
    const look = skillLook(c.skills.get(id)!, text);
    expect(look).toMatchObject({ kind: 'attack', style: 'equation', equations });
  });

  it('技の種類、教科と理科の単元ごとの追加演出を保つ', async () => {
    const c = await content();
    expect(skillLook(c.skills.get('sk-kanji-barrier')!, text).kind).toBe('barrier');
    expect(skillLook(c.skills.get('sk-shiraberu')!, text).kind).toBe('attack');
    expect(skillLook(c.skills.get('sk-hikari-no-ya')!, text).extra).toBe('prism');
    expect(skillLook(c.skills.get('sk-fubuki')!, text).extra).toBe('ice');
    expect(skillLook(c.skills.get('sk-hono-no-mai')!, text).style).toBe('write');
    expect(skillLook(c.skills.get('sk-abc-shout')!, text).style).toBe('speech');
    expect(skillLook(c.skills.get('sk-burst-shakai')!, text).style).toBe('stamp');
  });
});

describe('モンスターの モチーフの こうげき', () => {
  it('どの モンスターも、モチーフの 絵（名産の アイコン か 名所の 絵）が 出せる', async () => {
    const { motifArtGrid } = await import('../../src/rendering/motifArt');
    const c = await content();
    const none: string[] = [];
    const checked = new Set<string>();
    for (const m of c.monsters.values()) {
      // 地方ボス（県で ない）は モチーフの 絵なし（ボスなので ほかの 演出は ぜんぶ 出る）
      if (!c.areas.has(m.area)) continue;
      const key = `${m.area}:${m.motifId}`;
      if (checked.has(key)) continue;
      checked.add(key);
      const motif = c.areas.get(m.area)?.motifs.find((x) => x.id === m.motifId);
      const ok = !!motif && (c.items.has(`${m.area}-${m.motifId}`) || !!motifArtGrid(m.area, motif));
      if (!ok) none.push(`${m.id}(${m.motifId})`);
    }
    expect(none).toEqual([]);
  }, 15_000);

  it('ネブタン → ネブタムシャ → ネブタイショウ は しんかの だんかいが 1 → 2 → 3（演出が だんだん はでに）', async () => {
    const { evolutionStage } = await import('../../src/core/progression/bag');
    const c = await content();
    expect(
      ['aomori-nebutan', 'aomori-nebuta-musha', 'aomori-nebuta-taisho'].map((id) =>
        evolutionStage(id, c.monsters),
      ),
    ).toEqual([1, 2, 3]);
  });
});
