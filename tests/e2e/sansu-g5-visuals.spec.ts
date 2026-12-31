import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const review = JSON.parse(readFileSync('scripts/data/sansu-g5-visual-review.json', 'utf8')) as {
  id: string;
  decision: string;
}[];

for (const { id } of review.filter((r) => r.decision === 'illustrated')) {
  test(`小5の教材画像を4サイズで表示: ${id}`, async ({ page }) => {
    await page.goto(`/battle-question-audit.html?q=${id}&matrix`);
    const audit = page.locator('[data-audit-status]');
    await expect(audit).toHaveAttribute('data-audit-status', /^(complete|failed)$/, {
      timeout: 20_000,
    });
    const report = await page.locator('#question-layout-report').textContent();
    await expect(audit, report ?? id).toHaveAttribute('data-audit-status', 'complete');
    await expect(page.locator('[data-audit-failure-count]')).toHaveAttribute('data-audit-failure-count', '0');
  });
}

test('人口密度の長文で最初のふりがなと図の下端が横画面の枠に接しない', async ({ page }) => {
  for (const key of ['516c975a519f', '9142178ced51']) {
    await page.goto(`/battle-question-audit.html?q=legacy.sansu.g5.math-5-11.${key}&matrix`);
    await expect(page.locator('[data-audit-status]')).toHaveAttribute('data-audit-status', 'complete', {
      timeout: 20_000,
    });
    const margins = await page.locator('.nq-input-illustrated-prompt').evaluate((panel) => {
      const frame = panel.getBoundingClientRect();
      return [
        panel.querySelector('rt')!.getBoundingClientRect().top - frame.top,
        frame.bottom - panel.querySelector('img')!.getBoundingClientRect().bottom,
      ];
    });
    expect(Math.min(...margins), key).toBeGreaterThanOrEqual(6);
  }
});
