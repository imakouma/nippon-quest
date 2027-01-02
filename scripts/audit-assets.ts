/** お宝図鑑で使う県ごとの紋章の立体モデルを確認する。道具と発見イラストは描画テストで検査する。 */
import { crestModel } from '../src/rendering/collection/crests';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { loadContent, type FileReader } from '../src/core/content/loader';

interface MissingAsset {
  key: string;
  path: string;
  kind: 'crest';
  area: string;
  priority: number;
}

const ROOT = resolve('.');
const CONTENT = resolve(ROOT, 'content');
const read: FileReader = async (relative) =>
  JSON.parse(await readFile(resolve(CONTENT, relative), 'utf8')) as unknown;

function priorityFor(area: string, areaOrder: ReadonlyMap<string, number>): number {
  // 最初に遊ぶ青森、次に東北、以降はワールド進行順。
  if (area === 'aomori') return 1;
  const order = areaOrder.get(area) ?? 999;
  return order < 7 ? 2 : 3 + Math.floor(order / 10);
}

const content = await loadContent(read);
const areaOrder = new Map(
  content.world.islands.flatMap((island) => island.areas).map((area, index) => [area, index]),
);
const missing: MissingAsset[] = [];

for (const { id: area } of content.areas.values()) {
  const path = `src/rendering/collection/crests.ts#${area}`;
  if (!crestModel(area)?.children.length)
    missing.push({ key: `crest.${area}`, path, kind: 'crest', area, priority: priorityFor(area, areaOrder) });
}

missing.sort(
  (a, b) =>
    a.priority - b.priority ||
    (areaOrder.get(a.area) ?? 999) - (areaOrder.get(b.area) ?? 999) ||
    a.kind.localeCompare(b.kind) ||
    a.key.localeCompare(b.key),
);

const byKind = { crest: missing.length };
const byArea = Object.fromEntries(
  [...new Set(missing.map((item) => item.area))].map((area) => [
    area,
    missing.filter((item) => item.area === area).length,
  ]),
);
const report = {
  total: missing.length,
  byKind,
  byArea,
  nextBatch: missing
    .filter((item) => item.priority === Math.min(...missing.map((x) => x.priority)))
    .slice(0, 30),
  assets: missing,
};

await mkdir(resolve(ROOT, 'imports'), { recursive: true });
await writeFile(resolve(ROOT, 'imports/asset-backlog.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`assets: ${missing.length} missing treasure crests (${JSON.stringify(byKind)})`);
