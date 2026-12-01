import { devices, expect, test, type Page } from '@playwright/test';

const skillId = 'sk-math-3-04';

async function answerAbacus(page: Page, value: number) {
  const choice = page
    .locator('.nq-choice')
    .filter({ has: page.locator('.nq-choice-content').filter({ hasText: new RegExp('^' + value + '$') }) });
  await expect(choice).toBeInViewport();
  await choice.tap();
  await expect(page.locator('.nq-feedback-correct')).toBeVisible();
  await page.getByRole('button', { name: 'つぎへ', exact: true }).tap();
}

async function advanceDialogue(page: Page, finished: () => Promise<boolean>) {
  await expect
    .poll(
      async () => {
        if (await finished()) return true;
        if (await page.locator('.nq-box-next').isVisible()) await page.locator('.nq-box').tap();
        return false;
      },
      { timeout: 45_000 },
    )
    .toBe(true);
}

test('そろばんの最後の1問でLv.2に育て、横画面の本編戦闘で同じ技がゲージ50を使う', async ({
  page,
  browserName,
}, info) => {
  test.setTimeout(160_000);
  const landscape = devices[browserName === 'webkit' ? 'iPhone 13 landscape' : 'Pixel 5 landscape']!;
  await page.setViewportSize(landscape.viewport);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/soroban-trial.html');
  const lesson = page.locator('#message');
  await expect(lesson).toContainText(/そろばんはじき Lv\.1.*8\s*\/\s*9問/, { timeout: 45_000 });
  await page.getByRole('button', { name: /さいごの1もんへ/ }).tap();
  await answerAbacus(page, 6);
  const battle = page.getByRole('button', { name: 'バトルでつかう', exact: true });
  await expect(battle).toBeInViewport();
  await expect(lesson).toContainText(/そろばんはじき Lv\.1\s*→\s*Lv\.2/);
  await expect(lesson).toContainText(/いりょく 121\s*めいちゅう 92%/);
  await page.screenshot({ path: info.outputPath('soroban-level-2.png') });
  await battle.tap();

  const toggle = page.locator('[data-charge-toggle]');
  await advanceDialogue(page, () => toggle.isVisible());
  await expect(toggle).toHaveAccessibleDescription(/さんすう 50\/100/);
  const enemyHp = page.getByRole('meter', { name: 'リンゴロン HP' });
  const hpBefore = Number(await enemyHp.getAttribute('aria-valuenow'));
  expect(hpBefore).toBeGreaterThan(0);
  await toggle.tap();
  const abacus = page.locator('[data-skill="' + skillId + '"]');
  await expect(abacus).toBeInViewport();
  await expect(abacus).toContainText('そろばんはじき');
  await expect(abacus.locator('.nq-opt-cost')).toHaveAttribute('aria-label', 'ひつようゲージ 50');
  await expect(abacus).toHaveAttribute('aria-disabled', 'false');
  const details = page.locator('.nq-skill-details-toggle');
  await details.tap();
  await expect(page.locator('#nq-skill-details')).toContainText('いりょく 121');
  await page.screenshot({ path: info.outputPath('soroban-charge-50.png') });
  await details.tap();
  await abacus.tap();
  await answerAbacus(page, 23);

  const result = page.locator('#gauge-message');
  await advanceDialogue(page, async () => /50\s*→\s*0/.test(await result.innerText()));
  await expect(result).toContainText('そろばんはじき');
  await expect(result).toContainText(/50\s*→\s*0（50消費）.*\+40\s*→\s*ゲージ 40/);
  await expect(toggle).toHaveAccessibleDescription(/さんすう 40\/100/);
  expect(Number(await enemyHp.getAttribute('aria-valuenow'))).toBeLessThan(hpBefore);
  await page.screenshot({ path: info.outputPath('soroban-charge-used.png') });
  await toggle.tap();
  await expect(abacus).toHaveAttribute('aria-disabled', 'true');
  expect(errors).toEqual([]);
});
