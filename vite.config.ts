import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { fileURLToPath } from 'node:url';
import { relative, resolve } from 'node:path';
import { existsSync, statSync, createReadStream, cpSync, readFileSync } from 'node:fs';
import * as zlib from 'node:zlib';
import { landmarkReleaseGuard } from './scripts/landmark-release-guard';
import { isGameAssetPath } from './scripts/game-asset-policy';
import { questionSaveMiddleware } from './scripts/question-save-server';
import { folderSaveMiddleware } from './scripts/folder-save-server';
import { integratedPreview, walkEntry } from './scripts/integrated-preview';
import { readDevContentBundle } from './scripts/dev-content-bundle';

const root = fileURLToPath(new URL('.', import.meta.url));

function devContentBundle(): Plugin {
  return {
    name: 'nihonquest:dev-content-bundle',
    configureServer(server) {
      server.middlewares.use('/content/content-bundle.json', (_req, res) => {
        void readDevContentBundle(resolve(root, 'content'))
          .then((bundle) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify(bundle));
          })
          .catch(() => {
            res.statusCode = 500;
            res.end();
          });
      });
    },
  };
}

/**
 * content/ assets/ schemas/ をプロジェクト直下に置いたまま、
 * dev では /content/... で配信し、build では dist/ にコピーする。
 * → 問題作成者はファイルを置いてリロードするだけで反映される（docs/01 §3.3 ルール4）。
 */
