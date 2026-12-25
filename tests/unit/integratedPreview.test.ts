import { afterEach, expect, it, vi } from 'vitest';
import { build, loadConfigFromFile, resolveConfig } from 'vite';
import { readFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { assertIntegrationRoot, integrationBranch, integrationRoot } from '../../scripts/integrated-preview';

const folders: string[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
  for (const path of folders.splice(0)) rmSync(path, { recursive: true, force: true });
});

it(
  'always includes the 3D walk and its link in the integrated preview only',
  { timeout: 30000 },
  async () => {
    const check = async (tools: boolean, preview: boolean, enabled: boolean) => {
      vi.stubEnv('VITE_NQ_DEV_TOOLS', tools ? '1' : undefined);
      vi.stubEnv('NQ_PREVIEW_BUILD_DIR', preview ? '.cache/integrated-preview/test' : undefined);
      const result = await loadConfigFromFile({ command: 'build', mode: 'production' }, 'vite.config.ts');
      const config = result!.config;
      const inputs = Object.values(config.build!.rollupOptions!.input!);
      expect(inputs.some((file) => file.endsWith('experiments/aomori-3d/index.html'))).toBe(enabled);
      expect(config.define!['import.meta.env.NQ_AOMORI_3D']).toBe(enabled);
    };
    await check(false, false, false);
    await check(true, false, false);
    await check(false, true, false);
    await check(true, true, true);
  },
);

it('routes a task worktree to the integrated checkout and rejects serving the task on 4174', () => {
  const base = mkdtempSync(join(tmpdir(), 'nq-preview-test-'));
  folders.push(base);
  const shared = join(base, 'shared');
  const task = join(base, 'task');
  execFileSync('git', ['init', '-b', integrationBranch, shared]);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: shared, stdio: 'pipe' });
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    'commit',
    '--allow-empty',
    '-m',
    'initial',
  );
  git('worktree', 'add', '-b', 'codex/task', task);
  expect(integrationRoot(task)).toBe(integrationRoot(shared));
  expect(() => assertIntegrationRoot(shared)).not.toThrow();
  expect(() => assertIntegrationRoot(task)).toThrow('4174 は統合版専用');
  git('branch', '-m', 'codex/renamed');
  expect(() => integrationRoot(task)).toThrow('worktree がありません');
});

it('keeps automated browser servers separate from the canonical preview', async () => {
  const configs = [
    (await import('../../playwright.config')).default,
    (await import('../e2e/playwright.prebuilt.config')).default,
    (await import('../e2e/playwright.mobile.config')).default,
  ] as const;
  for (const config of configs) {
    const server = config.webServer as { port: number; command: string };
    expect(server.port).not.toBe(4174);
    expect(new URL(config.use!.baseURL!).port).toBe(String(server.port));
    expect(server.command).toContain(`--port ${server.port}`);
  }
  expect(configs[1].testIgnore).toEqual(
    expect.arrayContaining([
      'math-review-order.spec.ts',
      'sansu-g1-content-repair.spec.ts',
      'sansu-g1-domains.spec.ts',
    ]),
  );
});

it('keeps a running legacy preview live during an ordinary Vite build and uses that build on a test port', async () => {
  const { integratedPreview } = await import('../../scripts/integrated-preview');
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'nq-legacy-preview-')));
  folders.push(root);
  const options = {
    root,
    configFile: false as const,
    logLevel: 'silent' as const,
    plugins: [integratedPreview()],
  };
  const legacy = join(root, 'dist');
  const index = join(legacy, 'index.html');
  mkdirSync(legacy);
  writeFileSync(index, 'live game');
  writeFileSync(
    join(legacy, '.integrated-preview.json'),
    JSON.stringify({ root, head: 'a'.repeat(40), modified: statSync(index).mtimeMs }),
  );
  writeFileSync(join(root, 'index.html'), '<title>independent game</title>');
  const previewConfig = () =>
    resolveConfig({ ...options, preview: { port: 4175 } }, 'serve', 'production', 'production', true);
  expect((await previewConfig()).build.outDir).toBe('dist');

  await build(options);
  expect(readFileSync(index, 'utf8')).toBe('live game');
  const testOutput = (await previewConfig()).build.outDir;
  expect(readFileSync(join(root, testOutput, 'index.html'), 'utf8')).toContain('independent game');
  const explicit = await resolveConfig({ ...options, build: { outDir: 'explicit-build' } }, 'build');
  expect(explicit.build.outDir).toBe('explicit-build');

  writeFileSync(join(legacy, '.integrated-preview.json'), '{}');
  expect((await resolveConfig(options, 'build')).build.outDir).toBe('dist');
});

it('reads the latest integration commit without invoking git for each request', async () => {
  const { integrationHeadReader } = await import('../../scripts/integrated-preview');
  const base = mkdtempSync(join(tmpdir(), 'nq-preview-head-'));
  folders.push(base);
  execFileSync('git', ['init', '-b', integrationBranch, base]);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: base, encoding: 'utf8' }).trim();
  const commit = () =>
    git(
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.invalid',
      'commit',
      '--allow-empty',
      '-m',
      'test',
    );
  commit();
  const currentHead = integrationHeadReader(base);
  expect(currentHead()).toBe(git('rev-parse', 'HEAD'));
  commit();
  expect(currentHead()).toBe(git('rev-parse', 'HEAD'));
  git('pack-refs', '--all', '--prune');
  expect(currentHead()).toBe(git('rev-parse', 'HEAD'));
  git('switch', '--detach');
  expect(() => currentHead()).toThrow();
});

