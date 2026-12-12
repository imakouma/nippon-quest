import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const ids = new Set(
  JSON.parse(readFileSync('tasks/nonmath-audit-repair-20261117-ids.json', 'utf8')) as string[],
);
const manifest = JSON.parse(readFileSync('content/manifest.json', 'utf8')) as { questions: string[] };
const files = manifest.questions
  .map((file) => ({
    file,
    questions: (JSON.parse(readFileSync(`content/${file}`, 'utf8')) as { id: string }[]).filter((q) =>
      ids.has(q.id),
    ),
  }))
  .filter(({ questions }) => questions.length);

test('監査で修復した全問題を4画面サイズの本番問題枠へ描画する', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.route('**/content/manifest.json', async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    await route.fulfill({ response, json: { ...body, questions: files.map(({ file }) => file) } });
  });
  for (const { file, questions } of files) {
    await page.route(`**/content/${file}`, (route) => route.fulfill({ json: questions }));
  }
  await page.goto('/battle-question-audit.html?matrix=1');
  await expect(page.locator('[data-audit-status]')).toHaveAttribute('data-audit-status', 'complete', {
    timeout: 150_000,
  });
  await expect(page.locator('[data-audit-progress]')).toHaveAttribute(
    'data-audit-progress',
    `${ids.size}/${ids.size}`,
  );
  await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
  expect(errors).toEqual([]);
});
