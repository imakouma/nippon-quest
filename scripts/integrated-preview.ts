import { execFile, execFileSync, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  writeFileSync,
  realpathSync,
  statSync,
} from 'node:fs';
import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

export const integrationBranch = 'codex/publish-problem-review-20261116';
const walkDir = 'experiments/aomori-3d';
export const walkEntry = `${walkDir}/index.html`;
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

async function compilePreview(root: string, outDir: string): Promise<void> {
  // A fresh worktree has the main game's dependencies but not the walk's separate installation.
  if (!existsSync(resolve(root, walkDir, 'node_modules/three/package.json'))) {
    await promisify(execFile)(
      'pnpm',
      ['--dir', walkDir, 'install', '--frozen-lockfile', '--prefer-offline', '--ignore-scripts'],
      { cwd: root },
    );
  }
  return new Promise((accept, reject) => {
    const child = spawn('pnpm', ['build'], {
      cwd: root,
      env: { ...process.env, VITE_NQ_DEV_TOOLS: '1', NQ_PREVIEW_BUILD_DIR: outDir },
      stdio: 'inherit',
    });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? accept() : reject(new Error('統合版のビルドに失敗しました。'))));
  });
}

function publishedHead(root: string, output: string): string | undefined {
  try {
    const saved = JSON.parse(readFileSync(resolve(output, stampName), 'utf8'));
    if (
      saved.root === root &&
      typeof saved.head === 'string' &&
      saved.modified === statSync(resolve(output, 'index.html')).mtimeMs
    )
      return saved.head;
  } catch {
    // There is no verified build to serve yet.
  }
}

export function integratedPreview(compile = compilePreview): Plugin {
  let root: string;
  let assetPrefix: string;
  let output: string;
  let cache: string;
  let building: Promise<string> | undefined;
  let currentHead: () => string;
  let failedHead: string | undefined;

  async function buildAndPublish(head: string) {
    if (git(root, 'status', '--porcelain', '--untracked-files=no'))
      throw new Error('統合フォルダに未コミット変更があります。');
    mkdirSync(cache, { recursive: true });
    const staging = mkdtempSync(resolve(cache, 'build-'));
    const next = resolve(staging, 'next');
    const previous = resolve(staging, 'previous');
    console.log(`統合版 ${head.slice(0, 8)} をビルドしています…`);
    let preserveBackup = false;
    try {
      await compile(root, next);
      if (!existsSync(resolve(next, walkEntry))) throw new Error('統合版に3D散策ページがありません。');
      if (currentHead() !== head || git(root, 'status', '--porcelain', '--untracked-files=no'))
        throw new Error('ビルド中に統合版が更新されました。再読み込みしてください。');
      writeFileSync(
        resolve(next, stampName),
        JSON.stringify({
          head,
          root,
          modified: statSync(resolve(next, 'index.html')).mtimeMs,
        }),
      );
      let movedPrevious = false;
      try {
        renameSync(output, previous);
        movedPrevious = true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
      try {
        renameSync(next, output);
      } catch (error) {
        if (movedPrevious) {
          preserveBackup = true;
          renameSync(previous, output);
          preserveBackup = false;
        }
        throw error;
      }
      return head;
    } finally {
      // A failed rollback leaves the previous build recoverable in the staging directory.
      if (!preserveBackup) void rm(staging, { recursive: true, force: true }).catch(console.error);
    }
  }

  function ensureCurrent(head: string, published: string | undefined): Promise<string> {
    if (published === head) return Promise.resolve(head);
    if (!building) {
      building = buildAndPublish(head)
        .then((publishedHead) => {
          failedHead = undefined;
          return publishedHead;
        })
        .catch((error: unknown) => {
          failedHead = head;
          throw error;
        })
        .finally(() => {
          building = undefined;
        });
      void building.catch((error) => console.error('[integrated-preview]', error));
    }
    return building;
  }

  return {
    name: 'nihonquest:integrated-preview',
    config(config, { command, isPreview }) {
      // An ordinary build empties dist. Keep the live preview and its verification stamp together.
      if (isPreview && config.preview?.port === 4174)
        return { build: { outDir: '.cache/integrated-preview/published' } };

      // Older running previews still serve dist. Route default builds away from their live files.
      if (config.build?.outDir || (command !== 'build' && !isPreview)) return;
      const project = realpathSync(config.root ?? process.cwd());
      if (!publishedHead(project, resolve(project, 'dist'))) return;
      const standalone = '.cache/standalone-build';
      if (!isPreview || existsSync(resolve(project, standalone, 'index.html')))
        return { build: { outDir: standalone } };
    },
    configResolved(config) {
      root = realpathSync(config.root);
      assetPrefix = `${config.base}assets/`;
      output = resolve(root, config.build.outDir);
      cache = resolve(root, '.cache', 'integrated-preview');
    },
    configureServer(server) {
      if (server.config.server.port === 4174)
        throw new Error('4174 では開発サーバーを起動できません。pnpm nrd を使ってください。');
    },
    configurePreviewServer(server) {
      if (server.config.preview.port !== 4174) return;
      assertIntegrationRoot(root);
      currentHead = integrationHeadReader(root);
      server.middlewares.use((req, res, next) => {
        void (async () => {
          const requestedHead = currentHead();
          const metadata = req.url === '/__integrated-preview';
          // Old builds can have a valid stamp but no walk. Never let Vite fall back to the 2D game.
          const checkWalk = metadata || req.url?.split('?', 1)[0] === `/${walkEntry}`;
          const published =
            checkWalk && !existsSync(resolve(output, walkEntry)) ? undefined : publishedHead(root, output);
          const ready =
            !metadata && published && requestedHead === failedHead
              ? Promise.resolve(published)
              : ensureCurrent(requestedHead, published);
          res.setHeader('Cache-Control', req.url?.startsWith(assetPrefix) ? 'no-cache' : 'no-store');
          if (published !== requestedHead && building) res.setHeader('X-NQ-Rebuilding', '1');
          if (metadata) {
            // Health checks must answer even when the first build is still running.
            if (published) res.setHeader('X-NQ-Commit', published);
            else res.statusCode = 202;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ root, head: published ?? null, targetHead: requestedHead }));
            return;
          }
          res.setHeader('X-NQ-Commit', published ?? (await ready));
          next();
        })().catch((error: Error) => {
          res.statusCode = 503;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(error.message);
        });
      });
    },
  };
}