function serveRootDirs(dirs: string[]): Plugin {
  const mime: Record<string, string> = {
    '.json': 'application/json',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.tmj': 'application/json',
    '.tsj': 'application/json',
  };
  let output: string;
  return {
    name: 'nihonquest:serve-root-dirs',
    configResolved(config) {
      output = resolve(root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const [url = '', query = ''] = (req.url ?? '').split('?');
        if (url.startsWith('/assets/sprites/')) {
          res.statusCode = 404;
          res.end();
          return;
        }
        // import.meta.glob などの JSON import（?import / ?raw / ?url）は Vite に JS へ変換させる
        if (/(^|&)(import|raw|url|inline|worker)(=|&|$)/.test(query)) return next();
        const dir = dirs.find((d) => url.startsWith(`/${d}/`));
        if (!dir) return next();
        // Vite handles audio byte ranges for playback and seeking.
        if (dir === 'assets' && /^\/assets\/audio\/.*\.(?:mp3|ogg)$/i.test(url)) return next();
        const file = resolve(root, decodeURIComponent(url.slice(1)));
        if (!file.startsWith(resolve(root, dir)) || !existsSync(file) || !statSync(file).isFile())
          return next();
        const ext = file.slice(file.lastIndexOf('.'));
        res.setHeader('Content-Type', mime[ext] ?? 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-cache');
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      for (const d of dirs) {
        const src = resolve(root, d);
        if (existsSync(src))
          cpSync(src, resolve(output, d), {
            recursive: true,
            filter: (source) => {
              const path = relative(root, source);
              return (
                isGameAssetPath(path) &&
                (includeDeveloperTools || !/^content\/question-review-(index|first-page)\.json$/.test(path))
              );
            },
          });
      }
    },
  };
}

const includeDeveloperTools = process.env.VITE_NQ_DEV_TOOLS === '1';
// The 4174 builder prepares Three.js. A missing dependency must fail the build, not drop the page.
const includeAomori3D = includeDeveloperTools && Boolean(process.env.NQ_PREVIEW_BUILD_DIR);
const reviewIndexPath = resolve(root, 'content/question-review-index.json');
const packReviewIndex =
  includeDeveloperTools && typeof zlib.zstdCompressSync === 'function' && existsSync(reviewIndexPath);

function compressedReviewIndex(): Plugin {
  return {
    name: 'nihonquest:compressed-review-index',
    generateBundle() {
      if (!packReviewIndex) return;
      const index = readFileSync(reviewIndexPath);
      this.emitFile({
        type: 'asset',
        fileName: 'content/question-review-index.zst',
        source: zlib.zstdCompressSync(index, { params: { [zlib.constants.ZSTD_c_compressionLevel]: 19 } }),
      });
    },
  };
}

function questionSave(): Plugin {
  return {
    name: 'nihonquest:question-save',
    configureServer(server) {
      server.middlewares.use(questionSaveMiddleware(root));
      server.middlewares.use(folderSaveMiddleware(root));
    },
    configurePreviewServer(server) {
      if (
        includeDeveloperTools ||
        server.config.preview.port === 4174 ||
        existsSync(resolve(root, server.config.build.outDir, 'playground.html'))
      ) {
        server.middlewares.use(questionSaveMiddleware(root));
        server.middlewares.use(folderSaveMiddleware(root));
        server.middlewares.use((req, res, next) => {
          if (res.getHeader('X-NQ-Rebuilding')) return next();
          const path = (req.url ?? '').split('?')[0] ?? '';
          if (
            !/^\/content\/questions\/(kokugo|sansu|rika|shakai|seikatsu|eigo)\/g[1-6]\/(?:[a-z0-9-]+\/set-\d{3}|kanji-trace)\.json$/.test(
              path,
            )
          )
            return next();
          const file = resolve(root, path.slice(1));
          if (!existsSync(file) || !statSync(file).isFile()) return next();
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-cache');
          createReadStream(file).pipe(res);
        });
      }
    },
  };
}

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  define: {
    'import.meta.env.NQ_PACKED_REVIEW_INDEX': JSON.stringify(packReviewIndex),
    'import.meta.env.NQ_GUEST_PREVIEW': Boolean(
      process.env.NQ_PREVIEW_BUILD_DIR && !process.env.NQ_API_ORIGIN,
    ),
    'import.meta.env.NQ_AOMORI_3D': includeAomori3D,
  },
  esbuild: { sourcemap: false },
  plugins: [
    landmarkReleaseGuard(root),
    preact(),
    integratedPreview(),
    questionSave(),
    devContentBundle(),
    compressedReviewIndex(),
    serveRootDirs(['content', 'assets', 'schemas', 'maps']),
  ],
  preview: {
    strictPort: true,
    proxy: process.env.NQ_API_ORIGIN ? { '/api': { target: process.env.NQ_API_ORIGIN } } : undefined,
  },
  resolve: { dedupe: ['three'], alias: { '@': resolve(root, 'src') } },
  build: {
    outDir: process.env.NQ_PREVIEW_BUILD_DIR,
    target: 'es2022',
    manifest: true,
    // Phaser は専用vendorチャンクへ分離済み（約1.48MB）。ゲーム側チャンクの肥大化とは区別する。
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        additionTrial: resolve(root, 'addition-trial.html'),
        sorobanTrial: resolve(root, 'soroban-trial.html'),
        battleQuestionAudit: resolve(root, 'battle-question-audit.html'),
        contextActionAudit: resolve(root, 'context-action-audit.html'),
        ...(includeAomori3D ? { aomori3D: resolve(root, walkEntry) } : {}),
        ...(includeDeveloperTools
          ? {
              editor: resolve(root, 'editor.html'),
              characters: resolve(root, 'characters.html'),
              playground: resolve(root, 'playground.html'),
              localTools: resolve(root, 'local-tools/index.html'),
              haruViewer: resolve(root, 'local-tools/haru/index.html'),
              captureSimulator: resolve(root, 'local-tools/capture-simulator/index.html'),
              elementMatchups: resolve(root, 'local-tools/element-matchups/index.html'),
              elementArrows: resolve(root, 'local-tools/element-matchups/arrows.html'),
            }
          : {}),
      },
      output: {
        // Phaser は大きく更新頻度が低い。ゲーム本体と分離して、更新時にブラウザキャッシュを再利用する。
        manualChunks(id) {
          if (id.includes('/node_modules/.pnpm/phaser@')) return 'phaser';
          // 教材 JSON は共有チャンクを肥大化させるため、教科ごとに分割して安定したデータを再利用する。
          const curriculum = id.match(/\/content\/curriculum\/([^/]+)\.json$/)?.[1];
          if (curriculum) return `curriculum-${curriculum.split('-')[0]}`;
          // 手描きドット絵は TypeScript の宣言データが大きい。機能コードと分離し、
          // 県の絵を直しただけでゲーム進行コードのキャッシュを無効にしない。
          const monster = id.match(/\/src\/rendering\/monsters\/([^/]+)\.ts$/)?.[1];
          if (monster && monster !== 'index' && monster !== 'design') {
            const first = monster[0] ?? 'z';
            const bucket = first <= 'f' ? 'af' : first <= 'l' ? 'gl' : first <= 'r' ? 'mr' : 'sz';
            return `art-monsters-${bucket}`;
          }
          if (id.includes('/src/rendering/motifArt/buildings.ts')) return 'art-motifs-buildings';
          if (id.includes('/src/rendering/motifArt/nature.ts')) return 'art-motifs-nature';
          if (id.includes('/src/rendering/motifArt/events.ts')) return 'art-motifs-events';
          if (id.includes('/src/rendering/itemIcons.ts') || id.includes('/src/rendering/costumes.ts'))
            return 'art-items';
        },
      },
    },
  },
  server: {
    proxy: process.env.NQ_API_ORIGIN ? { '/api': { target: process.env.NQ_API_ORIGIN } } : undefined,
    port: 5173,
    open: false,
    // 制作映像の原本と生成物はゲームのHMR対象ではない。巨大ファイルの
    // 追加・更新でwatcherと並行チャットのI/Oを飽和させない。
    watch: {
      ignored: [
        '**/assets/cinematics/**',
        '**/.worktrees/**',
        '**/graphify-out/**',
        '**/dist/**',
        '**/test-results/**',
        '**/tests/fixtures/**',
      ],
    },
    // 初回の「はじめから／つづきから」で大きい Scene を変換すると、
    // 低速環境では dynamic import がタイムアウトする。サーバー起動時に
    // 変換を済ませ、タイトルからの遷移を安定させる。
    warmup: {
      clientFiles: [
        './src/scenes/gameplayLoader.ts',
        './src/scenes/entries/overworld.ts',
        './src/scenes/entries/battle.ts',
        './src/scenes/Overworld.ts',
        './src/scenes/Battle.ts',
      ],
    },
  },
});
