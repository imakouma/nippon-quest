import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');
const mobilePlaytestWorkflow = readFileSync(
  new URL('../../.github/workflows/mobile-playtest-pages.yml', import.meta.url),
  'utf8',
);
const prebuiltConfig = readFileSync(new URL('../e2e/playwright.prebuilt.config.ts', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
  scripts: Record<string, string>;
};

describe('CI workflow', () => {
  it('uses the same FFmpeg setup before each job that runs the animation tests', () => {
    const nightly = readFileSync(new URL('../../.github/workflows/nightly.yml', import.meta.url), 'utf8');
    for (const source of [workflow, mobilePlaytestWorkflow, nightly]) {
      const jobs = source
        .split(/^ {2}[\w-]+:\n/gm)
        .filter((job) => /run: pnpm (?:test\b(?!:e2e)|check:full)/.test(job));
      expect(jobs).toHaveLength(source === workflow ? 3 : 1);
      for (const job of jobs) {
        expect(job).toMatch(
          /run: bash \.github\/scripts\/install-ffmpeg\.sh[\s\S]+run: pnpm (?:test|check:full)/,
        );
      }
    }
  });

  it('keeps the full E2E command and adds a production-build smoke command', () => {
    expect(packageJson.scripts['test:e2e']).toBe("playwright test --grep-invert '全問題をバトル問題枠'");
    expect(packageJson.scripts['test:e2e:smoke']).toBe(
      'playwright test --config tests/e2e/playwright.prebuilt.config.ts ci-smoke.spec.ts',
    );
  });

  it('finishes main releases and cancels superseded runs only within the same PR', () => {
    const concurrency = workflow.match(/^concurrency:\n(?: {2}.*\n)+/m)?.[0];
    expect(concurrency).toContain(
      'group: ci-${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}',
    );
    expect(concurrency).toContain("cancel-in-progress: ${{ github.event_name == 'pull_request' }}");
  });

  it('splits full E2E coverage across twelve runners', () => {
    expect(workflow).toMatch(/\n {2}e2e:\n/);
    expect(workflow).toContain('shard: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]');
    expect(workflow).toContain('--fully-parallel');
    expect(workflow).toContain('--shard=${{ matrix.shard }}/12');
  });

  it('runs every mobile and affected shard, preserving per-shard diagnostics', () => {
    for (const job of ['mobile-layout', 'affected-e2e']) {
      const body = workflow.split('  ' + job + ':\n')[1]!.split(/^ {2}[\w-]+:\n/m)[0]!;
      expect(body).toContain('fail-fast: false');
      expect(body).toContain('shard: [1, 2, 3, 4]');
      expect(body).toContain('${{ matrix.shard }}/4');
      expect(body).toContain('-${{ matrix.shard }}');
    }
  });

  it('reuses one production build and preserves shard diagnostics', () => {
    expect(workflow).toContain('uses: actions/upload-artifact@v4');
    expect(workflow).toContain('uses: actions/download-artifact@v4');
    expect(workflow.match(/name: production-build/g)).toHaveLength(2);
    expect(workflow).toContain('name: playwright-report-${{ matrix.shard }}');
    expect(workflow).toContain('if: failure()');
    expect(prebuiltConfig).toContain("['html', { open: 'never' }]");
    expect(prebuiltConfig).toContain("trace: 'retain-on-failure'");
    expect(prebuiltConfig).toContain("screenshot: 'only-on-failure'");
  });

  it('runs handwriting and math visual checks with development pages', () => {
    for (const file of [
      'kanji-writing.spec.ts',
      'nonmath-review-order.spec.ts',
      'nonmath-audit-repair.spec.ts',
      'question-speech.spec.ts',
      'sansu-g*-balance.spec.ts',
      'sansu-g*-visuals.spec.ts',
      'sansu-g*-curriculum.spec.ts',
      'sansu-g*-review.spec.ts',
    ]) {
      expect(prebuiltConfig).toContain(`'${file}'`);
      expect(workflow).toContain(`tests/e2e/${file}`);
    }
  });

  it('deploys Pages only after game, developer-tool and mobile quality gates succeed', () => {
    expect(workflow).toContain('needs: [check, fast, affected-e2e, e2e, developer-tools, mobile-layout]');
  });

  it('deploys the checked game and problem review together on Pages', () => {
    const deployment = workflow.split('  deploy-pages:')[1]!;
    expect(deployment).toContain('pnpm check:full');
    expect(deployment).toContain("VITE_NQ_PROBLEM_REVIEW: '1'");
    expect(deployment).toContain('test -s dist/playground.html');
    expect(deployment).toContain('dist/__deployment.txt');
    expect(deployment).toContain('path: dist');
    expect(deployment).not.toContain('cp legacy-pages/');
    expect(mobilePlaytestWorkflow).not.toContain('actions/deploy-pages');
  });
});