it('serves the verified commit and refuses requests after switching away from the integration branch', async () => {
  const { integratedPreview } = await import('../../scripts/integrated-preview');
  const root = mkdtempSync(join(tmpdir(), 'nq-preview-middleware-'));
  folders.push(root);
  execFileSync('git', ['init', '-b', integrationBranch, root]);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    'commit',
    '--allow-empty',
    '-m',
    'initial',
  );
  const head = git('rev-parse', 'HEAD');
  let release!: () => void;
  const unfinishedBuild = new Promise<void>((resolve) => {
    release = resolve;
  });
  let builds = 0;
  const walk = 'experiments/aomori-3d/index.html';
  const writeWalk = (dir: string) => {
    mkdirSync(join(dir, 'experiments/aomori-3d'), { recursive: true });
    writeFileSync(join(dir, walk), '<canvas id="field"></canvas>');
  };
  let includeWalk = true;
  const plugin = integratedPreview(async (_root, target) => {
    builds++;
    mkdirSync(target);
    writeFileSync(join(target, 'index.html'), 'replacement');
    if (includeWalk) writeWalk(target);
    await unfinishedBuild;
  });
  const config = await resolveConfig(
    { configFile: false, root, plugins: [plugin], preview: { port: 4174 } },
    'serve',
    'production',
    'production',
    true,
  );
  const dist = join(root, config.build.outDir);
  mkdirSync(dist, { recursive: true });
  const index = join(dist, 'index.html');
  writeFileSync(index, 'test');
  writeWalk(dist);
  writeFileSync(
    join(dist, '.integrated-preview.json'),
    JSON.stringify({ root: realpathSync(root), head, modified: statSync(index).mtimeMs }),
  );
  let handler!: (req: { url: string }, res: unknown, next: () => void) => void;
  (plugin.configurePreviewServer as (server: unknown) => void)({
    config: { preview: { port: 4174 } },
    middlewares: {
      use: (fn: typeof handler) => {
        handler = fn;
      },
    },
  });
  const request = (url = '/__integrated-preview') =>
    new Promise<{ status: number; headers: Record<string, string>; body: string }>((resolve) => {
      const headers: Record<string, string> = {};
      const response = {
        statusCode: 200,
        setHeader: (name: string, value: string) => {
          if (value === undefined) throw new TypeError('undefined header');
          headers[name] = value;
        },
        end: (body: string) => resolve({ status: response.statusCode, headers, body }),
      };
      handler({ url }, response, () => response.end('next'));
    });
  const standardOutput = join(root, 'dist');
  // A simultaneous vite build empties its configured output before emitting the new files.
  rmSync(standardOutput, { recursive: true, force: true });
  mkdirSync(standardOutput);
  writeFileSync(join(standardOutput, 'index.html'), 'ordinary build');
  expect(readFileSync(index, 'utf8')).toBe('test');
  const first = await request();
  expect(builds).toBe(0);
  expect(first.status).toBe(200);
  expect(first.headers['Cache-Control']).toBe('no-store');
  expect((await request('/assets/phaser.js')).headers['Cache-Control']).toBe('no-cache');
  expect((await request('/api/session')).headers['Cache-Control']).toBe('no-store');
  expect(first.headers['X-NQ-Commit']).toBe(head);
  expect(JSON.parse(first.body)).toEqual({ root: realpathSync(root), head, targetHead: head });
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    'commit',
    '--allow-empty',
    '-m',
    'next',
  );
  const nextHead = git('rev-parse', 'HEAD');
  const metadataDuringBuild = await request();
  expect(metadataDuringBuild.status).toBe(200);
  expect(metadataDuringBuild.headers['X-NQ-Rebuilding']).toBe('1');
  expect(JSON.parse(metadataDuringBuild.body)).toMatchObject({ head, targetHead: nextHead });
  const duringBuild = await request('/');
  expect(duringBuild.headers['X-NQ-Commit']).toBe(head);
  expect(duringBuild.headers['X-NQ-Rebuilding']).toBe('1');
  expect(readFileSync(index, 'utf8')).toBe('test');
  expect(builds).toBe(1);
  release();
  await vi.waitFor(async () => {
    expect(JSON.parse((await request()).body).head).toBe(nextHead);
  });
  expect((await request('/')).headers['X-NQ-Commit']).toBe(nextHead);
  expect(readFileSync(index, 'utf8')).toBe('replacement');

  // First launch with only a regular dist present builds a fresh verified copy.
  rmSync(dist, { recursive: true });
  const cold = await request();
  expect(cold.status).toBe(202);
  expect(cold.headers['X-NQ-Commit']).toBeUndefined();
  expect(cold.headers['X-NQ-Rebuilding']).toBe('1');
  expect(JSON.parse(cold.body)).toEqual({ root: realpathSync(root), head: null, targetHead: nextHead });
  expect((await request('/')).headers['X-NQ-Commit']).toBe(nextHead);
  expect(builds).toBe(2);
  expect(readFileSync(join(standardOutput, 'index.html'), 'utf8')).toBe('ordinary build');

  // A matching commit stamp can belong to a build that silently omitted the walk.
  rmSync(join(dist, walk));
  const hokkaido = '/' + walk + '?region=hokkaido';
  expect((await request(hokkaido)).body).toBe('next');
  expect(builds).toBe(3);
  expect(readFileSync(join(dist, walk), 'utf8')).toContain('id="field"');
  rmSync(join(dist, walk));
  includeWalk = false;
  expect((await request()).status).toBe(202);
  expect((await request(hokkaido)).status).toBe(503);
  expect(readFileSync(index, 'utf8')).toBe('replacement');
  includeWalk = true;
  expect((await request(hokkaido)).status).toBe(200);
  expect((await request()).status).toBe(200);
  expect(readFileSync(join(dist, walk), 'utf8')).toContain('id="field"');

  git('switch', '--detach');
  expect((await request()).status).toBe(503);
});
