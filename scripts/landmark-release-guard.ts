import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { isHeldLandmark } from './game-asset-policy';

export function assertNoHeldLandmarks(output: string, hashes: Set<string>) {
  for (const file of readdirSync(output, { recursive: true, encoding: 'utf8' })) {
    if (!file.toLowerCase().endsWith('.png')) continue;
    const digest = createHash('sha256')
      .update(readFileSync(resolve(output, file)))
      .digest('hex');
    if (hashes.has(digest)) throw new Error(`公開保留中の名所画像が含まれています: ${file}`);
  }
}

/** Exclude direct dev requests, imports (including inline URLs), and renamed copies. */
export function landmarkReleaseGuard(root: string): Plugin {
  let output: string | undefined;
  return {
    name: 'nihonquest:landmark-release-guard',
    enforce: 'pre',
    configResolved(config) {
      if (config.command === 'build') output = resolve(root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0]!;
        let decoded: string;
        try {
          decoded = resolve('/', decodeURIComponent(path));
        } catch {
          return next();
        }
        if (!isHeldLandmark(decoded)) return next();
        res.statusCode = 404;
        res.end();
      });
    },
    load(id) {
      if (isHeldLandmark(relative(root, id.split('?')[0]!))) {
        this.error('公開保留中の名所画像はゲームに取り込めません。');
      }
    },
    closeBundle: {
      order: 'post',
      sequential: true,
      handler() {
        if (!output) return;
        const ledger = JSON.parse(
          readFileSync(resolve(root, 'assets/rights/tohoku-release-ledger.json'), 'utf8'),
        );
        const group = ledger.groups.find((g: { id: string }) => g.id === 'field-landmark-atlases');
        if (!group?.sha256 || !Object.keys(group.sha256).length)
          throw new Error('名所画像の権利台帳がありません。');
        assertNoHeldLandmarks(output, new Set<string>(Object.values(group.sha256)));
      },
    },
  };
}
