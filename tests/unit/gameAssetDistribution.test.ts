import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import catalog from '../../assets/catalog.json';
import { isGameAssetPath } from '../../scripts/game-asset-policy';

it('教材画像は元の問題・表示補助が参照するものだけをカタログと配信に含める', () => {
  const used = new Set(['questions/eigo/apple.png']);
  for (const file of readdirSync('content/questions', { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.json') || file.startsWith('_samples/')) continue;
    JSON.parse(readFileSync(join('content/questions', file), 'utf8'), (_, value: unknown) => {
      if (
        typeof value === 'string' &&
        value.startsWith('questions/') &&
        /\.(png|svg|jpg|jpeg|gif|webp|avif)$/i.test(value)
      )
        used.add(value);
      return value;
    });
  }
  const expected = [...used].sort();
  const published = catalog.files.filter((path) => path.startsWith('questions/') && !path.endsWith('.md'));
  expect(published).toEqual(expected);
  expect(expected.every((path) => isGameAssetPath('assets/' + path))).toBe(true);
  expect(isGameAssetPath('assets/questions/legacy/not-referenced.png')).toBe(false);
  expect(isGameAssetPath('assets/questions/legacy')).toBe(true);
  expect(isGameAssetPath('assets/questions/rika/PROVENANCE.md')).toBe(true);
});

it('名所の配置は画像の切り出し座標を持たず、幅と高さを保持する', () => {
  const areas = readdirSync('assets/field-objects').filter((name) => !name.startsWith('.'));
  expect(areas).toHaveLength(47);
  for (const area of areas) {
    const path = join('assets/field-objects', area, 'landmarks.json');
    const layout = JSON.parse(readFileSync(path, 'utf8')) as {
      frames: Record<string, { frame: { w: number; h: number } }>;
    };
    for (const [id, entry] of Object.entries(layout.frames)) {
      const { w, h } = entry.frame;
      expect(entry, id).toEqual({ frame: { w, h } });
      expect(w, id).toBeGreaterThan(0);
      expect(h, id).toBeGreaterThan(0);
    }
  }
});

it('旧道具・顔絵・名所・紋章・青森の場面原画をゲームに配信しない', () => {
  for (const path of [
    'treasures/aomori.webp',
    'story/aomori/paper/9.webp',
    'items/common-musubi-dama.png',
    'portraits/npc-aomori-shop.png',
    'motifs/aomori/ringo.png',
  ])
    expect(isGameAssetPath('assets/' + path), path).toBe(false);
  expect(catalog.files.filter((f) => /^(items|motifs|portraits|treasures|story)\//.test(f))).toEqual([]);
  expect(existsSync('public/story/aomori')).toBe(false);
});

it('本編の道具・名所・町人は旧画像のキーや顔絵を必要としない', () => {
  for (const dir of ['content/items', 'content/prefectures']) {
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      const path = join(dir, file);
      expect(readFileSync(path, 'utf8'), path).not.toMatch(/"(?:spriteKey|iconKey|imageKey|face)"\s*:/);
    }
  }
});

it('レビュー専用のサンプル素材は本編から分け、数づくりのりんごは残す', () => {
  for (const name of ['peach', 'grape']) {
    const path = 'assets/questions/eigo/' + name + '.png';
    expect(isGameAssetPath(path)).toBe(false);
    expect(isGameAssetPath(path, true)).toBe(true);
    expect(existsSync(path)).toBe(true);
  }
  expect(isGameAssetPath('assets/questions/eigo/apple.png')).toBe(true);
});
