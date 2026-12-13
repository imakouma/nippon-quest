import { afterEach, expect, it } from 'vitest';
import { readFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { assertIntegrationRoot, integrationBranch, integrationRoot } from '../../scripts/integrated-preview';

const folders: string[] = [];
afterEach(() => {
  for (const path of folders.splice(0)) rmSync(path, { recursive: true, force: true });
});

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
  const dist = join(root, 'dist');
  mkdirSync(dist);
  const index = join(dist, 'index.html');
  writeFileSync(index, 'test');
  writeFileSync(
    join(dist, '.integrated-preview.json'),
    JSON.stringify({ root: realpathSync(root), head, modified: statSync(index).mtimeMs }),
  );
  let release!: () => void;
  const unfinishedBuild = new Promise<void>((resolve) => {
    release = resolve;
  });
  let builds = 0;
  const plugin = integratedPreview(async (_root, target) => {
    builds++;
    mkdirSync(target);
    writeFileSync(join(target, 'index.html'), 'replacement');
    await unfinishedBuild;
  });
  (plugin.configResolved as (config: unknown) => void)({ root, base: '/', build: { outDir: 'dist' } });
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
  const first = await request();
  expect(first.status).toBe(200);
  expect(first.headers['Cache-Control']).toBe('no-store');
  expect((await request('/assets/phaser.js')).headers['Cache-Control']).toBe('no-cache');
  expect((await request('/api/session')).headers['Cache-Control']).toBe('no-store');
  expect(first.headers['X-NQ-Commit']).toBe(head);
  expect(JSON.parse(first.body)).toEqual({ root: realpathSync(root), head });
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
  const waitingForBuild = request();
  const duringBuild = await request('/');
  expect(duringBuild.headers['X-NQ-Commit']).toBe(head);
  expect(duringBuild.headers['X-NQ-Rebuilding']).toBe('1');
  expect(readFileSync(index, 'utf8')).toBe('test');
  expect(builds).toBe(1);
  release();
  expect(JSON.parse((await waitingForBuild).body)).toEqual({ root: realpathSync(root), head: nextHead });
  expect((await request('/')).headers['X-NQ-Commit']).toBe(nextHead);
  expect(readFileSync(index, 'utf8')).toBe('replacement');

  git('switch', '--detach');
  expect((await request()).status).toBe(503);
});
