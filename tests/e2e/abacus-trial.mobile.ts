import { devices, expect, test, type FrameLocator } from '@playwright/test';

const skillId = 'sk-math-3-04';

test('ブラウザの戻る操作でも技の詳細に戻り、再読み込みは地図から始まる', async ({ page, browserName }) => {
  const landscape = devices[browserName === 'webkit' ? 'iPhone 13 landscape' : 'Pixel 5 landscape']!;
  await page.setViewportSize(landscape.viewport);
  await page.goto('/soroban-trial.html');
  const launch = page.getByRole('button', { name: 'そろばんはじきをためす' });
  const dialog = page.getByRole('dialog');
  await launch.tap();
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(launch).toBeFocused();
  await page.goForward();
  await expect(dialog).toBeVisible();
  await page.reload();
  await expect(launch).toBeVisible();
  await expect(dialog).toBeHidden();
  await launch.tap();
  await dialog.getByRole('button', { name: 'ロードマップにもどる' }).tap();
  await expect(dialog).toBeHidden();
  await expect(launch).toBeFocused();
});

async function answerAbacus(trial: FrameLocator, value: number) {
  const choice = trial.locator('.nq-choice-content').filter({ hasText: new RegExp('^' + value + '$') });
  await expect(choice).toBeInViewport();
  await choice.tap();
  await expect(trial.locator('.nq-feedback-correct')).toBeVisible();
  await trial.getByRole('button', { name: 'つぎへ', exact: true }).tap();
}

async function advanceDialogue(trial: FrameLocator, finished: () => Promise<boolean>) {
  await expect
    .poll(
      async () => {
        if (await finished()) return true;
        if (await trial.locator('.nq-box-next').isVisible()) await trial.locator('.nq-box').tap();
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
  test.setTimeout(200_000);
  const landscape = devices[browserName === 'webkit' ? 'iPhone 13 landscape' : 'Pixel 5 landscape']!;
  await page.setViewportSize(landscape.viewport);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/soroban-trial.html');
  const panel = page.locator('aside');
  const heading = panel.getByRole('heading', { level: 2, name: 'そろばんはじき Lv.1', exact: true });
  const preview = panel.getByRole('button', { name: 'Lv.2', exact: true });
  const openTrial = page.getByRole('button', { name: 'そろばんはじきをためす', exact: true });
  const dialog = page.getByRole('dialog');
  const trial = dialog.locator('iframe').contentFrame();
  const back = dialog.getByRole('button', { name: 'ロードマップにもどる', exact: true });
  const lesson = trial.locator('#message');
  const lastQuestion = trial.getByRole('button', { name: /さいごの1もんへ/ });

  await expect(dialog).toHaveCount(0);
  await expect(heading).toBeVisible();
  const growth = panel.locator('.level-box');
  const goal = growth.getByText('Lv.2まで', { exact: true });
  const meter = growth.locator('.level-meter');
  const count = meter.getByText('0 / 1 単元', { exact: true });
  const bar = meter.getByRole('progressbar', { name: 'そろばんはじき Lv.2まで', exact: true });
  await expect(goal).toBeVisible();
  await expect(count).toBeVisible();
  await expect(bar).toHaveAttribute('aria-valuetext', '0 / 1 単元');
  await expect(bar).toHaveJSProperty('value', 0);
  await expect(bar).toHaveJSProperty('max', 1);
  const target = (await goal.boundingBox())!;
  const track = (await bar.boundingBox())!;
  const text = (await count.boundingBox())!;
  expect(target.x + target.width <= track.x + 1 || track.x + track.width <= target.x + 1).toBe(true);
  expect(target.y).toBeLessThan(track.y + track.height);
  expect(target.y + target.height).toBeGreaterThan(track.y);
  expect(text.x).toBeGreaterThanOrEqual(track.x - 1);
  expect(text.x + text.width).toBeLessThanOrEqual(track.x + track.width + 1);
  expect(text.y + text.height / 2).toBeGreaterThanOrEqual(track.y - 1);
  expect(text.y + text.height / 2).toBeLessThanOrEqual(track.y + track.height + 1);
  await expect(growth).toBeInViewport({ ratio: 1 });
  await preview.tap();
  await expect(preview).toHaveAttribute('aria-pressed', 'true');
  await openTrial.tap();
  await expect(lesson).toContainText(/そろばんはじき Lv\.1.*8\s*\/\s*9問/, { timeout: 45_000 });
  await lastQuestion.tap();
  await expect(trial.locator('.nq-choice').first()).toBeVisible();

  await back.tap();
  await expect(dialog).toBeHidden();
  await expect(heading).toBeVisible();
  await expect(preview).toHaveAttribute('aria-pressed', 'true');
  await openTrial.tap();
  await expect(lesson).toContainText(/そろばんはじき Lv\.1.*8\s*\/\s*9問/, { timeout: 45_000 });
  await lastQuestion.tap();
  await answerAbacus(trial, 6);
  const battle = trial.getByRole('button', { name: 'バトルでつかう', exact: true });
  await expect(battle).toBeInViewport();
  await expect(lesson).toContainText(/そろばんはじき Lv\.1\s*→\s*Lv\.2/);
  await expect(lesson).toContainText(/いりょく 121\s*めいちゅう 92%/);
  await page.screenshot({ path: info.outputPath('soroban-level-2.png') });
  await battle.tap();

  const toggle = trial.locator('[data-charge-toggle]');
  await advanceDialogue(trial, () => toggle.isVisible());
  await expect(toggle).toHaveAccessibleDescription(/さんすう 50\/100/);
  const enemyHp = trial.getByRole('meter', { name: 'リンゴロン HP' });
  const hpBefore = Number(await enemyHp.getAttribute('aria-valuenow'));
  expect(hpBefore).toBeGreaterThan(0);
  await toggle.tap();
  const abacus = trial.locator('[data-skill="' + skillId + '"]');
  await expect(abacus).toBeInViewport();
  await expect(abacus).toContainText('そろばんはじき');
  await expect(abacus.locator('.nq-opt-cost')).toHaveAttribute('aria-label', 'ひつようゲージ 50');
  await expect(abacus).toHaveAttribute('aria-disabled', 'false');
  const details = trial.locator('.nq-skill-details-toggle');
  await details.tap();
  await expect(trial.locator('#nq-skill-details')).toContainText('いりょく 121');
  await page.screenshot({ path: info.outputPath('soroban-charge-50.png') });
  await details.tap();
  await abacus.tap();
  await answerAbacus(trial, 23);

  const result = trial.locator('#gauge-message');
  await advanceDialogue(trial, async () => /50\s*→\s*0/.test(await result.innerText()));
  await expect(result).toContainText('そろばんはじき');
  await expect(result).toContainText(/50\s*→\s*0（50消費）.*\+40\s*→\s*ゲージ 40/);
  await expect(toggle).toHaveAccessibleDescription(/さんすう 40\/100/);
  expect(Number(await enemyHp.getAttribute('aria-valuenow'))).toBeLessThan(hpBefore);
  await page.screenshot({ path: info.outputPath('soroban-charge-used.png') });
  await toggle.tap();
  await expect(abacus).toHaveAttribute('aria-disabled', 'true');
  await back.tap();
  await expect(dialog).toBeHidden();
  await expect(heading).toBeVisible();
  await expect(preview).toHaveAttribute('aria-pressed', 'true');
  await expect(openTrial).toBeEnabled();
  expect(errors).toEqual([]);
});
