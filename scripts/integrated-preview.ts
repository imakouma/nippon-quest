import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync, realpathSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

export const integrationBranch = 'codex/publish-problem-review-20261116';
const stampName = '.integrated-preview.json';
const git = (root: string, ...args: string[]) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

export function integrationRoot(root: string): string {
  const entry = git(root, 'worktree', 'list', '--porcelain')
    .split('\n\n')
    .find((block) => block.split('\n').includes(`branch refs/heads/${integrationBranch}`));
  if (!entry) throw new Error(`統合ブランチ ${integrationBranch} の worktree がありません。`);
  return realpathSync(entry.split('\n')[0]!.slice('worktree '.length));
}

export function assertIntegrationRoot(root: string) {
  if (realpathSync(root) !== integrationRoot(root))
    throw new Error('4174 は統合版専用です。pnpm nrd を使うか、作業版は4175以降で起動してください。');
}

/** Git の ref ファイルを読み、各リクエストで外部プロセスを起動せず更新を検出する。 */
export function integrationHeadReader(root: string): () => string {
  const headPath = resolve(root, git(root, 'rev-parse', '--git-path', 'HEAD'));
  const ref = `refs/heads/${integrationBranch}`;
  const refPath = resolve(root, git(root, 'rev-parse', '--git-path', ref));
  const packedPath = resolve(root, git(root, 'rev-parse', '--git-path', 'packed-refs'));
  return () => {
    if (readFileSync(headPath, 'utf8').trim() !== `ref: ${ref}`)
      throw new Error('統合ブランチの checkout が変更されました。');
    let head: string;
    try {
      head = readFileSync(refPath, 'utf8').trim();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      const lines = readFileSync(packedPath, 'utf8').split('\n');
      head = lines.find((line) => line.endsWith(` ${ref}`))?.split(' ')[0] ?? '';
    }
    if (!/^[0-9a-f]{40,64}$/i.test(head)) throw new Error('統合ブランチの HEAD を取得できません。');
    return head;
  };
}

export function integratedPreview(): Plugin {
  let root: string;
  let assetPrefix: string;
  let stamp: string;
  let index: string;
  let building: Promise<string> | undefined;
  let currentHead: () => string;

  async function ensureCurrent() {
    if (building) return building;
    building = (async () => {
      const head = currentHead();
      let saved: { head?: string; root?: string; modified?: number } = {};
      try {
        saved = JSON.parse(readFileSync(stamp, 'utf8'));
        if (
          saved.head === head &&
          saved.root === realpathSync(root) &&
          saved.modified === statSync(index).mtimeMs
        )
          return head;
      } catch {
        /* Missing build files or an invalid stamp require a fresh build. */
      }
      if (git(root, 'status', '--porcelain', '--untracked-files=no'))
        throw new Error('統合フォルダに未コミット変更があります。コミット・検査後に再読み込みしてください。');
      console.log(`統合版 ${head.slice(0, 8)} をビルドしています…`);
      await new Promise<void>((accept, reject) => {
        const child = spawn('pnpm', ['build'], {
          cwd: root,
          env: { ...process.env, VITE_NQ_DEV_TOOLS: '1' },
          stdio: 'inherit',
        });
        child.on('error', reject);
        child.on('exit', (code) =>
          code === 0 ? accept() : reject(new Error('統合版のビルドが失敗しました。')),
        );
      });
      if (currentHead() !== head)
        throw new Error('ビルド中に統合コミットが更新されました。再読み込みしてください。');
      writeFileSync(
        stamp,
        JSON.stringify({ head, root: realpathSync(root), modified: statSync(index).mtimeMs }),
      );
      return head;
    })();
    try {
      return await building;
    } finally {
      building = undefined;
    }
  }

  return {
    name: 'nihonquest:integrated-preview',
    configResolved(config) {
      root = config.root;
      assetPrefix = `${config.base}assets/`;
      stamp = resolve(root, config.build.outDir, stampName);
      index = resolve(root, config.build.outDir, 'index.html');
    },
    configureServer(server) {
      if (server.config.server.port === 4174)
        throw new Error('4174 では開発サーバーを起動できません。pnpm nrd を使ってください。');
    },
    configurePreviewServer(server) {
      if (server.config.preview.port !== 4174) return;
      assertIntegrationRoot(root);
      currentHead = integrationHeadReader(root);
      // Bind the port before building so concurrent launchers reuse this server.
      server.middlewares.use((req, res, next) => {
        void ensureCurrent()
          .then((head) => {
            // Vite uses ETags for static assets, so unchanged files can be reused on reload.
            res.setHeader('Cache-Control', req.url?.startsWith(assetPrefix) ? 'no-cache' : 'no-store');
            res.setHeader('X-NQ-Commit', head);
            if (req.url === '/__integrated-preview') {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ root: realpathSync(root), head }));
            } else next();
          })
          .catch((error: Error) => {
            res.statusCode = 503;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end(error.message);
          });
      });
    },
  };
}
