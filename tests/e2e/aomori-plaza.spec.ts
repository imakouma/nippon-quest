import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

for (const [hero, shiori, riku, variant, challenge] of [
  ['カグラビ', 'コダマル', 'イズミコ', 'kagurabi', '6.webp'],
  ['イズミコ', 'カグラビ', 'コダマル', 'izumiko', 'variants/6-izumiko.webp'],
  ['コダマル', 'イズミコ', 'カグラビ', 'kodamaru', 'variants/6-kodamaru.webp'],
] as const) {
  test(`広場の再会から ${hero} を選んでリク戦へ進む`, async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    await page.goto('/');
    const save = createNewGame({ name: 'ハル', grade: 1 });
    save.progress.position = { x: 43 * 16, y: 76 * 16 };
    Object.assign(save.progress.counters, {
      'story.prologue': 1,
      'story.hero-identity': 1,
      'story.aomori.first-wild': 2,
      'story.aomori.izumiko': 1,
      'story.town.aomori': 1,
      'visit:aomori-town': 1,
    });
    save.progress.eventsDone.push(
      'tutorial.battle-basics',
      'regionboss.aomori.nebuta',
      'regionboss.aomori.sannai',
      'regionboss.aomori.tsugaru',
    );
    await seedFirstSaveSlot(page, save);
    await page.getByRole('menuitem', { name: 'つづきから' }).click();
    await page.getByRole('button', { name: /スロット 1.*ハル/ }).click();
    await expect(page.locator('canvas[data-input-ready=true]')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.nq-quest-objective')).toContainText(/(?:す|進).*カナエたち.*(?:ま|待)/);
    await expect(page.locator('.nq-quest-arrow')).toHaveCount(0);
    await page.locator('.nq-atitle').waitFor({ state: 'hidden' });

    const dialog = page.locator('.nq-dlg');
    const text = dialog.locator('.nq-dlg-text');
    const art = dialog.locator('.nq-dlg-illustration');
    const readLine = async () => {
      if ((await text.getAttribute('aria-live')) === 'off') await dialog.locator('.nq-dlg-box').click();
    };
    const nextLine = async () => {
      await readLine();
      await dialog.locator('.nq-dlg-box').click();
    };
    const expectArt = async (path: string) => {
      await expect(art).toBeVisible();
      expect(
        await art.evaluate(async (image: HTMLImageElement) => {
          await image.decode();
          return image.naturalWidth;
        }),
      ).toBe(768);
      expect(await art.getAttribute('src')).toContain(`/paper/${path}`);
    };

    await page.keyboard.down('ArrowDown');
    await expect(dialog).toBeVisible();
    await page.keyboard.up('ArrowDown');
    await readLine();
    await expect(text).toContainText(/ひろば|広場/);
    await expectArt('23.webp');
    await page.screenshot({ path: testInfo.outputPath('reunion.png') });
    for (let i = 0; i < 4; i++) await nextLine();
    await readLine();
    await expect(text).toContainText(/どの 子/);
    await nextLine();

    const picker = page.locator('.nq-story-choice');
    await expect(picker.locator('p')).toContainText('いっしょに');
    await expect(picker.locator('p')).not.toContainText('ねむる');
    await picker.getByRole('button', { name: new RegExp(hero) }).click();
    await picker.getByRole('button', { name: /むすぶ/ }).click();
    await readLine();
    await expect(text).toContainText(hero);
    await expectArt(`variants/plaza-pairing-${variant}.webp`);
    await nextLine();
    await readLine();
    await expect(text).toContainText(`${shiori}は シオリ`);
    await expect(text).toContainText(`${riku}は リク`);
    await expect(text).toHaveCSS('word-break', 'keep-all');
    await expectArt(`variants/plaza-pairing-${variant}.webp`);
    await page.screenshot({ path: testInfo.outputPath('chosen-partners.png') });
    await nextLine();
    await readLine();
    await expect(dialog.locator('.nq-dlg-name')).toContainText('リク');
    await expectArt(challenge);
    await nextLine();
    await expect(page.locator('.nq-foe-name')).toContainText(riku, { timeout: 25_000 });
    await page.screenshot({ path: testInfo.outputPath('riku-battle.png') });
  });
}
