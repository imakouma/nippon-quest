import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const review = JSON.parse(readFileSync('scripts/data/sansu-g4-visual-review.json', 'utf8')) as {
  id: string;
  decision: string;
}[];

for (const { id } of review.filter((r) => r.decision === 'illustrated')) {
  test(`小4の教材画像を4サイズで表示: ${id}`, async ({ page }) => {
    await page.goto(`/battle-question-audit.html?q=${id}&matrix`);
    const audit = page.locator('[data-audit-status]');
    await expect(audit).toHaveAttribute('data-audit-status', /^(complete|failed)$/, { timeout: 20_000 });
    const report = await page.locator('#question-layout-report').textContent();
    expect(await audit.getAttribute('data-audit-status'), report ?? '').toBe('complete');
    await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
  });
}
